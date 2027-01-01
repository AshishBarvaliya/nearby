import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_SOURCE_RESULTS } from "./overpass";
import { searchPlaces } from "./search-places";

const { cacheLife } = vi.hoisted(() => ({ cacheLife: vi.fn() }));
vi.mock("next/cache", () => ({ cacheLife }));

const fetchMock = vi.fn<typeof fetch>();
const query = { lat: -34.9285, lng: 138.6007, q: "pharmacies", radius: 2000 };
const node = (id: number, lat: number, tags: Record<string, string> = {}) => ({
  type: "node",
  id,
  lat,
  lon: 138.6007,
  tags: { amenity: "pharmacy", ...tags },
});
const overpass = (...elements: unknown[]) => Response.json({ elements });
const calledUrl = (call: number) => new URL(String(fetchMock.mock.calls[call]?.[0]));

beforeEach(() => {
  cacheLife.mockReset();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("searchPlaces", () => {
  it("returns places nearest first and drops those outside the radius", async () => {
    fetchMock.mockResolvedValue(
      overpass(
        node(1, -34.94, { name: "Far" }),
        node(2, -34.93, { name: "Near" }),
        node(3, -34.99),
      ),
    );

    const result = await searchPlaces(query);

    expect(result).toMatchObject({ ok: true, data: { total: 2, truncated: false } });
    expect(result.ok && result.data.places.map((place) => place.name)).toEqual(["Near", "Far"]);
  });

  it("maps details, uses the centre of buildings and blocks unsafe links", async () => {
    fetchMock.mockResolvedValue(
      overpass(
        {
          type: "way",
          id: 9,
          center: { lat: -34.9285, lon: 138.6007 },
          tags: {
            amenity: "pharmacy",
            "addr:housenumber": "41",
            "addr:street": "Gawler Place",
            website: "javascript:alert(1)",
          },
        },
        { type: "relation", id: 10 },
      ),
    );

    const result = await searchPlaces(query);

    expect(result.ok && result.data.places).toEqual([
      expect.objectContaining({
        id: "way/9",
        name: null,
        category: "Pharmacy",
        address: "41 Gawler Place",
        website: null,
        distanceMeters: 0,
      }),
    ]);
  });

  it("uses the second server when the first is busy", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 429 }))
      .mockResolvedValueOnce(overpass(node(1, -34.93)));

    expect(await searchPlaces(query)).toMatchObject({ ok: true, data: { total: 1 } });
    expect(calledUrl(0).hostname).not.toBe(calledUrl(1).hostname);
  });

  it("treats a partial answer as a failure and caches it only briefly", async () => {
    fetchMock.mockImplementation(async () =>
      Response.json({ elements: [], remark: "runtime error: Query timed out" }),
    );

    expect(await searchPlaces(query)).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_TIMEOUT" },
    });
    expect(cacheLife).toHaveBeenCalledWith("seconds");
  });

  it("says when the source had too many matches to rank reliably", async () => {
    const many = Array.from({ length: MAX_SOURCE_RESULTS }, (_, id) => node(id, -34.93));
    fetchMock.mockResolvedValue(overpass(...many));

    const result = await searchPlaces(query);

    expect(result).toMatchObject({ ok: true, data: { truncated: true, total: 1000 } });
    expect(result.ok && result.data.places).toHaveLength(50);
  });

  it("searches around a place named in the request", async () => {
    fetchMock
      .mockResolvedValueOnce(
        Response.json([{ lat: "-34.98", lon: "138.51", display_name: "Glenelg, Adelaide" }]),
      )
      .mockResolvedValueOnce(overpass());

    expect(await searchPlaces({ ...query, q: "cafes in glenelg" })).toMatchObject({
      ok: true,
      data: { center: { lat: -34.98, lng: 138.51 }, centerLabel: "Glenelg, Adelaide", total: 0 },
    });
    expect(calledUrl(1).searchParams.get("data")).toContain("-34.98,138.51");
  });

  it("explains when a named place or request cannot be understood", async () => {
    fetchMock.mockResolvedValue(Response.json([]));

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

  it("searches names, brands and diets for extra words", async () => {
    fetchMock.mockImplementation(async () => overpass());

    await searchPlaces({ ...query, q: "starbucks" });
    await searchPlaces({ ...query, q: "vegan restaurants" });

    expect(calledUrl(0).searchParams.get("data")).toContain('brand|cuisine)$"~"starbuck",i]');
    expect(calledUrl(1).searchParams.get("data")).toContain('["diet:vegan"~"^(yes|only)$"]');
  });
});
