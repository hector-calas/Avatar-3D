import Section from '../ui/Section.jsx'
import Library from '../ui/Library.jsx'
import { downloadJson, readJsonFile } from '../state/storage.js'
import { parseLog } from '../buildLog.js'

import { t } from '../i18n.js'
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
    if (!lg) { setMsg(t('Ese archivo no es un registro de construcción.')); return }
    build.setLog(lg); setName(lg.name); setMsg(t('Registro cargado: {n} pasos ({dur}).', { n: lg.entries.length, dur: fmt(lg.durationMs) }))
  }, () => setMsg(t('Archivo no válido.')))

  return (
    <Section title={t('Registro de construcción')}>
      <div className="fine-title">{t('Deshacer: Ctrl+Z · Rehacer: Ctrl+Y (o Ctrl+Mayús+Z)')}</div>
      <div className="chips">
        <button className="chip" disabled={!build.canUndo || build.replaying} onClick={build.undo} title={build.undoLabel}>{t('↶ Deshacer')}{build.canUndo ? `: ${t(build.undoLabel)}` : ''}</button>
        <button className="chip" disabled={!build.canRedo || build.replaying} onClick={build.redo} title={build.redoLabel}>{t('↷ Rehacer')}{build.canRedo ? `: ${t(build.redoLabel)}` : ''}</button>
      </div>
      {build.recent.length > 0 && (
        <div className="fine-title" style={{ marginTop: 6 }}>{t('Últimos pasos:')} {build.recent.map((x) => t(x)).join(' ‹ ')}</div>
      )}

      <div className="fine-title" style={{ marginTop: 10 }}>{t('Grabar el proceso (parte de lo que hay ahora en la escena)')}</div>
      <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t('Nombre de la grabación')} style={{ width: '100%', marginBottom: 6 }} />
      <div className="chips">
        {build.recording
          ? <button className="chip on" onClick={stop}>{t('■ Parar ({n} pasos)', { n: build.recCount })}</button>
          : <button className="chip" disabled={build.replaying} onClick={() => { build.startRec(); setMsg('') }}>{t('● Grabar')}</button>}
      </div>

      {log && !build.recording && (
        <>
          <div className="fine-title" style={{ marginTop: 10 }}>«{log.name}»: {t('{n} pasos', { n: log.entries.length })}, {fmt(log.durationMs)}</div>
          <div className="chips">
            {build.replaying
              ? <button className="chip on" onClick={build.stopPlay}>{t('■ Parar ({i}/{total})', { i: build.progress.index, total: build.progress.total })}</button>
              : <button className="chip" disabled={!log.entries.length} onClick={() => build.play(log, speed)}>{t('▶ Reproducir')}</button>}
            {[1, 2, 4].map((v) => <button key={v} className={'chip' + (speed === v ? ' on' : '')} onClick={() => setSpeed(v)}>{v}×</button>)}
          </div>
          <div className="chips" style={{ marginTop: 6 }}>
            <button className="chip" onClick={save}>{t('↓ Guardar registro')}</button>
            <button className="chip" disabled={build.replaying} onClick={() => { build.setLog(null); setMsg('') }}>{t('Descartar')}</button>
          </div>
          <div className="fine-title">{t('Al reproducir, la escena vuelve a su estado de partida y se construye paso a paso; con Ctrl+Z regresas a lo que tenías.')}</div>
        </>
      )}
      <label className="chip" style={{ cursor: 'pointer', marginTop: 8, display: 'inline-block', opacity: build.recording || build.replaying ? 0.5 : 1 }}>
        {t('↑ Cargar registro…')}
        <input type="file" accept=".json,application/json" style={{ display: 'none' }} disabled={build.recording || build.replaying} onChange={load} />
      </label>
      <Library kind="build-log" onPick={load} title={t('Registros de ejemplo')} />
      {msg && <div className="fine-title">{t(msg)}</div>}
    </Section>
  )
}
