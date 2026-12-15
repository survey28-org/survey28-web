const guide = document.querySelector('.about a[href="/search.txt"]')
const status = document.querySelector('.about .copy-help')
const button = document.createElement('button')
button.textContent = guide.textContent
guide.replaceWith(button)

let dismiss
button.addEventListener('click', async () => {
  clearTimeout(dismiss)
  const prompt = `Read and follow ${guide.href}`
  try {
    await navigator.clipboard.writeText(prompt)
    status.textContent = 'Prompt copied. Paste it into your agent to start a search.'
    dismiss = setTimeout(() => status.replaceChildren(), 1800)
  } catch {
    const field = document.createElement('input')
    field.readOnly = true
    field.value = prompt
    field.setAttribute('aria-label', 'Agent prompt')
    status.replaceChildren('Clipboard unavailable. Copy the selected prompt manually.', field)
    field.focus()
    field.select()
  }
})
