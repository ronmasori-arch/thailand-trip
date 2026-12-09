import { useEffect, useState } from "react";
import { heDate, todayIso } from "../lib/format.js";
import { forecast } from "../lib/weather.js";
import { googleDirLinks } from "../lib/geo.js";

export default function Today({ trip }) {
  const today = todayIso();
  const covering = (trip.stops || []).filter((item) => item.arriveOn && item.departOn && item.arriveOn <= today && item.departOn >= today);
  const stop = covering.find((item) => item.arriveOn < today) || covering[0] || trip.stops.find((item) => item.arriveOn > today) || trip.stops[0];
  const day = (trip.days || []).find((row) => row.date === today)
    || (trip.days || []).find((row) => row.date >= today)
    || trip.days?.[0];
  const [weather, setWeather] = useState(null);
  useEffect(() => {
    if (!stop?.lat || !day?.date) return;
    forecast(stop.lat, stop.lng, day.date).then(setWeather);
  }, [stop?.lat, stop?.lng, day?.date]);
  const items = [...(day?.items || [])].filter((item) => String(item.text || "").trim()).sort((a, b) => (a.time || "99:99").localeCompare(b.time || "99:99"));
  const next = items.find((item) => item.time && item.time >= new Date().toTimeString().slice(0, 5)) || items[0];
  const links = googleDirLinks(items.map((item) => ({ lat: item.lat, lng: item.lng })).filter((p) => p.lat != null));
  const stopLink = stop?.lat != null ? googleDirLinks([stop])[0] : "";
  const visaLeft = trip.visa?.until ? Math.round((new Date(trip.visa.until) - new Date(today)) / 86400000) : null;
  return (
    <div className="stack">
      <section className="card">
        <p className="eyebrow">היום</p>
        <h2>{stop?.name || "הטיול"}</h2>
        <p>{day ? heDate(day.date) : "אין יום בטווח"}</p>
        {visaLeft != null ? <p>נותרו <bdi className="num">{visaLeft}</bdi> ימים בפטור</p> : null}
      </section>
      <section className="card">
        <h2>מזג אוויר</h2>
        {weather ? (
          <p>
            <bdi className="num">{weather.min}</bdi>–<bdi className="num">{weather.max}</bdi>°
            · גשם <bdi className="num">{weather.rain}</bdi>%
            · זריחה {String(weather.sunrise || "").slice(11, 16)}
            · שקיעה {String(weather.sunset || "").slice(11, 16)}
            <span className="muted"> · נכון ל־{weather.fetchedAt?.slice(0, 16).replace("T", " ")}</span>
          </p>
        ) : <p className="muted">אין תחזית בלי קואורדינטות או רשת.</p>}
        <p className="muted">מזג אוויר: Open-Meteo (CC BY 4.0)</p>
      </section>
      <section className="card">
        <h2>הפריטים</h2>
        <ul className="plain">
          {items.map((item) => (
            <li key={item.id}>
              {item.time ? <bdi className="num">{item.time}</bdi> : null} {item.text}
            </li>
          ))}
        </ul>
        <div className="row">
          {next && stopLink ? <a className="btn" href={stopLink} target="_blank" rel="noreferrer">נווט</a> : null}
        </div>
        {links.map((href) => <a key={href} className="btn" href={href} target="_blank" rel="noreferrer">פתח את היום ב-Google Maps</a>)}
      </section>
      {(trip.places || []).some((place) => (place.tags || []).includes("indoor")) && weather?.rain > 50 ? (
        <section className="card"><h2>חלופה לגשם</h2><p>יש מקומות מסומנים כמקורים.</p></section>
      ) : null}
      {(trip.reminders || []).map((row) => <p key={row.id}>{row.text}</p>)}
      {(trip.scams || []).length ? (
        <section className="card">
          <h2>התראות בעיר</h2>
          {trip.scams.filter((row) => !stop || row.stop_id === stop.id).map((row) => (
            <p key={row.id}><strong>{row.title}</strong> · {row.how_to_avoid}</p>
          ))}
        </section>
      ) : null}
    </div>
  );
}
