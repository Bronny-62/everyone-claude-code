import React from 'react'
import { MyApiSetupWizard } from './MyApiSetupWizard.js'
import type { LocalJSXCommandCall } from '../../types/command.js'
import { getInitialSettings } from '../../utils/settings/settings.js'
import { handleMyApiTextCommand } from './shared.js'

export const call: LocalJSXCommandCall = async (onDone, context, args) => {
  const rawArgs = args.trim()
  const current = getInitialSettings().myApi ?? {}

  if (!rawArgs || rawArgs === 'setup') {
    if (context.options.isNonInteractiveSession) {
      onDone('非交互模式请使用: /my-api preset <provider> 与 /my-api api-key <key>', {
        display: 'system',
      })
      return
    }
    return React.createElement(MyApiSetupWizard, {
      onDone,
      plugins: context.getAppState().plugins.enabled,
      current,
    })
  }

  const text = handleMyApiTextCommand(rawArgs, current)
  onDone(text, { display: 'system' })
}
