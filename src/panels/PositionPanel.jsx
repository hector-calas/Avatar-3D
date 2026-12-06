import Section from '../ui/Section.jsx'
import { AvatarSliders } from '../ui/Slider.jsx'
import { STAGE_RADIUS } from '../ground.js'


/** Secciones de posición (dentro de la pestaña «Avatares»): dónde está el avatar en el escenario (ver docs/COORDENADAS.md). */
export default function PositionPanel({ a, S, patch, grounded, headZ, floorSize = STAGE_RADIUS }) {
  const LIMIT = floorSize - 5   // el avatar se queda dentro del piso
  const POSITION = [
    ['X', 'avatarX', -LIMIT, LIMIT, 0.05],
    ['Y', 'avatarY', -LIMIT, LIMIT, 0.05],
    ['Giro', 'avatarYaw', -180, 180, 1, '°'],
  ]
  return (
    <>
      <Section title="Posición en el escenario">
        <div className="fine-title">Ejes: X derecha · Y hacia dentro · Z arriba</div>
        <AvatarSliders a={a} S={S} items={POSITION} />
        <div className="chips" style={{ marginTop: 4 }}>
          <button className="chip" onClick={() => patch({ avatarX: 0, avatarY: 0, avatarYaw: 0 })}>Centrar</button>
        </div>
      </Section>
      <Section title="Coordenadas">
        <div className="fine-title">Escenario (suelo en Z = 0)</div>
        <label className="row"><span>X</span><output>{a.avatarX.toFixed(2)}</output></label>
        <label className="row"><span>Y</span><output>{a.avatarY.toFixed(2)}</output></label>
        <label className="row">
          <span>Z cabeza</span>
          <output>{grounded ? headZ.toFixed(2) : '—'}</output>
        </label>
        {!grounded && <div className="fine-title">La altura Z solo se calcula con el escenario «Suelo».</div>}
        <div className="fine-title">Avatar (origen = centro de la cabeza)</div>
        <label className="row">
          <span>Suelo</span>
          <output>{grounded ? (-headZ).toFixed(2) : '—'}</output>
        </label>
      </Section>
    </>
  )
}
