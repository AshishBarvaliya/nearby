import { afterEach, describe, expect, it, vi } from "vitest";
import type { GoogleMapsApi } from "./load-google-maps";

function fakeMaps(): GoogleMapsApi {
  return {
    Map: class {
      fitBounds() {}
      panTo() {}
    },
    LatLngBounds: class {
      extend() {}
    },
    marker: {
      AdvancedMarkerElement: class {
        map = null;
        zIndex = 1;
      },
    },
    importLibrary: vi.fn(async () => ({})),
  };
}

describe("loadGoogleMaps", () => {
  afterEach(() => {
    vi.resetModules();
    delete window.google;
    document.head.replaceChildren();
  });

  it("loads the Maps script once and reuses it", async () => {
    const { loadGoogleMaps } = await import("./load-google-maps");
    const maps = fakeMaps();
    const append = vi.spyOn(document.head, "append").mockImplementation((node) => {
      if (!(node instanceof HTMLScriptElement)) return;
      window.google = { maps };
      node.onload?.(new Event("load"));
    });

    await expect(loadGoogleMaps("test-maps-key")).resolves.toBe(maps);
    await expect(loadGoogleMaps("test-maps-key")).resolves.toBe(maps);
    expect(append).toHaveBeenCalledTimes(1);
    expect(maps.importLibrary).toHaveBeenCalledWith("marker");
  });

  it("rejects when the script cannot load", async () => {
    const { loadGoogleMaps } = await import("./load-google-maps");
    vi.spyOn(document.head, "append").mockImplementation((node) => {
      if (node instanceof HTMLScriptElement) node.onerror?.(new Event("error"));
    });

    await expect(loadGoogleMaps("test-maps-key")).rejects.toThrow(/failed to load/);
  });
});
