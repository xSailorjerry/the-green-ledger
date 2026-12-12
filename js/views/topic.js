import { topicBySlug, topicStories, topicCounts } from '../data.js';
import { esc, reveal, stagger, cardHtml, wireImages } from '../ui.js';
import { shareButtonHtml } from '../share.js';

function nameFromSlug(slug) {
  return String(slug)
    .split('-')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function title(data, route) {
  const topic = topicBySlug(route.id);
  return `${topic ? topic.name : nameFromSlug(route.id)} \u2014 The Green Ledger`;
}

export function meta(data, route) {
  const topic = topicBySlug(route.id);
  const stories = topicStories(route.id);
  const image = stories.find((story) => story.image);
  return {
    description: topic ? topic.line : `Stories on ${nameFromSlug(route.id)} in this issue.`,
    image: image ? image.image : ''
  };
}

export function html(data, route) {
  const topic = topicBySlug(route.id);
  const stories = topicStories(route.id);
  const name = topic ? topic.name : nameFromSlug(route.id);
  const line = topic ? topic.line : `Stories in this issue tagged or headlined ${name}.`;
  const others = topicCounts().filter((entry) => entry.slug !== route.id && entry.count > 0).slice(0, 6);

  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Topic</p>
      <h1 class="page-title" data-reveal>${esc(name)}</h1>
      <p class="lede" data-reveal>${esc(line)}</p>
      <p class="page-actions" data-reveal>
        <span class="pill">${esc(String(stories.length))} ${stories.length === 1 ? 'story' : 'stories'} in this issue</span>
        ${shareButtonHtml()}
      </p>
    </div>

    <section class="section">
      <div class="section-head"><div><p class="eyebrow">Coverage</p><h2 class="section-title">Every story on it</h2></div></div>
      ${
        stories.length
          ? `<div class="card-grid">${stories.map((story) => cardHtml(story)).join('')}</div>`
          : '<p class="lede">Nothing in this issue matches this topic yet. It stays linked so older issues keep working.</p>'
      }
    </section>

    ${
      others.length
        ? `<section class="section">
            <div class="section-head"><div><p class="eyebrow">Also a topic</p><h2 class="section-title">Follow another</h2></div></div>
            <div class="link-list">
              ${others
                .map(
                  (entry) => `<a class="link-row" href="#/topic/${encodeURIComponent(entry.slug)}">
                    <div>
                      <p class="link-title">${esc(entry.name)}</p>
                      <p class="link-meta">${esc(entry.line)}</p>
                    </div>
                    <span class="link-count">${esc(String(entry.count))}</span>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
        : ''
    }

    <section class="section">
      <div class="source-card">
        <p><b>Topics are how the issue is read.</b> They follow the tags in each story, or the words in its headline, and they never change what a story says.</p>
        <a class="btn btn--ghost" href="#/">Back to the front page</a>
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
