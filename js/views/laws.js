import { federalArticles } from '../data.js';
import { cardHtml, esc, reveal, stagger, wireImages } from '../ui.js';

const BOARD = [
  {
    pill: 'In implementation',
    title: 'Schedule III, partially',
    text: 'A partial rescheduling order covers FDA-approved marijuana products and state-licensed medical cannabis. Adult-use markets still sit in a federal gap.'
  },
  {
    pill: 'New guidance',
    title: 'Three-year banking commitment',
    text: 'FinCEN replaced its 2014 rules and pledged not to pursue supervisory or civil enforcement against banks serving DEA-registered medical businesses.'
  },
  {
    pill: 'Effective Dec 11',
    title: '0.4 mg per container',
    text: 'Finished hemp products above the new total-THC threshold stop qualifying as legal hemp. Intoxicating beverages and gummies are the most exposed.'
  },
  {
    pill: 'Convenes January',
    title: 'The 120th Congress',
    text: 'Banking, descheduling and expungement bills must be refiled and rebuilt in a new Congress, with both parties needed for anything to move.'
  }
];

const TIMELINE = [
  {
    date: 'April 2026',
    title: 'DEA moves medical marijuana to Schedule III',
    body: 'The Justice Department issued a partial rescheduling order moving FDA-approved marijuana products and state-licensed medical cannabis into Schedule III. Adult-use products remain outside its scope.',
    tag: 'In effect'
  },
  {
    date: 'November 4, 2026',
    title: 'Midterms redraw Congress and the state map',
    body: "Pennsylvania's Senate flipped to Democratic control, Idaho voters rejected HJR 4 \u2014 a constitutional amendment that would have barred future legalization campaigns \u2014 and NORML said the new Congress improves the odds for federal reform.",
    tag: 'Concluded'
  },
  {
    date: 'November 9\u201317, 2026',
    title: 'Reform bills line up for 2027 sessions',
    body: 'Pennsylvania lawmakers announced separate bipartisan legalization plans, Texas pre-filed adult-use and expungement bills, and Wisconsin sponsors said they will push adult-use again when the legislature convenes.',
    tag: 'Filed'
  },
  {
    date: 'December 10, 2026',
    title: 'Treasury issues new banking guidance',
    body: 'FinCEN replaced its 2014 guidance and committed, for three years, not to take supervisory or civil enforcement action against banks solely for serving DEA-registered medical cannabis businesses. Adult-use banking remains outside the commitment.',
    tag: 'New'
  },
  {
    date: 'December 11, 2026',
    title: 'Federal restriction on intoxicating hemp products takes effect',
    body: 'Under the revised federal hemp definition, finished products containing more than 0.4 milligrams of total THC per container no longer qualify as legal hemp. Veterans groups and beverage makers spent the final week asking Congress for a delay.',
    tag: 'Deadline'
  },
  {
    date: 'Ongoing',
    title: 'DEA hearing weighs broader rescheduling',
    body: 'FinCEN said its guidance is being issued while a DEA rulemaking continues. If that rulemaking is finalized as proposed, all marijuana would be listed in Schedule III.',
    tag: 'In progress'
  },
  {
    date: 'January 2027',
    title: 'The 120th Congress convenes',
    body: 'Reform bills on banking, descheduling and expungement are still pending, while states continue to build markets on their own.',
    tag: 'Watch'
  }
];

const EXPLAINERS = [
  {
    title: 'What Schedule III actually changes',
    paragraphs: [
      '<strong>Rescheduling is not legalization.</strong> Moving marijuana to Schedule III changes how it is treated under the Controlled Substances Act \u2014 it stays controlled, but in a less restrictive tier with different research and tax consequences.',
      'For businesses, the practical stakes are the 280E tax rule that has kept licensed operators from taking ordinary business deductions, and the registration barriers that have slowed research. Both are still the subject of litigation and rulemaking.',
      'As of this issue, the DEA\u2019s partial order covers FDA-approved marijuana products and state-licensed medical cannabis. Adult-use activity remains outside it.'
    ]
  },
  {
    title: 'The 0.4 milligram rule, in plain English',
    paragraphs: [
      '<strong>The revised federal hemp definition caps finished products at 0.4 milligrams of total THC per container.</strong> Anything above that is no longer legal hemp, regardless of how it is made or what the label says.',
      'It is a per-container limit, not a per-serving limit, which is why a 10-milligram THC seltzer falls outside the definition. THC beverages, gummies and other intoxicating products are the most exposed category.',
      'States may still regulate these products themselves. North Carolina, for example, has debated age limits, testing requirements and labeling standards as a state-level response.'
    ]
  },
  {
    title: 'Why bank guidance matters more than it sounds',
    paragraphs: [
      '<strong>Cannabis businesses are largely cash businesses</strong> because federally regulated banks have treated them as high risk. That raises robbery risk, tax compliance headaches and the cost of doing business.',
      'FinCEN\u2019s guidance tells banks to distinguish activity authorized under federal law from activity that is only legal under state law, and says an institution is not required to file a suspicious activity report solely because a customer is in the cannabis business.',
      'The commitment runs for three years and does not cover adult-use operators, so most of the industry still operates without ordinary banking.'
    ]
  }
];

const AGENCIES = [
  {
    name: 'DEA',
    role: 'Rescheduling and registration',
    text: 'Runs the Controlled Substances Act rulemaking, including the hearing that could move all marijuana to Schedule III, and the registrations banks now rely on.'
  },
  {
    name: 'FinCEN',
    role: 'Banking rules',
    text: 'Writes the Bank Secrecy Act guidance for financial institutions. Its three-year commitment does not cover banks serving adult-use businesses.'
  },
  {
    name: 'Treasury',
    role: 'Money, not medicine',
    text: 'FinCEN sits inside Treasury, which is why banking guidance lands before any tax or criminal reform does.'
  },
  {
    name: 'HHS / FDA',
    role: 'Science and approvals',
    text: 'Reviews the medical evidence that drives scheduling decisions and approves the cannabis-derived drug products the rescheduling order names.'
  },
  {
    name: 'Congress',
    role: 'Statute and budget',
    text: 'Writes the hemp definition, funds the agencies and refiles the banking and expungement bills that die at the end of each Congress.'
  },
  {
    name: 'State boards',
    role: 'Licences and testing',
    text: 'State cannabis boards license growers and stores, set testing and packaging rules, and decide the timing of the market the federal government does not.'
  }
];

const MILESTONES = [
  {
    year: '2012',
    title: 'Colorado and Washington vote to legalize',
    body: 'The first ballot measures legalizing adult use pass, breaking with decades of federal prohibition and setting up a state-federal conflict nobody had resolved.'
  },
  {
    year: '2013',
    title: 'The Cole memo sets enforcement priorities',
    body: 'The Justice Department tells federal prosecutors to leave state-legal markets alone if they meet a list of priorities, guidance later withdrawn.'
  },
  {
    year: '2014',
    title: 'First legal retail sales',
    body: 'Colorado opens the first licensed adult-use stores in the country, and Washington follows later the same year.'
  },
  {
    year: '2018',
    title: 'Hemp is legalized, the Cole memo is rescinded',
    body: 'The Farm Bill removes hemp from the Controlled Substances Act. Months earlier, the Justice Department withdrew the Cole memo, leaving the industry without written federal protection.'
  },
  {
    year: '2021',
    title: 'New York and Virginia legalize',
    body: 'Two of the largest East Coast states legalize possession and homegrow, though retail rollout varies widely.'
  },
  {
    year: '2023',
    title: 'Ohio votes, Pennsylvania does not',
    body: 'Ohio legalizes by ballot while Pennsylvania’s legalization bill passes the House and stalls in the Senate.'
  },
  {
    year: '2024',
    title: 'The federal review moves',
    body: 'Federal health agencies recommend rescheduling and the DEA opens its review, setting up the rulemaking that continues into 2026.'
  },
  {
    year: '2026',
    title: 'A partial rescheduling order and a hemp deadline',
    body: 'Federal rules move medical cannabis to Schedule III, FinCEN replaces its banking guidance, and the revised hemp definition takes effect on December 11.'
  }
];

export function html(data) {
  const federal = federalArticles();
  return `
  <div class="page-head">
    <p class="eyebrow" data-reveal>Federal register</p>
    <h1 class="page-title" data-reveal>Laws &amp; Regulation</h1>
    <p class="lede" data-reveal>Rescheduling, banking guidance, the hemp definition, and the bills waiting on a new Congress \u2014 the federal record, in order.</p>
  </div>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Status board</p>
        <h2 class="section-title">Where federal policy stands</h2>
      </div>
    </div>
    <div class="board" data-reveal>
      ${BOARD.map(
        (card) => `<article class="board-card">
          <span class="pill">${esc(card.pill)}</span>
          <h3>${esc(card.title)}</h3>
          <p>${esc(card.text)}</p>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">The record</p>
        <h2 class="section-title">A timeline of federal action</h2>
      </div>
      <p class="muted" style="max-width:36ch;font-size:0.85rem;line-height:1.6">Compiled from public guidance and reporting. Dates reflect when each item was issued or takes effect.</p>
    </div>
    <div class="timeline" id="timeline">
      <span class="timeline-rail" id="timeline-rail" aria-hidden="true"></span>
      ${TIMELINE.map(
        (item) => `<article class="timeline-item" data-reveal>
          <p class="tl-date">${esc(item.date)}</p>
          <h3 class="tl-title">${esc(item.title)}</h3>
          <p class="tl-body">${esc(item.body)}</p>
          <div class="tl-tags"><span class="pill">${esc(item.tag)}</span></div>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Plain English</p>
        <h2 class="section-title">Explainers</h2>
      </div>
    </div>
    <div class="explainers" data-reveal>
      ${EXPLAINERS.map(
        (item, index) => `<div class="explainer" data-explainer-item>
          <button class="explainer-head" type="button" data-explainer aria-expanded="false" aria-controls="explainer-${index}">
            <span>${esc(item.title)}</span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>
          </button>
          <div class="explainer-body" id="explainer-${index}">
            <div class="explainer-inner">
              <div>${item.paragraphs.map((p) => `<p>${p}</p>`).join('')}</div>
            </div>
          </div>
        </div>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Who decides</p>
        <h2 class="section-title">Who regulates what</h2>
      </div>
    </div>
    <div class="agency-grid">
      ${AGENCIES.map(
        (agency) => `<article class="agency" data-reveal>
          <h3>${esc(agency.name)}</h3>
          <p class="agency-role">${esc(agency.role)}</p>
          <p>${esc(agency.text)}</p>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">How we got here</p>
        <h2 class="section-title">Milestones, 2012&ndash;2026</h2>
      </div>
      <p class="muted" style="max-width:34ch;font-size:0.82rem;line-height:1.6">The votes, memos and deadlines that built the current market.</p>
    </div>
    <div class="milestones">
      ${MILESTONES.map(
        (item) => `<article class="milestone" data-reveal>
          <span class="milestone-year">${esc(item.year)}</span>
          <div class="milestone-body">
            <h3>${esc(item.title)}</h3>
            <p>${esc(item.body)}</p>
          </div>
        </article>`
      ).join('')}
    </div>
  </section>

  <section class="section">
    <div class="section-head">
      <div>
        <p class="eyebrow">Federal file</p>
        <h2 class="section-title">Stories in this issue</h2>
      </div>
      <a class="btn btn--quiet" href="#/">All stories</a>
    </div>
    <div class="card-grid">
      ${federal.map((article) => cardHtml(article)).join('')}
    </div>
  </section>

  <section class="section">
    <div class="source-card">
      <p><b>Next in the record:</b> the state-by-state picture, including the 2027 legalization fights in Pennsylvania, Wisconsin and Texas.</p>
      <a class="btn btn--primary" href="#/states">Open the states tracker</a>
    </div>
  </section>`;
}

let cleanups = [];

export function mount() {
  cleanups = [];
  const explainerBtns = document.querySelectorAll('[data-explainer]');
  const onClick = (event) => {
    const btn = event.currentTarget;
    const item = btn.closest('[data-explainer-item]');
    const open = item.classList.toggle('is-open');
    btn.setAttribute('aria-expanded', String(open));
  };
  explainerBtns.forEach((btn) => btn.addEventListener('click', onClick));
  cleanups.push(() => explainerBtns.forEach((btn) => btn.removeEventListener('click', onClick)));

  const timeline = document.getElementById('timeline');
  const rail = document.getElementById('timeline-rail');
  if (timeline && rail) {
    let frame = 0;
    const update = () => {
      frame = 0;
      const rect = timeline.getBoundingClientRect();
      const anchor = window.innerHeight * 0.6;
      const progress = Math.max(0, Math.min(1, (anchor - rect.top) / Math.max(1, rect.height)));
      rail.style.setProperty('--rail', progress.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    cleanups.push(() => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) cancelAnimationFrame(frame);
    });
  }

  reveal(document);
  stagger(document);
  wireImages(document);
}

export function unmount() {
  cleanups.forEach((fn) => typeof fn === 'function' && fn());
  cleanups = [];
}
