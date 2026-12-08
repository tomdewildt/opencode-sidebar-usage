import type { UsageProvider, UsageRequest, UsageRequestSender } from "../../src/usage/provider.ts";
import type { UsageCredential, UsageWindow } from "../../src/usage/types.ts";

export const FAKE_CREDENTIAL: UsageCredential = { access: "access-token", refresh: "refresh-token" };

export class FakeUsageProvider implements UsageProvider {
  readonly providerID: string;
  readonly name: string;
  readonly integrationIDs: ReadonlyArray<string>;
  // undefined makes the next answer one with an unexpected shape.
  nextWindows: Array<UsageWindow> | undefined = [{ label: "5h", usedPercent: 27 }];
  // An error makes parsing the next answer throw.
  nextError: Error | undefined;
  readonly parseRequests: Array<{ body: unknown; now: number }> = [];

  constructor(providerID: string, name: string, integrationIDs: ReadonlyArray<string> = [providerID]) {
    this.providerID = providerID;
    this.name = name;
    this.integrationIDs = integrationIDs;
  }

  buildRequest(credential: UsageCredential): UsageRequest {
    return {
      url: `https://${this.providerID}.example/usage`,
      headers: new Headers({ Authorization: credential.access }),
    };
  }

  parseUsage(body: unknown, now: number): Array<UsageWindow> | undefined {
    this.parseRequests.push({ body, now });
    if (this.nextError) {
      throw this.nextError;
    }
    return this.nextWindows;
  }
}

export class FakeUsageRequestSender {
  // undefined makes the next request fail like a network error.
  nextResponse: Response | undefined = Response.json({ used: 1 });
  readonly sendRequests: Array<UsageRequest> = [];

  // Every request gets a fresh copy, because a response body can only be read once.
  readonly send: UsageRequestSender = async (request) => {
    this.sendRequests.push(request);
    if (!this.nextResponse) {
      throw new TypeError("fetch failed");
    }
    return this.nextResponse.clone();
  };
}
