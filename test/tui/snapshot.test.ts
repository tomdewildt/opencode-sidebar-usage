import { describe, expect, it } from "bun:test";

import { readStoredSnapshot, registerSnapshot } from "../../src/tui/snapshot.ts";
import { FakeOpencodeRpcApi } from "../fixtures/rpc-api.ts";
import { buildFakeService } from "../fixtures/service.ts";
import { FakeOpencodeStorageApi } from "../fixtures/storage-api.ts";

const NOW = 1_000_000;
const REPORT = {
  providerID: "anthropic",
  name: "Anthropic",
  windows: [{ label: "5h", usedPercent: 27 }],
  fetchedAt: NOW,
};

describe("registerSnapshot", () => {
  it("answers with the reports when the plugin is enabled", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    const rpc = new FakeOpencodeRpcApi();
    await registerSnapshot(true, rpc.getApi(), new FakeOpencodeStorageApi().getApi(), service);
    await service.sendUsageRequests(NOW, finder.find);

    // Act
    const snapshot = await rpc.sendSnapshotRequest();

    // Assert
    expect(snapshot).toEqual({ reports: [REPORT] });
  });

  it("answers without reports when the plugin is disabled", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    await service.sendUsageRequests(NOW, finder.find);
    const rpc = new FakeOpencodeRpcApi();
    await registerSnapshot(false, rpc.getApi(), new FakeOpencodeStorageApi().getApi(), service);

    // Act
    const snapshot = await rpc.sendSnapshotRequest();

    // Assert
    expect(snapshot).toEqual({ reports: [] });
  });

  it("sends and stores an updated snapshot when the reports change", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    const rpc = new FakeOpencodeRpcApi();
    const storage = new FakeOpencodeStorageApi();
    await registerSnapshot(true, rpc.getApi(), storage.getApi(), service);

    // Act
    await service.sendUsageRequests(NOW, finder.find);

    // Assert
    expect(rpc.emitRequests).toEqual([{ reports: [REPORT] }]);
    expect(await readStoredSnapshot(storage.getApi())).toEqual({ reports: [REPORT] });
  });

  it("stops sending updates once disposed", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    const rpc = new FakeOpencodeRpcApi();
    const registration = await registerSnapshot(true, rpc.getApi(), new FakeOpencodeStorageApi().getApi(), service);

    // Act
    await registration.dispose();
    await service.sendUsageRequests(NOW, finder.find);

    // Assert
    expect(rpc.emitRequests).toEqual([]);
  });
});

describe("readStoredSnapshot", () => {
  it("returns an empty snapshot when the stored one has an unexpected shape", async () => {
    // Arrange
    const storage = new FakeOpencodeStorageApi();
    storage.valuesByKey.set("snapshot", { reports: [{ id: "anthropic", name: "Anthropic", windows: [] }] });

    // Act
    const snapshot = await readStoredSnapshot(storage.getApi());

    // Assert
    expect(snapshot).toEqual({ reports: [] });
  });
});
