import type { LoadedPlugin } from '../../../types/plugin.js'
import {
  type MyApiCompatFlags,
  MY_API_FAMILIES,
  type MyApiModelSuggestion,
  MY_API_PROVIDER_IDS,
  type MyApiProviderId,
  MY_API_RESPONSE_MODES,
} from '../types.js'
import { BUILTIN_MY_API_PROVIDER_CHOICES } from './builtinChoices.js'
import type { MyApiProviderChoice } from './types.js'

type UnknownRecord = Record<string, unknown>

function asRecord(value: unknown): UnknownRecord | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined
  return value as UnknownRecord
}

function asString(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

function asCompatFlags(value: unknown): MyApiCompatFlags | undefined {
  const record = asRecord(value)
  if (!record) return undefined
  return {
    parallelToolCalls:
      typeof record.parallelToolCalls === 'boolean'
        ? record.parallelToolCalls
        : undefined,
    requiresOpenAIToolPayload:
      typeof record.requiresOpenAIToolPayload === 'boolean'
        ? record.requiresOpenAIToolPayload
        : undefined,
    maxTokensField:
      record.maxTokensField === 'max_tokens' ||
      record.maxTokensField === 'max_completion_tokens'
        ? record.maxTokensField
        : undefined,
    thinkingFormat:
      record.thinkingFormat === 'none' ||
      record.thinkingFormat === 'reasoning' ||
      record.thinkingFormat === 'reasoning_effort' ||
      record.thinkingFormat === 'openrouter' ||
      record.thinkingFormat === 'qwen-chat-template'
        ? record.thinkingFormat
        : undefined,
    supportsStrictMode:
      typeof record.supportsStrictMode === 'boolean'
        ? record.supportsStrictMode
        : undefined,
    supportsStreamingUsage:
      typeof record.supportsStreamingUsage === 'boolean'
        ? record.supportsStreamingUsage
        : undefined,
    requiresToolResultName:
      typeof record.requiresToolResultName === 'boolean'
        ? record.requiresToolResultName
        : undefined,
    requiresAssistantAfterToolResult:
      typeof record.requiresAssistantAfterToolResult === 'boolean'
        ? record.requiresAssistantAfterToolResult
        : undefined,
    unsupportedToolSchemaKeywords: Array.isArray(record.unsupportedToolSchemaKeywords)
      ? record.unsupportedToolSchemaKeywords.filter(v => typeof v === 'string')
      : undefined,
    anthropicToolSchemaMode:
      record.anthropicToolSchemaMode === 'native' ||
      record.anthropicToolSchemaMode === 'openai-functions'
        ? record.anthropicToolSchemaMode
        : undefined,
    anthropicToolChoiceMode:
      record.anthropicToolChoiceMode === 'native' ||
      record.anthropicToolChoiceMode === 'openai-string-modes'
        ? record.anthropicToolChoiceMode
        : undefined,
    openAiPayloadNormalizationMode:
      record.openAiPayloadNormalizationMode === 'default' ||
      record.openAiPayloadNormalizationMode === 'moonshot-thinking'
        ? record.openAiPayloadNormalizationMode
        : undefined,
    preserveAnthropicThinkingSignatures:
      typeof record.preserveAnthropicThinkingSignatures === 'boolean'
        ? record.preserveAnthropicThinkingSignatures
        : undefined,
    toolSchemaProfile: asString(record.toolSchemaProfile),
    toolCallArgumentsEncoding: asString(record.toolCallArgumentsEncoding),
    stripToolStrictFlag:
      typeof record.stripToolStrictFlag === 'boolean'
        ? record.stripToolStrictFlag
        : undefined,
    stripReasoningControls:
      typeof record.stripReasoningControls === 'boolean'
        ? record.stripReasoningControls
        : undefined,
    toolStream: typeof record.toolStream === 'boolean' ? record.toolStream : undefined,
    authHeaderMode:
      record.authHeaderMode === 'bearer' ||
      record.authHeaderMode === 'api-key' ||
      record.authHeaderMode === 'x-goog-api-key' ||
      record.authHeaderMode === 'none'
        ? record.authHeaderMode
        : undefined,
    azureDeployment: asString(record.azureDeployment),
    azureApiVersion: asString(record.azureApiVersion),
  }
}

function asModelSuggestion(value: unknown): MyApiModelSuggestion | undefined {
  if (typeof value === 'string' && value.trim()) {
    return value.trim()
  }
  const model = asRecord(value)
  if (!model) return undefined
  const id = asString(model.id)
  if (!id) return undefined
  return {
    id,
    name: asString(model.name),
    reasoning: typeof model.reasoning === 'boolean' ? model.reasoning : undefined,
    contextWindow:
      typeof model.contextWindow === 'number' ? model.contextWindow : undefined,
    maxTokens: typeof model.maxTokens === 'number' ? model.maxTokens : undefined,
    input: Array.isArray(model.input)
      ? model.input.filter(
          (entry): entry is 'text' | 'image' => entry === 'text' || entry === 'image',
        )
      : undefined,
  }
}

function readPluginProviderEntries(plugin: LoadedPlugin): unknown[] {
  const manifest = plugin.manifest as UnknownRecord
  const settings = asRecord(manifest.settings)
  const myApiFromSettings = asRecord(settings?.myApi)
  const myApiFromRoot = asRecord(manifest.myApi)

  const candidateArrays = [
    myApiFromSettings?.providers,
    myApiFromSettings?.providerOptions,
    settings?.myApiProviders,
    myApiFromRoot?.providers,
    myApiFromRoot?.providerOptions,
  ]
  for (const value of candidateArrays) {
    if (Array.isArray(value)) return value
  }
  return []
}

function parsePluginChoice(
  plugin: LoadedPlugin,
  raw: unknown,
): MyApiProviderChoice | undefined {
  const entry = asRecord(raw)
  if (!entry) return undefined

  const id = asString(entry.id) ?? asString(entry.value)
  const label = asString(entry.label)
  if (!id || !label) return undefined

  const groupRecord = asRecord(entry.group)
  const groupId = asString(groupRecord?.id) ?? 'plugin'
  const groupLabel = asString(groupRecord?.label) ?? 'Plugin providers'
  const groupHint = asString(groupRecord?.hint)

  const providerIdRaw = asString(entry.providerId)
  const providerId = MY_API_PROVIDER_IDS.includes(providerIdRaw as MyApiProviderId)
    ? (providerIdRaw as MyApiProviderId)
    : undefined
  const familyRaw = asString(entry.apiFamily)
  const apiFamily = MY_API_FAMILIES.includes(familyRaw as (typeof MY_API_FAMILIES)[number])
    ? (familyRaw as (typeof MY_API_FAMILIES)[number])
    : undefined
  const supportsResponseModes = Array.isArray(entry.supportsResponseModes)
    ? entry.supportsResponseModes.filter(
        value =>
          typeof value === 'string' &&
          MY_API_RESPONSE_MODES.includes(value as (typeof MY_API_RESPONSE_MODES)[number]),
      )
    : undefined
  const suggestedModels = Array.isArray(entry.suggestedModels)
    ? entry.suggestedModels
        .map(value => asModelSuggestion(value))
        .filter((value): value is MyApiModelSuggestion => value !== undefined)
    : undefined

  return {
    id,
    label,
    hint: asString(entry.hint),
    providerId,
    apiFamily,
    baseUrl: asString(entry.baseUrl),
    apiKeyEnv: asString(entry.apiKeyEnv),
    defaultModel: asString(entry.defaultModel),
    suggestedModels,
    supportsResponseModes,
    compatDefaults: asCompatFlags(entry.compatDefaults),
    source: 'plugin',
    sourcePlugin: plugin.name,
    group: {
      id: groupId,
      label: groupLabel,
      hint: groupHint,
    },
  }
}

export function discoverMyApiProviderChoices(plugins: LoadedPlugin[]): {
  groups: Array<{
    id: string
    label: string
    hint?: string
    options: MyApiProviderChoice[]
  }>
  all: MyApiProviderChoice[]
} {
  const all: MyApiProviderChoice[] = []
  const seen = new Set<string>()

  for (const builtin of BUILTIN_MY_API_PROVIDER_CHOICES) {
    if (seen.has(builtin.id)) continue
    seen.add(builtin.id)
    all.push(builtin)
  }

  for (const plugin of plugins) {
    for (const raw of readPluginProviderEntries(plugin)) {
      const parsed = parsePluginChoice(plugin, raw)
      if (!parsed) continue
      if (seen.has(parsed.id)) continue
      seen.add(parsed.id)
      all.push(parsed)
    }
  }

  const groupsMap = new Map<
    string,
    { id: string; label: string; hint?: string; options: MyApiProviderChoice[] }
  >()
  for (const option of all) {
    const existing = groupsMap.get(option.group.id)
    if (existing) {
      existing.options.push(option)
      continue
    }
    groupsMap.set(option.group.id, {
      id: option.group.id,
      label: option.group.label,
      hint: option.group.hint,
      options: [option],
    })
  }

  const groups = Array.from(groupsMap.values())

  return {
    groups,
    all: groups.flatMap(group => group.options),
  }
}

