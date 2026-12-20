/* ==========================================================================
   Korea Unpacked Community — Q&A, Live Updates & Itinerary sharing
   --------------------------------------------------------------------------
   - 20 seeded threads with answers (r/koreatravel-style questions, Dec 2026 facts)
   - Views: feed (category tabs, Hot / Latest / Needs Answer, live search)
            + thread detail (answers + upvote + copy link)
            + Ask / Share modal (also pre-filled from the itinerary planner via ?share=)
   - Storage adapter:
       * Supabase REST (community_posts / community_comments / increment_post_upvotes)
         when window.KU_SUPABASE in supabase-config.js has url + anonKey
       * otherwise localStorage (ku_community_v1) + the built-in seed threads
   ========================================================================== */
(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Categories
     ------------------------------------------------------------------------ */
  var CATS = {
    all: "All",
    qa: "Q&A",
    live: "Live Updates",
    itineraries: "Itineraries",
    food: "Food & Apps",
    transit: "Transit & Tax"
  };
  var SORTS = ["hot", "latest", "unanswered"];

  var OFFICIAL_NAME = "Korea Unpacked Team";

  /* ------------------------------------------------------------------------
     Contextual partner offers for thread detail views (Klook AID 149048,
     GetYourGuide partner GCQ00SI). Picked from the thread's title + body so a
     question about AREX, Gyeongbokgung or tax refunds ends with the matching
     booking link instead of only the sidebar widget.
     ------------------------------------------------------------------------ */
  var THREAD_OFFERS = {
    esim: {
      slot: "thread-esim", partner: "Klook · eSIM", title: "Korea 5G eSIM (SKT)",
      desc: "Instant QR-code data the moment you land — Naver Map, k.ride & CatchTable work right away.",
      cta: "Get your eSIM",
      href: "https://affiliate.klook.com/redirect?aid=149048&aff_adid=1683369&k_site=https%3A%2F%2Fwww.klook.com%2Fen-US%2Factivity%2F109354-south-korea-esim-high-speed-internet-qr-code-voucher"
    },
    arex: {
      slot: "thread-arex", partner: "Klook · Airport train", title: "AREX Airport Train Ticket",
      desc: "Non-stop Incheon T1 → Seoul Station in 43 minutes, every 20–40 min.",
      cta: "Book AREX",
      href: "https://affiliate.klook.com/redirect?aid=149048&aff_adid=1683377&k_site=https%3A%2F%2Fwww.klook.com%2Fen-US%2Factivity%2F1163-airport-to-seoul-city-center-arex-train-incheon"
    },
    hanbok: {
      slot: "thread-hanbok", partner: "GetYourGuide · Palace", title: "Gyeongbokgung Hanbok Rental",
      desc: "1,500+ hanboks near the gate — palace entry is free while you wear one.",
      cta: "Rent a hanbok",
      href: "https://www.getyourguide.com/seoul-l197/seoul-hanbok-rental-with-gyeongbokgung-palace-entry-t568307/?partner_id=GCQ00SI&utm_medium=online_publisher"
    },
    ntower: {
      slot: "thread-ntower", partner: "GetYourGuide · Namsan", title: "N Seoul Tower Observatory & Cable Car Combo",
      desc: "Round-trip Namsan cable car + 360° deck; pick up at Myeongdong Exit 4.",
      cta: "View ticket",
      href: "https://www.getyourguide.com/seoul-l197/seoul-n-seoul-tower-observatory-cable-car-combo-ticket-t1100168/?partner_id=GCQ00SI&utm_medium=online_publisher"
    },
    dmz: {
      slot: "thread-dmz", partner: "GetYourGuide · Day trip", title: "Seoul DMZ Tour + North Korea Experience Hall",
      desc: "Small-group 8–10 hr DMZ day trip, year-round including Mondays & holidays.",
      cta: "View DMZ tour",
      href: "https://www.getyourguide.com/seoul-l197/seoul-dmz-tour-with-north-korea-experience-hall-365-days-t142011/?partner_id=GCQ00SI&utm_medium=online_publisher"
    },
    market: {
      slot: "thread-market", partner: "Klook · Food tour", title: "Market Tour & Korean Cooking Class",
      desc: "Gyeongdong Market walk + OME home cooking; halal & vegetarian options.",
      cta: "Book the class",
      href: "https://affiliate.klook.com/redirect?aid=149048&aff_adid=1683370&k_site=https%3A%2F%2Fwww.klook.com%2Fen-US%2Factivity%2F10304-korean-cooking-class-with-traditional-market-tour-seoul%2F"
    },
    outlets: {
      slot: "thread-outlets", partner: "Klook · Shopping day", title: "Icheon Ceramics & Yeoju Premium Outlets Tour",
      desc: "Full-day English-guided shopping trip from Seoul; free cancellation 48 h before.",
      cta: "View the outlet tour",
      href: "https://affiliate.klook.com/redirect?aid=149048&aff_adid=1683371&k_site=https%3A%2F%2Fwww.klook.com%2Fen-US%2Factivity%2F209496-icheon-ceramics-yeoju-outlets-full-day-shopping-experience%2F"
    }
  };

  var THREAD_OFFER_RULES = [
    { re: /\bdmz\b|imjingak|jsl|border/i, keys: ["dmz"] },
    { re: /hanbok|gyeongbokgung|gyeongbok|palace|bukchon|hanok/i, keys: ["hanbok"] },
    { re: /n ?seoul tower|namsan|cable car/i, keys: ["ntower"] },
    { re: /arex|incheon|\bicn\b|airport|\bt1\b|\bt2\b|night bus/i, keys: ["arex", "esim"] },
    { re: /esim|\bsim\b|wifi|internet|k\.ride|kakao ?t|naver map|catchtable|papago|\bapps?\b/i, keys: ["esim"] },
    { re: /tax refund|tax[- ]free|olive young|outlet|shopping|seongsu|pop-?up|duty[- ]free|cosmetic/i, keys: ["outlets"] },
    { re: /cook|market|bbq|restaurant|halal|vegan|vegetarian|allerg|street food|food tour|korean food/i, keys: ["market"] }
  ];
  var THREAD_CATEGORY_DEFAULT = {
    qa: ["esim"], live: ["arex"], itineraries: ["ntower", "arex"], food: ["market"], transit: ["arex", "esim"]
  };

  function threadOffersFor(p) {
    var text = (p.title || "") + " " + (p.body || "");
    var keys = [];
    THREAD_OFFER_RULES.forEach(function (rule) {
      if (rule.re.test(text)) {
        rule.keys.forEach(function (k) { if (keys.indexOf(k) === -1) keys.push(k); });
      }
    });
    if (!keys.length) keys = (THREAD_CATEGORY_DEFAULT[p.category] || ["esim"]).slice();
    return keys.slice(0, 2).filter(function (k) { return !!THREAD_OFFERS[k]; });
  }

  function threadOffersHtml(p) {
    var keys = threadOffersFor(p);
    if (!keys.length) return "";
    var h = '<section class="thread-offers" aria-label="Partner booking offers">';
    h += '<div class="thread-offers-head"><p class="eyebrow">Book this part of the trip · Partner</p><strong class="thread-offers-title">Travelers who asked this booked</strong></div>';
    h += '<div class="essentials-list">';
    keys.forEach(function (k) {
      var o = THREAD_OFFERS[k];
      h += '<a class="essentials-card" href="' + escapeHtml(o.href) + '" target="_blank" rel="noopener sponsored" data-affiliate-slot="' + escapeHtml(o.slot) + '">';
      h += '<span class="essentials-partner">' + escapeHtml(o.partner) + '</span>';
      h += '<strong class="essentials-title">' + escapeHtml(o.title) + '</strong>';
      h += '<span class="essentials-desc">' + escapeHtml(o.desc) + '</span>';
      h += '<span class="essentials-cta">' + escapeHtml(o.cta) + ' ↗</span></a>';
    });
    h += '</div>';
    h += '<p class="thread-offers-note">Partner offers: we may earn a small commission if you book through these links, at no extra cost to you — it never changes the answers on this board.</p>';
    h += '</section>';
    return h;
  }

  /* ------------------------------------------------------------------------
     Seed threads (20) — facts checked December 2026 against the Korea Unpacked
     guides & tools (index.html FAQ, posts #01–#09). Comments marked official are
     from the Korea Unpacked team; the rest are community answers.
     ------------------------------------------------------------------------ */
  var SEED_POSTS = [
    /* ---------------- Transit & Tax ---------------- */
    {
      id: "seed-01",
      category: "transit",
      title: "Landing at Incheon T1 at 23:10 — can I still catch the AREX to Seoul Station?",
      body: "My flight lands at Incheon T1 at 23:10 on a Friday in January and I'm staying near Seoul Station. Is the last AREX train still running that late, or should I plan for the night bus? And does the night bus take T-money or do I buy a ticket?",
      author: "Mia T. (Sydney)",
      createdAt: "2026-12-15T07:45:00+09:00",
      upvotes: 34,
      comments: [
        {
          id: "seed-01-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-15T08:20:00+09:00",
          body: "The last AREX all-stop to Seoul Station leaves T1 at 23:38 (the last Express is 22:48, and the 23:56 train only goes as far as Digital Media City). A 23:10 landing is tight once you clear immigration and bags.\n\nIf you miss it, night bus N6701 (Mapo, Seoul Station, Euljiro, Dongdaemun DDP — ₩18,000) leaves T1 bay 3B at 23:50, 00:40, 01:40, 03:45 and 04:40. Buy the ticket at the booth or kiosk, or book N6701 in the T-money GO app. The old N6001 route was merged into N6002 in 2025, so ignore older blogs.\n\nFull timetables are in the Incheon Airport guide on the toolkit (index.html#guides → Airport & Transit)."
        },
        {
          id: "seed-01-c2", official: false, author: "Daniel_K", createdAt: "2026-12-15T11:05:00+09:00",
          body: "Took N6701 last month after a 23:20 arrival — the 1F booth had one seat left and the ride to Seoul Station was about 60 minutes. Have cash or a card ready and head straight down to the bus stop; don't stop at the SIM counter first."
        }
      ]
    },
    {
      id: "seed-02",
      category: "transit",
      title: "Climate Card at Incheon Airport — can I buy and use it on arrival?",
      body: "I'm in Seoul for 5 days and riding the subway 5–6 times a day, so the 5-day Climate Card short-term pass looks perfect. Can I buy it at Incheon Airport and tap it straight onto the AREX?",
      author: "Lena (Munich)",
      createdAt: "2026-12-13T09:20:00+09:00",
      upvotes: 27,
      comments: [
        {
          id: "seed-02-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-13T09:55:00+09:00",
          body: "No — you can't board at Incheon Airport T1/T2 with the short-term pass. It only lets you tap out at T1/T2 on departure day. Take the AREX all-stop (₩4,750 from T1, T-money) or an airport bus into Seoul first, then buy the pass at a Seoul Metro Line 1–8 station vending machine.\n\nPrices: 1/2/3/5/7 days = ₩5,000 / ₩8,000 / ₩10,000 / ₩15,000 / ₩20,000 plus a ₩3,000 physical card (not refundable). iPhone users need the physical card; Android phones can use the mobile card. Run the numbers in the Transit Card Finder (index.html#transit)."
        },
        {
          id: "seed-02-c2", official: false, author: "Joon_S", createdAt: "2026-12-13T14:40:00+09:00",
          body: "Did exactly this at Seoul Station — the machines near the Line 1 gates take overseas Visa/Mastercard (about 3.7% fee). Bought T-money at the airport CU for the first ride and switched the next morning."
        }
      ]
    },
    {
      id: "seed-03",
      category: "transit",
      title: "WOWPASS has ₩100,000 on it but the subway gate says insufficient balance",
      body: "Loaded ₩100,000 onto my WOWPASS at the airport kiosk with US dollars, went to Hongik Univ. station and the T-money gate says no balance. Is the card broken or am I doing something wrong?",
      author: "Chris (LA)",
      createdAt: "2026-12-13T18:55:00+09:00",
      upvotes: 41,
      comments: [
        {
          id: "seed-03-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-13T19:30:00+09:00",
          body: "Not broken — WOWPASS has two separate wallets. Foreign cash or an overseas card goes into the payment wallet (shops and restaurants only). You have to top up the T-money wallet separately with won cash at a station recharge machine or convenience store.\n\nLeftover payment balance can be withdrawn as won cash at city WOWPASS kiosks for ₩1,000 per withdrawal — do that before you head to the airport."
        },
        {
          id: "seed-03-c2", official: false, author: "hyun_94", createdAt: "2026-12-13T21:10:00+09:00",
          body: "Happened to my sister too. Load ₩10,000–20,000 into the T-money side and you're fine. Airport CU machines are won-cash only, so hit an ATM first."
        }
      ]
    },

    /* ---------------- Q&A ---------------- */
    {
      id: "seed-04",
      category: "qa",
      title: "Gyeongbokgung on a Tuesday — closed all day? And is entry really free in a hanbok?",
      body: "We only have Tuesday in Seoul and Gyeongbokgung is the one palace we want to see. Is it closed all day? Also, if we rent hanbok, is entry free for both of us?",
      author: "Sofia R.",
      createdAt: "2026-12-16T10:15:00+09:00",
      upvotes: 52,
      comments: [
        {
          id: "seed-04-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-16T10:45:00+09:00",
          body: "Gyeongbokgung is closed every Tuesday (or the next weekday if Tuesday is a public holiday). On a Tuesday, swap in Changdeokgung (closed Mondays) or start at Bukchon Hanok Village.\n\nEntry is free for anyone wearing a rental hanbok — otherwise ₩3,000 for foreign adults. In winter (November–February) the palace is open 09:00–17:00 with last entry at 16:00, so book the hanbok rental for opening time."
        },
        {
          id: "seed-04-c2", official: false, author: "Emma_UK", createdAt: "2026-12-16T13:05:00+09:00",
          body: "We did Changdeokgung instead and loved it. Bukchon's residential Red Zone is only open 10:00–17:00 too, so go there before lunch — we saw people being turned away at 17:10."
        }
      ]
    },
    {
      id: "seed-05",
      category: "qa",
      title: "Olive Young tax refund — do I need my actual passport or is a photo OK?",
      body: "I left my passport in the hotel safe and only have a photo on my phone. Can I still get the instant tax refund at Olive Young? And what's the minimum spend?",
      author: "Priya S.",
      createdAt: "2026-12-14T13:30:00+09:00",
      upvotes: 38,
      comments: [
        {
          id: "seed-05-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-14T14:00:00+09:00",
          body: "Physical passport only — photos and copies are not accepted. At participating stores (look for the Tax Free sticker) show your passport at the counter: a single receipt of at least ₩15,000 and under ₩1,000,000 gets the tax taken off immediately, and total immediate refunds per trip are capped at ₩5,000,000. Not every Olive Young branch does it, so ask before you pay.\n\nEstimate your refund in the Tax Refund & FX calculator (index.html#tax)."
        },
        {
          id: "seed-05-c2", official: false, author: "Nina_B", createdAt: "2026-12-14T16:20:00+09:00",
          body: "Olive Young N Seongsu did mine at the till in two minutes. Expect roughly 5–8% back, not 10% — the refund operators keep a fee."
        },
        {
          id: "seed-05-c3", official: false, author: "tom_h", createdAt: "2026-12-15T09:15:00+09:00",
          body: "Careful with big buys: exactly ₩1,000,000 on one receipt does NOT qualify for the immediate refund (it has to be under). Stay just below it or use the airport kiosk for the big items."
        }
      ]
    },
    {
      id: "seed-06",
      category: "qa",
      title: "Can I tap Apple Pay or my contactless bank card on the Seoul subway, or do I need T-money?",
      body: "First time in Seoul, iPhone user. Can I just use Apple Pay or a contactless bank card at the subway gates, or do I need to buy a transit card?",
      author: "Marco (Milan)",
      createdAt: "2026-12-12T14:05:00+09:00",
      upvotes: 29,
      comments: [
        {
          id: "seed-06-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-12T14:40:00+09:00",
          body: "Get a T-money card (about ₩3,000 at CU, GS25 or 7-Eleven; top up with won cash) — it covers subways, buses, taxis and convenience stores, and overseas contactless cards aren't accepted at Seoul subway gates.\n\niPhone users can't add a Climate Card mobile pass either (Android only), so for 3–7 days of heavy sightseeing buy the physical Climate Card short-term pass at a Seoul Metro Line 1–8 station machine and keep T-money for buses and the airport trip."
        }
      ]
    },
    {
      id: "seed-07",
      category: "qa",
      title: "Incheon T2 to Hongdae with 2 big suitcases — AREX all-stop or bus 6002?",
      body: "Landing at T2 at 14:00 and our hotel is 5 minutes from Hongik Univ. Station Exit 3. Two large suitcases plus cabin bags. Is the AREX all-stop or airport bus 6002 easier with luggage at that time? A bit worried about rush hour.",
      author: "Felipe (Lisbon)",
      createdAt: "2026-12-19T22:15:00+09:00",
      upvotes: 22,
      comments: []
    },
    {
      id: "seed-08",
      category: "qa",
      title: "Tax refund at Incheon T1 — kiosk before check-in or counter after security?",
      body: "I have receipts from several stores (one purchase was over ₩1,000,000) and fly out of T1 at 13:00. Do I do the tax refund before check-in or after security, and how early should I get to the airport?",
      author: "Hannah L.",
      createdAt: "2026-12-16T08:30:00+09:00",
      upvotes: 19,
      comments: [
        {
          id: "seed-08-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-16T09:05:00+09:00",
          body: "Departure-day route at ICN: run your passport and refund slips through a tax refund kiosk in the 3rd-floor departure hall BEFORE your bag goes on the belt — T1 kiosks are near check-in counters B, E, J and L. If the kiosk flags you, take the passport, unopened goods and slips to the customs desk near counters E/J, then drop the bag on the large-baggage belt next to it.\n\nThe airport refund route has no upper limit (each receipt ₩15,000+ across all operators), so it's the right one for purchases over ₩1,000,000. After security there's a staffed counter near Gate 28 (07:00–22:00) and a 24-hour kiosk near Gate 28. For a 13:00 flight, arrive around 10:00."
        }
      ]
    },
    {
      id: "seed-09",
      category: "qa",
      title: "Solo female traveler in February — Hongdae or Myeongdong to stay?",
      body: "Solo trip for 4 nights in mid-February, budget around ₩120,000 per night. I want easy subway access, safe late-night walks and good food nearby. Hongdae or Myeongdong?",
      author: "Zoe (Dublin)",
      createdAt: "2026-12-18T09:50:00+09:00",
      upvotes: 17,
      comments: []
    },
    {
      id: "seed-10",
      category: "qa",
      title: "DMZ tour on a Monday — do tours run and do I need my passport?",
      body: "My only free day is a Monday in January. Do DMZ tours run that day, and what do I need to bring with me?",
      author: "Karim",
      createdAt: "2026-12-15T16:40:00+09:00",
      upvotes: 15,
      comments: [
        {
          id: "seed-10-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-15T17:10:00+09:00",
          body: "Yes — the small-group DMZ tour with the North Korea Experience Hall runs year-round, including Mondays and public holidays (8–10 hours, pick-up from Gangnam, Hongik Univ., Myeongdong, Itaewon or City Hall). Bring your physical passport: it's checked at the DMZ checkpoint. It's a long, cold day in January — hat, gloves and hot packs."
        }
      ]
    },

    /* ---------------- Live Updates ---------------- */
    {
      id: "seed-11",
      category: "live",
      title: "ICN T1 immigration queue right now (Sun Dec 20, 16:40) — about 35 min",
      body: "Landed 16:05 at T1 and was through immigration by 16:40 using the e-Arrival Card. Bags took another 10 minutes. The foreign-passport line was around 35 minutes; the lane on the far right looked shorter. If you land mid-afternoon, don't book an AREX Express ticket earlier than 90 minutes after landing.",
      author: "Jake (on the ground)",
      createdAt: "2026-12-20T16:52:00+09:00",
      upvotes: 12,
      comments: [
        {
          id: "seed-11-c1", official: false, author: "minji_k", createdAt: "2026-12-20T17:10:00+09:00",
          body: "Same terminal this morning at 09:30 — about 20 minutes. Mid-afternoon seems to be the busier window."
        },
        {
          id: "seed-11-c2", official: false, author: "Sara_V", createdAt: "2026-12-20T17:35:00+09:00",
          body: "Thanks for posting this! We land Wednesday around 17:00 — does the e-Arrival Card work for a family of four on one form, or one each?"
        }
      ]
    },
    {
      id: "seed-12",
      category: "live",
      title: "Seongsu pop-up queues (Sat Dec 19): Olive Young N ~15 min, Disney Starlight Village 90 min",
      body: "Reporting from Seongsu yesterday around 13:00. Olive Young N Seongsu: line wraps up to the second floor, about 15 minutes to get in and 20 at the till. Disney Starlight Village at SF Factory D: QR waitlist, 90 minutes quoted. UGG Holiday at 16 Yeonmujang 7-gil: about 25 minutes. Chanel Holiday: timed reservations only and all slots for the day were gone. Friends who came at weekday opening (10:00–11:30) said it was far calmer.",
      author: "Yuki (Tokyo)",
      createdAt: "2026-12-19T15:20:00+09:00",
      upvotes: 23,
      comments: [
        {
          id: "seed-12-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-19T15:55:00+09:00",
          body: "Thanks for the field report! Pop-ups change every 2–4 weeks, so check Creatrip's Event Info page, the brand's Instagram or Naver Map the morning you go. Olive Young N opens at 10:00 (last entry 21:45) and is calmest right at opening or after 20:30. Weekends and holidays bring the worst queues — weekday opening time is the reliable trick."
        },
        {
          id: "seed-12-c2", official: false, author: "Lina", createdAt: "2026-12-19T18:40:00+09:00",
          body: "Weekday morning confirmed — walked into Olive Young N at 10:20 on Thursday with no line at all."
        }
      ]
    },
    {
      id: "seed-13",
      category: "live",
      title: "CatchTable waitlist at a Jongno samgyetang spot — 2-hour wait tonight (Dec 19)",
      body: "Tried to walk in at 18:15 to a famous samgyetang restaurant in Jongno and they quoted 120 minutes. CatchTable Global remote waitlist showed 14 parties ahead. What's the trick for popular dinner spots on weekends?",
      author: "Dan_M",
      createdAt: "2026-12-19T19:05:00+09:00",
      upvotes: 16,
      comments: [
        {
          id: "seed-13-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-19T19:40:00+09:00",
          body: "Join the CatchTable Global remote waitlist before you leave the hotel — no deposit, and you can keep exploring while you wait. Note it's the Global app, separate from the Korean-only domestic CatchTable. Reserve bookings with a deposit are generally non-refundable, so only commit to confirmed plans.\n\nOr eat at opening (11:00 / 17:00) when queues are shortest — the queue outside this one was already full before the doors opened."
        }
      ]
    },
    {
      id: "seed-14",
      category: "live",
      title: "Seoul weather today (Sun Dec 20): −3°C morning, highs of 2°C — what are people wearing?",
      body: "It's freezing! I packed for 0°C but the wind at Gyeongbokgung this morning felt like −10°C. Hand warmers and long johns saved me. Anyone else got tips for a DMZ day trip tomorrow?",
      author: "Ava",
      createdAt: "2026-12-20T09:10:00+09:00",
      upvotes: 9,
      comments: [
        {
          id: "seed-14-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-20T09:45:00+09:00",
          body: "Mid-December Seoul runs morning lows of −2°C to −5°C with daytime highs of only 2–5°C. Wear a warm coat, hat and gloves, add long johns and carry a thermos — the palace has few indoor warming spots. On the DMZ observatory deck it's even colder because of the wind, so double up on layers."
        },
        {
          id: "seed-14-c2", official: false, author: "Ben_M", createdAt: "2026-12-20T11:30:00+09:00",
          body: "Hot packs from any convenience store (₩500–1,000) last for hours — stick them in your pockets and one inside your coat. Also check the AirKorea fine-dust reading in the weather app before planning outdoor time."
        }
      ]
    },

    /* ---------------- Itineraries ---------------- */
    {
      id: "seed-15",
      category: "itineraries",
      title: "3 nights / 4 days in Seoul (first time, January) — is this itinerary realistic?",
      body: "Day 1 (land 14:00): AREX to Seoul Station, hotel in Myeongdong → Myeongdong street food + N Seoul Tower at sunset.\n\nDay 2: Gyeongbokgung in hanbok at 09:00 → Bukchon → Insadong → dinner at Gwangjang Market.\n\nDay 3: Seongsu (Olive Young N, pop-ups, Seoul Forest) → Common Ground.\n\nDay 4: Hongdae + Yeonnam-dong, flight departs 19:00 from T1.\n\nToo rushed? Any swaps?",
      author: "Oli (Amsterdam)",
      createdAt: "2026-12-18T21:40:00+09:00",
      upvotes: 46,
      comments: [
        {
          id: "seed-15-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-18T22:15:00+09:00",
          body: "Solid first draft. Three tweaks:\n\n1. Check Day 2 isn't a Tuesday — Gyeongbokgung is closed every Tuesday.\n2. Day 4 with a 19:00 flight from T1: be on the way to the airport by 15:00 (AREX all-stop from Hongik Univ. is about 51 min) and leave buffer for the departure-hall tax refund kiosk before check-in.\n3. Do Bukchon's Red Zone before 17:00, and note Gwangjang's food stalls are cash-friendly.\n\nIf you have energy on Day 3, Common Ground is one stop east at Konkuk Univ. Exit 6. You can rebuild this in the 1–5 day planner (index.html#planner) and share it straight back here."
        },
        {
          id: "seed-15-c2", official: false, author: "Hana_L", createdAt: "2026-12-19T08:30:00+09:00",
          body: "We did nearly the same trip in April. Swap Gwangjang to an early dinner on Day 2 — at 19:00 it's packed and hard to find seats. And do Myeongdong on the last morning before the airport, it's a 10-minute walk from most hotels."
        },
        {
          id: "seed-15-c3", official: false, author: "Oli (Amsterdam)", createdAt: "2026-12-19T10:05:00+09:00",
          body: "Great, moved Gwangjang to Day 2 at 17:30 and booked the AREX Express for 15:20 on Day 4. Thanks both!"
        }
      ]
    },
    {
      id: "seed-16",
      category: "itineraries",
      title: "5-day Seoul plan for a K-beauty + café trip (Seongsu, Hongdae, Myeongdong, campuses)",
      body: "Day 1: arrive, settle in Myeongdong.\n\nDay 2: Seongsu — Olive Young N (passport!), pop-ups, Café Cité, dinner at Common Ground.\n\nDay 3: Hongdae + Yeonnam-dong cafés, CU Hongdae Sangsang ramyun library.\n\nDay 4: Ewha + Yonsei campus photos, Sinchon boutiques.\n\nDay 5: Myeongdong shopping + tax refund, airport at 16:00.\n\nAnything big missing on the K-beauty side?",
      author: "Grace (Toronto)",
      createdAt: "2026-12-17T20:10:00+09:00",
      upvotes: 31,
      comments: [
        {
          id: "seed-16-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-17T20:50:00+09:00",
          body: "Good rhythm. For K-beauty add Musinsa Beauty and Olive Young Hongdae Town, and keep your receipts for the instant refund: physical passport, ₩15,000 minimum per receipt, under ₩1,000,000 per transaction.\n\nCampus tip: Ewha's ECC is 2–3 minutes from Ewha Womans Univ. Exit 2–3 and Yonsei's Underwood Hall is up Baekyang-ro from Sinchon Exit 2–3 — stay on paths and plazas, lecture rooms and libraries are closed to visitors. On Day 5 run the T1 departure-hall tax refund kiosk (3F, near counters B/E/J/L) before check-in."
        },
        {
          id: "seed-16-c2", official: false, author: "선아", createdAt: "2026-12-18T12:10:00+09:00",
          body: "Yeonnam cafés sell out and close early — check Instagram stories in the morning and go before noon. Parties of 4+ struggle to sit together on weekends."
        }
      ]
    },
    {
      id: "seed-17",
      category: "itineraries",
      title: "1-day layover at ICN (07:00–18:00) — is a palace run worth it?",
      body: "Transiting through Incheon 07:00–18:00 on a Wednesday. Is it realistic to store luggage, take the AREX Express to Seoul Station, see Gyeongbokgung in a hanbok and get back with a 2.5-hour buffer?",
      author: "Ravi",
      createdAt: "2026-12-14T19:15:00+09:00",
      upvotes: 21,
      comments: [
        {
          id: "seed-17-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-14T19:50:00+09:00",
          body: "Doable but tight. AREX Express takes 43 minutes T1 → Seoul Station (₩13,000, every 20–40 min) and needs its own ticket. Realistic plan: 08:00 Express → 09:00 Seoul Station, metro to Gyeongbokgung, palace 10:00–12:00 (Wednesday is open; closed Tuesdays), lunch in Insadong, back at Seoul Station by 13:40 → 14:20 Express → T1 around 15:10. That leaves about 2h50 before an 18:00 flight — fine if your bag is checked through and you don't shop.\n\nIf you want a calmer day, stay near Seoul Station (Namsan / Myeongdong) or look into the airport's free transit tours."
        }
      ]
    },

    /* ---------------- Food & Apps ---------------- */
    {
      id: "seed-18",
      category: "food",
      title: "k.ride card payment fails — which foreign cards actually work?",
      body: "I signed up for k.ride with Google (no Korean phone number — great) but my Visa debit keeps getting declined when I try to add a card. Is the problem the app, the card, or should I use Kakao T with \"pay to the driver\" instead?",
      author: "Tomas (Prague)",
      createdAt: "2026-12-17T11:25:00+09:00",
      upvotes: 44,
      comments: [
        {
          id: "seed-18-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-17T12:00:00+09:00",
          body: "k.ride (Kakao Mobility's visitor app) accepts overseas credit and debit cards plus PayPal (added mid-2026), Alipay+, WeChat Pay and GrabPay — if your bank blocks the first attempt, try PayPal or a different card. It also pre-books airport pickups at Incheon T1/T2, Gimpo and Jeju.\n\nIf you use Kakao T instead, choose a Regular (일반) call and \"Pay to the driver\" (직접 결제) to pay in the car with a physical foreign Visa/Mastercard, T-money or cash. Uber works in Seoul as a backup. One catch with k.ride: it dispatches Standard/Comfort/Deluxe/Luxury classes, not basic street-meter Regular calls, so fares can run slightly higher."
        },
        {
          id: "seed-18-c2", official: false, author: "Ivy_N", createdAt: "2026-12-17T15:35:00+09:00",
          body: "My US Visa credit card worked on k.ride first try; my debit card did not. Also pre-book the k.ride airport pickup before you land — the driver was waiting at T1 with a name sign."
        }
      ]
    },
    {
      id: "seed-19",
      category: "food",
      title: "Naver Map in English — how do I search when I can't type Korean?",
      body: "Google Maps walking directions keep sending me the wrong way in Seoul. I installed Naver Map but I can't type Korean restaurant names. Any tips?",
      author: "Becca",
      createdAt: "2026-12-16T17:05:00+09:00",
      upvotes: 26,
      comments: [
        {
          id: "seed-19-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-16T17:40:00+09:00",
          body: "Naver Map has an English UI and works without login for maps, walking routes, bus arrivals and subway transfers — including exact exit numbers and elevator exits. Google Maps turn-by-turn is unreliable in Korea because of local map data rules.\n\nQuick tip: copy the Korean name from Instagram or a blog (e.g. \"홍대 맛집\") and paste it into Naver Map, or translate the name with Papago first. KakaoMap with English UI is a clean backup. Download Papago's Korean offline pack before you fly so menus still translate underground."
        }
      ]
    },
    {
      id: "seed-20",
      category: "food",
      title: "Seafood allergy + vegetarian friend — is there a Korean card we can show at restaurants?",
      body: "Traveling with a seafood allergy and one vegetarian friend. Is there an English/Korean card we can show at the counter so we don't have to explain every time?",
      author: "Amina",
      createdAt: "2026-12-15T12:10:00+09:00",
      upvotes: 18,
      comments: [
        {
          id: "seed-20-c1", official: true, author: OFFICIAL_NAME, createdAt: "2026-12-15T12:45:00+09:00",
          body: "Yes — the Korea Unpacked Toolkit has a free Korean Restaurant Order & Allergy Card generator (index.html#order). Tick seafood & shellfish allergy, vegetarian / no meat, no pork, less spicy or not spicy at all, show the full-screen Korean card to staff, or print / save it as a PDF or copy the text.\n\nFor a food-focused evening, the Seoul market tour & Korean cooking class has halal and vegetarian menus on request (Thu/Fri 10:00)."
        }
      ]
    }
  ];

  /* ------------------------------------------------------------------------
     Small helpers
     ------------------------------------------------------------------------ */
  function escapeHtml(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function clip(s, max) {
    s = String(s == null ? "" : s);
    return s.length > max ? s.slice(0, max) : s;
  }

  function excerpt(s, max) {
    var flat = String(s || "").replace(/\s+/g, " ").trim();
    return flat.length > max ? flat.slice(0, max - 1).trim() + "…" : flat;
  }

  function formatBody(text) {
    var parts = String(text == null ? "" : text).replace(/\r\n/g, "\n").split(/\n{2,}/);
    return parts.map(function (p) {
      return "<p>" + escapeHtml(p).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }

  function initialOf(name) {
    var s = String(name || "?").trim();
    return s ? s.charAt(0).toUpperCase() : "?";
  }

  function genId(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);
  }

  function timeAgo(iso) {
    var t = new Date(iso).getTime();
    if (isNaN(t)) return "";
    var diff = Date.now() - t;
    if (diff < 60000) return "just now";
    var m = Math.floor(diff / 60000);
    if (m < 60) return m + "m ago";
    var h = Math.floor(m / 60);
    if (h < 24) return h + "h ago";
    var d = Math.floor(h / 24);
    if (d < 7) return d + "d ago";
    var dt = new Date(iso);
    try {
      return dt.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    } catch (e) {
      return dt.toISOString().slice(5, 10);
    }
  }

  function dateLabel(iso) {
    var dt = new Date(iso);
    if (isNaN(dt.getTime())) return "";
    try {
      return dt.toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    } catch (e) {
      return dt.toISOString();
    }
  }

  /* ------------------------------------------------------------------------
     Local storage layer (ku_community_v1)
     ------------------------------------------------------------------------ */
  var LS_KEY = "ku_community_v1";
  var local = { posts: [], seedComments: {}, votes: {}, nickname: "" };

  function loadLocal() {
    try {
      var raw = window.localStorage.getItem(LS_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") return;
      if (Array.isArray(parsed.posts)) local.posts = parsed.posts;
      if (parsed.seedComments && typeof parsed.seedComments === "object") local.seedComments = parsed.seedComments;
      if (parsed.votes && typeof parsed.votes === "object") local.votes = parsed.votes;
      if (typeof parsed.nickname === "string") local.nickname = parsed.nickname;
    } catch (e) {
      /* private mode or corrupt data — start clean */
    }
  }

  function saveLocal() {
    try {
      window.localStorage.setItem(LS_KEY, JSON.stringify(local));
    } catch (e) {
      /* storage unavailable — the session still works in memory */
    }
  }

  /* ------------------------------------------------------------------------
     Store adapter — Supabase REST when configured, otherwise local mode
     ------------------------------------------------------------------------ */
  var Store = (function () {
    var cfg = (typeof window !== "undefined" && window.KU_SUPABASE) || {};
    var enabled = !!(cfg.url && cfg.anonKey);
    var base = enabled ? String(cfg.url).replace(/\/+$/, "") : "";

    function req(path, options) {
      options = options || {};
      var headers = {
        "apikey": cfg.anonKey,
        "Authorization": "Bearer " + cfg.anonKey,
        "Content-Type": "application/json"
      };
      if (options.headers) {
        for (var k in options.headers) headers[k] = options.headers[k];
      }
      options.headers = headers;
      return fetch(base + "/rest/v1/" + path, options).then(function (res) {
        if (!res.ok) {
          return res.text().then(function (t) {
            throw new Error("Supabase " + res.status + ": " + clip(t, 200));
          });
        }
        if (res.status === 204) return null;
        var ct = res.headers.get("content-type") || "";
        return ct.indexOf("application/json") !== -1 ? res.json() : res.text();
      });
    }

    return {
      enabled: enabled,
      load: function () {
        if (!enabled) return Promise.resolve(null);
        return Promise.all([
          req("community_posts?select=*&order=created_at.desc"),
          req("community_comments?select=*&order=created_at.asc")
        ]).then(function (r) {
          var posts = (r[0] || []).map(function (p) {
            return {
              id: p.id,
              category: p.category,
              title: p.title,
              body: p.body,
              author: p.author,
              createdAt: p.created_at,
              upvotes: p.upvotes || 0,
              seed: String(p.id).indexOf("seed-") === 0,
              comments: []
            };
          });
          var byId = {};
          posts.forEach(function (p) { byId[p.id] = p; });
          (r[1] || []).forEach(function (c) {
            if (byId[c.post_id]) {
              byId[c.post_id].comments.push({
                id: c.id,
                author: c.author,
                body: c.body,
                createdAt: c.created_at,
                official: !!c.official
              });
            }
          });
          return posts;
        });
      },
      createPost: function (post) {
        if (!enabled) return Promise.resolve(post);
        return req("community_posts", {
          method: "POST",
          headers: { "Prefer": "return=representation" },
          body: JSON.stringify({
            id: post.id,
            category: post.category,
            title: post.title,
            body: post.body,
            author: post.author,
            created_at: post.createdAt,
            upvotes: 0
          })
        }).then(function () { return post; });
      },
      addComment: function (postId, comment) {
        if (!enabled) return Promise.resolve(comment);
        return req("community_comments", {
          method: "POST",
          headers: { "Prefer": "return=representation" },
          body: JSON.stringify({
            id: comment.id,
            post_id: postId,
            author: comment.author,
            body: comment.body,
            created_at: comment.createdAt,
            official: false
          })
        }).then(function () { return comment; });
      },
      vote: function (postId, delta) {
        if (!enabled) return Promise.resolve();
        return req("rpc/increment_post_upvotes", {
          method: "POST",
          body: JSON.stringify({ p_id: postId, p_delta: delta })
        });
      }
    };
  })();

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  var state = {
    cat: "all",
    sort: "hot",
    q: "",
    openId: null,
    posts: [],
    votes: {},
    nickname: "",
    mode: "local"
  };
  var els = {};
  var lastFocus = null;

  function findPost(id) {
    for (var i = 0; i < state.posts.length; i++) {
      if (state.posts[i].id === id) return state.posts[i];
    }
    return null;
  }

  function voteCount(post) {
    /* Local preview: the visitor's vote is kept in localStorage, so add it on top of the base count.
       Supabase mode: the RPC already updated the stored upvotes, so the stored value is the total. */
    if (state.mode === "supabase") return post.upvotes || 0;
    return (post.upvotes || 0) + (state.votes[post.id] ? 1 : 0);
  }

  function hotScore(post) {
    return voteCount(post) + post.comments.length * 2;
  }

  function buildLocalPosts() {
    var out = SEED_POSTS.map(function (p) {
      var copy = {
        id: p.id, category: p.category, title: p.title, body: p.body, author: p.author,
        createdAt: p.createdAt, upvotes: p.upvotes, seed: true,
        comments: p.comments.map(function (c) {
          return { id: c.id, author: c.author, body: c.body, createdAt: c.createdAt, official: !!c.official };
        })
      };
      (local.seedComments[p.id] || []).forEach(function (c) { copy.comments.push(c); });
      return copy;
    });
    local.posts.forEach(function (p) {
      out.push({
        id: p.id, category: p.category, title: p.title, body: p.body, author: p.author,
        createdAt: p.createdAt, upvotes: p.upvotes || 0, seed: false,
        comments: (p.comments || []).slice()
      });
    });
    return out;
  }

  function visiblePosts() {
    var q = state.q.trim().toLowerCase();
    var list = state.posts.filter(function (p) {
      if (state.cat !== "all" && p.category !== state.cat) return false;
      if (state.sort === "unanswered" && p.comments.length > 0) return false;
      if (q) {
        var hay = (p.title + " " + p.body + " " + p.author + " " +
          p.comments.map(function (c) { return c.author + " " + c.body; }).join(" ")).toLowerCase();
        if (hay.indexOf(q) === -1) return false;
      }
      return true;
    });
    if (state.sort === "hot") {
      list.sort(function (a, b) {
        var d = hotScore(b) - hotScore(a);
        if (d !== 0) return d;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    } else {
      list.sort(function (a, b) {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
    }
    return list;
  }

  /* ------------------------------------------------------------------------
     Rendering
     ------------------------------------------------------------------------ */
  function catBadgeHtml(category) {
    var label = CATS[category] || category;
    return '<span class="thread-cat cat-' + escapeHtml(category) + '">' +
      (category === "live" ? '<span class="live-dot" aria-hidden="true"></span>' : '') +
      escapeHtml(label) + '</span>';
  }

  function threadCardHtml(p) {
    var voted = !!state.votes[p.id];
    var count = voteCount(p);
    var n = p.comments.length;
    var h = '<article class="thread-card" data-open="' + escapeHtml(p.id) + '">';
    h += '<button type="button" class="thread-vote' + (voted ? ' is-voted' : '') + '" data-vote="' + escapeHtml(p.id) + '" aria-pressed="' + (voted ? 'true' : 'false') + '" aria-label="Upvote this thread (currently ' + count + ')">';
    h += '<span class="vote-arrow" aria-hidden="true">▲</span><span class="vote-count">' + count + '</span></button>';
    h += '<div class="thread-main">';
    h += '<div class="thread-top">' + catBadgeHtml(p.category);
    h += '<span class="thread-time" title="' + escapeHtml(dateLabel(p.createdAt)) + '">' + escapeHtml(timeAgo(p.createdAt)) + '</span>';
    if (n === 0) h += '<span class="thread-needs">Needs answer</span>';
    h += '</div>';
    h += '<h3 class="thread-title"><a href="#post-' + encodeURIComponent(p.id) + '" data-open="' + escapeHtml(p.id) + '">' + escapeHtml(p.title) + '</a></h3>';
    h += '<p class="thread-excerpt">' + escapeHtml(excerpt(p.body, 170)) + '</p>';
    h += '<div class="thread-foot">';
    h += '<span class="thread-author"><span class="avatar" aria-hidden="true">' + escapeHtml(initialOf(p.author)) + '</span>' + escapeHtml(p.author) + '</span>';
    h += '<span class="thread-answers">' + (n === 0 ? 'No answers yet' : n + (n === 1 ? ' answer' : ' answers')) + '</span>';
    h += '</div></div></article>';
    return h;
  }

  function threadHtml(p) {
    var voted = !!state.votes[p.id];
    var count = voteCount(p);
    var n = p.comments.length;
    var h = '<div class="thread-view">';
    h += '<button type="button" class="thread-back" data-back="1">← All threads</button>';
    h += '<header class="thread-detail-head">';
    h += '<div class="thread-top">' + catBadgeHtml(p.category);
    h += '<span class="thread-time" title="' + escapeHtml(dateLabel(p.createdAt)) + '">' + escapeHtml(timeAgo(p.createdAt)) + '</span></div>';
    h += '<h2 class="thread-detail-title">' + escapeHtml(p.title) + '</h2>';
    h += '<div class="thread-detail-meta">';
    h += '<span class="thread-author"><span class="avatar" aria-hidden="true">' + escapeHtml(initialOf(p.author)) + '</span>' + escapeHtml(p.author) + '</span>';
    h += '<span>' + escapeHtml(dateLabel(p.createdAt)) + '</span>';
    h += '<span>' + (n === 0 ? 'No answers yet' : n + (n === 1 ? ' answer' : ' answers')) + '</span>';
    h += '</div></header>';
    h += '<div class="thread-body">' + formatBody(p.body) + '</div>';
    h += '<div class="thread-actions">';
    h += '<button type="button" class="thread-vote thread-vote-lg' + (voted ? ' is-voted' : '') + '" data-vote="' + escapeHtml(p.id) + '" aria-pressed="' + (voted ? 'true' : 'false') + '">';
    h += '<span class="vote-arrow" aria-hidden="true">▲</span><span class="vote-count">' + count + '</span><span class="vote-label">' + (voted ? 'Upvoted' : 'Upvote') + '</span></button>';
    h += '<button type="button" class="thread-share" data-copy="' + escapeHtml(p.id) + '">Copy link</button>';
    h += '</div>';
    h += '<h3 class="comments-head">' + (n === 0 ? 'Answers (0) — be the first' : (n === 1 ? '1 answer' : n + ' answers')) + '</h3>';
    if (n === 0) {
      h += '<p class="comment-empty">No answers yet. Been to Korea recently or know Seoul well? Share what worked below.</p>';
    } else {
      p.comments.forEach(function (c) {
        h += '<article class="comment">';
        h += '<div class="comment-head"><span class="avatar" aria-hidden="true">' + escapeHtml(initialOf(c.author)) + '</span>';
        h += '<span class="comment-author">' + escapeHtml(c.author) + '</span>';
        if (c.official) h += '<span class="official-tag">Korea Unpacked</span>';
        h += '<span class="comment-time" title="' + escapeHtml(dateLabel(c.createdAt)) + '">' + escapeHtml(timeAgo(c.createdAt)) + '</span></div>';
        h += '<div class="comment-body">' + formatBody(c.body) + '</div>';
        h += '</article>';
      });
    }
    h += threadOffersHtml(p);
    h += '<form class="comment-form" id="commentForm" novalidate>';
    h += '<label class="form-label" for="commentNickname">Your nickname</label>';
    h += '<input id="commentNickname" name="nickname" type="text" maxlength="24" autocomplete="nickname" placeholder="e.g. Mina from Sydney" value="' + escapeHtml(state.nickname) + '">';
    h += '<label class="form-label" for="commentBody">Your answer</label>';
    h += '<textarea id="commentBody" name="body" maxlength="2000" placeholder="Share what worked — dates, places and prices help the next traveler."></textarea>';
    h += '<p class="form-error" id="commentError" hidden></p>';
    h += '<div class="comment-form-actions"><button type="submit" class="cm-btn">Post answer</button>';
    h += '<span class="form-hint">No sign-up needed — your nickname is saved on this device.</span></div>';
    h += '</form></div>';
    return h;
  }

  function renderTabs() {
    var counts = { all: state.posts.length };
    Object.keys(CATS).forEach(function (k) { if (k !== "all") counts[k] = 0; });
    state.posts.forEach(function (p) {
      if (counts[p.category] != null) counts[p.category]++;
    });
    Array.prototype.forEach.call(els.tabs.querySelectorAll("[data-cat]"), function (btn) {
      var c = btn.getAttribute("data-cat");
      var active = state.cat === c;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", active ? "true" : "false");
      var cnt = btn.querySelector(".tab-count");
      if (cnt) cnt.textContent = counts[c] || 0;
    });
  }

  function renderSort() {
    Array.prototype.forEach.call(els.sort.querySelectorAll("[data-sort]"), function (btn) {
      var s = btn.getAttribute("data-sort");
      var active = state.sort === s;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });
  }

  function renderFeed() {
    var list = visiblePosts();
    var h = "";
    list.forEach(function (p) { h += threadCardHtml(p); });
    els.feed.innerHTML = h;
    els.empty.hidden = list.length !== 0;
    var label = state.cat === "all" ? "all categories" : CATS[state.cat];
    els.count.textContent = "Showing " + list.length + " of " + state.posts.length + " threads · " + label +
      (state.q.trim() ? " · search: “" + state.q.trim() + "”" : "");
  }

  function renderModeNote() {
    if (!els.modeNote) return;
    els.modeNote.textContent = state.mode === "supabase"
      ? "Cloud board connected — threads, answers and upvotes are shared with every visitor."
      : "Preview board — threads you add, answers and upvotes are saved in this browser only. Shared cloud posting is coming.";
  }

  function renderThread() {
    var p = state.openId ? findPost(state.openId) : null;
    if (!p) {
      state.openId = null;
      els.feedWrap.hidden = false;
      els.threadView.hidden = true;
      els.threadView.innerHTML = "";
      renderFeed();
      return;
    }
    els.feedWrap.hidden = true;
    els.threadView.hidden = false;
    els.threadView.innerHTML = threadHtml(p);
    var form = document.getElementById("commentForm");
    if (form) form.addEventListener("submit", submitComment);
  }

  function renderAll() {
    renderTabs();
    renderSort();
    renderFeed();
    renderThread();
  }

  /* ------------------------------------------------------------------------
     URL sync (?cat= &sort= &q= … #post-<id>)
     ------------------------------------------------------------------------ */
  function syncUrl() {
    var params = [];
    if (state.cat !== "all") params.push("cat=" + encodeURIComponent(state.cat));
    if (state.sort !== "hot") params.push("sort=" + encodeURIComponent(state.sort));
    if (state.q.trim()) params.push("q=" + encodeURIComponent(state.q.trim()));
    var url = location.pathname + (params.length ? "?" + params.join("&") : "") +
      (state.openId ? "#post-" + encodeURIComponent(state.openId) : "");
    try { history.replaceState(null, "", url); } catch (e) { /* file:// */ }
  }

  /* ------------------------------------------------------------------------
     Actions
     ------------------------------------------------------------------------ */
  function openThread(id, opts) {
    opts = opts || {};
    if (!findPost(id)) return;
    state.openId = id;
    renderThread();
    syncUrl();
    if (!opts.keepScroll) {
      try {
        els.panel.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) {
        window.scrollTo(0, 0);
      }
    }
  }

  function closeThread() {
    state.openId = null;
    renderThread();
    syncUrl();
  }

  function toggleVote(id) {
    var post = findPost(id);
    if (!post) return;
    var wasVoted = !!state.votes[id];
    var delta = wasVoted ? -1 : 1;
    if (wasVoted) {
      delete state.votes[id];
    } else {
      state.votes[id] = 1;
    }
    saveLocal();
    if (state.mode === "supabase") {
      post.upvotes = Math.max(0, (post.upvotes || 0) + delta);
      Store.vote(id, delta).catch(function (err) {
        console.warn("Vote sync failed:", err);
      });
    }
    renderAll();
  }

  function copyThreadLink(id, btn) {
    var url = location.href.split("#")[0].split("?")[0] + (location.search || "") + "#post-" + encodeURIComponent(id);
    function done() {
      if (!btn) return;
      var original = btn.getAttribute("data-original") || btn.textContent;
      btn.setAttribute("data-original", original);
      btn.textContent = "Link copied ✓";
      setTimeout(function () { btn.textContent = original; }, 1800);
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = url;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); } catch (e) { /* ignore */ }
      document.body.removeChild(ta);
      done();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(done, fallback);
    } else {
      fallback();
    }
  }

  function openAsk(prefill) {
    prefill = prefill || {};
    lastFocus = document.activeElement;
    els.askForm.reset();
    els.askCategory.value = prefill.category && CATS[prefill.category] && prefill.category !== "all" ? prefill.category : "qa";
    els.askTitle.value = prefill.title || "";
    els.askBody.value = prefill.body || "";
    els.askNickname.value = state.nickname || "";
    els.askError.hidden = true;
    els.askError.textContent = "";
    if (prefill.note) {
      els.askNote.hidden = false;
      els.askNote.textContent = prefill.note;
    } else {
      els.askNote.hidden = true;
      els.askNote.textContent = "";
    }
    els.askModal.hidden = false;
    document.body.classList.add("is-overlay-open");
    window.setTimeout(function () {
      if (els.askTitle.value) els.askBody.focus(); else els.askTitle.focus();
    }, 40);
  }

  function closeAsk() {
    els.askModal.hidden = true;
    document.body.classList.remove("is-overlay-open");
    if (lastFocus && lastFocus.focus) {
      try { lastFocus.focus(); } catch (e) { /* ignore */ }
    }
  }

  function showAskError(msg) {
    els.askError.textContent = msg;
    els.askError.hidden = !msg;
  }

  function submitAsk(e) {
    e.preventDefault();
    var cat = els.askCategory.value;
    var title = els.askTitle.value.trim();
    var body = els.askBody.value.trim();
    var nick = els.askNickname.value.trim() || "Guest";
    if (!CATS[cat] || cat === "all") { showAskError("Please choose a category."); return; }
    if (title.length < 8) { showAskError("Please add a clear title (at least 8 characters)."); els.askTitle.focus(); return; }
    if (body.length < 15) { showAskError("Please add a little more detail so people can help (at least 15 characters)."); els.askBody.focus(); return; }

    state.nickname = clip(nick, 24);
    local.nickname = state.nickname;
    saveLocal();

    var post = {
      id: genId("usr"),
      category: cat,
      title: clip(title, 140),
      body: clip(body, 4000),
      author: state.nickname,
      createdAt: new Date().toISOString(),
      upvotes: 0,
      seed: false,
      comments: []
    };

    var submitBtn = els.askForm.querySelector('button[type="submit"]');
    if (submitBtn) submitBtn.disabled = true;
    showAskError("");

    var finish = function () {
      if (submitBtn) submitBtn.disabled = false;
      state.posts.unshift(post);
      if (state.mode !== "supabase") {
        local.posts.unshift({
          id: post.id, category: post.category, title: post.title, body: post.body,
          author: post.author, createdAt: post.createdAt, upvotes: 0, comments: []
        });
        saveLocal();
      }
      closeAsk();
      renderTabs();
      state.openId = post.id;
      renderAll();
      syncUrl();
      try { els.panel.scrollIntoView({ behavior: "smooth", block: "start" }); } catch (err) { window.scrollTo(0, 0); }
    };

    Store.createPost(post).then(finish, function (err) {
      if (submitBtn) submitBtn.disabled = false;
      console.warn("Post failed:", err);
      showAskError("Could not save your post right now. Please try again in a moment.");
    });
  }

  function submitComment(e) {
    e.preventDefault();
    if (!state.openId) return;
    var post = findPost(state.openId);
    if (!post) return;
    var nickEl = document.getElementById("commentNickname");
    var bodyEl = document.getElementById("commentBody");
    var errEl = document.getElementById("commentError");
    var nick = (nickEl.value || "").trim() || "Guest";
    var body = (bodyEl.value || "").trim();
    if (body.length < 2) {
      if (errEl) { errEl.textContent = "Please write your answer first."; errEl.hidden = false; }
      bodyEl.focus();
      return;
    }
    state.nickname = clip(nick, 24);
    local.nickname = state.nickname;
    saveLocal();

    var comment = {
      id: genId("cmt"),
      author: state.nickname,
      body: clip(body, 2000),
      createdAt: new Date().toISOString(),
      official: false
    };

    var form = document.getElementById("commentForm");
    var submitBtn = form ? form.querySelector('button[type="submit"]') : null;
    if (submitBtn) submitBtn.disabled = true;
    if (errEl) errEl.hidden = true;

    Store.addComment(post.id, comment).then(function () {
      post.comments.push(comment);
      if (state.mode !== "supabase") {
        if (post.seed) {
          if (!local.seedComments[post.id]) local.seedComments[post.id] = [];
          local.seedComments[post.id].push(comment);
        } else {
          for (var i = 0; i < local.posts.length; i++) {
            if (local.posts[i].id === post.id) {
              if (!local.posts[i].comments) local.posts[i].comments = [];
              local.posts[i].comments.push(comment);
              break;
            }
          }
        }
        saveLocal();
      }
      renderAll();
      var newBody = document.getElementById("commentBody");
      if (newBody) newBody.focus();
    }, function (err) {
      if (submitBtn) submitBtn.disabled = false;
      console.warn("Comment failed:", err);
      if (errEl) { errEl.textContent = "Could not save your answer right now. Please try again."; errEl.hidden = false; }
    });
  }

  function resetFilters() {
    state.cat = "all";
    state.sort = "hot";
    state.q = "";
    els.search.value = "";
    state.openId = null;
    renderAll();
    syncUrl();
  }

  /* ------------------------------------------------------------------------
     Events & init
     ------------------------------------------------------------------------ */
  function bindEvents() {
    els.tabs.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-cat]") : null;
      if (!btn) return;
      state.cat = btn.getAttribute("data-cat");
      renderTabs();
      renderFeed();
      syncUrl();
    });

    els.sort.addEventListener("click", function (e) {
      var btn = e.target.closest ? e.target.closest("[data-sort]") : null;
      if (!btn) return;
      state.sort = btn.getAttribute("data-sort");
      renderSort();
      renderFeed();
      syncUrl();
    });

    els.search.addEventListener("input", function () {
      state.q = els.search.value || "";
      renderFeed();
      syncUrl();
    });

    els.feed.addEventListener("click", function (e) {
      var voteBtn = e.target.closest ? e.target.closest("[data-vote]") : null;
      if (voteBtn) {
        e.preventDefault();
        e.stopPropagation();
        toggleVote(voteBtn.getAttribute("data-vote"));
        return;
      }
      var opener = e.target.closest ? e.target.closest("[data-open]") : null;
      if (opener) {
        e.preventDefault();
        openThread(opener.getAttribute("data-open"));
      }
    });

    els.threadView.addEventListener("click", function (e) {
      var back = e.target.closest ? e.target.closest("[data-back]") : null;
      if (back) { closeThread(); return; }
      var voteBtn = e.target.closest ? e.target.closest("[data-vote]") : null;
      if (voteBtn) { toggleVote(voteBtn.getAttribute("data-vote")); return; }
      var copyBtn = e.target.closest ? e.target.closest("[data-copy]") : null;
      if (copyBtn) { copyThreadLink(copyBtn.getAttribute("data-copy"), copyBtn); }
    });

    els.emptyReset.addEventListener("click", resetFilters);

    [els.heroAskBtn, els.askBtn].forEach(function (btn) {
      if (btn) btn.addEventListener("click", function () { openAsk(); });
    });

    els.askClose.addEventListener("click", closeAsk);
    els.askCancel.addEventListener("click", closeAsk);
    els.askModal.addEventListener("click", function (e) {
      if (e.target === els.askModal) closeAsk();
    });
    els.askForm.addEventListener("submit", submitAsk);

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !els.askModal.hidden) closeAsk();
    });

    window.addEventListener("hashchange", function () {
      var m = /^#post-(.+)$/.exec(location.hash);
      var id = m ? decodeURIComponent(m[1]) : null;
      if (id && findPost(id)) {
        if (state.openId !== id) {
          state.openId = id;
          renderThread();
        }
      } else if (!id && state.openId) {
        state.openId = null;
        renderThread();
      }
    });
  }

  function parseShare(raw) {
    try {
      var data = JSON.parse(raw);
      if (!data || typeof data !== "object") return null;
      var title = String(data.title || "").trim() || "Seoul itinerary — feedback welcome?";
      var body = String(data.body || "").trim();
      if (!body) return null;
      var cat = data.category && CATS[data.category] ? data.category : "itineraries";
      return {
        category: cat,
        title: clip(title, 140),
        body: clip(body, 4000),
        note: "Loaded from the Seoul Itinerary Planner — edit anything you like, then post it for feedback."
      };
    } catch (e) {
      return null;
    }
  }

  function init() {
    els.panel = document.getElementById("communityPanel");
    els.tabs = document.getElementById("communityTabs");
    els.sort = document.getElementById("communitySort");
    els.search = document.getElementById("communitySearch");
    els.count = document.getElementById("communityCount");
    els.feed = document.getElementById("communityFeed");
    els.empty = document.getElementById("communityEmpty");
    els.emptyReset = document.getElementById("communityReset");
    els.feedWrap = document.getElementById("feedWrap");
    els.threadView = document.getElementById("threadView");
    els.heroAskBtn = document.getElementById("heroAskBtn");
    els.askBtn = document.getElementById("askBtn");
    els.askModal = document.getElementById("askModal");
    els.askForm = document.getElementById("askForm");
    els.askCategory = document.getElementById("askCategory");
    els.askTitle = document.getElementById("askTitle");
    els.askBody = document.getElementById("askBody");
    els.askNickname = document.getElementById("askNickname");
    els.askNote = document.getElementById("askNote");
    els.askError = document.getElementById("askError");
    els.askClose = document.getElementById("askClose");
    els.askCancel = document.getElementById("askCancel");
    els.modeNote = document.getElementById("communityModeNote");

    if (!els.feed || !els.tabs) return;

    loadLocal();
    state.votes = local.votes;
    state.nickname = local.nickname || "";

    bindEvents();

    var params = new URLSearchParams(location.search);
    if (params.get("cat") && CATS[params.get("cat")]) state.cat = params.get("cat");
    if (params.get("sort") && SORTS.indexOf(params.get("sort")) !== -1) state.sort = params.get("sort");
    state.q = params.get("q") || "";
    els.search.value = state.q;

    var shareRaw = params.get("share");
    var askParam = params.get("ask");
    var hashMatch = /^#post-(.+)$/.exec(location.hash);
    var hashId = hashMatch ? decodeURIComponent(hashMatch[1]) : null;

    var loading = els.count ? "Loading the community board…" : null;
    if (loading) els.count.textContent = loading;

    var ready;
    if (Store.enabled) {
      ready = Store.load().then(function (posts) {
        state.mode = "supabase";
        state.posts = posts || [];
        if (!state.posts.length) state.posts = buildLocalPosts();
      }).catch(function (err) {
        console.warn("Community cloud backend unavailable — using local preview mode.", err);
        state.mode = "local";
        state.posts = buildLocalPosts();
      });
    } else {
      state.mode = "local";
      state.posts = buildLocalPosts();
      ready = Promise.resolve();
    }

    ready.then(function () {
      renderModeNote();
      renderAll();

      if (hashId && findPost(hashId)) {
        state.openId = hashId;
        renderThread();
      }

      if (shareRaw) {
        var prefill = parseShare(shareRaw);
        if (prefill) {
          openAsk(prefill);
        }
        try { history.replaceState(null, "", location.pathname + (state.openId ? "#post-" + encodeURIComponent(state.openId) : "")); } catch (e) { /* ignore */ }
      } else if (askParam === "1") {
        openAsk();
        try { history.replaceState(null, "", location.pathname + location.hash); } catch (e) { /* ignore */ }
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
