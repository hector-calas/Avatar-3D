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
export default function AvatarsTab({ cast, selId, onSelect, onAdd, onDuplicate, onDelete, onRevive, onFreeze, canFreeze = true, onLoadNew, runningIds = [], name, setName, showRing, setShowRing, error, a, S, patch, grounded, headZ, floorSize }) {
  const full = cast.length >= MAX_AVATARS
  const sel = cast.findIndex((e) => e.id === selId)
  const none = cast.length === 0   // escena sin avatares: solo se puede añadir o cargar uno
  return (
    <>
      <Section title="Reparto">
        <div className="fine-title">{none ? `Sin avatares (0 de ${MAX_AVATARS}). Añade uno con «+ Nuevo» o cárgalo de un archivo.` : `${cast.length} de ${MAX_AVATARS} avatares. El seleccionado es el que editan los demás paneles.`}</div>
        <div className="chips">
          {cast.map((e, i) => (
            <button key={e.id} className={'chip' + (e.id === selId ? ' on' : '')} onClick={() => onSelect(e.id)}>{e.a.dead ? '☠ ' : ''}{actorLabel(e, i)}{runningIds.includes(e.id) ? ' ▶' : ''}</button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className="chip" disabled={full} onClick={onAdd}>+ Nuevo</button>
          <button className="chip" disabled={full || none} onClick={onDuplicate}>Duplicar</button>
          <button className="chip" disabled={none} title="Quita el avatar seleccionado del reparto; se puede borrar el último (la escena queda sin avatares)" onClick={onDelete}>Borrar</button>
          <button className="chip" disabled={!canFreeze || none} title="Deja una estatua (objeto) con la postura y la cara de ahora, a su lado" onClick={onFreeze}>Congelar como estatua</button>
          <button className={'chip' + (a.visible === false ? ' on' : '')} disabled={none} title="Oculta o muestra el avatar seleccionado (sigue en el reparto)"
            onClick={() => patch({ visible: a.visible === false })}>{a.visible === false ? 'Mostrar' : 'Ocultar'}</button>
        </div>
        {!none && <>
        {a.dead && (
          <div className="chips" style={{ marginTop: 8 }}>
            <button className="chip on" title="Devuelve al avatar caído al último sitio con suelo" onClick={onRevive}>☠ Revivir</button>
            <span className="fine-title" style={{ alignSelf: 'center' }}>Cayó al vacío (por debajo de −100)</span>
          </div>
        )}
        <label className="check" style={{ marginTop: 8 }} title="Sin suelo bajo los pies (fuera del piso) el avatar cae; si cae por debajo de −100 muere. Sin gravedad el suelo no se acaba.">
          <input type="checkbox" checked={a.gravity !== false} onChange={(e) => patch({ gravity: e.target.checked })} />
          Gravedad: cae fuera del piso
        </label>
        <div className="fine-title">Nombre del seleccionado</div>
        <input type="text" value={name} placeholder={`Avatar ${sel + 1}`} maxLength={40} onChange={(e) => setName(e.target.value)} />
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={showRing} onChange={(e) => setShowRing(e.target.checked)} />
          Aro azul bajo el seleccionado (si hay varios)
        </label>
        </>}
      </Section>

      {!none && <PositionPanel a={a} S={S} patch={patch} grounded={grounded} headZ={headZ} floorSize={floorSize} />}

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
