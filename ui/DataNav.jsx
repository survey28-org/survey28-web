import React from 'react'

const sections = [
  ['/data', 'Sources'],
  ['/data/catalog', 'Dataset catalog'],
  ['/data/api', 'API guide'],
]

export function DataNav({ current, children }) {
  return <div className="data-heading">
    <nav aria-label="Data">
      {sections.map(([path, label]) => current === path
        ? <h1 key={path}><a href={path} aria-current="page">{label}</a></h1>
        : <a key={path} href={path}>{label}</a>)}
    </nav>
    <div className="data-links">{children}</div>
  </div>
}
