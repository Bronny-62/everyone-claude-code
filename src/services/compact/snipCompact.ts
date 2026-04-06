import type { Message } from '../../types/message.js'

export function snipCompactIfNeeded(messages: Message[]): { messages: Message[]; snipped: boolean } {
  return { messages, snipped: false }
}
