import { Suspense } from "react";
import { NearbyExplorer } from "@/features/places/components/nearby-explorer";

export default function HomePage() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-7xl flex-col px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-6 lg:px-8">
      <header className="mb-5 flex items-start gap-3 sm:mb-6 sm:items-center">
        <span
          aria-hidden
          className="mt-0.5 grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-white shadow-card sm:mt-0"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
            <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" />
          </svg>
        </span>
        <div className="min-w-0">
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Nearby</h1>
          <p className="text-sm text-muted sm:text-base">
            Find businesses and services around you.
          </p>
        </div>
      </header>
      <main className="flex-1">
        <Suspense
          fallback={
            <div className="h-72 animate-pulse rounded-3xl border border-line bg-surface shadow-card" />
          }
        >
          <NearbyExplorer />
        </Suspense>
      </main>
      <footer className="mt-10 border-t border-line pt-4 text-sm leading-6 text-muted">
        Listings come from{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          className="font-medium text-accent underline underline-offset-4"
          target="_blank"
          rel="noreferrer"
        >
          © OpenStreetMap contributors
        </a>{" "}
        and may be incomplete. Distances are straight-line.
      </footer>
    </div>
  );
}
