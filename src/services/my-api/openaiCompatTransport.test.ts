import { describe, expect, it } from 'bun:test'
import {
  buildOpenAICompatPayload,
  executeOpenAICompatRequest,
  shouldUseOpenAICompatTransport,
} from './openaiCompatTransport.js'
import { resolveMyApiRuntimeConfig } from './runtime.js'

describe('openaiCompatTransport', () => {
  it('maps anthropic-style params into openai chat completions payload', () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'modelstudio',
      apiKey: 'test-key',
      model: 'glm-5',
    })

    const payload = buildOpenAICompatPayload(
      {
        model: 'glm-5',
        max_tokens: 4096,
        messages: [
          {
            role: 'assistant',
            content: [
              {
                type: 'tool_use',
                id: 'toolu_1',
                name: 'ReadFile',
                input: { path: 'README.md' },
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
              {
                type: 'text',
                text: '继续',
              },
            ],
          },
        ],
        system: [{ type: 'text', text: 'system prompt' }],
        tools: [
          {
            name: 'ReadFile',
            description: 'read file',
            input_schema: {
              type: 'object',
              properties: {
                path: { type: 'string' },
              },
            },
          },
        ],
        tool_choice: { type: 'tool', name: 'ReadFile' },
      },
      runtime,
    )

    expect(payload.model).toBe('glm-5')
    expect(payload.max_completion_tokens).toBe(4096)
    expect(payload.messages).toEqual([
      {
        role: 'system',
        content: 'system prompt',
      },
      {
        role: 'assistant',
        content: null,
        tool_calls: [
          {
            id: 'toolu_1',
            type: 'function',
            function: {
              name: 'ReadFile',
              arguments: '{"path":"README.md"}',
            },
          },
        ],
      },
      {
        role: 'tool',
        tool_call_id: 'toolu_1',
        content: 'ok',
      },
      {
        role: 'user',
        content: '继续',
      },
    ])
    expect(payload.tools).toEqual([
      {
        type: 'function',
        function: {
          name: 'ReadFile',
          description: 'read file',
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
      function: { name: 'ReadFile' },
    })
  })

  it('parses streaming openai chunks into final assistant blocks', async () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'modelstudio',
      apiKey: 'test-key',
      model: 'glm-5',
    })

    let requestUrl = ''
    let authHeader = ''
    const result = await executeOpenAICompatRequest({
      request: {
        model: 'glm-5',
        max_tokens: 1024,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
      },
      runtime,
      signal: new AbortController().signal,
      fetchOverride: async (input, init) => {
        requestUrl = String(input)
        authHeader = String((init?.headers as Record<string, string>).authorization)
        const sseBody = [
          {
            id: 'req_1',
            model: 'glm-5',
            choices: [{ delta: { content: 'Hello ' } }],
          },
          {
            choices: [
              {
                delta: {
                  content: 'world',
                  tool_calls: [
                    {
                      index: 0,
                      id: 'call_1',
                      function: {
                        name: 'ReadFile',
                        arguments: '{"path":"README',
                      },
                    },
                  ],
                },
              },
            ],
          },
          {
            choices: [
              {
                delta: {
                  tool_calls: [
                    {
                      index: 0,
                      function: {
                        arguments: ' .md"}',
                      },
                    },
                  ],
                },
                finish_reason: 'tool_calls',
              },
            ],
            usage: {
              prompt_tokens: 12,
              completion_tokens: 8,
            },
          },
        ]
        return new Response(
          [
            ...sseBody.map(chunk => `data: ${JSON.stringify(chunk)}`),
            'data: [DONE]',
            '',
          ].join('\n\n'),
          {
            status: 200,
            headers: {
              'content-type': 'text/event-stream',
              'x-request-id': 'req_1',
            },
          },
        )
      },
    })

    expect(requestUrl).toBe(`${runtime.baseUrl}/chat/completions`)
    expect(authHeader).toBe('Bearer test-key')
    expect(result.requestId).toBe('req_1')
    expect(result.model).toBe('glm-5')
    expect(result.stopReason).toBe('tool_use')
    expect(result.usage.input_tokens).toBe(12)
    expect(result.usage.output_tokens).toBe(8)
    expect(result.content).toEqual([
      {
        type: 'text',
        text: 'Hello world',
        citations: [],
      },
      {
        type: 'tool_use',
        id: 'call_1',
        name: 'ReadFile',
        input: '{"path":"README .md"}',
      },
    ])
  })

  it('uses api-key header for azure-openai and deployment path', async () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'azure-openai',
      apiKey: 'azure-key',
      baseUrl: 'https://example.openai.azure.com',
      compat: {
        azureDeployment: 'my-gpt5',
      },
      model: 'gpt-5.4',
    })

    let requestUrl = ''
    let apiKeyHeader = ''
    await executeOpenAICompatRequest({
      request: {
        model: 'gpt-5.4',
        max_tokens: 1024,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
      },
      runtime,
      signal: new AbortController().signal,
      fetchOverride: async (input, init) => {
        requestUrl = String(input)
        apiKeyHeader = String((init?.headers as Record<string, string>)['api-key'])
        return new Response(
          JSON.stringify({
            id: 'res_1',
            model: 'gpt-5.4',
            choices: [
              {
                finish_reason: 'stop',
                message: { content: 'ok' },
              },
            ],
            usage: { prompt_tokens: 1, completion_tokens: 1 },
          }),
          {
            status: 200,
            headers: {
              'content-type': 'application/json',
            },
          },
        )
      },
    })

    expect(requestUrl).toContain('/openai/deployments/my-gpt5/chat/completions')
    expect(requestUrl).toContain('api-version=')
    expect(apiKeyHeader).toBe('azure-key')
  })

  it('upgrades openai-completions on api.openai.com to responses endpoint', async () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'openai',
      apiFamily: 'openai-completions',
      apiKey: 'test-key',
      baseUrl: 'https://api.openai.com/v1',
      model: 'gpt-5.4',
    })

    let requestUrl = ''
    await executeOpenAICompatRequest({
      request: {
        model: 'gpt-5.4',
        max_tokens: 256,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
      },
      runtime,
      signal: new AbortController().signal,
      fetchOverride: async (input, init) => {
        requestUrl = String(input)
        expect(String((init?.headers as Record<string, string>).authorization)).toBe(
          'Bearer test-key',
        )
        return new Response(
          JSON.stringify({
            id: 'chatcmpl_1',
            model: 'gpt-5.4',
            choices: [
              {
                finish_reason: 'stop',
                message: { content: 'ok' },
              },
            ],
            usage: { prompt_tokens: 1, completion_tokens: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      },
    })

    expect(requestUrl).toBe('https://api.openai.com/v1/responses')
  })

  it('routes volcengine-plan model refs to coding endpoint and strips prefix', async () => {
    const runtime = resolveMyApiRuntimeConfig({
      enabled: true,
      providerId: 'volcengine',
      apiKey: 'test-key',
      model: 'volcengine-plan/ark-code-latest',
    })

    let requestUrl = ''
    let requestModel = ''
    await executeOpenAICompatRequest({
      request: {
        model: 'volcengine-plan/ark-code-latest',
        max_tokens: 256,
        messages: [{ role: 'user', content: [{ type: 'text', text: 'hi' }] }],
      },
      runtime,
      signal: new AbortController().signal,
      fetchOverride: async (input, init) => {
        requestUrl = String(input)
        requestModel = String(JSON.parse(String(init?.body)).model)
        return new Response(
          JSON.stringify({
            id: 'chatcmpl_1',
            model: 'ark-code-latest',
            choices: [
              {
                finish_reason: 'stop',
                message: { content: 'ok' },
              },
            ],
            usage: { prompt_tokens: 1, completion_tokens: 1 },
          }),
          { status: 200, headers: { 'content-type': 'application/json' } },
        )
      },
    })

    expect(requestUrl).toBe('https://ark.cn-beijing.volces.com/api/coding/v3/chat/completions')
    expect(requestModel).toBe('ark-code-latest')
  })

  it('only enables compat transport for openai-like families', () => {
    expect(
      shouldUseOpenAICompatTransport(
        resolveMyApiRuntimeConfig({
          enabled: true,
          providerId: 'modelstudio',
        }),
      ),
    ).toBe(true)
    expect(
      shouldUseOpenAICompatTransport(
        resolveMyApiRuntimeConfig({
          enabled: true,
          providerId: 'anthropic',
        }),
      ),
    ).toBe(false)
  })
})
