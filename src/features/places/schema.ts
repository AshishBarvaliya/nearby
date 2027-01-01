import { z } from "zod";
import { DEFAULT_RADIUS, MAX_QUERY_LENGTH, MAX_RADIUS } from "./types";

// `z.coerce.number()` turns an empty string into 0, which is a real place in the Atlantic.
const numberParam = (min: number, max: number) =>
  z.string().trim().min(1).transform(Number).pipe(z.number().min(min).max(max));

const textParam = z.string().trim().min(1).max(MAX_QUERY_LENGTH);

export const placesQuerySchema = z.object({
  lat: numberParam(-90, 90),
  lng: numberParam(-180, 180),
  q: textParam,
  radius: numberParam(100, MAX_RADIUS).default(DEFAULT_RADIUS),
});
export type PlacesQuery = z.output<typeof placesQuerySchema>;

export const geocodeQuerySchema = z.object({ q: textParam });
