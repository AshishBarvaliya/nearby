import { beforeEach, describe, expect, it, vi } from "vitest";
import { searchPlaces } from "./search-places";

const fetchMock = vi.fn<typeof fetch>();
const query = { lat: -34.9285, lng: 138.6007, q: "pharmacies", radius: 2000 };
const googlePlace = (id: string, lat: number, name: string) => ({
  id,
  displayName: { text: name },
  location: { latitude: lat, longitude: 138.6007 },
  primaryTypeDisplayName: { text: "Pharmacy" },
});
const places = (...items: unknown[]) => Response.json({ places: items });
const geocode = (lat: number, lng: number, label: string) =>
  Response.json({
    status: "OK",
    results: [{ formatted_address: label, geometry: { location: { lat, lng } } }],
  });
const calledUrl = (call: number) => new URL(String(fetchMock.mock.calls[call]?.[0]));
const placesBody = (call: number) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("searchPlaces", () => {
  it("returns places nearest first and drops those outside the radius", async () => {
    fetchMock.mockResolvedValue(
      places(
        googlePlace("far", -34.94, "Far"),
        googlePlace("near", -34.93, "Near"),
        googlePlace("outside", -34.99, "Outside"),
      ),
    );

    const result = await searchPlaces(query);

    expect(result).toMatchObject({ ok: true, data: { total: 2, truncated: false } });
    expect(result.ok && result.data.places.map((place) => place.name)).toEqual(["Near", "Far"]);
    expect(calledUrl(0).hostname).toBe("places.googleapis.com");
    expect(placesBody(0).textQuery).toBe("pharmacies");
  });

  it("maps details and blocks unsafe links", async () => {
    fetchMock.mockResolvedValue(
      places({
        id: "way-9",
        location: { latitude: -34.9285, longitude: 138.6007 },
        formattedAddress: "41 Gawler Place",
        websiteUri: "javascript:alert(1)",
        googleMapsUri: "https://maps.google.com/?cid=9",
      }),
    );

    const result = await searchPlaces(query);

    expect(result.ok && result.data.places).toEqual([
      expect.objectContaining({
        id: "way-9",
        name: null,
        category: "Place",
        address: "41 Gawler Place",
        website: null,
        sourceUrl: "https://maps.google.com/?cid=9",
        distanceMeters: 0,
      }),
    ]);
  });

  it("asks Google to keep only places that are open now", async () => {
    fetchMock.mockResolvedValue(places());

    expect(await searchPlaces({ ...query, q: "pharmacy open now" })).toMatchObject({
      ok: true,
      data: { openingTimesIgnored: false },
    });
    expect(placesBody(0).openNow).toBe(true);
  });

  it("says when Google had more matches than we fetch", async () => {
    const many = Array.from({ length: 20 }, (_, index) =>
      googlePlace(`p${index}`, -34.93, `Place ${index}`),
    );
    fetchMock
      .mockResolvedValueOnce(Response.json({ places: many, nextPageToken: "two" }))
      .mockResolvedValueOnce(Response.json({ places: many, nextPageToken: "three" }))
      .mockResolvedValueOnce(Response.json({ places: many, nextPageToken: "four" }));

    const result = await searchPlaces(query);

    expect(result).toMatchObject({ ok: true, data: { truncated: true, total: 50 } });
    expect(result.ok && result.data.places).toHaveLength(50);
  });

  it("searches around a place named in the request", async () => {
    fetchMock
      .mockResolvedValueOnce(geocode(-34.98, 138.51, "Glenelg, Adelaide"))
      .mockResolvedValueOnce(places());

    expect(await searchPlaces({ ...query, q: "cafes in glenelg" })).toMatchObject({
      ok: true,
      data: { center: { lat: -34.98, lng: 138.51 }, centerLabel: "Glenelg, Adelaide", total: 0 },
    });
    expect(calledUrl(0).searchParams.get("address")).toBe("glenelg");
    expect(placesBody(1).textQuery).toBe("cafes");
    expect(placesBody(1).locationBias.circle.center).toEqual({
      latitude: -34.98,
      longitude: 138.51,
    });
  });

  it("explains when a named place or request cannot be understood", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: "ZERO_RESULTS", results: [] }));

    expect(await searchPlaces({ ...query, q: "cafes in zzqq" })).toMatchObject({
      error: { code: "NOT_FOUND", message: expect.stringContaining("zzqq") },
    });
    expect(await searchPlaces({ ...query, q: "near me" })).toMatchObject({
      error: { code: "INVALID_REQUEST" },
    });
  });

  it("does not retry a failed location lookup", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    expect(await searchPlaces({ ...query, q: "cafes in glenelg" })).toMatchObject({ ok: false });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("sends leftover words such as brands and diets to Google", async () => {
    fetchMock.mockImplementation(async () => places());

    await searchPlaces({ ...query, q: "starbucks" });
    await searchPlaces({ ...query, q: "vegan restaurants" });

    expect(placesBody(0).textQuery).toBe("starbucks");
    expect(placesBody(1).textQuery).toBe("vegan restaurants");
  });

  it("treats a Google outage as a failure, never as an empty list", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));

    expect(await searchPlaces(query)).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_UNAVAILABLE" },
    });
  });
});
