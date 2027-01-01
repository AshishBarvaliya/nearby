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

const FIELD =
  "min-h-12 min-w-0 flex-1 rounded-xl border border-line bg-canvas px-3.5 text-base text-ink placeholder:text-muted";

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
    <section aria-label="Location" className="space-y-3">
      {location ? (
        <p className="flex max-w-full items-start gap-2 rounded-2xl bg-accent-soft px-3 py-2 text-sm text-ink">
          <span aria-hidden className="mt-1.5 size-2 shrink-0 rounded-full bg-accent" />
          <span className="min-w-0 leading-5">
            Searching around <strong className="font-semibold">{location.label}</strong>
          </span>
        </p>
      ) : (
        <p className="text-sm text-muted">First, tell us where to look.</p>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <form onSubmit={search} className="flex min-w-0 flex-1 gap-2">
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
            className={FIELD}
          />
          <button
            type="submit"
            disabled={busy !== null}
            className="min-h-12 shrink-0 rounded-xl border border-accent px-4 font-medium text-accent hover:bg-accent-soft disabled:opacity-60"
          >
            {busy === "searching" ? "Finding…" : "Set"}
          </button>
        </form>
        <button
          type="button"
          onClick={detect}
          disabled={busy !== null}
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-accent-soft px-4 font-medium text-accent hover:bg-accent hover:text-white disabled:opacity-60 sm:shrink-0"
        >
          <svg viewBox="0 0 24 24" className="size-4" fill="none" aria-hidden>
            <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
            <path
              d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            />
          </svg>
          {busy === "detecting" ? "Locating…" : "Use my location"}
        </button>
      </div>
      {message && (
        <p role="alert" className="rounded-xl bg-danger-soft px-3 py-2 text-sm text-danger">
          {message}
        </p>
      )}
      {alternatives.length > 0 && (
        <details className="rounded-xl border border-line bg-canvas px-3 text-sm">
          <summary className="cursor-pointer py-3 font-medium text-accent">
            Not the right place?
          </summary>
          <ul className="pb-2">
            {alternatives.map((option) => (
              <li key={option.label}>
                <button
                  type="button"
                  onClick={() => choose(option)}
                  className="min-h-11 w-full rounded-lg px-2 text-left text-ink hover:bg-accent-soft"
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
