import { todayIso } from "./format.js";

// Coordinates are the geocoded stop pins (Nominatim) or the lodging centroid already on the stop.
// Pai is the town pin from Nominatim (Pai, Mae Hong Son), not the bad "Pai Thailand" hit.
export const CITIES = {
  out: { en: "Tel Aviv", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "TLV", flightTo: "BKK", lat: 32.0027142, lng: 34.8809193 },
  bkk1: { en: "Bangkok", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "TLV", flightTo: "BKK", lat: 13.7524938, lng: 100.4935089 },
  cnx: { en: "Chiang Mai", agoda: "chiang-mai-th", go: "chiang-mai", cars: "chiang-mai", flightFrom: "BKK", flightTo: "CNX", lat: 18.7882778, lng: 98.9858802 },
  pai: { en: "Pai", agoda: "pai-th", go: "pai", cars: "chiang-mai", flightFrom: "BKK", flightTo: "CNX", lat: 19.3581061, lng: 98.4405794 },
  pty: { en: "Pattaya", agoda: "pattaya-th", go: "pattaya", cars: "pattaya", flightFrom: "BKK", flightTo: "UTP", lat: 12.9366924, lng: 100.8865002 },
  nest: { en: "Bangkok", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "BKK", flightTo: "CNX", lat: 13.6818767, lng: 100.7485803 },
  phuket: { en: "Phuket", agoda: "phuket-th", go: "phuket", cars: "phuket", flightFrom: "BKK", flightTo: "HKT", lat: 7.9366015, lng: 98.3529292 },
  phiphi: { en: "Koh Phi Phi", agoda: "ko-phi-phi-th", go: "koh-phi-phi", cars: "phuket", flightFrom: "BKK", flightTo: "HKT", lat: 7.7522403, lng: 98.7766827 },
  aonang: { en: "Ao Nang", agoda: "krabi-th", go: "ao-nang", cars: "krabi", flightFrom: "BKK", flightTo: "KBV", lat: 8.0512654, lng: 98.811049 },
  bantai: { en: "Koh Phangan", agoda: "ko-pha-ngan-th", go: "koh-phangan", cars: "surat-thani", flightFrom: "BKK", flightTo: "USM", lat: 9.7020092, lng: 100.0178071 },
  tao: { en: "Koh Tao", agoda: "ko-tao-th", go: "koh-tao", cars: "surat-thani", flightFrom: "BKK", flightTo: "USM", lat: 10.0921822, lng: 99.8395362 },
  haadrin: { en: "Koh Phangan", agoda: "ko-pha-ngan-th", go: "koh-phangan", cars: "surat-thani", flightFrom: "BKK", flightTo: "USM", lat: 9.6768986, lng: 100.0645174 },
  samui: { en: "Koh Samui", agoda: "koh-samui-th", go: "koh-samui", cars: "ko-samui", flightFrom: "BKK", flightTo: "USM", lat: 9.5296998, lng: 100.0597796 },
  bkk2: { en: "Bangkok", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "BKK", flightTo: "TLV", lat: 13.7355344, lng: 100.5608425 },
  home: { en: "Tel Aviv", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "BKK", flightTo: "TLV", lat: 32.0027142, lng: 34.8809193 },
};

export function cityOf(stop) {
  return CITIES[stop?.slug] || { en: "Thailand", agoda: "bangkok-th", go: "bangkok", cars: "bangkok", flightFrom: "BKK", flightTo: "HKT" };
}

export function coordsOf(stop) {
  if (stop?.lat != null && stop?.lng != null) return { lat: Number(stop.lat), lng: Number(stop.lng) };
  const city = CITIES[stop?.slug];
  if (city?.lat != null) return { lat: city.lat, lng: city.lng };
  return null;
}

export function currentStop(stops, today = todayIso()) {
  const list = stops || [];
  const covering = list.filter((item) => item.arriveOn && item.departOn && item.arriveOn <= today && item.departOn >= today);
  return covering.find((item) => item.arriveOn < today) || covering[0] || list.find((item) => item.arriveOn > today) || list[0];
}

export function partnerContext(stop, stops) {
  const city = cityOf(stop);
  const list = stops || [];
  const index = list.findIndex((item) => item.slug === stop?.slug);
  const next = list.slice(index + 1).find((item) => cityOf(item).go && cityOf(item).go !== city.go);
  const to = next ? cityOf(next).go : city.go;
  return {
    q: city.en,
    checkin: stop?.arriveOn || "",
    checkout: stop?.departOn || "",
    adults: "2",
    from: city.go,
    to,
    date: stop?.departOn || stop?.arriveOn || "",
    origin: city.flightFrom,
    dest: city.flightTo,
    originLow: String(city.flightFrom || "").toLowerCase(),
    destLow: String(city.flightTo || "").toLowerCase(),
    agoda: city.agoda,
    cars: city.cars,
  };
}
