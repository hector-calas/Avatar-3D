import Section from '../ui/Section.jsx'
import Slider, { AvatarSliders } from '../ui/Slider.jsx'
import PostureFile from './PostureFile.jsx'
import { GENERIC_POSES, STANCES } from '../stances.js'

const CLOCK = [['12:00', 0], ['2:00', -60], ['11:00', 30], ['9:00', 90], ['3:00', -90], ['6:00', 180]]

// [etiqueta, clave, mín, máx, paso, unidad]
const ARM_RAISE = [['Derecho', 'poseArmRaiseR', 0, 160, 1, '°'], ['Izquierdo', 'poseArmRaiseL', 0, 160, 1, '°']]
const ARM_FWD = [['Derecho', 'poseArmFwdR', -20, 130, 1, '°'], ['Izquierdo', 'poseArmFwdL', -20, 130, 1, '°']]
const ELBOW = [['Derecho', 'poseElbowR', 0, 1, 0.01], ['Izquierdo', 'poseElbowL', 0, 1, 0.01]]
const LEG_FWD = [['Derecha', 'poseLegFwdR', -50, 160, 1, '°'], ['Izquierda', 'poseLegFwdL', -50, 160, 1, '°']]
const LEG_ABD = [['Derecha', 'poseLegAbdR', 0, 90, 1, '°'], ['Izquierda', 'poseLegAbdL', 0, 90, 1, '°']]
const KNEE = [['Derecha', 'poseKneeR', -150, 0, 1, '°'], ['Izquierda', 'poseKneeL', -150, 0, 1, '°']]

/** Pestaña «Posturas»: guardar y cargar la postura (archivo .json) y controlar las articulaciones. */
export default function PosturesPanel({ a, S, patch, applyPose, stopSequences }) {
  const group = (title, items) => (
    <>
      <div className="fine-title">{title}</div>
      <AvatarSliders a={a} S={S} items={items} />
    </>
  )

  return (
    <>
      <Section title="Guardar / cargar postura">
        <PostureFile a={a} patch={patch} stopSequences={stopSequences} />
      </Section>

      <Section title="Orientación">
        <Slider label="Giro (yaw)" value={a.poseBodyYaw} onChange={S.poseBodyYaw} min={-180} max={180} step={1} unit="°" />
        <div className="chips" style={{ marginTop: 4 }}>
          {CLOCK.map(([lbl, yaw]) => (
            <button key={lbl} className={'chip' + (a.poseBodyYaw === yaw ? ' on' : '')}
              onClick={() => S.poseBodyYaw(yaw)}>{lbl}</button>
          ))}
        </div>
      </Section>

      <Section title="Brazos">
        {group('Levantar (lateral)', ARM_RAISE)}
        {group('Adelantar / Atrasar', ARM_FWD)}
        {group('Doblar codo', ELBOW)}
      </Section>

      <Section title="Piernas">
        {group('Adelantar / Atrasar', LEG_FWD)}
        {group('Apertura lateral', LEG_ABD)}
        {group('Doblar rodilla', KNEE)}
      </Section>

      <Section title="Acciones" defaultOpen={false}>
        <div className="fine-title">Genéricas</div>
        <div className="chips">
          {GENERIC_POSES.map((s) => (
            <button key={s.label} className="chip" onClick={() => applyPose(s.p)}>{s.label}</button>
          ))}
        </div>
        <div className="fine-title" style={{ marginTop: 10 }}>Jyoshinmon Shorin-Ryu</div>
        <div className="chips">
          {STANCES.map((s) => (
            <button key={s.label} className="chip" title={s.title} onClick={() => applyPose(s.p)}>{s.label}</button>
          ))}
        </div>
      </Section>
    </>
  )
}
