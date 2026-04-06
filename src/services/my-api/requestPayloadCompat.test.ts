import { describe, expect, it } from 'bun:test'
import { applyMyApiRequestPayloadCompatibility } from './requestPayloadCompat.js'
import { resolveMyApiRuntimeConfig } from './runtime.js'

describe('applyMyApiRequestPayloadCompatibility', () => {
  it('converts anthropic tools and tool_choice for kimi', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'kimi-coding',
    })

    const payload = applyMyApiRequestPayloadCompatibility(
      {
        tools: [
          {
            name: 'write_file',
            description: 'write file',
            input_schema: {
              type: 'object',
              properties: {
                path: { type: 'string' },
              },
            },
          },
        ],
        tool_choice: { type: 'tool', name: 'write_file' },
        thinking: { type: 'enabled', budget_tokens: 1024 },
      },
      runtime,
    )

    expect(payload.tools).toEqual([
      {
        type: 'function',
        function: {
          name: 'write_file',
          description: 'write file',
          parameters: {
            type: 'object',
            properties: {
              path: { type: 'string' },
            },
          },
        },
      },
    ])
    expect(payload.tool_choice).toEqual({
      type: 'function',
      function: { name: 'write_file' },
    })
    expect(payload.thinking).toEqual({ type: 'disabled' })
  })

  it('downgrades moonshot required tool choice when thinking is enabled', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'moonshot',
    })

    const payload = applyMyApiRequestPayloadCompatibility(
      {
        tool_choice: 'required',
        thinking: { type: 'adaptive' },
      },
      runtime,
    )

    expect(payload.tool_choice).toBe('auto')
    expect(payload.thinking).toEqual({ type: 'enabled' })
  })

  it('strips xai unsupported schema keywords and strict flag', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'xai',
    })

    const payload = applyMyApiRequestPayloadCompatibility(
      {
        tools: [
          {
            type: 'function',
            function: {
              name: 'search',
              strict: true,
              parameters: {
                type: 'object',
                properties: {
                  query: {
                    type: 'string',
                    minLength: 2,
                    maxLength: 200,
                  },
                },
                minItems: 1,
              },
            },
          },
        ],
        reasoning: { effort: 'high' },
        reasoningEffort: 'high',
        reasoning_effort: 'high',
      },
      runtime,
    )

    expect(payload.tools).toEqual([
      {
        type: 'function',
        function: {
          name: 'search',
          parameters: {
            type: 'object',
            properties: {
              query: {
                type: 'string',
              },
            },
          },
        },
      },
    ])
    expect(payload.reasoning).toBeUndefined()
    expect(payload.reasoningEffort).toBeUndefined()
    expect(payload.reasoning_effort).toBeUndefined()
  })

  it('injects zai tool_stream by default', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'zai',
    })

    const payload = applyMyApiRequestPayloadCompatibility(
      {
        messages: [],
      },
      runtime,
    )

    expect(payload.tool_stream).toBe(true)
  })

  it('backfills tool_result names when provider requires them', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'openrouter',
      compat: {
        requiresToolResultName: true,
      },
    })

    const payload = applyMyApiRequestPayloadCompatibility(
      {
        messages: [
          {
            role: 'assistant',
            content: [
              {
                type: 'tool_use',
                id: 'toolu_1',
                name: 'ReadFile',
                input: {},
              },
            ],
          },
          {
            role: 'user',
            content: [
              {
                type: 'tool_result',
                tool_use_id: 'toolu_1',
                content: 'ok',
              },
            ],
          },
        ],
      },
      runtime,
    )

    expect(payload.messages).toEqual([
      {
        role: 'assistant',
        content: [
          {
            type: 'tool_use',
            id: 'toolu_1',
            name: 'ReadFile',
            input: {},
          },
        ],
      },
      {
        role: 'user',
        content: [
          {
            type: 'tool_result',
            tool_use_id: 'toolu_1',
            name: 'ReadFile',
            content: 'ok',
          },
        ],
      },
    ])
  })
})
