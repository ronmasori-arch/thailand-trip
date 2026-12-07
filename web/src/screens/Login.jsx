import { useState } from "react";
import { supabase } from "../lib/supabase.js";

export default function Login({ session, onDone }) {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event) {
    event.preventDefault();
    if (!supabase) {
      setMessage("חסרים פרטי החיבור.");
      return;
    }
    setBusy(true);
    setMessage("");
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    setMessage(error ? error.message : "נשלח קישור למייל. פותחים אותו בטלפון הזה.");
  }

  async function signOut() {
    await supabase?.auth.signOut();
    onDone();
  }

  return (
    <section className="card">
      <p className="kicker">כניסה</p>
      <h2>קישור למייל</h2>
      {session ? (
        <>
          <p>מחוברים כ־<bdi>{session.user.email}</bdi></p>
          <button type="button" className="btn" onClick={signOut}>יציאה</button>
        </>
      ) : (
        <form onSubmit={submit} className="stack">
          <label>
            אימייל
            <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} />
          </label>
          <button className="btn coral" type="submit" disabled={busy}>{busy ? "שולח…" : "שליחת קישור"}</button>
        </form>
      )}
      {message ? <p className="muted">{message}</p> : null}
      <p className="muted">צריך לאשר בסופאבייס את כתובת האתר ברשימת ההפניות של Auth, אחרת הקישור לא ייפתח.</p>
    </section>
  );
}
