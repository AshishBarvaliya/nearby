import type { Coordinates } from "@/lib/geo";

export const RADIUS_OPTIONS = [1000, 2000, 5000, 10000] as const;
export const DEFAULT_RADIUS = 2000;
export const MAX_RADIUS = 10_000;
export const MAX_QUERY_LENGTH = 100;

export type Place = Coordinates & {
  id: string;
  /** Null when the source has no name. The UI must say so rather than invent one. */
  name: string | null;
  category: string;
  address: string | null;
  openingHours: string | null;
  phone: string | null;
  website: string | null;
  sourceUrl: string;
  distanceMeters: number;
};

export type GeocodedLocation = Coordinates & { label: string };

export type LocationSuggestion = {
  id: string;
  label: string;
  secondary: string | null;
  /** End of the matched prefix in `label`, used to highlight typed letters. */
  matchEnd: number;
};

export type PlacesSearchResult = {
  /** Nearest first. */
  places: Place[];
  total: number;
  /** True when the source had more matches than we fetch, so closer places may be missing. */
  truncated: boolean;
  /** What we understood, for example `Restaurants matching "italian"`. */
  understoodAs: string;
  /** The user asked about opening times, and this search could not apply that filter. */
  openingTimesIgnored: boolean;
  radius: number;
  center: Coordinates;
  /** Set when the request itself named a place, as in "cafes in Glenelg". */
  centerLabel: string | null;
};
