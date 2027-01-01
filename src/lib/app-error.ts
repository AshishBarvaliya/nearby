/** Single source of truth for every expected failure: its HTTP status and user-safe message. */
export const APP_ERRORS = {
  INVALID_REQUEST: { status: 400, message: "Please check your request and try again." },
  NOT_FOUND: { status: 404, message: "We could not find what you were looking for." },
  UPSTREAM_RATE_LIMITED: {
    status: 503,
    message: "Our data source is busy. Please try again shortly.",
  },
  UPSTREAM_TIMEOUT: { status: 504, message: "Our data source took too long to respond." },
  UPSTREAM_UNAVAILABLE: { status: 502, message: "Our data source is unavailable right now." },
  UPSTREAM_INVALID_RESPONSE: {
    status: 502,
    message: "Our data source returned something unexpected.",
  },
} as const satisfies Record<string, { status: number; message: string }>;

export type AppErrorCode = keyof typeof APP_ERRORS;

/** Must stay serializable: it crosses the cache and the network. Never put internals in it. */
export type AppError = {
  code: AppErrorCode;
  message: string;
  retryAfterSeconds?: number;
};

export function appError(
  code: AppErrorCode,
  details: { message?: string; retryAfterSeconds?: number } = {},
): AppError {
  return { code, message: APP_ERRORS[code].message, ...details };
}
