import type { GitApi } from '../../preload/index'

declare global {
  interface Window {
    git: GitApi
  }
}
