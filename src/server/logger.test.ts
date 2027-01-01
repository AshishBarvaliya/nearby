import { expect, it, vi } from "vitest";
import { logger } from "./logger";

it("writes one JSON line at or above the configured level", () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const debug = vi.spyOn(console, "debug").mockImplementation(() => {});

  logger.warn("upstream.failure", { service: "demo" });
  logger.debug("hidden.at.info.level");

  expect(JSON.parse(String(warn.mock.calls[0]?.[0]))).toEqual({
    level: "warn",
    event: "upstream.failure",
    service: "demo",
  });
  expect(debug).not.toHaveBeenCalled();
});
