import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { ANANKU } from '../ananku.js'

/** Kata Ananku: 22 pasos (Yoi, 20 técnicas, Yame). `player` es un useStepPlayer; `stopOthers` para otras secuencias. */
export default function KataPanel({ player, stopOthers }) {
  const [hold, setHold] = useState(2)
  const step = ANANKU[player.index]
  const running = player.activeId === 'kata'
  const go = (i) => { stopOthers(); player.show(ANANKU, i) }
  const play = () => {
    stopOthers()
    player.play({ id: 'kata', steps: ANANKU, intervalMs: hold * 1000, from: player.index })
  }

  return (
    <Section title="Kata Ananku">
      <div style={{ padding: '2px 0 6px' }}>
        <div style={{ fontWeight: 600, marginBottom: 2 }}>
          Paso {step.n} / {ANANKU.length - 1} — {step.label}
        </div>
        <div style={{ fontSize: 11, opacity: 0.75 }}>{step.stance}</div>
        <div style={{ fontSize: 11, opacity: 0.75 }}>{step.tech} · {step.direction}</div>
      </div>
      <div className="chips">
        <button className="chip" onClick={() => go(Math.max(0, player.index - 1))}>◀ Ant.</button>
        <button className={'chip' + (running ? ' on' : '')} onClick={() => (running ? player.stop() : play())}>
          {running ? '⏸ Pausa' : '▶ Play'}
        </button>
        <button className="chip" onClick={() => go(Math.min(ANANKU.length - 1, player.index + 1))}>Sig. ▶</button>
      </div>
      <Slider label="Intervalo" value={hold} onChange={setHold} min={0.5} max={6} step={0.5}
        format={(v) => v + 's'} style={{ marginTop: 6 }} />
      <div style={{ marginTop: 8, maxHeight: 190, overflowY: 'auto', fontSize: 11 }}>
        {ANANKU.map((s, i) => (
          <div key={i} onClick={() => go(i)}
            style={{ padding: '2px 6px', cursor: 'pointer', borderRadius: 4,
              background: player.index === i ? 'rgba(255,255,255,0.18)' : 'transparent' }}>
            {s.n}. {s.label}
          </div>
        ))}
      </div>
    </Section>
  )
}
