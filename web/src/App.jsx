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

function route() {
  const hash = window.location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  return { parts };
}

export default function App() {
  const [session, setSession] = useState(null);
  const [path, setPath] = useState(route);
  const [trip, setTrip] = useState(localTrip);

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
    let cancel = false;
    loadTrip(session).then((next) => { if (!cancel) setTrip(next); });
    return () => { cancel = true; };
  }, [session]);

  const screen = path.parts[0] || "trips";
  const inTrip = screen === "trip";
  const section = path.parts[1] || "home";

  function go(hash) {
    window.location.hash = hash;
  }

  let body = <Trips session={session} onOpen={() => go("/trip")} />;
  if (!trip && screen !== "login") body = <p className="muted">טוען את הטיול…</p>;
  if (screen === "login") body = <Login session={session} onDone={() => go("/trips")} />;
  if (trip && inTrip && section === "home") body = <Destinations trip={trip} onLodging={(slug) => go(`/trip/lodging/${slug}`)} />;
  if (trip && inTrip && section === "lodging") {
    body = <Lodging trip={trip} slug={path.parts[2] || "phuket"} onSlug={(slug) => go(`/trip/lodging/${slug}`)} />;
  }
  if (trip && inTrip && section === "days") body = <Itinerary trip={trip} />;
  if (trip && inTrip && section === "money") body = <Expenses trip={trip} />;
  if (trip && inTrip && section === "visa") body = <Visa trip={trip} />;
  if (trip && inTrip && section === "category") body = <Category trip={trip} type={path.parts[2] || "lodging"} />;
  if (trip && inTrip && section === "records") body = <Records trip={trip} />;

  return (
    <>
      <div className="liquid" aria-hidden="true" />
      <header className="top">
        <div className="brandrow">
          <p className="brand">Daily Traveling</p>
          <button type="button" className="text" onClick={() => go(inTrip ? "/trip/records" : "/login")}>{inTrip ? "רשומות" : (session ? "חשבון" : "כניסה")}</button>
        </div>
      </header>
      <main id="app" className={inTrip && (section === "home" || section === "days") ? "bleed" : ""}>{body}</main>
      <nav className="dock">
        <button type="button" className={screen === "trips" ? "on" : ""} onClick={() => go("/trips")}>טיולים</button>
        <button type="button" className={inTrip && section === "home" ? "on" : ""} onClick={() => go("/trip")}>יעדים</button>
        <button type="button" className={section === "lodging" ? "on" : ""} onClick={() => go("/trip/lodging/phuket")}>לינה</button>
        <button type="button" className={section === "days" ? "on" : ""} onClick={() => go("/trip/days")}>ימים</button>
        <button type="button" className={section === "money" ? "on" : ""} onClick={() => go("/trip/money")}>הוצאות</button>
        <button type="button" className={section === "visa" ? "on" : ""} onClick={() => go("/trip/visa")}>ויזה</button>
      </nav>
    </>
  );
}
