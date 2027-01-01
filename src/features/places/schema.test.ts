import { expect, it } from "vitest";
import { autocompleteQuerySchema, placeQuerySchema, placesQuerySchema } from "./schema";

const valid = { lat: "1", lng: "2", q: "cafe" };

it("applies the default radius", () => {
  expect(placesQuerySchema.parse(valid)).toEqual({ lat: 1, lng: 2, q: "cafe", radius: 2000 });
});

it.each([
  { lat: "" },
  { lat: "91" },
  { lng: "x" },
  { q: "  " },
  { q: "a".repeat(101) },
  { radius: "50000" },
])("rejects %j", (change) => {
  expect(placesQuerySchema.safeParse({ ...valid, ...change }).success).toBe(false);
});

it("accepts an autocomplete lookup and rejects a bad session or place id", () => {
  const session = "11111111-1111-4111-8111-111111111111";
  expect(autocompleteQuerySchema.parse({ q: "surat", session })).toEqual({ q: "surat", session });
  expect(placeQuerySchema.parse({ id: "surat-in", session })).toEqual({ id: "surat-in", session });
  expect(autocompleteQuerySchema.safeParse({ q: "surat", session: "nope" }).success).toBe(false);
  expect(placeQuerySchema.safeParse({ id: "../x", session }).success).toBe(false);
});
