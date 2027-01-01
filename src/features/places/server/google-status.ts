import "server-only";
import { appError, type AppError } from "@/lib/app-error";

/** Maps a Google Maps Platform status string onto our expected failures. */
export function errorFromGoogleStatus(status: string): AppError {
  if (status === "OVER_QUERY_LIMIT" || status === "RESOURCE_EXHAUSTED") {
    return appError("UPSTREAM_RATE_LIMITED");
  }
  if (status === "INVALID_REQUEST" || status === "INVALID_ARGUMENT") {
    return appError("INVALID_REQUEST");
  }
  return appError("UPSTREAM_UNAVAILABLE");
}
