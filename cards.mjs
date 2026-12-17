import { createCanvas, loadImage } from '@napi-rs/canvas'
import { readFileSync } from 'node:fs'
import { platePath } from './routes.mjs'

const paper = '#fcfbf9'
const oxide = '#a83b20'
const ink = '#242321'
const wordmark = readFileSync('public/open.svg', 'utf8').replace('width="128" height="47"', 'width="768" height="282"')
const reverse = await loadImage(Buffer.from(wordmark.replaceAll(ink, paper).replaceAll(oxide, paper)))
const relief = await loadImage('public/sierra.png')
const engraving = background(relief.width, relief.height, paper)
engraving.globalCompositeOperation = 'destination-in'
engraving.drawImage(relief, 0, 0)
const mountain = engraving.canvas

function background(width, height, color) {
  const ctx = createCanvas(width, height).getContext('2d')
  ctx.fillStyle = color
  ctx.fillRect(0, 0, width, height)
  ctx.imageSmoothingQuality = 'high'
  return ctx
}

export async function touchIcon() {
  const ctx = background(180, 180, paper)
  const ridge = await loadImage(Buffer.from(readFileSync('public/ridge-tab.svg', 'utf8').replace('width="16" height="16"', 'width="144" height="144"')))
  ctx.drawImage(ridge, 18, 18, 144, 144)
  return ctx.canvas.encode('png')
}

export function siteCard() {
  const ctx = background(1200, 630, oxide)
  ctx.drawImage(reverse, 256, 54, 688, 253)
  ctx.drawImage(mountain, -1060, 330, 3600, 300)
  return ctx.canvas.encode('jpeg', 92)
}

// Leave the whole figure intact: a crop can change what a graph appears to say.
export async function findingCard(record, file) {
  const ctx = background(1200, 630, paper)
  const image = await loadImage(file ?? 'public' + platePath(record.category))
  const { width, height } = ctx.canvas
  const scale = Math.min(width / image.width, height / image.height)
  const w = image.width * scale, h = image.height * scale
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
  return ctx.canvas.encode('jpeg', 92)
}
