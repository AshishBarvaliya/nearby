import { beforeEach, describe, expect, it, vi } from "vitest";
import { geocode } from "./geocode";

const fetchMock = vi.fn<typeof fetch>();
const calledUrl = () => new URL(String(fetchMock.mock.calls[0]?.[0]));

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

describe("geocode", () => {
  it("returns unique Google matches and prefers the area around a point", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        status: "OK",
        results: [
          {
            formatted_address: "Adelaide SA, Australia",
            geometry: { location: { lat: -34.9285, lng: 138.6007 } },
          },
          {
            formatted_address: "Adelaide SA, Australia",
            geometry: { location: { lat: -34.9, lng: 138.6 } },
          },
        ],
      }),
    );

    expect(await geocode("Adelaide", { lat: -34.93, lng: 138.6 })).toEqual({
      ok: true,
      data: [{ label: "Adelaide SA, Australia", lat: -34.9285, lng: 138.6007 }],
    });
    expect(calledUrl().hostname).toBe("maps.googleapis.com");
    expect(calledUrl().searchParams.get("address")).toBe("Adelaide");
    expect(calledUrl().searchParams.get("bounds")).toBe("-35.43,138.1|-34.43,139.1");
  });

  it("treats no matches as an empty list", async () => {
    fetchMock.mockResolvedValue(Response.json({ status: "ZERO_RESULTS", results: [] }));

    expect(await geocode("zzqq")).toEqual({ ok: true, data: [] });
  });

  it("does not retry a denied or busy lookup, and never shows Google's error text", async () => {
    fetchMock.mockResolvedValue(
      Response.json({
        status: "REQUEST_DENIED",
        error_message: "You must enable Billing",
        results: [],
      }),
    );

    const denied = await geocode("Adelaide");
    expect(denied).toMatchObject({ ok: false, error: { code: "UPSTREAM_UNAVAILABLE" } });
    expect(denied.ok ? "" : denied.error.message).not.toMatch(/Billing/);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    fetchMock.mockResolvedValue(Response.json({ status: "OVER_QUERY_LIMIT", results: [] }));
    expect(await geocode("Adelaide")).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_RATE_LIMITED" },
    });
  });
});
