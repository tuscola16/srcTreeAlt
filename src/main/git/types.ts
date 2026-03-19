export interface CommitInfo {
  hash: string
  abbreviated_hash: string
  message: string
  body: string
  author_name: string
  author_email: string
  date: string
  refs: string
  parent_hashes: string[]
}

export interface BranchInfo {
  name: string
  current: boolean
  commit: string
  label: string
  isRemote: boolean
}

export interface FileStatus {
  path: string
  index: string
  working_dir: string
  staged: boolean
}

export interface RemoteInfo {
  name: string
  fetchUrl: string
  pushUrl: string
}

export interface BlameEntry {
  hash: string
  author: string
  date: string
  line: number
  content: string
}

export interface DiffResult {
  files: Array<{
    file: string
    insertions: number
    deletions: number
    binary: boolean
  }>
  raw: string
}
