import "server-only";
import { z } from "zod";
import { ok, type Result } from "@/lib/result";
import { env } from "@/server/env";
import { requestJson } from "@/server/http/request-json";
import type { LocationSuggestion } from "../types";

const FIELD_MASK = [
  "suggestions.placePrediction.placeId",
  "suggestions.placePrediction.text",
  "suggestions.placePrediction.structuredFormat",
].join(",");

const responseSchema = z.object({
  suggestions: z
    .array(
      z.object({
        placePrediction: z
          .object({
            placeId: z.string(),
            text: z
              .object({
                text: z.string(),
                matches: z.array(z.object({ endOffset: z.number() })).optional(),
              })
              .optional(),
            structuredFormat: z
              .object({
                mainText: z.object({ text: z.string() }).optional(),
                secondaryText: z.object({ text: z.string() }).optional(),
              })
              .optional(),
          })
          .optional(),
      }),
    )
    .default([]),
});

/** Place predictions from Google Autocomplete. Call this as the user types, after a debounce. */
export async function autocomplete(
  input: string,
  sessionToken: string,
): Promise<Result<LocationSuggestion[]>> {
  const response = await requestJson({
    service: "google-autocomplete",
    url: "https://places.googleapis.com/v1/places:autocomplete",
    schema: responseSchema,
    retries: 0,
    init: {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({ input, sessionToken }),
    },
  });
  if (!response.ok) return response;

  const suggestions = response.data.suggestions.flatMap(({ placePrediction }) => {
    if (!placePrediction) return [];
    const label =
      placePrediction.structuredFormat?.mainText?.text ?? placePrediction.text?.text ?? "";
    if (!label) return [];
    return [
      {
        id: placePrediction.placeId,
        label,
        secondary: placePrediction.structuredFormat?.secondaryText?.text ?? null,
        matchEnd: placePrediction.text?.matches?.[0]?.endOffset ?? 0,
      },
    ];
  });
  return ok(suggestions.slice(0, 5));
}
