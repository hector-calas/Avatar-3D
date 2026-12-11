/** Aviso de los paneles que editan «el avatar seleccionado» cuando la escena no tiene ninguno (docs/izquierda/elenco/avatares.md). */
export default function NoAvatar({ onGoCast }) {
  return (
    <div className="no-avatar" style={{ padding: 16, fontSize: 13, lineHeight: 1.5, opacity: 0.85 }}>
      <p style={{ margin: '0 0 10px' }}>No hay ningún avatar en la escena.</p>
      <p style={{ margin: '0 0 12px' }}>Este panel edita el avatar seleccionado. Añade uno en la pestaña <b>Avatares</b>.</p>
      {onGoCast && <button className="chip on" onClick={onGoCast}>Ir a Avatares</button>}
    </div>
  )
}
