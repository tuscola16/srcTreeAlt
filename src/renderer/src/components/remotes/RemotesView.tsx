import React, { useEffect, useState, useCallback } from 'react'
import './RemotesView.css'

interface RemoteInfo {
  name: string
  fetchUrl: string
  pushUrl: string
}

export function RemotesView() {
  const [remotes, setRemotes] = useState<RemoteInfo[]>([])
  const [newName, setNewName] = useState('')
  const [newUrl, setNewUrl] = useState('')
  const [currentBranch, setCurrentBranch] = useState('')

  const refresh = useCallback(async () => {
    try {
      const [r, branch] = await Promise.all([
        window.git.remotes(),
        window.git.currentBranch()
      ])
      setRemotes(r)
      setCurrentBranch(branch)
    } catch {}
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const handleAdd = async () => {
    if (!newName.trim() || !newUrl.trim()) return
    try {
      await window.git.addRemote(newName.trim(), newUrl.trim())
      setNewName('')
      setNewUrl('')
      refresh()
    } catch {}
  }

  const handleRemove = async (name: string) => {
    if (!confirm(`Remove remote "${name}"?`)) return
    try {
      await window.git.removeRemote(name)
      refresh()
    } catch {}
  }

  const handleFetch = async (remote?: string) => {
    try { await window.git.fetch(remote) } catch {}
    refresh()
  }

  const handlePull = async (remote: string) => {
    try { await window.git.pull(remote, currentBranch) } catch {}
  }

  const handlePush = async (remote: string) => {
    try { await window.git.push(remote, currentBranch) } catch {}
  }

  const handleSetUpstream = async (remote: string) => {
    try { await window.git.setUpstream(remote, currentBranch) } catch {}
  }

  return (
    <div className="remotes-view">
      <div className="remotes-header">
        <h3>Remotes</h3>
        <button className="remotes-btn" onClick={() => handleFetch()}>Fetch All</button>
      </div>

      <div className="remotes-add">
        <input
          className="remotes-input"
          placeholder="Remote name..."
          value={newName}
          onChange={e => setNewName(e.target.value)}
        />
        <input
          className="remotes-input remotes-url-input"
          placeholder="Remote URL..."
          value={newUrl}
          onChange={e => setNewUrl(e.target.value)}
        />
        <button className="remotes-btn" onClick={handleAdd}>Add</button>
      </div>

      <div className="remotes-list">
        {remotes.map(r => (
          <div key={r.name} className="remotes-item">
            <div className="remotes-item-header">
              <span className="remotes-name">{r.name}</span>
              <div className="remotes-item-actions">
                <button onClick={() => handleFetch(r.name)}>Fetch</button>
                <button onClick={() => handlePull(r.name)}>Pull</button>
                <button onClick={() => handlePush(r.name)}>Push</button>
                <button onClick={() => handleSetUpstream(r.name)} title={`Set ${r.name}/${currentBranch} as upstream`}>Set Upstream</button>
                <button className="btn-danger" onClick={() => handleRemove(r.name)}>Remove</button>
              </div>
            </div>
            <div className="remotes-urls">
              <div><span className="remotes-url-label">Fetch:</span> {r.fetchUrl}</div>
              <div><span className="remotes-url-label">Push:</span> {r.pushUrl}</div>
            </div>
          </div>
        ))}
        {remotes.length === 0 && <div className="remotes-empty">No remotes configured</div>}
      </div>
    </div>
  )
}
