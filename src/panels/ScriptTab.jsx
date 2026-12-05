import { useState } from 'react'
import Section from '../ui/Section.jsx'
import { ACTIONS, sanitizeScript, serializeScript, scriptDuration, describeCue } from '../script.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

/**
 * Pestaña «Guion» (spec: docs/specs/GUION.md): una lista de eventos con tiempo que dirige la aplicación.
 * `script` es el guion (script.js), `player` es useScriptPlayer y `onPlay` lo lanza desde el principio.
 */
export default function ScriptTab({ script, setScript, player, onPlay }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')
  const [from, setFrom] = useState(0)
  const dur = scriptDuration(script)

  const save = () => {
    if (!script.cues.length) { setMessage('El guion está vacío'); return }
    downloadJson((name.trim() || 'guion') + '.json', serializeScript(script)); setMessage('')
  }
  const load = (e) => readJsonFile(e, (obj) => {
    if (!obj || obj.type !== 'script') throw new Error('formato')
    player.stop(); setScript(sanitizeScript(obj)); setMessage('Guion cargado')
  }, () => setMessage('Archivo de guion no válido'))

  const shown = script.cues.slice(from, from + 40)
  return (
    <>
      <Section title="Guion">
        <div style={{ fontSize: 12, marginBottom: 6 }}>
          {script.cues.length === 0 ? 'Sin eventos. Carga un guion (.json) o la escena que lo traiga.'
            : <>{script.cues.length} eventos · {script.bpm} BPM · {(dur / 1000).toFixed(1)} s{script.loop ? ' · en bucle' : ''}</>}
        </div>
        <div className="chips">
          <button className={'chip' + (player.playing ? ' on' : '')} disabled={!script.cues.length}
            onClick={() => (player.playing ? player.stop() : onPlay())}>
            {player.playing ? '⏸ Parar guion' : '▶ Reproducir guion'}
          </button>
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={script.loop} onChange={(e) => { player.stop(); setScript({ ...script, loop: e.target.checked }) }} />
          Repetir en bucle
        </label>
        <div className="fine-title">El guion cambia la escena mientras suena (aspecto de los avatares, ropa, piso, cielo, objetos, cámara…). Para repetir una toma desde el mismo punto, carga antes la escena.</div>
      </Section>

      <Section title="Archivo">
        <input type="text" value={name} placeholder="nombre del guion" onChange={(e) => setName(e.target.value)} />
        <div className="save">
          <button className="chip on" onClick={save}>↓ Guardar</button>
          <label className="chip" style={{ cursor: 'pointer' }}>
            ↑ Cargar
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
          </label>
        </div>
        {message && <span className="err">{message}</span>}
        <div className="fine-title">El guion también va dentro del archivo de escena.</div>
      </Section>

      <Section title="Eventos">
        {script.cues.length > 40 && (
          <div className="chips" style={{ marginBottom: 6 }}>
            <button className="chip" disabled={from === 0} onClick={() => setFrom(Math.max(0, from - 40))}>◀</button>
            <span style={{ fontSize: 12, alignSelf: 'center' }}>{from + 1}–{Math.min(from + 40, script.cues.length)} de {script.cues.length}</span>
            <button className="chip" disabled={from + 40 >= script.cues.length} onClick={() => setFrom(from + 40)}>▶</button>
          </div>
        )}
        {shown.map((c, i) => <div key={from + i} style={{ fontSize: 11, marginBottom: 2, opacity: 0.85 }}>{describeCue(c)}</div>)}
        {!script.cues.length && <div className="fine-title">No hay eventos.</div>}
      </Section>

      <Section title="Acciones">
        {Object.entries(ACTIONS).map(([id, a]) => (
          <div key={id} style={{ marginBottom: 6 }}>
            <div style={{ fontSize: 12, fontWeight: 600 }}>{id}</div>
            <div className="fine-title" style={{ marginTop: 0 }}>{a.help}</div>
          </div>
        ))}
        <div className="fine-title">Cada evento lleva su tiempo en pulsos (b) o en milisegundos (t) y los argumentos de su acción. El tiempo de un pulso sale del BPM del guion.</div>
      </Section>
    </>
  )
}
