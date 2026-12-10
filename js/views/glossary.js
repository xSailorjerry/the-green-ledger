import { getTerms } from '../data.js';
import { esc, reveal, stagger, articleHref } from '../ui.js';

let cleanups = [];

function cards(query = '') {
  const q = query.trim().toLowerCase();
  const terms = getTerms().filter((item) => !q || `${item.term} ${item.definition}`.toLowerCase().includes(q));
  if (!terms.length) {
    return `<div class="empty-state"><h3>No term matches that</h3><p>Try “hemp”, “schedule” or “expungement”.</p></div>`;
  }
  return terms
    .map(
      (item) => `<article class="term-card" data-reveal>
        <h3>${esc(item.term)}</h3>
        <p>${esc(item.definition)}</p>
        ${item.see ? `<a class="term-link" href="${articleHref(item.see)}">Read the story
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>` : ''}
      </article>`
    )
    .join('');
}

export function html() {
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Plain English</p>
    <h1 class="page-title" data-reveal>Glossary</h1>
    <p class="lede" data-reveal>The words that decide the paperwork: schedules, taxes, thresholds and the difference between rescheduling and legalization. Terms open in place when they appear in a story.</p>
  </div>

  <section class="section">
    <label class="search-field" data-reveal>
      <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
      <input id="term-search" type="search" placeholder="Search the glossary…" autocomplete="off" spellcheck="false" aria-label="Search glossary">
    </label>
    <div class="term-grid" id="term-grid">${cards()}</div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const search = document.getElementById('term-search');
  const grid = document.getElementById('term-grid');
  const onSearch = () => {
    grid.innerHTML = cards(search.value);
    reveal(grid);
  };
  search?.addEventListener('input', onSearch);
  cleanups.push(() => search?.removeEventListener('input', onSearch));
  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
