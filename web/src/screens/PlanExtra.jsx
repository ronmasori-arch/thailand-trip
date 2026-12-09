import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { canEdit, saveRow } from "../lib/edit.js";
import { haversine } from "../lib/geo.js";

export function Journal({ trip, session }) {
  const [body, setBody] = useState("");
  return (
    <div className="stack">
      <h2>יומן</h2>
      {(trip.journal || []).map((row) => <article key={row.id} className="card"><p>{row.body}</p></article>)}
      {canEdit(trip, session) ? (
        <form className="card stack" onSubmit={async (event) => {
          event.preventDefault();
          await saveRow("journal_entries", { trip_id: trip.id, body, author: session.user.id });
          setBody("");
        }}>
          <label>רשומה<textarea value={body} onChange={(event) => setBody(event.target.value)} /></label>
          <button className="btn" type="submit">שמירה</button>
        </form>
      ) : null}
    </div>
  );
}

export function ShareView({ token }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    if (!supabase) return;
    supabase.functions.invoke("shared-trip", { body: { token } }).then(({ data: body, error: err }) => {
      if (err || body?.error) setError("הקישור לא נמצא");
      else setData(body);
    });
  }, [token]);
  if (error) return <p>{error}</p>;
  if (!data) return <p>טוען…</p>;
  return (
    <div className="stack">
      <h2>מסלול לקריאה</h2>
      {(data.stops || []).map((stop) => <p key={stop.slug}>{stop.name} · {stop.arrive_on}</p>)}
      {(data.activities || []).map((item, index) => <p key={index}>{item.day} {item.start_time} {item.title}</p>)}
    </div>
  );
}

export function Compare({ trip, ids }) {
  const wanted = new Set((ids || "").split(",").filter(Boolean));
  const rows = [];
  for (const [slug, list] of Object.entries(trip.lodging || {})) {
    for (const hotel of list) if (wanted.has(hotel.id)) rows.push({ ...hotel, slug });
  }
  return (
    <div className="stack">
      <h2>השוואה</h2>
      <table>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.name}</td>
              <td><bdi className="num">{row.perNight}</bdi></td>
              <td><bdi className="num">{row.rating}</bdi></td>
              <td>{row.bedsNote}</td>
              <td>{row.until || ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <a className="btn" href="#/trip/lodging/phuket">חזרה</a>
    </div>
  );
}

export function distanceToPlan(hotel, points) {
  const dists = points.map((point) => haversine(hotel, point)).filter((value) => value != null);
  if (!dists.length) return null;
  return dists.reduce((sum, value) => sum + value, 0) / dists.length;
}
