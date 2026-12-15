import MarkdownIt from 'markdown-it'

export const repo = 'https://github.com/survey28-org/survey28'
const md = new MarkdownIt({ html: false, linkify: true })
export const esc = md.utils.escapeHtml
md.renderer.rules.image = () => ''
md.renderer.rules.link_open = (tokens, i) => {
  const url = tokens[i].attrGet('href')
  return `<a rel="nofollow noreferrer" href="${esc(/^https:\/\//i.test(url) || url.startsWith('#') ? url : '#')}">`
}
export const markdown = text => md.render(text)

export function layout(title, content, current = '') {
  const nav = [['hunts','Hunts'], ['data','Data'], ['about','About']].map(([id,label]) =>
    `<a href="/${id}"${id === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')
  return `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} · Survey 28</title>
<meta name="description" content="Use AI and public data to search for natural resources, check the evidence, and publish what you find.">
<link rel="icon" href="/mark.svg" type="image/svg+xml">
<link rel="stylesheet" href="/site.css"><script defer src="/site.js"></script>
</head><body>
<header><a class="brand" href="/"><img src="/mark.svg" width="40" height="40" alt="">Survey 28</a>
<nav>${nav}<a href="${repo}">GitHub <span aria-hidden="true">↗</span></a></nav></header>
<main>${content}</main>
<footer><a href="/">Survey 28</a><div><a href="/llms.txt">Agent guide</a><a href="${repo}/blob/main/README.md#licensing">Licenses</a></div></footer>
</body></html>`
}

const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })
export function credit(r) {
  const by = `<a href="https://github.com/${r.author}">@${r.author}</a>`
  const stamp = r.published ? `<a href="${repo}/commit/${r.commit}"><time datetime="${r.published}" title="${r.published}">${date.format(new Date(r.published))}</time></a>` : 'Unpublished'
  return `<div class="credit">${by}<span>·</span>${stamp}</div>`
}

export function detail(r, revision = 'main') {
  const tag = r.parent ? 'h2' : 'h1'
  const sources = r.sources.map(url => `<li><a href="${esc(url)}" rel="noreferrer nofollow">${esc(url)}</a></li>`).join('')
  return `<article${r.parent ? ` id="followup-${r.id}"` : ''}>
    <div class="eyebrow">${r.kind} &nbsp; / &nbsp; ${r.category} &nbsp; / &nbsp; ${esc(r.resource)} · ${esc(r.region)}</div>
    <${tag}>${esc(r.title)}</${tag}><p class="claim">${esc(r.claim)}</p>${credit(r)}
    <div class="prose">${markdown(r.body)}<h2>Sources</h2><ol>${sources}</ol></div>
    <a class="more" href="${repo}/blob/${revision}/${r.path}">View record on GitHub ↗</a>
  </article>`
}
