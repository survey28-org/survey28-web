import React from 'react'
import { Search } from './Search.jsx'

function menuId(subject) {
  return `sort-${String(subject).toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
}

export function IndexTools({ subject, options, order }) {
  const selected = options.find(option => option.value === order) ?? options[0]
  const id = menuId(subject)

  return <div className="index-tools">
    <Search label={`Search ${subject}`} />
    <div className="index-tools__sort">
      <button type="button" className="index-tools__sort-trigger" data-order={selected.value}
        aria-label={`Sort ${subject}: ${selected.label}`} aria-haspopup="listbox"
        aria-expanded="false" aria-controls={id}>
        <span>{selected.label}</span>
        <svg className="index-tools__chevron" width="14" height="14" viewBox="0 0 20 20"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
          strokeLinejoin="round" focusable="false" aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      <div id={id} hidden className="index-tools__menu" role="listbox" aria-label={`Sort ${subject}`}>
        {options.map(option => <button key={option.value} type="button" role="option"
          data-order={option.value} aria-selected={option.value === selected.value ? 'true' : 'false'}
          tabIndex={option.value === selected.value ? 0 : -1} className="index-tools__option">
          <span>{option.label}</span>
          <span className="index-tools__check" aria-hidden="true" />
        </button>)}
      </div>
    </div>
  </div>
}
