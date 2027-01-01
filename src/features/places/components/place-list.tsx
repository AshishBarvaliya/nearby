"use client";

import { useEffect, useRef } from "react";
import { formatDistance } from "@/lib/geo";
import type { Place } from "../types";

type Props = {
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const LINK = "inline-flex min-h-11 items-center text-teal-800 underline underline-offset-4";

export function PlaceList({ places, selectedId, onSelect }: Props) {
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    listRef.current?.querySelector("[data-selected=true]")?.scrollIntoView({ block: "nearest" });
  }, [selectedId]);

  return (
    <ol ref={listRef} className="divide-y divide-slate-200">
      {places.map((place, index) => (
        <li
          key={place.id}
          data-selected={place.id === selectedId}
          className="flex scroll-mt-60 scroll-mb-4 gap-3 px-2 py-3 data-[selected=true]:bg-teal-50 lg:scroll-mt-4"
        >
          <span aria-hidden className="w-6 shrink-0 pt-0.5 text-right text-sm text-slate-600">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-semibold break-words">{place.name ?? "Name not listed"}</h3>
              <span className="shrink-0 text-sm tabular-nums">
                {formatDistance(place.distanceMeters)}
              </span>
            </div>
            <p className="text-sm text-slate-600">
              {[place.category, place.address].filter(Boolean).join(" · ")}
            </p>
            {place.openingHours && (
              <p className="text-sm break-words text-slate-600">
                Listed hours: {place.openingHours}
              </p>
            )}
            <div className="flex flex-wrap gap-x-4 text-sm">
              <button type="button" onClick={() => onSelect(place.id)} className={LINK}>
                Show on map
              </button>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`}
                target="_blank"
                rel="noreferrer"
                className={LINK}
              >
                Directions
              </a>
              {place.phone && (
                <a href={`tel:${place.phone.split(";")[0]?.trim()}`} className={LINK}>
                  Call
                </a>
              )}
              {place.website && (
                <a href={place.website} target="_blank" rel="noreferrer" className={LINK}>
                  Website
                </a>
              )}
              <a href={place.sourceUrl} target="_blank" rel="noreferrer" className={LINK}>
                Source
              </a>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
