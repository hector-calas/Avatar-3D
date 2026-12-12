import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializePosture, parsePosture } from '../state/postureFile.js'
import { readJsonFile } from '../state/storage.js'
import { saveToAccount } from '../state/market.js'

import { t } from '../i18n.js'
/** Guardar y cargar la postura (y, si se marca, la posición en el escenario) como archivo .json. */
export default function PostureFile({ a, patch, stopSequences }) {
  const [name, setName] = useState('')
  const [withPos, setWithPos] = useState(false)
  const [message, setMessage] = useState('')

  const save = () => {
    const data = serializePosture(a, name.trim(), withPos)
    saveToAccount(data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const r = parsePosture(obj)
    if (!r) throw new Error('formato')
    stopSequences()
    patch(r.patch)
    if (r.name) setName(r.name)
    setWithPos(r.hasPos)
    setMessage(r.hasPos ? t('Postura y posición cargadas') : t('Postura cargada'))
  }, () => setMessage(t('Archivo de postura no válido')))

  return (
    <>
      <input type="text" value={name} placeholder={t('nombre de la postura')}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <label className="check" style={{ margin: '6px 0' }}>
        <input type="checkbox" checked={withPos} onChange={(e) => setWithPos(e.target.checked)} />
        <span>{t('Incluir posición en el escenario')}</span>
      </label>
      <div className="save">
        <button className="chip on" onClick={save}>{t('☁ Guardar en mi cuenta')}</button>
      </div>
      <Library kind="posture" onPick={load} />
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
