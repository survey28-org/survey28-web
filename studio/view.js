import { mountMark } from './type/wordmarks.js'
import { defaults } from './defaults.js'

const logo = document.querySelector('.brand')
logo.dataset.s28Face = defaults.face
logo.dataset.numerals = defaults.numerals
const root = document.documentElement
const examples = location.pathname === '/studio/examples'
const showFooter = () => window.scrollTo(0, root.scrollHeight)

function apply(settings) {
  for (const key of ['layout', 'accent', 'nav', 'heading', 'size']) root.dataset[key] = settings[key]
  if (logo.dataset.s28Face !== settings.face || logo.dataset.numerals !== settings.numerals) {
    mountMark(logo, settings.face, settings.numerals)
  }
  if (settings.footer && root.dataset.footer !== settings.footer) {
    const first = !root.dataset.footer
    const pinned = root.scrollHeight - scrollY - innerHeight < 2
    root.dataset.footer = settings.footer
    if (first && examples && !location.hash) document.fonts.ready.then(showFooter)
    else if (pinned) showFooter()
  }
}
// Guide links are local; let the reader inspect plain text or GitHub without losing the comparison.
for (const link of document.links) {
  if (link.origin !== location.origin || link.pathname.endsWith('.txt')) {
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
  }
}
if (parent === window) {
  apply(defaults)
} else {
  window.addEventListener('message', event => {
    if (event.source !== parent || event.origin !== location.origin) return
    if (event.data.settings) apply(event.data.settings)
    if (event.data.jump === 'footer') showFooter()
    if (event.data.jump === 'top') {
      if (examples) window.scrollTo(0, 0)
      else location.assign('/studio/examples#top')
    }
  })
  parent.postMessage({ ready: true }, location.origin)
  window.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.target.closest('input,textarea,select,[contenteditable],[aria-haspopup],[role=menu],[role=listbox]')) return
    if (/^([1-4]|Escape)$/.test(event.key)) parent.postMessage({ key: event.key }, location.origin)
  })
  window.addEventListener('pointerdown', () => parent.postMessage({ dismiss: true }, location.origin))
}
