import React from 'react'

export function Search({ label, placeholder = 'Search' }) {
  return <div className="index-tools__search">
    <svg className="index-tools__search-icon" width="16" height="16" viewBox="0 0 20 20"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
      focusable="false" aria-hidden="true">
      <circle cx="8.25" cy="8.25" r="5.7" />
      <path d="m12.45 12.45 4.5 4.5" />
    </svg>
    <input type="search" placeholder={placeholder} aria-label={label} aria-keyshortcuts="/" />
    <button hidden type="button" className="index-tools__clear" aria-label="Clear search">
      <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" focusable="false" aria-hidden="true">
        <path d="m5 5 10 10M15 5 5 15" />
      </svg>
    </button>
  </div>
}
