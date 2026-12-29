import MarkdownIt from 'markdown-it'
import { authorsOf } from '../survey28/lib/records.mjs'
import { numeralPath } from './numerals.mjs'
import { avatarURL, bylinePath, coverImage, followupId, origin, recordPath } from './routes.mjs'

export const repo = 'https://github.com/survey28-org/survey28'
const md = new MarkdownIt({ html: false, linkify: true })
export const esc = md.utils.escapeHtml
md.renderer.rules.image = () => ''
md.renderer.rules.link_open = (tokens, i, options, env) => {
  const url = tokens[i].attrGet('href')
  const name = url.replace(/^\.\//, '')
  if (env.files && Object.hasOwn(env.files, name)) return `<a href="${esc(env.files[name])}">`
  const allowed = /^https:\/\//i.test(url) || url.startsWith('#') || ['/data', '/contributors', '/search.txt', '/submit.txt'].includes(url)
  return `<a rel="nofollow noreferrer" href="${esc(allowed ? url : '#')}">`
}
export const markdown = text => md.render(text)

const wordmark = `<a class="brand" href="/"><img src="/open.svg" width="110" height="40" alt="Survey 28"></a>`

const defaultDescription = 'Share observations, data and ideas that help people find, understand and recover natural resources.'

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
      <button class="copy-action"><span class="copy-label">Copy link</span><span class="copy-status" role="status"></span></button>
      <a href="https://x.com/intent/post?${esc(query.toString())}" target="_blank" rel="noreferrer">Post on X</a>
      <button hidden data-system>Other apps…</button>
    </div>
  </details>`
}

export function layout(title, content, current = '', card, { indexTools = false } = {}) {
  const nav = [['data','Data'], ['contributors','Contributors'], ['faq','FAQ'], ['about','About']].map(([id,label]) =>
    `<a href="/${id}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')
  const tools = indexTools || card?.article || card?.profile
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
${tools ? '<link rel="stylesheet" href="/index-tools.css">' : ''}
${current === 'data' ? `<link rel="stylesheet" href="/data.css">
<link rel="service-desc" type="application/json" href="https://api.survey28.org/openapi.json">` : ''}
</head><body id="top">
<header>${wordmark}
<nav aria-label="Main">${nav}<a href="${repo}">GitHub</a></nav></header>
<main>${content}</main>
<footer>
  <nav aria-label="Footer">
    <a href="${repo}/blob/main/README.md#licensing">Licenses</a>
    <a href="/data/api">Data API</a>
    <a href="mailto:hello@survey28.org">hello@survey28.org</a>
  </nav>
</footer>
</body></html>`
}

const problems = {
  404: ['Page not found', 'Check the address or search the index.'],
  405: ['Method not allowed', 'Open this preview with a GET or HEAD request.'],
  410: ['Submission closed', 'This pull request was closed without merging. The discussion is still on GitHub.'],
  422: ['No preview available', 'Submit one finding, follow-up or correction using the record format.'],
  503: ['Preview unavailable', 'We couldn’t load this submission from GitHub. Try again in a moment.']
}

export function errorPage(status, number) {
  const [title, message] = status === 404 && number
    ? ['Preview not found', `Pull request #${number} is missing or private. Check the number or open it on GitHub.`]
    : problems[status]
  const back = '<a href="/">Back to index</a>'
  const pull = number ? `<a href="${repo}/pull/${number}">View on GitHub</a>` : `<a href="${repo}/pulls">Pull requests</a>`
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
function credit(r) {
  const bylines = authorsOf(r).map(login => {
    const portrait = r.avatars?.[login] ?? avatarURL(login, 20)
    return `<a class="byline" href="${bylinePath(r, login)}"><img class="avatar" width="20" height="20" alt="" src="${esc(portrait)}">@${login}</a>`
  }).join('')
  const authors = `<span class="authors">${bylines}</span>`
  if (!r.published) return `${authors}<span>${r.illustrative ? 'Example' : 'Draft'}</span>`
  const stamp = (label, time, commit) => `<a href="${repo}/commit/${commit}">${label} <time datetime="${time}" title="${time}">${date.format(new Date(time))}</time></a>`
  return authors + stamp('Posted', r.published, r.originalCommit) + (r.updated ? stamp('Updated', r.updated, r.commit) : '')
}

export function attachmentPath(record, name) {
  return '/files/' + record.path.slice(0, record.path.lastIndexOf('/') + 1) + name
}

export function attachmentURLs(r, base, preview) {
  return Object.fromEntries((r.files ?? []).map(name => {
    const path = attachmentPath(r, name)
    return [name, preview ? `${repo}/blob/${preview}/${path.slice('/files/'.length)}` : base + path]
  }))
}

// Resolve links relative to the submitted folder, not the public /<id> route.
export function linkedBody(body, files) {
  return body.replace(/\]\((?:\.\/)?([\w.-]+)\)/g, (match, name) =>
    Object.hasOwn(files, name) ? `](${files[name]})` : match)
}

const folderPath = r => r.path.slice(0, r.path.lastIndexOf('/'))
const githubFolder = (r, revision) => `${repo}/tree/${revision}/${folderPath(r)}`

// The machine-readable exports derive their command from validated metadata, never Markdown.
export function researchInfo(r) {
  const github = r.commit && githubFolder(r, r.commit)
  const requirements = r.files?.includes('requirements.txt') ? ' --with-requirements requirements.txt' : ''
  const reproduction = r.pythonVersion ? {
    directory: folderPath(r), command: `uv run --no-project --isolated --python ${r.pythonVersion}${requirements} python reproduce.py`
  } : undefined
  return { github, reproduction }
}

function researchFiles(r, urls, preview) {
  if (!r.files?.length) return ''
  if (r.pythonVersion && !preview) {
    return `<div class="reproduction">
      <button class="reproduce-button" data-reproduce="${r.path}" data-python="${r.pythonVersion}" hidden>Copy reproduction prompt</button>
      ${urls['measurements.csv'] ? `<a href="${esc(urls['measurements.csv'])}" download>Measurements ↓</a>` : ''}
    </div>`
  }
  const links = Object.entries(urls).filter(([name]) => preview || !name.endsWith('.webp')).map(([name, href]) =>
    `<a href="${esc(href)}"${preview ? '' : ' download'}>${esc(name)}${preview ? '' : ' ↓'}</a>`).join('')
  return links ? `<div class="files">${links}</div>` : ''
}

// Split rendered sections at real Markdown headings only, never at lines inside a code block.
function researchBody(r, preview) {
  const urls = attachmentURLs(r, '', preview)
  const env = { files: urls }
  const tokens = md.parse(r.body, env)
  const heading = r.parent ? 'h3' : 'h2'
  const row = (label, content, id = '') => `<section class="paper-row"${id ? ` id="${id}"` : ''}>
    <${heading}>${esc(label)}</${heading}><div class="prose">${content}</div></section>`
  const rows = []
  let start = 0, title = '', files = researchFiles(r, urls, preview)
  function flush(end) {
    const html = md.renderer.render(tokens.slice(start, end), md.options, env)
    if (title === 'Reproduce' && files) {
      rows.push(row(title, html + files, r.parent ? `reproduce-${r.id}` : 'reproduce'))
      files = ''
    } else if (title) rows.push(row(title, html))
    else if (html) rows.push(`<div class="prose">${html}</div>`)
  }
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type !== 'heading_open' || token.level !== 0 || token.tag !== 'h2') continue
    flush(i)
    title = tokens[i + 1].content
    start = i + 3
  }
  flush(tokens.length)
  if (files) rows.push(row('Files', files))
  const sources = r.sources.map(url => `<li><a href="${esc(url)}" rel="noreferrer nofollow">${esc(url)}</a></li>`).join('')
  const formats = !r.parent && (r.published || r.illustrative)
    ? `<div class="files"><a href="/${r.id}.md">Markdown ↓</a><a href="/${r.id}.json">JSON ↓</a></div>` : ''
  if (sources) rows.push(row('Sources', `<ol>${sources}</ol>${formats}`))
  else if (formats) rows.push(row('Download', formats))
  return rows.join('')
}

export function detail(r, { preview, replies = [], parent } = {}) {
  const tag = r.parent ? 'h2' : 'h1'
  const revision = preview ?? r.commit
  const record = revision ? `<a class="github-folder" href="${githubFolder(r, revision)}">GitHub</a>` : ''
  const revisions = r.published && !r.parent
    ? `<a href="${repo}/commits/main/${folderPath(r)}">History</a><a href="${repo}/edit/main/${r.path}">Edit</a>` : ''
  const anchor = parent ? `<a href="${recordPath(r)}">Permalink</a>` : ''
  const audit = parent && (r.published || r.illustrative)
    ? '<a class="audit-link" href="/audit.txt" data-audit>Audit this follow-up</a>' : ''
  const followups = replies.length ? `<a href="#followups">${replies.length} follow-up${replies.length === 1 ? '' : 's'}</a>` : ''
  const reproduce = r.pythonVersion ? `<a href="#${r.parent ? `reproduce-${r.id}` : 'reproduce'}">Reproduce ↓</a>` : ''
  const media = []
  if (r.image) {
    const add = (src, caption) => media.push(`<figure>
      <button type="button" aria-haspopup="dialog" aria-label="Enlarge: ${esc(caption || r.title)}"><img src="${esc(src)}" alt="${esc(caption || r.title)}"></button>
      ${caption ? `<figcaption>${esc(caption)}</figcaption>` : ''}
    </figure>`)
    add(r.image, r.imageCaption ?? r.figureCaption)
    if (r.imageCaption && r.figureCaption) add(attachmentPath(r, 'figure.webp'), r.figureCaption)
  }
  const kind = r.parent ? `<span class="reply-kind" data-kind="${r.kind}">${r.kind}</span>` : esc(r.kind)
  const eyebrow = `<span class="eyebrow">${kind} · ${r.category} · ${esc(r.resource)}${r.region ? ` · ${esc(r.region)}` : ''}</span>`
  const content = `<div class="paper-head">
      ${parent ? '' : eyebrow}
      <${tag}>${esc(r.title)}</${tag}>
      <div class="credit">${credit(r)}${followups}${reproduce}${record}${revisions}${anchor}${audit}</div>
      <p class="claim">${esc(r.claim)}</p>
      ${media.length ? `<div class="paper-media">${media.join('')}</div>` : ''}
    </div>
    ${researchBody(r, preview)}`
  if (!parent) return `<article class="research">${content}</article>`

  const caption = r.image ? r.imageCaption ?? r.figureCaption ?? r.title
    : parent.image ? `Original finding: ${parent.title}` : `Illustrative ${parent.category.toLowerCase()} engraving`
  const thumbnail = `<button type="button" class="reply-thumb" aria-haspopup="dialog" aria-label="Enlarge: ${esc(caption)}">
    <img class="response-image" loading="lazy" src="${esc(r.image ?? coverImage(parent))}" alt="${esc(caption)}">
  </button>`
  return `<article class="research reply" id="${followupId(r.id)}">
    ${thumbnail}
    <div class="credit">${credit(r)}</div>
    <details>
      <summary>
        <span class="gist">
          <span class="response-context">${kind}</span>
          <span class="response-title">${esc(r.title)}</span>
          <span class="response-claim">${esc(r.claim)}</span>
        </span>
        ${eyebrow}
        <span class="disclosure" aria-hidden="true"></span>
      </summary>
      ${content}
    </details>
  </article>`
}
