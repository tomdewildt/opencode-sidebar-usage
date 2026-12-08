import { Rpc } from "@opencode/plugin/rpc";

import type { UsageReport, UsageWindow } from "../usage/types.ts";
import { isJsonObject } from "../utils.ts";

export const PLUGIN_ID = "tomdewildt.sidebar.usage";
export const EMPTY_TUI_SNAPSHOT: TuiSnapshot = { reports: [] };

const EMPTY_OBJECT_SCHEMA = { type: "object", additionalProperties: false } as const;
const USAGE_ERRORS: ReadonlySet<unknown> = new Set(["sign_in", "unavailable"]);

export type TuiSnapshot = {
  reports: Array<UsageReport>;
};

export const TuiRpc = Rpc.define({
  id: PLUGIN_ID,
  methods: {
    snapshot: {
      input: EMPTY_OBJECT_SCHEMA,
      output: { type: "object" },
    },
  },
  events: {
    updated: { schema: { type: "object" } },
  },
});

export function isTuiSnapshot(value: unknown): value is TuiSnapshot {
  return isJsonObject(value) && Array.isArray(value.reports) && value.reports.every(isUsageReport);
}

function isUsageReport(value: unknown): value is UsageReport {
  if (!isJsonObject(value)) {
    return false;
  }

  const hasValidProvider = typeof value.providerID === "string" && typeof value.name === "string";
  const hasValidWindows = Array.isArray(value.windows) && value.windows.every(isUsageWindow);
  const hasValidFetchedAt = value.fetchedAt === undefined || typeof value.fetchedAt === "number";
  const hasValidError = value.error === undefined || USAGE_ERRORS.has(value.error);
  return hasValidProvider && hasValidWindows && hasValidFetchedAt && hasValidError;
}

function isUsageWindow(value: unknown): value is UsageWindow {
  if (!isJsonObject(value)) {
    return false;
  }

  const hasValidLabel = typeof value.label === "string";
  const hasValidUsedPercent = typeof value.usedPercent === "number";
  const hasValidResetsAt = value.resetsAt === undefined || typeof value.resetsAt === "number";
  return hasValidLabel && hasValidUsedPercent && hasValidResetsAt;
}
