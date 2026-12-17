import { copyText, manualCopy, resetCopy } from './copy.js'

const menu = document.querySelector('.share')
const trigger = menu.querySelector('summary')
const copy = menu.querySelector('button')
const system = menu.querySelector('[data-system]')
const url = document.querySelector('link[rel="canonical"]').href
const title = document.querySelector('meta[property="og:title"]').content

function close() {
  menu.open = false
  trigger.focus({ preventScroll: true })
}

menu.addEventListener('toggle', () => {
  if (!menu.open) resetCopy(copy)
})
document.addEventListener('click', event => {
  if (menu.open && !menu.contains(event.target)) menu.open = false
})
menu.addEventListener('keydown', event => {
  if (event.key === 'Escape') close()
})
menu.addEventListener('focusout', event => {
  if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false
})

copy.addEventListener('click', () => copyText(copy, url))
if (navigator.share) {
  system.hidden = false
  system.addEventListener('click', async () => {
    try {
      await navigator.share({ title, url })
      close()
    } catch (error) {
      if (error.name !== 'AbortError') manualCopy(url)
    }
  })
}
