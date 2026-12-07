# Thailand trip

Standalone static site for the Thailand trip, 19 Nov 2026 through 4 Jan 2027. Hebrew, right to left, and laid out for a phone.

Picking a hotel saves the choice in this browser and updates that day's plan and the money screen. Nothing is booked from the site.

The route screen is a map of Thailand (Leaflet, OpenStreetMap tiles). Pins are general locations for each stop, not hotel addresses. Departure and the flight home sit on the timeline, outside that map. Tiles load from the network when the route screen opens.

The lodging tab loads `lodging.js` when it opens. Those prices stay in THB. Choosing one updates the day and the money screen. "הוסף יעד" opens a prefilled GitHub issue. The repository needs a `destination` label for that issue to be tagged.

A stop with a file at `data/lodging/<stopid>.json` shows that file’s hotels and map in the lodging tab. Phuket, Phi Phi, Ao Nang, Baan Tai, Koh Tao, Haad Rin, Samui, and Bangkok Sukhumvit are included. Koh Tao and Bangkok Sukhumvit prices were captured on 30/11/2026. The price line is the stay total for however many nights the file records.

Serve this folder from its root:

```bash
python3 -m http.server 4173
```

Open http://localhost:4173/
