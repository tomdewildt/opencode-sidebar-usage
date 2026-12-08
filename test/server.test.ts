import { afterEach, describe, expect, it } from "bun:test";

import { disposeSharedService, registerFakeServer } from "./fixtures/server.ts";

describe("server", () => {
  afterEach(() => {
    disposeSharedService();
  });

  it("asks for no credentials and answers without reports when the plugin is disabled", async () => {
    // Arrange
    const server = await registerFakeServer({ enabled: false });

    // Act
    const snapshot = await server.rpc.sendSnapshotRequest();
    await server.dispose();

    // Assert
    expect(server.integration.activeRequests).toEqual([]);
    expect(snapshot).toEqual({ reports: [] });
  });

  it("asks for credentials only for the providers the options leave enabled", async () => {
    // Act
    const server = await registerFakeServer({ providers: { copilot: { disabled: true } } });
    await server.dispose();

    // Assert
    expect(server.integration.activeRequests).toContain("anthropic");
    expect(server.integration.activeRequests).not.toContain("github-copilot");
  });
});
