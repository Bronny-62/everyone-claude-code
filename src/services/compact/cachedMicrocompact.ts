import type { Message } from '../../types/message.js'
import type { QuerySource } from '../../constants/querySource.js'

export type CachedMCState = Record<string, unknown>
export type CacheEditsBlock = Record<string, unknown>
export type PinnedCacheEdits = Record<string, unknown>

export async function cachedMicrocompactPath(
  _messages: Message[],
  _querySource: QuerySource,
): Promise<Message[]> {
  return _messages
}
