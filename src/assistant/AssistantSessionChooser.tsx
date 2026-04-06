import React from 'react'

interface Props {
  sessions: unknown[]
  onSelect: (id: string | null) => void
  onCancel: () => void
}

export const AssistantSessionChooser = (_props: Props) => React.createElement('span', null)
