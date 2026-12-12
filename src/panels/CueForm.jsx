import { useState } from 'react'
import { ACTION_META, argValue } from '../scriptArgs.js'

import { t } from '../i18n.js'
/** Campo JSON: se escribe con libertad y se valida al salir del campo. */
function JsonField({ value, onCommit }) {
  const [draft, setDraft] = useState(null)
  const [err, setErr] = useState('')
  const text = draft ?? JSON.stringify(value, null, 1)
  const commit = () => {
    if (draft === null) return
    try { onCommit(JSON.parse(draft)); setErr(''); setDraft(null) } catch { setErr(t('JSON no válido: se conserva el valor anterior')) }
  }
  return (
    <>
      <textarea value={text} rows={5} spellCheck={false} style={{ width: '100%', fontSize: 11 }}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit} />
      {err && <span className="err">{t(err)}</span>}
    </>
  )
}

/**
 * Formulario de los argumentos de un evento, generado desde ACTION_META (scriptArgs.js).
 * `cue` es el evento; `ctx` ({ shots, emotions }) da las listas que dependen de la escena;
 * `onChange(nuevo)` recibe el evento completo con el cambio. Un argumento que no se ha tocado no se
 * guarda: el evento usa su valor por defecto.
 */
export default function CueForm({ cue, ctx, onChange }) {
  const meta = ACTION_META[cue.do]
  if (!meta) return null
  const set = (k, v) => onChange({ ...cue, [k]: v })
  const unset = (k) => { const { [k]: _quitado, ...rest } = cue; onChange(rest) }

  return (
    <>
      {Object.entries(meta.args).map(([k, d]) => {
        const v = argValue(cue, k, d)
        if (d.type === 'select') {
          const opts = typeof d.options === 'function' ? d.options(ctx) : d.options
          return (
            <label key={k} className="row" style={{ alignItems: 'center' }}>
              <span>{t(d.label)}</span>
              <select value={d.blank !== undefined && !(k in cue) ? '' : String(v)} style={{ minWidth: 0, flex: 1 }}
                onChange={(e) => {
                  if (e.target.value === '') return unset(k)
                  const o = opts.find(([val]) => String(val) === e.target.value)
                  set(k, o ? o[0] : e.target.value)
                }}>
                {d.blank !== undefined && <option value="">{d.blank}</option>}
                {d.blank === undefined && !opts.some(([val]) => String(val) === String(v)) && <option value={String(v)}>{String(v) || '—'}</option>}
                {opts.map(([val, label]) => <option key={val} value={String(val)}>{t(label)}</option>)}
              </select>
            </label>
          )
        }
        if (d.type === 'range') {
          const dig = d.step < 1 ? 2 : 0
          return (
            <label key={k} className="row">
              <span>{t(d.label)}</span>
              <input type="range" min={d.min} max={d.max} step={d.step} value={v} onChange={(e) => set(k, +e.target.value)} />
              <output>{(+v).toFixed(dig)}</output>
            </label>
          )
        }
        if (d.type === 'bool') {
          return (
            <label key={k} className="check">
              <input type="checkbox" checked={!!v} onChange={(e) => set(k, e.target.checked)} />
              {t(d.label)}
            </label>
          )
        }
        if (d.type === 'tags') {
          const groups = {}
          d.options.forEach(([id, label, group]) => (groups[group] ||= []).push([id, label]))
          return (
            <div key={k}>
              <div className="fine-title">{t(d.label)} ({v.length})</div>
              {Object.entries(groups).map(([g, items]) => (
                <div key={g} style={{ marginBottom: 4 }}>
                  <div style={{ fontSize: 10, opacity: 0.6 }}>{t(g)}</div>
                  <div className="chips">
                    {items.map(([id, label]) => (
                      <button key={id} className={'chip' + (v.includes(id) ? ' on' : '')}
                        onClick={() => set(k, v.includes(id) ? v.filter((x) => x !== id) : [...v, id])}>{t(label)}</button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )
        }
        if (d.type === 'vec3') {
          return (
            <div key={k}>
              <div className="fine-title">{t(d.label)}</div>
              <div style={{ display: 'flex', gap: 4 }}>
                {['X', 'Y', 'Z'].map((ax, i) => (
                  <label key={ax} style={{ flex: 1, fontSize: 11 }}>{ax}
                    <input type="number" step={0.5} value={v[i]} style={{ width: '100%' }}
                      onChange={(e) => { const n = [...v]; n[i] = Number.isFinite(+e.target.value) ? +e.target.value : 0; set(k, n) }} />
                  </label>
                ))}
              </div>
            </div>
          )
        }
        if (d.type === 'gradient') {
          const g = k in cue ? cue[k] : null
          return (
            <div key={k}>
              <label className="check">
                <input type="checkbox" checked={!!g} onChange={(e) => (e.target.checked ? set(k, { colorA: '#5a35e0', colorB: '#06061a', scale: 0.85 }) : unset(k))} />
                {t(d.label)}
              </label>
              {g && (
                <>
                  <label className="row"><span>{t('Color del centro')}</span><input type="color" value={g.colorA ?? '#5a35e0'} onChange={(e) => set(k, { ...g, colorA: e.target.value })} /><output>{g.colorA}</output></label>
                  <label className="row"><span>{t('Color del borde')}</span><input type="color" value={g.colorB ?? '#06061a'} onChange={(e) => set(k, { ...g, colorB: e.target.value })} /><output>{g.colorB}</output></label>
                  <label className="row"><span>{t('Tamaño')}</span><input type="range" min={0.2} max={2} step={0.05} value={g.scale ?? 0.85} onChange={(e) => set(k, { ...g, scale: +e.target.value })} /><output>{(g.scale ?? 0.85).toFixed(2)}</output></label>
                </>
              )}
            </div>
          )
        }
        if (d.type === 'json') {
          return (
            <div key={k}>
              <div className="fine-title">{t(d.label)}</div>
              <JsonField value={v} onCommit={(val) => set(k, val)} />
            </div>
          )
        }
        return null
      })}
      {!Object.keys(meta.args).length && <div className="fine-title">{t('Esta acción no tiene ajustes.')}</div>}
    </>
  )
}
