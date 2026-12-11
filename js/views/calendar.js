import { getEvents } from '../data.js';
import { esc, reveal, stagger, articleHref, formatDate } from '../ui.js';

const KINDS = {
  effective: 'Takes effect',
  issued: 'Issued',
  session: 'Session',
  hearing: 'Hearing',
  deadline: 'Deadline'
};

let cleanups = [];

function issueNow(data) {
  const stamp = data.generatedAt ? new Date(data.generatedAt) : new Date();
  return Number.isNaN(stamp.getTime()) ? new Date() : stamp;
}

function countdown(event, now) {
  if (event.ongoing) return { label: 'Ongoing', tone: 'live' };
  if (!event.date) return { label: 'Date TBA', tone: 'muted' };
  const target = event.precision === 'month'
    ? new Date(`${event.date.slice(0, 7)}-01T00:00:00Z`)
    : new Date(`${event.date}T00:00:00Z`);
  const days = Math.ceil((target - now) / 86400000);
  if (days < 0) {
    const passed = Math.abs(days);
    return { label: `Passed ${passed} ${passed === 1 ? 'day' : 'days'} ago`, tone: 'passed' };
  }
  if (days === 0) return { label: 'Today', tone: 'soon' };
  if (days === 1) return { label: 'Tomorrow', tone: 'soon' };
  return { label: `In ${days} days`, tone: 'soon' };
}

function when(event) {
  if (event.ongoing) return 'Ongoing';
  if (event.precision === 'month') {
    const month = new Date(`${event.date.slice(0, 7)}-01T00:00:00Z`);
    return month.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  return formatDate(`${event.date}T00:00:00Z`);
}

function eventHtml(event, now) {
  const timer = countdown(event, now);
  return `<article class="deadline" data-kind="${esc(event.kind)}" data-reveal>
    <div class="deadline-when">
      <p class="deadline-date">${esc(when(event))}</p>
      <span class="deadline-count" data-tone="${esc(timer.tone)}">${esc(timer.label)}</span>
    </div>
    <div class="deadline-body">
      <p class="pill">${esc(KINDS[event.kind] || 'Date')}${event.who ? ` · ${esc(event.who)}` : ''}</p>
      <h3>${esc(event.title)}</h3>
      <p class="deadline-detail">${esc(event.detail)}</p>
      ${event.article ? `<a class="deadline-link" href="${articleHref(event.article)}">Read the story
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg></a>` : ''}
      ${event.date ? `<button class="deadline-ics" type="button" data-ics="${esc(event.id)}" title="Add this date to your calendar">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        <span>Add to calendar</span>
      </button>` : ''}
    </div>
  </article>`;
}

function icsStart(event) {
  const iso = event.precision === 'month' ? `${event.date}-01` : event.date;
  const start = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(start.getTime()) ? null : start;
}

function icsText(events) {
  const pad = (value) => String(value).padStart(2, '0');
  const stamp = (date) => `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}`;
  const clean = (value) => String(value).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//The Green Ledger//Deadlines//EN', 'CALSCALE:GREGORIAN'];

  events.forEach((event) => {
    if (!event.date) return;
    const start = icsStart(event);
    if (!start) return;
    const end = new Date(start.getTime() + 86400000);
    lines.push(
      'BEGIN:VEVENT',
      `UID:${event.id}@the-green-ledger`,
      `DTSTAMP:${stamp(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${stamp(start)}`,
      `DTEND;VALUE=DATE:${stamp(end)}`,
      `SUMMARY:${clean(event.title)}`,
      `DESCRIPTION:${clean(event.detail)}`,
      'END:VEVENT'
    );
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

function saveIcs(name, text) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

export function html(data) {
  const now = issueNow(data);
  const events = getEvents().slice();
  const dated = events.filter((event) => event.date).sort((a, b) => new Date(a.date) - new Date(b.date));
  const ongoing = events.filter((event) => event.ongoing);
  const upcoming = dated.filter((event) => new Date(`${event.date}T00:00:00Z`) >= new Date(new Date(now).toISOString().slice(0, 10)));
  const past = dated.filter((event) => !upcoming.includes(event));

  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>On the calendar</p>
    <h1 class="page-title" data-reveal>Deadlines &amp; decision dates</h1>
    <p class="lede" data-reveal>Effective dates, sessions and hearings reported in this issue, counted from the issue date of ${esc(formatDate(data.generatedAt))}. Download the lot as a calendar file.</p>
    <p class="calendar-actions" data-reveal>
      <button class="btn btn--primary" type="button" id="ical-download">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
        Download .ics
      </button>
      <span class="muted">Works with Calendar and Reminders</span>
    </p>
  </div>

  <section class="section">
    <div class="section-head">
      <div><p class="eyebrow">Ahead</p><h2 class="section-title">What is coming</h2></div>
      <p class="muted" style="max-width:34ch;font-size:0.82rem;line-height:1.6">Countdowns run from the issue date, not from today's clock.</p>
    </div>
    <div class="deadlines" id="deadline-list">
      ${upcoming.map((event) => eventHtml(event, now)).join('')}
      ${ongoing.map((event) => eventHtml(event, now)).join('')}
    </div>
  </section>

  ${
    past.length
      ? `<section class="section">
          <div class="section-head"><div><p class="eyebrow">Settled</p><h2 class="section-title">Already in effect</h2></div></div>
          <div class="deadlines deadlines--past">${past.map((event) => eventHtml(event, now)).join('')}</div>
        </section>`
      : ''
  }

  <section class="section">
    <div class="source-card">
      <p><b>Dates move.</b> Month-level entries do not have a confirmed day, and hearings can be rescheduled. Confirm any date before you act on it.</p>
      <a class="btn btn--ghost" href="#/bills">Bill tracker</a>
    </div>
  </section>`;
}

export function mount() {
  cleanups = [];
  const button = document.getElementById('ical-download');
  const onDownload = () => saveIcs('green-ledger-deadlines.ics', icsText(getEvents()));
  button?.addEventListener('click', onDownload);
  cleanups.push(() => button?.removeEventListener('click', onDownload));

  const onEventDownload = (event) => {
    const target = event.target.closest('[data-ics]');
    if (!target) return;
    const found = getEvents().find((entry) => entry.id === target.dataset.ics);
    if (!found) return;
    saveIcs(`${found.id}.ics`, icsText([found]));
  };
  document.addEventListener('click', onEventDownload);
  cleanups.push(() => document.removeEventListener('click', onEventDownload));

  stagger(document);
  reveal(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
