import type {
  BetaContentBlock,
  BetaMessageStreamParams,
  BetaStopReason,
} from '@anthropic-ai/sdk/resources/beta/messages/messages.mjs'
import { randomUUID } from 'crypto'
import type { NonNullableUsage } from '../api/logging.js'
import { EMPTY_USAGE } from '../api/emptyUsage.js'
import type { MyApiRuntimeConfig } from './types.js'
import { getProxyFetchOptions } from '../../utils/proxy.js'

type UnknownRecord = Record<string, unknown>
const CLIENT_REQUEST_ID_HEADER = 'x-client-request-id'

type OpenAICompatToolCallDelta = {
  index?: number
  id?: string
  function?: {
    name?: string
    arguments?: string
  }
}

type OpenAICompatChunk = {
  id?: string
  model?: string
  choices?: Array<{
    index?: number
    finish_reason?: string | null
    delta?: {
      content?: string | null
      tool_calls?: OpenAICompatToolCallDelta[]
    }
    message?: {
      content?: string | null
      tool_calls?: OpenAICompatToolCallDelta[]
    }
  }>
  usage?: {
    prompt_tokens?: number
    completion_tokens?: number
  }
}

type OpenAICompatPayload = {
  model: string
  messages: Array<Record<string, unknown>>
  stream: boolean
  temperature?: number
  tools?: Array<Record<string, unknown>>
  tool_choice?: unknown
  response_format?: Record<string, unknown>
  parallel_tool_calls?: boolean
  max_tokens?: number
  max_completion_tokens?: number
  reasoning_effort?: 'low' | 'medium' | 'high'
}

export type OpenAICompatResponse = {
  requestId?: string
  model: string
  content: BetaContentBlock[]
  usage: NonNullableUsage
  stopReason: BetaStopReason | null
  headers: Headers
}

type OpenAICompatToolCallState = {
  id: string
  name: string
  arguments: string
}

const VOLCENGINE_STANDARD_BASE_URL = 'https://ark.cn-beijing.volces.com/api/v3'
const VOLCENGINE_CODING_BASE_URL = 'https://ark.cn-beijing.volces.com/api/coding/v3'
const BYTEPLUS_STANDARD_BASE_URL = 'https://ark.ap-southeast.bytepluses.com/api/v3'
const BYTEPLUS_CODING_BASE_URL = 'https://ark.ap-southeast.bytepluses.com/api/coding/v3'

function asRecord(value: unknown): UnknownRecord | undefined {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as UnknownRecord)
    : undefined
}

function joinUrl(baseUrl: string, path: string): string {
  return `${baseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}

function resolveModelRouting(
  runtime: MyApiRuntimeConfig,
  rawModel: string,
): { model: string; baseUrlOverride?: string } {
  if (runtime.providerId === 'volcengine') {
    if (rawModel.startsWith('volcengine-plan/')) {
      return {
        model: rawModel.slice('volcengine-plan/'.length),
        baseUrlOverride: VOLCENGINE_CODING_BASE_URL,
      }
    }

    if (rawModel.startsWith('volcengine/')) {
      return {
        model: rawModel.slice('volcengine/'.length),
        baseUrlOverride: VOLCENGINE_STANDARD_BASE_URL,
      }
    }

    return { model: rawModel }
  }

  if (runtime.providerId === 'byteplus') {
    if (rawModel.startsWith('byteplus-plan/')) {
      return {
        model: rawModel.slice('byteplus-plan/'.length),
        baseUrlOverride: BYTEPLUS_CODING_BASE_URL,
      }
    }

    if (rawModel.startsWith('byteplus/')) {
      return {
        model: rawModel.slice('byteplus/'.length),
        baseUrlOverride: BYTEPLUS_STANDARD_BASE_URL,
      }
    }
  }

  return { model: rawModel }
}

function isOpenAIApiBaseUrl(baseUrl: string | undefined): boolean {
  if (!baseUrl) return false
  try {
    const parsed = new URL(baseUrl)
    return parsed.hostname === 'api.openai.com'
  } catch {
    return false
  }
}

function shouldUseResponsesEndpoint(runtime: MyApiRuntimeConfig): boolean {
  if (runtime.apiFamily !== 'openai-completions') {
    return false
  }
  return runtime.providerId === 'openai' && isOpenAIApiBaseUrl(runtime.baseUrl)
}

function normalizeAzureEndpoint(endpoint: string): string {
  const trimmed = endpoint.trim()
  if (!trimmed) return trimmed
  try {
    const parsed = new URL(trimmed)
    parsed.search = ''
    parsed.hash = ''
    const normalizedPath = parsed.pathname.replace(/\/openai(?:$|\/).*/i, '').replace(/\/+$/, '')
    return `${parsed.origin}${normalizedPath && normalizedPath !== '/' ? normalizedPath : ''}`
  } catch {
    const withoutQuery = trimmed.replace(/[?#].*$/, '').replace(/\/+$/, '')
    return withoutQuery.replace(/\/openai(?:$|\/).*/i, '')
  }
}

function resolveAzureRequestUrl(runtime: MyApiRuntimeConfig, useResponsesEndpoint: boolean): string {
  const base = normalizeAzureEndpoint(runtime.baseUrl ?? '')
  const deployment = runtime.compat.azureDeployment?.trim()
  const apiVersion = runtime.compat.azureApiVersion?.trim() || '2025-03-01-preview'
  if (!deployment) {
    const endpointPath = useResponsesEndpoint ? 'openai/v1/responses' : 'openai/v1/chat/completions'
    return `${joinUrl(base, endpointPath)}?api-version=${encodeURIComponent(apiVersion)}`
  }
  const endpointPath = useResponsesEndpoint
    ? `openai/deployments/${deployment}/responses`
    : `openai/deployments/${deployment}/chat/completions`
  return `${joinUrl(base, endpointPath)}?api-version=${encodeURIComponent(apiVersion)}`
}

function buildAuthHeaders(runtime: MyApiRuntimeConfig): Record<string, string> {
  const apiKey = runtime.resolvedApiKey ?? ''
  switch (runtime.compat.authHeaderMode) {
    case 'none':
      return {}
    case 'api-key':
      return { 'api-key': apiKey }
    case 'x-goog-api-key':
      return { 'x-goog-api-key': apiKey }
    case 'bearer':
    default:
      return { authorization: `Bearer ${apiKey}` }
  }
}

function resolveRequestUrl(
  runtime: MyApiRuntimeConfig,
  baseUrlOverride?: string,
): string {
  const effectiveBaseUrl = baseUrlOverride ?? runtime.baseUrl
  if (!effectiveBaseUrl) {
    throw new Error('my-api baseUrl 未配置，无法调用 OpenAI-compatible provider')
  }
  if (runtime.providerId === 'custom') {
    return effectiveBaseUrl
  }
  const useResponsesEndpoint = shouldUseResponsesEndpoint(runtime)
  if (runtime.providerId === 'azure-openai') {
    return resolveAzureRequestUrl(
      {
        ...runtime,
        baseUrl: effectiveBaseUrl,
      },
      useResponsesEndpoint,
    )
  }
  return joinUrl(
    effectiveBaseUrl,
    useResponsesEndpoint ? 'responses' : 'chat/completions',
  )
}

function stringifyUnknown(value: unknown): string {
  if (typeof value === 'string') return value
  try {
    return JSON.stringify(value)
  } catch {
    return String(value)
  }
}

function extractTextFromContent(value: unknown): string {
  if (typeof value === 'string') {
    return value
  }
  if (!Array.isArray(value)) {
    return ''
  }
  return value
    .map(block => {
      const record = asRecord(block)
      if (!record) return ''
      if (record.type === 'text' && typeof record.text === 'string') {
        return record.text
      }
      if (record.type === 'thinking' && typeof record.thinking === 'string') {
        return record.thinking
      }
      return ''
    })
    .filter(Boolean)
    .join('\n')
}

function convertToolChoice(toolChoice: unknown): unknown {
  if (
    toolChoice === undefined ||
    toolChoice === null ||
    toolChoice === 'auto' ||
    toolChoice === 'none' ||
    toolChoice === 'required'
  ) {
    return toolChoice
  }
  const choice = asRecord(toolChoice)
  if (!choice) return undefined
  if (choice.type === 'auto') return 'auto'
  if (choice.type === 'none') return 'none'
  if (choice.type === 'any' || choice.type === 'required') return 'required'
  if (choice.type === 'tool' && typeof choice.name === 'string') {
    return {
      type: 'function',
      function: { name: choice.name },
    }
  }
  if (choice.type === 'function') return choice
  return undefined
}

function convertTools(tools: unknown): Array<Record<string, unknown>> | undefined {
  if (!Array.isArray(tools) || tools.length === 0) return undefined
  const converted = tools
    .map(tool => {
      const record = asRecord(tool)
      if (!record) return undefined
      if (record.type === 'function' && asRecord(record.function)) {
        return record as Record<string, unknown>
      }
      if (typeof record.name !== 'string') return undefined
      return {
        type: 'function',
        function: {
          name: record.name,
          ...(typeof record.description === 'string'
            ? { description: record.description }
            : {}),
          parameters:
            asRecord(record.input_schema) ??
            asRecord(record.parameters) ?? { type: 'object', properties: {} },
          ...(typeof record.strict === 'boolean' ? { strict: record.strict } : {}),
        },
      }
    })
    .filter((tool): tool is Record<string, unknown> => !!tool)
  return converted.length > 0 ? converted : undefined
}

function convertMessages(
  messages: BetaMessageStreamParams['messages'],
  runtime: MyApiRuntimeConfig,
): Array<Record<string, unknown>> {
  const result: Array<Record<string, unknown>> = []
  for (const message of messages) {
    const content = Array.isArray(message.content) ? message.content : [message.content]
    if (message.role === 'user') {
      for (const block of content) {
        const record = asRecord(block)
        if (!record) continue
        if (record.type === 'tool_result' && typeof record.tool_use_id === 'string') {
          result.push({
            role: 'tool',
            tool_call_id: record.tool_use_id,
            content: stringifyUnknown(record.content),
            ...(runtime.compat.requiresToolResultName && typeof record.name === 'string'
              ? { name: record.name }
              : {}),
          })
          continue
        }
      }
      const textContent = extractTextFromContent(content)
      if (textContent.trim()) {
        result.push({
          role: 'user',
          content: textContent,
        })
      }
      continue
    }

    const toolCalls: Array<Record<string, unknown>> = []
    const textParts: string[] = []
    for (const block of content) {
      const record = asRecord(block)
      if (!record) continue
      if (record.type === 'tool_use') {
        toolCalls.push({
          id:
            typeof record.id === 'string' && record.id.trim()
              ? record.id
              : `call_${randomUUID()}`,
          type: 'function',
          function: {
            name: typeof record.name === 'string' ? record.name : 'tool',
            arguments: stringifyUnknown(record.input ?? {}),
          },
        })
        continue
      }
      if (record.type === 'text' && typeof record.text === 'string') {
        textParts.push(record.text)
        continue
      }
      if (record.type === 'thinking' && typeof record.thinking === 'string') {
        textParts.push(record.thinking)
      }
    }
    if (toolCalls.length > 0 || textParts.length > 0) {
      result.push({
        role: 'assistant',
        content: textParts.join('\n') || null,
        ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
      })
    }
  }
  return result
}

function convertSystemPrompt(
  system: BetaMessageStreamParams['system'],
): string | undefined {
  if (typeof system === 'string' && system.trim()) {
    return system
  }
  if (!Array.isArray(system)) {
    return undefined
  }
  const text = system
    .map(block => {
      const record = asRecord(block)
      return typeof record?.text === 'string' ? record.text : ''
    })
    .filter(Boolean)
    .join('\n\n')
  return text.trim() ? text : undefined
}

function convertReasoningEffort(
  params: BetaMessageStreamParams,
  runtime: MyApiRuntimeConfig,
): 'low' | 'medium' | 'high' | undefined {
  if (
    runtime.compat.thinkingFormat !== 'reasoning_effort' ||
    !params.thinking ||
    params.thinking.type === 'disabled'
  ) {
    return undefined
  }
  if (params.thinking.type === 'adaptive') {
    return 'medium'
  }
  return params.thinking.budget_tokens && params.thinking.budget_tokens > 4000
    ? 'high'
    : 'medium'
}

function convertResponseFormat(
  params: BetaMessageStreamParams,
): Record<string, unknown> | undefined {
  const format = asRecord(params.output_config)?.format
  const typedFormat = asRecord(format)
  if (!typedFormat?.type || typedFormat.type === 'disabled') {
    return undefined
  }
  if (typedFormat.type === 'json_object') {
    return { type: 'json_object' }
  }
  if (typedFormat.type === 'json_schema') {
    return {
      type: 'json_schema',
      json_schema: {
        name:
          typeof typedFormat.name === 'string' ? typedFormat.name : 'my_api_schema',
        schema: typedFormat.schema,
        strict:
          typeof asRecord(params.output_config)?.schema_strict === 'boolean'
            ? asRecord(params.output_config)?.schema_strict
            : false,
      },
    }
  }
  return undefined
}

export function buildOpenAICompatPayload(
  params: BetaMessageStreamParams,
  runtime: MyApiRuntimeConfig,
): OpenAICompatPayload {
  const routing = resolveModelRouting(runtime, params.model)
  const payload: OpenAICompatPayload = {
    model: routing.model,
    messages: convertMessages(params.messages, runtime),
    stream: true,
  }

  const systemText = convertSystemPrompt(params.system)
  if (systemText) {
    payload.messages.unshift({
      role: 'system',
      content: systemText,
    })
  }

  const tools = convertTools(params.tools)
  if (tools) {
    payload.tools = tools
  }

  const toolChoice = convertToolChoice(params.tool_choice)
  if (toolChoice !== undefined) {
    payload.tool_choice = toolChoice
  }

  const responseFormat = convertResponseFormat(params)
  if (responseFormat) {
    payload.response_format = responseFormat
  }

  if (typeof params.temperature === 'number') {
    payload.temperature = params.temperature
  }

  if (runtime.compat.parallelToolCalls !== undefined) {
    payload.parallel_tool_calls = runtime.compat.parallelToolCalls
  }

  if (runtime.compat.maxTokensField === 'max_completion_tokens') {
    payload.max_completion_tokens = params.max_tokens
  } else {
    payload.max_tokens = params.max_tokens
  }

  const reasoningEffort = convertReasoningEffort(params, runtime)
  if (reasoningEffort) {
    payload.reasoning_effort = reasoningEffort
  }

  return payload
}

function mapOpenAIFinishReason(value: string | null | undefined): BetaStopReason | null {
  switch (value) {
    case 'tool_calls':
      return 'tool_use'
    case 'length':
      return 'max_tokens'
    case 'stop':
    case 'content_filter':
      return 'end_turn'
    default:
      return null
  }
}

function mapUsage(
  usage: OpenAICompatChunk['usage'] | undefined,
): NonNullableUsage {
  return {
    ...EMPTY_USAGE,
    input_tokens: usage?.prompt_tokens ?? 0,
    output_tokens: usage?.completion_tokens ?? 0,
  }
}

function buildContentBlocksFromOpenAIResult(params: {
  text: string
  toolCalls: Map<number, OpenAICompatToolCallState>
}): BetaContentBlock[] {
  const blocks: BetaContentBlock[] = []
  if (params.text.trim()) {
    blocks.push({
      type: 'text',
      text: params.text,
      citations: [],
    })
  }
  for (const toolCall of Array.from(params.toolCalls.values())) {
    blocks.push({
      type: 'tool_use',
      id: toolCall.id,
      name: toolCall.name || 'tool',
      input: toolCall.arguments || '{}',
    } as BetaContentBlock)
  }
  return blocks
}

function extractSseData(line: string): string | null {
  const trimmed = line.trim()
  // Support both "data: {" (standard SSE) and "data:{" (non-standard, e.g. iFlow)
  if (trimmed.startsWith('data: ')) return trimmed.slice(6).trim()
  if (trimmed.startsWith('data:')) return trimmed.slice(5).trim()
  return null
}

async function readStreamingChunks(response: Response): Promise<OpenAICompatChunk[]> {
  if (!response.body) return []
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  const chunks: OpenAICompatChunk[] = []
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const events = buffer.split('\n\n')
      buffer = events.pop() ?? ''
      for (const event of events) {
        for (const line of event.split('\n')) {
          const data = extractSseData(line)
          if (data === null || data === '[DONE]') continue
          const parsed = JSON.parse(data) as OpenAICompatChunk
          chunks.push(parsed)
        }
      }
    }
    if (buffer.trim()) {
      for (const line of buffer.split('\n')) {
        const data = extractSseData(line)
        if (data === null || data === '[DONE]') continue
        chunks.push(JSON.parse(data) as OpenAICompatChunk)
      }
    }
  } finally {
    reader.releaseLock()
  }
  return chunks
}

function extractRequestId(headers: Headers): string | undefined {
  return (
    headers.get('x-request-id') ??
    headers.get('request-id') ??
    headers.get('x-openai-request-id') ??
    undefined
  )
}

function getFetchImplementation(
  fetchOverride?: typeof globalThis.fetch,
): typeof globalThis.fetch {
  return fetchOverride ?? globalThis.fetch
}

export async function executeOpenAICompatRequest(params: {
  request: BetaMessageStreamParams
  runtime: MyApiRuntimeConfig
  signal: AbortSignal
  fetchOverride?: typeof globalThis.fetch
}): Promise<OpenAICompatResponse> {
  if (!params.runtime.baseUrl) {
    throw new Error('my-api baseUrl 未配置，无法调用 OpenAI-compatible provider')
  }
  if (!params.runtime.resolvedApiKey) {
    throw new Error('my-api API key 未解析成功，无法调用 OpenAI-compatible provider')
  }

  const routing = resolveModelRouting(params.runtime, params.request.model)
  const payload = buildOpenAICompatPayload(
    {
      ...params.request,
      model: routing.model,
    },
    params.runtime,
  )
  const clientRequestId = randomUUID()
  const requestUrl = resolveRequestUrl(params.runtime, routing.baseUrlOverride)
  const authHeaders = buildAuthHeaders(params.runtime)
  const response = await getFetchImplementation(params.fetchOverride)(
    requestUrl,
    {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        ...authHeaders,
        ...(params.runtime.headers ?? {}),
        [CLIENT_REQUEST_ID_HEADER]: clientRequestId,
      },
      body: JSON.stringify(payload),
      signal: params.signal,
      ...getProxyFetchOptions(),
    },
  )

  if (!response.ok) {
    const bodyText = await response.text()
    throw new Error(
      `OpenAI-compatible API error ${response.status}: ${bodyText || response.statusText}`,
    )
  }

  const contentType = response.headers.get('content-type') ?? ''
  const requestId = extractRequestId(response.headers)
  const toolCalls = new Map<number, OpenAICompatToolCallState>()
  let text = ''
  let usage = EMPTY_USAGE
  let stopReason: BetaStopReason | null = null
  let model = params.request.model

  if (contentType.includes('text/event-stream')) {
    const chunks = await readStreamingChunks(response)
    if (chunks.length === 0 && text === '' && toolCalls.size === 0) {
      throw new Error(
        'OpenAI-compatible API returned an empty SSE stream with no data chunks. ' +
          'The provider may have rejected the request silently.',
      )
    }
    for (const chunk of chunks) {
      if (chunk.model) model = chunk.model
      if (chunk.usage) usage = mapUsage(chunk.usage)
      for (const choice of chunk.choices ?? []) {
        if (choice.finish_reason) {
          stopReason = mapOpenAIFinishReason(choice.finish_reason)
        }
        const delta = choice.delta ?? choice.message
        if (!delta) continue
        if (typeof delta.content === 'string') {
          text += delta.content
        }
        for (const call of delta.tool_calls ?? []) {
          const index = call.index ?? 0
          const existing = toolCalls.get(index) ?? {
            id: call.id ?? `call_${randomUUID()}`,
            name: '',
            arguments: '',
          }
          if (call.id) existing.id = call.id
          if (typeof call.function?.name === 'string') {
            existing.name = call.function.name
          }
          if (typeof call.function?.arguments === 'string') {
            existing.arguments += call.function.arguments
          }
          toolCalls.set(index, existing)
        }
      }
    }
  } else {
    const json = (await response.json()) as Record<string, unknown>
    if (!json.choices && !json.model && !json.usage) {
      const errMsg =
        (json.msg as string) ??
        (json.message as string) ??
        (json.error as string) ??
        JSON.stringify(json)
      throw new Error(
        `OpenAI-compatible API returned an application error (HTTP ${response.status}): ${errMsg}`,
      )
    }
    const compat = json as unknown as OpenAICompatChunk
    if (compat.model) model = compat.model
    if (compat.usage) usage = mapUsage(compat.usage)
    const choice = compat.choices?.[0]
    if (choice?.finish_reason) {
      stopReason = mapOpenAIFinishReason(choice.finish_reason)
    }
    const message = choice?.message
    if (typeof message?.content === 'string') {
      text = message.content
    }
    for (const [index, call] of (message?.tool_calls ?? []).entries()) {
      toolCalls.set(index, {
        id: call.id ?? `call_${randomUUID()}`,
        name: call.function?.name ?? 'tool',
        arguments: call.function?.arguments ?? '{}',
      })
    }
  }

  return {
    requestId,
    model,
    content: buildContentBlocksFromOpenAIResult({ text, toolCalls }),
    usage,
    stopReason,
    headers: response.headers,
  }
}

export function shouldUseOpenAICompatTransport(
  runtime: MyApiRuntimeConfig,
): boolean {
  if (!runtime.enabled) return false
  return [
    'openai-completions',
    'openai-responses',
    'openai-codex-responses',
    'azure-openai-responses',
    'github-copilot',
    'ollama',
  ].includes(runtime.apiFamily)
}
