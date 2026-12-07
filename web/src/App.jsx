import { useEffect, useState } from "react";
import thailand from "./data/thailand.json";
import { supabase } from "./lib/supabase.js";
import Login from "./screens/Login.jsx";
import Trips from "./screens/Trips.jsx";
import TripHome from "./screens/TripHome.jsx";
import Lodging from "./screens/Lodging.jsx";
import Itinerary from "./screens/Itinerary.jsx";
import Expenses from "./screens/Expenses.jsx";
import Visa from "./screens/Visa.jsx";
import Category from "./screens/Category.jsx";

function route() {
  const hash = window.location.hash.replace(/^#/, "") || "/";
  const parts = hash.split("/").filter(Boolean);
  return { parts };
}

export default function App() {
  const [session, setSession] = useState(null);
  const [path, setPath] = useState(route);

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

  const screen = path.parts[0] || "trips";
  const inTrip = screen === "trip";
  const section = path.parts[1] || "home";

  function go(hash) {
    window.location.hash = hash;
  }

  let body = <Trips session={session} onOpen={() => go("/trip")} />;
  if (screen === "login") body = <Login session={session} onDone={() => go("/trips")} />;
  if (inTrip && section === "home") {
    body = (
      <TripHome
        trip={thailand}
        onStop={(slug) => go(`/trip/lodging/${slug}`)}
        onCategory={(id) => go(`/trip/category/${id}`)}
      />
    );
  }
  if (inTrip && section === "lodging") {
    body = <Lodging trip={thailand} slug={path.parts[2] || "phuket"} onSlug={(slug) => go(`/trip/lodging/${slug}`)} />;
  }
  if (inTrip && section === "days") body = <Itinerary trip={thailand} />;
  if (inTrip && section === "money") body = <Expenses trip={thailand} />;
  if (inTrip && section === "visa") body = <Visa trip={thailand} />;
  if (inTrip && section === "category") body = <Category trip={thailand} type={path.parts[2] || "lodging"} />;

  return (
    <>
      <div className="sky" aria-hidden="true">
        <div className="orb a" />
        <div className="orb b" />
      </div>
      <header className="top">
        <div className="brandrow">
          <p className="brand">Daily Traveling</p>
          <button type="button" className="text" onClick={() => go("/login")}>{session ? "חשבון" : "כניסה"}</button>
        </div>
        <h1>טיולים</h1>
      </header>
      <main id="app">{body}</main>
      <nav className="dock">
        <button type="button" className={screen === "trips" ? "on" : ""} onClick={() => go("/trips")}>טיולים</button>
        <button type="button" className={inTrip && section === "home" ? "on" : ""} onClick={() => go("/trip")}>מסלול</button>
        <button type="button" className={section === "lodging" ? "on" : ""} onClick={() => go("/trip/lodging/phuket")}>לינה</button>
        <button type="button" className={section === "days" ? "on" : ""} onClick={() => go("/trip/days")}>ימים</button>
        <button type="button" className={section === "money" ? "on" : ""} onClick={() => go("/trip/money")}>הוצאות</button>
        <button type="button" className={section === "visa" ? "on" : ""} onClick={() => go("/trip/visa")}>ויזה</button>
      </nav>
    </>
  );
}
