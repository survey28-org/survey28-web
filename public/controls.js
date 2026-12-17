const edge = 28

function focusWithoutScroll(element) {
  element?.focus({ preventScroll: true })
}

function railOverflow(viewport) {
  const { scrollLeft, scrollWidth, clientWidth } = viewport
  viewport.style.setProperty('--fade-start', `${Math.min(edge, Math.max(0, scrollLeft))}px`)
  viewport.style.setProperty('--fade-end', `${Math.min(edge, Math.max(0, scrollWidth - clientWidth - scrollLeft))}px`)
}

function placeRail(rail) {
  const viewport = rail.parentElement
  if (!viewport) return
  const target = rail.querySelector('[aria-checked="true"], [aria-current="page"]')
  if (target) {
    const bounds = target.getBoundingClientRect()
    const frame = viewport.getBoundingClientRect()
    const delta = bounds.left < frame.left + edge ? bounds.left - frame.left - edge
      : Math.max(0, bounds.right - frame.right + edge)
    if (delta && viewport.scrollWidth > viewport.clientWidth) {
      viewport.scrollBy({ left: delta, behavior: 'instant' })
    }
  }
  railOverflow(viewport)
}

function setupRails(rails) {
  rails.forEach(rail => {
    const viewport = rail.parentElement
    if (!viewport) return
    const showOverflow = () => railOverflow(viewport)
    viewport.addEventListener('scroll', showOverflow, { passive: true })
    if (typeof ResizeObserver === 'function') {
      const observer = new ResizeObserver(() => placeRail(rail))
      observer.observe(viewport)
      observer.observe(rail)
      rail.querySelectorAll('span').forEach(span => observer.observe(span))
    }
    placeRail(rail)
  })
}

function activeValue(nodes, attribute) {
  const active = nodes.find(node => node.getAttribute('aria-checked') === 'true'
    || node.getAttribute('aria-current') === 'page')
  return active?.getAttribute(attribute)
}

export function bindChoices(field, onChange) {
  if (typeof document === 'undefined') {
    let current
    return value => {
      if (value === current) return
      current = value
      onChange?.(value)
    }
  }

  const attribute = `data-${field}`
  const selector = `[${attribute}]`
  const nodes = [...document.querySelectorAll(`.choices ${selector}`)]
  const rails = [...new Set(nodes.map(node => node.closest('.choices')).filter(Boolean))]
  let current = activeValue(nodes, attribute)

  function set(value) {
    const next = String(value)
    if (!nodes.some(node => node.getAttribute(attribute) === next)) return
    const changed = next !== current
    current = next
    nodes.forEach(node => {
      const active = node.getAttribute(attribute) === next
      if (node.matches('a')) {
        if (active) node.setAttribute('aria-current', 'page')
        else node.removeAttribute('aria-current')
      } else {
        node.setAttribute('aria-checked', String(active))
        if (node.matches('[role="radio"], button')) node.tabIndex = active ? 0 : -1
      }
    })
    rails.forEach(placeRail)
    if (changed) onChange?.(value)
  }

  rails.forEach(rail => {
    rail.addEventListener('keydown', event => {
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const local = [...rail.querySelectorAll(selector)]
      if (!local.length) return
      const active = local.find(node => node.getAttribute('aria-checked') === 'true'
        || node.getAttribute('aria-current') === 'page')
      const index = active ? local.indexOf(active) : -1
      const last = local.length - 1
      let next
      if (event.key === 'ArrowRight' || event.key === 'ArrowDown') next = (index + 1) % local.length
      if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') next = (index + last) % local.length
      if (event.key === 'Home') next = 0
      if (event.key === 'End') next = last
      if (next === undefined) return
      event.preventDefault()
      set(local[next].getAttribute(attribute))
      focusWithoutScroll(local[next])
    })
  })

  nodes.forEach(node => {
    if (node.matches('a')) {
      node.addEventListener('click', event => {
        if (event.defaultPrevented || (event.button !== undefined && event.button !== 0)
          || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        set(node.getAttribute(attribute))
      })
    } else {
      node.addEventListener('click', () => set(node.getAttribute(attribute)))
    }
  })

  setupRails(rails)
  return set
}

function routeForPath(routes) {
  if (typeof location === 'undefined') return
  return Object.keys(routes).find(name => routes[name]?.path === location.pathname)
}

function updateRouteMeta(route) {
  if (typeof document === 'undefined' || !route) return
  const title = route.title
  if (title) {
    document.title = `${title} · Survey 28`
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', title)
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', title)
  }
  const canonical = document.querySelector('link[rel="canonical"]')
  let origin = typeof location === 'undefined' ? '' : location.origin
  if (canonical?.href) {
    try { origin = new URL(canonical.href, location.href).origin } catch {}
  }
  if (!route.path) return
  const url = new URL(route.path, origin).href
  if (canonical) canonical.href = url
  document.querySelector('meta[property="og:url"]')?.setAttribute('content', url)
}

export function bindTopics(field, routes, onChange) {
  let restoring = false
  let initializing = true
  let current = routeForPath(routes)
  const setChoice = bindChoices(field, value => {
    const route = routes[value]
    if (!route) return
    current = value
    if (!restoring && typeof history !== 'undefined') history.pushState(null, '', route.path)
    updateRouteMeta(route)
    if (!initializing) onChange?.(value)
  })

  const initial = current ?? (typeof document === 'undefined' ? undefined
    : activeValue([...document.querySelectorAll(`.choices [data-${field}]`)], `data-${field}`))
  if (initial && routes[initial]) {
    restoring = true
    setChoice(initial)
    restoring = false
    current = initial
    updateRouteMeta(routes[initial])
  }
  initializing = false

  if (typeof window !== 'undefined') {
    window.addEventListener('popstate', () => {
      const value = routeForPath(routes)
      if (!value) return
      restoring = true
      setChoice(value)
      restoring = false
      if (value === current) updateRouteMeta(routes[value])
    })
  }

  return value => {
    if (!routes[value]) return
    const changed = value !== current
    setChoice(value)
    if (!changed) updateRouteMeta(routes[value])
  }
}

function searchBinding(root, onSearch) {
  const input = root?.querySelector('.index-tools__search input')
  const clearButton = root?.querySelector('.index-tools__clear')
  let value = input?.value ?? ''
  if (clearButton) clearButton.hidden = !value

  function setSearch(next, focus = false) {
    const changed = next !== value
    value = next
    if (input && input.value !== next) input.value = next
    if (clearButton) clearButton.hidden = !next
    if (changed) onSearch?.(next)
    if (focus) focusWithoutScroll(input)
  }

  input?.addEventListener('input', () => setSearch(input.value))
  input?.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return
    event.preventDefault()
    if (value) setSearch('', true)
    else input.blur()
  })
  clearButton?.addEventListener('click', () => setSearch('', true))

  return {
    clear() {
      setSearch('', true)
    }
  }
}

export function bindTools({ onSearch, onOrder } = {}) {
  if (typeof document === 'undefined') return { clear() {}, setOrder() {} }
  const root = document.querySelector('.index-tools')
  const search = searchBinding(root, onSearch)
  const sort = root?.querySelector('.index-tools__sort')
  const trigger = sort?.querySelector('.index-tools__sort-trigger')
  const menu = sort?.querySelector('.index-tools__menu')
  const options = menu ? [...menu.querySelectorAll('[data-order]')] : []
  let order = trigger?.dataset.order ?? options.find(option => option.getAttribute('aria-selected') === 'true')?.dataset.order
  let active = order

  function updateOptions() {
    options.forEach(option => {
      const selected = option.dataset.order === order
      option.setAttribute('aria-selected', String(selected))
      option.tabIndex = option.dataset.order === active ? 0 : -1
    })
    if (!trigger) return
    trigger.dataset.order = order ?? ''
    const label = options.find(option => option.dataset.order === order)?.querySelector('span')?.textContent ?? ''
    const prefix = trigger.getAttribute('aria-label')?.split(':')[0] ?? 'Sort'
    trigger.setAttribute('aria-label', `${prefix}: ${label}`)
    const text = trigger.querySelector('span')
    if (text) text.textContent = label
  }

  function positionMenu() {
    if (!menu || !trigger) return
    const bounds = trigger.getBoundingClientRect()
    const below = window.innerHeight - bounds.bottom
    const above = bounds.top
    menu.classList.toggle('above', below < menu.offsetHeight + 14 && above > below)
    menu.style.maxHeight = `${Math.max(48, Math.max(below, above) - 14)}px`
  }

  function closeMenu(restore = true) {
    if (!menu || !trigger) return
    menu.hidden = true
    menu.classList.remove('above')
    trigger.setAttribute('aria-expanded', 'false')
    if (restore) focusWithoutScroll(trigger)
  }

  function focusOption() {
    const option = options.find(item => item.dataset.order === active)
    focusWithoutScroll(option)
  }

  function openMenu() {
    if (!menu || !trigger) return
    active = order
    menu.hidden = false
    trigger.setAttribute('aria-expanded', 'true')
    updateOptions()
    positionMenu()
    focusOption()
  }

  function setOrder(value) {
    const option = options.find(item => item.dataset.order === String(value))
    if (!option) return
    const next = option.dataset.order
    const changed = next !== order
    order = next
    active = next
    updateOptions()
    if (changed) onOrder?.(value)
  }

  function choose(value) {
    setOrder(value)
    closeMenu()
  }

  trigger?.addEventListener('click', () => {
    if (menu?.hidden) openMenu()
    else closeMenu()
  })
  trigger?.addEventListener('keydown', event => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    event.preventDefault()
    openMenu()
  })
  menu?.addEventListener('keydown', event => {
    const index = options.findIndex(option => option.dataset.order === active)
    const last = options.length - 1
    let next
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = index === last ? 0 : index + 1
    if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = index <= 0 ? last : index - 1
    if (event.key === 'Home') next = 0
    if (event.key === 'End') next = last
    if (next !== undefined) {
      event.preventDefault()
      active = options[next].dataset.order
      updateOptions()
      focusOption()
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      choose(active)
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      closeMenu()
      return
    }
    if (event.key === 'Tab') closeMenu()
  })
  options.forEach(option => option.addEventListener('click', () => choose(option.dataset.order)))

  if (sort && typeof document !== 'undefined') {
    const dismiss = event => {
      if (!menu?.hidden && !sort.contains(event.target)) closeMenu(false)
    }
    document.addEventListener('pointerdown', dismiss, true)
    document.addEventListener('focusin', dismiss, true)
  }

  updateOptions()
  if (typeof window !== 'undefined') {
    const input = root?.querySelector('.index-tools__search input')
    window.addEventListener('keydown', event => {
      const target = event.target
      if (event.key !== '/' || event.defaultPrevented || event.isComposing
        || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey
        || target?.isContentEditable || target?.closest?.('input,textarea,select')) return
      event.preventDefault()
      focusWithoutScroll(input)
    })
  }

  return { clear: search.clear, setOrder }
}
