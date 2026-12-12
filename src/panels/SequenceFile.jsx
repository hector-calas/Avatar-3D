import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeSequence, parseSequence } from '../state/sequenceState.js'
import { readJsonFile } from '../state/storage.js'
import { saveToAccount } from '../state/market.js'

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
    saveToAccount(data)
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
        <button className="chip on" onClick={save}>{t('☁ Guardar en mi cuenta')}</button>
      </div>
      <Library kind="sequence" onPick={load} />
      {onLoadAll && <Library kind="sequence" onPick={loadAll} label={t('Mi colección: cargar en todos')} />}
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
