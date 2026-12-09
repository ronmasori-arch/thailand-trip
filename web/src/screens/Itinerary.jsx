import { useEffect, useRef, useState } from "react";
import { heDate, todayIso } from "../lib/format.js";
import { gsapWithScroll, reducedMotion } from "../lib/motion.js";
import { canEdit, removeRow, saveRow, toast, validUrl } from "../lib/edit.js";
import { haversine } from "../lib/geo.js";

const KIND = { go: "מעבר", stay: "לינה", do: "יום", party: "ערב" };

function byDate(days) {
  return [...(days || [])].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
}

export default function Itinerary({ trip, session, onPatch }) {
  const editor = canEdit(trip, session);
  const days = byDate(trip.days);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const [dayDate, setDayDate] = useState(() => days.find((row) => row.date >= todayIso())?.date || days[0]?.date || "");
  const day = days.find((row) => row.date === dayDate) || days[0];
  function putItem(saved, removeId) {
    onPatch?.((prev) => {
      const next = byDate(prev.days).map((row) => ({ ...row, items: row.items.filter((item) => item.id !== removeId && item.id !== saved?.id) }));
      if (!saved) return { ...prev, days: next };
      const target = next.find((row) => row.date === saved.day) || next[0];
      if (target) target.items = [...target.items, { id: saved.id, time: saved.start_time, kind: saved.kind, text: saved.title, position: saved.position, link: saved.link }];
      target?.items.sort((a, b) => (a.position ?? 0) - (b.position ?? 0));
      return { ...prev, days: next };
    });
  }
  async function add(event) {
    event.preventDefault();
    const name = title.trim();
    if (!name) return setNote("חסר שם");
    if (link && !validUrl(link)) return setNote("קישור לא תקין");
    const saved = await saveRow("activities", {
      trip_id: trip.id,
      day: day?.date,
      start_time: time,
      kind: "do",
      title: name,
      link: link || null,
      position: (day?.items?.length || 0) + 1,
    });
    if (!saved) return setNote("השמירה נכשלה");
    putItem(saved);
    setTitle("");
    setNote("");
    toast("נוסף");
  }
  async function move(item, dir, date) {
    const position = (item.position || 0) + dir;
    const saved = await saveRow("activities", { id: item.id, position }, { update: true });
    if (!saved) return;
    putItem({ id: item.id, day: date, start_time: item.time, kind: item.kind, title: item.text, position, link: item.link });
  }
  const root = useRef(null);
  const names = Object.fromEntries(trip.stops.map((stop) => [stop.slug, stop.name]));

  useEffect(() => {
    const node = root.current;
    if (!node || reducedMotion()) return undefined;
    let ctx;
    let dead = false;
    gsapWithScroll().then(({ gsap, ScrollTrigger }) => {
      if (dead) return;
      ctx = gsap.context(() => {
        node.querySelectorAll(".day-stage").forEach((stage) => {
          const card = stage.querySelector(".day-card");
          gsap.fromTo(card, { opacity: 0.45 }, {
            opacity: 1,
            ease: "none",
            scrollTrigger: { trigger: stage, start: "top 90%", end: "top 55%", scrub: 0.4 },
          });
        });
        ScrollTrigger.refresh();
      }, node);
    });
    return () => {
      dead = true;
      ctx?.revert();
    };
  }, [trip.days.length]);

  return (
    <div className="journey" ref={root}>
      {editor ? null : <p><a href="#/login">התחבר כדי להוסיף</a></p>}
      <label>קפיצה ליום
        <select onChange={(event) => {
          const node = document.getElementById(`day-${event.target.value}`);
          if (!node) return;
          const details = node.querySelector("details");
          if (details) details.open = true;
          const top = node.getBoundingClientRect().top + window.scrollY - 12;
          window.scrollTo({ top, behavior: "auto" });
        }}>
          {days.map((row) => <option key={row.date} value={row.date}>{heDate(row.date)}</option>)}
        </select>
      </label>
      <button type="button" className="btn" onClick={() => {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daily Traveling//HE", "CALSCALE:GREGORIAN"];
        const z = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
        const stampNow = z(new Date());
        for (const row of trip.days || []) {
          for (const item of row.items || []) {
            if (!item.time || !row.date || !String(item.text || "").trim()) continue;
            const [y, m, d] = row.date.split("-").map(Number);
            const [hh, mm] = item.time.split(":").map(Number);
            const start = new Date(Date.UTC(y, m - 1, d, hh - 7, mm, 0));
            lines.push("BEGIN:VEVENT", `UID:${item.id}@daily-traveling`, `DTSTAMP:${stampNow}`, `DTSTART:${z(start)}`, `DTEND:${z(new Date(start.getTime() + 3600000))}`, `SUMMARY:${String(item.text).replace(/\n/g, " ")}`, "END:VEVENT");
          }
        }
        lines.push("END:VCALENDAR");
        const blob = new Blob([lines.join("\r\n")], { type: "text/calendar" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "daily-traveling.ics";
        a.click();
        URL.revokeObjectURL(url);
      }}>ייצוא יומן</button>
      {editor ? <button type="button" className="btn" onClick={async () => {
        const items = [...(day?.items || [])];
        const pinned = items.filter((item) => item.time);
        const free = items.filter((item) => !item.time && item.lat != null);
        const ordered = [];
        let current = free[0];
        const rest = free.slice(1);
        while (current) {
          ordered.push(current);
          rest.sort((a, b) => (haversine(current, a) || 0) - (haversine(current, b) || 0));
          current = rest.shift();
        }
        for (const [index, item] of [...pinned, ...ordered].entries()) {
          const saved = await saveRow("activities", { id: item.id, position: index }, { update: true });
          if (saved) putItem({ id: item.id, day: day.date, start_time: item.time, kind: item.kind, title: item.text, position: index });
        }
      }}>סדר מסלול</button> : null}
      {editor && day ? (
        <form className="card stack" onSubmit={add}>
          <h2>הוסף ל־{heDate(day.date)}</h2>
          <label>יום
            <select value={day.date} onChange={(event) => setDayDate(event.target.value)}>
              {days.map((row) => <option key={row.date} value={row.date}>{heDate(row.date)}</option>)}
            </select>
          </label>
          <label>שם<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>שעה<input value={time} onChange={(event) => setTime(event.target.value)} /></label>
          <label>קישור<input value={link} onChange={(event) => setLink(event.target.value)} /></label>
          <button className="btn" type="submit">שמירה</button>
          {note ? <p className="muted">{note}</p> : null}
        </form>
      ) : null}
      {days.map((row) => (
        <section key={row.date || row.items[0]?.id} id={`day-${row.date}`} className="day-stage">
          <article className="day-card frost">
            <details open>
            <summary className="eyebrow"><bdi className="num">{heDate(row.date)}</bdi> · {names[row.stop] || row.stop}</summary>
            <ul className="day">
              {row.items.filter((item) => String(item.text || "").trim()).map((item, index) => (
                <li key={item.id} draggable={editor}
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", item.id)}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={async (event) => {
                    event.preventDefault();
                    const id = event.dataTransfer.getData("text/plain");
                    const saved = await saveRow("activities", { id, day: row.date, position: index }, { update: true });
                    if (!saved) return;
                    const found = days.flatMap((entry) => entry.items).find((entry) => entry.id === id);
                    if (found) putItem({ id, day: row.date, start_time: found.time, kind: found.kind, title: found.text, position: index, link: found.link });
                  }}>
                  {item.time ? <bdi className="num time">{item.time}</bdi> : null}
                  <span className="kind">{KIND[item.kind] || item.kind}</span>
                  <span>{item.text}</span>
                  {item.lat != null && row.items[index + 1]?.lat != null ? <span className="muted"> · הערכה {haversine(item, row.items[index + 1]).toFixed(1)} ק״מ</span> : null}
                  {editor ? (
                    <>
                      <button type="button" className="btn" onClick={() => move(item, -1, row.date)}>למעלה</button>
                      <button type="button" className="btn" onClick={() => move(item, 1, row.date)}>למטה</button>
                      <button type="button" className="btn" onClick={async () => {
                        const copy = {
                          id: item.id, trip_id: trip.id, day: row.date, start_time: item.time, kind: item.kind,
                          title: item.text, position: item.position, lat: item.lat, lng: item.lng, link: item.link || null,
                        };
                        const ok = await removeRow("activities", { id: item.id });
                        if (!ok) return;
                        putItem(null, item.id);
                        toast("נמחק", async () => {
                          const back = await saveRow("activities", copy);
                          if (back) putItem(back);
                        });
                      }}>מחק</button>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
            </details>
          </article>
        </section>
      ))}
    </div>
  );
}
