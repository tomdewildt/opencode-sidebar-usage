import { describe, expect, it } from "bun:test";

import { formatBar, formatDuration, formatPercent } from "../../src/tui/format.ts";

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

describe("formatBar", () => {
  it.each([
    [0, "░░░░░░░░░░"],
    [27, "███░░░░░░░"],
    [50, "█████░░░░░"],
    [100, "██████████"],
    [150, "██████████"],
    [-5, "░░░░░░░░░░"],
  ] as const)("renders %d%% as %s", (percent, expected) => {
    // Act
    const bar = formatBar(percent);

    // Assert
    expect(bar).toBe(expected);
  });
});

describe("formatDuration", () => {
  it.each([
    [-5000, "0m"],
    [45 * MINUTE_MS, "45m"],
    [2 * HOUR_MS + 14 * MINUTE_MS, "2h14m"],
    [DAY_MS + 21 * HOUR_MS + 30 * MINUTE_MS, "1d21h"],
    [3 * DAY_MS, "3d"],
    [20 * DAY_MS + 5 * HOUR_MS, "20d"],
  ] as const)("formats %d ms as %s", (ms, expected) => {
    // Act
    const duration = formatDuration(ms);

    // Assert
    expect(duration).toBe(expected);
  });
});

describe("formatPercent", () => {
  it.each([
    [17.4, "17%"],
    [104, "100%"],
    [-1, "0%"],
  ] as const)("formats %d as %s", (percent, expected) => {
    // Act
    const formatted = formatPercent(percent);

    // Assert
    expect(formatted).toBe(expected);
  });
});
