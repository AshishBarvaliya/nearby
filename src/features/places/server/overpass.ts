import "server-only";
import { cacheLife } from "next/cache";
import { z } from "zod";
import { appError } from "@/lib/app-error";
import type { Coordinates } from "@/lib/geo";
import { err, ok, type Result } from "@/lib/result";
import { requestJson } from "@/server/http/request-json";
import type { Place } from "../types";
import type { SearchPlan } from "./interpret-request";
import { SOURCE_HEADERS } from "./source";

/** Independent public servers with the same data. The second is used only if the first fails. */
const ENDPOINTS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.private.coffee/api/interpreter",
];
/** Refreshed after 15 minutes and never served once an hour old. */
const LISTING_LIFETIME = { stale: 300, revalidate: 900, expire: 3600 };
export const MAX_SOURCE_RESULTS = 1000;
const BUSINESS_KEYS = ["amenity", "shop", "healthcare", "craft", "office", "leisure", "tourism"];
const DIETS = new Set(["vegan", "vegetarian", "halal", "kosher"]);

const responseSchema = z.object({
  /** Overpass reports timeouts here with HTTP 200 and partial data. */
  remark: z.string().optional(),
  elements: z.array(
    z.object({
      type: z.enum(["node", "way", "relation"]),
      id: z.number(),
      lat: z.number().optional(),
      lon: z.number().optional(),
      center: z.object({ lat: z.number(), lon: z.number() }).optional(),
      tags: z.record(z.string(), z.string()).default({}),
    }),
  ),
});
type Element = z.output<typeof responseSchema>["elements"][number];
export type SourcePlace = Omit<Place, "distanceMeters">;

/** `plan.terms` holds letters and digits only, so nothing here can break out of the query. */
export function buildOverpassQuery(plan: SearchPlan, center: Coordinates, radius: number): string {
  const area = `(around:${radius},${center.lat},${center.lng})`;
  const terms = plan.terms
    .map((term) =>
      DIETS.has(term)
        ? `["diet:${term}"~"^(yes|only)$"]`
        : `[~"^(name|name:en|brand|cuisine)$"~"${term}",i]`,
    )
    .join("");
  const kinds = plan.selectors.length
    ? plan.selectors.map(({ key, values }) => `["${key}"~"^(${values.join("|")})$"]`)
    : [`[~"^(${BUSINESS_KEYS.join("|")})$"~"."]`];
  const statements = kinds.map((kind) => `nwr${area}${kind}${terms};`).join("");
  return `[out:json][timeout:10];(${statements});out center tags ${MAX_SOURCE_RESULTS};`;
}

export async function findPlaces(query: string): Promise<Result<SourcePlace[]>> {
  "use cache";
  const result = await fetchFromFirstAvailable(query);
  // A failure is remembered only briefly, so one outage does not last an hour.
  if (result.ok) cacheLife(LISTING_LIFETIME);
  else cacheLife("seconds");
  return result;
}

async function fetchFromFirstAvailable(query: string): Promise<Result<SourcePlace[]>> {
  let failure = appError("UPSTREAM_UNAVAILABLE");
  for (const endpoint of ENDPOINTS) {
    const url = new URL(endpoint);
    url.searchParams.set("data", query);
    const response = await requestJson({
      service: url.hostname,
      url,
      schema: responseSchema,
      init: { headers: SOURCE_HEADERS },
      timeoutMs: 12_000,
      retries: 0,
    });
    if (!response.ok) failure = response.error;
    else if (response.data.remark) failure = appError("UPSTREAM_TIMEOUT");
    else return ok(response.data.elements.flatMap((element) => toPlace(element) ?? []));
  }
  return err(failure);
}

function toPlace(element: Element): SourcePlace | null {
  const { tags } = element;
  const lat = element.lat ?? element.center?.lat;
  const lng = element.lon ?? element.center?.lon;
  if (lat === undefined || lng === undefined) return null;

  const id = `${element.type}/${element.id}`;
  return {
    id,
    lat,
    lng,
    name: tags["name:en"] ?? tags.name ?? tags.brand ?? null,
    category: toCategory(tags),
    address: toAddress(tags),
    openingHours: tags.opening_hours ?? null,
    phone: tags.phone ?? tags["contact:phone"] ?? null,
    website: toSafeUrl(tags.website ?? tags["contact:website"]),
    sourceUrl: `https://www.openstreetmap.org/${id}`,
  };
}

function toCategory(tags: Record<string, string>): string {
  const value = BUSINESS_KEYS.map((key) => tags[key]).find((tag) => tag && tag !== "yes");
  if (!value) return "Place";
  const words = value.split(";")[0]?.replaceAll("_", " ") ?? "place";
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function toAddress(tags: Record<string, string>): string | null {
  const street = [tags["addr:housenumber"], tags["addr:street"]].filter(Boolean).join(" ");
  const parts = [street, tags["addr:suburb"], tags["addr:city"]].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** Anyone can edit this data, so block `javascript:` and other unsafe links. */
function toSafeUrl(value: string | undefined): string | null {
  if (!value || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
}
