import React, { useEffect, useState } from 'react'

export function CopyButton({ getText, label = 'Copy for agent', description, onBlocked, id }) {
  const [status, setStatus] = useState('')
  useEffect(() => {
    if (!status) return
    const timer = setTimeout(() => setStatus(''), 1800)
    return () => clearTimeout(timer)
  }, [status])

  async function copy() {
    const text = getText()
    try {
      await navigator.clipboard.writeText(text)
      setStatus('Copied')
    } catch {
      onBlocked(text)
      setStatus('Try again')
    }
  }

  return <button id={id} className="copy-button" onClick={copy} aria-label={description}>
    <svg width="14" height="14" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">
      {status === 'Copied' ? <path d="m3 9 4 4 8-9"/> : <><rect x="6" y="6" width="10" height="10" rx="1.5"/><path d="M12 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1"/></>}
    </svg>
    <span aria-live="polite">{status || label}</span>
  </button>
}
