// The shared filter drawer. One <dialog> lives in the shell; Wire, Home and Bills fill it
// with their own controls. It sits outside #app, so a live repaint never closes it.

const TRIGGER = '[data-drawer-open]';

export function triggerHtml(count = 0) {
  return `<button class="btn btn--ghost drawer-trigger" type="button" data-drawer-open aria-haspopup="dialog" aria-controls="drawer" aria-expanded="false">
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M7 12h10M10 17h4"/></svg>
    <span>Filters</span>
    <span class="drawer-badge" data-drawer-badge${count ? '' : ' hidden'}>${count}</span>
  </button>`;
}

export function setBadge(count) {
  document.querySelectorAll('[data-drawer-badge]').forEach((el) => {
    el.textContent = String(count);
    el.hidden = !count;
  });
}

export function fillDrawer(title, markup) {
  const heading = document.getElementById('drawer-title');
  const body = document.getElementById('drawer-body');
  if (heading) heading.textContent = title;
  if (body) {
    body.innerHTML = markup;
    // A new set of controls always starts at its own top, never at the last scroll.
    body.scrollTop = 0;
  }
  return body;
}

export function closeDrawer() {
  const dialog = document.getElementById('drawer');
  if (dialog?.open) dialog.close();
}

export function setupDrawer() {
  const dialog = document.getElementById('drawer');
  if (!dialog) return;

  const setExpanded = (open) => {
    document.querySelectorAll(TRIGGER).forEach((el) => el.setAttribute('aria-expanded', String(open)));
  };

  document.addEventListener('click', (event) => {
    if (!event.target.closest(TRIGGER)) return;
    if (!dialog.open) {
      dialog.showModal();
      // The drawer is open, so the page behind it must not scroll under it, and the
      // controls start at their own top rather than the last scroll.
      document.documentElement.classList.add('is-sheet-open');
      const body = document.getElementById('drawer-body');
      if (body) body.scrollTop = 0;
      setExpanded(true);
    }
  });

  document.getElementById('drawer-done')?.addEventListener('click', closeDrawer);
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDrawer();
  });
  dialog.addEventListener('close', () => {
    document.documentElement.classList.remove('is-sheet-open');
    setExpanded(false);
    document.querySelector(TRIGGER)?.focus({ preventScroll: true });
  });
  window.addEventListener('hashchange', closeDrawer);
}
