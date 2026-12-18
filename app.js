/* ==========================================================================
   Korea Unpacked Toolkit — app.js
   1) Tab controller
   2) Seoul Transit Card Finder (T-money vs Climate Card vs WOWPASS)
   3) Korea Tax Refund & Currency Converter
   4) Korean Restaurant Order & Allergy Card Generator
   No dependencies. All calculations run in the browser.
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     Helpers
     ------------------------------------------------------------------------ */

  function KRW(n) {
    var v = Math.round(Number(n) || 0);
    return '₩' + v.toLocaleString('en-US');
  }

  function clampInt(value, min, max, fallback) {
    var n = parseInt(String(value).replace(/[^0-9-]/g, ''), 10);
    if (!isFinite(n)) n = fallback;
    if (n < min) n = min;
    if (n > max) n = max;
    return n;
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }
  function storageRemove(key) {
    try { window.localStorage.removeItem(key); } catch (e) { /* private mode */ }
  }

  /* ------------------------------------------------------------------------
     1) Tabs
     ------------------------------------------------------------------------ */

  var TOOLS = ['transit', 'tax', 'order'];

  function activateTool(tool, updateHash) {
    if (TOOLS.indexOf(tool) === -1) tool = 'transit';

    var tabs = document.querySelectorAll('.tab[role="tab"]');
    tabs.forEach(function (tab) {
      var on = tab.getAttribute('data-tool') === tool;
      tab.classList.toggle('is-active', on);
      tab.setAttribute('aria-selected', on ? 'true' : 'false');
      tab.setAttribute('tabindex', on ? '0' : '-1');
    });

    var panels = document.querySelectorAll('.tool-panel');
    panels.forEach(function (panel) {
      var on = panel.getAttribute('data-tool') === tool;
      panel.classList.toggle('is-active', on);
      if (on) panel.removeAttribute('hidden'); else panel.setAttribute('hidden', '');
    });

    if (updateHash) {
      try { history.replaceState(null, '', '#' + tool); } catch (e) { location.hash = tool; }
    }
  }

  function initTabs() {
    var tabList = document.querySelector('.tabs[role="tablist"]');
    if (!tabList) return;
    var tabs = Array.prototype.slice.call(tabList.querySelectorAll('.tab[role="tab"]'));

    tabs.forEach(function (tab) {
      tab.addEventListener('click', function () {
        activateTool(tab.getAttribute('data-tool'), true);
      });
      tab.addEventListener('keydown', function (e) {
        var idx = tabs.indexOf(tab);
        var next = -1;
        if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
        else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
        else if (e.key === 'Home') next = 0;
        else if (e.key === 'End') next = tabs.length - 1;
        if (next >= 0) {
          e.preventDefault();
          tabs[next].focus();
          activateTool(tabs[next].getAttribute('data-tool'), true);
        }
      });
    });

    function fromHash() {
      var h = (location.hash || '').replace('#', '').toLowerCase();
      if (TOOLS.indexOf(h) !== -1) activateTool(h, false);
      else activateTool('transit', false);
    }
    window.addEventListener('hashchange', fromHash);
    fromHash();
  }

  /* ------------------------------------------------------------------------
     2) Seoul Transit Card Finder
     Data checked December 2026 against Korea Unpacked Post #03 / Post #01
     (Seoul Metropolitan Government Climate Card short-term pass page,
     Seoul subway fares, AREX, Incheon Airport, T-money, WOWPASS).
     ------------------------------------------------------------------------ */

  var TRANSIT = {
    baseFare: 1550,       // Seoul subway adult card base fare, first 10 km
    tmoneyCard: 4000,     // typical T-money card price (₩3,000–₩5,000)
    climateCard: 3000,    // physical Climate Card (not refundable)
    wowpassFee: 6000,     // WOWPASS issuance fee (about ₩5,000–₩6,000)
    passes: [
      { days: 1, price: 5000 },
      { days: 2, price: 8000 },
      { days: 3, price: 10000 },
      { days: 5, price: 15000 },
      { days: 7, price: 20000 }
    ],
    airport: {
      arex_allstop: {
        label: 'AREX All-stop train',
        fare: 4750,
        note: '₩4,750 from T1, ₩5,350 from T2 · about 60 min to Seoul Station · T-money accepted'
      },
      arex_express: {
        label: 'AREX Express',
        fare: 13000,
        note: '₩13,000 · non-stop to Seoul Station in 43 min · own ticket, T-money not accepted'
      },
      limousine: {
        label: 'Airport limousine bus',
        fare: 17000,
        note: '₩17,000 on 6000-series routes, ₩18,000 on 6700-series · door-to-door drop-off'
      },
      night_bus: {
        label: 'Late-night airport bus',
        fare: 17000,
        note: '₩17,000–18,000 · routes N6000, N6002, N6701, N6703 · runs roughly 23:40–04:50'
      }
    }
  };

  var transitEls = {};

  function getTransitState() {
    var days = clampInt(transitEls.days.value, 1, 30, 5);
    var rides = clampInt(transitEls.rides.value, 0, 20, 4);
    var airportKey = 'arex_allstop';
    var checkedAirport = document.querySelector('input[name="trAirport"]:checked');
    if (checkedAirport && TRANSIT.airport[checkedAirport.value]) airportKey = checkedAirport.value;

    var checkedOutside = document.querySelector('input[name="trOutside"]:checked');
    var outside = !!(checkedOutside && checkedOutside.value === 'yes');

    var outsideDays = clampInt(transitEls.outsideDays.value, 1, days, 1);
    if (outsideDays > days) outsideDays = days;

    return {
      days: days,
      rides: rides,
      airportKey: airportKey,
      outside: outside,
      outsideDays: outside ? outsideDays : 0,
      android: !!transitEls.android.checked
    };
  }

  function computeTransit(s) {
    var mode = TRANSIT.airport[s.airportKey];
    var seoulDays = s.outside ? Math.max(0, s.days - s.outsideDays) : s.days;
    var rideCost = s.rides * TRANSIT.baseFare;
    var totalRides = s.days * s.rides;

    var tmoney = {
      key: 'tmoney',
      name: 'T-money',
      optSub: 'Pay-as-you-go card · works nationwide',
      fixedLabel: 'T-money card ' + KRW(TRANSIT.tmoneyCard) + '<span class="sub">₩3,000–₩5,000 at convenience stores</span>',
      ridesCost: totalRides * TRANSIT.baseFare,
      ridesNote: totalRides + ' ride' + (totalRides === 1 ? '' : 's') + ' × ' + KRW(TRANSIT.baseFare),
      arrival: mode.fare,
      departure: mode.fare,
      departureCovered: false,
      total: TRANSIT.tmoneyCard + totalRides * TRANSIT.baseFare + mode.fare * 2
    };

    var wowpass = {
      key: 'wowpass',
      name: 'WOWPASS',
      optSub: 'Prepaid shopping card + T-money chip',
      fixedLabel: 'WOWPASS issue ' + KRW(TRANSIT.wowpassFee) + '<span class="sub">Separate T-money wallet for rides</span>',
      ridesCost: tmoney.ridesCost,
      ridesNote: tmoney.ridesNote,
      arrival: mode.fare,
      departure: mode.fare,
      departureCovered: false,
      total: TRANSIT.wowpassFee + totalRides * TRANSIT.baseFare + mode.fare * 2
    };

    var climates = [];
    if (seoulDays > 0) {
      TRANSIT.passes.forEach(function (p) {
        if (p.days > s.days) return;

        var coveredDays = Math.min(p.days, seoulDays);
        var uncoveredDays = s.days - coveredDays;
        var cardFee = s.android ? 0 : TRANSIT.climateCard;
        var passCost = p.price + cardFee;
        // With a valid pass you may board in Seoul and exit at Incheon Airport T1/T2 — AREX all-stop only.
        var departureCovered = (p.days >= seoulDays) && (s.airportKey === 'arex_allstop');
        var departure = departureCovered ? 0 : mode.fare;
        var ridesCost = uncoveredDays * rideCost;

        climates.push({
          key: 'climate-' + p.days,
          name: 'Climate Card ' + p.days + '-Day Pass',
          optSub: 'Unlimited Seoul subway & Seoul-licensed bus',
          passDays: p.days,
          passPrice: p.price,
          cardFee: cardFee,
          coveredDays: coveredDays,
          uncoveredDays: uncoveredDays,
          fixedLabel: 'Pass ' + KRW(p.price) + ' + card ' + (s.android ? '₩0 (mobile)' : KRW(TRANSIT.climateCard)) + ' + T-money card ' + KRW(TRANSIT.tmoneyCard),
          ridesCost: ridesCost,
          ridesNote: uncoveredDays > 0
            ? uncoveredDays + ' day' + (uncoveredDays === 1 ? '' : 's') + ' × ' + s.rides + ' ride' + (s.rides === 1 ? '' : 's') + ' on T-money'
            : 'Unlimited Seoul rides (' + coveredDays + ' day' + (coveredDays === 1 ? '' : 's') + ')',
          arrival: mode.fare,
          departure: departure,
          departureCovered: departureCovered,
          total: passCost + TRANSIT.tmoneyCard + ridesCost + mode.fare + departure,
          breakEvenTrips: Math.ceil(passCost / TRANSIT.baseFare)
        });
      });
    }

    var all = [tmoney].concat(climates, [wowpass]);
    var best = tmoney;
    climates.forEach(function (c) { if (c.total < best.total) best = c; });

    return {
      state: s,
      mode: mode,
      seoulDays: seoulDays,
      rideCost: rideCost,
      tmoney: tmoney,
      wowpass: wowpass,
      climates: climates,
      all: all,
      best: best
    };
  }

  function recHtml(badge, title, totalHtml, sub, chip, bullets) {
    var h = '<div class="rec">';
    h += '<span class="rec-badge">' + badge + '</span>';
    h += '<h3 class="rec-title">' + title + '</h3>';
    h += '<div class="rec-total">' + totalHtml + '</div>';
    h += '<p class="rec-sub">' + sub + '</p>';
    if (chip) h += '<div class="rec-savings">' + chip + '</div>';
    h += '<ul>' + bullets.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul>';
    h += '</div>';
    return h;
  }

  function transitRecHtml(r) {
    var s = r.state;
    var mode = r.mode;
    var best = r.best;
    var dayWord = s.days === 1 ? 'day' : 'days';
    var rideWord = s.rides === 1 ? 'ride' : 'rides';

    if (best.key === 'tmoney') {
      var bullets = [];
      bullets.push('T-money works on subways, buses, taxis and convenience stores nationwide — the safe, flexible pick for this trip.');

      if (r.climates.length) {
        var closest = r.climates.reduce(function (a, b) { return b.total < a.total ? b : a; });
        var diff = closest.total - r.tmoney.total;
        var plannedTrips = Math.min(closest.passDays, r.seoulDays) * s.rides;
        bullets.push('The cheapest Climate Card option (' + closest.passDays + '-day pass + T-money) would cost ' + KRW(closest.total) + ' — ' + KRW(diff) + ' more than T-money. A ' + closest.passDays + '-day pass needs ' + closest.breakEvenTrips + ' trips to break even; you plan about ' + plannedTrips + ' Seoul ride' + (plannedTrips === 1 ? '' : 's') + '.');
        if (r.seoulDays > 0) {
          var perDay = Math.ceil(closest.breakEvenTrips / Math.min(closest.passDays, r.seoulDays));
          bullets.push('If your plans change and you ride ' + perDay + '+ times a day in Seoul, run this finder again — the ' + closest.passDays + '-day Climate Card would take over.');
        }
      } else {
        bullets.push('You are spending all ' + s.days + ' ' + dayWord + ' outside Seoul. The Climate Card only covers Seoul-area subway stops and Seoul-licensed buses, so T-money is the right card.');
      }

      bullets.push('Airport transfer (' + mode.label + '): ' + KRW(mode.fare) + ' each way — ' + mode.note + '.');
      bullets.push('Top up with won cash; leftover balance up to ₩20,000 is refundable at convenience stores for a ₩500 fee.');
      bullets.push('Carrying foreign cash for shopping? WOWPASS is a prepaid shopping card with a T-money chip (same ride prices as T-money) — pick it for cardless shopping, not to save on transit.');

      return recHtml(
        'Best value',
        'T-money',
        KRW(r.tmoney.total),
        'Estimated total for ' + s.days + ' ' + dayWord + ' · ' + s.rides + ' ' + rideWord + '/day',
        'WOWPASS would cost ' + KRW(r.wowpass.total) + ' — ' + KRW(r.wowpass.total - r.tmoney.total) + ' more (same fares + ₩6,000 issuance)',
        bullets
      );
    }

    var b = best;
    var savings = r.tmoney.total - b.total;
    var pct = r.tmoney.total > 0 ? Math.round(savings / r.tmoney.total * 100) : 0;
    var cBullets = [];
    var coveredTrips = b.coveredDays * s.rides;

    cBullets.push('Unlimited Seoul subway and Seoul-licensed bus rides for ' + b.coveredDays + ' ' + (b.coveredDays === 1 ? 'day' : 'days') + ' (you plan about ' + coveredTrips + ' ' + (coveredTrips === 1 ? 'ride' : 'rides') + '). The pass with its card pays for itself at ' + b.breakEvenTrips + ' trips.');

    if (s.airportKey === 'arex_allstop') {
      cBullets.push('Airport arrival is not covered — you cannot board at Incheon Airport with a Climate Card. Pay ' + KRW(mode.fare) + ' with T-money for the AREX all-stop train into Seoul.');
    } else {
      cBullets.push('Airport arrival is not covered — you cannot board at Incheon Airport with a Climate Card. Pay ' + KRW(mode.fare) + ' for your ' + mode.label.toLowerCase() + ' into Seoul.');
    }

    if (b.departureCovered) {
      cBullets.push('Departure is covered: the pass is still valid on your last day — board an AREX all-stop train at Seoul Station and tap out at Incheon Airport T1/T2.');
    } else if (s.airportKey === 'arex_allstop') {
      cBullets.push('Departure is not covered because the pass ends before your last day — budget ' + KRW(mode.fare) + ' for the AREX all-stop train back to Incheon Airport.');
    } else {
      cBullets.push('Departure is not covered: the Climate Card reaches Incheon Airport only on AREX all-stop trains — budget ' + KRW(mode.fare) + ' for your ' + mode.label.toLowerCase() + ' back to the airport.');
    }

    if (b.uncoveredDays > 0) {
      if (s.outside && s.outsideDays > 0) {
        cBullets.push('Your ' + s.outsideDays + ' outside-Seoul ' + (s.outsideDays === 1 ? 'day is' : 'days are') + ' not covered — the pass is valid only inside Seoul. Keep about ' + KRW(b.uncoveredDays * r.rideCost) + ' on T-money for those rides (T-money works nationwide).');
      } else {
        cBullets.push(b.uncoveredDays + ' ' + (b.uncoveredDays === 1 ? 'day falls' : 'days fall') + ' after the pass expires — keep about ' + KRW(b.uncoveredDays * r.rideCost) + ' on T-money.');
      }
    }

    if (s.android) {
      cBullets.push('Android mobile Climate Card selected: no ₩3,000 plastic fee. Charge the mobile card on your phone once you are in Seoul.');
    } else {
      cBullets.push('Includes the ₩3,000 physical Climate Card (not refundable; iPhone users need the physical card). Buy it at a Seoul Metro Line 1–8 station vending machine — overseas cards work.');
    }

    cBullets.push('Charge it on your first riding morning: the pass runs from first train (04:00) to last train the next morning, so topping up early starts the clock early.');

    return recHtml(
      'Best value',
      'Climate Card ' + b.passDays + '-Day Pass + T-money',
      KRW(b.total),
      'Estimated total for ' + s.days + ' ' + dayWord + ' · ' + s.rides + ' ' + rideWord + '/day',
      'Saves ' + KRW(savings) + ' (' + pct + '%) vs. T-money only',
      cBullets
    );
  }

  function transitTableHtml(r) {
    var bestTotal = r.best.total;
    var rows = r.all.map(function (o) {
      var isBest = o.key === r.best.key;
      var diff = o.total - bestTotal;

      var ridesHtml = (o.ridesCost ? KRW(o.ridesCost) : '₩0') + '<span class="sub">' + o.ridesNote + '</span>';

      var airHtml;
      if ((o.key === 'tmoney' || o.key === 'wowpass')) {
        airHtml = KRW(o.arrival + o.departure) + '<span class="sub">' + KRW(o.arrival) + ' in + ' + KRW(o.departure) + ' out</span>';
      } else if (o.departureCovered) {
        airHtml = KRW(o.arrival) + '<span class="sub">' + KRW(o.arrival) + ' arrival · departure covered by pass</span>';
      } else {
        airHtml = KRW(o.arrival + o.departure) + '<span class="sub">' + KRW(o.arrival) + ' in + ' + KRW(o.departure) + ' out</span>';
      }

      var diffHtml = isBest
        ? '<span class="diff">Lowest total</span>'
        : '<span class="diff">+' + KRW(diff) + ' vs best</span>';

      return '<tr class="' + (isBest ? 'is-best' : '') + '">' +
        '<td><span class="opt-name">' + o.name + '</span><span class="opt-sub">' + o.optSub + '</span>' +
          (isBest ? '<span class="badge-best">Best value</span>' : '') + '</td>' +
        '<td>' + o.fixedLabel + '</td>' +
        '<td>' + ridesHtml + '</td>' +
        '<td>' + airHtml + '</td>' +
        '<td><span class="total">' + KRW(o.total) + '</span>' + diffHtml + '</td>' +
        '</tr>';
    }).join('');

    return '<div class="table-wrap"><table class="cmp">' +
      '<caption class="sr-only">Estimated total cost by transit card option</caption>' +
      '<thead><tr><th>Option</th><th>Cards &amp; passes</th><th>Seoul &amp; other rides</th><th>Airport transfer</th><th>Total</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>';
  }

  function transitDetailsHtml(r) {
    var s = r.state;
    var breakEvenRows = r.climates.map(function (c) {
      var trips = c.coveredDays * s.rides;
      return '<tr><td>' + c.passDays + '-day</td><td>' + KRW(c.passPrice + c.cardFee) + '</td><td>' + c.breakEvenTrips + ' trips</td><td>' + trips + '</td></tr>';
    }).join('');

    var h = '<details class="details-card"><summary>How this is calculated &amp; the 2026 fares used</summary><div class="details-body">';

    if (breakEvenRows) {
      h += '<h4>Climate Card break-even (with card fee)</h4>';
      h += '<table class="mini-table"><thead><tr><th>Pass</th><th>Total with card</th><th>Trips to break even</th><th>Your Seoul trips (approx.)</th></tr></thead><tbody>' + breakEvenRows + '</tbody></table>';
    }

    h += '<h4>Assumptions</h4><ul>';
    h += '<li><strong>Seoul subway/bus adult base fare:</strong> ₩1,550 per boarding (first 10 km; +₩100 per extra 5 km). With T-money, a bus–subway transfer within 30 min (60 min between 21:00 and 07:00) counts as one trip, so real costs can be lower.</li>';
    h += '<li><strong>T-money card:</strong> ' + KRW(TRANSIT.tmoneyCard) + ' (₩3,000–₩5,000 at convenience stores; not refundable).</li>';
    h += '<li><strong>Climate Card short-term pass:</strong> 1 / 2 / 3 / 5 / 7 days = ₩5,000 / ₩8,000 / ₩10,000 / ₩15,000 / ₩20,000, plus a ₩3,000 physical card (not refundable; the Android mobile card skips the fee). The 30-day monthly pass ended October 1, 2026. Days are consecutive and start at top-up: first train (04:00) to last train the next morning.</li>';
    h += '<li><strong>Climate Card coverage:</strong> Seoul-area subway stations and Seoul-licensed city and village buses only. Excludes the Sinbundang Line, GTX, stations outside Seoul, express and airport buses, other cities\' buses, Ddareungi bikes, Hangang Bus and taxis. You may board at a Seoul station and exit at Incheon Airport T1/T2, but you cannot board at Incheon Airport.</li>';
    h += '<li><strong>WOWPASS:</strong> ' + KRW(TRANSIT.wowpassFee) + ' issuance fee; rides cost ₩1,550 each from a separate T-money wallet loaded with won cash. It is a prepaid shopping card, not a transit discount pass.</li>';
    h += '<li><strong>Airport transfer (one arrival + one departure):</strong> AREX all-stop ₩4,750 from T1 (₩5,350 from T2); AREX Express ₩13,000 (own ticket); airport limousine ₩17,000–18,000; late-night buses ₩17,000–18,000.</li>';
    h += '<li><strong>Outside-Seoul days</strong> use T-money at the same ₩1,550 base-fare estimate; regional fares differ slightly. <strong>Pass scheduling:</strong> we assume you charge a Climate Card on your first Seoul morning and place outside-Seoul day trips before or after the pass window. Departure to Incheon Airport is covered only if the pass is still valid on your last day and you take the AREX all-stop train.</li>';
    h += '<li>Fares, rules and fees checked December 2026 against Seoul Metropolitan Government, AREX, Incheon Airport, T-money and WOWPASS information (see Korea Unpacked Post #03). Prices change — confirm before buying.</li>';
    h += '</ul></div></details>';

    return h;
  }

  function renderTransit() {
    if (!transitEls.results) return;
    var s = getTransitState();

    // Keep the outside-days control in range and show/hide it.
    transitEls.outsideDays.max = String(s.days);
    if (parseInt(transitEls.outsideDays.value, 10) > s.days) transitEls.outsideDays.value = s.days;
    if (transitEls.outsideDays.value === '' || parseInt(transitEls.outsideDays.value, 10) < 1) transitEls.outsideDays.value = 1;
    transitEls.outsideWrap.hidden = !s.outside;

    var r = computeTransit(s);
    transitEls.results.innerHTML = transitRecHtml(r) + transitTableHtml(r) + transitDetailsHtml(r);
  }

  function initTransit() {
    transitEls.days = document.getElementById('trDays');
    transitEls.rides = document.getElementById('trRides');
    transitEls.outsideDays = document.getElementById('trOutsideDays');
    transitEls.outsideWrap = document.getElementById('trOutsideDaysWrap');
    transitEls.android = document.getElementById('trAndroid');
    transitEls.results = document.getElementById('transitResults');
    if (!transitEls.results || !transitEls.days) return;

    document.querySelectorAll('.step-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var input = document.getElementById(btn.getAttribute('data-step'));
        if (!input) return;
        var isDays = input === transitEls.days;
        var max = isDays ? 30 : (input === transitEls.outsideDays ? clampInt(transitEls.days.value, 1, 30, 5) : 20);
        var min = parseInt(input.min, 10) || 0;
        var v = clampInt(input.value, min, max, min);
        v += parseInt(btn.getAttribute('data-delta'), 10);
        if (v < min) v = min;
        if (v > max) v = max;
        input.value = v;
        renderTransit();
      });
    });

    [transitEls.days, transitEls.rides, transitEls.outsideDays].forEach(function (input) {
      input.addEventListener('input', renderTransit);
      input.addEventListener('change', function () {
        input.value = clampInt(input.value, parseInt(input.min, 10) || 0, parseInt(input.max, 10) || 30, 1);
        renderTransit();
      });
    });

    document.querySelectorAll('input[name="trAirport"], input[name="trOutside"]').forEach(function (radio) {
      radio.addEventListener('change', renderTransit);
    });
    transitEls.android.addEventListener('change', renderTransit);

    renderTransit();
  }

  /* ------------------------------------------------------------------------
     3) Korea Tax Refund & Currency Converter
     Refund table: Global Tax Free published table (Aug–Oct 2026), per receipt,
     tax-included KRW. Minimum ₩15,000. ₩6,000,000+ = 90% of VAT, floored to ₩100.
     Built-in FX reference rates: exchangerate-api.com, 18 Dec 2026 00:02 UTC.
     ------------------------------------------------------------------------ */

  var TAX_BANDS = [
    [15000, 1000], [30000, 2000], [50000, 3000], [75000, 5000], [100000, 7000],
    [125000, 8000], [150000, 9000], [175000, 10000], [200000, 12000], [225000, 13000],
    [250000, 15000], [275000, 17000], [300000, 19000], [325000, 21000], [350000, 23000],
    [375000, 25000], [400000, 27000], [425000, 28000], [450000, 30000], [475000, 32000],
    [500000, 35000], [550000, 37000], [600000, 41000], [650000, 45000], [700000, 50000],
    [750000, 53000], [800000, 57000], [850000, 60000], [900000, 65000], [950000, 68000],
    [1000000, 75000], [1100000, 80000], [1200000, 90000], [1300000, 95000], [1400000, 105000],
    [1500000, 110000], [1600000, 115000], [1700000, 127000], [1800000, 135000], [1900000, 140000],
    [2000000, 150000], [2100000, 155000], [2200000, 160000], [2300000, 170000], [2400000, 177000],
    [2500000, 185000], [2600000, 190000], [2700000, 200000], [2800000, 210000], [2900000, 215000],
    [3000000, 225000], [3100000, 230000], [3200000, 235000], [3300000, 240000], [3400000, 250000],
    [3500000, 260000], [3600000, 270000], [3700000, 280000], [3800000, 285000], [3900000, 290000],
    [4000000, 300000], [4100000, 310000], [4200000, 315000], [4300000, 320000], [4400000, 333000],
    [4500000, 340000], [4600000, 350000], [4700000, 360000], [4800000, 370000], [4900000, 380000],
    [5000000, 390000], [5100000, 400000], [5200000, 410000], [5300000, 420000], [5400000, 430000],
    [5500000, 440000], [5600000, 450000], [5700000, 460000], [5800000, 470000], [5900000, 480000]
  ];

  var TAX_MINIMUM = 15000;
  var TAX_BIG = 6000000;

  // rate = KRW per 1 unit of the currency. Checked 18 Dec 2026 (exchangerate-api.com).
  var FX_DEFAULT = {
    USD: { rate: 1342.28, symbol: '$', name: 'US Dollar' },
    EUR: { rate: 1440.92, symbol: '€', name: 'Euro' },
    JPY: { rate: 8.32, symbol: '¥', name: 'Japanese Yen', zero: true },
    GBP: { rate: 1718.21, symbol: '£', name: 'British Pound' },
    CNY: { rate: 201.57, symbol: 'CN¥', name: 'Chinese Yuan' },
    TWD: { rate: 40.55, symbol: 'NT$', name: 'New Taiwan Dollar' },
    HKD: { rate: 171.59, symbol: 'HK$', name: 'Hong Kong Dollar' },
    SGD: { rate: 1031.99, symbol: 'S$', name: 'Singapore Dollar' },
    AUD: { rate: 864.30, symbol: 'A$', name: 'Australian Dollar' },
    CAD: { rate: 930.23, symbol: 'C$', name: 'Canadian Dollar' },
    CHF: { rate: 1547.99, symbol: 'CHF ', name: 'Swiss Franc' },
    THB: { rate: 39.45, symbol: '฿', name: 'Thai Baht' },
    INR: { rate: 14.53, symbol: '₹', name: 'Indian Rupee' }
  };
  var FX_ORDER = ['USD', 'EUR', 'JPY', 'GBP', 'CNY', 'TWD', 'HKD', 'SGD', 'AUD', 'CAD', 'CHF', 'THB', 'INR'];
  var FX_STORAGE_KEY = 'ku_fx_rates_v1';
  var FX_BUILTIN_DATE = 'Dec 18, 2026';

  var taxEls = {};
  var currentRates = {};

  function loadRates() {
    var rates = {};
    FX_ORDER.forEach(function (code) { rates[code] = FX_DEFAULT[code].rate; });
    var saved = storageGet(FX_STORAGE_KEY);
    if (saved) {
      try {
        var parsed = JSON.parse(saved);
        FX_ORDER.forEach(function (code) {
          var v = Number(parsed[code]);
          if (isFinite(v) && v > 0) rates[code] = v;
        });
      } catch (e) { /* ignore corrupt value */ }
    }
    return rates;
  }

  function saveRates() {
    storageSet(FX_STORAGE_KEY, JSON.stringify(currentRates));
  }

  function ratesAreCustom() {
    for (var i = 0; i < FX_ORDER.length; i++) {
      var code = FX_ORDER[i];
      if (Math.abs(currentRates[code] - FX_DEFAULT[code].rate) > 0.005) return true;
    }
    return false;
  }

  function fmtFx(amountKRW, code) {
    var meta = FX_DEFAULT[code];
    var rate = currentRates[code] || meta.rate;
    var v = (Number(amountKRW) || 0) / rate;
    if (meta.zero) return meta.symbol + Math.round(v).toLocaleString('en-US');
    return meta.symbol + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function refundAtBig() {
    return Math.floor((TAX_BIG / 11) * 0.9 / 100) * 100;
  }

  function refundFor(amount) {
    if (!amount || amount < TAX_MINIMUM) {
      return { eligible: false, refund: 0, vat: (Number(amount) || 0) / 11, bandIndex: -1, nextStart: TAX_MINIMUM, nextRefund: TAX_BANDS[0][1] };
    }
    var vat = amount / 11;
    if (amount >= TAX_BIG) {
      return {
        eligible: true,
        refund: Math.floor(vat * 0.9 / 100) * 100,
        vat: vat,
        bandIndex: -1,
        nextStart: null,
        nextRefund: null
      };
    }
    var idx = -1;
    for (var i = 0; i < TAX_BANDS.length; i++) {
      if (amount >= TAX_BANDS[i][0]) idx = i; else break;
    }
    var next = (idx + 1 < TAX_BANDS.length) ? TAX_BANDS[idx + 1] : [TAX_BIG, refundAtBig()];
    return {
      eligible: true,
      refund: TAX_BANDS[idx][1],
      vat: vat,
      bandIndex: idx,
      nextStart: next[0],
      nextRefund: next[1]
    };
  }

  function parseAmount(value) {
    var digits = String(value == null ? '' : value).replace(/[^0-9]/g, '');
    if (!digits) return 0;
    var n = parseInt(digits, 10);
    if (!isFinite(n)) return 0;
    return Math.min(n, 999999999);
  }

  function fxGridHtml(amount, refund, primary) {
    var items = FX_ORDER.map(function (code) {
      var meta = FX_DEFAULT[code];
      return '<div class="fx-item' + (code === primary ? ' is-primary' : '') + '">' +
        '<div class="fx-code"><span>' + code + '</span><em>' + meta.name + '</em></div>' +
        '<div class="fx-amount">' + fmtFx(amount, code) + '</div>' +
        '<div class="fx-refund">Refund <strong>' + fmtFx(refund, code) + '</strong></div>' +
        '</div>';
    }).join('');
    return '<div><p class="grid-caption">Purchase &amp; refund in other currencies</p><div class="fx-grid">' + items + '</div></div>';
  }

  function renderTax() {
    if (!taxEls.results) return;
    var amount = parseAmount(taxEls.amount.value);
    var primary = taxEls.currency.value || 'USD';
    var res = refundFor(amount);
    var html = '';

    if (amount === 0) {
      html += '<div class="rec"><span class="rec-badge">Korea tax refund</span>' +
        '<h3 class="rec-title">Enter a receipt total</h3>' +
        '<div class="rec-total">₩0</div>' +
        '<p class="rec-sub">Type the KRW amount you paid (tax included) to see the expected tax refund and the value in your currency.</p>' +
        '<ul><li>Refunds start at ₩15,000 per receipt, at a store with a “Tax Free” or “Tax Refund” sign.</li>' +
        '<li>The refund is a fixed amount per receipt tier — about 6–8% of what you pay.</li></ul></div>';
      html += fxGridHtml(0, 0, primary);
      taxEls.results.innerHTML = html;
      return;
    }

    if (!res.eligible) {
      var need = TAX_MINIMUM - amount;
      html += '<div class="rec rec-refund"><span class="rec-badge">Below the minimum</span>' +
        '<h3 class="rec-title">No tax refund at ' + KRW(amount) + '</h3>' +
        '<div class="rec-total">₩0</div>' +
        '<p class="rec-sub">Korea tax refunds start at ₩15,000 per receipt (one store, same day). Spend ' + KRW(need) + ' more on this receipt to claim.</p>' +
        '<div class="rec-savings">' + KRW(amount) + ' ≈ ' + fmtFx(amount, primary) + ' in ' + primary + '</div>' +
        '<ul><li>At ₩15,000 the refund is ₩1,000 (6.7%).</li>' +
        '<li>Buy a store\'s items in one transaction — refunds are set per receipt, and separate receipts are never added together.</li></ul></div>';
      html += fxGridHtml(amount, 0, primary);
      taxEls.results.innerHTML = html;
      return;
    }

    var ratePct = res.refund / amount * 100;
    var fee = Math.max(0, res.vat - res.refund);
    var bullets = [];

    if (res.bandIndex >= 0) {
      var add = res.nextStart - amount;
      var gain = res.nextRefund - res.refund;
      if (add > 0 && gain > 0) {
        bullets.push('Tier tip: spend ' + KRW(add) + ' more on this receipt (' + KRW(res.nextStart) + ' total) and the refund rises to ' + KRW(res.nextRefund) + ' (+' + KRW(gain) + ').');
      }
    } else {
      bullets.push('Receipts of ₩6,000,000 or more get 90% of the VAT (rounded down to ₩100) — the fixed tier table no longer applies.');
    }
    bullets.push('Refunds are set per receipt at one store — pay for the store\'s items together so you land in a higher tier.');
    bullets.push('The VAT inside a Korean price is the price ÷ 11 (' + KRW(res.vat) + ' here), not 10%. Operators keep a fee of roughly 15–34% of it, so about 6–8% of the price comes back.');
    bullets.push('Estimate uses Global Tax Free\'s published rate table (2026). Global Blue, CubeRefund, NICE and other operators can differ by a few hundred to a couple of thousand won.');

    html += '<div class="rec rec-refund"><span class="rec-badge">Estimated tax refund</span>' +
      '<h3 class="rec-title">Refund on ' + KRW(amount) + '</h3>' +
      '<div class="rec-total">' + KRW(res.refund) + '<small>≈ ' + fmtFx(res.refund, primary) + ' ' + primary + '</small></div>' +
      '<p class="rec-sub">' + ratePct.toFixed(1) + '% of the price · VAT inside ' + KRW(res.vat) + ' · operator fee ' + KRW(fee) + '</p>' +
      '<div class="rec-savings">' + KRW(amount) + ' ≈ ' + fmtFx(amount, primary) + ' in ' + primary + '</div>' +
      '<ul>' + bullets.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul></div>';

    html += fxGridHtml(amount, res.refund, primary);
    taxEls.results.innerHTML = html;
  }

  function updateRatesStatus() {
    if (!taxEls.ratesStatus) return;
    if (ratesAreCustom()) {
      taxEls.ratesStatus.textContent = 'Custom rates · saved on this device';
      taxEls.ratesStatus.classList.add('is-custom');
    } else {
      taxEls.ratesStatus.textContent = 'Built-in rates · ' + FX_BUILTIN_DATE;
      taxEls.ratesStatus.classList.remove('is-custom');
    }
  }

  function buildRatesEditor() {
    if (!taxEls.ratesGrid) return;
    taxEls.ratesGrid.innerHTML = FX_ORDER.map(function (code) {
      return '<div class="rate-row">' +
        '<label for="rate-' + code + '">' + code + '</label>' +
        '<input id="rate-' + code + '" data-code="' + code + '" type="number" step="0.01" min="0.0001" inputmode="decimal" value="' + currentRates[code] + '">' +
        '<span class="unit">KRW</span></div>';
    }).join('');

    taxEls.ratesGrid.querySelectorAll('input').forEach(function (input) {
      input.addEventListener('input', function () {
        var code = input.getAttribute('data-code');
        var v = parseFloat(input.value);
        if (!isFinite(v) || v <= 0) return;
        currentRates[code] = v;
        saveRates();
        updateRatesStatus();
        renderTax();
      });
    });
    updateRatesStatus();
  }

  function syncRatesEditor() {
    if (!taxEls.ratesGrid) return;
    taxEls.ratesGrid.querySelectorAll('input').forEach(function (input) {
      input.value = currentRates[input.getAttribute('data-code')];
    });
    updateRatesStatus();
  }

  function initTax() {
    taxEls.amount = document.getElementById('taxAmount');
    taxEls.currency = document.getElementById('taxDisplayCurrency');
    taxEls.results = document.getElementById('taxResults');
    taxEls.ratesGrid = document.getElementById('ratesGrid');
    taxEls.ratesStatus = document.getElementById('ratesStatus');
    taxEls.ratesReset = document.getElementById('ratesReset');
    if (!taxEls.results || !taxEls.amount) return;

    currentRates = loadRates();

    // Display-currency options
    taxEls.currency.innerHTML = FX_ORDER.map(function (code) {
      return '<option value="' + code + '">' + code + ' — ' + FX_DEFAULT[code].name + '</option>';
    }).join('');
    taxEls.currency.value = 'USD';

    buildRatesEditor();

    taxEls.amount.addEventListener('input', renderTax);
    taxEls.amount.addEventListener('blur', function () {
      var a = parseAmount(taxEls.amount.value);
      taxEls.amount.value = a ? a.toLocaleString('en-US') : '';
      renderTax();
    });

    taxEls.currency.addEventListener('change', renderTax);

    document.querySelectorAll('.chip[data-amount]').forEach(function (chip) {
      chip.addEventListener('click', function () {
        var a = parseInt(chip.getAttribute('data-amount'), 10) || 0;
        taxEls.amount.value = a.toLocaleString('en-US');
        renderTax();
      });
    });

    if (taxEls.ratesReset) {
      taxEls.ratesReset.addEventListener('click', function () {
        currentRates = {};
        FX_ORDER.forEach(function (code) { currentRates[code] = FX_DEFAULT[code].rate; });
        storageRemove(FX_STORAGE_KEY);
        syncRatesEditor();
        renderTax();
      });
    }

    renderTax();
  }

  /* ------------------------------------------------------------------------
     4) Korean Restaurant Order & Allergy Card Generator
     ------------------------------------------------------------------------ */

  var ORDER_OPTIONS = [
    {
      id: 'optMild', group: 'spice',
      ko: '덜 맵게 해주세요.',
      en: 'Less spicy, please.',
      koNote: '고추장과 고춧가루를 조금만 넣어주세요.',
      enNote: 'Please use only a little gochujang and chili powder.'
    },
    {
      id: 'optNoSpicy', group: 'spice',
      ko: '전혀 맵지 않게 해주세요.',
      en: 'Not spicy at all, please.',
      koNote: '고추, 고춧가루, 고추장, 매운 양념을 모두 빼주세요.',
      enNote: 'No chili, chili powder, gochujang or spicy sauce at all.'
    },
    {
      id: 'optNoMeat',
      ko: '저는 채식해요. 고기를 빼주세요.',
      en: 'I\'m vegetarian. Please leave out the meat.',
      koNote: '소고기, 돼지고기, 닭고기와 고기 육수도 넣지 마세요.',
      enNote: 'No beef, pork or chicken — and no meat-based broth either.'
    },
    {
      id: 'optNoPork',
      ko: '돼지고기를 빼주세요.',
      en: 'No pork, please.',
      koNote: '삼겹살, 햄, 베이컨, 소시지와 돼지고기 육수도 넣지 마세요.',
      enNote: 'No pork belly, ham, bacon or sausage — and no pork-based broth.'
    },
    {
      id: 'optSeafood', allergy: true,
      ko: '해산물과 갑각류 알레르기가 있습니다. 절대 넣지 마세요.',
      en: 'I have a seafood and shellfish allergy. Please do not add any.',
      koNote: '새우, 게, 조개, 굴, 오징어와 멸치·해물 육수도 빼주시고, 조리할 때도 섞이지 않게 해주세요.',
      enNote: 'No shrimp, crab, clams, oysters, squid or anchovy/fish broth — and please avoid cross-contamination.'
    },
    {
      id: 'optNuts', allergy: true,
      ko: '땅콩과 견과류 알레르기가 있습니다. 절대 넣지 마세요.',
      en: 'I have a peanut and nut allergy. Please do not add any.',
      koNote: '땅콩, 호두, 아몬드, 캐슈넛과 땅콩기름·견과류 기름도 넣지 마시고, 조리할 때도 섞이지 않게 해주세요.',
      enNote: 'No peanuts, walnuts, almonds, cashews or peanut/nut oils — and please avoid cross-contamination.'
    },
    {
      id: 'optDairy',
      ko: '유제품을 빼주세요.',
      en: 'No dairy, please.',
      koNote: '우유, 치즈, 버터, 생크림을 모두 빼주세요.',
      enNote: 'Please leave out all milk, cheese, butter and cream.'
    },
    {
      id: 'optCilantro',
      ko: '고수를 빼주세요.',
      en: 'No cilantro (coriander), please.',
      koNote: '',
      enNote: ''
    },
    {
      id: 'optEgg',
      ko: '계란을 빼주세요.',
      en: 'No egg, please.',
      koNote: '달걀, 계란말이, 계란 지단도 넣지 마세요.',
      enNote: 'No egg, rolled omelette (gyeran-mari) or egg garnish.'
    }
  ];

  var orderEls = {};
  var currentCopyText = '';

  function getSelectedOrderOptions() {
    return ORDER_OPTIONS.filter(function (o) {
      var el = document.getElementById(o.id);
      return !!(el && el.checked);
    });
  }

  function buildCardInnerHtml(lines) {
    var bodyHtml = lines.map(function (o) {
      return '<div class="card-line' + (o.allergy ? ' is-allergy' : '') + '">' +
        '<span class="line-ko" lang="ko">' + o.ko + '</span>' +
        '<span class="line-en" lang="en">' + escapeHtml(o.en) + '</span>' +
        (o.koNote ? '<span class="line-note-ko" lang="ko">' + o.koNote + '</span>' +
                    '<span class="line-note-en" lang="en">' + escapeHtml(o.enNote) + '</span>' : '') +
        '</div>';
    }).join('');

    var foot = '<div class="order-foot">' +
      '<span class="line-ko" lang="ko">확인해 주셔서 감사합니다!</span>' +
      '<span class="line-en" lang="en">Thank you for checking!</span>' +
      '</div>';

    return '<div class="card-brand">Korea Unpacked · 한국어 주문 카드</div>' + bodyHtml + foot;
  }

  function enforceSpiceExclusivity(changed) {
    // "Less spicy" and "Not spicy at all" contradict each other: keep only the latest choice.
    if (!changed) return;
    if (changed.id === 'optMild' && changed.checked) {
      var ns = document.getElementById('optNoSpicy');
      if (ns) ns.checked = false;
    }
    if (changed.id === 'optNoSpicy' && changed.checked) {
      var mild = document.getElementById('optMild');
      if (mild) mild.checked = false;
    }
  }

  function renderOrderCard() {
    if (!orderEls.preview || !orderEls.overlayBody) return;
    var selected = getSelectedOrderOptions();
    var lines = selected.length ? selected : [{
      ko: '주문 부탁드립니다.',
      en: 'I\'d like to order, please.',
      koNote: '',
      enNote: ''
    }];

    var inner = buildCardInnerHtml(lines);
    orderEls.preview.innerHTML = inner;
    orderEls.preview.classList.toggle('has-allergy', selected.some(function (o) { return o.allergy; }));
    orderEls.overlayBody.innerHTML = inner + '<p class="overlay-hint">Tap “Close card” or press Esc to go back. Tip: turn your screen brightness up before showing it.</p>';

    currentCopyText = lines.map(function (o) {
      return o.ko + (o.koNote ? ' ' + o.koNote : '') + '\n(' + o.en + (o.enNote ? ' ' + o.enNote : '') + ')';
    }).join('\n\n') + '\n\n확인해 주셔서 감사합니다! (Thank you for checking!)';
  }

  function openOverlay() {
    if (!orderEls.overlay) return;
    orderEls.overlay.hidden = false;
    document.body.classList.add('is-overlay-open');
    if (orderEls.closeBtn) orderEls.closeBtn.focus();
  }

  function closeOverlay() {
    if (!orderEls.overlay) return;
    orderEls.overlay.hidden = true;
    document.body.classList.remove('is-overlay-open');
  }

  function copyCardText() {
    var done = function () {
      if (!orderEls.copyBtn) return;
      var original = orderEls.copyBtn.getAttribute('data-label') || orderEls.copyBtn.textContent;
      orderEls.copyBtn.setAttribute('data-label', original);
      orderEls.copyBtn.textContent = 'Copied ✓';
      setTimeout(function () { orderEls.copyBtn.textContent = original; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(currentCopyText).then(done, function () { fallbackCopy(); });
    } else {
      fallbackCopy();
    }
    function fallbackCopy() {
      try {
        var ta = document.createElement('textarea');
        ta.value = currentCopyText;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        done();
      } catch (e) { /* ignore */ }
    }
  }

  function initOrder() {
    ORDER_OPTIONS.forEach(function (o) {
      var el = document.getElementById(o.id);
      if (!el) return;
      el.addEventListener('change', function () {
        enforceSpiceExclusivity(el);
        renderOrderCard();
      });
    });

    orderEls.preview = document.getElementById('orderPreview');
    orderEls.overlay = document.getElementById('cardOverlay');
    orderEls.overlayBody = document.getElementById('cardOverlayBody');
    orderEls.closeBtn = document.getElementById('cardOverlayClose');
    orderEls.openBtn = document.getElementById('openCardOverlay');
    orderEls.printBtn = document.getElementById('printCard');
    orderEls.copyBtn = document.getElementById('copyCardText');
    if (!orderEls.preview) return;

    if (orderEls.openBtn) orderEls.openBtn.addEventListener('click', openOverlay);
    if (orderEls.closeBtn) orderEls.closeBtn.addEventListener('click', closeOverlay);
    if (orderEls.overlay) {
      orderEls.overlay.addEventListener('click', function (e) {
        if (e.target === orderEls.overlay) closeOverlay();
      });
    }
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && orderEls.overlay && !orderEls.overlay.hidden) closeOverlay();
    });
    if (orderEls.printBtn) {
      orderEls.printBtn.addEventListener('click', function () {
        openOverlay();
        setTimeout(function () { window.print(); }, 80);
      });
    }
    if (orderEls.copyBtn) orderEls.copyBtn.addEventListener('click', copyCardText);

    renderOrderCard();
  }

  /* ------------------------------------------------------------------------
     Boot
     ------------------------------------------------------------------------ */

  function init() {
    initTabs();
    initTransit();
    initTax();
    initOrder();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
