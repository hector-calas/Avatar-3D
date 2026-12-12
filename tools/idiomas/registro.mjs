// Regenera src/locales/es.json: el registro de todos los textos traducibles (clave = texto en español).
// Sale de dos sitios: 1) las llamadas t('…') y tn('…', '…', n) del código; 2) los textos de los catálogos de datos (tipos de ojos, peinados,
// pisos, fondos, objetos…), que se muestran con t(catálogo.label) y viven como datos en español.
// Uso:  node tools/idiomas/registro.mjs            (reescribe es.json)    ·    --listar  (solo cuenta)
import { readFileSync, writeFileSync, readdirSync, statSync, existsSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parse } = require('@babel/parser')
const RAIZ = join(import.meta.dirname, '..', '..'), SRC = join(RAIZ, 'src'), ES = join(SRC, 'locales', 'es.json')
const listar = process.argv.includes('--listar')

// Módulos de datos cuyos textos se muestran en la interfaz (se recorren enteros).
const CATALOGOS = ['parts.js', 'hair.js', 'floors.js', 'backgrounds.js', 'lights.js', 'clothes.js', 'stances.js', 'emotions.js', 'reactions.js', 'gestures.js',
  'headShapes.js', 'objects.js', 'scriptArgs.js', 'cameras.js', 'objectTypes/animals.js', 'objectTypes/curved.js', 'objectTypes/devices.js', 'objectTypes/floating.js',
  'objectTypes/furniture.js', 'objectTypes/nature.js', 'objectTypes/structures.js', 'objectTypes/vehicles.js']
const SKIP_CLAVES = new Set(['id', 'type', 'cat', 'shape', 'kind', 'mode', 'key', 'default', 'def', 'source', 'icon', 'font'])
const tieneLetras = (s) => /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/.test(s)
const RUIDO = [/^\d+:\d{2} — /, /^[A-Z][a-z]+[A-Z][A-Za-z]*$/, /^\d+px/, /^\d+(\.\d+)?\s*[a-z%]+$/]   // horas de la kata, ArrowLeft, medidas CSS…
const esTexto = (s) => !RUIDO.some((r) => r.test(s.trim())) && s.length >= 2 && s.length < 400 && tieneLetras(s) && /\s|^[A-ZÁÉÍÓÚÑ]/.test(s.trim()) && !/^[a-z][a-zA-Z0-9_.:/#-]*$/.test(s.trim()) && !/^#[0-9a-f]{3,8}$/i.test(s) && !/^(https?:|\/|\.)/.test(s)

const es = {}
const origen = {}
const anota = (k, v, donde) => { if (es[k] === undefined || typeof v === 'object') es[k] = v; (origen[k] ||= new Set()).add(donde) }

// 1) llamadas t('…') / tn('…','…', n)
function archivos(dir) {
  const out = []
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), st = statSync(p)
    if (st.isDirectory()) { if (n !== 'locales' && n !== 'home') out.push(...archivos(p)) }
    else if (/\.jsx?$/.test(n) && n !== 'i18n.js') out.push(p)
  }
  return out
}
const lit = (n) => (n?.type === 'StringLiteral' ? n.value : (n?.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : null))
for (const f of archivos(SRC)) {
  let ast; try { ast = parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }) } catch { continue }
  const rel = relative(SRC, f).split(sep).join('/')
  const visita = (n) => {
    if (!n || typeof n.type !== 'string') return
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier') {
      if (n.callee.name === 't' || n.callee.name === 'N_') { const l = lit(n.arguments[0]); if (l !== null && tieneLetras(l)) anota(l, l, rel) }
      if (n.callee.name === 'tn') { const a = lit(n.arguments[0]), b = lit(n.arguments[1]); if (a !== null && b !== null) anota(a, { one: a, other: b }, rel) }
    }
    for (const k of Object.keys(n)) { if (k === 'loc' || k.endsWith('Comments')) continue; const v = n[k]; if (Array.isArray(v)) v.forEach(visita); else if (v && typeof v.type === 'string') visita(v) }
  }
  visita(ast.program)
}
// 1b) constantes de módulo (MAYÚSCULAS) con textos: se muestran con t(CONSTANTE[clave]) y no tienen llamada t('…') en su definición
for (const f of archivos(SRC)) {
  let ast; try { ast = parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }) } catch { continue }
  const rel = relative(SRC, f).split(sep).join('/')
  const hoja = (n) => {
    if (!n || typeof n.type !== 'string') return
    if (n.type === 'ObjectProperty' && !n.computed && ((n.key.type === 'Identifier' && SKIP_CLAVES.has(n.key.name)) || n.key.value === 'type')) return
    if (n.type === 'StringLiteral' && esTexto(n.value)) anota(n.value, n.value, rel)
    else if (n.type === 'TemplateLiteral' && !n.expressions.length && esTexto(n.quasis[0].value.cooked)) anota(n.quasis[0].value.cooked, n.quasis[0].value.cooked, rel)
    else if (n.type === 'CallExpression' || n.type === 'ArrowFunctionExpression' || n.type === 'FunctionExpression') return   // t('…') ya contado; lo calculado no
    for (const k of Object.keys(n)) { if (k === 'loc' || k.endsWith('Comments')) continue; const v = n[k]; if (Array.isArray(v)) v.forEach(hoja); else if (v && typeof v.type === 'string') hoja(v) }
  }
  for (const nodo of ast.program.body) {
    const d = nodo.type === 'ExportNamedDeclaration' ? nodo.declaration : nodo
    if (d?.type !== 'VariableDeclaration') continue
    for (const v of d.declarations) if (v.id.type === 'Identifier' && /^[A-Z][A-Z0-9_]{2,}$/.test(v.id.name) && v.init && ['ObjectExpression', 'ArrayExpression'].includes(v.init.type)) hoja(v.init)
  }
}
const deCodigo = Object.keys(es).length

// 2) catálogos de datos
const visto = new WeakSet()
function recorre(o, donde, prof = 0) {
  if (!o || typeof o !== 'object' || visto.has(o) || prof > 14) return
  visto.add(o)
  for (const [k, v] of Object.entries(o)) {
    if (SKIP_CLAVES.has(k)) continue
    if (typeof v === 'string') { if (esTexto(v)) anota(v, v, donde) }
    else if (v && typeof v === 'object') recorre(v, donde, prof + 1)
  }
}
for (const m of CATALOGOS) {
  try { const mod = await import(pathToFileURL(join(SRC, m)).href); for (const v of Object.values(mod)) recorre(v, m) }
  catch (e) { console.log('NO SE PUDO IMPORTAR', m, e.message.slice(0, 90)) }
}
console.log(`${Object.keys(es).length} textos (${deCodigo} del código, ${Object.keys(es).length - deCodigo} más de los catálogos)`)
if (listar) process.exit(0)
const prev = existsSync(ES) ? JSON.parse(readFileSync(ES, 'utf8')) : {}
const out = { _meta: prev._meta ?? { code: 'es', name: 'Español', short: 'ES', dir: 'ltr', status: 'ready', translator: '' } }
for (const k of Object.keys(es).sort((a, b) => a.localeCompare(b, 'es'))) out[k] = es[k]
writeFileSync(ES, JSON.stringify(out, null, 2) + '\n')
console.log('escrito', relative(RAIZ, ES))
