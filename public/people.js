import { bindTools } from './controls.js'

const labels = {
  total: 'Most contributions',
  followups: 'Most follow-ups',
  name: 'A–Z'
}

function boot() {
  const directory = document.querySelector('#index .people')
  const roster = directory?.querySelector('[data-results]')
  if (!directory || !roster) return

  const people = [...roster.children].filter(node => node.matches('.person'))
  if (!people.length) return

  let search = ''
  let order = roster.closest('.people')?.querySelector('[data-order][aria-selected="true"]')?.dataset.order
    ?? directory.querySelector('.index-tools__sort-trigger')?.dataset.order
    ?? 'total'
  let empty = directory.querySelector('[data-empty]')
  const status = directory.querySelector('[data-count]')
  const names = new Map(people.map(person => [person, `${person.dataset.name ?? ''} @${person.dataset.login ?? ''}`.toLowerCase()]))

  function nameFor(person) {
    return person.dataset.name || person.dataset.login || ''
  }

  function renderEmpty(count) {
    if (!empty) {
      empty = document.createElement('div')
      empty.className = 'empty'
      empty.dataset.empty = ''
      empty.setAttribute('role', 'status')
      directory.append(empty)
    }
    const title = empty.querySelector('h2') ?? empty.appendChild(document.createElement('h2'))
    title.textContent = search.trim() ? 'No matching contributors' : 'No contributors yet.'
    let action = empty.querySelector('#clear')
    if (search.trim()) {
      if (!action) {
        action = document.createElement('button')
        action.type = 'button'
        action.id = 'clear'
        action.textContent = 'Clear search'
        action.addEventListener('click', () => {
          tools.clear()
          directory.querySelector('.index-tools__search input')?.focus()
        })
        empty.append(action)
      }
      action.hidden = false
      empty.querySelector('a[href="/data"]')?.remove()
    } else {
      action?.remove()
      if (!empty.querySelector('a[href="/data"]')) {
        const browse = document.createElement('a')
        browse.href = '/data'
        browse.textContent = 'Browse data sources →'
        empty.append(browse)
      }
    }
    empty.hidden = count !== 0
  }

  function applyFilter() {
    const query = search.trim().toLowerCase()
    let count = 0
    for (const person of people) {
      const visible = !query || names.get(person).includes(query)
      if (person.hidden !== !visible) person.hidden = !visible
      if (visible) count++
    }
    if (status) status.textContent = `${count} contributor${count === 1 ? '' : 's'}, sorted by ${labels[order] ?? labels.total}`
    renderEmpty(count)
  }

  function applyOrder() {
    const sorted = [...people]
    sorted.sort((a, b) => {
      let result
      if (order === 'followups') result = Number(b.dataset.followups || 0) - Number(a.dataset.followups || 0)
      else if (order === 'name') result = nameFor(a).localeCompare(nameFor(b), 'en')
      else result = Number(b.dataset.total || 0) - Number(a.dataset.total || 0)
      return result || nameFor(a).localeCompare(nameFor(b), 'en')
    })
    if (sorted.some((person, index) => person !== people[index])) {
      roster.append(...sorted)
      people.splice(0, people.length, ...sorted)
    }
    applyFilter()
  }

  const tools = bindTools({
    onSearch: value => {
      search = value
      applyFilter()
    },
    onOrder: value => {
      order = value
      applyOrder()
    }
  })
  applyFilter()
}

boot()
