import type { UsageCredential, UsageRequestResult, UsageWindow } from "./types.ts";

export interface UsageProvider {
  providerID: string;
  name: string;
  integrationIDs: ReadonlyArray<string>;
  buildRequest(credential: UsageCredential): UsageRequest;
  parseUsage(body: unknown, now: number): Array<UsageWindow> | undefined;
}

export type UsageRequest = {
  url: string;
  headers: Headers;
};

export type UsageRequestSender = (request: UsageRequest) => Promise<Response>;

export async function sendUsageRequest(
  provider: UsageProvider,
  credential: UsageCredential,
  now: number,
  sender: UsageRequestSender,
): Promise<UsageRequestResult> {
  const response = await sender(provider.buildRequest(credential)).catch(() => undefined);
  if (!response) {
    return { status: "unavailable" };
  }
  if (response.status === 401 || response.status === 403) {
    return { status: "sign_in" };
  }
  if (response.status === 429) {
    return { status: "rate_limited", retryAfterMs: parseRetryAfter(response.headers.get("retry-after"), now) };
  }
  if (!response.ok) {
    return { status: "unavailable" };
  }

  const body: unknown = await response.json().catch(() => undefined);
  const windows = provider.parseUsage(body, now);
  if (!windows) {
    return { status: "unavailable" };
  }
  return { status: "ok", windows };
}

function parseRetryAfter(value: string | null, now: number): number | undefined {
  if (!value) {
    return undefined;
  }

  const seconds = Number(value);
  if (Number.isFinite(seconds)) {
    return Math.max(0, seconds * 1000);
  }

  const date = Date.parse(value);
  return Number.isNaN(date) ? undefined : Math.max(0, date - now);
}
