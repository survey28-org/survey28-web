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
  // Repeated survey years can have identical geometry. A single fill would
  // silently privilege whichever record the database happened to return last.
  const records = Object.entries(cells)
  const groups = Map.groupBy(records, ([, cell]) => cell.bbox.join(','))
  const repeated = groups.size !== records.length
  const mixed = new Set(records.map(([, cell]) => cell.context.symbol)).size > 1
  const pattern = `repeated-${dataset.id}`
  if (repeated) {
    const hatch = svg('pattern', { id: pattern, width: 6, height: 6, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' })
    hatch.append(svg('path', { d: 'M0 0V6', stroke: 'currentColor', 'stroke-width': 2 }))
    frame.append(hatch)
  }
  const values = []
  for (const entries of groups.values()) {
    const { value } = entries[0][1]
    if (!mixed && entries.length === 1 && Number.isFinite(value)) values.push(value)
  }
  const min = Math.min(...values)
  const max = Math.max(...values)
  const varying = min < max
  const rects = new Map()
  const windows = west > east ? [[west, 180, 0], [-180, east, 360]] : [[west, east, 0]]
  for (const entries of groups.values()) {
    const { bbox: [w, s, e, n], value } = entries[0][1]
    const multiple = entries.length > 1
    const group = svg('g', {})
    const title = svg('title', {})
    title.textContent = `${w}, ${s}, ${e}, ${n}\n` + entries.map(([id, cell]) => `${id} · ${cell.value ?? 'Not reported'}`).join('\n')
    group.append(title)
    for (const [left, right, offset] of windows) {
      const x = Math.max(w, left)
      const end = Math.min(e, right)
      if (x >= end) continue
      const top = Math.min(n, north)
      group.append(svg('rect', {
        x: 220 * (x + offset - west) / width, y: 132 * (north - top) / height,
        width: 220 * (end - x) / width, height: 132 * (top - Math.max(s, south)) / height,
        fill: multiple ? `url(#${pattern})` : value === null ? 'white' : 'currentColor',
        'fill-opacity': multiple || value === null ? 1 : varying && Number.isFinite(value) ? 0.14 + 0.86 * (value - min) / (max - min) : 0.63,
      }))
    }
    frame.append(group)
    for (const [id] of entries) rects.set(id, group)
  }
  const legend = document.createElement('figcaption')
  if (varying) {
    const ramp = document.createElement('span')
    legend.append(String(min), ramp, String(max))
  } else if (values.length) legend.textContent = `Solid fill: ${min}`
  else if (mixed) legend.textContent = 'Select an element for a numeric scale.'
  else if (!repeated) legend.textContent = rects.size ? 'No numeric values' : 'No coverage'
  container.append(frame, legend)
  if (repeated) container.append('Hatching: multiple records. Matched by area, not date.')
  return rects
}
