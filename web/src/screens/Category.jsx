import { buildPartnerUrl, categories, partners } from "../lib/partners.js";

export default function Category({ trip, type }) {
  const category = categories.find((item) => item.id === type) || categories[0];
  const slots = (partners[category.id] || []).filter((partner) => partner.enabled !== false);
  const today = trip.stops.find((stop) => stop.arriveOn <= new Date().toISOString().slice(0, 10) && stop.departOn > new Date().toISOString().slice(0, 10)) || trip.stops.find((stop) => stop.lodgingCount) || trip.stops[0];
  const query = { q: today?.name || trip.destination || "", checkin: today?.arriveOn || "", checkout: today?.departOn || "", adults: "2" };
  const placeKind = { restaurant: "restaurant", cafe: "cafe", sunset: "sunset", party: "party" }[category.id];
  const placeRows = (trip.places || []).filter((place) => !placeKind || place.kind === placeKind);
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
            {placeRows.map((place) => <li key={place.id}>{place.name}{place.source_url && place.rating != null ? ` · ${place.rating}` : ""}</li>)}
          </ul>
        ) : placeKind ? <p>אין עדיין מקומות שמורים בקטגוריה.</p> : null}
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
