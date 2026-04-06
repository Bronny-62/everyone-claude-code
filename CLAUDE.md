# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build Commands

```bash
# Build with Bun (primary build tool)
npm run build

# Build with TypeScript compiler (alternative)
npm run build:tsc

# Clean build artifacts
npm run clean

# Start the built CLI
npm start

# Check version
npm run start:version
```

## Development Workflow

This is a TypeScript codebase that compiles to run on Bun. The main entrypoint is `src/entrypoints/cli.tsx`.

### Key Architecture Concepts

**Feature Flags**: The codebase uses Bun's `bun:bundle` for compile-time feature flags and dead code elimination:

```typescript
import { feature } from 'bun:bundle'

// Code is stripped at build time if feature is disabled
const myFeature = feature('FEATURE_NAME')
  ? require('./feature.js').default
  : null
```

Notable flags: `PROACTIVE`, `KAIROS`, `BRIDGE_MODE`, `DAEMON`, `VOICE_MODE`, `AGENT_TRIGGERS`, `MONITOR_TOOL`, `COORDINATOR_MODE`, `FORK_SUBAGENT`

The build command in `package.json` sets `MACRO.VERSION` to embed version info at compile time.

**Conditional Imports**: Heavy modules are lazily loaded via dynamic `import()` or conditional `require()` to optimize startup time.

**Parallel Prefetch**: Startup optimizations include parallel prefetching of MDM settings, keychain reads, and API preconnect before heavy module evaluation.

## Core Architecture

### Query Loop (`src/query.ts`, `src/QueryEngine.ts`)

The main LLM interaction loop that:
- Streams responses from Anthropic API
- Handles tool-call loops
- Manages conversation context and compaction
- Tracks token usage and costs

**Key flow**: `query()` → `QueryEngine.query()` → stream response → handle tool calls → loop until completion. The query loop manages the conversation state machine and coordinates between the API, tools, and UI components.

### Tool System (`src/tools/`, `src/Tool.ts`)

Each tool is self-contained with:
- Input schema (Zod v4)
- Permission model
- Execution logic
- Progress reporting

Key tools: `AgentTool` (sub-agents), `BashTool`, `FileReadTool`, `FileEditTool`, `GlobTool`, `GrepTool`, `SkillTool`, `MCPTool`

### Command System (`src/commands/`)

Slash commands (`/command`) are user-facing and registered in `src/commands.ts`. Commands are conditionally loaded based on feature flags.

### State Management (`src/state/`)

React-based state with Ink for terminal UI. `AppState` is the central state container.

### Subagent System (`src/tools/AgentTool/`)

Supports spawning sub-agents with:
- Different tool permissions
- Isolated or shared context
- Fork subagents for prompt cache sharing
- Worktree isolation

## Code Patterns

**Lazy Loading Pattern**:
```typescript
const heavyModule = feature('FLAG')
  ? require('./heavy.js') as typeof import('./heavy.js')
  : null
```

**Tool Definition Pattern**:
```typescript
export const MyTool = {
  name: 'tool_name',
  description: 'What it does',
  inputSchema: {...}, // Zod schema
  isReadOnly: true,   // Permission hint
  async *call(input, context) { /* implementation */ }
}
```

**Permission Context**: Tools check permissions via `canUseTool` function. Permission modes include `default`, `auto`, `bypassPermissions`, `acceptEdits`, `bubble`.

## Testing

Test files use `.test.ts` suffix and are located alongside source files:

```bash
# Run tests with Bun
bun test

# Run specific test file
bun test src/services/my-api/runtime.test.ts

# Run tests matching a pattern
bun test --grep "pattern"
```

## TypeScript Configuration

- Target: ES2022
- Module: NodeNext
- JSX: react-jsx
- Strict mode: disabled (`strict: false`)
- Path mapping: `src/*` maps to `src/*`

## Key Directories

- `src/tools/` - Agent tools (~40 implementations)
- `src/commands/` - Slash commands (~50 implementations)
- `src/components/` - Ink UI components (~140)
- `src/services/` - External service integrations (API, MCP, LSP, analytics)
- `src/utils/` - Utility functions
- `src/types/` - TypeScript type definitions
- `src/state/` - State management
- `src/hooks/` - React hooks and permission system
- `src/bridge/` - IDE bridge communication
- `src/coordinator/` - Multi-agent coordinator
- `src/plugins/` - Plugin system
- `src/skills/` - Skill system
- `src/memdir/` - Persistent memory directory
- `stubs/` - Stub packages for native dependencies

## Important Files

- `src/main.tsx` - CLI entrypoint with Commander.js
- `src/query.ts` - Main LLM query loop
- `src/QueryEngine.ts` - Query engine orchestration
- `src/Tool.ts` - Tool type definitions
- `src/tools.ts` - Tool registry
- `src/commands.ts` - Command registry
- `src/context.ts` - System/user context collection

## MCP (Model Context Protocol)

MCP servers are managed in `src/services/mcp/`:
- `client.ts` - MCP client connection management
- `config.ts` - MCP configuration parsing
- Tools: `MCPTool`, `ListMcpResourcesTool`, `ReadMcpResourceTool`

## Environment Variables

Notable env vars:
- `CLAUDE_CODE_ENTRYPOINT` - Entrypoint mode (`cli`, `sdk-ts`, `sdk-py`, `sdk-cli`)
- `CLAUDE_CODE_SIMPLE` - Disable custom agents
- `CLAUDE_AGENT_SDK_DISABLE_BUILTIN_AGENTS` - Disable built-in agents
- `CLAUDE_CODE_COORDINATOR_MODE` - Enable coordinator mode
- `USER_TYPE` - Build variant (`ant` for internal)

## Bundle and Distribution

- Built with Bun bundler targeting Bun runtime
- Output: `dist-bun/`
- Source maps included in development builds
- Dead code elimination via `bun:bundle` feature flags
