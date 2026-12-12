// Sharing goes through the browser's own sheet where it exists, and copies the
// address otherwise. One delegated listener serves every share button on the site.
import { esc, toast } from './ui.js';

export function shareButtonHtml(label = 'Share') {
  return `<button class="btn btn--quiet share-btn" type="button" data-share>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 16V4M8 7.5 12 3.5l4 4M5 14v5.5A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V14"/></svg>
    <span>${esc(label)}</span>
  </button>`;
}

export function setupShare() {
  document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-share]');
    if (!button) return;
    event.preventDefault();

    const url = location.href;
    const title = document.title;
    const description = document.querySelector('meta[name="description"]')?.getAttribute('content') || '';

    if (navigator.share) {
      try {
        await navigator.share({ title, text: description, url });
        return;
      } catch (error) {
        if (error && error.name === 'AbortError') return;
        /* the sheet failed: fall back to copying below */
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied');
    } catch {
      toast('Press and hold the address bar to copy');
    }
  });
}
