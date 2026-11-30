(function () {
  var T = window.TRIP;
  var KEY = "grok-own-trip";
  var WD = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];
  var VIEWS = [["now", "עכשיו"], ["route", "מסלול"], ["days", "ימים"], ["stay", "לינה"], ["money", "כסף"], ["tasks", "משימות"]];
  var S = {};
  try { S = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { S = {}; }
  S.hotels = S.hotels || {};
  S.tasks = S.tasks || {};
  S.view = S.view || "now";
  S.day = S.day || "";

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
      return '<li><span class="tm" style="--c:' + (s.tone || "#fff") + '">' + esc(it.t) + "</span><p>" + esc(it.text) + link + "</p></li>";
    }).join("");
    var nye = d.date === "2026-12-31" ? '<div class="hotels" style="margin-top:10px">' + T.nye.map(function (n) {
      return '<div class="hcard" style="--c:#fbbf24"><span class="tier">לא הוחלט</span><b>' + esc(n.name) + '</b><span class="muted">' + esc(n.meta) + "</span>" + (n.url ? '<a href="' + esc(n.url) + '" target="_blank" rel="noopener">לעמוד</a>' : "") + "</div>";
    }).join("") + "</div>" : "";
    return '<section class="card" style="--c:' + s.tone + '"><div class="dayhead"><div><p class="kicker" style="color:' + s.tone + '">' + esc(s.name) + " · " + esc(s.who) + '</p><h2>' + esc(nice(d.date)) + '</h2></div><span class="tag ' + p + '">' + phaseName(p) + '</span></div><ul class="tl">' + lis + "</ul>" + nye + "</section>";
  }

  function viewNow() {
    var t = today(), d = T.days.filter(function (x) { return x.date === t; })[0] || T.days[0];
    var open = needPick();
    var next = open[0];
    return '<section class="card"><p class="kicker" style="color:var(--teal)">איפה אנחנו</p><h2>' + esc(nice(t)) + '</h2><p class="muted">עד 5/12 מה שסגור במסמך. מ־6/12 טיוטה לרון וטל, וכלום מזה לא הוזמן.</p></section>'
      + dayCard(d)
      + '<section class="card"><h2>לינה מ־6/12</h2><p class="muted">נבחרו ' + num(picks().length) + " מתוך " + num(T.stops.filter(function (s) { return s.hotels; }).length) + ".</p>"
      + (next ? '<p>הבא בלי בחירה: <b>' + esc(next.name) + "</b></p><button class=\"chip on\" data-go=\"stay\" type=\"button\">לבחור מלון</button>" : '<p>יש בחירה בכל יעד. עדיין לא הוזמן כלום.</p>')
      + "</section>";
  }

  function viewRoute() {
    return '<div class="rail">' + T.stops.map(function (s, i) {
      var h = hotel(s.id);
      var line = h ? (h.name + " · " + h.ils.toLocaleString("en-US") + " ₪ · לא הוזמן") : s.line;
      var last = i === T.stops.length - 1;
      return '<button type="button" class="stop" data-stop="' + s.id + '"><span class="dotcol"><i class="dot" style="background:' + s.tone + '"></i>' + (last ? "" : '<i class="stem"></i>') + '</span><span><span class="when" style="--c:' + s.tone + '">' + esc(s.from.slice(8).replace(/^0/, "") + "/" + s.from.slice(5, 7)) + (s.to !== s.from ? "–" + s.to.slice(8).replace(/^0/, "") + "/" + s.to.slice(5, 7) : "") + '</span><b>' + esc(s.name) + '</b><span class="sub">' + esc(line) + "</span></span></button>";
    }).join("") + "</div>";
  }

  function viewDays() {
    if (!T.days.some(function (d) { return d.date === S.day; })) S.day = T.days[0].date;
    var chips = '<div class="chips">' + T.days.map(function (d) {
      return '<button type="button" class="chip' + (d.date === S.day ? " on" : "") + '" data-day="' + d.date + '">' + esc(d.date.slice(8).replace(/^0/, "") + "/" + d.date.slice(5, 7)) + "</button>";
    }).join("") + "</div>";
    var d = T.days.filter(function (x) { return x.date === S.day; })[0];
    return chips + dayCard(d);
  }

  function viewStay() {
    var blocks = T.stops.filter(function (s) { return s.hotels; }).map(function (s) {
      var cards = s.hotels.map(function (h) {
        var on = S.hotels[s.id] === h.name;
        return '<button type="button" class="hcard' + (on ? " on" : "") + '" style="--c:' + s.tone + '" data-pick="' + esc(s.id) + '" data-name="' + esc(h.name) + '" aria-pressed="' + on + '"><span class="tier">' + esc(h.tier) + (h.claude ? " · אצל קלוד" : "") + (on ? " · נבחר" : "") + '</span><b>' + esc(h.name) + '</b><span class="price">' + num(h.ils) + ' ₪ · ' + num(h.thb) + ' באט</span><span class="muted">ציון ' + esc(h.rating) + " · " + esc(h.meta) + '</span></button>';
      }).join("");
      return '<section class="card"><div class="row"><h2>' + esc(s.name) + '</h2><span class="when" style="--c:' + s.tone + '">' + esc(s.nights + " לילות") + "</span></div>" + (s.note ? '<p class="warn">' + esc(s.note) + "</p>" : "") + '<div class="hotels">' + cards + "</div></section>";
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
      return '<button type="button" data-go="' + v[0] + '"' + (v[0] === view ? ' class="on" aria-current="page"' : "") + ">" + v[1] + "</button>";
    }).join("");
    var on = document.querySelector('.chip.on[data-day]');
    if (on) on.scrollIntoView({ inline: "center", block: "nearest" });
  }

  document.body.addEventListener("click", function (e) {
    var go = e.target.closest("[data-go]");
    if (go) { S.view = go.dataset.go; history.replaceState(null, "", "#" + S.view); render(); return; }
    var day = e.target.closest("[data-day]");
    if (day) { S.day = day.dataset.day; save(); render(); return; }
    var st = e.target.closest("[data-stop]");
    if (st) {
      var s = stop(st.dataset.stop);
      S.day = s.from;
      S.view = s.hotels ? "stay" : "days";
      history.replaceState(null, "", "#" + S.view);
      save(); render(); return;
    }
    var pick = e.target.closest("[data-pick]");
    if (pick) {
      var id = pick.dataset.pick, name = pick.dataset.name;
      S.hotels[id] = S.hotels[id] === name ? "" : name;
      if (!S.hotels[id]) delete S.hotels[id];
      save();
      toast(S.hotels[id] ? "התוכנית עודכנה. עדיין לא הוזמן." : "הבחירה הוסרה.");
      render();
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
  render();
})();
