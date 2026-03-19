import React, { useEffect, useState, useCallback } from 'react'
import { CommitGraph } from '../graph/CommitGraph'
import { DiffViewer } from '../diff/DiffViewer'
import './HistoryView.css'

interface CommitInfo {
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

interface Props {
  selectedCommit: string | null
  onSelectCommit: (hash: string | null) => void
}

export function HistoryView({ selectedCommit, onSelectCommit }: Props) {
  const [commits, setCommits] = useState<CommitInfo[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [diffRaw, setDiffRaw] = useState('')

  const loadCommits = useCallback(async () => {
    setLoading(true)
    try {
      const result = await window.git.log({
        maxCount: 200,
        search: search || undefined,
      })
      setCommits(result)
    } catch {
      setCommits([])
    }
    setLoading(false)
  }, [search])

  useEffect(() => {
    loadCommits()
  }, [loadCommits])

  useEffect(() => {
    if (!selectedCommit) { setDiffRaw(''); return }
    window.git.diff({ commit: selectedCommit }).then(setDiffRaw).catch(() => setDiffRaw(''))
  }, [selectedCommit])

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString() + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="history-view">
      <div className="history-top">
        <div className="history-toolbar">
          <input
            className="history-search"
            type="text"
            placeholder="Search commits... (message, author)"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <button className="history-refresh-btn" onClick={loadCommits} title="Refresh">
            Refresh
          </button>
        </div>
        <div className="history-list-container">
          <CommitGraph commits={commits} selectedHash={selectedCommit} />
          <div className="history-list">
            {loading && <div className="history-loading">Loading...</div>}
            {commits.map(c => (
              <div
                key={c.hash}
                className={`history-item ${selectedCommit === c.hash ? 'selected' : ''}`}
                onClick={() => onSelectCommit(c.hash === selectedCommit ? null : c.hash)}
              >
                <div className="history-item-header">
                  <span className="history-message">{c.message}</span>
                  {c.refs && <span className="history-refs">{c.refs}</span>}
                </div>
                <div className="history-item-meta">
                  <span className="history-sha" title={c.hash}>{c.abbreviated_hash}</span>
                  <span className="history-author">{c.author_name}</span>
                  <span className="history-date">{formatDate(c.date)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      {selectedCommit && diffRaw && (
        <div className="history-diff-panel">
          <DiffViewer rawDiff={diffRaw} />
        </div>
      )}
    </div>
  )
}
