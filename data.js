/* Trip data. Prices, ratings and links are copied from the 29/11 research and from the plan through 5/12. Nothing here is a new booking. */
window.TRIP = (function () {
  function book(slug, a, b) {
    return "https://www.booking.com/hotel/th/" + slug + ".html?checkin=" + a + "&checkout=" + b + "&group_adults=2&no_rooms=1&group_children=0&selected_currency=THB";
  }
  function H(tier, name, thb, ils, rating, meta, slug, a, b, extra) {
    var o = { tier: tier, name: name, thb: thb, ils: ils, rating: rating, meta: meta, url: book(slug, a, b) };
    if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
    return o;
  }
  var stops = [
    { id: "out", name: "יציאה", from: "2026-11-19", to: "2026-11-20", nights: 0, area: "center", tone: "#22d3ee", state: "booked", who: "שלושתכם", line: "הטיסות סגורות" },
    { id: "bkk1", name: "בנגקוק", from: "2026-11-20", to: "2026-11-22", nights: 2, area: "center", tone: "#fbbf24", state: "booked", who: "שלושתכם", line: "Penpark Place · נסגר" },
    { id: "cnx", name: "צ׳יאנג מאי", from: "2026-11-22", to: "2026-11-26", nights: 4, area: "north", tone: "#34d399", state: "booked", who: "שלושתכם", line: "Astra ואז MAYU · נסגר" },
    { id: "pai", name: "פאי", from: "2026-11-26", to: "2026-11-30", nights: 4, area: "north", tone: "#34d399", state: "booked", who: "שלושתכם", line: "Peacock De Pai · נסגר, שילם טל" },
    { id: "pty", name: "פטאיה", from: "2026-11-30", to: "2026-12-05", nights: 5, area: "center", tone: "#fbbf24", state: "booked", who: "שלושתכם", line: "Worita Cove · נסגר" },
    { id: "nest", name: "ליד סוברנבומי", from: "2026-12-05", to: "2026-12-06", nights: 1, area: "center", tone: "#fbbf24", state: "booked", who: "רון וטל", line: "Golden Nest · נסגר" },
    { id: "phuket", name: "פוקט", from: "2026-12-06", to: "2026-12-09", nights: 3, area: "andaman", tone: "#60a5fa", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "6/12 יום ראשון: שוק Lard Yai בעיר העתיקה, 16:00–22:00.",
      hotels: [
        H("זול", "Days Inn by Wyndham Patong Beach", 9600, 941, "8.3 (1,187)", "Deluxe Twin · ללא החזר, אפשר לשנות תאריכים · המתוכנן אצל קלוד", "aloha-villa", "2026-12-06", "2026-12-09", { claude: true }),
        H("בינוני", "Radisson RED Phuket Patong Beach", 19250, 1887, "8.7 (1,624)", "Superior · ביטול חינם עד 4/12", "radisson-red-phuket-patong-beach", "2026-12-06", "2026-12-09"),
        H("פינוק", "Four Points by Sheraton Patong Beach", 21520, 2109, "8.6 (4,348)", "על החוף, 2 מיטות זוגיות · ביטול חינם עד 6/12", "four-points-by-sheraton-phuket-patong-beach-resort", "2026-12-06", "2026-12-09")
      ] },
    { id: "phiphi", name: "פי פי", from: "2026-12-09", to: "2026-12-12", nights: 3, area: "andaman", tone: "#60a5fa", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      hotels: [
        H("זול", "P.P. Casita – Adults Only", 5460, 535, "8.2 (4,332)", "בונגלו Twin + בוקר · ביטול חינם עד 6/12", "phi-phi-casita", "2026-12-09", "2026-12-12"),
        H("בינוני", "PP Insula", 9030, 885, "8.4 (1,064)", "Standard Twin · מיקום 9.6 · ביטול חינם עד 8/12 · המתוכנן אצל קלוד", "pp-insula", "2026-12-09", "2026-12-12", { claude: true }),
        H("פינוק", "HIP Seaview Resort", 17870, 1751, "8.4 (1,176)", "Long Beach · ללא החזר · רחוק מהמסיבות", "hip-seaview-resort-phi-phi", "2026-12-09", "2026-12-12")
      ] },
    { id: "aonang", name: "אאו נאנג", from: "2026-12-12", to: "2026-12-15", nights: 3, area: "andaman", tone: "#60a5fa", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "Me luxe, המתוכנן אצל קלוד, מדורג 4.5 מ־4 ביקורות. לא מומלץ.",
      hotels: [
        H("לא מומלץ", "Me luxe hotel", 10250, 1004, "4.5 (4)", "Deluxe Twin · ביטול חינם עד 5/12 · המתוכנן אצל קלוד", "me", "2026-12-12", "2026-12-15", { claude: true }),
        H("זול", "Aonang Buri Resort", 11210, 1099, "8.0 (1,388)", "על החוף · ביטול לא צוין בעמוד", "aonang-buri-resort", "2026-12-12", "2026-12-15"),
        H("בינוני", "BlueSotel SMART Krabi Aonang Beach", 17660, 1731, "8.4 (3,647)", "למבוגרים · ביטול לא צוין בעמוד", "bluesotel-smart-krabi-aonang-beach-adults-only", "2026-12-12", "2026-12-15"),
        H("פינוק", "Aonang Villa Resort", 23790, 2331, "8.7 (1,735)", "מיקום 9.6 · ביטול לא צוין בעמוד", "aonang-villa-resort", "2026-12-12", "2026-12-15")
      ] },
    { id: "bantai", name: "באן טאי", from: "2026-12-15", to: "2026-12-18", nights: 3, area: "gulf", tone: "#fb7185", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "Ratatouille נמצא בבאן טאי, ליד חאף מון. Lime N Soda ו־Baan Manali הם בטונג סאלה ובצפון לה.",
      hotels: [
        H("זול", "Guesthouse & Restaurant Ratatouille", 3440, 337, "8.4 (41)", "באן טאי · ביטול חינם עד 14/12 · המתוכנן אצל קלוד", "guesthouse-and-restaurant-ratatouille", "2026-12-15", "2026-12-18", { claude: true }),
        H("בינוני", "Lime N Soda Beachfront Resort", 5450, 534, "8.7 (1,179)", "טונג סאלה, על החוף · ביטול חינם עד 10/12", "lime-n-soda-beachfront-resort", "2026-12-15", "2026-12-18"),
        H("פינוק", "Baan Manali Resort", 11210, 1099, "9.3 (801)", "צפונית לטונג סאלה · ביטול לא צוין בעמוד", "baan-manali-resort", "2026-12-15", "2026-12-18")
      ] },
    { id: "tao", name: "קו טאו", from: "2026-12-18", to: "2026-12-22", nights: 4, area: "gulf", tone: "#fb7185", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "Koh Tao Beach Club, המתוכנן אצל קלוד, מלא בבוקינג. כמעט אין חדר עם שתי מיטות.",
      hotels: [
        H("זול", "Sairee View Resort", 10200, 1000, "8.6 (678)", "סאירי · מיטה זוגית · ביטול חינם עד 11/12", "sairee-vieuw-resort", "2026-12-18", "2026-12-22"),
        H("בינוני", "Koh Tao Relax Freedom Beach Resort", 17280, 1693, "8.8 (1,589)", "Freedom Beach · בונגלו + בוקר · ביטול חינם עד 4/12", "taatoh-resort", "2026-12-18", "2026-12-22"),
        H("פינוק", "Mae Ya Resort", 20000, 1960, "9.6 (652)", "King Room · ביטול חינם עד 17/12", "mae-ya-resort", "2026-12-18", "2026-12-22")
      ] },
    { id: "haadrin", name: "האד רין", from: "2026-12-22", to: "2026-12-26", nights: 4, area: "gulf", tone: "#fb7185", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "פול מון ב־24/12. So Good הוא המתוכנן אצל קלוד.",
      hotels: [
        H("זול", "Family House Resort", 10260, 1005, "8.1 (341)", "Budget Twin · ללא החזר", "family-house-resort-haad-rin", "2026-12-22", "2026-12-26"),
        H("בינוני", "So Good Haad Rin Resort", 15120, 1482, "8.3 (243)", "Deluxe Twin · ביטול לא צוין בעמוד · המתוכנן אצל קלוד", "so-good-haad-rin-resort", "2026-12-22", "2026-12-26", { claude: true }),
        H("בינוני־פלוס", "Tommy Resort", 17730, 1738, "8.3 (532)", "על חוף הפול מון · ביטול חינם", "tommy-resort", "2026-12-22", "2026-12-26"),
        H("פינוק", "Palita Lodge", 30360, 2975, "9.0 (716)", "סוויטה, 2 מיטות + בוקר · ביטול לא צוין בעמוד", "palita-lodge", "2026-12-22", "2026-12-26")
      ] },
    { id: "samui", name: "סמוי", from: "2026-12-26", to: "2026-12-30", nights: 4, area: "gulf", tone: "#fb7185", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "Pandora Café, המתוכנן אצל קלוד, מלא. Pandora By Jida הוא מלון אחר.",
      hotels: [
        H("זול", "Pandora By Jida Lifestyle Hotel", 14790, 1449, "9.5 (251)", "צ׳אוונג · מיטת קינג · ללא החזר", "pandora", "2026-12-26", "2026-12-30"),
        H("בינוני", "The Stay Chaweng Beach Resort", 21420, 2099, "8.3 (2,046)", "על החוף · Standard Twin + בוקר · ללא החזר", "the-stay-chaweng-beach-resort", "2026-12-26", "2026-12-30"),
        H("פינוק", "Chaweng Garden Beach Resort", 31310, 3068, "8.9 (2,602)", "על החוף · ביטול חינם עד 5/12", "chaweng-garden-beach-resort", "2026-12-26", "2026-12-30")
      ] },
    { id: "bkk2", name: "בנגקוק", from: "2026-12-30", to: "2027-01-03", nights: 4, area: "center", tone: "#fbbf24", state: "draft", who: "רון וטל", line: "מלון לא נבחר",
      note: "הטיסה הביתה ב־01:35 ב־4/1. צריך לייט צ׳ק־אאוט, אחסון מזוודות, או לילה נוסף.",
      hotels: [
        H("זול", "greet Bangkok Sukhumvit 16 Jono", 11130, 1091, "8.4 (912)", "החדר הזול בלי חלון · ללא החזר · המתוכנן אצל קלוד", "greet-bangkok-sukhumvit16-jono", "2026-12-30", "2027-01-03", { claude: true }),
        H("בינוני", "ibis Bangkok Sukhumvit 24", 16180, 1586, "8.4 (2,080)", "Standard Twin · ללא החזר", "ibis-bangkok-sukhumvit-24", "2026-12-30", "2027-01-03"),
        H("בינוני־פלוס", "The Dawin Hotel", 19620, 1923, "8.7 (1,242)", "נאנה · ללא החזר", "thedawinnana", "2026-12-30", "2027-01-03"),
        H("פינוק", "INNSiDE by Meliá Sukhumvit", 52530, 5148, "9.0 (4,125)", "Twin + בוקר · ביטול חינם עד 23/12", "innside-by-melia-bangkok-sukhumvit", "2026-12-30", "2027-01-03")
      ] },
    { id: "home", name: "הביתה", from: "2027-01-04", to: "2027-01-04", nights: 0, area: "center", tone: "#22d3ee", state: "booked", who: "רון וטל", line: "טיסה 01:35 · נסגר" }
  ];

  function day(date, stop, items) {
    return { date: date, stop: stop, items: items.map(function (x) {
      var o = { t: x[0], k: x[1], text: x[2] };
      if (x[3] === "hotel") o.hotel = true;
      else if (x[3]) o.href = x[3];
      return o;
    }) };
  }
  var G = "https://www.getyourguide.com/s/?q=";
  var days = [
    day("2026-11-19", "out", [["14:00", "go", "יום היציאה מישראל. הטיסות הלוך וחזור סגורות. נוחתים מחר."]]),
    day("2026-11-20", "bkk1", [["12:30", "go", "נחיתה בסוברנבומי"], ["14:00", "stay", "מונית ל־Penpark Place, צ׳ק־אין. נסגר, משלמים במלון"], ["17:00", "do", "סיבוב ראשון בשכונה, אוכל רחוב"], ["21:00", "stay", "לילה ראשון, מנוחה"]]),
    day("2026-11-21", "bkk1", [["10:00", "do", "בוקר רגוע ואוכל"], ["15:00", "party", "מסיבת בריכה Centara. נסגר"], ["21:00", "do", "ערב בעיר"]]),
    day("2026-11-22", "cnx", [["11:30", "go", "טיסה SL510 לצ׳יאנג מאי. נסגר"], ["14:00", "stay", "צ׳ק־אין Astra Sky River. נסגר"], ["19:30", "do", "Sunday Walking Street, שער Tha Phae"]]),
    day("2026-11-23", "cnx", [["09:00", "stay", "לילה נוסף באסטרה, עד 24/11"], ["12:30", "go", "שכירת רכב Thai Rent a Car בשדה"], ["14:15", "do", "Jungle Coaster, פונג יאנג"], ["16:30", "do", "Skywalk מון ג׳אם"], ["19:30", "do", "ארוחת ערב בבית חב״ד"], ["21:00", "do", "מסאז׳ Let's Relax, Pavilion"]]),
    day("2026-11-24", "cnx", [["09:30", "do", "פארק המים Grand Canyon. כרטיסים סגורים"], ["14:00", "stay", "צ׳ק־אין Hotel MAYU. נסגר"], ["19:00", "do", "רקאל במספרה ליד MAYA"], ["19:30", "do", "רון וטל בשוק מאלין"], ["20:30", "party", "קרתונגים על גשר נאוורט"], ["22:30", "party", "Zoe in Yellow"]]),
    day("2026-11-25", "cnx", [["09:30", "do", "Baan Kang Wat"], ["12:30", "party", "Yi Peng VIP, רון ורקאל. נסגר"], ["18:00", "party", "שחרור הפנסים"], ["21:00", "go", "הסעה חזרה"]]),
    day("2026-11-26", "pai", [["10:30", "stay", "צ׳ק־אאוט מ־MAYU עד 12:00"], ["12:30", "go", "החזרת הרכב בשדה"], ["13:00", "go", "מונית לפאי, כ־3 שעות. נסגר"], ["17:00", "stay", "צ׳ק־אין Peacock De Pai. נסגר, שילם טל"], ["19:30", "do", "Walking Street"]]),
    day("2026-11-27", "pai", [["11:00", "do", "תצפית Two Huts"], ["13:00", "do", "פילים ב־Thom's, 1,600 באט לאדם, רון ורקאל"], ["14:45", "do", "מעיינות Tha Pai"], ["16:30", "do", "גשר הזיכרון וקניון פאי"], ["20:30", "do", "ארוחת שישי בבית חב״ד"], ["22:30", "party", "Don't Cry Bar"]]),
    day("2026-11-28", "pai", [["12:45", "stay", "בראנץ׳ ובריכה במלון"], ["17:20", "do", "שקיעה ב־10Rai"], ["18:45", "do", "Sapaiya Spa, מסאז׳ תאילנדי כ־750 באט"], ["20:15", "party", "Pai Boxing Stadium או Walking Street"]]),
    day("2026-11-29", "pai", [["09:00", "stay", "ארוחת בוקר במלון"], ["11:00", "do", "יוגה ב־Mystic Village"], ["15:00", "do", "מואי תאי פרטי ב־Razorback, כ־500 באט"], ["17:30", "do", "תצפית יון לאי, 20 באט"], ["19:30", "do", "Walking Street"]]),
    day("2026-11-30", "pty", [["10:30", "go", "צ׳ק־אאוט מפאי. מונית לשדה בצ׳יאנג מאי. נסגר"], ["16:00", "go", "Nok Air DD135 לדון מואנג, נוחתת 17:15. נסגר"], ["17:45", "go", "מונית לנה ג׳ומטיין. נסגר"], ["20:30", "stay", "צ׳ק־אין Worita Cove. נסגר, ארוחת בוקר כלולה"]]),
    day("2026-12-01", "pty", [["08:30", "stay", "ארוחת בוקר במלון"], ["10:00", "do", "גן נונג נוץ׳"], ["14:00", "do", "השוק הצף של פטאיה"], ["15:30", "do", "Khao Chi Chan"], ["17:30", "do", "שקיעה ב־ZAMA Skybar"], ["20:00", "do", "שוק הלילה של ג׳ומטיין"]]),
    day("2026-12-02", "pty", [["09:00", "go", "Grab למזח Bali Hai"], ["10:00", "do", "מעבורת לקו לארן, 40 באט לכיוון"], ["16:00", "go", "מעבורת חזרה"], ["19:30", "do", "פירות ים בנה ג׳ומטיין"]]),
    day("2026-12-03", "pty", [["09:30", "do", "מקדש האמת, כ־500 באט"], ["12:00", "do", "צהריים בטרמינל 21"], ["13:30", "do", "Capybara Coffee"], ["14:30", "do", "Art in Paradise"], ["18:00", "do", "שקיעה בתצפית פטאיה"], ["19:00", "do", "3 Mermaids"], ["21:00", "party", "Walking Street"]]),
    day("2026-12-04", "pty", [["10:00", "do", "Great and Grand Sweet Destination"], ["11:00", "do", "פארק המים Pattaya Park"], ["15:00", "do", "מופע הדולפינים"], ["18:00", "do", "ארוחת פרידה של רון ורקאל: The Sky Gallery"], ["20:30", "do", "שוק Thepprasit"], ["22:30", "stay", "לארוז. מחר רקאל טסה"]]),
    day("2026-12-05", "nest", [["08:00", "stay", "צ׳ק־אאוט מ־Worita"], ["09:30", "go", "רכב פרטי ל־Golden Nest, 1,495 באט. נסגר"], ["11:30", "stay", "מזוודות ב־Golden Nest. המלון נסגר, טווין לרון וטל, 951.75 באט"], ["12:00", "do", "בנגקוק. 5/12 יום האב. חוזרים עד 21:30"], ["19:00", "do", "ארוחת פרידה מרקאל"], ["22:00", "go", "רון מלווה את רקאל לצ׳ק־אין וחוזר למלון"]]),
    day("2026-12-06", "phuket", [
      ["01:35", "go", "רקאל טסה הביתה"],
      ["07:45", "go", "טיסה לפוקט, FD4124, נוחתת 09:30. במסמך: נסגר. בלי קוד הזמנה כאן"],
      ["10:30", "go", "טיוטה · לשדה עד פטונג: מונית מהדלפק 600–700 באט ועוד 100 באט עמלה, Grab, או Smart Bus ב־100 באט. לא הוזמן"],
      ["12:00", "stay", "", "hotel"],
      ["16:00", "do", "שוק Lard Yai בעיר העתיקה. רק בימי ראשון, 16:00–22:00. חינם"],
      ["22:00", "party", "בנגלה רוד. הכי חי בין 22:00 ל־01:00"]
    ]),
    day("2026-12-07", "phuket", [
      ["08:00", "do", "טיוטה · פאנג נגה ואי ג׳יימס בונד, 1,900–2,400 באט. דמי פארק 300 באט בנפרד. לא הוזמן", G + encodeURIComponent("James Bond Island Phuket")],
      ["20:30", "party", "טיוטה · Illuzion. מחיר לא נבדק"]
    ]),
    day("2026-12-08", "phuket", [
      ["09:00", "do", "טיוטה · טרקטורונים: מ־1,400 באט לנהג, עם נוסע 2,550 באט. לא הוזמן", G + encodeURIComponent("Phuket ATV")],
      ["16:00", "do", "Karon Viewpoint ושקיעה ב־Promthep עד 17:45. חינם"],
      ["19:00", "do", "שוק פירות ים בראוואי, כ־100 באט לק״ג"]
    ]),
    day("2026-12-09", "phiphi", [
      ["08:00", "go", "צ׳ק־אאוט ו־Grab ל־Rassada. מונית מפטונג סביב 700 באט, לא אומת מול מחירון רשמי"],
      ["10:00", "go", "טיוטה · אין מעבורת ב־09:00. סירה מהירה סביב 10:00, 750–900 באט, או Chao Koh ב־11:00 או 15:00, 599 באט. דמי נחיתה 20 באט. לא הוזמן", "https://12go.asia/en/travel/phuket/koh-phi-phi?date=2026-12-09"],
      ["15:00", "stay", "", "hotel"],
      ["17:30", "do", "תצפית, 15–20 דק׳, 50 באט במזומן"],
      ["22:00", "party", "Loh Dalum: Slinky ו־Apache. כניסה חינם"]
    ]),
    day("2026-12-10", "phiphi", [
      ["07:00", "do", "טיוטה · מאיה ביי בלי שחייה ולגונת Pileh. משותף 1,200–1,500 באט, דמי פארק 400. לא הוזמן", G + encodeURIComponent("Phi Phi Leh Maya Bay longtail")],
      ["13:00", "do", "Long Beach ו־Shark Point. לונגטייל 100–150 באט"],
      ["22:00", "party", "Loh Dalum, או Reggae Bar"]
    ]),
    day("2026-12-11", "phiphi", [
      ["10:00", "do", "יום חופשי: Bamboo Island, Monkey Beach, או קיאק ל־Nui Bay. מחיר הקיאק לא נבדק"],
      ["16:30", "do", "אופציה · Wang Long בשקיעה. לונגטייל פרטי מ־3,000 באט לסירה", "https://phiphiparadise.travel/en/excursions/koh-phi-phi/private-longtail-charter-phi-phi"],
      ["22:00", "party", "ערב אחרון בפי פי"]
    ]),
    day("2026-12-12", "aonang", [
      ["09:30", "go", "טיוטה · Ao Nang Princess, 650 באט, כולל ואן, נחיתה ב־Nopparat Thara. לאשר ב־12Go. לא הוזמן", "https://12go.asia/en/travel/koh-phi-phi/ao-nang?date=2026-12-12"],
      ["12:30", "stay", "", "hotel"],
      ["17:00", "do", "שקיעה בחוף אאו נאנג ושוק לילה Landmark, 17:00–23:00. חינם"]
    ]),
    day("2026-12-13", "aonang", [
      ["08:00", "do", "טיוטה · עוד לא הוחלט: איי הונג 1,200–1,400 באט ועוד פארק 300, או 4 האיים 750–1,200 ועוד פארק 200. לא הוזמן", G + encodeURIComponent("Krabi Hong Islands 4 Islands tour")],
      ["16:30", "do", "חלופה: לונגטייל לריילי, 100 באט לכיוון"]
    ]),
    day("2026-12-14", "aonang", [
      ["06:00", "do", "טיוטה · Tiger Cave בפתיחה. כ־50 באט"],
      ["15:00", "do", "ריילי ו־Phra Nang, 100 באט לכיוון"],
      ["18:30", "do", "אופציה מהתוכנית: פלנקטון זוהר בריילי, 850 באט, עד 20:30. לא הוזמן"]
    ]),
    day("2026-12-15", "bantai", [
      ["07:00", "go", "טיוטה · Lomprayah: איסוף מאאו נאנג כשעה לפני 08:00 (+150), תונג סאלה 12:45, 1,200 באט. חלופה Boonsiri 09:00, הגעה 15:05, 1,200 באט. לא הוזמן", "https://12go.asia/en/travel/ao-nang/koh-phangan?date=2026-12-15"],
      ["13:30", "stay", "", "hotel"],
      ["18:00", "do", "שוק Phantip. חינם. Walking Street בשבת לא חל בתאריכים האלה"]
    ]),
    day("2026-12-16", "bantai", [
      ["09:00", "do", "ChaCha בבאן טאי: אספרסו 60, לאטה 80/100, אבוקדו וביצה 250 באט", "https://go-chacha.com/"],
      ["15:00", "party", "האלף מון, Harmony Beach, עד 24:00. נקנה"]
    ]),
    day("2026-12-17", "bantai", [
      ["12:00", "stay", "מנוחה"],
      ["16:30", "do", "שקיעה ב־Amsterdam Bar. להגיע עד 16:30. מחיר לא נבדק"],
      ["21:30", "party", "האלף מון, Magic Forest, עד הזריחה. נקנה"]
    ]),
    day("2026-12-18", "tao", [
      ["12:00", "go", "סונגתאו מבאן טאי לתונג סאלה, 100–200 באט. לא סירת בוקר, אחרי מג׳יק פורסט"],
      ["13:00", "go", "טיוטה · Lomprayah, מאה האד 14:15, 600 באט. לא הוזמן", "https://12go.asia/en/travel/koh-phangan/koh-tao?date=2026-12-18"],
      ["15:00", "stay", "", "hotel"],
      ["17:30", "party", "שקיעה ומופעי אש בסאירי. מחיר לא נבדק"]
    ]),
    day("2026-12-19", "tao", [
      ["07:00", "do", "קו נאנג יואן: 250 באט ועוד סירה 250–300. בלי בקבוקי פלסטיק"],
      ["13:00", "do", "חלופה ליום אחר: צלילת היכרות ב־Ban's, 2,500 באט, חצי יום. לא הוזמן", "https://www.bansdivingresort.com/en/tour-item/discover-scuba-diving/"]
    ]),
    day("2026-12-20", "tao", [
      ["07:30", "do", "צבים ב־Shark Bay לפני 09:00. חינם עד 200 באט"],
      ["16:00", "do", "תצפית John-Suwan. כ־100 באט"],
      ["22:00", "party", "Escobar · אופציה. בתוכנית מ־900 באט. לא הוזמן"]
    ]),
    day("2026-12-21", "tao", [
      ["10:00", "do", "Tanote Bay, סירת מונית 150–200 באט, או Freedom Beach"],
      ["16:30", "do", "High the Moon. שעות במקור אחד 09:00–00:00. המבורגר 220–250 באט", "https://kohtao-live.com/highmoon/"]
    ]),
    day("2026-12-22", "haadrin", [
      ["09:30", "go", "טיוטה · Lomprayah מ־Mae Haad, 600 באט, תונג סאלה 10:30, ואז סונגתאו להאד רין 100–200 באט. לא הוזמן", "https://12go.asia/en/travel/koh-tao/haad-rin?date=2026-12-22"],
      ["12:30", "stay", "", "hotel"],
      ["22:00", "party", "Utopia עם Astrix · אופציה, 65$ לכרטיס. עוד לא נקנה"]
    ]),
    day("2026-12-23", "haadrin", [
      ["10:00", "do", "יום חוף. Bottle Beach אם לא הספקתם. מחיר לא נבדק"],
      ["22:00", "party", "Jungle Experience בבאן טאי, 22:00–06:00, מ־1,000 באט. תעודה מזהה. לא הוזמן"]
    ]),
    day("2026-12-24", "haadrin", [
      ["14:00", "stay", "מנוחה. מזומן: כספומטים נגמרים סביב הפול מון"],
      ["20:00", "party", "פול מון, האד רין נוק, עד כ־06:00. כניסה 200 באט במזומן בשער. אין כרטיס אונליין", "https://www.fullmoonpartythailand.com/dates"]
    ]),
    day("2026-12-25", "haadrin", [
      ["13:00", "stay", "התאוששות על החוף"],
      ["16:00", "do", "אופציה: מפל פאנג. מחיר לא במחקר"]
    ]),
    day("2026-12-26", "samui", [
      ["09:30", "go", "טיוטה · אין הפלגה ב־11:30. Haad Rin Queen ב־09:30 או 16:00, 200 באט, כ־50 דק׳. לא הוזמן", "https://haadrinqueen.com/Schedule"],
      ["12:00", "stay", "", "hotel"],
      ["14:00", "party", "ARKbar: פול פארטי מ־14:00, מופעי אש מ־20:00. מחיר לא נבדק"]
    ]),
    day("2026-12-27", "samui", [
      ["08:00", "do", "אנג תונג. פתוח בתאריכים האלה. מחיר לא נבדק. להזמין מראש"],
      ["19:00", "party", "ערב בצ׳אוונג"]
    ]),
    day("2026-12-28", "samui", [
      ["09:00", "do", "Pig Island. מחיר לא נבדק"],
      ["18:00", "do", "Fisherman’s Village. השוק הגדול רק בשישי. ב־28/12 יש שוק קטן יותר. חינם"]
    ]),
    day("2026-12-29", "samui", [
      ["10:00", "do", "למאי. חינם"],
      ["17:00", "stay", "לארוז"],
      ["21:00", "party", "אופציה · Green Mango עד 04:00. מחיר לא נבדק"]
    ]),
    day("2026-12-30", "bkk2", [
      ["—", "go", "טיסה USM–BKK עוד לא נבחרה. בגוגל פלייטס 11,940 באט לשניים, כ־1,170 ₪. Vietjet 13:10 היה רעיון, בלי מחיר שנבדק", "https://www.google.com/travel/flights?q=Flights%20from%20USM%20to%20BKK%20on%202026-12-30%20one%20way"],
      ["18:00", "stay", "", "hotel"],
      ["20:00", "do", "קאו סאן. אופציה: Tichuca, כניסה חינם, דרכון מקורי, מגיל 20", "https://www.tichuca.co/post/tichuca-faqs"]
    ]),
    day("2026-12-31", "bkk2", [
      ["12:00", "stay", "יום פנוי. סילבסטר לא הוחלט"],
      ["20:00", "party", "הרשימה למטה. Early Bird של ABar, 6,000 באט, נגמר ב־30/11"]
    ]),
    day("2027-01-01", "bkk2", [
      ["13:00", "stay", "מנוחה"],
      ["16:00", "do", "אופציה · Mahanakhon SkyWalk. 1,000 באט עד 15:30, או 1,200 עד 19:00", "https://www.kingpowermahanakhon.co.th/experience/mahanakhon-skywalk"],
      ["19:00", "do", "Jodd Fairs. חינם"]
    ]),
    day("2027-01-02", "bkk2", [
      ["09:00", "do", "צ׳טוצ׳אק. להגיע ב־09:00. חינם"],
      ["19:00", "do", "אופציה מהתוכנית: שייט ארוחת ערב, 1,750 באט. לא הוזמן"]
    ]),
    day("2027-01-03", "bkk2", [
      ["09:00", "do", "הארמון הגדול ו־Wat Pho, לבוש צנוע. מחיר כרטיס לא במחקר"],
      ["12:00", "stay", "צ׳ק־אאוט. צריך פתרון למזוודות עד הטיסה"],
      ["21:30", "go", "להגיע לסוברנבומי"]
    ]),
    day("2027-01-04", "home", [["01:35", "go", "טיסה הביתה. נסגר. בלי קוד הזמנה כאן"]])
  ];

  return {
    stops: stops,
    days: days,
    nye: [
      { name: "Centara, Pool Deck, קומה 26", meta: "19:00–01:00 · מ־3,000 באט · הכרטיסים עוד לא בשוק", url: "https://bangkok-rooftops.com/nye/centara-grand/" },
      { name: "Centara, Lotus Garden", meta: "21:00–01:00 · 3,955 באט" },
      { name: "Centara, Red Sky, קומה 56", meta: "אזל" },
      { name: "Centara, COCOA XO", meta: "21:00–02:00 · 9,599++ באט, כ־11,298 כולל מס" },
      { name: "Beyond Altitude", meta: "1,000 באט, בדלת 1,200 · כולל משקה אחד", url: "https://megatix.in.th/events/madstashwestin-nye2027" },
      { name: "The Speakeasy", meta: "3,000 באט · 2 כוסות בועות", url: "https://www.thespeakeasyrooftopbarbangkok.com/sunset-sessions-offers" },
      { name: "ABar Rooftop", meta: "6,000 עד 30/11, אחר כך 6,500, בדלת 8,000 · 21:00–02:00", url: "https://megatix.in.th/events/land-of-dreams-countdown-party-2027-abar-rooftop" },
      { name: "Sky Beach", meta: "12,000++ באט", url: "https://megatix.in.th/events/new-years-eve-skybeach" },
      { name: "זיקוקי ICONSIAM", meta: "חינם · אפליקציית ONESIAM וכרטיס תור", url: "https://iconsiam.com/en/promotions/amazing-thailand-countdown-2027-how-to-get-ticket" },
      { name: "Countdown ב־CentralWorld", meta: "חינם · פרטים עוד לא פורסמו" }
    ],
    money: {
      note: "שולם לפי הסיכום מ־26/11. עמודת הצפוי משם לא נכנסה: היא כללה מלונות שלא נבחרו.",
      paid: [
        { who: "רון", ils: 8275 },
        { who: "טל", ils: 7267 },
        { who: "רקאל", ils: 3891 }
      ],
      debts: [
        { text: "טל חייב לרון", ils: 5729 },
        { text: "רקאל חייבת לרון", ils: 3338 },
        { text: "רקאל חייבת לטל", ils: 350 }
      ],
      debtNote: "כולל הורדה של 150 ₪, כסף ויזה שטל העביר לרון."
    },
    tasks: [
      { id: "hotels", text: "לבחור מלון בכל יעד מ־6/12. הבחירה כאן מעדכנת את היום ואת החשבון, ועדיין לא מזמינה" },
      { id: "ferry9", text: "לאשר ב־12Go את 9/12: סירה סביב 10:00, או Chao Koh ב־11:00 או 15:00 ב־599 באט. אין 09:00" },
      { id: "ferry26", text: "לאשר את 26/12: Haad Rin Queen ב־09:30 או 16:00, 200 באט. אין 11:30" },
      { id: "full", text: "לא לבחור את Koh Tao Beach Club ואת Pandora Café. שניהם מלאים" },
      { id: "nye", text: "סילבסטר 31/12 לא הוחלט. Early Bird של ABar ב־6,000 נגמר ב־30/11" },
      { id: "bags", text: "פתרון למזוודות ב־3/1: לייט צ׳ק־אאוט, אחסון, או לילה נוסף. הטיסה ב־01:35" },
      { id: "flight30", text: "לבחור טיסה מסמוי לבנגקוק ב־30/12. בגוגל פלייטס 11,940 באט לשניים. עוד לא הוזמן" },
      { id: "half", text: "האלף מון 16–17/12 כבר נקנה. לשמור את הכרטיס בטלפון" },
      { id: "owe", text: "טל חייב לרון 5,729 ₪, לפי הסיכום מ־26/11" }
    ]
  };
})();
