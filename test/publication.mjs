import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { parseRecord, validateAddition } from '../../survey28/lib/records.mjs'
import { build, findingPage, findingFormats, writeContributors } from '../site.mjs'
import { dataTopics, findingTopics, platePath } from '../routes.mjs'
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
test('preview and contributor aliases redirect cleanly without reviving removed topic routes', async () => {
  for (const [source, target] of [
    ['/pr/42/', '/pr/42'],
    ['/pr/42.html?view=1', '/pr/42?view=1'],
    ['/contributors/Reader.html?from=home', '/contributors/reader?from=home']
  ]) {
    const page = await worker.fetch(new Request(`https://survey28.org${source}`))
    assert.equal(page.status, 308)
    assert.equal(page.headers.get('location'), `https://survey28.org${target}`)
  }
  const removed = await worker.fetch(new Request('https://survey28.org/t/water/'))
  assert.equal(removed.status, 404)
})


// Synthetic submissions never enter the real index. Cover attribution, withdrawal,
// duplicates, sensitive evidence, untrusted markup and incomplete publications.
const metadata = {
  title: 'Synthetic archive comparison', claim: 'No out-of-sample improvement over the control.',
  author: 'author', region: 'Test basin', resource: 'Groundwater', category: 'Other',
  kind: 'Null result', sensitive: false, sources: ['https://example.org/data']
}
const path = 'findings/archive-comparison/finding.md'
const follow = 'followups/archive-comparison/new-audit/followup.md'
const text = (fields = {}) => `---\n${JSON.stringify({ ...metadata, ...fields })}\n---
## Evidence
Two measurements. <script>alert(1)</script> ![tracker](https://example.org/pixel)
## Method
Withhold second row.
## Prior work
Checked against the baseline.
## Limitations
Only a test.
## Reproduce
Compare the two public rows with the stated baseline.
`

test('resource filters lead to matching datasets and distinct cover art', () => {
  for (const [category, plate] of [['Water', 'water'], ['Energy', 'energy'], ['Recovery', 'secondary']]) {
    assert.equal(findingTopics[category].path, `/${category.toLowerCase()}`)
    assert.equal(dataTopics[category].path, `/data${findingTopics[category].path}`)
    assert.equal(platePath(category), `/plates/${plate}.webp`)
  }
})

test('finding IDs cannot shadow public pages or built-in studio and asset paths', () => {
  for (const id of [
    'targets', 'core', 'geophysics', 'geochemistry', 'imagery', 'water', 'energy', 'recovery', 'methods', 'other', 'followups',
    'social', 'studio', 'identity', 'sharing', 'organization', 'research', 'web', 'files'
  ]) {
    assert.throws(() => parseRecord(`findings/${id}/finding.md`, text()), /reserved/)
  }
  assert.doesNotThrow(() => parseRecord('findings/field-notes/finding.md', text()))
})

test('one check per claim; ownership and manual review survive a different filename', () => {
  const first = parseRecord(path, text())
  assert.throws(() => parseRecord('findings/contributors/finding.md', text()), /reserved/)
  assert.ok(validateAddition(first, [], 'Author').length)
  const audit = parseRecord(follow, text({ kind: 'Audit', author: 'reader' }))
  assert.deepEqual(validateAddition(audit, [first], 'reader'), [])
  assert.ok(validateAddition({ ...audit, sensitive: true }, [first], 'reader').length)
  assert.throws(() => validateAddition(first, [], 'someone-else'))
  assert.throws(() => validateAddition(parseRecord('findings/other/finding.md', text()), [first], 'author'))
  for (const extra of [{ sources: ['javascript:alert(1)'] }, { kind: 'Audit' }, { kind: '<b>data</b>' }, { sensitive: 'false' }]) {
    assert.throws(() => parseRecord(path, text(extra)))
  }
  assert.ok(validateAddition({ ...audit, resource: 'Uranium' }, [first], 'reader').length)
  assert.throws(() => parseRecord(follow, text({ kind: 'Observation' })))
  assert.throws(() => parseRecord(follow, text({ kind: 'Audit', sources: undefined })))
  const withdrawal = parseRecord(follow, text({ kind: 'Withdrawal', author: 'reader' }))
  assert.throws(() => validateAddition(withdrawal, [], 'reader'))
  assert.throws(() => validateAddition(withdrawal, [first], 'reader'))
})

test('a shared finding keeps its own title and claim, but a withdrawal supersedes both the claim and figure', () => {
  const record = { ...parseRecord(path, text({ title: 'Wells & "dry" basins' })), published: '2026-02-01', originalCommit: 'abc123', commit: 'abc123' }
  const live = findingPage(record, [])
  assert.match(live, /property="og:title" content="Wells &amp; &quot;dry&quot; basins"/)
  assert.match(live, /property="og:description" content="No out-of-sample improvement over the control\."/)
  assert.match(live, /property="og:url" content="https:\/\/survey28\.org\/archive-comparison"/)
  assert.match(live, /name="twitter:image" content="https:\/\/survey28\.org\/social\/archive-comparison\.jpg"/)
  assert.match(live, /href="https:\/\/survey28\.org\/archive-comparison\.md"/)
  assert.match(live, /href="https:\/\/survey28\.org\/archive-comparison\.json"/)
  assert.match(live, /href="\/contributors\/author"><img[^>]*avatars\.githubusercontent\.com\/author\?s=/)
  assert.match(live, /href="https:\/\/github.com\/survey28-org\/survey28\/tree\/abc123\/findings\/archive-comparison"/)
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
  const finding = { ...metadata, id: 'archive-comparison', published: '2026-02-01', originalCommit: 'abc123', commit: 'abc123', withdrawn: true }
  const audit = { ...finding, parent: finding.id, id: 'new-audit', kind: 'Audit', title: 'Independent check', author: 'Reader' }
  const withdrawal = { ...audit, id: 'withdrawn', kind: 'Withdrawal', title: 'Wrong baseline', author: 'AUTHOR' }
  const secondAudit = { ...audit, id: 'second-check', title: 'Second check' }
  const thirdAudit = { ...audit, id: 'third-check', title: 'Third check' }
  await writeContributors(out, [withdrawal, thirdAudit, secondAudit, audit, finding])
  const directory = page('')
  assert.equal(directory.match(/href="\/contributors\/author"/g)?.length, 1)
  assert.match(directory, /href="\/contributors\/reader"/)
  // A reviewer with three audits ranks above one finding plus one withdrawal.
  assert.ok(directory.indexOf('href="/contributors/reader"') < directory.indexOf('href="/contributors/author"'))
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

test('an unexplained observation can be checked and shared without code, a place or an external link', () => {
  const note = `---
{"title":"Copper in the rinse water","claim":"The second rinse left a blue residue. Its composition is unknown.","author":"reader","resource":"Copper","sensitive":false}
---
## Evidence
The residue appeared only in the second of three trays.

## Method
I compared the trays after drying. Repeat with unused trays as a control.`
  const record = parseRecord(path, note)
  assert.ok(validateAddition(record, [], 'reader').length)
  const entry = { ...record, published: '2026-02-01', originalCommit: 'abc123', commit: 'abc123' }
  const html = findingPage(entry, [])
  const { markdown, json } = findingFormats(entry, [])
  assert.match(html, /Repeat with unused trays/)
  assert.match(html, /href="\/archive-comparison.json"/)
  assert.doesNotMatch(html + markdown, /undefined|reproduce\.py|Copy reproduction prompt|## Sources|>Sources</)
  assert.equal(JSON.parse(json).reproduction, undefined)
  assert.throws(() => parseRecord(path, note.split('## Method')[0]), /Method/)
  assert.throws(() => parseRecord(path, note.replace('## Evidence', '## Notes')), /Evidence/)
})

test('a shared finding keeps its original credit and date while corrected evidence tracks the latest folder revision', async t => {
  const root = mkdtempSync(join(tmpdir(), 'survey28-revisions-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const out = join(root, 'dist')
  const folder = 'findings/archive-comparison'
  const original = text({ pythonVersion: '3.12', coauthors: ['Reader'] })
  const corrected = original.replace('Two measurements.', 'Three measurements.')
  const script = 'print(3)\n'
  mkdirSync(join(root, folder), { recursive: true })
  writeFileSync(join(root, path), corrected)
  writeFileSync(join(root, folder, 'reproduce.py'), script)
  const revision = (day, changes) => [
    'commit refs/heads/main',
    `committer Researcher <research@example.org> ${Date.UTC(2026, 0, day) / 1000} +0000`,
    'data 5', 'Study',
    ...Object.entries(changes).map(([file, value]) => `M 100644 inline ${file}\ndata ${Buffer.byteLength(value)}\n${value}`),
    ''
  ].join('\n')
  execFileSync('git', ['init', '--quiet', '--initial-branch=main'], { cwd: root })
  execFileSync('git', ['fast-import', '--quiet'], { cwd: root, input: [
    revision(1, { [path]: original, [`${folder}/reproduce.py`]: 'print(2)\n' }),
    revision(2, { [path]: corrected }),
    revision(3, { [`${folder}/reproduce.py`]: script })
  ].join('\n') })
  await build(root, out)
  const read = file => readFileSync(join(out, file), 'utf8')
  const finding = JSON.parse(read('archive-comparison.json'))
  assert.deepEqual(finding.coauthors, ['Reader'])
  assert.equal(finding.published, '2026-01-01T00:00:00.000Z')
  assert.equal(finding.updated, '2026-01-03T00:00:00.000Z')
  assert.notEqual(finding.originalCommit, finding.commit)
  assert.ok(finding.github.includes(`/tree/${finding.commit}/`))
  assert.equal(finding.followups.length, 0)
  const page = read('archive-comparison.html')
  assert.match(page, /Three measurements/)
  assert.ok(page.includes(`/commit/${finding.originalCommit}`))
  assert.ok(page.includes(`/commits/main/${folder}`))
  for (const name of ['author', 'reader']) {
    assert.ok(page.includes(`href="/contributors/${name}"`))
    assert.match(read(`contributors/${name}.html`), /href="\/archive-comparison"/)
  }
  assert.match(read('archive-comparison.md'), /@author.*@Reader/)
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
  const dir = 'findings/archive-comparison'
  add(path, { category: 'Recovery', kind: 'Archive inventory', region: undefined, sources: undefined })
  await build(root, out)
  assert.match(page('recovery'), /Archive inventory · Groundwater/)
  assert.doesNotMatch(page('archive-comparison'), /Copy reproduction prompt|Reproduce ↓/)
  assert.match(page('data/recovery'), /National Mine Waste Inventory/)
  writeFileSync(join(root, dir, 'requirements.txt'), 'pillow==12.1.1\n')
  await assert.rejects(build(root, out), /requirements\.txt requires reproduce\.py/)
  rmSync(join(root, dir, 'requirements.txt'))
  // Optional scripts must match their metadata and are never interpreted.
  add(path, { pythonVersion: '3.12' })
  await assert.rejects(build(root, out), /reproduce\.py/)
  const script = 'print("</code></pre><script>alert(1)</script>")\n'
  writeFileSync(join(root, dir, 'reproduce.py'), script)
  writeFileSync(join(root, dir, 'measurements.csv'), 'year,value\n2020,4\n2021,5\n')
  await build(root, out)
  assert.equal(readFileSync(join(out, 'files', dir, 'reproduce.py'), 'utf8'), script)
  assert.match(page('archive-comparison'), /href="\/files\/findings\/archive-comparison\/measurements.csv"/)
  assert.match(page('archive-comparison'), /&lt;script&gt;alert\(1\)&lt;\/script&gt;/)
  assert.match(page('archive-comparison'), /Copy reproduction prompt/)
  assert.doesNotMatch(page('archive-comparison'), /uv run |print\(&quot;/)
  // The photograph is the cover, but the result chart and its distinct caption must also survive.
  add(path, { pythonVersion: '3.12', imageCaption: 'Regional context', figureCaption: 'Annual measurements' })
  writeFileSync(join(root, dir, 'requirements.txt'), 'pillow==12.1.1\n')
  for (const file of ['image.webp', 'figure.webp']) {
    writeFileSync(join(root, dir, file), readFileSync(new URL(`../studio/research/findings/bc-indium/${file}`, import.meta.url)))
  }
  await build(root, out)
  assert.match(page('index'), /src="\/files\/findings\/archive-comparison\/image.webp"/)
  assert.match(page('archive-comparison'), /image\.webp" alt="Regional context"[\s\S]+figure\.webp" alt="Annual measurements"[\s\S]+>Evidence</)
  assert.doesNotMatch(page('archive-comparison'), /href="[^"]+\.webp"|uv run |print\(&quot;/)
  assert.match(page('index'), /Synthetic archive comparison/)
  assert.match(page('other'), /<a class="finding-link" href="\/archive-comparison"/)
  assert.doesNotMatch(page('targets'), /<a class="finding-link" href="\/archive-comparison"/)
  assert.match(page('data/other'), /property="og:url" content="https:\/\/survey28\.org\/data\/other"/)
  assert.doesNotMatch(page('index'), /<details class="share"/)
  assert.doesNotMatch(page('index'), /No findings yet/)
  assert.doesNotMatch(page('archive-comparison'), /og:image|twitter:card/)
  assert.doesNotMatch(page('contributors'), /href="\/contributors\/author"/)
  assert.doesNotMatch(page('index'), /href="\/contributors\/author"/)
  assert.doesNotMatch(page('archive-comparison'), /<script>|<img[^>]+example\.org|example.org\/pixel/)
  add(follow, { kind: 'Withdrawal', title: 'Incorrect control group', claim: 'The comparison used the wrong baseline.' })
  await build(root, out)
  assert.match(page('index'), /Withdrawn/)
  assert.match(page('archive-comparison'), /id="followup-new-audit"/)
  assert.match(page('followups'), /href="\/archive-comparison#followup-new-audit"/)
  assert.match(page('archive-comparison'), /Incorrect control group/)
  assert.match(page('archive-comparison'), /Two measurements/)
  await assert.rejects(build(root, out, true))
})
