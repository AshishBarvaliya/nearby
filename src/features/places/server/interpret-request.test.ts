import { describe, expect, it } from "vitest";
import { interpretRequest } from "./interpret-request";

describe("interpretRequest", () => {
  it.each([
    ["pharmacies near me", "Pharmacies"],
    ["I need to fix my car", "Car repair"],
    ["somewhere to eat", "Places to eat"],
    ["best coffee shop nearby", "Cafes"],
    ["cafes and bakeries", "Cafes, Bakeries"],
    ["italian restaurants", "Restaurants matching “italian”"],
    ["McDonald's", "Places matching “mcdonalds”"],
  ])("understands %j as %j", (request, label) => {
    expect(interpretRequest(request)?.label).toBe(label);
  });

  it("finds a place named in the request", () => {
    expect(interpretRequest("cafes in Glenelg")).toMatchObject({
      label: "Cafes",
      queryText: "cafes",
      where: "glenelg",
    });
  });

  it.each(["cafes near me", "petrol near my house", "shop in the square"])(
    "does not treat %j as naming a place",
    (request) => {
      expect(interpretRequest(request)?.where).toBeNull();
    },
  );

  it.each([
    ["atm within 500m", 500],
    ["atm within 3 km", 3000],
    ["atm within 2 miles", 3218],
    ["atm within 900 km", 10_000],
  ])("reads the distance in %j", (request, radius) => {
    expect(interpretRequest(request)).toMatchObject({ label: "ATMs", radius });
  });

  it.each(["pharmacy open now", "24 hour pharmacy", "24/7 pharmacy"])(
    "reports that opening times were ignored in %j",
    (request) => {
      expect(interpretRequest(request)).toMatchObject({
        label: "Pharmacies",
        openingTimesIgnored: true,
      });
    },
  );

  it.each(["near me", "the best", "!!!"])("gives up on %j", (request) => {
    expect(interpretRequest(request)).toBeNull();
  });

  it("keeps only letters and digits in search terms", () => {
    expect(interpretRequest('zed"];out;//(.*) जयपुर')?.terms).toEqual(["zed", "out", "जयपुर"]);
  });
});
