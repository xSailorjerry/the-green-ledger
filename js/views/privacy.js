import { SITE, contactLink, contactLive } from '../config.js';
import { esc, reveal, stagger } from '../ui.js';

export function html() {
  const mail = contactLink('Privacy question');
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Privacy</p>
    <h1 class="page-title" data-reveal>What this site knows about you</h1>
    <p class="lede" data-reveal>Short version: what you choose stays in your browser; the rest is the minimum needed to serve pages, send email and, if it is ever switched on, show a labelled ad.</p>
  </div>

  <section class="section policy">
    <h2>What we store in your browser</h2>
    <p>Your theme choice, saved stories, age confirmation, ad consent and whether you have seen the support prompt. These sit in <code>localStorage</code> on your device, never on our servers, and clearing site data removes them.</p>

    <h2>What the site loads from others</h2>
    <p>Pages are served by our host, fonts come from Google Fonts, and story images come from the publisher or from Bing News thumbnails. Those services see your IP address and user agent when their file is requested, as any website does.</p>

    <h2>Visit counts</h2>
    <p>Visits are counted by GoatCounter, and only on the site and its preview links. It stores daily totals of the page, the referrer, the browser, the system, the country, the language and the screen width, with no way to link one to another. It never stores your IP address, your full user agent, a cookie, a <code>localStorage</code> entry or a tracker ID, and nothing is shared with anyone else. When your browser sends Do Not Track or Global Privacy Control, nothing is counted and no counter script is loaded; you can read the totals at <a href="#/traffic">the traffic page</a>.</p>

    <h2>Advertising and cookies</h2>
    <p>Advertising is switched off, and the consent bar is only for an ad network: counting visits asks nothing. If a network is added, the bar appears first and no ad script runs until you accept. If you decline, the site continues without ads. We do not sell audience data, and we do not allow third-party tracking for sponsor reporting.</p>

    <h2>The newsletter</h2>
    <p>The daily email is handled by an email platform, not by this site. When you subscribe, that platform holds your address under its own privacy policy and gives you a one-click unsubscribe in every issue. We do not share the list.</p>

    <h2>Age</h2>
    <p>This is a cannabis policy publication, so we ask once whether you are 21 or older. The answer stays in your browser and is not sent anywhere.</p>

    <h2>Corrections and contact</h2>
    <p>${contactLive()
      ? `Write to <a href="${esc(mail)}">${esc(SITE.email)}</a>. Corrections to published stories are logged on the <a href="#/sources">sources page</a>.`
      : 'A contact address is being set up. Until it exists, corrections to published stories are logged on the <a href="#/sources">sources page</a>.'}</p>

    <p class="policy-note">Last updated December 2026. If this policy changes materially, the changelog on the sources page records it.</p>
  </section>`;
}

export function mount() {
  stagger(document);
  reveal(document);
}

export function unmount() {}
