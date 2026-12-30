import { copyText } from './copy.js'

const template = document.querySelector('#copy-example')
for (const block of document.querySelectorAll('.api-guide pre')) {
  const button = template.content.firstElementChild.cloneNode(true)
  const code = block.querySelector('code')
  button.addEventListener('click', () => copyText(button, code.textContent.trimEnd()))
  const example = document.createElement('div')
  example.className = 'api-example'
  block.replaceWith(example)
  example.append(block, button)
}
