import { IpcMain } from 'electron'
import simpleGit, { SimpleGit } from 'simple-git'
import type { CommitInfo, BranchInfo, FileStatus, RemoteInfo, BlameEntry } from './types'

let git: SimpleGit | null = null
let currentRepoPath: string | null = null

function getGit(): SimpleGit {
  if (!git) throw new Error('No repository opened')
  return git
}

export function registerGitHandlers(ipcMain: IpcMain): void {
  // Repository
  ipcMain.handle('git:openRepo', async (_e, repoPath: string) => {
    git = simpleGit(repoPath)
    const isRepo = await git.checkIsRepo()
    if (!isRepo) {
      git = null
      throw new Error('Not a git repository: ' + repoPath)
    }
    currentRepoPath = repoPath
    return { path: repoPath, name: repoPath.split(/[\\/]/).pop() }
  })

  ipcMain.handle('git:getRepoPath', () => currentRepoPath)

  // Log
  ipcMain.handle('git:log', async (_e, options?: { maxCount?: number; file?: string; search?: string }) => {
    const g = getGit()
    const args = ['log', '--format=%H|%h|%s|%b§§|%an|%ae|%aI|%D|%P', '--no-color']

    if (options?.maxCount) args.push(`-n`, `${options.maxCount}`)
    if (options?.search) args.push(`--grep=${options.search}`)
    if (options?.file) args.push('--', options.file)

    const raw = await g.raw(args)
    if (!raw.trim()) return []

    return raw.trim().split('\n').map((line): CommitInfo => {
      const [hashAndMore, rest] = line.split('§§|')
      const hashParts = hashAndMore.split('|')
      const restParts = rest.split('|')
      return {
        hash: hashParts[0],
        abbreviated_hash: hashParts[1],
        message: hashParts[2],
        body: hashParts.slice(3).join('|'),
        author_name: restParts[0],
        author_email: restParts[1],
        date: restParts[2],
        refs: restParts[3],
        parent_hashes: (restParts[4] || '').trim().split(' ').filter(Boolean)
      }
    })
  })

  // Branches
  ipcMain.handle('git:branches', async () => {
    const g = getGit()
    const summary = await g.branch(['-a', '-v'])
    const branches: BranchInfo[] = Object.entries(summary.branches).map(([name, info]) => ({
      name,
      current: info.current,
      commit: info.commit,
      label: info.label,
      isRemote: name.startsWith('remotes/')
    }))
    return branches
  })

  ipcMain.handle('git:currentBranch', async () => {
    const g = getGit()
    return (await g.branch()).current
  })

  ipcMain.handle('git:createBranch', async (_e, name: string) => {
    return getGit().checkoutLocalBranch(name)
  })

  ipcMain.handle('git:deleteBranch', async (_e, name: string, force: boolean) => {
    return getGit().deleteLocalBranch(name, force)
  })

  ipcMain.handle('git:renameBranch', async (_e, oldName: string, newName: string) => {
    return getGit().raw(['branch', '-m', oldName, newName])
  })

  ipcMain.handle('git:checkout', async (_e, branch: string) => {
    return getGit().checkout(branch)
  })

  ipcMain.handle('git:merge', async (_e, branch: string) => {
    return getGit().merge([branch])
  })

  // Status / Staging
  ipcMain.handle('git:status', async () => {
    const g = getGit()
    const status = await g.status()
    const files: FileStatus[] = status.files.map(f => ({
      path: f.path,
      index: f.index || ' ',
      working_dir: f.working_dir || ' ',
      staged: f.index !== ' ' && f.index !== '?'
    }))
    return { files, current: status.current, tracking: status.tracking }
  })

  ipcMain.handle('git:stage', async (_e, files: string[]) => {
    return getGit().add(files)
  })

  ipcMain.handle('git:unstage', async (_e, files: string[]) => {
    return getGit().reset(['HEAD', '--', ...files])
  })

  ipcMain.handle('git:discard', async (_e, files: string[]) => {
    return getGit().checkout(['--', ...files])
  })

  ipcMain.handle('git:commit', async (_e, message: string) => {
    return getGit().commit(message)
  })

  ipcMain.handle('git:amend', async (_e, message: string) => {
    return getGit().commit(message, undefined, { '--amend': null })
  })

  // Diff
  ipcMain.handle('git:diff', async (_e, options?: { staged?: boolean; commit?: string; file?: string }) => {
    const g = getGit()
    const args = ['diff', '--no-color']
    if (options?.staged) args.push('--cached')
    if (options?.commit) args.push(`${options.commit}~1`, options.commit)
    if (options?.file) args.push('--', options.file)
    return g.raw(args)
  })

  ipcMain.handle('git:diffStats', async (_e, commit?: string) => {
    const g = getGit()
    const args = ['diff', '--stat', '--no-color']
    if (commit) args.push(`${commit}~1`, commit)
    return g.raw(args)
  })

  // Remotes
  ipcMain.handle('git:remotes', async () => {
    const g = getGit()
    const remotes = await g.getRemotes(true)
    return remotes.map((r): RemoteInfo => ({
      name: r.name,
      fetchUrl: r.refs.fetch || '',
      pushUrl: r.refs.push || ''
    }))
  })

  ipcMain.handle('git:addRemote', async (_e, name: string, url: string) => {
    return getGit().addRemote(name, url)
  })

  ipcMain.handle('git:removeRemote', async (_e, name: string) => {
    return getGit().removeRemote(name)
  })

  ipcMain.handle('git:fetch', async (_e, remote?: string) => {
    const g = getGit()
    return remote ? g.fetch(remote) : g.fetch()
  })

  ipcMain.handle('git:pull', async (_e, remote?: string, branch?: string) => {
    const g = getGit()
    if (remote && branch) return g.pull(remote, branch)
    return g.pull()
  })

  ipcMain.handle('git:push', async (_e, remote?: string, branch?: string) => {
    const g = getGit()
    if (remote && branch) return g.push(remote, branch)
    return g.push()
  })

  ipcMain.handle('git:setUpstream', async (_e, remote: string, branch: string) => {
    return getGit().push(['-u', remote, branch])
  })

  // Blame
  ipcMain.handle('git:blame', async (_e, filePath: string) => {
    const g = getGit()
    const raw = await g.raw(['blame', '--porcelain', filePath])
    const entries: BlameEntry[] = []
    const lines = raw.split('\n')
    let i = 0
    while (i < lines.length) {
      const headerMatch = lines[i].match(/^([0-9a-f]{40})\s+(\d+)\s+(\d+)/)
      if (!headerMatch) { i++; continue }
      const hash = headerMatch[1]
      const lineNum = parseInt(headerMatch[3])
      let author = ''
      let date = ''
      i++
      while (i < lines.length && !lines[i].startsWith('\t')) {
        if (lines[i].startsWith('author ')) author = lines[i].slice(7)
        if (lines[i].startsWith('author-time ')) {
          const ts = parseInt(lines[i].slice(12))
          date = new Date(ts * 1000).toISOString()
        }
        i++
      }
      const content = i < lines.length ? lines[i].slice(1) : ''
      entries.push({ hash, author, date, line: lineNum, content })
      i++
    }
    return entries
  })
}
