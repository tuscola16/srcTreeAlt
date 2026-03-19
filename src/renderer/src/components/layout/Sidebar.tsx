import React from 'react'
import type { View } from '../../stores/appStore'
import './Sidebar.css'

interface Props {
  currentView: View
  onViewChange: (view: View) => void
}

const views: { id: View; label: string; shortcut: string }[] = [
  { id: 'history', label: 'History', shortcut: '1' },
  { id: 'staging', label: 'Staging', shortcut: '2' },
  { id: 'branches', label: 'Branches', shortcut: '3' },
  { id: 'remotes', label: 'Remotes', shortcut: '4' },
  { id: 'blame', label: 'Blame', shortcut: '5' },
]

export function Sidebar({ currentView, onViewChange }: Props) {
  return (
    <nav className="sidebar">
      {views.map(v => (
        <button
          key={v.id}
          className={`sidebar-item ${currentView === v.id ? 'active' : ''}`}
          onClick={() => onViewChange(v.id)}
          title={`${v.label} (Ctrl+${v.shortcut})`}
        >
          <span className="sidebar-label">{v.label}</span>
          <span className="sidebar-shortcut">{v.shortcut}</span>
        </button>
      ))}
    </nav>
  )
}
