import type { OpencodeSidebarUsageService } from "../service.ts";
import type { OpencodeRpcApi, OpencodeStorageApi } from "../types.ts";
import { EMPTY_TUI_SNAPSHOT, isTuiSnapshot, TuiRpc } from "./rpc.ts";
import type { TuiSnapshot } from "./rpc.ts";

const SNAPSHOT_STORAGE_KEY = "snapshot";

export async function readStoredSnapshot(storage: OpencodeStorageApi): Promise<TuiSnapshot> {
  const stored = await storage.get(SNAPSHOT_STORAGE_KEY).catch(() => undefined);
  if (!isTuiSnapshot(stored)) {
    return EMPTY_TUI_SNAPSHOT;
  }
  return stored;
}

// A disabled plugin answers with an empty snapshot, so the sidebar shows nothing. The last snapshot is stored so a
// restarted tui shows usage before the providers have answered again.
export async function registerSnapshot(
  isEnabled: boolean,
  api: OpencodeRpcApi,
  storage: OpencodeStorageApi,
  service: OpencodeSidebarUsageService,
): Promise<{ dispose: () => Promise<void> }> {
  const registration = await api.register(TuiRpc, {
    snapshot: async () => (isEnabled ? buildSnapshot(service) : EMPTY_TUI_SNAPSHOT),
  });
  if (!isEnabled) {
    return registration;
  }

  const sendUpdate = (): void => {
    const snapshot = buildSnapshot(service);
    void storage.set(SNAPSHOT_STORAGE_KEY, snapshot).catch(() => undefined);
    void registration.events.emit("updated", snapshot).catch(() => undefined);
  };
  service.addReportsListener(sendUpdate);

  return {
    dispose: async () => {
      service.removeReportsListener(sendUpdate);
      await registration.dispose();
    },
  };
}

function buildSnapshot(service: OpencodeSidebarUsageService): TuiSnapshot {
  return { reports: service.getReports() };
}
