import { describe, expect, it } from 'bun:test'
import { MY_API_PROVIDER_PRESETS } from './registry.js'
import { getMyApiAnthropicBridge, resolveMyApiRuntimeConfig } from './runtime.js'

describe('my-api provider runtime compat', () => {
  it('emits kimi coding anthropic compatibility hints', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'kimi-coding',
    })
    const bridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'kimi-coding',
    })

    expect(runtime.apiFamily).toBe('anthropic-messages')
    expect(runtime.baseUrl).toBe(MY_API_PROVIDER_PRESETS['kimi-coding']?.defaultBaseUrl)
    expect(runtime.compat).toMatchObject({
      requiresOpenAIToolPayload: true,
      anthropicToolSchemaMode: 'openai-functions',
      anthropicToolChoiceMode: 'openai-string-modes',
      openAiPayloadNormalizationMode: 'moonshot-thinking',
      preserveAnthropicThinkingSignatures: false,
    })
    expect(bridge.extraBody).toMatchObject({
      my_api_provider_id: 'kimi-coding',
      my_api_api_family: 'anthropic-messages',
      my_api_requires_openai_tool_payload: true,
      my_api_anthropic_tool_schema_mode: 'openai-functions',
      my_api_anthropic_tool_choice_mode: 'openai-string-modes',
      my_api_openai_payload_normalization_mode: 'moonshot-thinking',
      my_api_preserve_anthropic_thinking_signatures: false,
    })
  })

  it('emits xai schema and payload compatibility hints', () => {
    const bridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'xai',
    })

    expect(bridge.extraBody).toMatchObject({
      my_api_provider_id: 'xai',
      my_api_api_family: 'openai-responses',
      my_api_tool_schema_profile: 'xai',
      my_api_tool_call_arguments_encoding: 'html-entities',
      my_api_strip_tool_strict_flag: true,
      my_api_strip_reasoning_controls: true,
    })
    expect(bridge.extraBody.my_api_unsupported_tool_schema_keywords).toEqual([
      'minLength',
      'maxLength',
      'minItems',
      'maxItems',
      'minContains',
      'maxContains',
    ])
  })

  it('preserves zai tool streaming and deepseek openai payload hints', () => {
    const zaiBridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'zai',
    })
    const deepseekBridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'deepseek',
    })

    expect(zaiBridge.extraBody).toMatchObject({
      my_api_provider_id: 'zai',
      my_api_api_family: 'openai-completions',
      my_api_requires_openai_tool_payload: true,
      tool_stream: true,
    })
    expect(deepseekBridge.extraBody).toMatchObject({
      my_api_provider_id: 'deepseek',
      my_api_api_family: 'openai-completions',
      my_api_requires_openai_tool_payload: true,
      my_api_max_tokens_field: 'max_completion_tokens',
    })
  })

  it('keeps minimax anthropic bridge stable', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'minimax',
    })
    const bridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'minimax',
    })

    expect(runtime.apiFamily).toBe('anthropic-messages')
    expect(runtime.baseUrl).toBe(MY_API_PROVIDER_PRESETS.minimax?.defaultBaseUrl)
    expect(runtime.compat).toMatchObject({
      parallelToolCalls: true,
      maxTokensField: 'max_tokens',
    })
    expect(bridge.extraBody).toMatchObject({
      my_api_provider_id: 'minimax',
      my_api_api_family: 'anthropic-messages',
      parallel_tool_calls: true,
      my_api_max_tokens_field: 'max_tokens',
    })
    expect(bridge.extraBody.my_api_requires_openai_tool_payload).toBeUndefined()
  })

  it('preserves moonshot normalization mode in the bridge', () => {
    const bridge = getMyApiAnthropicBridge({
      enabled: true,
      providerId: 'moonshot',
    })

    expect(bridge.extraBody).toMatchObject({
      my_api_provider_id: 'moonshot',
      my_api_api_family: 'openai-completions',
      my_api_openai_payload_normalization_mode: 'moonshot-thinking',
    })
  })

  it('resolves preset model suggestions and effective default model', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'modelstudio',
    })

    expect(runtime.defaultModel).toBe('qwen3-coder-plus')
    expect(runtime.model).toBeUndefined()
    expect(runtime.suggestedModels).toContain('qwen3-coder-plus')
    expect(runtime.supportsResponseModes).toEqual([
      'disabled',
      'json_object',
      'json_schema',
    ])
  })

  it('downgrades unsupported response modes with warnings', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'bedrock',
      response: {
        mode: 'json_schema',
        strictJson: true,
        jsonSchema: {
          type: 'object',
          properties: {
            ok: { type: 'boolean' },
          },
        },
      },
    })

    expect(runtime.response.mode).toBe('disabled')
    expect(runtime.warnings).toContain(
      '当前 provider 不支持 json_schema，已自动降级为 disabled',
    )
    expect(runtime.warnings).toContain(
      '当前 provider 不支持 strict schema，已忽略 strictJson',
    )
  })

  it('exposes volcengine openclaw model refs as defaults', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'volcengine',
    })

    expect(runtime.defaultModel).toBe('volcengine-plan/ark-code-latest')
    expect(runtime.suggestedModels).toContain('volcengine-plan/ark-code-latest')
    expect(runtime.suggestedModels).toContain('volcengine/deepseek-v3-2-251201')
  })
})
