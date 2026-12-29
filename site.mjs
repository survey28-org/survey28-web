import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { buildSync } from 'esbuild'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Home } from './Home.jsx'
import { Data } from './Data.jsx'
import { ApiGuide, Catalog } from './Catalog.jsx'
import { Contributors, Profile } from './Contributors.jsx'
import { githubNames } from './github-names.mjs'
import { authorsOf, validateAddition } from '../survey28/lib/records.mjs'
import { readRecords } from '../survey28/lib/tree.mjs'
import { attachmentPath, attachmentURLs, linkedBody, layout, detail, markdown, researchInfo, shareMenu } from './render.mjs'
import { siteCard, findingCard, touchIcon } from './cards.mjs'
import { origin, findingTopics, dataTopics, recordPath, contributorPath } from './routes.mjs'

export const indexCard = {
  ...findingTopics.All,
  description: 'Explore observations, datasets, methods and open questions about how to find, understand and recover natural resources.',
  image: '/social/index.jpg', alt: 'Survey 28 above an engraved mountain range in oxide and white.'
}

// Newest first. Any file can change the reproducible result, but only the
// original Markdown entry determines when the finding first appeared.
function recordHistory(root) {
  const log = execFileSync('git', ['log', '--first-parent', '--no-renames', '--name-only', '--format=:%H %cI', '--', 'findings', 'followups'], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 })
  const latest = new Map()
  const records = new Map()
  let revision
  for (const line of log.split('\n')) {
    if (line.startsWith(':')) {
      const [commit, time] = line.slice(1).split(' ')
      revision = { commit, time: new Date(time).toISOString() }
    } else if (line) {
      const folder = dirname(line)
      if (!latest.has(folder)) latest.set(folder, revision)
      if (!line.endsWith('.md')) continue
      const current = latest.get(folder)
      records.set(line, {
        originalCommit: revision.commit, published: revision.time, commit: current.commit,
        updated: current !== revision ? current.time : undefined
      })
    }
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

// Keep the full manuscript out of the index and profile payloads.
export function indexEntry(record, replies = []) {
  const { id, parent, title, category, resource, region, claim, author, coauthors, kind, published, originalCommit, image, illustrative } = record
  return {
    id, parent, title, category, resource, region, claim, author, coauthors, kind, published, originalCommit, image, illustrative,
    avatars: record.avatars, count: replies.length, withdrawn: replies.some(r => r.kind === 'Withdrawal')
  }
}

const scripts = new Map([
  [Home, 'findings.js'], [Data, 'directory.js'], [Contributors, 'people.js'],
  [Catalog, 'catalog.js'], [ApiGuide, 'api.js']
])

function interactive(Page, props) {
  const module = scripts.get(Page)
  const script = Page === Contributors && !props.contributors?.length
    ? ''
    : `<script type="module" src="/${module}"></script>`
  return `<div id="index">${renderToStaticMarkup(createElement(Page, props))}</div>${script}`
}

export function indexPage(entries, topic = 'All') {
  const card = { ...indexCard, ...findingTopics[topic] }
  return layout(card.title, interactive(Home, { entries, topic }), '', card, { indexTools: true })
}

export async function writeContributors(out, entries, { token, exampleProfiles } = {}) {
  mkdirSync(join(out, 'contributors'), { recursive: true })
  const parents = new Map()
  const people = new Map()
  for (const entry of entries) {
    if (!entry.published && !entry.illustrative) continue
    if (!entry.parent) parents.set(entry.id, entry)
    for (const login of authorsOf(entry)) {
      const key = login.toLowerCase()
      if (!people.has(key)) people.set(key, { login, latest: entry, findings: [], followups: [] })
      const person = people.get(key)
      person[entry.parent ? 'followups' : 'findings'].push(entry)
    }
  }

  const names = token && await githubNames([...people.keys()], token)
  const contributors = []
  for (const [key, { login, latest, findings, followups }] of people) {
    const { illustrative } = latest
    const exampleProfile = exampleProfiles?.[key]
    const person = {
      login, illustrative, name: exampleProfile?.name ?? names?.get(key), avatar: exampleProfile?.avatar,
      findings: findings.length, followups: followups.length
    }
    contributors.push(person)
    const title = person.name ? `${person.name} (@${login})` : `@${login}`
    const counts = `${findings.length} finding${findings.length === 1 ? '' : 's'} and ${followups.length} follow-up${followups.length === 1 ? '' : 's'}`
    const card = { ...indexCard, path: contributorPath(login), profile: true, title: `${title} on Survey 28`,
      description: `${counts}. ${latest.withdrawn ? 'Withdrawn: ' : ''}${latest.title}` }
    const content = renderToStaticMarkup(createElement(Profile, { person, findings, followups, parents }))
    const actions = `<div class="record-actions"><a class="back" href="/contributors">← All contributors</a>${shareMenu(card)}</div>`
    writeFileSync(join(out, card.path + '.html'), layout(title, actions + content, 'contributors', card))
  }
  const card = { ...indexCard, path: '/contributors', title: 'Contributors',
    description: 'Explore the people behind the findings, replications and audits on Survey 28.' }
  writeFileSync(join(out, 'contributors.html'), layout(card.title, interactive(Contributors, { contributors }), 'contributors', card, { indexTools: true }))
}

// Only the validated, allowlisted files are published. Python is text, never a build input.
export function stageFiles(root, out, record) {
  for (const file of record.files) {
    const src = join(root, dirname(record.path), file)
    const url = attachmentPath(record, file)
    const dest = join(out, url)
    mkdirSync(dirname(dest), { recursive: true })
    copyFileSync(src, dest)
    if (file === 'image.webp' || (file === 'figure.webp' && !record.imageCaption)) record.image = url
  }
}

export function findingFormats(record, replies, base = origin) {
  const withURL = entry => ({
    ...entry, ...researchInfo(entry), url: base + recordPath(entry),
    files: attachmentURLs(entry, base)
  })
  const withdrawn = replies.some(entry => entry.kind === 'Withdrawal')
  const data = { ...withURL(record), withdrawn, followups: replies.map(withURL) }
  const markdown = [data, ...data.followups].map(entry => [
    `# ${entry.withdrawn ? 'Withdrawn: ' : ''}${entry.title}`,
    [entry.kind, entry.resource, entry.region, `@${authorsOf(entry).join(', @')}`].filter(Boolean).join(' · '),
    entry.published && `Posted ${entry.published}${entry.updated ? ` · Updated ${entry.updated}` : ''}`,
    entry.url, entry.github && `[Research folder at ${entry.commit}](${entry.github})`, entry.claim,
    entry.imageCaption && `![${entry.imageCaption}](${entry.files['image.webp']})`,
    entry.figureCaption && `![${entry.figureCaption}](${entry.files['figure.webp']})`,
    linkedBody(entry.body, entry.files),
    entry.reproduction && `In \`${entry.reproduction.directory}\` after reviewing the code and dependencies in a sandbox: \`${entry.reproduction.command}\``,
    Object.entries(entry.files).map(([name, url]) => `- [${name}](${url})`).join('\n'),
    entry.sources.length && '## Sources', entry.sources.map(url => `- ${url}`).join('\n')
  ].filter(Boolean).join('\n\n')).join('\n\n---\n\n')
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
      ? record.imageCaption ?? record.figureCaption ?? `Figure from “${record.title}” by @${authorsOf(record).join(', @')}.`
      : `Illustrative ${record.category.toLowerCase()} engraving.`
  }
  const actions = card ? `<a class="audit-link" href="/audit.txt" data-audit>Audit this finding</a>${shareMenu(card)}` : ''
  return layout(record.title, `<div class="paper">
    <div class="record-actions"><a class="back" href="/">← All findings</a>${actions}</div>
    ${notice}${detail(record, { replies })}
    <script type="module" src="/prompt.js"></script>
    <script type="module" src="/finding.js"></script>
    <section id="followups"><h2>${replies.length} follow-up${replies.length === 1 ? '' : 's'}</h2>
      ${replies.map(f => detail(f, { parent: record })).join('')}
    </section></div>`, '', card)
}

export async function build(root, out, production = false) {
  const records = readRecords(root)
  const history = records.length && existsSync(join(root, '.git')) ? recordHistory(root) : new Map()
  const threads = new Map()
  const accepted = []
  for (const record of records) {
    validateAddition(record, accepted, record.author)
    accepted.push(record)
    if (production && !history.has(record.path)) throw new Error('Uncommitted record: ' + record.path)
    Object.assign(record, history.get(record.path))
    stageFiles(root, out, record)
    if (!record.parent) threads.set(record.id, [])
    else threads.get(record.parent).push(record)
  }
  mkdirSync(out, {recursive:true})
  cpSync('public', out, { recursive: true })
  const save = (file, data) => writeFileSync(join(out,file), data)
  for (const dir of ['social', 'data']) mkdirSync(join(out, dir), { recursive: true })
  save('social/index.jpg', await siteCard())
  save('apple-touch-icon.png', await touchIcon())
  const guides = new URL('../survey28/guides/', import.meta.url)
  for (const name of ['search','submit','audit','llms','data']) {
    const guide = readFileSync(new URL(name + '.txt', guides), 'utf8')
    save(name + '.txt', name === 'llms'
      ? `${guide.trimEnd()}\n\nUse the [data API guide](./data/api.txt) to search publisher metadata, inspect regional observations and pin a GeoParquet release. [OpenAPI](https://api.survey28.org/openapi.json)\n`
      : guide)
    if (name === 'data') {
      const props = directory(guide)
      for (const [topic, route] of Object.entries(dataTopics)) {
        const card = { ...indexCard, ...route,
          description: 'Browse geological surveys, well records, satellite imagery and more. Copy sources and a first step for an AI agent.'
        }
        save(route.path.slice(1) + '.html', layout(card.title, interactive(Data, { ...props, topic }), 'data', card, { indexTools: true }))
      }
    }
  }
  const apiGuide = readFileSync('api.txt', 'utf8')
  save('data/api.txt', apiGuide)
  for (const [path, Page, title, description, props] of [
    ['/data/catalog', Catalog, 'Dataset catalog', 'Search natural resource datasets by topic, region and publisher. Inspect release metadata, regional observations and GeoParquet downloads.', {}],
    ['/data/api', ApiGuide, 'Data API guide', 'Search metadata, request regional observations and download versioned GeoParquet files with the free Survey 28 API.', { html: markdown(apiGuide.slice(apiGuide.indexOf('\n'))) }]
  ]) {
    const card = { ...indexCard, path, title, description }
    save(path.slice(1) + '.html', layout(title, interactive(Page, props), 'data', card, { indexTools: true }))
  }
  for (const [page, title, description] of [
    ['about', 'About Survey 28', 'How much more could we find if anyone could use AI to search decades of public geological observations?'],
    ['faq', 'Frequently asked questions', 'How to submit research, share credit, check timestamps and correct a finding.']
  ]) {
    save(`${page}.html`, layout(page === 'about' ? 'About' : title, `<article class="reading prose ${page}" aria-label="${title}">
      ${page === 'faq' ? `<h1 aria-label="${title}">${[...'faq'].map(letter =>
        `<img src="/initial-${letter}.webp" alt="${letter.toUpperCase()}" width="48" height="48">`).join('')}</h1>` : ''}
      ${markdown(readFileSync(`${page}.md`, 'utf8'))}
    </article><script type="module" src="/prompt.js"></script>`, page, {
      ...indexCard, path: `/${page}`, title, description
    }))
  }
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
        save(`social/${r.id}.jpg`, await findingCard(r, r.image && join(out, r.image)))
      }
    }
    save(r.id + '.html', findingPage(r, replies))
  }
  for (const script of scripts.values()) {
    buildSync({
      entryPoints: [join('public', script)],
      outfile: join(out, script),
      bundle: true,
      format: 'esm',
      platform: 'browser',
      minify: true
    })
  }
  const entries = records.sort((a,b) => byTime(b,a)).map(r => indexEntry(r, r.parent ? undefined : threads.get(r.id)))
  await writeContributors(out, entries, { token: production ? process.env.GH_TOKEN : undefined })
  for (const [topic, route] of Object.entries(findingTopics)) {
    save((route.path.slice(1) || 'index') + '.html', indexPage(entries, topic))
  }
}
