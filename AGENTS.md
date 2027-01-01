<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Nearby: project rules

Nearby is a mobile-first web app that finds real businesses and services near a location from a
keyword or plain-language request. Working user journeys on real data matter more than size.

These rules are the single source for every AI tool; `CLAUDE.md` and `.cursor/rules/` only point
here. If a rule is wrong, change it here; do not work around it.

## Commands

- `pnpm dev`: start the app on port 3000
- `pnpm test`: fast unit and component tests; `pnpm test:watch` while working
- `pnpm test:e2e`: build, then test the production app in Chrome
- `pnpm check`: everything CI runs. It must pass before work is called done.

## Architecture

```
src/app/          Routes only: pages, layouts, API handlers. Thin; no business logic.
src/features/<x>/ One product area: components/, hooks/, server/, schema.ts, types.ts
src/components/   Shared UI with no product knowledge
src/server/       Server-only infrastructure: env, logger, HTTP client
src/lib/          Small pure helpers, safe in the browser and on the server
e2e/              Browser tests of user journeys
```

- Imports point one way: `app -> features -> components | server -> lib`. ESLint enforces this.
- Every file that touches secrets, env or external APIs starts with `import "server-only"`.
- Put code in the feature that uses it. Move it to a shared folder when a second feature needs it.
- Hide each external data source behind a provider that returns our own types, never the source's
  raw shape. Swapping the source must not touch the UI.
- No barrel `index.ts` files, empty folders or abstractions for imagined needs.

## Next.js

- Server Components by default. Add `"use client"` only at the smallest part that needs state,
  effects or browser APIs such as geolocation and maps.
- Keep shareable state (location, search text) in the URL so refresh, back and links work.
- Wrap uncached or request-time data in `<Suspense>` with a fallback that holds its space.
- The browser talks only to our own API routes. Do not export `runtime` or `dynamic`; they are
  unsupported with Cache Components.

## Data and errors

- Call external APIs only through `requestJson` in `src/server/http`. It handles timeouts, limited
  retries, validation and logs.
- Validate all outside data with Zod: query strings, request bodies, env and API responses.
- Return expected failures as `Result`; throw only for bugs. This is required inside `"use cache"`,
  where thrown errors lose their code and message in production.
- API routes return `jsonResponse(result)`: `{ data }` or `{ error: { code, message } }`.
- Every data view handles loading, empty, error and success. An error is never shown as "no results".
- Never show sample, invented or stale data as live. If a source fails, say so.

## Performance and scale

- Cache repeatable lookups in a `"use cache"` helper with an explicit `cacheLife`. On failure, call
  `cacheLife("seconds")` instead so an outage is not remembered.
- Round coordinates before using them in a cache key (3 decimals is about 110 m), then calculate
  displayed distances from the exact position.
- The default cache lives in one server's memory and is mostly lost between serverless requests. Do
  not rely on it for upstream quotas; use `"use cache: remote"` or a shared store for that.
- Keep the server stateless: no per-user data or counters in module variables.
- Debounce typed input, cancel outdated requests, and never let an old response replace a newer one.
- Limit every query: radius, result count and text length. Run independent requests in parallel.
- Load maps and other heavy browser libraries with `next/dynamic`. Justify each new dependency.

## Security and privacy

- Read settings only from `src/server/env.ts`, and add each one to `.env.example`. Never commit
  secrets or give them a `NEXT_PUBLIC_` name.
- Location is personal data. Ask only after a user action, do not store it, and never log it or the
  search text.
- Add new browser-facing hosts to the CSP in `next.config.ts` one at a time. No wildcards.
- Render external text as text, never with `dangerouslySetInnerHTML`. Accept only `http(s)` links.
- Public routes that spend upstream quota need rate limiting before launch.
- Follow each source's terms: usage limits, attribution and caching. Record the choice and its
  trade-off in the README. Never scrape or bypass access controls.

## Code style

- Strict TypeScript: no `any`, no `!`, no unchecked `as`. Derive types from Zod schemas.
- Files are `kebab-case`, components `PascalCase`, other names descriptive. One purpose per file.
- Comments explain why, not what. Delete dead code.
- Use semantic HTML, labels, keyboard support and touch targets of at least 44px. Never rely on
  colour alone. Design for a 360px screen first.

## Testing

- New behaviour ships with a test, and a bug fix starts with a test that fails.
- Logic: `*.test.ts` beside the code. Components: `*.test.tsx`, found by role and visible text.
  User journeys and async Server Components: `e2e/*.spec.ts`.
- Test behaviour, including failures: timeout, rate limit, bad response, denied location, no results.
- Automated tests never call live APIs. In unit tests, stub `fetch` with realistic responses. Check
  live sources by hand, and say which checks were live.
- Coverage of `lib`, `server` and `features` stays at 80% or more. Never lower it, skip a test or
  silence a lint rule to get a pass.

## Working process

1. Read the relevant code and the bundled Next.js guide before changing anything.
2. Make the smallest complete change. Ask before adding a service, paid API or large dependency.
3. Run `pnpm check`, then look at UI changes in a browser at mobile and desktop sizes.
4. Report what was verified, what was not, and any trade-off.
