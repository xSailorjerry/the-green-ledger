import { getTraffic, pathLabel } from '../data.js';
import { esc, reveal, stagger, formatDate } from '../ui.js';
import { analyticsCode, analyticsOn, countingHere, publishedHost } from '../analytics.js';
import { SITE } from '../config.js';

const PERIODS = [
  ['today', 'Today'],
  ['7d', '7 days'],
  ['30d', '30 days']
];

function statusLine() {
  if (!analyticsCode()) {
    return 'Counting is being set up: the counter code is not set yet, so nothing is loaded and nobody is counted.';
  }
  if (!analyticsOn()) {
    return 'Counting is switched off in this browser: the counter honours Do Not Track and Global Privacy Control.';
  }
  if (!publishedHost()) {
    return `Counting runs on the site${SITE.origin ? ` (${SITE.origin.replace(/^https?:\/\//, '')})` : ''} and its preview links, so visits to this host are not counted.`;
  }
  return 'Counting is on. Visits are counted without cookies, and Do Not Track is honoured.';
}

function emptyState() {
  return `<div class="empty-state">
    <h3>No traffic yet</h3>
    <p>${
      analyticsCode()
        ? 'The first visit appears after someone opens the site or its preview link, and this page is filled by the daily refresh.'
        : 'A GoatCounter code has to be set in js/config.js before visits are counted. Nothing is loaded on the site until then.'
    }</p>
  </div>`;
}

function barList(items, total) {
  if (!items || !items.length) return '<p class="muted">Nothing recorded for this period.</p>';
  const max = items.reduce((top, item) => Math.max(top, Number(item.visits) || 0), 1);
  return `<div class="traffic-bars">
    ${items
      .map((item) => {
        const visits = Number(item.visits) || 0;
        const share = max > 0 ? Math.round((visits / max) * 100) : 0;
        const percent = total > 0 ? Math.round((visits / total) * 100) : 0;
        return `<div class="traffic-row">
          <div class="traffic-row-head">
            <span class="traffic-name">${esc(pathLabel(item.path))}</span>
            <span class="traffic-count">${esc(String(visits))}</span>
          </div>
          <div class="traffic-track" aria-hidden="true"><span style="width:${share}%"></span></div>
          <p class="traffic-meta">${esc(item.path)} · ${esc(String(percent))}% of visits</p>
        </div>`;
      })
      .join('')}
  </div>`;
}

function simpleList(items) {
  if (!items || !items.length) return '<p class="muted">Nothing recorded for this period.</p>';
  const max = items.reduce((top, item) => Math.max(top, Number(item.visits) || 0), 1);
  return `<div class="traffic-simple">
    ${items
      .map((item) => {
        const visits = Number(item.visits) || 0;
        const share = max > 0 ? Math.round((visits / max) * 100) : 0;
        return `<div class="traffic-simple-row">
          <span class="traffic-name">${esc(item.name)}</span>
          <span class="traffic-simple-count">${esc(String(visits))}</span>
          <span class="traffic-simple-track" aria-hidden="true"><span style="width:${share}%"></span></span>
        </div>`;
      })
      .join('')}
  </div>`;
}

function dayStrip(days) {
  if (!days || !days.length) return '';
  const max = days.reduce((top, day) => Math.max(top, Number(day.visits) || 0), 1);
  return `<div class="traffic-days" aria-hidden="true">
    ${days
      .map((day) => {
        const visits = Number(day.visits) || 0;
        const height = max > 0 ? Math.max(4, Math.round((visits / max) * 100)) : 4;
        return `<span class="traffic-day" style="height:${height}%" title="${esc(day.date)}: ${esc(String(visits))} visits"></span>`;
      })
      .join('')}
  </div>`;
}

// GoatCounter counts visits, not pageviews: the first time a reader opens a
// page in a session counts, and reloading or returning to it does not.
function periodPanel(period, traffic) {
  const windowEntry = (traffic.windows || []).find((entry) => entry.key === period);
  const days = traffic.days || [];
  const today = days[days.length - 1] || { date: '', visits: 0 };

  const visits = period === 'today'
    ? Number(today.visits) || 0
    : Number(windowEntry?.visits) || 0;
  const pages = windowEntry?.pages || [];
  const counted = days.filter((day) => (Number(day.visits) || 0) > 0).length;
  const best = days.reduce((top, day) => Math.max(top, Number(day.visits) || 0), 0);

  return `<section class="section traffic-panel" data-period-panel="${esc(period)}"${period === '7d' ? '' : ' hidden'}>
    <div class="stat-band stat-band--inline">
      <div class="stat"><span class="stat-value">${esc(String(visits))}</span><span class="stat-label">Visits</span></div>
      <div class="stat"><span class="stat-value">${esc(String(pages.length))}</span><span class="stat-label">Pages opened</span></div>
      <div class="stat"><span class="stat-value">${esc(String(counted))}</span><span class="stat-label">Days counted</span></div>
      <div class="stat"><span class="stat-value">${esc(String(best))}</span><span class="stat-label">Best day</span></div>
    </div>

    ${
      period === 'today'
        ? `<p class="lede">Today so far, from the daily count. The page is filled once a day, so this figure can sit a few hours behind the live dashboard.</p>`
        : `<p class="lede">${
            windowEntry
              ? `From ${esc(formatDate(windowEntry.start))} to ${esc(formatDate(windowEntry.end))}.`
              : 'Nothing recorded for this period yet.'
          }</p>
        <div class="section-head" style="margin-top:1.6rem"><div><p class="eyebrow">Most read</p><h2 class="section-title">Pages</h2></div></div>
        ${barList(pages, visits)}

        <div class="traffic-grid">
          <div>
            <div class="section-head"><div><p class="eyebrow">Where from</p><h2 class="section-title">Referrers</h2></div></div>
            ${simpleList(windowEntry?.referrers)}
          </div>
          <div>
            <div class="section-head"><div><p class="eyebrow">On</p><h2 class="section-title">Devices</h2></div></div>
            ${simpleList(windowEntry?.browsers)}
            ${simpleList(windowEntry?.systems)}
          </div>
          <div>
            <div class="section-head"><div><p class="eyebrow">From</p><h2 class="section-title">Countries</h2></div></div>
            ${simpleList(windowEntry?.locations)}
          </div>
        </div>`
    }
  </section>`;
}

export function meta() {
  return {
    description: 'How many people read The Green Ledger, counted without cookies.'
  };
}

export function html() {
  const traffic = getTraffic();
  const code = analyticsCode();
  const days = traffic && Array.isArray(traffic.days) ? traffic.days.slice(-30) : [];
  // A file full of zeros is the same as no file: say nothing has been recorded.
  const hasVisits =
    days.some((entry) => (Number(entry.visits) || 0) > 0) ||
    (traffic?.windows || []).some((entry) => (Number(entry.visits) || 0) > 0);

  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Traffic</p>
      <h1 class="page-title" data-reveal>What gets read</h1>
      <p class="lede" data-reveal>Visits counted by GoatCounter: a visit is the first time someone opens a page, and reloading or coming back to it does not count again. No cookies, no personal profile, no cross-site tracking, and nothing is loaded when the browser asks not to be tracked. Bots are excluded and ad blockers hide some readers, so treat the numbers as close, not exact.</p>
      <p class="support-status" data-reveal>
        <span class="live-dot${countingHere() && code ? ' is-live' : ''}" aria-hidden="true"></span>
        ${esc(statusLine())}
      </p>
    </div>

    ${
      traffic && hasVisits
        ? `<section class="section">
            <div class="section-head">
              <div><p class="eyebrow">The last thirty days</p><h2 class="section-title">Daily visits</h2></div>
              <p class="muted">${esc(traffic.generatedAt ? `Counted for the site at ${formatDate(traffic.generatedAt)}` : '')}</p>
            </div>
            ${dayStrip(days)}
            <p class="page-meta">Last updated ${esc(traffic.generatedAt ? formatDate(traffic.generatedAt) : 'recently')}. Filled once a day by the site's own Action.</p>
          </section>

          <section class="section">
            <div class="filter-row filter-row--split">
              <p class="muted">Choose a period</p>
              <div class="filters" role="group" aria-label="Period">
                ${PERIODS.map(
                  ([key, label]) => `<button class="chip${key === '7d' ? ' is-active' : ''}" type="button" data-period="${key}">${esc(label)}</button>`
                ).join('')}
              </div>
            </div>
            ${PERIODS.map(([key]) => periodPanel(key, traffic)).join('')}
          </section>`
        : `<section class="section">${emptyState()}</section>`
    }

    <section class="section">
      <div class="source-card">
        <p><b>Counted, not watched.</b> GoatCounter stores daily totals — the page, the referrer, the browser, the system, the country, the language and the screen width — with no way to link one to another. It never stores an IP address, a full user agent, a cookie or a tracker ID, and nothing is shared with anyone else.</p>
        ${
          code
            ? `<a class="btn btn--ghost" href="https://${esc(code)}.goatcounter.com/" target="_blank" rel="noopener">Open the live dashboard</a>`
            : '<span class="btn btn--quiet is-disabled">Dashboard opens with the account</span>'
        }
      </div>
    </section>
  </div>`;
}

export function mount() {
  const chips = document.querySelectorAll('[data-period]');
  const panels = document.querySelectorAll('[data-period-panel]');

  const onPeriod = (event) => {
    const chip = event.target.closest('[data-period]');
    if (!chip) return;
    const wanted = chip.dataset.period;
    chips.forEach((el) => el.classList.toggle('is-active', el.dataset.period === wanted));
    panels.forEach((panel) => {
      const show = panel.dataset.periodPanel === wanted;
      panel.hidden = !show;
      if (show) reveal(panel);
    });
  };

  const group = document.querySelector('.filters[role="group"]');
  group?.addEventListener('click', onPeriod);

  stagger(document);
  reveal(document);
}

export function unmount() {}
