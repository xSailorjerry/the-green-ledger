// The document head for the view that is on screen: its title, description,
// share image, address, and the structured data a search engine reads. A value
// that a view does not provide is removed rather than left from the view before.
import { SITE } from './config.js';

const OWNED = 'ledger-meta';

function setMetaTag(attribute, key, content) {
  const selector = `meta[${attribute}="${key}"]`;
  let tag = document.querySelector(selector);
  if (!content) {
    if (tag) tag.remove();
    return;
  }
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attribute, key);
    tag.dataset.ledgerMeta = OWNED;
    document.head.append(tag);
  }
  tag.setAttribute('content', content);
}

function setJsonLd(data) {
  const existing = document.querySelector('script[data-ledger-meta="jsonld"]');
  if (!data) {
    if (existing) existing.remove();
    return;
  }
  const script = existing || document.createElement('script');
  script.type = 'application/ld+json';
  script.dataset.ledgerMeta = 'jsonld';
  script.textContent = JSON.stringify(data);
  if (!existing) document.head.append(script);
}

export function setMeta({ title, description, image, type, url, jsonLd } = {}) {
  const pageTitle = title || SITE.name;
  // The address a search engine should index is the domain, not the preview host.
  const hash = location.hash || '#/';
  const address = SITE.origin ? `${SITE.origin.replace(/\/+$/, '')}/${hash}` : url || location.href;

  document.title = pageTitle;
  setMetaTag('name', 'description', description || '');
  setMetaTag('property', 'og:title', pageTitle);
  setMetaTag('property', 'og:description', description || SITE.tagline);
  setMetaTag('property', 'og:site_name', SITE.name);
  setMetaTag('property', 'og:type', type || 'website');
  setMetaTag('property', 'og:image', image || '');
  setMetaTag('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
  setMetaTag('name', 'twitter:title', pageTitle);
  setMetaTag('name', 'twitter:description', description || SITE.tagline);
  setMetaTag('name', 'twitter:image', image || '');

  // The canonical address and og:url need the domain; without it they stay off.
  if (SITE.origin) {
    setMetaTag('property', 'og:url', address);
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      canonical.dataset.ledgerMeta = OWNED;
      document.head.append(canonical);
    }
    canonical.href = address;
  } else {
    setMetaTag('property', 'og:url', '');
    document.querySelector('link[rel="canonical"]')?.remove();
  }

  setJsonLd(jsonLd);
}

export function newsArticleJsonLd(article, options = {}) {
  if (!article) return null;
  const hash = location.hash || '#/';
  const address = SITE.origin ? `${SITE.origin.replace(/\/+$/, '')}/${hash}` : '';
  return {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: article.title,
    description: options.description || article.dek || '',
    datePublished: article.publishedAt,
    author: { '@type': 'Organization', name: article.author },
    publisher: { '@type': 'Organization', name: article.source },
    ...(article.image ? { image: [article.image] } : {}),
    ...(address ? { mainEntityOfPage: address } : {}),
    ...(article.sourceUrl ? { isBasedOn: article.sourceUrl } : {})
  };
}

export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE.name,
    description: SITE.tagline,
    ...(SITE.origin ? { url: SITE.origin } : {})
  };
}
