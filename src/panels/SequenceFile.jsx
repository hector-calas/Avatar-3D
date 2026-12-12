import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeSequence, parseSequence } from '../state/sequenceState.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

import { t } from '../i18n.js'
/**
 * Guardar y cargar la secuencia de posturas como archivo .json. Con `onLoadAll` hay además «Cargar en
 * todos»: la misma secuencia para todos los avatares, con posiciones relativas para que no se superpongan.
 */
export default function SequenceFile({ sequence, stopPlayer, onLoadAll }) {
  const [message, setMessage] = useState('')

  const save = () => {
    if (!sequence.steps.length) { setMessage(t('La secuencia está vacía')); return }
    const data = serializeSequence(sequence)
    downloadJson(data.name + '.json', data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const seq = parseSequence(obj)
    if (!seq) throw new Error('formato')
    stopPlayer()
    sequence.load(seq)
    setMessage(t('Secuencia cargada ({n} pasos)', { n: seq.steps.length }))
  }, () => setMessage(t('Archivo de secuencia no válido')))

  const loadAll = (e) => readJsonFile(e, (obj) => {
    const seq = parseSequence(obj)
    if (!seq) throw new Error('formato')
    const all = { ...seq, relative: true }
    stopPlayer()
    sequence.load(all)
    onLoadAll(all)
    setMessage(t('Cargada en todos los avatares ({n} pasos, posiciones relativas)', { n: seq.steps.length }))
  }, () => setMessage(t('Archivo de secuencia no válido')))

  return (
    <>
      <input type="text" value={sequence.name} placeholder={t('nombre de la secuencia')}
        onChange={(e) => sequence.setName(e.target.value)} />
      <div className="save">
        <button className="chip on" onClick={save}>{t('↓ Guardar')}</button>
        <label className="chip" style={{ cursor: 'pointer' }}>
          {t('↑ Cargar')}
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
        </label>
        {onLoadAll && (
          <label className="chip" style={{ cursor: 'pointer' }} title={t('La misma secuencia para todos los avatares, con posiciones relativas')}>
            {t('↑ Cargar en todos')}
            <input type="file" accept=".json" style={{ display: 'none' }} onChange={loadAll} />
          </label>
        )}
      </div>
      <Library kind="sequence" onPick={load} />
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
