import React, { useState, useMemo } from 'react'
import './DiffViewer.css'

interface Props {
  rawDiff: string
}

type DiffMode = 'inline' | 'side-by-side'

interface DiffLine {
  type: 'add' | 'remove' | 'context' | 'hunk'
  content: string
  oldLineNo?: number
  newLineNo?: number
}

interface DiffFile {
  header: string
  lines: DiffLine[]
  insertions: number
  deletions: number
}

function parseDiff(raw: string): DiffFile[] {
  const files: DiffFile[] = []
  const parts = raw.split(/^diff --git /m).filter(Boolean)

  for (const part of parts) {
    const lines = part.split('\n')
    const header = lines[0] || ''
    const diffLines: DiffLine[] = []
    let oldLine = 0
    let newLine = 0
    let insertions = 0
    let deletions = 0

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i]
      const hunkMatch = line.match(/^@@\s+-(\d+)(?:,\d+)?\s+\+(\d+)(?:,\d+)?\s+@@(.*)/)
      if (hunkMatch) {
        oldLine = parseInt(hunkMatch[1])
        newLine = parseInt(hunkMatch[2])
        diffLines.push({ type: 'hunk', content: line })
        continue
      }
      if (line.startsWith('+++') || line.startsWith('---') || line.startsWith('index ') ||
          line.startsWith('new file') || line.startsWith('deleted file') ||
          line.startsWith('Binary')) {
        continue
      }
      if (line.startsWith('+')) {
        diffLines.push({ type: 'add', content: line.slice(1), newLineNo: newLine++ })
        insertions++
      } else if (line.startsWith('-')) {
        diffLines.push({ type: 'remove', content: line.slice(1), oldLineNo: oldLine++ })
        deletions++
      } else if (line.startsWith(' ')) {
        diffLines.push({ type: 'context', content: line.slice(1), oldLineNo: oldLine++, newLineNo: newLine++ })
      }
    }

    files.push({ header, lines: diffLines, insertions, deletions })
  }

  return files
}

function highlightWordDiff(oldText: string, newText: string): { old: React.ReactNode; new: React.ReactNode } {
  const oldWords = oldText.split(/(\s+)/)
  const newWords = newText.split(/(\s+)/)

  // Simple word-level diff: mark changed words
  const maxLen = Math.max(oldWords.length, newWords.length)
  const oldResult: React.ReactNode[] = []
  const newResult: React.ReactNode[] = []

  for (let i = 0; i < maxLen; i++) {
    const ow = oldWords[i] ?? ''
    const nw = newWords[i] ?? ''
    if (ow === nw) {
      oldResult.push(ow)
      newResult.push(nw)
    } else {
      if (ow) oldResult.push(<mark key={i} className="diff-word-highlight-del">{ow}</mark>)
      if (nw) newResult.push(<mark key={i} className="diff-word-highlight-add">{nw}</mark>)
    }
  }

  return { old: oldResult, new: newResult }
}

export function DiffViewer({ rawDiff }: Props) {
  const [mode, setMode] = useState<DiffMode>('inline')
  const files = useMemo(() => parseDiff(rawDiff), [rawDiff])

  if (!rawDiff) return <div className="diff-empty">No diff to display</div>

  return (
    <div className="diff-viewer">
      <div className="diff-controls">
        <button
          className={`diff-mode-btn ${mode === 'inline' ? 'active' : ''}`}
          onClick={() => setMode('inline')}
        >
          Inline
        </button>
        <button
          className={`diff-mode-btn ${mode === 'side-by-side' ? 'active' : ''}`}
          onClick={() => setMode('side-by-side')}
        >
          Side by Side
        </button>
      </div>
      {files.map((file, fi) => (
        <div key={fi} className="diff-file">
          <div className="diff-file-header">
            <span className="diff-file-name">{file.header}</span>
            <span className="diff-stats">
              <span className="diff-stat-add">+{file.insertions}</span>
              <span className="diff-stat-del">-{file.deletions}</span>
            </span>
          </div>
          {mode === 'inline' ? (
            <InlineDiff lines={file.lines} />
          ) : (
            <SideBySideDiff lines={file.lines} />
          )}
        </div>
      ))}
    </div>
  )
}

function InlineDiff({ lines }: { lines: DiffLine[] }) {
  return (
    <table className="diff-table">
      <tbody>
        {lines.map((line, i) => (
          <tr key={i} className={`diff-line diff-line-${line.type}`}>
            <td className="diff-line-no">{line.oldLineNo ?? ''}</td>
            <td className="diff-line-no">{line.newLineNo ?? ''}</td>
            <td className="diff-line-prefix">
              {line.type === 'add' ? '+' : line.type === 'remove' ? '-' : line.type === 'hunk' ? '@@' : ' '}
            </td>
            <td className="diff-line-content">
              <code>{line.content}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function SideBySideDiff({ lines }: { lines: DiffLine[] }) {
  // Pair up removals and additions for word-level highlighting
  const pairs: Array<{ left: DiffLine | null; right: DiffLine | null }> = []
  let i = 0
  while (i < lines.length) {
    const line = lines[i]
    if (line.type === 'context' || line.type === 'hunk') {
      pairs.push({ left: line, right: line })
      i++
    } else if (line.type === 'remove') {
      // Collect consecutive removes, then pair with consecutive adds
      const removes: DiffLine[] = []
      while (i < lines.length && lines[i].type === 'remove') removes.push(lines[i++])
      const adds: DiffLine[] = []
      while (i < lines.length && lines[i].type === 'add') adds.push(lines[i++])
      const maxLen = Math.max(removes.length, adds.length)
      for (let j = 0; j < maxLen; j++) {
        pairs.push({ left: removes[j] || null, right: adds[j] || null })
      }
    } else if (line.type === 'add') {
      pairs.push({ left: null, right: line })
      i++
    } else {
      i++
    }
  }

  return (
    <table className="diff-table diff-table-sbs">
      <tbody>
        {pairs.map((pair, idx) => {
          const isHunk = pair.left?.type === 'hunk'
          let leftContent: React.ReactNode = pair.left?.content ?? ''
          let rightContent: React.ReactNode = pair.right?.content ?? ''

          // Word-level highlight for remove/add pairs
          if (pair.left?.type === 'remove' && pair.right?.type === 'add') {
            const wd = highlightWordDiff(pair.left.content, pair.right.content)
            leftContent = wd.old
            rightContent = wd.new
          }

          return (
            <tr key={idx}>
              <td className="diff-line-no">{pair.left?.oldLineNo ?? ''}</td>
              <td className={`diff-line-content diff-line-${isHunk ? 'hunk' : pair.left?.type ?? 'empty'}`}>
                <code>{isHunk ? pair.left?.content : leftContent}</code>
              </td>
              <td className="diff-line-no">{pair.right?.newLineNo ?? ''}</td>
              <td className={`diff-line-content diff-line-${isHunk ? 'hunk' : pair.right?.type ?? 'empty'}`}>
                <code>{isHunk ? '' : rightContent}</code>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
