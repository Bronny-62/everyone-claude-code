import type { MyApiRuntimeConfig } from './types.js'

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return !!value && typeof value === 'object' && !Array.isArray(value)
}

function stripUnsupportedSchemaKeywords(
  schema: unknown,
  unsupportedKeywords: ReadonlySet<string>,
): unknown {
  if (!schema || typeof schema !== 'object') {
    return schema
  }
  if (Array.isArray(schema)) {
    return schema.map(entry =>
      stripUnsupportedSchemaKeywords(entry, unsupportedKeywords),
    )
  }

  const obj = schema as UnknownRecord
  const cleaned: UnknownRecord = {}
  for (const [key, value] of Object.entries(obj)) {
    if (unsupportedKeywords.has(key)) {
      continue
    }
    if (key === 'properties' && value && typeof value === 'object' && !Array.isArray(value)) {
      cleaned[key] = Object.fromEntries(
        Object.entries(value as UnknownRecord).map(([childKey, childValue]) => [
          childKey,
          stripUnsupportedSchemaKeywords(childValue, unsupportedKeywords),
        ]),
      )
      continue
    }
    if (key === 'items' && value && typeof value === 'object') {
      cleaned[key] = Array.isArray(value)
        ? value.map(entry =>
            stripUnsupportedSchemaKeywords(entry, unsupportedKeywords),
          )
        : stripUnsupportedSchemaKeywords(value, unsupportedKeywords)
      continue
    }
    if ((key === 'anyOf' || key === 'oneOf' || key === 'allOf') && Array.isArray(value)) {
      cleaned[key] = value.map(entry =>
        stripUnsupportedSchemaKeywords(entry, unsupportedKeywords),
      )
      continue
    }
    cleaned[key] = value
  }
  return cleaned
}

function normalizeOpenAiFunctionAnthropicToolDefinition(
  tool: unknown,
): UnknownRecord | undefined {
  if (!tool || typeof tool !== 'object' || Array.isArray(tool)) {
    return undefined
  }

  const toolObj = tool as UnknownRecord
  if (toolObj.function && typeof toolObj.function === 'object') {
    return toolObj
  }

  const rawName = typeof toolObj.name === 'string' ? toolObj.name.trim() : ''
  if (!rawName) {
    return toolObj
  }

  const functionSpec: UnknownRecord = {
    name: rawName,
    parameters:
      toolObj.input_schema && typeof toolObj.input_schema === 'object'
        ? toolObj.input_schema
        : toolObj.parameters && typeof toolObj.parameters === 'object'
          ? toolObj.parameters
          : { type: 'object', properties: {} },
  }

  if (typeof toolObj.description === 'string' && toolObj.description.trim()) {
    functionSpec.description = toolObj.description
  }
  if (typeof toolObj.strict === 'boolean') {
    functionSpec.strict = toolObj.strict
  }

  return {
    type: 'function',
    function: functionSpec,
  }
}

function normalizeOpenAiStringModeAnthropicToolChoice(
  toolChoice: unknown,
): unknown {
  if (!toolChoice || typeof toolChoice !== 'object' || Array.isArray(toolChoice)) {
    return toolChoice
  }

  const choice = toolChoice as UnknownRecord
  if (choice.type === 'auto') {
    return 'auto'
  }
  if (choice.type === 'none') {
    return 'none'
  }
  if (choice.type === 'required' || choice.type === 'any') {
    return 'required'
  }
  if (choice.type === 'tool' && typeof choice.name === 'string' && choice.name.trim()) {
    return {
      type: 'function',
      function: { name: choice.name.trim() },
    }
  }

  return toolChoice
}

function stripUnsupportedStrictFlag(tool: unknown): unknown {
  if (!tool || typeof tool !== 'object' || Array.isArray(tool)) {
    return tool
  }
  const toolObj = tool as UnknownRecord
  const fn = toolObj.function
  if (!fn || typeof fn !== 'object' || Array.isArray(fn)) {
    return tool
  }
  const fnObj = fn as UnknownRecord
  if (typeof fnObj.strict !== 'boolean') {
    return tool
  }
  const nextFunction = { ...fnObj }
  delete nextFunction.strict
  return { ...toolObj, function: nextFunction }
}

function stripUnsupportedSchemaKeywordsFromTool(
  tool: unknown,
  unsupportedKeywords: ReadonlySet<string>,
): unknown {
  if (!tool || typeof tool !== 'object' || Array.isArray(tool)) {
    return tool
  }

  const toolObj = tool as UnknownRecord
  if (toolObj.function && typeof toolObj.function === 'object' && !Array.isArray(toolObj.function)) {
    const fn = toolObj.function as UnknownRecord
    if (fn.parameters && typeof fn.parameters === 'object') {
      return {
        ...toolObj,
        function: {
          ...fn,
          parameters: stripUnsupportedSchemaKeywords(
            fn.parameters,
            unsupportedKeywords,
          ),
        },
      }
    }
    return tool
  }

  if (toolObj.input_schema && typeof toolObj.input_schema === 'object') {
    return {
      ...toolObj,
      input_schema: stripUnsupportedSchemaKeywords(
        toolObj.input_schema,
        unsupportedKeywords,
      ),
    }
  }

  if (toolObj.parameters && typeof toolObj.parameters === 'object') {
    return {
      ...toolObj,
      parameters: stripUnsupportedSchemaKeywords(
        toolObj.parameters,
        unsupportedKeywords,
      ),
    }
  }

  return tool
}

type MoonshotThinkingType = 'enabled' | 'disabled'

function normalizeMoonshotThinkingType(
  value: unknown,
): MoonshotThinkingType | undefined {
  if (typeof value === 'boolean') {
    return value ? 'enabled' : 'disabled'
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['enabled', 'enable', 'on', 'true', 'adaptive'].includes(normalized)) {
      return 'enabled'
    }
    if (['disabled', 'disable', 'off', 'false'].includes(normalized)) {
      return 'disabled'
    }
    return undefined
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const typeValue = (value as UnknownRecord).type
    const normalizedFromType = normalizeMoonshotThinkingType(typeValue)
    if (normalizedFromType) {
      return normalizedFromType
    }
    if ('budget_tokens' in (value as UnknownRecord)) {
      return 'enabled'
    }
  }
  return undefined
}

function isMoonshotToolChoiceCompatible(toolChoice: unknown): boolean {
  if (toolChoice == null || toolChoice === 'auto' || toolChoice === 'none') {
    return true
  }
  if (typeof toolChoice === 'object' && !Array.isArray(toolChoice)) {
    const typeValue = (toolChoice as UnknownRecord).type
    return typeValue === 'auto' || typeValue === 'none'
  }
  return false
}

function isPinnedToolChoice(toolChoice: unknown): boolean {
  if (!toolChoice || typeof toolChoice !== 'object' || Array.isArray(toolChoice)) {
    return false
  }
  const typeValue = (toolChoice as UnknownRecord).type
  return typeValue === 'tool' || typeValue === 'function'
}

function applyMoonshotThinkingCompatibility(payload: UnknownRecord): void {
  let effectiveThinkingType = normalizeMoonshotThinkingType(payload.thinking)
  if (effectiveThinkingType) {
    payload.thinking = { type: effectiveThinkingType }
  }

  if (
    effectiveThinkingType === 'enabled' &&
    !isMoonshotToolChoiceCompatible(payload.tool_choice)
  ) {
    if (payload.tool_choice === 'required') {
      payload.tool_choice = 'auto'
    } else if (isPinnedToolChoice(payload.tool_choice)) {
      payload.thinking = { type: 'disabled' }
    }
  }
}

function buildToolNameIndex(messages: unknown): Map<string, string> {
  const result = new Map<string, string>()
  if (!Array.isArray(messages)) return result
  for (const message of messages) {
    if (!isRecord(message) || !Array.isArray(message.content)) continue
    for (const block of message.content) {
      if (!isRecord(block)) continue
      if (
        block.type === 'tool_use' &&
        typeof block.id === 'string' &&
        typeof block.name === 'string'
      ) {
        result.set(block.id, block.name)
      }
    }
  }
  return result
}

function applyToolResultNameCompatibility(
  messages: unknown,
  runtime: MyApiRuntimeConfig,
): unknown {
  if (!runtime.compat.requiresToolResultName || !Array.isArray(messages)) {
    return messages
  }
  const toolNameIndex = buildToolNameIndex(messages)
  if (toolNameIndex.size === 0) {
    return messages
  }
  return messages.map(message => {
    if (!isRecord(message) || !Array.isArray(message.content)) {
      return message
    }
    return {
      ...message,
      content: message.content.map(block => {
        if (
          !isRecord(block) ||
          block.type !== 'tool_result' ||
          typeof block.tool_use_id !== 'string' ||
          typeof block.name === 'string'
        ) {
          return block
        }
        const toolName = toolNameIndex.get(block.tool_use_id)
        return toolName ? { ...block, name: toolName } : block
      }),
    }
  })
}

export function applyMyApiRequestPayloadCompatibility<T extends UnknownRecord>(
  payload: T,
  runtime: MyApiRuntimeConfig,
): T {
  if (!runtime.enabled) {
    return payload
  }

  const next = { ...payload } as UnknownRecord

  if (Array.isArray(next.tools)) {
    if (runtime.compat.anthropicToolSchemaMode === 'openai-functions') {
      next.tools = next.tools
        .map(tool => normalizeOpenAiFunctionAnthropicToolDefinition(tool))
        .filter((tool): tool is UnknownRecord => !!tool)
    }

    if (runtime.compat.unsupportedToolSchemaKeywords?.length) {
      const unsupportedKeywords = new Set(
        runtime.compat.unsupportedToolSchemaKeywords,
      )
      next.tools = next.tools.map(tool =>
        stripUnsupportedSchemaKeywordsFromTool(tool, unsupportedKeywords),
      )
    }

    if (runtime.compat.stripToolStrictFlag) {
      next.tools = next.tools.map(tool => stripUnsupportedStrictFlag(tool))
    }
  }

  if (runtime.compat.anthropicToolChoiceMode === 'openai-string-modes') {
    next.tool_choice = normalizeOpenAiStringModeAnthropicToolChoice(
      next.tool_choice,
    )
  }

  if (
    runtime.compat.openAiPayloadNormalizationMode === 'moonshot-thinking'
  ) {
    applyMoonshotThinkingCompatibility(next)
  }

  if (next.messages !== undefined) {
    next.messages = applyToolResultNameCompatibility(next.messages, runtime)
  }

  if (runtime.compat.stripReasoningControls) {
    delete next.reasoning
    delete next.reasoningEffort
    delete next.reasoning_effort
  }

  if (runtime.compat.toolStream && next.tool_stream === undefined) {
    next.tool_stream = true
  }

  return next as T
}
