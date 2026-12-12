import { useEffect, useRef, useState } from 'react'
import Section from '../ui/Section.jsx'
import SequenceFile from './SequenceFile.jsx'
import { HOLD_MIN, HOLD_MAX } from '../state/sequenceState.js'
import { parsePostureEntry } from '../state/postureFile.js'
import { readJsonFiles } from '../state/storage.js'

import { t } from '../i18n.js'
const ICON_BTN = { padding: '1px 6px', minWidth: 0 }

/** Campo numérico en ms: se escribe con libertad y se valida al salir del campo o con Enter. */
function MsInput({ value, onCommit, title, width = 64 }) {
  const [draft, setDraft] = useState(null)
  const commit = () => {
    if (draft === null) return
    const n = Math.round(+draft)
    if (Number.isFinite(n) && draft !== '') onCommit(n)
    setDraft(null)
  }
  return (
    <input type="number" min={HOLD_MIN} max={HOLD_MAX} step={50} value={draft ?? value} title={title}
      style={{ width }} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur() }} />
  )
}

/**
 * Pestaña «Secuencias»: lista de posturas (con posición opcional) que se reproducen una tras otra.
 * `sequence` es useSequence() (la del avatar seleccionado); `player` es el reproductor de ese avatar y
 * `ensemble` el conjunto de todos los avatares ({ items, playAll, stopAll }, ver App.jsx) y `face` la
 * expresión actual del avatar ({ id, intensity, pose }), que se guarda en los pasos si se marca «Incluir emoción».
 */
export default function SequencePanel({ a, face, sequence, player, ensemble }) {
  const [message, setMessage] = useState('')
  const { steps, selected, withPos, setWithPos, withEmo, setWithEmo } = sequence
  const faceNow = withEmo ? face : null
  const running = player.activeId === 'sequence'
  const current = running ? player.index : selected

  // al pausar o terminar, el paso en el que se paró queda seleccionado: Play reanuda desde ahí
  const wasRunning = useRef(false)
  const setSelected = sequence.setSelected
  useEffect(() => {
    if (wasRunning.current && !running) setSelected(player.index)
    wasRunning.current = running
  }, [running, player.index, setSelected])

  const edit = (fn) => (...args) => { player.stop(); fn(...args) }   // editar detiene la reproducción
  const select = (i) => {
    sequence.setSelected(i)
    player.show(steps, i)
  }
  const play = () => {
    player.play({
      id: 'sequence', steps, loop: sequence.loop,
      from: player.ended ? 0 : Math.max(0, selected),   // si terminó, vuelve a empezar; si estaba en pausa, reanuda
      intervalMs: (step) => step.hold,
    })
  }
  // añade posturas guardadas (archivos .json) como pasos, en el orden en que se eligieron
  const addFromFiles = (e) => readJsonFiles(e, (loaded, failed) => {
    player.stop()
    const entries = []
    for (const { file, data } of loaded) {
      const entry = parsePostureEntry(data)
      if (entry) entries.push({ ...entry, name: entry.name || file.name.replace(/\.json$/i, '') })
      else failed.push(file.name)
    }
    if (entries.length) sequence.addEntries(entries)
    setMessage(
      (entries.length ? `${entries.length} postura(s) añadida(s). ` : '') +
      (failed.length ? `No válidos: ${failed.join(', ')}` : ''),
    )
  })
  const total = steps.reduce((t, s) => t + s.hold, 0)

  return (
    <>
      {ensemble && ensemble.items.length > 1 && (
        <Section title={t('Todos los avatares')}>
          {ensemble.items.map((x) => (
            <div key={x.id} style={{ fontSize: 12, marginBottom: 2 }}>
              {x.running ? '▶ ' : '· '}{x.name}: {x.steps ? `${x.steps} paso(s)` : t('sin secuencia')}
            </div>
          ))}
          <div className="chips" style={{ marginTop: 6 }}>
            <button className="chip on" disabled={!ensemble.items.some((x) => x.steps)} onClick={ensemble.playAll}>{t('▶ Reproducir todas')}</button>
            <button className="chip" disabled={!ensemble.items.some((x) => x.running)} onClick={ensemble.stopAll}>{t('⏹ Parar todas')}</button>
          </div>
          <div className="chips" style={{ marginTop: 4 }}>
            <button className="chip" disabled={!steps.length} onClick={ensemble.applyCurrent}
              title={t('Copia la secuencia que se edita (pasos, tiempos, bucle y posiciones relativas) a los demás avatares')}>
              {t('⎘ Dar esta secuencia a todos')}
            </button>
          </div>
          <div className="fine-title">{t('Cada avatar reproduce su secuencia por su cuenta; empiezan a la vez, pero no quedan sincronizadas si duran distinto. La de abajo es la del avatar seleccionado.')}</div>
        </Section>
      )}

      <Section title={t('Reproducir')}>
        <div style={{ fontSize: 12, marginBottom: 6 }}>
          {steps.length === 0 ? t('Sin pasos. Coloca el avatar y añade el primero.') : t('Paso {i} / {n} · {ms} ms ({s} s) en total', { i: Math.max(current, 0) + 1, n: steps.length, ms: total, s: (total / 1000).toFixed(2) })}
        </div>
        <div className="chips">
          <button className="chip" disabled={!steps.length} onClick={() => select(0)} title={t('Ir al primer paso')}>⏮</button>
          <button className={'chip' + (running ? ' on' : '')} disabled={!steps.length}
            onClick={() => (running ? player.stop() : play())}>
            {running ? t('⏸ Pausa') : t('▶ Play')}
          </button>
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={sequence.loop} onChange={(e) => { player.stop(); sequence.setLoop(e.target.checked) }} />
          {t('Repetir en bucle')}
        </label>
        <label className="check" style={{ marginTop: 4 }} title={t('El paso desde el que empiezas ocurre donde esté el avatar; el resto se desplaza igual')}>
          <input type="checkbox" checked={!!sequence.relative} onChange={(e) => { player.stop(); sequence.setRelative(e.target.checked) }} />
          {t('Posiciones relativas al avatar')}
        </label>
        <div className="fine-title">
          {sequence.relative ? steps.some((s) => s.pos) ? t('Al reproducir, el paso de partida ocurre donde esté el avatar y los demás se desplazan igual (y giran con él). Así varios avatares pueden hacer la misma coreografía sin superponerse.') : t('Ningún paso incluye posición: marca «Incluir posición en el escenario» al añadir pasos para que haya algo que desplazar.') : t('Sin marcar, cada paso lleva al avatar a la posición exacta en que se guardó.')}
        </div>
      </Section>

      <Section title={t('Tiempo')}>
        <div className="fine-title">{t('Mismo tiempo para todos los pasos')}</div>
        <div className="save">
          <MsInput value={sequence.defaultHold} width={80} title={t('Milisegundos ({min}–{max})', { min: HOLD_MIN, max: HOLD_MAX })}
            onCommit={(v) => sequence.setDefaultHold(Math.min(HOLD_MAX, Math.max(HOLD_MIN, v)))} />
          <span style={{ fontSize: 12, alignSelf: 'center' }}>{t('ms')}</span>
          <button className="chip on" disabled={!steps.length} title={t('Pone este tiempo en todos los pasos de la lista')}
            onClick={edit(() => sequence.setAllHold(sequence.defaultHold))}>{t('Aplicar a todos')}</button>
        </div>
        <div className="fine-title">{t('También es el tiempo de los pasos que añadas a partir de ahora. Cada paso se puede cambiar por separado.')}</div>
      </Section>

      <Section title={t('Pasos')}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3,
            padding: '2px 4px', borderRadius: 6,
            background: current === i ? 'rgba(106,168,255,0.18)' : 'transparent' }}>
            <button className={'chip' + (selected === i ? ' on' : '')} style={{ flex: 1, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis' }}
              title={(s.pos ? 'Postura + posición' : 'Solo postura') + (s.emotion ? ' + emoción' : '')} onClick={() => select(i)}>
              {i + 1}. {s.name}{s.pos ? ' ⌖' : ''}{s.emotion ? ' ☺' : ''}
            </button>
            <MsInput value={s.hold} title={t('Milisegundos que dura el paso ({min}–{max})', { min: HOLD_MIN, max: HOLD_MAX })}
              onCommit={(v) => edit(sequence.setHold)(i, v)} />
            <span style={{ fontSize: 10, opacity: 0.6 }}>{t('ms')}</span>
            <button className="chip" style={ICON_BTN} title={t('Subir')} disabled={i === 0} onClick={() => edit(sequence.moveStep)(i, -1)}>↑</button>
            <button className="chip" style={ICON_BTN} title={t('Bajar')} disabled={i === steps.length - 1} onClick={() => edit(sequence.moveStep)(i, 1)}>↓</button>
            <button className="chip" style={ICON_BTN} title={t('Quitar')} onClick={() => edit(sequence.removeStep)(i)}>✕</button>
          </div>
        ))}
        <label className="check" style={{ marginTop: 8 }}>
          <input type="checkbox" checked={withPos} onChange={(e) => setWithPos(e.target.checked)} />
          <span>{t('Incluir posición en el escenario')}</span>
        </label>
        <label className="check">
          <input type="checkbox" checked={withEmo} onChange={(e) => setWithEmo(e.target.checked)} />
          <span>{t('Incluir emoción (la expresión actual de la cara)')}</span>
        </label>
        <div className="chips">
          <button className="chip on" onClick={edit(() => sequence.addStep(a, withPos, faceNow))}>{t('+ Añadir paso')}</button>
          <button className="chip" disabled={selected < 0} onClick={edit(() => sequence.replaceStep(selected, a, withPos, faceNow))}
            title={t('Sustituye el paso seleccionado por la postura actual')}>{t('⟳ Actualizar paso')}</button>
          <button className="chip" disabled={!steps.length} onClick={edit(sequence.clear)}>{t('Vaciar')}</button>
        </div>
        <div className="fine-title">{t('Desde posturas guardadas')}</div>
        <label className="chip on" style={{ cursor: 'pointer', display: 'inline-block' }}
          title={t('Elige uno o varios archivos de postura (.json); se añaden como pasos, en ese orden')}>
          {t('↑ Añadir posturas de archivo…')}
          <input type="file" accept=".json" multiple style={{ display: 'none' }} onChange={addFromFiles} />
        </label>
        {message && <span className="err" style={{ display: 'block', marginTop: 4 }}>{t(message)}</span>}
        <div className="fine-title">
          {t('Cada paso guarda la postura actual del avatar (⌖ si incluye posición, ☺ si incluye emoción). Al reproducir, el avatar pasa de uno a otro con suavidad; si un paso no lleva emoción, la cara no cambia.')}
        </div>
      </Section>

      <Section title={t('Archivo')} defaultOpen={false}>
        <SequenceFile sequence={sequence} stopPlayer={player.stop} onLoadAll={ensemble && ensemble.items.length > 1 ? ensemble.loadAll : undefined} />
      </Section>
    </>
  )
}
