import { SITE } from './config.js';
import { loadData, mergeWire, getTerms, search, STATUS_META } from './data.js';
import { loadWire, startPolling, wireLabel, wireState, wireAge } from './live.js';
import { start, currentRoute, go } from './router.js';
import { setupTheme } from './theme.js';
import { setupConsent } from './consent.js';
import { setupAds, setupMonetization } from './ads.js';
import { setupDrawer } from './drawer.js';
import { setupShare } from './share.js';
import { setupTextSize } from './textsize.js';
import { startVisits } from './visits.js';
import { setMeta } from './meta.js';
import { setupIcs } from './ics.js';
import { setupAnalytics, countPage } from './analytics.js';
import * as home from './views/home.js';
import * as wireView from './views/wire.js';
import * as laws from './views/laws.js';
import * as bills from './views/bills.js';
import * as states from './views/states.js';
import * as calendar from './views/calendar.js';
import * as science from './views/science.js';
import * as compare from './views/compare.js';
import * as glossary from './views/glossary.js';
import * as sources from './views/sources.js';
import * as support from './views/support.js';
import * as members from './views/members.js';
import * as advertise from './views/advertise.js';
import * as about from './views/about.js';
import * as privacy from './views/privacy.js';
import * as terms from './views/terms.js';
import * as article from './views/article.js';
import * as bill from './views/bill.js';
import * as state from './views/state.js';
import * as topic from './views/topic.js';
import * as publisher from './views/publisher.js';
import * as searchView from './views/search.js';
import * as since from './views/since.js';
import * as changes from './views/changes.js';
import * as traffic from './views/traffic.js';
import {
  esc,
  articleHref,
  reveal,
  stagger,
  animateArt,
  countUps,
  wireImages,
  resetObservers,
  reducedMotion,
  toggleSaved,
  savedCount,
  toast
} from './ui.js';

const views = {
  home,
  wire: wireView,
  laws,
  bills,
  states,
  calendar,
  science,
  compare,
  glossary,
  sources,
  support,
  members,
  advertise,
  about,
  privacy,
  terms,
  search: searchView,
  since,
  changes,
  traffic,
  bill,
  state,
  topic,
  publisher,
  article
};

const TITLES = {
  home: 'The Green Ledger \u2014 Cannabis law, hemp policy, and the science in between',
  wire: 'The Wire \u2014 The Green Ledger',
  laws: 'Laws & Regulation \u2014 The Green Ledger',
  bills: 'Bill tracker \u2014 The Green Ledger',
  states: 'States \u2014 The Green Ledger',
  calendar: 'Deadlines \u2014 The Green Ledger',
  science: 'Science \u2014 The Green Ledger',
  compare: 'Compare states \u2014 The Green Ledger',
  glossary: 'Glossary \u2014 The Green Ledger',
  sources: 'Sources & corrections \u2014 The Green Ledger',
  support: 'Support the Ledger',
  members: 'The members\u2019 edition \u2014 The Green Ledger',
  advertise: 'Advertise \u2014 The Green Ledger',
  about: 'About \u2014 The Green Ledger',
  privacy: 'Privacy \u2014 The Green Ledger',
  terms: 'Terms \u2014 The Green Ledger',
  search: 'Search \u2014 The Green Ledger',
  since: 'Since your last visit \u2014 The Green Ledger',
  changes: 'Tracker changes \u2014 The Green Ledger',
  traffic: 'Traffic \u2014 The Green Ledger',
  bill: 'Bill \u2014 The Green Ledger',
  state: 'State \u2014 The Green Ledger',
  topic: 'Topic \u2014 The Green Ledger',
  publisher: 'Publisher \u2014 The Green Ledger'
};

let currentView = null;
let currentRouteName = 'home';
let renderToken = 0;
let stopPolling = null;
let activeTransition = null;
let hasPainted = false;

/* ------------------------------------------------------- view transition glue */

function runPaint(paint, animate) {
  if (!animate || !document.startViewTransition || reducedMotion() || document.hidden) {
    paint();
    return;
  }

  // iOS caps the size of the snapshot a transition can take. On a very tall page
  // that shows up as a black frame, so fade the new view in without a snapshot.
  const tooTall = document.documentElement.scrollHeight > window.innerHeight * 5;

  if (activeTransition) {
    try {
      activeTransition.skipTransition();
    } catch {
      /* already finished */
    }
    activeTransition = null;
  }

  if (tooTall) {
    paint();
    const main = document.getElementById('app');
    if (main && !reducedMotion()) {
      main.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
    }
    return;
  }

  const transition = document.startViewTransition(paint);
  activeTransition = transition;
  transition.finished
    .catch(() => {})
    .finally(() => {
      if (activeTransition === transition) activeTransition = null;
    });
}

/* --------------------------------------------------------------------- chrome */

// A detail page still marks the section it belongs to in the navigation.
const SECTION_OF = {
  bill: 'bills',
  state: 'states',
  publisher: 'wire'
};

function setActiveNav(route) {
  const active = SECTION_OF[route.name] || route.name;
  document.querySelectorAll('[data-route]').forEach((link) => {
    const isActive = link.dataset.route === active;
    link.classList.toggle('is-active', isActive);
    if (isActive) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
}

function updateDateline(data) {
  const el = document.getElementById('dateline-date');
  if (!el) return;
  // The issue date is the one the data was generated on, read in UTC like every
  // other date on the site, so the masthead and the calendar cannot disagree.
  const issue = data?.generatedAt || data?.articles?.[0]?.publishedAt;
  const date = issue ? new Date(issue) : new Date();
  const safe = Number.isNaN(date.getTime()) ? new Date() : date;
  el.textContent = safe.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  });
}

// The head describes the view that is on screen, using what the view declares for
// itself and nothing left over from the view before it.
function syncHead(view, data, route) {
  const title = typeof view.title === 'function' ? view.title(data, route) : TITLES[route.name] || TITLES.home;
  let extra = {};
  if (typeof view.meta === 'function') {
    try {
      extra = view.meta(data, route) || {};
    } catch (error) {
      console.error('Could not build the page meta', route.name, error);
      extra = {};
    }
  }
  setMeta({
    title,
    description: extra.description || '',
    image: extra.image || '',
    type: extra.type || (route.name === 'article' ? 'article' : 'website'),
    url: `${location.origin}${location.pathname}${location.hash || '#/'}`,
    jsonLd: extra.jsonLd || null
  });
}

function updateProgress() {
  const bar = document.getElementById('page-progress');
  if (!bar) return;
  const articleEl = document.querySelector('.article');
  let ratio = 0;
  if (articleEl) {
    const rect = articleEl.getBoundingClientRect();
    const startY = window.scrollY + rect.top;
    const endY = startY + rect.height - window.innerHeight * 0.5;
    ratio = (window.scrollY + window.innerHeight * 0.25 - startY) / Math.max(1, endY - startY);
  } else {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    ratio = max > 0 ? window.scrollY / max : 0;
  }
  bar.style.width = `${(Math.max(0, Math.min(1, ratio)) * 100).toFixed(2)}%`;
}

function updateSavedCount() {
  const el = document.getElementById('saved-count');
  if (!el) return;
  const count = savedCount();
  el.textContent = String(count);
  el.classList.toggle('is-empty', count === 0);
}

function syncSaveButtons(id, saved) {
  document.querySelectorAll(`[data-save="${id}"]`).forEach((button) => {
    button.classList.toggle('is-on', saved);
    button.setAttribute('aria-pressed', String(saved));
    button.setAttribute('title', saved ? 'Saved' : 'Save story');
    button.setAttribute('aria-label', saved ? 'Saved' : 'Save story');
    const label = button.querySelector('span');
    if (label) label.textContent = saved ? 'Saved' : 'Save story';
  });
}

function updateLiveChrome() {
  const label = document.getElementById('live-label');
  if (label) label.textContent = wireLabel();
  const chip = document.getElementById('live-chip');
  if (chip) {
    // The page repolls every few minutes; if it has stopped succeeding, say so on the chip.
    const minutesSince = Math.round(wireAge() / 60000);
    const stale = wireState.ok && minutesSince > 15;
    chip.classList.toggle('is-live', wireState.ok);
    chip.classList.toggle('is-stale', stale);
    chip.setAttribute('title', stale
      ? `The wire file has not refreshed in ${minutesSince} minutes; showing the last copy read`
      : wireState.ok ? 'Reading the live wire file' : 'Bundled snapshot');
  }
  const wireStatus = document.getElementById('wire-status');
  if (wireStatus) wireStatus.textContent = wireLabel();
  const dot = wireStatus?.parentElement?.querySelector('.live-dot');
  if (dot) dot.classList.toggle('is-live', wireState.ok);
  const homeLabel = document.getElementById('home-wire-label');
  if (homeLabel) homeLabel.textContent = wireLabel();
}

/* -------------------------------------------------------------------- palette */

function setupPalette() {
  const dialog = document.getElementById('palette');
  const input = document.getElementById('palette-input');
  const results = document.getElementById('palette-results');
  if (!dialog || !input || !results) return;

  let items = [];
  let activeIndex = 0;

  const highlight = (text, query) => {
    if (!query) return esc(text);
    const index = text.toLowerCase().indexOf(query.toLowerCase());
    if (index < 0) return esc(text);
    return `${esc(text.slice(0, index))}<mark>${esc(text.slice(index, index + query.length))}</mark>${esc(text.slice(index + query.length))}`;
  };

  const paint = () => {
    const query = input.value.trim();
    const findings = search(query);
    items = [
      ...(query ? [{
        kind: 'Search',
        title: `Everything matching \u201c${query}\u201d`,
        sub: 'Stories, bills, states, topics, terms',
        href: `#/search?q=${encodeURIComponent(query)}`
      }] : []),
      ...findings.articles.map((entry) => ({
        kind: 'Story',
        title: entry.title,
        sub: entry.category,
        href: articleHref(entry.id)
      })),
      ...findings.states.map((entry) => ({
        kind: 'State',
        title: entry.name,
        sub: STATUS_META[entry.status].short,
        href: `#/states?id=${entry.code}`
      })),
      ...(findings.bills || []).map((entry) => ({
        kind: 'Bill',
        title: entry.title,
        sub: `${entry.state} ${entry.chamber}`,
        href: entry.article ? articleHref(entry.article) : `#/bills?state=${entry.state}`
      })),
      ...(findings.terms || []).map((entry) => ({
        kind: 'Term',
        title: entry.term,
        sub: 'Glossary',
        href: '#/glossary'
      }))
    ];
    if (!items.length) {
      results.innerHTML = `<li class="palette-empty">No results for \u201c${esc(query)}\u201d. Try a state, a source, a bill, or a term.</li>`;
      return;
    }
    if (activeIndex >= items.length) activeIndex = 0;
    results.innerHTML = items
      .map(
        (item, index) => `<li class="palette-item${index === activeIndex ? ' is-active' : ''}" role="option"
          aria-selected="${index === activeIndex}" data-index="${index}">
          <span class="palette-kind">${item.kind}</span>
          <span class="palette-title">${highlight(item.title, query)}</span>
          <span class="palette-sub">${esc(item.sub)}</span>
        </li>`
      )
      .join('');
  };

  const open = () => {
    if (dialog.open) return;
    input.value = '';
    activeIndex = 0;
    paint();
    dialog.showModal();
    requestAnimationFrame(() => input.focus());
  };

  const close = () => dialog.close();

  const choose = (index) => {
    const item = items[index];
    if (!item) return;
    close();
    go(item.href);
  };

  document.getElementById('search-btn')?.addEventListener('click', open);
  document.getElementById('palette-close')?.addEventListener('click', close);

  input.addEventListener('input', () => {
    activeIndex = 0;
    paint();
  });

  input.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!items.length) return;
      activeIndex = (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      paint();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      choose(activeIndex);
    }
  });

  results.addEventListener('click', (event) => {
    const row = event.target.closest('[data-index]');
    if (!row) return;
    choose(Number(row.dataset.index));
  });

  results.addEventListener('mousemove', (event) => {
    const row = event.target.closest('[data-index]');
    if (!row) return;
    const index = Number(row.dataset.index);
    if (index === activeIndex) return;
    activeIndex = index;
    results.querySelectorAll('[data-index]').forEach((el) => {
      const active = Number(el.dataset.index) === activeIndex;
      el.classList.toggle('is-active', active);
      el.setAttribute('aria-selected', String(active));
    });
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) close();
  });

  window.addEventListener('keydown', (event) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || '');
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      dialog.open ? close() : open();
      return;
    }
    if (event.key === '/' && !typing && !dialog.open) {
      event.preventDefault();
      open();
    }
  });
}

/* --------------------------------------------------------------- glossary pop */

function setupTerms() {
  const pop = document.getElementById('term-pop');
  const title = document.getElementById('term-pop-title');
  const definition = document.getElementById('term-pop-def');
  const link = document.getElementById('term-pop-link');
  if (!pop || !title || !definition || !link) return;

  const hide = () => {
    pop.hidden = true;
  };

  document.getElementById('term-pop-close')?.addEventListener('click', hide);

  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('.term');
    if (!trigger) {
      if (!event.target.closest('#term-pop')) hide();
      return;
    }
    event.preventDefault();
    const term = getTerms().find((item) => item.term === trigger.dataset.term);
    if (!term) return;

    title.textContent = term.term;
    definition.textContent = term.definition;
    if (term.see) {
      link.href = articleHref(term.see);
      link.hidden = false;
    } else {
      link.hidden = true;
    }

    const rect = trigger.getBoundingClientRect();
    const width = Math.min(360, window.innerWidth - 24);
    pop.style.width = `${width}px`;
    pop.style.left = `${Math.max(12, Math.min(rect.left, window.innerWidth - width - 12))}px`;
    const below = window.innerHeight - rect.bottom;
    pop.style.top = `${below > 210 ? rect.bottom + 10 : Math.max(12, rect.top - 200)}px`;
    pop.hidden = false;
  });

  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') hide();
  });
  window.addEventListener('scroll', hide, { passive: true });
}

function setupMore() {
  const sheet = document.getElementById('more-sheet');
  const button = document.getElementById('more-btn');
  const scrim = document.getElementById('more-scrim');
  if (!sheet || !button) return;

  const bodyOf = () => sheet.querySelector('.sheet-body');

  button.addEventListener('click', () => {
    if (sheet.open) return;
    // Opened without the modal focus step, so the page behind never scrolls to it.
    sheet.show();
    if (scrim) scrim.hidden = false;
    document.documentElement.classList.add('is-sheet-open');
    const body = bodyOf();
    if (body) body.scrollTop = 0;
    // The fade at the bottom of the list only appears when there is more below it.
    const inner = sheet.querySelector('.sheet-inner');
    if (inner) inner.classList.toggle('has-overflow', body ? body.scrollHeight > body.clientHeight + 4 : false);
    window.requestAnimationFrame(() => {
      if (inner && body) inner.classList.toggle('has-overflow', body.scrollHeight > body.clientHeight + 4);
    });
    button.setAttribute('aria-expanded', 'true');
  });

  const close = () => {
    if (sheet.open) sheet.close();
  };

  document.getElementById('more-close')?.addEventListener('click', close);
  scrim?.addEventListener('click', close);
  sheet.addEventListener('close', () => {
    if (scrim) scrim.hidden = true;
    document.documentElement.classList.remove('is-sheet-open');
    button.setAttribute('aria-expanded', 'false');
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && sheet.open) close();
  });

  // Any link inside the sheet closes it, whether or not it existed when this ran,
  // and so does a hash change from anywhere else.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a');
    if (link && sheet.contains(link)) close();
  });
  window.addEventListener('hashchange', close);
}

function setupChrome() {
  setupTheme();
  setupMore();
  setupConsent();
  setupPalette();
  setupTerms();
  setupShare();
  setupTextSize();
  setupIcs();
  setupAnalytics();

  const nav = document.getElementById('nav');
  const onNavScroll = () => {
    if (nav) nav.classList.toggle('is-compact', window.scrollY > 56);
  };
  onNavScroll();
  window.addEventListener('scroll', onNavScroll, { passive: true });
  setupDrawer();

  document.getElementById('saved-btn')?.addEventListener('click', () => {
    go('#/?filter=saved');
  });

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-save]');
    if (!button) return;
    event.preventDefault();
    const id = button.dataset.save;
    const saved = toggleSaved(id);
    syncSaveButtons(id, saved);
    updateSavedCount();
    toast(saved ? 'Saved to your shelf' : 'Removed from your shelf');
  });

  document.addEventListener('saved:change', updateSavedCount);

  const glow = document.getElementById('cursor-glow');
  if (glow && window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', (event) => {
      glow.style.setProperty('--mx', `${event.clientX}px`);
      glow.style.setProperty('--my', `${event.clientY}px`);
    }, { passive: true });
  }

  const year = document.getElementById('footer-year');
  if (year) year.textContent = String(new Date().getFullYear());

  updateLiveChrome();
  window.setInterval(updateLiveChrome, 60000);
}

/* -------------------------------------------------------------------- routing */

function syncLive(route) {
  if (stopPolling) {
    stopPolling();
    stopPolling = null;
  }
  updateLiveChrome();
  if (route.name !== 'home' && route.name !== 'wire') return;

  stopPolling = startPolling((live) => {
    const fresh = mergeWire(live);
    updateLiveChrome();
    if (fresh.length) {
      toast(`${fresh.length} new ${fresh.length === 1 ? 'story' : 'stories'} from the wire`);
      render(currentRoute(), { fromLive: true });
    }
  });
}

function showError(error) {
  const main = document.getElementById('app');
  if (!main) return;
  const message = error && error.message ? error.message : String(error);
  main.innerHTML = `<div class="page-head">
    <p class="eyebrow">Something broke</p>
    <h1 class="page-title">This view could not finish rendering</h1>
    <p class="lede">${esc(message)}</p>
    <p style="margin-top:1.4rem"><a class="btn btn--primary" id="error-reload" href="#/">Back to the front page</a></p>
  </div>`;
  document.getElementById('error-reload')?.addEventListener('click', () => location.reload());
}

function revealFallback() {
  window.setTimeout(() => {
    document.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 1.6) el.classList.add('is-in');
    });
  }, 1100);
}

async function render(route, options = {}) {
  const token = ++renderToken;

  // An older address for a state page still lands on the page itself.
  if (route.name === 'states' && route.query?.get('id')) {
    go(`#/states/${encodeURIComponent(route.query.get('id').toUpperCase())}`);
    return;
  }

  const data = await loadData();
  if (token !== renderToken) return;

  const view = views[route.name] || views.home;
  if (currentView && typeof currentView.unmount === 'function') currentView.unmount();

  let markup;
  try {
    markup = view.html(data, route);
  } catch (error) {
    console.error('Could not render view', route.name, error);
    showError(error);
    return;
  }

  const main = document.getElementById('app');

  const paint = () => {
    resetObservers();
    main.innerHTML = markup;
    main.className = `app view view--${route.name}`;
    currentView = view;
    currentRouteName = route.name;
    try {
      if (typeof view.mount === 'function') view.mount(data, route);
    } catch (error) {
      console.error('Could not mount view', route.name, error);
      toast('Part of this page did not load');
    }
    stagger(main);
    reveal(main);
    animateArt(main);
    countUps(main);
    wireImages(main);
    document.title = typeof view.title === 'function' ? view.title(data, route) : TITLES[route.name] || TITLES.home;
    syncHead(view, data, route);
    setActiveNav(route);
    updateDateline(data);
    updateSavedCount();
    updateLiveChrome();
    if (!options.fromLive) {
      scrollToTop();
      countPage(route);
    }
    reveal(main);
    updateProgress();
    revealFallback();
    syncLive(route);
  };

  const guarded = () => {
    try {
      paint();
    } catch (error) {
      console.error('Could not paint view', route.name, error);
      showError(error);
    }
  };

  runPaint(guarded, hasPainted && !options.fromLive);
  hasPainted = true;
}

// A view opens at the top. WebKit also restores a visited hash entry's offset a
// moment after the paint, so the top is set again once that has come and gone.
function scrollToTop() {
  const top = () => window.scrollTo(0, 0);
  top();
  window.requestAnimationFrame(top);
  window.setTimeout(top, 140);
}

async function init() {
  setupChrome();
  // The previous visit is read before this one is stamped, so "since your last
  // visit" is what changed between the two.
  startVisits();
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  window.addEventListener('keydown', (event) => {
    // Focus rings are for the keyboard; a tap should leave the layout alone.
    if (event.key === 'Tab') document.documentElement.classList.add('is-keyboard');
  });
  window.addEventListener('error', (event) => {
    if (!document.querySelector('.view .front, .view .page-head')) showError(event.error || event.message);
  });
  window.addEventListener('unhandledrejection', (event) => {
    if (!document.querySelector('.view .front, .view .page-head')) showError(event.reason);
  });

  try {
    await loadData();
  } catch (error) {
    const main = document.getElementById('app');
    if (main) {
      main.innerHTML = `<div class="page-head">
        <p class="eyebrow">Offline</p>
        <h1 class="page-title">The newsroom did not load</h1>
        <p class="lede">${esc(error.message)}. Check the connection and reload the page.</p>
      </div>`;
    }
    return;
  }
  updateSavedCount();
  await setupMonetization();
  setupAds();
  start(render);
  window.setTimeout(() => document.documentElement.classList.add('is-ready'), 1800);
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress, { passive: true });

  window.setTimeout(async () => {
    const live = await loadWire();
    updateLiveChrome();
    const fresh = mergeWire(live);
    if (fresh.length) {
      toast(`${fresh.length} new ${fresh.length === 1 ? 'story' : 'stories'} from the wire`);
      if (currentRouteName === 'home' || currentRouteName === 'wire') render(currentRoute(), { fromLive: true });
    }
  }, 2500);
}

init();
