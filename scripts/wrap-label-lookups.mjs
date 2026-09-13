/**
 * Wrap *_LABELS[...] lookups with t() so enum/status maps follow the locale.
 */
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'

const SRC = path.resolve('src')
const SKIP_DIRS = new Set(['locales', 'i18n'])

function walkFiles(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (SKIP_DIRS.has(name)) continue
    const full = path.join(dir, name)
    const stat = fs.statSync(full)
    if (stat.isDirectory()) walkFiles(full, acc)
    else if (/\.(ts|tsx)$/.test(name) && !name.endsWith('.d.ts') && !name.includes('.test.')) {
      acc.push(full)
    }
  }
  return acc
}

function isTCall(node) {
  return ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't'
}

function hasAncestor(node, pred) {
  let cur = node.parent
  while (cur) {
    if (pred(cur)) return true
    cur = cur.parent
  }
  return false
}

function isLabelMapAccess(node) {
  if (!ts.isElementAccessExpression(node) && !ts.isPropertyAccessExpression(node)) return false
  const expr = node.expression
  if (!ts.isIdentifier(expr)) return false
  return /(?:^|_)LABELS?$/.test(expr.text) || expr.text === 'EVENT_TYPE_LABELS' || expr.text === 'SNAKE_WORD_AR'
}

function transformSource(filePath, sourceText) {
  const kind = filePath.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, kind)
  const replacements = []
  const hasHookT = /const \{[^}]*\bt\b[^}]*\} = useTranslation/.test(sourceText)
  const hasTImport = /from ['"]@\/i18n\/t['"]/.test(sourceText)

  const visit = (node) => {
    if (hasAncestor(node, (n) => ts.isImportDeclaration(n) || ts.isExportDeclaration(n))) {
      ts.forEachChild(node, visit)
      return
    }
    if (isLabelMapAccess(node) && !hasAncestor(node, isTCall)) {
      const start = node.getStart(sf)
      const end = node.getEnd()
      const snippet = sourceText.slice(start, end)
      const parent = node.parent
      const needsBraces = ts.isJsxAttribute(parent)
      replacements.push({
        start,
        end,
        text: needsBraces ? `{t(${snippet})}` : `t(${snippet})`,
      })
      return
    }
    ts.forEachChild(node, visit)
  }

  visit(sf)
  if (replacements.length === 0) return sourceText

  replacements.sort((a, b) => b.start - a.start)
  let out = sourceText
  for (const r of replacements) {
    out = out.slice(0, r.start) + r.text + out.slice(r.end)
  }

  if (!hasTImport && !hasHookT && replacements.length) {
    let insertAt = 0
    sf.statements.forEach((stmt) => {
      if (ts.isImportDeclaration(stmt)) insertAt = stmt.end
    })
    const importLine =
      insertAt === 0 ? "import { t } from '@/i18n/t'\n" : "\nimport { t } from '@/i18n/t'\n"
    out = out.slice(0, insertAt) + importLine + out.slice(insertAt)
  }

  return out
}

const files = walkFiles(SRC)
let changed = 0
let failed = 0
for (const file of files) {
  const original = fs.readFileSync(file, 'utf8')
  try {
    const next = transformSource(file, original)
    if (next !== original) {
      fs.writeFileSync(file, next)
      changed++
    }
  } catch (err) {
    failed++
    console.error('FAIL', file, err.message)
  }
}
console.log('label-wrap transformed', changed, 'failed', failed, 'of', files.length)
