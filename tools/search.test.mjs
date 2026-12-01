import assert from 'node:assert/strict';
import test from 'node:test';
import { buildIndex, candidatePaths, pagePath, readMetadata, treeHtmlPaths } from './build-search.mjs';
import { findMatches, prepareEntries } from '../assets/js/search-core.js';

test('the configured Pages folder becomes the URL base and nested paths are encoded', () => {
  assert.equal(pagePath('First semester/Book #1/index.html'), 'First%20semester/Book%20%231/');
  assert.deepEqual([...candidatePaths(['docs/index.html', 'docs/guide/step.html', 'test.html'], '/docs')], [
    ['', 'index.html'],
    ['guide/step.html', 'guide/step.html'],
  ]);
  assert.equal(candidatePaths(['dist/lesson one.html']).get('lesson%20one.html'), 'lesson one.html');
});

test('truncated Git trees use child trees and ignore dependency and error pages', async () => {
  const tree = async (path) => {
    const ref = path.split('/').at(-1);
    if (ref === 'main?recursive=1') return { data: { truncated: true, sha: 'root' } };
    if (ref === 'root') return { data: { tree: [
      { type: 'blob', path: 'index.html' },
      { type: 'blob', path: '404.html' },
      { type: 'blob', path: 'link.html', mode: '120000' },
      { type: 'tree', path: 'lessons', sha: 'lessons' },
      { type: 'tree', path: 'node_modules', sha: 'do-not-read' },
    ] } };
    if (ref === 'lessons') return { data: { tree: [{ type: 'blob', path: 'part.html' }] } };
    assert.fail('Unexpected tree: ' + path);
  };
  assert.deepEqual(await treeHtmlPaths(tree, '/repos/CrepMC/example', 'main'), ['index.html', 'lessons/part.html']);
});

test('index follows repository pagination and checks published pages without forwarding the token', async (t) => {
  const api = 'https://api.github.com';
  const project = '/repos/CrepMC/Example';
  const seen = [];
  const json = (body, headers = {}) => Response.json(body, { headers });

  t.mock.method(globalThis, 'fetch', async (uri, init = {}) => {
    const url = new URL(uri);
    seen.push(url.href);
    if (url.origin === api) {
      assert.equal(init.headers.Authorization, 'Bearer test-token');
      if (url.pathname === '/users/CrepMC/repos') {
        if (url.searchParams.get('page') === '1') {
          return json([{ name: 'Private', has_pages: true, private: true }], {
            link: '<https://api.github.com/users/CrepMC/repos?per_page=100&page=2>; rel="next"',
          });
        }
        return json([{ name: 'Example', has_pages: true, private: false, default_branch: 'main' }]);
      }
      if (url.pathname === project + '/pages') {
        return json({ build_type: 'legacy', source: { path: '/docs', branch: 'release' } });
      }
      if (url.pathname === project + '/git/trees/release') {
        return json({ tree: [
          { type: 'blob', path: 'docs/index.html' },
          { type: 'blob', path: 'docs/lesson one/step.html' },
          { type: 'blob', path: 'docs/gone.html' },
          { type: 'blob', path: 'outside.html' },
        ] });
      }
      assert.fail('Unexpected API request: ' + url);
    }

    assert.equal(init.headers?.Authorization, undefined);
    if (url.pathname.endsWith('gone.html')) return new Response(null, { status: 404 });
    return new Response('<title>Nhập môn &amp; ví dụ</title><meta content="Mô tả" name="description">', {
      headers: { 'content-type': 'text/html' },
    });
  });

  const index = await buildIndex({ site: process.cwd(), owner: 'CrepMC', token: 'test-token' });
  const projects = index.entries.filter((entry) => entry.kind === 'project');
  assert.equal(projects.length, 2);
  assert.ok(projects.some((entry) => entry.url.endsWith('/Example/lesson%20one/step.html')));
  assert.equal(projects[0].title, 'Nhập môn & ví dụ');
  assert.equal(projects[0].description, 'Mô tả');
  assert.ok(index.entries.some((entry) => entry.kind === 'article' && entry.url === '/blog/#bai/gamebot-cong-dong-game'));
  assert.ok(seen.every((url) => !url.includes('/Private/') && !url.endsWith('/outside.html')));
});

test('search ranks titles, accepts Vietnamese without accents, and blocks unsafe links', () => {
  const origin = 'https://crepmc.github.io';
  const entries = prepareEntries([
    { url: '/', title: 'Trang chủ', description: 'Đọc điều hay', repo: 'CrepMC.github.io', kind: 'page' },
    { url: '/blog/', title: 'Đọc điều hay', repo: 'CrepMC.github.io', kind: 'article' },
    { url: 'https://crepmc.github.io/Example/', title: 'Từ vựng IELTS', repo: 'Example', kind: 'project' },
    { url: 'javascript:alert(1)', title: 'Bad link', repo: 'Example', kind: 'project' },
  ], origin);
  assert.equal(entries.length, 3);
  assert.equal(findMatches(entries, 'doc dieu hay')[0].title, 'Đọc điều hay');
  assert.equal(findMatches(entries, 'tu vung', '@projects')[0].repo, 'Example');
  assert.deepEqual(findMatches(entries, 'tu vung', 'CrepMC.github.io'), []);
  assert.equal(readMetadata('<title>CrepMC</title>').title, 'CrepMC');
});
