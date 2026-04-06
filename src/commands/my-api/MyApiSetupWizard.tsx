import React, { useMemo, useState } from 'react'
import TextInput from '../../components/TextInput.js'
import { Select } from '../../components/CustomSelect/select.js'
import { Pane } from '../../components/design-system/Pane.js'
import { useTerminalSize } from '../../hooks/useTerminalSize.js'
import { Box, Text } from '../../ink.js'
import type { LocalJSXCommandOnDone } from '../../types/command.js'
import {
  formatApiKeyPreview,
  normalizeApiKeyInput,
  resolveApiKeyFromEnv,
  validateApiKeyInput,
} from '../../services/my-api/onboard/apiKeyInput.js'
import {
  discoverMyApiProviderChoices,
} from '../../services/my-api/onboard/providerDiscovery.js'
import type { MyApiProviderChoice } from '../../services/my-api/onboard/types.js'
import type { MyApiModelSuggestion, MyApiSettings } from '../../services/my-api/types.js'
import type { LoadedPlugin } from '../../types/plugin.js'
import { updateMyApiConfig } from './shared.js'

type Props = {
  onDone: LocalJSXCommandOnDone
  plugins: LoadedPlugin[]
  current: MyApiSettings
}

type Step =
  | 'group'
  | 'provider'
  | 'base-url'
  | 'model'
  | 'model-manual'
  | 'azure-deployment'
  | 'env-choice'
  | 'api-key'

function formatContextWindow(value?: number): string | undefined {
  if (!value || value <= 0) return undefined
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(value % 1_000_000 === 0 ? 0 : 1)}M`
  }
  if (value >= 1_000) {
    return `${Math.round(value / 1_000)}K`
  }
  return String(value)
}

function normalizeProviderBaseUrl(providerId: string | undefined, input: string): string {
  const trimmed = input.trim()
  if (!trimmed) return trimmed
  if (providerId === 'google') {
    if (/^https?:\/\//i.test(trimmed)) {
      const noTrailing = trimmed.replace(/\/+$/, '')
      return /\/v1beta$/i.test(noTrailing) ? noTrailing : `${noTrailing}/v1beta`
    }
    return `https://generativelanguage.googleapis.com/${trimmed.replace(/^\/+/, '')}`
  }
  if (providerId === 'bedrock' && !/^https?:\/\//i.test(trimmed)) {
    return `https://bedrock-runtime.${trimmed}.amazonaws.com`
  }
  if (providerId === 'anthropic-vertex' && !/^https?:\/\//i.test(trimmed)) {
    return trimmed === 'global'
      ? 'https://aiplatform.googleapis.com'
      : `https://${trimmed}-aiplatform.googleapis.com`
  }
  return trimmed
}

function describeModelSuggestion(model: MyApiModelSuggestion): {
  value: string
  label: string
  description?: string
} {
  if (typeof model === 'string') {
    return { value: model, label: model, description: '常用模型建议' }
  }
  const parts: string[] = []
  if (model.reasoning) parts.push('reasoning')
  const contextWindow = formatContextWindow(model.contextWindow)
  if (contextWindow) parts.push(`context ${contextWindow}`)
  if (model.maxTokens) parts.push(`max ${formatContextWindow(model.maxTokens)}`)
  return {
    value: model.id,
    label: model.name ? `${model.name} (${model.id})` : model.id,
    description: parts.length > 0 ? parts.join(' · ') : '常用模型建议',
  }
}

export function MyApiSetupWizard({ onDone, plugins, current }: Props): React.ReactNode {
  const discovered = useMemo(
    () => discoverMyApiProviderChoices(plugins),
    [plugins],
  )
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(
    discovered.groups.length > 0 ? discovered.groups[0]!.id : null,
  )
  const [selectedChoice, setSelectedChoice] = useState<MyApiProviderChoice | null>(
    null,
  )
  const [selectedModel, setSelectedModel] = useState<string | undefined>(
    current.model,
  )
  const [envCandidate, setEnvCandidate] = useState<
    { apiKey: string; source: string } | undefined
  >(undefined)
  const [customBaseUrl, setCustomBaseUrl] = useState(current.baseUrl ?? '')
  const [apiKeyInput, setApiKeyInput] = useState(current.apiKey ?? '')
  const [cursorOffset, setCursorOffset] = useState(0)
  const [errorText, setErrorText] = useState<string | null>(null)
  const [azureDeployment, setAzureDeployment] = useState(
    current.compat?.azureDeployment ?? '',
  )
  const [step, setStep] = useState<Step>(
    discovered.groups.length > 1 ? 'group' : 'provider',
  )

  const terminalSize = useTerminalSize()
  const selectedGroup =
    discovered.groups.find(g => g.id === selectedGroupId) ?? discovered.groups[0]

  if (discovered.groups.length === 0) {
    onDone('my-api setup 失败: 未发现可用 provider', { display: 'system' })
    return null
  }

  function buildModelOptions(choice: MyApiProviderChoice): Array<{
    value: string
    label: string
    description?: string
  }> {
    const options: Array<{ value: string; label: string; description?: string }> = []
    const seen = new Set<string>()
    const pushModel = (
      value: string,
      label: string,
      description?: string,
    ): void => {
      if (!value.trim() || seen.has(value)) return
      seen.add(value)
      options.push({ value, label, description })
    }

    if (current.providerId === choice.providerId && current.model) {
      pushModel(
        `keep:${current.model}`,
        `保留当前模型: ${current.model}`,
        '继续使用当前 /my-api model 配置',
      )
    }
    options.push({
      value: '__follow_main__',
      label: '跟随主模型',
      description: '不单独覆盖模型，沿用当前主会话模型',
    })
    if (choice.defaultModel) {
      pushModel(
        choice.defaultModel,
        `使用 provider 默认模型: ${choice.defaultModel}`,
        '推荐的默认模型',
      )
    }
    for (const model of choice.suggestedModels ?? []) {
      const normalized = describeModelSuggestion(model)
      pushModel(normalized.value, normalized.label, normalized.description)
    }
    options.push({
      value: '__manual__',
      label: '手动输入模型 ID',
      description: '适用于 provider/model 或自定义模型名',
    })
    return options
  }

  function proceedToApiKey(choice: MyApiProviderChoice): void {
    const resolvedApiKeyEnv =
      choice.providerId === 'custom'
        ? undefined
        : choice.apiKeyEnv ?? current.apiKeyEnv
    const resolved = resolveApiKeyFromEnv({
      providerId: choice.providerId,
      apiKeyEnv: resolvedApiKeyEnv,
    })
    setEnvCandidate(resolved)
    if (resolved) {
      setStep('env-choice')
      return
    }
    setApiKeyInput(current.apiKey ?? '')
    setStep('api-key')
  }

  function finishWithChoice(choice: MyApiProviderChoice, apiKey: string): void {
    const normalizedKey = normalizeApiKeyInput(apiKey)
    const resolvedApiKeyEnv =
      choice.providerId === 'custom'
        ? undefined
        : envCandidate?.source ?? choice.apiKeyEnv ?? current.apiKeyEnv
    const requiresManualBaseUrl =
      choice.providerId === 'custom' ||
      choice.providerId === 'azure-openai' ||
      choice.providerId === 'google' ||
      choice.providerId === 'bedrock' ||
      choice.providerId === 'anthropic-vertex'
    const resolvedBaseUrl = requiresManualBaseUrl
      ? customBaseUrl.trim()
        ? normalizeProviderBaseUrl(choice.providerId, customBaseUrl)
        : choice.baseUrl ?? current.baseUrl
      : choice.baseUrl ?? current.baseUrl
    const next: MyApiSettings = {
      ...current,
      enabled: true,
      providerId: choice.providerId ?? current.providerId,
      apiFamily: choice.apiFamily ?? current.apiFamily,
      baseUrl: resolvedBaseUrl,
      model: selectedModel,
      apiKey: normalizedKey || undefined,
      apiKeyEnv: resolvedApiKeyEnv,
      compat: {
        ...(current.compat ?? {}),
        ...(choice.compatDefaults ?? {}),
        azureDeployment:
          choice.providerId === 'azure-openai' && azureDeployment.trim()
            ? azureDeployment.trim()
            : undefined,
      },
    }
    onDone(updateMyApiConfig(next), { display: 'system' })
  }

  function handleProviderSelected(choice: MyApiProviderChoice): void {
    setSelectedChoice(choice)
    setErrorText(null)
    setSelectedModel(
      current.providerId === choice.providerId
        ? current.model
        : choice.defaultModel ?? undefined,
    )
    if (choice.providerId === 'custom') {
      setCustomBaseUrl(current.baseUrl ?? '')
      setStep('base-url')
    } else if (
      choice.providerId === 'azure-openai' ||
      choice.providerId === 'google' ||
      choice.providerId === 'bedrock' ||
      choice.providerId === 'anthropic-vertex'
    ) {
      setCustomBaseUrl(choice.baseUrl ?? current.baseUrl ?? '')
      setStep('base-url')
    } else {
      setStep('model')
    }
  }

  if (step === 'group') {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>选择模型服务商分组</Text>
          <Select
            options={discovered.groups.map(group => ({
              value: group.id,
              label: group.label,
              description: group.hint,
            }))}
            onChange={groupId => {
              setSelectedGroupId(groupId)
              setStep('provider')
            }}
            onCancel={() =>
              onDone('my-api setup 已取消', {
                display: 'system',
              })
            }
            visibleOptionCount={8}
          />
        </Box>
      </Pane>
    )
  }

  if (step === 'provider' && selectedGroup) {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>选择服务商与接入方式</Text>
          <Select
            options={selectedGroup.options.map(option => ({
              value: option.id,
              label: option.label,
              description: option.hint
                ? `${option.hint}${option.sourcePlugin ? ` · ${option.sourcePlugin}` : ''}`
                : option.sourcePlugin,
            }))}
            onChange={optionId => {
              const choice = selectedGroup.options.find(o => o.id === optionId)
              if (!choice) return
              handleProviderSelected(choice)
            }}
            onCancel={() => {
              if (discovered.groups.length > 1) {
                setStep('group')
                return
              }
              onDone('my-api setup 已取消', { display: 'system' })
            }}
            visibleOptionCount={10}
          />
        </Box>
      </Pane>
    )
  }

  if (step === 'base-url' && selectedChoice) {
    const isCustom = selectedChoice.providerId === 'custom'
    const isGoogle = selectedChoice.providerId === 'google'
    const isBedrock = selectedChoice.providerId === 'bedrock'
    const isVertex = selectedChoice.providerId === 'anthropic-vertex'
    const isAzure = selectedChoice.providerId === 'azure-openai'
    const baseUrlHint = isGoogle
      ? '可输入完整 URL，或仅输入版本路径（默认会补全 /v1beta）'
      : isBedrock
        ? '可输入完整 URL，或仅输入 region（如 us-east-1）'
        : isVertex
          ? '可输入完整 URL，或仅输入 region（如 us-east5 / global）'
          : isAzure
            ? '建议输入 Azure endpoint，例如 https://<resource>.openai.azure.com'
            : '输入完整的 API endpoint URL'
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>{selectedChoice.label}</Text>
          <Text>{baseUrlHint}（回车确认，Esc 返回）</Text>
          {errorText ? <Text color="error">{errorText}</Text> : null}
          <TextInput
            value={customBaseUrl}
            onChange={value => {
              setErrorText(null)
              setCustomBaseUrl(value)
            }}
            onPaste={value => {
              setErrorText(null)
              setCustomBaseUrl(value)
            }}
            onSubmit={() => {
              const url = customBaseUrl.trim()
              if (!url) {
                setErrorText('Base URL 不能为空')
                return
              }
              const normalizedUrl = normalizeProviderBaseUrl(selectedChoice.providerId, url)
              if (!isBedrock && !isVertex) {
                try {
                  new URL(normalizedUrl)
                } catch {
                  setErrorText('请输入有效的 URL 或 region')
                  return
                }
              }
              setCustomBaseUrl(normalizedUrl)
              if (isAzure) {
                setStep('azure-deployment')
              } else {
                setStep('model')
              }
            }}
            onExit={() => {
              setErrorText(null)
              setStep('provider')
            }}
            placeholder={
              isCustom
                ? 'https://api.example.com/v1/chat/completions'
                : isBedrock
                  ? 'us-east-1 或 https://bedrock-runtime.us-east-1.amazonaws.com'
                  : isVertex
                    ? 'us-east5 或 https://us-east5-aiplatform.googleapis.com'
                    : 'https://api.example.com/v1'
            }
            focus
            showCursor
            columns={terminalSize.columns}
            cursorOffset={cursorOffset}
            onChangeCursorOffset={setCursorOffset}
          />
        </Box>
      </Pane>
    )
  }

  if (step === 'azure-deployment' && selectedChoice) {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>{selectedChoice.label}</Text>
          <Text>输入 Azure deployment 名称（回车确认，Esc 返回）</Text>
          {errorText ? <Text color="error">{errorText}</Text> : null}
          <TextInput
            value={azureDeployment}
            onChange={value => {
              setErrorText(null)
              setAzureDeployment(value)
            }}
            onPaste={value => {
              setErrorText(null)
              setAzureDeployment(value)
            }}
            onSubmit={() => {
              const deployment = azureDeployment.trim()
              if (!deployment) {
                setErrorText('Azure deployment 不能为空')
                return
              }
              setAzureDeployment(deployment)
              setStep('model')
            }}
            onExit={() => {
              setErrorText(null)
              setStep('base-url')
            }}
            placeholder="例如 gpt-5.4-deployment"
            focus
            showCursor
            columns={terminalSize.columns}
            cursorOffset={cursorOffset}
            onChangeCursorOffset={setCursorOffset}
          />
        </Box>
      </Pane>
    )
  }

  if (step === 'env-choice' && selectedChoice && envCandidate) {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>{selectedChoice.label}</Text>
          <Text>
            发现环境变量 {envCandidate.source} ({formatApiKeyPreview(envCandidate.apiKey)})
          </Text>
          <Select
            options={[
              {
                value: 'use-env',
                label: `使用 ${envCandidate.source}`,
                description: '直接复用当前环境变量中的 API Key',
              },
              {
                value: 'manual',
                label: '输入新的 API Key',
                description: '覆盖为新的 my-api.apiKey 明文配置',
              },
            ]}
            onChange={value => {
              if (value === 'use-env') {
                finishWithChoice(selectedChoice, envCandidate.apiKey)
                return
              }
              setApiKeyInput(current.apiKey ?? '')
              setStep('api-key')
            }}
            onCancel={() => setStep('provider')}
          />
        </Box>
      </Pane>
    )
  }

  if (!selectedChoice) {
    onDone('my-api setup 失败: provider 选择状态异常', { display: 'system' })
    return null
  }

  if (step === 'model') {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>
            {selectedChoice.label}
            {selectedChoice.apiFamily ? ` · ${selectedChoice.apiFamily}` : ''}
          </Text>
          <Text>选择模型</Text>
          <Select
            options={buildModelOptions(selectedChoice)}
            onChange={value => {
              if (value === '__follow_main__') {
                setSelectedModel(undefined)
                proceedToApiKey(selectedChoice)
                return
              }
              if (value === '__manual__') {
                setStep('model-manual')
                return
              }
              const nextModel = value.startsWith('keep:') ? value.slice(5) : value
              setSelectedModel(nextModel || undefined)
              proceedToApiKey(selectedChoice)
            }}
            onCancel={() => setStep('provider')}
            visibleOptionCount={10}
          />
        </Box>
      </Pane>
    )
  }

  if (step === 'model-manual') {
    return (
      <Pane color="permission">
        <Box flexDirection="column" gap={1}>
          <Text bold>my-api setup</Text>
          <Text dimColor>
            {selectedChoice.label}
            {selectedChoice.apiFamily ? ` · ${selectedChoice.apiFamily}` : ''}
          </Text>
          <Text>输入模型 ID（回车确认，Esc 返回）</Text>
          {errorText ? <Text color="error">{errorText}</Text> : null}
          <TextInput
            value={selectedModel ?? ''}
            onChange={value => {
              setErrorText(null)
              setSelectedModel(value)
            }}
            onPaste={value => {
              setErrorText(null)
              setSelectedModel(value)
            }}
            onSubmit={() => {
              const model = (selectedModel ?? '').trim()
              if (!model) {
                setErrorText('模型 ID 不能为空')
                return
              }
              setSelectedModel(model)
              proceedToApiKey(selectedChoice)
            }}
            onExit={() => {
              setErrorText(null)
              setStep('model')
            }}
            placeholder="例如 gpt-5、qwen3-coder-plus、provider/model"
            focus
            showCursor
            columns={terminalSize.columns}
            cursorOffset={cursorOffset}
            onChangeCursorOffset={setCursorOffset}
          />
        </Box>
      </Pane>
    )
  }

  return (
    <Pane color="permission">
      <Box flexDirection="column" gap={1}>
        <Text bold>my-api setup</Text>
        <Text dimColor>
          {selectedChoice.label}
          {selectedChoice.apiFamily ? ` · ${selectedChoice.apiFamily}` : ''}
        </Text>
        <Text>输入 API Key（回车确认，Esc 返回）</Text>
        {errorText ? <Text color="error">{errorText}</Text> : null}
        <TextInput
          value={apiKeyInput}
          onChange={value => {
            setErrorText(null)
            setApiKeyInput(value)
          }}
          onPaste={value => {
            setErrorText(null)
            setApiKeyInput(value)
          }}
          onSubmit={() => {
            const err = validateApiKeyInput(apiKeyInput)
            if (err) {
              setErrorText(err)
              return
            }
            finishWithChoice(selectedChoice, apiKeyInput)
          }}
          onExit={() => {
            if (envCandidate) {
              setStep('env-choice')
            } else {
              setStep('model')
            }
          }}
          placeholder="sk-... 或 provider_key..."
          mask="*"
          focus
          showCursor
          columns={terminalSize.columns}
          cursorOffset={cursorOffset}
          onChangeCursorOffset={setCursorOffset}
        />
      </Box>
    </Pane>
  )
}

