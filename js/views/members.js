import { SITE, supportLink } from '../config.js';
import { esc, formatDate, reveal, stagger } from '../ui.js';
import { newsletterHtml } from '../ads.js';
import { getLetters } from '../data.js';

function letterHtml(letter) {
  return `<article class="letter" data-reveal>
    <p class="letter-meta"><time datetime="${esc(letter.date)}">${esc(formatDate(letter.date))}</time></p>
    <h3 class="letter-title">${esc(letter.title)}</h3>
    ${(letter.body || []).map((paragraph) => `<p>${esc(paragraph)}</p>`).join('')}
  </article>`;
}

export function html() {
  const letters = getLetters();
  const open = Boolean(supportLink('monthly'));
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Members</p>
    <h1 class="page-title" data-reveal>The members’ edition</h1>
    <p class="lede" data-reveal>The Brief that members get first, and the monthly policy letter in full. Everything stays readable here: no sign-in, no meter, nothing locked away.</p>
    <p class="support-status" data-reveal>
      <span class="live-dot${open ? ' is-live' : ''}" aria-hidden="true"></span>
      ${open ? 'The members’ edition is being sent now.' : 'Memberships are being set up — the letters below are already published.'}
    </p>
  </div>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">The Brief</p><h2 class="section-title">What members get first</h2></div></div>
    <div class="board">
      <article class="board-card"><h3>Five stories, before the site</h3><p>The members’ edition of the Brief goes out with the five stories that moved cannabis policy that morning, at 7am Eastern.</p></article>
      <article class="board-card"><h3>Deadline alerts</h3><p>A hearing, a comment window or a floor vote lands in the edition a day before it reaches the calendar on the site.</p></article>
      <article class="board-card"><h3>The policy letter</h3><p>One letter a month on how the numbers here are counted and where the record is still unsettled. Every one is below.</p></article>
    </div>
    ${
      SITE.membersUrl
        ? `<p class="page-meta"><a class="btn btn--primary" href="${esc(SITE.membersUrl)}" target="_blank" rel="noopener">Open the members’ edition</a></p>`
        : '<p class="page-meta">The edition is delivered by the email platform once memberships open. The policy letters are published here in the meantime.</p>'
    }
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Archive</p><h2 class="section-title">The policy letters</h2></div></div>
    ${
      letters.length
        ? `<div class="letters">${letters.map(letterHtml).join('')}</div>`
        : '<p class="lede">The first letter is being written. When it is published it appears here in full.</p>'
    }
  </section>

  <section class="section">
    ${newsletterHtml('members')}
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>Membership pays for the reporting, not the access.</b> Every story, tracker and deadline is free whether you join or not.</p>
      <a class="btn btn--ghost" href="#/support">See what a membership includes</a>
    </div>
  </section>`;
}

export function mount() {
  stagger(document);
  reveal(document);
}

export function unmount() {}
