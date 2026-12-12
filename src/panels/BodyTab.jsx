import Section from '../ui/Section.jsx'
import { AvatarSliders } from '../ui/Slider.jsx'

import { t } from '../i18n.js'
// [etiqueta, clave del estado, mín, máx, paso]
const TORSO = [
  ['Hombros ancho', 'shoulderW', 0.45, 1.10, 0.01],
  ['Hombros prof.', 'shoulderD', 0.15, 0.60, 0.01],
  ['Pecho prof.', 'chestD', 0.20, 0.65, 0.01],
  ['Cintura ancho', 'waistW', 0.30, 0.80, 0.01],
  ['Cintura prof.', 'waistD', 0.12, 0.50, 0.01],
  ['Caderas ancho', 'hipW', 0.40, 0.90, 0.01],
  ['Caderas prof.', 'hipD', 0.15, 0.60, 0.01],
  ['Largo torso', 'torsoLen', 0.50, 1.30, 0.01],
  ['Cuello', 'neckLen', 0.10, 0.35, 0.01],
  ['Vol. extremid.', 'bodyType', 0.00, 1.00, 0.01],
]
const BUST = [
  ['Tamaño', 'bustSize', 0, 1, 0.01],
  ['Caída', 'bustSag', 0, 1, 0.01],
  ['Separación', 'bustSep', 0, 1, 0.01],
  ['Posición', 'bustHeight', 0, 1, 0.01],
]
const PECT = [['Tamaño', 'pectSize', 0, 1, 0.01]]
const GLUTES = [
  ['Tamaño', 'glutSize', 0, 1, 0.01],
  ['Forma', 'glutRound', 0, 1, 0.01],
  ['Separación', 'glutSep', 0, 1, 0.01],
  ['Posición', 'glutHeight', 0, 1, 0.01],
]
const BELLY = [
  ['Tamaño', 'bellySize', 0, 1, 0.01],
  ['Posición', 'bellyLow', 0, 1, 0.01],
]
const UPPER_ARM = [
  ['Largo', 'upperArmLen', 0.40, 1.40, 0.01],
  ['Grosor', 'upperArmThick', 0.40, 2.00, 0.01],
]
const FOREARM = [
  ['Largo', 'forearmLen', 0.30, 1.20, 0.01],
  ['Grosor', 'forearmThick', 0.40, 2.00, 0.01],
]
const THIGH = [
  ['Largo', 'thighLen', 0.80, 2.50, 0.01],
  ['Grosor', 'thighThick', 0.40, 2.00, 0.01],
]
const SHIN = [
  ['Largo', 'shinLen', 0.60, 2.00, 0.01],
  ['Grosor', 'shinThick', 0.40, 2.00, 0.01],
]

/** Pestaña «Cuerpo»: proporciones del torso, volúmenes y extremidades. */
export default function BodyTab({ a, S }) {
  const group = (title, items) => (
    <>
      <div className="fine-title">{t(title)}</div>
      <AvatarSliders a={a} S={S} items={items} />
    </>
  )
  return (
    <>
      <Section title={t('Torso')}>
        <AvatarSliders a={a} S={S} items={TORSO} />
      </Section>
      <Section title={t('Volumen')} defaultOpen={false}>
        {group('Busto (fem.)', BUST)}
        {group('Pectoral (masc.)', PECT)}
        {group('Glúteos', GLUTES)}
        {group('Abdomen', BELLY)}
      </Section>
      <Section title={t('Brazos')} defaultOpen={false}>
        {group('Brazo superior', UPPER_ARM)}
        {group('Antebrazo', FOREARM)}
      </Section>
      <Section title={t('Piernas')} defaultOpen={false}>
        {group('Muslo', THIGH)}
        {group('Tibia', SHIN)}
      </Section>
    </>
  )
}
