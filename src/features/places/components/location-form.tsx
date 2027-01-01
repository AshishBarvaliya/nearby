"use client";

import { useRef, useState, type FormEvent } from "react";
import { fetchApi } from "@/lib/api-client";
import { MAX_QUERY_LENGTH, type GeocodedLocation } from "../types";

type Props = {
  location: GeocodedLocation | null;
  onChange: (location: GeocodedLocation) => void;
};

const GEOLOCATION_ERRORS: Record<number, string> = {
  1: "Location access is blocked. Allow it in your browser, or type a location instead.",
  2: "Your device could not find your location. Type it instead.",
  3: "Finding your location took too long. Try again, or type it instead.",
};

export function LocationForm({ location, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<"detecting" | "searching" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [alternatives, setAlternatives] = useState<GeocodedLocation[]>([]);

  function choose(next: GeocodedLocation, others: GeocodedLocation[] = []) {
    setAlternatives(others);
    setMessage(null);
    if (inputRef.current) inputRef.current.value = "";
    onChange(next);
  }

  function detect() {
    if (!navigator.geolocation) {
      setMessage("This browser cannot detect your location. Type it instead.");
      return;
    }
    setBusy("detecting");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setBusy(null);
        choose({ lat: coords.latitude, lng: coords.longitude, label: "Your location" });
      },
      (error) => {
        setBusy(null);
        setMessage(GEOLOCATION_ERRORS[error.code] ?? "We could not find your location.");
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = inputRef.current?.value.trim();
    if (!text) return;
    setBusy("searching");
    setMessage(null);
    const result = await fetchApi<GeocodedLocation[]>(
      `/api/geocode?${new URLSearchParams({ q: text })}`,
    );
    setBusy(null);
    if (!result.ok) return setMessage(result.error.message);
    const [best, ...others] = result.data;
    if (!best) return setMessage(`We could not find “${text}”. Try adding a city or country.`);
    choose(best, others);
  }

  return (
    <section aria-label="Location" className="space-y-2">
      <p className="text-sm text-slate-600">
        {location ? (
          <>
            Searching around <strong className="text-slate-900">{location.label}</strong>
          </>
        ) : (
          "First, tell us where to look."
        )}
      </p>
      <div className="flex flex-wrap gap-2">
        <form onSubmit={search} className="flex min-w-60 flex-1 gap-2">
          <label htmlFor="location" className="sr-only">
            City, suburb or address
          </label>
          <input
            ref={inputRef}
            id="location"
            type="text"
            maxLength={MAX_QUERY_LENGTH}
            autoComplete="off"
            enterKeyHint="search"
            placeholder={location ? "Change location" : "City, suburb or address"}
            className="min-h-11 min-w-0 flex-1 rounded-lg border border-slate-400 bg-white px-3 text-base placeholder:text-slate-500"
          />
          <button
            type="submit"
            disabled={busy !== null}
            className="min-h-11 rounded-lg border border-teal-800 px-4 font-medium text-teal-800 disabled:opacity-60"
          >
            {busy === "searching" ? "Finding…" : "Set"}
          </button>
        </form>
        <button
          type="button"
          onClick={detect}
          disabled={busy !== null}
          className="min-h-11 rounded-lg px-3 font-medium text-teal-800 underline underline-offset-4 disabled:opacity-60"
        >
          {busy === "detecting" ? "Locating…" : "Use my location"}
        </button>
      </div>
      {message && (
        <p role="alert" className="text-sm text-red-800">
          {message}
        </p>
      )}
      {alternatives.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer py-2 text-teal-800">Not the right place?</summary>
          <ul>
            {alternatives.map((option) => (
              <li key={option.label}>
                <button
                  type="button"
                  onClick={() => choose(option)}
                  className="min-h-11 w-full text-left underline underline-offset-4"
                >
                  {option.label}
                </button>
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
