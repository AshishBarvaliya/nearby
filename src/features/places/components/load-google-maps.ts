type LatLng = { lat: number; lng: number };

export type GoogleMap = {
  fitBounds: (bounds: GoogleLatLngBounds, padding: number) => void;
  panTo: (point: LatLng) => void;
};

export type GoogleLatLngBounds = {
  extend: (point: LatLng) => void;
};

export type GoogleMarker = {
  map: GoogleMap | null;
  zIndex: number | null;
};

export type GoogleMapsApi = {
  Map: new (
    element: HTMLElement,
    options: {
      center: LatLng;
      zoom: number;
      mapId: string;
      mapTypeControl: boolean;
      streetViewControl: boolean;
      fullscreenControl: boolean;
      clickableIcons: boolean;
    },
  ) => GoogleMap;
  LatLngBounds: new () => GoogleLatLngBounds;
  marker: {
    AdvancedMarkerElement: new (options: {
      map: GoogleMap;
      position: LatLng;
      content: HTMLElement;
      title: string;
      zIndex: number;
    }) => GoogleMarker;
  };
  importLibrary?: (name: string) => Promise<unknown>;
};

declare global {
  interface Window {
    google?: { maps: GoogleMapsApi };
  }
}

let loading: Promise<GoogleMapsApi> | null = null;

/** Loads the Maps JavaScript API once. The key is restricted by HTTP referrer in Google Cloud. */
export function loadGoogleMaps(apiKey: string): Promise<GoogleMapsApi> {
  if (window.google?.maps.marker) return Promise.resolve(window.google.maps);
  if (loading) return loading;

  loading = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&v=weekly&libraries=marker`;
    script.async = true;
    script.onload = () => {
      void finishLoad().then(resolve, reject);
    };
    script.onerror = () => {
      loading = null;
      reject(new Error("Google Maps failed to load"));
    };
    document.head.append(script);
  });
  return loading;
}

async function finishLoad(): Promise<GoogleMapsApi> {
  const maps = window.google?.maps;
  if (!maps) {
    loading = null;
    throw new Error("Google Maps failed to load");
  }
  if (maps.importLibrary) {
    await maps.importLibrary("maps");
    await maps.importLibrary("marker");
  }
  if (!window.google?.maps.marker) {
    loading = null;
    throw new Error("Google Maps failed to load");
  }
  return window.google.maps;
}
