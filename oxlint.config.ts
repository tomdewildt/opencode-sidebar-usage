import cloudflare from "@cloudflare/oxlint-config";
import { defineConfig } from "oxlint";

export default defineConfig({
  extends: [cloudflare],
  env: cloudflare.env,
  ignorePatterns: [...cloudflare.ignorePatterns, "dist/**"],
  overrides: [
    { files: ["**/*.tsx"], rules: { "react/no-unknown-property": "off" } },
    { files: ["test/**"], rules: { "quality/no-chained-type-assertions": "off" } },
    { files: ["test/**"], rules: { "typescript/no-unsafe-type-assertion": "off" } },
  ],
});
