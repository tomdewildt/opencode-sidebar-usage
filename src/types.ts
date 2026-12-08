// The plugin package does not export these types, so they are derived from the plugin context.
import type { Plugin as ServerPlugin } from "@opencode/plugin";
import type { Plugin as TuiPlugin } from "@opencode/plugin/tui";

export type OpencodeIntegrationApi = ServerPlugin.Context["integration"];

export type OpencodeRpcApi = ServerPlugin.Context["rpc"];

export type OpencodeStorageApi = ServerPlugin.Context["storage"];

export type OpencodeTheme = TuiPlugin.Context["theme"];
