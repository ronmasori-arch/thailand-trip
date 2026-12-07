import { heDate } from "../lib/format.js";

const KIND = { go: "מעבר", stay: "לינה", do: "יום", party: "ערב" };

export default function Itinerary({ trip }) {
  const names = Object.fromEntries(trip.stops.map((stop) => [stop.slug, stop.name]));
  return (
    <div className="stack">
      {trip.days.map((day) => (
        <section key={day.date} className="card">
          <p className="kicker"><bdi className="num">{heDate(day.date)}</bdi> · {names[day.stop] || day.stop}</p>
          <ul className="day">
            {day.items.map((item) => (
              <li key={item.id}>
                {item.time ? <bdi className="num time">{item.time}</bdi> : null}
                <span className="kind">{KIND[item.kind] || item.kind}</span>
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
