import { contextBridge, ipcRenderer } from 'electron'

const api = {
  // Dialog
  openDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),

  // Repository
  openRepo: (path: string) => ipcRenderer.invoke('git:openRepo', path),
  getRepoPath: () => ipcRenderer.invoke('git:getRepoPath'),

  // Log
  log: (options?: { maxCount?: number; file?: string; search?: string }) =>
    ipcRenderer.invoke('git:log', options),

  // Branches
  branches: () => ipcRenderer.invoke('git:branches'),
  currentBranch: () => ipcRenderer.invoke('git:currentBranch'),
  createBranch: (name: string) => ipcRenderer.invoke('git:createBranch', name),
  deleteBranch: (name: string, force: boolean) => ipcRenderer.invoke('git:deleteBranch', name, force),
  renameBranch: (oldName: string, newName: string) => ipcRenderer.invoke('git:renameBranch', oldName, newName),
  checkout: (branch: string) => ipcRenderer.invoke('git:checkout', branch),
  merge: (branch: string) => ipcRenderer.invoke('git:merge', branch),

  // Status / Staging
  status: () => ipcRenderer.invoke('git:status'),
  stage: (files: string[]) => ipcRenderer.invoke('git:stage', files),
  unstage: (files: string[]) => ipcRenderer.invoke('git:unstage', files),
  discard: (files: string[]) => ipcRenderer.invoke('git:discard', files),
  commit: (message: string) => ipcRenderer.invoke('git:commit', message),
  amend: (message: string) => ipcRenderer.invoke('git:amend', message),

  // Diff
  diff: (options?: { staged?: boolean; commit?: string; file?: string }) =>
    ipcRenderer.invoke('git:diff', options),
  diffStats: (commit?: string) => ipcRenderer.invoke('git:diffStats', commit),

  // Remotes
  remotes: () => ipcRenderer.invoke('git:remotes'),
  addRemote: (name: string, url: string) => ipcRenderer.invoke('git:addRemote', name, url),
  removeRemote: (name: string) => ipcRenderer.invoke('git:removeRemote', name),
  fetch: (remote?: string) => ipcRenderer.invoke('git:fetch', remote),
  pull: (remote?: string, branch?: string) => ipcRenderer.invoke('git:pull', remote, branch),
  push: (remote?: string, branch?: string) => ipcRenderer.invoke('git:push', remote, branch),
  setUpstream: (remote: string, branch: string) => ipcRenderer.invoke('git:setUpstream', remote, branch),

  // Blame
  blame: (filePath: string) => ipcRenderer.invoke('git:blame', filePath),
}

contextBridge.exposeInMainWorld('git', api)

export type GitApi = typeof api
