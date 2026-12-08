import { Plugin } from "@opencode/plugin";

import { findCredential } from "./integration.ts";
import type { OpencodeSidebarUsageOptions } from "./options.ts";
import { parseOptions } from "./options.ts";
import { OpencodeSidebarUsageService } from "./service.ts";
import { PLUGIN_ID } from "./tui/rpc.ts";
import { readStoredSnapshot, registerSnapshot } from "./tui/snapshot.ts";
import type { OpencodeStorageApi } from "./types.ts";
import type { UsageRequest } from "./usage/provider.ts";
import { DEFAULT_PROVIDERS } from "./usage/registry.ts";
import { UsageTracker } from "./usage/tracker.ts";

const REQUEST_INTERVAL_MS = 30_000;
const REQUEST_TIMEOUT_MS = 5000;
const SHARED_SERVICE_KEY = Symbol.for(PLUGIN_ID);

export default Plugin.define({
  id: PLUGIN_ID,
  async setup(ctx) {
    const options = parseOptions(ctx.options);
    const service = await startSharedService(options, ctx.storage);

    const snapshotRegistration = await registerSnapshot(options.enabled, ctx.rpc, ctx.storage, service);
    if (!options.enabled) {
      return () => snapshotRegistration.dispose();
    }

    const sendUsageRequests = (): void =>
      void service
        .sendUsageRequests(Date.now(), (provider) => findCredential(provider, ctx.integration))
        .catch(() => undefined);
    sendUsageRequests();
    const timer = setInterval(sendUsageRequests, REQUEST_INTERVAL_MS);

    return async () => {
      clearInterval(timer);
      await snapshotRegistration.dispose();
    };
  },
});

// OpenCode loads a server plugin once per project location. The service lives on globalThis so all copies (and hot
// reloads) share one request schedule.
async function startSharedService(
  options: OpencodeSidebarUsageOptions,
  storage: OpencodeStorageApi,
): Promise<OpencodeSidebarUsageService> {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion
  const shared = globalThis as { [SHARED_SERVICE_KEY]?: OpencodeSidebarUsageService };
  const existing = shared[SHARED_SERVICE_KEY];
  if (existing) {
    return existing;
  }

  const providers = DEFAULT_PROVIDERS.filter((provider) => !options.providers[provider.providerID]?.disabled);
  const service = new OpencodeSidebarUsageService(providers, new UsageTracker(), sendRequest);
  shared[SHARED_SERVICE_KEY] = service;
  service.recordReports((await readStoredSnapshot(storage)).reports);
  return service;
}

function sendRequest(request: UsageRequest): Promise<Response> {
  return fetch(request.url, { headers: request.headers, signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
}
