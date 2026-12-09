import { useMemo, useState } from "react";
import ClusterMap from "../components/ClusterMap.jsx";
import { googleDirLinks, haversine } from "../lib/geo.js";
import { heDate } from "../lib/format.js";
import { canEdit, saveRow } from "../lib/edit.js";

export default function MapDay({ trip, session }) {
  const [day, setDay] = useState(trip.days?.[0]?.date || "");
  const [kind, setKind] = useState("all");
  const [dropId, setDropId] = useState("");
  const items = (trip.days || []).find((row) => row.date === day)?.items || [];
  const points = useMemo(() => items.filter((item) => !kind || kind === "all" || item.kind === kind).map((item, index) => ({
    id: item.id,
    lat: item.lat,
    lng: item.lng,
    title: item.text,
    detail: item.time || "",
    kind: item.kind,
    index,
  })), [items, kind]);
  const located = points.filter((point) => point.lat != null);
  const missing = points.filter((point) => point.lat == null);
  const links = googleDirLinks(located);
  let km = 0;
  for (let i = 1; i < located.length; i += 1) km += haversine(located[i - 1], located[i]) || 0;

  async function onPick(id) {
    if (!dropId || !canEdit(trip, session)) return;
    const marker = located.find((point) => point.id === id);
    if (!marker) return;
    await saveRow("activities", { id: dropId, lat: marker.lat, lng: marker.lng, geocode_status: "manual" });
    setDropId("");
  }

  return (
    <div className="stack">
      <div className="row">
        <select value={day || ""} onChange={(event) => setDay(event.target.value)} aria-label="יום">
          {(trip.stops || []).map((stop) => {
            const days = (trip.days || []).filter((row) => row.stop === stop.slug);
            if (!days.length) return null;
            return (
              <optgroup key={stop.slug} label={stop.name}>
                {days.map((row) => <option key={row.date} value={row.date}>{heDate(row.date)}</option>)}
              </optgroup>
            );
          })}
        </select>
        <select value={kind} onChange={(event) => setKind(event.target.value)}>
          <option value="all">הכל</option>
          <option value="go">מעבר</option>
          <option value="stay">לינה</option>
          <option value="do">יום</option>
          <option value="party">ערב</option>
        </select>
      </div>
      <div className="map-wrap"><ClusterMap points={located} onPick={(id) => setDropId("")} onMapClick={async (pos) => {
        if (!dropId || !canEdit(trip, session)) return;
        await saveRow("activities", { id: dropId, trip_id: trip.id, lat: pos.lat, lng: pos.lng, geocode_status: "manual" });
        setDropId("");
      }} /></div>
      <p className="muted">© OpenStreetMap contributors</p>
      {km ? <p>הערכה: <bdi className="num">{km.toFixed(1)}</bdi> ק״מ בין נקודות היום</p> : null}
      {links.map((href) => <a key={href} className="btn" href={href} target="_blank" rel="noreferrer">פתח את היום ב-Google Maps</a>)}
      <h2>ללא מיקום</h2>
      <ul className="plain">
        {missing.map((item) => (
          <li key={item.id}>
            {item.title}
            {canEdit(trip, session) ? <button type="button" className="btn" onClick={() => setDropId(item.id)}>סמן על המפה</button> : null}
          </li>
        ))}
      </ul>
      {dropId ? <p>עכשיו לוחצים על נקודה קיימת כדי להעתיק מיקום, או שאין עדיין נקודות ביום.</p> : null}
    </div>
  );
}
