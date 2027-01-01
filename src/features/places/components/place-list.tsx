"use client";

import { useEffect, useRef } from "react";
import { formatDistance } from "@/lib/geo";
import type { Place } from "../types";

type Props = {
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const ACTION =
  "inline-flex min-h-11 items-center rounded-full border border-line bg-surface px-3 text-sm font-medium text-accent hover:border-accent hover:bg-accent-soft";

export function PlaceList({ places, selectedId, onSelect }: Props) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("[data-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <ol ref={listRef} className="space-y-3">
      {places.map((place, index) => {
        const selected = place.id === selectedId;
        return (
          <li
            key={place.id}
            data-selected={selected}
            className="scroll-mt-72 rounded-2xl border border-line bg-surface p-3 shadow-card data-[selected=true]:border-accent data-[selected=true]:bg-accent-soft sm:p-4 lg:scroll-mt-4"
          >
            <div className="flex gap-3">
              <span
                aria-hidden
                className={`grid size-8 shrink-0 place-items-center rounded-full text-xs font-semibold text-white ${
                  selected ? "bg-select" : "bg-accent"
                }`}
              >
                {index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-semibold break-words">{place.name ?? "Name not listed"}</h3>
                  <span className="shrink-0 rounded-full bg-canvas px-2 py-0.5 text-sm text-muted tabular-nums">
                    {formatDistance(place.distanceMeters)}
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-muted">
                  {[place.category, place.address].filter(Boolean).join(" · ")}
                </p>
                {place.openingHours && (
                  <p className="mt-1 text-sm break-words text-muted">
                    Listed hours: {place.openingHours}
                  </p>
                )}
                {selected && (
                  <p className="mt-2 text-sm font-semibold text-select">Selected on the map</p>
                )}
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" onClick={() => onSelect(place.id)} className={ACTION}>
                    Show on map
                  </button>
                  <a
                    href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}&destination_place_id=${encodeURIComponent(place.id)}`}
                    target="_blank"
                    rel="noreferrer"
                    className={ACTION}
                  >
                    Directions
                  </a>
                  {place.phone && (
                    <a href={`tel:${place.phone.split(";")[0]?.trim()}`} className={ACTION}>
                      Call
                    </a>
                  )}
                  {place.website && (
                    <a href={place.website} target="_blank" rel="noreferrer" className={ACTION}>
                      Website
                    </a>
                  )}
                  <a href={place.sourceUrl} target="_blank" rel="noreferrer" className={ACTION}>
                    Source
                  </a>
                </div>
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
