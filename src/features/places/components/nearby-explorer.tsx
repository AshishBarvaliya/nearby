"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { formatDistance } from "@/lib/geo";
import { usePlaces } from "../hooks/use-places";
import { useSearchState } from "../hooks/use-search-state";
import type { PlacesSearchResult } from "../types";
import { LocationForm } from "./location-form";
import { PlaceList } from "./place-list";
import { SearchForm } from "./search-form";

const PlacesMap = dynamic(() => import("./places-map"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-line" />,
});

export function NearbyExplorer({ mapsApiKey }: { mapsApiKey: string }) {
  const [search, updateSearch] = useSearchState();
  const { state, retry } = usePlaces(search);

  return (
    <div className="space-y-4 sm:space-y-5">
      <div className="space-y-5 rounded-3xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <LocationForm
          location={search.location}
          onChange={(location) => updateSearch({ location })}
        />
        <div className="h-px bg-line" />
        <SearchForm
          query={search.query}
          radius={search.radius}
          onSearch={(query) => updateSearch({ query })}
          onRadiusChange={(radius) => updateSearch({ radius })}
        />
      </div>
      <section aria-label="Results" aria-busy={state.status === "loading"}>
        {state.status === "idle" && (
          <div
            role="status"
            className="rounded-3xl border border-dashed border-line bg-surface/70 px-5 py-10 text-center"
          >
            <span
              aria-hidden
              className="mx-auto mb-3 grid size-12 place-items-center rounded-2xl bg-accent-soft text-accent"
            >
              <svg viewBox="0 0 24 24" className="size-6" fill="currentColor">
                <path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z" />
              </svg>
            </span>
            <p className="text-muted">
              {search.query
                ? `Set a location to see results for “${search.query}”.`
                : search.location
                  ? "Now search for what you need."
                  : "Results will appear here once you set a location and search."}
            </p>
          </div>
        )}
        {state.status === "loading" && (
          <div role="status" className="space-y-3">
            <p className="text-sm font-medium text-muted">Searching live listings…</p>
            <div className="grid gap-3 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="h-28 animate-pulse rounded-2xl bg-surface shadow-card" />
                <div className="h-28 animate-pulse rounded-2xl bg-surface shadow-card" />
                <div className="h-28 animate-pulse rounded-2xl bg-surface shadow-card" />
              </div>
              <div className="hidden h-80 animate-pulse rounded-2xl bg-surface shadow-card lg:block" />
            </div>
          </div>
        )}
        {state.status === "done" && !state.result.ok && (
          <div role="alert" className="space-y-3 rounded-3xl bg-danger-soft p-5">
            <p className="text-danger">{state.result.error.message}</p>
            {state.result.error.code.startsWith("UPSTREAM") && (
              <button
                type="button"
                onClick={retry}
                className="min-h-11 rounded-xl bg-accent px-4 font-medium text-white hover:bg-accent-hover"
              >
                Try again
              </button>
            )}
          </div>
        )}
        {state.status === "done" && state.result.ok && (
          <Results data={state.result.data} mapsApiKey={mapsApiKey} />
        )}
      </section>
    </div>
  );
}

function Results({ data, mapsApiKey }: { data: PlacesSearchResult; mapsApiKey: string }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { places, total } = data;
  const area = `within ${formatDistance(data.radius)}${data.centerLabel ? ` of ${data.centerLabel}` : ""}`;

  return (
    <div className="space-y-4">
      <div role="status" className="space-y-2">
        <h2 className="font-display text-2xl font-semibold tracking-tight">{data.understoodAs}</h2>
        <p className="text-sm text-muted">
          {total === 0
            ? `Nothing listed ${area}. Try a larger distance or simpler words.`
            : total > places.length
              ? `Nearest ${places.length} of ${total} ${area}`
              : `${total} ${total === 1 ? "result" : "results"} ${area}, nearest first`}
        </p>
        {data.truncated && (
          <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
            There are too many matches here to check them all, so closer ones may be missing. Choose
            a smaller distance.
          </p>
        )}
        {data.openingTimesIgnored && (
          <p className="rounded-xl bg-warn-soft px-3 py-2 text-sm text-warn">
            We cannot filter by opening times yet. Check the listed hours before you go.
          </p>
        )}
      </div>
      {total === 0 && (
        <div className="rounded-3xl border border-dashed border-line bg-surface px-5 py-10 text-center text-muted">
          No matching places in this area yet.
        </div>
      )}
      {total > 0 && (
        <div className="lg:grid lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:items-start lg:gap-5">
          <div className="sticky top-3 isolate z-10 mb-3 h-64 overflow-hidden rounded-2xl border border-line shadow-card sm:h-72 lg:top-4 lg:order-last lg:mb-0 lg:h-[calc(100dvh-2rem)]">
            <PlacesMap
              apiKey={mapsApiKey}
              center={data.center}
              places={places}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>
          <PlaceList places={places} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
      )}
    </div>
  );
}
