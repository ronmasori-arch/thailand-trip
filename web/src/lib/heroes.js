const STOPS = [
  ["62058879-aa1f-50fa-809c-61452f02f4e9", "out", "יציאה"],
  ["fb9d900d-89e4-5027-9316-4774f1bd16b6", "bkk1", "בנגקוק"],
  ["56bfa6b2-09c3-5a61-b8d5-1e46d1dac49e", "cnx", "צ׳יאנג מאי"],
  ["280dd9c8-a49e-5cc0-b436-9a536f4deb6c", "pai", "פאי"],
  ["15043d7a-971e-5bdf-b803-d21e849b1e15", "pty", "פטאיה"],
  ["9055995d-24e9-55b8-9a3b-a1c215b530a6", "nest", "ליד סוברנבומי"],
  ["483a4a4e-9264-57aa-a565-760fe3a0e10a", "phuket", "פוקט"],
  ["2c9d8506-5a83-5db9-8d40-036eec73a7a5", "phiphi", "פי פי"],
  ["3ccdf7f8-277e-57f6-91c5-0aceef9af7ca", "aonang", "אאו נאנג"],
  ["e4a592f2-f5b3-527e-949f-4d71810a49d7", "bantai", "באן טאי"],
  ["56efb44a-d725-531b-b319-4006da21d122", "tao", "קו טאו"],
  ["6a7d85fc-9464-5284-990e-836c372d8cfa", "haadrin", "האד רין"],
  ["25396269-44eb-57cb-b519-42094d0943bb", "samui", "סמוי"],
  ["32d8fa8f-ca10-55b6-b56c-01df361a93b6", "bkk2", "בנגקוק"],
  ["1490fdb6-497b-531c-b83f-0bf15ef0d4fc", "home", "הביתה"],
];

const byId = {};
const bySlug = {};
const byName = {};
for (const [id, slug, name] of STOPS) {
  const src = `/heroes/${slug}.jpg`;
  byId[id] = src;
  bySlug[slug] = src;
  if (!byName[name]) byName[name] = src;
}

export function heroFor(stop) {
  if (!stop) return "";
  return byId[stop.id] || bySlug[stop.slug] || byName[stop.name] || "";
}
