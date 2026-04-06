import type {
  MyApiCompatFlags,
  MyApiFamily,
  MyApiModelSuggestion,
  MyApiProviderId,
} from '../types.js'
import type { MyApiResponseMode } from '../types.js'

export type MyApiProviderGroup = {
  id: string
  label: string
  hint?: string
}

export type MyApiProviderChoice = {
  id: string
  label: string
  hint?: string
  providerId?: MyApiProviderId
  apiFamily?: MyApiFamily
  baseUrl?: string
  apiKeyEnv?: string
  defaultModel?: string
  suggestedModels?: MyApiModelSuggestion[]
  supportsResponseModes?: readonly MyApiResponseMode[]
  compatDefaults?: MyApiCompatFlags
  source: 'preset' | 'plugin'
  sourcePlugin?: string
  group: MyApiProviderGroup
}

