const peaks = ['Brush', 'Spire', 'Ridge', 'Alpine', 'Mesa', 'Station']
const drawing = name => name === 'Ridge' ? '/ridge' : `/studio/mountains/${name.toLowerCase()}`

const lockups = [
  ['open', 'Open', '/open.svg'],
  ['crest', 'Crest', '/studio/identity/crest.svg'],
  ['field', 'Field', '/studio/identity/field.svg']
]

function compareLockups(html, selected) {
  const [id, , src] = selected
  const options = lockups.map(([key, label]) =>
    `<a href="?lockup=${key}"${key === id ? ' aria-current="true"' : ''}>${label}</a>`).join('')
  const controls = `<aside class="mountains lockups" aria-label="Logo studies">
    <div class="peak-titles">${options}</div>
    <div class="mountain-tools">
      <a href="?mountain=ridge&amp;ink=oxide&amp;title=gothic">Previous</a>
      <a href="${src}" download="survey28-${id}.svg">SVG ↓</a>
      <a href="/studio/examples">Exit</a>
    </div>
  </aside>`
  return html.replace('class="brand"', `class="brand lockup ${id}"`)
    .replace('src="/open.svg"', `src="${src}"`)
    .replace('</head>', '<link rel="stylesheet" href="/studio/mountains.css"></head>')
    .replace('</body>', controls + '</body>')
}

export function mountainStudy(html, query, profile = false) {
  const lockup = lockups.find(([key]) => key === query.get('lockup'))
  if (lockup && !profile) return compareLockups(html, lockup)
  const selected = peaks.find(name => name.toLowerCase() === query.get('mountain'))
  if (!selected) return html

  const oxide = query.get('ink') === 'oxide'
  const original = selected === 'Station'
  const base = drawing(selected)
  const avatar = `/studio/mountains/${selected.toLowerCase()}.png`
  const art = `${base}.svg?ink=${oxide ? 'oxide' : 'black'}`
  const styles = { gothic: 'Gothic ASCII', newsreader: 'Newsreader', solo: 'Mark only' }
  const style = Object.hasOwn(styles, query.get('title')) ? query.get('title') : 'solo'
  const link = (name, org = profile, red = oxide, title = style) =>
    `${org ? '/organization' : '/studio/examples'}?mountain=${name.toLowerCase()}${red ? '&amp;ink=oxide' : ''}${title === 'solo' ? '' : `&amp;title=${title}`}`
  html = html.replace(/src="\/open\.svg" width="\d+" height="\d+"/, 'src="/survey28.svg" width="140" height="42"')
  if (original) {
    html = html.replace('href="/ridge-tab.svg"', 'href="/mark.svg"')
      .replace('src="/studio/identity/open-github.png"', 'src="/studio/identity/avatar.png"')
  } else {
    html = html.replace('href="/ridge-tab.svg"', `href="${base}-tab.svg"`)
      .replace('src="/studio/identity/open-github.png"', `src="${avatar}"`)
    const mountain = `<img class="peak" src="${art}" alt="${style === 'solo' ? 'Survey 28' : ''}">`
    const title = style === 'newsreader' ? '<span>Survey <span class="number">28</span></span>' : ''
    html = html.replace('class="brand"', `class="brand ${style}"`)
      .replace(/<img src="\/survey28\.svg"[^>]*>/, wordmark => mountain + (style === 'gothic' ? wordmark : title))
  }
  const choices = peaks.map(name => {
    const src = name === 'Station' ? '/survey28.svg' : `${drawing(name)}.svg`
    return `<a href="${link(name)}"${name === selected ? ' aria-current="true"' : ''}><img src="${src}" alt="">${name}</a>`
  }).join('')
  const titles = profile || original ? '' : `<div class="peak-titles">${Object.entries(styles).map(([key, label]) =>
    `<a href="${link(selected, false, oxide, key)}"${style === key ? ' aria-current="true"' : ''}>${label}</a>`
  ).join('')}</div>`
  const controls = `<aside class="mountains" aria-label="Mountain studies">
    <div class="sketches">${choices}</div>
    ${titles}
    <div class="mountain-tools">
      ${!profile && !original ? `<a href="${link(selected, false, !oxide)}">${oxide ? 'Try black' : 'Try oxide'}</a>` : ''}
      <a href="${link(selected, !profile)}">${profile ? 'Site' : 'GitHub preview'}</a>
      ${original ? '' : `<a href="${profile ? avatar : art}" download="survey28-${selected.toLowerCase()}.${profile ? 'png' : 'svg'}">${profile ? 'PNG' : 'SVG'} ↓</a>`}
      ${profile ? '' : '<a href="?lockup=open">Logos</a>'}
      <a href="/identity">Exit</a>
    </div>
  </aside>`
  return html.replace('</head>', '<link rel="stylesheet" href="/studio/mountains.css"></head>')
    .replace('</body>', controls + '</body>')
}
