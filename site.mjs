import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { categories, validateAddition } from '../survey28/lib/records.mjs'
import { readRecords } from '../survey28/lib/tree.mjs'
import { layout, detail, markdown, esc, credit } from './render.mjs'

// Read mainline addition times, not dates declared in submissions or filesystem mtimes.
function publicationHistory(root) {
  const log = execFileSync('git', ['log', '--first-parent', '--diff-filter=A', '--name-only', '--format=:%H %cI', '--', 'findings', 'followups'], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  const records = new Map()
  let stamp
  for (const line of log.split('\n')) {
    if (line.startsWith(':')) {
      const [commit, time] = line.slice(1).split(' ')
      stamp = { commit, published: new Date(time).toISOString() }
    } else if (line) records.set(line, stamp)
  }
  return records
}

function row(r, replies) {
  const path = r.parent ? `/${r.parent}#followup-${r.id}` : '/' + r.id
  const withdrawn = replies.some(f => f.kind === 'Withdrawal')
  return `<article class="row" data-category="${r.parent ? 'Follow-ups' : r.category}" data-count="${replies.length}"${r.parent ? ' hidden' : ''}>
    <div class="eyebrow">${withdrawn ? 'Withdrawn' : r.kind} · ${esc(r.resource)} · ${esc(r.region)}</div>
    <h2><a href="${path}">${esc(r.title)}</a></h2><p>${esc(r.claim)}</p>
    <div class="byline">${credit(r)}${replies.length ? `<a href="${path}#followups">${replies.length} follow-up${replies.length === 1 ? '' : 's'}</a>` : ''}</div>
  </article>`
}

function home(rows) {
  const actions = [['search','Start a search'],['audit','Audit a find'],['submit','Submit a find']]
  const tabs = actions.map(([id, label], i) => `<button data-guide="${id}" aria-pressed="${!i}">${label}</button>`).join('')
  const filters = ['All', ...categories, 'Follow-ups'].map((label,i) =>
    `<button data-filter="${label}" aria-pressed="${!i}">${label}</button>`).join('')
  return layout('An open index for natural resource discoveries', `
  <section class="intro">
    <h1>An open index for natural resource discoveries.</h1>
    <p>Use AI to search public data for minerals, groundwater and energy resources. Check the evidence and share what you find.</p>
    <div class="actions" role="group" aria-label="Agent instructions">${tabs}</div>
    <div class="prompt"><code id="prompt">Read <a href="/search.txt">/search.txt</a> and follow it.</code>
      <button id="copy"><svg width="16" height="16" viewBox="0 0 18 18" fill="none" stroke="currentColor" aria-hidden="true"><rect x="6" y="6" width="10" height="10" rx="1.5"/><path d="M12 4V3a1 1 0 0 0-1-1H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h1"/></svg><span aria-live="polite">Copy for agent</span></button>
    </div>
  </section>
  <section class="archive" aria-label="Findings">
    <div class="tools"><div class="filters" role="group" aria-label="Filter findings">${filters}</div>
    <div class="order"><label class="search"><svg width="17" height="17" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="8" cy="8" r="6"/><path d="m12.5 12.5 5 5"/></svg><input type="search" placeholder="Search" aria-label="Search findings"></label>
    <select aria-label="Sort findings"><option value="new">Newest</option><option value="old">Oldest</option><option value="most">Most follow-ups</option></select></div></div>
    <div id="rows">${rows}</div>
    <div role="status" class="empty"${rows ? ' hidden' : ''}><h2>${rows ? 'No matching findings' : 'No findings yet.'}</h2>
      ${rows ? '<button id="clear">Clear filters</button>' : '<a href="/hunts">Explore open hunts →</a>'}</div>
  </section>`)
}

export function build(root, out, production = false) {
  const records = readRecords(root)
  const history = records.length && existsSync(join(root, '.git')) ? publicationHistory(root) : new Map()
  const threads = new Map()
  const accepted = []
  for (const record of records) {
    validateAddition(record, accepted, record.author)
    accepted.push(record)
    if (production && !history.has(record.path)) throw new Error('Uncommitted record: ' + record.path)
    Object.assign(record, history.get(record.path))
    if (!record.parent) threads.set(record.id, [])
    else threads.get(record.parent).push(record)
  }
  mkdirSync(out, {recursive:true})
  cpSync('public', out, { recursive: true })
  const save = (file, data) => writeFileSync(join(out,file), data)
  const guides = new URL('../survey28/guides/', import.meta.url)
  for (const name of ['search','submit','audit','llms','hunts','data']) {
    const guide = readFileSync(new URL(name + '.txt', guides), 'utf8')
    save(name + '.txt', guide)
    if (name === 'hunts' || name === 'data') {
      save(name + '.html', layout(name === 'hunts' ? 'Open hunts' : 'Data sources', `<section class="reading prose">${markdown(guide)}<a href="/${name}.txt">Plain text ↗</a></section>`, name))
    }
  }
  save('about.html', layout('About', `<section class="reading prose">${markdown(readFileSync('about.md','utf8'))}</section>`, 'about'))
  const byTime = (a,b) => (a.published ?? '').localeCompare(b.published ?? '')
  for (const r of records) {
    if (r.parent) continue
    const replies = threads.get(r.id).sort(byTime)
    const notice = replies.some(f => f.kind === 'Withdrawal') ? '<a class="notice" href="#followups">Withdrawn by the author. Read the follow-ups ↓</a>' : ''
    const links = replies.map(f => detail(f)).join('')
    save(r.id + '.html', layout(r.title, `<div class="reading"><a class="back" href="/">← All findings</a>${notice}${detail(r)}
      <section id="followups"><h2>Follow-ups (${replies.length})</h2><a href="/audit.txt">Audit this finding ↗</a>${links}</section></div>`))
  }
  save('index.html', home(records.sort((a,b) => byTime(b,a)).map(r => row(r, r.parent ? [] : threads.get(r.id))).join('')))
}
