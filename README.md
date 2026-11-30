# Thailand trip

Standalone static site for the Thailand trip, 19 Nov 2026 through 4 Jan 2027. Hebrew, right to left, and laid out for a phone.

Picking a hotel saves the choice in this browser and updates that day's plan and the money screen. Nothing is booked from the site.

The route screen is a map of Thailand (Leaflet, OpenStreetMap tiles). Pins are general locations for each stop, not hotel addresses. Departure and the flight home sit on the timeline, outside that map. Tiles load from the network when the route screen opens.

Serve this folder from its root:

```bash
python3 -m http.server 4173
```

Open http://localhost:4173/
