import React, { useLayoutEffect, useRef } from 'react'

export function Choices({ options, routes, value, onChange, label, field }) {
  const ids = Object.keys(routes ?? options)
  const rail = useRef(null)

  useLayoutEffect(() => {
    const bar = rail.current
    const target = bar.querySelector('[aria-checked="true"], [aria-current="page"]')
    const viewport = bar.parentElement
    const edge = 28
    function showOverflow() {
      const { scrollLeft, scrollWidth, clientWidth } = viewport
      viewport.style.setProperty('--fade-start', `${Math.min(edge, Math.max(0, scrollLeft))}px`)
      viewport.style.setProperty('--fade-end', `${Math.min(edge, Math.max(0, scrollWidth - clientWidth - scrollLeft))}px`)
    }

    function place() {
      const bounds = target.getBoundingClientRect()
      const frame = viewport.getBoundingClientRect()
      const delta = bounds.left < frame.left + edge ? bounds.left - frame.left - edge
        : Math.max(0, bounds.right - frame.right + edge)
      if (delta && viewport.scrollWidth > viewport.clientWidth) {
        viewport.scrollBy({ left: delta, behavior: 'instant' })
      }
      showOverflow()
    }
    place()
    viewport.addEventListener('scroll', showOverflow, { passive: true })
    const observer = new ResizeObserver(place)
    observer.observe(viewport)
    observer.observe(bar)
    bar.querySelectorAll('span').forEach(el => observer.observe(el))
    return () => {
      viewport.removeEventListener('scroll', showOverflow)
      observer.disconnect()
    }
  }, [value])

  function move(event) {
    if (event.altKey || event.metaKey || event.ctrlKey) return
    const i = ids.indexOf(value)
    const forward = (i + 1) % ids.length
    const back = (i + ids.length - 1) % ids.length
    const next = { ArrowRight: forward, ArrowDown: forward, ArrowLeft: back, ArrowUp: back,
      Home: 0, End: ids.length - 1 }[event.key]
    if (next === undefined) return
    event.preventDefault()
    onChange(ids[next])
    rail.current.children[next].focus({ preventScroll: true })
  }

  return <div className="viewport">
    <div className="choices" ref={rail} role={routes ? 'navigation' : 'radiogroup'} aria-label={label} onKeyDown={move}>
      {ids.map(id => routes
        ? <a key={id} href={routes[id].path} aria-current={id === value ? 'page' : undefined}
            {...{['data-' + field]: id}} onClick={event => {
              if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
              event.preventDefault()
              onChange(id)
            }}><span>{id}</span></a>
        : <button key={id} role="radio" aria-checked={id === value}
            tabIndex={id === value ? 0 : -1} {...{['data-' + field]: id}} onClick={() => onChange(id)}>
            <span>{options[id]}</span>
          </button>)}
    </div>
  </div>
}
