import Section from '../ui/Section.jsx'
import { AvatarSliders } from '../ui/Slider.jsx'
import { STAGE_RADIUS } from '../ground.js'


import { t } from '../i18n.js'
/** Sección de posición y coordenadas (dentro de la pestaña «Avatares»): dónde está el avatar en el escenario (ver docs/transversal/coordenadas.md). */
export default function PositionPanel({ a, S, patch, grounded, headZ, floorSize = STAGE_RADIUS }) {
  const LIMIT = floorSize - 5   // el avatar se queda dentro del piso
  const POSITION = [
    ['X', 'avatarX', -LIMIT, LIMIT, 0.05],
    ['Y', 'avatarY', -LIMIT, LIMIT, 0.05],
    ['Giro', 'avatarYaw', -180, 180, 1, '°'],
    ['Tamaño', 'size', 0.1, 4, 0.05, '×'],
  ]
  return (
    <>
      <Section title={t('Posición y coordenadas')}>
        <div className="fine-title">{t('Ejes: X derecha · Y hacia dentro · Z arriba (suelo en Z = 0)')}</div>
        <AvatarSliders a={a} S={S} items={POSITION} />
        <div className="chips" style={{ marginTop: 4 }}>
          <button className="chip" onClick={() => patch({ avatarX: 0, avatarY: 0, avatarYaw: 0 })}>{t('Centrar')}</button>
        </div>
        <label className="row"><span>{t('Z cabeza')}</span><output>{grounded ? headZ.toFixed(2) : '—'}</output></label>
        <label className="row"><span>{t('Suelo (bajo el origen)')}</span><output>{grounded ? (-headZ).toFixed(2) : '—'}</output></label>
        {!grounded && <div className="fine-title">{t('La altura Z solo se calcula con el escenario «Suelo».')}</div>}
        <div className="fine-title">{t('El origen del avatar es el centro de la cabeza.')}</div>
      </Section>
    </>
  )
}
