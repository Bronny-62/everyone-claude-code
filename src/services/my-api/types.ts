import type { BetaJSONOutputFormat } from '@anthropic-ai/sdk/resources/beta/messages/messages.mjs'

export const MY_API_FAMILIES = [
  'openai-completions',
  'openai-responses',
  'openai-codex-responses',
  'azure-openai-responses',
  'anthropic-messages',
  'google-generative-ai',
  'github-copilot',
  'bedrock-converse-stream',
  'ollama',
] as const

export type MyApiFamily = (typeof MY_API_FAMILIES)[number]

export const MY_API_PROVIDER_IDS = [
  'anthropic',
  'anthropic-vertex',
  'openai',
  'azure-openai',
  'moonshot',
  'kimi',
  'kimi-coding',
  'zai',
  'minimax',
  'deepseek',
  'xai',
  'xiaomi',
  'volcengine',
  'byteplus',
  'qianfan',
  'modelstudio',
  'nvidia',
  'together',
  'huggingface',
  'chutes',
  'venice',
  'google',
  'bedrock',
  'github-copilot',
  'ollama',
  'openrouter',
  'groq',
  'mistral',
  'litellm',
  'vllm',
  'sglang',
  'kilocode',
  'synthetic',
  'custom',
] as const

export type MyApiProviderId = (typeof MY_API_PROVIDER_IDS)[number]

export const MY_API_RESPONSE_MODES = [
  'disabled',
  'json_object',
  'json_schema',
] as const

export type MyApiResponseMode = (typeof MY_API_RESPONSE_MODES)[number]

export type MyApiCompatFlags = {
  parallelToolCalls?: boolean
  requiresOpenAIToolPayload?: boolean
  maxTokensField?: 'max_tokens' | 'max_completion_tokens'
  thinkingFormat?:
    | 'none'
    | 'reasoning'
    | 'reasoning_effort'
    | 'openrouter'
    | 'qwen-chat-template'
  supportsStrictMode?: boolean
  supportsStreamingUsage?: boolean
  requiresToolResultName?: boolean
  requiresAssistantAfterToolResult?: boolean
  unsupportedToolSchemaKeywords?: string[]
  anthropicToolSchemaMode?: 'native' | 'openai-functions'
  anthropicToolChoiceMode?: 'native' | 'openai-string-modes'
  openAiPayloadNormalizationMode?: 'default' | 'moonshot-thinking'
  preserveAnthropicThinkingSignatures?: boolean
  toolSchemaProfile?: string
  toolCallArgumentsEncoding?: string
  stripToolStrictFlag?: boolean
  stripReasoningControls?: boolean
  toolStream?: boolean
  authHeaderMode?: 'bearer' | 'api-key' | 'x-goog-api-key' | 'none'
  azureDeployment?: string
  azureApiVersion?: string
}

export type MyApiModelCost = {
  input: number
  output: number
  cacheRead?: number
  cacheWrite?: number
}

export type MyApiModelDefinition = {
  id: string
  name?: string
  reasoning?: boolean
  contextWindow?: number
  maxTokens?: number
  cost?: MyApiModelCost
  input?: Array<'text' | 'image'>
}

export type MyApiModelSuggestion = string | MyApiModelDefinition

export type MyApiResponseConfig = {
  mode?: MyApiResponseMode
  strictJson?: boolean
  jsonSchemaName?: string
  jsonSchema?: Record<string, unknown>
}

export type MyApiSettings = {
  enabled?: boolean
  providerId?: MyApiProviderId
  apiFamily?: MyApiFamily
  model?: string
  baseUrl?: string
  apiKey?: string
  apiKeyEnv?: string
  response?: MyApiResponseConfig
  compat?: MyApiCompatFlags
}

export type MyApiProviderPreset = {
  id: MyApiProviderId
  label: string
  family: MyApiFamily
  defaultBaseUrl?: string
  defaultModel?: string
  suggestedModels?: MyApiModelSuggestion[]
  apiKeyEnv?: string
  headers?: Record<string, string>
  groupId?: string
  groupLabel?: string
  groupHint?: string
  supportsResponseModes: readonly MyApiResponseMode[]
  compatDefaults?: MyApiCompatFlags
}

export type MyApiRuntimeConfig = {
  enabled: boolean
  providerId: MyApiProviderId
  apiFamily: MyApiFamily
  model?: string
  baseUrl?: string
  apiKey?: string
  apiKeyEnv?: string
  resolvedApiKey?: string
  defaultModel?: string
  suggestedModels: MyApiModelSuggestion[]
  supportsResponseModes: readonly MyApiResponseMode[]
  response: MyApiResponseConfig
  compat: MyApiCompatFlags
  headers?: Record<string, string>
  warnings: string[]
}

export type MyApiAnthropicBridge = {
  outputFormat?: BetaJSONOutputFormat
  extraBody: Record<string, unknown>
  appliedWarnings: string[]
}
