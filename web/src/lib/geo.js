export function haversine(a, b) {
  if (a?.lat == null || b?.lat == null) return null;
  const r = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * r * Math.asin(Math.min(1, Math.sqrt(s)));
}

export function googleDirLinks(points) {
  const pts = (points || []).filter((p) => p.lat != null && p.lng != null);
  if (!pts.length) return [];
  if (pts.length === 1) return [`https://www.google.com/maps/search/?api=1&query=${pts[0].lat},${pts[0].lng}`];
  const links = [];
  for (let i = 0; i < pts.length - 1; i += 9) {
    const slice = pts.slice(i, Math.min(pts.length, i + 11));
    const origin = slice[0];
    const dest = slice[slice.length - 1];
    const via = slice.slice(1, -1).map((p) => `${p.lat},${p.lng}`).join("|");
    let url = `https://www.google.com/maps/dir/?api=1&origin=${origin.lat},${origin.lng}&destination=${dest.lat},${dest.lng}&travelmode=driving`;
    if (via) url += `&waypoints=${encodeURIComponent(via)}`;
    links.push(url);
  }
  return links;
}
