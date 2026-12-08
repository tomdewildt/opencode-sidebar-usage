import { OpencodeSidebarUsageService } from "../../src/service.ts";
import type { CredentialFinder } from "../../src/service.ts";
import { UsageTracker } from "../../src/usage/tracker.ts";
import type { UsageCredential } from "../../src/usage/types.ts";
import { FAKE_CREDENTIAL, FakeUsageProvider, FakeUsageRequestSender } from "./provider.ts";

export class FakeCredentialFinder {
  readonly credentialsByProviderID = new Map<string, UsageCredential>();
  // An error makes the next lookup fail.
  nextError: Error | undefined;

  readonly find: CredentialFinder = async (provider) => {
    if (this.nextError) {
      throw this.nextError;
    }
    return this.credentialsByProviderID.get(provider.providerID);
  };
}

export function buildFakeService(
  providers: ReadonlyArray<FakeUsageProvider> = [new FakeUsageProvider("anthropic", "Anthropic")],
) {
  const finder = new FakeCredentialFinder();
  for (const { providerID } of providers) {
    finder.credentialsByProviderID.set(providerID, FAKE_CREDENTIAL);
  }
  const sender = new FakeUsageRequestSender();
  const service = new OpencodeSidebarUsageService(providers, new UsageTracker(), sender.send);
  return { providers, finder, sender, service };
}
