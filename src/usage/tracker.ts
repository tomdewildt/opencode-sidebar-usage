import type { UsageProvider } from "./provider.ts";
import type { UsageReport, UsageRequestFailure, UsageRequestResult } from "./types.ts";

export const MAX_RETRY_DELAY_MS = 30 * 60_000;
export const REFRESH_INTERVAL_MS = 5 * 60_000;

type UsageProviderState = {
  report: UsageReport;
  retryAt: number;
  failures: number;
};

export class UsageTracker {
  readonly #statesByProviderID = new Map<string, UsageProviderState>();

  getReports(): Array<UsageReport> {
    return this.#statesByProviderID
      .values()
      .map(({ report }) => report)
      .toArray();
  }

  isDue(providerID: string, now: number): boolean {
    const state = this.#statesByProviderID.get(providerID);
    return !state || state.retryAt <= now;
  }

  recordReports(reports: ReadonlyArray<UsageReport>): void {
    for (const report of reports) {
      this.#statesByProviderID.set(report.providerID, { report, retryAt: 0, failures: 0 });
    }
  }

  recordResult(provider: UsageProvider, result: UsageRequestResult, now: number): void {
    const { providerID, name } = provider;
    if (result.status === "ok") {
      this.#statesByProviderID.set(providerID, {
        report: { providerID, name, windows: result.windows, fetchedAt: now },
        retryAt: now + REFRESH_INTERVAL_MS,
        failures: 0,
      });
      return;
    }

    // A failed request keeps the last windows, so the sidebar can show how old they are.
    const state = this.#statesByProviderID.get(providerID);
    const report = state?.report ?? { providerID, name, windows: [] };
    const failures = (state?.failures ?? 0) + 1;
    this.#statesByProviderID.set(providerID, {
      report: { ...report, error: result.status === "sign_in" ? "sign_in" : "unavailable" },
      retryAt: now + getRetryDelay(result, failures),
      failures,
    });
  }

  deleteReport(providerID: string): boolean {
    return this.#statesByProviderID.delete(providerID);
  }
}

function getRetryDelay(failure: UsageRequestFailure, failures: number): number {
  if (failure.status !== "rate_limited") {
    return REFRESH_INTERVAL_MS;
  }

  const backoff = Math.min(MAX_RETRY_DELAY_MS, REFRESH_INTERVAL_MS * 2 ** (failures - 1));
  return Math.max(failure.retryAfterMs ?? 0, backoff);
}
