import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeEmotion, parseEmotion } from '../state/emotionFile.js'
import { readJsonFile } from '../state/storage.js'
import { saveToAccount } from '../state/market.js'

import { t } from '../i18n.js'
/** Guardar y cargar la expresión facial actual como archivo .json. */
export default function EmotionFile({ emo }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const save = () => {
    const data = serializeEmotion(emo.pose, name.trim())
    saveToAccount(data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const r = parseEmotion(obj)
    if (!r) throw new Error('formato')
    emo.loadPose(r.pose)
    if (r.name) setName(r.name)
    setMessage(t('Emoción cargada'))
  }, () => setMessage(t('Archivo de emoción no válido')))

  return (
    <>
      <input type="text" value={name} placeholder={t('nombre de la emoción')}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <div className="save">
        <button className="chip on" onClick={save}>{t('☁ Guardar en mi cuenta')}</button>
      </div>
      <Library kind="emotion" onPick={load} />
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
