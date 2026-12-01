import { readFile, readdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { POSTS } from '../assets/js/blog-posts.js';

const ignoredDirectories = new Set(['node_modules', 'bower_components', 'vendor', 'venv', 'myenv', 'site-packages', '__pycache__']);
const possiblePublishFolders = /^(docs|dist|build|public)\//;
const htmlFile = /\.html?$/i;
const gitApi = 'https://api.github.com';

function isIgnored(path) {
  return path.split('/').some((part) => part.startsWith('.') || ignoredDirectories.has(part.toLowerCase()));
}

function isPage(path) {
  const name = path.split('/').at(-1).toLowerCase();
  return htmlFile.test(name) && name !== '404.html' && !isIgnored(path);
}

export function pagePath(path) {
  return path.replace(/(^|\/)index\.html$/, '$1').split('/').map(encodeURIComponent).join('/');
}

const entities = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', hellip: '…' };
function htmlText(value = '') {
  return value.replace(/<[^>]*>/g, '').replace(/&(#x[\da-f]+|#\d+|\w+);/gi, (match, entity) => {
    if (!entity.startsWith('#')) return Object.hasOwn(entities, entity) ? entities[entity] : match;
    const codePoint = entity.startsWith('#x') ? Number.parseInt(entity.slice(2), 16) : Number(entity.slice(1));
    return codePoint > 0 && codePoint <= 0x10ffff ? String.fromCodePoint(codePoint) : match;
  }).replace(/\s+/g, ' ').trim();
}

export function readMetadata(html) {
  const title = htmlText(html.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]).slice(0, 160);
  let description = '';
  for (const meta of html.matchAll(/<meta\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi)) {
    const attrs = Object.fromEntries(Array.from(
      meta[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>]+))/g),
      ([, name, double, single, bare]) => [name.toLowerCase(), double ?? single ?? bare],
    ));
    if (attrs.name?.toLowerCase() === 'description' || attrs.property?.toLowerCase() === 'og:description') {
      description = htmlText(attrs.content).slice(0, 250);
      if (description) break;
    }
  }
  return { title, description };
}

async function localPaths(directory, prefix = '') {
  const html = [];
  for (const item of await readdir(directory, { withFileTypes: true })) {
    const path = prefix + item.name;
    if (isIgnored(path)) continue;
    if (item.isDirectory()) html.push(...await localPaths(resolve(directory, item.name), path + '/'));
    else if (item.isFile() && isPage(path)) html.push(path);
  }
  return html;
}

async function localEntries(site, repository) {
  const pages = await Promise.all((await localPaths(site)).map(async (path) => {
    const meta = readMetadata(await readFile(resolve(site, path), 'utf8'));
    return { ...meta, title: meta.title || path, url: '/' + pagePath(path), path, repo: repository, kind: 'page' };
  }));

  const articles = pages.some((entry) => entry.url === '/blog/') ? POSTS.map((post) => ({
    title: post.title,
    description: post.excerpt,
    keywords: post.label,
    url: '/blog/#bai/' + encodeURIComponent(post.slug),
    repo: repository,
    path: 'blog/',
    kind: 'article',
  })) : [];

  return [...pages, ...articles];
}

function transient(status) {
  return status === 408 || status === 429 || status >= 500;
}

async function request(url, options = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await fetch(url, { ...options, signal: AbortSignal.timeout(12000) });
      if (!transient(response.status)) return response;
      await response.body?.cancel();
      throw new Error('HTTP ' + response.status + ' for ' + url);
    } catch (error) {
      if (attempt >= 1) throw error;
      await new Promise((done) => setTimeout(done, 600));
    }
  }
}

function githubReader(token) {
  return async (path, { optional = false, anonymousOn404 = false } = {}) => {
    const headers = {
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    };
    const url = gitApi + path;
    let response = await request(url, {
      headers: token ? { ...headers, Authorization: 'Bearer ' + token } : headers,
      redirect: 'error',
    });
    if (token && (response.status === 401 || (response.status === 404 && anonymousOn404) ||
      (response.status === 403 && Number(response.headers.get('x-ratelimit-remaining')) > 0))) {
      await response.body?.cancel();
      response = await request(url, { headers, redirect: 'error' });
    }
    if (optional && [404, 409].includes(response.status)) {
      await response.body?.cancel();
      return null;
    }
    if (!response.ok) {
      await response.body?.cancel();
      throw new Error('GitHub API returned HTTP ' + response.status + ' for ' + path);
    }
    const next = /<[^>]+>;\s*rel="next"/.test(response.headers.get('link') ?? '');
    return { data: await response.json(), next };
  };
}

async function listRepos(owner, github) {
  const repositories = [];
  for (let page = 1; ; page++) {
    const result = await github('/users/' + encodeURIComponent(owner) + '/repos?per_page=100&page=' + page, { anonymousOn404: true });
    if (!Array.isArray(result.data)) throw new Error('Unexpected repository list from GitHub');
    repositories.push(...result.data.filter((repo) => repo.private === false && repo.has_pages));
    if (!result.next) return repositories;
  }
}

export async function treeHtmlPaths(github, repository, ref, optional = false) {
  const treeEndpoint = repository + '/git/trees/';
  const result = await github(treeEndpoint + encodeURIComponent(ref) + '?recursive=1', { optional, anonymousOn404: !optional });
  if (!result) return [];

  const files = (items, prefix = '') => items
    .filter((item) => item.type === 'blob' && item.mode !== '120000' && isPage(prefix + item.path))
    .map((item) => prefix + item.path);

  if (!result.data.truncated) return files(result.data.tree);

  // GitHub truncates big recursive trees. Read their children instead of losing pages.
  async function walk(sha, prefix) {
    const { data } = await github(treeEndpoint + encodeURIComponent(sha));
    const paths = files(data.tree, prefix);
    for (const item of data.tree) {
      if (item.type === 'tree' && !isIgnored(prefix + item.path)) {
        paths.push(...await walk(item.sha, prefix + item.path + '/'));
      }
    }
    return paths;
  }

  return walk(result.data.sha, '');
}

function remoteBase(owner, repo, pages) {
  const fallback = new URL(encodeURIComponent(repo) + '/', 'https://' + owner.toLowerCase() + '.github.io/');
  if (!pages?.html_url) return fallback;
  const url = new URL(pages.html_url);
  if (url.protocol !== 'https:' || url.username || url.password) return fallback;
  url.search = '';
  url.hash = '';
  if (!url.pathname.endsWith('/')) url.pathname += '/';
  return url;
}

export function candidatePaths(paths, sourcePath) {
  const candidates = new Map([['', 'index.html']]);
  const folder = sourcePath?.replace(/^\/|\/$/g, '');
  const prefix = folder ? folder + '/' : '';

  for (const path of paths) {
    if (sourcePath) {
      if (path.startsWith(prefix)) {
        const relative = path.slice(prefix.length);
        candidates.set(pagePath(relative), relative);
      }
    } else {
      candidates.set(pagePath(path), path);
      const relative = path.replace(possiblePublishFolders, '');
      if (relative !== path) candidates.set(pagePath(relative), relative);
    }
  }

  return candidates;
}

async function readHead(response) {
  const reader = response.body?.getReader();
  if (!reader) return '';
  const decoder = new TextDecoder();
  let text = '';
  let bytesRead = 0;
  try {
    while (bytesRead < 65536 && !/<\/head\s*>/i.test(text)) {
      const { done, value } = await reader.read();
      if (done) break;
      text += decoder.decode(value.subarray(0, 65536 - bytesRead), { stream: true });
      bytesRead += value.byteLength;
    }
    return text + decoder.decode();
  } finally {
    await reader.cancel().catch(() => {});
  }
}

async function publicMetadata(base, path) {
  let url = new URL(path, base);
  for (let redirect = 0; redirect < 4; redirect++) {
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) || url.username || url.password) return null;
    const response = await request(url, { redirect: 'manual' });
    const mime = response.headers.get('content-type') ?? '';
    if (response.ok && /(?:text\/html|application\/xhtml\+xml)/i.test(mime)) {
      return { ...readMetadata(await readHead(response)), url: url.href };
    }
    await response.body?.cancel();
    const target = response.headers.get('location');
    if (!target || response.status < 300 || response.status >= 400) return null;
    url = new URL(target, url);
  }
  return null;
}

async function mapLimited(items, limit, transform) {
  const results = [];
  for (let index = 0; index < items.length; index += limit) {
    results.push(...await Promise.all(items.slice(index, index + limit).map(transform)));
  }
  return results;
}

async function projectEntries(owner, repo, github) {
  const endpoint = '/repos/' + encodeURIComponent(owner) + '/' + encodeURIComponent(repo.name);
  const pages = (await github(endpoint + '/pages', { optional: true }))?.data;
  if (pages?.public === false) return [];

  // Pages config may be private even when the site is public. Verify the live URLs in that case.
  const source = pages?.build_type === 'legacy' && pages.source?.branch ? pages.source : null;
  const branches = source ? [source.branch] : [...new Set([repo.default_branch, 'gh-pages'])].filter(Boolean);
  const paths = [];
  for (const branch of branches) {
    paths.push(...await treeHtmlPaths(github, endpoint, branch, !source && branch === 'gh-pages'));
  }

  const base = remoteBase(owner, repo.name, pages);
  const candidates = [...candidatePaths(paths, source?.path)];
  const entries = await mapLimited(candidates, 6, async ([urlPath, path]) => {
    const meta = await publicMetadata(base, urlPath);
    if (!meta) return null;
    return {
      ...meta,
      title: meta.title || (urlPath ? repo.name + ' · ' + path : repo.name),
      path,
      repo: repo.name,
      kind: 'project',
    };
  });

  const found = entries.filter(Boolean);
  console.log(repo.name + ': ' + found.length + ' trang công khai.');
  return found;
}

export async function buildIndex({ site, owner, token, localOnly }) {
  if (!/^[a-z\d][a-z\d-]{0,38}$/i.test(owner)) throw new Error('Invalid GitHub owner');

  const repository = owner + '.github.io';
  const pages = await localEntries(site, repository);
  if (!pages.some((page) => page.url === '/')) throw new Error('Missing homepage in ' + site);

  if (!localOnly) {
    const github = githubReader(token);
    const projects = (await listRepos(owner, github)).filter((repo) => repo.name.toLowerCase() !== repository.toLowerCase());
    for (const project of projects) {
      pages.push(...await projectEntries(owner, project, github));
    }
  }

  const unique = new Map(pages.map((page) => [page.url, page]));
  return {
    version: 1,
    generatedAt: new Date().toISOString(),
    entries: [...unique.values()].sort((a, b) => a.url.localeCompare(b.url, 'en')),
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const { values } = parseArgs({
    options: {
      site: { type: 'string', default: '.' },
      'local-only': { type: 'boolean', default: false },
    },
  });
  const site = resolve(values.site);
  const index = await buildIndex({
    site,
    owner: process.env.SITE_OWNER || 'CrepMC',
    token: process.env.GH_TOKEN,
    localOnly: values['local-only'],
  });
  const output = resolve(site, 'search-index.json');
  await writeFile(output, JSON.stringify(index, null, 2) + '\n');
  console.log('Đã ghi ' + index.entries.length + ' trang vào ' + output);
}
