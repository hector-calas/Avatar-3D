// Comprueba que cada llamada t(...) / tn(...) del código resuelve a la importación de i18n.js y no a una variable local con el mismo nombre
// (el build de Vite no lo detecta). Uso: node tools/idiomas/ambito.mjs   → imprime los choques y sale con 1 si hay alguno.
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
const { parse } = require('@babel/parser'); const traverse = require('@babel/traverse').default
const SRC = join(import.meta.dirname, '..', '..', 'src')
const lista = (d) => readdirSync(d).flatMap((n) => { const p = join(d, n), s = statSync(p); return s.isDirectory() ? (n === 'locales' || n === 'home' ? [] : lista(p)) : /\.jsx?$/.test(n) ? [p] : [] })
let malos = 0
for (const f of lista(SRC)) {
  let ast; try { ast = parse(readFileSync(f, 'utf8'), { sourceType: 'module', plugins: ['jsx'] }) } catch { continue }
  traverse(ast, { CallExpression(p) {
    const c = p.node.callee
    if (c.type !== 'Identifier' || (c.name !== 't' && c.name !== 'tn')) return
    const b = p.scope.getBinding(c.name)
    const ok = b && b.kind === 'module' && /i18n\.js$/.test(b.path.parent.source?.value || '')
    if (!ok && !(f.endsWith('i18n.js'))) { malos++; console.log(`${relative(SRC, f).split(sep).join('/')}:${p.node.loc.start.line}  ${c.name}(…) ${b ? 'es una variable local' : 'no está importada'}`) }
  } })
}
console.log(malos ? `${malos} problema(s)` : 'ámbitos correctos'); process.exit(malos ? 1 : 0)
