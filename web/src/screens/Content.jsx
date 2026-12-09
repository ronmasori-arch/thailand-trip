import { useState } from "react";
import { canEdit, removeRow, saveRow, toast, validUrl } from "../lib/edit.js";
import { forecast } from "../lib/weather.js";
import { partners, setAffiliate, affiliateOverrides, buildPartnerUrl } from "../lib/partners.js";

function SourceForm({ table, tripId, stopId, extra, editor, onSaved }) {
  const [item, setItem] = useState("");
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState("unverified");
  const [note, setNote] = useState("");
  if (!editor) return null;
  async function submit(event) {
    event.preventDefault();
    if (!item.trim()) return setNote("חסר שם");
    if (!validUrl(url)) return setNote("חסר קישור מקור");
    const saved = await saveRow(table, {
      trip_id: tripId,
      stop_id: stopId || null,
      source_url: url.trim(),
      verified_on: status === "verified" ? new Date().toISOString().slice(0, 10) : null,
      status,
      ...extra(item.trim(), url.trim()),
    });
    if (!saved) return setNote("השמירה נכשלה");
    setItem("");
    setUrl("");
    setNote("");
    toast("נשמר");
    onSaved?.();
  }
  return (
    <form className="card stack" onSubmit={submit}>
      <label>שם<input value={item} onChange={(event) => setItem(event.target.value)} required /></label>
      <label>מקור<input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" required /></label>
      <label>סטטוס
        <select value={status} onChange={(event) => setStatus(event.target.value)}>
          <option value="unverified">לא מאומת</option>
          <option value="verified">מאומת</option>
        </select>
      </label>
      <button className="btn" type="submit">הוסף</button>
      {note ? <p className="muted">{note}</p> : null}
    </form>
  );
}

function sourcedNote(row) {
  if (row.source_url) return null;
  return <p className="muted">בלי מקור — לא מוצג כמידע</p>;
}

function RowTools({ editor, row, table, onSaved }) {
  if (!editor) return null;
  return (
    <button type="button" className="btn" onClick={async () => { if (await removeRow(table, row)) { toast("נמחק"); onSaved?.(); } }}>מחק</button>
  );
}

export function Prices({ trip, session, slug, refresh }) {
  const stop = trip.stops.find((item) => item.slug === slug) || trip.stops[0];
  const rows = (trip.prices || []).filter((row) => !stop || row.stop_id === stop.id);
  const verified = rows.filter((row) => row.status === "verified");
  const rest = rows.filter((row) => row.status !== "verified");
  return (
    <div className="stack">
      <h2>מחירים מקומיים · {stop?.name}</h2>
      {!rows.length ? <p>אין עדיין מחירים מאומתים ליעד</p> : null}
      {[...verified, ...rest].map((row) => (
        <article key={row.id} className="card">
          <strong>{row.item}</strong>
          {sourcedNote(row)}
          {row.source_url ? (row.status === "verified" ? <p>מאומת · נכון ל־{row.verified_on} · <a href={row.source_url}>{row.source_url}</a></p> : <p className="muted">לא מאומת · <a href={row.source_url}>{row.source_url}</a></p>) : null}
          <RowTools editor={canEdit(trip, session)} row={row} table="local_prices" onSaved={refresh} />
          {row.source_url && row.price_min != null ? <p><bdi className="num">{row.price_min}</bdi>–<bdi className="num">{row.price_max}</bdi> {row.currency}</p> : null}
        </article>
      ))}
      {canEdit(trip, session) ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      <SourceForm table="local_prices" tripId={trip.id} stopId={stop?.id} editor={canEdit(trip, session)} onSaved={refresh} extra={(item) => ({ item, currency: "THB" })} />
    </div>
  );
}

export function Scams({ trip, session, slug, refresh }) {
  const stop = trip.stops.find((item) => item.slug === slug) || trip.stops[0];
  const rows = [...(trip.scams || [])].filter((row) => row.stop_id === stop?.id).sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]));
  return (
    <div className="stack">
      <h2>אזהרות · {stop?.name}</h2>
      {!rows.length ? <p>אין אזהרות שמורות ליעד</p> : null}
      {rows.map((row) => (
        <article key={row.id} className="card">
          <strong>{row.title}</strong>
          {row.source_url ? <><p>{row.description}</p><p>איך נמנעים: {row.how_to_avoid}</p></> : null}
          {sourcedNote(row)}
          {row.source_url ? (row.status === "verified" ? <a href={row.source_url}>{row.verified_on}</a> : <p className="muted">לא מאומת · <a href={row.source_url}>{row.source_url}</a></p>) : null}
          <RowTools editor={canEdit(trip, session)} row={row} table="scam_warnings" onSaved={refresh} />
        </article>
      ))}
      {canEdit(trip, session) ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      <SourceForm table="scam_warnings" tripId={trip.id} stopId={stop?.id} editor={canEdit(trip, session)} onSaved={refresh} extra={(item) => ({ title: item, severity: "medium", how_to_avoid: "" })} />
    </div>
  );
}

export function Israeli({ trip, session, slug, refresh }) {
  const stop = trip.stops.find((item) => item.slug === slug) || trip.stops[0];
  const rows = (trip.israeli || []).filter((row) => row.stop_id === stop?.id);
  const advisory = (trip.advisories || [])[0];
  const [sun, setSun] = useState(null);
  async function shabbat() {
    if (!stop?.lat) return;
    const friday = nextFriday();
    const weather = await forecast(stop.lat, stop.lng, friday);
    setSun(weather?.sunset ? String(weather.sunset).slice(11, 16) : "");
  }
  return (
    <div className="stack">
      {advisory ? (
        <section className="card">
          <h2>אזהרת מסע · רמה {advisory.level}</h2>
          <p>נכון ל־{advisory.as_of}</p>
          {advisory.source_url ? <a href={advisory.source_url}>מקור רשמי</a> : null}
        </section>
      ) : null}
      <h2>חב״ד וכשר · {stop?.name}</h2>
      {!rows.length ? <p>אין רשומות. אפשר להוסיף עם מקור.</p> : null}
      {rows.map((row) => (
        <article key={row.id} className="card">
          <strong>{row.name}</strong>
          {row.phone ? <p><a href={`tel:${row.phone}`}>{row.phone}</a></p> : null}
          {row.address ? <p><a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(row.address)}`}>{row.address}</a></p> : null}
          {sourcedNote(row)}
          {row.source_url ? (row.status === "verified" ? <a href={row.source_url}>{row.verified_on}</a> : <p className="muted">לא מאומת · <a href={row.source_url}>{row.source_url}</a></p>) : null}
          <RowTools editor={canEdit(trip, session)} row={row} table="israeli_services" onSaved={refresh} />
        </article>
      ))}
      <button type="button" className="btn" onClick={shabbat}>שקיעה ביום שישי</button>
      {sun ? <p>שקיעה {sun}</p> : null}
      {canEdit(trip, session) ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      <SourceForm table="israeli_services" tripId={trip.id} stopId={stop?.id} editor={canEdit(trip, session)} onSaved={refresh} extra={(item) => ({ name: item, kind: "chabad" })} />
    </div>
  );
}

function nextFriday() {
  const date = new Date();
  const add = (5 - date.getDay() + 7) % 7;
  date.setDate(date.getDate() + add);
  return date.toISOString().slice(0, 10);
}

export function Checklists({ trip, session, refresh }) {
  const [title, setTitle] = useState("");
  async function add(event) {
    event.preventDefault();
    if (!canEdit(trip, session) || !title.trim()) return;
    const list = await saveRow("checklists", { trip_id: trip.id, title: title.trim(), kind: "todo" });
    if (!list) return;
    const item = await saveRow("checklist_items", { trip_id: trip.id, checklist_id: list.id, text: "פריט", position: 0 });
    if (!item) return;
    setTitle("");
    toast("נשמר");
    refresh?.();
  }
  return (
    <div className="stack">
      <h2>רשימות</h2>
      {(trip.checklists || []).length ? (trip.checklists || []).map((list) => (
        <article key={list.id} className="card">
          <strong>{list.title}</strong>
          {canEdit(trip, session) ? <button type="button" className="btn" onClick={async () => { if (await removeRow("checklists", list)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
          <ul className="plain">
            {(trip.checklistItems || []).filter((item) => item.checklist_id === list.id).map((item) => (
              <li key={item.id}>
                <label className="check"><input type="checkbox" checked={!!item.done} onChange={async () => { if (await saveRow("checklist_items", { id: item.id, done: !item.done }, { update: true })) refresh?.(); }} /> {item.text}</label>
                {canEdit(trip, session) ? <button type="button" className="btn" onClick={async () => { if (await removeRow("checklist_items", item)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
              </li>
            ))}
          </ul>
        </article>
      )) : <p>אין רשימות.</p>}
      {canEdit(trip, session) ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      {canEdit(trip, session) ? (
        <form className="card stack" onSubmit={add}>
          <label>שם<input value={title} onChange={(event) => setTitle(event.target.value)} /></label>
          <button className="btn" type="submit">רשימה ריקה</button>
        </form>
      ) : null}
    </div>
  );
}

export function PartnerSettings() {
  const [note, setNote] = useState("");
  const flat = Object.values(partners).flat();
  return (
    <form className="stack" onSubmit={(event) => { event.preventDefault(); setNote("נשמר במכשיר. ריק = בלי פרמטר מעקב."); }}>
      <h2>מזהי שותפים</h2>
      {flat.filter((partner) => partner.enabled !== false).filter((partner, index, list) => list.findIndex((item) => item.name === partner.name) === index).map((partner) => (
        <label key={partner.id}>{partner.name}
          <input defaultValue={affiliateOverrides()[partner.id] || ""} onChange={(event) => setAffiliate(partner.id, event.target.value.trim())} />
        </label>
      ))}
      <p className="muted">דוגמה: {buildPartnerUrl(partners.lodging[0], { q: "Phuket", checkin: "2026-12-06", checkout: "2026-12-09", adults: "2" })}</p>
      <button className="btn" type="submit">שמירה</button>
      {note ? <p>{note}</p> : null}
    </form>
  );
}
