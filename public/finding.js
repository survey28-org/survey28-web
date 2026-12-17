// Profile links and permalinks should reveal the referenced reply, not just its preview.
function revealReply() {
  const target = document.getElementById(location.hash.slice(1))
  const details = target?.closest('.reply')?.querySelector('details')
  if (!details || details.open) return
  details.open = true
  target.scrollIntoView()
}

window.addEventListener('hashchange', revealReply)
if (location.hash) revealReply()

function openPlate(images, index) {
  const viewer = document.createElement('dialog')
  viewer.className = 'plate'
  viewer.setAttribute('aria-label', 'Enlarged image')
  const image = new Image()
  const bar = document.createElement('div')
  bar.className = 'plate-bar'
  const caption = document.createElement('span')
  caption.setAttribute('aria-live', 'polite')
  bar.append(caption)
  viewer.append(image, bar)

  function show(step) {
    index = (index + step + images.length) % images.length
    image.src = images[index].src
    image.alt = images[index].alt
    caption.textContent = image.alt
  }
  function control(label, symbol, action) {
    const button = document.createElement('button')
    button.setAttribute('aria-label', label)
    button.textContent = symbol
    button.addEventListener('click', action)
    bar.append(button)
    return button
  }
  if (images.length > 1) {
    control('Previous image', '←', () => show(-1))
    control('Next image', '→', () => show(1))
    viewer.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault()
        show(event.key === 'ArrowLeft' ? -1 : 1)
      }
    })
  }
  control('Close image', '×', () => viewer.close()).autofocus = true
  viewer.addEventListener('click', event => {
    if (event.target === viewer || event.target === image) viewer.close()
  })
  viewer.addEventListener('close', () => viewer.remove())
  show(0)
  document.body.append(viewer)
  viewer.showModal()
}

for (const thumbnail of document.querySelectorAll('.reply-thumb')) {
  thumbnail.addEventListener('click', () => {
    const images = thumbnail.closest('.reply').querySelectorAll('.paper-media img')
    openPlate(images.length ? images : [thumbnail.querySelector('img')], 0)
  })
}

for (const group of document.querySelectorAll('.paper-media')) {
  const images = group.querySelectorAll('img')
  group.querySelectorAll('button').forEach((button, index) => {
    button.addEventListener('click', () => openPlate(images, index))
  })
}
