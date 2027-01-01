import "server-only";
import type { z } from "zod";
import { appError, type AppError } from "@/lib/app-error";
import { err, ok, type Result } from "@/lib/result";
import { logger } from "@/server/logger";

type RequestJsonOptions<S extends z.ZodType> = {
  /** Short name for logs, e.g. "google-places". */
  service: string;
  url: string | URL;
  /** Validates the response. External data is untrusted until it passes. */
  schema: S;
  init?: Omit<RequestInit, "signal">;
  /** Limit for each attempt, not the total. */
  timeoutMs?: number;
  /** Extra attempts after a temporary failure. Only raise this for repeatable requests. */
  retries?: number;
};

type Failure = { error: AppError; retryable: boolean; status?: number };

const RETRYABLE_STATUSES = new Set([500, 502, 503, 504]);
const BASE_BACKOFF_MS = 300;

/** The only way to call an external API: adds a timeout, limited retries, validation and logs. */
export async function requestJson<S extends z.ZodType>({
  service,
  url,
  schema,
  init,
  timeoutMs = 8_000,
  retries = (init?.method ?? "GET").toUpperCase() === "GET" ? 1 : 0,
}: RequestJsonOptions<S>): Promise<Result<z.output<S>>> {
  for (let attempt = 0; ; attempt++) {
    const startedAt = performance.now();
    const outcome = await attemptRequest(url, schema, init, timeoutMs);
    const durationMs = Math.round(performance.now() - startedAt);

    if (outcome.ok) {
      logger.debug("upstream.success", { service, attempt, durationMs });
      return outcome;
    }

    const { error, retryable, status } = outcome.error;
    const willRetry = retryable && attempt < retries;
    logger.warn("upstream.failure", {
      service,
      attempt,
      durationMs,
      status,
      code: error.code,
      willRetry,
    });
    if (!willRetry) return err(error);

    await sleep(BASE_BACKOFF_MS * 2 ** attempt * (1 + Math.random()));
  }
}

async function attemptRequest<S extends z.ZodType>(
  url: string | URL,
  schema: S,
  init: RequestInit | undefined,
  timeoutMs: number,
): Promise<Result<z.output<S>, Failure>> {
  let body: string;
  try {
    const response = await fetch(url, { ...init, signal: AbortSignal.timeout(timeoutMs) });
    if (!response.ok) return err(failureFromResponse(response));
    body = await response.text();
  } catch (cause) {
    const timedOut = cause instanceof Error && cause.name === "TimeoutError";
    return err({
      error: appError(timedOut ? "UPSTREAM_TIMEOUT" : "UPSTREAM_UNAVAILABLE"),
      retryable: true,
    });
  }

  const parsed = schema.safeParse(parseJson(body));
  return parsed.success
    ? ok(parsed.data)
    : err({ error: appError("UPSTREAM_INVALID_RESPONSE"), retryable: false });
}

function failureFromResponse(response: Response): Failure {
  const { status } = response;
  // Retrying while rate limited makes it worse, so tell the caller when to come back instead.
  if (status === 429) {
    const seconds = Number(response.headers.get("retry-after"));
    return {
      status,
      retryable: false,
      error: appError(
        "UPSTREAM_RATE_LIMITED",
        Number.isFinite(seconds) && seconds > 0 ? { retryAfterSeconds: Math.ceil(seconds) } : {},
      ),
    };
  }
  return {
    status,
    retryable: RETRYABLE_STATUSES.has(status),
    error: appError("UPSTREAM_UNAVAILABLE"),
  };
}

function parseJson(body: string): unknown {
  try {
    return JSON.parse(body);
  } catch {
    return undefined;
  }
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
