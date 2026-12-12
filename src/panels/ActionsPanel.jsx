import Section from '../ui/Section.jsx'
import { GESTURES } from '../gestures.js'
import { MAX_ROUTE } from '../state/avatarState.js'
import Slider from '../ui/Slider.jsx'

import { t, N_ } from '../i18n.js'
/** Pestaña «Acciones»: movimientos que el avatar hace por sí mismo en el tiempo (caminar, correr, saltar), a diferencia de una postura, que es una pose fija. */
export default function ActionsPanel({ a, S, patch, markRoute, setMarkRoute, showRoute, setShowRoute, onGesture, others = [], walkKeys, setWalkKeys }) {
  const route = a.route || []
  const going = !!a.routing && a.walking
  const goAs = (gait) => { setMarkRoute(false); patch({ routing: true, routeI: 0, gait, walking: true }) }
  const clearRoute = () => patch({ route: [], routeI: 0, routing: false, walking: false })
  return (
    <>
      <Section title={t('Caminar, correr y saltar')}>
        <div className="chips">
          {[['walk', N_('Caminar')], ['jog', N_('Trotar')], ['run', N_('Correr')], ['sneak', N_('Sigiloso')]].map(([g, label]) => {
            const on = a.walking && a.gait === g
            return <button key={g} className={'chip' + (on ? ' on' : '')} onClick={() => { if (on) S.walking(false); else { S.gait(g); S.walking(true) } }}>{on ? t('■ Parar') : '▶ ' + t(label)}</button>
          })}
        </div>
        <div className="chips" style={{ marginTop: 6 }}>
          <button className="chip" onClick={() => S.jump(Date.now())}>{t('▶ Saltar')}</button>
        </div>
        <Slider label={t('Velocidad')} value={a.walkSpeed} onChange={S.walkSpeed} min={0.3} max={2} step={0.05} unit="×" />
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={!!walkKeys} onChange={(e) => setWalkKeys(e.target.checked)} />
          {t('Controlar con el teclado')}
        </label>
        <div className="fine-title"><b>W</b> / <b>↑</b> {t('caminar')} · <b>{t('Mayús')}</b> + <b>W</b> {t('correr')} · <b>{t('Espacio')}</b> {t('saltar')} · <b>A</b> <b>D</b> / <b>←</b> <b>→</b> {t('girar')}</div>
      </Section>
      <Section title={t('Gestos')}>
        <div className="chips">
          <button className="chip" onClick={() => patch({ waving: true, waveMode: 'ciclos', waveCycles: 3 })}>{t('Saludar')}</button>
          {Object.entries(GESTURES).filter(([, g]) => g.group === 'gesto').map(([k, g]) => <button key={k} className="chip" onClick={() => onGesture(k)}>{t(g.label)}</button>)}
        </div>
        <div className="fine-title">{t('Cada gesto parte de la postura actual y vuelve a ella al terminar.')}</div>
      </Section>
      <Section title={t('Posiciones')}>
        <div className="chips">
          {Object.entries(GESTURES).filter(([, g]) => g.group === 'posición').map(([k, g]) => <button key={k} className="chip" onClick={() => onGesture(k)}>{t(g.label)}</button>)}
          <button className="chip" onClick={() => onGesture('rise')}>{t(GESTURES.rise.label)}</button>
        </div>
        <div className="fine-title">{t('Se quedan así hasta pulsar «Levantarse» (que deja la postura de reposo).')}</div>
      </Section>
      <Section title={t('Girarse hacia')}>
        <div className="chips">
          {others.map((o) => <button key={o.id} className="chip" onClick={() => patch({ turnTo: { x: o.x, y: o.y } })}>{o.name || 'Avatar ' + o.id}</button>)}
          <button className="chip" onClick={() => patch({ turnTo: { x: 0, y: 0 } })}>{t('Centro (0, 0)')}</button>
          {route.length > 0 && <button className="chip" onClick={() => patch({ turnTo: { ...route[0] } })}>{t('Punto 1 de la ruta')}</button>}
        </div>
        <div className="fine-title">{t('Gira en el sitio hasta mirar a ese punto (a 240° por segundo como mucho). Mira a donde estaba el otro avatar en el momento de pulsar.')}</div>
      </Section>
      <Section title={t('Ruta (ir a puntos)')}>
        <div className="chips">
          <button className={'chip' + (markRoute ? ' on' : '')} disabled={route.length >= MAX_ROUTE && !markRoute} onClick={() => setMarkRoute(!markRoute)}>{markRoute ? t('■ Terminar de marcar') : t('◎ Marcar puntos en el suelo')}</button>
        </div>
        <div className="fine-title">{markRoute ? t('Haz clic en el suelo para añadir puntos') : t('Pulsa y haz clic en el suelo')} · {t('{n} de {max}', { n: route.length, max: MAX_ROUTE })}</div>
        {route.length > 0 && (
          <div className="route-list">
            {route.map((p, i) => (
              <div key={i} className={'route-row' + (going && i === a.routeI ? ' on' : '')}>
                <b>{i + 1}</b><span>({p.x}, {p.y})</span>
                <button className="mini" title={t('Quitar')} onClick={() => patch({ route: route.filter((_, j) => j !== i), routeI: 0 })}>✕</button>
              </div>
            ))}
          </div>
        )}
        <div className="chips" style={{ marginTop: 6 }}>
          <button className="chip" onClick={() => clearRoute()} disabled={!route.length}>{t('Vaciar')}</button>
          {going
            ? <button className="chip on" onClick={() => patch({ walking: false, routing: false, routeI: 0 })}>{t('■ Parar')}</button>
            : [['walk', N_('Caminar')], ['run', N_('Correr')]].map(([g, label]) => <button key={g} className="chip" disabled={!route.length} onClick={() => goAs(g)}>{t('▶ {accion} la ruta', { accion: t(label) })}</button>)}
        </div>
        <label className="check" style={{ marginTop: 6 }}>
          <input type="checkbox" checked={!!a.routeLoop} onChange={(e) => patch({ routeLoop: e.target.checked })} />
          {t('Repetir en bucle')}
        </label>
        <label className="check">
          <input type="checkbox" checked={!!showRoute || markRoute} disabled={markRoute} onChange={(e) => setShowRoute(e.target.checked)} />
          {t('Mostrar la trayectoria')}
        </label>
        <div className="fine-title">{t('Para al llegar al último punto (a 0,3 u). La tecla W o «Parar» la cancelan.')}</div>
      </Section>
    </>
  )
}
