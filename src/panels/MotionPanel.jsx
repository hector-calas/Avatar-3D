import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import KataPanel from './KataPanel.jsx'
import SalsaPanel from './SalsaPanel.jsx'

const WAVE_MODES = [['continuo', 'Continuo'], ['ciclos', 'N ciclos']]

/** Saludo de una mano: activar, modo continuo o N ciclos. */
function WaveControl({ title, on, setOn, mode, setMode, cycles, setCycles, style }) {
  return (
    <>
      <div className="fine-title" style={style}>{title}</div>
      <label className="check">
        <input type="checkbox" checked={on} onChange={(e) => setOn(e.target.checked)} />
        Saludo
      </label>
      <div className="chips" style={{ marginTop: 6, opacity: on ? 1 : 0.4 }}>
        {WAVE_MODES.map(([id, label]) => (
          <button key={id} disabled={!on} className={'chip' + (mode === id ? ' on' : '')}
            onClick={() => setMode(id)}>
            {label}
          </button>
        ))}
      </div>
      <Slider label="Ciclos" value={cycles} onChange={setCycles} min={1} max={10} step={1}
        disabled={mode !== 'ciclos'} style={{ marginTop: 2 }} />
    </>
  )
}

/** Pestaña «Movimientos»: marcha, gestos, kata y salsa. */
export default function MotionPanel({ a, S, kata, salsa, stopAll }) {
  return (
    <>
      <Section title="Marcha">
        <label className="check">
          <input type="checkbox" checked={a.walking} onChange={(e) => S.walking(e.target.checked)} />
          Caminar
        </label>
        <Slider label="Velocidad" value={a.walkSpeed} onChange={S.walkSpeed} min={0.3} max={2.5} step={0.05}
          disabled={!a.walking} style={{ marginTop: 8 }} />
      </Section>

      <Section title="Gestos">
        <WaveControl title="Mano derecha" on={a.waving} setOn={S.waving}
          mode={a.waveMode} setMode={S.waveMode} cycles={a.waveCycles} setCycles={S.waveCycles} />
        <WaveControl title="Mano izquierda" style={{ marginTop: 10 }} on={a.wavingLeft} setOn={S.wavingLeft}
          mode={a.waveLeftMode} setMode={S.waveLeftMode} cycles={a.waveLeftCycles} setCycles={S.waveLeftCycles} />
      </Section>

      <KataPanel player={kata} stopOthers={stopAll} />
      <SalsaPanel player={salsa} stopOthers={stopAll} />
    </>
  )
}
