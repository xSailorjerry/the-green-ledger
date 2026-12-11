import { SITE, contactLink, contactLive } from '../config.js';
import { esc, reveal, stagger } from '../ui.js';

export function html() {
  const mail = contactLink('Corrections and tips');
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>About</p>
    <h1 class="page-title" data-reveal>A reader for the paperwork</h1>
    <p class="lede" data-reveal>The Green Ledger follows the bills, the guidance, the deadlines and the studies that decide how cannabis is actually regulated — and it says where every line came from.</p>
  </div>

  <section class="section policy">
    <h2>What it is</h2>
    <p>An independent daily reader. The wire refreshes every thirty minutes from Marijuana Moment, NORML, Bing News and Google News, and every item keeps its publisher, its link and its image credit. Alongside the wire sit the trackers: 51 jurisdictions, the bills in play, the deadline calendar, the glossary and the research desk.</p>

    <h2>How it is funded</h2>
    <p>By readers. Memberships pay for reporting time, the feed refresh and the tracker upkeep. Advertising and sponsorship are possible, are always labelled, and are kept out of the reporting. Every story stays free, and there is no paywall on the horizon.</p>

    <h2>Editorial standards</h2>
    <p>Attribute every claim to the publisher or document that made it. Quote in short form and link in full. Label opinion as opinion. Mark sponsored placements as sponsored. Correct errors in public on the <a href="#/sources">sources page</a> rather than quietly rewriting a story.</p>

    <h2>The firewall</h2>
    <p>Sponsors do not choose stories, do not see them early, do not appear inside a story body, and do not influence a state status, a bill status or a deadline date. If a sponsor ever becomes a subject of coverage, the placement is pulled.</p>

    <h2>How it is built</h2>
    <p>A zero-build static site: HTML, one stylesheet and ES modules. No framework, no server, no tracking by default. The feed pipeline runs in a public repository, and its health is reported on the sources page.</p>

    <h2>Who to write to</h2>
    <p>${contactLive()
      ? `Corrections, tips, sponsorship and permissions: <a href="${esc(mail)}">${esc(SITE.email)}</a>.`
      : 'Corrections, tips, sponsorship and permissions: a contact address is being set up. Until it exists, corrections are logged on the <a href="#/sources">sources page</a>.'}</p>

    <p class="policy-note">The Green Ledger is independent and is not a law firm, a lobbyist or a licensed operator.</p>
  </section>`;
}

export function mount() {
  stagger(document);
  reveal(document);
}

export function unmount() {}
