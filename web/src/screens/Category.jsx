import { useEffect, useState } from "react";
import { buildPartnerUrl, categories, partners } from "../lib/partners.js";
import { saveRow } from "../lib/edit.js";
import { forecast } from "../lib/weather.js";

export default function Category({ trip, type }) {
  const category = categories.find((item) => item.id === type) || categories[0];
  const slots = (partners[category.id] || []).filter((partner) => partner.enabled !== false);
  const today = trip.stops.find((stop) => stop.arriveOn <= new Date().toISOString().slice(0, 10) && stop.departOn > new Date().toISOString().slice(0, 10)) || trip.stops.find((stop) => stop.lodgingCount) || trip.stops[0];
  const query = { q: today?.name || trip.destination || "", checkin: today?.arriveOn || "", checkout: today?.departOn || "", adults: "2" };
  const placeKind = { restaurant: "restaurant", cafe: "cafe", sunset: "sunset", party: "party" }[category.id];
  const placeRows = (trip.places || []).filter((place) => !placeKind || place.kind === placeKind);
  const [sun, setSun] = useState("");
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState([]);
  useEffect(() => {
    if (category.id !== "sunset" || today?.lat == null) return;
    forecast(today.lat, today.lng, today.arriveOn || new Date().toISOString().slice(0, 10)).then((row) => {
      if (!row?.sunset) return;
      const when = new Date(row.sunset);
      when.setMinutes(when.getMinutes() - 45);
      setSun(`${String(row.sunset).slice(11, 16)} · להגיע עד ${when.toTimeString().slice(0, 5)}`);
    });
  }, [category.id, today?.lat, today?.lng, today?.arriveOn]);
  async function findPlace(event) {
    event.preventDefault();
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(search)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    setHits(await res.json());
  }
  const party = category.id === "party" ? trip.nye : [];
  const ideas = category.id === "tour" || category.id === "restaurant" || category.id === "cafe" || category.id === "sunset"
    ? trip.days.flatMap((day) => day.items.filter((item) => item.kind === "do").map((item) => item.text)).slice(0, 8)
    : [];

  return (
    <div className="stack">
      <section className="card">
        <p className="kicker">שותפים</p>
        <h2>{category.he}</h2>
        <p className="muted">מזהי השותפים ריקים בכוונה. הקישור הוא חיפוש פומבי, בלי פרמטר עמלה, עד שיוזן מזהה אמיתי.</p>
        {slots.length ? (
          <ul className="plain">
            {slots.map((partner) => (
              <li key={partner.id}>
                <a href={buildPartnerUrl(partner, query)} target="_blank" rel="noreferrer">{partner.name}</a>
                <span className="muted"> · קישור חיצוני · {partner.affiliateId ? "מזהה מוגדר" : "בלי מזהה שותף"}</span>
              </li>
            ))}
          </ul>
        ) : <p>אין תוכנית שותפים בקטגוריה הזו. המקומות נשארים במסלול.</p>}
        {placeRows.length ? (
          <ul className="plain">
            {placeRows.map((place) => (
              <li key={place.id}>
                {place.name}{place.source_url && place.rating != null ? ` · ${place.rating}` : ""}
                {category.id === "sunset" && sun ? <span> · שקיעה {sun}</span> : null}
                <button type="button" className="btn" onClick={() => saveRow("activities", { trip_id: trip.id, day: today?.arriveOn, title: place.name, kind: "do", lat: place.lat, lng: place.lng, position: 99 })}>הוסף ליום</button>
              </li>
            ))}
          </ul>
        ) : placeKind ? <p>אין עדיין מקומות שמורים בקטגוריה.</p> : null}
        <form className="stack" onSubmit={findPlace}>
          <label>חיפוש מקום<input value={search} onChange={(event) => setSearch(event.target.value)} /></label>
          <button className="btn" type="submit">חיפוש</button>
        </form>
        <ul className="plain">
          {hits.map((hit) => (
            <li key={hit.place_id}>
              {hit.display_name}
              <button type="button" className="btn" onClick={() => saveRow("places", { trip_id: trip.id, stop_id: today?.id, name: hit.display_name, kind: placeKind || "other", lat: Number(hit.lat), lng: Number(hit.lon), geocode_status: "ok" })}>שמור</button>
            </li>
          ))}
        </ul>
        <p className="muted">© OpenStreetMap contributors</p>
      </section>
      {party.length ? (
        <section className="card">
          <h2>סילבסטר, כפי שנשמר</h2>
          <ul className="plain">
            {party.map((item) => (
              <li key={item.name}>
                {item.url ? <a href={item.url} target="_blank" rel="noreferrer">{item.name}</a> : <strong>{item.name}</strong>}
                {item.meta ? <span className="muted"> · {item.meta}</span> : null}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {ideas.length ? (
        <section className="card">
          <h2>מהמסלול</h2>
          <ul className="plain">{ideas.map((text) => <li key={text}>{text}</li>)}</ul>
        </section>
      ) : null}
      {category.id === "flight" ? (
        <section className="card">
          {trip.stops.filter((stop) => stop.slug === "out" || stop.slug === "home").map((stop) => (
            <p key={stop.slug}>{stop.name}: {stop.line}</p>
          ))}
        </section>
      ) : null}
      {category.id === "transfer" ? (
        <section className="card">
          <ul className="plain">
            {trip.tasks.filter((task) => task.id.startsWith("ferry")).map((task) => <li key={task.id}>{task.text}</li>)}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
