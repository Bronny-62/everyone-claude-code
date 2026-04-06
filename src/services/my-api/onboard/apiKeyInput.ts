import type { MyApiProviderId } from '../types.js'

const PROVIDER_API_KEY_ENV_CANDIDATES: Record<MyApiProviderId, string[]> = {
  anthropic: ['ANTHROPIC_API_KEY'],
  'anthropic-vertex': ['GOOGLE_APPLICATION_CREDENTIALS'],
  openai: ['OPENAI_API_KEY'],
  'azure-openai': ['AZURE_OPENAI_API_KEY', 'AZURE_API_KEY'],
  moonshot: ['MOONSHOT_API_KEY', 'KIMI_API_KEY'],
  kimi: ['KIMI_API_KEY', 'KIMICODE_API_KEY'],
  'kimi-coding': ['KIMI_API_KEY', 'KIMICODE_API_KEY'],
  zai: ['ZAI_API_KEY', 'Z_AI_API_KEY'],
  minimax: ['MINIMAX_API_KEY'],
  deepseek: ['DEEPSEEK_API_KEY'],
  xai: ['XAI_API_KEY'],
  xiaomi: ['XIAOMI_API_KEY'],
  volcengine: ['VOLCANO_ENGINE_API_KEY'],
  byteplus: ['BYTEPLUS_API_KEY'],
  qianfan: ['QIANFAN_API_KEY'],
  modelstudio: ['MODELSTUDIO_API_KEY'],
  nvidia: ['NVIDIA_API_KEY'],
  together: ['TOGETHER_API_KEY'],
  huggingface: ['HUGGINGFACE_API_KEY'],
  chutes: ['CHUTES_API_KEY'],
  venice: ['VENICE_API_KEY'],
  google: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'],
  bedrock: ['AWS_ACCESS_KEY_ID'],
  'github-copilot': ['GITHUB_TOKEN'],
  ollama: ['OLLAMA_API_KEY'],
  openrouter: ['OPENROUTER_API_KEY'],
  groq: ['GROQ_API_KEY'],
  mistral: ['MISTRAL_API_KEY'],
  litellm: ['LITELLM_API_KEY'],
  vllm: ['VLLM_API_KEY'],
  sglang: ['SGLANG_API_KEY'],
  kilocode: ['KILOCODE_API_KEY'],
  synthetic: ['SYNTHETIC_API_KEY'],
}

export function normalizeApiKeyInput(raw: string): string {
  const trimmed = String(raw ?? '').trim()
  if (!trimmed) return ''

  const assignmentMatch = trimmed.match(
    /^(?:export\s+)?[A-Za-z_][A-Za-z0-9_]*\s*=\s*(.+)$/,
  )
  const valuePart = assignmentMatch ? assignmentMatch[1]!.trim() : trimmed

  const unquoted =
    valuePart.length >= 2 &&
    ((valuePart.startsWith('"') && valuePart.endsWith('"')) ||
      (valuePart.startsWith("'") && valuePart.endsWith("'")) ||
      (valuePart.startsWith('`') && valuePart.endsWith('`')))
      ? valuePart.slice(1, -1)
      : valuePart

  const withoutSemicolon = unquoted.endsWith(';')
    ? unquoted.slice(0, -1)
    : unquoted
  return withoutSemicolon.trim()
}

export function validateApiKeyInput(value: string): string | undefined {
  return normalizeApiKeyInput(value).length > 0 ? undefined : 'API Key 不能为空'
}

export function formatApiKeyPreview(raw: string): string {
  const value = raw.trim()
  if (!value) return '...'
  if (value.length <= 8) {
    const head = Math.min(2, value.length)
    const tail = Math.min(2, Math.max(0, value.length - head))
    return tail > 0
      ? `${value.slice(0, head)}...${value.slice(-tail)}`
      : `${value.slice(0, head)}...`
  }
  return `${value.slice(0, 4)}...${value.slice(-4)}`
}

export function resolveApiKeyFromEnv(params: {
  providerId?: MyApiProviderId
  apiKeyEnv?: string
  env?: NodeJS.ProcessEnv
}): { apiKey: string; source: string } | undefined {
  const env = params.env ?? process.env

  if (params.apiKeyEnv) {
    const configuredValue = env[params.apiKeyEnv]
    if (configuredValue && configuredValue.trim()) {
      return {
        apiKey: configuredValue.trim(),
        source: params.apiKeyEnv,
      }
    }
  }

  if (!params.providerId) return undefined
  for (const key of PROVIDER_API_KEY_ENV_CANDIDATES[params.providerId] ?? []) {
    const value = env[key]
    if (value && value.trim()) {
      return { apiKey: value.trim(), source: key }
    }
  }
  return undefined
}

