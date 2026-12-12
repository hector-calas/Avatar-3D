import { t } from '../i18n.js'

/** Chips de un catálogo { id: { label } } con uno seleccionado. */
export default function CatalogChips({ catalog, value, onPick }) {
  return (
    <div className="chips">
      {Object.entries(catalog).map(([id, n]) => (
        <button key={id} className={'chip' + (value === id ? ' on' : '')} onClick={() => onPick(id)}>
          {t(n.label)}
        </button>
      ))}
    </div>
  )
}

/** Fila con selector de color. */
export function ColorRow({ label, value, onChange, disabled = false }) {
  return (
    <label className={'row' + (disabled ? ' off' : '')}>
      <span>{t(label)}</span>
      <input type="color" value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
      <output>{value}</output>
    </label>
  )
}
