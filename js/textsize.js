// The story's text size, kept in the browser. It scales the prose only — never a
// card, a tracker or the navigation — and is applied before the first paint.
const KEY = 'gl.text';
const STEPS = [0.92, 1, 1.12, 1.26];
const DEFAULT = 1;

let index = DEFAULT;

function apply() {
  document.documentElement.style.setProperty('--reader-scale', String(STEPS[index]));
  document.querySelectorAll('[data-textsize]').forEach((button) => {
    const direction = button.dataset.textsize === 'up' ? 1 : -1;
    const next = Math.max(0, Math.min(STEPS.length - 1, index + direction));
    const atLimit = next === index;
    button.disabled = atLimit;
    button.setAttribute('aria-disabled', String(atLimit));
  });
}

export function setupTextSize() {
  try {
    const saved = Number(localStorage.getItem(KEY));
    const found = STEPS.indexOf(saved);
    if (found >= 0) index = found;
  } catch {
    index = DEFAULT;
  }
  apply();

  document.addEventListener('click', (event) => {
    const button = event.target.closest('[data-textsize]');
    if (!button) return;
    event.preventDefault();
    const direction = button.dataset.textsize === 'up' ? 1 : -1;
    const next = Math.max(0, Math.min(STEPS.length - 1, index + direction));
    if (next === index) return;
    index = next;
    try {
      localStorage.setItem(KEY, String(STEPS[index]));
    } catch {
      /* private mode: the size holds for this page only */
    }
    apply();
  });
}

export function textSizeHtml() {
  return `<div class="textsize" role="group" aria-label="Text size">
    <span class="textsize-label" aria-hidden="true">Text</span>
    <button class="textsize-btn" type="button" data-textsize="down" aria-label="Smaller text">A−</button>
    <button class="textsize-btn" type="button" data-textsize="up" aria-label="Larger text">A+</button>
  </div>`;
}
