export function normaliseSearch(text) {
  return String(text ?? '').toLowerCase().normalize('NFD')
    .replace(/\p{M}+/gu, '')
    .replaceAll('đ', 'd')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

export function prepareEntries(entries, origin) {
  return entries.flatMap((entry) => {
    if (typeof entry?.title !== 'string' || typeof entry.url !== 'string' || typeof entry.repo !== 'string') {
      return [];
    }

    let url;
    try {
      url = new URL(entry.url, origin);
    } catch {
      return [];
    }

    const sameOrigin = url.origin === origin && ['http:', 'https:'].includes(url.protocol);
    if ((!sameOrigin && url.protocol !== 'https:') || url.username || url.password) return [];

    const title = normaliseSearch(entry.title);
    return [{
      ...entry,
      url,
      normalisedTitle: title,
      searchable: normaliseSearch([entry.title, entry.repo, entry.path, entry.description, entry.keywords].join(' ')),
    }];
  });
}

export function findMatches(entries, query, repo = '') {
  const phrase = normaliseSearch(query);
  const words = phrase ? phrase.split(' ') : [];

  return entries
    .filter((entry) => {
      if (repo === '@projects' && entry.kind !== 'project') return false;
      if (repo && repo !== '@projects' && entry.repo !== repo) return false;
      return words.every((word) => entry.searchable.includes(word));
    })
    .map((entry, index) => {
      let score = 0;
      if (phrase) {
        if (entry.normalisedTitle === phrase) score = 3;
        else if (entry.normalisedTitle.startsWith(phrase)) score = 2;
        else if (entry.normalisedTitle.includes(phrase)) score = 1;
      }
      return { entry, score, index };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ entry }) => entry);
}

let indexRequest;

export function loadSearchIndex() {
  indexRequest ??= (async () => {
    const response = await fetch('/search-index.json', {
      signal: AbortSignal.timeout(8000),
      cache: 'no-cache',
    });
    if (!response.ok) throw new Error('Search index unavailable');
    const index = await response.json();
    if (index.version !== 1 || !Array.isArray(index.entries)) throw new Error('Invalid search index');

    const entries = prepareEntries(index.entries, location.origin);
    if (!entries.length) throw new Error('Empty search index');
    return entries;
  })().catch((error) => {
    indexRequest = undefined;
    throw error;
  });

  return indexRequest;
}
