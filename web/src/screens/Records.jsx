import { useState } from "react";
import { num } from "../lib/format.js";
import { canEdit, removeRow, saveRow, toast, validUrl } from "../lib/edit.js";
import { supabase } from "../lib/supabase.js";

const TYPES = [["lodging", "לינה"], ["tour", "סיור"], ["transfer", "הסעה"], ["flight", "טיסה"], ["car", "רכב"], ["insurance", "ביטוח"], ["restaurant", "מסעדה"], ["other", "אחר"]];
const STATUSES = [["idea", "רעיון"], ["booked", "הוזמן"], ["paid", "שולם"], ["cancelled", "בוטל"]];
const KINDS = [["restaurant", "מסעדה"], ["cafe", "בית קפה"], ["sunset", "שקיעה"], ["viewpoint", "תצפית"]];
const HE = Object.fromEntries([...TYPES, ...STATUSES, ...KINDS, ["party", "מסיבה"], ["stop", "יעד"]]);

function Editor({ title, children, onSubmit }) {
  return (
    <form className="card stack" onSubmit={onSubmit}>
      <h2>{title}</h2>
      {children}
      <button className="btn coral" type="submit">שמירה</button>
    </form>
  );
}

export default function Records({ trip, session, refresh }) {
  const editor = canEdit(trip, session);
  const [tab, setTab] = useState("bookings");
  const [form, setForm] = useState({ title: "", type: "lodging", status: "booked", price: "", currency: "THB", link: "" });
  const [doc, setDoc] = useState({ title: "", link: "" });
  const [place, setPlace] = useState({ name: "", kind: "restaurant", notes: "", link: "" });
  const [room, setRoom] = useState({ bookingId: "", name: "חדר", price: "" });

  function set(key, value) { setForm((prev) => ({ ...prev, [key]: value })); }

  async function saveBooking(event) {
    event.preventDefault();
    if (!form.title.trim()) return toast("חסר שם");
    if (form.link && !validUrl(form.link)) return toast("קישור לא תקין");
    const saved = await saveRow("bookings", {
      trip_id: trip.id, title: form.title.trim(), type: form.type, status: form.status,
      price: form.price === "" ? null : Number(form.price), currency: form.currency, link: form.link || null,
    });
    if (!saved) return;
    setForm({ ...form, title: "", price: "", link: "" });
    toast("נשמר");
    refresh?.();
  }

  async function saveDoc(event) {
    event.preventDefault();
    if (!doc.title.trim()) return toast("חסר שם");
    if (doc.link && !validUrl(doc.link)) return toast("קישור לא תקין");
    const saved = await saveRow("documents", { trip_id: trip.id, kind: "link", title: doc.title.trim(), link: doc.link || null });
    if (!saved) return;
    setDoc({ title: "", link: "" });
    toast("נשמר");
    refresh?.();
  }

  async function savePlace(event) {
    event.preventDefault();
    if (!place.name.trim()) return toast("חסר שם");
    if (place.link && !validUrl(place.link)) return toast("קישור לא תקין");
    const saved = await saveRow("places", { trip_id: trip.id, name: place.name.trim(), kind: place.kind, notes: place.notes || null, link: place.link || null });
    if (!saved) return;
    setPlace({ ...place, name: "", notes: "", link: "" });
    toast("נשמר");
    refresh?.();
  }

  async function openDoc(item) {
    if (item.link) { window.open(item.link, "_blank", "noopener"); return; }
    if (!item.file_path || !supabase) return toast("אין קובץ לפתיחה");
    const { data, error } = await supabase.storage.from("trip-docs").createSignedUrl(item.file_path, 120);
    if (error || !data?.signedUrl) return toast("לא ניתן לפתוח את הקובץ");
    window.open(data.signedUrl, "_blank", "noopener");
  }

  async function upload(event) {
    const file = event.target.files?.[0];
    if (!file || !supabase) return;
    const path = `${trip.id}/${crypto.randomUUID()}-${file.name}`;
    const { error } = await supabase.storage.from("trip-docs").upload(path, file);
    if (error) return toast("ההעלאה נכשלה");
    const saved = await saveRow("documents", { trip_id: trip.id, kind: "file", title: file.name, file_path: path, size_bytes: file.size });
    if (!saved) {
      await supabase.storage.from("trip-docs").remove([path]);
      return;
    }
    toast("הקובץ הועלה");
    refresh?.();
  }

  async function addRoom(event) {
    event.preventDefault();
    if (!room.bookingId) return;
    await saveRow("booking_rooms", { trip_id: trip.id, booking_id: room.bookingId, name: room.name, price: Number(room.price) || 0, currency: "THB" });
  }

  return (
    <div className="stack">
      {editor ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      <div className="chips">
        {["bookings", "documents", "places"].map((id) => (
          <button key={id} type="button" className={tab === id ? "chip on" : "chip"} onClick={() => setTab(id)}>{id === "bookings" ? "הזמנות" : id === "documents" ? "מסמכים" : "מקומות"}</button>
        ))}
      </div>
      {tab === "bookings" ? (
        <>
          <ul className="plain">
            {(trip.bookings || []).map((item) => (
              <li key={item.id}>
                <strong>{item.title}</strong> · {HE[item.status] || item.status} · {HE[item.type] || item.type}
                {item.price != null ? <> · <bdi className="num">{num(item.price)}</bdi> {item.currency}</> : null}
                {editor ? <button type="button" className="btn" onClick={async () => { if (await removeRow("bookings", item)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
              </li>
            ))}
          </ul>
          {editor ? (
            <Editor title="הזמנה" onSubmit={saveBooking}>
              <label>שם<input value={form.title} onChange={(event) => set("title", event.target.value)} required /></label>
              <label>סוג<select value={form.type} onChange={(event) => set("type", event.target.value)}>{TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>סטטוס<select value={form.status} onChange={(event) => set("status", event.target.value)}>{STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
              <label>מחיר<input inputMode="decimal" value={form.price} onChange={(event) => set("price", event.target.value)} /></label>
              <label>קישור<input value={form.link} onChange={(event) => set("link", event.target.value)} /></label>
            </Editor>
          ) : null}
          {editor ? (
            <form className="card stack" onSubmit={addRoom}>
              <h2>חלוקת חדרים</h2>
              <select value={room.bookingId} onChange={(event) => setRoom({ ...room, bookingId: event.target.value })}>
                <option value="">הזמנת לינה</option>
                {(trip.bookings || []).filter((item) => item.type === "lodging").map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </select>
              <input value={room.name} onChange={(event) => setRoom({ ...room, name: event.target.value })} />
              <input inputMode="decimal" placeholder="מחיר" value={room.price} onChange={(event) => setRoom({ ...room, price: event.target.value })} />
              <button className="btn" type="submit">הוסף חדר</button>
              <p className="muted">שני חדרים ב־600 ו־900 עם שלושה אנשים: הסכום 1500, והחלק לפי חדר נשמר כהוצאה בלחיצה הבאה.</p>
              <button type="button" className="btn" onClick={async () => {
                const rooms = (trip.rooms || []).filter((row) => row.booking_id === room.bookingId);
                const total = rooms.reduce((sum, row) => sum + Number(row.price || 0), 0);
                if (!total) return;
                await saveRow("expenses", { trip_id: trip.id, title: "חלוקת חדרים", amount: total, currency: "THB", split_mode: "shares" });
              }}>צור הוצאה</button>
            </form>
          ) : null}
        </>
      ) : null}
      {tab === "documents" ? (
        <>
          <ul className="plain">
            {(trip.documents || []).map((item) => (
              <li key={item.id}>
                <button type="button" className="btn" onClick={() => openDoc(item)}>{item.title}</button>
                {editor ? <button type="button" className="btn" onClick={async () => { if (await removeRow("documents", item)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
              </li>
            ))}
          </ul>
          {editor ? <Editor title="מסמך" onSubmit={saveDoc}><label>שם<input value={doc.title} onChange={(e) => setDoc({ ...doc, title: e.target.value })} required /></label><label>קישור<input value={doc.link} onChange={(e) => setDoc({ ...doc, link: e.target.value })} /></label></Editor> : null}
          {editor ? <label className="card">העלאת קובץ<input type="file" onChange={upload} /></label> : null}
        </>
      ) : null}
      {tab === "places" ? (
        <>
          <ul className="plain">
            {(trip.places || []).filter((item) => item.kind !== "stop").map((item) => (
              <li key={item.id}>
                <strong>{item.name}</strong> · {HE[item.kind] || item.kind || ""}
                {editor ? <button type="button" className="btn" onClick={async () => { if (await removeRow("places", item)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}
                {editor ? <button type="button" className="btn" onClick={async () => { const saved = await saveRow("votes", { trip_id: trip.id, entity: "place", entity_id: item.id, member_id: session.user.id, value: 1 }, { noId: true }); if (saved) toast("ההצבעה נשמרה"); }}>בעד</button> : null}
                {(trip.comments || []).filter((row) => row.entity === "place" && row.entity_id === item.id).map((row) => (
                  <p key={row.id}>{row.body} {editor && row.author === session?.user?.id ? <button type="button" className="btn" onClick={async () => { if (await removeRow("comments", row)) { toast("נמחק"); refresh?.(); } }}>מחק</button> : null}</p>
                ))}
                {editor ? <form onSubmit={async (event) => { event.preventDefault(); const body = new FormData(event.currentTarget).get("body"); if (!String(body || "").trim()) return; const saved = await saveRow("comments", { trip_id: trip.id, entity: "place", entity_id: item.id, body: String(body).trim(), author: session.user.id }); if (!saved) return; event.currentTarget.reset(); toast("נשמר"); refresh?.(); }}>
                  <input name="body" placeholder="תגובה" />
                  <button className="btn" type="submit">פרסום</button>
                </form> : null}
              </li>
            ))}
          </ul>
          {editor ? <Editor title="מקום" onSubmit={savePlace}>
            <label>שם<input value={place.name} onChange={(e) => setPlace({ ...place, name: e.target.value })} required /></label>
            <label>סוג<select value={place.kind} onChange={(e) => setPlace({ ...place, kind: e.target.value })}>{KINDS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>הערה<input value={place.notes} onChange={(e) => setPlace({ ...place, notes: e.target.value })} /></label>
          </Editor> : null}
        </>
      ) : null}
    </div>
  );
}
