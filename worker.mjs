import { parseRecord } from '../survey28/lib/records.mjs'
import { recordPath } from './routes.mjs'
import { layout, detail, repo, errorPage } from './render.mjs'

const api = 'https://api.github.com/repos/survey28-org/survey28'
const security = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'content-security-policy': "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
  'referrer-policy': 'no-referrer',
}

function problem(status, number) {
  const headers = status === 405 ? { ...security, Allow: 'GET, HEAD' } : security
  return new Response(errorPage(status, number), { status, headers })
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
  if (!pr) return problem(404, number)
  const invalid = () => problem(422, number)
  if (pr.changed_files !== 1 || pr.base.ref !== 'main') return invalid()
  const files = await github('/pulls/' + number + '/files', env)
  if (!files) return problem(404, number)
  const [file] = files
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
    return new Response(null, { status: 302, headers: { location: recordPath(record) } })
  }
  if (pr.state !== 'open') return problem(410, number)
  const link = `<a href="${repo}/pull/${number}">View pull request #${number} ↗</a>`
  const content = `<div class="reading"><div class="notice">Unpublished preview · ${link}</div>${detail(record, pr.head.sha)}</div>`
  return new Response(layout('Preview: ' + record.title, content), { headers: security })
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (/^\/contributors\/[a-zA-Z0-9-]+\/?$/.test(url.pathname) && /[A-Z]/.test(url.pathname)) {
      url.pathname = url.pathname.toLowerCase().replace(/\/$/, '')
      return Response.redirect(url, 308)
    }
    const match = /^\/pr\/([1-9]\d{0,8})\/?$/.exec(url.pathname)
    if (!match) return problem(404)
    if (request.method !== 'GET' && request.method !== 'HEAD') return problem(405, match[1])
    try { return await preview(match[1], env) }
    catch (error) {
      console.error('PR preview unavailable:', error.message)
      return problem(503, match[1])
    }
  }
}
