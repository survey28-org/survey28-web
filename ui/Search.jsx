import React, { useEffect } from 'react'

export function Search({ searchRef, search, onSearch, label }) {
  useEffect(() => {
    function focusSearch(event) {
      if (event.key !== '/' || event.defaultPrevented || event.isComposing
        || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
        || event.target.isContentEditable || event.target.closest('input,textarea,select')) return
      event.preventDefault()
      searchRef.current?.focus()
    }

    window.addEventListener('keydown', focusSearch)
    return () => window.removeEventListener('keydown', focusSearch)
  }, [searchRef])

  function handleSearchKeyDown(event) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (search) onSearch('')
    else event.currentTarget.blur()
  }

  function clearSearch() {
    onSearch('')
    searchRef.current?.focus()
  }

  return <div className="index-tools__search">
    <svg className="index-tools__search-icon" width="16" height="16" viewBox="0 0 20 20"
      fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
      focusable="false" aria-hidden="true">
      <circle cx="8.25" cy="8.25" r="5.7" />
      <path d="m12.45 12.45 4.5 4.5" />
    </svg>
    <input ref={searchRef} type="search" value={search} placeholder="Search"
      aria-label={label} aria-keyshortcuts="/" onKeyDown={handleSearchKeyDown}
      onChange={event => onSearch(event.target.value)} />
    {!search && <kbd aria-hidden="true">/</kbd>}
    {search ? <button type="button" className="index-tools__clear" aria-label="Clear search"
      onClick={clearSearch}>
      <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor"
        strokeWidth="1.5" strokeLinecap="round" focusable="false" aria-hidden="true">
        <path d="m5 5 10 10M15 5 5 15" />
      </svg>
    </button> : null}
  </div>
}
