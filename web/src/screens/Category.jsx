import { useEffect, useState } from "react";
import { buildPartnerUrl, categories, partners } from "../lib/partners.js";
import { cityOf, currentStop, partnerContext } from "../lib/cities.js";
import { saveRow } from "../lib/edit.js";
import { forecast } from "../lib/weather.js";
import { heDate } from "../lib/format.js";

const TEXT = {
  restaurant: /מסעד|אוכל|restaurant|food|ארוח/i,
  cafe: /קפה|cafe|coffee/i,
  sunset: /שקיע|sunset|viewpoint|תצפית/i,
};

function clockMinus(value, minutes) {
  const match = String(value || "").match(/(\d{2}):(\d{2})/);
  if (!match) return "";
  let total = Number(match[1]) * 60 + Number(match[2]) - minutes;
  if (total < 0) total += 24 * 60;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export default function Category({ trip, type }) {
  const category = categories.find((item) => item.id === type) || categories[0];
  const slots = (partners[category.id] || []).filter((partner) => partner.enabled !== false);
  const stops = (trip.stops || []).filter((stop) => stop.slug !== "out" && stop.slug !== "home");
  const initial = currentStop(trip.stops);
  const [slug, setSlug] = useState(initial?.slug || stops[0]?.slug || "");
  const stop = stops.find((item) => item.slug === slug) || initial || stops[0];
  const query = partnerContext(stop, trip.stops);
  const placeKind = { restaurant: "restaurant", cafe: "cafe", sunset: "sunset", party: "party" }[category.id];
  const placeRows = (trip.places || []).filter((place) => place.kind !== "stop" && (!placeKind || place.kind === placeKind) && (!stop || !place.stop_id || place.stop_id === stop.id));
  const matcher = TEXT[category.id];
  const ideas = matcher
    ? (trip.days || []).filter((day) => day.stop === stop?.slug).flatMap((day) => day.items
      .filter((item) => matcher.test(item.text || ""))
      .map((item) => ({ ...item, date: day.date })))
    : [];
  const [sunByDate, setSunByDate] = useState({});
  const [search, setSearch] = useState("");
  const [hits, setHits] = useState([]);
  const point = stop?.lat != null ? stop : cityOf(stop);

  useEffect(() => {
    if (category.id !== "sunset" || point?.lat == null) return undefined;
    const dates = [...new Set(ideas.map((item) => item.date).filter(Boolean))];
    if (!dates.length && stop?.arriveOn) dates.push(stop.arriveOn);
    let dead = false;
    Promise.all(dates.map(async (date) => {
      const row = await forecast(point.lat, point.lng, date);
      const sunset = String(row?.sunset || "").slice(11, 16);
      return [date, sunset ? { sunset, arrive: clockMinus(sunset, 45) } : null];
    })).then((rows) => {
      if (!dead) setSunByDate(Object.fromEntries(rows.filter((row) => row[1])));
    });
    return () => { dead = true; };
  }, [category.id, point?.lat, point?.lng, stop?.slug, stop?.arriveOn, ideas.length]);

  async function findPlace(event) {
    event.preventDefault();
    const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(`${search} ${cityOf(stop).en}`)}`;
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    setHits(await res.json());
  }
  const party = category.id === "party" ? trip.nye : [];

  return (
    <div className="stack">
      <section className="card">
        <p className="kicker">שותפים</p>
        <h2>{category.he}</h2>
        <label>עיר
          <select value={stop?.slug || ""} onChange={(event) => setSlug(event.target.value)}>
            {stops.map((item) => <option key={item.slug} value={item.slug}>{item.name}</option>)}
          </select>
        </label>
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
                <button type="button" className="btn" onClick={() => saveRow("activities", { trip_id: trip.id, day: stop?.arriveOn, title: place.name, kind: "do", lat: place.lat, lng: place.lng, position: 99 })}>הוסף ליום</button>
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
              <button type="button" className="btn" onClick={() => saveRow("places", { trip_id: trip.id, stop_id: stop?.id, name: hit.display_name, kind: placeKind || "other", lat: Number(hit.lat), lng: Number(hit.lon), geocode_status: "ok" })}>שמור</button>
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
      {matcher ? (
        <section className="card">
          <h2>מהמסלול · {stop?.name}</h2>
          {ideas.length ? (
            <ul className="plain">
              {ideas.map((item) => {
                const sun = sunByDate[item.date];
                return (
                  <li key={item.id}>
                    <bdi className="num">{heDate(item.date)}</bdi> · {item.text}
                    {category.id === "sunset" && sun ? <span> · שקיעה <bdi className="num">{sun.sunset}</bdi> · להגיע עד <bdi className="num">{sun.arrive}</bdi></span> : null}
                  </li>
                );
              })}
            </ul>
          ) : <p>אין פריטים ליעד הזה.</p>}
        </section>
      ) : null}
      {category.id === "flight" ? (
        <section className="card">
          {trip.stops.filter((item) => item.slug === "out" || item.slug === "home").map((item) => (
            <p key={item.slug}>{item.name}: {item.line}</p>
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
