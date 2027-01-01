import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { requestJson } from "./request-json";

const fetchMock = vi.fn<typeof fetch>();
const schema = z.object({ name: z.string() });

function request(overrides: Partial<Parameters<typeof requestJson>[0]> = {}) {
  return requestJson({ service: "demo", url: "https://example.test/", schema, ...overrides });
}

async function settle<T>(promise: Promise<T>) {
  await vi.runAllTimersAsync();
  return promise;
}

beforeEach(() => {
  vi.useFakeTimers();
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "warn").mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
});

describe("requestJson", () => {
  it("returns validated data and drops unknown fields", async () => {
    fetchMock.mockResolvedValue(Response.json({ name: "Cafe", extra: true }));

    expect(await settle(request())).toEqual({ ok: true, data: { name: "Cafe" } });
  });

  it("retries a temporary failure, then succeeds", async () => {
    fetchMock
      .mockResolvedValueOnce(new Response(null, { status: 503 }))
      .mockResolvedValueOnce(Response.json({ name: "Cafe" }));

    expect(await settle(request())).toMatchObject({ ok: true });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("stops after the retry limit when the network is down", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));

    expect(await settle(request({ retries: 2 }))).toMatchObject({
      ok: false,
      error: { code: "UPSTREAM_UNAVAILABLE" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("does not retry a POST by default", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 503 }));

    await settle(request({ init: { method: "POST" } }));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("reports timeouts separately", async () => {
    fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"));

    expect(await settle(request())).toMatchObject({ error: { code: "UPSTREAM_TIMEOUT" } });
  });

  it("does not retry when rate limited and passes on the wait time", async () => {
    fetchMock.mockResolvedValue(
      new Response(null, { status: 429, headers: { "retry-after": "12" } }),
    );

    expect(await settle(request())).toMatchObject({
      error: { code: "UPSTREAM_RATE_LIMITED", retryAfterSeconds: 12 },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("does not retry a rejected request", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 403 }));

    expect(await settle(request())).toMatchObject({ error: { code: "UPSTREAM_UNAVAILABLE" } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["the wrong shape", JSON.stringify({ name: 42 })],
    ["HTML instead of JSON", "<html>busy</html>"],
  ])("rejects %s", async (_label, body) => {
    fetchMock.mockResolvedValue(new Response(body));

    expect(await settle(request())).toMatchObject({ error: { code: "UPSTREAM_INVALID_RESPONSE" } });
  });
});
