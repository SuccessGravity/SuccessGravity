# SEO ledger

One row per shipped SEO change. Baseline = the URL's last 28 days from `seo-data/metrics/successgravity/latest.json` at the time of the change (or "no data").
Verdict 4–6 weeks later: ✅ helped · ➖ no clear change · ❌ hurt (revert or rethink), with the numbers behind it.

| Date | Item | Commit | URLs | Baseline (clicks / impr / pos / CTR) | Verdict (date) |
|---|---|---|---|---|---|
| 2026-11-02 | Setup: GA4 `generate_lead` events, IndexNow | (this commit) | all | no data | ✅ (2026-12-09) 66 `generate_lead` events in the 28 days to Dec 8; IndexNow runs after each merge |
| 2026-11-04 | C-01 / experiment `pricing-title-v2` (seo/experiments.json) | (this commit) | /pricing/ cloudways, miro, bitwarden, granola, printful, 15five, photoroom | 28 d to 2026-10-31: 0 / 649 / 16.2 / 0% (all other /pricing/: 2 / 6,368 / 38.6 / 0.031%) | ➖ unreadable (2026-12-02): 28 d to 2026-11-29: 2 / 30 / 13.5 / 6.7%, but the whole site fell ~99% from 2026-11-09 (M-03); re-judge 4 weeks after recovery |
| 2026-11-04 | X-04 fix: "free trial" no longer marks a tool as having a free plan (build-tools-json.js) | (this commit) | /pricing/cloudways/ (FAQ said it had a free plan) | — | ✅ (2026-12-02) correctness fix: /pricing/cloudways/ no longer claims a free plan |
| 2026-11-11 | X-05 trailing slash on 53 review links + seo-check `slash` rule | (this commit) | /review/* (no-slash variants, e.g. /review/tidio) | — (redirect variants, not ranking pages) | ✅ (2026-12-09) correctness fix: seo-check `slash` rule passes on every build |
| 2026-11-11 | C-02 SEO: keyword-map owner for comparison queries + hub ↔ guide links | (this commit) | /category/seo/, /best/best-seo-tools/ | 28 d to 2026-11-07: hub 0 / 190 / 63.7 / 0%; guide 0 / 563 / 46.4 / 0% | ➖ unreadable (2026-12-09): 28 d to 2026-12-06: hub 0 / 4 / 1.0, guide 0 / 6 / 1.0, no shared queries left; the site-wide drop (M-03) hides any effect |
| 2026-11-26 | M-03: bulk directory pricing pages noindex unless reviewed or in `keep` (48); sitemap 926 → 228 | (this commit) | ~700 /pricing/ pages | site: last 7 days to 2026-11-21: 0 clicks / 68 impressions (daily 6–21); 28 days to 2026-11-08: 13,309 impressions on /pricing/<id>/ pages | ❌ (2026-12-23) no recovery: last 7 days to Dec 19: 0 clicks / 30 impressions (daily 3–7); 28 days to Dec 19: 421 impressions; indexed 181 (unchanged). Step 2 proposed to David (D-04) |
| 2026-11-26 | Homepage tag cloud from all 1,341 tools (205 tags + 100% Free link, links to /directory/?tag=) + directory tag filter | (this commit) | /, /directory/ | — | ➖ (2026-12-23) navigation change, no search effect readable during M-03 |
| 2026-12-16 | X-06 part 1: Flick price corrected from an unverified "~$14/mo" estimate to Solo £14/month (vendor page); /pricing/flick/ held noindex until the M-03 verdict | (this commit) | /pricing/flick/, /, /finder/, /directory/ | 28 d to 2026-12-13: no impressions for /pricing/flick/ | correctness fix; check 2027-01-13 |
