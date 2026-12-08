import type { UsageProvider, UsageRequestSender } from "./usage/provider.ts";
import { sendUsageRequest } from "./usage/provider.ts";
import type { UsageTracker } from "./usage/tracker.ts";
import type { UsageCredential, UsageReport, UsageRequestResult } from "./usage/types.ts";

export type CredentialFinder = (provider: UsageProvider) => Promise<UsageCredential | undefined>;

export class OpencodeSidebarUsageService {
  readonly #providers: ReadonlyArray<UsageProvider>;
  readonly #tracker: UsageTracker;
  readonly #sender: UsageRequestSender;
  readonly #reportsListeners = new Set<() => void>();
  #pendingRequests: Promise<boolean> | undefined;

  constructor(providers: ReadonlyArray<UsageProvider>, tracker: UsageTracker, sender: UsageRequestSender) {
    this.#providers = providers;
    this.#tracker = tracker;
    this.#sender = sender;
  }

  getReports(): Array<UsageReport> {
    return this.#tracker
      .getReports()
      .values()
      .filter(({ windows, error }) => windows.length > 0 || error !== undefined)
      .toArray()
      .toSorted((a, b) => a.name.localeCompare(b.name));
  }

  recordReports(reports: ReadonlyArray<UsageReport>): void {
    const providerIDs = new Set(this.#providers.map(({ providerID }) => providerID));
    this.#tracker.recordReports(reports.filter(({ providerID }) => providerIDs.has(providerID)));
  }

  addReportsListener(listener: () => void): void {
    this.#reportsListeners.add(listener);
  }

  removeReportsListener(listener: () => void): void {
    this.#reportsListeners.delete(listener);
  }

  sendUsageRequests(now: number, finder: CredentialFinder): Promise<boolean> {
    // Every caller shares the requests in flight, so concurrent callers don't ask a provider twice.
    this.#pendingRequests ??= Promise.all(
      this.#providers.map((provider) => this.#sendUsageRequest(provider, now, finder)),
    )
      .then((changes) => {
        const hasChanges = changes.includes(true);
        if (hasChanges) {
          this.#sendReportsUpdate();
        }
        return hasChanges;
      })
      .finally(() => {
        this.#pendingRequests = undefined;
      });

    return this.#pendingRequests;
  }

  #sendReportsUpdate(): void {
    this.#reportsListeners.forEach((listener) => listener());
  }

  async #sendUsageRequest(provider: UsageProvider, now: number, finder: CredentialFinder): Promise<boolean> {
    if (!this.#tracker.isDue(provider.providerID, now)) {
      return false;
    }

    const credential = await finder(provider).catch(() => undefined);
    if (!credential) {
      return this.#tracker.deleteReport(provider.providerID);
    }

    const result = await sendUsageRequest(provider, credential, now, this.#sender).catch((): UsageRequestResult => ({
      status: "unavailable",
    }));
    this.#tracker.recordResult(provider, result, now);
    return true;
  }
}
