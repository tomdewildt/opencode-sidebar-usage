import type { OpencodeIntegrationApi } from "./types.ts";
import type { UsageProvider } from "./usage/provider.ts";
import type { UsageCredential } from "./usage/types.ts";

export async function findCredential(
  provider: UsageProvider,
  api: OpencodeIntegrationApi,
): Promise<UsageCredential | undefined> {
  for (const integrationID of provider.integrationIDs) {
    const connection = await api.connection.active(integrationID).catch(() => undefined);
    if (connection?.type !== "credential") {
      continue;
    }

    const value = await api.connection.resolve(connection).catch(() => undefined);
    if (value?.type === "oauth") {
      return value;
    }
  }
  return undefined;
}
