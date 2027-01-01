"use client";

import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef } from "react";
import type { Coordinates } from "@/lib/geo";
import type { Place } from "../types";

type Props = {
  center: Coordinates;
  places: Place[];
  selectedId: string | null;
  onSelect: (id: string) => void;
};

const pin = (text: string, selected: boolean) =>
  L.divIcon({
    className: "",
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    // Only our own list number goes in here. Source text must never be used as HTML.
    html: `<span class="grid size-8 place-items-center rounded-full border-2 border-white text-xs font-semibold text-white shadow ${
      selected ? "bg-orange-700" : "bg-teal-800"
    }">${text}</span>`,
  });

export default function PlacesMap({ center, places, selectedId, onSelect }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef(new Map<string, { marker: L.Marker; number: string }>());
  const viewRef = useRef({ lat: center.lat, lng: center.lng, places });
  const { lat, lng } = center;

  const fitMap = (map: L.Map) => {
    const view = viewRef.current;
    map.invalidateSize();
    const points = view.places.map((place): L.LatLngTuple => [place.lat, place.lng]);
    map.fitBounds(L.latLngBounds([[view.lat, view.lng], ...points]), {
      padding: [28, 28],
      maxZoom: 16,
    });
  };

  useEffect(() => {
    if (!containerRef.current) return;
    const map = L.map(containerRef.current, { scrollWheelZoom: false });
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map);
    mapRef.current = map;
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => fitMap(map));
    observer?.observe(containerRef.current);
    return () => {
      observer?.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    const markers = markersRef.current;
    viewRef.current = { lat, lng, places };
    // Set the view first: Leaflet does not create marker elements until the map has one.
    fitMap(map);
    const layer = L.layerGroup().addTo(map);
    L.circleMarker([lat, lng], {
      radius: 8,
      color: "#fff",
      weight: 3,
      fillColor: "#0f5f56",
      fillOpacity: 1,
      interactive: false,
    }).addTo(layer);

    places.forEach((place, index) => {
      const number = String(index + 1);
      const name = `${number}. ${place.name ?? place.category}`;
      const marker = L.marker([place.lat, place.lng], { icon: pin(number, false), title: name })
        .on("click", () => onSelect(place.id))
        .addTo(layer);
      marker.getElement()?.setAttribute("aria-label", name);
      markers.set(place.id, { marker, number });
    });

    return () => {
      layer.remove();
      markers.clear();
    };
  }, [lat, lng, places, onSelect]);

  useEffect(() => {
    const selected = selectedId ? markersRef.current.get(selectedId) : undefined;
    if (!selected) return;
    const { marker, number } = selected;
    marker.setIcon(pin(number, true)).setZIndexOffset(1000);
    mapRef.current?.panTo(marker.getLatLng());
    return () => {
      marker.setIcon(pin(number, false)).setZIndexOffset(0);
    };
  }, [selectedId, places]);

  return <div ref={containerRef} role="region" aria-label="Map of results" className="size-full" />;
}
