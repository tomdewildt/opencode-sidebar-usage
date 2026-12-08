import { describe, expect, it } from "bun:test";

import { copilot } from "../../../src/usage/providers/copilot.ts";
import { buildFakeCopilotQuota } from "../../fixtures/copilot.ts";
import { FAKE_CREDENTIAL } from "../../fixtures/provider.ts";

const NOW = Date.parse("2026-10-11T20:00:00Z");
const RESETS_AT = Date.parse("2026-11-01T00:00:00Z");
const BODY = {
  copilot_plan: "individual",
  token_based_billing: true,
  quota_reset_date: "2026-11-01",
  quota_reset_date_utc: "2026-11-01T00:00:00.000Z",
  quota_snapshots: {
    chat: buildFakeCopilotQuota({ percent_remaining: 100, remaining: 200, entitlement: 200 }),
    completions: buildFakeCopilotQuota({ percent_remaining: 82.6, remaining: 1653, entitlement: 2000 }),
    premium_interactions: buildFakeCopilotQuota({
      percent_remaining: 0,
      remaining: 0,
      entitlement: 0,
      has_quota: false,
    }),
  },
};

describe("copilot", () => {
  it.each([
    ["the access token", FAKE_CREDENTIAL, "token access-token"],
    ["the refresh token when there is no access token", { ...FAKE_CREDENTIAL, access: "" }, "token refresh-token"],
  ] as const)("authorizes with %s", (_case, credential, expected) => {
    // Act
    const { headers } = copilot.buildRequest(credential);

    // Assert
    expect(headers.get("authorization")).toBe(expected);
  });

  it("returns quotas when they have an allowance", () => {
    // Act
    const windows = copilot.parseUsage(BODY, NOW);

    // Assert
    expect(windows?.map(({ label, resetsAt }) => ({ label, resetsAt }))).toEqual([
      { label: "Chat", resetsAt: RESETS_AT },
      { label: "Code", resetsAt: RESETS_AT },
    ]);
    expect(windows?.[0]?.usedPercent).toBe(0);
    expect(windows?.[1]?.usedPercent).toBeCloseTo(17.4, 5);
  });

  it("leaves out quotas when they are unlimited", () => {
    // Arrange
    const body = { ...BODY, quota_snapshots: { chat: buildFakeCopilotQuota({ unlimited: true, entitlement: 0 }) } };

    // Act
    const windows = copilot.parseUsage(body, NOW);

    // Assert
    expect(windows).toEqual([]);
  });

  it("leaves out quotas when they have no allowance", () => {
    // Arrange
    const body = {
      ...BODY,
      quota_snapshots: { chat: buildFakeCopilotQuota({ percent_remaining: 100, entitlement: 0 }) },
    };

    // Act
    const windows = copilot.parseUsage(body, NOW);

    // Assert
    expect(windows).toEqual([]);
  });

  it("resets on the local reset date when the utc one is missing", () => {
    // Arrange
    const { quota_reset_date_utc: _, ...body } = { ...BODY, quota_reset_date: "2026-12-01" };

    // Act
    const windows = copilot.parseUsage(body, NOW);

    // Assert
    expect(windows?.[0]?.resetsAt).toBe(Date.parse("2026-12-01"));
  });

  it("returns premium requests when the plan includes them", () => {
    // Arrange
    const premium = buildFakeCopilotQuota({ percent_remaining: 75, entitlement: 300, remaining: 225 });
    const body = { ...BODY, quota_snapshots: { premium_interactions: premium } };

    // Act
    const windows = copilot.parseUsage(body, NOW);

    // Assert
    expect(windows).toEqual([{ label: "Premium", usedPercent: 25, resetsAt: RESETS_AT }]);
  });

  it("returns undefined when quotas are missing", () => {
    // Act
    const windows = copilot.parseUsage({ copilot_plan: "individual" }, NOW);

    // Assert
    expect(windows).toBeUndefined();
  });
});
