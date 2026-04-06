import type { MyApiAnthropicBridge, MyApiRuntimeConfig } from '../types.js'
import { transformAnthropicMessagesConfig } from './anthropicMessages.js'
import { transformOpenAiLikeConfig } from './openaiLike.js'

export function transformMyApiConfigForAnthropic(
  config: MyApiRuntimeConfig,
): MyApiAnthropicBridge {
  switch (config.apiFamily) {
    case 'anthropic-messages':
      return transformAnthropicMessagesConfig(config)
    case 'openai-completions':
    case 'openai-responses':
    case 'openai-codex-responses':
    case 'azure-openai-responses':
    case 'github-copilot':
    case 'ollama':
      return transformOpenAiLikeConfig(config)
    case 'google-generative-ai':
    case 'bedrock-converse-stream':
      return {
        ...transformAnthropicMessagesConfig(config),
        appliedWarnings: [
          `当前运行时仍使用 Anthropic SDK，${config.apiFamily} 已按兼容模式映射`,
        ],
      }
    default: {
      const exhaustiveCheck: never = config.apiFamily
      void exhaustiveCheck
      return transformAnthropicMessagesConfig(config)
    }
  }
}
