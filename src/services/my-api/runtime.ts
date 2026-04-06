import { getInitialSettings } from '../../utils/settings/settings.js'
import { mergeMyApiCompat } from './compat.js'
import { getMyApiPreset } from './registry.js'
import { buildResponseModeWarnings } from './response-format.js'
import { transformMyApiConfigForAnthropic } from './transformers/index.js'
import type {
  MyApiAnthropicBridge,
  MyApiResponseMode,
  MyApiRuntimeConfig,
  MyApiResponseConfig,
  MyApiSettings,
} from './types.js'

function defaultRuntimeConfig(): MyApiRuntimeConfig {
  return {
    enabled: false,
    providerId: 'anthropic',
    apiFamily: 'anthropic-messages',
    suggestedModels: [],
    supportsResponseModes: ['disabled', 'json_object', 'json_schema'],
    response: { mode: 'disabled' },
    compat: mergeMyApiCompat('anthropic-messages'),
    warnings: [],
  }
}

function resolveRuntimeApiKey(
  myApi: MyApiSettings | undefined,
  envName: string | undefined,
): string | undefined {
  if (myApi?.apiKey && myApi.apiKey.trim()) {
    return myApi.apiKey.trim()
  }
  if (envName) {
    const envValue = process.env[envName]
    if (envValue && envValue.trim()) {
      return envValue.trim()
    }
  }
  return undefined
}

function normalizeRuntimeBaseUrl(
  providerId: string,
  rawBaseUrl: string | undefined,
): string | undefined {
  const base = rawBaseUrl?.trim()
  if (!base) return undefined
  if (providerId === 'google') {
    const noTrailing = base.replace(/\/+$/, '')
    return /\/v1beta$/i.test(noTrailing) ? noTrailing : `${noTrailing}/v1beta`
  }
  return base
}

function resolveResponseConfig(
  myApi: MyApiSettings | undefined,
  supportsResponseModes: readonly MyApiResponseMode[],
  compat: MyApiRuntimeConfig['compat'],
): { response: MyApiResponseConfig; warnings: string[] } {
  const response: MyApiResponseConfig = {
    mode: myApi?.response?.mode ?? 'disabled',
    strictJson: myApi?.response?.strictJson,
    jsonSchemaName: myApi?.response?.jsonSchemaName,
    jsonSchema: myApi?.response?.jsonSchema,
  }
  const warnings = buildResponseModeWarnings(response, supportsResponseModes, compat)
  return {
    response: supportsResponseModes.includes(response.mode)
      ? response
      : { ...response, mode: 'disabled' },
    warnings,
  }
}

export function resolveMyApiRuntimeConfig(
  myApi?: MyApiSettings,
): MyApiRuntimeConfig {
  const base = defaultRuntimeConfig()
  if (!myApi || myApi.enabled === false) return base

  const providerId = myApi.providerId ?? 'anthropic'
  const preset = getMyApiPreset(providerId)
  const apiFamily = myApi.apiFamily ?? preset?.family ?? 'anthropic-messages'
  const compat = mergeMyApiCompat(apiFamily, {
    ...(preset?.compatDefaults ?? {}),
    ...(myApi.compat ?? {}),
  })
  const apiKeyEnv = myApi.apiKeyEnv ?? preset?.apiKeyEnv
  const supportsResponseModes = [...(preset?.supportsResponseModes ?? base.supportsResponseModes)]
  const { response, warnings } = resolveResponseConfig(
    myApi,
    supportsResponseModes,
    compat,
  )

  return {
    enabled: true,
    providerId,
    apiFamily,
    model: myApi.model,
    baseUrl: normalizeRuntimeBaseUrl(providerId, myApi.baseUrl ?? preset?.defaultBaseUrl),
    apiKey: myApi.apiKey,
    apiKeyEnv,
    resolvedApiKey: resolveRuntimeApiKey(myApi, apiKeyEnv),
    defaultModel: preset?.defaultModel,
    suggestedModels: [...(preset?.suggestedModels ?? [])],
    supportsResponseModes,
    response,
    compat,
    headers: preset?.headers ? { ...preset.headers } : undefined,
    warnings,
  }
}

export function getMyApiRuntimeFromSettings(): MyApiRuntimeConfig {
  return resolveMyApiRuntimeConfig(getInitialSettings().myApi)
}

export function getMyApiAnthropicBridgeFromRuntime(
  runtime: MyApiRuntimeConfig,
): MyApiAnthropicBridge {
  if (!runtime.enabled) {
    return {
      outputFormat: undefined,
      extraBody: {},
      appliedWarnings: [],
    }
  }
  const bridge = transformMyApiConfigForAnthropic(runtime)
  return {
    ...bridge,
    appliedWarnings: [...runtime.warnings, ...bridge.appliedWarnings],
  }
}

export function getMyApiAnthropicBridge(
  myApi?: MyApiSettings,
): MyApiAnthropicBridge {
  return getMyApiAnthropicBridgeFromRuntime(resolveMyApiRuntimeConfig(myApi))
}
