import { expect, it } from "vitest";
import { placesQuerySchema } from "./schema";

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
