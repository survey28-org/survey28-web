const one = selector => document.querySelector(selector)
const all = selector => [...document.querySelectorAll(selector)]

if (one('.intro')) {
  const link = one('#prompt a')
  const button = one('#copy')
  const label = one('#copy span')
  let reset
  function choose(tab) {
    for (const el of all('[data-guide]')) el.setAttribute('aria-pressed', el === tab)
    link.href = '/' + tab.dataset.guide + '.txt'
    link.textContent = link.href
    label.textContent = 'Copy for agent'
  }
  for (const tab of all('[data-guide]')) tab.onclick = () => choose(tab)
  choose(one('[data-guide]'))
  button.onclick = async () => {
    const prompt = one('#prompt')
    try {
      await navigator.clipboard.writeText(prompt.textContent)
      label.textContent = 'Copied'
    } catch {
      window.getSelection().selectAllChildren(prompt)
      label.textContent = 'Copy manually'
    }
    clearTimeout(reset)
    reset = setTimeout(() => { label.textContent = 'Copy for agent' }, 2000)
  }

  const input = one('input')
  const sort = one('select')
  const rows = all('.row')
  const filters = all('[data-filter]')
  function filter(category) {
    for (const el of filters) el.setAttribute('aria-pressed', el.dataset.filter === category)
    const q = input.value.trim().toLowerCase()
    let matches = 0
    for (const row of rows) {
      const included = category === 'All' ? row.dataset.category !== 'Follow-ups' : category === row.dataset.category
      row.hidden = !included || !row.textContent.toLowerCase().includes(q)
      if (!row.hidden) matches++
    }
    one('.empty').hidden = matches !== 0
  }
  for (const el of filters) el.onclick = () => filter(el.dataset.filter)
  input.oninput = () => filter(one('[data-filter][aria-pressed=true]').dataset.filter)
  sort.onchange = () => {
    const ordered = [...rows]
    if (sort.value === 'old') ordered.reverse()
    if (sort.value === 'most') ordered.sort((a,b) => b.dataset.count - a.dataset.count)
    one('#rows').replaceChildren(...ordered)
  }
  if (one('#clear')) one('#clear').onclick = () => {
    input.value = ''
    filter('All')
  }
}
