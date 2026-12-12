import BuildLogSection from './BuildLogSection.jsx'
import Library from '../ui/Library.jsx'
import { useRef, useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import { downloadJson, readJsonFile } from '../state/storage.js'
import { newUid } from '../state/useInventory.js'
import {
  OBJECT_CATS, OBJECT_TYPES, MAX_OBJECTS, SCALE_MIN, SCALE_MAX, LIFT_MAX, POS_MAX,
  createObject, keepOffFloor, cloneObject, hasParams, isPiece, isStatue, makePiece, ungroupPiece, sanitizeObjects, nextId, MAX_PIECE_ITEMS,
} from '../objects.js'

import { t } from '../i18n.js'
/** Nombre visible de un objeto: «Banco 2» (el número cuenta los del mismo tipo). */
const nameOf = (list, o) => {
  const same = list.filter((q) => q.type === o.type)
  return (isPiece(o) ? o.piece.name : isStatue(o) ? (o.statue.actor.name?.trim() ? 'Estatua ' + o.statue.actor.name.trim() : 'Estatua') : OBJECT_TYPES[o.type].label) + ' ' + (same.indexOf(o) + 1)
}

/** Pestaña «Objetos»: lo que hay en el espacio 3D además del piso (spec: docs/derecha/mundo/objetos.md §7). */
const STATUS_TXT = {
  cargando: 'Cargando el inventario del servidor…',
  ok: 'Inventario guardado en el servidor.',
  pendiente: 'Guardando en el servidor…',
  'sin-servidor': 'Sin conexión con el servidor: tus islas se guardan en este navegador y se enviarán solas al volver la conexión.',
}

export default function ObjectsTab({ build, objGravity = true, onToggleGravity = () => {}, onAnimate, objects, setObjects, sel, setSel, marked = [], setMarked = () => {}, floorSize, floorShape, arsenal = [], setArsenal = () => {}, arsenalStatus = 'ok' }) {
  const [cat, setCat] = useState('structures')
  const [pieceName, setPieceName] = useState('Mi edificio')
  const [pieceMsg, setPieceMsg] = useState('')
  const [speed, setSpeed] = useState(1)           // registro de construcción (BuildLogSection)
  const [logName, setLogName] = useState('construccion')
  const [logMsg, setLogMsg] = useState('')
  const fileRef = useRef(null)
  const types = Object.entries(OBJECT_TYPES).filter(([, t]) => t.cat === cat)
  const cur = objects.find((o) => o.id === sel)
  const rest = cur?.type === 'island' ? -cur.params.thick : 0   // altura «en el suelo»: la isla, con su cara superior a ras del piso
  const range = cur && OBJECT_TYPES[cur.type]?.motion && floorSize >= 36 ? POS_MAX : 40   // el piso más grande tiene radio 40: el control llega hasta el borde del mayor piso y las islas pueden estar sobre el vacío

  // ── arsenal: las islas capturadas (lo único que da islas; no se crean libremente) ──
  const [arsMsg, setArsMsg] = useState('')
  const arsRef = useRef(null)
  const place = (it) => {
    if (objects.length >= MAX_OBJECTS) { setArsMsg(`La escena ya tiene ${MAX_OBJECTS} objetos.`); return }
    const base = createObject('island', objects, floorSize)
    // nace con la cara superior al nivel del piso (lift = −grosor) y quieta: lo que se ponga encima no se queda atrás ni queda enterrado
    const o = keepOffFloor({ ...base, lift: -it.params.thick, color: it.color, color2: it.color2, ref: { uid: it.uid, ...(it.creator ? { creator: it.creator } : {}), ...(it.owner ? { owner: it.owner } : {}) }, params: { ...it.params, moves: false } }, floorSize, floorShape)
    setObjects((l) => [...l, o]); setArsenal((l) => l.filter((q) => q.uid !== it.uid)); setSel(o.id); setArsMsg('')
  }
  const saveArsenal = () => downloadJson('arsenal.json', { v: 1, type: 'arsenal', items: arsenal.map(({ params, color, color2 }) => ({ type: 'island', params, color, color2 })) })
  const loadArsenal = (e) => readJsonFile(e, (obj) => {
    if (obj?.type !== 'arsenal') { setArsMsg('Ese archivo no es un arsenal.'); return }
    const items = sanitizeObjects(obj.items).filter((o) => o.type === 'island')
    setArsenal((l) => [...l, ...items.map((o) => ({ uid: newUid(), params: o.params, color: o.color, color2: o.color2 }))])
    setArsMsg(`${items.length} islas cargadas.`)
  }, () => setArsMsg('Archivo no válido.'))

  const add = (typeId) => {
    if (objects.length >= MAX_OBJECTS) return
    const o = keepOffFloor(createObject(typeId, objects, floorSize), floorSize, floorShape)
    setObjects((l) => [...l, o]); setSel(o.id)
  }
  const upd = (patch) => setObjects((l) => l.map((o) => (o.id === sel ? keepOffFloor({ ...o, ...patch }, floorSize, floorShape) : o)))
  const dup = () => {
    if (!cur || cur.type === 'island' || objects.length >= MAX_OBJECTS) return   // una isla no se duplica: solo las capturadas
    const c = cloneObject(cur, objects)
    setObjects((l) => [...l, c]); setSel(c.id)
  }
  const del = () => {
    if (cur?.type === 'island') setArsenal((l) => [...l, { uid: cur.ref?.uid ?? newUid(), ...(cur.ref?.creator ? { creator: cur.ref.creator } : {}), ...(cur.ref?.owner ? { owner: cur.ref.owner } : {}), params: { ...cur.params }, color: cur.color, color2: cur.color2 }])   // quitar una isla la devuelve al arsenal
    setObjects((l) => l.filter((o) => o.id !== sel)); setSel(null)
  }

  // ── piezas (grupos guardables) ──
  const group = () => {
    const ids = marked.filter((id) => !isStatue(objects.find((o) => o.id === id)))   // las estatuas no se agrupan
    const p = makePiece(objects, ids, pieceName)
    if (!p) return
    setObjects((l) => [...l.filter((o) => !ids.includes(o.id)), p]); setSel(p.id); setMarked([])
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
      <Section title={t('Añadir')}>
        <div className="chips" role="tablist" style={{ marginBottom: 6 }}>
          {Object.entries(OBJECT_CATS).map(([id, c]) => (
            <button key={id} role="tab" aria-selected={cat === id}
              className={'chip' + (cat === id ? ' on' : '')} onClick={() => setCat(id)}>{t(c.label)}</button>
          ))}
        </div>
        {types.length ? (
          <div className="chips">
            {types.map(([id, ty]) => id === 'island' ? (
              // la isla no se crea: sale del arsenal (solo hay las capturadas)
              <button key={id} className="chip" disabled={!arsenal.length} onClick={() => place(arsenal[0])}>+ {t(ty.label)} ×{arsenal.length}</button>
            ) : (
              <button key={id} className="chip" onClick={() => add(id)}>+ {t(ty.label)}</button>
            ))}
          </div>
        ) : (
          <div className="fine-title">{t('Todavía no hay tipos en esta categoría.')}</div>
        )}
        <div className="fine-title">{t('Cada objeto aparece junto al avatar. Hasta {max} objetos por escena.', { max: MAX_OBJECTS })}{cat === 'floating' ? t(' Las islas no se crean: hay que capturarlas (Entorno → Islas del vacío) y salen del arsenal.') : ''}</div>
      </Section>

      <Section title={t('Arsenal')}>
        <div className="fine-title">{arsenal.length ? `${arsenal.length} islas capturadas. «Colocar» la pone fuera del piso, sobre el vacío; quitar una isla de la escena la devuelve aquí.` : t('Sin islas. Acércate a una isla que pase al alcance de un salto y mantén C para capturarla.')}</div>
        <div className="fine-title" style={{ color: arsenalStatus === 'ok' ? undefined : '#e0a040' }}>{t(STATUS_TXT[arsenalStatus]) ?? ''}</div>
        <div className="chips">
          {arsenal.map((it) => (
            <button key={it.uid} className="chip" onClick={() => place(it)}>
              {t('Colocar isla')} {it.params.shape === 'square' ? `${it.params.size.toFixed(1)} × ${it.params.size.toFixed(1)}` : `Ø ${it.params.size.toFixed(1)}`}{it.params.moves ? t(' · se mueve') : ''}
            </button>
          ))}
        </div>
        <div className="chips" style={{ marginTop: 6 }}>
          <button className="chip" disabled={!arsenal.length} onClick={saveArsenal}>{t('Guardar arsenal…')}</button>
          <button className="chip" onClick={() => arsRef.current?.click()}>{t('Cargar arsenal…')}</button>
        </div>
        <input ref={arsRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={loadArsenal} />
        {arsMsg && <div className="fine-title">{arsMsg}</div>}
      </Section>

      {/* los títulos de sección son fijos: el acordeón identifica la sección abierta por su título */}
      <Section title={t('En la escena')}>
        <label className="check" title={t('Apagada, nada cae: puedes montar piezas en el aire. Al encenderla caerá lo que no tenga apoyo (salvo lo marcado «Fijo»).')}>
          <input type="checkbox" checked={objGravity} onChange={(e) => onToggleGravity(e.target.checked)} />
          {t('Gravedad de los objetos')}
        </label>
        <div className="fine-title">{objects.length === 0 ? t('La escena no tiene objetos.') : `${objects.length} de ${MAX_OBJECTS} objetos. Pulsa uno para seleccionarlo; con Mayús marcas varios para agruparlos.`}</div>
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
            <button className="chip" onClick={() => upd({ visible: !cur.visible })}>{cur.visible ? t('Ocultar') : t('Mostrar')}</button>
            {!isStatue(cur) && cur.type !== 'island' && <button className={'chip' + (cur.fixed ? ' on' : '')} title={t('Un objeto fijo no cae aunque no tenga nada debajo (un avión volando, un letrero colgado)')} onClick={() => upd({ fixed: cur.fixed ? undefined : true })}>{cur.fixed ? t('📌 Fijo') : t('Fijar')}</button>}
            <button className="chip" disabled={cur.type === 'island'} onClick={dup}>{t('Duplicar')}</button>
            <button className="chip" onClick={del}>{t('Borrar')}</button>
          </div>
        )}
        {objects.length > 0 && (
          <button className="chip" style={{ marginTop: 8 }} onClick={() => { setObjects([]); setSel(null) }}>{t('Quitar todos')}</button>
        )}
      </Section>

      <BuildLogSection build={build} ui={{ speed, setSpeed, name: logName, setName: setLogName, msg: logMsg, setMsg: setLogMsg }} />

      <Section title={t('Piezas')}>
        <div className="fine-title">{t('Agrupa varios objetos en una pieza: cuenta como 1, se mueve y gira entera y se guarda en un archivo para otras escenas.')}</div>
        <input value={pieceName} onChange={(e) => setPieceName(e.target.value)} maxLength={40} placeholder={t('Nombre de la pieza')} style={{ width: '100%', marginBottom: 6 }} />
        <div className="chips">
          <button className="chip" disabled={marked.length < 2} onClick={group}>{t('Agrupar marcados ({n})', { n: marked.length })}</button>
          <button className="chip" disabled={!cur || !isPiece(cur)} onClick={ungroup}>{t('Desagrupar')}</button>
          <button className="chip" disabled={!cur || !isPiece(cur)} onClick={savePiece}>{t('Guardar pieza…')}</button>
          <button className="chip" onClick={() => fileRef.current?.click()}>{t('Cargar pieza…')}</button>
        </div>
        <input ref={fileRef} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={loadPiece} />
        <Library kind="piece" onPick={loadPiece} />
        {pieceMsg && <div className="fine-title">{pieceMsg}</div>}
      </Section>

      {cur && (
        <Section title={t('Ficha')}>
          <div className="fine-title">{nameOf(objects, cur)}</div>
          <Slider label={t('X (derecha)')} value={cur.x} onChange={(x) => upd({ x })} min={-range} max={range} step={0.1} />
          <Slider label={t('Y (hacia dentro)')} value={cur.y} onChange={(y) => upd({ y })} min={-range} max={range} step={0.1} />
          <Slider label={t('Giro')} value={cur.yaw} onChange={(yaw) => upd({ yaw })} min={-180} max={180} step={1} unit="°" />
          {cur.type === 'island' && <div className="fine-title">{t('Tamaño: {tam}, el de la isla capturada: no se puede cambiar.', { tam: cur.params.size.toFixed(1) + (cur.params.shape === 'square' ? ` × ${cur.params.size.toFixed(1)}` : ` ${t('(diámetro)')}`) })}</div>}
          {!isStatue(cur) && cur.type !== 'island' && <Slider label={t('Tamaño')} value={cur.scale} onChange={(scale) => upd({ scale })} min={SCALE_MIN} max={SCALE_MAX} step={0.05}
            format={(v) => Math.round(v * 100) + '%'} />}
          <Slider label={t('Altura sobre el suelo')} value={cur.lift} onChange={(lift) => upd({ lift })} min={OBJECT_TYPES[cur.type]?.liftMin ?? 0} max={LIFT_MAX} step={0.1} />
          <button className="chip" disabled={cur.lift === rest} onClick={() => upd({ lift: rest })}>{t('Apoyar en el suelo')}</button>
          {isStatue(cur) ? (<>
            <div className="fine-title">{t('Avatar congelado: su postura y su cara no cambian, no parpadea ni se mueve. Cuenta como 1 objeto y no se agrupa en piezas. Su tamaño es el del avatar.')}</div>
            <button className="chip" onClick={() => onAnimate(cur)}>{t('Dar vida (volver a avatar)')}</button>
          </>) : isPiece(cur) ? <div className="fine-title">{t('Pieza de {n} objetos. Para cambiar el contenido, desagrúpala y vuelve a agrupar.', { n: cur.piece.items.length })}</div> : (<>
          <div className="fine-title">{t('Colores')}</div>
          {Object.entries(OBJECT_TYPES[cur.type].colors).map(([k, [label]]) => (
            <ColorRow key={k} label={label} value={cur[k]} onChange={(v) => upd({ [k]: v })} />
          ))}</>)}
          {!isPiece(cur) && !isStatue(cur) && hasParams(cur.type) && (
            <>
              <div className="fine-title">{t('Forma')}</div>
              <BackgroundPanel defs={cur.type === 'island' ? Object.fromEntries(Object.entries(OBJECT_TYPES.island.params).filter(([k]) => k !== 'size')) : OBJECT_TYPES[cur.type].params} params={cur.params}
                onChange={(params) => upd({ params })} />
            </>
          )}
        </Section>
      )}
    </>
  )
}
