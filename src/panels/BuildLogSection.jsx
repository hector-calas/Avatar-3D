import Section from '../ui/Section.jsx'
import Library from '../ui/Library.jsx'
import { downloadJson, readJsonFile } from '../state/storage.js'
import { parseLog } from '../buildLog.js'

const fmt = (ms) => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

/**
 * «Registro de construcción» (pestaña Objetos): deshacer y rehacer, y grabar el proceso para verlo después
 * o guardarlo. `build` es lo que devuelve state/useBuildLog.js.
 */
export default function BuildLogSection({ build, ui }) {
  const { speed, setSpeed, name, setName, msg, setMsg } = ui   // viven en ObjectsTab: el acordeón desmonta la sección al cambiar de bloque
  const { log } = build

  const stop = () => { build.stopRec(name.trim()); setMsg('') }
  const save = () => downloadJson((log.name || 'construccion') + '.json', log)
  const load = (e) => readJsonFile(e, (obj) => {
    const lg = parseLog(obj)
    if (!lg) { setMsg('Ese archivo no es un registro de construcción.'); return }
    build.setLog(lg); setName(lg.name); setMsg(`Registro cargado: ${lg.entries.length} pasos (${fmt(lg.durationMs)}).`)
  }, () => setMsg('Archivo no válido.'))

  return (
    <Section title="Registro de construcción">
      <div className="fine-title">Deshacer: Ctrl+Z · Rehacer: Ctrl+Y (o Ctrl+Mayús+Z)</div>
      <div className="chips">
        <button className="chip" disabled={!build.canUndo || build.replaying} onClick={build.undo} title={build.undoLabel}>↶ Deshacer{build.canUndo ? `: ${build.undoLabel}` : ''}</button>
        <button className="chip" disabled={!build.canRedo || build.replaying} onClick={build.redo} title={build.redoLabel}>↷ Rehacer{build.canRedo ? `: ${build.redoLabel}` : ''}</button>
      </div>
      {build.recent.length > 0 && (
        <div className="fine-title" style={{ marginTop: 6 }}>Últimos pasos: {build.recent.join(' ‹ ')}</div>
      )}

      <div className="fine-title" style={{ marginTop: 10 }}>Grabar el proceso (parte de lo que hay ahora en la escena)</div>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="Nombre de la grabación" style={{ width: '100%', marginBottom: 6 }} />
      <div className="chips">
        {build.recording
          ? <button className="chip on" onClick={stop}>■ Parar ({build.recCount} pasos)</button>
          : <button className="chip" disabled={build.replaying} onClick={() => { build.startRec(); setMsg('') }}>● Grabar</button>}
      </div>

      {log && !build.recording && (
        <>
          <div className="fine-title" style={{ marginTop: 10 }}>«{log.name}»: {log.entries.length} pasos, {fmt(log.durationMs)}</div>
          <div className="chips">
            {build.replaying
              ? <button className="chip on" onClick={build.stopPlay}>■ Parar ({build.progress.index}/{build.progress.total})</button>
              : <button className="chip" disabled={!log.entries.length} onClick={() => build.play(log, speed)}>▶ Reproducir</button>}
            {[1, 2, 4].map((v) => <button key={v} className={'chip' + (speed === v ? ' on' : '')} onClick={() => setSpeed(v)}>{v}×</button>)}
          </div>
          <div className="chips" style={{ marginTop: 6 }}>
            <button className="chip" onClick={save}>↓ Guardar registro</button>
            <button className="chip" disabled={build.replaying} onClick={() => { build.setLog(null); setMsg('') }}>Descartar</button>
          </div>
          <div className="fine-title">Al reproducir, la escena vuelve a su estado de partida y se construye paso a paso; con Ctrl+Z regresas a lo que tenías.</div>
        </>
      )}
      <label className="chip" style={{ cursor: 'pointer', marginTop: 8, display: 'inline-block', opacity: build.recording || build.replaying ? 0.5 : 1 }}>
        ↑ Cargar registro…
        <input type="file" accept=".json,application/json" style={{ display: 'none' }} disabled={build.recording || build.replaying} onChange={load} />
      </label>
      <Library kind="build-log" onPick={load} title="Registros de ejemplo" />
      {msg && <div className="fine-title">{msg}</div>}
    </Section>
  )
}
