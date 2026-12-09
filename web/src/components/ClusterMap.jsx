import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet.markercluster";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";
import { esc } from "../lib/format.js";

export default function ClusterMap({ points, focusId, onPick, onMapClick }) {
  const node = useRef(null);
  const mapRef = useRef(null);
  const layerRef = useRef(null);
  const markersRef = useRef(new Map());
  const pointsRef = useRef(points);
  const onPickRef = useRef(onPick);
  const onMapClickRef = useRef(onMapClick);
  pointsRef.current = points;
  onPickRef.current = onPick;
  onMapClickRef.current = onMapClick;
  const key = points.map((point) => `${point.id}:${point.lat}:${point.lng}`).join("|");

  useEffect(() => {
    if (!node.current || mapRef.current) return undefined;
    const map = L.map(node.current, { zoomControl: true });
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; OpenStreetMap',
      maxZoom: 18,
    }).addTo(map);
    map.on("click", (event) => onMapClickRef.current?.({ lat: event.latlng.lat, lng: event.latlng.lng }));
    mapRef.current = map;
    const timer = setTimeout(() => map.invalidateSize(), 80);
    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (layerRef.current) layerRef.current.remove();
    const group = L.markerClusterGroup();
    const markers = new Map();
    const bounds = [];
    for (const point of pointsRef.current) {
      if (point.lat == null || point.lng == null) continue;
      const marker = L.marker([Number(point.lat), Number(point.lng)], {
        icon: L.divIcon({ className: "pin", iconSize: [16, 16], iconAnchor: [8, 8] }),
      });
      const html = `<strong>${esc(point.title || "")}</strong>${point.detail ? `<br>${esc(point.detail)}` : ""}`;
      marker.bindPopup(html);
      marker.on("click", () => onPickRef.current?.(point.id));
      group.addLayer(marker);
      markers.set(point.id, marker);
      bounds.push([Number(point.lat), Number(point.lng)]);
    }
    group.addTo(map);
    layerRef.current = group;
    markersRef.current = markers;
    if (bounds.length === 1) map.setView(bounds[0], 13);
    else if (bounds.length) map.fitBounds(bounds, { padding: [28, 28], maxZoom: 13 });
    else map.setView([12.8, 100.5], 5);
    setTimeout(() => map.invalidateSize(), 60);
  }, [key]);

  useEffect(() => {
    if (!focusId) return;
    const marker = markersRef.current.get(focusId);
    const group = layerRef.current;
    if (!marker || !group) return;
    group.zoomToShowLayer(marker, () => marker.openPopup());
  }, [focusId, key]);

  return <div ref={node} className="map" role="application" aria-label="מפה" />;
}
