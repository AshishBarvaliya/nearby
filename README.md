# Nearby

A mobile-first web app for finding real businesses and services near you.

Set a location (detected or typed), ask for something in plain words such as "pharmacies near me" or
"cafes in Glenelg", and see matching places nearest first, in a list and on a map. Results refresh
whenever the location, request or distance changes.

## Setup

Requires Node.js 22.13 or later and pnpm. Browser tests also need Google Chrome.

```bash
cp .env.example .env.local
# Put a Google Maps Platform key in GOOGLE_MAPS_API_KEY.
pnpm install
pnpm dev
```

Open http://localhost:3000. Enable billing on the Cloud project, plus the Maps JavaScript API,
Places API (New) and Geocoding API. Restrict the key by HTTP referrer. Settings are listed in
`.env.example`.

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
