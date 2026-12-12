import Section from '../ui/Section.jsx'
import Slider, { AvatarSliders } from '../ui/Slider.jsx'
import PostureFile from './PostureFile.jsx'
import { GENERIC_POSES, STANCES } from '../stances.js'

import { t } from '../i18n.js'
const CLOCK = [['12:00', 0], ['2:00', -60], ['11:00', 30], ['9:00', 90], ['3:00', -90], ['6:00', 180]]

// [etiqueta, clave, mín, máx, paso, unidad]
const ARM_RAISE = [['Derecho', 'poseArmRaiseR', 0, 160, 1, '°'], ['Izquierdo', 'poseArmRaiseL', 0, 160, 1, '°']]
const ARM_FWD = [['Derecho', 'poseArmFwdR', -50, 130, 1, '°'], ['Izquierdo', 'poseArmFwdL', -50, 130, 1, '°']]
const ARM_TWIST = [['Derecho', 'poseArmTwistR', -90, 90, 1, '°'], ['Izquierdo', 'poseArmTwistL', -90, 90, 1, '°']]
const ELBOW = [['Derecho', 'poseElbowR', 0, 170, 1, '°'], ['Izquierdo', 'poseElbowL', 0, 170, 1, '°']]
const LEG_FWD = [['Derecha', 'poseLegFwdR', -50, 160, 1, '°'], ['Izquierda', 'poseLegFwdL', -50, 160, 1, '°']]
const LEG_ABD = [['Derecha', 'poseLegAbdR', 0, 90, 1, '°'], ['Izquierda', 'poseLegAbdL', 0, 90, 1, '°']]
const TORSO = [
  ['Inclinar adelante / atrás', 'poseTorsoBend', -30, 60, 1, '°'],
  ['Inclinar de lado (+ hacia R)', 'poseTorsoLean', -45, 45, 1, '°'],
  ['Girar torso (+ hacia R)', 'poseTorsoTwist', -90, 90, 1, '°'],
]
const HIP = [['Girar cadera (+ hacia R)', 'poseHipYaw', -90, 90, 1, '°']]
const HEAD = [
  ['Girar (+ hacia R)', 'poseHeadTurn', -90, 90, 1, '°'],
  ['Asentir (+ hacia delante)', 'poseHeadNod', -45, 45, 1, '°'],
  ['Inclinar de lado (+ hacia R)', 'poseHeadTilt', -45, 45, 1, '°'],
]
const LEG_TWIST = [['Derecha', 'poseLegTwistR', -90, 90, 1, '°'], ['Izquierda', 'poseLegTwistL', -90, 90, 1, '°']]
const KNEE = [['Derecha', 'poseKneeR', -150, 0, 1, '°'], ['Izquierda', 'poseKneeL', -150, 0, 1, '°']]

/** Pestaña «Posturas»: guardar y cargar la postura (archivo .json) y controlar las articulaciones. */
export default function PosturesPanel({ a, S, patch, applyPose, stopSequences }) {
  const group = (title, items) => (
    <>
      <div className="fine-title">{t(title)}</div>
      <AvatarSliders a={a} S={S} items={items} />
    </>
  )

  return (
    <>
      <Section title={t('Guardar / cargar postura')}>
        <PostureFile a={a} patch={patch} stopSequences={stopSequences} />
      </Section>

      <Section title={t('Orientación')}>
        <Slider label={t('Giro (yaw)')} value={a.poseBodyYaw} onChange={S.poseBodyYaw} min={-180} max={180} step={1} unit="°" />
        <div className="chips" style={{ marginTop: 4 }}>
          {CLOCK.map(([lbl, yaw]) => (
            <button key={lbl} className={'chip' + (a.poseBodyYaw === yaw ? ' on' : '')}
              onClick={() => S.poseBodyYaw(yaw)}>{lbl}</button>
          ))}
        </div>
      </Section>

      <Section title={t('Transición')}>
        <Slider label={t('Velocidad al llegar a la postura')} value={a.poseSpeed} onChange={S.poseSpeed} min={0.5} max={6} step={0.1} unit="×" />
        <div className="fine-title">{t('1 = suave (por defecto). Con 3–5 el cuerpo llega casi de golpe: sirve para la extensión y el retorno de una patada o un puñetazo. Se guarda en cada postura de la secuencia.')}</div>
      </Section>

      <Section title={t('Tronco')}>
        <AvatarSliders a={a} S={S} items={TORSO} />
        <div className="fine-title">{t('Para que los brazos cuelguen rectos en una reverencia, pon «Adelantar» igual que la inclinación.')}</div>
      </Section>

      <Section title={t('Cadera')}>
        <AvatarSliders a={a} S={S} items={HIP} />
        <div className="fine-title">{t('Gira la pelvis y las piernas sobre el pie de apoyo (o entre los dos pies); los pies apoyados no se mueven y hombros y cabeza no giran.')}</div>
      </Section>

      <Section title={t('Cabeza')}>
        <AvatarSliders a={a} S={S} items={HEAD} />
        <div className="fine-title">{t('Gira sobre el cuello y se suma a los gestos de las emociones.')}</div>
      </Section>

      <Section title={t('Brazos')}>
        {group('Levantar (lateral)', ARM_RAISE)}
        {group('Adelantar / Atrasar', ARM_FWD)}
        {group('Doblar codo', ELBOW)}
        {group('Girar brazo (eje hombro–codo, + hacia fuera)', ARM_TWIST)}
      </Section>

      <Section title={t('Piernas')}>
        {group('Adelantar / Atrasar', LEG_FWD)}
        {group('Apertura lateral', LEG_ABD)}
        {group('Doblar rodilla', KNEE)}
        {group('Giro de cadera (pierna sobre su eje, + hacia fuera)', LEG_TWIST)}
      </Section>

      <Section title={t('Posturas hechas')} defaultOpen={false}>
        <div className="fine-title">{t('Genéricas')}</div>
        <div className="chips">
          {GENERIC_POSES.map((s) => (
            <button key={s.label} className="chip" onClick={() => applyPose(s.p)}>{t(s.label)}</button>
          ))}
        </div>
        <div className="fine-title" style={{ marginTop: 10 }}>{t('Jyoshinmon Shorin-Ryu')}</div>
        <div className="chips">
          {STANCES.map((s) => (
            <button key={s.label} className="chip" title={t(s.title)} onClick={() => applyPose(s.p)}>{t(s.label)}</button>
          ))}
        </div>
      </Section>
    </>
  )
}
