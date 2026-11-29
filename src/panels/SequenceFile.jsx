import { useState } from 'react'
import { serializeSequence, parseSequence } from '../state/sequenceState.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

/** Guardar y cargar la secuencia de posturas como archivo .json. */
export default function SequenceFile({ sequence, stopPlayer }) {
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
      </div>
      {message && <span className="err">{message}</span>}
    </>
  )
}
