"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { fetchApi } from "@/lib/api-client";
import { MAX_QUERY_LENGTH, type GeocodedLocation, type LocationSuggestion } from "../types";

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
const SUGGEST_AFTER_MS = 250;
const MIN_SUGGEST_LENGTH = 2;

export function LocationForm({ location, onChange }: Props) {
  const listId = useId();
  const sessionRef = useRef(crypto.randomUUID());
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"detecting" | "searching" | "suggesting" | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [alternatives, setAlternatives] = useState<GeocodedLocation[]>([]);

  function choose(next: GeocodedLocation, others: GeocodedLocation[] = []) {
    setAlternatives(others);
    setSuggestions([]);
    setActiveIndex(-1);
    setMessage(null);
    setText("");
    sessionRef.current = crypto.randomUUID();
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

  useEffect(() => {
    const query = text.trim();
    if (query.length < MIN_SUGGEST_LENGTH) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      setBusy((current) => current ?? "suggesting");
      const params = new URLSearchParams({ q: query, session: sessionRef.current });
      fetchApi<LocationSuggestion[]>(`/api/autocomplete?${params}`, controller.signal).then(
        (result) => {
          setBusy((current) => (current === "suggesting" ? null : current));
          if (!result.ok) {
            setSuggestions([]);
            setMessage(result.error.message);
            return;
          }
          setMessage(null);
          setSuggestions(result.data);
          setActiveIndex(result.data.length ? 0 : -1);
        },
        () => {},
      );
    }, SUGGEST_AFTER_MS);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [text]);

  async function pick(suggestion: LocationSuggestion) {
    setBusy("searching");
    setMessage(null);
    const params = new URLSearchParams({ id: suggestion.id, session: sessionRef.current });
    const result = await fetchApi<GeocodedLocation>(`/api/place?${params}`);
    setBusy(null);
    if (!result.ok) return setMessage(result.error.message);
    choose(result.data);
  }

  async function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const highlighted = activeIndex >= 0 ? suggestions[activeIndex] : undefined;
    if (highlighted) return pick(highlighted);
    const query = text.trim();
    if (!query) return;
    setBusy("searching");
    setMessage(null);
    const result = await fetchApi<GeocodedLocation[]>(
      `/api/geocode?${new URLSearchParams({ q: query })}`,
    );
    setBusy(null);
    if (!result.ok) return setMessage(result.error.message);
    const [best, ...others] = result.data;
    if (!best) return setMessage(`We could not find “${query}”. Try adding a city or country.`);
    choose(best, others);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!suggestions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % suggestions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? suggestions.length - 1 : index - 1));
    } else if (event.key === "Escape") {
      setSuggestions([]);
      setActiveIndex(-1);
    }
  }

  const open = suggestions.length > 0;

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
        <form onSubmit={search} className="relative flex min-w-0 flex-1 gap-2">
          <label htmlFor="location" className="sr-only">
            City, suburb or address
          </label>
          <div className="relative min-w-0 flex-1">
            <input
              id="location"
              type="text"
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={
                open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined
              }
              value={text}
              maxLength={MAX_QUERY_LENGTH}
              autoComplete="off"
              enterKeyHint="search"
              placeholder={location ? "Change location" : "City, suburb or address"}
              className={`${FIELD} w-full`}
              onChange={(event) => {
                const next = event.target.value;
                setText(next);
                if (next.trim().length < MIN_SUGGEST_LENGTH) {
                  setSuggestions([]);
                  setActiveIndex(-1);
                }
              }}
              onKeyDown={onKeyDown}
            />
            {open && (
              <div className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-line bg-surface shadow-card">
                <ul id={listId} role="listbox" aria-label="Location suggestions">
                  {suggestions.map((suggestion, index) => (
                    <li key={suggestion.id} role="presentation">
                      <button
                        type="button"
                        id={`${listId}-${index}`}
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseDown={(event) => event.preventDefault()}
                        onClick={() => pick(suggestion)}
                        className={`flex min-h-11 w-full flex-col items-start px-3 py-2 text-left ${
                          index === activeIndex ? "bg-accent-soft" : "hover:bg-canvas"
                        }`}
                      >
                        <span className="font-medium text-ink">
                          <Highlight text={suggestion.label} end={suggestion.matchEnd} />
                        </span>
                        {suggestion.secondary && (
                          <span className="text-sm text-muted">{suggestion.secondary}</span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="border-t border-line px-3 py-2 text-xs text-muted" translate="no">
                  Google Maps
                </p>
              </div>
            )}
          </div>
          <button
            type="submit"
            disabled={busy === "detecting" || busy === "searching"}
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

function Highlight({ text, end }: { text: string; end: number }) {
  const cut = Math.min(Math.max(end, 0), text.length);
  if (!cut) return text;
  return (
    <>
      <strong>{text.slice(0, cut)}</strong>
      {text.slice(cut)}
    </>
  );
}
