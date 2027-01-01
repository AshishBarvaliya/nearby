import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("applies defaults when the required key is set", () => {
    expect(parseEnv({ GOOGLE_MAPS_API_KEY: "test-key" })).toEqual({
      LOG_LEVEL: "info",
      GOOGLE_MAPS_API_KEY: "test-key",
    });
  });

  it("names the bad variable without revealing its value", () => {
    const parse = () => parseEnv({ LOG_LEVEL: "hunter2", GOOGLE_MAPS_API_KEY: "test-key" });

    expect(parse).toThrow(/LOG_LEVEL/);
    expect(parse).not.toThrow(/hunter2/);
  });

  it("requires a Google Maps API key", () => {
    expect(() => parseEnv({})).toThrow(/GOOGLE_MAPS_API_KEY/);
  });
});
