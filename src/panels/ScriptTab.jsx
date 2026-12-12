import { useState } from 'react'
import Section from '../ui/Section.jsx'
import CueForm from './CueForm.jsx'
import { ACTIONS, sanitizeScript, sanitizeCue, serializeScript, scriptDuration, emptyScript } from '../script.js'
import { ACTION_META, ACTION_GROUPS, cueSummary } from '../scriptArgs.js'
import { toStage } from '../cameras.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

import { t, N_ } from '../i18n.js'
const PAGE = 30
const ICON = { padding: '1px 6px', minWidth: 0 }
const round = (v, d = 3) => Math.round(v * 10 ** d) / 10 ** d

/**
 * Pestaña «Guion» (spec: docs/derecha/produccion/guion.md): reproducir, EDITAR y guardar el guion, una lista de
 * eventos con tiempo. `script` es el guion (script.js); `player` es useScriptPlayer; `onPlay(desdeMs)`
 * lo lanza; `onTest(evento)` ejecuta un evento suelto ahora; `ctx` ({ shots, emotions }) y `face`
 * ({ id, intensity }) dan los datos de la escena; `rigRef` es la cámara del lienzo.
 */
export default function ScriptTab({ script, setScript, player, onPlay, onTest, ctx, face, rigRef }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [sel, setSel] = useState(null)          // el evento seleccionado (el mismo objeto que está en script.cues)
  const [group, setGroup] = useState('all')
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState('avatar.random')
  const [fromBeat, setFromBeat] = useState(0)
  const [rep, setRep] = useState({ from: 0, to: 8, every: 1 })
  const dur = scriptDuration(script)
  const bpm = script.bpm
  const beatMs = 60000 / bpm
  const beatOf = (c) => (typeof c.b === 'number' ? c.b : c.ms / beatMs)

  // ── Edición de los eventos ───────────────────────────────────────────────────
  /** Pone la lista de eventos (ya ordenada) y deja seleccionado `pick`, llevando la página hasta él. */
  const commit = (cues, pick = sel) => {
    const sorted = [...cues].sort((a, b) => a.ms - b.ms)
    setScript({ ...script, cues: sorted }); setSel(pick)
    const shown = sorted.filter((c) => group === 'all' || c.do.startsWith(group + '.'))
    const i = shown.indexOf(pick); if (i >= 0) setPage(Math.floor(i / PAGE))
  }
  const make = (obj, beat) => {
    const { ms: _ms, t: _t, ...rest } = obj
    return sanitizeCue({ ...rest, b: round(Math.max(0, beat), 4) }, bpm)
  }
  /** Sustituye el evento `old` por `obj` (con su tiempo en pulsos si se da). */
  const replace = (old, obj, beat = beatOf(old)) => {
    const next = make(obj, beat)
    if (next) commit(script.cues.map((c) => (c === old ? next : c)), next)
  }
  const add = () => {
    const beat = sel ? beatOf(sel) : script.cues.length ? beatOf(script.cues[script.cues.length - 1]) : 0
    const c = make({ do: adding }, beat)
    if (c) commit([...script.cues, c], c)
  }
  const duplicate = () => { const c = make(sel, beatOf(sel) + 1); if (c) commit([...script.cues, c], c) }
  const remove = () => {
    const i = script.cues.indexOf(sel)
    const rest = script.cues.filter((c) => c !== sel)
    commit(rest, rest[Math.min(i, rest.length - 1)] ?? null)
  }
  const repeat = () => {
    const { from, to, every } = rep
    if (!(every > 0) || to < from) { setMessage(t('Revisa el rango de la repetición')); return }
    const made = []
    for (let b = from; b <= to + 1e-9 && made.length < 600; b += every) if (Math.abs(b - beatOf(sel)) > 1e-6) made.push(make(sel, b))
    commit([...script.cues, ...made.filter(Boolean)], sel); setMessage(t('{n} eventos añadidos', { n: made.length }))
  }
  const setBpm = (v) => {
    const n = Math.min(300, Math.max(30, +v || 120))
    setScript({ ...script, bpm: n, cues: script.cues.map((c) => (typeof c.b === 'number' ? { ...c, ms: Math.round((c.b * 60000) / n) } : c)) })
  }

  // ── Capturar lo que se ve ───────────────────────────────────────────────────
  const useCamera = () => {
    const v = rigRef.current?.get()
    if (!v || !sel) return
    const c = toStage(v.target)
    replace(sel, { ...sel, center: c.map((x) => round(x, 1)), radius: round(Math.hypot(v.pos[0] - v.target[0], v.pos[2] - v.target[2]), 1), height: round(v.pos[1], 1), fov: round(v.fov, 1) })
  }
  const useFace = () => { if (sel && face.id) replace(sel, { ...sel, emotion: face.id, intensity: round(face.intensity, 2) }) }

  // ── Archivo ──────────────────────────────────────────────────────────────────
  const save = () => {
    if (!script.cues.length) { setMessage(t('El guion está vacío')); return }
    downloadJson((name.trim() || 'guion') + '.json', serializeScript(script)); setMessage('')
  }
  const load = (e) => readJsonFile(e, (obj) => {
    if (!obj || obj.type !== 'script') throw new Error('formato')
    player.stop(); setScript(sanitizeScript(obj)); setSel(null); setPage(0); setMessage(t('Guion cargado'))
  }, () => setMessage(t('Archivo de guion no válido')))

  const shown = script.cues.filter((c) => group === 'all' || c.do.startsWith(group + '.'))
  const pages = Math.max(1, Math.ceil(shown.length / PAGE))
  const p = Math.min(page, pages - 1)

  return (
    <>
      <Section title={t('Guion')}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>
          {script.cues.length === 0 ? t('Sin eventos. Añádelos en «Eventos» o carga un guion.') : t('{n} eventos · {s} s · {p} pulsos', { n: script.cues.length, s: (dur / 1000).toFixed(1), p: Math.round(dur / beatMs) })}
        </div>
        <div className="chips">
          <button className={'chip' + (player.playing ? ' on' : '')} disabled={!script.cues.length}
            onClick={() => (player.playing ? player.stop() : onPlay(Math.round(fromBeat * beatMs)))}>
            {player.playing ? t('⏸ Parar guion') : t('▶ Reproducir guion')}
          </button>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 8, alignItems: 'center', fontSize: 12 }}>
          <label style={{ flex: 1 }}>{t('Ritmo (BPM)')}
            <input type="number" min={30} max={300} step={1} value={bpm} style={{ width: '100%' }} onChange={(e) => { player.stop(); setBpm(e.target.value) }} />
          </label>
          <label style={{ flex: 1 }}>{t('Desde el pulso')}
            <input type="number" min={0} step={1} value={fromBeat} style={{ width: '100%' }} onChange={(e) => setFromBeat(Math.max(0, +e.target.value || 0))} />
          </label>
          <label style={{ flex: 1 }}>{t('Duración (s)')}
            <input type="number" min={0} step={1} value={script.end ? script.end / 1000 : ''} placeholder={(dur / 1000).toFixed(0)} style={{ width: '100%' }}
              onChange={(e) => setScript({ ...script, end: Math.max(0, Math.round((+e.target.value || 0) * 1000)) })} />
          </label>
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={script.loop} onChange={(e) => { player.stop(); setScript({ ...script, loop: e.target.checked }) }} />
          {t('Repetir en bucle')}
        </label>
        <div className="fine-title">{t('Un pulso dura 60 000 / BPM ms. «Desde el pulso» sirve para ensayar un tramo sin ver lo anterior. El guion cambia la escena de verdad: para repetir una toma desde el mismo punto, carga antes la escena.')}</div>
      </Section>

      <Section title={t('Eventos')}>
        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
          <select value={adding} onChange={(e) => setAdding(e.target.value)} style={{ flex: 1, minWidth: 0 }}>
            {Object.entries(ACTION_GROUPS).map(([g, gl]) => (
              <optgroup key={g} label={gl}>
                {Object.entries(ACTION_META).filter(([id]) => id.startsWith(g + '.')).map(([id, m]) => <option key={id} value={id}>{t(m.label)}</option>)}
              </optgroup>
            ))}
          </select>
          <button className="chip on" onClick={add}>{t('+ Añadir')}</button>
        </div>
        <div className="fine-title">{t('El evento nuevo se coloca en el pulso del seleccionado.')}</div>

        <div className="chips" style={{ margin: '8px 0 4px' }}>
          {[['all', N_('Todos')], ...Object.entries(ACTION_GROUPS)].map(([g, gl]) => (
            <button key={g} className={'chip' + (group === g ? ' on' : '')} onClick={() => { setGroup(g); setPage(0) }}>{t(gl)}</button>
          ))}
        </div>
        {pages > 1 && (
          <div className="chips" style={{ marginBottom: 4 }}>
            <button className="chip" disabled={p === 0} onClick={() => setPage(p - 1)}>◀</button>
            <span style={{ fontSize: 12, alignSelf: 'center' }}>{t('{a}–{b} de {n}', { a: p * PAGE + 1, b: Math.min((p + 1) * PAGE, shown.length), n: shown.length })}</span>
            <button className="chip" disabled={p + 1 >= pages} onClick={() => setPage(p + 1)}>▶</button>
          </div>
        )}
        {shown.slice(p * PAGE, (p + 1) * PAGE).map((c, i) => (
          <button key={p * PAGE + i} className={'chip' + (c === sel ? ' on' : '')}
            style={{ display: 'block', width: '100%', textAlign: 'left', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
            title={`${(c.ms / 1000).toFixed(2)} s · ${cueSummary(c)}`} onClick={() => setSel(c === sel ? null : c)}>
            <b>{round(beatOf(c), 2)}</b> · {cueSummary(c)}
          </button>
        ))}
        {!script.cues.length && <div className="fine-title">{t('No hay eventos.')}</div>}

        {sel && script.cues.includes(sel) && (
          <div style={{ marginTop: 10, paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.12)' }}>
            <div className="fine-title" style={{ marginTop: 0 }}>{t('Evento seleccionado')}</div>
            <label className="row" style={{ alignItems: 'center' }}>
              <span>{t('Acción')}</span>
              <select value={sel.do} style={{ minWidth: 0, flex: 1 }} onChange={(e) => replace(sel, { do: e.target.value })}>
                {Object.entries(ACTION_GROUPS).map(([g, gl]) => (
                  <optgroup key={g} label={gl}>
                    {Object.entries(ACTION_META).filter(([id]) => id.startsWith(g + '.')).map(([id, m]) => <option key={id} value={id}>{t(m.label)}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className="row" style={{ alignItems: 'center' }}>
              <span>{t('Pulso')}</span>
              <input type="number" min={0} step={0.25} value={round(beatOf(sel), 3)} style={{ width: 80 }}
                onChange={(e) => replace(sel, sel, Math.max(0, +e.target.value || 0))} />
              <output>{(sel.ms / 1000).toFixed(2)} s</output>
            </label>
            <div className="fine-title">{t(ACTIONS[sel.do].help)}</div>
            <CueForm cue={sel} ctx={ctx} onChange={(next) => replace(sel, next)} />

            <div className="chips" style={{ marginTop: 8 }}>
              <button className="chip on" onClick={() => onTest(sel)} title={t('Ejecuta este evento ahora, sobre lo que hay en pantalla')}>{t('▶ Probar')}</button>
              {sel.do === 'camera.orbit' && <button className="chip" onClick={useCamera} title={t('Toma de la cámara actual: a dónde mira, la distancia, la altura y el campo de visión')}>{t('⌖ Usar la cámara actual')}</button>}
              {sel.do === 'avatar.face' && <button className="chip" onClick={useFace} disabled={!face.id}>{t('☺ Usar la emoción actual')}</button>}
              <button className="chip" style={ICON} onClick={duplicate} title={t('Copia en el pulso siguiente')}>⎘</button>
              <button className="chip" style={ICON} onClick={remove} title={t('Borrar')}>✕</button>
            </div>

            <div className="fine-title">{t('Repetir este evento')}</div>
            <div style={{ display: 'flex', gap: 6, fontSize: 12 }}>
              <label style={{ flex: 1 }}>{t('Desde')}<input type="number" step={1} value={rep.from} style={{ width: '100%' }} onChange={(e) => setRep({ ...rep, from: +e.target.value || 0 })} /></label>
              <label style={{ flex: 1 }}>{t('Hasta')}<input type="number" step={1} value={rep.to} style={{ width: '100%' }} onChange={(e) => setRep({ ...rep, to: +e.target.value || 0 })} /></label>
              <label style={{ flex: 1 }}>{t('Cada')}<input type="number" min={0.25} step={0.25} value={rep.every} style={{ width: '100%' }} onChange={(e) => setRep({ ...rep, every: +e.target.value || 1 })} /></label>
            </div>
            <button className="chip" style={{ marginTop: 4 }} onClick={repeat}>{t('Añadir las copias')}</button>
            <div className="fine-title">{t('Copia este evento, con sus ajustes, en cada intervalo (en pulsos). Sirve, por ejemplo, para un aspecto nuevo en cada pulso.')}</div>
          </div>
        )}
        {message && <span className="err" style={{ display: 'block', marginTop: 6 }}>{t(message)}</span>}
      </Section>

      <Section title={t('Archivo')}>
        <input type="text" value={name} placeholder={t('nombre del guion')} onChange={(e) => setName(e.target.value)} />
        <div className="save">
          <button className="chip on" onClick={save}>{t('↓ Guardar')}</button>
          <label className="chip" style={{ cursor: 'pointer' }}>
            {t('↑ Cargar')}
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
          </label>
          <button className="chip" onClick={() => { player.stop(); setScript(emptyScript()); setSel(null); setPage(0); setMessage('') }}>{t('Nuevo')}</button>
        </div>
        {message && <span className="err">{t(message)}</span>}
        <div className="fine-title">{t('Aquí se guarda y se carga solo el guion (un archivo con «type: script»), no la escena. El guion también va dentro del archivo de escena.')}</div>
      </Section>

      <Section title={t('Acciones')}>
        {Object.entries(ACTION_META).map(([id, m]) => (
          <div key={id} style={{ marginBottom: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{t(m.label)} <span style={{ opacity: 0.5, fontWeight: 400 }}>· {id}</span></div>
            <div className="fine-title" style={{ marginTop: 0 }}>{t(ACTIONS[id].help)}</div>
          </div>
        ))}
      </Section>
    </>
  )
}
