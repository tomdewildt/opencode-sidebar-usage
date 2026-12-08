export type UsageCredential = {
  access: string;
  refresh: string;
  metadata?: { readonly accountID?: unknown; readonly accountId?: unknown };
};

export type UsageError = "sign_in" | "unavailable";

export type UsageReport = {
  providerID: string;
  name: string;
  windows: Array<UsageWindow>;
  fetchedAt?: number;
  error?: UsageError;
};

export type UsageRequestFailure =
  | { status: "sign_in" }
  | { status: "rate_limited"; retryAfterMs?: number }
  | { status: "unavailable" };

export type UsageRequestResult = { status: "ok"; windows: Array<UsageWindow> } | UsageRequestFailure;

export type UsageWindow = {
  label: string;
  usedPercent: number;
  resetsAt?: number;
};
