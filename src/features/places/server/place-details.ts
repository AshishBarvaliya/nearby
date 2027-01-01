import "server-only";
import { z } from "zod";
import { appError } from "@/lib/app-error";
import { err, ok, type Result } from "@/lib/result";
import { env } from "@/server/env";
import { requestJson } from "@/server/http/request-json";
import type { GeocodedLocation } from "../types";

const responseSchema = z.object({
  formattedAddress: z.string().optional(),
  displayName: z.object({ text: z.string() }).optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }),
});

/** Turns a chosen autocomplete prediction into a labelled point. */
export async function placeDetails(
  placeId: string,
  sessionToken: string,
): Promise<Result<GeocodedLocation>> {
  const url = new URL(`https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`);
  url.searchParams.set("sessionToken", sessionToken);

  const response = await requestJson({
    service: "google-place-details",
    url,
    schema: responseSchema,
    init: {
      headers: {
        "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": "id,displayName,formattedAddress,location",
      },
    },
  });
  if (!response.ok) return response;

  const label = response.data.formattedAddress ?? response.data.displayName?.text;
  if (!label) return err(appError("UPSTREAM_INVALID_RESPONSE"));
  return ok({
    label,
    lat: response.data.location.latitude,
    lng: response.data.location.longitude,
  });
}
