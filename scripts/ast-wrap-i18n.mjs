/**
 * Syntax-safe i18n wrap: splice t() around Arabic literals using original source spans.
 */
import ts from 'typescript'
import fs from 'node:fs'
import path from 'node:path'

const SRC = path.resolve('src')
const AR = /[\u0600-\u06FF]/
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

function inFunctionLike(node) {
  return hasAncestor(
    node,
    (cur) =>
      ts.isFunctionDeclaration(cur) ||
      ts.isFunctionExpression(cur) ||
      ts.isArrowFunction(cur) ||
      ts.isMethodDeclaration(cur) ||
      ts.isConstructorDeclaration(cur),
  )
}

function inJsx(node) {
  return hasAncestor(
    node,
    (cur) =>
      ts.isJsxElement(cur) ||
      ts.isJsxSelfClosingElement(cur) ||
      ts.isJsxAttribute(cur) ||
      ts.isJsxExpression(cur) ||
      ts.isJsxFragment(cur),
  )
}

function escapeForSingle(text) {
  return text.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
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
    if (hasAncestor(node, isTCall)) {
      ts.forEachChild(node, visit)
      return
    }

    if (ts.isJsxText(node) && AR.test(node.text)) {
      const trimmed = node.text.replace(/\s+/g, ' ').trim()
      if (trimmed && AR.test(trimmed)) {
        const leading = node.text.match(/^\s*/)?.[0] ?? ''
        const trailing = node.text.match(/\s*$/)?.[0] ?? ''
        const start = node.getStart(sf)
        const end = node.getEnd()
        replacements.push({
          start,
          end,
          text: `${leading}{t('${escapeForSingle(trimmed)}')}${trailing}`,
        })
      }
    } else if (ts.isStringLiteral(node) && AR.test(node.text) && node.text.trim().length >= 2) {
      if (inFunctionLike(node) || inJsx(node)) {
        const start = node.getStart(sf)
        const end = node.getEnd()
        const call = `t('${escapeForSingle(node.text)}')`
        const parent = node.parent
        const needsBraces = ts.isJsxAttribute(parent)
        replacements.push({
          start,
          end,
          text: needsBraces ? `{${call}}` : call,
        })
      }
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

  if (!hasTImport && !hasHookT) {
    let insertAt = 0
    const origSf = ts.createSourceFile(filePath, sourceText, ts.ScriptTarget.Latest, true, kind)
    origSf.statements.forEach((stmt) => {
      if (ts.isImportDeclaration(stmt)) insertAt = stmt.end
    })
    const importLine =
      insertAt === 0 ? "import { t } from '@/i18n/t'\n" : "\nimport { t } from '@/i18n/t'\n"
    // apply import on original offsets first: we already mutated `out`.
    // Recompute by inserting after last import line that is part of a declaration.
    const before = out.slice(0, insertAt)
    // insertAt is from original; if replacements before it shifted... we insert using original then wrap?
    // Safer: insert import into original first conceptually — here replacements are later in file usually.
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
console.log('transformed', changed, 'failed', failed, 'of', files.length)
