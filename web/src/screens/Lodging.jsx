import { useEffect, useMemo, useRef, useState } from "react";
import ClusterMap from "../components/ClusterMap.jsx";
import { bedsHe, heDate, heLooseDate, num } from "../lib/format.js";
import { heroFor } from "../lib/heroes.js";
import { haversine } from "../lib/geo.js";
import { gsapWithScroll, reducedMotion } from "../lib/motion.js";

function HotelCard({ option, onMap, parallax, picked, onPick }) {
  const ref = useRef(null);
  const img = useRef(null);
  useEffect(() => {
    const node = ref.current;
    const photo = img.current;
    if (!parallax || !node || !photo || reducedMotion()) return undefined;
    let ctx;
    let dead = false;
    gsapWithScroll().then(({ gsap }) => {
      if (dead) return;
      ctx = gsap.context(() => {
        gsap.to(photo, {
          yPercent: 14,
          ease: "none",
          scrollTrigger: { trigger: node, start: "top bottom", end: "bottom top", scrub: true },
        });
      });
    });
    return () => {
      dead = true;
      ctx?.revert();
    };
  }, [parallax]);
  return (
    <article className="hotel-card" id={`hotel-${option.id}`}>
    <div ref={ref} className="stay hotel">
      {option.image ? <img ref={img} src={option.image} alt="" loading="lazy" /> : <div className="wash" />}
      <div className="stay-body frost">
        {option.rating != null ? <span className="score"><bdi className="num">{option.rating}</bdi></span> : null}
        <h3>{option.name}</h3>
        {option.total != null ? <p className="price"><bdi className="num">{num(option.total)}</bdi> ฿ {option.nights ? <>לכל {option.nights} הלילות</> : null}</p> : null}
        {option.perNight != null ? <p className="price"><bdi className="num">{num(option.perNight)}</bdi> ฿ ללילה</p> : null}
        {option.bedsNote ? <p>{bedsHe(option.bedsNote)}</p> : null}
            {option.until ? <p className="muted">ביטול חינם עד <bdi className="num">{heLooseDate(option.until)}</bdi></p> : option.freeCancellation === false ? <p className="muted">בלי ביטול חינם</p> : null}
        {option.taxes ? <p className="muted" dir="ltr">{option.taxes}</p> : null}
        <div className="row">
          {option.nav ? <a className="btn" href={option.nav} target="_blank" rel="noreferrer">ניווט</a> : null}
          {option.lat != null ? <button type="button" className="btn" onClick={() => onMap(option.id)}>במפה</button> : null}
          {option.book ? <a className="btn coral" href={option.book} target="_blank" rel="noreferrer">לסגירה בבוקינג</a> : null}
        </div>
      </div>
    </div>
      <label className="check compare-pick"><input type="checkbox" checked={!!picked} onChange={() => onPick(option.id)} /> השוואה</label>
    </article>
  );
}

const BED_OPTIONS = [
  ["", "כל המיטות"],
  ["strict twin", "שתי מיטות יחיד"],
  ["two rooms", "שני חדרים"],
  ["separate beds (not all single)", "מיטות נפרדות"],
  ["Double or Twin (bed type subject to availability)", "זוגי או טווין לפי זמינות"],
];

export default function Lodging({ trip, slug, onSlug }) {
  const stop = trip.stops.find((item) => item.slug === slug) || trip.stops.find((item) => item.lodgingCount) || trip.stops[0];
  const options = trip.lodging[stop.slug] || [];
  const [query, setQuery] = useState("");
  const [beds, setBeds] = useState("");
  const [rated, setRated] = useState(false);
  const [freeOnly, setFreeOnly] = useState(false);
  const [byDistance, setByDistance] = useState(false);
  const [pickedIds, setPickedIds] = useState(() => {
    try { return JSON.parse(localStorage.getItem("dt-compare") || "[]"); } catch { return []; }
  });
  const [page, setPage] = useState(0);
  const [focusId, setFocusId] = useState("");
  const mapWrap = useRef(null);

  const shown = useMemo(() => {
    const text = query.trim().toLowerCase();
    return options
      .filter((option) => !text || option.name.toLowerCase().includes(text) || (option.area || "").toLowerCase().includes(text))
      .filter((option) => !beds || option.bedsNote === beds)
      .filter((option) => !rated || Number(option.rating) >= 8)
      .filter((option) => !freeOnly || option.freeCancellation)
      .slice()
      .sort((a, b) => byDistance
        ? (haversine(stop, a) ?? 1e12) - (haversine(stop, b) ?? 1e12)
        : (a.total ?? 1e12) - (b.total ?? 1e12));
  }, [options, query, beds, rated, freeOnly, byDistance, stop]);
  const picked = shown.find((option) => option.id === focusId);

  useEffect(() => { setPage(0); }, [stop.slug, query, beds, rated, freeOnly]);
  useEffect(() => { localStorage.setItem("dt-compare", JSON.stringify(pickedIds.slice(0, 3))); }, [pickedIds]);

  useEffect(() => {
    if (!focusId || !mapWrap.current || reducedMotion()) return undefined;
    let tween;
    gsapWithScroll().then(({ gsap }) => {
      const frame = mapWrap.current?.querySelector(".map-wrap");
      const card = mapWrap.current?.querySelector(".map-card");
      if (frame) tween = gsap.fromTo(frame, { scale: 0.96 }, { scale: 1, duration: 0.55, ease: "power2.out" });
      if (card) gsap.fromTo(card, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.4 });
    });
    return () => tween?.kill();
  }, [focusId]);

  const points = shown
    .filter((option) => option.lat != null && option.lng != null)
    .map((option) => ({
      id: option.id,
      lat: option.lat,
      lng: option.lng,
      title: option.name,
      detail: option.total != null ? `${num(option.total)} THB` : "",
    }));

  const banner = useRef(null);
  useEffect(() => {
    const image = banner.current;
    if (!image || reducedMotion()) return undefined;
    let tween;
    gsapWithScroll().then(({ gsap }) => {
      tween = gsap.fromTo(image, { scale: 1 }, { scale: 1.08, duration: 14, ease: "none" });
    });
    return () => tween?.kill();
  }, [stop.slug]);

  return (
    <div className="stack">
      <section className="stop-hero">
        <img ref={banner} src={heroFor(stop)} alt="" />
        <h2>{stop.name}</h2>
      </section>
      <div className="chips scroll">
        {trip.stops.filter((item) => item.lodgingCount || (item.plan || []).length).map((item) => (
          <button key={item.slug} type="button" className={item.slug === stop.slug ? "chip on" : "chip"} onClick={() => { setFocusId(""); onSlug(item.slug); }}>{item.name}</button>
        ))}
      </div>
      <section className="card">
        <p className="kicker">{stop.seenOn ? `נראה ב־${heDate(stop.seenOn)}` : "לינה"}</p>
        <div className="row">
          <h2>{stop.name}</h2>
          <span>{shown.length} מקומות</span>
        </div>
        <p className="muted">המחיר הוא סה״כ השהות מהקובץ{stop.seenOn ? <>, נראה ב־<bdi className="num">{heDate(stop.seenOn)}</bdi></> : null}. בדרך כלל בלי מע״מ 7% ומס עירוני 1%.</p>
        {stop.slug === "tao" || stop.slug === "bkk2" ? <p className="muted">מחירי קו טאו ובנגקוק סוכומוויט נקלטו ב־30/11/2026.</p> : null}
        <div className="filters">
          <input placeholder="חיפוש" value={query} onChange={(event) => setQuery(event.target.value)} />
          <select value={beds} onChange={(event) => setBeds(event.target.value)}>
            {BED_OPTIONS.map(([value, label]) => <option key={value || "all"} value={value}>{label}</option>)}
          </select>
          <label className="check"><input type="checkbox" checked={rated} onChange={(event) => setRated(event.target.checked)} /> דירוג 8+</label>
          <label className="check"><input type="checkbox" checked={freeOnly} onChange={(event) => setFreeOnly(event.target.checked)} /> ביטול חינם</label>
          <label className="check"><input type="checkbox" checked={byDistance} onChange={(event) => setByDistance(event.target.checked)} /> מרחק מהיעד</label>
          {pickedIds.length ? <button type="button" className="btn" onClick={() => { const ids = pickedIds.slice(0, 3); localStorage.setItem("dt-compare", JSON.stringify(ids)); window.location.hash = `/trip/compare?ids=${ids.join(",")}`; }}>השוואה</button> : null}
        </div>
      </section>
      <div className="lodge-body">
        <div className="lodge-list">
          {shown.slice(page * 12, page * 12 + 12).map((option, index) => <HotelCard key={option.id} option={option} onMap={setFocusId} parallax={index < 4} picked={pickedIds.includes(option.id)} onPick={(id) => setPickedIds((ids) => ids.includes(id) ? ids.filter((item) => item !== id) : [...ids, id].slice(0, 3))} />)}
          <div className="row">
            <button type="button" className="btn" onClick={() => setPage((n) => Math.max(0, n - 1))}>הקודם</button>
            <span><bdi className="num">{page + 1}</bdi> / <bdi className="num">{Math.max(1, Math.ceil(shown.length / 12))}</bdi></span>
            <button type="button" className="btn" onClick={() => setPage((n) => Math.min(Math.ceil(shown.length / 12) - 1, n + 1))}>הבא</button>
          </div>
        </div>
        {points.length ? (
          <div className="map-stage" ref={mapWrap}>
            <div className="map-wrap">
              <ClusterMap points={points} focusId={focusId} onPick={(id) => setFocusId(id)} />
            </div>
            {picked ? (
              <article className="map-card frost">
                <h3>{picked.name}</h3>
                {picked.total != null ? <p className="price"><bdi className="num">{num(picked.total)}</bdi> ฿ לכל {picked.nights} הלילות</p> : null}
                {picked.rating != null ? <p>דירוג <bdi className="num">{picked.rating}</bdi></p> : null}
                {picked.book ? <a className="btn coral" href={picked.book} target="_blank" rel="noreferrer">לסגירה בבוקינג</a> : null}
              </article>
            ) : null}
          </div>
        ) : null}
      </div>
      {!shown.length && (stop.plan || []).length ? (
        <section className="card stack">
          <h2>רשימה קצרה מהמסלול</h2>
          {stop.plan.map((hotel) => (
            <p key={hotel.name}><strong>{hotel.name}</strong> · {hotel.tier} · <bdi className="num">{num(hotel.total)}</bdi> ฿ · {hotel.meta}</p>
          ))}
        </section>
      ) : null}
    </div>
  );
}
