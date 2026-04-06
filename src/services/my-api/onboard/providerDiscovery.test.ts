import { describe, expect, it } from 'bun:test'
import { discoverMyApiProviderChoices } from './providerDiscovery.js'

describe('discoverMyApiProviderChoices', () => {
  it('uses openclaw-style provider groups instead of regional buckets', () => {
    const discovered = discoverMyApiProviderChoices([])

    expect(discovered.groups.map(group => group.label)).toContain('OpenAI')
    expect(discovered.groups.map(group => group.label)).toContain('Google')
    expect(discovered.groups.map(group => group.label)).toContain('MiniMax')
    expect(discovered.groups.map(group => group.label)).toContain('Z.AI')
    expect(discovered.groups.map(group => group.label)).toContain(
      'Moonshot AI (Kimi K2.5)',
    )
    expect(discovered.groups.map(group => group.label)).toContain(
      'Qwen (Alibaba Cloud Model Studio)',
    )
    expect(discovered.groups.map(group => group.label)).not.toContain(
      'China and regional providers',
    )
    expect(discovered.groups.map(group => group.label)).not.toContain(
      'Global API providers',
    )
    expect(discovered.groups.map(group => group.label)).not.toContain(
      'Official providers',
    )
    expect(discovered.groups.map(group => group.label)).not.toContain(
      'Gateways and self-hosted',
    )

    const moonshotGroup = discovered.groups.find(
      group => group.label === 'Moonshot AI (Kimi K2.5)',
    )
    expect(moonshotGroup?.options.map(option => option.label)).toEqual([
      'Moonshot API key (.ai)',
      'Moonshot API key (.cn)',
      'Kimi Code API key (subscription)',
    ])

    const modelStudioGroup = discovered.groups.find(
      group => group.label === 'Qwen (Alibaba Cloud Model Studio)',
    )
    expect(modelStudioGroup?.options.map(option => option.label)).toEqual([
      'Standard API Key for China (pay-as-you-go)',
      'Standard API Key for Global/Intl (pay-as-you-go)',
      'Coding Plan API Key for China (subscription)',
      'Coding Plan API Key for Global/Intl (subscription)',
    ])
    expect(
      modelStudioGroup?.options.find(
        option => option.id === 'modelstudio-api-key',
      )?.suggestedModels,
    ).toContain('qwen3-coder-plus')
  })

  it('retains advanced compat flags from plugin-provided options', () => {
    const plugin = {
      name: 'custom-provider-pack',
      manifest: {
        myApi: {
          providers: [
            {
              id: 'plugin:kimi-enterprise',
              label: 'Kimi Enterprise',
              providerId: 'kimi',
              apiFamily: 'anthropic-messages',
              baseUrl: 'https://kimi.example.test/anthropic',
              apiKeyEnv: 'KIMI_ENTERPRISE_API_KEY',
              defaultModel: 'kimi-k2-enterprise',
              suggestedModels: ['kimi-k2-enterprise', 'kimi-k2-enterprise-fast'],
              supportsResponseModes: ['disabled', 'json_object', 'json_schema'],
              compatDefaults: {
                requiresOpenAIToolPayload: true,
                anthropicToolSchemaMode: 'openai-functions',
                anthropicToolChoiceMode: 'openai-string-modes',
                openAiPayloadNormalizationMode: 'moonshot-thinking',
                preserveAnthropicThinkingSignatures: false,
                toolStream: true,
              },
              group: {
                id: 'plugin-kimi',
                label: 'Plugin Kimi',
              },
            },
          ],
        },
      },
    } as never

    const discovered = discoverMyApiProviderChoices([plugin])
    const option = discovered.all.find(item => item.id === 'plugin:kimi-enterprise')

    expect(option).toBeDefined()
    expect(option?.compatDefaults).toMatchObject({
      requiresOpenAIToolPayload: true,
      anthropicToolSchemaMode: 'openai-functions',
      anthropicToolChoiceMode: 'openai-string-modes',
      openAiPayloadNormalizationMode: 'moonshot-thinking',
      preserveAnthropicThinkingSignatures: false,
      toolStream: true,
    })
    expect(option?.defaultModel).toBe('kimi-k2-enterprise')
    expect(option?.suggestedModels).toEqual([
      'kimi-k2-enterprise',
      'kimi-k2-enterprise-fast',
    ])
    expect(option?.supportsResponseModes).toEqual([
      'disabled',
      'json_object',
      'json_schema',
    ])
  })
})
