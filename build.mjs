import { rmSync } from 'node:fs'
import { build } from './site.mjs'

rmSync('dist', {recursive: true, force: true})
await build('../survey28', 'dist', process.argv.includes('--production'))
