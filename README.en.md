# Everyone Claude Code

> **Unofficial community build** -- Based on the publicly exposed Claude Code `src/` snapshot from the open-source community. This repository completes the build infrastructure to enable local compilation and adds `/my-api`, a multi-provider API integration layer supporting 30+ model providers. The goal is to lower the barrier to entry so developers can study the Agent architecture and internals using their own API keys.

---

## Overview

Claude Code is Anthropic's CLI Agent tool for interacting with Claude from the terminal to perform software engineering tasks — file editing, command execution, codebase search, multi-agent coordination, and more.

This repository is based on the community-exposed TypeScript source and extends it in three ways:

1. **Local build** -- Adds build scripts, dependency stubs, and TypeScript config so the project compiles with a single `bun build`
2. **Multi-provider API** -- Introduces the `/my-api` command and a full provider registry / runtime system supporting 30+ model providers
3. **Research & learning** -- Provides a runnable codebase for studying how a modern Agent system is designed and implemented

---

## Getting Started

### Requirements

- [Bun](https://bun.sh) >= 1.1
- Node.js >= 18 (for some toolchain scripts)
- Git

### Installation & Build

```bash
# Clone the repository
git clone <repo-url>
cd everyone-claude-code

# Install dependencies
npm install

# Build (Bun bundler)
npm run build

# Start
npm start

# Check version
npm run start:version
```

### Build Commands

| Command | Description |
|---|---|
| `npm run build` | Bundle with Bun into `dist-bun/` |
| `npm run build:tsc` | Compile with TypeScript compiler (alternative) |
| `npm run clean` | Remove build artifacts |
| `npm start` | Launch the CLI |
| `npm run start:version` | Print version |

---

## `/my-api` -- Multi-Provider API Integration

The core extension of this repository. The `/my-api` command lets you plug your own model provider API into Claude Code's Agent framework without needing an official Anthropic API key.

### Supported Providers

| Provider | Default Model |
|---|---|
| Anthropic | claude-sonnet-4-6 |
| OpenAI | gpt-5.4 |
| Azure OpenAI | gpt-5.4 |
| Google Generative AI | gemini-3.1-pro-preview |
| Amazon Bedrock | -- |
| xAI | grok-4 |
| Mistral | mistral-large-latest |
| Together | zai-org/GLM-4.7 |
| NVIDIA | nvidia/llama-3.1-nemotron-70b-instruct |
| Groq | llama-3.3-70b-versatile |
| OpenRouter | auto |
| Hugging Face | deepseek-ai/DeepSeek-R1 |
| GitHub Copilot | claude-sonnet-4.6 |
| Volcengine | volcengine-plan/ark-code-latest |
| BytePlus | byteplus-plan/ark-code-latest |
| Model Studio (Alibaba Cloud) | qwen3.5-plus |
| DeepSeek | deepseek-chat |
| Moonshot | kimi-k2.5 |
| Kimi | kimi-code |
| Kimi Coding | kimi-code |
| Z.AI / GLM | glm-4.5 |
| Qianfan (Baidu) | deepseek-v3.2 |
| MiniMax | MiniMax-M2.7 |
| Xiaomi | mimo-v2-flash |
| Ollama | -- |
| vLLM | -- |
| SGLang | -- |
| LiteLLM | -- |
| Custom | -- |

### Usage

**Interactive wizard (recommended)**

Type `/my-api` in the Claude Code input box to launch the guided setup:

```
/my-api
```

The wizard walks you through selecting a provider, entering a Base URL if needed, choosing or typing a model ID, and setting your API key. You're ready to go once you confirm.

**Subcommands**

```bash
/my-api status                  # Show current configuration
/my-api enable                  # Enable my-api
/my-api disable                 # Disable my-api
/my-api preset <provider>       # Select a provider preset
/my-api model <model-id>        # Set model
/my-api base-url <url>          # Set Base URL
/my-api api-key <key>           # Set API key
/my-api api-key-env <env-name>  # Load API key from environment variable
/my-api models                  # List suggested models for current provider
/my-api list-presets            # List all available provider presets
/my-api clear                   # Clear configuration
```

### Quick Start Example

Using Volcengine or Alibaba Cloud Model Studio as an example -- type `/my-api` to open the interactive wizard, then:

1. Select your provider (e.g. `volcengine` or `modelstudio`)
2. Choose or manually enter a model ID (e.g. `volcengine-plan/ark-code-latest` or `qwen3.5-plus`)
3. Enter your API key and confirm

No further configuration is required.

---

## Directory Structure

```text
everyone-claude-code/
├── package.json                # Project config and build scripts
├── tsconfig.json               # TypeScript config
├── CLAUDE.md                   # Claude Code context file
├── scripts/                    # Build helper scripts
│   └── patch-cli-macro.mjs     #   Post-build macro patching
├── stubs/                      # Native/internal dependency stubs
│   ├── @ant/                   #   Internal package stubs
│   ├── @anthropic-ai/          #   Anthropic internal package stubs
│   ├── color-diff-napi/        #   Native addon stub
│   └── modifiers-napi/         #   Native addon stub
│
└── src/                        # Source root
    ├── main.tsx                # CLI entry (Commander.js)
    ├── query.ts                # Main query loop (LLM interaction core)
    ├── QueryEngine.ts          # Query engine orchestration
    ├── Tool.ts                 # Tool type definitions
    ├── tools.ts                # Tool registry
    ├── commands.ts             # Command registry
    ├── context.ts              # System/user context collection
    ├── cost-tracker.ts         # Token cost tracking
    │
    ├── commands/               # Slash command implementations (~50+)
    │   ├── my-api/             #   [Added] /my-api command & setup wizard
    │   ├── agents-platform/    #   Agent platform commands
    │   ├── assistant/          #   Assistant commands
    │   ├── commit/             #   Git commit
    │   ├── review/             #   Code review
    │   ├── compact/            #   Context compaction
    │   ├── mcp/                #   MCP server management
    │   └── ...                 #   Other commands
    │
    ├── tools/                  # Agent tool implementations (~40+)
    │   ├── AgentTool/          #   Sub-agent spawning
    │   ├── BashTool/           #   Shell command execution
    │   ├── FileReadTool/       #   File reading
    │   ├── FileEditTool/       #   File editing
    │   ├── GlobTool/           #   File pattern matching
    │   ├── GrepTool/           #   ripgrep content search
    │   ├── REPLTool/           #   REPL batch operations
    │   ├── MCPTool/            #   MCP tool invocation
    │   ├── SkillTool/          #   Skill execution
    │   ├── WorkflowTool/       #   Workflow tool
    │   └── ...                 #   Other tools
    │
    ├── services/               # External service integrations
    │   ├── api/                #   Anthropic API client
    │   │   ├── claude.ts       #     Core request logic (modified: my-api integration)
    │   │   └── client.ts       #     Client factory (modified: custom baseURL support)
    │   ├── my-api/             #   [Added] Multi-provider API layer
    │   │   ├── registry.ts     #     Provider registry (30+ presets)
    │   │   ├── runtime.ts      #     Runtime config resolution
    │   │   ├── types.ts        #     Type definitions
    │   │   ├── openaiCompatTransport.ts  # OpenAI-compatible transport
    │   │   ├── requestPayloadCompat.ts   # Request payload compatibility
    │   │   ├── responseAdapter.ts        # Response format adapter
    │   │   ├── response-format.ts        # Structured output config
    │   │   ├── compat.ts       #     Compatibility flag management
    │   │   ├── transformers/   #     Request/response transformers
    │   │   └── onboard/        #     Setup wizard helpers
    │   ├── mcp/                #   MCP server connection management
    │   ├── oauth/              #   OAuth 2.0 authentication
    │   ├── lsp/                #   Language Server Protocol
    │   ├── compact/            #   Context compaction
    │   ├── analytics/          #   Feature flags and analytics
    │   ├── contextCollapse/    #   Context collapsing
    │   └── ...                 #   Other services
    │
    ├── components/             # Ink terminal UI components (~140)
    ├── screens/                # Full-screen UIs (REPL, Doctor, Resume)
    ├── hooks/                  # React hooks and permission system
    ├── state/                  # State management
    ├── bridge/                 # IDE bridge (VS Code, JetBrains)
    ├── coordinator/            # Multi-agent coordinator
    ├── plugins/                # Plugin system
    ├── skills/                 # Skill system
    ├── entrypoints/            # Entry point initialization
    │   └── sdk/                #   SDK type definitions
    ├── types/                  # TypeScript types
    ├── utils/                  # Utility functions
    │   ├── model/              #   Model name resolution & display (modified)
    │   ├── messages.ts         #   Message normalization (modified)
    │   └── settings/           #   Settings types (modified: added myApi schema)
    ├── constants/              #   Constants
    │   └── prompts.ts          #   System prompts (modified: my-api model description)
    ├── keybindings/            # Keybinding config
    ├── vim/                    # Vim mode
    ├── voice/                  # Voice input
    ├── remote/                 # Remote sessions
    ├── server/                 # Server mode
    ├── memdir/                 # Persistent memory directory
    ├── tasks/                  # Task management
    ├── migrations/             # Config migrations
    ├── schemas/                # Config schemas (Zod)
    ├── ink/                    # Ink renderer wrapper
    └── query/                  # Query pipeline
```

---

## Changes from the Original Source

The following summarizes the main modifications made on top of the original `src/` snapshot.

**Added `/my-api` multi-provider integration**: A new `src/services/my-api/` service layer (provider registry, runtime config resolution, OpenAI-compatible transport, request/response adapters, compatibility flag management) and `src/commands/my-api/` command layer (interactive setup wizard, subcommand handling), registered in `src/commands.ts`.

**Core request pipeline integration**: Modified `src/services/api/claude.ts` and `src/services/api/client.ts` to inject my-api runtime config into the query loop, supporting an OpenAI-compatible transport branch and custom `baseURL` / `apiKey` routing. Modified `src/query.ts` to dynamically substitute the model based on my-api config.

**System prompt and display adaptation**: Modified `src/constants/prompts.ts` to replace model descriptions with the actual provider and model name when my-api is active. Modified `src/utils/model/model.ts` to prefer the my-api model name in the TUI. Modified `src/utils/messages.ts` to handle third-party tool-call argument encoding differences and `thinking` block compatibility.

**Settings schema extension**: Added a `myApi` configuration field to the `SettingsSchema` in `src/utils/settings/types.ts`, covering `providerId`, `apiFamily`, `model`, `baseUrl`, `apiKey`, `apiKeyEnv`, `response`, `compat`, and more.

**Build infrastructure**: Added `package.json`, `tsconfig.json`, `scripts/`, and `stubs/` (empty implementations for native/internal packages) to resolve missing dependencies and macro patching at build time. Adapted `src/tools/REPLTool/` to disable the REPL mode that depends on internal build-time environment variables, eliminating circular dependency issues.

---

## Tech Stack

| Category | Technology |
|---|---|
| Runtime | [Bun](https://bun.sh) |
| Language | TypeScript (ES2022) |
| Terminal UI | [React](https://react.dev) + [Ink](https://github.com/vadimdemedes/ink) |
| CLI Parsing | [Commander.js](https://github.com/tj/commander.js) |
| Schema Validation | [Zod v4](https://zod.dev) |
| Code Search | [ripgrep](https://github.com/BurntSushi/ripgrep) |
| Protocols | [MCP SDK](https://modelcontextprotocol.io), LSP |
| API | [Anthropic SDK](https://docs.anthropic.com), OpenAI-compatible protocol |
| Telemetry | OpenTelemetry + gRPC |
| Auth | OAuth 2.0, JWT |

---

## License & Disclaimer

**The original source code is the property of Anthropic.**

This repository is intended for technical research and learning only. Commercial use is prohibited.

If you believe this repository infringes on any rights, please contact us for removal.
