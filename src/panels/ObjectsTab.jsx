import BuildLogSection from './BuildLogSection.jsx'
import Library from '../ui/Library.jsx'
import { useRef, useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import { downloadJson, readJsonFile } from '../state/storage.js'
import {
  OBJECT_CATS, OBJECT_TYPES, MAX_OBJECTS, SCALE_MIN, SCALE_MAX, LIFT_MAX,
  createObject, cloneObject, hasParams, isPiece, makePiece, ungroupPiece, sanitizeObjects, nextId, MAX_PIECE_ITEMS,
} from '../objects.js'

/** Nombre visible de un objeto: «Banco 2» (el número cuenta los del mismo tipo). */
const nameOf = (list, o) => {
  const same = list.filter((q) => q.type === o.type)
  return (isPiece(o) ? o.piece.name : OBJECT_TYPES[o.type].label) + ' ' + (same.indexOf(o) + 1)
}

/** Pestaña «Objetos»: lo que hay en el espacio 3D además del piso (spec: docs/derecha/mundo/objetos.md §7). */
export default function ObjectsTab({ build, objects, setObjects, sel, setSel, marked = [], setMarked = () => {}, floorSize }) {
  const [cat, setCat] = useState('structures')
  const [pieceName, setPieceName] = useState('Mi edificio')
  const [pieceMsg, setPieceMsg] = useState('')
  const [speed, setSpeed] = useState(1)           // registro de construcción (BuildLogSection)
  const [logName, setLogName] = useState('construccion')
  const [logMsg, setLogMsg] = useState('')
  const fileRef = useRef(null)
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

  // ── piezas (grupos guardables) ──
  const group = () => {
    const p = makePiece(objects, marked, pieceName)
    if (!p) return
    setObjects((l) => [...l.filter((o) => !marked.includes(o.id)), p]); setSel(p.id); setMarked([])
    setPieceMsg(`Pieza «${p.piece.name}» con ${p.piece.items.length} objetos.`)
  }
  const ungroup = () => {
    if (!cur || !isPiece(cur)) return
    const items = ungroupPiece(objects, cur)
    if (objects.length - 1 + items.length > MAX_OBJECTS) { setPieceMsg(`No caben: la escena pasaría de ${MAX_OBJECTS} objetos.`); return }
    setObjects((l) => [...l.filter((o) => o.id !== cur.id), ...items]); setSel(null); setMarked([])
  }
  const savePiece = () => downloadJson((cur.piece.name || 'pieza') + '.json', { v: 2, type: 'piece', name: cur.piece.name, items: cur.piece.items })
  const loadPiece = (e) => readJsonFile(e, (obj) => {
    const items = sanitizeObjects(obj?.items, MAX_PIECE_ITEMS, false)
    if (obj?.type !== 'piece' || !items.length) { setPieceMsg('Ese archivo no es una pieza.'); return }
    if (objects.length >= MAX_OBJECTS) { setPieceMsg(`La escena ya tiene ${MAX_OBJECTS} objetos.`); return }
    const [p] = sanitizeObjects([{ type: 'piece', x: objects.length % 2 ? -14 : 14, y: 10, piece: { name: obj.name, items } }])
    const piece = { ...p, id: nextId(objects) }
    setObjects((l) => [...l, piece]); setSel(piece.id); setPieceMsg(`Pieza «${piece.piece.name}» cargada.`)
  }, () => setPieceMsg('Archivo no válido.'))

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
        <div className="fine-title">{objects.length === 0 ? 'La escena no tiene objetos.' : `${objects.length} de ${MAX_OBJECTS} objetos. Pulsa uno para seleccionarlo; con Mayús marcas varios para agruparlos.`}</div>
        <div className="chips">
          {objects.map((o) => (
            <button key={o.id} className={'chip' + (o.id === sel || marked.includes(o.id) ? ' on' : '')}
              style={o.visible ? undefined : { opacity: 0.5 }}
              onClick={(e) => {
                if (e.shiftKey) { setSel(o.id); setMarked((m) => (m.includes(o.id) ? m.filter((x) => x !== o.id) : [...m, o.id])) }
                else { setSel(o.id === sel ? null : o.id); setMarked([]) }
              }}>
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

      <BuildLogSection build={build} ui={{ speed, setSpeed, name: logName, setName: setLogName, msg: logMsg, setMsg: setLogMsg }} />

      <Section title="Piezas">
        <div className="fine-title">Agrupa varios objetos en una pieza: cuenta como 1, se mueve y gira entera y se guarda en un archivo para otras escenas.</div>
        <input value={pieceName} onChange={(e) => setPieceName(e.target.value)} maxLength={40} placeholder="Nombre de la pieza" style={{ width: '100%', marginBottom: 6 }} />
        <div className="chips">
          <button className="chip" disabled={marked.length < 2} onClick={group}>Agrupar marcados ({marked.length})</button>
          <button className="chip" disabled={!cur || !isPiece(cur)} onClick={ungroup}>Desagrupar</button>
          <button className="chip" disabled={!cur || !isPiece(cur)} onClick={savePiece}>Guardar pieza…</button>
          <button className="chip" onClick={() => fileRef.current?.click()}>Cargar pieza…</button>
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={loadPiece} />
        <Library kind="piece" onPick={loadPiece} />
        {pieceMsg && <div className="fine-title">{pieceMsg}</div>}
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
          {isPiece(cur) ? <div className="fine-title">Pieza de {cur.piece.items.length} objetos. Para cambiar el contenido, desagrúpala y vuelve a agrupar.</div> : (<>
          <div className="fine-title">Colores</div>
          {Object.entries(OBJECT_TYPES[cur.type].colors).map(([k, [label]]) => (
            <ColorRow key={k} label={label} value={cur[k]} onChange={(v) => upd({ [k]: v })} />
          ))}</>)}
          {!isPiece(cur) && hasParams(cur.type) && (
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
