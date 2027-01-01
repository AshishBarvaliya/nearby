import { appError, type AppError } from "./app-error";
import { err, ok, type Result } from "./result";

type ApiBody<T> = { data: T } | { error: AppError };

/** Calls our own API from the browser. An aborted request still throws, so callers can ignore it. */
export async function fetchApi<T>(url: string, signal?: AbortSignal): Promise<Result<T>> {
  try {
    const response = await fetch(url, { signal });
    const body: ApiBody<T> = await response.json();
    return "data" in body ? ok(body.data) : err(body.error);
  } catch (cause) {
    if (signal?.aborted) throw cause;
    return err(
      appError("UPSTREAM_UNAVAILABLE", {
        message: "We could not reach Nearby. Check your connection and try again.",
      }),
    );
  }
}
