import { useState, useCallback } from 'react'

export type View = 'history' | 'staging' | 'branches' | 'remotes' | 'blame'
export type Theme = 'light' | 'dark'

export interface RepoInfo {
  path: string
  name: string
}

export interface AppState {
  repo: RepoInfo | null
  view: View
  theme: Theme
  selectedCommit: string | null
  selectedFile: string | null
  error: string | null
}

const THEME_KEY = 'srctreealt-theme'

function getInitialTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    if (stored === 'dark' || stored === 'light') return stored
  } catch {}
  return 'light'
}

export function useAppStore() {
  const [state, setState] = useState<AppState>({
    repo: null,
    view: 'history',
    theme: getInitialTheme(),
    selectedCommit: null,
    selectedFile: null,
    error: null,
  })

  const setRepo = useCallback((repo: RepoInfo | null) => {
    setState(s => ({ ...s, repo, selectedCommit: null, selectedFile: null, error: null }))
  }, [])

  const setView = useCallback((view: View) => {
    setState(s => ({ ...s, view }))
  }, [])

  const setTheme = useCallback((theme: Theme) => {
    localStorage.setItem(THEME_KEY, theme)
    setState(s => ({ ...s, theme }))
  }, [])

  const toggleTheme = useCallback(() => {
    setState(s => {
      const theme = s.theme === 'light' ? 'dark' : 'light'
      localStorage.setItem(THEME_KEY, theme)
      return { ...s, theme }
    })
  }, [])

  const setSelectedCommit = useCallback((hash: string | null) => {
    setState(s => ({ ...s, selectedCommit: hash }))
  }, [])

  const setSelectedFile = useCallback((file: string | null) => {
    setState(s => ({ ...s, selectedFile: file }))
  }, [])

  const setError = useCallback((error: string | null) => {
    setState(s => ({ ...s, error }))
  }, [])

  return {
    ...state,
    setRepo,
    setView,
    setTheme,
    toggleTheme,
    setSelectedCommit,
    setSelectedFile,
    setError,
  }
}
