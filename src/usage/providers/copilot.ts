import { isJsonObject, parseFiniteNumber, parseTimestamp } from "../../utils.ts";
import type { UsageProvider } from "../provider.ts";
import type { UsageWindow } from "../types.ts";

const COPILOT_LABEL_BY_QUOTA: ReadonlyMap<string, string> = new Map([
  ["chat", "Chat"],
  ["completions", "Code"],
  ["premium_interactions", "Premium"],
]);
const COPILOT_USAGE_URL = "https://api.github.com/copilot_internal/user";

export const copilot: UsageProvider = {
  providerID: "copilot",
  name: "GitHub Copilot",
  integrationIDs: ["github-copilot"],
  // The endpoint is internal to the Copilot editor extensions and only answers clients that identify as one.
  buildRequest: (credential) => ({
    url: COPILOT_USAGE_URL,
    headers: new Headers({
      Accept: "application/json",
      Authorization: `token ${credential.access || credential.refresh}`,
      "Editor-Version": "vscode/1.96.2",
      "Editor-Plugin-Version": "copilot-chat/0.26.7",
      "User-Agent": "GitHubCopilotChat/0.26.7",
      "X-GitHub-Api-Version": "2025-04-01",
    }),
  }),
  parseUsage: parseCopilotUsage,
};

function parseCopilotUsage(body: unknown): Array<UsageWindow> | undefined {
  if (!isJsonObject(body) || !isJsonObject(body.quota_snapshots)) {
    return undefined;
  }

  const quotas = body.quota_snapshots;
  const resetsAt = parseTimestamp(body.quota_reset_date_utc) ?? parseTimestamp(body.quota_reset_date);
  return COPILOT_LABEL_BY_QUOTA.entries()
    .map(([quotaName, label]) => parseQuota(label, quotas[quotaName], resetsAt))
    .filter((window) => window !== undefined)
    .toArray();
}

// Unlimited quotas and quotas the plan doesn't include have nothing to show.
function parseQuota(label: string, value: unknown, resetsAt: number | undefined): UsageWindow | undefined {
  if (!isJsonObject(value) || value.unlimited === true || value.has_quota === false) {
    return undefined;
  }
  if ((parseFiniteNumber(value.entitlement) ?? 0) <= 0) {
    return undefined;
  }

  const percentRemaining = parseFiniteNumber(value.percent_remaining);
  if (percentRemaining === undefined) {
    return undefined;
  }

  return { label, usedPercent: 100 - percentRemaining, resetsAt };
}
