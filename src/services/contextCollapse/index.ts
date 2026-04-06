import type { Message } from '../../types/message.js'

export function applyCollapsesIfNeeded(messages: Message[]): Promise<{ messages: Message[] }> {
  return Promise.resolve({ messages })
}

export function isContextCollapseEnabled(): boolean {
  return false
}

export function isWithheldPromptTooLong(_messages: Message[]): boolean {
  return false
}

export function recoverFromOverflow(messages: Message[]): Message[] {
  return messages
}
