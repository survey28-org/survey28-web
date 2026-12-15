import React, { useRef, useState } from 'react'
import { contributorPath, recordPath } from './routes.mjs'
import { IndexTools } from './ui/IndexTools.jsx'
import { Result } from './Home.jsx'

const orders = [
  { value: 'findings', label: 'Findings' },
  { value: 'followups', label: 'Follow-ups' },
  { value: 'name', label: 'Name' },
]
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })

function Avatar({ person, size }) {
  return <img className="avatar" width={size} height={size} loading="lazy" alt=""
    src={person.avatar ?? `https://avatars.githubusercontent.com/${person.login}?s=${size * 2}`} />
}

function Totals({ person, links = false }) {
  return <div className="totals">
    {['findings', 'followups'].map(key => {
      const n = person[key]
      const text = <><strong>{n}</strong> {key === 'findings' ? 'finding' : 'follow-up'}{n === 1 ? '' : 's'}</>
      return links && n ? <a key={key} href={`#${key}`}>{text}</a> : <span key={key}>{text}</span>
    })}
  </div>
}

export function Contributors({ contributors }) {
  const searchRef = useRef(null)
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState('findings')
  const query = search.trim().toLowerCase()
  const results = contributors.filter(p => `${p.name ?? ''} @${p.login}`.toLowerCase().includes(query))
  results.sort((a, b) => (order === 'name' ? 0 : b[order] - a[order]) ||
    (a.name || a.login).localeCompare(b.name || b.login, 'en'))
  return <section className="directory people">
    <div className="directory-heading">
      <h1>Contributors</h1>
      {contributors.length > 0 && <IndexTools label="contributors" options={orders} searchRef={searchRef}
        search={search} onSearch={setSearch} order={order} onOrder={setOrder} />}
    </div>
    {results.length ? <div className="roster">
      {results.map(person => <a className="person" key={person.login} href={contributorPath(person.login)}>
        <div className="identity">
          <Avatar person={person} size={44} />
          <div><h2>{person.name || `@${person.login}`}</h2>
            {person.name && <div className="handle">@{person.login}</div>}
          </div>
        </div>
        <Totals person={person} />
        <p>{person.recent.join(' · ')}</p>
      </a>)}
    </div> : <div className="empty" role="status">
      {query ? <><h2>No matching contributors</h2><button id="clear" onClick={() => {
        setSearch(''); searchRef.current.focus()
      }}>Clear search</button></> : <><h2>No contributors yet.</h2><a href="/data">Browse data sources →</a></>}
    </div>}
  </section>
}

export function Profile({ person, findings, followups, parents }) {
  return <div className="profile archive">
    <div className="identity">
      <Avatar person={person} size={76} />
      <div>
        <div className="profile-name">
          <h1>{person.name || `@${person.login}`}</h1>
          <a className="handle" href={`https://github.com/${person.login}`} rel="noreferrer">
            {person.name ? `@${person.login}` : 'GitHub'} ↗
          </a>
        </div>
        <Totals person={person} links />
      </div>
    </div>
    {findings.length > 0 && <section id="findings">
      <h2 className="section-title">Findings</h2>
      <div className="findings">{findings.map(r => <Result key={r.id} entry={r} onProfile />)}</div>
    </section>}
    {followups.length > 0 && <section id="followups">
      <h2 className="section-title">Follow-ups and audits</h2>
      {followups.map(r => <a className="response" key={recordPath(r)} href={recordPath(r)}>
        <div className="eyebrow">{r.kind} · {parents.get(r.parent).title}
          {r.published && <> · <time dateTime={r.published}>{date.format(new Date(r.published))}</time></>}
        </div>
        <h3>{r.title}</h3><p>{r.claim}</p>
      </a>)}
    </section>}
  </div>
}
