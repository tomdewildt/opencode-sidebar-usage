import { describe, expect, it } from "bun:test";

import { MAX_RETRY_DELAY_MS, REFRESH_INTERVAL_MS, UsageTracker } from "../../src/usage/tracker.ts";
import { FakeUsageProvider } from "../fixtures/provider.ts";

const NOW = 1_000_000;
const WINDOWS = [{ label: "5h", usedPercent: 27 }];
const PROVIDER = new FakeUsageProvider("anthropic", "Anthropic");

describe("UsageTracker", () => {
  it("stores the windows and schedules the next request when the request succeeds", () => {
    // Arrange
    const tracker = new UsageTracker();

    // Act
    tracker.recordResult(PROVIDER, { status: "ok", windows: WINDOWS }, NOW);

    // Assert
    expect(tracker.getReports()).toEqual([
      { providerID: "anthropic", name: "Anthropic", windows: WINDOWS, fetchedAt: NOW },
    ]);
    expect(tracker.isDue("anthropic", NOW + REFRESH_INTERVAL_MS - 1)).toBe(false);
    expect(tracker.isDue("anthropic", NOW + REFRESH_INTERVAL_MS)).toBe(true);
  });

  it("clears the error when a request succeeds after a failure", () => {
    // Arrange
    const tracker = new UsageTracker();
    tracker.recordResult(PROVIDER, { status: "unavailable" }, NOW);

    // Act
    tracker.recordResult(PROVIDER, { status: "ok", windows: WINDOWS }, NOW);

    // Assert
    expect(tracker.getReports()[0]?.error).toBeUndefined();
  });

  it("keeps the last windows when a request fails", () => {
    // Arrange
    const tracker = new UsageTracker();
    tracker.recordResult(PROVIDER, { status: "ok", windows: WINDOWS }, NOW);

    // Act
    tracker.recordResult(PROVIDER, { status: "unavailable" }, NOW + 1);

    // Assert
    expect(tracker.getReports()).toEqual([
      { providerID: "anthropic", name: "Anthropic", windows: WINDOWS, fetchedAt: NOW, error: "unavailable" },
    ]);
    expect(tracker.isDue("anthropic", NOW + 1 + REFRESH_INTERVAL_MS)).toBe(true);
  });

  it("asks to sign in again when authentication fails", () => {
    // Arrange
    const tracker = new UsageTracker();

    // Act
    tracker.recordResult(PROVIDER, { status: "sign_in" }, NOW);

    // Assert
    expect(tracker.getReports()[0]?.error).toBe("sign_in");
  });

  it.each([
    [1, REFRESH_INTERVAL_MS],
    [2, 2 * REFRESH_INTERVAL_MS],
    [3, 4 * REFRESH_INTERVAL_MS],
    [4, MAX_RETRY_DELAY_MS],
    [6, MAX_RETRY_DELAY_MS],
  ] as const)("backs off after %d rate limited failures", (failures, delay) => {
    // Arrange
    const tracker = new UsageTracker();

    // Act
    for (let failure = 0; failure < failures; failure++) {
      tracker.recordResult(PROVIDER, { status: "rate_limited" }, NOW);
    }

    // Assert
    expect(tracker.isDue("anthropic", NOW + delay - 1)).toBe(false);
    expect(tracker.isDue("anthropic", NOW + delay)).toBe(true);
  });

  it("honours retry-after when it is longer than the backoff", () => {
    // Arrange
    const tracker = new UsageTracker();

    // Act
    tracker.recordResult(PROVIDER, { status: "rate_limited", retryAfterMs: 3_600_000 }, NOW);

    // Assert
    expect(tracker.isDue("anthropic", NOW + 3_600_000 - 1)).toBe(false);
    expect(tracker.isDue("anthropic", NOW + 3_600_000)).toBe(true);
  });

  it("makes restored reports due right away", () => {
    // Arrange
    const tracker = new UsageTracker();

    const report = { providerID: "anthropic", name: "Anthropic", windows: WINDOWS, fetchedAt: 1 };

    // Act
    tracker.recordReports([report]);

    // Assert
    expect(tracker.getReports()).toEqual([report]);
    expect(tracker.isDue("anthropic", NOW)).toBe(true);
  });
});
