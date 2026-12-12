import Section from '../ui/Section.jsx'
import Library from '../ui/Library.jsx'
import PositionPanel from './PositionPanel.jsx'
import { MAX_AVATARS } from '../state/castFile.js'
import { readJsonFile } from '../state/storage.js'

import { t } from '../i18n.js'
/** Nombre visible de un avatar: el suyo o «Avatar 2» (por su posición en la lista). */
export const actorLabel = (e, i) => e.name?.trim() || t('Avatar {n}', { n: i + 1 })

/**
 * Pestaña «Avatares»: el reparto de la escena (spec: docs/izquierda/elenco/avatares.md). Los paneles de Rostro,
 * Cuerpo, Ropa, Posturas, Emociones y Secuencias editan el avatar seleccionado aquí.
 */
export default function AvatarsTab({ onRandomize, cast, selId, onSelect, onAdd, onDuplicate, onDelete, onRevive, onFreeze, canFreeze = true, onLoadNew, runningIds = [], name, setName, showRing, setShowRing, error, a, S, patch, grounded, headZ, floorSize }) {
  const full = cast.length >= MAX_AVATARS
  const sel = cast.findIndex((e) => e.id === selId)
  const none = cast.length === 0   // escena sin avatares: solo se puede añadir o cargar uno
  return (
    <>
      <Section title={t('Reparto')}>
        <div className="fine-title">{none ? t('Sin avatares (0 de {max}). Añade uno con «+ Nuevo» o cárgalo de un archivo.', { max: MAX_AVATARS }) : t('{n} de {max} avatares. El seleccionado es el que editan los demás paneles.', { n: cast.length, max: MAX_AVATARS })}</div>
        <div className="chips">
          {cast.map((e, i) => (
            <button key={e.id} className={'chip' + (e.id === selId ? ' on' : '')} onClick={() => onSelect(e.id)}>{e.a.dead ? '☠ ' : ''}{actorLabel(e, i)}{runningIds.includes(e.id) ? ' ▶' : ''}</button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className="chip" disabled={full} onClick={onAdd}>{t('+ Nuevo')}</button>
          <button className="chip" disabled={full || none} onClick={onDuplicate}>{t('Duplicar')}</button>
          <button className="chip" disabled={none} title={t('Quita el avatar seleccionado del reparto; se puede borrar el último (la escena queda sin avatares)')} onClick={onDelete}>{t('Borrar')}</button>
          <button className="chip" disabled={!canFreeze || none} title={t('Deja una estatua (objeto) con la postura y la cara de ahora, a su lado')} onClick={onFreeze}>{t('Congelar como estatua')}</button>
          <button className={'chip' + (a.visible === false ? ' on' : '')} disabled={none} title={t('Oculta o muestra el avatar seleccionado (sigue en el reparto)')}
            onClick={() => patch({ visible: a.visible === false })}>{a.visible === false ? t('Mostrar') : t('Ocultar')}</button>
        </div>
        {!none && <>
        {a.dead && (
          <div className="chips" style={{ marginTop: 8 }}>
            <button className="chip on" title={t('Devuelve al avatar caído al último sitio con suelo')} onClick={onRevive}>{t('☠ Revivir')}</button>
            <span className="fine-title" style={{ alignSelf: 'center' }}>{t('Cayó al vacío (por debajo de −100)')}</span>
          </div>
        )}
        <label className="check" style={{ marginTop: 8 }} title={t('Sin suelo bajo los pies (fuera del piso) el avatar cae; si cae por debajo de −100 muere. Sin gravedad el suelo no se acaba.')}>
          <input type="checkbox" checked={a.gravity !== false} onChange={(e) => patch({ gravity: e.target.checked })} />
          {t('Gravedad: cae fuera del piso')}
        </label>
        <div className="fine-title">{t('Aspecto aleatorio del seleccionado')}</div>
        <div className="chips">
          <button className="chip" onClick={() => onRandomize(1)} title={t('Distribución normal, sin elementos faltantes')}>{t('Típico')}</button>
          <button className="chip" onClick={() => onRandomize(2)} title={t('Distribución normal, pueden faltar elementos')}>{t('Variado')}</button>
          <button className="chip" onClick={() => onRandomize(3)} title={t('Completamente aleatorio')}>{t('Libre')}</button>
        </div>
        <div className="fine-title">{t('Nombre del seleccionado')}</div>
        <input type="text" value={name} placeholder={t('Avatar {n}', { n: sel + 1 })} maxLength={40} onChange={(e) => setName(e.target.value)} />
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={showRing} onChange={(e) => setShowRing(e.target.checked)} />
          {t('Aro azul bajo el seleccionado (si hay varios)')}
        </label>
        </>}
      </Section>

      {!none && <PositionPanel a={a} S={S} patch={patch} grounded={grounded} headZ={headZ} floorSize={floorSize} />}

      <Section title={t('Cargar avatar nuevo')}>
        <label className="chip" style={{ cursor: full ? 'default' : 'pointer', opacity: full ? 0.5 : 1 }}>
          {t('↑ Cargar archivo como avatar nuevo')}
          <input type="file" accept=".json" style={{ display: 'none' }} disabled={full}
            onChange={(e) => readJsonFile(e, onLoadNew, () => onLoadNew(null))} />
        </label>
        {!full && <Library kind="avatar" onPick={(e) => readJsonFile(e, onLoadNew, () => onLoadNew(null))} />}
        {error && <span className="err">{error}</span>}
        <div className="fine-title">{t('Un archivo de avatar (.json) se añade al reparto con su postura y su emoción, en un sitio libre del escenario. Para cambiar el avatar seleccionado por el de un archivo, usa el menú Archivo.')}</div>
      </Section>
    </>
  )
}
