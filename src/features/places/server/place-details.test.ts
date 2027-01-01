import { beforeEach, describe, expect, it, vi } from "vitest";
import { placeDetails } from "./place-details";

const fetchMock = vi.fn<typeof fetch>();
const session = "11111111-1111-4111-8111-111111111111";

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("placeDetails", () => {
  it("returns the labelled coordinates for a chosen prediction", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        formattedAddress: "Surat, Gujarat, India",
        location: { latitude: 21.17, longitude: 72.83 },
      }),
    );

    expect(await placeDetails("surat-in", session)).toEqual({
      ok: true,
      data: { label: "Surat, Gujarat, India", lat: 21.17, lng: 72.83 },
    });
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]));
    expect(url.pathname).toBe("/v1/places/surat-in");
    expect(url.searchParams.get("sessionToken")).toBe(session);
  });

  it("fails when Google omits the coordinates", async () => {
    fetchMock.mockResolvedValue(Response.json({ formattedAddress: "Surat" }));

    expect(await placeDetails("surat-in", session)).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_INVALID_RESPONSE" },
    });
  });
});
