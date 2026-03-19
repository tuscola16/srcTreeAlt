import { useEffect } from 'react'
import type { View } from '../stores/appStore'

interface Store {
  repo: { path: string; name: string } | null
  setView: (view: View) => void
  toggleTheme: () => void
}

export function useKeyboardShortcuts(store: Store) {
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const ctrl = e.ctrlKey || e.metaKey

      // Ctrl+1-5: switch views (only if repo is open)
      if (ctrl && store.repo) {
        const viewMap: Record<string, View> = {
          '1': 'history',
          '2': 'staging',
          '3': 'branches',
          '4': 'remotes',
          '5': 'blame',
        }
        if (viewMap[e.key]) {
          e.preventDefault()
          store.setView(viewMap[e.key])
          return
        }
      }

      // Ctrl+O: open repo (handled by toolbar, but just in case)
      // Ctrl+T: toggle theme
      if (ctrl && e.key === 't') {
        e.preventDefault()
        store.toggleTheme()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [store])
}
