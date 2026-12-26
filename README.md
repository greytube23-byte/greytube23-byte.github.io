# Korea Unpacked Toolkit — Korea 2026 Travel Hub

The all-in-one companion site to the **Korea Unpacked** blog (https://koreaunpacked1.blogspot.com): a filtered **Guide Hub** for all 26 Korea Unpacked guides, **5 free interactive tools**, a **Most Booked Essentials** strip and a **Recommended Essentials & Tours** section — matching the blog's Thom Browne-inspired look (matte gray `#67686D`, navy `#1B2446`, red `#E31837`, crisp white cards, modern rotating taegeuk mark (navy + crimson + white)).

Pure HTML/CSS/JS — no build step, no dependencies. Hosted on GitHub Pages.

## Files

| File | What it is |
| --- | --- |
| `index.html` | The hub: sticky category nav (All Guides / Airport & Transit / Seoul Areas / Food & Apps / Shopping & Tax / Interactive Tools / Tours & eSIM), hero + quick-start chips, **Most Booked Essentials** (6 offers near the fold), **Start Here** 4-step cards, **Guide Hub** (24 posts with category filter, live search, key takeaways, read time), **5 tools** (`#transit`, `#tax`, `#order`, `#planner`, `#checklist`), **Recommended Essentials & Tours** (`#essentials`), **FAQ** (`#faq`). |
| `styles.css` | Theme + all v2 hub components (sticky header, guide cards, offer cards, planner day cards, checklist, FAQ). Mobile-first, responsive at 1024 / 1000 / 860 / 720 / 380 px. |
| `app.js` | Guide hub filter + search (`?q=` landing too), Transit Card Finder, Tax Refund & FX converter, Restaurant Allergy Card generator, **1–5 Day Itinerary Planner** (3 vibes × 5 days), **Pre-Flight Checklist** (localStorage), rates editor, card overlay. |
| `about.html` | About page, sources, editorial & affiliate disclosure, disclaimer (AdSense review). |
| `community.html` | **Korea Unpacked Community** — Q&A, Live Updates (airport queues, wait times, weather), Itineraries, Food & Apps, Transit & Tax. Category tabs, Hot / Latest / Needs Answer sort, live search, "+ Ask / Share" modal, thread detail with answers + upvote + copy link, affiliate sidebar ("Most Booked Korea Essentials"). |
| `community.js` | Community logic: 20 seeded threads + answers, localStorage store (`ku_community_v1`) and a Supabase REST adapter (`community_posts`, `community_comments`, `increment_post_upvotes`) that switches on when `supabase-config.js` has a URL + anon key. |
| `supabase-config.js` | Optional cloud backend config — `window.KU_SUPABASE = { url: "", anonKey: "" }`. Empty = local preview mode. SQL to run: `korea-unpacked/supabase-community.sql`. |
| `privacy.html` | Privacy Policy — localStorage (`ku_fx_rates_v1`, `ku_checklist_v1`), hosting logs, AdSense cookies, affiliate links, GDPR/CCPA rights. |
| `robots.txt`, `sitemap.xml` | Search-engine files for `https://koreaunpacked.github.io/`. |
| `assets/favicon.png`, `assets/og-image.png` | Favicon and 1200×630 Open Graph/Twitter image. |

## 1. Deployment (live)

- **Live URL:** https://koreaunpacked.github.io/
- **Repository:** https://github.com/koreaunpacked/koreaunpacked.github.io (public, GitHub Pages user site, branch `main` / root)
- **Hosting:** GitHub Pages. Any push to `main` redeploys automatically (usually within 1–2 minutes).

### Connecting a custom domain later

Replace `https://koreaunpacked.github.io` with the new URL in `index.html`, `about.html`, `privacy.html`, `robots.txt` and `sitemap.xml`, add a `CNAME` file containing the domain, then set the domain under Repository **Settings → Pages → Custom domain**:

```bash
grep -rl "koreaunpacked.github.io" . --exclude="*.png" | xargs sed -i 's|https://koreaunpacked.github.io|https://YOUR-DOMAIN|g'
```

### Local test

```bash
python3 -m http.server 8000
# open http://localhost:8000/
```

## 2. SEO & structured data

- `<title>`: `Korea Travel 2026 Tools: Seoul Transit Card & Tax Refund Calculator + Seoul Guides | Korea Unpacked`
- Keyword-rich `<meta name="description">`, Open Graph + Twitter cards, canonical, favicon.
- JSON-LD `@graph` in `index.html`: `WebSite` (with `SearchAction` → `/?q={search_term_string}`), **5 × `WebApplication`**, `ItemList` (26 guides), `FAQPage` (8 Q&As matching the visible FAQ).
- `sitemap.xml` (home, about, privacy — lastmod 2026-12-20) and `robots.txt` (allows Googlebot, Mediapartners-Google and AdsBot-Google, points to the sitemap).
- Every one of the 26 Korea Unpacked posts is linked at least twice: from its guide card and from the footer; most are also linked from tool extras, the planner and the `ItemList` JSON-LD.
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
| Guide Hub cards (`#guides`) | `guide-arex`, `guide-esim`, `guide-hanbok`, `guide-ntower`, `guide-hongdae-esim`, `guide-apps-esim`, `guide-outlets`, `guide-payment-esim`, `guide-entry-esim`, `guide-oliveyoung-storage` |
| Tool 01 Transit extras | `transit-arex`, `transit-esim`, `transit-card` |
| Tool 02 Tax extras | `tax-shop`, `tax-esim` |
| Tool 03 Restaurant extras | `order-foodtour`, `order-esim` |
| Tool 04 Planner (JS-rendered) | `planner-esim`, `planner-arex`, `planner-hanbok`, `planner-ntower`, `planner-dmz`, `planner-market`, `planner-outlets` |
| Tool 05 Checklist | `chk-esim`, `chk-arex` |
| Community sidebar (`community.html`) | `community-esim`, `community-arex`, `community-hanbok`, `community-ntower`, `community-market` |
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
| Airport transfer | AREX all-stop ₩4,750 (T1) / ₩5,350 (T2); AREX Express ₩13,000; limousine ₩17,000–18,000; night bus ₩17,000–18,000; night bus bays & timetables T1/T2 | Post #01 / Post #03 / Post #18 |
| Convenience store combos | Banana milk 240 ml ₩1,800; Buldak big cup ₩1,800; triangle kimbap ₩1,200–1,400; gimbap roll ₩3,300–3,800; cup tteokbokki ₩2,900–3,700; 1+1 / 2+1 deals at the register | Post #19 |
| Strawberry milk shake hack | Strawberry milk 300 ml ₩2,100 (2+1 → ~₩1,400 each); strawberry ice cream bar ₩1,500–3,300; ice cup ₩800 regular / ₩1,000 large; total ~₩3,600 | Post #22 |
| Seoul weather by month | KMA 1991–2020 Seoul normals: Jan 2.1°C / −5.5°C; Aug 30.0°C; July rain 414 mm (year 1,417.9 mm); monsoon normal Jun 25–Jul 26 (2026 started Jul 1); first frost Oct 28, first snow Nov 20; fine dust seasonal management Dec 1–Mar 31 | Post #23 |
| Incheon Airport arrival 2027 | AREX Express ₩13,000 (discounted; regular T1 ₩18,500 / T2 ₩19,100) · AREX all-stop ₩4,750 (T1) / ₩5,350 (T2) · Airport Limousine 6001/6015 ₩17,000 · K-Limousine 6701/6703 ₩18,000 · International Taxi ₩70,000–95,000 · taxi base ₩4,800 + 20–40% late night · customs declaration only over US$800 · e-Arrival Card site under maintenance Dec 14, 2026 – Jan 6, 2027 (paper arrival card) | Post #26 |
| Spicy noodles + cheese + sausage combo | Buldak pack ₩1,250 · small cup ₩1,300 · big cup ₩1,800; cheese 3-slice pack ₩1,800 (~₩600/slice); string cheese ₩1,600–1,800 (2+1); Maxbon 50 g ₩1,200 · 65–80 g ₩2,400–2,900 · 150 g ₩4,100 (1+1); banana milk 240 ml ₩1,800; tuna-mayo triangle kimbap ₩1,200; whole fried chicken ₩10,900; trio ~₩3,600 | Post #25 |
| Seollal 2027 in Seoul | Holiday Feb 6–9, 2027 (Seollal Sun Feb 7; substitute holiday Tue Feb 9); palaces, Jongmyo and royal tombs free in 2025–26, 2027 expected; Gyeongbokgung ₩3,000; KTX holiday ticket sale mid-January expected | Post #24 |
| Korean BBQ & street food | Samgyeopsal 200 g ₩21,509 (Seoul avg, Nov 2026); naengmyeon ₩12,692; bibimbap ₩12,077; kimchi jjigae ₩8,923; gimbap ₩3,923; tteokbokki ₩4,000–6,000; sundae ₩4,000–5,500; corn dog ₩2,000–4,000 (VisitKorea 2023); Gwangjang food alley 9 a.m.–11 p.m.; 1330 helpline | Post #21 |
| Seoul winter festival 2026–27 | Seoul Plaza ice rink ₩1,000/hr, Dec 18–Feb 9 (10 a.m.–9:30 p.m.; 12:30 a.m. Fri–Sat); Cheonggyecheon lanterns Dec 11–Jan 31, 6–11 p.m.; Gwanghwamun Market Dec 11–Jan 10; Seoul Light Gwanghwamun until Jan 10; Seoul Light DDP Dec 17–31 + Jan 1–31; Bosingak bell Dec 31, 11:15 p.m. | Post #20 |
| Tax refund table | Global Tax Free published table (2026, 78 bands), min ₩15,000, ₩6,000,000+ = 90% of VAT floored to ₩100 | Global Tax Free table (Dec 2026 check) |
| FX reference rates | KRW per unit, 13 currencies | exchangerate-api.com, 18 Dec 2026 00:02 UTC |
| Planner facts | Gyeongbokgung / Bukchon / N Seoul Tower hours, Seongsu and Hongdae exits, AREX fares, tax limits, app setup, where-to-stay neighborhoods; entry rules / K-ETA / e-Arrival Card; Olive Young best sellers & tax refund; DMZ Peace Tour fares (₩12,200 / ₩9,200), closed days & passport rule | Posts #01, #04, #05, #06, #07, #08, #09, #12, #13, #14, #15, #16, #17, #18, #19, #20, #21 (see the guide takeaway bullets) |

Fares and rules change — re-check before each travel season.

## 6. Korea Unpacked Community (community.html)

- **Live URL:** https://koreaunpacked.github.io/community.html — linked from the top nav, hero, footer and the **Trending Community Q&A** preview section (`#community-preview` on `index.html`).
- **Categories:** All, Q&A, Live Updates, Itineraries, Food & Apps, Transit & Tax. **Sort:** Hot (upvotes + 2 × answers), Latest, Needs Answer. **Search** filters title, body, author and answers.
- **Sharing an itinerary:** the planner (`#planner` on `index.html`) ends with **“Share this itinerary to Community”**, which opens `community.html?share=<encoded JSON>` with the itinerary pre-filled in the Ask / Share modal (category: Itineraries).
- **Deep links:** `community.html#post-seed-15` opens a thread; `?cat=live`, `?sort=unanswered`, `?q=tax`, `?ask=1` pre-set the board.
- **Storage modes:**
  - *Local preview (default):* `supabase-config.js` is empty → 20 seeded threads from `community.js` + threads, answers and upvotes saved in the visitor's browser under `ku_community_v1`.
  - *Shared cloud (Supabase free plan):* create a project (Seoul, `ap-northeast-2`), run `korea-unpacked/supabase-community.sql` in the SQL Editor (tables, RLS policies, seed rows, `increment_post_upvotes` RPC), then put the Project URL + anon public key in `supabase-config.js` and push. No other code change is needed.
- **SEO:** English title/description/keywords, Open Graph + Twitter cards, canonical, JSON-LD `CollectionPage` + `BreadcrumbList`, and a `community.html` entry in `sitemap.xml`.

## 7. localStorage keys

| Key | Used by | Reset |
| --- | --- | --- |
| `ku_fx_rates_v1` | Tool 02 — custom exchange rates | "Reset to built-in rates" button |
| `ku_checklist_v1` | Tool 05 — ticked checklist items | "Reset checklist" button |
| `ku_community_v1` | Community — nickname, locally posted threads/answers and upvotes (local preview mode) | Clear browser site data (or post to the connected Supabase board) |

No cookies are set by the site. The guide search `?q=` is only a URL parameter (no storage).

## 8. Testing checklist

- Community (local preview): 20 seed threads (Q&A 7, Live Updates 4, Itineraries 3, Food & Apps 3, Transit & Tax 3); category tabs filter and update counts; Hot / Latest / Needs Answer sort; search "tax" filters live; thread opens from card title and `#post-seed-04`; upvote toggles and persists (`ku_community_v1`); posting a thread or answer adds it and survives reload; "Share this itinerary to Community" on the planner opens `community.html?share=…` with the plan pre-filled.
- Community sidebar: 5 partner links (`community-*` slots) are `target="_blank" rel="noopener sponsored"` with Klook AID `149048` / GYG `partner_id=GCQ00SI`.
- JSON-LD parses on `community.html`: `CollectionPage` + `BreadcrumbList`.

- Sticky header nav: All Guides (resets filter, 19 cards), Airport & Transit → 6 guides, Seoul Areas → 6, Food & Apps → 5, Shopping & Tax → 2; Interactive Tools → `#tools`; Tours & eSIM → `#essentials`.
- Guide search: "hanbok" / "airport" / "seongsu" filters live; no-match state shows "No guides match"; reset returns 19 of 19; `/?q=hanbok` pre-filters on load.
- Tool 1 defaults (5 days, 4 rides/day, AREX all-stop, Seoul only, physical card): **Climate Card 5-Day Pass + T-money = ₩26,750**, vs T-money ₩44,500, WOWPASS ₩46,500.
- Tool 2: ₩100,000 → refund **₩7,000** (7.0%), $5.22 at 1,342.28 KRW/USD; ₩14,000 → no refund; ₩6,000,000 → ₩490,900; editing a rate persists; reset restores defaults.
- Tool 3: ticking options updates the preview instantly; "Less spicy" / "Not spicy at all" are mutually exclusive; allergies turn red; full-screen overlay opens and closes (Esc / button); Print / Copy work.
- Tool 4 planner: default 3 days × First-Timer Classics → 3 day cards; 1/2/3/4/5 day buttons re-render; vibe radios (classics / trendy / night) re-render; every day has a guide link; partner links are `target="_blank" rel="noopener sponsored"`.
- Tool 5 checklist: 19 items in 5 groups; ticking updates "n of 19 done" + progress bar; ticks survive reload (`ku_checklist_v1`); Reset clears.
- Partner links: all `a[data-affiliate-slot]` have `target="_blank"` and `rel` containing `noopener sponsored`; Klook redirect URLs keep AID `149048`; GetYourGuide URLs keep `partner_id=GCQ00SI`.
- JSON-LD parses: `WebSite`, 5 × `WebApplication`, `ItemList` (19), `FAQPage` (8).
- Mobile 390 px: no horizontal page scroll; nav scrolls sideways inside the header.
- Zero JS console / page errors.

## 9. Notes

- All UI copy is English, except the intentionally Korean restaurant card text.
- The footer disclaimer, About and Privacy pages are written for AdSense review; keep them if you edit the design.
