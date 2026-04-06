import type { MyApiAnthropicBridge, MyApiRuntimeConfig } from '../types.js'
import { buildAnthropicResponseBridge } from '../response-format.js'
import { applyCompatExtraBodyHints } from './compatExtraBody.js'

export function transformAnthropicMessagesConfig(
  config: MyApiRuntimeConfig,
): MyApiAnthropicBridge {
  const responseBridge = buildAnthropicResponseBridge(
    config.response,
    config.supportsResponseModes,
    config.compat,
  )
  return {
    ...responseBridge,
    extraBody: applyCompatExtraBodyHints({
      ...responseBridge.extraBody,
      my_api_provider_id: config.providerId,
      my_api_api_family: config.apiFamily,
    }, config.compat),
  }
}
