import { describe, expect, it } from "bun:test";

import { REFRESH_INTERVAL_MS } from "../src/usage/tracker.ts";
import { FakeUsageProvider } from "./fixtures/provider.ts";
import { buildFakeService } from "./fixtures/service.ts";

const NOW = 1_000_000;

describe("OpencodeSidebarUsageService", () => {
  it("reports every provider sorted by name after the requests", async () => {
    // Arrange
    const { finder, service } = buildFakeService([
      new FakeUsageProvider("first", "Zulu"),
      new FakeUsageProvider("second", "Alpha"),
    ]);

    // Act
    const hasChanges = await service.sendUsageRequests(NOW, finder.find);

    // Assert
    expect(hasChanges).toBe(true);
    expect(service.getReports().map(({ name }) => name)).toEqual(["Alpha", "Zulu"]);
  });

  it("asks a provider again only once its refresh interval has passed", async () => {
    // Arrange
    const { providers, finder, service } = buildFakeService();
    await service.sendUsageRequests(NOW, finder.find);

    // Act
    const hasEarlyChanges = await service.sendUsageRequests(NOW + REFRESH_INTERVAL_MS - 1, finder.find);
    await service.sendUsageRequests(NOW + REFRESH_INTERVAL_MS, finder.find);

    // Assert
    expect(hasEarlyChanges).toBe(false);
    expect(providers[0]?.parseRequests.map(({ now }) => now)).toEqual([NOW, NOW + REFRESH_INTERVAL_MS]);
  });

  it("shares the requests in flight between concurrent callers", async () => {
    // Arrange
    const { providers, finder, service } = buildFakeService();

    // Act
    const first = service.sendUsageRequests(NOW, finder.find);
    const second = service.sendUsageRequests(NOW, finder.find);
    await Promise.all([first, second]);

    // Assert
    expect(second).toBe(first);
    expect(providers[0]?.parseRequests).toHaveLength(1);
  });

  it("drops a provider once its credential is gone", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    await service.sendUsageRequests(NOW, finder.find);
    finder.credentialsByProviderID.clear();

    // Act
    const hasChanges = await service.sendUsageRequests(NOW + REFRESH_INTERVAL_MS, finder.find);

    // Assert
    expect(hasChanges).toBe(true);
    expect(service.getReports()).toEqual([]);
  });

  it("drops a provider when finding its credential fails", async () => {
    // Arrange
    const { finder, service } = buildFakeService();
    await service.sendUsageRequests(NOW, finder.find);
    finder.nextError = new Error("offline");

    // Act
    const hasChanges = await service.sendUsageRequests(NOW + REFRESH_INTERVAL_MS, finder.find);

    // Assert
    expect(hasChanges).toBe(true);
    expect(service.getReports()).toEqual([]);
  });

  it("hides a provider that has never answered with windows or an error", async () => {
    // Arrange
    const { providers, finder, service } = buildFakeService();
    for (const provider of providers) {
      provider.nextWindows = [];
    }

    // Act
    await service.sendUsageRequests(NOW, finder.find);

    // Assert
    expect(service.getReports()).toEqual([]);
  });

  it("hides restored reports of providers it doesn't ask", () => {
    // Arrange
    const { service } = buildFakeService();
    const windows = [{ label: "5h", usedPercent: 1 }];

    // Act
    service.recordReports([
      { providerID: "anthropic", name: "Anthropic", windows },
      { providerID: "copilot", name: "GitHub Copilot", windows },
    ]);

    // Assert
    expect(service.getReports().map(({ providerID }) => providerID)).toEqual(["anthropic"]);
  });

  it("tells its listeners once per change, and not when nothing changed", async () => {
    // Arrange
    const { finder, service } = buildFakeService([
      new FakeUsageProvider("anthropic", "Anthropic"),
      new FakeUsageProvider("openai", "OpenAI"),
    ]);
    let notifications = 0;
    service.addReportsListener(() => notifications++);

    // Act
    await service.sendUsageRequests(NOW, finder.find);
    await service.sendUsageRequests(NOW + 1, finder.find);

    // Assert
    expect(notifications).toBe(1);
  });

  it("is unavailable when a provider throws", async () => {
    // Arrange
    const { providers, finder, service } = buildFakeService();
    for (const provider of providers) {
      provider.nextError = new Error("boom");
    }

    // Act
    await service.sendUsageRequests(NOW, finder.find);

    // Assert
    expect(service.getReports()[0]?.error).toBe("unavailable");
  });
});
