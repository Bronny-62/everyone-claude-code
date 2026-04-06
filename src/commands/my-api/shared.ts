import { getMyApiPreset, MY_API_PROVIDER_PRESETS } from '../../services/my-api/registry.js'
import { normalizeApiKeyInput } from '../../services/my-api/onboard/apiKeyInput.js'
import { resolveMyApiRuntimeConfig } from '../../services/my-api/runtime.js'
import {
  MY_API_FAMILIES,
  type MyApiModelSuggestion,
  MY_API_PROVIDER_IDS,
  MY_API_RESPONSE_MODES,
  type MyApiResponseMode,
  type MyApiSettings,
} from '../../services/my-api/types.js'
import { updateSettingsForSource } from '../../utils/settings/settings.js'

export const HELP_TEXT = [
  '用法:',
  '  /my-api',
  '  /my-api setup',
  '  /my-api status',
  '  /my-api enable|disable',
  '  /my-api preset <providerId>',
  '  /my-api family <apiFamily>',
  '  /my-api model <modelName|default|clear>',
  '  /my-api models',
  '  /my-api base-url <url|default>',
  '  /my-api api-key <value|clear>',
  '  /my-api api-key-env <envName|clear>',
  '  /my-api response <disabled|json_object|json_schema>',
  '  /my-api response-strict <true|false|default>',
  '  /my-api schema <json>',
  '  /my-api schema-name <name|clear>',
  '  /my-api list-presets',
  '  /my-api clear',
  '',
  `providers: ${MY_API_PROVIDER_IDS.join(', ')}`,
  `families: ${MY_API_FAMILIES.join(', ')}`,
  `response: ${MY_API_RESPONSE_MODES.join(', ')}`,
].join('\n')

function parseBooleanish(value: string): boolean | undefined {
  const normalized = value.trim().toLowerCase()
  if (['true', '1', 'yes', 'on', 'strict'].includes(normalized)) return true
  if (['false', '0', 'no', 'off', 'loose'].includes(normalized)) return false
  return undefined
}

function formatSuggestedModels(models: MyApiModelSuggestion[]): string {
  if (models.length === 0) return '(no preset suggestions)'
  return models
    .map(model => (typeof model === 'string' ? model : model.name ?? model.id))
    .join(', ')
}

export function renderStatus(config?: MyApiSettings): string {
  if (!config || config.enabled === false) {
    return 'my-api: disabled'
  }

  const runtime = resolveMyApiRuntimeConfig(config)
  const hasApiKey = Boolean(runtime.resolvedApiKey)
  const lines = [
    'my-api: enabled',
    `provider: ${runtime.providerId}`,
    `family: ${runtime.apiFamily}`,
    `model: ${config.model ?? '(follow main model)'}`,
    `provider.defaultModel: ${runtime.defaultModel ?? '(none)'}`,
    `baseUrl: ${runtime.baseUrl ?? '(provider default)'}`,
    `apiKey: ${hasApiKey ? '(configured)' : '(not set)'}`,
    `apiKeyEnv: ${runtime.apiKeyEnv ?? '(not set)'}`,
    `response.mode: ${runtime.response.mode}`,
    `response.strictJson: ${runtime.response.strictJson ?? false}`,
    `response.supportedModes: ${runtime.supportsResponseModes.join(', ')}`,
    `suggestedModels: ${formatSuggestedModels(runtime.suggestedModels)}`,
  ]
  if (runtime.warnings.length > 0) {
    lines.push(`warnings: ${runtime.warnings.join(' | ')}`)
  }
  return lines.join('\n')
}

export function updateMyApiConfig(next: MyApiSettings): string {
  const result = updateSettingsForSource('userSettings', {
    myApi: next,
  })
  if (result.error) {
    return `更新 my-api 失败: ${result.error.message}`
  }
  void import('../../utils/settings/changeDetector.js').then(
    ({ settingsChangeDetector }) =>
      settingsChangeDetector.notifyChange('userSettings'),
  )
  return `已更新 my-api 配置\n${renderStatus(next)}`
}

export function handleMyApiTextCommand(
  rawArgs: string,
  current: MyApiSettings,
): string {
  if (!rawArgs || rawArgs === 'help' || rawArgs === '-h' || rawArgs === '--help') {
    return HELP_TEXT
  }

  const [action, ...rest] = rawArgs.split(/\s+/)

  if (action === 'status') return renderStatus(current)

  if (action === 'clear') {
    return updateMyApiConfig({ enabled: false })
  }

  if (action === 'enable') {
    return updateMyApiConfig({ ...current, enabled: true })
  }

  if (action === 'disable') {
    return updateMyApiConfig({ ...current, enabled: false })
  }

  if (action === 'preset') {
    const providerId = rest[0]
    if (!providerId || !MY_API_PROVIDER_IDS.includes(providerId as never)) {
      return `无效 providerId: ${providerId ?? '(empty)'}\n${HELP_TEXT}`
    }
    const preset = getMyApiPreset(providerId)
    if (!preset) return `未找到 preset: ${providerId}`

    return updateMyApiConfig({
      ...current,
      enabled: true,
      providerId: preset.id,
      apiFamily: preset.family,
      baseUrl: preset.defaultBaseUrl,
      apiKeyEnv: preset.id === 'custom' ? undefined : preset.apiKeyEnv ?? current.apiKeyEnv,
      model: current.providerId === preset.id ? current.model : preset.defaultModel,
      compat: {
        ...preset.compatDefaults,
      },
    })
  }

  if (action === 'family') {
    const family = rest[0]
    if (!family || !MY_API_FAMILIES.includes(family as never)) {
      return `无效 apiFamily: ${family ?? '(empty)'}\n${HELP_TEXT}`
    }
    return updateMyApiConfig({
      ...current,
      enabled: true,
      apiFamily: family as MyApiSettings['apiFamily'],
    })
  }

  if (action === 'model') {
    const model = rest.join(' ').trim()
    if (!model) return 'model 不能为空'
    if (model === 'clear' || model === 'default' || model === 'follow-main') {
      return updateMyApiConfig({ ...current, enabled: true, model: undefined })
    }
    return updateMyApiConfig({ ...current, enabled: true, model })
  }

  if (action === 'models') {
    const runtime = resolveMyApiRuntimeConfig(current)
    const lines = [
      `provider: ${runtime.providerId}`,
      `family: ${runtime.apiFamily}`,
      `defaultModel: ${runtime.defaultModel ?? '(none)'}`,
      `suggestedModels: ${formatSuggestedModels(runtime.suggestedModels)}`,
    ]
    return lines.join('\n')
  }

  if (action === 'base-url') {
    const value = rest.join(' ').trim()
    if (!value) return 'base-url 不能为空'
    return updateMyApiConfig({
      ...current,
      enabled: true,
      baseUrl: value === 'default' ? undefined : value,
    })
  }

  if (action === 'api-key') {
    const raw = rest.join(' ').trim()
    if (!raw) return 'api-key 不能为空'
    if (raw === 'clear') {
      return updateMyApiConfig({
        ...current,
        enabled: true,
        apiKey: undefined,
      })
    }
    const apiKey = normalizeApiKeyInput(raw)
    if (!apiKey) return 'api-key 不能为空'
    return updateMyApiConfig({
      ...current,
      enabled: true,
      apiKey,
    })
  }

  if (action === 'api-key-env') {
    const envName = rest.join(' ').trim()
    if (!envName) return 'api-key-env 不能为空'
    return updateMyApiConfig({
      ...current,
      enabled: true,
      apiKeyEnv:
        envName === 'clear' || envName === 'default' ? undefined : envName,
    })
  }

  if (action === 'response') {
    const mode = rest[0]
    if (!mode || !MY_API_RESPONSE_MODES.includes(mode as never)) {
      return `无效 response mode: ${mode ?? '(empty)'}\n${HELP_TEXT}`
    }
    return updateMyApiConfig({
      ...current,
      enabled: true,
      response: {
        ...(current.response ?? {}),
        mode: mode as MyApiResponseMode,
      },
    })
  }

  if (action === 'response-strict') {
    const raw = rest[0]
    if (!raw) return 'response-strict 不能为空'
    if (raw === 'default' || raw === 'clear') {
      return updateMyApiConfig({
        ...current,
        enabled: true,
        response: {
          ...(current.response ?? {}),
          strictJson: undefined,
        },
      })
    }
    const strict = parseBooleanish(raw)
    if (strict === undefined) {
      return 'response-strict 必须为 true|false|default'
    }
    return updateMyApiConfig({
      ...current,
      enabled: true,
      response: {
        ...(current.response ?? {}),
        strictJson: strict,
      },
    })
  }

  if (action === 'schema') {
    const jsonText = rawArgs.slice('schema'.length).trim()
    if (!jsonText) return 'schema 参数不能为空，必须传入 JSON 对象'
    try {
      const schema = JSON.parse(jsonText)
      if (!schema || typeof schema !== 'object' || Array.isArray(schema)) {
        return 'schema 必须是 JSON 对象'
      }
      return updateMyApiConfig({
        ...current,
        enabled: true,
        response: {
          ...(current.response ?? {}),
          mode: 'json_schema',
          jsonSchema: schema as Record<string, unknown>,
        },
      })
    } catch (error) {
      return `schema JSON 解析失败: ${(error as Error).message}`
    }
  }

  if (action === 'schema-name') {
    const schemaName = rest.join(' ').trim()
    if (!schemaName) return 'schema-name 不能为空'
    return updateMyApiConfig({
      ...current,
      enabled: true,
      response: {
        ...(current.response ?? {}),
        jsonSchemaName:
          schemaName === 'clear' || schemaName === 'default' ? undefined : schemaName,
      },
    })
  }

  if (action === 'list-presets') {
    return Object.values(MY_API_PROVIDER_PRESETS)
      .map(
        p => `${p.id.padEnd(14)} ${p.family.padEnd(24)} ${p.defaultBaseUrl ?? ''}`,
      )
      .join('\n')
  }

  return `未知命令: ${action}\n\n${HELP_TEXT}`
}

