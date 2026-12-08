import { describe, expect, it } from "bun:test";

import { openai } from "../../../src/usage/providers/openai.ts";
import { buildFakeOpenAIToken } from "../../fixtures/openai.ts";
import { FAKE_CREDENTIAL } from "../../fixtures/provider.ts";

const NOW = Date.parse("2026-10-11T20:00:00Z");

describe("openai", () => {
  it("sends the account from the token when it is a jwt", () => {
    // Arrange
    const credential = {
      access: buildFakeOpenAIToken("acct-from-token"),
      refresh: "",
      metadata: { accountID: "acct-from-metadata" },
    };

    // Act
    const { headers } = openai.buildRequest(credential);

    // Assert
    expect(headers.get("chatgpt-account-id")).toBe("acct-from-token");
  });

  it("sends the account from the login's metadata when the token is opaque", () => {
    // Act
    const { headers } = openai.buildRequest({ access: "opaque", refresh: "", metadata: { accountID: "acct-1" } });

    // Assert
    expect(headers.get("chatgpt-account-id")).toBe("acct-1");
  });

  it("leaves out the account header when the account is unknown", () => {
    // Act
    const { headers } = openai.buildRequest(FAKE_CREDENTIAL);

    // Assert
    expect(headers.has("chatgpt-account-id")).toBe(false);
  });

  it("matches windows on their length and puts 5h first when both are present", () => {
    // Arrange
    const body = {
      plan_type: "plus",
      rate_limit: {
        limit_reached: false,
        primary_window: { used_percent: 0, limit_window_seconds: 604_800, reset_at: 1_792_000_000 },
        secondary_window: { used_percent: 2, limit_window_seconds: 18_000, reset_after_seconds: 3600 },
      },
    };

    // Act
    const windows = openai.parseUsage(body, NOW);

    // Assert
    expect(windows).toEqual([
      { label: "5h", usedPercent: 2, resetsAt: NOW + 3_600_000 },
      { label: "Week", usedPercent: 0, resetsAt: 1_792_000_000_000 },
    ]);
  });

  it("ignores windows when their length is unknown", () => {
    // Arrange
    const body = {
      rate_limit: {
        primary_window: { used_percent: 5, limit_window_seconds: 18_000 },
        secondary_window: { used_percent: 9, limit_window_seconds: 86_400 },
      },
    };

    // Act
    const windows = openai.parseUsage(body, NOW);

    // Assert
    expect(windows).toEqual([{ label: "5h", usedPercent: 5, resetsAt: undefined }]);
  });

  it.each([
    ["the rate limit is missing", { rate_limit: null }],
    [
      "every window has an unknown length",
      { rate_limit: { primary_window: { used_percent: 5, limit_window_seconds: 60 } } },
    ],
  ] as const)("returns undefined when %s", (_case, body) => {
    // Act
    const windows = openai.parseUsage(body, NOW);

    // Assert
    expect(windows).toBeUndefined();
  });
});
