import { cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { buildSync } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup, renderToString } from 'react-dom/server'
import { Home } from './Home.jsx'
import { Data } from './Data.jsx'
import { Contributors, Profile } from './Contributors.jsx'
import { githubNames } from './github-names.mjs'
import { validateAddition } from '../survey28/lib/records.mjs'
import { readRecords } from '../survey28/lib/tree.mjs'
import { layout, detail, markdown, shareMenu } from './render.mjs'
import { siteCard, findingCard, touchIcon } from './cards.mjs'
import { origin, findingTopics, dataTopics, recordPath, contributorPath } from './routes.mjs'

export const indexCard = {
  ...findingTopics.All,
  description: 'Search public data with AI, check a finding or share your own research on minerals, water and energy.',
  image: '/social/index.jpg', alt: 'Survey 28 above an engraved mountain range in oxide and white.'
}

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

const anchor = title => title.split(':')[0].toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')

function directory(guide) {
  const [intro, ...sections] = guide.trim().split(/^## /m)
  const instructions = intro.slice(intro.indexOf('\n')).trim()
  const sources = sections.map(section => {
    const [title, metadata, summary, check, ...rows] = section.trim().split(/\r?\n/)
    const [topic, region, publisher] = metadata.split(' · ')
    const links = rows.map(row => {
      const [label, url] = row.split(': ')
      if (!label || !url?.startsWith('https://') || !URL.canParse(url)) throw new Error(`Invalid data link: ${row}`)
      return { label, url }
    })
    if (!publisher || !summary || !check || links[0]?.label !== 'Source' || links.length < 2) {
      throw new Error(`Incomplete data source: ${title}`)
    }
    return { id: anchor(title), title, topic, region, publisher, summary, check, links }
  })
  return { instructions, sources }
}

function indexEntries(records, threads) {
  return records.map(({ id, parent, title, category, resource, region, claim, author, kind, published, commit, image }) => {
    const replies = parent ? [] : threads.get(id)
    return {
      id, parent, title, category, resource, region, claim, author, kind, published, commit, image,
      count: replies.length, withdrawn: replies.some(r => r.kind === 'Withdrawal')
    }
  })
}

function interactive(Page, props) {
  const data = JSON.stringify(props).replaceAll('<', '\\u003c')
  return `<div id="index">${renderToString(createElement(Page, props))}</div>
    <script type="application/json" id="page-data">${data}</script>
    <script type="module" src="/index.js"></script>`
}

export function indexPage(entries, topic = 'All') {
  const card = { ...indexCard, ...findingTopics[topic] }
  return layout(card.title, interactive(Home, { entries, topic }), '', card)
}

export async function writeContributors(out, entries, token) {
  mkdirSync(join(out, 'contributors'), { recursive: true })
  const parents = new Map()
  const people = new Map()
  for (const entry of entries) {
    if (!entry.published && !entry.illustrative) continue
    if (!entry.parent) parents.set(entry.id, entry)
    const key = entry.author.toLowerCase()
    if (!people.has(key)) people.set(key, { login: entry.author, findings: [], followups: [], recent: [] })
    const person = people.get(key)
    person[entry.parent ? 'followups' : 'findings'].push(entry)
    if (person.recent.length < 3) person.recent.push((entry.withdrawn ? 'Withdrawn: ' : '') + entry.title)
  }

  const names = token && await githubNames([...people.keys()], token)
  const contributors = []
  for (const [key, { login, findings, followups, recent }] of people) {
    const example = (findings[0] || followups[0]).illustrative
    const person = {
      login, name: example ? 'Survey 28' : names?.get(key), recent,
      avatar: example ? '/studio/identity/open-github.png' : undefined,
      findings: findings.length, followups: followups.length
    }
    contributors.push(person)
    const title = person.name ? `${person.name} (@${login})` : `@${login}`
    const counts = `${findings.length} finding${findings.length === 1 ? '' : 's'} and ${followups.length} follow-up${followups.length === 1 ? '' : 's'}`
    const card = { ...indexCard, path: contributorPath(login), profile: true, title: `${title} on Survey 28`,
      description: `${counts}. ${recent[0]}` }
    const content = renderToStaticMarkup(createElement(Profile, { person, findings, followups, parents }))
    const actions = `<div class="record-actions"><a class="back" href="/contributors">← All contributors</a>${shareMenu(card)}</div>`
    writeFileSync(join(out, card.path + '.html'), layout(title, actions + content, 'contributors', card))
  }
  const card = { ...indexCard, path: '/contributors', title: 'Contributors',
    description: 'Explore the people behind the findings, replications and audits on Survey 28.' }
  writeFileSync(join(out, 'contributors.html'), layout(card.title, interactive(Contributors, { contributors }), 'contributors', card))
}

export function findingFormats(record, replies, base = origin) {
  const withURL = entry => ({ ...entry, url: base + recordPath(entry) })
  const withdrawn = replies.some(entry => entry.kind === 'Withdrawal')
  const data = { ...withURL(record), withdrawn, followups: replies.map(withURL) }
  const markdown = [data, ...data.followups].map(entry => [
    `# ${entry.withdrawn ? 'Withdrawn: ' : ''}${entry.title}`,
    `${entry.kind} · ${entry.resource} · ${entry.region} · @${entry.author}`,
    entry.url, entry.claim, entry.body, '## Sources', entry.sources.map(url => `- ${url}`).join('\n')
  ].join('\n\n')).join('\n\n---\n\n')
  return { markdown: markdown + '\n', json: JSON.stringify(data, null, 2) + '\n' }
}

export function findingPage(record, replies) {
  const withdrawn = replies.some(f => f.kind === 'Withdrawal')
  const notice = withdrawn ? '<a class="notice" href="#followups">Withdrawn by the author. Read the follow-ups ↓</a>' : ''
  const card = (record.published || record.illustrative) && {
    article: true, path: recordPath(record),
    title: withdrawn ? `Withdrawn: ${record.title}` : record.title,
    description: withdrawn ? 'The author withdrew this finding. Read the withdrawal and follow-ups on Survey 28.' : record.claim,
    image: withdrawn ? indexCard.image : `/social/${record.id}.jpg`,
    alt: withdrawn ? indexCard.alt : record.image
      ? `Figure from “${record.title}” by @${record.author}.`
      : `Illustrative ${record.category.toLowerCase()} engraving.`
  }
  const links = replies.map(f => detail(f)).join('')
  return layout(record.title, `<div class="reading"><div class="record-actions"><a class="back" href="/">← All findings</a>${card ? shareMenu(card) : ''}</div>
    ${notice}${detail(record)}
    <section id="followups"><h2>Follow-ups (${replies.length})</h2><a href="/audit.txt">Audit this finding ↗</a>${links}</section></div>`, '', card)
}

export async function build(root, out, production = false) {
  const records = readRecords(root)
  const history = records.length && existsSync(join(root, '.git')) ? publicationHistory(root) : new Map()
  const threads = new Map()
  const accepted = []
  for (const record of records) {
    validateAddition(record, accepted, record.author)
    accepted.push(record)
    if (production && !history.has(record.path)) throw new Error('Uncommitted record: ' + record.path)
    Object.assign(record, history.get(record.path))
    // Only the web repository supplies artwork. Research PRs cannot embed images.
    const image = `/figures/${record.path.replace(/\.md$/, '.webp')}`
    if (existsSync('public' + image)) record.image = image
    if (!record.parent) threads.set(record.id, [])
    else threads.get(record.parent).push(record)
  }
  mkdirSync(out, {recursive:true})
  cpSync('public', out, { recursive: true })
  const save = (file, data) => writeFileSync(join(out,file), data)
  for (const dir of ['social', 't', 'data']) mkdirSync(join(out, dir), { recursive: true })
  save('social/index.jpg', await siteCard())
  save('apple-touch-icon.png', await touchIcon())
  const guides = new URL('../survey28/guides/', import.meta.url)
  for (const name of ['search','submit','audit','llms','data']) {
    const guide = readFileSync(new URL(name + '.txt', guides), 'utf8')
    save(name + '.txt', guide)
    if (name === 'data') {
      const props = directory(guide)
      for (const [topic, route] of Object.entries(dataTopics)) {
        const card = { ...indexCard, ...route,
          description: 'Browse geological surveys, well records, satellite imagery and more. Copy sources and a first step for an AI agent.'
        }
        save(route.path.slice(1) + '.html', layout(card.title, interactive(Data, { ...props, topic }), 'data', card))
      }
    }
  }
  save('about.html', layout('About', `<article class="reading prose about" aria-label="About Survey 28">
    ${markdown(readFileSync('about.md','utf8'))}
    <div class="copy-help" role="status"></div>
  </article><script type="module" src="/about.js"></script>`, 'about', {
    ...indexCard, path: '/about', title: 'About Survey 28',
    description: 'How much more could we find if anyone could use AI to search decades of public geological observations?'
  }))
  const byTime = (a,b) => (a.published ?? '').localeCompare(b.published ?? '')
  for (const r of records) {
    if (r.parent) continue
    const replies = threads.get(r.id).sort(byTime)
    if (r.published) {
      const published = replies.filter(f => f.published)
      const { markdown, json } = findingFormats(r, published)
      save(`${r.id}.md`, markdown)
      save(`${r.id}.json`, json)
      if (!published.some(f => f.kind === 'Withdrawal')) {
        save(`social/${r.id}.jpg`, await findingCard(r, r.image && 'public' + r.image))
      }
    }
    save(r.id + '.html', findingPage(r, replies))
  }
  buildSync({ entryPoints: ['client.jsx'], outfile: join(out, 'index.js'), bundle: true, format: 'esm', minify: true })
  const entries = indexEntries(records.sort((a,b) => byTime(b,a)), threads)
  await writeContributors(out, entries, production ? process.env.GH_TOKEN : undefined)
  for (const [topic, route] of Object.entries(findingTopics)) {
    save((route.path.slice(1) || 'index') + '.html', indexPage(entries, topic))
  }
}
