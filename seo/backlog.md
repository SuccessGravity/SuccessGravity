# SEO backlog

Status: `ready` (do it), `blocked` (reason in notes), `done` (see ledger.md), `needs-david` (a decision only David makes).
Order within a status = priority (top first). New ids continue the prefix's numbering.
Prefixes: M measurement · T titles/descriptions · S structured data · C content · L internal links · X technical.

## ready

- **X-06** (2026-12-09) The 2026-12-07 content run added Metricool, Mangools and Flick to `index.html` programs with category keys `social-media` / `seo`, which map to no hub (build-categories warns), so they are missing from `/category/social-media/` and `/category/seo/`. Flick's price there is an unverified estimate ("Solo ~$14/mo … (verify on flick.social/pricing)"), shown on `/pricing/flick/` and the homepage. Fix: run `automation/price-watch.md` for Flick (replace the estimate with the vendor's page, or "See official site"), then set the keys to `social-media-management` / `seo-tools`. Changing the keys rewrites the alternatives box on ~35 social-media pricing pages, so do it with the review gate. Ship after the M-03 verdict unless the price fix alone is quick.
  Success: no "categories without a hub" warning; no "~" or "verify on" prices in programs.
  **2026-12-16:** Flick price fixed (Solo £14/month from flick.social/learn/pricing, logged in Price Watch). Still open: the category keys, plus Flick's directory record carries pros and cons nobody verified (e.g. "AI caption tool is trained on high-performing social posts"); check them against Flick's own pages or remove them.

- **M-03** (2026-11-18, top priority) **Search impressions fell ~99% from 2026-11-09** (daily ~2,200 on Nov 6–8 → 8–28 a day on Nov 9–14), clicks to ~0. Not technical: robots.txt allows all, pages return 200 to a Googlebot user agent, URL Inspection still shows 503 pages "Submitted and indexed" with successful fetches on Nov 13, and no page dropped out of the index. The owner's other sites (bestloanusa, cpacedesk, bizhigher, marketingkorean) show no drop on the same days, so it is specific to this site. It coincides with Google's November 2026 core update (rollout announced 2026-11-10, about two weeks). Google advises waiting for the rollout to finish before judging.
  Plan: no ranking experiments until the rollout ends (about 2026-11-24); re-read the daily numbers then. Hypothesis to test with David: the site adds about 20 templated directory tools a day (sitemap 630 → 763 URLs in one week), which Google may treat as scaled, low-value pages.
  Success: daily impressions back above 1,000 within 4 weeks of the rollout ending.
  **2026-11-25:** no recovery. Daily impressions Nov 15–21: 7, 7, 11, 21, 9, 7, 6 (last 7 days 68, -97%). Indexed count unchanged (502), none dropped out, but Google has almost stopped crawling: 13 URLs crawled in the last 7 days, 366 sitemap URLs never crawled. Meanwhile the sitemap grew 763 → 909 in one week (daily directory routine, ~17 new indexable pricing pages a day). The owner's other sites rose over the same days. Whether the core update has finished is not confirmed yet.
  **2026-11-26 diagnosis (with David's go-ahead):** the drop (Nov 9 PT) came a day *before* the core update started (Nov 10, 18:06 UTC), so the core update is not the main explanation. No site-wide technical change shipped Nov 3–9 (robots, templates, site.js untouched). The pattern fits a site-wide quality demotion: in six weeks the sitemap grew 305 → 926 URLs, 84% of them generated /pricing/ pages (~430 words each, one unique sentence plus shared tables). The Nov 5–8 spike was Google testing those pages at positions 75–95 ("semrush pricing", "zendesk pricing"), then dropping the site.
  **Action 2026-11-26:** bulk directory tools are now `noindex` unless reviewed or in `seo/index-decisions.json` → `keep` (46 tools with 50+ impressions in the 28 days to Nov 8, plus 2 pricing-title-v2 experiment pages). Indexable pricing pages 778 → 80; sitemap 926 → 228. New directory tools start noindex. Next: David resubmits the sitemap (D-02); judge on 2026-12-23 (4 weeks) by daily impressions and indexed count. If still flat, next candidates: thin category-hub tool lists and /new/.
  **2026-12-02 (week 1 after the action):** daily impressions Nov 22–29: 4, 11, 44, 64, 23, 17, 13, 16 (last 7 days 188, +189% on a tiny base; still ~1% of early November). Sitemap now 231 URLs, 181 indexed (78%); Google has to recrawl the ~700 noindexed pages before it sees the change. People (bot split, seo-data #12): 222 of 3,016 GA4 sessions in 28 days; the rest is a Singapore headless crawler and proxy bots. No page changes until the 2026-12-23 verdict, so the effect stays readable.
  **2026-12-09 (week 2):** no recovery. Daily impressions Nov 30 – Dec 8: 9, 7, 19, 8, 3, 15, 6, 10, 1; last 7 days 67 (-64%). 28 days to Dec 6 (first window fully after the drop): 479 impressions, 1 click. Indexed 181 / 239 (unchanged); 20 sitemap URLs crawled in 7 days. People 239 of 3,312 GA4 sessions. Still no page changes until 2026-12-23.
  **2026-12-16 (week 3):** flat. Last 7 days 64 impressions (-4%), 0 clicks; daily Dec 4–14: 3, 15, 6, 10, 2, 4, 3, 21, 17, 7, 3. Indexed 181 / 247 (unchanged); 43 sitemap URLs crawled in 7 days (was 20). People 270 of 3,604 GA4 sessions.

- **C-01** Striking-distance queries (rank 8–20). **2026-11-04: experiment `pricing-title-v2` running** on 7 pricing pages (Cloudways, Miro, Bitwarden, Granola, Printful, 15Five, Photoroom): title states the real entry price and free-plan status, the description leads with the cheapest plan, and the FAQ adds "What is the cheapest … plan?". Verdict on 2026-12-02 vs the other pricing pages (ledger). Not included because the vendor page couldn't be read: Omnisend (price missing from the HTML), Envato Elements (403), Pleo (yearly or monthly unclear). Cloudways kept its Oct 4 check (403 today).
  If the verdict is positive → **needs David**: roll the title template out to all indexable pricing pages.

- **L-01** Indexable pages with fewer than 3 internal links pointing at them (19, listed by `seo-check.js`, e.g. `/alternatives/clickup/`, `/alternatives/hubspot/`), and 12 keyword-map support pages that don't link to their owner (mostly review ↔ alternatives). Add the links where a reader would want them.
  Success: count under 5 in the check report.

- **S-01** Add JSON-LD to the 13 indexable pages that have none (`node scripts/seo-check.js` lists them): `/review/`, `/compare/`, `/category/`, `/new/`, `/how-we-review/`, `/finder/`, `/free-tools/`, `/alternatives/`, `/best/`, `/directory/`, `/guides/`, `/pricing/`, `/contact/`.
  Use `CollectionPage` + `BreadcrumbList` for hubs, `WebPage`/`AboutPage`/`ContactPage` for the rest. Generated pages (`/pricing/`, `/category/`) change in their build script.
  Success: no "missing structured data" pages in the next technical scan. Source: 2026-11-02 scan.

- **C-02** 18 category hubs are titled "Best … in 2026 — Compared & Reviewed", the same intent the `/best/` guides own (CRM, email, SEO, AI writing, video, social, websites, loans). The keyword map gives "best <topic>" to the `/best/` guide and gives hubs "<topic> tools: prices & free plans", like the 5 newer hubs. First check `latest.json` for which page currently gets impressions for each "best …" query. Where the hub is the one ranking, record it as owner in `keyword-map.json` → `manual` instead of retitling. Otherwise retitle the hub in `data/category-hubs.json` / its page, 4 hubs per week, and link it to the guide.
  Success: no query in `cannibalization` shared by a hub and a guide; hub CTR not lower 4 weeks later.
  First data confirms it: social-media management queries show both `/category/social-media/` and `/best/best-social-media-management-tools/` (4 queries). Also `/pricing/zoho-books/` vs `/pricing/zoho-expense/` for "zoho pricing".
  **2026-11-11 SEO done:** comparison queries ("seo tools comparison" 23.5 vs 33, "compare seo software" 47.7 vs 58) go to the hub → `manual` cluster `cmp:seo-tools` (owner `/category/seo/`); "best seo tools" stays with the guide. Hub ↔ guide now link to each other. The hub title still starts with "Best SEO Tools"; retitle it around "SEO tools comparison: prices & free plans" with the next hub batch. Next: social media hub vs guide.

- **C-03** Surfer is listed twice: core "Surfer SEO" (`/review/surfer-seo/`, `/pricing/surfer-seo/` noindex, $89/month) and directory "Surfer" (`/pricing/surfer/`, $49/month billed yearly, verified 2026-10-24). The $89 figure appears on about 18 pages. Run `automation/price-watch.md` for Surfer, update every page that carries the price, then decide which pricing URL owns "surfer seo pricing" and point the review's pricing link at it.
  Success: one Surfer price site-wide, one pricing page indexable, no Surfer pair in `cannibalization`.


## blocked

- **T-03** (2026-12-09) `/price-watch/` is the only page with a top-10 position (6.0, 163 impressions, 1 click, CTR 0.6% in the 28 days to Dec 6; `lowCtr`). Rewrite the title and description around the latest dated price changes.
  Blocked until the M-03 verdict (2026-12-23): no page changes before then. Success: CTR above 2% at a similar position.
- **T-01** Titles over 65 characters: 534 of 550 sitemap pages (most end in " | Success Gravity"). Google rewrites or truncates them.
  Wait for data: shorten first on pages with impressions ≥ 100 and CTR below the site median (`lowCtr` in latest.md), 15 pages per week. Never rewrite all titles at once.
- **T-02** Meta descriptions over 165 characters: 416 pages. Same rule as T-01: start where `lowCtr` shows the loss.
- **X-01** Index coverage of `/pricing/` pages. The tooling is ready (`scripts/index-report.js` → `seo/index-decisions.json`, applied by `build-pricing.js`). The first decisions need 28 days of URL Inspection history, so earliest about 2026-12-01. Until then, act only on "needs internal links" rows.

## needs-david

- **D-03** (2026-11-18, raised again 2026-11-25: no answer yet, sitemap +146 URLs since) Search Console → Security & Manual actions → Manual actions: confirm there is none (only the owner can see it). Then decide whether to pause the daily directory additions, or keep new tools `noindex` until they have a review or real content, while M-03 is open.
- **D-02** Search Console → Sitemaps: resubmit `https://successgravity.com/sitemap.xml`. 23 sitemap URLs are "URL is unknown to Google" and 148 are discovered but not crawled (index check 2026-11-03). 2026-11-10: 72 unknown, 59 discovered but not crawled, 497 of 630 indexed (79%). IndexNow covers Bing only.
- **D-01** Bing Webmaster Tools: verify successgravity.com (import from Search Console takes 1 minute). IndexNow already pings Bing; Webmaster Tools shows whether pages are indexed, and Bing's index feeds ChatGPT search.

## done

- **X-05** (2026-11-11) 53 `review:` paths in `index.html` programs lacked the trailing slash (e.g. `/review/tidio`), so Search Console saw redirecting URL variants. Fixed, and `seo-check.js` now blocks internal links to a page's no-slash variant (rule `slash`).
- **L-02** (2026-11-11) `/stack/` and `/price-watch/` are now indexed (index check 2026-11-10). No footer change needed.
- **X-04** (2026-11-04) "3-day free trial" made Cloudways count as having a free plan, so its page said "Yes, free plan". `build-tools-json.js` now ignores "free trial" (only Cloudways was affected). Seven prices re-verified on the vendor pages (Miro, Bitwarden, Granola, Printful, 15Five, Photoroom, Cloudways). The review gate caught two listing errors, both fixed: Photoroom has a free plan for personal, non-commercial use (help center; the listing said none, logged in Price Watch), and Cloudways' Flexible trial is 5 days, not 3.
- **M-02** (2026-11-02) First measurement (dry run): 28 days 10,329 impressions, 3 clicks, average position 43.4; 283 pages and 1,717 queries with impressions; pricing pages hold 66% of impressions. GA4: 152 sessions, mostly direct with 0% engagement on `/pricing/` pages (likely bots from China, Russia and Singapore); 8 organic sessions. No AI-assistant visits yet. `generate_lead` went live today.
- **X-03** (2026-11-02) Index-decision tooling for pricing pages (#4) and AI-visit tracking in seo-data (#5, seo-data PR #9). Review gate `automation/review-gate.md` (#3).
- **K-01** (2026-11-02) Keyword map `seo/keyword-map.json` (533 clusters) and its check. Static review → pricing links on 33 reviews (`SG-PRICELINK`, kept by `build-pricing.js`).
- **M-01** (2026-11-02) Search Console + GA4 connected to seo-data (Check Google access passed). First 7 days in GSC: 5,598 impressions, 1 click.
- **X-02** (2026-11-02) Gate `scripts/seo-check.js` added. It found and fixed: broken JSON-LD on `/alternatives/clickup/` (unclosed answer) and `/best/best-email-marketing-tools/` (duplicated publisher line), `/best/` missing from the sitemap, and `/submit-tool-preview/` indexable (now noindex).
