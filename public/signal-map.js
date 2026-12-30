// Each plot uses the same WGS84 window but its own numeric scale. The map
// clips the drawing only; the value and tooltip describe the entire cell.
function svg(tag, attributes) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag)
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value)
  return node
}

export function signalMap(container, [west, south, east, north], { cells, dataset, field }) {
  const width = (east < west ? 360 + east : east) - west
  const height = north - south
  const frame = svg('svg', { viewBox: '0 0 220 132', role: 'img', 'aria-label': `${dataset.title}: ${field}, north up` })
  const values = Object.values(cells).map(cell => cell.value).filter(Number.isFinite)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const varying = min < max
  const rects = new Map()
  const windows = west > east ? [[west, 180, 0], [-180, east, 360]] : [[west, east, 0]]
  for (const [id, { bbox: [w, s, e, n], value }] of Object.entries(cells)) {
    const group = svg('g', {})
    const title = svg('title', {})
    title.textContent = `${id} · ${w}, ${s}, ${e}, ${n} · ${value ?? 'Not reported'}`
    group.append(title)
    for (const [left, right, offset] of windows) {
      const x = Math.max(w, left)
      const end = Math.min(e, right)
      if (x >= end) continue
      const top = Math.min(n, north)
      group.append(svg('rect', {
        x: 220 * (x + offset - west) / width, y: 132 * (north - top) / height,
        width: 220 * (end - x) / width, height: 132 * (top - Math.max(s, south)) / height,
        fill: value === null ? 'white' : 'currentColor',
        'fill-opacity': value === null ? 1 : varying && Number.isFinite(value) ? 0.14 + 0.86 * (value - min) / (max - min) : 0.63,
      }))
    }
    frame.append(group)
    rects.set(id, group)
  }
  const legend = document.createElement('figcaption')
  if (varying) {
    const ramp = document.createElement('span')
    legend.append(String(min), ramp, String(max))
  } else if (values.length) legend.textContent = `All reported values: ${min}`
  else legend.textContent = rects.size ? 'No numeric values' : 'No coverage'
  container.append(frame, legend)
  return rects
}
