import { SITE, contactLink, contactLive } from '../config.js';
import { esc, reveal, stagger } from '../ui.js';

export function html() {
  const mail = contactLink('Terms question');
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Terms</p>
    <h1 class="page-title" data-reveal>The terms you are reading under</h1>
    <p class="lede" data-reveal>Plain terms for a free publication. Nothing here is legal advice, and nothing here gives you the right to republish someone else’s story.</p>
  </div>

  <section class="section policy">
    <h2>The publication</h2>
    <p>The Green Ledger is an independent news reader covering cannabis law, hemp and THC regulation. It is free to read. Membership adds the members’ edition of the Brief and the policy letter, and does not change what is published.</p>

    <h2>Not legal advice</h2>
    <p>Nothing on this site is legal advice. Bills, statuses, deadlines and comparison values are snapshots compiled from public reporting and guidance, and they change. Confirm anything you rely on with the primary source or a lawyer.</p>

    <h2>Other publishers’ material</h2>
    <p>Headlines, summaries, quotations and images belong to the publishers credited on each story. They are reproduced in short form with a link to the original. Reusing them elsewhere requires that publisher’s permission, not ours.</p>

    <h2>Advertising and sponsorship</h2>
    <p>Paid placements are labelled. Sponsors do not see stories before publication, do not influence tracker data, and are never placed inside a story body. Sponsored links carry <code>rel="sponsored"</code>.</p>

    <h2>Acceptable use</h2>
    <p>Read, quote with attribution and link freely. Do not scrape the site at a rate that degrades it for others, republish full stories, or present the publication as your own.</p>

    <h2>Visit counts</h2>
    <p>Visits on the published site are counted by GoatCounter without cookies or personal data. Do Not Track is honoured. The totals are aggregate, approximate, and described in the <a href="#/privacy">privacy policy</a>.</p>

    <h2>Availability and changes</h2>
    <p>The site is provided as it is, with no warranty of uninterrupted access. Feeds fail, hosts restart and statuses change. These terms may be updated; material changes are recorded in the changelog on the sources page.</p>

    <h2>Contact</h2>
    <p>${contactLive()
      ? `Corrections, permissions and questions: <a href="${esc(mail)}">${esc(SITE.email)}</a>.`
      : 'Corrections, permissions and questions: a contact address is being set up. Corrections are logged on the <a href="#/sources">sources page</a> in the meantime.'}</p>

    <p class="policy-note">Last updated December 2026.</p>
  </section>`;
}

export function mount() {
  stagger(document);
  reveal(document);
}

export function unmount() {}
