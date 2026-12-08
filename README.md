# OpenCode Sidebar Usage

[![Version](https://img.shields.io/npm/v/@tomdewildt/opencode-sidebar-usage?label=version)](https://www.npmjs.com/package/@tomdewildt/opencode-sidebar-usage)
[![Build](https://img.shields.io/github/actions/workflow/status/tomdewildt/opencode-sidebar-usage/ci.yml?branch=master)](https://github.com/tomdewildt/opencode-sidebar-usage/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/actions/workflow/status/tomdewildt/opencode-sidebar-usage/cd.yml?label=release)](https://github.com/tomdewildt/opencode-sidebar-usage/actions/workflows/cd.yml)
[![License](https://img.shields.io/github/license/tomdewildt/opencode-sidebar-usage)](https://github.com/tomdewildt/opencode-sidebar-usage/blob/master/LICENSE)

Plugin for [OpenCode](https://opencode.ai/) v2 that shows the 5 hour, weekly and monthly usage limits of your [Claude](https://claude.ai/), [ChatGPT](https://chatgpt.com/) and [GitHub Copilot](https://github.com/features/copilot) subscriptions in the sidebar.

# How To Run

Prerequisites:

- mise version `2025.1.0` or later
- bun version `1.4.0` or later
- opencode version `2.0.0` or later

### Development

1. Run `mise run init` to initialize the environment.
2. Run `mise run test` to run the tests.
3. Run `mise run build` to bundle the plugin into `dist/`.

# How To Use

Add the plugin to `~/.config/opencode/opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": ["@tomdewildt/opencode-sidebar-usage"]
}
```

### Configuration

Options go in the plugin entry.

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugins": [
    {
      "package": "@tomdewildt/opencode-sidebar-usage",
      "options": {
        "providers": {
          "copilot": { "disabled": true }
        }
      }
    }
  ]
}
```

| Option                         | Default | Description                                                           |
| ------------------------------ | ------- | --------------------------------------------------------------------- |
| `enabled`                      | `true`  | Set to `false` to turn the plugin off and hide the sidebar section    |
| `providers.anthropic.disabled` | `false` | Stop asking Anthropic for its usage and hide it from the sidebar      |
| `providers.copilot.disabled`   | `false` | Stop asking GitHub Copilot for its usage and hide it from the sidebar |
| `providers.openai.disabled`    | `false` | Stop asking OpenAI for its usage and hide it from the sidebar         |

# References

[Bun Docs](https://bun.sh/docs)

[OpenCode Docs](https://opencode.ai/docs/)

[OpenCode Plugins Docs](https://opencode.ai/docs/plugins/)

[OpenTUI Docs](https://github.com/sst/opentui)

[Oxc Docs](https://oxc.rs/docs/guide/introduction.html)

[SolidJS Docs](https://docs.solidjs.com/)
