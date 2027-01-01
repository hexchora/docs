#!/usr/bin/env node
import { readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LOCALES = [
  { id: 'zh', dir: join(ROOT, 'reference', 'api') },
  { id: 'en', dir: join(ROOT, 'en', 'reference', 'api') },
]
const HTTP_METHODS = new Set(['get', 'post', 'put', 'patch', 'delete'])

// Compatibility-backend LUN endpoints are not part of the documented API reference.
const IGNORED_SCHEMA_OPERATIONS = new Set([
  'DELETE /agents/{agent_id}/luns',
  'GET /agents/{agent_id}/luns',
  'GET /agents/{agent_id}/luns/ownership',
  'POST /agents/{agent_id}/luns/cd',
  'POST /agents/{agent_id}/luns/disk',
  'POST /agents/{agent_id}/luns/scan',
])

// Public endpoint served by nginx rather than the FastAPI control-plane app.
const DOC_ONLY_OPERATIONS = new Set(['GET /crl/nodes.crl'])

function parseArgs(argv) {
  let schemaPath = ''
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i]
    if (arg === '--schema') {
      schemaPath = argv[++i] || ''
    } else if (arg.startsWith('--schema=')) {
      schemaPath = arg.slice('--schema='.length)
    } else if (arg === '--help' || arg === '-h') {
      console.log('Usage: node scripts/check-api-docs.mjs --schema <path-to-openapi.json>')
      process.exit(0)
    } else {
      console.error(`Unknown argument: ${arg}`)
      process.exit(2)
    }
  }
  if (!schemaPath) {
    console.error('Missing --schema <path-to-openapi.json>')
    process.exit(2)
  }
  return { schemaPath: resolve(schemaPath) }
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function lookupRef(rootSchema, ref) {
  if (!ref.startsWith('#/')) return null
  let node = rootSchema
  for (const part of ref.slice(2).split('/')) {
    node = node?.[part]
  }
  return node
}

function resolveSchema(rootSchema, schema, seenRefs = new Set()) {
  if (!schema || typeof schema !== 'object') return null
  if (!schema.$ref) return schema
  if (seenRefs.has(schema.$ref)) return null
  const target = lookupRef(rootSchema, schema.$ref)
  const nextSeen = new Set(seenRefs)
  nextSeen.add(schema.$ref)
  return resolveSchema(rootSchema, target, nextSeen)
}

function collectSchemaFields(rootSchema, schema, fields, seenRefs = new Set()) {
  const resolved = resolveSchema(rootSchema, schema, seenRefs)
  if (!resolved) return
  for (const key of ['allOf', 'oneOf', 'anyOf']) {
    for (const sub of resolved[key] || []) {
      collectSchemaFields(rootSchema, sub, fields, seenRefs)
    }
  }
  for (const [name, child] of Object.entries(resolved.properties || {})) {
    fields.add(name)
    collectSchemaFields(rootSchema, child, fields, seenRefs)
  }
  if (resolved.items) {
    collectSchemaFields(rootSchema, resolved.items, fields, seenRefs)
  }
  if (resolved.additionalProperties && typeof resolved.additionalProperties === 'object') {
    collectSchemaFields(rootSchema, resolved.additionalProperties, fields, seenRefs)
  }
}

function operationFields(rootSchema, operation) {
  const fields = new Set()
  for (const parameter of operation.parameters || []) {
    if (parameter.in === 'path' || parameter.in === 'query') {
      fields.add(parameter.name)
    }
  }
  for (const content of Object.values(operation.requestBody?.content || {})) {
    collectSchemaFields(rootSchema, content?.schema, fields)
  }
  return [...fields].sort()
}

function hasToken(text, token) {
  return new RegExp(`(?<![A-Za-z0-9_])${escapeRegExp(token)}(?![A-Za-z0-9_])`).test(text)
}

function hasPathReference(text, apiPath) {
  return new RegExp(`${escapeRegExp(apiPath)}(?![A-Za-z0-9_{}/-])`).test(text)
}

function parseIndexPage(text) {
  const rows = new Map()
  const errors = []
  const lines = text.split(/\r?\n/)
  for (let i = 0; i < lines.length; i += 1) {
    const match = /^\|\s*`(GET|POST|PUT|PATCH|DELETE)`\s*\|\s*`([^`]+)`\s*\|(.*)\|\s*$/.exec(lines[i])
    if (!match) continue
    const [, method, apiPath, rest] = match
    const key = `${method} ${apiPath}`
    if (rows.has(key)) {
      errors.push(`duplicate endpoint row ${key} (lines ${rows.get(key).line} and ${i + 1})`)
      continue
    }
    const link = /\]\(\.\/([A-Za-z0-9_/-]+)\.md(?:#[^)]*)?\)/.exec(rest)
    rows.set(key, { method, path: apiPath, page: link?.[1] || '', line: i + 1 })
  }
  return { rows, errors }
}

function main() {
  const { schemaPath } = parseArgs(process.argv.slice(2))
  if (!existsSync(schemaPath)) {
    console.error(`Schema file not found: ${schemaPath}`)
    process.exit(2)
  }
  const rootSchema = JSON.parse(readFileSync(schemaPath, 'utf8'))
  const expected = new Map()

  for (const [apiPath, pathItem] of Object.entries(rootSchema.paths || {})) {
    for (const [method, operation] of Object.entries(pathItem || {})) {
      if (!HTTP_METHODS.has(method)) continue
      const key = `${method.toUpperCase()} ${apiPath}`
      if (IGNORED_SCHEMA_OPERATIONS.has(key)) continue
      expected.set(key, {
        path: apiPath,
        fields: operationFields(rootSchema, operation),
      })
    }
  }
  for (const key of DOC_ONLY_OPERATIONS) {
    const [method, apiPath] = key.split(' ')
    expected.set(key, { path: apiPath, fields: [], method })
  }

  const errors = []
  for (const locale of LOCALES) {
    const indexPath = join(locale.dir, 'index.md')
    const indexText = readFileSync(indexPath, 'utf8')
    const { rows, errors: indexErrors } = parseIndexPage(indexText)
    for (const error of indexErrors) {
      errors.push(`[${locale.id}] ${error}`)
    }

    for (const key of expected.keys()) {
      if (!rows.has(key)) errors.push(`[${locale.id}] index: missing endpoint row ${key}`)
    }
    for (const key of rows.keys()) {
      if (!expected.has(key)) errors.push(`[${locale.id}] index: unexpected endpoint row ${key}`)
    }

    const pageCache = new Map()
    for (const key of expected.keys()) {
      const row = rows.get(key)
      if (!row) continue
      if (!row.page) {
        errors.push(`[${locale.id}] index: row ${key} has no chapter link`)
        continue
      }
      if (!pageCache.has(row.page)) {
        const pagePath = join(locale.dir, `${row.page}.md`)
        pageCache.set(row.page, existsSync(pagePath) ? readFileSync(pagePath, 'utf8') : null)
      }
      const pageText = pageCache.get(row.page)
      if (pageText === null) {
        errors.push(`[${locale.id}] index: row ${key} links to missing page ${row.page}.md`)
        continue
      }
      const operation = expected.get(key)
      if (!hasPathReference(pageText, operation.path)) {
        errors.push(`[${locale.id}] ${row.page}.md: missing path ${key}`)
      }
      const missingFields = operation.fields.filter((field) => !hasToken(pageText, field))
      if (missingFields.length > 0) {
        errors.push(
          `[${locale.id}] ${row.page}.md: ${key} missing request fields: ${missingFields.join(', ')}`,
        )
      }
    }
  }

  if (errors.length > 0) {
    console.error(`API docs check failed with ${errors.length} issue(s):`)
    for (const error of errors) console.error(`- ${error}`)
    process.exit(1)
  }
  console.log(
    `API docs check passed: ${expected.size} endpoints validated against both zh and en reference pages.`,
  )
}

main()
