import React from 'react'

export function Choices({ options, routes, value, label, field }) {
  const values = Object.keys(routes ?? options)
  const attribute = `data-${field}`

  return <div className="viewport">
    <div className="choices" role={routes ? 'navigation' : 'radiogroup'} aria-label={label}>
      {values.map(id => routes
        ? <a key={id} href={routes[id].path} aria-current={id === value ? 'page' : undefined}
            {...{[attribute]: id}}><span>{id}</span></a>
        : <button key={id} type="button" role="radio" aria-checked={id === value ? 'true' : 'false'}
            tabIndex={id === value ? 0 : -1} {...{[attribute]: id}}>
            <span>{options[id]}</span>
          </button>)}
    </div>
  </div>
}
