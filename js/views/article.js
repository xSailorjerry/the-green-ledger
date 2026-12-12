import { articleById, related, getTerms, clusters, eventsForArticle, sourceSlug } from '../data.js';
import { adSlot, newsletterHtml, supportStripHtml } from '../ads.js';
import {
  artHtml,
  cardHtml,
  esc,
  formatDate,
  readingTime,
  wireImages,
  isSaved,
  reveal,
  stagger,
  wrapTerms,
  articleHref,
  dekText
} from '../ui.js';
import { shareButtonHtml } from '../share.js';
import { textSizeHtml } from '../textsize.js';
import { newsArticleJsonLd } from '../meta.js';

function categoryHref(category) {
  if (category === 'States') return '#/states';
  if (category === 'Science') return '#/science';
  if (category === 'Hemp & THC') return '#/topic/hemp-thc';
  return '#/laws';
}

export function title(data, route) {
  const article = articleById(route.id);
  return article ? `${article.title} \u2014 The Green Ledger` : 'Story not found \u2014 The Green Ledger';
}

export function meta(data, route) {
  const article = articleById(route.id);
  if (!article) {
    return { description: 'The link may be from an older issue of The Green Ledger.' };
  }
  return {
    description: dekText(article) || `${article.title}, from ${article.source}.`,
    image: article.image,
    type: 'article',
    jsonLd: newsArticleJsonLd(article)
  };
}

export function html(data, route) {
  const article = articleById(route.id);
  if (!article) {
    return `<div class="page-head">
      <p class="eyebrow">404</p>
      <h1 class="page-title">That story isn\u2019t here</h1>
      <p class="lede">The link may be from an older issue. Everything currently tracked is on the front page.</p>
      <p style="margin-top:1.5rem"><a class="btn btn--primary" href="#/">Back to the latest</a></p>
    </div>`;
  }

  const dek = dekText(article);
  const paragraphs = article.body.length
    ? article.body
    : dek
      ? [dek]
      : [`This is an excerpt from ${article.source}. Read the full story at the original publisher.`];
  const quoteAt = article.quote ? Math.min(2, paragraphs.length - 1) : -1;
  const usedTerms = new Set();
  const terms = getTerms();
  let bodyHtml = '';
  paragraphs.forEach((text, index) => {
    bodyHtml += `<p data-reveal style="--i:${Math.min(index, 6)}">${wrapTerms(text, terms, usedTerms)}</p>`;
    if (index === quoteAt) {
      bodyHtml += `<blockquote class="pull-quote" data-reveal>${esc(article.quote)}</blockquote>`;
    }
  });

  const cluster = clusters(3).find((group) => group.some((item) => item.id === article.id)) || [];
  const elsewhere = cluster.filter((item) => item.id !== article.id);
  const deadlines = eventsForArticle(article.id);

  const statePills = article.states
    .map((code) => `<a class="pill pill--state" href="#/states?id=${esc(code)}">${esc(code)}</a>`)
    .join('');

  const relatedArticles = related(article, 3);
  const saved = isSaved(article.id);
  const minutes = readingTime(article);
  const topics = article.tags.map((tag) => ({ tag, slug: sourceSlug(tag) })).filter((topic) => topic.slug);
  // A feed that repeats its own name as the byline should not print it twice.
  const byline =
    article.author && article.author !== article.source
      ? `<span><b>${esc(article.author)}</b></span><span>${esc(article.source)}</span>`
      : `<span><b>${esc(article.source)}</b></span>`;

  return `<article class="article">
    <nav class="crumbs" aria-label="Breadcrumb">
      <a href="#/">The Ledger</a>
      <span aria-hidden="true">/</span>
      <a href="${categoryHref(article.category)}">${esc(article.category)}</a>
      <span aria-hidden="true">/</span>
      <a href="#/source/${esc(sourceSlug(article.source))}">${esc(article.source)}</a>
    </nav>

    <header class="article-head">
      <div class="article-cat">
        <span class="pill pill--cat" data-category="${esc(article.category)}">${esc(article.category)}</span>
        ${statePills}
      </div>
      <h1 class="article-title">${esc(article.title)}</h1>
      <p class="article-dek">${esc(dek)}</p>
      <div class="article-meta">
        ${byline}
        <time datetime="${esc(article.publishedAt)}">${formatDate(article.publishedAt)}</time>
        ${minutes ? `<span>${esc(minutes)}</span>` : ''}
        <div class="article-actions">
          ${textSizeHtml()}
          <button class="btn btn--quiet save-inline${saved ? ' is-on' : ''}" type="button" data-save="${esc(article.id)}"
            aria-pressed="${saved}">
            <svg viewBox="0 0 24 24" aria-hidden="true" style="width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:1.7"><path d="M6 3.8h12v17l-6-4.3-6 4.3z"/></svg>
            <span>${saved ? 'Saved' : 'Save story'}</span>
          </button>
          ${shareButtonHtml()}
          ${article.sourceUrl ? `<a class="btn btn--quiet" href="${esc(article.sourceUrl)}" target="_blank" rel="noopener">Read at ${esc(article.source)}</a>` : ''}
        </div>
      </div>
      ${
        topics.length
          ? `<p class="article-topics">
              <span class="article-topics-label">Topics</span>
              ${topics
                .map((topic) => `<a class="pill pill--topic" href="#/topic/${esc(topic.slug)}">${esc(topic.tag)}</a>`)
                .join('')}
            </p>`
          : ''
      }
    </header>

    <figure class="article-hero">
      ${artHtml(article, '', true)}
      <figcaption>${article.image ? `${article.imageCredit ? `Image: ${esc(article.imageCredit)}.` : `Image via ${esc(article.source)}.`}` : 'Illustration for The Green Ledger.'}</figcaption>
    </figure>

    <div class="article-body">${bodyHtml}</div>

    <p class="print-source">Original: ${esc(article.sourceUrl || `The Green Ledger, ${article.source}`)}</p>

    ${
      article.sourceUrl
        ? `<div class="source-card">
            <p><b>Attribution:</b> this is an abridged excerpt of a story published by ${esc(article.source)}. Read it in full at the original publisher.</p>
            <a class="btn btn--primary" href="${esc(article.sourceUrl)}" target="_blank" rel="noopener">Open the original</a>
            <a class="btn btn--ghost" href="#/source/${esc(sourceSlug(article.source))}">More from ${esc(article.source)}</a>
          </div>`
        : ''
    }

    ${
      elsewhere.length
        ? `<div class="source-card source-card--split">
            <div>
              <p class="eyebrow" style="margin-bottom:0.5rem">Covered elsewhere</p>
              ${elsewhere
                .map(
                  (item) => `<p class="cross-link"><a href="${articleHref(item.id)}">${esc(item.title)}</a> <span>${esc(item.source)}</span></p>`
                )
                .join('')}
            </div>
          </div>`
        : ''
    }

    ${
      deadlines.length
        ? `<div class="source-card">
            <p><b>On the calendar.</b> ${deadlines
              .map((event) => `${esc(event.title)}${event.date ? ` (${formatDate(event.date)})` : ' (ongoing)'}`)
              .join(' · ')}. <a href="#/calendar">All deadlines</a></p>
            <a class="btn btn--ghost" href="#/calendar">Open the calendar</a>
          </div>`
        : ''
    }

    ${
      relatedArticles.length
        ? `<section class="related">
            <p class="eyebrow">Keep reading</p>
            <h2>More from this issue</h2>
            <div class="card-grid">${relatedArticles.map((item) => cardHtml(item)).join('')}</div>
          </section>`
        : ''
    }

    ${supportStripHtml()}
    ${newsletterHtml('article')}
    ${adSlot('article-end')}

    <p style="margin-top:2.5rem"><a class="btn btn--ghost" href="${categoryHref(article.category)}">Back to ${esc(article.category === 'Federal' ? 'Laws & Regulation' : article.category)}</a></p>
  </article>`;
}

export function mount() {
  stagger(document, '.article-body p');
  reveal(document);
  wireImages(document);
}
