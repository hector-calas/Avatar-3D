import Section from '../ui/Section.jsx'
import Library from '../ui/Library.jsx'
import PositionPanel from './PositionPanel.jsx'
import { MAX_AVATARS } from '../state/castFile.js'
import { readJsonFile } from '../state/storage.js'

/** Nombre visible de un avatar: el suyo o «Avatar 2» (por su posición en la lista). */
export const actorLabel = (e, i) => e.name?.trim() || `Avatar ${i + 1}`

/**
 * Pestaña «Avatares»: el reparto de la escena (spec: docs/izquierda/elenco/avatares.md). Los paneles de Rostro,
 * Cuerpo, Ropa, Posturas, Emociones y Secuencias editan el avatar seleccionado aquí.
 */
export default function AvatarsTab({ cast, selId, onSelect, onAdd, onDuplicate, onDelete, onLoadNew, runningIds = [], name, setName, showRing, setShowRing, error, a, S, patch, grounded, headZ, floorSize }) {
  const full = cast.length >= MAX_AVATARS
  const sel = cast.findIndex((e) => e.id === selId)
  return (
    <>
      <Section title="Reparto">
        <div className="fine-title">{cast.length} de {MAX_AVATARS} avatares. El seleccionado es el que editan los demás paneles.</div>
        <div className="chips">
          {cast.map((e, i) => (
            <button key={e.id} className={'chip' + (e.id === selId ? ' on' : '')} onClick={() => onSelect(e.id)}>{actorLabel(e, i)}{runningIds.includes(e.id) ? ' ▶' : ''}</button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className="chip" disabled={full} onClick={onAdd}>+ Nuevo</button>
          <button className="chip" disabled={full} onClick={onDuplicate}>Duplicar</button>
          <button className="chip" disabled={cast.length < 2} onClick={onDelete}>Borrar</button>
          <button className={'chip' + (a.visible === false ? ' on' : '')} title="Oculta o muestra el avatar seleccionado (sigue en el reparto)"
            onClick={() => patch({ visible: a.visible === false })}>{a.visible === false ? 'Mostrar' : 'Ocultar'}</button>
        </div>
        <div className="fine-title">Nombre del seleccionado</div>
        <input type="text" value={name} placeholder={`Avatar ${sel + 1}`} maxLength={40} onChange={(e) => setName(e.target.value)} />
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={showRing} onChange={(e) => setShowRing(e.target.checked)} />
          Aro azul bajo el seleccionado (si hay varios)
        </label>
      </Section>

      <PositionPanel a={a} S={S} patch={patch} grounded={grounded} headZ={headZ} floorSize={floorSize} />

      <Section title="Cargar avatar nuevo">
        <label className="chip" style={{ cursor: full ? 'default' : 'pointer', opacity: full ? 0.5 : 1 }}>
          ↑ Cargar archivo como avatar nuevo
          <input type="file" accept=".json" style={{ display: 'none' }} disabled={full}
            onChange={(e) => readJsonFile(e, onLoadNew, () => onLoadNew(null))} />
        </label>
        {!full && <Library kind="avatar" onPick={(e) => readJsonFile(e, onLoadNew, () => onLoadNew(null))} />}
        {error && <span className="err">{error}</span>}
        <div className="fine-title">Un archivo de avatar (.json) se añade al reparto con su postura y su emoción, en un sitio libre del escenario. Para cambiar el avatar seleccionado por el de un archivo, usa el menú Archivo.</div>
      </Section>
    </>
  )
}
