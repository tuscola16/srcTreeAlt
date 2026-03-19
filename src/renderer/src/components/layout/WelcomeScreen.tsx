import React from 'react'
import './WelcomeScreen.css'

interface Props {
  onOpen: () => void
}

export function WelcomeScreen({ onOpen }: Props) {
  return (
    <div className="welcome">
      <div className="welcome-content">
        <h1 className="welcome-title">srcTreeAlt</h1>
        <p className="welcome-subtitle">A lightweight Git GUI</p>
        <button className="welcome-btn" onClick={onOpen}>
          Open a Repository
        </button>
        <p className="welcome-hint">or press Ctrl+O</p>
      </div>
    </div>
  )
}
