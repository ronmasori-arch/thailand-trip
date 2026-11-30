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
  S.view = S.view || "now";
  S.day = S.day || "";

  var leafletState = "idle";
  var leafletQueue = [];
  var mapApi = null;

  function save() { try { localStorage.setItem(KEY, JSON.stringify({ hotels: S.hotels, tasks: S.tasks, day: S.day })); } catch (e) {} }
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
  function hotel(id) {
    var s = stop(id), name = S.hotels[id];
    if (!s || !s.hotels || !name) return null;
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
    if (h) return h.name + " · " + h.ils.toLocaleString("en-US") + " ₪ · לא הוזמן";
    return s.line;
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

  function viewStay() {
    var blocks = T.stops.filter(function (s) { return s.hotels; }).map(function (s) {
      var cards = s.hotels.map(function (h) {
        var on = S.hotels[s.id] === h.name;
        return '<button type="button" class="hcard' + (on ? " on" : "") + '" style="--c:' + toneOf(s) + '" data-pick="' + esc(s.id) + '" data-name="' + esc(h.name) + '" aria-pressed="' + on + '"><span class="tier">' + esc(h.tier) + (h.claude ? " · אצל קלוד" : "") + (on ? " · נבחר" : "") + '</span><b>' + esc(h.name) + '</b><span class="price">' + num(h.ils) + ' ₪ · ' + num(h.thb) + ' באט</span><span class="muted">ציון ' + esc(h.rating) + " · " + esc(h.meta) + '</span></button>';
      }).join("");
      return '<section class="card"><div class="row"><h2>' + esc(s.name) + '</h2><span class="when" style="--c:' + toneOf(s) + '">' + esc(s.nights === 1 ? "לילה" : s.nights + " לילות") + "</span></div>" + (s.note ? '<p class="warn">' + esc(s.note) + "</p>" : "") + '<div class="hotels">' + cards + "</div></section>";
    }).join("");
    return '<section class="card"><h2>בוחרים, לא מזמינים</h2><p class="muted">מחיר לכל השהייה, לשניים, מבוקינג ב־29/11, כולל הערכת מסים. הבחירה נשמרת בטלפון הזה ומעדכנת את היום ואת הכסף.</p></section>' + blocks;
  }

  function viewMoney() {
    var chosen = picks();
    var sum = chosen.reduce(function (a, s) { return a + hotel(s.id).ils; }, 0);
    var lines = chosen.map(function (s) {
      var h = hotel(s.id);
      return "<tr><td>" + esc(s.name) + " · " + esc(h.name) + "<div class=\"muted\">עוד לא הוזמן</div></td><td>" + num(h.ils) + " ₪</td></tr>";
    }).join("");
    return '<section class="card"><h2>מה שולם</h2><p class="muted">' + esc(T.money.note) + '</p><table class="money">' + T.money.paid.map(function (r) {
      return "<tr><td>" + esc(r.who) + "</td><td>" + num(r.ils) + " ₪</td></tr>";
    }).join("") + "</table></section>"
      + '<section class="card"><h2>מי חייב למי</h2><table class="money">' + T.money.debts.map(function (r) {
        return "<tr><td>" + esc(r.text) + "</td><td>" + num(r.ils) + " ₪</td></tr>";
      }).join("") + '</table><p class="muted">' + esc(T.money.debtNote) + "</p></section>"
      + '<section class="card"><h2>לינה שבחרתם</h2>' + (chosen.length ? '<table class="money">' + lines + '<tr><td><b>סכום הבחירות, לשניים</b></td><td><b>' + num(sum) + " ₪</b></td></tr></table>" : '<p class="muted">עוד אין בחירה, אז אין כאן סכום.</p>') + "</section>";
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

  function render() {
    var view = screens[S.view] ? S.view : "now";
    S.view = view;
    document.getElementById("app").innerHTML = screens[view]();
    document.getElementById("dock").innerHTML = VIEWS.map(function (v) {
      return '<button type="button" data-go="' + v[0] + '"' + (v[0] === view ? ' class="on" aria-current="page"' : "") + ">" + GLYPH[v[0]] + "<span>" + v[1] + "</span></button>";
    }).join("");
    if (view === "route") {
      paintRoute();
      mountMap();
    }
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
      S.view = s.hotels ? "stay" : "days";
      history.replaceState(null, "", "#" + S.view);
      save();
      render();
      return;
    }
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var id = pick.dataset.pick, name = pick.dataset.name;
      S.hotels[id] = S.hotels[id] === name ? "" : name;
      if (!S.hotels[id]) delete S.hotels[id];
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
