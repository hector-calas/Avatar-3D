import { useState } from 'react'
import Library from '../ui/Library.jsx'
import { serializeOutfit, parseOutfit } from '../state/outfitFile.js'
import { downloadJson, readJsonFile } from '../state/storage.js'

/** Guardar y cargar la ropa puesta (prendas, ajustes de sastrería, calzado, cinturón y colores) como .json. */
export default function OutfitFile({ a, patch }) {
  const [name, setName] = useState('')
  const [message, setMessage] = useState('')

  const save = () => {
    const data = serializeOutfit(a, name.trim())
    downloadJson(data.name + '.json', data)
    setMessage('')
  }

  const load = (e) => readJsonFile(e, (obj) => {
    const r = parseOutfit(obj)
    if (!r) throw new Error('formato')
    patch(r.patch)
    if (r.name) setName(r.name)
    setMessage('Ropa cargada')
  }, () => setMessage('Archivo de ropa no válido'))

  return (
    <>
      <input type="text" value={name} placeholder="nombre del conjunto"
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') save() }} />
      <div className="save">
        <button className="chip on" onClick={save}>↓ Guardar</button>
        <label className="chip" style={{ cursor: 'pointer' }}>
          ↑ Cargar
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={load} />
        </label>
      </div>
      <Library kind="outfit" onPick={load} />
      {message && <span className="err">{message}</span>}
    </>
  )
}
