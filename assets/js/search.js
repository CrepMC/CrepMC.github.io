import { findMatches, loadSearchIndex } from './search-core.js';

const form = document.getElementById('search-form');
const query = document.getElementById('search-query');
const repo = document.getElementById('repo-filter');
const title = document.getElementById('results-title');
const status = document.getElementById('results-status');
const list = document.getElementById('result-list');
const empty = document.getElementById('search-empty');
const message = document.getElementById('empty-message');
const reset = document.getElementById('reset-search');
const retry = document.getElementById('retry-search');
const more = document.getElementById('show-more');

const pageSize = 12;
const formatter = new Intl.NumberFormat('en');
let entries;
let matches = [];
let shown = 0;

function readFilters(restoreQuery = true) {
  const params = new URLSearchParams(location.search);
  if (restoreQuery) query.value = (params.get('q') || '').slice(0, query.maxLength);

  const selected = params.get('repo') || (params.get('scope') === 'projects' ? '@projects' : '');
  repo.value = selected;
  if (repo.selectedIndex < 0) repo.value = '';
}

function saveFilters() {
  const url = new URL(location.href);
  url.search = '';
  if (query.value.trim()) url.searchParams.set('q', query.value.trim());
  if (repo.value === '@projects') url.searchParams.set('scope', 'projects');
  else if (repo.value) url.searchParams.set('repo', repo.value);

  if (url.href !== location.href) history.pushState(null, '', url);
}

function createResult(entry) {
  const item = document.createElement('li');
  item.className = 'search-result';

  const source = document.createElement('p');
  source.className = 'result-source';
  const label = entry.kind === 'article' ? 'Blog post' : entry.repo;
  source.textContent = entry.path && entry.kind === 'project' ? label + ' / ' + entry.path : label;

  const heading = document.createElement('h3');
  heading.className = 'result-title';
  const link = document.createElement('a');
  link.href = entry.url.href;
  link.textContent = entry.title;
  heading.append(link);

  const arrow = document.createElement('span');
  arrow.className = 'result-arrow';
  arrow.ariaHidden = 'true';
  arrow.textContent = entry.url.origin === location.origin ? '→' : '↗';
  item.append(source, heading, arrow);

  if (typeof entry.description === 'string' && entry.description) {
    const description = document.createElement('p');
    description.className = 'result-description';
    description.textContent = entry.description;
    item.append(description);
  }
  return item;
}

function appendResults(moveFocus = false) {
  const items = matches.slice(shown, shown + pageSize).map(createResult);
  list.append(...items);
  shown += items.length;
  more.hidden = shown >= matches.length;
  status.textContent = formatter.format(matches.length) + (matches.length === 1 ? ' result' : ' results');
  if (moveFocus) items[0]?.querySelector('a').focus();
}

function render() {
  if (!entries) return;
  const term = query.value.trim();
  title.textContent = term ? 'Results for “' + term + '”' : 'Published pages';
  matches = findMatches(entries, term, repo.value);
  shown = 0;
  list.replaceChildren();
  empty.hidden = matches.length > 0;
  reset.hidden = false;
  retry.hidden = true;
  message.textContent = 'No results found. Try a shorter query or a different scope.';
  appendResults();
}

async function loadIndex() {
  status.textContent = 'Loading pages…';
  empty.hidden = true;
  try {
    entries = await loadSearchIndex();

    const repositories = [...new Set(entries.map((entry) => entry.repo))].sort((a, b) => a.localeCompare(b));
    repo.options.length = 2;
    for (const name of repositories) repo.add(new Option(name, name));
    repo.disabled = false;
    readFilters(false);
    render();
  } catch {
    status.textContent = '';
    empty.hidden = false;
    reset.hidden = true;
    retry.hidden = false;
    message.textContent = 'The search index could not load. Please try again.';
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  saveFilters();
  render();
});
repo.addEventListener('change', () => {
  saveFilters();
  render();
});
reset.addEventListener('click', () => {
  query.value = '';
  repo.value = '';
  saveFilters();
  render();
  query.focus();
});
retry.addEventListener('click', loadIndex);
more.addEventListener('click', () => appendResults(true));
window.addEventListener('popstate', () => {
  readFilters();
  render();
});

readFilters();
loadIndex();
