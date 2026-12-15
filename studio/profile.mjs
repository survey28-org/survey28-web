import { existsSync, readFileSync } from 'node:fs'
import MarkdownIt from 'markdown-it'

const md = new MarkdownIt({ linkify: true })
const org = 'https://github.com/survey28-org'
export function profilePage(path, profile) {
  const pages = [
    ['/organization', 'Overview', profile],
    ['/research', 'survey28', '../survey28/README.md'],
    ['/web', 'survey28-web', 'README.md']
  ].filter(([, , file]) => existsSync(file))
  const [current, name, file] = pages.find(([url]) => url === path) ?? pages[0]
  const nav = pages.map(([url, label]) => `<a href="${url}"${current === url ? ' aria-current="page"' : ''}>${label}</a>`).join('')
  const body = md.render(readFileSync(file, 'utf8')).replace(/href="(?!https?:|#)/g, `href="${org}/${name}/blob/main/`)
    .replaceAll('href="https:', 'target="_blank" rel="noopener noreferrer" href="https:')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Survey 28 · ${name} preview</title><link rel="stylesheet" href="/studio/profile.css"><link rel="icon" href="/ridge-tab.svg"></head>
  <body><header><img src="/studio/identity/open-github.png" width="72" height="72" alt=""><div><strong>Survey 28</strong><span>survey28-org</span></div><small>Local preview</small></header>
  <nav>${nav}</nav><main><div class="file">${current === '/organization' ? '.github-private / profile / ' : name + ' / '}README.md</div>
  <article>${body}</article></main></body></html>`
}
