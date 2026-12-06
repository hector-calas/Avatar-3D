import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'

/** Pestaña «Acciones»: movimientos que el avatar hace por sí mismo en el tiempo (caminar, correr, saltar), a diferencia de una postura, que es una pose fija. */
export default function ActionsPanel({ a, S, walkKeys, setWalkKeys }) {
  return (
    <>
      <Section title="Caminar, correr y saltar">
        <div className="chips">
          {[['walk', 'Caminar'], ['run', 'Correr']].map(([g, label]) => {
            const on = a.walking && a.gait === g
            return <button key={g} className={'chip' + (on ? ' on' : '')} onClick={() => { if (on) S.walking(false); else { S.gait(g); S.walking(true) } }}>{on ? '■ Parar' : '▶ ' + label}</button>
          })}
        </div>
        <div className="chips" style={{ marginTop: 6 }}>
          <button className="chip" onClick={() => S.jump(Date.now())}>▶ Saltar</button>
        </div>
        <Slider label="Velocidad" value={a.walkSpeed} onChange={S.walkSpeed} min={0.3} max={2} step={0.05} unit="×" />
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={!!walkKeys} onChange={(e) => setWalkKeys(e.target.checked)} />
          Controlar con el teclado
        </label>
        <div className="fine-title"><b>W</b> / <b>↑</b> caminar · <b>Mayús</b> + <b>W</b> correr · <b>Espacio</b> saltar · <b>A</b> <b>D</b> / <b>←</b> <b>→</b> girar</div>
      </Section>
    </>
  )
}
