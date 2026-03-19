import React, { useEffect, useState, useCallback } from 'react'
import './BranchesView.css'

interface BranchInfo {
  name: string
  current: boolean
  commit: string
  label: string
  isRemote: boolean
}

export function BranchesView() {
  const [branches, setBranches] = useState<BranchInfo[]>([])
  const [newBranchName, setNewBranchName] = useState('')
  const [renamingBranch, setRenamingBranch] = useState<string | null>(null)
  const [renameValue, setRenameValue] = useState('')
  const [mergeTarget, setMergeTarget] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await window.git.branches()
      setBranches(result)
    } catch {}
    setLoading(false)
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const localBranches = branches.filter(b => !b.isRemote)
  const remoteBranches = branches.filter(b => b.isRemote)
  const currentBranch = branches.find(b => b.current)

  const handleCreate = async () => {
    if (!newBranchName.trim()) return
    try {
      await window.git.createBranch(newBranchName.trim())
      setNewBranchName('')
      refresh()
    } catch {}
  }

  const handleCheckout = async (name: string) => {
    try {
      await window.git.checkout(name)
      refresh()
    } catch {}
  }

  const handleDelete = async (name: string) => {
    if (!confirm(`Delete branch "${name}"?`)) return
    try {
      await window.git.deleteBranch(name, false)
      refresh()
    } catch {}
  }

  const handleRename = async () => {
    if (!renamingBranch || !renameValue.trim()) return
    try {
      await window.git.renameBranch(renamingBranch, renameValue.trim())
      setRenamingBranch(null)
      setRenameValue('')
      refresh()
    } catch {}
  }

  const handleMerge = async () => {
    if (!mergeTarget) return
    try {
      await window.git.merge(mergeTarget)
      setMergeTarget(null)
      refresh()
    } catch {}
  }

  return (
    <div className="branches-view">
      <div className="branches-header">
        <h3>Branches</h3>
        {currentBranch && (
          <span className="branches-current">Current: <strong>{currentBranch.name}</strong></span>
        )}
      </div>

      <div className="branches-create">
        <input
          className="branches-input"
          placeholder="New branch name..."
          value={newBranchName}
          onChange={e => setNewBranchName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleCreate()}
        />
        <button className="branches-btn" onClick={handleCreate}>Create</button>
      </div>

      {mergeTarget && (
        <div className="branches-merge-bar">
          <span>Merge <strong>{mergeTarget}</strong> into <strong>{currentBranch?.name}</strong>?</span>
          <button className="branches-btn" onClick={handleMerge}>Merge</button>
          <button className="branches-btn" onClick={() => setMergeTarget(null)}>Cancel</button>
        </div>
      )}

      <div className="branches-section">
        <div className="branches-section-title">Local</div>
        {localBranches.map(b => (
          <div key={b.name} className={`branches-item ${b.current ? 'current' : ''}`}>
            {renamingBranch === b.name ? (
              <div className="branches-rename-row">
                <input
                  className="branches-input"
                  value={renameValue}
                  onChange={e => setRenameValue(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleRename()}
                  autoFocus
                />
                <button className="branches-btn" onClick={handleRename}>Save</button>
                <button className="branches-btn" onClick={() => setRenamingBranch(null)}>Cancel</button>
              </div>
            ) : (
              <>
                <span className="branches-name">
                  {b.current && <span className="branches-dot" />}
                  {b.name}
                </span>
                <span className="branches-commit">{b.commit.slice(0, 7)}</span>
                <div className="branches-actions">
                  {!b.current && (
                    <>
                      <button onClick={() => handleCheckout(b.name)}>Checkout</button>
                      <button onClick={() => setMergeTarget(b.name)}>Merge</button>
                      <button onClick={() => handleDelete(b.name)}>Delete</button>
                    </>
                  )}
                  <button onClick={() => { setRenamingBranch(b.name); setRenameValue(b.name) }}>Rename</button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>

      <div className="branches-section">
        <div className="branches-section-title">Remote</div>
        {remoteBranches.map(b => (
          <div key={b.name} className="branches-item">
            <span className="branches-name">{b.name.replace('remotes/', '')}</span>
            <span className="branches-commit">{b.commit.slice(0, 7)}</span>
            <div className="branches-actions">
              <button onClick={() => handleCheckout(b.name)}>Checkout</button>
            </div>
          </div>
        ))}
        {remoteBranches.length === 0 && <div className="branches-empty">No remote branches</div>}
      </div>
    </div>
  )
}
