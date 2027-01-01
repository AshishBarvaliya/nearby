import { expect, it } from "vitest";
import { distanceMeters, formatDistance } from "./geo";

it("measures a known distance", () => {
  const sydney = { lat: -33.8688, lng: 151.2093 };
  const melbourne = { lat: -37.8136, lng: 144.9631 };
  expect(distanceMeters(sydney, melbourne) / 1000).toBeCloseTo(713, -1);
});

it.each([
  [404, "400 m"],
  [996, "1 km"],
  [1240, "1.2 km"],
])("formats %i metres as %s", (meters, text) => {
  expect(formatDistance(meters)).toBe(text);
});
