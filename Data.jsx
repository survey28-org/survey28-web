import React, { useLayoutEffect, useRef, useState } from 'react'
import { Choices } from './ui/Choices.jsx'
import { CopyButton } from './ui/CopyButton.jsx'
import { Search } from './ui/Search.jsx'

import { dataTopics } from './routes.mjs'
import { useTopic } from './ui/useTopic.js'

function SourceLink({ link, children }) {
  return <a href={link.url} target="_blank" rel="noopener noreferrer">{children || link.label} <span aria-hidden="true">↗</span></a>
}

function agentText(instructions, sources) {
  const blocks = sources.map(({ title, topic, region, publisher, summary, check, links }) => [
    title, `${topic} · ${region} · ${publisher}`, summary, check,
    ...links.map(link => `${link.label}: ${link.url}`)
  ].join('\n'))
  return [instructions, ...blocks].join('\n\n')
}

export function Data({ instructions, sources, topic: initialTopic }) {
  const [topic, setTopic] = useTopic(dataTopics, initialTopic)
  const [search, setSearch] = useState('')
  const [manual, setManual] = useState('')
  const searchRef = useRef(null)
  const dialog = useRef(null)
  const terms = search.toLowerCase().trim().split(/\s+/)
  const results = sources.filter(source => {
    if (topic !== 'All' && source.topic !== topic) return false
    if (!search) return true
    const text = [source.title, source.publisher, source.region, source.topic, source.summary, source.check,
      ...source.links.map(link => link.label)].join(' ').toLowerCase()
    return terms.every(term => text.includes(term))
  })

  useLayoutEffect(() => {
    if (manual) dialog.current.showModal()
  }, [manual])

  return <section className="directory">
    <div className="directory-heading">
      <h1>Data sources</h1>
      {results.length > 0 && <CopyButton key={`${topic}:${search}`} label={`Copy ${results.length} ${results.length === 1 ? 'source' : 'sources'} for agent`}
        getText={() => agentText(instructions, results)} onBlocked={setManual} />}
    </div>
    <div className="tools">
      <Choices routes={dataTopics} value={topic} onChange={setTopic} field="topic" label="Filter data sources" />
      <div className="index-tools">
        <Search searchRef={searchRef} search={search} onSearch={setSearch} label="Search data sources" />
      </div>
    </div>
    <div role="status" className="sr-only">{results.length} matching sources</div>
    {results.map(source => <article key={source.id} id={source.id} className="source">
      <div>
        <h2><SourceLink link={source.links[0]}>{source.title}</SourceLink></h2>
        <div className="source-meta">{source.publisher} · {source.region}</div>
      </div>
      <div className="source-body">
        <p>{source.summary}</p>
        <div className="source-links">{source.links.slice(1).map(link => <SourceLink key={link.url} link={link} />)}</div>
      </div>
      <CopyButton description={`Copy for agent: ${source.title}`} getText={() => agentText(instructions, [source])} onBlocked={setManual} />
    </article>)}
    {!results.length && <div className="empty">
      <h2>No matching sources</h2>
      <button id="clear" onClick={() => { setSearch(''); setTopic('All'); searchRef.current.focus() }}>Clear filters</button>
    </div>}
    <dialog ref={dialog} aria-labelledby="manual-title" className="copy-dialog" onClose={() => setManual('')}>
      <h2 id="manual-title">Copy instructions manually</h2>
      <textarea aria-label="Agent instructions" readOnly value={manual} onFocus={event => {
        event.target.select()
        event.target.scrollTop = 0
      }} />
      <form method="dialog"><button>Close</button></form>
    </dialog>
  </section>
}
