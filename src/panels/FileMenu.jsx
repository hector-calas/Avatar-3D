import { useEffect, useRef, useState } from 'react'
import PostureFile from './PostureFile.jsx'
import EmotionFile from './EmotionFile.jsx'
import OutfitFile from './OutfitFile.jsx'
import SceneFile from './SceneFile.jsx'
import SequenceFile from './SequenceFile.jsx'
import Library from '../ui/Library.jsx'

import { t, N_ } from '../i18n.js'
/** Fila «↓ Guardar / ↑ Cargar» de un tipo de archivo. */
function FileRow({ title, saveLabel = N_('↓ Guardar'), loadLabel = N_('↑ Cargar'), onSave, onLoad, canSave = true, library = null, children }) {
  return (
    <div className="file-group">
      <div className="fine-title">{t(title)}</div>
      {children}
      <div className="save">
        <button className="chip on" onClick={onSave} disabled={!canSave}>{t(saveLabel)}</button>
        <label className="chip" style={{ cursor: 'pointer' }}>
          {t(loadLabel)}
          <input type="file" accept=".json" style={{ display: 'none' }} onChange={onLoad} />
        </label>
      </div>
      {library && <Library kind={library} onPick={onLoad} />}
    </div>
  )
}

/**
 * Menú «Archivo»: todo lo que se guarda en disco o se carga de él, en un solo sitio.
 * (La postura también se puede guardar y cargar desde su pestaña «Posturas».)
 */
export default function FileMenu({ avatarName, setAvatarName, onSaveAvatar, onLoadAvatar, loadError, emo, a, patch, stopSequences, sequence, stopSeq, onSequenceAll, scene, loadScene, noAvatar = false }) {
  const [open, setOpen] = useState(false)
  const box = useRef(null)

  // se cierra con Esc o al hacer clic fuera
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false) }
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false) }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pointerdown', onDown) }
  }, [open])

  return (
    <div className="file-menu" ref={box}>
      <button className="base-btn" onClick={() => setOpen((v) => !v)} aria-expanded={open}>{t('☰ Archivo')}</button>
      {open && (
        <div className="file-pop">
          {noAvatar && <div className="fine-title">{t('No hay ningún avatar en la escena: los archivos de avatar, postura, secuencia, ropa y emoción se activan al añadir uno (pestaña Avatares).')}</div>}
          {!noAvatar && (<>
          <FileRow title={t('Avatar')} onSave={onSaveAvatar} onLoad={onLoadAvatar} library="avatar">
            <input type="text" value={avatarName} placeholder={t('nombre del avatar')}
              onChange={(e) => setAvatarName(e.target.value)} />
            {loadError && <span className="err">{loadError}</span>}
          </FileRow>
          <div className="file-group">
            <div className="fine-title">{t('Postura y posición')}</div>
            <PostureFile a={a} patch={patch} stopSequences={stopSequences} />
          </div>
          <div className="file-group">
            <div className="fine-title">{t('Secuencia de posturas')}</div>
            <SequenceFile sequence={sequence} stopPlayer={stopSeq} onLoadAll={onSequenceAll} />
          </div>
          </>)}
          <div className="file-group">
            <div className="fine-title">{t('Escena (piso, fondo, luz, objetos y avatares con sus secuencias)')}</div>
            <SceneFile scene={scene} onLoad={loadScene} />
          </div>
          {!noAvatar && (<>
          <div className="file-group">
            <div className="fine-title">{t('Ropa')}</div>
            <OutfitFile a={a} patch={patch} />
          </div>
          <div className="file-group">
            <div className="fine-title">{t('Emoción (expresión actual)')}</div>
            <EmotionFile emo={emo} />
          </div>
          </>)}
        </div>
      )}
    </div>
  )
}
