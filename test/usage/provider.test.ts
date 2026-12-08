import { describe, expect, it } from "bun:test";

import { sendUsageRequest } from "../../src/usage/provider.ts";
import { FAKE_CREDENTIAL, FakeUsageProvider, FakeUsageRequestSender } from "../fixtures/provider.ts";

const NOW = Date.parse("2026-10-11T20:00:00Z");

describe("sendUsageRequest", () => {
  it("sends the provider's request and answers with the windows it parses", async () => {
    // Arrange
    const provider = new FakeUsageProvider("anthropic", "Anthropic");
    const sender = new FakeUsageRequestSender();

    // Act
    const result = await sendUsageRequest(provider, FAKE_CREDENTIAL, NOW, sender.send);

    // Assert
    expect(sender.sendRequests[0]?.url).toBe("https://anthropic.example/usage");
    expect(provider.parseRequests).toEqual([{ body: { used: 1 }, now: NOW }]);
    expect(result).toEqual({ status: "ok", windows: [{ label: "5h", usedPercent: 27 }] });
  });

  it.each([401, 403] as const)("asks to sign in again when the answer is %d", async (status) => {
    // Arrange
    const sender = new FakeUsageRequestSender();
    sender.nextResponse = new Response(null, { status });

    // Act
    const result = await sendUsageRequest(
      new FakeUsageProvider("anthropic", "Anthropic"),
      FAKE_CREDENTIAL,
      NOW,
      sender.send,
    );

    // Assert
    expect(result).toEqual({ status: "sign_in" });
  });

  it.each([
    ["seconds", "90", 90_000],
    ["an http date", new Date(NOW + 60_000).toUTCString(), 60_000],
    ["something else", "soon", undefined],
  ] as const)("is rate limited when the answer is 429 with retry-after in %s", async (_case, retryAfter, expected) => {
    // Arrange
    const sender = new FakeUsageRequestSender();
    sender.nextResponse = new Response(null, { status: 429, headers: { "retry-after": retryAfter } });

    // Act
    const result = await sendUsageRequest(
      new FakeUsageProvider("anthropic", "Anthropic"),
      FAKE_CREDENTIAL,
      NOW,
      sender.send,
    );

    // Assert
    expect(result).toEqual({ status: "rate_limited", retryAfterMs: expected });
  });

  it.each([
    ["the request fails", undefined],
    ["the server errors", new Response(null, { status: 500 })],
  ] as const)("is unavailable when %s", async (_case, response) => {
    // Arrange
    const sender = new FakeUsageRequestSender();
    sender.nextResponse = response;

    // Act
    const result = await sendUsageRequest(
      new FakeUsageProvider("anthropic", "Anthropic"),
      FAKE_CREDENTIAL,
      NOW,
      sender.send,
    );

    // Assert
    expect(result).toEqual({ status: "unavailable" });
  });

  it("is unavailable when the provider can't parse the answer", async () => {
    // Arrange
    const provider = new FakeUsageProvider("anthropic", "Anthropic");
    provider.nextWindows = undefined;

    // Act
    const result = await sendUsageRequest(provider, FAKE_CREDENTIAL, NOW, new FakeUsageRequestSender().send);

    // Assert
    expect(result).toEqual({ status: "unavailable" });
  });

  it("hands the provider no body when the answer is not json", async () => {
    // Arrange
    const provider = new FakeUsageProvider("anthropic", "Anthropic");
    const sender = new FakeUsageRequestSender();
    sender.nextResponse = new Response("<html>");

    // Act
    await sendUsageRequest(provider, FAKE_CREDENTIAL, NOW, sender.send);

    // Assert
    expect(provider.parseRequests).toEqual([{ body: undefined, now: NOW }]);
  });
});
