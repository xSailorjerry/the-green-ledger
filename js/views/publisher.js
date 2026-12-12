import { publisherBySlug, publishers } from '../data.js';
import { esc, reveal, stagger, cardHtml, wireImages } from '../ui.js';
import { shareButtonHtml } from '../share.js';

export function title(data, route) {
  const publisher = publisherBySlug(route.id);
  return `${publisher ? publisher.name : 'Publisher'} \u2014 The Green Ledger`;
}

export function meta(data, route) {
  const publisher = publisherBySlug(route.id);
  if (!publisher) return {};
  const image = publisher.articles.find((story) => story.image);
  return {
    description: `Every story from ${publisher.name} in this issue of The Green Ledger.`,
    image: image ? image.image : ''
  };
}

export function html(data, route) {
  const publisher = publisherBySlug(route.id);
  if (!publisher) {
    return `<div class="page-head">
      <p class="eyebrow">404</p>
      <h1 class="page-title">That publisher isn\u2019t in this issue</h1>
      <p class="lede">Every outlet the issue quotes is listed on the wire. The link may be from an older issue.</p>
      <p style="margin-top:1.5rem"><a class="btn btn--primary" href="#/wire">Open the wire</a></p>
    </div>`;
  }

  const others = publishers().filter((entry) => entry.slug !== publisher.slug).slice(0, 6);
  const stories = publisher.articles.slice();

  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Publisher</p>
      <h1 class="page-title" data-reveal>${esc(publisher.name)}</h1>
      <p class="lede" data-reveal>Every story from ${esc(publisher.name)} in this issue, newest first. Each one keeps its own link back to the original.</p>
      <p class="page-actions" data-reveal>
        <span class="pill">${esc(String(stories.length))} ${stories.length === 1 ? 'story' : 'stories'}</span>
        ${shareButtonHtml()}
        ${publisher.url ? `<a class="btn btn--quiet" href="${esc(publisher.url)}" target="_blank" rel="noopener">Open ${esc(publisher.name)}</a>` : ''}
      </p>
    </div>

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">Coverage</p><h2 class="section-title">From this publisher</h2></div></div>
      <div class="card-grid">${stories.map((story) => cardHtml(story)).join('')}</div>
    </section>

    ${
      others.length
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">Other outlets</p><h2 class="section-title">Also in this issue</h2></div></div>
            <div class="link-list">
              ${others
                .map(
                  (entry) => `<a class="link-row" href="#/source/${encodeURIComponent(entry.slug)}">
                    <div>
                      <p class="link-title">${esc(entry.name)}</p>
                      <p class="link-meta">${esc(String(entry.articles.length))} ${entry.articles.length === 1 ? 'story' : 'stories'} in this issue</p>
                    </div>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <section class="section">
      <div class="source-card">
        <p><b>Attribution.</b> Headlines, summaries and quotations belong to ${esc(publisher.name)} and are reproduced in short form with a link to the original. Reading the full story there is free and supports the reporting.</p>
        <a class="btn btn--primary" href="${esc(publisher.url || '#/wire')}"${publisher.url ? ' target="_blank" rel="noopener"' : ''}>${publisher.url ? `Read at ${esc(publisher.name)}` : 'Back to the wire'}</a>
      </div>
    </section>
  </div>`;
}

export function mount() {
  stagger(document);
  reveal(document);
  wireImages(document);
}

export function unmount() {}
