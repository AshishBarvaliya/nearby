import "server-only";
import { appError } from "@/lib/app-error";
import { distanceMeters, roundCoordinate, type Coordinates } from "@/lib/geo";
import { err, ok, type Result } from "@/lib/result";
import type { PlacesQuery } from "../schema";
import type { PlacesSearchResult } from "../types";
import { interpretRequest } from "./interpret-request";
import { geocode } from "./nominatim";
import { buildOverpassQuery, findPlaces, MAX_SOURCE_RESULTS } from "./overpass";

const MAX_RESULTS = 50;
/** Rounding the centre moves it by up to about 80 m, so search slightly wider, then trim. */
const ROUNDING_MARGIN_METERS = 100;

export async function searchPlaces(query: PlacesQuery): Promise<Result<PlacesSearchResult>> {
  const plan = interpretRequest(query.q);
  if (!plan) {
    return err(
      appError("INVALID_REQUEST", {
        message: "Tell us what you are looking for, such as “pharmacies” or “coffee”.",
      }),
    );
  }

  let center: Coordinates = { lat: query.lat, lng: query.lng };
  let centerLabel: string | null = null;
  if (plan.where) {
    const located = await geocode(plan.where, {
      lat: roundCoordinate(query.lat, 1),
      lng: roundCoordinate(query.lng, 1),
    });
    if (!located.ok) return located;
    const match = located.data[0];
    if (!match) {
      return err(
        appError("NOT_FOUND", { message: `We could not find a location called “${plan.where}”.` }),
      );
    }
    center = { lat: match.lat, lng: match.lng };
    centerLabel = match.label;
  }

  const radius = plan.radius ?? query.radius;
  // Nearby users share one cache entry; distances below still use the exact position.
  const roundedCenter = {
    lat: roundCoordinate(center.lat, 3),
    lng: roundCoordinate(center.lng, 3),
  };
  const found = await findPlaces(
    buildOverpassQuery(plan, roundedCenter, radius + ROUNDING_MARGIN_METERS),
  );
  if (!found.ok) return found;

  const places = found.data
    .map((place) => ({ ...place, distanceMeters: Math.round(distanceMeters(center, place)) }))
    .filter((place) => place.distanceMeters <= radius)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return ok({
    places: places.slice(0, MAX_RESULTS),
    total: places.length,
    truncated: found.data.length >= MAX_SOURCE_RESULTS,
    understoodAs: plan.label,
    openingTimesIgnored: plan.openingTimesIgnored,
    radius,
    center,
    centerLabel,
  });
}
