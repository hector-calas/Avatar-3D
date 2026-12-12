// Migración (una sola vez): envuelve en t('texto en español') los textos de la interfaz de los .jsx. Modelo «gettext»: la clave es el propio
// texto español, así que no hay claves que inventar y lo que no tenga traducción se ve en español (docs/transversal/idiomas.md §2).
// Uso:  node tools/idiomas/extraer.mjs --listar [--detalle] [ruta…]     informe, sin tocar nada
//       node tools/idiomas/extraer.mjs --escribir [ruta…]               reescribe los archivos (después: node tools/idiomas/registro.mjs)
// Solo toca contextos seguros, y lo que no es texto suyo (nombres del usuario…) pasa por t() sin cambiar:
//   · texto suelto en una etiqueta JSX (sin {expresiones} ni <b>/<a>… al lado, que parten la frase)
//   · atributos title, aria-label, placeholder, alt, label, hint, tip, text, desc con un literal
//   · literales de condicionales (a ? 'x' : 'y') en esos sitios
//   · {algo.label}, {algo.desc}, {algo.title}, {algo.hint}… (datos de catálogo que se muestran) → {t(algo.label)}
// Lo demás (frases partidas, plantillas) se lista «a mano».
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, dirname, sep } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parse } = require('@babel/parser')

const RAIZ = join(import.meta.dirname, '..', '..')
const SRC = join(RAIZ, 'src')
const args = process.argv.slice(2)
const escribir = args.includes('--escribir'), detalle = args.includes('--detalle')
const rutas = args.filter((a) => !a.startsWith('--'))
const SALTAR_DIR = ['locales', 'home']                 // home/ tiene su propio sistema (se migra aparte)
const ATTRS = new Set(['title', 'aria-label', 'placeholder', 'alt', 'label', 'hint', 'tip', 'text', 'desc', 'caption', 'tooltip', 'emptyText'])
const IDENTS = new Set(['label', 'title', 'name', 'desc', 'hint', 'tip', 'msg', 'message', 'err', 'note', 'group', 'g', 'gl'])   // t() deja pasar lo que no es texto   // {label} suelto en una etiqueta: casi siempre un dato de catálogo
const PROPS = new Set(['label', 'desc', 'description', 'hint', 'title', 'note', 'tip', 'caption', 'group'])
const tieneLetras = (s) => /[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{2,}/.test(s)
const esTexto = (s) => tieneLetras(s) && /\s|^[A-ZÁÉÍÓÚÑ]/.test(s.trim()) && !/^[a-z][a-zA-Z0-9_.:/#-]*$/.test(s.trim())   // no ids ni clases
const q = (s) => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'"

function archivos(dir) {
  const out = []
  for (const n of readdirSync(dir)) {
    const p = join(dir, n), st = statSync(p)
    if (st.isDirectory()) { if (!SALTAR_DIR.includes(n)) out.push(...archivos(p)) }
    else if (/\.jsx$/.test(n)) out.push(p)
  }
  return out
}
const informe = { jsxText: 0, attr: 0, prop: 0, cond: 0, mano: [] }
const cambios = new Map()
for (const f of (rutas.length ? rutas.map((r) => join(RAIZ, r)) : archivos(SRC))) {
  const src = readFileSync(f, 'utf8')
  let ast
  try { ast = parse(src, { sourceType: 'module', plugins: ['jsx'] }) } catch (e) { console.log('NO SE PUDO LEER', f, e.message); continue }
  const edits = [], rel = relative(RAIZ, f).split(sep).join('/')
  const lin = (n) => n.loc.start.line
  const tcall = (txt) => `t(${q(txt)})`
  const nombreDe = (e, i, usados) => {
    let n = e.type === 'Identifier' ? e.name : (e.type === 'MemberExpression' && !e.computed && e.property.type === 'Identifier') ? e.property.name : `v${i + 1}`
    if (n === 'length') n = 'n'
    n = n.replace(/[^A-Za-z0-9_]/g, '') || `v${i + 1}`
    while (usados.includes(n)) n += '_'
    usados.push(n); return n
  }
  // `Hola ${x}` → t('Hola {x}', { x })   (null si no hay letras)
  const plantilla = (tpl) => {
    const texto = tpl.quasis.map((x) => x.value.cooked)
    if (!tieneLetras(texto.join(''))) return null
    const usados = [], nombres = tpl.expressions.map((e, i) => nombreDe(e, i, usados))
    let msg = texto[0]; tpl.expressions.forEach((e, i) => { msg += `{${nombres[i]}}` + texto[i + 1] })
    const vars = tpl.expressions.map((e, i) => (nombres[i] === src.slice(e.start, e.end) ? nombres[i] : `${nombres[i]}: ${src.slice(e.start, e.end)}`)).join(', ')
    return { msg, vars }
  }
  const literal = (n) => (n.type === 'StringLiteral' ? n.value : (n.type === 'TemplateLiteral' && n.expressions.length === 0 ? n.quasis[0].value.cooked : null))
  const visita = (n, padre, hacer) => {
    if (!n || typeof n.type !== 'string') return
    hacer(n, padre)
    for (const k of Object.keys(n)) {
      if (k === 'loc' || k.endsWith('Comments')) continue
      const v = n[k]
      if (Array.isArray(v)) v.forEach((x) => x && typeof x.type === 'string' && visita(x, n, hacer))
      else if (v && typeof v.type === 'string') visita(v, n, hacer)
    }
  }
  const cond = (nodo) => {   // convierte las ramas literales de un condicional; devuelve el texto nuevo o null
    let ok = false
    const re = (x) => {
      if (x.type === 'ConditionalExpression') return `${src.slice(x.test.start, x.test.end)} ? ${re(x.consequent)} : ${re(x.alternate)}`
      const l = literal(x)
      if (l !== null && esTexto(l)) { ok = true; informe.cond++; return tcall(l) }
      if (miembro(x)) { ok = true; informe.cond++; return `t(${src.slice(x.start, x.end)})` }
      return src.slice(x.start, x.end)
    }
    const nuevo = re(nodo)
    return ok ? nuevo : null
  }
  const MENSAJES = /^(set(Msg|Message|Err|Error|Notice|Info|Note|Warn|Hint)|alert|confirm)$/
  const llamada = (n) => {   // setMsg('…') / window.confirm(`…`)
    const c = n.callee, nombre = c.type === 'Identifier' ? c.name : (c.type === 'MemberExpression' && c.property.type === 'Identifier' ? c.property.name : '')
    if (!MENSAJES.test(nombre) || !n.arguments.length) return
    const a = n.arguments[0], l = literal(a)
    if (l !== null && esTexto(l)) { informe.attr++; edits.push({ ini: a.start, fin: a.end, nuevo: tcall(l), linea: lin(a), txt: l }) }
    else if (a.type === 'TemplateLiteral' && a.expressions.length) {
      const pl = plantilla(a); if (pl) { informe.attr++; edits.push({ ini: a.start, fin: a.end, nuevo: `t(${q(pl.msg)}, { ${pl.vars} })`, linea: lin(a), txt: pl.msg }) }
    } else if (a.type === 'ConditionalExpression') { const nu = cond(a); if (nu) edits.push({ ini: a.start, fin: a.end, nuevo: nu, linea: lin(a), txt: '(condicional)' }) }
  }
  const raiz = (e) => { while (e && (e.type === 'MemberExpression' || e.type === 'OptionalMemberExpression')) e = e.object; return e }
  const miembro = (e) => (e.type === 'MemberExpression' || e.type === 'OptionalMemberExpression') && (
    (!e.computed && e.property.type === 'Identifier' && PROPS.has(e.property.name)) ||          // algo.label
    (raiz(e)?.type === 'Identifier' && /^[A-Z][A-Z0-9_]{2,}$/.test(raiz(e).name)))               // MENSAJES[clave], VIEW_LABEL[vista]: constantes de módulo
  visita(ast.program, null, (n, padre) => {
    if (n.type === 'CallExpression') llamada(n)
    if (n.type === 'JSXElement' || n.type === 'JSXFragment') {
      const hijos = n.children
      const hayExpr = hijos.some((h) => h.type === 'JSXExpressionContainer' && h.expression.type !== 'JSXEmptyExpression')
      const enLinea = hijos.some((h) => h.type === 'JSXElement' && /^(a|b|strong|em|i|code|kbd|span|small|u|mark)$/.test(h.openingElement.name.name || ''))
      for (const c of hijos.filter((c) => c.type === 'JSXText' && tieneLetras(c.value))) {
        const texto = c.value.replace(/\s+/g, ' ').trim()
        if (!hayExpr && !enLinea) {
          const lead = c.value.match(/^\s*/)[0], trail = c.value.match(/\s*$/)[0]
          informe.jsxText++
          edits.push({ ini: c.start, fin: c.end, nuevo: `${lead}{${tcall(texto)}}${trail}`, linea: lin(c), txt: texto })
        } else informe.mano.push(`${rel}:${lin(c)} frase partida: «${texto.slice(0, 80)}»`)
      }
    }
    if (n.type === 'JSXAttribute' && n.name.type === 'JSXIdentifier') {
      const nombre = n.name.name
      if (!ATTRS.has(nombre) || !n.value) return
      if (n.value.type === 'StringLiteral') {
        if (esTexto(n.value.value)) { informe.attr++; edits.push({ ini: n.value.start, fin: n.value.end, nuevo: `{${tcall(n.value.value)}}`, linea: lin(n), txt: n.value.value }) }
      } else if (n.value.type === 'JSXExpressionContainer') {
        const e = n.value.expression, l = literal(e)
        if (l !== null && esTexto(l)) { informe.attr++; edits.push({ ini: e.start, fin: e.end, nuevo: tcall(l), linea: lin(n), txt: l }) }
        else if (e.type === 'ConditionalExpression') { const nu = cond(e); if (nu) edits.push({ ini: e.start, fin: e.end, nuevo: nu, linea: lin(n), txt: '(condicional)' }) }
        else if (miembro(e)) { informe.prop++; edits.push({ ini: e.start, fin: e.end, nuevo: `t(${src.slice(e.start, e.end)})`, linea: lin(n), txt: '→ ' + src.slice(e.start, e.end) }) }
        else if (e.type === 'TemplateLiteral' && e.expressions.length) { const pl = plantilla(e); if (pl) { informe.attr++; edits.push({ ini: e.start, fin: e.end, nuevo: `t(${q(pl.msg)}, { ${pl.vars} })`, linea: lin(n), txt: pl.msg }) } }
      }
    }
    if (n.type === 'JSXExpressionContainer' && padre && (padre.type === 'JSXElement' || padre.type === 'JSXFragment')) {
      const e = n.expression, l = literal(e)
      if (l !== null && esTexto(l)) { informe.jsxText++; edits.push({ ini: e.start, fin: e.end, nuevo: tcall(l), linea: lin(n), txt: l }) }
      else if (e.type === 'ConditionalExpression') { const nu = cond(e); if (nu) edits.push({ ini: e.start, fin: e.end, nuevo: nu, linea: lin(n), txt: '(condicional)' }) }
      else if (e.type === 'LogicalExpression' && (e.operator === '??' || e.operator === '||') && miembro(e.left)) { informe.prop++; edits.push({ ini: e.left.start, fin: e.left.end, nuevo: `t(${src.slice(e.left.start, e.left.end)})`, linea: lin(n), txt: '→ ' + src.slice(e.left.start, e.left.end) }) }
      else if (miembro(e) || (e.type === 'Identifier' && IDENTS.has(e.name))) { informe.prop++; edits.push({ ini: e.start, fin: e.end, nuevo: `t(${src.slice(e.start, e.end)})`, linea: lin(n), txt: '→ ' + src.slice(e.start, e.end) }) }
      else if (e.type === 'TemplateLiteral' && e.expressions.length) { const pl = plantilla(e); if (pl) { informe.jsxText++; edits.push({ ini: e.start, fin: e.end, nuevo: `t(${q(pl.msg)}, { ${pl.vars} })`, linea: lin(n), txt: pl.msg }) } }
    }
  })
  edits.sort((a, b) => a.ini - b.ini || b.fin - a.fin)
  const lim = []; let ult = -1
  for (const e of edits) { if (e.ini >= ult) { lim.push(e); ult = e.fin } }
  if (lim.length) cambios.set(f, lim)
}
let total = 0
for (const [f, ed] of cambios) {
  total += ed.length
  console.log(`${relative(RAIZ, f).split(sep).join('/')}: ${ed.length}`)
  if (detalle) for (const e of ed) console.log(`   ${e.linea}: ${e.txt}`)
  if (!escribir) continue
  let s = readFileSync(f, 'utf8')
  const nl = s.includes('\r\n') ? '\r\n' : '\n'
  for (const e of [...ed].reverse()) s = s.slice(0, e.ini) + e.nuevo + s.slice(e.fin)
  if (!/import\s*\{[^}]*\bt\b[^}]*\}\s*from\s*['"][^'"]*i18n\.js['"]/.test(s)) {
    let r = relative(dirname(f), join(SRC, 'i18n.js')).split(sep).join('/'); if (!r.startsWith('.')) r = './' + r
    const imp = /^import[\s\S]*?from\s*['"][^'"]+['"]\s*;?[ \t]*$/gm; let fin = 0, m
    while ((m = imp.exec(s))) fin = m.index + m[0].length
    s = s.slice(0, fin) + `${nl}import { t } from '${r}'` + s.slice(fin)
  }
  writeFileSync(f, s)
}
console.log(`\n${total} cambios (${informe.jsxText} textos, ${informe.attr} atributos, ${informe.prop} datos de catálogo, ${informe.cond} ramas de condicionales); ${informe.mano.length} a mano`)
if (informe.mano.length) console.log('A MANO:\n' + informe.mano.join('\n'))
