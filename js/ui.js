// Shared rendering helpers: escaping, editorial artwork, reveal + count animations,
// the saved-stories store, and the story card every view reuses.
import { isFresh } from './data.js';
import { isSince, lastVisit } from './visits.js';

const SAVED_KEY = 'greenledger.saved';

export function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[ch]));
}

export function reducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// Dates in the data are calendar days, not instants: reading them in UTC keeps
// "2026-12-11" on the 11th everywhere instead of sliding a day in the Americas.
export function formatDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

// A dated entry's label: a month-level entry has no day, so it says the month
// rather than inventing the first.
export function eventWhen(event) {
  if (!event) return '';
  if (event.ongoing) return 'Ongoing';
  if (!event.date) return 'Date TBA';
  if (event.precision === 'month') {
    const month = new Date(`${String(event.date).slice(0, 7)}-01T00:00:00Z`);
    if (Number.isNaN(month.getTime())) return '';
    return month.toLocaleDateString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
  }
  return formatDate(`${event.date}T00:00:00Z`);
}

export function relativeTime(iso) {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const diff = Date.now() - then;
  if (diff < 0) return formatDate(iso);
  const minutes = Math.round(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

export function articleHref(id) {
  return `#/article/${encodeURIComponent(id)}`;
}

export function slugFor(category) {
  return String(category).toLowerCase().replace(/[^a-z]+/g, '-');
}

/* ---------------------------------------------------------------- saved store */

function readSaved() {
  try {
    const parsed = JSON.parse(localStorage.getItem(SAVED_KEY) || '[]');
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

let savedIds = readSaved();

export function getSaved() {
  return savedIds.slice();
}

export function savedCount() {
  return savedIds.length;
}

export function isSaved(id) {
  return savedIds.includes(String(id));
}

export function toggleSaved(id) {
  const key = String(id);
  const nowSaved = !savedIds.includes(key);
  savedIds = nowSaved ? [key, ...savedIds] : savedIds.filter((entry) => entry !== key);
  try {
    localStorage.setItem(SAVED_KEY, JSON.stringify(savedIds));
  } catch {
    /* private mode: keep it in memory this session */
  }
  document.dispatchEvent(new CustomEvent('saved:change', { detail: { id: key, saved: nowSaved } }));
  return nowSaved;
}

export function onSavedChange(handler) {
  const listener = (event) => handler(event.detail);
  document.addEventListener('saved:change', listener);
  return () => document.removeEventListener('saved:change', listener);
}

/* ------------------------------------------------------------------- artwork */

function hashString(value) {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

const MARKS = ['leaf', 'molecule', 'dome', 'document'];

export function artStyle(id) {
  const hash = hashString(String(id));
  const hue = 104 + (hash % 58);
  const amber = 26 + ((hash >> 3) % 34);
  const angle = 96 + ((hash >> 7) % 96);
  return `--art-h1:${hue};--art-h2:${amber};--art-angle:${angle}deg;--art-variant:${MARKS[hash % MARKS.length]}`;
}

export function artVariant(id) {
  return MARKS[hashString(String(id)) % MARKS.length];
}

const MARK_SVG = {
  leaf: '<path d="M12 21c0-7 4-12 9-13-1 8-4 12-9 13z"/><path d="M12 21C8 14 4 11 3 5c6 1 8 5 9 9"/>',
  molecule: '<circle cx="6" cy="16" r="2.4"/><circle cx="18" cy="6" r="2.4"/><circle cx="18" cy="16" r="2.4"/><circle cx="6" cy="6" r="2.4"/><path d="M6 6 18 16M6 16 18 6"/>',
  dome: '<path d="M3 19h18M5 19V11a7 7 0 0 1 14 0v8M12 4v2M9.5 12.5V19M14.5 12.5V19"/>',
  document: '<path d="M6 3h8l4 4v14H6z"/><path d="M14 3v4h4M9 12h6M9 16h6"/>'
};

export function artHtml(article, extraClass = '', eager = false) {
  const variant = artVariant(article.id);
  const source = /^https?:\/\//i.test(article.image || '') ? article.image : '';
  const image = source
    ? `<img class="art-img" src="${esc(source)}" alt="" loading="${eager ? 'eager' : 'lazy'}" decoding="async" ${eager ? 'fetchpriority="high"' : ''} referrerpolicy="no-referrer">`
    : '';
  return `<div class="art ${source ? 'art--photo' : ''} ${extraClass}" style="${artStyle(article.id)}" data-variant="${variant}">
      <span class="art-wash" aria-hidden="true"></span>
      <span class="art-grid" aria-hidden="true"></span>
      <span class="art-mark" aria-hidden="true" data-parallax="0.045"><svg viewBox="0 0 24 24">${MARK_SVG[variant]}</svg></span>
      ${image}
    </div>`;
}

export function wireImages(root = document) {
  root.querySelectorAll('.art-img').forEach((img) => {
    const drop = () => {
      img.closest('.art')?.classList.add('art--failed');
      img.remove();
    };
    if (img.complete) {
      if (img.naturalWidth === 0) drop();
      else img.classList.add('is-loaded');
      return;
    }
    img.addEventListener('load', () => img.classList.add('is-loaded'), { once: true });
    img.addEventListener('error', drop, { once: true });
  });
}

/* ------------------------------------------------------------------ save button */

export function saveButtonHtml(article, label = 'Save story') {
  const on = isSaved(article.id);
  return `<button class="save-btn${on ? ' is-on' : ''}" type="button" data-save="${esc(article.id)}"
      aria-pressed="${on}" aria-label="${esc(label)}" title="${esc(on ? 'Saved' : label)}">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.8h12v17l-6-4.3-6 4.3z"/></svg>
    </button>`;
}

/* ---------------------------------------------------------------- story cards */

export function wrapTerms(text, terms, used = new Set()) {
  const source = String(text);
  const marks = [];

  terms.forEach((item) => {
    if (used.has(item.term)) return;
    const needle = item.term.toLowerCase();
    const index = source.toLowerCase().indexOf(needle);
    if (index < 0) return;
    const end = index + item.term.length;
    const overlaps = marks.some((mark) => index < mark.end && end > mark.start);
    if (overlaps) return;
    marks.push({ start: index, end, term: item.term });
    used.add(item.term);
  });

  marks.sort((a, b) => a.start - b.start);

  let out = '';
  let cursor = 0;
  marks.forEach((mark) => {
    out += esc(source.slice(cursor, mark.start));
    out += `<button class="term" type="button" data-term="${esc(mark.term)}">${esc(source.slice(mark.start, mark.end))}</button>`;
    cursor = mark.end;
  });
  out += esc(source.slice(cursor));
  return out;
}

export function dekText(article) {
  const norm = (value) =>
    String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const title = String(article.title || '');
  const source = String(article.source || '');
  const titleNorm = norm(title);
  let text = String(article.dek || '').trim();

  if (!text || (titleNorm && norm(text).startsWith(titleNorm))) {
    const firstParagraph = (article.body || []).find((paragraph) => paragraph && paragraph.length > 40);
    text = firstParagraph || '';
  }

  if (titleNorm && text && norm(text).startsWith(titleNorm)) {
    const index = text.toLowerCase().indexOf(title.toLowerCase().slice(0, Math.min(24, title.length)));
    if (index === 0) text = text.slice(title.length).trim();
  }

  if (source && text.toLowerCase().endsWith(source.toLowerCase())) {
    text = text.slice(0, -source.length).trim();
  }

  text = text.replace(/^[-–—:·\s]+/, '').replace(/\s+/g, ' ').trim();
  if (!text || (titleNorm && norm(text) === titleNorm)) return '';
  if (norm(text).length < 24) return '';
  return text.length > 168 ? `${text.slice(0, 158).replace(/\s+\S*$/, '')}…` : text;
}

/* -------------------------------------------------------------- reading aids */

// A reading time only where the body is real prose; an excerpt links out instead
// of claiming a length it does not have.
export function readingTime(article) {
  const paragraphs = Array.isArray(article?.body) ? article.body : [];
  const words = paragraphs.join(' ').trim().split(/\s+/).filter(Boolean).length;
  if (words < 60) return '';
  return `${Math.max(1, Math.round(words / 220))} min read`;
}

// A story is new when the live wire just brought it, or when it was published
// after the reader's last visit.
export function newForReader(article) {
  if (!article) return false;
  return isFresh(article.id) || isSince(article.publishedAt, lastVisit());
}

export function cardHtml(article, opts = {}) {
  const statePills = (article.states || []).map((code) => `<span class="pill pill--state">${esc(code)}</span>`).join('');
  const dek = dekText(article);
  const minutes = readingTime(article);
  return `<article class="card${opts.wide ? ' card--wide' : ''}" data-card-id="${esc(article.id)}" data-cat="${esc(article.category)}" data-reveal>
    <a class="card-link" href="${articleHref(article.id)}">
      ${artHtml(article)}
      <div class="card-body">
        <div class="card-top">
          <span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span>
          ${newForReader(article) ? '<span class="pill pill--new">New</span>' : ''}
          ${statePills}
        </div>
        <h3 class="card-title">${esc(article.title)}</h3>
        ${dek ? `<p class="card-dek">${esc(dek)}</p>` : ''}
        <p class="card-meta">${esc(article.source)} <span aria-hidden="true">·</span> <time datetime="${esc(article.publishedAt)}">${relativeTime(article.publishedAt)}</time>${minutes ? ` <span aria-hidden="true">·</span> ${esc(minutes)}` : ''}</p>
      </div>
    </a>
    ${saveButtonHtml(article)}
  </article>`;
}

export function leadHtml(article) {
  const dek = dekText(article);
  const states = (article.states || []).map((code) => `<span class="pill pill--state">${esc(code)}</span>`).join('');
  return `<article class="lead" data-card-id="${esc(article.id)}" data-reveal>
    <div class="lead-art">
      ${artHtml(article, '', true)}
      ${saveButtonHtml(article)}
    </div>
    <div class="lead-body">
      <p class="kicker">
        <span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span>
        ${newForReader(article) ? '<span class="pill pill--new">New</span>' : ''}
        ${states}
      </p>
      <h2 class="lead-title"><a href="${articleHref(article.id)}">${esc(article.title)}</a></h2>
      ${dek ? `<p class="lead-dek">${esc(dek)}</p>` : ''}
      <p class="lead-meta">By ${esc(article.author)} <span aria-hidden="true">·</span> ${esc(article.source)} <span aria-hidden="true">·</span> <time datetime="${esc(article.publishedAt)}">${relativeTime(article.publishedAt)}</time>${readingTime(article) ? ` <span aria-hidden="true">·</span> ${esc(readingTime(article))}` : ''}</p>
    </div>
  </article>`;
}

export function rowHtml(article) {
  const dek = dekText(article);
  const states = (article.states || []).map((code) => `<span class="pill pill--state">${esc(code)}</span>`).join('');
  return `<article class="row-card" data-card-id="${esc(article.id)}" data-reveal>
    <a class="row-link" href="${articleHref(article.id)}">
      <div class="row-body">
        <p class="kicker">
          <span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span>
          ${newForReader(article) ? '<span class="pill pill--new">New</span>' : ''}
          ${states}
        </p>
        <h3 class="row-title">${esc(article.title)}</h3>
        ${dek ? `<p class="row-dek">${esc(dek)}</p>` : ''}
        <p class="row-meta">${esc(article.source)} <span aria-hidden="true">·</span> <time datetime="${esc(article.publishedAt)}">${relativeTime(article.publishedAt)}</time></p>
        ${saveButtonHtml(article)}
      </div>
      <div class="row-art">${artHtml(article)}</div>
    </a>
  </article>`;
}

export function railCardHtml(article) {
  return `<article class="rail-card" data-card-id="${esc(article.id)}" data-reveal>
    <a href="${articleHref(article.id)}">
      <div class="rail-art">${artHtml(article)}</div>
      <p class="kicker"><span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span></p>
      <h3 class="rail-title">${esc(article.title)}</h3>
      <p class="rail-meta">${esc(article.source)} <span aria-hidden="true">·</span> <time datetime="${esc(article.publishedAt)}">${relativeTime(article.publishedAt)}</time></p>
    </a>
  </article>`;
}

/* -------------------------------------------------------------- motion helpers */

let revealObserver = null;

export function reveal(root = document) {
  const targets = root.querySelectorAll('[data-reveal]');
  if (reducedMotion()) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        revealObserver.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
  }
  // Reveal what is on screen, and what the reader has already scrolled past, at once:
  // a repaint should never leave the head of a page blank until it is scrolled again.
  const showInView = () => {
    const height = window.innerHeight;
    targets.forEach((el) => {
      if (el.classList.contains('is-in')) return;
      if (el.getBoundingClientRect().top < height + 120) el.classList.add('is-in');
    });
  };

  targets.forEach((el) => {
    if (!el.classList.contains('is-in')) revealObserver.observe(el);
  });
  showInView();
  window.requestAnimationFrame(showInView);
}

export function stagger(root = document, selector = '[data-reveal]') {
  root.querySelectorAll(selector).forEach((el, index) => {
    el.style.setProperty('--i', String(index % 12));
  });
}

// Keep the artwork's slow spin, but only run it where it can be seen.
let artObserver = null;

export function animateArt(root = document) {
  const targets = root.querySelectorAll('.art');
  if (!targets.length) return;
  if (reducedMotion()) {
    targets.forEach((el) => el.classList.add('is-animated'));
    return;
  }
  if (!artObserver) {
    artObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => entry.target.classList.toggle('is-animated', entry.isIntersecting));
    }, { rootMargin: '180px 0px' });
  }
  const viewport = window.innerHeight;
  targets.forEach((el) => {
    const rect = el.getBoundingClientRect();
    if (!el.classList.contains('is-animated') && rect.top < viewport + 180 && rect.bottom > -180) {
      el.classList.add('is-animated');
    }
    artObserver.observe(el);
  });
}

let countObserver = null;

export function countUps(root = document) {
  const targets = root.querySelectorAll('[data-count]');
  if (!targets.length) return;
  const finish = (el) => {
    el.textContent = String(el.dataset.count);
  };
  if (reducedMotion()) {
    targets.forEach(finish);
    return;
  }
  if (!countObserver) {
    countObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        countObserver.unobserve(el);
        if (el.classList.contains('is-counted')) return;
        el.classList.add('is-counted');
        const to = Number(el.dataset.count) || 0;
        const from = Number(el.dataset.countFrom) || 0;
        const duration = Number(el.dataset.countDuration) || 1100;
        const started = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - started) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(from + (to - from) * eased));
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });
    }, { threshold: 0.4 });
  }
  targets.forEach((el) => {
    countObserver.observe(el);
    // A frame budget can be lost to a throttled or backgrounded tab: land on the figure.
    window.setTimeout(() => {
      if (el.classList.contains('is-counted')) return;
      const rect = el.getBoundingClientRect();
      if (rect.bottom <= 0 || rect.top >= window.innerHeight) return;
      el.classList.add('is-counted');
      finish(el);
    }, 1400);
  });
}

export function parallaxOnScroll(root = document, selector = '[data-parallax]') {
  if (reducedMotion()) return () => {};
  let frame = 0;
  const apply = () => {
    frame = 0;
    root.querySelectorAll(selector).forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -200 || rect.top > window.innerHeight + 200) return;
      const speed = Number(el.dataset.parallax) || 0.08;
      const shift = (rect.top + rect.height / 2 - window.innerHeight / 2) * -speed;
      el.style.setProperty('--parallax-y', `${shift.toFixed(1)}px`);
    });
  };
  const onScroll = () => {
    if (!frame) frame = requestAnimationFrame(apply);
  };
  apply();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  return () => {
    window.removeEventListener('scroll', onScroll);
    window.removeEventListener('resize', onScroll);
    if (frame) cancelAnimationFrame(frame);
  };
}

/* --------------------------------------------------------------------- toast */

let toastTimer = 0;

export function toast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove('is-visible'), 2400);
}

/* ------------------------------------------------------- FLIP for filtered grids */

export function resetObservers() {
  if (revealObserver) {
    revealObserver.disconnect();
    revealObserver = null;
  }
  if (artObserver) {
    artObserver.disconnect();
    artObserver = null;
  }
  if (countObserver) {
    countObserver.disconnect();
    countObserver = null;
  }
}

export function flipGrid(container, mutate) {
  if (!container) {
    mutate();
    return;
  }
  if (reducedMotion()) {
    mutate();
    return;
  }
  const before = new Map();
  container.querySelectorAll('[data-card-id]').forEach((el) => {
    before.set(el.dataset.cardId, el.getBoundingClientRect());
  });
  mutate();
  container.querySelectorAll('[data-card-id]').forEach((el) => {
    const first = before.get(el.dataset.cardId);
    const last = el.getBoundingClientRect();
    if (!first) {
      el.animate(
        [{ opacity: 0, transform: 'translateY(18px) scale(.985)' }, { opacity: 1, transform: 'none' }],
        { duration: 420, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'both' }
      );
      return;
    }
    const dx = first.left - last.left;
    const dy = first.top - last.top;
    if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;
    el.animate(
      [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
      { duration: 460, easing: 'cubic-bezier(.22,.61,.36,1)' }
    );
  });
}
