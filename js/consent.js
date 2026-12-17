// Age notice and ad consent, both stored locally and asked once.
import { SITE } from './config.js';

const AGE_KEY = 'gl.age';
const CONSENT_KEY = 'gl.consent';

function read(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* private mode: the choice lasts this session */
  }
}

export function adsAllowed() {
  return read(CONSENT_KEY) === 'yes';
}

function setupAgeGate() {
  const dialog = document.getElementById('age-gate');
  if (!dialog) return;

  if (read(AGE_KEY)) return;

  dialog.showModal();
  document.getElementById('age-enter')?.addEventListener('click', () => {
    write(AGE_KEY, 'yes');
    dialog.close();
  });
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
  });
}

function setupConsentBar() {
  const bar = document.getElementById('consent-bar');
  if (!bar) return;
  // The bar is for ad networks only: page counts are cookie-free and ask nothing.
  if (!SITE.ads.enabled) return;
  if (read(CONSENT_KEY)) return;

  bar.hidden = false;
  document.getElementById('consent-accept')?.addEventListener('click', () => {
    write(CONSENT_KEY, 'yes');
    bar.hidden = true;
    document.dispatchEvent(new CustomEvent('consent:change'));
  });
  document.getElementById('consent-decline')?.addEventListener('click', () => {
    write(CONSENT_KEY, 'no');
    bar.hidden = true;
  });
}

export function setupConsent() {
  setupAgeGate();
  setupConsentBar();
}
