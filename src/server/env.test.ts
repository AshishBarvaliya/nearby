import { describe, expect, it } from "vitest";
import { parseEnv } from "./env";

describe("parseEnv", () => {
  it("applies defaults when nothing is set", () => {
    expect(parseEnv({})).toEqual({ LOG_LEVEL: "info" });
  });

  it("names the bad variable without revealing its value", () => {
    const parse = () => parseEnv({ LOG_LEVEL: "hunter2" });

    expect(parse).toThrow(/LOG_LEVEL/);
    expect(parse).not.toThrow(/hunter2/);
  });
});
