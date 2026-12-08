import { useEffect, useRef, useState } from "react";
import { heDate } from "../lib/format.js";
import { heroFor } from "../lib/heroes.js";
import { gsapWithScroll, reducedMotion } from "../lib/motion.js";

const PALETTES = [
  ["#10243f", "#c4a574"],
  ["#0e3b34", "#e7c27a"],
  ["#1c2430", "#d7b48a"],
  ["#14324a", "#e8b86d"],
  ["#1a2744", "#c9a36a"],
  ["#0f2e2a", "#e6c98a"],
  ["#1b2a3a", "#d4b483"],
  ["#241c18", "#e0b56a"],
];

export default function Destinations({ trip, onLodging }) {
  const stops = trip.stops;
  const [index, setIndex] = useState(0);
  const root = useRef(null);
  const photoRef = useRef(null);
  const startX = useRef(0);
  const stop = stops[index] || stops[0];
  const [bg, gold] = PALETTES[index % PALETTES.length];
  const photo = heroFor(stop);

  useEffect(() => {
    const node = root.current;
    const image = photoRef.current;
    if (!node || reducedMotion()) return undefined;
    let killed = false;
    const tweens = [];
    gsapWithScroll().then(({ gsap }) => {
      if (killed) return;
      tweens.push(gsap.fromTo(node.querySelectorAll(".rise"), { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.55, stagger: 0.06 }));
      if (image) tweens.push(gsap.fromTo(image, { scale: 1 }, { scale: 1.08, duration: 14, ease: "none" }));
    });
    return () => {
      killed = true;
      tweens.forEach((tween) => tween.kill());
    };
  }, [index]);

  function go(next) {
    setIndex(Math.max(0, Math.min(stops.length - 1, next)));
  }

  useEffect(() => {
    const node = root.current;
    if (!node) return undefined;
    function onKey(event) {
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") go(index + 1);
      if (event.key === "ArrowRight" || event.key === "ArrowUp") go(index - 1);
    }
    let locked = 0;
    function onWheel(event) {
      event.preventDefault();
      const now = Date.now();
      if (now - locked < 550) return;
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(delta) < 12) return;
      locked = now;
      go(delta > 0 ? index + 1 : index - 1);
    }
    window.addEventListener("keydown", onKey);
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      node.removeEventListener("wheel", onWheel);
    };
  }, [index, stops.length]);

  function endSwipe(event) {
    const dx = event.clientX - startX.current;
    if (dx < -48) go(index + 1);
    else if (dx > 48) go(index - 1);
  }

  return (
    <section
      ref={root}
      className="dest"
      style={{ "--dest": bg, "--gold": gold }}
      onPointerDown={(event) => { startX.current = event.clientX; }}
      onPointerUp={endSwipe}
    >
      {photo ? <img ref={photoRef} className="dest-photo" src={photo} alt="" /> : <div className="dest-photo wash" />}
      {stops[index + 1] ? <img className="dest-preload" src={heroFor(stops[index + 1])} alt="" loading="lazy" /> : null}
      <button type="button" className="nav-arrow prev" aria-label="הקודם" onClick={() => go(index - 1)}>‹</button>
      <button type="button" className="nav-arrow next" aria-label="הבא" onClick={() => go(index + 1)}>›</button>
      <p className="watermark rise" aria-hidden="true">{stop.name}</p>
      <div className="dest-copy">
        <p className="eyebrow rise">{String(index + 1).padStart(2, "0")} / {String(stops.length).padStart(2, "0")}</p>
        <h2 className="rise">{stop.name}</h2>
        <div className="frost rise">
          <p><bdi className="num">{heDate(stop.arriveOn)}</bdi> – <bdi className="num">{heDate(stop.departOn)}</bdi></p>
          <p>{stop.nights ? `${stop.nights} לילות` : "מעבר"}{stop.line ? ` · ${stop.line}` : ""}</p>
          {stop.lodgingCount ? <button type="button" className="btn coral" onClick={() => onLodging(stop.slug)}>לינה</button> : null}
        </div>
      </div>
    </section>
  );
}
