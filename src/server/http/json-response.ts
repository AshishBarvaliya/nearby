import "server-only";
import { APP_ERRORS } from "@/lib/app-error";
import type { Result } from "@/lib/result";

/** Gives every API route the same shape: `{ data }` on success, `{ error }` on failure. */
export function jsonResponse<T>(result: Result<T>): Response {
  if (result.ok) return Response.json({ data: result.data });

  const { error } = result;
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (error.retryAfterSeconds) headers.set("Retry-After", String(error.retryAfterSeconds));
  return Response.json({ error }, { status: APP_ERRORS[error.code].status, headers });
}
