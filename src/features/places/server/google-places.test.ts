import { beforeEach, describe, expect, it, vi } from "vitest";
import { findPlaces, MAX_SOURCE_RESULTS } from "./google-places";

const fetchMock = vi.fn<typeof fetch>();
const input = {
  textQuery: "pharmacies",
  center: { lat: -34.9285, lng: 138.6007 },
  radius: 2000,
  openNow: false,
};
const place = (id: string, extras: Record<string, unknown> = {}) => ({
  id,
  displayName: { text: id },
  location: { latitude: -34.93, longitude: 138.6007 },
  primaryTypeDisplayName: { text: "Pharmacy" },
  formattedAddress: "1 King St",
  googleMapsUri: "https://maps.google.com/?cid=1",
  ...extras,
});
const page = (places: unknown[], nextPageToken?: string) =>
  Response.json({ places, nextPageToken });
const bodyOf = (call: number) => JSON.parse(String(fetchMock.mock.calls[call]?.[1]?.body));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("findPlaces", () => {
  it("maps Google fields and blocks unsafe links", async () => {
    fetchMock.mockResolvedValue(
      page([
        place("chemist", {
          websiteUri: "javascript:alert(1)",
          nationalPhoneNumber: "+61 8 1234",
          regularOpeningHours: { weekdayDescriptions: ["Monday: 9:00 AM – 5:00 PM"] },
        }),
      ]),
    );

    const result = await findPlaces(input);

    expect(result.ok && result.data.places).toEqual([
      expect.objectContaining({
        id: "chemist",
        name: "chemist",
        category: "Pharmacy",
        website: null,
        phone: "+61 8 1234",
        openingHours: "Monday: 9:00 AM – 5:00 PM",
        sourceUrl: "https://maps.google.com/?cid=1",
      }),
    ]);
    expect(bodyOf(0)).toMatchObject({
      textQuery: "pharmacies",
      rankPreference: "DISTANCE",
      locationBias: { circle: { radius: 2000 } },
    });
    expect(bodyOf(0).openNow).toBeUndefined();
  });

  it("asks Google for open places and follows pages up to the cap", async () => {
    const first = Array.from({ length: 20 }, (_, index) => place(`a${index}`));
    const second = Array.from({ length: 20 }, (_, index) => place(`b${index}`));
    const third = Array.from({ length: 20 }, (_, index) => place(`c${index}`));
    fetchMock
      .mockResolvedValueOnce(page(first, "page-2"))
      .mockResolvedValueOnce(page(second, "page-3"))
      .mockResolvedValueOnce(page(third, "page-4"));

    const result = await findPlaces({ ...input, openNow: true });

    expect(result).toMatchObject({ ok: true, data: { truncated: true } });
    expect(result.ok && result.data.places).toHaveLength(MAX_SOURCE_RESULTS);
    expect(bodyOf(0).openNow).toBe(true);
    expect(bodyOf(1).pageToken).toBe("page-2");
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("fails when Google returns an unexpected payload", async () => {
    fetchMock.mockResolvedValue(Response.json({ places: [{ id: "missing-location" }] }));

    expect(await findPlaces(input)).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_INVALID_RESPONSE" },
    });
  });
});
