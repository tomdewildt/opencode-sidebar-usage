import { isJsonObject, parseFiniteNumber } from "../../utils.ts";
import type { UsageProvider } from "../provider.ts";
import type { UsageCredential, UsageWindow } from "../types.ts";

const OPENAI_AUTH_CLAIM = "https://api.openai.com/auth";
const OPENAI_LABEL_BY_WINDOW_SECONDS: ReadonlyMap<number, string> = new Map([
  [18_000, "5h"],
  [604_800, "Week"],
]);
const OPENAI_LABEL_ORDER = [...OPENAI_LABEL_BY_WINDOW_SECONDS.values()];
const OPENAI_USAGE_URL = "https://chatgpt.com/backend-api/wham/usage";

export const openai: UsageProvider = {
  providerID: "openai",
  name: "OpenAI",
  integrationIDs: ["openai", "codex", "chatgpt"],
  buildRequest(credential) {
    const headers = new Headers({
      Authorization: `Bearer ${credential.access}`,
      "User-Agent": "opencode-sidebar-usage",
    });
    const accountID = findAccountID(credential);
    if (accountID) {
      headers.set("ChatGPT-Account-Id", accountID);
    }
    return { url: OPENAI_USAGE_URL, headers };
  },
  parseUsage: parseOpenAIUsage,
};

function findAccountID(credential: UsageCredential): string | undefined {
  const fromToken = parseAccountIDFromToken(credential.access);
  if (fromToken) {
    return fromToken;
  }

  const fromMetadata = credential.metadata?.accountID ?? credential.metadata?.accountId;
  return typeof fromMetadata === "string" ? fromMetadata : undefined;
}

function parseAccountIDFromToken(access: string): string | undefined {
  const payload = access.split(".")[1];
  if (!payload) {
    return undefined;
  }

  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const auth = isJsonObject(claims) ? claims[OPENAI_AUTH_CLAIM] : undefined;
    const accountID = isJsonObject(auth) ? auth.chatgpt_account_id : undefined;
    return typeof accountID === "string" ? accountID : undefined;
  } catch {
    // An opaque (non-JWT) token has no claims to read.
    return undefined;
  }
}

// The usage endpoint numbers its windows primary/secondary in no fixed order, so they are matched on their length.
function parseOpenAIUsage(body: unknown, now: number): Array<UsageWindow> | undefined {
  if (!isJsonObject(body) || !isJsonObject(body.rate_limit)) {
    return undefined;
  }

  const limits = body.rate_limit;
  const windows = [limits.primary_window, limits.secondary_window]
    .values()
    .map((value) => parseWindow(value, now))
    .filter((window) => window !== undefined)
    .toArray();
  if (windows.length === 0) {
    return undefined;
  }

  return windows.toSorted((a, b) => OPENAI_LABEL_ORDER.indexOf(a.label) - OPENAI_LABEL_ORDER.indexOf(b.label));
}

function parseWindow(value: unknown, now: number): UsageWindow | undefined {
  if (!isJsonObject(value)) {
    return undefined;
  }

  const label = OPENAI_LABEL_BY_WINDOW_SECONDS.get(parseFiniteNumber(value.limit_window_seconds) ?? -1);
  const usedPercent = parseFiniteNumber(value.used_percent);
  if (!label || usedPercent === undefined) {
    return undefined;
  }

  return { label, usedPercent, resetsAt: parseResetsAt(value.reset_at, value.reset_after_seconds, now) };
}

function parseResetsAt(resetAt: unknown, resetAfterSeconds: unknown, now: number): number | undefined {
  const resetAtSeconds = parseFiniteNumber(resetAt);
  if (resetAtSeconds !== undefined) {
    return resetAtSeconds * 1000;
  }

  const afterSeconds = parseFiniteNumber(resetAfterSeconds);
  if (afterSeconds !== undefined) {
    return now + afterSeconds * 1000;
  }

  return undefined;
}
