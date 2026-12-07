import { num } from "../lib/format.js";

export default function Records({ trip }) {
  return (
    <div className="stack">
      <section className="card">
        <p className="eyebrow">הזמנות</p>
        <ul className="plain">
          {(trip.bookings || []).map((item) => (
            <li key={item.id}>
              <strong>{item.title}</strong>
              <span className="muted"> · {item.status} · {item.type}</span>
              {item.price != null ? <span> · <bdi className="num">{num(item.price)}</bdi> {item.currency}</span> : null}
              {item.link ? <> · <a href={item.link} target="_blank" rel="noreferrer">קישור</a></> : null}
            </li>
          ))}
        </ul>
        {(trip.bookings || []).length ? null : <p className="muted">אין הזמנות בטעינה הזו.</p>}
      </section>
      <section className="card">
        <p className="eyebrow">מסמכים</p>
        <ul className="plain">
          {(trip.documents || []).map((item) => (
            <li key={item.id}><a href={item.link} target="_blank" rel="noreferrer">{item.title}</a></li>
          ))}
        </ul>
        {(trip.documents || []).length ? null : <p className="muted">קישורי מסמכים מופיעים אחרי כניסה, כשהם שמורים בחשבון.</p>}
      </section>
      <section className="card">
        <p className="eyebrow">מקומות</p>
        <ul className="plain">
          {(trip.places || []).map((item) => (
            <li key={item.id}>
              {item.link ? <a href={item.link} target="_blank" rel="noreferrer">{item.name}</a> : <strong>{item.name}</strong>}
              {item.notes ? <span className="muted"> · {item.notes}</span> : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
