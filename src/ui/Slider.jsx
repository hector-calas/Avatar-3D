
import { t } from '../i18n.js'/**
 * Deslizador con etiqueta y valor. `unit` se añade al valor (p. ej. '°'); `digits` fija los
 * decimales (por defecto 2 si el paso es < 1, y 0 si no); `format` sustituye al formato.
 */
export default function Slider({
  label, value, onChange, min = 0, max = 1, step = 0.01,
  unit = '', digits, format, disabled = false, style,
}) {
  const d = digits ?? (step < 1 ? 2 : 0)
  return (
    <label className={'row' + (disabled ? ' off' : '')} style={style}>
      <span>{t(label)}</span>
      <input type="range" min={min} max={max} step={step} value={value} disabled={disabled}
        onChange={(e) => onChange(+e.target.value)} />
      <output>{format ? format(value) : value.toFixed(d) + unit}</output>
    </label>
  )
}

/**
 * Lista de deslizadores ligados a campos del estado del avatar.
 * items: [etiqueta, clave, min, max, paso, unidad?]
 */
export function AvatarSliders({ a, S, items }) {
  return items.map(([label, key, min, max, step, unit]) => (
    <Slider key={key} label={label} value={a[key]} onChange={S[key]}
      min={min} max={max} step={step} unit={unit} />
  ))
}
