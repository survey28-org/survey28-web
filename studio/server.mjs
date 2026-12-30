import { createServer } from 'node:http'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { extname, join } from 'node:path'
import { buildSync } from 'esbuild'
import { build, indexEntry, indexPage, indexCard, findingPage, findingFormats, stageFiles, writeContributors } from '../site.mjs'
import { readRecords } from '../../survey28/lib/tree.mjs'
import { authorsOf } from '../../survey28/lib/records.mjs'
import { findingTopics, origin } from '../routes.mjs'
import { findingCard } from '../cards.mjs'
import { sharingPage } from './sharing.mjs'
import { exampleProfiles, samples } from './samples.mjs'
import { errorPage } from '../render.mjs'
import { profilePage } from './profile.mjs'
import { mountainStudy } from './mountains.mjs'

// Keep studies, local drafts and profile previews out of the deployable tree.
const out = mkdtempSync(join(tmpdir(), 'survey28-design-'))
process.on('exit', () => rmSync(out, { recursive: true, force: true }))
for (const signal of ['SIGTERM', 'SIGINT']) process.on(signal, () => process.exit())
await build('../survey28', out)
const address = '127.0.0.1:8792'
const base = `http://${address}`
const research = readRecords('studio/research')
for (const record of research) {
  record.illustrative = true
  stageFiles('studio/research', out, record)
}
const entries = []
for (const record of research.filter(r => !r.parent)) {
  await addExample(record, research.filter(r => r.parent === record.id))
}
for (const { reply, ...sample } of samples) {
  const record = { ...sample, illustrative: true, sources: [`${base}/data#${sample.source}`],
    body: 'This example illustrates the layout. It is not part of the public index.' }
  await addExample(record, reply ? [{ ...record, parent: record.id, image: undefined, ...reply }] : [])
}
const examples = entries.filter(entry => !entry.parent).slice(0, 2)

async function addExample(record, replies) {
  if (existsSync(join(out, `${record.id}.html`))) return
  const { markdown, json } = findingFormats(record, replies, base)
  for (const entry of [record, ...replies]) {
    entry.avatars = Object.fromEntries(authorsOf(entry).map(login => [login, exampleProfiles[login]?.avatar]))
  }
  entries.push(indexEntry(record, replies), ...replies.map(r => indexEntry(r)))
  writeFileSync(join(out, `${record.id}.html`), findingPage(record, replies))
  writeFileSync(join(out, `${record.id}.md`), markdown)
  writeFileSync(join(out, `${record.id}.json`), json)
  const image = record.image && join(record.image.startsWith('/studio/') ? '.' : out, record.image)
  writeFileSync(join(out, `social/${record.id}.jpg`), await findingCard(record, image))
}
await writeContributors(out, entries, { exampleProfiles })
for (const [topic, route] of Object.entries(findingTopics)) {
  writeFileSync(join(out, (route.path.slice(1) || 'index') + '.html'), indexPage(entries, topic))
}
const profile = '../survey28-org-profile/profile/README.md'
const bundle = buildSync({
  entryPoints: ['studio/Studio.jsx'], bundle: true, format: 'esm', minify: true, write: false,
  define: { HAS_PROFILE: JSON.stringify(existsSync(profile)) }
}).outputFiles[0].contents
const mime = {
  '.md': 'text/markdown', '.json': 'application/json', '.py': 'text/plain', '.csv': 'text/csv',
  '.html': 'text/html', '.css': 'text/css', '.txt': 'text/plain', '.js': 'text/javascript', '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ttf': 'font/ttf', '.otf': 'font/otf'
}
const specialPages = new Set(['/studio', '/identity', '/sharing', '/organization', '/research', '/web'])
const generatedPage = path => {
  if (specialPages.has(path) || path === '/studio/examples') return true
  if (path.startsWith('/studio/')) return existsSync(join('.', path.slice(1) + '.html'))
  return existsSync(join(out, (path.slice(1) || 'index') + '.html'))
}
const canonicalPath = path => {
  let clean = path
  if (clean !== '/' && clean.endsWith('/')) clean = clean.slice(0, -1)
  if (clean.endsWith('.html')) clean = clean.slice(0, -5)
  if (clean === '/index') clean = '/'
  else if (clean.endsWith('/index')) clean = clean.slice(0, -6) || '/'
  if (clean.startsWith('/contributors/')) {
    const login = clean.slice('/contributors/'.length)
    if (/^[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*$/.test(login)) clean = `/contributors/${login.toLowerCase()}`
  }
  return clean || '/'
}
createServer((req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Robots-Tag', 'noindex')
  res.setHeader('Content-Security-Policy', "default-src 'self'; connect-src 'self' https://api.survey28.org; img-src 'self' https://avatars.githubusercontent.com; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; object-src 'none'; base-uri 'none'")
  const send = (type, body) => {
    res.setHeader('Content-Type', mime[type] + (mime[type].startsWith('text') ? '; charset=utf-8' : ''))
    res.end(body)
  }
  const queryMark = req.url.indexOf('?')
  const path = queryMark < 0 ? req.url : req.url.slice(0, queryMark)
  const search = queryMark < 0 ? '' : req.url.slice(queryMark + 1)
  const query = new URLSearchParams(search)
  if (req.headers.host !== address || !['GET', 'HEAD'].includes(req.method) || !/^\/[\w./-]*$/.test(path) || path.includes('..') || path.includes('//')) {
    res.writeHead(400).end(); return
  }
  const clean = canonicalPath(path)
  if (path !== clean && generatedPage(clean)) {
    return res.writeHead(308, { Location: clean + (search ? '?' + search : '') }).end()
  }
  if (path === '/studio') return send('.html', readFileSync('studio/index.html'))
  if (path === '/studio.js') return send('.js', bundle)
  if (path === '/numerals.mjs') return send('.js', readFileSync('numerals.mjs'))
  if (path === '/identity') return send('.html', readFileSync('studio/identity.html'))
  if (path === '/sharing') return send('.html', sharingPage(indexCard, examples))
  const sample = /^\/studio\/share-(\d+)\.jpg$/.exec(path)
  if (sample && examples[sample[1]]) return send('.jpg', readFileSync(join(out, `social/${examples[sample[1]].id}.jpg`)))
  if (['/organization', '/research', '/web'].includes(path)) {
    return send('.html', mountainStudy(profilePage(path, profile), query, true))
  }
  if (path.startsWith('/files/') && !path.endsWith('.webp')) res.setHeader('Content-Disposition', 'attachment')
  const asset = path.startsWith('/studio/')
  const study = path === '/studio/examples'
  const file = path === '/' || study ? join(out, 'index.html') : join(asset ? '.' : out, extname(path) ? path : path + '.html')
  const type = extname(file)
  const status = /^\/studio\/errors\/(404|405|410|422|503)$/.exec(path)
  const missing = !mime[type] || !existsSync(file)
  if (missing && !status && (asset || type !== '.html')) { res.writeHead(404).end(); return }
  if (path === '/ridge.svg' && query.get('ink') === 'black') {
    return send(type, readFileSync(file, 'utf8').replace('fill="#a83b20"', 'fill="#242321"'))
  }
  if (path.startsWith('/studio/mountains/') && type === '.svg' && query.get('ink') === 'oxide') {
    return send(type, readFileSync(file, 'utf8').replace('fill="#242321"', 'fill="#a83b20"'))
  }
  if (!study && !missing && (asset || type !== '.html')) return send(type, readFileSync(file))
  if (missing) res.statusCode = status ? Number(status[1]) : 404
  const html = missing ? errorPage(res.statusCode) : readFileSync(file, 'utf8')
  const page = html.replaceAll(origin, base).replaceAll(encodeURIComponent(origin), encodeURIComponent(base))
    .replace('</head>', '<link rel="stylesheet" href="/studio/type/wordmarks.css"><link rel="stylesheet" href="/studio/layouts.css"><script type="module" src="/studio/view.js"></script></head>')
  send('.html', study ? mountainStudy(page, query) : page)
}).listen(8792, '127.0.0.1', () => console.log(`Survey 28 design studio: http://${address}`))
