import type { MyApiCompatFlags } from '../types.js'

export function applyCompatExtraBodyHints(
  extraBody: Record<string, unknown>,
  compat: MyApiCompatFlags,
): Record<string, unknown> {
  const next = { ...extraBody }

  if (compat.parallelToolCalls !== undefined) {
    next.parallel_tool_calls = compat.parallelToolCalls
  }
  if (compat.requiresOpenAIToolPayload !== undefined) {
    next.my_api_requires_openai_tool_payload = compat.requiresOpenAIToolPayload
  }
  if (compat.maxTokensField) {
    next.my_api_max_tokens_field = compat.maxTokensField
  }
  if (compat.thinkingFormat) {
    next.my_api_thinking_format = compat.thinkingFormat
  }
  if (compat.supportsStrictMode !== undefined) {
    next.my_api_supports_strict_mode = compat.supportsStrictMode
  }
  if (compat.supportsStreamingUsage !== undefined) {
    next.my_api_supports_streaming_usage = compat.supportsStreamingUsage
  }
  if (compat.requiresToolResultName !== undefined) {
    next.my_api_requires_tool_result_name = compat.requiresToolResultName
  }
  if (compat.requiresAssistantAfterToolResult !== undefined) {
    next.my_api_requires_assistant_after_tool_result =
      compat.requiresAssistantAfterToolResult
  }
  if (compat.unsupportedToolSchemaKeywords?.length) {
    next.my_api_unsupported_tool_schema_keywords =
      compat.unsupportedToolSchemaKeywords
  }
  if (compat.anthropicToolSchemaMode) {
    next.my_api_anthropic_tool_schema_mode = compat.anthropicToolSchemaMode
  }
  if (compat.anthropicToolChoiceMode) {
    next.my_api_anthropic_tool_choice_mode = compat.anthropicToolChoiceMode
  }
  if (compat.openAiPayloadNormalizationMode) {
    next.my_api_openai_payload_normalization_mode =
      compat.openAiPayloadNormalizationMode
  }
  if (compat.preserveAnthropicThinkingSignatures !== undefined) {
    next.my_api_preserve_anthropic_thinking_signatures =
      compat.preserveAnthropicThinkingSignatures
  }
  if (compat.toolSchemaProfile) {
    next.my_api_tool_schema_profile = compat.toolSchemaProfile
  }
  if (compat.toolCallArgumentsEncoding) {
    next.my_api_tool_call_arguments_encoding = compat.toolCallArgumentsEncoding
  }
  if (compat.stripToolStrictFlag !== undefined) {
    next.my_api_strip_tool_strict_flag = compat.stripToolStrictFlag
  }
  if (compat.stripReasoningControls !== undefined) {
    next.my_api_strip_reasoning_controls = compat.stripReasoningControls
  }
  if (compat.toolStream !== undefined) {
    next.tool_stream = compat.toolStream
  }

  return next
}
