// Calendar files. The deadline view, a bill page and a state page all export the
// same event, and the same UID, so re-importing one updates a date rather than
// duplicating it. One delegated listener serves every download button.
import { getEvents } from './data.js';
import { esc } from './ui.js';

function icsStart(event) {
  const iso = event.precision === 'month' ? `${event.date}-01` : event.date;
  const start = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(start.getTime()) ? null : start;
}

export function icsText(events) {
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

export function saveIcs(name, text) {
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

export function icsButtonHtml(event) {
  if (!event || !event.date) return '';
  return `<button class="deadline-ics" type="button" data-ics="${esc(event.id)}" title="Add this date to your calendar">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10l5 5 5-5M5 20h14"/></svg>
    <span>Add to calendar</span>
  </button>`;
}

export function setupIcs() {
  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-ics]');
    if (!button) return;
    event.preventDefault();
    const found = getEvents().find((entry) => entry.id === button.dataset.ics);
    if (!found) return;
    saveIcs(`${found.id}.ics`, icsText([found]));
  });
}
