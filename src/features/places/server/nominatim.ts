import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import type { Coordinates } from "@/lib/geo";
import { ok, type Result } from "@/lib/result";
import { requestJson } from "@/server/http/request-json";
import type { GeocodedLocation } from "../types";
import { SOURCE_HEADERS } from "./source";

const responseSchema = z.array(
  z.object({ lat: z.coerce.number(), lon: z.coerce.number(), display_name: z.string() }),
);
const BIAS_DEGREES = 0.5;

/**
 * Finds locations by name. The public service allows one request per second and forbids
 * autocomplete, so call this only when the user submits, never while they type.
 * `near` prefers matches around a point without excluding others.
 */
export async function geocode(
  text: string,
  near?: Coordinates,
): Promise<Result<GeocodedLocation[]>> {
  "use cache";
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    q: text,
    format: "jsonv2",
    limit: "5",
    "accept-language": "en",
  }).toString();
  if (near) {
    const box = [
      near.lng - BIAS_DEGREES,
      near.lat + BIAS_DEGREES,
      near.lng + BIAS_DEGREES,
      near.lat - BIAS_DEGREES,
    ];
    url.searchParams.set("viewbox", box.join(","));
  }

  const response = await requestJson({
    service: "nominatim",
    url,
    schema: responseSchema,
    init: { headers: SOURCE_HEADERS },
    // An automatic retry could exceed the one-request-per-second limit.
    retries: 0,
  });
  if (!response.ok) {
    cacheLife("seconds");
    return response;
  }
  cacheLife("days");
  const unique = new Map(
    response.data.map(({ lat, lon, display_name: label }) => [label, { label, lat, lng: lon }]),
  );
  return ok([...unique.values()]);
}
