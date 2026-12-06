import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeSequence, parseSequence } from '../state/sequenceState.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

/**
 * Guardar y cargar la secuencia de posturas como archivo .json. Con `onLoadAll` hay además «Cargar en
 * todos»: la misma secuencia para todos los avatares, con posiciones relativas para que no se superpongan.
 */
export default function SequenceFile({ sequence, stopPlayer, onLoadAll }) {
  const [message, setMessage] = useState('')

  const save = () => {
    if (!sequence.steps.length) { setMessage('La secuencia está vacía'); return }
    const data = serializeSequence(sequence)
    downloadJson(data.name + '.json', data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const seq = parseSequence(obj)
    if (!seq) throw new Error('formato')
    stopPlayer()
    sequence.load(seq)
    setMessage(`Secuencia cargada (${seq.steps.length} pasos)`)
  }, () => setMessage('Archivo de secuencia no válido'))

  const loadAll = (e) => readJsonFile(e, (obj) => {
    const seq = parseSequence(obj)
    if (!seq) throw new Error('formato')
    const all = { ...seq, relative: true }
    stopPlayer()
    sequence.load(all)
    onLoadAll(all)
    setMessage(`Cargada en todos los avatares (${seq.steps.length} pasos, posiciones relativas)`)
  }, () => setMessage('Archivo de secuencia no válido'))

  return (
    <>
      <input type="text" value={sequence.name} placeholder="nombre de la secuencia"
        onChange={(e) => sequence.setName(e.target.value)} />
      <div className="save">
        <button className="chip on" onClick={save}>↓ Guardar</button>
        <label className="chip" style={{ cursor: 'pointer' }}>
          ↑ Cargar
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
        </label>
        {onLoadAll && (
          <label className="chip" style={{ cursor: 'pointer' }} title="La misma secuencia para todos los avatares, con posiciones relativas">
            ↑ Cargar en todos
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={loadAll} />
          </label>
        )}
      </div>
      <Library kind="sequence" onPick={load} />
      {message && <span className="err">{message}</span>}
    </>
  )
}
