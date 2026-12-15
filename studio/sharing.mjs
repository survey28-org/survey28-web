import { esc } from '../render.mjs'

export function sharingPage(index, examples) {
  const rows = [index, ...examples].map(({ title, kind }, i) => {
    const src = i ? `/studio/share-${i - 1}.jpg` : index.image
    const image = `<img src="${src}" width="1200" height="630" alt="${esc(title)}">`
    return `<section>
      <h2>${kind ? `Illustrative finding · ${esc(kind)}` : 'Site'} <a href="${src}">Full image ↗</a></h2>
      <div class="pair">
        <div><h3>iMessage</h3><div class="messages">${image}<p>${esc(title)}<small>survey28.org</small></p></div></div>
        <div><h3>X</h3><div class="post">${image}<span>${esc(title)}</span></div><small>From survey28.org</small></div>
      </div>
    </section>`
  }).join('')
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
    <title>Link previews · Survey 28</title><link rel="stylesheet" href="/site.css">
    <style>
      main{max-width:940px;margin:42px auto 72px}h1{font-size:35px;margin:26px 0 8px}main>p{color:var(--dim);margin:0;font-size:14px}
      section{border-top:1px solid var(--line);margin-top:32px;padding-top:18px}h2{display:flex;align-items:center;justify-content:space-between;font-size:23px}
      h2 a{color:var(--oxide);font:13px var(--sans)}.pair{display:grid;grid-template-columns:320px minmax(0,500px);gap:8%;font:16px/1.3 -apple-system,BlinkMacSystemFont,Arial,sans-serif}
      h3{margin:14px 0 8px;color:var(--dim);font:12px var(--mono)}.pair img{display:block;width:100%;height:auto}
      .messages,.post{border-radius:17px;overflow:hidden;background:#e9e9ed;color:#161616}.messages p{margin:0;padding:10px 14px 12px;font-weight:500}
      small{display:block;color:#636368;margin-top:4px;font-size:13px;font-weight:400}.post{position:relative;border:1px solid #d7dadd;background:white}
      .post img{aspect-ratio:1.91;object-fit:cover}.post span{position:absolute;bottom:9px;left:10px;max-width:94%;text-overflow:ellipsis;overflow:hidden;white-space:nowrap;background:#000b;color:white;border-radius:4px;padding:2px 5px;font-size:13px}
      @media(max-width:830px){.pair{grid-template-columns:1fr;gap:12px}.messages{max-width:320px}main{max-width:500px}h2{font-size:19px}}
    </style></head><body><main><a href="/"><img width="110" height="40" src="/open.svg" alt="Survey 28"></a>
    <h1>Link previews</h1><p>Actual card images in approximate layouts. Each app controls the crop and caption.</p>${rows}</main></body></html>`
}
