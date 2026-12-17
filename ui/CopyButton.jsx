import React from 'react'

export function CopyButton({ label = 'Copy for agent', description, id, hidden }) {
  return <button type="button" id={id} className="copy-action copy-button" aria-label={description} hidden={hidden}>
    <span className="copy-label">{label}</span>
    <span className="copy-status" role="status" />
  </button>
}
