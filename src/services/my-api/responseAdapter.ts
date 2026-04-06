import type { BetaContentBlock, BetaMessage } from '@anthropic-ai/sdk/resources/beta/messages/messages.mjs'
import type { MyApiRuntimeConfig } from './types.js'

const HTML_ENTITY_MAP: Record<string, string> = {
  '&quot;': '"',
  '&#34;': '"',
  '&#39;': "'",
  '&apos;': "'",
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
}

function decodeHtmlEntities(value: string): string {
  return value.replace(
    /&(quot|amp|lt|gt|apos);|&#34;|&#39;/g,
    match => HTML_ENTITY_MAP[match] ?? match,
  )
}

export function normalizeMyApiInputString(
  value: string,
  runtime?: MyApiRuntimeConfig,
): string {
  if (!runtime?.enabled) return value
  if (runtime.compat.toolCallArgumentsEncoding === 'html-entities') {
    return decodeHtmlEntities(value)
  }
  return value
}

export function normalizeMyApiResponseContent(
  content: BetaMessage['content'],
  runtime?: MyApiRuntimeConfig,
): BetaMessage['content'] {
  if (!runtime?.enabled) {
    return content
  }
  return content.map(block => normalizeMyApiResponseContentBlock(block, runtime))
}

function normalizeMyApiResponseContentBlock(
  block: BetaContentBlock,
  runtime: MyApiRuntimeConfig,
): BetaContentBlock {
  switch (block.type) {
    case 'tool_use':
    case 'server_tool_use':
      return typeof block.input === 'string'
        ? {
            ...block,
            input: normalizeMyApiInputString(block.input, runtime),
          }
        : block
    case 'thinking':
      return runtime.compat.preserveAnthropicThinkingSignatures === false
        ? {
            ...block,
            signature: '',
          }
        : block
    default:
      return block
  }
}
