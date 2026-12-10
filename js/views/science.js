import { getArticles } from '../data.js';
import { cardHtml, esc, reveal, stagger, wireImages, articleHref } from '../ui.js';

const CLAIMS = [
  {
    claim: 'Heavy cannabis use weakens muscle.',
    kicker: 'The claim',
    finding: 'Heavy users had higher grip strength.',
    detail:
      'In adjusted models, heavy users showed roughly 2\u20133 kilograms higher combined handgrip strength than non-users. The authors call the finding preliminary and note the design cannot prove cause.',
    href: articleHref('muscle-strength-study'),
    caption: 'Journal of Cannabis Research \u00b7 2026'
  },
  {
    claim: 'Cannabis dulls cognition.',
    kicker: 'The claim',
    finding: 'A meta-analysis found no overall difference.',
    detail:
      'The review reports no differences in overall neurocognitive performance between consumers and abstainers, according to NORML\u2019s summary \u2014 evidence against the \u201cstoner-stupid\u201d stereotype.',
    href: articleHref('neurocognitive-meta-analysis'),
    caption: 'Meta-analysis \u00b7 December 2026'
  },
  {
    claim: 'Legal markets increase teen use.',
    kicker: 'The claim',
    finding: 'Adolescent access has tightened, NORML argues.',
    detail:
      'NORML points to lower teen use as regulated markets matured: age checks, testing and packaging rules replaced open street sales that never asked for ID.',
    href: articleHref('teen-use-op-ed'),
    caption: 'NORML op-ed \u00b7 November 2026'
  }
];

function charts() {
  return `
  <div class="chart-grid">
    <div class="chart" data-reveal>
      <h3>Handgrip strength difference vs. non-users</h3>
      <p>2,971 U.S. adults, NHANES 2011\u20132014. Combined handgrip, as reported.</p>
      <div class="chart-bars">
        <div class="bar">
          <div class="bar-plot">
            <div class="bar-fill" style="--h:0.95"><span class="bar-value">+7.5 kg</span></div>
          </div>
          <span class="bar-label">Unadjusted<br>comparison</span>
        </div>
        <div class="bar bar--alt">
          <div class="bar-plot">
            <div class="bar-fill" style="--h:0.34"><span class="bar-value">+2.5 kg</span></div>
          </div>
          <span class="bar-label">Adjusted<br>for health factors</span>
        </div>
      </div>
    </div>
    <div class="chart" data-reveal>
      <h3>Who the study looked at</h3>
      <p>Self-reported use in the past 30 days. Light use: 1\u20134 days. Heavy use: 5\u201330 days.</p>
      <div class="sample">
        <div class="sample-row">
          <span class="sample-label">Non-users</span>
          <span class="sample-track"><span class="sample-fill" style="--w:75.1%"></span></span>
          <b class="sample-value">75.1%</b>
        </div>
        <div class="sample-row">
          <span class="sample-label">Heavy users</span>
          <span class="sample-track"><span class="sample-fill" style="--w:15.6%"></span></span>
          <b class="sample-value">15.6%</b>
        </div>
        <div class="sample-row">
          <span class="sample-label">Light users</span>
          <span class="sample-track"><span class="sample-fill" style="--w:9.3%"></span></span>
          <b class="sample-value">9.3%</b>
        </div>
      </div>
    </div>
  </div>`;
}

export function html(data) {
  const science = getArticles().filter((article) => article.category === 'Science');
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Evidence desk</p>
    <h1 class="page-title" data-reveal>Science</h1>
    <p class="lede" data-reveal>What the studies actually found, separated from what everyone assumed they would find. Every figure links back to the paper or the publisher\u2019s summary.</p>
  </div>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">The numbers</p>
        <h2 class="section-title">Two findings worth reading twice</h2>
      </div>
    </div>
    ${charts()}
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Claims vs. evidence</p>
        <h2 class="section-title">What the research found</h2>
      </div>
      <p class="muted" style="max-width:32ch;font-size:0.82rem;line-height:1.6">Tap \u201cWhat the research found\u201d to flip each card.</p>
    </div>
    <div class="study-grid" id="study-grid">
      ${CLAIMS.map(
        (item) => `<div class="flip" data-flip-card>
          <div class="flip-inner">
            <div class="flip-face flip-front">
              <span class="flip-kicker">${esc(item.kicker)}</span>
              <h3>${esc(item.claim)}</h3>
              <p>${esc(item.caption)}</p>
              <div class="flip-foot">
                <button class="flip-btn" type="button" data-flip>What the research found
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
                </button>
              </div>
            </div>
            <div class="flip-face flip-back">
              <span class="flip-kicker">What the research found</span>
              <h3>${esc(item.finding)}</h3>
              <p>${esc(item.detail)}</p>
              <div class="flip-foot">
                <a class="btn btn--quiet" href="${item.href}">Read the story</a>
                <button class="flip-btn" type="button" data-flip>Back
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5M11 6l-6 6 6 6"/></svg>
                </button>
              </div>
            </div>
          </div>
        </div>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Science file</p>
        <h2 class="section-title">Stories in this issue</h2>
      </div>
      <a class="btn btn--quiet" href="#/">All stories</a>
    </div>
    <div class="card-grid">
      ${science.map((article) => cardHtml(article)).join('')}
    </div>
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>How to read this page:</b> figures are quoted as the studies and their publishers reported them. Nothing here is extrapolated, and no finding is described as settled beyond what its authors concluded.</p>
      <a class="btn btn--ghost" href="#/laws">The policy record</a>
    </div>
  </section>`;
}

let cleanups = [];

export function mount() {
  cleanups = [];
  const grid = document.getElementById('study-grid');
  const onClick = (event) => {
    const button = event.target.closest('[data-flip]');
    if (!button) return;
    const card = button.closest('[data-flip-card]');
    card.classList.toggle('is-flipped');
  };
  grid?.addEventListener('click', onClick);
  cleanups.push(() => grid?.removeEventListener('click', onClick));

  stagger(document);
  reveal(document);
  wireImages(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
