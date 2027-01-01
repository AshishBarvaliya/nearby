"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/lib/api-client";
import type { Result } from "@/lib/result";
import type { SearchState } from "../search-state";
import type { PlacesSearchResult } from "../types";

type PlacesState =
  { status: "idle" | "loading" } | { status: "done"; result: Result<PlacesSearchResult> };

/** Searches again whenever the location, request or radius changes. */
export function usePlaces({ location, query, radius }: SearchState) {
  const [attempt, setAttempt] = useState(0);
  const [settled, setSettled] = useState<{
    key: string;
    result: Result<PlacesSearchResult>;
  } | null>(null);

  const url =
    location && query
      ? `/api/places?${new URLSearchParams({
          lat: String(location.lat),
          lng: String(location.lng),
          q: query,
          radius: String(radius),
        })}`
      : null;
  const key = `${attempt} ${url}`;

  useEffect(() => {
    if (!url) return;
    // Aborting on change means a slow old response can never replace a newer one.
    const controller = new AbortController();
    fetchApi<PlacesSearchResult>(url, controller.signal).then(
      (result) => setSettled({ key, result }),
      () => {},
    );
    return () => controller.abort();
  }, [url, key]);

  let state: PlacesState = { status: "idle" };
  if (url) {
    state =
      settled?.key === key ? { status: "done", result: settled.result } : { status: "loading" };
  }
  return { state, retry: () => setAttempt((count) => count + 1) };
}
