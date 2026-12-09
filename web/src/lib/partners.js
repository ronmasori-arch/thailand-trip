// Affiliate ids stay empty until a program is approved.
// buildPartnerUrl does not add a tracking parameter while affiliateId is blank.

export const categories = [
  { id: "lodging", he: "לינה" },
  { id: "tour", he: "סיורים" },
  { id: "transfer", he: "הסעות" },
  { id: "flight", he: "טיסות" },
  { id: "car", he: "רכב" },
  { id: "insurance", he: "ביטוח" },
  { id: "restaurant", he: "מסעדות" },
  { id: "cafe", he: "בתי קפה" },
  { id: "sunset", he: "שקיעות" },
  { id: "party", he: "מסיבות" },
  { id: "esim", he: "eSIM" },
];

export const partners = {
  lodging: [
    { id: "booking", name: "Booking.com", affiliateId: "", search: "https://www.booking.com/searchresults.html?ss={q}&selected_currency=THB&lang=he" },
    { id: "agoda", name: "Agoda", affiliateId: "", search: "https://www.agoda.com/city/{agoda}.html?checkIn={checkin}&checkOut={checkout}&rooms=1&adults={adults}&children=0" },
    { id: "tripcom", name: "Trip.com", affiliateId: "", search: "https://www.trip.com/hotels/list?keyword={q}&checkin={checkin}&checkout={checkout}&adult={adults}&crn=1" },
  ],
  tour: [
    { id: "viator", name: "Viator", affiliateId: "", search: "https://www.viator.com/searchResults/all?text={q}" },
    { id: "gyg", name: "GetYourGuide", affiliateId: "", search: "https://www.getyourguide.com/s/?q={q}" },
    { id: "klook", name: "Klook", affiliateId: "", search: "https://www.klook.com/search/result/?query={q}" },
  ],
  transfer: [
    { id: "12go", name: "12Go", affiliateId: "", search: "https://12go.asia/en/travel/{from}/{to}?date={date}&people={adults}" },
    { id: "kiwitaxi", name: "Kiwitaxi", affiliateId: "", search: "https://kiwitaxi.com/en" },
  ],
  flight: [
    { id: "aviasales", name: "Aviasales", affiliateId: "", search: "https://www.aviasales.com/search/{origin}{ddmmIn}{dest}{ddmmOut}{adults}" },
    { id: "skyscanner", name: "Skyscanner", affiliateId: "", search: "https://www.skyscanner.co.il/transport/flights/{originLow}/{destLow}/{yyIn}/{yyOut}/?adultsv2={adults}" },
  ],
  car: [
    { id: "discovercars", name: "DiscoverCars", affiliateId: "", search: "https://www.discovercars.com/thailand/{cars}?pickupDate={checkin}&dropoffDate={checkout}" },
    { id: "bikesbooking", name: "BikesBooking", affiliateId: "", search: "https://www.bikesbooking.com/" },
  ],
  insurance: [
    { id: "passportcard", name: "PassportCard", affiliateId: "", search: "https://www.passportcard.co.il/" },
    { id: "safetywing", name: "SafetyWing", affiliateId: "", search: "https://safetywing.com/" },
  ],
  restaurant: [],
  cafe: [],
  sunset: [],
  party: [
    { id: "klook-party", name: "Klook", affiliateId: "", affiliateParam: "", search: "https://www.klook.com/search/result/?query={q}", enabled: false },
  ],
  esim: [
    { id: "airalo", name: "Airalo", affiliateId: "", affiliateParam: "", search: "https://www.airalo.com/", enabled: true },
  ],
};

for (const list of Object.values(partners)) {
  for (const partner of list) {
    partner.enabled = partner.enabled !== false;
    partner.affiliateParam = partner.affiliateParam || "";
  }
}
partners.lodging[0].search = "https://www.booking.com/searchresults.html?ss={q}&checkin={checkin}&checkout={checkout}&group_adults={adults}&selected_currency=THB&lang=he";
partners.lodging[0].affiliateParam = "aid";

export function affiliateOverrides() {
  try { return JSON.parse(localStorage.getItem("dt-affiliate") || "{}"); } catch { return {}; }
}

export function setAffiliate(id, value) {
  const next = affiliateOverrides();
  next[id] = value;
  localStorage.setItem("dt-affiliate", JSON.stringify(next));
}

function dateParts(iso) {
  const match = String(iso || "").match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return { ddmm: "", yy: "" };
  return { ddmm: `${match[3]}${match[2]}`, yy: `${match[1].slice(2)}${match[2]}${match[3]}` };
}

export function buildPartnerUrl(partner, ctx) {
  const context = typeof ctx === "string" ? { q: ctx, checkin: "", checkout: "", adults: "2" } : { adults: "2", q: "", checkin: "", checkout: "", ...(ctx || {}) };
  const inbound = dateParts(context.checkin);
  const outbound = dateParts(context.checkout || context.checkin);
  context.ddmmIn = inbound.ddmm;
  context.ddmmOut = outbound.ddmm;
  context.yyIn = inbound.yy;
  context.yyOut = outbound.yy;
  let url = partner.search || "";
  for (const key of ["q", "checkin", "checkout", "adults", "from", "to", "date", "origin", "dest", "originLow", "destLow", "agoda", "cars", "ddmmIn", "ddmmOut", "yyIn", "yyOut"]) {
    url = url.replaceAll(`{${key}}`, encodeURIComponent(context[key] ?? ""));
  }
  const id = affiliateOverrides()[partner.id] || partner.affiliateId || "";
  if (!id || !partner.affiliateParam) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${partner.affiliateParam}=${encodeURIComponent(id)}`;
}
