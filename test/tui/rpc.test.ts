import { describe, expect, it } from "bun:test";

import { isTuiSnapshot } from "../../src/tui/rpc.ts";

const REPORT = {
  providerID: "anthropic",
  name: "Anthropic",
  windows: [{ label: "5h", usedPercent: 27, resetsAt: 1 }],
  fetchedAt: 1,
  error: "unavailable",
};

describe("isTuiSnapshot", () => {
  it("accepts a snapshot with reports", () => {
    // Act
    const isAccepted = isTuiSnapshot({ reports: [REPORT] });

    // Assert
    expect(isAccepted).toBe(true);
  });

  it.each([
    ["it uses the old providers field", { providers: [REPORT] }],
    ["a report uses the old id field", { reports: [{ ...REPORT, providerID: undefined, id: "x" }] }],
    ["a report has an unknown error", { reports: [{ ...REPORT, error: "boom" }] }],
    ["a window has no percent", { reports: [{ ...REPORT, windows: [{ label: "5h" }] }] }],
  ] as const)("rejects the snapshot when %s", (_case, value) => {
    // Act
    const isAccepted = isTuiSnapshot(value);

    // Assert
    expect(isAccepted).toBe(false);
  });
});
