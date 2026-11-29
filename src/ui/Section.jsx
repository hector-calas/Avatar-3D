import { useState } from 'react'

/** Bloque plegable de la barra lateral. */
export default function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="section">
      <button className="section-head" onClick={() => setOpen((v) => !v)}>
        <span>{title}</span>
        <span className="section-arrow">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="section-body">{children}</div>}
    </div>
  )
}
