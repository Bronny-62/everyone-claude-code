# Everyone Claude Code

> **非官方社区版** -- 基于开源社区公开的 Claude Code `src/` 源码，完善构建配置后实现本地编译运行，并新增 `/my-api` 多厂商 API 接入功能，支持通过火山引擎、阿里云百炼等国内服务商的 API Key 直接使用。核心目标是降低接入门槛，方便开发者在该 Agent 框架下研究学习其架构与底层实现。

---

## 项目概述

Claude Code 是 Anthropic 的 CLI Agent 工具，可以从终端与 Claude 交互，执行文件编辑、命令运行、代码搜索、多智能体协作等软件工程任务。

本仓库基于社区公开的 TypeScript 源码进行本地编译打包，并在此基础上进行了功能拓展，主要目标：

1. **本地可编译运行** -- 补全构建脚本、依赖 stub、TypeScript 配置，实现 `bun build` 一键编译
2. **多厂商 API 接入** -- 新增 `/my-api` 命令与完整的 Provider 注册/运行时体系，支持 30+ 模型服务商
3. **研究学习** -- 通过阅读和调试源码，理解现代 Agent 系统的架构设计与实现细节

---

## 快速开始

### 环境要求

- [Bun](https://bun.sh) >= 1.1
- Node.js >= 18 (用于部分工具链)
- Git

### 安装与构建

```bash
# 克隆仓库
git clone <repo-url>
cd everyone-claude-code

# 安装依赖
npm install

# 构建 (Bun bundler)
npm run build

# 启动
npm start

# 查看版本
npm run start:version
```

### 构建命令

| 命令 | 说明 |
|---|---|
| `npm run build` | 使用 Bun 打包编译至 `dist-bun/` |
| `npm run build:tsc` | 使用 TypeScript 编译器编译 (备选方案) |
| `npm run clean` | 清理构建产物 |
| `npm start` | 启动 CLI |
| `npm run start:version` | 打印版本号 |

---

## `/my-api` -- 多厂商 API 接入

本仓库的核心拓展功能。通过 `/my-api` 命令，用户可以在 Claude Code 的 Agent 框架内接入自己的模型服务商 API，无需 Anthropic 官方 API Key 即可运行。

### 支持的服务商

| Provider | 默认模型 |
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
| Hugging Face | -- |
| GitHub Copilot | claude-sonnet-4.6 |
| Volcengine (火山引擎) | volcengine-plan/ark-code-latest |
| BytePlus | byteplus-plan/ark-code-latest |
| Model Studio (阿里云百炼) | qwen3.6-plus |
| DeepSeek | deepseek-chat |
| Moonshot | kimi-k2.5 |
| Kimi | kimi-code |
| Kimi Coding | kimi-code |
| Z.AI / GLM (智谱) | glm-5 |
| Qianfan (百度千帆) | deepseek-v3.2 |
| MiniMax | MiniMax-M2.7 |
| Xiaomi (小米) | mimo-v2-flash |
| Ollama | -- |
| vLLM | -- |
| SGLang | -- |
| LiteLLM | -- |
| Custom | -- |

### 使用方式

**交互式向导 (推荐)**

在 Claude Code 输入框 中输入：

```
/my-api
```

将进入交互式配置向导，依次选择服务商、输入 Base URL、选择模型、配置 API Key。

**命令行子命令**

```bash
/my-api status                  # 查看当前配置
/my-api enable                  # 启用
/my-api disable                 # 禁用
/my-api preset <provider>       # 选择预设服务商
/my-api model <model-id>        # 设置模型
/my-api base-url <url>          # 设置 Base URL
/my-api api-key <key>           # 设置 API Key
/my-api api-key-env <env-name>  # 通过环境变量配置 API Key
/my-api models                  # 列出当前服务商推荐模型
/my-api list-presets            # 列出所有预设服务商
/my-api clear                   # 清除配置
```

### 快速接入示例

以火山引擎 (Volcengine) / 阿里云百炼 (Model Studio) 为例，在输入框中直接输入 `/my-api` 启动交互式向导：

1. 选择服务商 (如 `volcengine` 或 `modelstudio`)
2. 选择或手动输入模型 ID (如火山引擎的 `volcengine-plan/ark-code-latest`、阿里云百炼的 `qwen3.6-plus` 等)
3. 输入 API Key 并确认

完成后即可直接开始使用，无需任何额外配置。

---

## 目录结构

```text
everyone-claude-code/
├── package.json                # 项目配置与构建脚本
├── tsconfig.json               # TypeScript 编译配置
├── CLAUDE.md                   # Claude Code 自用上下文文件
├── scripts/                    # 构建辅助脚本
│   └── patch-cli-macro.mjs     #   编译后宏替换
├── stubs/                      # 原生依赖 stub (解决编译缺失)
│   ├── @ant/                   #   内部包 stub
│   ├── @anthropic-ai/          #   Anthropic 内部包 stub
│   ├── color-diff-napi/        #   Native addon stub
│   └── modifiers-napi/         #   Native addon stub
│
└── src/                        # 源码根目录
    ├── main.tsx                # CLI 入口 (Commander.js)
    ├── query.ts                # 主查询循环 (LLM 交互核心)
    ├── QueryEngine.ts          # 查询引擎编排
    ├── Tool.ts                 # Tool 类型定义
    ├── tools.ts                # Tool 注册表
    ├── commands.ts             # Command 注册表
    ├── context.ts              # 系统/用户上下文收集
    ├── cost-tracker.ts         # Token 费用追踪
    │
    ├── commands/               # 斜杠命令实现 (~50+)
    │   ├── my-api/             #   [新增] /my-api 命令及交互式向导
    │   ├── agents-platform/    #   Agent 平台命令
    │   ├── assistant/          #   助手命令
    │   ├── commit/             #   Git commit
    │   ├── review/             #   代码审查
    │   ├── compact/            #   上下文压缩
    │   ├── mcp/                #   MCP 服务器管理
    │   └── ...                 #   其他命令
    │
    ├── tools/                  # Agent 工具实现 (~40+)
    │   ├── AgentTool/          #   子 Agent 派生
    │   ├── BashTool/           #   Shell 命令执行
    │   ├── FileReadTool/       #   文件读取
    │   ├── FileEditTool/       #   文件编辑
    │   ├── GlobTool/           #   文件模式搜索
    │   ├── GrepTool/           #   ripgrep 内容搜索
    │   ├── REPLTool/           #   REPL 批量操作
    │   ├── MCPTool/            #   MCP 工具调用
    │   ├── SkillTool/          #   技能执行
    │   ├── WorkflowTool/       #   工作流工具
    │   └── ...                 #   其他工具
    │
    ├── services/               # 外部服务集成层
    │   ├── api/                #   Anthropic API 客户端
    │   │   ├── claude.ts       #     核心请求逻辑 (已修改: 接入 my-api)
    │   │   └── client.ts       #     客户端创建 (已修改: 支持自定义 baseURL)
    │   ├── my-api/             #   [新增] 多厂商 API 接入层
    │   │   ├── registry.ts     #     Provider 注册表 (30+ 厂商预设)
    │   │   ├── runtime.ts      #     运行时配置解析
    │   │   ├── types.ts        #     类型定义
    │   │   ├── openaiCompatTransport.ts  # OpenAI 兼容传输层
    │   │   ├── requestPayloadCompat.ts   # 请求体兼容适配
    │   │   ├── responseAdapter.ts        # 响应格式适配
    │   │   ├── response-format.ts        # 结构化输出配置
    │   │   ├── compat.ts       #     兼容性标志管理
    │   │   ├── transformers/   #     请求/响应转换器
    │   │   └── onboard/        #     配置向导辅助
    │   ├── mcp/                #   MCP 服务器连接管理
    │   ├── oauth/              #   OAuth 2.0 认证
    │   ├── lsp/                #   语言服务器协议
    │   ├── compact/            #   上下文压缩
    │   ├── analytics/          #   功能标志与分析
    │   ├── contextCollapse/    #   上下文折叠
    │   └── ...                 #   其他服务
    │
    ├── components/             # Ink 终端 UI 组件 (~140)
    ├── screens/                # 全屏界面 (REPL, Doctor, Resume)
    ├── hooks/                  # React Hooks 与权限系统
    ├── state/                  # 状态管理
    ├── bridge/                 # IDE 桥接通信 (VS Code, JetBrains)
    ├── coordinator/            # 多 Agent 协调器
    ├── plugins/                # 插件系统
    ├── skills/                 # 技能系统
    ├── entrypoints/            # 入口初始化逻辑
    │   └── sdk/                #   SDK 类型定义
    ├── types/                  # TypeScript 类型
    ├── utils/                  # 工具函数库
    │   ├── model/              #   模型名称解析与显示 (已修改)
    │   ├── messages.ts         #   消息处理与规范化 (已修改)
    │   └── settings/           #   设置类型定义 (已修改: 新增 myApi schema)
    ├── constants/              # 常量定义
    │   └── prompts.ts          #   系统提示词 (已修改: 支持 my-api 模型描述)
    ├── keybindings/            # 快捷键配置
    ├── vim/                    # Vim 模式
    ├── voice/                  # 语音输入
    ├── remote/                 # 远程会话
    ├── server/                 # 服务器模式
    ├── memdir/                 # 持久化记忆目录
    ├── tasks/                  # 任务管理
    ├── migrations/             # 配置迁移
    ├── schemas/                # 配置 Schema (Zod)
    ├── ink/                    # Ink 渲染器封装
    └── query/                  # 查询管道
```

---

## 基于源码的改动与功能拓展

以下是本仓库相对于原始 `src/` 源码所做的主要改动。

**新增 `/my-api` 多厂商 API 接入体系**：新增 `src/services/my-api/` 服务层（Provider 注册表、运行时配置解析、OpenAI 兼容传输层、请求/响应适配、兼容性标志管理等）和 `src/commands/my-api/` 命令层（交互式配置向导、子命令处理），在命令注册表 `src/commands.ts` 中完成注册。

**核心请求链路适配**：修改 `src/services/api/claude.ts` 和 `src/services/api/client.ts`，在查询循环中注入 my-api 运行时参数，支持 OpenAI 兼容传输分支与自定义 `baseURL` / `apiKey` 路由；修改 `src/query.ts`，根据 my-api 配置动态替换实际使用的模型。

**系统提示词与显示适配**：修改 `src/constants/prompts.ts`，my-api 启用时将模型描述替换为实际服务商与模型名；修改 `src/utils/model/model.ts`，TUI 中的模型显示优先读取 my-api 配置的模型名；修改 `src/utils/messages.ts`，处理第三方厂商的工具调用参数编码差异与 thinking 字段兼容。

**设置类型扩展**：在 `src/utils/settings/types.ts` 的 SettingsSchema 中新增 `myApi` 配置字段，涵盖 `providerId`、`apiFamily`、`model`、`baseUrl`、`apiKey`、`apiKeyEnv`、`response`、`compat` 等。

**构建基础设施**：新增 `package.json`、`tsconfig.json`、`scripts/`、`stubs/`（原生/内部包空实现）等，解决本地编译缺失的依赖与宏替换问题；对 `src/tools/REPLTool/` 进行适配，禁用依赖内部构建环境的 REPL 模式，消除循环依赖。

---

## 技术栈

| 类别 | 技术 |
|---|---|
| 运行时 | [Bun](https://bun.sh) |
| 语言 | TypeScript (ES2022) |
| 终端 UI | [React](https://react.dev) + [Ink](https://github.com/vadimdemedes/ink) |
| CLI 解析 | [Commander.js](https://github.com/tj/commander.js) |
| Schema 校验 | [Zod v4](https://zod.dev) |
| 代码搜索 | [ripgrep](https://github.com/BurntSushi/ripgrep) |
| 协议 | [MCP SDK](https://modelcontextprotocol.io), LSP |
| API | [Anthropic SDK](https://docs.anthropic.com), OpenAI 兼容协议 |
| 遥测 | OpenTelemetry + gRPC |
| 认证 | OAuth 2.0, JWT |

---

## 版权与免责声明

**源码版权归 Anthropic 所有。**

本仓库仅用于技术研究与学习，请勿用于商业用途。

如有侵权，请联系删除。
