import { useEffect, useRef } from "react";
import { heDate } from "../lib/format.js";
import { gsapWithScroll, reducedMotion } from "../lib/motion.js";

const KIND = { go: "מעבר", stay: "לינה", do: "יום", party: "ערב" };

export default function Itinerary({ trip }) {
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
                </li>
              ))}
            </ul>
          </article>
        </section>
      ))}
    </div>
  );
}
