import { SITE, contactLink, supportLink } from '../config.js';
import { esc, reveal, stagger, formatDate } from '../ui.js';
import { newsletterHtml } from '../ads.js';
import { getFeedCount, getLetters, getStates, getSupporters } from '../data.js';

const TIERS = [
  {
    key: 'free',
    name: 'Free',
    price: '$0',
    cadence: 'always',
    line: 'Every story, every tracker, every deadline. No meter, no paywall.',
    benefits: ['The full wire and every section', 'The complete state tracker', 'Deadlines with .ics export', 'The glossary and archives']
  },
  {
    key: 'monthly',
    name: 'Supporter',
    price: '$5',
    cadence: 'a month, or $48 a year',
    line: 'For readers who use this every day and want it to keep existing.',
    benefits: ['The members’ edition of the Brief', 'Deadline alerts before they hit the site', 'The monthly policy letter', 'A supporter line on the site']
  },
  {
    key: 'founding',
    name: 'Founding reader',
    price: '$120',
    cadence: 'once',
    line: 'The people who get a publication through its first year.',
    benefits: ['Everything in Supporter, for a year', 'Your name on the founding readers page', 'A vote on which state we track next', 'A direct line for corrections and tips']
  }
];

function tierAction(tier) {
  if (tier.key === 'free') return '<a class="btn btn--ghost" href="#/">Keep reading</a>';
  const href = supportLink(tier.key);
  if (href) {
    return `<a class="btn btn--primary" href="${esc(href)}" target="_blank" rel="noopener">Become a ${esc(tier.name.toLowerCase())}</a>`;
  }
  const mail = contactLink(`${tier.name} tier`);
  return mail
    ? `<a class="btn btn--ghost" href="${esc(mail)}">Ask about this tier</a>`
    : `<span class="btn btn--quiet is-disabled">${esc(tier.name)} tier opening soon</span>`;
}

function foundersHtml() {
  const supporting = getSupporters();
  const names = supporting.names || [];
  return `<section class="section">
    <div class="section-head"><div><p class="eyebrow">Founding readers</p><h2 class="section-title">The first names</h2></div></div>
    ${
      names.length
        ? `<ul class="supporters-list">${names.map((name) => `<li>${esc(name)}</li>`).join('')}</ul>`
        : `<p class="lede">${esc(supporting.note || 'Founding readers are listed here once memberships open.')}</p>`
    }
    <p class="page-meta">As of ${esc(supporting.asOf || 'this month')}.</p>
  </section>`;
}

function voteHtml() {
  const latest = getLetters()[0];
  return `<section class="section">
    <div class="section-head"><div><p class="eyebrow">The vote</p><h2 class="section-title">Where the tracker goes next</h2></div></div>
    <p class="lede">Founding readers pick the jurisdiction the tracker expands into. The ballot opens with the first members’ letter and stays open for a month.</p>
    ${
      SITE.pollUrl
        ? `<a class="btn btn--primary" href="${esc(SITE.pollUrl)}" target="_blank" rel="noopener">Open the current ballot</a>`
        : '<span class="btn btn--quiet is-disabled">Ballot opens with the first letter</span>'
    }
    ${latest ? `<p class="page-meta">Letters so far: <a href="#/members">${esc(latest.title)}</a>, ${esc(formatDate(latest.date))}.</p>` : ''}
  </section>`;
}

export function html() {
  const feedCount = getFeedCount();
  const stateCount = getStates().length || 51;
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Support</p>
    <h1 class="page-title" data-reveal>Free to read, paid for by readers</h1>
    <p class="lede" data-reveal>There is no paywall and there never will be. Memberships pay for the reporting time, the feed refresh and the deadlines. Advertising, when it arrives, is labelled and kept away from the headlines.</p>
    <p class="support-status" data-reveal>
      <span class="live-dot${supportLink('monthly') ? ' is-live' : ''}" aria-hidden="true"></span>
      ${supportLink('monthly') ? 'Memberships are open.' : 'Memberships are being set up — the list below is what they will include.'}
    </p>
  </div>

  <section class="section">
    <div class="tier-grid">
      ${TIERS.map(
        (tier) => `<article class="tier${tier.key === 'monthly' ? ' tier--feature' : ''}" data-reveal>
          <p class="eyebrow">${esc(tier.name)}</p>
          <p class="tier-price">${esc(tier.price)} <span>${esc(tier.cadence)}</span></p>
          <p class="tier-line">${esc(tier.line)}</p>
          <ul class="tier-list">
            ${tier.benefits.map((benefit) => `<li>${esc(benefit)}</li>`).join('')}
          </ul>
          ${tierAction(tier)}
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Where it goes</p><h2 class="section-title">What your money pays for</h2></div></div>
    <div class="board">
      <article class="board-card"><h3>Reporting time</h3><p>Reading the bills, the guidance and the studies, and writing the Brief every weekday.</p></article>
      <article class="board-card"><h3>The wire refresh</h3><p>${esc(String(feedCount))} feeds, every half hour, with images resolved and duplicates merged, running on GitHub Actions.</p></article>
      <article class="board-card"><h3>The trackers</h3><p>${esc(String(stateCount))} jurisdictions, the bill list, the deadline calendar and the comparison data, checked by hand.</p></article>
    </div>
  </section>

  ${foundersHtml()}

  ${voteHtml()}

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Already a member</p><h2 class="section-title">The members’ edition</h2></div></div>
    <p class="lede">The Brief’s members’ edition and every policy letter sit in one place, with no sign-in while memberships are being set up.</p>
    <a class="btn btn--ghost" href="#/members">Read the members’ edition</a>
  </section>

  <section class="section">
    ${newsletterHtml('support')}
  </section>

  <section class="section">
    <div class="section-head"><div><p class="eyebrow">Questions</p><h2 class="section-title">Before you chip in</h2></div></div>
    <div class="explainers">
      <div class="explainer" data-explainer-item>
        <button class="explainer-head" type="button" data-explainer aria-expanded="false" aria-controls="support-faq-1">
          <span>Does my money buy coverage?</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>
        <div class="explainer-body" id="support-faq-1"><div class="explainer-inner"><div><p>No. Members get the Brief first and the policy letter, never a say over what is reported or how a state is described.</p></div></div></div>
      </div>
      <div class="explainer" data-explainer-item>
        <button class="explainer-head" type="button" data-explainer aria-expanded="false" aria-controls="support-faq-2">
          <span>What if I stop?</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>
        <div class="explainer-body" id="support-faq-2"><div class="explainer-inner"><div><p>Cancel in one click. The site stays free either way, and nothing you saved or read disappears.</p></div></div></div>
      </div>
      <div class="explainer" data-explainer-item>
        <button class="explainer-head" type="button" data-explainer aria-expanded="false" aria-controls="support-faq-3">
          <span>Why not just run ads?</span>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
        </button>
        <div class="explainer-body" id="support-faq-3"><div class="explainer-inner"><div><p>Google restricts cannabis content, so mainstream ads pay little or nothing here. Endemic ads and sponsors are possible and labelled, but reader support is the honest base.</p></div></div></div>
      </div>
    </div>
  </section>`;
}

export function mount() {
  const buttons = document.querySelectorAll('[data-explainer]');
  const onClick = (event) => {
    const button = event.currentTarget;
    const item = button.closest('[data-explainer-item]');
    const open = item.classList.toggle('is-open');
    button.setAttribute('aria-expanded', String(open));
  };
  buttons.forEach((button) => button.addEventListener('click', onClick));
  stagger(document);
  reveal(document);
}
