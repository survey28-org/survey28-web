import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { parseRecord, validateAddition } from '../../survey28/lib/records.mjs'
import { build } from '../site.mjs'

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

test('build an empty index, add a local draft, then publish its withdrawal without deleting evidence', t => {
  const root = mkdtempSync(join(tmpdir(), 'survey28-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const out = join(root, 'dist')
  const page = name => readFileSync(join(out, name + '.html'), 'utf8')
  const add = (file, fields) => {
    mkdirSync(join(root, file, '..'), { recursive: true })
    writeFileSync(join(root, file), text(fields))
  }
  build(root, out)
  assert.match(page('index'), /No findings yet/)
  add(path, {})
  build(root, out)
  assert.match(page('index'), /Synthetic archive comparison/)
  assert.doesNotMatch(page('index'), /No findings yet/)
  const article = page('archive-comparison').match(/<article>[\s\S]*?<\/article>/)[0]
  assert.doesNotMatch(article, /<script|<img|example.org\/pixel/)
  add(follow, { kind: 'Withdrawal', title: 'Incorrect control group', claim: 'The comparison used the wrong baseline.' })
  build(root, out)
  assert.match(page('index'), /Withdrawn/)
  assert.match(page('archive-comparison'), /id="followup-new-audit"/)
  assert.match(page('archive-comparison'), /Incorrect control group/)
  assert.match(page('archive-comparison'), /Two measurements/)
  assert.throws(() => build(root, out, true))
})
