# DevCheap — Don Norman Audit: GitHub Issues

Created from a complete read-only audit across four surfaces (search/navigation, page templates, forms/feedback, CSS/rendered look) + live-site verification. Each issue cites file:line evidence and the Norman principle violated.

---

## P0 — Blocks or misleads the primary goal

### 1. Dead-end search recovery: 404 → `/#search?q=` discarded by homepage
**Norman:** False affordance; gulf of execution  
**Files:** `js/404-search-handler.js:3-8`, `index.html:62` (JSON-LD), `js/search.js:1043`  
**Impact:** User searches on 404 page, hits Enter, lands on unfiltered homepage with no indication anything happened. Google Sitelinks SearchBox sends real users to same dead URL.  
**Fix:** Read `?q=` in `boot()`, populate `#search-input`, render, scroll to `#deals`; add `id="search"` anchor; repoint handler + JSON-LD to `/?q=…`.

### 2. Keyboard system fully implemented but never loaded by any page
**Norman:** Invisible affordance; dead code  
**Files:** `js/keyboard.js` (all), repo-wide grep `keyboard.js` → 0 HTML loads it  
**Impact:** `/`, `j`/`k`, `Enter`, `Esc`, `?`, `g`-chords exist in code but no user can reach them. Help overlay unreachable.  
**Fix:** Load `js/keyboard.js` on homepage/stack/LLM pages; add `#keyboard-live-region`; footer signifier "Press ? for shortcuts".

### 3. Affiliate status invisible at click point; transparency promises a badge that doesn't exist
**Norman:** Affordance vs. signifier; conceptual model  
**Files:** `scripts/build.js:184-187` (silent URL swap), `build.js:422` + `build.js:1690` (identical CTA), `css/style.css:713-715` (color-only stripe), `templates/transparency.html:76,93` (false promise)  
**Impact:** At moment of "Claim Deal" user cannot distinguish editorial vs commission link. Transparency page claims a badge exists — user's model is *worse* than if site said nothing.  
**Fix:** Render "Claim Deal · Partner link" (or labeled `Partner` chip) for `has_affiliate` deals; correct transparency's two sentences until shipped.

### 4. Money's influence contradicts trust pages AND the build
**Norman:** Conceptual model vs. system image  
**Files:** `templates/transparency.html:107,147` (denies paid placement), `templates/sponsors.html:105-115` (sells "Top Picks Slot $500/mo", "category takeover"), `scripts/build.js:1589-1595` (affiliate bypasses 8.0 threshold), `build.js:1602-1603` (fills Top Picks with affiliates first), `js/search.js:20-28` (mirrors), `transparency.html:92` vs `rating-rubric.html:138` (contradict on rating bump)  
**Impact:** Two mutually exclusive mental models of how Top Picks/grid are chosen. "Independent directory" undermined by site's own system image.  
**Fix:** Pick one story; enforce at build time; add test asserting transparency copy ↔ featured-filter logic agree.

### 5. Advertised 1–10 rating system shown nowhere a decision is made
**Norman:** Knowledge in the world; gulf of evaluation  
**Files:** `build.js:693,1593,478` (scores drive everything), `category/ai-and-llm/index.html:526` (advertises "1.0–10.0"), `build.js:424-439` (zero scores on cards), deal detail pages (no score/breakdown), `rating-rubric.html:199` (false claim "factor breakdown on every page"), `build.js:1373` (only visible score = transparency affiliate table)  
**Impact:** Users cannot compare 6.8 vs 8.2; "Recommended" is unexplained verdict; scale explanation unreachable from decision surfaces.  
**Fix:** Render `deal.rating` (e.g. "8.2/10") + rubric link on every card/detail; add factor breakdown to detail sidebar; or delete "1.0–10.0" stats and rubric claim until shown.

---

## P1 — Persistent mislead or error-prone

### 6. Back/forward restores only sort+page; filters/categories/chips go stale
**Norman:** Mode error; gulf of evaluation  
**Files:** `js/search.js:1189-1192` (popstate), `:1170-1183` (restores only sort+page), `:634-642`/`:745-757` (filters write URL via `replaceState`), `:824` (only pagination uses `pushState`)  
**Impact:** After `?category=database&free=1`, Back reverts URL but chips stay visually active — URL and screen disagree. Reload required to escape.  
**Fix:** Extract param-restoration from `boot()` into shared function called by popstate; sync chip/`aria-pressed` classes + search input; use `pushState` for filter/category/sort.

### 7. Search query persists nowhere (not in URL, not in badges, gone on reload, unshareable)
**Norman:** Visibility; recognition over recall  
**Files:** `js/search.js:944-948` (input listener writes nothing), `:889-912` (badges omit search term), `:299` (zero-results chip shows term only in empty state)  
**Impact:** Reload mid-search loses term; count flips to "367 active"; views unshareable. Badge undo ignores most-used filter.  
**Fix:** Debounced `?q=` write + restore in boot/popstate; removable search badge.

### 8. Theme: forced dark, flash of wrong theme, system preference ignored
**Norman:** Broken evaluation; consistency  
**Files:** `css/style.css:2-6` (dark default), `:41` (light override only), no `prefers-color-scheme`; `search.js:427-452`/`js/theme.js:28` apply theme on `DOMContentLoaded` (post-paint); `index.html:9-10` meta `theme-color` follows OS while page stays dark  
**Impact:** Guaranteed dark flash for light users; browser chrome/page disagree; two-state toggle with no "system" option.  
**Fix:** Inline pre-paint bootstrap in `<head>`; three-state toggle (dark/light/system) with `matchMedia` listener; align meta `theme-color`; dedupe three theme copies.

### 9. Disabled/dead controls lack real signifiers (inline-only, inconsistent)
**Norman:** Constraints; feedback  
**Files:** `index.html:280,298,334,370,501,517,533,549,565,581,597,613,629,661,677,693,709,725,741,773,805,821,837,853,869,901,917,933,949,965,997,1013,1029,1045,1077,1093,1109,1141,1157,1173,1189,1205,1221` (inline `opacity:0.5;cursor:default`), `js/search.js:355`, `css/style.css:1580` (only `.page-btn[disabled]` has real rule), retired deals rendered as bright-blue primary CTA (`search.js:371-373`), newsletter `btn.disabled=true` with no label change (`search.js:518`)  
**Impact:** Dead controls still read as actions; `cursor:default` vs `not-allowed` contradict; newsletter swallows submits silently; retired "No longer available" styled as most inviting action.  
**Fix:** CSS disabled states for all button classes; retire inline styles; gray-out retired primary button.

### 10. Subscribe feedback transient and non-actionable
**Norman:** Proportional feedback  
**Files:** `js/search.js:499-508` (errors vanish in 3s), `subscribe.js:159` ("Try again in a few minutes" disappears), `subscribe.js:130,167` (two 403 causes → same "Blocked by security"), `js/report-deal.js:19-24` (correct persistent pattern exists but is dead code)  
**Impact:** Users slip into repeated failed submissions; ad-blocker users permanently locked out with no recovery.  
**Fix:** Persistent inline status element; distinct 403 messages ("Verification failed…" vs "Forbidden"); keep until next attempt.

### 11. Unsubscribe asserts success it didn't achieve
**Norman:** False feedback; lock-out  
**Files:** `functions/api/unsubscribe.js:41-67` (renders "No more emails" unconditionally), `:41-57` (Resend delete best-effort), `:21-26` (Referer 403s legitimate webmail users with gaslighting message), `subscribe.js:47` (bare `?email=` link, no token)  
**Impact:** Users receive next issue after confirmation → trust collapse; third parties can unsubscribe anyone by guessing email.  
**Fix:** Success only on actual delete; signed token links; demote Referer 403 to log-only signal.

### 12. Report-deal community loop has no UI anywhere
**Norman:** Gulf of execution — intention cannot become action  
**Files:** `js/report-deal.js` (promises full loop), repo-wide grep `report-deal|correction-count|Report an issue` → 0 HTML matches, no page loads `js/report-deal.js`; server fully live (`functions/api/report-deal.js`, `functions/api/corrections.js`) with no consumer  
**Impact:** Reader who spots wrong price/dead expiry has no correction path; hidden `mailto:` behind `⋯` overflow menu is only signal.  
**Fix:** Render report form + `js/report-deal.js` on deal detail pages; show corrections counts; collapse three correction channels (`hi@devcheap.page`, `hello@devcheap.click`, GitHub issue) into one.

### 13. `/r/` redirect tier bypassed in practice (437 orphan pages)
**Norman:** Inconsistent mapping  
**Files:** `index.html:279`/`js/search.js:345`/`affiliate.js` (all link directly to vendors with UTM), glob `r/*/index.html` → 437 pages, grep `href="/r/` → 0, `_redirects` no `/r/` rules  
**Impact:** Designed "leaving the site" signifier (`r/cloudflare/index.html:20`) never appears; two surfaces implement same action differently.  
**Fix:** Route all claim links through `/r/<id>/` (keep UTM inside redirect target) or delete the tier — one path consistently.

### 14. Newsletter submit: invisible Turnstile challenge, no submitting state
**Norman:** Proportional feedback; forcing function without signifier  
**Files:** `index.html:1261` (0×0 hidden widget), `js/search.js:86` (`appearance: 'execute'`), `:513-519` (btn.disabled=true, label unchanged, 8s wait, no "Subscribing…" or "Verifying…")  
**Impact:** Click produces dead button while invisible bot-check runs; timeout surfaces as "Blocked by security" with no explanation.  
**Fix:** `textContent = 'Subscribing…'` immediately; visible widget box or `aria-live` line during await.

---

## P2 — Consistency, hidden affordances, motor/contrast constraints

### 15. Five nav variants, four footer variants; trust pages unreachable from decision surfaces
**Norman:** Consistency & standards  
**Files:** `index.html:134-137` (Top Picks/Deals/LLM/Newsletter), `templates/deal-detail.html:412-413` (All Deals/Newsletter), `templates/llm-provider-hub.html:150-152` (+Stack Builder), `templates/stack.html:85` (only page with `aria-current`), `build.js:1333-1347` (startup-programs: **no nav**), `templates/voice.html:48` (bogus `</nave>`), `/archive`, `/sponsors/`, `/rating-rubric/` linked from almost nowhere  
**Impact:** User's model of "the site" resets per page type; trust content disconnected from deal pages.  
**Fix:** One shared nav/footer partial; propagate Rubric/Transparency/Archive/Sponsors/Startup/Stack links; fix `</nave>`.

### 16. Deal breadcrumb's category link malformed → lands on unfiltered homepage
**Norman:** Mapping (label→effect)  
**Files:** `templates/deal-detail.html:426` (`href="../../?category={{DEAL_CATEGORY_SLUG}}"`), `build.js:1759` (renders raw `hosting &amp; cloud`), `js/search.js:978-993` (no matching `.cat-btn` → activates "All"), JSON-LD disagrees with visible link (`deals/vercel/index.html:403` vs alternatives `../../category/ai-and-llm/`)  
**Impact:** Primary spatial map "up to category" goes sideways to everything silently.  
**Fix:** Emit `/category/<slug>/` in breadcrumb + JSON-LD (reuse `categorySlug()`).

### 17. Retired deals: correct "no" but dead-end recovery; copy contradicts retirement
**Norman:** Error prevention & recovery  
**Files:** `deals/baseten/index.html:512,514,536` (unmistakable retired state), `build.js:784-888` (alternatives generated), grep `href="/alternatives/` → 0, `build.js:421` (card recovery = hover-only `title`), `deals/baseten/index.html:571-572` (FAQ contradicts: "Yes, free tier" next to "Retired… nothing to claim")  
**Impact:** Natural next question ("what instead?") has existing answer one click away with no signifier; model oscillates.  
**Fix:** "See alternatives →" link on retired detail/card; branch `generateFallbackFaqs` on `isRetiredDeal`; make alternatives pages state tool's status.

### 18. LLM provider detail pages render raw template syntax `{{this}}`
**Norman:** False affordance; system image = unmaintained  
**Files:** `llm-providers/groq/index.html:105` (verbatim `<span class="lpd-gate {{#eq this 'none'}}lp-gate--none{{/eq}}">{{this}}</span>`), `build.js:1467-1479` (flat `.replace()` only), CSS defines `.lpd-gate--none` but template emits `lp-gate--none`, hardcoded "167 other providers" (`:164`) vs 181 in data  
**Impact:** Strongest signal of unmaintained system image on trust-critical page.  
**Fix:** Build-side gate-chip renderer; fix class name; swap "167" for `{{LLM_PROVIDER_COUNT}}`.

### 19. Card titles clickable but styled static; JS-rendered titles not links
**Norman:** Affordance  
**Files:** `index.html:475` (invalid inline `hover:text-decoration:underline` — Tailwind syntax ignored), `.deal-card-title a` no hover rule in CSS, `js/search.js:377` (renderer emits `<h3>` no link), `css/style.css:766` (top-picks titles *do* underline — same family, different convention)  
**Impact:** Users learn titles aren't links; navigation cost on core browsing surface.  
**Fix:** Delete invalid inline style; add `.deal-card-title a:hover` underline in CSS; make renderer consistent; or make whole card one `<a>`.

### 20. "Related deals" / "alternatives" are category neighbors, mislabeled
**Norman:** Mapping  
**Files:** `templates/deal-detail.html:512` ("Other {{DEAL_CATEGORY}} Deals"), `build.js:1700-1706` (cross-category fill, heading never changes), `build.js:808-821` (alternatives same fill under "verified ${category} options"), two competing surfaces never cross-reference  
**Fix:** Label by actual rule ("More AI & LLM deals"); introduce cross-category fallback explicitly; link detail → `/alternatives/<slug>/`.

### 21. Sponsors page: five clickable-looking buttons that do nothing; page unreachable
**Norman:** False affordance  
**Files:** `templates/sponsors.html:103,115,127,139,150` (buttons styled `cursor:pointer`, primary fill, no JS handler), `:181-182` (copy promises "click the button — it opens a pre-filled email"), grep `href="/sponsors` → self-references only  
**Impact:** Prospective sponsor clicks, nothing happens; most visitors never find page.  
**Fix:** Wire buttons to promised pre-filled mailto (package name injected) or `<a href="mailto:">`; link `/sponsors/` from footer.

### 22. Dual score scales (1–10 rubric vs 0–100 Ease) with no codebook
**Norman:** Conceptual model  
**Files:** `build.js:359` (`Ease score ${g.ease_score}/100` chip, no link to methodology), `rating-rubric.html` (1–10)  
**Fix:** Link `ease_score` to hub legend ("what's Ease?").

---

## P3 — Polish, hygiene, latent hazards

### 23. Zero `:active`/pressed feedback anywhere
**Norman:** Feedback immediacy  
**Files:** `grep :active css/style.css` → 0 matches  
**Fix:** Grouped `:active` scale rule for all controls.

### 24. Focus-visible coverage ~7%; one rule removes the ring; `.keyboard-selected` has no CSS
**Norman:** Feedback; keyboard visibility  
**Files:** `css/style.css:1581` (good), `:1327-1332` (`outline: none`), `js/keyboard.js:53` (adds `.keyboard-selected`), grep `keyboard-selected` in CSS → 0; `.theme-btn` 28×28px, `.search-clear` 24×24px, pills 26–32px tall, 5–6px gaps  
**Fix:** Grouped focus-ring rule; real `.keyboard-selected` style; hit-area expansion `::after { inset: -8px }` on rail controls.

### 25. Light theme breaks signifiers; contrast failures
**Norman:** Consistency across modes  
**Files:** `--green #30d158`, `--orange #ff9f0a`, `--purple #bf5af2`, `--red #ff453a` never remapped in `[data-theme="light"]` (~2:1 on white); program tags/affiliate stripe/spotlight hard-coded dark-only; `--text-tertiary #6e6e73` fails AA on all card surfaces (~3.3–4.1:1) at 11–13px  
**Fix:** Light-theme overrides for all four semantic colors; raise `--text-tertiary`; tokenize dark-only palettes.

### 26. Count-line bait-and-switch; results-hint frozen/hidden
**Norman:** Visibility of system state  
**Files:** Static "367 active deals" (`index.html:457`) → "Showing 1–24 of 46 featured deals · 361 active total" after load (`search.js:285-291`), `.results-hint` hidden forever after first render (`search.js:323`) contradicts empty state  
**Fix:** Single scope label ("46 featured · 361 total"); hint visibility as function of state.

### 27. Stale/hardcoded counts and dates
**Norman:** Visibility of system state  
**Files:** `templates/sponsors.html:11` ("5,000+ Developers/Day") vs `build.js:1429` (`~100 sessions/day (target)`); hub "Last verified" stamped at build time (`build.js:1105`); deal pages show real `verified_at` only when structured data exists (`deals/baseten/index.html:564` vs absent on `deals/vercel/index.html`)  
**Fix:** Persist real `verified_at` per dataset; label build-stamped dates "Page updated"; honest sponsors number.

### 28. Misc hygiene
**Norman:** System image = maintained  
**Files:** Double gtag on every deal page (`templates/deal-detail.html:28-35` + `:391-398`); `sanitize-deal-value.js` swaps corrupt text → "See details" with only `console.error`; `/r/<id>/` in sitemap (`build.js:1809`); `archive.html` linked only from `llms.txt`; `js/theme.js` duplicates `search.js:427-452`; `keyboard.js` latent hazards if wired (`g` mode no indicator, `s` hijacks focus, Esc swallowed, Enter claims instead of opening details)  
**Fix:** Clean up each.

---

## What's Done Right (Norman Strengths — Do Not Regress)

- **Eligibility panel** — best knowledge-in-the-world: "Card requirement not confirmed" chip, source + date, "Eligibility is the provider's, not ours."
- **Real buttons everywhere** — filters are `<button type="button">` with `aria-pressed`/`aria-selected`; `.archive-toggle[aria-pressed="true"]` honestly styled.
- **Pagination as model control** — hover gated to enabled, real disabled style, proper 2px focus ring + offset, `cursor:default` on current.
- **Copy-code multi-channel feedback** — green text/border/ring + label swap + pop animation; survives color blindness.
- **Inline links genuinely underlined** in prose — distinguishable from plain text.
- **Skip link visible-on-focus**; `prefers-reduced-motion` block exists.
- **Retired offers never marketed** — enforced in one place, non-clickable "No longer available" with reasons; merged duplicates 301'd both slash forms.
- **Unsubscribe is true one-click escape** — plain GET, no account/password, decisive confirmation with forward path.

---

## Suggested Labels

- `norman-audit` — all issues
- `P0-critical` — issues 1–5
- `P1-high` — issues 6–14
- `P2-medium` — issues 15–22
- `P3-low` — issues 23–28
- `accessibility` — issues 2, 9, 10, 11, 14, 24, 25
- `trust-credibility` — issues 3, 4, 5, 12, 17, 18
- `navigation` — issues 1, 6, 7, 8, 15, 16, 20
- `ui-feedback` — issues 9, 10, 14, 23, 24

---

## Next Steps

1. Create these 28 issues on GitHub (use the labels above).
2. Establish a green baseline: `npm run build && npm test`.
3. Tackle P0s in order: search `q` recovery → keyboard wiring → affiliate signifier → trust-page reconciliation → rating visibility.
4. Add regression tests for each fix (e.g., test that 404 search → homepage works; test that rating renders on cards; test that theme has no flash).