import { isJsonObject, parseFiniteNumber, parseTimestamp } from "../../utils.ts";
import type { UsageProvider } from "../provider.ts";
import type { UsageWindow } from "../types.ts";

const ANTHROPIC_USAGE_URL = "https://api.anthropic.com/api/oauth/usage";

export const anthropic: UsageProvider = {
  providerID: "anthropic",
  name: "Anthropic",
  integrationIDs: ["anthropic"],
  buildRequest: (credential) => ({
    url: ANTHROPIC_USAGE_URL,
    headers: new Headers({
      Authorization: `Bearer ${credential.access}`,
      "anthropic-beta": "oauth-2025-04-20",
    }),
  }),
  parseUsage: parseAnthropicUsage,
};

function parseAnthropicUsage(body: unknown): Array<UsageWindow> | undefined {
  if (!isJsonObject(body)) {
    return undefined;
  }

  const fiveHourWindow = parseWindow("5h", body.five_hour, "utilization");
  const weekWindow = parseWindow("Week", body.seven_day, "utilization");
  if (!fiveHourWindow || !weekWindow) {
    return undefined;
  }

  const limits: ReadonlyArray<unknown> = Array.isArray(body.limits) ? body.limits : [];
  const modelWindows = limits
    .values()
    .map(parseModelWindow)
    .filter((window) => window !== undefined)
    .toArray();

  return [fiveHourWindow, weekWindow, ...modelWindows];
}

function parseWindow(label: string, value: unknown, percentKey: string): UsageWindow | undefined {
  if (!isJsonObject(value)) {
    return undefined;
  }

  const usedPercent = parseFiniteNumber(value[percentKey]);
  if (usedPercent === undefined) {
    return undefined;
  }

  return { label, usedPercent, resetsAt: parseTimestamp(value.resets_at) };
}

// Per-model weekly limits only exist for some plans, and only "weekly_scoped" limits name a model.
function parseModelWindow(limit: unknown): UsageWindow | undefined {
  const model = parseModelName(limit);
  if (!isJsonObject(limit) || limit.kind !== "weekly_scoped" || !model) {
    return undefined;
  }

  return parseWindow(model, limit, "percent");
}

function parseModelName(limit: unknown): string | undefined {
  if (!isJsonObject(limit) || !isJsonObject(limit.scope) || !isJsonObject(limit.scope.model)) {
    return undefined;
  }

  const name = limit.scope.model.display_name;
  return typeof name === "string" ? name : undefined;
}
