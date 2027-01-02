# Nearby

A mobile-first web app for finding real businesses and services near you.

Set a location (detected or typed), ask for something in plain words such as "pharmacies near me" or
"cafes in Glenelg", and see matching places nearest first, in a list and on a map. Results refresh
whenever the location, request or distance changes.

## Setup

Requires Node.js 22.13 or later and pnpm. Browser tests also need Google Chrome. The Node version is
in `.nvmrc`.

1. Clone the repository and open the project folder.

```bash
git clone https://github.com/AshishBarvaliya/nearby.git
cd nearby
```

2. Create a Google Maps Platform key.

   - Open [Google Cloud Console](https://console.cloud.google.com/).
   - Create or select a project and turn on billing.
   - Enable **Maps JavaScript API**, **Places API (New)** and **Geocoding API**.
   - Create an API key and restrict it by HTTP referrer, for example `http://localhost:3000/*`.
   - Places and Geocoding stay on the server. Maps JavaScript runs in the browser, so this key is
     visible there.

3. Copy the example settings and paste the key.

```bash
cp .env.example .env.local
```

Put the key in `GOOGLE_MAPS_API_KEY`. Other settings are listed in `.env.example`. The app will
not start without this key.

4. Install and start the app.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000.

To run the production build:

```bash
pnpm build
pnpm start
```

## User journey

1. Open the home page. The page asks where to look. Results stay empty until a location and a
   search are both set.
2. Set a location in one of two ways:
   - Tap **Use my location** and allow the browser prompt. The page then says it is searching
     around **Your location**. If access is blocked or the device cannot find a position, the page
     asks you to type a location instead.
   - Or type a city, suburb or address. Suggestions appear while you type. Pick one, or press
     **Set** to look up the typed name. If several places match, **Not the right place?** lists the
     others.
3. Search for what you need. Type a keyword or a short request, such as `pharmacies near me` or
   `cafes in Glenelg`, then press **Search**. The chips (**Pharmacies**, **Coffee**, **Groceries**,
   **Restaurants**, **ATM**, **Petrol**) run the same search. **Within** starts at 2 km and can be
   changed to 1 km, 5 km or 10 km.
4. Read the results. Matching places appear nearest first, with name, category, address, listed
   hours and straight-line distance. The same places appear as numbered pins on the map. The heading
   shows what the request was understood as, for example **Pharmacies**.
5. Use a result:
   - **Show on map** selects that place and pans the map to it. Tapping a pin does the same.
   - **Directions** opens Google Maps.
   - **Call**, **Website** and **Source** appear when Google lists them.
6. Change the search. A new location, request or **Within** distance runs a new search. A request
   can also name a place (`cafes in Glenelg`) or a distance (`atm within 500m`). Asking for places
   that are open now keeps only listings Google reports as open.
7. Refresh, go back, or share the link. The location and request stay in the page URL, so those
   actions keep the same search.

If nothing matches, the page says so and suggests a larger distance or simpler words. If Google
returned more matches than the search can check, a warning says closer places may be missing. If the
search fails, the page shows the error and **Try again**. A failed search is never shown as "no
results".

## Checks

```bash
pnpm check
```

This runs formatting, lint, types, unit tests with coverage, a production build and browser tests.

## Data source and trade-offs

| Need            | Source                                 | Limits we respect                                        |
| --------------- | -------------------------------------- | -------------------------------------------------------- |
| Places          | Places API (New) Text Search           | No long-lived cache of listing content                   |
| Typed locations | Autocomplete, Place Details, Geocoding | Suggestions while typing; Set still geocodes a full name |
| Map             | Maps JavaScript API                    | Google attribution stays on the map                      |
| Directions      | Google Maps URLs                       | Opens in Google Maps; we do not compute the route        |

Google was chosen because it can return live business details, opening hours and a familiar map.
In return the project needs a billed API key, listing content is not cached, and the Maps key is
visible in the browser.

Requests are understood with fixed rules in `src/features/places/server/interpret-request.ts`, not
an AI model, so they are free, fast and testable.

## Known limits

- Distances are straight lines, not travel distances.
- Google Places Text Search returns a limited number of matches, so a busy area can be truncated.
- The chosen location is part of the page URL, so sharing a link shares it (to about 11 m).
- Public routes that spend Google quota still need rate limiting before a real launch.

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Google Maps Platform, Zod, Vitest and
Playwright.

Architecture and coding rules are in [AGENTS.md](AGENTS.md).
