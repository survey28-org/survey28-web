import React from 'react'
import { taskSummary } from './public/agent.js'
import { authorsOf } from '../survey28/lib/records.mjs'
import { Choices } from './ui/Choices.jsx'
import { CopyButton } from './ui/CopyButton.jsx'
import { avatarURL, bylinePath, coverImage, findingTopics, recordPath } from './routes.mjs'
import { IndexTools } from './ui/IndexTools.jsx'

const guides = { search: 'Start a search', audit: 'Audit a finding', submit: 'Submit a finding' }
const chronological = [
  { value: 'new', label: 'Newest' },
  { value: 'old', label: 'Oldest' },
]
const findingOrders = [...chronological, { value: 'most', label: 'Most follow-ups' }]
const date = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' })


function Introduction({ topic, target }) {
  return <section className="intro" data-topic={topic} data-target={target ?? ''}>
    <h1><a href="/about">An open index for natural <span>resource discoveries.</span></a></h1>
    <div className="actions">
      <Choices options={guides} field="guide" value="search" label="Agent instructions" />
      <div className="prompt">
        <span id="prompt">{taskSummary('search', topic)}</span>
        <CopyButton id="copy" label="Copy for agent" description="Copy the agent prompt" />
      </div>
    </div>
  </section>
}

function resultData(r, parent) {
  return {
    'data-record-id': r.id,
    'data-parent-id': r.parent,
    'data-category': parent?.category ?? r.category,
    'data-result-kind': r.kind,
    'data-search': [r.title, r.kind, r.region, r.resource, r.claim, r.category,
      parent?.title, ...authorsOf(r).map(login => `@${login}`), r.withdrawn && 'withdrawn']
      .filter(Boolean).join(' '),
    'data-date': r.published,
    'data-count': r.count ?? 0,
    'data-public': r.published || r.illustrative ? 'true' : undefined,
    'data-withdrawn': r.withdrawn ? 'true' : undefined,
    'data-parent-withdrawn': parent?.withdrawn ? 'true' : undefined,
  }
}

export function Result({ entry: r, onProfile = false, parent }) {
  const path = recordPath(r)
  const size = r.parent ? 20 : 18
  const credits = <span className="authors">{authorsOf(r).map(login =>
    <a key={login} className="byline" href={bylinePath(r, login)}>
      <img className="avatar" width={size} height={size} loading="lazy" alt="" src={r.avatars?.[login] ?? avatarURL(login, size)} />
      @{login}
    </a>)}</span>
  const posted = r.published ? <a href={`https://github.com/survey28-org/survey28/commit/${r.originalCommit}`}>
    <time dateTime={r.published} title={r.published}>{date.format(new Date(r.published))}</time>
  </a> : <span>{r.illustrative ? 'Example' : 'Draft'}</span>
  if (r.parent) {
    const Heading = onProfile ? 'h3' : 'h2'
    return <article className="response" {...resultData(r, parent)}>
      <img className="response-image" loading="lazy" decoding="async" src={r.image ?? (parent ? coverImage(parent) : '')}
        alt={!r.image && parent?.image ? `Original finding: ${parent.title}` : ''} />
      <div className="response-text">
        <div className="response-context"><span className="reply-kind" data-kind={r.kind}>{r.kind}</span>On {parent?.title ?? r.parent}</div>
        <Heading className="response-title"><a href={path}>{r.title}</a></Heading>
        <p className="response-claim">{r.claim}</p>
        <div className="credit">{credits}{posted}</div>
      </div>
    </article>
  }
  return <article className="finding" {...resultData(r)}>
    <a className="finding-link" href={path}>
      <img width="900" height="600" loading="lazy" decoding="async"
        src={coverImage(r)} alt="" />
      <div className="eyebrow">{r.withdrawn ? <strong>Withdrawn</strong> : r.kind} · {r.resource}{r.region && ` · ${r.region}`}</div>
      <h2>{r.title}</h2>
    </a>
    <div className="credit">
      {credits}
      {posted}
      {r.count > 0 && <a href={`${path}#followups`}>{r.count} follow-up{r.count === 1 ? '' : 's'}</a>}
    </div>
  </article>
}

export function Home({ entries, topic }) {
  const category = topic
  const followups = category === 'Follow-ups'
  const parents = new Map(entries.filter(entry => !entry.parent).map(entry => [entry.id, entry]))
  const replyKinds = [...new Set(entries.filter(entry => entry.parent).map(entry => entry.kind))].sort((a, b) => a.localeCompare(b, 'en'))
  const options = { All: 'All types' }
  for (const kind of replyKinds) options[kind] = kind
  const threadOptions = replyKinds.length > 1 ? options : null
  const results = entries.filter(r => r.parent
    ? followups
    : category === 'All' || category === undefined || category === r.category)
  const target = results.find(r => (r.published || r.illustrative) && !r.withdrawn
    && (!r.parent || !parents.get(r.parent)?.withdrawn))
  const empty = followups ? 'No follow-ups yet.' : category === 'All' ? 'No findings yet.' : `No findings in ${category} yet.`
  const subject = followups ? 'follow-ups' : 'findings'
  const orders = followups ? chronological : findingOrders
  return <>
    <Introduction topic={category} target={target && recordPath(target)} />
    <section className="archive" aria-label="Findings" data-topic={category}>
      <div className="tools">
        <Choices routes={findingTopics} field="filter" value={category} label="Filter findings" />
        <IndexTools subject={subject} options={orders} order="new" />
      </div>
      {followups && threadOptions && <div className="reply-filters">
        <Choices options={threadOptions} field="kind" value="All" label="Filter follow-ups by type" />
      </div>}
      <div className="sr-only" role="status" data-count>{results.length > 0 && `${results.length} ${followups ? 'follow-up' : 'finding'}${results.length === 1 ? '' : 's'}`}</div>
      <div className={followups ? 'responses' : 'findings'} data-results data-topic={category}>
        {results.map(r => <Result key={`${r.parent ?? 'finding'}/${r.id}`} entry={r} parent={parents.get(r.parent)} />)}
      </div>
      {!results.length && <div role="status" className="empty" data-empty>
        <h2>{empty}</h2>
        <a href="/data">Browse data sources →</a>
      </div>}
    </section>
  </>
}
