import type { Plugin } from "@opencode/plugin";

import server from "../../src/server.ts";
import { PLUGIN_ID } from "../../src/tui/rpc.ts";
import { FakeOpencodeIntegrationApi } from "./integration-api.ts";
import { FakeOpencodeRpcApi } from "./rpc-api.ts";
import { FakeOpencodeStorageApi } from "./storage-api.ts";

// The fake integration has no credentials, so the server never sends a real request.
export async function registerFakeServer(options: Plugin.Context["options"]) {
  const integration = new FakeOpencodeIntegrationApi();
  const rpc = new FakeOpencodeRpcApi();
  const storage = new FakeOpencodeStorageApi();
  const context = {
    options,
    integration: integration.getApi(),
    rpc: rpc.getApi(),
    storage: storage.getApi(),
  } as unknown as Plugin.Context;

  const cleanup = await server.setup(context);
  return {
    integration,
    rpc,
    storage,
    dispose: async () => {
      await cleanup?.();
    },
  };
}

export function disposeSharedService(): void {
  Reflect.deleteProperty(globalThis, Symbol.for(PLUGIN_ID));
}
