import { expect, it } from "vitest";
import { appError } from "@/lib/app-error";
import { err, ok } from "@/lib/result";
import { jsonResponse } from "./json-response";

it("wraps successful data", async () => {
  const response = jsonResponse(ok([1, 2]));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: [1, 2] });
});

it("maps a failure to its status, retry time and no-store", async () => {
  const error = appError("UPSTREAM_RATE_LIMITED", { retryAfterSeconds: 30 });
  const response = jsonResponse(err(error));

  expect(response.status).toBe(503);
  expect(response.headers.get("retry-after")).toBe("30");
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect(await response.json()).toEqual({ error });
});
