import React from 'react'
import { Choices } from './ui/Choices.jsx'
import { CopyButton } from './ui/CopyButton.jsx'
import { DataNav } from './ui/DataNav.jsx'
import { Search } from './ui/Search.jsx'

export function ApiGuide({ html }) {
  return <>
    <DataNav current="/data/api">
      <a href="https://api.survey28.org/openapi.json">OpenAPI</a>
      <a href="/data/api.txt">Plain text</a>
    </DataNav>
    <article className="api-guide prose" dangerouslySetInnerHTML={{ __html: html }} />
    <template id="copy-example"><CopyButton label="Copy" description="Copy code example" /></template>
  </>
}

const access = {
  true: <>Regional data <small id="indexed-count" /></>,
  false: <>Metadata only <small id="metadata-count" /></>,
  all: <>All <small id="total-count" /></>,
}

function CatalogIndex() {
  return <section id="catalog-index" aria-label="Browse datasets" hidden>
    <div className="tools">
      <Choices options={access} field="access" value="true" label="Dataset coverage" />
      <div className="catalog-copy">
        <CopyButton id="copy-catalog-link" label="Copy link" description="Copy link to filtered datasets" />
        <CopyButton id="copy-catalog" description="Copy filtered dataset search for agent" />
      </div>
    </div>
    <form role="search" className="index-tools" aria-label="Dataset search">
      <Search label="Search by dataset title, description or publisher" placeholder="Search title, description or publisher" />
      <select name="topic" aria-label="Topic"><option value="">All topics</option></select>
      <select name="region" aria-label="Region"><option value="">All regions</option></select>
      <select name="assay" aria-label="Find datasets by assay element"><option value="">Any element</option></select>
      <a id="clear-filters" href="/data/catalog">Reset</a>
    </form>
    <div className="catalog-note">
      <button type="button" id="toggle-area" aria-expanded="false" aria-controls="area-filter">Filter by area</button>
      <button type="button" id="clear-area" hidden>Clear area</button>
      <button type="button" id="toggle-evidence" aria-expanded="false" aria-controls="evidence-filter">Trace evidence</button>
      <button type="button" id="clear-evidence" hidden>Clear evidence</button>
      <button type="button" id="toggle-compare" aria-expanded="false" aria-controls="comparison">Compare signals</button>
      <span id="coverage" />
    </div>
    <form id="area-filter" aria-label="Filter datasets by area" hidden>
      <label htmlFor="bbox">West, south, east, north</label>
      <input id="bbox" name="bbox" placeholder="110, -45, 155, -10" autoComplete="off" spellCheck="false"
        aria-describedby="area-help area-error" />
      <button type="submit">Apply area</button>
      <span id="area-help">Use WGS84 decimal degrees. To cross the dateline, enter a west value greater than east.</span>
      <span id="area-error" role="alert" />
    </form>
    <form id="evidence-filter" aria-label="Trace evidence" hidden>
      <label htmlFor="reference">Reference</label>
      <input id="reference" name="reference" placeholder="sigeom:GM 62155" maxLength={200} spellCheck="false"
        autoComplete="off" aria-describedby="evidence-help" />
      <label htmlFor="through">Disclosed through</label>
      <input id="through" name="through" type="text" inputMode="numeric" placeholder="Year" pattern="(18|19|20)[0-9]{2}"
        title="Archive year from 1800 to 2099" aria-describedby="evidence-help" />
      <button type="submit">Apply</button>
      <div id="evidence-help">
        Use an exact key from a record preview. A year restricts results to dated archive disclosures, not fieldwork.
        <div className="data-links">
          <a href="/data/catalog?reference=sigeom%3AGM+62155">Québec report GM 62155</a>
          <a href="/data/catalog?dataset=quebec-examine-history">Disclosure timeline</a>
          <a href="/data/catalog?reference=gard%3A1134">Whole-rock study 1134</a>
          <a href="/data/catalog?reference=commodity%3ACopper">Copper production</a>
        </div>
      </div>
    </form>
    <section id="comparison" aria-labelledby="compare-heading" hidden>
      <div className="compare-head">
        <h2 id="compare-heading">Regional comparison</h2>
        <div className="data-links">
          <a href="/data/catalog?bbox=118,-27.25,120,-25.75&amp;signals=au-mineral-occurrences:records,doi-10-4225-25-589c621eabc29:median_nt,ga-gravity-201063:bouguer_median">Glengarry minerals</a>
          <a href="/data/catalog?bbox=-79,47,-78,48&amp;signals=ckan-7dcb80a6-eb36-47fd-88d7-5f61562cc48a:reports,ckan-2f367972-7a55-47f9-aaa6-6d3939b7136f:holes,ckan-d4f80bd3-17e3-a7e8-4bfe-d22a430678d5:mafic_volcanic_km2">Québec reports</a>
          <a href="/data/catalog?bbox=-7.75,52,-6,53.5&amp;symbol=Li&amp;signals=ckan-66ba24fb-46c4-4246-a9c4-b4a4d2649a94:median,ckan-815940e0-44ea-4134-965a-55a99a338295:tmi_median,ckan-2fbd0d12-d435-4c71-b4e1-13da2964160c:res3_median">Irish lithium</a>
        </div>
      </div>
      <p id="compare-help" />
      <label id="element-filter" hidden>Compare assays
        <select id="symbol"><option value="">All elements</option></select>
        <span>Only matching elements are paired. Check sample material and methods before comparing concentrations.</span>
      </label>
      <div id="signals" />
      <div id="compare-status" role="status" />
      <div id="compare-result" hidden>
        <div className="compare-head">
          <h3 id="overlap-count" />
          <div className="data-links">
            <a id="compare-json">Comparison JSON</a>
            <CopyButton id="copy-compare" label="Copy pinned link" description="Copy comparison with fixed dataset releases" />
          </div>
        </div>
        <p>Each grid fits the same area, north up, with its own scale. White cells have no reported value. Gray areas have no coverage.</p>
        <p>Rows show overlaps, not independent samples. Each value covers its whole cell (west, south, east, north). Coarse cells can repeat.</p>
        <div id="overlaps" tabIndex="0" role="region" aria-label="Shared cells, values and original bounds" />
      </div>
    </section>
    <div className="catalog-notice" id="facets-error" role="status" />
    <table className="sources dataset-table" aria-label="Matching datasets" hidden>
      <thead><tr>
        <th scope="col">Dataset</th><th className="dataset-topic" scope="col">Topic</th>
        <th className="dataset-region" scope="col">Region</th><th className="dataset-access" scope="col">Access</th>
      </tr></thead>
      <tbody />
    </table>
    <div className="empty" hidden>
      <h2>No matching datasets</h2>
      <a id="search-all" href="/data/catalog?indexed=all">Search across all datasets</a>
      <a href="/data/catalog">Clear filters</a>
    </div>
    <button type="button" className="catalog-more" hidden>Show more datasets</button>
  </section>
}

function Dataset() {
  return <div className="paper" id="dataset" hidden>
    <div className="record-actions">
      <a className="back" href="/data/catalog">← Dataset catalog</a>
      <a id="permalink">Permalink</a>
      <CopyButton id="copy-dataset" description="Copy this dataset release for agent" />
    </div>
    <article className="research">
      <div className="paper-head">
        <span className="eyebrow" />
        <h2 />
        <div className="credit" />
        <p className="claim" />
      </div>
      <section className="paper-row">
        <h3>Access</h3>
        <div className="dataset-files">
          <CopyButton id="copy-citation" label="Copy citation" description="Copy dataset citation" />
        </div>
        <dl id="provenance" />
      </section>
      <section className="paper-row" id="timeline" hidden>
        <h3>First disclosure</h3>
        <div>
          <div className="catalog-notice" role="status" />
          <figure hidden>
            <figcaption />
            <div className="annual-series" aria-hidden="true" />
            <div className="annual-axis" aria-hidden="true" />
            <label>Year <select aria-label="Inspect annual disclosures" /></label>
            <output aria-live="polite" />
            <p>Bars show new reports each year. Gaps mean no supported cells. Counts cover whole cells, not discoveries.</p>
            <div className="data-links">
              <a id="through-year" />
              <a id="timeline-json">Timeline JSON</a>
            </div>
          </figure>
        </div>
      </section>
      <section className="paper-row">
        <h3>Method</h3>
        <p id="methodology" />
      </section>
      <section className="paper-row" id="fields" hidden>
        <h3>Record fields</h3>
        <table aria-label="Observation properties"><thead><tr>
          <th scope="col">Field</th><th scope="col">Unit</th><th scope="col">Description</th>
        </tr></thead><tbody /></table>
      </section>
      <section className="paper-row">
        <h3>API request</h3>
        <div>
          <div className="api-example">
            <pre><code /></pre>
            <CopyButton id="copy-request" label="Copy" description="Copy curl request" />
          </div>
          <div className="data-links"><a id="open-request">Open JSON</a><a href="/data/api">API guide</a></div>
        </div>
      </section>
      <details className="paper-row" id="preview" hidden>
        <summary>Preview regional records</summary>
        <div className="catalog-notice" role="status" />
        <div className="sample" tabIndex={0} role="region" aria-label="Sample records" />
      </details>
      <details className="paper-row" id="versions">
        <summary>Release history</summary>
        <div className="data-links"><a id="latest">View latest release</a><a id="versions-json">All releases as JSON</a></div>
        <ol />
        <div className="catalog-notice" role="status" />
        <button type="button" className="catalog-more" hidden>Show more releases</button>
      </details>
    </article>
  </div>
}

export function Catalog() {
  return <>
    <DataNav current="/data/catalog">
      <a id="catalog-json" href="https://api.survey28.org/v1/datasets?indexed=true">Catalog JSON</a>
      <a href="/data/api.txt">Agent guide</a>
    </DataNav>
    <noscript><p className="prose">The interactive catalog requires JavaScript. Browse the{' '}
      <a href="https://api.survey28.org/v1/datasets">dataset index</a> or{' '}
      <a href="https://api.survey28.org/v1/datasets/nt-drilling">drilling metadata</a> as JSON,
      or use the <a href="/data/api">API guide</a> to search and download releases.</p></noscript>
    <CatalogIndex />
    <div id="catalog-status" className="catalog-notice" role="status" />
    <Dataset />
  </>
}
