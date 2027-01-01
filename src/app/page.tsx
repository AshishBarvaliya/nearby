import { Suspense } from "react";
import { NearbyExplorer } from "@/features/places/components/nearby-explorer";

export default function HomePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6">
      <header className="mb-5">
        <h1 className="text-3xl font-semibold tracking-tight">Nearby</h1>
        <p className="text-slate-600">Find businesses and services around you.</p>
      </header>
      <main>
        <Suspense fallback={<div className="h-64 animate-pulse rounded-lg bg-slate-100" />}>
          <NearbyExplorer />
        </Suspense>
      </main>
      <footer className="mt-8 border-t border-slate-200 pt-4 text-sm text-slate-600">
        Listings come from{" "}
        <a
          href="https://www.openstreetmap.org/copyright"
          className="underline underline-offset-4"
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
