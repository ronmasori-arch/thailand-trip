# Daily Traveling

Hebrew trip planner. Production: https://daily-traveling.vercel.app

The first trip is Thailand, 19 Nov 2026 through 4 Jan 2027. The app is right to left and laid out for a phone.

Picking a hotel saves the choice in this browser and updates that day's plan and the money screen. Nothing is booked from the site.

The route screen is a map of Thailand (Leaflet, OpenStreetMap tiles). Pins are general locations for each stop, not hotel addresses. Departure and the flight home sit on the timeline, outside that map. Tiles load from the network when the route screen opens.

The lodging tab loads `lodging.js` when it opens. Those prices stay in THB. Choosing one updates the day and the money screen. "הוסף יעד" opens a prefilled GitHub issue. The repository needs a `destination` label for that issue to be tagged.

A stop with a file at `data/lodging/<stopid>.json` shows that file’s hotels and map in the lodging tab. Phuket, Phi Phi, Ao Nang, Baan Tai, Koh Tao, Haad Rin, Samui, and Bangkok Sukhumvit are included. Koh Tao and Bangkok Sukhumvit prices were captured on 30/11/2026. The price line is the stay total for however many nights the file records.

## Planner

`web/` is the Hebrew planner. Vercel builds it with `npm run build` and publishes `web/dist`.

Apply the database yourself, in this order, in the Supabase SQL editor:

1. `supabase/migrations/0001_init.sql`
2. Sign in once with a magic link so your user exists.
3. Edit `owner_email` at the top of `supabase/seed/thailand_trip.sql`.
4. `supabase/seed/thailand_trip.sql`

Re-running either file updates the same rows. Affiliate ids in `web/src/lib/partners.js` are empty on purpose. Lodging for Ao Nang, Samui, Koh Tao, and Bangkok Sukhumvit is in `data/lodging/` and in the planner bundle.

```bash
npm install
npm run dev
```

The earlier static files are still in the repo. Serve them from the folder root:

```bash
python3 -m http.server 4173
```

Open http://localhost:4173/
