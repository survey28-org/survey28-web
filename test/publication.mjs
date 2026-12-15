import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseRecord, validateAddition } from '../../survey28/lib/records.mjs'
import { build, findingPage, findingFormats, writeContributors } from '../site.mjs'
import worker from '../worker.mjs'

test('a missing record returns a private 404 with a working route to the index', async () => {
  const page = await worker.fetch(new Request('https://survey28.org/missing-record?private=unpublished'))
  assert.equal(page.status, 404)
  assert.equal(page.headers.get('x-robots-tag'), 'noindex')
  const body = await page.text()
  assert.doesNotMatch(body, /unpublished/)
  assert.doesNotMatch(body, /og:image|twitter:card/)
  assert.match(body, /<main>[\s\S]*<a href="\/"[^>]*>[^<]*index/i)
})

test('a preview cannot be posted to and advertises the allowed methods', async () => {
  const page = await worker.fetch(new Request('https://survey28.org/pr/42', { method: 'POST' }))
  assert.equal(page.status, 405)
  assert.equal(page.headers.get('allow'), 'GET, HEAD')
})

// Synthetic submissions never enter the real index. Cover attribution, withdrawal,
// duplicates, sensitive evidence, untrusted markup and incomplete publications.
const metadata = {
  title: 'Synthetic archive comparison', claim: 'No out-of-sample improvement over the control.',
  author: 'author', region: 'Test basin', resource: 'Groundwater', category: 'Water',
  kind: 'Null result', sensitive: false, sources: ['https://example.org/data']
}
const path = 'findings/archive-comparison.md'
const follow = 'followups/archive-comparison/new-audit.md'
const text = (fields = {}) => `---\n${JSON.stringify({ ...metadata, ...fields })}\n---
## Evidence
Two measurements. <script>alert(1)</script> ![tracker](https://example.org/pixel)
## Method
Withhold second row.
## Prior work
Checked against the baseline.
## Limitations
Only a test.
`

test('one check per claim; ownership and manual review survive a different filename', () => {
  const first = parseRecord(path, text())
  assert.throws(() => parseRecord('findings/contributors.md', text()), /reserved/)
  assert.deepEqual(validateAddition(first, [], 'Author'), [])
  assert.throws(() => validateAddition(first, [], 'someone-else'))
  assert.throws(() => validateAddition(parseRecord('findings/other.md', text()), [first], 'author'))
  for (const extra of [{ sensitive: true }, { resource: 'Uranium' }]) {
    assert.ok(validateAddition(parseRecord(path, text(extra)), [], 'author').length)
  }
  for (const extra of [{ sources: ['javascript:alert(1)'] }, { kind: 'Audit' }, { sensitive: 'false' }]) {
    assert.throws(() => parseRecord(path, text(extra)))
  }
  const withdrawal = parseRecord(follow, text({ kind: 'Withdrawal', author: 'reader' }))
  assert.throws(() => validateAddition(withdrawal, [], 'reader'))
  assert.throws(() => validateAddition(withdrawal, [first], 'reader'))
})

test('a shared finding keeps its own title and claim, but a withdrawal supersedes both the claim and figure', () => {
  const record = { ...parseRecord(path, text({ title: 'Wells & "dry" basins' })), published: '2026-02-01', commit: 'abc123' }
  const live = findingPage(record, [])
  assert.match(live, /property="og:title" content="Wells &amp; &quot;dry&quot; basins"/)
  assert.match(live, /property="og:description" content="No out-of-sample improvement over the control\."/)
  assert.match(live, /property="og:url" content="https:\/\/survey28\.org\/archive-comparison"/)
  assert.match(live, /name="twitter:image" content="https:\/\/survey28\.org\/social\/archive-comparison\.jpg"/)
  assert.match(live, /href="https:\/\/survey28\.org\/archive-comparison\.md"/)
  assert.match(live, /href="https:\/\/survey28\.org\/archive-comparison\.json"/)
  const replies = [parseRecord(follow, text({ kind: 'Withdrawal', title: 'Control group correction' }))]
  const withdrawn = findingPage(record, replies)
  const formats = findingFormats(record, replies)
  assert.match(formats.markdown, /Withdrawn/)
  assert.match(formats.markdown, /Control group correction/)
  const data = JSON.parse(formats.json)
  assert.equal(data.withdrawn, true)
  assert.equal(data.followups[0].url, 'https://survey28.org/archive-comparison#followup-new-audit')
  const head = withdrawn.split('</head>')[0]
  assert.match(head, /property="og:title" content="Withdrawn:/)
  assert.doesNotMatch(head, /No out-of-sample|archive-comparison\.jpg/)
})

test('contributors keep one shareable profile per login, including reviewers with no findings', async t => {
  const out = mkdtempSync(join(tmpdir(), 'survey28-contributors-'))
  t.after(() => rmSync(out, { recursive: true, force: true }))
  const page = name => readFileSync(join(out, `contributors${name}.html`), 'utf8')
  const finding = { ...metadata, id: 'archive-comparison', published: '2026-02-01', commit: 'abc123', withdrawn: true }
  const audit = { ...finding, parent: finding.id, id: 'new-audit', kind: 'Audit', title: 'Independent check', author: 'Reader' }
  const withdrawal = { ...audit, id: 'withdrawn', kind: 'Withdrawal', title: 'Wrong baseline', author: 'AUTHOR' }
  await writeContributors(out, [withdrawal, audit, finding])
  const directory = page('')
  assert.equal(directory.match(/href="\/contributors\/author"/g)?.length, 1)
  assert.match(directory, /href="\/contributors\/reader"/)
  const author = page('/author')
  assert.match(author, /Withdrawn/)
  assert.match(author, /href="\/archive-comparison#followup-withdrawn"/)
  assert.doesNotMatch(author, /Independent check/)
  const reader = page('/reader')
  assert.match(reader, /property="og:url" content="https:\/\/survey28.org\/contributors\/reader"/)
  assert.match(reader, /class="share"/)
  assert.doesNotMatch(reader.split('<footer>')[1], /class="share"/)
  assert.match(reader, /href="https:\/\/github.com\/Reader"/)
  assert.match(reader, /href="\/archive-comparison#followup-new-audit"/)
  assert.doesNotMatch(reader, /class="finding-link"/)
})

test('build an empty index, add a local draft, then publish its withdrawal without deleting evidence', async t => {
  const root = mkdtempSync(join(tmpdir(), 'survey28-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const out = join(root, 'dist')
  const page = name => readFileSync(join(out, name + '.html'), 'utf8')
  const add = (file, fields) => {
    mkdirSync(join(root, file, '..'), { recursive: true })
    writeFileSync(join(root, file), text(fields))
  }
  await build(root, out)
  assert.match(page('index'), /No findings yet/)
  assert.match(page('index'), /name="twitter:card" content="summary_large_image"/)
  assert.match(page('index'), /property="og:image" content="https:\/\/survey28\.org\/social\/index\.jpg"/)
  add(path, {})
  await build(root, out)
  assert.match(page('index'), /Synthetic archive comparison/)
  assert.match(page('t/water'), /<a class="finding-link" href="\/archive-comparison"/)
  assert.doesNotMatch(page('t/minerals'), /<a class="finding-link" href="\/archive-comparison"/)
  assert.match(page('data/water'), /property="og:url" content="https:\/\/survey28\.org\/data\/water"/)
  assert.doesNotMatch(page('index'), /<details class="share"/)
  assert.doesNotMatch(page('index'), /No findings yet/)
  assert.doesNotMatch(page('archive-comparison'), /og:image|twitter:card/)
  assert.doesNotMatch(page('contributors'), /href="\/contributors\/author"/)
  assert.doesNotMatch(page('index'), /href="\/contributors\/author"/)
  const article = page('archive-comparison').match(/<article>[\s\S]*?<\/article>/)[0]
  assert.doesNotMatch(article, /<script|<img|example.org\/pixel/)
  add(follow, { kind: 'Withdrawal', title: 'Incorrect control group', claim: 'The comparison used the wrong baseline.' })
  await build(root, out)
  assert.match(page('index'), /Withdrawn/)
  assert.match(page('archive-comparison'), /id="followup-new-audit"/)
  assert.match(page('t/follow-ups'), /href="\/archive-comparison#followup-new-audit"/)
  assert.match(page('archive-comparison'), /Incorrect control group/)
  assert.match(page('archive-comparison'), /Two measurements/)
  await assert.rejects(build(root, out, true))
})
