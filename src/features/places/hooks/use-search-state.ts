"use client";

import { useSearchParams } from "next/navigation";
import { readSearchState, writeSearchState, type SearchState } from "../search-state";

export function useSearchState() {
  const state = readSearchState(new URLSearchParams(useSearchParams()));

  function update(changes: Partial<SearchState>) {
    // Read the URL now, not at render: a slow location lookup may finish after a newer search.
    const current = readSearchState(new URLSearchParams(window.location.search));
    const query = writeSearchState({ ...current, ...changes });
    // Next.js keeps useSearchParams in sync with this, and it avoids a page request.
    window.history.pushState(null, "", query ? `?${query}` : window.location.pathname);
  }

  return [state, update] as const;
}
