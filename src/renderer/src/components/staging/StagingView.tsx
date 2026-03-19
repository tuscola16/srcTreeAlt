import React, { useEffect, useState, useCallback } from 'react'
import { DiffViewer } from '../diff/DiffViewer'
import './StagingView.css'

interface FileStatus {
  path: string
  index: string
  working_dir: string
  staged: boolean
}

export function StagingView() {
  const [files, setFiles] = useState<FileStatus[]>([])
  const [currentBranch, setCurrentBranch] = useState('')
  const [commitMsg, setCommitMsg] = useState('')
  const [amend, setAmend] = useState(false)
  const [selectedFile, setSelectedFile] = useState<string | null>(null)
  const [diffRaw, setDiffRaw] = useState('')
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const status = await window.git.status()
      setFiles(status.files)
      setCurrentBranch(status.current || '')
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    if (!selectedFile) { setDiffRaw(''); return }
    const file = files.find(f => f.path === selectedFile)
    const staged = file?.staged ?? false
    window.git.diff({ staged, file: selectedFile }).then(setDiffRaw).catch(() => setDiffRaw(''))
  }, [selectedFile, files])

  const staged = files.filter(f => f.staged)
  const unstaged = files.filter(f => !f.staged)

  const handleStage = async (paths: string[]) => {
    await window.git.stage(paths)
    refresh()
  }

  const handleUnstage = async (paths: string[]) => {
    await window.git.unstage(paths)
    refresh()
  }

  const handleDiscard = async (paths: string[]) => {
    if (!confirm(`Discard changes to ${paths.length} file(s)? This cannot be undone.`)) return
    await window.git.discard(paths)
    refresh()
  }

  const handleCommit = async () => {
    if (!commitMsg.trim()) return
    try {
      if (amend) {
        await window.git.amend(commitMsg)
      } else {
        await window.git.commit(commitMsg)
      }
      setCommitMsg('')
      setAmend(false)
      refresh()
    } catch {}
  }

  const statusLabel = (f: FileStatus) => {
    const codes: Record<string, string> = {
      'M': 'Modified', 'A': 'Added', 'D': 'Deleted', 'R': 'Renamed',
      '?': 'Untracked', '!': 'Ignored', 'C': 'Copied', 'U': 'Conflict'
    }
    const code = f.staged ? f.index : f.working_dir
    return codes[code] || code
  }

  return (
    <div className="staging-view">
      <div className="staging-panels">
        <div className="staging-left">
          <div className="staging-section">
            <div className="staging-section-header">
              <span>Unstaged ({unstaged.length})</span>
              {unstaged.length > 0 && (
                <div className="staging-section-actions">
                  <button onClick={() => handleStage(unstaged.map(f => f.path))}>Stage All</button>
                  <button className="btn-danger" onClick={() => handleDiscard(unstaged.map(f => f.path))}>Discard All</button>
                </div>
              )}
            </div>
            <div className="staging-file-list">
              {unstaged.map(f => (
                <div
                  key={f.path}
                  className={`staging-file ${selectedFile === f.path ? 'selected' : ''}`}
                  onClick={() => setSelectedFile(f.path)}
                >
                  <span className={`staging-status status-${f.working_dir}`}>{statusLabel(f)}</span>
                  <span className="staging-filename">{f.path}</span>
                  <div className="staging-file-actions">
                    <button onClick={(e) => { e.stopPropagation(); handleStage([f.path]) }}>Stage</button>
                    <button className="btn-danger" onClick={(e) => { e.stopPropagation(); handleDiscard([f.path]) }}>Discard</button>
                  </div>
                </div>
              ))}
              {unstaged.length === 0 && <div className="staging-empty">No unstaged changes</div>}
            </div>
          </div>

          <div className="staging-section">
            <div className="staging-section-header">
              <span>Staged ({staged.length})</span>
              {staged.length > 0 && (
                <button onClick={() => handleUnstage(staged.map(f => f.path))}>Unstage All</button>
              )}
            </div>
            <div className="staging-file-list">
              {staged.map(f => (
                <div
                  key={f.path}
                  className={`staging-file ${selectedFile === f.path ? 'selected' : ''}`}
                  onClick={() => setSelectedFile(f.path)}
                >
                  <span className={`staging-status status-${f.index}`}>{statusLabel(f)}</span>
                  <span className="staging-filename">{f.path}</span>
                  <button onClick={(e) => { e.stopPropagation(); handleUnstage([f.path]) }}>Unstage</button>
                </div>
              ))}
              {staged.length === 0 && <div className="staging-empty">No staged changes</div>}
            </div>
          </div>

          <div className="staging-commit-area">
            <div className="staging-branch-info">On branch: <strong>{currentBranch}</strong></div>
            <textarea
              className="staging-commit-input"
              placeholder="Commit message..."
              value={commitMsg}
              onChange={e => setCommitMsg(e.target.value)}
              rows={3}
            />
            <div className="staging-commit-actions">
              <label className="staging-amend-label">
                <input type="checkbox" checked={amend} onChange={e => setAmend(e.target.checked)} />
                Amend
              </label>
              <button
                className="staging-commit-btn"
                onClick={handleCommit}
                disabled={!commitMsg.trim() || staged.length === 0}
              >
                {amend ? 'Amend Commit' : 'Commit'}
              </button>
            </div>
          </div>
        </div>

        <div className="staging-right">
          {diffRaw ? (
            <DiffViewer rawDiff={diffRaw} />
          ) : (
            <div className="staging-no-diff">Select a file to see its diff</div>
          )}
        </div>
      </div>
    </div>
  )
}
