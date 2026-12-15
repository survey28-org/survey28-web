import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { faces, mountMark } from './type/wordmarks.js'
import { defaults } from './defaults.js'

const layouts = {
  folio: ['Folio', 'A split opening. One side introduces the index, the other gets to work.'],
  register: ['Register', 'Keep the instructions nearby while you browse the records.'],
  bulletin: ['Bulletin', 'A centered nameplate and a single working strip.'],
  fieldbook: ['Fieldbook', 'The original left-aligned reading order, with a quieter rhythm.']
}
const pigments = { ink: '#242321', oxide: '#a83b20', cobalt: '#244ebc', ochre: '#885410', garnet: '#8a2a43', violet: '#634096' }
const headings = { news: 'Newsreader', classic: 'Georgia', sans: 'Libre Franklin', mono: 'IBM Plex Mono' }
const sizes = { compact: 'Compact', medium: 'Medium', original: 'Original' }
const navs = { sans: 'Libre Franklin', mono: 'IBM Plex Mono', serif: 'Newsreader' }
const numbers = { plus: 'ASCII +', cross: 'ASCII ×', native: 'Original 28' }
const footers = { contained: 'Contained', engraving: 'Engraving', landscape: 'Landscape' }
const fields = {
  layout: Object.keys(layouts), face: faces.map(f => f.id), numerals: Object.keys(numbers),
  accent: Object.keys(pigments), heading: Object.keys(headings), size: Object.keys(sizes),
  nav: Object.keys(navs)
}
const params = new URLSearchParams(location.search)
if (Object.hasOwn(footers, params.get('footer'))) fields.footer = Object.keys(footers)
const initial = Object.fromEntries(Object.entries(fields).map(([key, choices]) => {
  const selection = params.get(key)
  return [key, choices.includes(selection) ? selection : defaults[key]]
}))

function Sample({ face, numerals }) {
  const span = useRef(null)
  useLayoutEffect(() => { mountMark(span.current, face, numerals) }, [face, numerals])
  return <span className="sample" ref={span} aria-hidden="true" />
}
function Switch({ label, options, value, onSelect }) {
  return <div className="switch" role="group" aria-label={label}>{Object.entries(options).map(([id, name]) =>
    <button key={id} aria-pressed={id === value} onClick={() => onSelect(id)}>{name}</button>)}</div>
}
function Studio() {
  const frame = useRef(null)
  const [settings, setSettings] = useState(initial)
  const [panel, setPanel] = useState(location.hash.slice(1))
  const [phone, setPhone] = useState(params.has('phone'))
  const [hidden, setHidden] = useState(params.has('clean'))
  const face = faces.find(f => f.id === settings.face)
  const set = changes => setSettings(current => ({ ...current, ...changes }))
  const send = data => frame.current.contentWindow.postMessage(data, location.origin)
  const chooseLayout = layout => { set({ layout }); setPanel('') }
  const toggleDevice = () => {
    const view = frame.current.contentWindow
    const pinned = view.document.documentElement.scrollHeight - view.scrollY - view.innerHeight < 2
    setPhone(!phone)
    if (pinned) requestAnimationFrame(() => send({jump:'footer'}))
  }
  const toggle = name => setPanel(current => current === name ? '' : name)
  const handleKey = key => {
    if (settings.footer && /^[1-4]$/.test(key)) {
      const footer = fields.footer[Number(key) - 1]
      if (footer) set({footer})
      return
    }
    if (key === 'Escape') {
      if (panel) setPanel('')
      else setHidden(current => !current)
    } else if (/^[1-4]$/.test(key)) chooseLayout(fields.layout[Number(key) - 1])
  }
  useLayoutEffect(() => {
    const query = new URLSearchParams(settings)
    if (phone) query.set('phone', '1')
    if (hidden) query.set('clean', '1')
    history.replaceState(null, '', `/studio?${query}${panel ? '#' + panel : ''}`)
    send({ settings })
  }, [settings, phone, hidden, panel])
  useEffect(() => {
    function keydown(e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return
      if (e.key === '/') {
        e.preventDefault()
        setPanel('')
        frame.current.contentDocument.querySelector('input[type=search]')?.focus()
      } else handleKey(e.key)
    }
    function receive(e) {
      if (e.origin !== location.origin || e.source !== frame.current.contentWindow) return
      if (e.data.ready) send({ settings })
      if (e.data.dismiss) setPanel('')
      if (e.data.key) handleKey(e.data.key)
    }
    window.addEventListener('keydown', keydown)
    window.addEventListener('message', receive)
    return () => { window.removeEventListener('keydown', keydown); window.removeEventListener('message', receive) }
  }, [settings, panel])
  const swatch = key => <i style={{ background: pigments[key] }} />
  const controls = {
    layouts: ['Layout', layouts[settings.layout][0]],
    wordmarks: ['Wordmark', face.label],
    text: ['Type', headings[settings.heading]],
    colors: ['Ink', <React.Fragment>{swatch(settings.accent)}{settings.accent}</React.Fragment>]
  }
  return <>
    <div id="canvas" className={phone ? 'phone' : ''} onClick={() => setPanel('')}>
      <iframe ref={frame} title="Survey 28" allow="clipboard-write" src={settings.footer ? '/studio/examples' : '/'} onLoad={() => send({ settings })} />
    </div>
    {hidden ? <button id="reveal" onClick={() => setHidden(false)} title="Show studio (Esc)" aria-label="Show studio">⌃</button> :
    <div id="controls">
      {settings.footer ? <div className="footer-study">
        <span>Sample index</span>
        <Switch label="Footer" options={footers} value={settings.footer} onSelect={footer => set({footer})} />
        <div className="utilities">
          <button onClick={() => send({jump:'top'})}>Top ↑</button>
          <button onClick={() => send({jump:'footer'})}>Footer ↓</button>
          <button className="device" aria-pressed={phone} onClick={toggleDevice}>{phone ? 'Desktop' : 'Phone'}</button>
          <a href="/studio">Exit</a>
        </div>
      </div> : <>
      {panel && controls[panel] && <section id="sheet" className={panel} aria-label={controls[panel][0]} key={panel}>
        <div className="sheet-head"><b>{controls[panel][0]}</b><button onClick={() => setPanel('')} aria-label="Close options">×</button></div>
        {panel === 'layouts' && <div className="layout-grid">{Object.entries(layouts).map(([id, [title, description]], i) =>
          <button className={id} key={id} aria-pressed={settings.layout === id} onClick={() => chooseLayout(id)}>
            <span className="diagram" aria-hidden="true"><i/><i/><i/><i/></span>
            <b><kbd>{i + 1}</kbd>{title}</b><small>{description}</small>
          </button>)}</div>}
        {panel === 'layouts' && <div className="source"><a href={`/studio?${new URLSearchParams({...settings, footer:'engraving'})}`}>Compare footers with sample submissions →</a></div>}
        {panel === 'wordmarks' && <>
          <div className="variants"><Switch label="Numerals" options={numbers} value={settings.numerals} onSelect={numerals => set({numerals})}/></div>
          <div className="specimens">{faces.map(f => <button key={f.id} aria-pressed={f.id === settings.face} onClick={() => set({face:f.id})}>
            <Sample face={f.id} numerals={settings.numerals} /><small>{f.label}</small></button>)}</div>
          <div className="source"><a href="/identity">Preview and download the Survey 28 marks →</a></div>
          <div className="source"><a href={face.url} target="_blank" rel="noreferrer">{face.label} ↗</a> · {face.credit}</div>
        </>}
        {panel === 'text' && <>
          <div className="type-row">Headings<Switch label="Heading font" options={headings} value={settings.heading} onSelect={heading => set({heading})} /></div>
          <div className="type-row">Heading size<Switch label="Heading size" options={sizes} value={settings.size} onSelect={size => set({size})} /></div>
          <div className="type-row">Navigation<Switch label="Navigation font" options={navs} value={settings.nav} onSelect={nav => set({nav})} /></div>
        </>}
        {panel === 'colors' && <>
          <div className="inks">{Object.entries(pigments).map(([id, color]) => <button key={id} aria-pressed={settings.accent === id} onClick={() => set({accent:id})}>
            {swatch(id)}<b>{id}</b><small>{color}</small></button>)}</div>
        </>}
      </section>}
      <div id="dock">
        {Object.entries(controls).map(([id,[title, detail]]) => <button key={id} aria-expanded={panel === id} onClick={() => toggle(id)}><span>{title}</span><b>{detail}</b></button>)}
        <div className="utilities">
          <button className="device" aria-pressed={phone} onClick={() => { setPhone(!phone); setPanel('') }} title={phone ? 'Use available width' : 'Preview at 390 pixels'}>{phone ? 'Desktop' : 'Phone'}</button>
          <a href={HAS_PROFILE ? '/organization' : '/research'} target="_blank" rel="noreferrer">GitHub ↗</a>
          <button title="Hide studio (Esc)" onClick={() => { setHidden(true); setPanel('') }}>Hide</button>
        </div>
      </div>
      </>}
    </div>}
  </>
}
createRoot(document.getElementById('studio')).render(<Studio />)
