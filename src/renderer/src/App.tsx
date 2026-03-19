import React, { useEffect } from 'react'
import { useAppStore } from './stores/appStore'
import { Toolbar } from './components/layout/Toolbar'
import { Sidebar } from './components/layout/Sidebar'
import { HistoryView } from './components/history/HistoryView'
import { StagingView } from './components/staging/StagingView'
import { BranchesView } from './components/branches/BranchesView'
import { RemotesView } from './components/remotes/RemotesView'
import { BlameView } from './components/blame/BlameView'
import { WelcomeScreen } from './components/layout/WelcomeScreen'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import './App.css'

export default function App() {
  const store = useAppStore()

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', store.theme)
  }, [store.theme])

  useKeyboardShortcuts(store)

  const renderView = () => {
    if (!store.repo) return <WelcomeScreen onOpen={handleOpenRepo} />

    switch (store.view) {
      case 'history': return <HistoryView selectedCommit={store.selectedCommit} onSelectCommit={store.setSelectedCommit} />
      case 'staging': return <StagingView />
      case 'branches': return <BranchesView />
      case 'remotes': return <RemotesView />
      case 'blame': return <BlameView selectedFile={store.selectedFile} onSelectFile={store.setSelectedFile} />
      default: return <HistoryView selectedCommit={store.selectedCommit} onSelectCommit={store.setSelectedCommit} />
    }
  }

  const handleOpenRepo = async () => {
    try {
      const dirPath = await window.git.openDirectory()
      if (!dirPath) return
      const repoInfo = await window.git.openRepo(dirPath)
      store.setRepo(repoInfo)
    } catch (err: unknown) {
      store.setError(err instanceof Error ? err.message : 'Failed to open repository')
    }
  }

  return (
    <div className="app">
      <Toolbar
        repo={store.repo}
        theme={store.theme}
        onToggleTheme={store.toggleTheme}
        onOpenRepo={handleOpenRepo}
      />
      <div className="app-body">
        {store.repo && (
          <Sidebar
            currentView={store.view}
            onViewChange={store.setView}
          />
        )}
        <main className="main-content">
          {renderView()}
        </main>
      </div>
      {store.error && (
        <div className="error-bar">
          <span>{store.error}</span>
          <button onClick={() => store.setError(null)}>Dismiss</button>
        </div>
      )}
    </div>
  )
}
