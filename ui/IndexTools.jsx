import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { Search } from './Search.jsx'

const sortOptions = [
  { value: 'new', label: 'Newest' },
  { value: 'old', label: 'Oldest' },
  { value: 'most', label: 'Most follow-ups' },
]

const chronological = sortOptions.slice(0, 2)

export function IndexTools({ searchRef, search, onSearch, order, onOrder, followups, label = 'findings',
  options = followups ? chronological : sortOptions }) {
  const sortRef = useRef(null)
  const triggerRef = useRef(null)
  const menuRef = useRef(null)
  const menuId = useId()
  const selected = options.find(option => option.value === order)
  const [activeValue, setActiveValue] = useState(null)
  const menuOpen = activeValue !== null

  useLayoutEffect(() => {
    if (!menuOpen) return
    const menu = menuRef.current
    const bounds = triggerRef.current.getBoundingClientRect()
    const below = window.innerHeight - bounds.bottom
    const above = bounds.top
    menu.classList.toggle('above', below < menu.offsetHeight + 14 && above > below)
    menu.style.maxHeight = `${Math.max(48, Math.max(below, above) - 14)}px`
  }, [menuOpen])

  useLayoutEffect(() => {
    if (menuOpen) menuRef.current.querySelector('[tabindex="0"]').focus()
  }, [activeValue])

  useEffect(() => {
    if (!menuOpen) return

    function dismiss(event) {
      if (!sortRef.current.contains(event.target)) setActiveValue(null)
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss, true)
    return () => {
      document.removeEventListener('pointerdown', dismiss, true)
      document.removeEventListener('focusin', dismiss, true)
    }
  }, [menuOpen])

  function closeMenu() {
    setActiveValue(null)
    triggerRef.current.focus({ preventScroll: true })
  }

  function choose(value) {
    onOrder(value)
    closeMenu()
  }

  function handleTriggerKeyDown(event) {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    setActiveValue(order)
  }

  function handleMenuKeyDown(event) {
    const index = options.findIndex(option => option.value === activeValue)
    const last = options.length - 1
    let next
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = index <= 0 ? last : index - 1
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = last

    if (next !== undefined) {
      event.preventDefault()
      setActiveValue(options[next].value)
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(activeValue)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu()
    }
    if (event.key === 'Tab') closeMenu()
  }

  return <div className="index-tools">
    <Search searchRef={searchRef} search={search} onSearch={onSearch} label={`Search ${label}`} />
    <div className="index-tools__sort" ref={sortRef}>
      <button ref={triggerRef} type="button" className="index-tools__sort-trigger"
        aria-label={`Sort ${label}: ${selected.label}`} aria-haspopup="listbox"
        aria-expanded={menuOpen} aria-controls={menuOpen ? menuId : undefined}
        onClick={() => menuOpen ? closeMenu() : setActiveValue(order)} onKeyDown={handleTriggerKeyDown}>
        <span>{selected.label}</span>
        <svg className="index-tools__chevron" width="14" height="14" viewBox="0 0 20 20"
          fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"
          strokeLinejoin="round" focusable="false" aria-hidden="true">
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>
      {menuOpen ? <div id={menuId} ref={menuRef} className="index-tools__menu" role="listbox"
        aria-label={`Sort ${label}`} onKeyDown={handleMenuKeyDown}>
        {options.map(option => <button key={option.value} type="button" role="option"
          aria-selected={option.value === order} tabIndex={option.value === activeValue ? 0 : -1}
          className="index-tools__option" onClick={() => choose(option.value)}>
          <span>{option.label}</span>
          <svg className="index-tools__check" width="14" height="14" viewBox="0 0 16 16"
            fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round"
            strokeLinejoin="round" focusable="false" aria-hidden="true">
            <path d="m3 8.25 3 3 7-7" />
          </svg>
        </button>)}
      </div> : null}
    </div>
  </div>
}
