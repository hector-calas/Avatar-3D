import { useState } from 'react'
import Section from '../ui/Section.jsx'
import SequenceFile from './SequenceFile.jsx'
import { HOLD_MIN, HOLD_MAX } from '../state/sequenceState.js'
import { parsePostureEntry } from '../state/postureFile.js'
import { readJsonFiles } from '../state/storage.js'

const ICON_BTN = { padding: '1px 6px', minWidth: 0 }

/**
 * Pestaña «Secuencias»: lista de posturas (con posición opcional) que se reproducen una tras otra.
 * `sequence` es useSequence(); `player` es un useStepPlayer; `stopOthers` para kata y salsa.
 */
export default function SequencePanel({ a, sequence, player, stopOthers }) {
  const [message, setMessage] = useState('')
  const { steps, selected, withPos, setWithPos } = sequence
  const running = player.activeId === 'sequence'
  const current = running ? player.index : selected

  const edit = (fn) => (...args) => { player.stop(); fn(...args) }   // editar detiene la reproducción
  const select = (i) => {
    stopOthers()
    sequence.setSelected(i)
    player.show(steps, i)
  }
  const play = () => {
    stopOthers()
    player.play({
      id: 'sequence', steps, loop: sequence.loop, from: Math.max(0, selected),
      intervalMs: (step) => step.hold * 1000,
    })
  }
  // añade posturas guardadas (archivos .json) como pasos, en el orden en que se eligieron
  const addFromFiles = (e) => readJsonFiles(e, (loaded, failed) => {
    player.stop()
    const entries = []
    for (const { file, data } of loaded) {
      const entry = parsePostureEntry(data)
      if (entry) entries.push({ ...entry, name: entry.name || file.name.replace(/\.json$/i, '') })
      else failed.push(file.name)
    }
    if (entries.length) sequence.addEntries(entries)
    setMessage(
      (entries.length ? `${entries.length} postura(s) añadida(s). ` : '') +
      (failed.length ? `No válidos: ${failed.join(', ')}` : ''),
    )
  })
  const total = steps.reduce((t, s) => t + s.hold, 0)

  return (
    <>
      <Section title="Reproducir">
        <div style={{ fontSize: 12, marginBottom: 6 }}>
          {steps.length === 0
            ? 'Sin pasos. Coloca el avatar y añade el primero.'
            : <>Paso {Math.max(current, 0) + 1} / {steps.length} · {total.toFixed(1)} s en total</>}
        </div>
        <div className="chips">
          <button className="chip" disabled={!steps.length} onClick={() => select(0)} title="Ir al primer paso">⏮</button>
          <button className={'chip' + (running ? ' on' : '')} disabled={!steps.length}
            onClick={() => (running ? player.stop() : play())}>
            {running ? '⏸ Pausa' : '▶ Play'}
          </button>
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={sequence.loop} onChange={(e) => { player.stop(); sequence.setLoop(e.target.checked) }} />
          Repetir en bucle
        </label>
      </Section>

      <Section title="Pasos">
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3,
            padding: '2px 4px', borderRadius: 6,
            background: current === i ? 'rgba(106,168,255,0.18)' : 'transparent' }}>
            <button className={'chip' + (selected === i ? ' on' : '')} style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}
              title={s.pos ? 'Postura + posición' : 'Solo postura'} onClick={() => select(i)}>
              {i + 1}. {s.name}{s.pos ? ' ⌖' : ''}
            </button>
            <input type="number" min={HOLD_MIN} max={HOLD_MAX} step={0.5} value={s.hold} title="Segundos que dura el paso"
              style={{ width: 52 }} onChange={(e) => edit(sequence.setHold)(i, +e.target.value || HOLD_MIN)} />
            <button className="chip" style={ICON_BTN} title="Subir" disabled={i === 0} onClick={() => edit(sequence.moveStep)(i, -1)}>↑</button>
            <button className="chip" style={ICON_BTN} title="Bajar" disabled={i === steps.length - 1} onClick={() => edit(sequence.moveStep)(i, 1)}>↓</button>
            <button className="chip" style={ICON_BTN} title="Quitar" onClick={() => edit(sequence.removeStep)(i)}>✕</button>
          </div>
        ))}
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={withPos} onChange={(e) => setWithPos(e.target.checked)} />
          <span>Incluir posición en el escenario</span>
        </label>
        <div className="chips">
          <button className="chip on" onClick={edit(() => sequence.addStep(a, withPos))}>+ Añadir paso</button>
          <button className="chip" disabled={selected < 0} onClick={edit(() => sequence.replaceStep(selected, a, withPos))}
            title="Sustituye el paso seleccionado por la postura actual">⟳ Actualizar paso</button>
          <button className="chip" disabled={!steps.length} onClick={edit(sequence.clear)}>Vaciar</button>
        </div>
        <div className="fine-title">Desde posturas guardadas</div>
        <label className="chip on" style={{ cursor: 'pointer', display: 'inline-block' }}
          title="Elige uno o varios archivos de postura (.json); se añaden como pasos, en ese orden">
          ↑ Añadir posturas de archivo…
          <input type="file" accept=".json" multiple style={{ display: 'none' }} onChange={addFromFiles} />
        </label>
        {message && <span className="err" style={{ display: 'block', marginTop: 4 }}>{message}</span>}
        <div className="fine-title">
          Cada paso guarda la postura actual del avatar. Al reproducir, el avatar pasa de uno a otro con suavidad.
        </div>
      </Section>

      <Section title="Archivo" defaultOpen={false}>
        <SequenceFile sequence={sequence} stopPlayer={player.stop} />
      </Section>
    </>
  )
}
