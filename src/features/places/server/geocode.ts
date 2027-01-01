import "server-only";
import { z } from "zod";
import type { Coordinates } from "@/lib/geo";
import { err, ok, type Result } from "@/lib/result";
import { env } from "@/server/env";
import { requestJson } from "@/server/http/request-json";
import type { GeocodedLocation } from "../types";
import { errorFromGoogleStatus } from "./google-status";

const responseSchema = z.object({
  status: z.string(),
  results: z
    .array(
      z.object({
        formatted_address: z.string(),
        geometry: z.object({ location: z.object({ lat: z.number(), lng: z.number() }) }),
      }),
    )
    .default([]),
});

/**
 * Finds locations by name with the Google Geocoding API. Used when the user submits a full
 * place name. Typing suggestions go through Autocomplete instead. `near` prefers matches
 * around a point without excluding others.
 */
export async function geocode(
  text: string,
  near?: Coordinates,
): Promise<Result<GeocodedLocation[]>> {
  const url = new URL("https://maps.googleapis.com/maps/api/geocode/json");
  url.searchParams.set("address", text);
  url.searchParams.set("key", env.GOOGLE_MAPS_API_KEY);
  if (near) url.searchParams.set("bounds", boundsAround(near));

  const response = await requestJson({
    service: "google-geocode",
    url,
    schema: responseSchema,
    retries: 0,
  });
  if (!response.ok) return response;
  if (response.data.status !== "OK" && response.data.status !== "ZERO_RESULTS") {
    return err(errorFromGoogleStatus(response.data.status));
  }

  const unique = new Map<string, GeocodedLocation>();
  for (const { formatted_address: label, geometry } of response.data.results) {
    if (!unique.has(label)) {
      unique.set(label, { label, lat: geometry.location.lat, lng: geometry.location.lng });
    }
  }
  return ok([...unique.values()].slice(0, 5));
}

function boundsAround({ lat, lng }: Coordinates): string {
  const delta = 0.5;
  return `${lat - delta},${lng - delta}|${lat + delta},${lng + delta}`;
}
