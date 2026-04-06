export type EffortLevel = 'low' | 'medium' | 'high' | 'max'
export type ModelUsage = {
  input_tokens: number
  output_tokens: number
  cache_read_input_tokens?: number
  cache_creation_input_tokens?: number
}
