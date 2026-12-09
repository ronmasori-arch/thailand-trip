import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase.js";
import { canEdit, removeRow, saveRow, toast } from "../lib/edit.js";
import { heLooseDate } from "../lib/format.js";
import { haversine } from "../lib/geo.js";

export function Journal({ trip, session, refresh }) {
  const [body, setBody] = useState("");
  return (
    <div className="stack">
      <h2>יומן</h2>
      {(trip.journal || []).length ? (trip.journal || []).map((row) => (
        <article key={row.id} className="card">
          <p>{row.body}</p>
          {canEdit(trip, session) ? <button type="button" className="btn" onClick={async () => { if (await removeRow("journal_entries", row)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
        </article>
      )) : <p>אין רשומות ביומן.</p>}
      {canEdit(trip, session) ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      {canEdit(trip, session) ? (
        <form className="card stack" onSubmit={async (event) => {
          event.preventDefault();
          const saved = await saveRow("journal_entries", { trip_id: trip.id, body, author: session.user.id });
          if (!saved) return;
          setBody("");
          toast("נשמר");
          refresh?.();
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

export function Reminders({ trip, session, refresh }) {
  const [text, setText] = useState("");
  const rows = trip.reminders || [];
  return (
    <div className="stack">
      <h2>תזכורות</h2>
      {rows.length ? rows.map((row) => (
        <article key={row.id} className="card">
          <p>{row.text || row.title}</p>
          {canEdit(trip, session) ? <button type="button" className="btn" onClick={async () => { if (await removeRow("reminders", row)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
        </article>
      )) : <p>אין תזכורות.</p>}
      {canEdit(trip, session) ? (
        <form className="card stack" onSubmit={async (event) => {
          event.preventDefault();
          if (!text.trim()) return;
          const saved = await saveRow("reminders", { trip_id: trip.id, text: text.trim(), due_at: new Date().toISOString() });
          if (!saved) return;
          setText("");
          toast("נשמר");
          refresh?.();
        }}>
          <label>תזכורת<input value={text} onChange={(event) => setText(event.target.value)} /></label>
          <button className="btn" type="submit">שמירה</button>
        </form>
      ) : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
    </div>
  );
}

function compareIds(ids) {
  const fromUrl = String(ids || "").split(",").map((item) => item.trim()).filter(Boolean);
  if (fromUrl.length) return fromUrl;
  try { return JSON.parse(localStorage.getItem("dt-compare") || "[]"); } catch { return []; }
}

export function Compare({ trip, ids }) {
  const order = compareIds(ids).map(String);
  const wanted = new Set(order);
  const found = [];
  for (const [slug, list] of Object.entries(trip.lodging || {})) {
    for (const hotel of list || []) if (wanted.has(String(hotel.id))) found.push({ ...hotel, slug });
  }
  const rows = order.map((id) => found.find((row) => String(row.id) === id)).filter(Boolean);
  return (
    <div className="stack">
      <h2>השוואה</h2>
      {rows.length ? null : <p>בחרו עד שלושה מלונות בעמוד הלינה וסמנו השוואה.</p>}
      <table>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              <td>{row.name}</td>
              <td><bdi className="num">{row.perNight}</bdi></td>
              <td><bdi className="num">{row.rating}</bdi></td>
              <td>{row.bedsNote}</td>
              <td>{heLooseDate(row.until)}</td>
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
