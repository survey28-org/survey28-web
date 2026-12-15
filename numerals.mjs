// Each row is seven bits wide. Leave one blank column between digits.
const glyphs = [
  [62, 99, 103, 107, 115, 99, 62],
  [12, 28, 60, 12, 12, 12, 63],
  [62, 99, 3, 14, 56, 96, 127],
  [126, 3, 3, 30, 3, 3, 126],
  [6, 14, 30, 54, 102, 127, 6],
  [127, 96, 96, 126, 3, 99, 62],
  [30, 48, 96, 126, 99, 99, 62],
  [127, 3, 6, 12, 24, 24, 24],
  [62, 99, 99, 62, 99, 99, 62],
  [62, 99, 99, 63, 3, 6, 60]
]

export function numeralPath(text, shape = 'plus') {
  const tick = shape === 'plus' ? 'm-1.6 0h3.2m-1.6 -1.6v3.2' : 'm-1.2 -1.2l2.4 2.4m0 -2.4l-2.4 2.4'
  let path = ''
  for (let i = 0; i < text.length; i++) {
    const rows = glyphs[text[i]]
    for (let y = 0; y < 7; y++) {
      for (let x = 0; x < 7; x++) {
        if (rows[y] & (64 >> x)) path += `M${32*i+4*x+2} ${4*y+2}${tick}`
      }
    }
  }
  return path
}
