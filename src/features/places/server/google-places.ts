import "server-only";
import { z } from "zod";
import type { Coordinates } from "@/lib/geo";
import { ok, type Result } from "@/lib/result";
import { env } from "@/server/env";
import { requestJson } from "@/server/http/request-json";
import type { Place } from "../types";

export const MAX_SOURCE_RESULTS = 50;
const PAGE_SIZE = 20;
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.location",
  "places.primaryTypeDisplayName",
  "places.nationalPhoneNumber",
  "places.websiteUri",
  "places.googleMapsUri",
  "places.regularOpeningHours",
  "nextPageToken",
].join(",");

const placeSchema = z.object({
  id: z.string(),
  displayName: z.object({ text: z.string() }).optional(),
  formattedAddress: z.string().optional(),
  location: z.object({ latitude: z.number(), longitude: z.number() }),
  primaryTypeDisplayName: z.object({ text: z.string() }).optional(),
  nationalPhoneNumber: z.string().optional(),
  websiteUri: z.string().optional(),
  googleMapsUri: z.string().optional(),
  regularOpeningHours: z.object({ weekdayDescriptions: z.array(z.string()).optional() }).optional(),
});

const responseSchema = z.object({
  places: z.array(placeSchema).default([]),
  nextPageToken: z.string().optional(),
});

export type SourcePlace = Omit<Place, "distanceMeters">;

type SearchInput = {
  textQuery: string;
  center: Coordinates;
  radius: number;
  openNow: boolean;
};

/** Nearby listings from Google Places Text Search. Results stay in memory only for this request. */
export async function findPlaces(
  input: SearchInput,
): Promise<Result<{ places: SourcePlace[]; truncated: boolean }>> {
  const places: SourcePlace[] = [];
  let pageToken: string | undefined;

  do {
    const response = await requestJson({
      service: "google-places",
      url: "https://places.googleapis.com/v1/places:searchText",
      schema: responseSchema,
      retries: 0,
      init: {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
          "X-Goog-FieldMask": FIELD_MASK,
        },
        body: JSON.stringify({
          textQuery: input.textQuery,
          pageSize: PAGE_SIZE,
          ...(pageToken ? { pageToken } : {}),
          ...(input.openNow ? { openNow: true } : {}),
          rankPreference: "DISTANCE",
          locationBias: {
            circle: {
              center: { latitude: input.center.lat, longitude: input.center.lng },
              radius: input.radius,
            },
          },
        }),
      },
    });
    if (!response.ok) return response;

    places.push(...response.data.places.flatMap((place) => toPlace(place) ?? []));
    pageToken = response.data.nextPageToken;
  } while (pageToken && places.length < MAX_SOURCE_RESULTS);

  return ok({
    places: places.slice(0, MAX_SOURCE_RESULTS),
    truncated: Boolean(pageToken) || places.length > MAX_SOURCE_RESULTS,
  });
}

function toPlace(place: z.output<typeof placeSchema>): SourcePlace | null {
  const sourceUrl = toSafeUrl(place.googleMapsUri) ?? mapsUrl(place.id);
  return {
    id: place.id,
    lat: place.location.latitude,
    lng: place.location.longitude,
    name: place.displayName?.text ?? null,
    category: place.primaryTypeDisplayName?.text ?? "Place",
    address: place.formattedAddress ?? null,
    openingHours: place.regularOpeningHours?.weekdayDescriptions?.join("; ") ?? null,
    phone: place.nationalPhoneNumber ?? null,
    website: toSafeUrl(place.websiteUri),
    sourceUrl,
  };
}

function mapsUrl(id: string): string {
  return `https://www.google.com/maps/search/?api=1&query_place_id=${encodeURIComponent(id)}`;
}

/** Block `javascript:` and other unsafe links from source data. */
function toSafeUrl(value: string | undefined): string | null {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}
