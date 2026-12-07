(function () {
  var T = window.TRIP;
  var KEY = "grok-own-trip";
  var WD = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  var VIEWS = [["now", "עכשיו"], ["route", "מסלול"], ["days", "ימים"], ["stay", "לינה"], ["money", "כסף"], ["tasks", "משימות"]];
  var GLYPH = {
    now: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.2M12 19v2.2M2.8 12h2.2M19 12h2.2M5.2 5.2l1.6 1.6M17.2 17.2l1.6 1.6M18.8 5.2l-1.6 1.6M6.8 17.2L5.2 18.8"/></svg>',
    route: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 17c2.8-5 4.6-5 7.2-5s4.6 5 8.8 5"/><circle cx="4" cy="17" r="1.5"/><circle cx="20" cy="17" r="1.5"/></svg>',
    days: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M8 3.5V6M16 3.5V6"/></svg>',
    stay: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18V9.5M20 18V9.5M3.5 14.5h17M8 14.5v-2a2 2 0 0 1 2-2h1.2a2 2 0 0 1 2 2v2"/></svg>',
    money: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/></svg>',
    tasks: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M4 12h10M4 17h10"/><path d="M17 6.2l1.3 1.3L21 5M17 11.2l1.3 1.3L21 10M17 16.2l1.3 1.3L21 15"/></svg>'
  };
  /* Place centers from OpenStreetMap for the named stops. Not hotel pins. */
  var COORDS = {
    bkk1: [13.75249, 100.49351],
    cnx: [18.78828, 98.98588],
    pai: [19.35811, 98.44058],
    pty: [12.93953, 100.88352],
    nest: [13.68188, 100.74858],
    phuket: [7.89663, 98.29543],
    phiphi: [7.75224, 98.77668],
    aonang: [8.03109, 98.82188],
    bantai: [9.70376, 100.01924],
    tao: [10.09728, 99.82783],
    haadrin: [9.67667, 100.06808],
    samui: [9.52357, 100.05988],
    bkk2: [13.73384, 100.56507]
  };
  var LEG_MODE = {
    out: "flight", bkk1: "flight", cnx: "flight", pai: "road", pty: "flight", nest: "road",
    phuket: "flight", phiphi: "ferry", aonang: "ferry", bantai: "ferry", tao: "ferry",
    haadrin: "ferry", samui: "ferry", bkk2: "flight", home: "flight"
  };
  var MODE_WORD = {
    flight: ["טיסה", "נחית", "נוחת", "Air", "Nok", "FD", "SL", "USM"],
    ferry: ["מעבורת", "סירה", "Lomprayah", "Queen", "12Go", "12go", "Boonsiri"],
    road: ["מונית", "רכב", "Grab", "סונגתאו"]
  };
  var MODE_NAME = { flight: "טיסה", ferry: "מעבורת", road: "יבשה" };
  var AREA = { center: "מרכז", north: "צפון", andaman: "אנדמן", gulf: "המפרץ" };
  var TONE = { "#22d3ee": "#f0c36a", "#fbbf24": "#ff7a45", "#34d399": "#2fbfa8", "#60a5fa": "#1d6f86", "#fb7185": "#e85d4c" };
  function toneOf(s) { return (s && TONE[s.tone]) || (s && s.tone) || "#ff7a45"; }
  var ABOUT = {
    out: "תחילת הטיול, יציאה מהארץ.",
    bkk1: "בנגקוק. עיר גדולה, שכונות, אוכל רחוב ולילה.",
    cnx: "צ׳יאנג מאי. עיר בצפון, עם שווקים וטבע מסביב.",
    pai: "פאי. עיירה בצפון, בין הרים.",
    pty: "פטאיה. עיר חוף לחוף המפרץ.",
    nest: "לילה קצר ליד שדה התעופה, בין שני חלקי הטיול.",
    phuket: "פוקט. אי באנדמן.",
    phiphi: "פי פי. אי קטן מול קראבי ופוקט.",
    aonang: "אאו נאנג. חוף בקראבי.",
    bantai: "באן טאי. יישוב על קו פנגן.",
    tao: "קו טאו. אי במפרץ.",
    haadrin: "האד רין. החוף בדרום קו פנגן.",
    samui: "סמוי. אי במפרץ, סביב צ׳אוונג.",
    bkk2: "בנגקוק שוב, לקראת הטיסה הביתה.",
    home: "סיום הטיול, הטיסה הביתה."
  };
  var S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { S = {}; }
  S.hotels = S.hotels || {};
  S.tasks = S.tasks || {};
  S.catalogIds = S.catalogIds || {};
  S.view = S.view || "now";
  S.day = S.day || "";
  S.lodgeCat = S.lodgeCat || "all";

  var leafletState = "idle";
  var leafletQueue = [];
  var mapApi = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify({ hotels: S.hotels, tasks: S.tasks, day: S.day, catalogIds: S.catalogIds || {} })); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function num(n) { return '<span class="num">' + Number(n).toLocaleString("en-US") + "</span>"; }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function nice(iso) {
    var p = iso.split("-"), dt = new Date(+p[0], +p[1] - 1, +p[2]);
    return WD[dt.getDay()] + " " + (+p[2]) + "/" + (+p[1]);
  }
  function shortDate(iso) {
    return iso.slice(8).replace(/^0/, "") + "/" + iso.slice(5, 7);
  }
  function range(s) {
    return shortDate(s.from) + (s.to !== s.from ? "–" + shortDate(s.to) : "");
  }
  function rangeHtml(s) {
    return '<span class="num">' + esc(range(s)) + "</span>";
  }
  function stop(id) { return T.stops.filter(function (s) { return s.id === id; })[0]; }
  var CAT_NAME = { hotel: "מלונות", resort: "ריזורטים", apartment: "דירות/וילות", hostel: "הוסטלים/גסטהאוסים" };
  function catalogStop(id) {
    if (!window.LODGING) return null;
    return window.LODGING.stops.filter(function (s) { return s.stop_id === id; })[0] || null;
  }
  function catalogById(stopId, oid) {
    var st = catalogStop(stopId);
    if (!st || !oid) return null;
    return st.options.filter(function (o) { return o.id === oid; })[0] || null;
  }
  function catalogHotel(opt) {
    var price = opt.price;
    return {
      catalog: true,
      name: opt.name,
      tier: CAT_NAME[opt.category] || opt.category,
      thb: price ? price.total : null,
      per: price ? price.per_night : null,
      ils: null,
      url: opt.book_url,
      meta: opt.note_he || ""
    };
  }
  function hotel(id) {
    var s = stop(id), name = S.hotels[id];
    if (!s || !name) return null;
    var cid = S.catalogIds && S.catalogIds[id];
    if (cid) {
      var opt = catalogById(id, cid);
      if (opt) return catalogHotel(opt);
      if (!window.LODGING) return null;
    }
    if (!s.hotels) return null;
    return s.hotels.filter(function (h) { return h.name === name; })[0] || null;
  }
  function phase(date) {
    var t = today();
    if (date < t) return "done";
    if (date === t) return "today";
    if (date <= "2026-12-05" || date >= "2027-01-04") return "booked";
    return "draft";
  }
  function phaseName(p) { return { done: "עבר", today: "היום", booked: "סגור", draft: "טיוטה" }[p]; }
  function picks() { return T.stops.filter(function (s) { return s.hotels && hotel(s.id); }); }
  function needPick() { return T.stops.filter(function (s) { return s.hotels && !hotel(s.id); }); }
  function daysOf(id) { return T.days.filter(function (d) { return d.stop === id; }); }
  function stayLine(s) {
    var h = hotel(s.id);
    if (!h) return s.line;
    if (h.catalog) {
      if (h.thb != null) return h.name + " · " + h.thb.toLocaleString("en-US") + " THB · לא הוזמן";
      return h.name + " · מלא כרגע · לא הוזמן";
    }
    return h.name + " · " + h.ils.toLocaleString("en-US") + " ₪ · לא הוזמן";
  }
  function hasWord(text, words) {
    return words.some(function (w) { return text.indexOf(w) >= 0; });
  }
  function inboundText(s) {
    var d = T.days.filter(function (x) { return x.date === s.from; })[0];
    if (!d) return "";
    var gos = d.items.filter(function (it) { return it.k === "go"; });
    var keys = MODE_WORD[LEG_MODE[s.id]] || [];
    var named = gos.filter(function (it) { return it.text.indexOf(s.name) >= 0; });
    var pool = named.length ? named : gos;
    var i;
    for (i = 0; i < pool.length; i++) if (hasWord(pool[i].text, keys)) return pool[i].text;
    for (i = 0; i < gos.length; i++) if (hasWord(gos[i].text, keys)) return gos[i].text;
    return gos.length ? gos[gos.length - 1].text : "";
  }
  function focusStop() {
    if (S.focus && stop(S.focus)) return stop(S.focus);
    var d = T.days.filter(function (x) { return x.date === S.day; })[0] || T.days[0];
    S.focus = d.stop;
    return stop(d.stop);
  }
  function alignDay(s) {
    var days = daysOf(s.id);
    if (!days.some(function (d) { return d.date === S.day; })) S.day = days.length ? days[0].date : s.from;
  }

  function itemsOf(d) {
    return d.items.map(function (it) {
      if (!it.hotel) return it;
      var h = hotel(d.stop);
      if (!h) return { t: it.t, k: "stay", text: "מלון לא נבחר. הבחירה במסך לינה מעדכנת את היום הזה. עוד לא הוזמן." };
      if (h.catalog) {
        var bits = "צ׳ק־אין ב־" + h.name + " · " + h.tier;
        if (h.thb != null) bits += " · " + h.thb.toLocaleString("en-US") + " THB";
        if (h.per != null) bits += " · " + h.per.toLocaleString("en-US") + " THB ללילה";
        bits += ". עוד לא הוזמן. " + (h.meta || "");
        return { t: it.t, k: "stay", href: h.url, text: bits };
      }
      return { t: it.t, k: "stay", href: h.url, text: "צ׳ק־אין ב־" + h.name + " · " + h.tier + " · " + h.thb.toLocaleString("en-US") + " באט · " + h.ils.toLocaleString("en-US") + " ₪ לשניים לכל השהייה. עוד לא הוזמן. " + h.meta };
    });
  }

  function dayCard(d) {
    var s = stop(d.stop), p = phase(d.date);
    var lis = itemsOf(d).map(function (it) {
      var link = it.href ? ' <a href="' + esc(it.href) + '" target="_blank" rel="noopener">' + (it.href.indexOf("booking.com") >= 0 ? "בוקינג" : "קישור") + "</a>" : "";
      return '<li><span class="tm" style="--c:' + (toneOf(s) || "#fff") + '">' + esc(it.t) + "</span><p>" + esc(it.text) + link + "</p></li>";
    }).join("");
    var nye = d.date === "2026-12-31" ? '<div class="hotels" style="margin-top:10px">' + T.nye.map(function (n) {
      return '<div class="hcard" style="--c:#ff7a45"><span class="tier">לא הוחלט</span><b>' + esc(n.name) + '</b><span class="muted">' + esc(n.meta) + "</span>" + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">לעמוד</a>' : "") + "</div>";
    }).join("") + "</div>" : "";
    return '<section class="card" style="--c:' + toneOf(s) + '"><div class="dayhead"><div><p class="kicker" style="color:' + toneOf(s) + '">' + esc(s.name) + " · " + esc(s.who) + '</p><h2>' + esc(nice(d.date)) + '</h2></div><span class="tag ' + p + '">' + phaseName(p) + '</span></div><ul class="tl">' + lis + "</ul>" + nye + "</section>";
  }

  function viewNow() {
    var t = today(), d = T.days.filter(function (x) { return x.date === t; })[0] || T.days[0];
    var s = stop(d.stop);
    var open = needPick();
    var next = open[0];
    var pos = 0;
    T.days.forEach(function (x, n) { if (x.date <= t) pos = n + 1; });
    var pct = Math.round(pos / T.days.length * 100);
    return '<section class="card hero" style="--c:' + toneOf(s) + '"><p class="kicker" style="color:' + toneOf(s) + '">איפה אנחנו</p><h2>' + esc(nice(t)) + '</h2><p class="muted">עד 5/12 מה שסגור במסמך. מ־6/12 טיוטה לרון וטל, וכלום מזה לא הוזמן.</p><div class="meter" aria-hidden="true"><span style="width:' + pct + '%"></span></div><p class="muted">יום ' + num(pos) + " מתוך " + num(T.days.length) + ' בתוכנית</p><p style="margin:10px 0 0"><button class="chip" data-go="route" type="button">למפה</button></p></section>'
      + dayCard(d)
      + '<section class="card"><h2>לינה מ־6/12</h2><p class="muted">נבחרו ' + num(picks().length) + " מתוך " + num(T.stops.filter(function (x) { return x.hotels; }).length) + ".</p>"
      + (next ? '<p>הבא בלי בחירה: <b>' + esc(next.name) + "</b></p><button class=\"chip on\" data-go=\"stay\" type=\"button\">לבחור מלון</button>" : '<p>יש בחירה בכל יעד. עדיין לא הוזמן כלום.</p>')
      + "</section>";
  }

  function viewRoute() {
    return '<div class="route-layout"><div class="map-frame"><div class="map-wrap"><div id="tripmap" role="application" aria-label="מפת המסלול בתאילנד"></div><div class="legend"><span><i class="lg flight"></i>טיסה</span><span><i class="lg ferry"></i>מעבורת</span><span><i class="lg road"></i>יבשה</span></div></div><p class="mapnote">מיקום כללי של כל יעד. יציאה והביתה מופיעות בציר, כי אלה טיסות מחוץ לתאילנד.</p></div><div id="route-side"></div></div>';
  }

  function explainer(s) {
    alignDay(s);
    var d = T.days.filter(function (x) { return x.date === S.day; })[0];
    var area = (s.id !== "out" && s.id !== "home" && AREA[s.area]) ? AREA[s.area] + " · " : "";
    var nights = s.nights ? (s.nights === 1 ? "לילה" : s.nights + " לילות") : "";
    var chips = '<div class="chips">' + daysOf(s.id).map(function (day) {
      return '<button type="button" class="chip' + (day.date === S.day ? " on" : "") + '" data-day="' + day.date + '">' + esc(shortDate(day.date)) + "</button>";
    }).join("") + "</div>";
    var cta = '<p style="margin:10px 0 0"><button type="button" class="chip on" data-stop="' + esc(s.id) + '">' + (s.hotels ? "לבחירת לינה" : "ליום המלא") + "</button></p>";
    var card = '<section class="card explainer" style="--c:' + toneOf(s) + '"><p class="kicker" style="color:' + toneOf(s) + '">' + esc(area + s.who) + '</p><div class="row"><h2>' + esc(s.name) + '</h2><span class="when" style="--c:' + toneOf(s) + '">' + rangeHtml(s) + (nights ? " · " + esc(nights) : "") + '</span></div><p class="about">' + esc(ABOUT[s.id] || "") + '</p>' + (s.note ? '<p class="warn">' + esc(s.note) + "</p>" : "") + '<p class="muted">' + esc(stayLine(s)) + "</p>" + cta + "</section>";
    return { card: card, rest: chips + (d ? dayCard(d) : "") };
  }

  function timeline() {
    var current = focusStop();
    return '<div class="timeline">' + T.stops.map(function (s, i) {
      var on = s.id === current.id;
      var last = i === T.stops.length - 1;
      var mode = LEG_MODE[s.id] || "road";
      var leg = inboundText(s);
      return '<button type="button" class="tnode' + (on ? " on" : "") + '" data-focus="' + esc(s.id) + '" style="--c:' + toneOf(s) + '"' + (on ? ' aria-current="true"' : "") + '><span class="dotcol"><i class="dot"></i>' + (last ? "" : '<i class="stem"></i>') + '</span><span><span class="when" style="--c:' + toneOf(s) + '">' + rangeHtml(s) + '</span> <span class="mode ' + mode + '">' + MODE_NAME[mode] + '</span><b>' + esc(s.name) + '</b><span class="sub">' + esc(stayLine(s)) + "</span>" + (leg ? '<span class="leg" title="' + esc(leg) + '">' + esc(leg) + "</span>" : "") + "</span></button>";
    }).join("") + "</div>";
  }

  function paintRoute(scrollExplainer) {
    var side = document.getElementById("route-side");
    if (!side) return;
    var s = focusStop();
    var block = explainer(s);
    side.innerHTML = block.card + timeline() + block.rest;
    if (scrollExplainer && window.innerWidth < 960) {
      var card = side.querySelector(".explainer");
      if (card) card.scrollIntoView({ block: "nearest" });
    }
  }

  function ring(coord, i, n) {
    if (n < 2) return coord;
    var a = (i / n) * Math.PI * 2 - Math.PI / 2;
    var lat = 0.0065;
    var lng = 0.0065 / Math.cos(coord[0] * Math.PI / 180);
    return [coord[0] + Math.cos(a) * lat, coord[1] + Math.sin(a) * lng];
  }
  function pinIcon(s, on) {
    return window.L.divIcon({
      className: "pin" + (on ? " on" : ""),
      html: '<span class="orbpin" style="--c:' + toneOf(s) + ";width:" + (on ? 18 : 14) + "px;height:" + (on ? 18 : 14) + "px;display:block;border-radius:50%;background:" + toneOf(s) + ";box-shadow:0 0 0 " + (on ? 6 : 4) + "px " + toneOf(s) + "55,0 0 16px " + toneOf(s) + '"></span>',
      iconSize: [on ? 18 : 14, on ? 18 : 14],
      iconAnchor: [on ? 9 : 7, on ? 9 : 7]
    });
  }
  function reduceMotion() {
    return window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }
  function loadLeaflet(cb) {
    if (window.L) { cb(); return; }
    leafletQueue.push(cb);
    if (leafletState === "loading") return;
    leafletState = "loading";
    var css = document.createElement("link");
    css.rel = "stylesheet";
    css.href = "vendor/leaflet/leaflet.css";
    document.head.appendChild(css);
    var script = document.createElement("script");
    script.src = "vendor/leaflet/leaflet.js";
    script.onload = function () {
      leafletState = "ready";
      var q = leafletQueue.splice(0);
      q.forEach(function (fn) { fn(); });
    };
    script.onerror = function () {
      leafletState = "failed";
      var el = document.getElementById("tripmap");
      if (el) el.innerHTML = '<p class="map-fallback">המפה לא נטענה. המסלול בציר נשאר.</p>';
    };
    document.body.appendChild(script);
  }
  function drawMap(map) {
    var coords = [];
    var daysByStop = {};
    T.days.forEach(function (d) {
      if (!COORDS[d.stop]) return;
      (daysByStop[d.stop] || (daysByStop[d.stop] = [])).push(d);
    });
    mapApi.stops = {};
    mapApi.days = {};
    T.stops.forEach(function (s) {
      if (!COORDS[s.id]) return;
      coords.push(COORDS[s.id]);
      var marker = window.L.marker(COORDS[s.id], { icon: pinIcon(s, false), title: s.name, keyboard: true, zIndexOffset: 400 });
      marker.on("click", function () {
        S.focus = s.id;
        alignDay(s);
        save();
        paintRoute(true);
        syncMap(true);
      });
      marker.addTo(map);
      mapApi.stops[s.id] = marker;
      (daysByStop[s.id] || []).forEach(function (d, i, arr) {
        var dot = window.L.circleMarker(ring(COORDS[s.id], i, arr.length), {
          radius: 3.5, color: toneOf(s), weight: 1, fillColor: "#ffffff", fillOpacity: 0.8, opacity: 0.95
        });
        dot.on("click", function () {
          S.focus = s.id;
          S.day = d.date;
          save();
          paintRoute(true);
          syncMap(true);
        });
        dot.addTo(map);
        mapApi.days[d.date] = dot;
      });
    });
    var prev = null;
    T.stops.forEach(function (s) {
      if (!COORDS[s.id]) { prev = null; return; }
      if (prev) {
        var mode = LEG_MODE[s.id] || "road";
        var style = mode === "flight"
          ? { color: "#2fbfa8", weight: 2.5, dashArray: "7 8", opacity: 0.95 }
          : mode === "ferry"
            ? { color: "#ff6a3d", weight: 2.5, dashArray: "2 8", opacity: 0.95 }
            : { color: "#ffb15a", weight: 3, opacity: 0.95 };
        style.interactive = false;
        window.L.polyline([COORDS[prev], COORDS[s.id]], style).addTo(map);
      }
      prev = s.id;
    });
    if (coords.length) map.fitBounds(window.L.latLngBounds(coords), { padding: [28, 28], maxZoom: 6 });
  }
  function syncMap(fly) {
    if (!mapApi) return;
    var s = focusStop();
    Object.keys(mapApi.stops).forEach(function (id) {
      mapApi.stops[id].setIcon(pinIcon(stop(id), id === s.id));
    });
    if (mapApi.labelId !== s.id) {
      if (mapApi.labelId && mapApi.stops[mapApi.labelId]) mapApi.stops[mapApi.labelId].unbindTooltip();
      if (mapApi.stops[s.id]) {
        mapApi.stops[s.id].bindTooltip(esc(s.name), { permanent: true, direction: "top", offset: [0, -10], className: "pin-tip" });
      }
      mapApi.labelId = s.id;
    }
    Object.keys(mapApi.days).forEach(function (date) {
      var on = date === S.day;
      mapApi.days[date].setStyle({ radius: on ? 7 : 3.5, weight: on ? 2 : 1, fillOpacity: on ? 1 : 0.75 });
      if (on) mapApi.days[date].bringToFront();
    });
    if (fly && COORDS[s.id] && mapApi.flownTo !== s.id) {
      mapApi.map.flyTo(COORDS[s.id], 9, { duration: reduceMotion() ? 0 : 0.55 });
      mapApi.flownTo = s.id;
    }
  }
  function mountMap() {
    var el = document.getElementById("tripmap");
    if (!el) return;
    loadLeaflet(function () {
      if (!document.body.contains(el)) return;
      if (mapApi && mapApi.el !== el) {
        mapApi.map.remove();
        mapApi = null;
      }
      if (mapApi) { syncMap(false); return; }
      var map = window.L.map(el, { zoomControl: false, scrollWheelZoom: false, preferCanvas: true });
      window.L.control.zoom({ position: "bottomleft" }).addTo(map);
      var tiles = window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 17,
        detectRetina: false,
        attribution: "&copy; OpenStreetMap"
      });
      tiles.on("tileerror", function () {
        if (mapApi && mapApi.tileError) return;
        if (mapApi) mapApi.tileError = true;
        var note = document.querySelector(".mapnote");
        if (note && note.textContent.indexOf("האריחים") < 0) note.textContent += " האריחים לא נטענו, הנקודות נשארות.";
      });
      tiles.addTo(map);
      mapApi = { map: map, el: el, labelId: "", flownTo: "" };
      drawMap(map);
      syncMap(false);
      setTimeout(function () { if (mapApi && mapApi.map) mapApi.map.invalidateSize(); }, 60);
    });
  }
  if (!window.__tripResize) {
    window.__tripResize = true;
    window.addEventListener("resize", function () {
      if (mapApi && mapApi.map) mapApi.map.invalidateSize();
    });
  }

  function viewDays() {
    if (!T.days.some(function (d) { return d.date === S.day; })) S.day = T.days[0].date;
    var chips = '<div class="chips">' + T.days.map(function (d) {
      return '<button type="button" class="chip' + (d.date === S.day ? " on" : "") + '" data-day="' + d.date + '">' + esc(shortDate(d.date)) + "</button>";
    }).join("") + "</div>";
    var d = T.days.filter(function (x) { return x.date === S.day; })[0];
    return chips + dayCard(d);
  }

  var LODGE_CATS = [["all", "הכל"], ["hotel", "מלונות"], ["resort", "ריזורטים"], ["apartment", "דירות/וילות"], ["hostel", "הוסטלים/גסטהאוסים"]];
  function sourceLabel(url) {
    if (!url) return "";
    if (url.indexOf("airbnb.com") >= 0) return "Airbnb";
    if (url.indexOf("booking.com") >= 0) return "Booking.com";
    var host = String(url).split("/")[2] || "";
    return host.replace(/^www\./, "");
  }
  function seenNice(iso) {
    if (!iso || iso.length < 10) return "";
    return iso.slice(8, 10) + "/" + iso.slice(5, 7) + "/" + iso.slice(0, 4);
  }
  function activeLodge() {
    var L = window.LODGING;
    if (!L) return null;
    if (!S.lodgeStop || !L.stops.some(function (s) { return s.stop_id === S.lodgeStop; })) {
      S.lodgeStop = L.stops.some(function (s) { return s.stop_id === S.focus; }) ? S.focus : L.stops[0].stop_id;
    }
    return L.stops.filter(function (s) { return s.stop_id === S.lodgeStop; })[0];
  }
  function lodgeOptions(st) {
    var list = st.options.filter(function (o) {
      if (S.lodgeCat && S.lodgeCat !== "all" && o.category !== S.lodgeCat) return false;
      if (S.lodgeRec && !o.recommended) return false;
      if (S.lodgePrice && !(o.price && o.price.total != null)) return false;
      return true;
    });
    list.sort(function (a, b) {
      var ap = a.price && a.price.total != null ? a.price.total : 1e15;
      var bp = b.price && b.price.total != null ? b.price.total : 1e15;
      if (ap !== bp) return ap - bp;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    return list;
  }
  function ratingHtml(o) {
    if (!o.rating || o.rating.value == null) return "";
    var value = String(o.rating.value);
    var scale = o.rating.scale != null ? "/" + o.rating.scale : "";
    var count = o.rating.count != null ? " (" + Number(o.rating.count).toLocaleString("en-US") + ")" : "";
    var src = o.rating.source ? ' · <a href="' + esc(o.rating.source) + '" target="_blank" rel="noopener">מקור</a>' : "";
    return '<p class="muted">ציון <span class="num">' + esc(value + scale) + "</span>" + count + src + "</p>";
  }
  function lodgeCard(st, o) {
    var on = S.catalogIds[st.stop_id] === o.id;
    var full = o.availability === "sold_out_on_booking" || !(o.price && o.price.total != null);
    var badges = "";
    if (o.recommended) {
      var links = (o.sources || []).map(function (url, i) {
        return '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + (o.sources.length > 1 ? "מקור " + (i + 1) : "מקור") + "</a>";
      }).join(" ");
      badges += '<span class="badge rec">מומלץ ברשת</span>' + (links ? '<span class="srcs">' + links + "</span>" : "");
    }
    if (o.planned_by_claude) badges += '<span class="badge claude">תוכנן ע"י קלוד</span>';
    if (full) badges += '<span class="badge full">מלא כרגע</span>';
    var price = "";
    if (o.price && o.price.total != null) {
      price = '<p class="price" dir="ltr"><span class="num">' + Number(o.price.total).toLocaleString("en-US") + "</span> " + esc(o.price.currency) + ' · <span class="num">' + Number(o.price.per_night).toLocaleString("en-US") + "</span> " + esc(o.price.currency) + " ללילה</p>"
        + '<p class="muted">נראה ב־' + esc(seenNice(o.price.seen_at)) + " ב־" + esc(sourceLabel(o.book_url)) + "</p>"
        + '<p class="muted">מע״מ ומס עירוני עשויים להתווסף.</p>';
    }
    var book = o.book_url ? '<a class="book" href="' + esc(o.book_url) + '" target="_blank" rel="noopener">לסגירה ←</a>' : "";
    var extras = (o.extra_urls || []).map(function (url) {
      return '<a href="' + esc(url) + '" target="_blank" rel="noopener">עוד</a>';
    }).join(" ");
    return '<article class="lcard' + (on ? " on" : "") + '"><div class="lbadges">' + badges + '</div><h3>' + esc(o.name) + '</h3><p class="muted">' + esc(o.area || "") + '</p><p>' + esc(o.note_he || "") + "</p>" + price + ratingHtml(o) + '<div class="lactions">' + book + extras + '<button type="button" data-catalog="' + esc(o.id) + '" data-cstop="' + esc(st.stop_id) + '" aria-pressed="' + (on ? "true" : "false") + '">' + (on ? "נבחר" : "בחר") + "</button></div></article>";
  }
  function addDestForm() {
    if (!S.lodgeForm) {
      return '<section class="card"><button type="button" class="chip on" data-add-dest="1">הוסף יעד</button><p class="muted">גרוק יקבל התראה, יחקור את כל אפשרויות הלינה ויוסיף אותן כאן.</p></section>';
    }
    return '<section class="card"><h2>הוסף יעד</h2><form id="add-dest" class="destform"><label>שם היעד<input name="dest" required maxlength="80"></label><label>צ׳ק־אין<input name="checkin" type="date" required value="2026-12-06"></label><label>צ׳ק־אאוט<input name="checkout" type="date" required value="2026-12-09"></label><label>אורחים<input name="guests" type="number" min="1" max="12" value="2" required></label><label>הערות<textarea name="notes" rows="3" maxlength="500"></textarea></label><button class="chip on" type="submit">פתיחת בקשה</button></form><p class="muted">גרוק יקבל התראה, יחקור את כל אפשרויות הלינה ויוסיף אותן כאן.</p></section>';
  }
  var ENRICHED_IDS = ["phuket", "phiphi", "aonang", "bantai", "tao", "haadrin", "samui", "bkk2"];
  var enrichedCache = {};
  var enrichedLoading = {};
  var stayMapApi = null;
  var stayHotelsForMap = null;
  var stayMeta = null;
  var BEDS = [
    ["all", "כל המיטות"],
    ["strict twin", "שתי מיטות יחיד"],
    ["two rooms", "שני חדרים"],
    ["separate beds (not all single)", "מיטות נפרדות"],
    ["Double or Twin (bed type subject to availability)", "זוגי או טווין לפי זמינות"]
  ];
  var BED_HE = {
    "strict twin": "שתי מיטות יחיד",
    "two rooms": "שני חדרים",
    "separate beds (not all single)": "מיטות נפרדות",
    "Double or Twin (bed type subject to availability)": "זוגי או טווין לפי זמינות"
  };
  var MONTHS = { January: 1, February: 2, March: 3, April: 4, May: 5, June: 6, July: 7, August: 8, September: 9, October: 10, November: 11, December: 12 };
  function enDate(s) {
    var m = String(s || "").match(/^([A-Za-z]+)\s+(\d+),\s+(\d+)$/);
    if (!m || !MONTHS[m[1]]) return s || "";
    return m[2] + "/" + MONTHS[m[1]] + "/" + m[3];
  }
  function hotelSlug(url) {
    var m = String(url || "").match(/\/hotel\/th\/([^./?#]+)/);
    return m ? m[1] : "";
  }
  function catalogIndex(stopId) {
    var st = catalogStop(stopId), map = {};
    if (!st) return map;
    st.options.forEach(function (o) {
      var slug = hotelSlug(o.book_url);
      if (slug) map[slug] = o;
    });
    return map;
  }
  function requestEnriched(id) {
    if (ENRICHED_IDS.indexOf(id) < 0) return null;
    if (Object.prototype.hasOwnProperty.call(enrichedCache, id)) return enrichedCache[id];
    if (!enrichedLoading[id]) {
      enrichedLoading[id] = true;
      fetch("data/lodging/" + id + ".json").then(function (r) {
        if (!r.ok) throw new Error("missing");
        return r.json();
      }).then(function (data) {
        enrichedCache[id] = data;
        enrichedLoading[id] = false;
        render();
      }).catch(function () {
        enrichedCache[id] = null;
        enrichedLoading[id] = false;
        render();
      });
    }
    return undefined;
  }
  function cancelText(h) {
    if (h.free_cancellation) return h.free_cancellation_until ? "ביטול חינם עד " + enDate(h.free_cancellation_until) : "ביטול חינם";
    if (h.free_cancellation_alt && h.free_cancellation_alt.until) return "במחיר הזה בלי ביטול חינם. חדר אחר עם ביטול חינם עד " + enDate(h.free_cancellation_alt.until);
    return "בלי ביטול חינם";
  }
  function stayTotal(h) {
    if (h.total_thb != null) return h.total_thb;
    if (h.total_thb_3_nights != null) return h.total_thb_3_nights;
    return null;
  }
  function stayNights(h, meta) {
    if (h.nights != null) return h.nights;
    if (meta && meta.nights != null) return meta.nights;
    if (meta && meta.dates && meta.dates.nights != null) return meta.dates.nights;
    return null;
  }
  function enrichedHotels(data) { return (data && (data.hotels || data.options)) || []; }
  function filterEnriched(hotels, stopId) {
    var idx = catalogIndex(stopId);
    var list = hotels.filter(function (h) {
      var slug = h.slug || hotelSlug(h.booking_url);
      var cat = idx[slug];
      if (S.lodgeCat && S.lodgeCat !== "all" && (!cat || cat.category !== S.lodgeCat)) return false;
      if (S.lodgeRec && !(cat && cat.recommended)) return false;
      if (S.lodgePrice && stayTotal(h) == null) return false;
      if (S.lodgeBeds && S.lodgeBeds !== "all" && h.beds_note !== S.lodgeBeds) return false;
      if (S.lodgeRate8 && !(h.rating != null && Number(h.rating) >= 8)) return false;
      return true;
    });
    list.sort(function (a, b) {
      var at = stayTotal(a), bt = stayTotal(b);
      if (at == null) return 1;
      if (bt == null) return -1;
      return at - bt;
    });
    return list;
  }
  function priceBits(h, meta) {
    var total = stayTotal(h), nights = stayNights(h, meta), html = "";
    if (total != null && nights != null) html += '<p class="price"><bdi class="num">' + Number(total).toLocaleString("en-US") + "</bdi> ฿ לכל " + nights + " הלילות</p>";
    else if (total != null) html += '<p class="price"><bdi class="num">' + Number(total).toLocaleString("en-US") + "</bdi> ฿</p>";
    if (h.per_night_thb != null) html += '<p class="price"><bdi class="num">' + Number(h.per_night_thb).toLocaleString("en-US") + "</bdi> ฿ ללילה</p>";
    return html;
  }
  function enrichedCard(h, meta) {
    var beds = BED_HE[h.beds_note] || h.beds_note;
    var rate = h.rating == null ? "" : '<span class="badge rate"><span class="num">' + esc(String(h.rating)) + "</span></span>";
    var price = priceBits(h, meta);
    return '<article class="pcard" id="pcard-' + esc(h.slug) + '"><img class="pphoto" src="' + esc(h.image_url) + '" alt="" loading="lazy" decoding="async" width="640" height="360"><div class="pbody"><div class="prow"><h3>' + esc(h.name) + "</h3>" + rate + "</div>" + price + "<p>" + esc(beds) + "</p><p>" + esc(cancelText(h)) + "</p>" + (h.taxes_note ? '<p class="muted">' + esc(h.taxes_note) + "</p>" : "") + '<div class="lactions"><a class="book" href="' + esc(h.booking_url) + '" target="_blank" rel="noopener">לסגירה בבוקינג</a><a class="mapbtn" data-pin="' + esc(h.slug) + '" href="' + esc(h.maps_url) + '" target="_blank" rel="noopener">במפה</a><a class="mapbtn" href="' + esc(h.nav_url) + '" target="_blank" rel="noopener">ניווט</a></div></div></article>';
  }
  function enrichedStay(st, data) {
    var all = enrichedHotels(data);
    var list = filterEnriched(all, st.stop_id);
    stayHotelsForMap = all;
    stayMeta = data.meta || null;
    var cats = '<div class="chips">' + LODGE_CATS.map(function (c) {
      return '<button type="button" class="chip' + (S.lodgeCat === c[0] ? " on" : "") + '" data-lcat="' + c[0] + '">' + c[1] + "</button>";
    }).join("") + "</div>";
    var beds = '<div class="chips">' + BEDS.map(function (b) {
      return '<button type="button" class="chip' + ((S.lodgeBeds || "all") === b[0] ? " on" : "") + '" data-lbeds="' + esc(b[0]) + '">' + b[1] + "</button>";
    }).join("") + "</div>";
    var filters = '<div class="chips"><button type="button" class="chip' + (S.lodgeRec ? " on" : "") + '" data-lfilter="rec">מומלץ ברשת</button><button type="button" class="chip' + (S.lodgePrice ? " on" : "") + '" data-lfilter="price">יש מחיר</button><button type="button" class="chip' + (S.lodgeRate8 ? " on" : "") + '" data-lfilter="rate">דירוג 8+</button><span class="muted">ממוין לפי מחיר</span></div>';
    var search = st.booking_search_url ? '<p><a class="book" href="' + esc(st.booking_search_url) + '" target="_blank" rel="noopener">עוד בבוקינג</a></p>' : "";
    var cards = list.length ? list.map(function (h) { return enrichedCard(h, data.meta); }).join("") : '<p class="muted">אין אפשרויות בסינון הזה.</p>';
    return '<section class="card"><p class="kicker">מעודכן ל־30/11/2026</p><div class="row"><h2>' + esc(st.name) + '</h2><span class="when">' + esc(String((data.meta && data.meta.count) || all.length)) + ' מקומות</span></div><p class="muted">המחירים נראו ב־30/11/2026. בדרך כלל לא כוללים מע״מ 7% ומס עירוני 1%.</p>' + search + '</section>' + cats + beds + filters + '<div class="map-wrap staymap"><div id="staymap" role="application" aria-label="' + esc("מפת " + st.name) + '"></div></div>' + cards;
  }
  function stayPopup(h) {
    var nights = stayNights(h, stayMeta);
    var total = stayTotal(h);
    var price = total == null ? "" : Number(total).toLocaleString("en-US") + " ฿" + (nights != null ? " לכל " + nights + " הלילות" : "");
    return '<div class="spop" dir="rtl"><img src="' + esc(h.image_url) + '" alt="" width="220" height="124"><b>' + esc(h.name) + '</b><p dir="ltr">' + price + '</p><p class="spop-links"><a href="' + esc(h.booking_url) + '" target="_blank" rel="noopener">לסגירה בבוקינג</a><a href="' + esc(h.maps_url) + '" target="_blank" rel="noopener">במפה</a><a href="' + esc(h.nav_url) + '" target="_blank" rel="noopener">ניווט</a></p></div>';
  }
  function loadCluster(cb) {
    loadLeaflet(function () {
      if (window.L && window.L.markerClusterGroup) { cb(); return; }
      if (loadCluster.q) { loadCluster.q.push(cb); return; }
      loadCluster.q = [cb];
      var css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = "vendor/leaflet/MarkerCluster.css";
      document.head.appendChild(css);
      var script = document.createElement("script");
      script.src = "vendor/leaflet/leaflet.markercluster.js";
      script.onload = function () {
        var q = loadCluster.q; loadCluster.q = null;
        q.forEach(function (fn) { fn(); });
      };
      script.onerror = function () {
        var q = loadCluster.q; loadCluster.q = null;
        q.forEach(function (fn) { fn(); });
      };
      document.body.appendChild(script);
    });
  }
  function mountStayMap() {
    var el = document.getElementById("staymap");
    var hotels = stayHotelsForMap;
    if (!el || !hotels) return;
    loadCluster(function () {
      if (!document.body.contains(el) || !window.L) return;
      if (stayMapApi) { try { stayMapApi.map.remove(); } catch (err) {} stayMapApi = null; }
      var map = window.L.map(el, { zoomControl: false, scrollWheelZoom: false, preferCanvas: true });
      window.L.control.zoom({ position: "bottomleft" }).addTo(map);
      window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 18, detectRetina: false, attribution: "&copy; OpenStreetMap"
      }).addTo(map);
      var markers = {};
      var group;
      if (window.L.markerClusterGroup) {
        group = window.L.markerClusterGroup({
          showCoverageOnHover: false,
          maxClusterRadius: 46,
          spiderfyOnMaxZoom: true,
          iconCreateFunction: function (cluster) {
            return window.L.divIcon({
              html: "<span>" + cluster.getChildCount() + "</span>",
              className: "staycluster",
              iconSize: [36, 36]
            });
          }
        });
      } else group = window.L.featureGroup();
      hotels.forEach(function (h) {
        if (h.lat == null || h.lng == null) return;
        var slug = h.slug || hotelSlug(h.booking_url);
        var marker = window.L.marker([h.lat, h.lng], {
          title: h.name,
          keyboard: true,
          icon: window.L.divIcon({
            className: "staypin",
            html: "<span></span>",
            iconSize: [16, 16],
            iconAnchor: [8, 8]
          })
        });
        marker.bindPopup(stayPopup(h), { maxWidth: 240, minWidth: 180 });
        group.addLayer(marker);
        markers[slug] = marker;
      });
      map.addLayer(group);
      if (group.getBounds && group.getBounds().isValid()) map.fitBounds(group.getBounds(), { padding: [18, 18], maxZoom: 14 });
      stayMapApi = { map: map, group: group, markers: markers };
      setTimeout(function () { if (stayMapApi && stayMapApi.map) stayMapApi.map.invalidateSize(); }, 80);
    });
  }
  function focusStayPin(slug) {
    if (!stayMapApi || !stayMapApi.markers[slug]) return;
    var marker = stayMapApi.markers[slug];
    var box = document.getElementById("staymap");
    if (box) box.scrollIntoView({ block: "center", behavior: reduceMotion() ? "auto" : "smooth" });
    var open = function () { marker.openPopup(); };
    if (stayMapApi.group && stayMapApi.group.zoomToShowLayer) stayMapApi.group.zoomToShowLayer(marker, open);
    else { stayMapApi.map.setView(marker.getLatLng(), 16); open(); }
  }
  function viewStay() {
    if (!window.LODGING) return '<section class="card"><h2>לינה</h2><p class="muted">טוען את קטלוג הלינה.</p></section>';
    var st = activeLodge();
    stayHotelsForMap = null;
    var stops = '<div class="chips">' + window.LODGING.stops.map(function (s) {
      return '<button type="button" class="chip' + (s.stop_id === st.stop_id ? " on" : "") + '" data-lstop="' + esc(s.stop_id) + '">' + esc(s.name) + "</button>";
    }).join("") + "</div>";
    var cats = '<div class="chips">' + LODGE_CATS.map(function (c) {
      return '<button type="button" class="chip' + (S.lodgeCat === c[0] ? " on" : "") + '" data-lcat="' + c[0] + '">' + c[1] + "</button>";
    }).join("") + "</div>";
    var filters = '<div class="chips"><button type="button" class="chip' + (S.lodgeRec ? " on" : "") + '" data-lfilter="rec">מומלץ ברשת</button><button type="button" class="chip' + (S.lodgePrice ? " on" : "") + '" data-lfilter="price">יש מחיר</button><span class="muted">ממוין לפי מחיר</span></div>';
    var legacy = T.stops.filter(function (s) { return s.hotels; }).map(function (s) {
      var oldCards = s.hotels.map(function (h) {
        var on = !S.catalogIds[s.id] && S.hotels[s.id] === h.name;
        return '<button type="button" class="hcard' + (on ? " on" : "") + '" style="--c:' + toneOf(s) + '" data-pick="' + esc(s.id) + '" data-name="' + esc(h.name) + '" aria-pressed="' + on + '"><span class="tier">' + esc(h.tier) + (h.claude ? " · אצל קלוד" : "") + (on ? " · נבחר" : "") + '</span><b>' + esc(h.name) + '</b><span class="price">' + num(h.ils) + ' ₪ · ' + num(h.thb) + ' באט</span><span class="muted">ציון ' + esc(h.rating) + " · " + esc(h.meta) + '</span></button>';
      }).join("");
      return '<section class="card"><div class="row"><h2>' + esc(s.name) + '</h2><span class="when" style="--c:' + toneOf(s) + '">' + esc(s.nights === 1 ? "לילה" : s.nights + " לילות") + "</span></div>" + (s.note ? '<p class="warn">' + esc(s.note) + "</p>" : "") + '<div class="hotels">' + oldCards + "</div></section>";
    }).join("");
    var enriched = requestEnriched(st.stop_id);
    if (enriched === undefined) {
      return stops + '<section class="card"><h2>' + esc(st.name) + '</h2><p class="muted">טוען את מפת הלינה.</p></section>';
    }
    if (enriched && (enriched.hotels || enriched.options)) {
      return stops + enrichedStay(st, enriched) + addDestForm() + '<section class="card"><h2>בוחרים, לא מזמינים</h2><p class="muted">מחיר לכל השהייה, לשניים, מבוקינג ב־29/11, כולל הערכת מסים. הבחירה נשמרת בטלפון הזה ומעדכנת את היום ואת הכסף.</p></section>' + legacy;
    }
    var list = lodgeOptions(st);
    var cards = list.length ? list.map(function (o) { return lodgeCard(st, o); }).join("") : '<p class="muted">אין אפשרויות בסינון הזה.</p>';
    var search = st.booking_search_url ? '<p><a class="book" href="' + esc(st.booking_search_url) + '" target="_blank" rel="noopener">עוד בבוקינג</a></p>' : "";
    return stops + '<section class="card"><p class="kicker">מעודכן ל־30/11/2026</p><div class="row"><h2>' + esc(st.name) + '</h2><span class="when">' + esc(st.nights + " לילות") + '</span></div><p class="muted">' + esc(st.area_notes) + '</p>' + search + '</section>' + cats + filters + cards + addDestForm() + '<section class="card"><h2>בוחרים, לא מזמינים</h2><p class="muted">מחיר לכל השהייה, לשניים, מבוקינג ב־29/11, כולל הערכת מסים. הבחירה נשמרת בטלפון הזה ומעדכנת את היום ואת הכסף.</p></section>' + legacy;
  }

  function viewMoney() {
    var chosen = picks();
    var ilsList = [];
    var thbList = [];
    chosen.forEach(function (s) {
      var h = hotel(s.id);
      if (!h) return;
      if (h.catalog) thbList.push({ s: s, h: h });
      else ilsList.push({ s: s, h: h });
    });
    var sum = ilsList.reduce(function (a, x) { return a + x.h.ils; }, 0);
    var priced = thbList.filter(function (x) { return x.h.thb != null; });
    var thbSum = priced.reduce(function (a, x) { return a + x.h.thb; }, 0);
    var lines = ilsList.map(function (x) {
      return "<tr><td>" + esc(x.s.name) + " · " + esc(x.h.name) + "<div class=\"muted\">עוד לא הוזמן</div></td><td>" + num(x.h.ils) + " ₪</td></tr>";
    }).join("");
    var thbLines = thbList.map(function (x) {
      var price = x.h.thb != null ? num(x.h.thb) + " THB" : "מלא כרגע";
      return "<tr><td>" + esc(x.s.name) + " · " + esc(x.h.name) + "<div class=\"muted\">עוד לא הוזמן</div></td><td>" + price + "</td></tr>";
    }).join("");
    var stay = '<section class="card"><h2>לינה שבחרתם</h2>';
    if (!chosen.length) stay += '<p class="muted">עוד אין בחירה, אז אין כאן סכום.</p>';
    else {
      if (ilsList.length) stay += '<table class="money">' + lines + '<tr><td><b>סכום הבחירות, לשניים</b></td><td><b>' + num(sum) + " ₪</b></td></tr></table>";
      if (thbList.length) stay += '<table class="money">' + thbLines + (priced.length ? '<tr><td><b>סכום הקטלוג</b></td><td><b>' + num(thbSum) + " THB</b></td></tr>" : "") + "</table>";
    }
    stay += "</section>";
    return '<section class="card"><h2>מה שולם</h2><p class="muted">' + esc(T.money.note) + '</p><table class="money">' + T.money.paid.map(function (r) {
      return "<tr><td>" + esc(r.who) + "</td><td>" + num(r.ils) + " ₪</td></tr>";
    }).join("") + "</table></section>"
      + '<section class="card"><h2>מי חייב למי</h2><table class="money">' + T.money.debts.map(function (r) {
        return "<tr><td>" + esc(r.text) + "</td><td>" + num(r.ils) + " ₪</td></tr>";
      }).join("") + '</table><p class="muted">' + esc(T.money.debtNote) + "</p></section>"
      + stay;
  }

  function viewTasks() {
    var done = T.tasks.filter(function (t) { return S.tasks[t.id]; }).length;
    return '<section class="card"><h2>משימות</h2><p class="muted">' + num(done) + " מתוך " + num(T.tasks.length) + " סומנו</p>" + T.tasks.map(function (t) {
      return '<label class="task"><input type="checkbox" data-task="' + t.id + '"' + (S.tasks[t.id] ? " checked" : "") + "><span>" + esc(t.text) + "</span></label>";
    }).join("") + "</section>";
  }

  var screens = { now: viewNow, route: viewRoute, days: viewDays, stay: viewStay, money: viewMoney, tasks: viewTasks };

  function toast(msg) {
    var el = document.createElement("div");
    el.className = "toast";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.remove(); }, 2200);
  }

  var lodgingLoad = false;
  function needsLodging() {
    if (S.view === "stay") return true;
    var ids = S.catalogIds || {};
    for (var k in ids) if (ids[k]) return true;
    return false;
  }
  function ensureLodging() {
    if (window.LODGING || lodgingLoad) return;
    lodgingLoad = true;
    var el = document.createElement("script");
    el.src = "lodging.js";
    el.onload = function () { lodgingLoad = false; render(); };
    el.onerror = function () { lodgingLoad = false; };
    document.body.appendChild(el);
  }
  function render() {
    var view = screens[S.view] ? S.view : "now";
    S.view = view;
    if (needsLodging()) ensureLodging();
    document.getElementById("app").innerHTML = screens[view]();
    document.getElementById("dock").innerHTML = VIEWS.map(function (v) {
      return '<button type="button" data-go="' + v[0] + '"' + (v[0] === view ? ' class="on" aria-current="page"' : "") + ">" + GLYPH[v[0]] + "<span>" + v[1] + "</span></button>";
    }).join("");
    if (view === "route") {
      paintRoute();
      mountMap();
    }
    if (view === "stay" && document.getElementById("staymap")) mountStayMap();
    var on = document.querySelector("#app > .chips .chip.on[data-day]");
    if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
  }

  document.body.addEventListener("click", function (e) {
    var go = e.target.closest("[data-go]");
    if (go) { S.view = go.dataset.go; history.replaceState(null, "", "#" + S.view); render(); return; }
    var day = e.target.closest("[data-day]");
    if (day) {
      S.day = day.dataset.day;
      var picked = T.days.filter(function (x) { return x.date === S.day; })[0];
      if (picked) S.focus = picked.stop;
      save();
      if (S.view === "route") { paintRoute(true); syncMap(true); return; }
      render();
      return;
    }
    var st = e.target.closest("[data-stop]");
    if (st) {
      var s = stop(st.dataset.stop);
      S.day = s.from;
      S.focus = s.id;
      S.lodgeStop = s.id;
      S.view = s.hotels ? "stay" : "days";
      history.replaceState(null, "", "#" + S.view);
      save();
      render();
      return;
    }
    var lstop = e.target.closest("[data-lstop]");
    if (lstop) { S.lodgeStop = lstop.dataset.lstop; S.focus = S.lodgeStop; render(); return; }
    var lcat = e.target.closest("[data-lcat]");
    if (lcat) { S.lodgeCat = lcat.dataset.lcat; render(); return; }
    var pin = e.target.closest("[data-pin]");
    if (pin) { focusStayPin(pin.dataset.pin); }
    var lbeds = e.target.closest("[data-lbeds]");
    if (lbeds) { S.lodgeBeds = lbeds.dataset.lbeds; render(); return; }
    var lfilter = e.target.closest("[data-lfilter]");
    if (lfilter) {
      if (lfilter.dataset.lfilter === "rec") S.lodgeRec = !S.lodgeRec;
      if (lfilter.dataset.lfilter === "price") S.lodgePrice = !S.lodgePrice;
      if (lfilter.dataset.lfilter === "rate") S.lodgeRate8 = !S.lodgeRate8;
      render();
      return;
    }
    var add = e.target.closest("[data-add-dest]");
    if (add) { S.lodgeForm = !S.lodgeForm; render(); return; }
    var catPick = e.target.closest("[data-catalog]");
    if (catPick) {
      var sid = catPick.dataset.cstop, oid = catPick.dataset.catalog;
      var opt = catalogById(sid, oid);
      if (S.catalogIds[sid] === oid) {
        delete S.catalogIds[sid];
        delete S.hotels[sid];
      } else if (opt) {
        S.catalogIds[sid] = oid;
        S.hotels[sid] = opt.name;
      }
      save();
      toast(S.catalogIds[sid] ? "התוכנית עודכנה. עדיין לא הוזמן." : "הבחירה הוסרה.");
      render();
      return;
    }
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var id = pick.dataset.pick, name = pick.dataset.name;
      if (S.catalogIds[id]) {
        delete S.catalogIds[id];
        S.hotels[id] = name;
      } else {
        S.hotels[id] = S.hotels[id] === name ? "" : name;
        if (!S.hotels[id]) delete S.hotels[id];
      }
      save();
      toast(S.hotels[id] ? "התוכנית עודכנה. עדיין לא הוזמן." : "הבחירה הוסרה.");
      render();
      return;
    }
    var focus = e.target.closest("[data-focus]");
    if (focus && S.view === "route") {
      S.focus = focus.dataset.focus;
      alignDay(stop(S.focus));
      save();
      paintRoute(false);
      syncMap(true);
    }
  });
  document.body.addEventListener("submit", function (e) {
    var form = e.target && e.target.id === "add-dest" ? e.target : null;
    if (!form) return;
    e.preventDefault();
    var name = String(form.dest.value || "").trim();
    var checkin = form.checkin.value;
    var checkout = form.checkout.value;
    var guests = form.guests.value;
    var notes = String(form.notes.value || "").replace(/\s+/g, " ").trim();
    if (!name || !checkin || !checkout) return;
    var title = "יעד חדש: " + name + " " + checkin + "–" + checkout;
    var body = "destination: " + name + "\ncheckin: " + checkin + "\ncheckout: " + checkout + "\nguests: " + guests + "\nnotes: " + notes + "\n";
    var url = "https://github.com/ronmasori-arch/thailand-trip/issues/new?title=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(body) + "&labels=" + encodeURIComponent("destination");
    window.open(url, "_blank", "noopener");
  });
  document.body.addEventListener("change", function (e) {
    var box = e.target.closest("[data-task]");
    if (!box) return;
    S.tasks[box.dataset.task] = box.checked;
    if (!box.checked) delete S.tasks[box.dataset.task];
    save();
    render();
  });

  var hash = location.hash.slice(1);
  if (screens[hash]) S.view = hash;
  if (!S.day) S.day = today();
  window.addEventListener("hashchange", function () {
    var next = location.hash.slice(1);
    if (!screens[next] || next === S.view) return;
    S.view = next;
    render();
  });
  render();
})();
