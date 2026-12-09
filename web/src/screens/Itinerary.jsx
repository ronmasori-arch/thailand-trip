import { useEffect, useRef, useState } from "react";
import { heDate } from "../lib/format.js";
import { gsapWithScroll, reducedMotion } from "../lib/motion.js";
import { canEdit, removeRow, saveRow, toast, validUrl } from "../lib/edit.js";

const KIND = { go: "מעבר", stay: "לינה", do: "יום", party: "ערב" };

export default function Itinerary({ trip, session }) {
  const editor = canEdit(trip, session);
  const [title, setTitle] = useState("");
  const [time, setTime] = useState("09:00");
  const [link, setLink] = useState("");
  const [note, setNote] = useState("");
  const day = trip.days?.[0];
  async function add(event) {
    event.preventDefault();
    if (!title.trim()) return setNote("חסר שם");
    if (!validUrl(link)) return setNote("קישור לא תקין");
    await saveRow("activities", {
      trip_id: trip.id,
      day: day?.date,
      start_time: time,
      kind: "do",
      title: title.trim(),
      link: link || null,
      position: (day?.items?.length || 0) + 1,
    });
    setTitle("");
    setNote("נוסף");
  }
  async function move(item, dir) {
    await saveRow("activities", { id: item.id, trip_id: trip.id, position: (item.position || 0) + dir });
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
          gsap.fromTo(card, { scale: 0.86, opacity: 0.25, rotateX: 8 }, {
            scale: 1,
            opacity: 1,
            rotateX: 0,
            ease: "none",
            scrollTrigger: { trigger: stage, start: "top 85%", end: "top 28%", scrub: 0.4 },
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
      <button type="button" className="btn" onClick={() => {
        const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Daily Traveling//HE", "BEGIN:VTIMEZONE", "TZID:Asia/Bangkok", "END:VTIMEZONE"];
        for (const row of trip.days || []) {
          for (const item of row.items || []) {
            if (!item.time || !row.date) continue;
            const stamp = `${row.date.replaceAll("-", "")}T${item.time.replace(":", "")}00`;
            lines.push("BEGIN:VEVENT", `DTSTART;TZID=Asia/Bangkok:${stamp}`, `SUMMARY:${String(item.text).replace(/\n/g, " ")}`, "END:VEVENT");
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
      {editor && day ? (
        <form className="card stack" onSubmit={add}>
          <h2>הוסף</h2>
          <label>שם<input value={title} onChange={(event) => setTitle(event.target.value)} required /></label>
          <label>שעה<input value={time} onChange={(event) => setTime(event.target.value)} /></label>
          <label>קישור<input value={link} onChange={(event) => setLink(event.target.value)} /></label>
          <button className="btn" type="submit">שמירה</button>
          {note ? <p className="muted">{note}</p> : null}
        </form>
      ) : null}
      {trip.days.map((day) => (
        <section key={day.date || day.items[0]?.id} className="day-stage">
          <article className="day-card frost">
            <p className="eyebrow"><bdi className="num">{heDate(day.date)}</bdi> · {names[day.stop] || day.stop}</p>
            <ul className="day">
              {day.items.map((item) => (
                <li key={item.id}>
                  {item.time ? <bdi className="num time">{item.time}</bdi> : null}
                  <span className="kind">{KIND[item.kind] || item.kind}</span>
                  <span>{item.text}</span>
                  {editor ? (
                    <>
                      <button type="button" className="btn" onClick={() => move(item, -1)}>למעלה</button>
                      <button type="button" className="btn" onClick={() => move(item, 1)}>למטה</button>
                      <button type="button" className="btn" onClick={async () => {
                        const copy = { ...item, trip_id: trip.id, title: item.text, day: day.date };
                        await removeRow("activities", { id: item.id });
                        toast("נמחק", async () => { await saveRow("activities", copy); });
                      }}>מחק</button>
                    </>
                  ) : null}
                </li>
              ))}
            </ul>
          </article>
        </section>
      ))}
    </div>
  );
}
