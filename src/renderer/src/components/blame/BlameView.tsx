import React, { useState, useCallback } from 'react'
import './BlameView.css'

interface BlameEntry {
  hash: string
  author: string
  date: string
  line: number
  content: string
}

interface Props {
  selectedFile: string | null
  onSelectFile: (file: string | null) => void
}

export function BlameView({ selectedFile, onSelectFile }: Props) {
  const [filePath, setFilePath] = useState('')
  const [blameData, setBlameData] = useState<BlameEntry[]>([])
  const [fileHistory, setFileHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(false)
  const [mode, setMode] = useState<'blame' | 'history'>('blame')
  const [error, setError] = useState('')

  const handleBlame = useCallback(async (path?: string) => {
    const target = path || filePath.trim()
    if (!target) return
    setLoading(true)
    setError('')
    try {
      const data = await window.git.blame(target)
      setBlameData(data)
      onSelectFile(target)
      setMode('blame')
    } catch (err: any) {
      setError(err.message || 'Failed to load blame')
      setBlameData([])
    }
    setLoading(false)
  }, [filePath, onSelectFile])

  const handleFileHistory = useCallback(async (path?: string) => {
    const target = path || filePath.trim()
    if (!target) return
    setLoading(true)
    setError('')
    try {
      const data = await window.git.log({ file: target, maxCount: 100 })
      setFileHistory(data)
      onSelectFile(target)
      setMode('history')
    } catch (err: any) {
      setError(err.message || 'Failed to load file history')
      setFileHistory([])
    }
    setLoading(false)
  }, [filePath, onSelectFile])

  const formatDate = (iso: string) => {
    const d = new Date(iso)
    return d.toLocaleDateString()
  }

  return (
    <div className="blame-view">
      <div className="blame-toolbar">
        <input
          className="blame-file-input"
          placeholder="File path (relative to repo root)..."
          value={filePath}
          onChange={e => setFilePath(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleBlame()}
        />
        <button className="blame-btn" onClick={() => handleBlame()}>Blame</button>
        <button className="blame-btn" onClick={() => handleFileHistory()}>File History</button>
      </div>

      {error && <div className="blame-error">{error}</div>}
      {loading && <div className="blame-loading">Loading...</div>}

      {mode === 'blame' && blameData.length > 0 && (
        <div className="blame-content">
          <table className="blame-table">
            <tbody>
              {blameData.map((entry, i) => (
                <tr key={i} className="blame-row">
                  <td className="blame-info">
                    <span className="blame-hash" title={entry.hash}>{entry.hash.slice(0, 7)}</span>
                    <span className="blame-author">{entry.author}</span>
                    <span className="blame-date">{formatDate(entry.date)}</span>
                  </td>
                  <td className="blame-line-no">{entry.line}</td>
                  <td className="blame-code">
                    <code>{entry.content}</code>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {mode === 'history' && fileHistory.length > 0 && (
        <div className="blame-history">
          {fileHistory.map((c: any) => (
            <div key={c.hash} className="blame-history-item">
              <div className="blame-history-header">
                <span className="blame-history-message">{c.message}</span>
                <span className="blame-history-sha">{c.abbreviated_hash}</span>
              </div>
              <div className="blame-history-meta">
                <span>{c.author_name}</span>
                <span>{formatDate(c.date)}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && blameData.length === 0 && fileHistory.length === 0 && !error && (
        <div className="blame-empty">
          Enter a file path and click Blame or File History
        </div>
      )}
    </div>
  )
}
