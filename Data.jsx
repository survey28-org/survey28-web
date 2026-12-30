import React from 'react'
import { Choices } from './ui/Choices.jsx'
import { CopyButton } from './ui/CopyButton.jsx'
import { DataNav } from './ui/DataNav.jsx'
import { dataTopics } from './routes.mjs'

function SourceLink({ link, children }) {
  return <a href={link.url} target="_blank" rel="noopener noreferrer">{children || link.label}</a>
}

const columns = Object.entries({ title: 'Source', topic: 'Topic', region: 'Region', publisher: 'Publisher' })
const columnCount = columns.length + 2

function SourceLinks({ links }) {
  return <div className="source-links">
    {links.slice(1).map(link => <SourceLink key={link.url} link={link} />)}
  </div>
}

function SourceRow({ source, visible }) {
  const { id, title, topic, region, publisher, links, summary, check } = source
  const resources = <SourceLinks links={links} />
  return <>
    <tr className="source" id={id} data-source-id={id} data-source-topic={topic} hidden={!visible}>
      <th scope="row" className="col-title">
        <div className="source-name">
          <button type="button" className="source-toggle" aria-expanded="false" aria-label={`Details: ${title}`}
            aria-controls={`${id}-details`}>
            <span className="disclosure" aria-hidden="true" />
          </button>
          <SourceLink link={links[0]}>{title}</SourceLink>
        </div>
      </th>
      <td className="col-topic">{topic}</td>
      <td className="col-region">{region}</td>
      <td className="col-publisher">{publisher}</td>
      <td className="col-links">{resources}</td>
      <td className="col-agent">
        <CopyButton id={`copy-${id}`} label="Copy" description={`Copy for agent: ${title}`} />
      </td>
    </tr>
    <tr className="source-details" id={`${id}-details`} data-source-id={id} hidden>
      <td colSpan={columnCount}>
        <div className="source-context">{region} · {publisher}</div>
        <p><span className="source-summary">{summary}</span>{' '}
          <span className="source-check">{check}</span></p>
        {resources}
      </td>
    </tr>
  </>
}

export function Data({ instructions, sources, topic }) {
  const results = sources.filter(source => topic === 'All' || source.topic === topic)
  const hasRows = results.length > 0
  const hasSources = sources.length > 0
  return <section className="directory" data-selected-topic={topic}>
    <DataNav current="/data"><a href="/data.txt">Plain text</a></DataNav>
    <div className="tools">
      <Choices routes={dataTopics} field="topic" value={topic} label="Filter data sources" />
      {hasSources && <CopyButton id="copy-sources" hidden={!hasRows}
        label={`Copy ${results.length} ${results.length === 1 ? 'source' : 'sources'} for agent`}
        description="Copy filtered data sources for agent" />}
    </div>
    <div className="sr-only" data-instructions hidden>{instructions}</div>
    <div role="status" className="sr-only">{results.length} matching sources</div>
    {hasSources && <table className="sources" aria-label="Data sources" data-selected-topic={topic} hidden={!hasRows}>
      <thead>
        <tr>
          {columns.map(([key, label]) =>
            <th key={key} scope="col" className={`col-${key}`}>
              <button type="button" data-sort={key}>
                {label}
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
                  <path d="M3 4.5 6 1.5 9 4.5M3 7.5 6 10.5 9 7.5" />
                </svg>
              </button>
            </th>
          )}
          <th scope="col" className="col-links">Links</th>
          <th scope="col" className="col-agent">Agent</th>
        </tr>
      </thead>
      <tbody>
        {sources.map(source => <SourceRow key={source.id} source={source}
          visible={topic === 'All' || source.topic === topic} />)}
      </tbody>
    </table>}
    <div className="empty" hidden={hasRows}>
      <h2>No matching sources</h2>
      <a href="/data">Browse all sources</a>
    </div>
  </section>
}
