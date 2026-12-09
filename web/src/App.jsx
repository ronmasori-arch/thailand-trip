import { useEffect, useState } from "react";
import { supabase } from "./lib/supabase.js";
import { loadTrip, localTrip } from "./lib/loadTrip.js";
import Login from "./screens/Login.jsx";
import Trips from "./screens/Trips.jsx";
import Destinations from "./screens/Destinations.jsx";
import Lodging from "./screens/Lodging.jsx";
import Itinerary from "./screens/Itinerary.jsx";
import Expenses from "./screens/Expenses.jsx";
import Visa from "./screens/Visa.jsx";
import Category from "./screens/Category.jsx";
import Records from "./screens/Records.jsx";
import Today from "./screens/Today.jsx";
import MapDay from "./screens/MapDay.jsx";
import People, { Join } from "./screens/People.jsx";
import { Prices, Scams, Israeli, Checklists, PartnerSettings } from "./screens/Content.jsx";
import { cacheTrip, cachedTrip, queued, dropQueued, saveConflict, conflicts } from "./lib/offline.js";
import { Journal, ShareView, Compare, Reminders } from "./screens/PlanExtra.jsx";
import More from "./screens/More.jsx";

function route() {
  const raw = window.location.hash.replace(/^#/, "") || "/";
  const [path, qs] = raw.split("?");
  const parts = path.split("/").filter(Boolean);
  return { parts, ids: new URLSearchParams(qs || "").get("ids") || "" };
}

export default function App() {
  const [session, setSession] = useState(null);
  const [path, setPath] = useState(route);
  const [trip, setTrip] = useState(localTrip);
  const [banner, setBanner] = useState("");
  const [notice, setNotice] = useState(null);
  const [conflictRows, setConflictRows] = useState([]);

  useEffect(() => {
    const onHash = () => setPath(route());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!supabase || !session) return undefined;
    const channel = supabase.channel("trip-live").on("postgres_changes", { event: "*", schema: "public", table: "activities" }, () => {
      loadTrip(session).then((next) => next && setTrip(next));
    }).subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [session]);

  useEffect(() => {
    let cancel = false;
    if (!navigator.onLine) cachedTrip().then((row) => { if (!cancel && row) { setTrip(row); setBanner(`אין רשת · עודכן ${row.cachedAt || ""}`); } });
    conflicts().then(setConflictRows).catch(() => {});
    loadTrip(session).then((next) => {
      if (cancel) return;
      setTrip(next);
      cacheTrip(next).catch(() => {});
      setBanner(navigator.onLine ? "" : `אין רשת · עודכן ${next.cachedAt || ""}`);
    });
    function online() { setBanner(""); flush(); }
    function offline() { setBanner("אין רשת"); }
    window.addEventListener("online", online);
    window.addEventListener("offline", offline);
    function onToast(event) { setNotice(event.detail); setTimeout(() => setNotice(null), 5000); }
    window.addEventListener("dt-toast", onToast);
    return () => {
      cancel = true;
      window.removeEventListener("online", online);
      window.removeEventListener("offline", offline);
      window.removeEventListener("dt-toast", onToast);
    };
  }, [session]);

  async function flush() {
    if (!supabase) return;
    const items = await queued();
    for (const item of items) {
      const result = item.op === "delete"
        ? await supabase.from(item.table).delete().eq("id", item.row.id)
        : await supabase.from(item.table).upsert(item.row);
      if (result.error) await saveConflict({ id: item.id, local: item.row, message: result.error.message });
      else await dropQueued(item.id);
    }
  }

  function patchTrip(updater) {
    setTrip((prev) => updater(prev));
  }
  async function refresh() {
    const next = await loadTrip(session);
    if (next) setTrip(next);
  }

  const screen = path.parts[0] || "trips";
  const inTrip = screen === "trip";
  const section = path.parts[1] || "home";

  function go(hash) {
    window.location.hash = hash;
  }

  let body = <Trips session={session} onOpen={() => go("/trip")} />;
  if (!trip && screen !== "login") body = <p className="muted">טוען את הטיול…</p>;
  if (screen === "login") body = <Login session={session} onDone={() => go("/trips")} />;
  if (trip && inTrip && (section === "today" || section === "home" && path.parts.length === 1)) body = <Today trip={trip} />;
  if (trip && inTrip && section === "places") body = <Destinations trip={trip} onLodging={(slug) => go(`/trip/lodging/${slug}`)} />;
  if (trip && inTrip && section === "lodging") {
    body = <Lodging trip={trip} slug={path.parts[2] || "phuket"} onSlug={(slug) => go(`/trip/lodging/${slug}`)} />;
  }
  if (trip && inTrip && section === "days") body = <Itinerary trip={trip} session={session} onPatch={patchTrip} />;
  if (trip && inTrip && section === "money") body = <Expenses trip={trip} refresh={refresh} />;
  if (trip && inTrip && section === "visa") body = <Visa trip={trip} />;
  if (trip && inTrip && section === "category") body = <Category trip={trip} type={path.parts[2] || "lodging"} />;
  if (trip && inTrip && section === "records") body = <Records trip={trip} session={session} refresh={refresh} />;
  if (trip && inTrip && section === "map") body = <MapDay trip={trip} session={session} />;
  if (trip && inTrip && section === "people") body = <People trip={trip} session={session} refresh={refresh} />;
  if (trip && inTrip && section === "prices") body = <Prices trip={trip} session={session} slug={path.parts[2]} refresh={refresh} />;
  if (trip && inTrip && section === "scams") body = <Scams trip={trip} session={session} slug={path.parts[2]} refresh={refresh} />;
  if (trip && inTrip && section === "israeli") body = <Israeli trip={trip} session={session} slug={path.parts[2]} refresh={refresh} />;
  if (trip && inTrip && section === "lists") body = <Checklists trip={trip} session={session} refresh={refresh} />;
  if (trip && inTrip && section === "more") body = <More go={go} />;
  if (screen === "settings") body = <PartnerSettings />;
  if (screen === "join") body = <Join token={path.parts[1]} session={session} />;
  if (screen === "s") body = <ShareView token={path.parts[1]} />;
  if (trip && inTrip && section === "journal") body = <Journal trip={trip} session={session} refresh={refresh} />;
  if (trip && inTrip && section === "reminders") body = <Reminders trip={trip} session={session} refresh={refresh} />;
  if (trip && inTrip && section === "compare") body = <Compare trip={trip} ids={path.ids} />;

  return (
    <>
      <div className="liquid" aria-hidden="true" />
      <header className="top">
        <div className="brandrow">
          <p className="brand">Daily Traveling</p>
          <button type="button" className="text" onClick={() => go(inTrip ? "/trip/records" : "/login")}>{inTrip ? "רשומות" : (session ? "חשבון" : "כניסה")}</button>
        </div>
      </header>
      {banner ? <p className="offline-banner">{banner}</p> : null}
      {conflictRows.length ? <p className="offline-banner">קונפליקט: {conflictRows.length}</p> : null}
      {notice ? <p className="offline-banner">{notice.message} {notice.undo ? <button type="button" onClick={notice.undo}>בטל</button> : null}</p> : null}
      <div className="shell">
      <nav className="side">
        <button type="button" onClick={() => go("/trip/today")}>היום</button>
        <button type="button" onClick={() => go("/trip/places")}>יעדים</button>
        <button type="button" onClick={() => go("/trip/lodging/phuket")}>לינה</button>
        <button type="button" onClick={() => go("/trip/days")}>ימים</button>
        <button type="button" onClick={() => go("/trip/map")}>מפה</button>
        <button type="button" onClick={() => go("/trip/money")}>הוצאות</button>
        <button type="button" onClick={() => go("/trip/more")}>עוד</button>
      </nav>
      <main id="app" className={inTrip && (section === "places" || section === "days") ? "bleed" : ""}>{body}</main>
      </div>
      <nav className="dock">
        <button type="button" className={section === "today" || (inTrip && section === "home") ? "on" : ""} onClick={() => go("/trip/today")}>היום</button>
        <button type="button" className={section === "places" ? "on" : ""} onClick={() => go("/trip/places")}>יעדים</button>
        <button type="button" className={section === "lodging" ? "on" : ""} onClick={() => go("/trip/lodging/phuket")}>לינה</button>
        <button type="button" className={section === "days" ? "on" : ""} onClick={() => go("/trip/days")}>ימים</button>
        <button type="button" className={section === "more" ? "on" : ""} onClick={() => go("/trip/more")}>עוד</button>
      </nav>
    </>
  );
}
