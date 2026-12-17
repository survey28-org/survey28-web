import React from 'react'
import { avatarURL, contributorPath, recordPath } from './routes.mjs'
import { IndexTools } from './ui/IndexTools.jsx'
import { Result } from './Home.jsx'

const total = person => person.findings + person.followups
const byName = (a, b) => (a.name || a.login).localeCompare(b.name || b.login, 'en')
const orders = [
  { value: 'total', label: 'Most contributions', compare: (a, b) => total(b) - total(a) },
  { value: 'followups', label: 'Most follow-ups', compare: (a, b) => b.followups - a.followups },
  { value: 'name', label: 'A–Z', compare: byName },
]

function Avatar({ person, size }) {
  return <img className="avatar" width={size} height={size} loading="lazy" alt=""
    src={person.avatar ?? avatarURL(person.login, size)} />
}

function Totals({ person, links = false }) {
  return <div className="totals">
    {['findings', 'followups'].map(key => {
      const n = person[key]
      const text = <><strong>{n}</strong> <span>{key === 'findings' ? 'finding' : 'follow-up'}{n === 1 ? '' : 's'}</span></>
      return links && n ? <a key={key} href={`#${key}`}>{text}</a> : <span key={key}>{text}</span>
    })}
  </div>
}

function Contributor({ person }) {
  return <a className="person" data-login={person.login} data-name={person.name ?? ''} data-findings={person.findings}
    data-followups={person.followups} data-total={total(person)} href={contributorPath(person.login)}>
    <div className="identity">
      <Avatar person={person} size={40} />
      <div>
        <h2>{person.name || `@${person.login}`}</h2>
        {person.name && <div className="handle">@{person.login}</div>}
      </div>
    </div>
    <Totals person={person} />
  </a>
}

export function Contributors({ contributors }) {
  const sort = orders[0]
  const results = [...contributors].sort((a, b) => sort.compare(a, b) || byName(a, b))
  return <section className="directory people">
    <h1 className="sr-only">Contributors</h1>
    {contributors.length > 0 && <IndexTools subject="contributors" options={orders} order={sort.value} />}
    <div className="sr-only" role="status" data-count>{results.length} contributors, sorted by {sort.label}</div>
    <div className="roster" data-results>
      {results.map(person => <Contributor key={person.login} person={person} />)}
    </div>
    {!results.length && <div className="empty" role="status" data-empty>
      <h2>No contributors yet.</h2>
      <a href="/data">Browse data sources →</a>
    </div>}
  </section>
}

export function Profile({ person, findings, followups, parents }) {
  const handle = <a href={`https://github.com/${person.illustrative ? 'survey28-org' : person.login}`}
    rel="noreferrer" title={person.illustrative ? 'Survey 28 on GitHub (example profile)' : `@${person.login} on GitHub`}>
    @{person.login}
  </a>
  return <div className="profile">
    <div className="identity">
      <Avatar person={person} size={64} />
      <div>
        <div className="profile-name">
          <h1>{person.name || handle}</h1>
          {person.name && <span className="handle">{handle}{person.illustrative && ' · Example'}</span>}
        </div>
        <Totals person={person} links />
      </div>
    </div>
    {findings.length > 0 && <section id="findings" className="archive">
      <h2 className="section-title">Findings</h2>
      <div className="findings">{findings.map(r => <Result key={r.id} entry={r} onProfile />)}</div>
    </section>}
    {followups.length > 0 && <section id="followups">
      <h2 className="section-title">Follow-ups</h2>
      {followups.map(r => <Result key={recordPath(r)} entry={r} parent={parents.get(r.parent)} onProfile />)}
    </section>}
  </div>
}
