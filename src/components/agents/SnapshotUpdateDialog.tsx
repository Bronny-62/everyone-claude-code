import React from 'react'

interface Props {
  agentType: string
  scope: string
  snapshotTimestamp: number
  onComplete: (result: 'merge' | 'keep' | 'replace') => void
  onCancel: () => void
}

export const SnapshotUpdateDialog = (_props: Props) => React.createElement('span', null)
