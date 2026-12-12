import { paramDefs, isVisible } from './backgrounds.js'

import { t } from './i18n.js'
/** Panel de parámetros generado desde una tabla (la del tipo de fondo, o `defs` para otros catálogos, como el piso). */
export default function BackgroundPanel({ type, params, onChange, defs: given }) {
  const defs = given ?? paramDefs(type)
  const set = (key, value) => onChange({ ...params, [key]: value })

  return (
    <>
      {Object.entries(defs).filter(([, d]) => isVisible(d, params)).map(([key, d]) => {
        const v = params[key] ?? d.default
        if (d.type === 'range') {
          return (
            <label key={key} className="row">
              <span>{t(d.label)}</span>
              <input type="range" min={d.min} max={d.max} step={d.step ?? 0.01} value={v}
                onChange={(e) => set(key, +e.target.value)} />
              <output>{(+v).toFixed((d.step ?? 0.01) >= 1 ? 0 : 2)}</output>
            </label>
          )
        }
        if (d.type === 'color') {
          return (
            <label key={key} className="row">
              <span>{t(d.label)}</span>
              <input type="color" value={v} onChange={(e) => set(key, e.target.value)} />
              <output>{v}</output>
            </label>
          )
        }
        if (d.type === 'bool') {
          return (
            <label key={key} className="check">
              <input type="checkbox" checked={!!v} onChange={(e) => set(key, e.target.checked)} />
              {t(d.label)}
            </label>
          )
        }
        if (d.type === 'select') {
          return (
            <div key={key}>
              <div className="fine-title">{t(d.label)}</div>
              <div className="chips">
                {d.options.map((o) => (
                  <button key={o} className={'chip' + (v === o ? ' on' : '')} onClick={() => set(key, o)}>
                    {t(d.optionLabels?.[o] ?? o)}
                  </button>
                ))}
              </div>
            </div>
          )
        }
        return null
      })}
    </>
  )
}
