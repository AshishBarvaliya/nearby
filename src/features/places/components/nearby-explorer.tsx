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
  loading: () => <div className="size-full bg-slate-100" />,
});

export function NearbyExplorer() {
  const [search, updateSearch] = useSearchState();
  const { state, retry } = usePlaces(search);

  return (
    <div className="space-y-5">
      <LocationForm
        location={search.location}
        onChange={(location) => updateSearch({ location })}
      />
      <SearchForm
        query={search.query}
        radius={search.radius}
        onSearch={(query) => updateSearch({ query })}
        onRadiusChange={(radius) => updateSearch({ radius })}
      />
      <section aria-label="Results" aria-busy={state.status === "loading"}>
        {state.status === "idle" && (
          <p role="status" className="py-8 text-slate-600">
            {search.query
              ? `Set a location to see results for “${search.query}”.`
              : search.location
                ? "Now search for what you need."
                : "Results will appear here once you set a location and search."}
          </p>
        )}
        {state.status === "loading" && (
          <p role="status" className="animate-pulse py-8 text-slate-600">
            Searching live listings…
          </p>
        )}
        {state.status === "done" && !state.result.ok && (
          <div role="alert" className="space-y-3 rounded-lg bg-red-50 p-4">
            <p className="text-red-900">{state.result.error.message}</p>
            {state.result.error.code.startsWith("UPSTREAM") && (
              <button
                type="button"
                onClick={retry}
                className="min-h-11 rounded-lg bg-teal-800 px-4 font-medium text-white"
              >
                Try again
              </button>
            )}
          </div>
        )}
        {state.status === "done" && state.result.ok && <Results data={state.result.data} />}
      </section>
    </div>
  );
}

function Results({ data }: { data: PlacesSearchResult }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const { places, total } = data;
  const area = `within ${formatDistance(data.radius)}${data.centerLabel ? ` of ${data.centerLabel}` : ""}`;

  return (
    <div className="space-y-3">
      <div role="status">
        <h2 className="text-lg font-semibold">{data.understoodAs}</h2>
        <p className="text-sm text-slate-600">
          {total === 0
            ? `Nothing listed ${area}. Try a larger distance or simpler words. Some areas have few listings in OpenStreetMap.`
            : total > places.length
              ? `Nearest ${places.length} of ${total} ${area}`
              : `${total} ${total === 1 ? "result" : "results"} ${area}, nearest first`}
        </p>
        {data.truncated && (
          <p className="text-sm text-amber-900">
            There are too many matches here to check them all, so closer ones may be missing. Choose
            a smaller distance.
          </p>
        )}
        {data.openingTimesIgnored && (
          <p className="text-sm text-amber-900">
            We cannot filter by opening times yet. Check the listed hours before you go.
          </p>
        )}
      </div>
      {total > 0 && (
        <div className="lg:grid lg:grid-cols-2 lg:gap-4">
          <div className="sticky top-0 isolate z-10 h-56 overflow-hidden rounded-lg border border-slate-200 lg:top-4 lg:order-last lg:h-[calc(100dvh-2rem)]">
            <PlacesMap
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
