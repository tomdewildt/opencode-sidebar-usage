import type { UsageProvider } from "./provider.ts";
import { anthropic } from "./providers/anthropic.ts";
import { copilot } from "./providers/copilot.ts";
import { openai } from "./providers/openai.ts";

export const DEFAULT_PROVIDERS: ReadonlyArray<UsageProvider> = [anthropic, copilot, openai];
