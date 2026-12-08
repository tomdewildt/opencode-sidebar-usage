import { describe, expect, it } from "bun:test";

import { findCredential } from "../src/integration.ts";
import {
  buildFakeCredentialConnection,
  buildFakeOAuthCredential,
  FAKE_ENV_CONNECTION,
  FAKE_KEY_CREDENTIAL,
  FakeOpencodeIntegrationApi,
} from "./fixtures/integration-api.ts";
import { FakeUsageProvider } from "./fixtures/provider.ts";

const CREDENTIAL_CONNECTION = buildFakeCredentialConnection("fake");

describe("findCredential", () => {
  it("returns the oauth credential of the first integration that has one", async () => {
    // Arrange
    const provider = new FakeUsageProvider("openai", "OpenAI", ["openai", "codex", "chatgpt"]);
    const integration = new FakeOpencodeIntegrationApi();
    integration.recordCredential("codex", buildFakeOAuthCredential("codex-token"));
    integration.recordCredential("chatgpt", buildFakeOAuthCredential("chatgpt-token"));

    // Act
    const credential = await findCredential(provider, integration.getApi());

    // Assert
    expect(credential?.access).toBe("codex-token");
    expect(integration.activeRequests).toEqual(["openai", "codex"]);
  });

  it.each([
    ["its connection comes from the environment", FAKE_ENV_CONNECTION, undefined],
    ["its credential is a key", CREDENTIAL_CONNECTION, FAKE_KEY_CREDENTIAL],
    ["its credential can't be resolved", CREDENTIAL_CONNECTION, undefined],
  ] as const)("finds nothing when %s", async (_case, connection, value) => {
    // Arrange
    const integration = new FakeOpencodeIntegrationApi();
    integration.connectionsByIntegrationID.set("fake", connection);
    integration.credentialsByConnection.set(connection, value);

    // Act
    const credential = await findCredential(new FakeUsageProvider("fake", "Fake"), integration.getApi());

    // Assert
    expect(credential).toBeUndefined();
  });

  it("finds nothing when looking up the connection fails", async () => {
    // Arrange
    const integration = new FakeOpencodeIntegrationApi();
    integration.recordCredential("fake", buildFakeOAuthCredential("token"));
    integration.nextError = new Error("offline");

    // Act
    const credential = await findCredential(new FakeUsageProvider("fake", "Fake"), integration.getApi());

    // Assert
    expect(credential).toBeUndefined();
  });
});
