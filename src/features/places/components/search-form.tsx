"use client";

import { useEffect, useRef, type FormEvent } from "react";
import { formatDistance } from "@/lib/geo";
import { MAX_QUERY_LENGTH, RADIUS_OPTIONS } from "../types";

type Props = {
  query: string;
  radius: number;
  onSearch: (query: string) => void;
  onRadiusChange: (radius: number) => void;
};

const SUGGESTIONS = ["Pharmacies", "Coffee", "Groceries", "Restaurants", "ATM", "Petrol"];

/** Searches on submit rather than on each keystroke, to respect the free data source's limits. */
export function SearchForm({ query, radius, onSearch, onRadiusChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the box in step with the back button and the suggestions.
  useEffect(() => {
    if (inputRef.current) inputRef.current.value = query;
  }, [query]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = inputRef.current?.value.trim();
    if (text) onSearch(text);
  }

  return (
    <section aria-label="Search" className="space-y-3">
      <form onSubmit={submit} role="search" className="flex gap-2">
        <label htmlFor="query" className="sr-only">
          What are you looking for?
        </label>
        <input
          ref={inputRef}
          id="query"
          type="search"
          defaultValue={query}
          maxLength={MAX_QUERY_LENGTH}
          autoComplete="off"
          enterKeyHint="search"
          placeholder="Try “pharmacies near me”"
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3.5 text-base text-ink placeholder:text-muted"
        />
        <button
          type="submit"
          className="min-h-12 shrink-0 rounded-xl bg-accent px-4 font-medium text-white hover:bg-accent-hover sm:px-5"
        >
          Search
        </button>
      </form>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              aria-pressed={suggestion === query}
              onClick={() => onSearch(suggestion)}
              className="min-h-11 shrink-0 rounded-full border border-line bg-surface px-4 text-sm font-medium text-ink hover:border-accent hover:text-accent aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-white"
            >
              {suggestion}
            </button>
          ))}
        </div>
        <label className="flex shrink-0 items-center gap-2 text-sm text-muted">
          Within
          <select
            value={radius}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            className="min-h-11 rounded-xl border border-line bg-canvas px-3 text-base text-ink"
          >
            {RADIUS_OPTIONS.map((option) => (
              <option key={option} value={option}>
                {formatDistance(option)}
              </option>
            ))}
          </select>
        </label>
      </div>
    </section>
  );
}
