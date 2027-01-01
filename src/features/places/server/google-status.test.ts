import { describe, expect, it } from "vitest";
import { errorFromGoogleStatus } from "./google-status";

describe("errorFromGoogleStatus", () => {
  it("maps quota and invalid requests, and hides every other Google status", () => {
    expect(errorFromGoogleStatus("OVER_QUERY_LIMIT").code).toBe("UPSTREAM_RATE_LIMITED");
    expect(errorFromGoogleStatus("RESOURCE_EXHAUSTED").code).toBe("UPSTREAM_RATE_LIMITED");
    expect(errorFromGoogleStatus("INVALID_REQUEST").code).toBe("INVALID_REQUEST");
    expect(errorFromGoogleStatus("REQUEST_DENIED").code).toBe("UPSTREAM_UNAVAILABLE");
  });
});
