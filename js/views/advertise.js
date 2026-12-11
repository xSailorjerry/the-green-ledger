import { contactLink } from '../config.js';
import { esc, reveal, stagger } from '../ui.js';
import { getArticles, getFeedCount, getStates } from '../data.js';

const PACKAGES = [
  {
    name: 'Brief presenting sponsor',
    where: 'Top of The Brief, five mornings a week',
    detail: 'A named line above the five stories, plus a line in the email edition. One sponsor per month.',
    price: 'On request'
  },
  {
    name: 'States rail',
    where: 'The state tracker and its detail panel',
    detail: 'A labelled card beside the map, never inside a state note and never affecting a status.',
    price: 'On request'
  },
  {
    name: 'Deadline listing',
    where: 'The calendar and the home deadline rail',
    detail: 'Your hearing, comment window or event, listed with the same rules as everything else.',
    price: 'On request'
  },
  {
    name: 'Newsletter sponsorship',
    where: 'One slot in the daily email',
    detail: 'A short, plain-text line above the Brief. No tracking pixels, no third-party tags.',
    price: 'On request'
  },
  {
    name: 'Founding partner',
    where: 'Site-wide, for a year',
    detail: 'Support the publication without buying attention: a line on the About page and the founding readers list.',
    price: 'On request'
  }
];

const MAIL = contactLink('Advertising on The Green Ledger');

export function html() {
  const stories = getArticles().length;
  const states = getStates().length || 51;
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Advertise</p>
    <h1 class="page-title" data-reveal>Reach people who read the bills</h1>
    <p class="lede" data-reveal>Policy staff, lobbyists, operators, patients and reporters read this every morning. Sponsorship is sold directly, labelled, and kept separate from the reporting.</p>
  </div>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">The audience</p><h2 class="section-title">Who is here</h2></div></div>
    <div class="stat-band stat-band--inline">
      <div class="stat"><span class="stat-value">${esc(String(stories))}</span><span class="stat-label">Stories per issue</span></div>
      <div class="stat"><span class="stat-value">${esc(String(states))}</span><span class="stat-label">Jurisdictions tracked</span></div>
      <div class="stat"><span class="stat-value">30m</span><span class="stat-label">Wire refresh</span></div>
      <div class="stat"><span class="stat-value">${esc(String(getFeedCount()))}</span><span class="stat-label">Feeds read</span></div>
    </div>
    <p class="lede" style="margin-top:1rem">Reach and traffic figures are shared on request. No third-party ad tech runs here without consent, and no audience data is sold.</p>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Inventory</p><h2 class="section-title">What is available</h2></div></div>
    <div class="term-grid">
      ${PACKAGES.map(
        (pack) => `<article class="term-card" data-reveal>
          <h3>${esc(pack.name)}</h3>
          <p class="term-where">${esc(pack.where)}</p>
          <p>${esc(pack.detail)}</p>
          <p class="term-price">${esc(pack.price)}</p>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Ground rules</p><h2 class="section-title">The firewall</h2></div></div>
    <div class="board">
      <article class="board-card"><h3>Never in a story</h3><p>No sponsor appears inside a story body, a headline or an excerpt.</p></article>
      <article class="board-card"><h3>Never in the tracker</h3><p>No sponsor changes a state status, a bill status or a deadline date.</p></article>
      <article class="board-card"><h3>Always labelled</h3><p>Every paid placement carries a Sponsored label and a real link, never hidden in the layout.</p></article>
    </div>
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>Talk to us.</b> Tell us what you want to reach and we will send the rate card, the audience figures and the two-week notice period for any placement.</p>
      ${
        MAIL
          ? `<a class="btn btn--primary" href="${esc(MAIL)}">Email about sponsorship</a>`
          : '<span class="btn btn--quiet is-disabled">Contact address opening soon</span>'
      }
    </div>
  </section>`;
}

export function mount() {
  stagger(document);
  reveal(document);
}

export function unmount() {}
