import { describe, expect, it } from "bun:test";

import { parseOptions } from "../src/options.ts";

describe("parseOptions", () => {
  it.each([[undefined], [null], ["yes"], [[]]] as const)("uses the defaults when the options are %p", (raw) => {
    // Act
    const options = parseOptions(raw);

    // Assert
    expect(options).toEqual({ enabled: true, providers: {} });
  });

  it.each([
    [false, false],
    ["no", true],
    [undefined, true],
  ] as const)("parses enabled %p as %p", (enabled, expected) => {
    // Act
    const options = parseOptions({ enabled });

    // Assert
    expect(options.enabled).toBe(expected);
  });

  it("disables a provider when its override says so and ignores invalid overrides", () => {
    // Act
    const options = parseOptions({
      providers: { copilot: { disabled: true }, openai: { disabled: "yes" }, anthropic: true },
    });

    // Assert
    expect(options.providers).toEqual({ copilot: { disabled: true }, openai: { disabled: false } });
  });
});
