# Korea Unpacked Toolkit — Korea 2026 Travel Hub

The all-in-one companion site to the **Korea Unpacked** blog (https://koreaunpacked1.blogspot.com): a filtered **Guide Hub** for all 8 Seoul guides, **5 free interactive tools**, a **Most Booked Essentials** strip and a **Recommended Essentials & Tours** section — matching the blog's Thom Browne-inspired look (matte gray `#67686D`, navy `#1B2446`, red `#E31837`, crisp white cards, tricolor stripe).

Pure HTML/CSS/JS — no build step, no dependencies. Hosted on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The hub: sticky category nav (All Guides / Airport & Transit / Seoul Areas / Food & Apps / Shopping & Tax / Interactive Tools / Tours & eSIM), hero + quick-start chips, **Most Booked Essentials** (6 offers near the fold), **Start Here** 4-step cards, **Guide Hub** (8 posts with category filter, live search, key takeaways, read time), **5 tools** (`#transit`, `#tax`, `#order`, `#planner`, `#checklist`), **Recommended Essentials & Tours** (`#essentials`), **FAQ** (`#faq`). |
| `styles.css` | Theme + all v2 hub components (sticky header, guide cards, offer cards, planner day cards, checklist, FAQ). Mobile-first, responsive at 1024 / 1000 / 860 / 720 / 380 px. |
| `app.js` | Guide hub filter + search (`?q=` landing too), Transit Card Finder, Tax Refund & FX converter, Restaurant Allergy Card generator, **1–5 Day Itinerary Planner** (3 vibes × 5 days), **Pre-Flight Checklist** (localStorage), rates editor, card overlay. |
| `about.html` | About page, sources, editorial & affiliate disclosure, disclaimer (AdSense review). |
| `privacy.html` | Privacy Policy — localStorage (`ku_fx_rates_v1`, `ku_checklist_v1`), hosting logs, AdSense cookies, affiliate links, GDPR/CCPA rights. |
| `robots.txt`, `sitemap.xml` | Search-engine files for `https://greytube23-byte.github.io/`. |
| `assets/favicon.png`, `assets/og-image.png` | Favicon and 1200×630 Open Graph/Twitter image. |

## 1. Deployment (live)

- **Live URL:** https://greytube23-byte.github.io/
- **Repository:** https://github.com/greytube23-byte/greytube23-byte.github.io (public, GitHub Pages user site, branch `main` / root)
- **Hosting:** GitHub Pages. Any push to `main` redeploys automatically (usually within 1–2 minutes).

### Connecting a custom domain later

Replace `https://greytube23-byte.github.io` with the new URL in `index.html`, `about.html`, `privacy.html`, `robots.txt` and `sitemap.xml`, add a `CNAME` file containing the domain, then set the domain under Repository **Settings → Pages → Custom domain**:

```bash
grep -rl "greytube23-byte.github.io" . --exclude="*.png" | xargs sed -i 's|https://greytube23-byte.github.io|https://YOUR-DOMAIN|g'
```

### Local test

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## 2. SEO & structured data

- `<title>`: `Korea Travel 2026 Tools: Seoul Transit Card & Tax Refund Calculator + Seoul Guides | Korea Unpacked`
- Keyword-rich `<meta name="description">`, Open Graph + Twitter cards, canonical, favicon.
- JSON-LD `@graph` in `index.html`: `WebSite` (with `SearchAction` → `/?q={search_term_string}`), **5 × `WebApplication`**, `ItemList` (8 guides), `FAQPage` (8 Q&As matching the visible FAQ).
- `sitemap.xml` (home, about, privacy — lastmod 2026-12-20) and `robots.txt` (allows Googlebot, Mediapartners-Google and AdsBot-Google, points to the sitemap).
- Every one of the 8 Korea Unpacked posts is linked at least twice: from its guide card and from the footer; most are also linked from tool extras, the planner and the `ItemList` JSON-LD.
- Guide search supports `?q=…` (e.g. `/?q=hanbok`) for shareable filtered links and the `SearchAction`.

## 3. Google AdSense

Ad containers stay in `index.html` (`.ad-slot[data-ad-slot]`):

- `index-top` — between the Guide Hub and the Interactive Tools section
- `index-bottom` — below the FAQ, above the footer

After AdSense approves the site:

1. In all three HTML files (`index.html`, `about.html`, `privacy.html`), uncomment the AdSense `<script>` in `<head>` and replace `ca-pub-XXXXXXXXXXXXXXXX` with your publisher ID.
2. Paste your responsive ad unit inside each `.ad-slot` (replace the `ADSENSE: paste...` comment), e.g.:

```html
<aside class="ad-slot" aria-label="Advertisement" data-ad-slot="index-top">
  <ins class="adsbygoogle" style="display:block" data-ad-client="ca-pub-XXXXXXXXXXXXXXXX"
       data-ad-slot="1234567890" data-ad-format="auto" data-full-width-responsive="true"></ins>
  <script>(adsbygoogle = window.adsbygoogle || []).push({});</script>
</aside>
```

When an ad unit fills the container, remove the `.ad-label` span and the dashed placeholder look.

## 4. Affiliate links (Klook & GetYourGuide live / Trazy placeholder)

Every partner link has a `data-affiliate-slot` attribute, `target="_blank"` and `rel="noopener sponsored"`.

- **Klook** — Affiliate AID `149048` (website "Korea Unpacked", approved 2026-12-19). Links are `affiliate.klook.com/redirect` URLs with an `aff_adid` and custom tag matching the slot name:
  - eSIM (SKT 5G, activity 109354): ad ids `1683369` (main), `1683374`, `1683376` (secondary placements)
  - AREX Airport Railroad ticket (activity 1163): ad id `1683377`
  - Traditional Market tour & Korean cooking class OME (activity 10304): ad id `1683370`
  - Icheon Ceramics & Yeoju Outlets day tour (activity 209496): ad id `1683371`
- **GetYourGuide** — Partner ID `GCQ00SI`; partner analytics script stays in `<head>` of `index.html`.
  - DMZ Tour with North Korea Experience Hall (t142011)
  - N Seoul Tower Observatory & Cable Car Combo (t1100168)
  - Gyeongbokgung Palace Hanbok Rental (t568307)
- **Trazy placeholder** — `transit-card` slot (T-money & WOWPASS cards) still points at `https://www.trazy.com/`; replace when the Trazy affiliate link is issued.

### Slot map

| Group | `data-affiliate-slot` values |
| --- | --- |
| Most Booked Essentials (near fold, `#most-booked`) | `booked-esim`, `booked-arex`, `booked-hanbok`, `booked-ntower`, `booked-market`, `booked-dmz` |
| Start Here cards (`#start-here`) | `start-arex`, `start-esim`, `start-hanbok`, `start-ntower`, `start-market` |
| Guide Hub cards (`#guides`) | `guide-arex`, `guide-esim`, `guide-hanbok`, `guide-ntower`, `guide-hongdae-esim`, `guide-apps-esim`, `guide-outlets` |
| Tool 01 Transit extras | `transit-arex`, `transit-esim`, `transit-card` |
| Tool 02 Tax extras | `tax-shop`, `tax-esim` |
| Tool 03 Restaurant extras | `order-foodtour`, `order-esim` |
| Tool 04 Planner (JS-rendered) | `planner-esim`, `planner-arex`, `planner-hanbok`, `planner-ntower`, `planner-dmz`, `planner-market`, `planner-outlets` |
| Tool 05 Checklist | `chk-esim`, `chk-arex` |
| Recommended Essentials & Tours (`#essentials`) | `ess-esim`, `ess-arex`, `gyg-hanbok`, `gyg-ntower`, `gyg-dmz`, `ess-market`, `ess-outlets` |

Find them all with:

```bash
grep -o 'data-affiliate-slot="[^"]*"' index.html | sort | uniq -c
grep -o "slot: '[^']*'" app.js
```

Partner card ratings / review counts / booking volumes were read from the partner product pages on **December 20, 2026** (Klook eSIM 4.6 ★ 35K+ reviews, 1M+ booked; AREX 4.8 ★ 81.9K reviews, 2M+ booked; cooking class 4.9 ★ 250 reviews, 2K+ booked; GYG hanbok 4.6 ★ 1,066 reviews; N Seoul Tower 4.5 ★ 685 reviews; DMZ 4.7 ★ 1,488 reviews). Re-check before editing the cards.

## 5. Where the numbers come from

| Data | Value used | Source |
| --- | --- | --- |
| Seoul subway adult base fare | ₩1,550 (first 10 km) | Korea Unpacked Post #03 (checked Dec 2026) |
| T-money card | ₩4,000 (range ₩3,000–5,000), not refundable | Post #03 / Post #01 |
| Climate Card short-term pass | 1/2/3/5/7 days = ₩5,000/₩8,000/₩10,000/₩15,000/₩20,000 + ₩3,000 physical card (Android mobile card = no plastic fee) | Post #03 |
| Climate Card coverage | Seoul-area subway + Seoul-licensed city/village buses; no boarding at ICN T1/T2, exit allowed at ICN T1/T2 | Post #03 |
| WOWPASS issuance | ₩6,000; rides ₩1,550 from separate T-money wallet | Post #01 / Post #03 |
| Airport transfer | AREX all-stop ₩4,750 (T1) / ₩5,350 (T2); AREX Express ₩13,000; limousine ₩17,000–18,000; night bus ₩17,000–18,000 | Post #01 / Post #03 |
| Tax refund table | Global Tax Free published table (2026, 78 bands), min ₩15,000, ₩6,000,000+ = 90% of VAT floored to ₩100 | Global Tax Free table (Dec 2026 check) |
| FX reference rates | KRW per unit, 13 currencies | exchangerate-api.com, 18 Dec 2026 00:02 UTC |
| Planner facts | Gyeongbokgung / Bukchon / N Seoul Tower hours, Seongsu and Hongdae exits, AREX fares, tax limits, app setup | Posts #01, #04, #05, #06, #07, #08 (see the guide takeaway bullets) |

Fares and rules change — re-check before each travel season.

## 6. localStorage keys

| Key | Used by | Reset |
| --- | --- | --- |
| `ku_fx_rates_v1` | Tool 02 — custom exchange rates | "Reset to built-in rates" button |
| `ku_checklist_v1` | Tool 05 — ticked checklist items | "Reset checklist" button |

No cookies are set by the site. The guide search `?q=` is only a URL parameter (no storage).

## 7. Testing checklist

- Sticky header nav: All Guides (resets filter), Airport & Transit → 2 guides, Seoul Areas → 4, Food & Apps → 1, Shopping & Tax → 1; Interactive Tools → `#tools`; Tours & eSIM → `#essentials`.
- Guide search: "hanbok" / "airport" / "seongsu" filters live; no-match state shows "No guides match"; reset returns 8 of 8; `/?q=hanbok` pre-filters on load.
- Tool 1 defaults (5 days, 4 rides/day, AREX all-stop, Seoul only, physical card): **Climate Card 5-Day Pass + T-money = ₩26,750**, vs T-money ₩44,500, WOWPASS ₩46,500.
- Tool 2: ₩100,000 → refund **₩7,000** (7.0%), $5.22 at 1,342.28 KRW/USD; ₩14,000 → no refund; ₩6,000,000 → ₩490,900; editing a rate persists; reset restores defaults.
- Tool 3: ticking options updates the preview instantly; "Less spicy" / "Not spicy at all" are mutually exclusive; allergies turn red; full-screen overlay opens and closes (Esc / button); Print / Copy work.
- Tool 4 planner: default 3 days × First-Timer Classics → 3 day cards; 1/2/3/4/5 day buttons re-render; vibe radios (classics / trendy / night) re-render; every day has a guide link; partner links are `target="_blank" rel="noopener sponsored"`.
- Tool 5 checklist: 19 items in 5 groups; ticking updates "n of 19 done" + progress bar; ticks survive reload (`ku_checklist_v1`); Reset clears.
- Partner links: all `a[data-affiliate-slot]` have `target="_blank"` and `rel` containing `noopener sponsored`; Klook redirect URLs keep AID `149048`; GetYourGuide URLs keep `partner_id=GCQ00SI`.
- JSON-LD parses: `WebSite`, 5 × `WebApplication`, `ItemList` (8), `FAQPage` (8).
- Mobile 390 px: no horizontal page scroll; nav scrolls sideways inside the header.
- Zero JS console / page errors.

## 8. Notes

- All UI copy is English, except the intentionally Korean restaurant card text.
- The footer disclaimer, About and Privacy pages are written for AdSense review; keep them if you edit the design.
