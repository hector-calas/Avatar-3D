import { createContext, useContext, useState } from 'react'

import { t } from '../i18n.js'
const AccordionCtx = createContext(null)

/** Agrupa los bloques de una pestaña: todos empiezan cerrados (salvo `initial`, el título de uno abierto) y solo uno está abierto a la vez. */
export function Accordion({ children, initial = null }) {
  const [openTitle, setOpenTitle] = useState(initial)
  return <AccordionCtx.Provider value={{ openTitle, setOpenTitle }}>{children}</AccordionCtx.Provider>
}

/** Bloque plegable de la barra lateral. Dentro de un `Accordion` se comporta como acordeón. */
export default function Section({ title, children, defaultOpen = true }) {
  const acc = useContext(AccordionCtx)
  const [localOpen, setLocalOpen] = useState(defaultOpen)
  const open = acc ? acc.openTitle === title : localOpen
  const toggle = () => (acc ? acc.setOpenTitle(open ? null : title) : setLocalOpen((v) => !v))
  return (
    <div className="section">
      <button className="section-head" onClick={toggle}>
        <span>{t(title)}</span>
        <span className="section-arrow">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="section-body">{children}</div>}
    </div>
  )
}
