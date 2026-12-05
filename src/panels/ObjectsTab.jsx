import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import {
  OBJECT_CATS, OBJECT_TYPES, MAX_OBJECTS, SCALE_MIN, SCALE_MAX, LIFT_MAX,
  createObject, cloneObject, hasParams,
} from '../objects.js'

/** Nombre visible de un objeto: «Banco 2» (el número cuenta los del mismo tipo). */
const nameOf = (list, o) => {
  const same = list.filter((q) => q.type === o.type)
  return OBJECT_TYPES[o.type].label + ' ' + (same.indexOf(o) + 1)
}

/** Pestaña «Objetos»: lo que hay en el espacio 3D además del piso (spec: docs/specs/OBJETOS.md §7). */
export default function ObjectsTab({ objects, setObjects, sel, setSel, floorSize }) {
  const [cat, setCat] = useState('structures')
  const types = Object.entries(OBJECT_TYPES).filter(([, t]) => t.cat === cat)
  const cur = objects.find((o) => o.id === sel)
  const range = Math.max(10, floorSize)

  const add = (typeId) => {
    if (objects.length >= MAX_OBJECTS) return
    const o = createObject(typeId, objects)
    setObjects((l) => [...l, o]); setSel(o.id)
  }
  const upd = (patch) => setObjects((l) => l.map((o) => (o.id === sel ? { ...o, ...patch } : o)))
  const dup = () => {
    if (!cur || objects.length >= MAX_OBJECTS) return
    const c = cloneObject(cur, objects)
    setObjects((l) => [...l, c]); setSel(c.id)
  }
  const del = () => { setObjects((l) => l.filter((o) => o.id !== sel)); setSel(null) }

  return (
    <>
      <Section title="Añadir">
        <div className="chips" role="tablist" style={{ marginBottom: 6 }}>
          {Object.entries(OBJECT_CATS).map(([id, c]) => (
            <button key={id} role="tab" aria-selected={cat === id}
              className={'chip' + (cat === id ? ' on' : '')} onClick={() => setCat(id)}>{c.label}</button>
          ))}
        </div>
        {types.length ? (
          <div className="chips">
            {types.map(([id, t]) => (
              <button key={id} className="chip" onClick={() => add(id)}>+ {t.label}</button>
            ))}
          </div>
        ) : (
          <div className="fine-title">Todavía no hay tipos en esta categoría.</div>
        )}
        <div className="fine-title">Cada objeto aparece junto al avatar. Hasta {MAX_OBJECTS} objetos por escena.</div>
      </Section>

      {/* los títulos de sección son fijos: el acordeón identifica la sección abierta por su título */}
      <Section title="En la escena">
        <div className="fine-title">{objects.length === 0 ? 'La escena no tiene objetos.' : `${objects.length} de ${MAX_OBJECTS} objetos. Pulsa uno para seleccionarlo.`}</div>
        <div className="chips">
          {objects.map((o) => (
            <button key={o.id} className={'chip' + (o.id === sel ? ' on' : '')}
              style={o.visible ? undefined : { opacity: 0.5 }} onClick={() => setSel(o.id === sel ? null : o.id)}>
              {nameOf(objects, o)}
            </button>
          ))}
        </div>
        {cur && (
          <div className="chips" style={{ marginTop: 8 }}>
            <button className="chip" onClick={() => upd({ visible: !cur.visible })}>{cur.visible ? 'Ocultar' : 'Mostrar'}</button>
            <button className="chip" onClick={dup}>Duplicar</button>
            <button className="chip" onClick={del}>Borrar</button>
          </div>
        )}
        {objects.length > 0 && (
          <button className="chip" style={{ marginTop: 8 }} onClick={() => { setObjects([]); setSel(null) }}>Quitar todos</button>
        )}
      </Section>

      {cur && (
        <Section title="Ficha">
          <div className="fine-title">{nameOf(objects, cur)}</div>
          <Slider label="X (derecha)" value={cur.x} onChange={(x) => upd({ x })} min={-range} max={range} step={0.1} />
          <Slider label="Y (hacia dentro)" value={cur.y} onChange={(y) => upd({ y })} min={-range} max={range} step={0.1} />
          <Slider label="Giro" value={cur.yaw} onChange={(yaw) => upd({ yaw })} min={-180} max={180} step={1} unit="°" />
          <Slider label="Tamaño" value={cur.scale} onChange={(scale) => upd({ scale })} min={SCALE_MIN} max={SCALE_MAX} step={0.05}
            format={(v) => Math.round(v * 100) + '%'} />
          <Slider label="Altura sobre el suelo" value={cur.lift} onChange={(lift) => upd({ lift })} min={0} max={LIFT_MAX} step={0.1} />
          <button className="chip" disabled={cur.lift === 0} onClick={() => upd({ lift: 0 })}>Apoyar en el suelo</button>
          <div className="fine-title">Colores</div>
          {Object.entries(OBJECT_TYPES[cur.type].colors).map(([k, [label]]) => (
            <ColorRow key={k} label={label} value={cur[k]} onChange={(v) => upd({ [k]: v })} />
          ))}
          {hasParams(cur.type) && (
            <>
              <div className="fine-title">Forma</div>
              <BackgroundPanel defs={OBJECT_TYPES[cur.type].params} params={cur.params}
                onChange={(params) => upd({ params })} />
            </>
          )}
        </Section>
      )}
    </>
  )
}
