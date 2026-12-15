import MarkdownIt from 'markdown-it'
import { numeralPath } from './numerals.mjs'
import { bylinePath, followupId, origin } from './routes.mjs'

export const repo = 'https://github.com/survey28-org/survey28'
const md = new MarkdownIt({ html: false, linkify: true })
export const esc = md.utils.escapeHtml
md.renderer.rules.image = () => ''
md.renderer.rules.link_open = (tokens, i) => {
  const url = tokens[i].attrGet('href')
  const allowed = /^https:\/\//i.test(url) || url.startsWith('#') || ['/data', '/search.txt', '/submit.txt'].includes(url)
  return `<a rel="nofollow noreferrer" href="${esc(allowed ? url : '#')}">`
}
export const markdown = text => md.render(text)

const wordmark = `<a class="brand" href="/"><img src="/open.svg" width="110" height="40" alt="Survey 28"></a>`

const defaultDescription = 'Use AI and public data to search for natural resources, check the evidence, and publish what you find.'

function socialMeta({ title, path, description, image, alt, article, profile }) {
  const url = origin + path
  return `<link rel="canonical" href="${url}">
<meta property="og:site_name" content="Survey 28">
<meta property="og:type" content="${article ? 'article' : profile ? 'profile' : 'website'}">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${origin}${image}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${origin}${image}">
<meta name="twitter:image:alt" content="${esc(alt)}">
${article ? `<link rel="alternate" type="text/markdown" href="${url}.md">
<link rel="alternate" type="application/json" href="${url}.json">` : ''}
${article || profile ? '<script type="module" src="/share.js"></script>' : ''}`
}

export function shareMenu({ title, path }) {
  const query = new URLSearchParams({ text: title, url: origin + path })
  return `<details class="share">
    <summary><svg width="15" height="16" viewBox="0 0 16 17" fill="none" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M8 11V1.5M4.5 5 8 1.5 11.5 5M4 7H1.5v8.5h13V7H12"/></svg>Share</summary>
    <div class="share-options">
      <button aria-live="polite">Copy link</button>
      <input hidden readonly aria-label="Link to copy">
      <a href="https://x.com/intent/post?${esc(query.toString())}" target="_blank" rel="noreferrer">Post on X ↗</a>
      <button hidden data-system>Other apps…</button>
    </div>
  </details>`
}

export function layout(title, content, current = '', card) {
  const nav = [['data','Data'], ['contributors','Contributors'], ['about','About']].map(([id,label]) =>
    `<a href="/${id}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Survey 28</title>
<meta name="description" content="${esc(card?.description ?? defaultDescription)}">
${card ? socialMeta(card) : ''}
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="icon" href="/ridge-tab.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/librefranklin.woff2">
<link rel="preload" as="font" type="font/woff2" crossorigin href="/fonts/newsreader.woff2">
<link rel="stylesheet" href="/site.css">
<link rel="stylesheet" href="/index-tools.css">
</head><body id="top">
<header>${wordmark}
<nav aria-label="Main">${nav}<a href="${repo}">GitHub <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true"><path d="M2 10 10 2M2.5 2H10v7.5" stroke="currentColor" stroke-width="1.3"/></svg></a></nav></header>
<main>${content}</main>
<footer>
  <nav aria-label="Footer"><a href="/llms.txt">Agent guide</a><a href="${repo}/blob/main/README.md#licensing">Licenses ↗</a>
    <a class="to-top" href="#top" aria-label="Back to top" title="Back to top"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M8 14V2m-5 5 5-5 5 5" fill="none" stroke="currentColor" stroke-width="1.3"/></svg></a>
  </nav>
</footer>
</body></html>`
}

const problems = {
  404: ['Page not found', 'Check the address or search the index.'],
  405: ['Method not allowed', 'Open this preview with a GET or HEAD request.'],
  410: ['Submission closed', 'This pull request was closed without publishing a record. The discussion is still on GitHub.'],
  422: ['No preview available', 'To preview your work, submit one new finding or follow‑up using the record format.'],
  503: ['Preview unavailable', 'We couldn’t load this submission from GitHub. Try again in a moment.']
}

export function errorPage(status, number) {
  const [title, message] = status === 404 && number
    ? ['Preview not found', `Pull request #${number} is missing or private. Check the number or open it on GitHub.`]
    : problems[status]
  const back = '<a href="/">Back to index</a>'
  const pull = number ? `<a href="${repo}/pull/${number}">View on GitHub ↗</a>` : `<a href="${repo}/pulls">Pull requests ↗</a>`
  let links = back + (number || status !== 404 ? pull : '<a href="/data">Browse data</a>')
  if (status === 503) links = `<a href="">Try again</a>${back}`
  if (status === 422) links = `<a href="/submit.txt">Submission guide</a>${pull}`
  return layout(title, `<section class="problem">
    <svg class="code-plate" viewBox="0 0 92 28" role="img" aria-label="Error ${status}">
      <path d="${numeralPath(String(status))}" fill="none" stroke="currentColor" stroke-width=".85"/>
    </svg>
    <div><h1>${title}</h1><p>${message}</p><div class="recovery">${links}</div></div>
  </section>`)
}

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
export function credit(r) {
  const by = `<a href="${bylinePath(r)}">@${r.author}</a>`
  const stamp = r.published ? `<a href="${repo}/commit/${r.commit}"><time datetime="${r.published}" title="${r.published}">${date.format(new Date(r.published))}</time></a>` : 'Unpublished'
  return `<div class="credit">${by}<span>·</span>${r.illustrative ? 'Illustrative example' : stamp}</div>`
}

export function detail(r, revision = 'main') {
  const tag = r.parent ? 'h2' : 'h1'
  const sources = r.sources.map(url => `<li><a href="${esc(url)}" rel="noreferrer nofollow">${esc(url)}</a></li>`).join('')
  return `<article${r.parent ? ` id="${followupId(r.id)}"` : ''}>
    <div class="eyebrow">${r.kind} &nbsp; / &nbsp; ${r.category} &nbsp; / &nbsp; ${esc(r.resource)} · ${esc(r.region)}</div>
    <${tag}>${esc(r.title)}</${tag}><p class="claim">${esc(r.claim)}</p>${credit(r)}
    ${r.image ? `<a class="record-figure" href="${esc(r.image)}"><img src="${esc(r.image)}" alt="View full figure for ${esc(r.title)}"></a>` : ''}
    <div class="prose">${markdown(r.body)}<h2>Sources</h2><ol>${sources}</ol></div>
    ${r.illustrative ? '' : `<a class="more" href="${repo}/blob/${revision}/${r.path}">View record on GitHub ↗</a>`}
  </article>`
}
