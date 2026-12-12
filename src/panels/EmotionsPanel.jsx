import { useMemo, useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { PARAM_DEFS } from '../emotions.js'
import { REACTIONS } from '../reactions.js'
import { roundPose } from '../state/useEmotions.js'

import { t } from '../i18n.js'
/** Pestaña «Emociones»: emociones, reacciones, control directo de los parámetros y JSON de la pose. */
export default function EmotionsPanel({ emo }) {
  const [newName, setNewName] = useState('')
  const [json, setJson] = useState('')
  const [jsonError, setJsonError] = useState('')

  const groups = useMemo(() => {
    const g = {}
    PARAM_DEFS.forEach((d) => (g[d.group] ||= []).push(d))
    return Object.entries(g)
  }, [])

  const save = () => { emo.saveCustom(newName); setNewName('') }
  const showJson = () => { setJsonError(''); setJson(JSON.stringify(roundPose(emo.pose), null, 2)) }
  const applyJson = () => {
    try { emo.loadPose(JSON.parse(json)); setJsonError('') } catch { setJsonError('JSON no válido') }
  }

  return (
    <>
      <Section title={t('Emociones')}>
        <div className="chips">
          {Object.entries(emo.library).map(([id, e]) => (
            <span key={id} className="chipwrap">
              <button className={'chip' + (emo.emotionId === id ? ' on' : '')} onClick={() => emo.pickEmotion(id)}>
                {t(e.label)}
              </button>
              {id.startsWith('custom-') && (
                <button className="x" title={t('Eliminar')} onClick={() => emo.deleteCustom(id)}>×</button>
              )}
            </span>
          ))}
        </div>
        <Slider label={t('Intensidad')} value={emo.intensity} onChange={emo.changeIntensity} min={0} max={1.4} step={0.05}
          format={(v) => Math.round(v * 100) + '%'} />
        <div className="save">
          <input type="text" placeholder={t('Guardar como…')} value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && save()} />
          <button className="chip on" onClick={save} disabled={!newName.trim()}>{t('Guardar')}</button>
        </div>
      </Section>

      <Section title={t('Reacciones')} defaultOpen={false}>
        <div className="chips">
          {REACTIONS.map((r) => (
            <button key={r.id} className={'chip' + (emo.running === r.id ? ' on' : '')}
              onClick={() => emo.runReaction(r)}>
              {t(r.label)}
            </button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" checked={emo.speaking} onChange={(e) => emo.setSpeaking(e.target.checked)} />
          {t('Hablando')}
        </label>
      </Section>

      <Section title={t('Control directo')} defaultOpen={false}>
        {groups.map(([group, defs]) => (
          <div key={group} className="param-group">
            <div className="param-group-title">{t(group)}</div>
            {defs.map((d) => (
              <Slider key={d.key} label={t(d.label)} value={emo.pose[d.key]}
                onChange={(v) => emo.setParam(d.key, v)} min={d.min} max={d.max} step={0.01} />
            ))}
          </div>
        ))}
      </Section>

      <Section title={t('JSON de la pose')} defaultOpen={false}>
        <div className="json">
          <button className="chip" onClick={showJson}>{t('Ver pose actual')}</button>
          <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={9} spellCheck={false} />
          <button className="chip" onClick={applyJson} disabled={!json.trim()}>{t('Aplicar')}</button>
          {jsonError && <span className="err">{jsonError}</span>}
        </div>
      </Section>
    </>
  )
}
