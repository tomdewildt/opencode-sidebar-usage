import type { OpencodeIntegrationApi } from "../../src/types.ts";

type ConnectionInfo = NonNullable<Awaited<ReturnType<OpencodeIntegrationApi["connection"]["active"]>>>;
type CredentialValue = NonNullable<Awaited<ReturnType<OpencodeIntegrationApi["connection"]["resolve"]>>>;

export const FAKE_ENV_CONNECTION: ConnectionInfo = { type: "env", name: "FAKE_API_KEY" };
export const FAKE_KEY_CREDENTIAL = { type: "key", key: "fake-key" } as CredentialValue;

export class FakeOpencodeIntegrationApi {
  readonly activeRequests: Array<string> = [];
  readonly connectionsByIntegrationID = new Map<string, ConnectionInfo>();
  readonly credentialsByConnection = new Map<ConnectionInfo, CredentialValue | undefined>();
  // An error makes every connection lookup fail.
  nextError: Error | undefined;

  readonly connection = {
    active: async (integrationID: string): Promise<ConnectionInfo | undefined> => {
      this.activeRequests.push(integrationID);
      if (this.nextError) {
        throw this.nextError;
      }
      return this.connectionsByIntegrationID.get(integrationID);
    },
    resolve: async (connection: ConnectionInfo): Promise<CredentialValue | undefined> =>
      this.credentialsByConnection.get(connection),
  };

  getApi(): OpencodeIntegrationApi {
    return this as unknown as OpencodeIntegrationApi;
  }

  recordCredential(integrationID: string, value: CredentialValue | undefined): void {
    const connection = buildFakeCredentialConnection(integrationID);
    this.connectionsByIntegrationID.set(integrationID, connection);
    this.credentialsByConnection.set(connection, value);
  }
}

export function buildFakeCredentialConnection(label: string): ConnectionInfo {
  return { type: "credential", id: `cred-${label}`, label, method: "oauth" };
}

export function buildFakeOAuthCredential(access: string): CredentialValue {
  return { type: "oauth", methodID: "fake", access, refresh: "", expires: 0 } as CredentialValue;
}
