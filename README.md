# Nearby

A mobile-first web app for finding real businesses and services near you.

Set a location (detected or typed), ask for something in plain words such as "pharmacies near me" or
"cafes in Glenelg", and see matching places nearest first, in a list and on a map. Results refresh
whenever the location, request or distance changes.

## Setup

Requires Node.js 22.13 or later and pnpm. Browser tests also need Google Chrome.

```bash
pnpm install
pnpm dev
```

Open http://localhost:3000. No API keys are needed. Optional settings are in `.env.example`.

## Checks

```bash
pnpm check
```

This runs formatting, lint, types, unit tests with coverage, a production build and browser tests.

## Data source and trade-offs

| Need            | Source                       | Limits we respect                                 |
| --------------- | ---------------------------- | ------------------------------------------------- |
| Places          | Overpass API (OpenStreetMap) | Cached for up to an hour; second server as backup |
| Typed locations | Nominatim (OpenStreetMap)    | One request per second; no lookups while typing   |
| Map images      | OpenStreetMap tiles          | Light use, with attribution                       |

OpenStreetMap was chosen over Google Places because it needs no key or billing, and its licence
allows caching. In return there are no ratings or photos, and coverage varies by area.

Requests are understood with fixed rules in `src/features/places/server/interpret-request.ts`, not
an AI model, so they are free, fast and testable.

## Known limits

- Opening hours are shown but cannot be filtered yet; the app says so when asked for "open now".
- Distances are straight lines, not travel distances.
- The public servers suit a demo, not heavy traffic. Growth needs a hosted data source, a shared
  cache and rate limiting on our own API.
- The chosen location is part of the page URL, so sharing a link shares it (to about 11 m).

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Leaflet, Zod, Vitest and Playwright.

Architecture and coding rules are in [AGENTS.md](AGENTS.md).
