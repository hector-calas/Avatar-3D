import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { VIEW_ORDER, VIEW_LABEL } from '../Stage.jsx'
import { MAX_SHOTS, MAX_TRACK, FOV_MIN, FOV_MAX, TIME_MAX, toWorld, toStage, newShot } from '../cameras.js'

import { t } from '../i18n.js'
const ICON_BTN = { padding: '1px 6px', minWidth: 0 }

/** Número de milisegundos que se escribe con libertad y se valida con cada cambio. */
function Ms({ value, onChange, title }) {
  return (
    <input type="number" min={0} max={TIME_MAX} step={100} value={value} title={title} style={{ width: 64 }}
      onChange={(e) => { const n = Math.round(+e.target.value); if (Number.isFinite(n)) onChange(Math.min(TIME_MAX, Math.max(0, n))) }} />
  )
}

/**
 * Pestaña «Cámara» (spec: docs/derecha/mundo/camara.md): encuadres guardados en la escena y un recorrido de
 * planos. `cam` es { shots, track, loop, move }; `rigRef` es la cámara del lienzo; `track` es
 * useCameraTrack; `onView(id)` pone una vista de fábrica; `scene` reproduce o para avatares y cámara a la vez.
 */
export default function CameraTab({ cam, setCam, helpers, setHelpers, rigRef, onView, track, scene }) {
  const [sel, setSel] = useState(null)
  const [fov, setFov] = useState(() => Math.round((rigRef.current?.get().fov ?? 44) * 10) / 10)
  const cur = cam.shots.find((s) => s.id === sel)
  const rig = () => rigRef.current

  /** La cámara actual en coordenadas del escenario. */
  const capture = () => { const v = rig().get(); return { pos: toStage(v.pos), target: toStage(v.target), fov: v.fov } }
  const fly = (s) => rig()?.flyTo({ pos: toWorld(s.pos), target: toWorld(s.target), fov: s.fov }, cam.move)
  const upd = (id, patch) => setCam((c) => ({ ...c, shots: c.shots.map((s) => (s.id === id ? { ...s, ...patch } : s)) }))

  const addShot = () => {
    if (!rig() || cam.shots.length >= MAX_SHOTS) return
    const s = newShot(cam.shots, capture())
    setCam((c) => ({ ...c, shots: [...c.shots, s] })); setSel(s.id)
  }
  const pick = (s) => { setSel(s.id); track.stop(); fly(s) }
  const del = () => {
    setCam((c) => ({ ...c, shots: c.shots.filter((s) => s.id !== sel), track: c.track.filter((t) => t.shot !== sel) }))
    setSel(null)
  }
  const setFovLive = (v) => { setFov(v); rig()?.setFov(v) }

  const editTrack = (fn) => { track.stop(); setCam((c) => ({ ...c, track: fn(c.track) })) }
  const setEntry = (i, patch) => editTrack((t) => t.map((e, k) => (k === i ? { ...e, ...patch } : e)))
  const moveEntry = (i, d) => editTrack((t) => { const n = [...t], j = i + d; if (j < 0 || j >= n.length) return t; [n[i], n[j]] = [n[j], n[i]]; return n })
  const total = cam.track.reduce((t, e) => t + e.move + e.hold, 0)

  return (
    <>
      <Section title={t('Encuadres')}>
        <div className="fine-title">{t('{n} de {max}.', { n: cam.shots.length, max: MAX_SHOTS })} {t('Mueve la cámara con el ratón y guarda el plano.')}</div>
        <div className="chips">
          {cam.shots.map((s) => (
            <button key={s.id} className={'chip' + (s.id === sel ? ' on' : '')} onClick={() => pick(s)}>{s.name}</button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 8 }}>
          <button className="chip on" disabled={cam.shots.length >= MAX_SHOTS} onClick={addShot}>{t('+ Guardar la vista actual')}</button>
        </div>
        {cur && (
          <>
            <div className="fine-title">{t('Encuadre seleccionado')}</div>
            <input type="text" value={cur.name} maxLength={40} onChange={(e) => upd(cur.id, { name: e.target.value })} />
            <div className="chips" style={{ marginTop: 6 }}>
              <button className="chip" onClick={() => upd(cur.id, capture())} title={t('Sustituye este encuadre por la vista actual')}>{t('⟳ Actualizar con la vista actual')}</button>
              <button className="chip" onClick={del}>{t('Borrar')}</button>
            </div>
          </>
        )}
        <div className="fine-title">{t('Duración del movimiento al elegir un encuadre (ms)')}</div>
        <Ms value={cam.move} title={t('Milisegundos')} onChange={(v) => setCam((c) => ({ ...c, move: v }))} />
        <div className="fine-title">{t('Los encuadres se guardan en el archivo de escena.')}</div>
      </Section>

      <Section title={t('Cámara')}>
        <Slider label={t('Campo de visión')} value={fov} onChange={setFovLive} min={FOV_MIN} max={FOV_MAX} step={0.5} unit="°" digits={1} />
        <div className="fine-title">{t('Vistas de fábrica')}</div>
        <div className="chips">
          {VIEW_ORDER.map((id) => <button key={id} className="chip" onClick={() => { track.stop(); onView(id); setTimeout(() => setFov(Math.round((rig()?.get().fov ?? fov) * 10) / 10), 60) }}>{t(VIEW_LABEL[id])}</button>)}
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={helpers} onChange={(e) => setHelpers(e.target.checked)} />
          {t('Mostrar ayudas de edición (ejes y aro de selección)')}
        </label>
        <div className="fine-title">{t('Un campo de visión pequeño acerca (teleobjetivo); uno grande abre el plano. Las vistas de fábrica lo reajustan.')}</div>
      </Section>

      <Section title={t('Recorrido')}>
        <div className="fine-title">{t('Una lista de planos: la cámara vuela a cada encuadre y se queda un tiempo.')}</div>
        {cam.track.map((e, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 3, padding: '2px 4px', borderRadius: 6,
            background: track.playing && track.index === i ? 'rgba(106,168,255,0.18)' : 'transparent' }}>
            <select value={e.shot} style={{ flex: 1, minWidth: 0 }} onChange={(ev) => setEntry(i, { shot: ev.target.value })}>
              {cam.shots.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <Ms value={e.move} title={t('Milisegundos que tarda en llegar')} onChange={(v) => setEntry(i, { move: v })} />
            <Ms value={e.hold} title={t('Milisegundos que se queda')} onChange={(v) => setEntry(i, { hold: v })} />
            <button className="chip" style={ICON_BTN} disabled={i === 0} onClick={() => moveEntry(i, -1)}>↑</button>
            <button className="chip" style={ICON_BTN} disabled={i === cam.track.length - 1} onClick={() => moveEntry(i, 1)}>↓</button>
            <button className="chip" style={ICON_BTN} onClick={() => editTrack((t) => t.filter((_, k) => k !== i))}>✕</button>
          </div>
        ))}
        {cam.track.length > 0 && <div className="fine-title">{t('Cada fila: encuadre · llegada (ms) · espera (ms) · {s} s en total', { s: (total / 1000).toFixed(1) })}</div>}
        <div className="chips">
          <button className="chip on" disabled={!cam.shots.length || cam.track.length >= MAX_TRACK}
            onClick={() => editTrack((t) => [...t, { shot: sel ?? cam.shots[cam.shots.length - 1].id, move: cam.move, hold: 1000 }])}>{t('+ Añadir plano')}</button>
          <button className="chip" disabled={!cam.track.length} onClick={() => editTrack(() => [])}>{t('Vaciar')}</button>
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={cam.loop} onChange={(e) => { track.stop(); setCam((c) => ({ ...c, loop: e.target.checked })) }} />
          {t('Repetir en bucle')}
        </label>
        <div className="chips" style={{ marginTop: 6 }}>
          <button className={'chip' + (track.playing ? ' on' : '')} disabled={!cam.track.length}
            onClick={() => (track.playing ? track.stop() : track.play(cam.shots, cam.track, cam.loop))}>
            {track.playing ? t('⏸ Parar cámara') : t('▶ Reproducir cámara')}
          </button>
        </div>
      </Section>

      <Section title={t('Escena completa')}>
        <div className="fine-title">{t('Lanza a la vez la secuencia de cada avatar y el recorrido de la cámara, como una toma.')}</div>
        <div className="chips">
          <button className="chip on" disabled={!scene.canPlay} onClick={scene.play}>{t('▶ Reproducir escena')}</button>
          <button className="chip" onClick={scene.stop}>{t('⏹ Parar todo')}</button>
        </div>
        <div className="fine-title">{t('Las secuencias y la cámara empiezan a la vez pero no están sincronizadas si duran distinto.')}</div>
      </Section>
    </>
  )
}
