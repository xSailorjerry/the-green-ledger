// When the reader was last here, kept in the browser only. The previous visit is
// read once at start-up, before the new stamp is written, so a view can ask
// "what changed since then" for the whole session.
const KEY = 'gl.lastVisit';

let previous = '';

function readStored() {
  try {
    return localStorage.getItem(KEY) || '';
  } catch {
    return '';
  }
}

function writeStored(iso) {
  try {
    localStorage.setItem(KEY, iso);
  } catch {
    /* private mode: the visit is remembered for this session only */
  }
}

export function startVisits() {
  previous = readStored();
  writeStored(new Date().toISOString());
  return previous;
}

export function lastVisit() {
  return previous;
}

export function hasLastVisit() {
  return Boolean(previous);
}

export function isSince(iso, cut = previous) {
  if (!iso || !cut) return false;
  const then = new Date(iso).getTime();
  const since = new Date(cut).getTime();
  if (Number.isNaN(then) || Number.isNaN(since)) return false;
  return then > since;
}

// The reader asks to be caught up: the cut-off becomes now.
export function markRead() {
  previous = new Date().toISOString();
  writeStored(previous);
  return previous;
}
