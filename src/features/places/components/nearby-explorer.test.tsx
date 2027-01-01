import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { err, ok } from "@/lib/result";
import { appError } from "@/lib/app-error";
import type { Place, PlacesSearchResult } from "../types";
import { NearbyExplorer } from "./nearby-explorer";
import PlacesMap from "./places-map";

// Next.js syncs useSearchParams with pushState; this stands in for that behaviour.
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (notify: () => void) => {
    const original = window.history.pushState.bind(window.history);
    window.history.pushState = (...args) => {
      original(...args);
      notify();
    };
    return () => {
      window.history.pushState = original;
    };
  };
  return {
    useSearchParams: () =>
      new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
  };
});
vi.mock("next/dynamic", () => ({ default: () => () => null }));

const fetchMock = vi.fn<typeof fetch>();
const place: Place = {
  id: "node/1",
  name: "City Chemist",
  category: "Pharmacy",
  address: "1 King St",
  openingHours: "Mo-Fr 09:00-17:00",
  phone: "+61 8 1234",
  website: "https://chemist.test/",
  sourceUrl: "https://www.openstreetmap.org/node/1",
  lat: -34.93,
  lng: 138.6,
  distanceMeters: 420,
};
const found: PlacesSearchResult = {
  places: [place],
  total: 1,
  truncated: false,
  understoodAs: "Pharmacies",
  openingTimesIgnored: false,
  radius: 2000,
  center: { lat: -34.9285, lng: 138.6007 },
  centerLabel: null,
};
const reply = (data: unknown) => Response.json({ data });
const AT_ADELAIDE = "/?lat=-34.9285&lng=138.6007&place=Adelaide";

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  window.history.replaceState(null, "", "/");
});

describe("NearbyExplorer", () => {
  it("goes from a typed location and request to real details", async () => {
    fetchMock.mockImplementation(async (url) =>
      reply(
        String(url).startsWith("/api/geocode")
          ? [
              { label: "Adelaide, Australia", lat: -34.9285, lng: 138.6007 },
              { label: "Adelaide, Bahamas", lat: 25, lng: -77.5 },
            ]
          : found,
      ),
    );
    const user = userEvent.setup();
    render(<NearbyExplorer />);

    await user.type(screen.getByLabelText("City, suburb or address"), "Adelaide{Enter}");
    expect(await screen.findByText("Adelaide, Australia")).toBeVisible();
    await user.type(screen.getByRole("searchbox"), "pharmacies near me{Enter}");

    expect(await screen.findByRole("heading", { name: "City Chemist" })).toBeVisible();
    expect(screen.getByText("420 m")).toBeVisible();
    expect(screen.getByRole("link", { name: "Website" })).toHaveAttribute("href", place.website);

    await user.click(screen.getByText("Not the right place?"));
    await user.click(screen.getByRole("button", { name: "Adelaide, Bahamas" }));
    await vi.waitFor(() => expect(String(fetchMock.mock.lastCall?.[0])).toContain("lat=25"));
  });

  it("searches again when the distance or request changes", async () => {
    fetchMock.mockImplementation(async () => reply(found));
    window.history.replaceState(null, "", `${AT_ADELAIDE}&q=pharmacies`);
    const user = userEvent.setup();
    render(<NearbyExplorer />);
    await screen.findByText("City Chemist");

    await user.selectOptions(screen.getByLabelText("Within"), "5000");
    await vi.waitFor(() => expect(String(fetchMock.mock.lastCall?.[0])).toContain("radius=5000"));
    await user.click(screen.getByRole("button", { name: "Coffee" }));
    await vi.waitFor(() => expect(String(fetchMock.mock.lastCall?.[0])).toContain("q=Coffee"));
    expect(screen.getByRole("searchbox")).toHaveValue("Coffee");
  });

  it("shows a failure as a failure and recovers on retry", async () => {
    const failure = err(appError("UPSTREAM_TIMEOUT"));
    fetchMock.mockResolvedValueOnce(Response.json({ error: failure.error }, { status: 504 }));
    fetchMock.mockResolvedValueOnce(reply(found));
    window.history.replaceState(null, "", `${AT_ADELAIDE}&q=pharmacies`);
    render(<NearbyExplorer />);

    expect(await screen.findByRole("alert")).toHaveTextContent("took too long");
    expect(screen.queryByText(/Nothing listed/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(await screen.findByText("City Chemist")).toBeVisible();
  });

  it("is honest about empty, partial and unfiltered results", async () => {
    const data = { ...found, places: [], total: 0, truncated: true, openingTimesIgnored: true };
    fetchMock.mockResolvedValue(reply(ok(data).data));
    window.history.replaceState(null, "", `${AT_ADELAIDE}&q=pharmacies`);
    render(<NearbyExplorer />);

    expect(await screen.findByText(/Nothing listed within 2 km/)).toBeVisible();
    expect(screen.getByText(/closer ones may be missing/)).toBeVisible();
    expect(screen.getByText(/cannot filter by opening times/)).toBeVisible();
  });

  it("uses the device location, and keeps a search made while waiting for it", async () => {
    let finish: PositionCallback = () => {};
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: { getCurrentPosition: (success: PositionCallback) => (finish = success) },
    });
    fetchMock.mockImplementation(async () => reply(found));
    render(<NearbyExplorer />);

    await userEvent.click(screen.getByRole("button", { name: "Use my location" }));
    await userEvent.click(screen.getByRole("button", { name: "Coffee" }));
    act(() => finish({ coords: { latitude: -34.93, longitude: 138.6 } } as GeolocationPosition));

    await vi.waitFor(() =>
      expect(String(fetchMock.mock.lastCall?.[0])).toMatch(/lat=-34.93.*q=Coffee/),
    );
  });

  it("offers typing when location access is denied", async () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      geolocation: {
        getCurrentPosition: (_: unknown, fail: (error: { code: number }) => void) =>
          fail({ code: 1 }),
      },
    });
    render(<NearbyExplorer />);

    await userEvent.click(screen.getByRole("button", { name: "Use my location" }));
    expect(screen.getByRole("alert")).toHaveTextContent("type a location instead");
  });
});

it("selects a place from its map pin", async () => {
  const onSelect = vi.fn();
  const props = { center: found.center, places: [place], onSelect };
  const { rerender } = render(<PlacesMap {...props} selectedId={null} />);

  await userEvent.click(screen.getByRole("button", { name: "1. City Chemist" }));
  expect(onSelect).toHaveBeenCalledWith("node/1");
  rerender(<PlacesMap {...props} selectedId="node/1" />);
  expect(screen.getByText("1")).toHaveClass("bg-orange-700");
});
