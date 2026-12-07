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
    { id: "klook", name: "Klook", affiliateId: "", search: "https://www.klook.com/search/?query={q}" },
  ],
};

export function buildPartnerUrl(partner, query) {
  const url = partner.search.replaceAll("{q}", encodeURIComponent(query || ""));
  if (!partner.affiliateId) return url;
  const join = url.includes("?") ? "&" : "?";
  return `${url}${join}affiliate_id=${encodeURIComponent(partner.affiliateId)}`;
}
