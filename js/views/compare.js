import { getStates, getDetails, stateArticles, STATUS_META } from '../data.js';
import { esc, reveal, stagger, articleHref } from '../ui.js';

const view = { a: 'PA', b: 'OH' };
let cleanups = [];

const ROWS = [
  ['Legal status', (meta) => (meta ? STATUS_META[meta.status].label : '—')],
  ['Possession', (meta, detail) => detail?.poss || '—'],
  ['Homegrow', (meta, detail) => detail?.grow || '—'],
  ['Retail sales', (meta, detail) => detail?.retail || '—'],
  ['Excise tax', (meta, detail) => detail?.excise || '—'],
  ['Expungement', (meta, detail) => detail?.expunge || '—']
];

function options(selected) {
  return getStates()
    .map((state) => `<option value="${esc(state.code)}"${state.code === selected ? ' selected' : ''}>${esc(state.name)}</option>`)
    .join('');
}

function column(code) {
  const meta = getStates().find((state) => state.code === code);
  const detail = getDetails(code);
  const stories = stateArticles(code);
  if (!meta) return `<div class="compare-col"><p class="muted">Pick a jurisdiction.</p></div>`;
  return `<div class="compare-col">
    <p class="pill pill--status" data-status="${esc(meta.status)}">${esc(STATUS_META[meta.status].label)}</p>
    <h3 class="compare-name">${esc(meta.name)}</h3>
    <p class="compare-note">${esc(meta.note)}</p>
    <h4>In this issue</h4>
    ${
      stories.length
        ? `<div class="state-stories">${stories
            .slice(0, 4)
            .map((story) => `<a href="${articleHref(story.id)}"><span>${esc(story.category)}</span>${esc(story.title)}</a>`)
            .join('')}</div>`
        : '<p class="compare-note" style="margin-top:0.6rem">No coverage yet.</p>'
    }
  </div>`;
}

function tableHtml() {
  const metaA = getStates().find((state) => state.code === view.a);
  const metaB = getStates().find((state) => state.code === view.b);
  const detailA = getDetails(view.a);
  const detailB = getDetails(view.b);
  return ROWS.map(
    ([label, read]) => `<div class="compare-row">
      <span class="compare-label">${esc(label)}</span>
      <span class="compare-value">${esc(read(metaA, detailA))}</span>
      <span class="compare-value">${esc(read(metaB, detailB))}</span>
    </div>`
  ).join('');
}

export function html(data) {
  const requested = new URLSearchParams(location.hash.split('?')[1] || '');
  if (requested.get('a')) view.a = requested.get('a').toUpperCase();
  if (requested.get('b')) view.b = requested.get('b').toUpperCase();

  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Side by side</p>
    <h1 class="page-title" data-reveal>Compare two jurisdictions</h1>
    <p class="lede" data-reveal>Status, possession, homegrow, retail, excise and expungement, with the note from the tracker. Reference values as of ${esc(data.detailsAsOf)}.</p>
  </div>

  <section class="section">
    <div class="compare-picker">
      <label>First state
        <select id="compare-a">${options(view.a)}</select>
      </label>
      <span class="compare-vs" aria-hidden="true">vs</span>
      <label>Second state
        <select id="compare-b">${options(view.b)}</select>
      </label>
    </div>

    <div class="compare" id="compare">
      <div class="compare-head">
        <span></span>
        <span>${esc(getStates().find((state) => state.code === view.a)?.name || view.a)}</span>
        <span>${esc(getStates().find((state) => state.code === view.b)?.name || view.b)}</span>
      </div>
      <div id="compare-table">${tableHtml()}</div>
    </div>

    <div class="compare-cols" id="compare-cols">
      ${column(view.a)}
      ${column(view.b)}
    </div>

    <div class="source-card">
      <p><b>Reference only.</b> These are short summaries, not the statute. Possession limits, plant counts and expungement rules vary by locality and change often — verify before relying on them.</p>
      <a class="btn btn--ghost" href="https://norml.org/laws/" target="_blank" rel="noopener">NORML state laws</a>
    </div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const selectA = document.getElementById('compare-a');
  const selectB = document.getElementById('compare-b');
  const table = document.getElementById('compare-table');
  const cols = document.getElementById('compare-cols');
  const head = document.querySelector('.compare-head');

  const repaint = () => {
    view.a = selectA.value;
    view.b = selectB.value;
    table.innerHTML = tableHtml();
    cols.innerHTML = `${column(view.a)}${column(view.b)}`;
    const nameA = getStates().find((state) => state.code === view.a)?.name || view.a;
    const nameB = getStates().find((state) => state.code === view.b)?.name || view.b;
    head.innerHTML = `<span></span><span>${esc(nameA)}</span><span>${esc(nameB)}</span>`;
  };

  selectA?.addEventListener('change', repaint);
  selectB?.addEventListener('change', repaint);
  cleanups.push(() => selectA?.removeEventListener('change', repaint));
  cleanups.push(() => selectB?.removeEventListener('change', repaint));

  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
