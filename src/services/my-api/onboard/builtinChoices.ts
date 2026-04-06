import { getMyApiPreset } from '../registry.js'
import type { MyApiProviderId } from '../types.js'
import type { MyApiProviderChoice, MyApiProviderGroup } from './types.js'

type BuiltinChoiceSpec = {
  id: string
  label: string
  providerId: MyApiProviderId
  hint?: string
  baseUrl?: string
  group: MyApiProviderGroup
}

function buildChoice(spec: BuiltinChoiceSpec): MyApiProviderChoice {
  const preset = getMyApiPreset(spec.providerId)
  if (!preset) {
    throw new Error(`Missing my-api preset for ${spec.providerId}`)
  }

  return {
    id: spec.id,
    label: spec.label,
    hint: spec.hint,
    providerId: spec.providerId,
    apiFamily: preset.family,
    baseUrl: spec.baseUrl ?? preset.defaultBaseUrl,
    apiKeyEnv: preset.apiKeyEnv,
    defaultModel: preset.defaultModel,
    suggestedModels: preset.suggestedModels,
    supportsResponseModes: preset.supportsResponseModes,
    compatDefaults: preset.compatDefaults,
    source: 'preset',
    group: spec.group,
  }
}

const anthropicGroup = {
  id: 'anthropic',
  label: 'Anthropic',
  hint: 'Claude CLI + setup-token + API key',
} satisfies MyApiProviderGroup

const openAiGroup = {
  id: 'openai',
  label: 'OpenAI',
  hint: 'Codex OAuth + API key',
} satisfies MyApiProviderGroup

const googleGroup = {
  id: 'google',
  label: 'Google',
  hint: 'Gemini API key + OAuth',
} satisfies MyApiProviderGroup

const moonshotGroup = {
  id: 'moonshot',
  label: 'Moonshot AI (Kimi K2.5)',
  hint: 'Kimi K2.5',
} satisfies MyApiProviderGroup

const modelstudioGroup = {
  id: 'modelstudio',
  label: 'Qwen (Alibaba Cloud Model Studio)',
  hint: 'Standard / Coding Plan (CN / Global)',
} satisfies MyApiProviderGroup

const minimaxGroup = {
  id: 'minimax',
  label: 'MiniMax',
  hint: 'M2.7 (recommended)',
} satisfies MyApiProviderGroup

const zaiGroup = {
  id: 'zai',
  label: 'Z.AI',
  hint: 'GLM Coding Plan / Global / CN',
} satisfies MyApiProviderGroup

const customGroup = {
  id: 'custom',
  label: 'Custom Provider',
  hint: 'Any OpenAI-compatible endpoint',
} satisfies MyApiProviderGroup

export const BUILTIN_MY_API_PROVIDER_CHOICES: MyApiProviderChoice[] = [
  buildChoice({
    id: 'anthropic-api-key',
    label: 'Anthropic API key',
    providerId: 'anthropic',
    group: anthropicGroup,
  }),
  buildChoice({
    id: 'anthropic-vertex',
    label: 'Anthropic Vertex',
    providerId: 'anthropic-vertex',
    group: {
      id: 'anthropic-vertex',
      label: 'Anthropic Vertex',
    },
  }),
  buildChoice({
    id: 'anthropic-vertex-global',
    label: 'Anthropic Vertex (global)',
    hint: 'Endpoint: aiplatform.googleapis.com',
    providerId: 'anthropic-vertex',
    baseUrl: 'https://aiplatform.googleapis.com',
    group: {
      id: 'anthropic-vertex',
      label: 'Anthropic Vertex',
    },
  }),
  buildChoice({
    id: 'openai-api-key',
    label: 'OpenAI API key',
    providerId: 'openai',
    group: openAiGroup,
  }),
  buildChoice({
    id: 'azure-openai-api-key',
    label: 'Azure OpenAI API key',
    providerId: 'azure-openai',
    hint: '输入 endpoint + deployment',
    group: {
      id: 'azure-openai',
      label: 'Azure OpenAI',
    },
  }),
  buildChoice({
    id: 'google-gemini-api-key',
    label: 'Google Gemini API key',
    providerId: 'google',
    group: googleGroup,
  }),
  buildChoice({
    id: 'google-gemini-api-key-v1',
    label: 'Google Gemini API key (v1 endpoint)',
    providerId: 'google',
    baseUrl: 'https://generativelanguage.googleapis.com/v1',
    group: googleGroup,
  }),
  buildChoice({
    id: 'amazon-bedrock',
    label: 'Amazon Bedrock',
    providerId: 'bedrock',
    group: {
      id: 'bedrock',
      label: 'Amazon Bedrock',
    },
  }),
  buildChoice({
    id: 'amazon-bedrock-us-west-2',
    label: 'Amazon Bedrock (us-west-2)',
    providerId: 'bedrock',
    baseUrl: 'https://bedrock-runtime.us-west-2.amazonaws.com',
    group: {
      id: 'bedrock',
      label: 'Amazon Bedrock',
    },
  }),
  buildChoice({
    id: 'github-copilot',
    label: 'GitHub Copilot token',
    providerId: 'github-copilot',
    group: {
      id: 'github-copilot',
      label: 'GitHub Copilot',
    },
  }),
  buildChoice({
    id: 'xai-api-key',
    label: 'xAI API key',
    providerId: 'xai',
    group: {
      id: 'xai',
      label: 'xAI (Grok)',
      hint: 'API key',
    },
  }),
  buildChoice({
    id: 'openrouter-api-key',
    label: 'OpenRouter API key',
    providerId: 'openrouter',
    group: {
      id: 'openrouter',
      label: 'OpenRouter',
      hint: 'API key',
    },
  }),
  buildChoice({
    id: 'groq-api-key',
    label: 'Groq API key',
    providerId: 'groq',
    group: {
      id: 'groq',
      label: 'Groq',
    },
  }),
  buildChoice({
    id: 'mistral-api-key',
    label: 'Mistral API key',
    providerId: 'mistral',
    group: {
      id: 'mistral',
      label: 'Mistral AI',
    },
  }),
  buildChoice({
    id: 'moonshot-api-key',
    label: 'Moonshot API key (.ai)',
    providerId: 'moonshot',
    group: moonshotGroup,
  }),
  buildChoice({
    id: 'moonshot-api-key-cn',
    label: 'Moonshot API key (.cn)',
    providerId: 'moonshot',
    baseUrl: 'https://api.moonshot.cn/v1',
    group: moonshotGroup,
  }),
  buildChoice({
    id: 'kimi-code-api-key',
    label: 'Kimi Code API key (subscription)',
    providerId: 'kimi',
    group: moonshotGroup,
  }),
  buildChoice({
    id: 'zai-api-key',
    label: 'Z.AI API key',
    providerId: 'zai',
    group: zaiGroup,
  }),
  buildChoice({
    id: 'zai-coding-global',
    label: 'Coding-Plan-Global',
    hint: 'GLM Coding Plan Global (api.z.ai)',
    providerId: 'zai',
    baseUrl: 'https://api.z.ai/api/coding/paas/v4',
    group: zaiGroup,
  }),
  buildChoice({
    id: 'zai-coding-cn',
    label: 'Coding-Plan-CN',
    hint: 'GLM Coding Plan CN (open.bigmodel.cn)',
    providerId: 'zai',
    baseUrl: 'https://open.bigmodel.cn/api/coding/paas/v4',
    group: zaiGroup,
  }),
  buildChoice({
    id: 'zai-global',
    label: 'Global',
    hint: 'Z.AI Global (api.z.ai)',
    providerId: 'zai',
    baseUrl: 'https://api.z.ai/api/paas/v4',
    group: zaiGroup,
  }),
  buildChoice({
    id: 'zai-cn',
    label: 'CN',
    hint: 'Z.AI CN (open.bigmodel.cn)',
    providerId: 'zai',
    baseUrl: 'https://open.bigmodel.cn/api/paas/v4',
    group: zaiGroup,
  }),
  buildChoice({
    id: 'minimax-global-api',
    label: 'MiniMax API key (Global)',
    hint: 'Global endpoint - api.minimax.io',
    providerId: 'minimax',
    baseUrl: 'https://api.minimax.io/anthropic',
    group: minimaxGroup,
  }),
  buildChoice({
    id: 'minimax-cn-api',
    label: 'MiniMax API key (CN)',
    hint: 'CN endpoint - api.minimaxi.com',
    providerId: 'minimax',
    baseUrl: 'https://api.minimaxi.com/anthropic',
    group: minimaxGroup,
  }),
  buildChoice({
    id: 'deepseek-api-key',
    label: 'DeepSeek API key',
    providerId: 'deepseek',
    group: {
      id: 'deepseek',
      label: 'DeepSeek',
    },
  }),
  buildChoice({
    id: 'xiaomi-api-key',
    label: 'Xiaomi API key',
    providerId: 'xiaomi',
    group: {
      id: 'xiaomi',
      label: 'Xiaomi',
    },
  }),
  buildChoice({
    id: 'volcengine-api-key',
    label: 'Volcano Engine API key',
    providerId: 'volcengine',
    group: {
      id: 'volcengine',
      label: 'Volcano Engine',
    },
  }),
  buildChoice({
    id: 'byteplus-api-key',
    label: 'BytePlus API key',
    providerId: 'byteplus',
    group: {
      id: 'byteplus',
      label: 'BytePlus',
    },
  }),
  buildChoice({
    id: 'qianfan-api-key',
    label: 'Qianfan API key',
    providerId: 'qianfan',
    group: {
      id: 'qianfan',
      label: 'Qianfan',
      hint: 'API key',
    },
  }),
  buildChoice({
    id: 'modelstudio-standard-api-key-cn',
    label: 'Standard API Key for China (pay-as-you-go)',
    hint: 'Endpoint: dashscope.aliyuncs.com',
    providerId: 'modelstudio',
    baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    group: modelstudioGroup,
  }),
  buildChoice({
    id: 'modelstudio-standard-api-key',
    label: 'Standard API Key for Global/Intl (pay-as-you-go)',
    hint: 'Endpoint: dashscope-intl.aliyuncs.com',
    providerId: 'modelstudio',
    baseUrl: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1',
    group: modelstudioGroup,
  }),
  buildChoice({
    id: 'modelstudio-api-key-cn',
    label: 'Coding Plan API Key for China (subscription)',
    hint: 'Endpoint: coding.dashscope.aliyuncs.com',
    providerId: 'modelstudio',
    baseUrl: 'https://coding.dashscope.aliyuncs.com/v1',
    group: modelstudioGroup,
  }),
  buildChoice({
    id: 'modelstudio-api-key',
    label: 'Coding Plan API Key for Global/Intl (subscription)',
    hint: 'Endpoint: coding-intl.dashscope.aliyuncs.com',
    providerId: 'modelstudio',
    group: modelstudioGroup,
  }),
  buildChoice({
    id: 'together-api-key',
    label: 'Together AI API key',
    providerId: 'together',
    group: {
      id: 'together',
      label: 'Together AI',
      hint: 'API key',
    },
  }),
  buildChoice({
    id: 'nvidia-api-key',
    label: 'NVIDIA API key',
    providerId: 'nvidia',
    group: {
      id: 'nvidia',
      label: 'NVIDIA',
    },
  }),
  buildChoice({
    id: 'huggingface-api-key',
    label: 'Hugging Face API key',
    providerId: 'huggingface',
    group: {
      id: 'huggingface',
      label: 'Hugging Face',
    },
  }),
  buildChoice({
    id: 'chutes-api-key',
    label: 'Chutes API key',
    providerId: 'chutes',
    group: {
      id: 'chutes',
      label: 'Chutes',
    },
  }),
  buildChoice({
    id: 'venice-api-key',
    label: 'Venice AI API key',
    providerId: 'venice',
    group: {
      id: 'venice',
      label: 'Venice AI',
    },
  }),
  buildChoice({
    id: 'litellm-api-key',
    label: 'LiteLLM API key',
    hint: 'Unified gateway for 100+ LLM providers',
    providerId: 'litellm',
    group: {
      id: 'litellm',
      label: 'LiteLLM',
      hint: 'Unified LLM gateway (100+ providers)',
    },
  }),
  buildChoice({
    id: 'ollama',
    label: 'Ollama',
    providerId: 'ollama',
    group: {
      id: 'ollama',
      label: 'Ollama',
    },
  }),
  buildChoice({
    id: 'vllm',
    label: 'vLLM',
    providerId: 'vllm',
    group: {
      id: 'vllm',
      label: 'vLLM',
    },
  }),
  buildChoice({
    id: 'sglang',
    label: 'SGLang',
    providerId: 'sglang',
    group: {
      id: 'sglang',
      label: 'SGLang',
    },
  }),
  buildChoice({
    id: 'kilocode-api-key',
    label: 'Kilo Gateway API key',
    providerId: 'kilocode',
    group: {
      id: 'kilocode',
      label: 'Kilo Gateway',
    },
  }),
  buildChoice({
    id: 'synthetic-api-key',
    label: 'Synthetic API key',
    providerId: 'synthetic',
    group: {
      id: 'synthetic',
      label: 'Synthetic',
    },
  }),
  buildChoice({
    id: 'custom-openai-compat',
    label: 'OpenAI-compatible endpoint',
    hint: 'Any OpenAI-compatible API (custom base URL + API key)',
    providerId: 'custom',
    group: customGroup,
  }),
]
