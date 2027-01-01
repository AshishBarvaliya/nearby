"use client";

import { useEffect, useRef, useState } from "react";
import type { Coordinates } from "@/lib/geo";
import type { Place } from "../types";
import { loadGoogleMaps, type GoogleMap, type GoogleMarker } from "./load-google-maps";

type Props = {
  apiKey: string;
  center: Coordinates;
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const PIN =
  "grid size-9 place-items-center rounded-full text-xs font-semibold text-white shadow-card";

export default function PlacesMap({ apiKey, center, places, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<GoogleMap | null>(null);
  const markersRef = useRef(new Map<string, { marker: GoogleMarker; pin: HTMLButtonElement }>());
  const [failed, setFailed] = useState(false);
  const { lat, lng } = center;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    let cancelled = false;

    const markers = new Map<string, { marker: GoogleMarker; pin: HTMLButtonElement }>();
    markersRef.current = markers;

    loadGoogleMaps(apiKey)
      .then((maps) => {
        if (cancelled || !containerRef.current) return;
        try {
          const map = new maps.Map(containerRef.current, {
            center: { lat, lng },
            zoom: 14,
            // Advanced markers need a map ID. DEMO_MAP_ID is Google's public stand-in.
            mapId: "DEMO_MAP_ID",
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
            clickableIcons: false,
          });
          mapRef.current = map;
          const bounds = new maps.LatLngBounds();
          bounds.extend({ lat, lng });

          places.forEach((place, index) => {
            const number = String(index + 1);
            const name = `${number}. ${place.name ?? place.category}`;
            const pin = document.createElement("button");
            pin.type = "button";
            pin.className = `${PIN} bg-accent`;
            pin.textContent = number;
            pin.setAttribute("aria-label", name);
            pin.addEventListener("click", () => onSelect(place.id));
            const marker = new maps.marker.AdvancedMarkerElement({
              map,
              position: { lat: place.lat, lng: place.lng },
              content: pin,
              title: name,
              zIndex: index + 1,
            });
            markers.set(place.id, { marker, pin });
            bounds.extend({ lat: place.lat, lng: place.lng });
          });

          map.fitBounds(bounds, 28);
        } catch {
          if (!cancelled) setFailed(true);
        }
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
      for (const { marker } of markers.values()) marker.map = null;
      markers.clear();
      mapRef.current = null;
    };
  }, [apiKey, lat, lng, places, onSelect]);

  useEffect(() => {
    const selected = selectedId ? markersRef.current.get(selectedId) : undefined;
    if (!selected) return;
    selected.pin.className = `${PIN} bg-select`;
    selected.marker.zIndex = 1000;
    const place = places.find((item) => item.id === selectedId);
    if (place) mapRef.current?.panTo({ lat: place.lat, lng: place.lng });
    return () => {
      selected.pin.className = `${PIN} bg-accent`;
      selected.marker.zIndex = 1;
    };
  }, [selectedId, places]);

  if (failed) {
    return (
      <div
        role="region"
        aria-label="Map of results"
        className="grid size-full place-items-center bg-canvas px-4 text-center text-sm text-muted"
      >
        The map could not be loaded. The list still shows the same places.
      </div>
    );
  }

  return <div ref={containerRef} role="region" aria-label="Map of results" className="size-full" />;
}
