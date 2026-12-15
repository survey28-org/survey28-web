import { numeralPath } from '../../numerals.mjs'

export const faces = [
  { id: 'book', label: 'Gothica Book', credit: 'Wojciech Kalinowski', url: 'https://www.dafont.com/gothica-2.font' },
  { id: 'bold', label: 'Gothica Bold', credit: 'Wojciech Kalinowski', url: 'https://www.dafont.com/gothica-2.font' },
  { id: 'berry', label: 'Berry Rotunda', credit: 'Typo-Graf', url: 'https://www.dafont.com/berry-rotunda.font' },
  { id: 'liebing', label: 'CAT Liebing Gotisch', credit: 'Peter Wiegel', url: 'https://www.dafont.com/cat-liebing-gotisch.font' },
  { id: 'chomsky', label: 'Chomsky', credit: 'Fredrick Brennan', url: 'https://www.dafont.com/chomsky.font' },
  { id: 'autobahn', label: 'Autobahn', credit: 'Peter Wiegel', url: 'https://www.dafont.com/autobahn-2.font' },
  { id: 'alagard', label: 'Alagard', credit: 'Hewett Tsoi', url: 'https://www.dafont.com/alagard.font' },
  { id: 'grenze', label: 'Grenze Gotisch', credit: 'Grenze Gotisch Project Authors', url: 'https://github.com/Omnibus-Type/Grenze-Gotisch' },
  { id: 'pirata', label: 'Pirata One', credit: 'Rodrigo Fuenzalida and Nicolas Massi', url: 'https://github.com/google/fonts/tree/main/ofl/pirataone' }
]

const svg = name => document.createElementNS('http://www.w3.org/2000/svg', name)

function alagard(part) {
  const mark = svg('svg')
  mark.setAttribute('viewBox', part === 'word' ? '0 0 3264 896' : '0 0 960 704')
  mark.setAttribute('class', part)
  const use = svg('use')
  use.setAttribute('href', `/studio/type/assets/alagard-wordmark.svg#${part}`)
  mark.append(use)
  return mark
}

function matrix(numerals) {
  const digits = svg('svg')
  digits.setAttribute('viewBox', '0 0 60 28')
  digits.setAttribute('class', 's28-matrix')
  const path = svg('path')
  path.setAttribute('d', numeralPath('28', numerals))
  digits.append(path)
  return digits
}

export function mountMark(element, id, numerals = 'native') {
  element.dataset.s28Face = id
  element.dataset.numerals = numerals
  element.setAttribute('aria-label', 'Survey 28')
  if (id === 'chomsky' && numerals === 'plus') {
    element.classList.remove('s28-wordmark')
    const image = new Image(110, 40)
    image.alt = 'Survey 28'
    image.src = '/open.svg'
    element.replaceChildren(image)
    return
  }
  element.classList.add('s28-wordmark')
  const frame = document.createElement('span')
  frame.className = 's28-wordmark__frame'
  frame.setAttribute('aria-hidden', 'true')
  frame.append(id === 'alagard' ? alagard('word') : 'Survey')
  const digits = numerals === 'native' ? null : matrix(numerals)
  if (digits) frame.append(digits)
  else if (id === 'alagard') frame.append(alagard('number'))
  else {
    const number = document.createElement('span')
    number.className = 'number'
    number.textContent = ' 28'
    frame.append(number)
  }
  element.replaceChildren(frame)
}
