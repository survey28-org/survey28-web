import { copyText, resetCopy } from './copy.js'
import { bindTopics } from './controls.js'
import { dataTopics } from '../routes.mjs'

const text = element => element?.textContent.trim() ?? ''
const sourceCount = count => `${count} matching sources`

function start() {
  const directory = document.querySelector('.directory')
  if (!directory) return

  const table = directory.querySelector('.sources')
  const empty = directory.querySelector('.empty')
  const status = directory.querySelector('.sr-only[role="status"]')
  const instructions = text(directory.querySelector('[data-instructions]'))
  const copyAll = directory.querySelector('#copy-sources')
  let topic = table?.dataset.selectedTopic ?? Object.keys(dataTopics).find(name => dataTopics[name].path === location.pathname) ?? 'All'
  let sortKey = null
  let sortDescending = false

  const pairs = () => {
    if (!table) return []
    const tbody = table.tBodies[0]
    if (!tbody) return []
    const result = []
    for (const source of tbody.children) {
      if (!source.classList.contains('source')) continue
      const details = source.nextElementSibling
      if (details?.classList.contains('source-details')) result.push({ source, details })
    }
    return result
  }

  const visiblePairs = () => pairs().filter(({ source }) => !source.hidden)

  function updateCount(count) {
    if (status) status.textContent = sourceCount(count)
    if (copyAll) {
      copyAll.hidden = count === 0
      copyAll.querySelector('.copy-label').textContent =
        `Copy ${count} ${count === 1 ? 'source' : 'sources'} for agent`
    }
    if (empty) empty.hidden = count > 0
    if (table) table.hidden = count === 0
  }

  function setFilter(next) {
    topic = next
    if (table) table.dataset.selectedTopic = topic
    let count = 0
    for (const pair of pairs()) {
      const visible = topic === 'All' || pair.source.dataset.sourceTopic === topic
      pair.source.hidden = !visible
      const toggle = pair.source.querySelector('.source-toggle')
      pair.details.hidden = !visible || toggle?.getAttribute('aria-expanded') !== 'true'
      if (visible) count++
    }
    updateCount(count)
    for (const button of directory.querySelectorAll('.copy-button')) resetCopy(button)
    syncColspan()
  }

  function sourceData(pair) {
    const titleLink = pair.source.querySelector('.source-name a')
    const links = titleLink?.href
      ? [{ label: 'Source', url: titleLink.href }]
      : []
    for (const link of pair.details.querySelectorAll('.source-links a')) {
      links.push({ label: text(link), url: link.href })
    }
    return {
      title: text(titleLink),
      topic: text(pair.source.querySelector('.col-topic')),
      region: text(pair.source.querySelector('.col-region')),
      publisher: text(pair.source.querySelector('.col-publisher')),
      summary: text(pair.details.querySelector('.source-summary')),
      check: text(pair.details.querySelector('.source-check')),
      links,
    }
  }

  function agentText(records) {
    const blocks = records.map(({ title, topic: sourceTopic, region, publisher, summary, check, links }) => [
      title,
      `${sourceTopic} · ${region} · ${publisher}`,
      summary,
      check,
      ...links.map(link => `${link.label}: ${link.url}`),
    ].join('\n'))
    return [
      `Use ${location.origin}/search.txt with the selected ${records.length === 1 ? 'source' : 'sources'} below.`,
      `Selected topic: ${topic}`,
      instructions,
      ...blocks,
    ].filter(Boolean).join('\n\n')
  }

  function bindCopy() {
    if (copyAll) copyAll.addEventListener('click', () => copyText(copyAll, agentText(visiblePairs().map(sourceData))))
    for (const pair of pairs()) {
      const button = pair.source.querySelector('.copy-button')
      if (button) button.addEventListener('click', () => copyText(button, agentText([sourceData(pair)])))
    }
  }

  function bindDetails() {
    for (const pair of pairs()) {
      const toggle = pair.source.querySelector('.source-toggle')
      if (!toggle) continue
      toggle.addEventListener('click', () => {
        const open = toggle.getAttribute('aria-expanded') !== 'true'
        toggle.setAttribute('aria-expanded', String(open))
        pair.details.hidden = !open || pair.source.hidden
      })
    }
  }

  function syncColspan() {
    if (!table?.tHead) return
    const cells = [...table.tHead.rows[0].cells]
    const count = cells.filter(cell => cell.getClientRects().length > 0).length || cells.length
    for (const { details } of pairs()) details.firstElementChild.colSpan = count
  }

  function updateSortHeaders() {
    if (!table?.tHead) return
    for (const heading of table.tHead.rows[0].cells) {
      const button = heading.querySelector('[data-sort]')
      if (!button) continue
      const active = button.dataset.sort === sortKey
      if (active) heading.setAttribute('aria-sort', sortDescending ? 'descending' : 'ascending')
      else heading.removeAttribute('aria-sort')
      const path = button.querySelector('path')
      if (path) path.setAttribute('d', active
        ? 'M6 11V1.5M2 5.5l4-4 4 4'
        : 'M3 4.5 6 1.5 9 4.5M3 7.5 6 10.5 9 7.5')
    }
  }

  function sortSources(key) {
    const active = key === sortKey
    sortDescending = active ? !sortDescending : false
    sortKey = key
    const ordered = pairs()
    const collator = new Intl.Collator('en')
    ordered.sort((left, right) => {
      const a = text(left.source.querySelector(`.col-${key}`))
      const b = text(right.source.querySelector(`.col-${key}`))
      const result = collator.compare(a, b)
      return (sortDescending ? -result : result)
    })
    const fragment = document.createDocumentFragment()
    for (const { source, details } of ordered) fragment.append(source, details)
    table.tBodies[0].append(fragment)
    updateSortHeaders()
    syncColspan()
    for (const button of directory.querySelectorAll('.copy-button')) resetCopy(button)
  }

  function revealHash() {
    if (!location.hash) return
    let id
    try {
      id = decodeURIComponent(location.hash.slice(1))
    } catch {
      return
    }
    const target = document.getElementById(id)
    const pair = pairs().find(({ source, details }) => source === target || details === target)
    if (!pair || pair.source.hidden) return
    const toggle = pair.source.querySelector('.source-toggle')
    if (!toggle) return
    toggle.setAttribute('aria-expanded', 'true')
    pair.details.hidden = false
  }

  if (table) {
    for (const button of table.tHead.querySelectorAll('[data-sort]')) {
      button.addEventListener('click', () => sortSources(button.dataset.sort))
    }
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(syncColspan) : null
    if (observer) {
      for (const cell of table.tHead.rows[0].cells) observer.observe(cell)
    }
    window.addEventListener('resize', syncColspan, { passive: true })
    syncColspan()
    bindDetails()
    bindCopy()
    updateCount(visiblePairs().length)
    revealHash()
    window.addEventListener('hashchange', revealHash)
  }

  function onChange(next) {
    if (next !== topic) setFilter(next)
  }

  bindTopics('topic', dataTopics, onChange)
}

start()
