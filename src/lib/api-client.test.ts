import { expect, it, vi } from "vitest";
import { fetchApi } from "./api-client";

it("turns a dropped connection into a readable failure", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  expect(await fetchApi("/api/places")).toMatchObject({
    ok: false,
    error: { message: expect.stringContaining("Check your connection") },
  });
});

it("rethrows when the caller aborted", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new DOMException("aborted", "AbortError")));
  await expect(fetchApi("/api/places", AbortSignal.abort())).rejects.toThrow("aborted");
});
