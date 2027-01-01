import type { AppError } from "./app-error";

/**
 * Expected failures are returned, not thrown. Errors thrown inside a `"use cache"` function
 * lose their class, `code` and message in production; plain objects survive.
 */
export type Result<T, E = AppError> = { ok: true; data: T } | { ok: false; error: E };

export function ok<T>(data: T): { ok: true; data: T } {
  return { ok: true, data };
}

export function err<E>(error: E): { ok: false; error: E } {
  return { ok: false, error };
}
