// Paper is the default; ink is the dark newsroom. The inline script in index.html
// sets the theme before first paint, this keeps it in step after that.
const KEY = 'gl.theme';

export function currentTheme() {
  return document.documentElement.dataset.theme === 'ink' ? 'ink' : 'paper';
}

export function applyTheme(theme) {
  const next = theme === 'ink' ? 'ink' : 'paper';
  document.documentElement.dataset.theme = next;

  try {
    localStorage.setItem(KEY, next);
  } catch {
    /* private mode: the theme lasts for this session */
  }

  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', next === 'ink' ? '#080B09' : '#F6F3EA');

  const toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.setAttribute('aria-label', next === 'ink' ? 'Switch to light mode' : 'Switch to dark mode');
    toggle.setAttribute('title', next === 'ink' ? 'Light mode' : 'Dark mode');
  }
}

export function setupTheme() {
  applyTheme(currentTheme());
  document.getElementById('theme-toggle')?.addEventListener('click', () => {
    applyTheme(currentTheme() === 'paper' ? 'ink' : 'paper');
  });
}
