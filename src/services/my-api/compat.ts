import type { MyApiCompatFlags, MyApiFamily } from './types.js'

export const MY_API_XAI_UNSUPPORTED_SCHEMA_KEYWORDS = [
  'minLength',
  'maxLength',
  'minItems',
  'maxItems',
  'minContains',
  'maxContains',
] as const

export const MY_API_HTML_ENTITY_TOOL_CALL_ARGUMENTS_ENCODING = 'html-entities'

export const MY_API_COMPAT_BY_FAMILY: Record<MyApiFamily, MyApiCompatFlags> = {
  'openai-completions': {
    parallelToolCalls: true,
    requiresOpenAIToolPayload: true,
    maxTokensField: 'max_completion_tokens',
    supportsStrictMode: false,
    supportsStreamingUsage: false,
    authHeaderMode: 'bearer',
  },
  'openai-responses': {
    parallelToolCalls: true,
    requiresOpenAIToolPayload: true,
    maxTokensField: 'max_completion_tokens',
    thinkingFormat: 'reasoning_effort',
    supportsStrictMode: true,
    supportsStreamingUsage: true,
    authHeaderMode: 'bearer',
  },
  'openai-codex-responses': {
    parallelToolCalls: true,
    requiresOpenAIToolPayload: true,
    maxTokensField: 'max_completion_tokens',
    thinkingFormat: 'reasoning_effort',
    supportsStrictMode: true,
    supportsStreamingUsage: true,
    authHeaderMode: 'bearer',
  },
  'azure-openai-responses': {
    parallelToolCalls: true,
    requiresOpenAIToolPayload: true,
    maxTokensField: 'max_completion_tokens',
    thinkingFormat: 'reasoning_effort',
    supportsStrictMode: true,
    supportsStreamingUsage: true,
    authHeaderMode: 'api-key',
  },
  'anthropic-messages': {
    parallelToolCalls: true,
    maxTokensField: 'max_tokens',
    supportsStrictMode: true,
    supportsStreamingUsage: true,
  },
  'google-generative-ai': {
    unsupportedToolSchemaKeywords: ['pattern', 'minLength', 'maxLength', 'format'],
    supportsStrictMode: false,
    authHeaderMode: 'x-goog-api-key',
  },
  'github-copilot': {
    parallelToolCalls: true,
    requiresOpenAIToolPayload: true,
    supportsStrictMode: false,
    supportsStreamingUsage: false,
    authHeaderMode: 'bearer',
  },
  'bedrock-converse-stream': {
    maxTokensField: 'max_tokens',
    supportsStrictMode: false,
    authHeaderMode: 'none',
  },
  ollama: {
    requiresOpenAIToolPayload: true,
    maxTokensField: 'max_completion_tokens',
    supportsStrictMode: false,
    supportsStreamingUsage: false,
    authHeaderMode: 'bearer',
  },
}

export function mergeMyApiCompat(
  family: MyApiFamily,
  overrides?: MyApiCompatFlags,
): MyApiCompatFlags {
  return {
    ...MY_API_COMPAT_BY_FAMILY[family],
    ...(overrides ?? {}),
  }
}
