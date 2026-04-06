import type {
  BetaJSONOutputFormat,
  BetaOutputConfig,
} from '@anthropic-ai/sdk/resources/beta/messages/messages.mjs'
import type {
  MyApiAnthropicBridge,
  MyApiCompatFlags,
  MyApiResponseConfig,
  MyApiResponseMode,
} from './types.js'

function toAnthropicOutputFormat(
  response: MyApiResponseConfig,
): BetaJSONOutputFormat | undefined {
  if (!response.mode || response.mode === 'disabled') return undefined
  if (response.mode === 'json_object') {
    return {
      type: 'json_object',
    }
  }
  if (response.mode === 'json_schema' && response.jsonSchema) {
    return {
      type: 'json_schema',
      name: response.jsonSchemaName ?? 'my_api_schema',
      schema: response.jsonSchema,
    }
  }
  return undefined
}

export function buildResponseModeWarnings(
  response: MyApiResponseConfig,
  supportsModes: readonly MyApiResponseMode[],
  compat?: MyApiCompatFlags,
): string[] {
  const mode = response.mode ?? 'disabled'
  const warnings: string[] = []
  if (!supportsModes.includes(mode)) {
    warnings.push(`当前 provider 不支持 ${mode}，已自动降级为 disabled`)
  }
  if (
    response.mode === 'json_schema' &&
    response.strictJson === true &&
    compat?.supportsStrictMode === false
  ) {
    warnings.push('当前 provider 不支持 strict schema，已忽略 strictJson')
  }
  if (response.mode === 'json_schema' && !response.jsonSchema) {
    warnings.push('已启用 json_schema，但尚未配置 schema 内容')
  }
  return warnings
}

export function mergeOutputConfigWithResponseMode(
  base: BetaOutputConfig,
  response: MyApiResponseConfig,
  compat?: MyApiCompatFlags,
): BetaOutputConfig {
  const next: BetaOutputConfig = { ...base }
  if (
    response.mode === 'json_schema' &&
    response.jsonSchema &&
    response.strictJson !== undefined &&
    compat?.supportsStrictMode !== false &&
    next.schema_strict === undefined
  ) {
    next.schema_strict = response.strictJson
  }
  return next
}

export function buildAnthropicResponseBridge(
  response: MyApiResponseConfig,
  supportsModes: readonly MyApiResponseMode[] = ['disabled', 'json_object', 'json_schema'],
  compat?: MyApiCompatFlags,
): MyApiAnthropicBridge {
  const mode = response.mode ?? 'disabled'
  const warnings = buildResponseModeWarnings(response, supportsModes, compat)
  const effectiveResponse =
    supportsModes.includes(mode) ? { ...response, mode } : { ...response, mode: 'disabled' as const }
  const outputFormat = toAnthropicOutputFormat(effectiveResponse)
  return {
    outputFormat,
    extraBody: {},
    appliedWarnings: warnings,
  }
}
