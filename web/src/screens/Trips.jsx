import { useState } from "react";
import { heDate } from "../lib/format.js";
import { ensureProfile, supabase } from "../lib/supabase.js";
import thailand from "../data/thailand.json";

export default function Trips({ session, onOpen }) {
  const [title, setTitle] = useState("");
  const [destination, setDestination] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [extra, setExtra] = useState([]);
  const [note, setNote] = useState("");

  async function createTrip(event) {
    event.preventDefault();
    if (!session || !supabase) {
      setNote("קודם נכנסים עם קישור למייל.");
      return;
    }
    const profile = await ensureProfile(session);
    if (profile.error) {
      setNote(profile.error.message);
      return;
    }
    const { data, error } = await supabase.from("trips").insert({
      owner_id: session.user.id,
      title: title.trim(),
      destination: destination.trim(),
      start_date: start || null,
      end_date: end || null,
      member_ids: [session.user.id],
    }).select("id, title, destination, start_date, end_date").single();
    if (error) {
      setNote(error.message);
      return;
    }
    await supabase.from("trip_members").insert({
      trip_id: data.id,
      user_id: session.user.id,
      display_name: session.user.email,
      role: "owner",
    });
    setExtra((list) => [data, ...list]);
    setTitle("");
    setNote("הטיול נשמר.");
  }

  return (
    <div className="stack">
      <section className="card hero">
        <p className="kicker">הטיולים שלי</p>
        <h2>Daily Traveling</h2>
        <p className="muted">הטיול הראשון נטען מהנתונים שכבר באתר. שמירה לחשבון תעבוד אחרי הרצת ה־SQL וכניסה.</p>
      </section>
      <button type="button" className="card trip-row" onClick={onOpen}>
        <strong>{thailand.title}</strong>
        <span>{heDate(thailand.start)} – {heDate(thailand.end)}</span>
        <span className="muted">{thailand.members.map((member) => member.name).join(" · ")}</span>
      </button>
      {extra.map((trip) => (
        <article key={trip.id} className="card">
          <strong>{trip.title}</strong>
          <p className="muted">{trip.destination} · {heDate(trip.start_date)} – {heDate(trip.end_date)}</p>
        </article>
      ))}
      <form className="card stack" onSubmit={createTrip}>
        <h2>טיול חדש</h2>
        <label>שם<input required value={title} onChange={(event) => setTitle(event.target.value)} /></label>
        <label>יעד<input value={destination} onChange={(event) => setDestination(event.target.value)} /></label>
        <label>התחלה<input type="date" value={start} onChange={(event) => setStart(event.target.value)} /></label>
        <label>סיום<input type="date" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
        <button className="btn" type="submit">שמירה</button>
        {note ? <p className="muted">{note}</p> : null}
      </form>
    </div>
  );
}
