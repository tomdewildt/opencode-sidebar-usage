import { isJsonObject } from "./utils.ts";

export interface OpencodeSidebarUsageProviderOverride {
  disabled?: boolean;
}

export interface OpencodeSidebarUsageOptions {
  enabled: boolean;
  providers: Record<string, OpencodeSidebarUsageProviderOverride>;
}

export function parseOptions(raw: unknown): OpencodeSidebarUsageOptions {
  const options = isJsonObject(raw) ? raw : {};

  return {
    enabled: options.enabled !== false,
    providers: parseProviderOverrides(options.providers),
  };
}

function parseProviderOverrides(value: unknown): Record<string, OpencodeSidebarUsageProviderOverride> {
  const overrides = new Map<string, OpencodeSidebarUsageProviderOverride>();
  for (const [providerID, entry] of Object.entries(isJsonObject(value) ? value : {})) {
    if (isJsonObject(entry)) {
      overrides.set(providerID, { disabled: entry.disabled === true });
    }
  }
  return Object.fromEntries(overrides);
}
