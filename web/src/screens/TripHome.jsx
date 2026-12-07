import { heDate } from "../lib/format.js";
import { categories } from "../lib/partners.js";
import ClusterMap from "../components/ClusterMap.jsx";

export default function TripHome({ trip, onStop, onCategory }) {
  const points = trip.stops
    .filter((stop) => stop.lat != null && stop.lng != null)
    .map((stop) => ({ id: stop.slug, lat: stop.lat, lng: stop.lng, title: stop.name, detail: `${heDate(stop.arriveOn)} – ${heDate(stop.departOn)}` }));

  return (
    <div className="stack">
      <section className="card hero">
        <p className="kicker">{trip.destination}</p>
        <h2>{trip.title}</h2>
        <p>{heDate(trip.start)} – {heDate(trip.end)}</p>
        <p className="muted">{trip.members.map((member) => member.name).join(" · ")}</p>
      </section>
      <div className="map-wrap">
        <ClusterMap points={points} />
      </div>
      <ol className="timeline">
        {trip.stops.map((stop) => (
          <li key={stop.slug}>
            <button type="button" className="card stop" onClick={() => onStop(stop.slug)}>
              <span className="when"><bdi className="num">{heDate(stop.arriveOn)}</bdi></span>
              <strong>{stop.name}</strong>
              <span className="muted">{stop.nights ? `${stop.nights} לילות` : "מעבר"} · {stop.line}</span>
              {stop.lodgingCount ? <span className="pill">{stop.lodgingCount} מקומות לינה</span> : null}
            </button>
          </li>
        ))}
      </ol>
      <section className="card">
        <h2>הזמנה לפי קטגוריה</h2>
        <div className="chips">
          {categories.map((category) => (
            <button key={category.id} type="button" className="chip" onClick={() => onCategory(category.id)}>{category.he}</button>
          ))}
        </div>
      </section>
    </div>
  );
}
