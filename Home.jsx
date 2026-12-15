import React, { useLayoutEffect, useRef, useState } from 'react'
import { Choices } from './ui/Choices.jsx'
import { CopyButton } from './ui/CopyButton.jsx'
import { bylinePath, findingTopics, recordPath } from './routes.mjs'
import { useTopic } from './ui/useTopic.js'
import { IndexTools } from './ui/IndexTools.jsx'

const guides = { search: 'Start a search', audit: 'Audit a finding', submit: 'Submit a finding' }
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

function Prompt({ guide }) {
  const [origin, setOrigin] = useState('https://survey28.org')
  const [blocked, setBlocked] = useState(false)
  const prompt = useRef(null)
  const url = `${origin}/${guide}.txt`
  useLayoutEffect(() => { setOrigin(location.origin) }, [])

  function selectInstructions() {
    if (!prompt.current) return
    window.getSelection().selectAllChildren(prompt.current)
    setBlocked(true)
  }

  return <><div className="prompt">
    <code ref={prompt} id="prompt">Read and follow <a href={`/${guide}.txt`}>{url}</a></code>
    <CopyButton id="copy" getText={() => { setBlocked(false); return prompt.current.textContent }} onBlocked={selectInstructions} />
  </div>
    {blocked && <span className="copy-help" role="status">Clipboard unavailable. Copy the selected instructions manually.</span>}
  </>
}

function Introduction() {
  const [guide, setGuide] = useState('search')
  return <section className="intro">
    <h1><a href="/about">An open index for natural <span>resource discoveries.</span></a></h1>
    <div className="actions">
      <Choices options={guides} field="guide" value={guide} onChange={setGuide} label="Agent instructions" />
      <Prompt key={guide} guide={guide} />
    </div>
  </section>
}

export function Result({ entry: r, onProfile = false }) {
  const path = recordPath(r)
  return <article className="finding">
    <a className="finding-link" href={path}>
      <img width="900" height="600" loading="lazy" decoding="async"
        src={r.image ?? `/plates/${r.category.toLowerCase()}.webp`} alt="" />
      <div className="eyebrow">{r.withdrawn ? <strong>Withdrawn</strong> : r.kind} · {r.resource} · {r.region}</div>
      <h2>{r.title}</h2>
    </a>
    <div className="credit">
      {!onProfile && <><a href={bylinePath(r)}>@{r.author}</a><span>·</span></>}
      {r.published ? <a href={`https://github.com/survey28-org/survey28/commit/${r.commit}`}>
        <time dateTime={r.published} title={r.published}>{date.format(new Date(r.published))}</time>
      </a> : r.illustrative ? 'Example' : 'Unpublished'}
      {r.count > 0 && <a href={`${path}#followups`}>{r.count} follow-up{r.count === 1 ? '' : 's'}</a>}
    </div>
  </article>
}

function Archive({ entries, topic }) {
  const searchRef = useRef(null)
  const [category, setCategory] = useTopic(findingTopics, topic)
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState('new')
  const query = search.trim().toLowerCase()
  const terms = query.split(/\s+/)
  const followups = category === 'Follow-ups'
  const sort = followups && order === 'most' ? 'new' : order
  const results = entries.filter(r => {
    if (r.parent ? !followups : category !== 'All' && category !== r.category) return false
    if (!query) return true
    const text = `${r.title} ${r.kind} ${r.region} ${r.resource} ${r.claim} ${r.category} @${r.author} ${r.withdrawn ? 'withdrawn' : ''}`.toLowerCase()
    return terms.every(term => text.includes(term))
  })
  if (sort === 'old') results.reverse()
  if (sort === 'most') results.sort((a, b) => b.count - a.count)

  const filtered = query || (category !== 'All' && !followups && entries.length > 0)
  const empty = followups ? 'No follow-ups yet.' : category === 'All' ? 'No findings yet.' : `No findings in ${category} yet.`
  return <section className="archive" aria-label="Findings">
    <div className="tools">
      <Choices routes={findingTopics} field="filter" value={category} onChange={setCategory} label="Filter findings" />
      <IndexTools searchRef={searchRef} search={search} onSearch={setSearch} order={sort} onOrder={setOrder} followups={followups} />
    </div>
    <div className="sr-only" role="status">{results.length > 0 && `${results.length} ${followups ? 'follow-up' : 'finding'}${results.length === 1 ? '' : 's'}`}</div>
    {results.length ? <div className="findings">
      {results.map(r => <Result key={`${r.parent}/${r.id}`} entry={r} />)}
    </div> : <div role="status" className="empty">
      <h2>{filtered ? `No matching ${followups ? 'follow-ups' : 'findings'}` : empty}</h2>
      {filtered ? <button id="clear" onClick={() => {
        setSearch('')
        setCategory('All')
        searchRef.current.focus()
      }}>Clear filters</button>
        : <a href="/data">Browse data sources <svg aria-hidden="true" width="17" height="16" viewBox="0 0 17 16" fill="none"><path d="M1.5 8h13m-5-5 5 5-5 5" stroke="currentColor" strokeWidth="1.35" /></svg></a>}
    </div>}
  </section>
}

export function Home({ entries, topic }) {
  return <><Introduction /><Archive entries={entries} topic={topic} /></>
}
