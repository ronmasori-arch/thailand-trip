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
    { id: "agoda", name: "Agoda", affiliateId: "", search: "https://www.agoda.com/he-il/search?city={q}" },
    { id: "tripcom", name: "Trip.com", affiliateId: "", search: "https://www.trip.com/hotels/list?keyword={q}" },
  ],
  tour: [
    { id: "viator", name: "Viator", affiliateId: "", search: "https://www.viator.com/searchResults/all?text={q}" },
    { id: "gyg", name: "GetYourGuide", affiliateId: "", search: "https://www.getyourguide.com/s/?q={q}" },
    { id: "klook", name: "Klook", affiliateId: "", search: "https://www.klook.com/search/?query={q}" },
  ],
  transfer: [
    { id: "12go", name: "12Go", affiliateId: "", search: "https://12go.asia/en" },
    { id: "kiwitaxi", name: "Kiwitaxi", affiliateId: "", search: "https://kiwitaxi.com/en" },
  ],
  flight: [
    { id: "aviasales", name: "Aviasales", affiliateId: "", search: "https://www.aviasales.com/" },
    { id: "skyscanner", name: "Skyscanner", affiliateId: "", search: "https://www.skyscanner.co.il/" },
  ],
  car: [
    { id: "discovercars", name: "DiscoverCars", affiliateId: "", search: "https://www.discovercars.com/" },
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
    { id: "klook-party", name: "Klook", affiliateId: "", affiliateParam: "", search: "https://www.klook.com/search/?query={q}", enabled: true },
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

export function buildPartnerUrl(partner, ctx) {
  const context = typeof ctx === "string" ? { q: ctx, checkin: "", checkout: "", adults: "2" } : { adults: "2", q: "", checkin: "", checkout: "", ...(ctx || {}) };
  let url = partner.search || "";
  for (const key of ["q", "checkin", "checkout", "adults"]) {
    url = url.replaceAll(`{${key}}`, encodeURIComponent(context[key] ?? ""));
  }
  const id = affiliateOverrides()[partner.id] || partner.affiliateId || "";
  if (!id || !partner.affiliateParam) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${partner.affiliateParam}=${encodeURIComponent(id)}`;
}
