import { useState } from "react";
import { supabase } from "../lib/supabase.js";
import { canEdit } from "../lib/edit.js";

async function sha256(value) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export default function People({ trip, session }) {
  const [role, setRole] = useState("editor");
  const [email, setEmail] = useState("");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const owner = canEdit(trip, session) && (trip.source !== "db" || trip.ownerId === session?.user?.id);

  async function invite(event) {
    event.preventDefault();
    if (!owner) return;
    const token = crypto.randomUUID() + crypto.randomUUID();
    const tokenHash = await sha256(token);
    const row = {
      id: crypto.randomUUID(),
      trip_id: trip.id,
      email: email || null,
      role,
      token_hash: tokenHash,
      expires_at: new Date(Date.now() + 14 * 86400000).toISOString(),
    };
    if (supabase) {
      const { error } = await supabase.from("trip_invites").insert(row);
      if (error) {
        setNote(error.message);
        return;
      }
    }
    setLink(`${window.location.origin}${window.location.pathname}#/join/${token}`);
    setNote("ממתין");
  }

  async function share() {
    const token = crypto.randomUUID();
    const tokenHash = await sha256(token);
    if (supabase) {
      const { error } = await supabase.from("trip_shares").insert({ trip_id: trip.id, token_hash: tokenHash });
      if (error) return setNote(error.message);
    }
    setLink(`${window.location.origin}${window.location.pathname}#/s/${token}`);
  }

  return (
    <div className="stack">
      <section className="card">
        <h2>חברים</h2>
        <ul className="plain">
          {(trip.members || []).map((member) => <li key={member.id}>{member.name} · {{ owner: "בעלים", member: "עורך", editor: "עורך", viewer: "צופה" }[member.role] || member.role}</li>)}
        </ul>
      </section>
      {owner ? (
        <form className="card stack" onSubmit={invite}>
          <h2>הזמנה</h2>
          <label>אימייל<input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label>
          <label>תפקיד
            <select value={role} onChange={(event) => setRole(event.target.value)}>
              <option value="editor">עורך</option>
              <option value="viewer">צופה</option>
            </select>
          </label>
          <button className="btn coral" type="submit">צור קישור</button>
          <button className="btn" type="button" onClick={share}>קישור צפייה</button>
          {link ? <p><a href={link}>{link}</a></p> : null}
          {note ? <p className="muted">{note}</p> : null}
        </form>
      ) : session ? <p className="muted">רק הבעלים מזמין.</p> : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
    </div>
  );
}

export function Join({ token, session }) {
  const [note, setNote] = useState("");
  async function accept() {
    if (!session || !supabase) {
      window.location.hash = "/login";
      return;
    }
    const { data, error } = await supabase.functions.invoke("accept-invite", { body: { token } });
    setNote(error ? (data?.error || error.message) : "הצטרפת לטיול");
  }
  return (
    <section className="card stack">
      <h2>הצטרפות לטיול</h2>
      {session ? <button className="btn coral" type="button" onClick={accept}>הצטרפות</button> : <a className="btn" href="#/login">כניסה</a>}
      {note ? <p>{note}</p> : null}
    </section>
  );
}
