# Nearby

A mobile-first web app for finding real businesses and services near you.

**Status:** foundation only. Location, search and live results are not built yet.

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

## Stack

Next.js (App Router), React, TypeScript, Tailwind CSS, Zod, Vitest and Playwright.

Architecture and coding rules are in [AGENTS.md](AGENTS.md).
