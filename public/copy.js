const resets = new WeakMap()

export function manualCopy(text) {
  const dialog = document.createElement('dialog')
  dialog.className = 'copy-dialog'
  dialog.setAttribute('aria-labelledby', 'manual-title')
  dialog.innerHTML = `<h2 id="manual-title">Copy manually</h2>
    <textarea aria-label="Text to copy" readonly autofocus></textarea>
    <form method="dialog"><button>Close</button></form>`
  const field = dialog.querySelector('textarea')
  field.value = text
  dialog.addEventListener('close', () => dialog.remove(), { once: true })
  document.body.append(dialog)
  dialog.showModal()
  field.select()
  field.scrollTop = 0
}

export function resetCopy(button) {
  clearTimeout(resets.get(button))
  resets.delete(button)
  button.querySelector('.copy-status').textContent = ''
}

export async function copyText(button, text) {
  resetCopy(button)
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    manualCopy(text)
    return
  }
  if (!button.isConnected) return
  button.querySelector('.copy-status').textContent = 'Copied'
  clearTimeout(resets.get(button))
  resets.set(button, setTimeout(() => resetCopy(button), 1800))
}
