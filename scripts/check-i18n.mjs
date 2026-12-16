#!/usr/bin/env node
// Lists t('…') keys that have no English translation.
// Usage: node scripts/check-i18n.mjs [folder ...]   (default: src)
// Exits 1 when a key is missing, so it can run before a push or in CI.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'

const en = JSON.parse(readFileSync('src/locales/en/translation.json', 'utf8'))
const ar = JSON.parse(readFileSync('src/locales/ar/translation.json', 'utf8'))
const ARABIC = /[؀-ۿ]/
const T_CALL = /\bt\(\s*(['"])((?:\\.|(?!\1).)*?)\1/g

function* sourceFiles(dir) {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) {
      if (name !== 'locales' && name !== 'node_modules') yield* sourceFiles(path)
    } else if (/\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name)) {
      yield path
    }
  }
}

const missing = new Map()
for (const dir of process.argv.slice(2).length ? process.argv.slice(2) : ['src']) {
  for (const file of sourceFiles(dir)) {
    for (const [, , key] of readFileSync(file, 'utf8').matchAll(T_CALL)) {
      if (!ARABIC.test(key)) continue
      const noEnglish = !en[key] || en[key] === key
      if ((noEnglish || !(key in ar)) && !missing.has(key)) missing.set(key, file)
    }
  }
}

for (const [key, file] of missing) console.log(`${file}: ${key}`)
console.log(missing.size ? `\n${missing.size} key(s) missing a translation.` : 'All keys are translated.')
process.exit(missing.size ? 1 : 0)
