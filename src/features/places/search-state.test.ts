import { expect, it } from "vitest";
import { readSearchState, writeSearchState } from "./search-state";

const read = (query: string) => readSearchState(new URLSearchParams(query));

it("survives a round trip and trims location precision", () => {
  const url = writeSearchState({
    location: { lat: -34.92851234, lng: 138.60071234, label: "Adelaide" },
    query: "coffee & cake",
    radius: 5000,
  });
  expect(read(url)).toEqual({
    location: { lat: -34.9285, lng: 138.6007, label: "Adelaide" },
    query: "coffee & cake",
    radius: 5000,
  });
});

it.each(["", "lat=&lng=", "lat=91&lng=0", "lat=abc&lng=1", "lat=10"])(
  "has no location for the URL %j",
  (url) => {
    expect(read(url).location).toBeNull();
  },
);

it("accepts zero coordinates and ignores an unsupported radius", () => {
  expect(read("lat=0&lng=0&radius=999999")).toMatchObject({
    location: { lat: 0, lng: 0 },
    radius: 2000,
  });
});
