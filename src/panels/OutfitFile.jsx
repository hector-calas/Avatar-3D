import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeOutfit, parseOutfit } from '../state/outfitFile.js'
import { readJsonFile } from '../state/storage.js'
import { saveToAccount } from '../state/market.js'

import { t } from '../i18n.js'
/** Guardar y cargar la ropa puesta (prendas, ajustes de sastrería, calzado, cinturón y colores) como .json. */
export default function OutfitFile({ a, patch }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const save = () => {
    const data = serializeOutfit(a, name.trim())
    saveToAccount(data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const r = parseOutfit(obj)
    if (!r) throw new Error('formato')
    patch(r.patch)
    if (r.name) setName(r.name)
    setMessage(t('Ropa cargada'))
  }, () => setMessage(t('Archivo de ropa no válido')))

  return (
    <>
      <input type="text" value={name} placeholder={t('nombre del conjunto')}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <div className="save">
        <button className="chip on" onClick={save}>{t('☁ Guardar en mi cuenta')}</button>
      </div>
      <Library kind="outfit" onPick={load} />
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
