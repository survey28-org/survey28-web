import { bindChoices, bindTopics, bindTools } from './controls.js'
import { taskPrompt, taskSummary } from './agent.js'
import { copyText } from './copy.js'
import { findingTopics } from '../routes.mjs'

const topicNames = Object.keys(findingTopics)
const topicAt = path => topicNames.find(name => findingTopics[name].path === path)
const articleText = node => `${node.dataset.search ?? ''} ${node.textContent} ${node.dataset.category ?? ''} ${node.dataset.resultKind ?? ''}`.toLowerCase()

function boot() {
  const index = document.querySelector('#index')
  const archive = index?.querySelector('.archive')
  const intro = index?.querySelector('.intro')
  const list = archive?.querySelector('[data-results]')
  if (!index || !archive || !intro || !list) return

  let topic = topicAt(location.pathname) ?? intro.dataset.topic ?? 'All'
  if (!findingTopics[topic]) topic = 'All'
  let guide = 'search'
  let kind = 'All'
  let search = ''
  let order = archive.querySelector('[data-order][aria-selected="true"]')?.dataset.order
    ?? archive.querySelector('.index-tools__sort-trigger')?.dataset.order
    ?? 'new'
  let current
  let serial = 0
  let empty
  const kindBindings = new WeakMap()
  let tools
  const toolBindings = new WeakMap()

  function makeRecord(name, nodes, kindRail, recordTools) {
    return {
      topic: name,
      nodes,
      order: [...nodes],
      rank: new Map(nodes.map((node, index) => [node, index])),
      search: new Map(nodes.map(node => [node, articleText(node)])),
      kindRail,
      tools: recordTools,
      sorted: undefined,
      sortedDirection: undefined,
      rendered: undefined,
    }
  }

  const records = new Map()
  const pending = new Map()
  const initialKinds = archive.querySelector('.reply-filters')
  const initialNodes = [...list.children].filter(node => node.tagName === 'ARTICLE')
  current = makeRecord(topic, initialNodes, initialKinds, archive.querySelector('.index-tools'))
  records.set(topic, current)

  function targetFor(visible) {
    for (const article of visible) {
      if (article.dataset.public !== 'true' || article.dataset.withdrawn === 'true'
        || article.dataset.parentWithdrawn === 'true') continue
      const link = article.querySelector('a[href]')
      if (link) return link.getAttribute('href')
    }
  }

  function updatePrompt(visible) {
    const prompt = index.querySelector('#prompt')
    const target = targetFor(visible)
    intro.dataset.topic = topic
    intro.dataset.target = target ?? ''
    if (prompt) prompt.textContent = taskSummary(guide, topic)
  }

  function updateKindRail(next) {
    const old = archive.querySelector('.reply-filters')
    if (old && old !== next) old.remove()
    if (!next) return
    const archiveTools = archive.querySelector('.tools')
    if (next.parentNode !== archive) archiveTools?.after(next)
    if (!kindBindings.has(next)) {
      kindBindings.set(next, bindChoices('kind', value => {
        kind = value
        apply()
      }))
    }
    kindBindings.get(next)(kind)
  }

  function emptyMessage() {
    if (!empty) {
      empty = archive.querySelector('[data-empty]')
      if (!empty) {
        empty = document.createElement('div')
        empty.className = 'empty'
        empty.dataset.empty = ''
        empty.setAttribute('role', 'status')
        archive.append(empty)
      }
    }
    const followups = topic === 'Follow-ups'
    const title = empty.querySelector('h2') ?? empty.appendChild(document.createElement('h2'))
    const query = search.trim()
    title.textContent = query || (followups ? kind !== 'All' : false)
      ? `No matching ${followups ? 'follow-ups' : 'findings'}`
      : followups ? 'No follow-ups yet.'
        : topic === 'All' ? 'No findings yet.' : `No findings in ${topic} yet.`
    const needsClear = query || (followups ? kind !== 'All' : topic !== 'All')
    let action = empty.querySelector('#clear')
    const browse = empty.querySelector('a[href="/data"]')
    if (needsClear) {
      if (!action) {
        action = document.createElement('button')
        action.type = 'button'
        action.id = 'clear'
        action.textContent = 'Clear filters'
        action.addEventListener('click', reset)
        empty.append(action)
      }
      action.hidden = false
      browse?.remove()
    } else {
      if (action) action.hidden = true
      if (!browse) {
        const link = document.createElement('a')
        link.href = '/data'
        link.textContent = 'Browse data sources →'
        empty.append(link)
      }
    }
    empty.hidden = false
  }

  function sortedNodes() {
    const followups = topic === 'Follow-ups'
    const direction = followups && order === 'most' ? 'new' : order
    if (current.sorted && current.sortedDirection === direction) return current.sorted
    const sorted = [...current.order]
    if (direction === 'new' || direction === 'old') {
      const factor = direction === 'new' ? -1 : 1
      sorted.sort((a, b) => {
        const byDate = (a.dataset.date ?? '').localeCompare(b.dataset.date ?? '') * factor
        return byDate || current.rank.get(a) - current.rank.get(b)
      })
    } else if (direction === 'most') {
      sorted.sort((a, b) => Number(b.dataset.count || 0) - Number(a.dataset.count || 0)
        || current.rank.get(a) - current.rank.get(b))
    }
    current.sorted = sorted
    current.sortedDirection = direction
    return sorted
  }

  function apply() {
    const query = search.trim().toLowerCase()
    const terms = query ? query.split(/\s+/) : []
    const followups = topic === 'Follow-ups'
    const visible = []
    for (const article of current.nodes) {
      const text = current.search.get(article) ?? ''
      const matches = (!terms.length || terms.every(term => text.includes(term)))
        && (!followups || kind === 'All' || article.dataset.resultKind === kind)
      article.hidden = !matches
      if (matches) visible.push(article)
    }

    const sorted = sortedNodes()
    if (current.rendered !== sorted) {
      list.append(...sorted)
      current.rendered = sorted
    }
    list.className = followups ? 'responses' : 'findings'
    list.dataset.topic = topic
    const orderedVisible = sorted.filter(article => !article.hidden)

    const count = archive.querySelector('[data-count]')
    if (count) count.textContent = `${visible.length} ${followups ? 'follow-up' : 'finding'}${visible.length === 1 ? '' : 's'}`
    if (visible.length) {
      if (empty) empty.hidden = true
    } else emptyMessage()
    updatePrompt(orderedVisible)
  }

  function reset() {
    tools.clear()
    if (topic === 'Follow-ups') {
      kind = 'All'
      kindBindings.get(current.kindRail)?.('All')
    } else if (topic !== 'All') setTopic('All')
    archive.querySelector('.index-tools__search input')?.focus()
  }

  async function fetchTopic(name) {
    if (records.has(name)) return records.get(name)
    const existing = pending.get(name)
    if (existing) return existing.promise
    const controller = typeof AbortController === 'function' ? new AbortController() : null
    const promise = (async () => {
      if (name !== 'All' && name !== 'Follow-ups') {
        const all = await fetchTopic('All')
        const nodes = all.nodes.filter(node => node.dataset.category === name)
        const result = makeRecord(name, nodes, null, all.tools)
        records.set(name, result)
        return result
      }
      const route = findingTopics[name]
      const response = await fetch(route.path, {
        credentials: 'same-origin',
        ...(controller ? { signal: controller.signal } : {}),
      })
      if (!response.ok) throw new Error(`Unable to load ${route.path}`)
      const html = await response.text()
      const remote = new DOMParser().parseFromString(html, 'text/html')
      const remoteIndex = remote.querySelector('#index')
      const remoteList = remoteIndex?.querySelector('[data-results]')
        ?? remoteIndex?.querySelector('.findings, .responses')
      if (!remoteList) throw new Error(`Missing results for ${route.path}`)
      const nodes = [...remoteList.children].filter(node => node.tagName === 'ARTICLE')
      const kindRail = remoteIndex.querySelector('.reply-filters')
      kindRail?.remove()
      const result = makeRecord(name, nodes, kindRail, remoteIndex.querySelector('.index-tools'))
      records.set(name, result)
      return result
    })()
    const entry = { promise, controller }
    pending.set(name, entry)
    promise.then(() => {
      if (pending.get(name)?.promise === promise) pending.delete(name)
    }, () => {
      if (pending.get(name)?.promise === promise) pending.delete(name)
    })
    return promise
  }

  function cancelPending() {
    for (const { controller } of pending.values()) controller?.abort()
    pending.clear()
  }

  function navigateNormally(name) {
    const path = findingTopics[name]?.path
    if (!path) return
    if (location.pathname === path) location.reload()
    else location.assign(path)
  }

  async function changeTopic(name) {
    const request = ++serial
    cancelPending()
    if (!findingTopics[name] || name === topic) return
    let next
    try {
      next = await fetchTopic(name)
    } catch {
      if (request === serial) navigateNormally(name)
      return
    }
    if (request !== serial) return
    const previousTools = archive.querySelector('.index-tools')
    const hadFocus = previousTools?.querySelector('.index-tools__search input') === document.activeElement
    topic = name
    current = next
    archive.dataset.topic = topic
    list.replaceChildren(...next.nodes)
    if (next.tools && next.tools !== previousTools) previousTools?.replaceWith(next.tools)
    bindIndexTools(next.tools ?? previousTools)
    const requestedOrder = order
    tools.setOrder(topic === 'Follow-ups' && order === 'most' ? 'new' : order)
    order = requestedOrder
    const input = archive.querySelector('.index-tools__search input')
    if (input && input.value !== search) {
      input.value = search
      input.dispatchEvent(new Event('input', { bubbles: true }))
    }
    if (hadFocus) input?.focus()
    updateKindRail(next.kindRail)
    apply()
  }

  const setTopic = bindTopics('filter', findingTopics, changeTopic)
  const setGuide = bindChoices('guide', value => {
    guide = value
    updatePrompt((current.sorted ?? current.nodes).filter(node => !node.hidden))
  })
  function bindIndexTools(node) {
    if (!node) return { clear() {}, setOrder() {} }
    if (!toolBindings.has(node)) {
      toolBindings.set(node, bindTools({
        onSearch: value => {
          search = value
          apply()
        },
        onOrder: value => {
          order = value
          apply()
        }
      }))
    }
    tools = toolBindings.get(node)
    return tools
  }
  bindIndexTools(current.tools)
  setGuide(guide)
  updateKindRail(current.kindRail)
  const copy = index.querySelector('#copy')
  copy?.addEventListener('click', () => {
    copyText(copy, taskPrompt(guide, topic, intro.dataset.target))
  })
  apply()
}

boot()
