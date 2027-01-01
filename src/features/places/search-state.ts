import { roundCoordinate } from "@/lib/geo";
import { DEFAULT_RADIUS, MAX_QUERY_LENGTH, RADIUS_OPTIONS, type GeocodedLocation } from "./types";

export type SearchState = {
  location: GeocodedLocation | null;
  query: string;
  radius: number;
};

const MAX_LABEL_LENGTH = 200;

/** The URL holds the search, so refresh, back and shared links all work. Treat it as untrusted. */
export function readSearchState(params: URLSearchParams): SearchState {
  const lat = readNumber(params.get("lat"), 90);
  const lng = readNumber(params.get("lng"), 180);
  const radius = Number(params.get("radius"));
  return {
    location:
      lat === null || lng === null
        ? null
        : { lat, lng, label: params.get("place")?.slice(0, MAX_LABEL_LENGTH) || "Chosen location" },
    query: (params.get("q") ?? "").trim().slice(0, MAX_QUERY_LENGTH),
    radius: RADIUS_OPTIONS.find((option) => option === radius) ?? DEFAULT_RADIUS,
  };
}

export function writeSearchState({ location, query, radius }: SearchState): string {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (location) {
    // Four decimals is about 11 m: precise enough to search, without sharing an exact position.
    params.set("lat", String(roundCoordinate(location.lat, 4)));
    params.set("lng", String(roundCoordinate(location.lng, 4)));
    params.set("place", location.label.slice(0, MAX_LABEL_LENGTH));
  }
  if (radius !== DEFAULT_RADIUS) params.set("radius", String(radius));
  return params.toString();
}

function readNumber(value: string | null, limit: number): number | null {
  if (!value?.trim()) return null;
  const number = Number(value);
  return Math.abs(number) <= limit ? number : null;
}
