import { useState } from 'react'
import { serializeScene, parseScene } from '../state/sceneFile.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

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
    setMessage('Escena cargada')
  }, () => setMessage('Archivo de escena no válido'))

  return (
    <>
      <input type="text" value={name} placeholder="nombre de la escena"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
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
