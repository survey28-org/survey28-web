import { checkCredits, parseBundle, parseRecord } from '../survey28/lib/records.mjs'
import { readSubmission } from '../survey28/lib/submission.mjs'
import { recordPath } from './routes.mjs'
import { layout, detail, repo, errorPage } from './render.mjs'

const api = 'https://api.github.com/repos/survey28-org/survey28'
const security = {
  'content-type': 'text/html; charset=utf-8',
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex',
  'content-security-policy': "default-src 'self'; img-src 'self' https://avatars.githubusercontent.com; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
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
  if (pr.base.ref !== 'main') return invalid()
  const submission = await readSubmission(pr, path => github(path, env))
  if (!submission) return invalid()
  let record
  try {
    record = parseBundle(submission.entries)
    const previous = submission.previous && parseRecord(record.path, submission.previous)
    checkCredits(record, pr.user.login, previous)
  } catch { return invalid() }
  if (pr.merged) {
    return new Response(null, { status: 302, headers: { location: recordPath(record) } })
  }
  if (pr.state !== 'open') return problem(410, number)
  const link = `<a href="${repo}/pull/${number}">View pull request #${number}</a>`
  const content = `<div class="paper"><div class="notice">${submission.previous ? 'Correction' : 'Submission'} preview · ${link}</div>${detail(record, { preview: pr.head.sha })}</div>`
  return new Response(layout('Preview: ' + record.title, content), { headers: security })
}

const canonicalPath = pathname => {
  let match = /^\/pr\/([1-9]\d{0,8})(?:\.html)?\/?$/.exec(pathname)
  if (match) return `/pr/${match[1]}`
  match = /^\/contributors\/([a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)(?:\.html)?\/?$/.exec(pathname)
  return match ? `/contributors/${match[1].toLowerCase()}` : null
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const clean = canonicalPath(url.pathname)
    if (clean && clean !== url.pathname) {
      url.pathname = clean
      return Response.redirect(url, 308)
    }
    const match = /^\/pr\/([1-9]\d{0,8})$/.exec(url.pathname)
    if (!match) return problem(404)
    if (request.method !== 'GET' && request.method !== 'HEAD') return problem(405, match[1])
    try { return await preview(match[1], env) }
    catch (error) {
      console.error('PR preview unavailable:', error.message)
      return problem(503, match[1])
    }
  }
}
