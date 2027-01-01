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
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-400 bg-white px-3 text-base placeholder:text-slate-500"
        />
        <button
          type="submit"
          className="min-h-12 rounded-lg bg-teal-800 px-5 font-medium text-white hover:bg-teal-900"
        >
          Search
        </button>
      </form>
      <div className="flex flex-wrap items-center gap-2">
        {SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            aria-pressed={suggestion === query}
            onClick={() => onSearch(suggestion)}
            className="min-h-11 rounded-full border border-slate-300 bg-white px-4 text-sm aria-pressed:border-teal-800 aria-pressed:bg-teal-800 aria-pressed:text-white"
          >
            {suggestion}
          </button>
        ))}
        <label className="flex items-center gap-2 text-sm text-slate-600">
          Within
          <select
            value={radius}
            onChange={(event) => onRadiusChange(Number(event.target.value))}
            className="min-h-11 rounded-lg border border-slate-400 bg-white px-2 text-base text-slate-900"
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
