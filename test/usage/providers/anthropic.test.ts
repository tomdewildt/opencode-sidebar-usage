import { describe, expect, it } from "bun:test";

import { anthropic } from "../../../src/usage/providers/anthropic.ts";
import { FAKE_CREDENTIAL } from "../../fixtures/provider.ts";

const NOW = Date.parse("2026-10-11T20:00:00Z");
const BODY = {
  five_hour: { utilization: 27, resets_at: "2026-10-11T22:14:00.268668+00:00" },
  seven_day: { utilization: 20, resets_at: "2026-10-13T09:00:00+00:00" },
  extra_usage: { is_enabled: false },
  limits: [
    { kind: "session", percent: 27, resets_at: "2026-10-11T22:14:00+00:00", scope: null },
    { kind: "weekly_all", percent: 20, resets_at: "2026-10-13T09:00:00+00:00", scope: null },
    {
      kind: "weekly_scoped",
      percent: 2,
      resets_at: "2026-10-13T09:00:00+00:00",
      scope: { model: { id: null, display_name: "Fable" }, surface: null },
    },
  ],
};

describe("anthropic", () => {
  it("sends the oauth token with the oauth beta header", () => {
    // Act
    const { headers } = anthropic.buildRequest(FAKE_CREDENTIAL);

    // Assert
    expect(headers.get("authorization")).toBe("Bearer access-token");
    expect(headers.get("anthropic-beta")).toBe("oauth-2025-04-20");
  });

  it("returns 5h, week and model-specific weekly limits when all are present", () => {
    // Act
    const windows = anthropic.parseUsage(BODY, NOW);

    // Assert
    expect(windows).toEqual([
      { label: "5h", usedPercent: 27, resetsAt: Date.parse("2026-10-11T22:14:00.268Z") },
      { label: "Week", usedPercent: 20, resetsAt: Date.parse("2026-10-13T09:00:00Z") },
      { label: "Fable", usedPercent: 2, resetsAt: Date.parse("2026-10-13T09:00:00Z") },
    ]);
  });

  it("returns 5h and week when the limits list is missing", () => {
    // Arrange
    const { limits: _, ...withoutLimits } = BODY;

    // Act
    const windows = anthropic.parseUsage(withoutLimits, NOW);

    // Assert
    expect(windows?.map(({ label }) => label)).toEqual(["5h", "Week"]);
  });

  it.each([
    ["the week is missing", { five_hour: { utilization: 1 } }],
    ["the body is not an object", "nope"],
  ] as const)("returns undefined when %s", (_case, body) => {
    // Act
    const windows = anthropic.parseUsage(body, NOW);

    // Assert
    expect(windows).toBeUndefined();
  });
});
