import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeScene, parseScene, WILD_DEFAULT } from '../state/sceneFile.js'
import { downloadJson, readJsonFile } from '../state/storage.js'
import { BASE_SCENES } from '../baseScenes.js'
import MyWorlds from './MyWorlds.jsx'

import { t } from '../i18n.js'
/** Guardar y cargar la escena (piso, fondo…) como archivo .json, independiente del avatar. */
export default function SceneFile({ scene, onLoad }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const save = () => {
    const data = serializeScene(scene, name.trim())
    downloadJson(data.name + '.json', data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const r = parseScene(obj)
    if (!r) throw new Error('formato')
    onLoad(r)
    if (r.name) setName(r.name)
    setMessage(t('Escena cargada'))
  }, () => setMessage(t('Archivo de escena no válido')))

  const startNew = (b) => {
    if (!window.confirm(t('¿Empezar una escena nueva ({label})? Se pierde la escena actual si no la has guardado.', { label: b.label }))) return
    const r = parseScene(b.scene)
    if (!r) { setMessage(t('No se pudo crear la escena base')); return }
    if (!b.scene.wild) r.wild = { ...WILD_DEFAULT, seed: Math.floor(Math.random() * 1000) }   // una escena nueva trae islas del vacío (semilla al azar); las escenas guardadas sin el campo, no
    onLoad(r, { shot: b.shot }); setName(''); setMessage(t('Escena nueva: {label}', { label: b.label }))
  }

  return (
    <>
      <div className="fine-title">{t('Escena nueva')}</div>
      <div className="chips">
        {BASE_SCENES.map((b) => <button key={b.id} className="chip" title={t(b.hint)} onClick={() => startNew(b)}>{t(b.label)}</button>)}
      </div>
      <input type="text" value={name} placeholder={t('nombre de la escena')}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <div className="save">
        <button className="chip on" onClick={save}>{t('↓ Guardar')}</button>
        <label className="chip" style={{ cursor: 'pointer' }}>
          {t('↑ Cargar')}
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
        </label>
      </div>
      <Library kind="scene" onPick={load} />
      <MyWorlds scene={scene} onLoad={onLoad} setName={setName} />
      {message && <span className="err">{t(message)}</span>}
    </>
  )
}
