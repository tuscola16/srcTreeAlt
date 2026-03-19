import React, { useRef, useEffect } from 'react'
import './CommitGraph.css'

interface CommitInfo {
  hash: string
  parent_hashes: string[]
}

interface Props {
  commits: CommitInfo[]
  selectedHash: string | null
}

const COLORS = [
  'var(--graph-color-1)',
  'var(--graph-color-2)',
  'var(--graph-color-3)',
  'var(--graph-color-4)',
  'var(--graph-color-5)',
  'var(--graph-color-6)',
]

const ROW_HEIGHT = 37
const COL_WIDTH = 14
const NODE_RADIUS = 4
const GRAPH_PADDING = 10

interface Lane {
  hash: string
  color: string
}

export function CommitGraph({ commits, selectedHash }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || commits.length === 0) return

    const commitIndex = new Map<string, number>()
    commits.forEach((c, i) => commitIndex.set(c.hash, i))

    // Assign lanes
    const lanes: Lane[] = []
    const commitLane = new Map<string, number>()

    const findFreeLane = (): number => {
      for (let i = 0; i < lanes.length; i++) {
        if (!lanes[i].hash) return i
      }
      return lanes.length
    }

    const colorIdx = { current: 0 }
    const nextColor = () => COLORS[colorIdx.current++ % COLORS.length]

    let maxLane = 0

    for (let i = 0; i < commits.length; i++) {
      const c = commits[i]

      // Find which lane this commit occupies
      let myLane = -1
      for (let l = 0; l < lanes.length; l++) {
        if (lanes[l].hash === c.hash) {
          myLane = l
          break
        }
      }

      if (myLane === -1) {
        myLane = findFreeLane()
        if (myLane >= lanes.length) {
          lanes.push({ hash: c.hash, color: nextColor() })
        } else {
          lanes[myLane] = { hash: c.hash, color: nextColor() }
        }
      }

      commitLane.set(c.hash, myLane)
      if (myLane > maxLane) maxLane = myLane

      // Route parents
      const parents = c.parent_hashes
      if (parents.length > 0) {
        // First parent continues in same lane
        lanes[myLane].hash = parents[0]
        // Other parents get new lanes
        for (let p = 1; p < parents.length; p++) {
          const parentInLane = lanes.findIndex(l => l.hash === parents[p])
          if (parentInLane === -1) {
            const freeLane = findFreeLane()
            if (freeLane >= lanes.length) {
              lanes.push({ hash: parents[p], color: nextColor() })
            } else {
              lanes[freeLane] = { hash: parents[p], color: nextColor() }
            }
            if (freeLane > maxLane) maxLane = freeLane
          }
        }
      } else {
        // No parents — free the lane
        lanes[myLane].hash = ''
      }
    }

    const width = (maxLane + 1) * COL_WIDTH + GRAPH_PADDING * 2
    const height = commits.length * ROW_HEIGHT
    const dpr = window.devicePixelRatio || 1

    canvas.width = width * dpr
    canvas.height = height * dpr
    canvas.style.width = width + 'px'
    canvas.style.height = height + 'px'

    const ctx = canvas.getContext('2d')!
    ctx.scale(dpr, dpr)
    ctx.clearRect(0, 0, width, height)

    // Draw edges
    ctx.lineWidth = 1.5
    for (let i = 0; i < commits.length; i++) {
      const c = commits[i]
      const myLaneIdx = commitLane.get(c.hash) ?? 0
      const x1 = GRAPH_PADDING + myLaneIdx * COL_WIDTH
      const y1 = i * ROW_HEIGHT + ROW_HEIGHT / 2

      for (const parentHash of c.parent_hashes) {
        const parentRow = commitIndex.get(parentHash)
        if (parentRow === undefined) continue
        const parentLaneIdx = commitLane.get(parentHash) ?? 0
        const x2 = GRAPH_PADDING + parentLaneIdx * COL_WIDTH
        const y2 = parentRow * ROW_HEIGHT + ROW_HEIGHT / 2

        ctx.beginPath()
        ctx.strokeStyle = lanes[myLaneIdx]?.color || COLORS[0]
        ctx.moveTo(x1, y1)
        if (x1 === x2) {
          ctx.lineTo(x2, y2)
        } else {
          const midY = y1 + ROW_HEIGHT / 2
          ctx.bezierCurveTo(x1, midY, x2, midY, x2, y2)
        }
        ctx.stroke()
      }
    }

    // Draw nodes
    for (let i = 0; i < commits.length; i++) {
      const c = commits[i]
      const laneIdx = commitLane.get(c.hash) ?? 0
      const x = GRAPH_PADDING + laneIdx * COL_WIDTH
      const y = i * ROW_HEIGHT + ROW_HEIGHT / 2

      ctx.beginPath()
      ctx.arc(x, y, NODE_RADIUS, 0, Math.PI * 2)

      if (c.hash === selectedHash) {
        ctx.fillStyle = 'var(--accent)'
        ctx.strokeStyle = 'var(--accent)'
      } else {
        ctx.fillStyle = lanes[laneIdx]?.color || COLORS[0]
        ctx.strokeStyle = lanes[laneIdx]?.color || COLORS[0]
      }
      ctx.fill()
      ctx.stroke()
    }
  }, [commits, selectedHash])

  return (
    <div className="commit-graph">
      <canvas ref={canvasRef} />
    </div>
  )
}
