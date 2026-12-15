const menu = document.querySelector('.share')
const trigger = menu.querySelector('summary')
const copy = menu.querySelector('button')
const system = menu.querySelector('[data-system]')
const url = document.querySelector('link[rel="canonical"]').href
const title = document.querySelector('meta[property="og:title"]').content
const field = menu.querySelector('input')
let timer

function close() {
  menu.open = false
  trigger.focus({ preventScroll: true })
}

menu.addEventListener('toggle', () => {
  if (menu.open) return
  clearTimeout(timer)
  copy.textContent = 'Copy link'
  field.hidden = true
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

function selectLink() {
  field.value = url
  field.hidden = false
  field.focus()
  field.select()
}

copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(url)
    copy.textContent = 'Link copied'
    clearTimeout(timer)
    timer = setTimeout(close, 1400)
  } catch {
    selectLink()
  }
})
if (navigator.share) {
  system.hidden = false
  system.addEventListener('click', async () => {
    try {
      await navigator.share({ title, url })
      close()
    } catch (error) {
      if (error.name !== 'AbortError') selectLink()
    }
  })
}
