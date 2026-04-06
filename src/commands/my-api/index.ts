import type { Command } from '../../commands.js'

const myApi = {
  type: 'local-jsx',
  name: 'my-api',
  description: '配置模型服务商、API Key 与响应策略',
  argumentHint:
    '[setup|status|enable|disable|preset <provider>|family <api>|model <id>|models|base-url <url>|api-key <value>|api-key-env <env>|response <mode>|response-strict <bool>|schema <json>|schema-name <name>|clear]',
  load: () => import('./my-api.js'),
} satisfies Command

export default myApi
