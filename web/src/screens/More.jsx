const TOOLS = [
  ["היום", "/trip/today", "היום"],
  ["יעדים", "/trip/places", "יעדים"],
  ["לינה", "/trip/lodging/phuket", "לינה"],
  ["ימים", "/trip/days", "ימים"],
  ["מפה", "/trip/map", "מפה"],
  ["הוצאות", "/trip/money", "הוצאות"],
  ["ויזה", "/trip/visa", "ויזה"],
  ["הזמנות ומסמכים", "/trip/records", "רשומות"],
  ["אנשים והזמנות", "/trip/people", "אנשים"],
  ["מחירים מקומיים", "/trip/prices/phuket", "מחירים"],
  ["אזהרות", "/trip/scams/phuket", "אזהרות"],
  ["חב״ד וכשר", "/trip/israeli/phuket", "ישראל"],
  ["מסעדות", "/trip/category/restaurant", "אוכל"],
  ["בתי קפה", "/trip/category/cafe", "קפה"],
  ["שקיעות", "/trip/category/sunset", "שקיעה"],
  ["לינה להזמנה", "/trip/category/lodging", "הזמנה"],
  ["סיורים", "/trip/category/tour", "סיור"],
  ["הסעות", "/trip/category/transfer", "הסעה"],
  ["טיסות", "/trip/category/flight", "טיסה"],
  ["רכב", "/trip/category/car", "רכב"],
  ["ביטוח", "/trip/category/insurance", "ביטוח"],
  ["eSIM", "/trip/category/esim", "סים"],
  ["תזכורות", "/trip/reminders", "תזכורת"],
  ["השוואת מלונות", "/trip/compare", "השוואה"],
  ["רשימות", "/trip/lists", "רשימות"],
  ["יומן", "/trip/journal", "יומן"],
  ["שותפים (מזהים)", "/settings/partners", "הגדרות"],
];

export default function More({ go }) {
  return (
    <div className="stack">
      <h2>עוד</h2>
      <div className="tool-grid">
        {TOOLS.map(([label, href]) => (
          <button key={href} type="button" className="tool" onClick={() => {
            if (href !== "/trip/compare") { go(href); return; }
            let ids = [];
            try { ids = JSON.parse(localStorage.getItem("dt-compare") || "[]"); } catch { ids = []; }
            go(ids.length ? `/trip/compare?ids=${ids.join(",")}` : href);
          }}>{label}</button>
        ))}
      </div>
    </div>
  );
}

export function stopTools(slug) {
  return [
    ["לינה", `/trip/lodging/${slug}`],
    ["אוכל", `/trip/category/restaurant`],
    ["שקיעה", `/trip/category/sunset`],
    ["מחירים", `/trip/prices/${slug}`],
    ["אזהרות", `/trip/scams/${slug}`],
    ["ישראל", `/trip/israeli/${slug}`],
  ];
}
