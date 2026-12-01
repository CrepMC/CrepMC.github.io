import { findMatches, loadSearchIndex, normaliseSearch } from './search-core.js';

for (const form of document.querySelectorAll('[data-search-suggestions]')) {
  const input = form.querySelector('input[type="search"]');
  const panel = form.querySelector('.search-popover');
  const list = panel.querySelector('[role="listbox"]');
  const message = panel.querySelector('[role="status"]');
  let generation = 0;
  let hits = [];
  let active = -1;

  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');

  function select(index) {
    list.children[active]?.setAttribute('aria-selected', 'false');
    active = index;
    const item = list.children[index];
    if (item) {
      item.setAttribute('aria-selected', 'true');
      input.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function close() {
    generation++;
    select(-1);
    hits = [];
    panel.hidden = true;
    input.setAttribute('aria-expanded', 'false');
  }

  function render(matches, notice) {
    select(-1);
    hits = matches;
    message.textContent = notice;
    message.hidden = matches.length > 0;
    list.hidden = matches.length === 0;
    list.replaceChildren(...matches.map((entry, index) => {
      const option = document.createElement('li');
      option.id = list.id + '-' + index;
      option.dataset.suggestion = index;
      option.setAttribute('role', 'option');
      option.setAttribute('aria-selected', 'false');

      const title = document.createElement('span');
      title.textContent = entry.title;
      const source = document.createElement('small');
      source.textContent = entry.kind === 'article' ? 'Blog' : entry.repo;
      option.append(title, source);
      return option;
    }));
    panel.hidden = false;
    input.setAttribute('aria-expanded', String(matches.length > 0));
  }

  async function suggest() {
    const query = input.value.trim();
    if (!query) {
      close();
      return;
    }

    const request = ++generation;
    render([], 'Looking for pages…');
    try {
      const entries = await loadSearchIndex();
      if (request !== generation) return;
      const matches = normaliseSearch(query) ? findMatches(entries, query).slice(0, 5) : [];
      render(matches, matches.length ? '' : 'No results found.');
    } catch {
      if (request === generation) render([], 'Suggestions unavailable.');
    }
  }

  function openResult(index) {
    if (hits[index]) location.assign(hits[index].url.href);
  }

  input.addEventListener('input', suggest);
  input.addEventListener('focus', suggest);
  form.addEventListener('focusout', (event) => {
    if (!form.contains(event.relatedTarget)) close();
  });
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !panel.hidden) {
      event.preventDefault();
      close();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!hits.length) {
        if (panel.hidden) suggest();
        return;
      }
      event.preventDefault();
      const next = event.key === 'ArrowDown'
        ? (active + 1) % hits.length
        : (active < 0 ? hits.length - 1 : (active + hits.length - 1) % hits.length);
      select(next);
    } else if (event.key === 'Enter' && active >= 0) {
      event.preventDefault();
      openResult(active);
    }
  });
  list.addEventListener('mousedown', (event) => event.preventDefault());
  list.addEventListener('click', (event) => {
    const option = event.target.closest('[data-suggestion]');
    if (option) openResult(Number(option.dataset.suggestion));
  });
}
