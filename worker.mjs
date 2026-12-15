import { parseRecord } from '../survey28/lib/records.mjs'
import { layout, detail, repo } from './render.mjs'

const api = 'https://api.github.com/repos/survey28-org/survey28'
const security = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'content-security-policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'referrer-policy': 'no-referrer',
}

function page(status, title, content) {
  return new Response(layout(title, `<div class="reading">${content}</div>`), { status, headers: security })
}

async function github(path, env) {
  const headers = { 'User-Agent': 'survey28.org', Accept: 'application/vnd.github+json' }
  if (env.GITHUB_READ_TOKEN) headers.Authorization = 'Bearer ' + env.GITHUB_READ_TOKEN
  const res = await fetch(api + path, { headers, redirect: 'manual' })
  if (res.status === 404) return null
  if (!res.ok) throw new Error('GitHub status ' + res.status)
  return res.json()
}

async function preview(number, env) {
  const pr = await github('/pulls/' + number, env)
  const link = `<a href="${repo}/pull/${number}">View pull request #${number} ↗</a>`
  if (!pr) return page(404, 'Not found', '<h1>Pull request unavailable</h1><p>Only accessible research pull requests can be previewed.</p>')
  const invalid = () => page(422, 'Not a research submission', `<h1>No preview available</h1><p>Expecting one new, valid research record from its author.</p>${link}`)
  if (pr.changed_files !== 1 || pr.base.ref !== 'main') return invalid()
  const [file] = await github('/pulls/' + number + '/files', env)
  if (file?.status !== 'added' || !/^(?:findings|followups\/[a-z0-9-]+)\/[a-z0-9-]+\.md$/.test(file.filename)
    || !/^[a-f0-9]{40}$/.test(file.sha)) return invalid()
  const blob = await github('/git/blobs/' + file.sha, env)
  if (!blob || blob.size > 49152) return invalid()
  let record
  try {
    const bytes = Uint8Array.from(atob(blob.content), c => c.charCodeAt(0))
    record = parseRecord(file.filename, new TextDecoder('utf-8', {fatal:true}).decode(bytes))
  } catch { return invalid() }
  if (record.author.toLowerCase() !== pr.user.login.toLowerCase()) return invalid()
  if (pr.merged) {
    const dest = record.parent ? record.parent + '#followup-' + record.id : record.id
    return new Response(null, { status: 302, headers: { location: '/' + dest } })
  }
  if (pr.state !== 'open') return page(410, 'Closed', `<h1>Submission closed</h1>${link}`)
  return page(200, 'Preview: ' + record.title, `<div class="notice">Unpublished preview · ${link}</div>${detail(record, pr.head.sha)}`)
}

export default {
  async fetch(request, env) {
    const match = /^\/pr\/([1-9]\d{0,8})\/?$/.exec(new URL(request.url).pathname)
    if (!match) return page(404, 'Not found', '<h1>Page not found</h1><p><a href="/">Back to all findings →</a></p>')
    if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405 })
    try { return await preview(match[1], env) }
    catch (error) {
      console.error('PR preview unavailable:', error.message)
      return page(503, 'Preview unavailable', '<h1>GitHub is unavailable</h1><p>Try the preview again later.</p>')
    }
  }
}
