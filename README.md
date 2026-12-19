# Korea Unpacked Toolkit

Free, static, English-language travel tools for foreign visitors to Korea, matching the Thom Browne-inspired look of the **Korea Unpacked** blog (https://koreaunpacked1.blogspot.com).

Pure HTML/CSS/JS — no build step, no dependencies. Deploy straight to GitHub Pages, Cloudflare Pages, Netlify or any static host.

## Files

| File | What it is |
| --- | --- |
| `index.html` | Hub page with three tabs: **01 Seoul Transit Card Finder**, **02 Korea Tax Refund & Currency Converter**, **03 Korean Restaurant Order & Allergy Card Generator**. Deep links: `#transit`, `#tax`, `#order`. |
| `styles.css` | Theme: matte gray `#67686D`, white cards, navy `#1B2446`, red `#E31837`, thin red/white/navy tricolor accents. Mobile responsive. |
| `app.js` | All three tools, the tab router, localStorage rate saving and the full-screen card overlay. |
| `about.html` | About page, sources, editorial & affiliate disclosure, disclaimer (needed for AdSense review). |
| `privacy.html` | Privacy Policy — localStorage use, hosting logs, Google AdSense cookies, affiliate links, GDPR/CCPA rights (needed for AdSense review). |
| `robots.txt`, `sitemap.xml` | Search-engine files. |
| `assets/favicon.png`, `assets/og-image.png` | Favicon and 1200×630 Open Graph/Twitter image. |
| `preview-desktop.png`, `preview-mobile.png`, `deployed-live.png` | Screenshots captured from the local server and the live GitHub Pages URL (workspace only, not pushed). |

## 1. Deployment (live)

- **Live URL:** https://greytube23-byte.github.io/
- **Repository:** https://github.com/greytube23-byte/greytube23-byte.github.io (public, GitHub Pages user site, branch `main` / root)
- **Hosting:** GitHub Pages. Any push to `main` redeploys automatically (usually within 1–2 minutes).
- Preview screenshots (`preview-desktop.png`, `preview-mobile.png`, `_test/`) and the local test harness stay in the workspace only and are not pushed to the repository.

### Connecting a custom domain later

If you connect a custom domain (for example `koreaunpacked.com`), replace `https://greytube23-byte.github.io` with the new URL in `index.html`, `about.html`, `privacy.html`, `robots.txt` and `sitemap.xml`, add a `CNAME` file containing the domain, then set the domain under Repository **Settings → Pages → Custom domain**:

```bash
grep -rl "greytube23-byte.github.io" . --exclude-dir=_test --exclude="*.png" | xargs sed -i 's|https://greytube23-byte.github.io|https://YOUR-DOMAIN|g'
```

### Local test

```bash
cd korea-unpacked-web
python3 -m http.server 8000
# open http://localhost:8000/
```

## 2. Google AdSense

The ad containers are already in `index.html` (`.ad-slot[data-ad-slot]`):

- `index-top` — below the tab bar, above the tools
- `index-bottom` — below the tools, above the footer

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

When an ad unit fills the container, remove the `.ad-label` span and the dashed placeholder look (set `.ad-slot { background: none; border: 0; }` if you prefer).

## 3. Affiliate links (Klook & GetYourGuide live / Trazy pending)

Every partner link has a `data-affiliate-slot` attribute and `rel="sponsored noopener"` (GetYourGuide: `rel="noopener sponsored"`). **Klook links are live** (Klook Affiliate AID `149048`, website "Korea Unpacked", approved 2026-12-19). Each one is an `affiliate.klook.com/redirect` URL with its own `aff_adid` and custom tag matching the slot name:

| `data-affiliate-slot` | Where | Status | Link target |
| --- | --- | --- | --- |
| `transit-arex` | Tool 1 — AREX Airport Railroad tickets | Klook live (ad 1683377) | Klook AREX Airport Railroad ticket (activity 1163) |
| `transit-esim` | Tool 1 — Korea eSIM & SIM card | Klook live (ad 1683369) | Klook 5G eSIM South Korea SKT (activity 109354) |
| `transit-card` | Tool 1 — T-money & WOWPASS cards | **Trazy placeholder** | `https://www.trazy.com/` |
| `tax-shop` | Tool 2 — Seoul shopping & outlet tours | Klook live (ad 1683371) | Klook Icheon Ceramics & Yeoju Outlets full-day shopping (activity 209496) |
| `tax-esim` | Tool 2 — Korea eSIM & SIM card | Klook live (ad 1683374) | Klook 5G eSIM South Korea SKT (activity 109354) |
| `order-foodtour` | Tool 3 — Seoul food tours & cooking classes | Klook live (ad 1683370) | Klook Traditional Market tour & Korean cooking class OME (activity 10304) |
| `order-esim` | Tool 3 — Korea eSIM & SIM card | Klook live (ad 1683376) | Klook 5G eSIM South Korea SKT (activity 109354) |
| `gyg-dmz` | Top Seoul Experiences section — Seoul DMZ Tour | GetYourGuide live (partner_id `GCQ00SI`) | GetYourGuide Seoul DMZ Tour with North Korea Experience Hall (t142011) |
| `gyg-ntower` | Top Seoul Experiences section — N Seoul Tower | GetYourGuide live (partner_id `GCQ00SI`) | GetYourGuide N Seoul Tower Observatory & Cable Car Combo Ticket (t1100168) |
| `gyg-hanbok` | Top Seoul Experiences section — Gyeongbokgung Hanbok Rental | GetYourGuide live (partner_id `GCQ00SI`) | GetYourGuide Gyeongbokgung Palace Hanbok Rental (t568307) |

New Klook links can be generated in the Klook partner portal → 내 광고 → 링크 변환기 (link converter) with the custom tag set to the slot name. New GetYourGuide links can be generated in the GetYourGuide partner portal (partner.getyourguide.com → Tools → Links) with your partner ID `GCQ00SI`.

**GetYourGuide partner analytics:** `index.html` loads the official GetYourGuide partner script in `<head>`:

```html
<script async defer src="https://widget.getyourguide.com/dist/pa.umd.production.min.js" data-gyg-partner-id="GCQ00SI"></script>
```

The three GetYourGuide cards sit in the **“Top Seoul Experiences (Powered by GetYourGuide)”** section (`#experiences`) below the tool panels, so they stay visible on every tab.

Find them all with:

```bash
grep -n "data-affiliate-slot" index.html
```

## 4. Where the numbers come from

| Data | Value used | Source |
| --- | --- | --- |
| Seoul subway adult base fare | ₩1,550 (first 10 km) | Korea Unpacked Post #03 (checked Dec 2026) |
| T-money card | ₩4,000 (range ₩3,000–5,000), not refundable | Post #03 / Post #01 |
| Climate Card short-term pass | 1/2/3/5/7 days = ₩5,000/₩8,000/₩10,000/₩15,000/₩20,000 + ₩3,000 physical card (Android mobile card = no plastic fee) | Post #03 (Seoul Metropolitan Government short-term pass page, updated Dec 2026) |
| Climate Card coverage | Seoul-area subway + Seoul-licensed city/village buses; no boarding at ICN T1/T2, exit allowed at ICN T1/T2; excludes Sinbundang, GTX, out-of-Seoul stations, airport/express buses, etc. | Post #03 |
| WOWPASS issuance | ₩6,000; rides ₩1,550 from separate T-money wallet | Post #01 / Post #03 |
| Airport transfer | AREX all-stop ₩4,750 (T1) / ₩5,350 (T2); AREX Express ₩13,000; limousine ₩17,000–18,000; night bus ₩17,000–18,000 | Post #01 / Post #03 |
| Tax refund table | Global Tax Free published table (2026, 78 bands), min ₩15,000, ₩6,000,000+ = 90% of VAT floored to ₩100 | Global Tax Free table via KoreaKeys / K-TripKit (Dec 2026 check) |
| FX reference rates | KRW per unit, 13 currencies | exchangerate-api.com, 18 Dec 2026 00:02 UTC |

Fares and rules change — re-check before each travel season. The FX built-in rates live in `FX_DEFAULT` in `app.js`; users can also edit rates on the page (saved in `localStorage` under `ku_fx_rates_v1`).

## 5. Testing checklist

- Tabs switch with click, keyboard arrows, and URL hash (`#transit`, `#tax`, `#order`).
- Tool 1 defaults (5 days, 4 rides/day, AREX all-stop, Seoul only, physical card): **Climate Card 5-Day Pass + T-money = ₩26,750**, vs T-money ₩44,500, WOWPASS ₩46,500.
- Tool 2: ₩100,000 → refund **₩7,000** (7.0%), $5.22 at 1,342.28 KRW/USD; ₩14,000 → no refund; ₩6,000,000 → ₩490,900; editing a rate updates the conversion and persists after reload; reset restores defaults.
- Tool 3: ticking options updates the preview instantly; "Less spicy" and "Not spicy at all" are mutually exclusive; allergies turn red; "Show full-screen card" opens the overlay (Esc / Close button closes it); Print / Copy work.
- Mobile layout at 390px wide: no horizontal page scroll, comparison tables scroll inside their card.

## 6. Notes

- The site sets no cookies itself. The only localStorage key is `ku_fx_rates_v1`.
- All UI copy is English, except the intentionally Korean restaurant card text.
- The footer disclaimer and the About/Privacy pages are written for AdSense review; keep them if you edit the design.
