import React from 'react'
import type { RepoInfo, Theme } from '../../stores/appStore'
import './Toolbar.css'

interface Props {
  repo: RepoInfo | null
  theme: Theme
  onToggleTheme: () => void
  onOpenRepo: () => void
}

export function Toolbar({ repo, theme, onToggleTheme, onOpenRepo }: Props) {
  const handleFetch = async () => {
    try { await window.git.fetch() } catch {}
  }
  const handlePull = async () => {
    try { await window.git.pull() } catch {}
  }
  const handlePush = async () => {
    try { await window.git.push() } catch {}
  }

  return (
    <div className="toolbar">
      <div className="toolbar-left">
        <span className="toolbar-logo">srcTreeAlt</span>
        <button className="toolbar-btn" onClick={onOpenRepo} title="Open Repository (Ctrl+O)">
          Open
        </button>
        {repo && (
          <>
            <div className="toolbar-divider" />
            <button className="toolbar-btn" onClick={handleFetch} title="Fetch (Ctrl+Shift+F)">
              Fetch
            </button>
            <button className="toolbar-btn" onClick={handlePull} title="Pull (Ctrl+Shift+L)">
              Pull
            </button>
            <button className="toolbar-btn" onClick={handlePush} title="Push (Ctrl+Shift+P)">
              Push
            </button>
          </>
        )}
      </div>
      <div className="toolbar-right">
        {repo && <span className="toolbar-repo-name">{repo.name}</span>}
        <button className="toolbar-btn toolbar-theme-btn" onClick={onToggleTheme} title="Toggle Theme">
          {theme === 'light' ? 'Dark' : 'Light'}
        </button>
      </div>
    </div>
  )
}
