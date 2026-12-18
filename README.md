# The Green Ledger

A daily reader on cannabis law, hemp and THC regulation, state policy and the research behind it. Built as a zero-build static site: plain HTML, one stylesheet and ES modules, so it runs anywhere a folder can be served.

## What is here

```
index.html                    app shell: nav, main, footer, palette, term popover
styles.css                    design system, layout, artwork, motion
js/app.js                     routing glue, saved stories, palette, live polling
js/router.js                  hash routes for every view
js/theme.js                   paper and ink themes, stored choice
js/data.js                    loads the snapshot + reference data, merges the live wire
js/live.js                    fetches the live JSON, falls back to the snapshot, polls
js/config.js                  the repo, money links, ad switch and site origin
js/ui.js                      escaping, cards, artwork, relative time, reading time
js/meta.js                     the head for the view on screen: og, canonical, JSON-LD
js/analytics.js                 the cookie-free visit counter, after the first paint
js/share.js                    the share button, with the browser's sheet or a copy
js/textsize.js                 the reader's text size, stored locally
js/visits.js                   the last visit, stored locally
js/ics.js                      calendar files, one event or the lot
js/drawer.js                  the filter drawer shared by Wire, Home and Bills
js/ads.js                     newsletter card, support strip, sponsor line, ad slots
js/consent.js                 the 21+ notice and ad consent, stored locally
js/views/home.js              hero, breaking banner, Brief, number/quote, clusters, feed
js/views/wire.js              chronological wire with source filters
js/views/laws.js              status board, federal timeline, explainers, agencies, milestones
js/views/bills.js             searchable bill tracker
js/views/states.js            state tracker and per-state coverage
js/views/calendar.js          deadlines with countdowns and .ics export
js/views/compare.js           two jurisdictions side by side
js/views/glossary.js          the 20-term glossary
js/views/sources.js           feeds, refresh health, changelog
js/views/support.js           membership tiers, founding readers, the ballot
js/views/members.js           the members' edition and the policy letter archive
js/views/advertise.js         rate card, audience and the sponsor firewall
js/views/about.js             standards, funding and contact
js/views/privacy.js           what the site stores and loads
js/views/terms.js             the terms of use
js/views/science.js           charts and claim/evidence flip cards
js/views/article.js           story page, glossary popovers, coverage elsewhere
js/views/bill.js              one bill: sponsor, status, history, deadlines, the story
js/views/state.js             one jurisdiction: rules, bills, coverage, deadlines
js/views/topic.js             every story on one topic
js/views/publisher.js         every story from one outlet
js/views/search.js            the full search results page
js/views/since.js             what changed since the last visit
js/views/changes.js           the tracker change log
js/views/traffic.js            the traffic page: daily visits, pages, referrers
scripts/fetch-wire.mjs        the feed fetcher the Action runs
scripts/fetch-traffic.mjs      reads the GoatCounter API once a day
scripts/build-static.mjs       writes feed.xml, sitemap.xml and robots.txt
feed.xml                      written by the Action: the thirty newest stories
robots.txt                    written by the Action: allow all, plus the sitemap once a domain exists
.github/workflows/wire.yml    the 30-minute refresh
.github/workflows/traffic.yml the daily traffic fetch
data/traffic.json             written by the traffic Action: thirty days of visits
data/news.json                the stories, with attribution
data/images.json              curated publisher images for stories whose feed has none
data/states.json              status and a note for 50 states + DC
data/state-details.json       reference values for the comparison view
data/bills.json               tracked bills and rules
data/calendar.json            dated deadlines
data/glossary.json             policy terms
data/topics.json               topics: a name, a line and the words they match
data/changes.json              state status moves that a bill row cannot carry
data/wire-meta.json           written by the Action: feed health and run time
data/supporters.json          founding readers, listed by hand once memberships open
data/letters.json             the monthly policy letters, shown in full on #/members
data/ads.json                 ad slots, switched off by default
data/sponsors.json            house sponsors, switched off by default
ads.txt                       authorized ad sellers (empty until a network approves)
```

## How the wire stays current

`.github/workflows/wire.yml` runs `scripts/fetch-wire.mjs` every 30 minutes (and on demand). The script reads twelve feeds: Marijuana Moment and NORML directly, seven Bing News searches and two Google News searches for outlet breadth. Bing carries real thumbnails and publisher links, so most cards get a photograph. It normalizes everything into the `data/news.json` shape, merges it with the existing stories, and writes `data/news.json` and `data/wire-meta.json` only when the stories or the feed health actually changed, so an idle run leaves the repository untouched. It refuses to overwrite the file if it parsed fewer than five stories, so a bad fetch leaves the site intact.

At runtime `js/live.js` reads that file from `https://raw.githubusercontent.com/<repo>/main/data/news.json`, with jsDelivr as a mirror and the bundled snapshot as the last resort. Home and the wire poll every five minutes while visible; new stories are prepended with a "New" pill and announced in a toast. After the data check the same run builds `feed.xml` and `robots.txt`, and `sitemap.xml` once a domain is set; see the feed section below.

## How it is paid for

Every story stays free. Three layers are built, and only the first two are live at launch:

- **Memberships.** `#/support` sells Supporter ($5/month or $48/year) and Founding ($120 once) tiers through Stripe Payment Links. The URLs live in `SITE.stripe` in `js/config.js`; an empty value shows the tier as opening soon, dashed and inert, rather than a dead button. Members get the members' edition of the Brief, deadline alerts and the policy letter, never a say over coverage; `#/members` shows the edition and every letter, with no sign-in.
- **Newsletter.** `SITE.newsletterUrl` holds the Beehiiv subscribe link. Until it is set, the cards say the daily email is launching soon and the button reads "List opening soon". Capture points are under the Brief, at the end of an article, on `#/support` and `#/members`, and in the footer.
- **Advertising and sponsorship, off by default.** `data/ads.json` defines four slots with reserved heights, and `data/sponsors.json` holds house sponsors. Set `SITE.ads.enabled` and `SITE.ads.script` to go live; `?ads=preview` shows labelled placeholders with no script. `ads.txt` is ready for a network's seller line. The right-rail slot is desktop inventory, so it is only built above 900px.

Google restricts cannabis content, so AdSense is unlikely to fill; the expected partners are an endemic network or a direct sponsor. The firewall is published on `#/advertise` and `#/about`: no sponsor inside a story body, no sponsor influence on tracker data, every paid placement labelled.

The 21+ notice and the ad consent bar are stored in `localStorage` and asked once. Nothing loads from an ad network before consent, and no audience data is sold.

**Custom domain:** set `SITE.origin` in `js/config.js`, point the domain at the published site, keep `ads.txt` at its root, then re-verify with the network. Once it is set the site writes a canonical link and an `og:url` for the view you are on; until then it writes neither. Nothing in the code assumes the `freemilk.app` address.

## Look and feel

Paper is the default: a newsprint ground (`#f6f3ea`), ink text, green accent, hairline rules, square labels and a shared type scale in which headings are Fraunces and everything else is Inter. The dark newsroom theme is kept in full and toggled from the nameplate; the choice is stored in `localStorage` under `gl.theme` and set before first paint by a small inline script, so there is no flash.

The nameplate is a two-row masthead — wordmark, tools, then a dateline rule with the issue date and the live status — and it compacts to a single row once you scroll. The dateline wraps onto two lines rather than truncating on a phone, and the blur behind the nameplate sits on its own layer so iOS never smears the wordmark. Five sections stay inline; Calendar, Science, Compare, Glossary, Sources, Support, Members, Advertise and About live in the More sheet, whose list scrolls inside the sheet, so nothing is hidden off the edge of the screen or below it.

The front page reads as a newspaper: breaking line, lead story, a stat strip of four figures that becomes a 2×2 block on a phone, the state ticker, the Brief, a most-read rail, a deadlines rail from `data/calendar.json`, per-section rails of three or four stories, cross-source clusters, and a mixed feed that runs three cards then compact rows with progressive loading.

## Rendering and motion

Route changes use the View Transitions API when the browser has it: one transition at a time, never on the first paint, and skipped for background live refreshes, with the group animation disabled so tall pages do not get scaled snapshots. Every view opens at the top, and the top is set again after the paint so a restored hash offset cannot win. Live updates repaint without a transition and without moving the reader's scroll. Artwork keeps its slow gradient motion, paused for cards that are off screen; the feed and the wire render in batches that load automatically as you scroll. The More sheet is opened without the modal focus step, so it never scrolls the page behind it, and a focus ring appears only after the keyboard has been used.

If the workflow cannot run — for example while GitHub has the account locked for billing — the repository file stops changing and the site quietly keeps the bundled snapshot. Nothing breaks; fix the account, then run the workflow once from the Actions tab.

**Changing the repo:** edit `WIRE_REPO` in `js/config.js`. The repository must be public for the browser to read the file.

## Routes

- `#/` front page (`?filter=saved` or `?filter=Science`, `?ads=preview`), `#/wire`
- `#/laws`, `#/bills` (`?state=TX`), `#/states`, `#/calendar`, `#/science`
- `#/compare` (`?a=PA&b=OH`), `#/glossary`, `#/sources`
- `#/support`, `#/members`, `#/advertise`, `#/about`, `#/privacy`, `#/terms`
- `#/search` (`?q=hemp`), `#/since`, `#/changes`, `#/traffic`
- `#/article/<id>` any story, `#/bills/<id>` any bill, `#/states/<code>` any jurisdiction
- `#/topic/<slug>` any topic, `#/source/<slug>` any publisher

`#/states?id=PA` is an older address for `#/states/PA`, and redirects to it.

The deadline calendar exports a single `.ics` for every dated entry and one file for the whole calendar, both with the same UID per event, so re-importing updates a date instead of duplicating it.

## Adding a story by hand

Add an object to `articles` in `data/news.json`: `id`, `title`, `dek`, `author`, `source`, `sourceUrl`, `publishedAt` (ISO), `category` (Federal, States, Hemp & THC, Science, Business), `states`, `tags`, `image`, `body` (paragraphs), `quote`. The Action merges with it rather than replacing it, so hand-curated bodies survive the next refresh when they are longer than the fetched version.

## Depth pages

Every story, bill, state and outlet links to a page of its own, and every page is deep-linkable on a static host.

- **Bills:** `#/bills/<id>` carries the sponsors, the status, the last action with its date, the bill's history, its deadline with an `.ics` button, the story it came from and the other bills in that state. The tracker row links here; the story link sits beside it.
- **States:** `#/states/<code>` carries the status and note, the reference values from `data/state-details.json`, the state's bills, its coverage, its deadlines and its status history. The tracker's side panel links to the page.
- **Topics:** `#/topic/<slug>` collects the stories whose tags match, or whose headline uses the topic's words. `data/topics.json` names the topics and the words they match; a slug that is not listed still gets a page. A story's tags are shown as topic links in its head.
- **Publishers:** `#/source/<slug>` collects every story from one outlet and links back to it. The story's breadcrumb and attribution card point here.
- **Search:** `#/search?q=` is the full results page across stories, bills, states, topics and terms. The command palette stays the quick version.
- **Change log:** `#/changes` lists every bill action and authored status move, newest first, filtered by kind, each row linking to the bill or state and to the story.

## Since your last visit

`js/visits.js` reads the previous visit from `localStorage` (`gl.lastVisit`) once at start-up, before writing the new stamp. Stories published and changes made after it carry a **New** pill, the front page shows a "since your last visit" line, and `#/since` lists them by day. "Mark everything read" moves the cut-off to now. The date never leaves the browser, and a first visit with nothing to compare says so.

## The reader's tools

- **Share:** `js/share.js` uses the browser's own sheet where it exists and copies the address otherwise. Every story, bill, state, topic and publisher page carries the button.
- **Reading time:** shown on a story's head and lead card only where the body is curated prose; an excerpt links out instead of claiming a length it does not have.
- **Text size:** `A−`/`A+` in a story's head scales the prose only, stored in `localStorage` under `gl.text`. It never changes a card, a tracker or the navigation.
- **Print:** a story prints as black on white, without the nav, footer, ad slots, newsletter or support strips, with the original address after the body and each external link printed in full. Figures and quotes are kept from breaking across pages.

## The feed and the sitemap

`scripts/build-static.mjs` runs in the Action after `check-data.mjs` and writes `feed.xml` with the thirty newest stories (title, link, publisher, category, date, excerpt), `robots.txt`, and `sitemap.xml` once `SITE.origin` is set. Without a domain the feed's links stay relative and no sitemap is written, because a sitemap cannot be relative. `index.html` links the feed as an alternate.

The story pages, the tracker pages and the change log carry their own head: title, description, a share image where the story has one, a canonical address, `og:` tags and `NewsArticle` structured data once a domain exists.

## The iOS app

A native SwiftUI app, **The Green Ledger**, lives in its own project beside this one. It reads the same JSON from `https://the-green-ledger.freemilk.app/data/` (falling back to `https://raw.githubusercontent.com/xSailorjerry/the-green-ledger/main/data/` and to a bundled snapshot) and carries every page here: Home, Wire, Laws, Bills, States, Calendar, Science, Compare, Glossary, Sources, Support, Members, Advertise, About, Privacy, Terms, a story, a bill, a state, a topic, a publisher, Search, Since your last visit and the change log, plus saved stories, deadline notifications and an `.ics` share.

It is free, collects nothing and has no ads or tracking. Memberships open in the app later through StoreKit, which is the only way to sell them there; until then `#/support` in the app explains the tiers and points at the web. Deadlines the reader saves get a local notification, scheduled on the phone; a status change cannot arrive without a server, so it shows in the app as the New pill.

**To publish:** use Publish in Project Details, then check that `SITE.origin` in `js/config.js` is the address it published to. The canonical links, `og:url`, `sitemap.xml` and the app's data all read that address. Point the custom domain at it later and change `SITE.origin` once.

**App Store:** 17+ for frequent references to drugs, category News, the privacy policy at `#/privacy`, "no data collected" in App Privacy, availability restricted to the territories where cannabis is legal, and review notes that say it is a news reader with no sales and no user content. Apple's 5.1.1(ix) prefers apps in highly regulated fields to come from a legal entity, so an individual account may be refused; the fallback is enrolling as an organization.

## Traffic

Visits are counted by GoatCounter: a visit is the first time someone opens a page, and reloading it or coming back does not count again. Nothing is kept in the browser — no cookie, no `localStorage` — and the daily totals keep the page, referrer, browser, system, country, language and screen width apart with no way to link one to another. No IP address, full user agent or tracker ID is stored, nothing is shared with a third party, and when the browser sends Do Not Track or Global Privacy Control nothing is counted and no script is loaded. Only the site and its FreeMilk preview links count; any other host leaves the numbers alone. The preview link's own visits are included, so the numbers count the editor's visits too; put an address in GoatCounter's Ignore IPs to leave your own out.

`js/analytics.js` adds `count.js` from `https://gc.zgo.at/count.js` after the first paint, with `data-goatcounter="https://tgl.goatcounter.com/count"`, and sends one count per route with the route's path and never its query, so `?filter=` or `?q=` cannot invent a page. `js/views/traffic.js` at `#/traffic` reads `data/traffic.json`: today, seven days and thirty days of visits, the pages opened, referrers, browsers, systems and countries. Counting only runs on the published host, so preview visits stay out of the numbers.

**To read the counts:** the code `tgl` is set in `SITE.analytics.code` in `js/config.js`; create a read-only API key at `tgl.goatcounter.com` (your name in the top menu → API), add it as the repository secret `GOATCOUNTER_TOKEN`, then run the traffic workflow once from the Actions tab. `.github/workflows/traffic.yml` runs daily at 06:10 UTC, leaves `data/traffic.json` alone when nothing changed, and drops a section the API refused rather than inventing it. The live dashboard is at `tgl.goatcounter.com`.

The consent bar is only for an ad network; counting visits asks nothing, and the privacy page and the terms say so. The native iOS app fetches the JSON itself and is not counted.

## Reference data

Bills, calendar entries, comparison values, the topics and the tracker change log are authored snapshots with an `asOf` date and a source link; they are not legal advice, and the interface says so. Bill actions come from `data/bills.json`, state moves that a bill row cannot carry from `data/changes.json`, and the topic words from `data/topics.json`. Update them when the record changes, and add a line to the changelog in `js/views/sources.js`.

## Credits and limits

Headlines, summaries and quotations are reproduced from their publishers with links to the originals. Article images come from the feed's own media, from Bing News thumbnails, or from the publisher page's share image, and are credited to the publisher; a curated map in `data/images.json` covers stories whose feed carries no picture. Anything still without one keeps the generated artwork, so a blocked hotlink never leaves a hole. Google News is used as a personal reader for breadth, with each item attributed. Animations respect `prefers-reduced-motion`: the hero canvas, marquees, reveals, flips and popovers all reduce to static states.
