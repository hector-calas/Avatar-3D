import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { SALSA_MOVES } from '../salsa.js'

/** Baile · Salsa: 7 movimientos básicos, cada uno un bucle de 8 pasos a un BPM. */
export default function SalsaPanel({ player, stopOthers }) {
  const [bpm, setBpm] = useState(170)
  const active = SALSA_MOVES.find((m) => m.id === player.activeId)

  const toggle = (move) => {
    if (player.activeId === move.id) { player.stop(); return }
    stopOthers()
    player.play({ id: move.id, steps: move.steps, intervalMs: Math.round(60000 / bpm) })
  }

  return (
    <Section title="Baile · Salsa">
      <Slider label="BPM" value={bpm} onChange={setBpm} min={120} max={220} step={5} />
      {active && (
        <div style={{ padding: '2px 0 6px', fontSize: 11, opacity: 0.80 }}>
          {active.desc}
          <span style={{ marginLeft: 8, fontWeight: 600 }}>beat {active.steps[player.index].b}</span>
        </div>
      )}
      <div className="chips" style={{ marginTop: 4 }}>
        {SALSA_MOVES.map((m) => (
          <button key={m.id} className={'chip' + (player.activeId === m.id ? ' on' : '')}
            title={m.desc} onClick={() => toggle(m)}>
            {m.label}
          </button>
        ))}
        {active && <button className="chip" onClick={player.stop}>⏹</button>}
      </div>
    </Section>
  )
}
