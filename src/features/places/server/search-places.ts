import "server-only";
import { appError } from "@/lib/app-error";
import { distanceMeters, type Coordinates } from "@/lib/geo";
import { err, ok, type Result } from "@/lib/result";
import type { PlacesQuery } from "../schema";
import type { PlacesSearchResult } from "../types";
import { geocode } from "./geocode";
import { findPlaces } from "./google-places";
import { interpretRequest } from "./interpret-request";

const MAX_RESULTS = 50;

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
    const located = await geocode(plan.where, { lat: query.lat, lng: query.lng });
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
  const found = await findPlaces({
    textQuery: plan.queryText,
    center,
    radius,
    openNow: plan.openingTimesIgnored,
  });
  if (!found.ok) return found;

  const places = found.data.places
    .map((place) => ({ ...place, distanceMeters: Math.round(distanceMeters(center, place)) }))
    .filter((place) => place.distanceMeters <= radius)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);

  return ok({
    places: places.slice(0, MAX_RESULTS),
    total: places.length,
    truncated: found.data.truncated,
    understoodAs: plan.label,
    openingTimesIgnored: false,
    radius,
    center,
    centerLabel,
  });
}
