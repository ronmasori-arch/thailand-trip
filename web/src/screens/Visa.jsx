import { useState } from "react";
import { addDays, daysBetween, heDate, todayIso } from "../lib/format.js";

const STORE = "thailand-platform-visa-entry";

export default function Visa({ trip }) {
  const [entry, setEntry] = useState(() => localStorage.getItem(STORE) || trip.visa.entry);
  const until = addDays(entry, trip.visa.days);
  const left = daysBetween(todayIso(), until);
  const overrun = daysBetween(until, trip.end);

  function change(value) {
    setEntry(value);
    localStorage.setItem(STORE, value);
  }

  return (
    <div className="stack">
      <section className={`card ${left <= 7 ? "warn" : ""}`}>
        <p className="kicker">פטור 30 יום לישראלים</p>
        <h2>{left >= 0 ? `נשארו ${left} ימים` : `הפטור נגמר לפני ${-left} ימים`}</h2>
        <p>כניסה <bdi className="num">{heDate(entry)}</bdi> · עד <bdi className="num">{heDate(until)}</bdi></p>
        <p className="muted">{trip.visa.note}</p>
        {overrun > 0 ? <p>הטיול רשום עד {heDate(trip.end)}, {overrun} ימים אחרי 30 הימים. צריך חותמת, או הארכת TM.7 לפני שהפטור נגמר.</p> : null}
        {left <= 7 && left >= 0 ? <p>תזכורת: להגיש TM.7 עכשיו, לפני תום הפטור.</p> : null}
        <label>תאריך כניסה לפי החותמת
          <input type="date" value={entry} onChange={(event) => change(event.target.value)} />
        </label>
      </section>
      <section className="card stack">
        <h2>מסמכים</h2>
        <p><a href="https://tdac.immigration.go.th/" target="_blank" rel="noreferrer">TDAC</a> · כרטיס כניסה דיגיטלי, עד 3 ימים לפני ההגעה.</p>
        <p><a href="https://www.immigration.go.th/en/?page_id=1890" target="_blank" rel="noreferrer">הארכת שהייה TM.7</a> · 1,900 ฿, שיקול דעת של הפקיד.</p>
        <p className="muted">משטרה 191 · משטרת תיירים 1155 · חילוץ 1669</p>
      </section>
    </div>
  );
}
