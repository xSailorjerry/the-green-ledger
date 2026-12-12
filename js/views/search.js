import { searchAll, getTopics } from '../data.js';
import { esc, reveal, stagger, articleHref } from '../ui.js';
import { go } from '../router.js';

function articleRows(results) {
  return results
    .map(
      (article) => `<a class="result-row" href="${articleHref(article.id)}">
        <span class="result-kind">Story</span>
        <div>
          <p class="result-title">${esc(article.title)}</p>
          <p class="result-meta">${esc(article.category)} \u00b7 ${esc(article.source)}</p>
        </div>
      </a>`
    )
    .join('');
}

function stateRows(states) {
  return states
    .map(
      (state) => `<a class="result-row" href="#/states/${esc(state.code)}">
        <span class="result-kind">State</span>
        <div>
          <p class="result-title">${esc(state.name)}</p>
          <p class="result-meta">${esc(state.note)}</p>
        </div>
      </a>`
    )
    .join('');
}

function billRows(bills) {
  return bills
    .map(
      (bill) => `<a class="result-row" href="#/bills/${encodeURIComponent(bill.id)}">
        <span class="result-kind">Bill</span>
        <div>
          <p class="result-title">${esc(bill.title)}</p>
          <p class="result-meta">${esc(bill.state)} \u00b7 ${esc(bill.chamber)} \u00b7 ${esc(bill.statusLabel || bill.status)}</p>
        </div>
      </a>`
    )
    .join('');
}

function topicRows(topics) {
  return topics
    .map(
      (topic) => `<a class="result-row" href="#/topic/${encodeURIComponent(topic.slug)}">
        <span class="result-kind">Topic</span>
        <div>
          <p class="result-title">${esc(topic.name)}</p>
          <p class="result-meta">${esc(topic.line)}</p>
        </div>
      </a>`
    )
    .join('');
}

function termRows(terms) {
  return terms
    .map(
      (term) => `<a class="result-row" href="#/glossary">
        <span class="result-kind">Term</span>
        <div>
          <p class="result-title">${esc(term.term)}</p>
          <p class="result-meta">${esc(term.definition)}</p>
        </div>
      </a>`
    )
    .join('');
}

function groupHtml(label, count, rows) {
  if (!count) return '';
  return `<div class="result-group" data-reveal>
    <p class="result-head">${esc(label)} <span>${esc(String(count))}</span></p>
    ${rows}
  </div>`;
}

export function title(data, route) {
  const q = route.query?.get('q') || '';
  return q ? `${q} \u2014 Search \u2014 The Green Ledger` : 'Search \u2014 The Green Ledger';
}

export function meta(data, route) {
  const q = route.query?.get('q') || '';
  return {
    description: q
      ? `Every story, bill, state and term matching \u201c${q}\u201d in The Green Ledger.`
      : 'Search the stories, the bill tracker, the states and the glossary.'
  };
}

export function html(data, route) {
  const q = (route.query?.get('q') || '').trim();
  const results = q ? searchAll(q) : { articles: [], states: [], bills: [], terms: [], topics: [], total: 0 };

  return `<div class="subject">
    <div class="page-head">
      <p class="eyebrow" data-reveal>Search</p>
      <h1 class="page-title" data-reveal>${q ? `Results for \u201c${esc(q)}\u201d` : 'Search the issue'}</h1>
      <p class="lede" data-reveal>Stories, bills, states, topics and terms in one list. Every result links to the page it came from.</p>
      <form class="search-form" action="#/search" method="get" role="search" data-reveal>
        <label class="search-field search-field--wide">
          <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 21 21"/></svg>
          <input id="search-q" name="q" type="search" value="${esc(q)}" placeholder="Search stories, bills, states, terms" autocomplete="off" spellcheck="false" aria-label="Search the issue">
        </label>
        <button class="btn btn--primary" type="submit">Search</button>
      </form>
      ${
        q
          ? `<p class="page-meta">${esc(String(results.total))} ${results.total === 1 ? 'result' : 'results'} across the issue.</p>`
          : ''
      }
    </div>

    ${
      q
        ? `<section class="section">
            ${
              results.total
                ? `<div class="results">
                    ${groupHtml('Stories', results.articles.length, articleRows(results.articles))}
                    ${groupHtml('Bills', results.bills.length, billRows(results.bills))}
                    ${groupHtml('States', results.states.length, stateRows(results.states))}
                    ${groupHtml('Topics', results.topics.length, topicRows(results.topics))}
                    ${groupHtml('Glossary', results.terms.length, termRows(results.terms))}
                  </div>`
                : `<div class="empty-state"><h3>Nothing matches \u201c${esc(q)}\u201d</h3>
                    <p>Try a state code such as PA, an outlet such as NORML, or a word from a headline.</p>
                    <p class="page-meta"><a class="btn btn--ghost" href="#/search">Clear the search</a></p>
                  </div>`
            }
          </section>`
        : `<section class="section">
            <div class="section-head"><div><p class="eyebrow">Start with</p><h2 class="section-title">The topics in this issue</h2></div></div>
            <div class="link-list">
              ${getTopics()
                .map(
                  (topic) => `<a class="link-row" href="#/topic/${encodeURIComponent(topic.slug)}">
                    <div>
                      <p class="link-title">${esc(topic.name)}</p>
                      <p class="link-meta">${esc(topic.line)}</p>
                    </div>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6"/></svg>
                  </a>`
                )
                .join('')}
            </div>
          </section>`
    }
  </div>`;
}

export function mount() {
  const form = document.querySelector('.search-form');
  const input = document.getElementById('search-q');
  const onSubmit = (event) => {
    // A plain form would leave the hash and reload the page, so the query is
    // carried in the hash instead.
    event.preventDefault();
    const q = input?.value.trim() || '';
    if (!q) {
      go('#/search');
      return;
    }
    go(`#/search?q=${encodeURIComponent(q)}`);
  };
  form?.addEventListener('submit', onSubmit);
  stagger(document);
  reveal(document);
}

export function unmount() {}
