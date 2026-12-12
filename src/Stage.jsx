import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, GizmoHelper, Html, Line } from '@react-three/drei'
import Face from './Face.jsx'
import AxesGizmo from './AxesGizmo.jsx'
import SceneBackground, { stageStyle } from './SceneBackground.jsx'
import SceneObjects from './SceneObjects.jsx'
import { useGroundDrag, useMoveKey } from './useGroundDrag.js'
import { makeSupportFn } from './supports.js'
import { REST_HEAD_HEIGHT } from './ground.js'
import { sceneClock } from './sceneClock.js'
import { islandMotion } from './objectTypes/floating.js'
import { wildAt } from './wildIslands.js'
import { stepGravity } from './gravity.js'
import { fallStore, fallTime } from './fallStore.js'

import { t } from './i18n.js'
// Captura de islas (spec: docs/derecha/mundo/fisica_y_efectos.md §7): con el avatar seleccionado a menos de CAPTURE_REACH del borde de una
// isla del vacío (y a una altura que alcance), mantener C durante CAPTURE_HOLD segundos la captura: pasa al arsenal. Si un avatar iba
// encima, pasa al punto más cercano del piso (no cae al vacío).
const CAPTURE_REACH = 3, CAPTURE_DZ = 2.5, CAPTURE_HOLD = 1.5

/** Mantiene al día la lista de islas del vacío vivas en el instante de la escena (aparecen y se van a su hora). */
function WildClock({ on, seed, floorSize, floorShape, onList }) {
  const last = useRef('')
  useFrame(() => {
    const list = on ? wildAt(seed, sceneClock.t, floorSize, floorShape) : []
    const key = `${seed}|${floorSize}|${floorShape}|` + list.map((o) => o.id).join(',')
    if (key !== last.current) { last.current = key; onList(list) }
  })
  return null
}

/**
 * Gravedad de los objetos (gravity.js): cada 0,25 s, y en cuanto cambia lo que hay (objetos, islas), mira qué objetos se quedaron sin apoyo.
 * Los que tienen otro apoyo debajo bajan a él (cambia su `lift`); los que no tienen nada caen al vacío y salen de la lista (quedan
 * como «fantasmas» unos segundos para dibujar la caída). Pausada mientras se arrastra un objeto (tecla G).
 */
function GravityController({ objects, supportFn, paused, rev, onChange, setGhosts, release, onReleased }) {
  const memo = useRef(new Map()), fps = useRef(new Map()), last = useRef(null), acc = useRef(0), seen = useRef(null)
  useFrame((_, dt) => {
    acc.current += Math.min(dt, 0.1)
    if (paused || !supportFn?.below) return
    if (last.current === supportFn && acc.current < 0.25 && !release) return   // `release`: se acaba de encender la gravedad, el primer paso va ya
    acc.current = 0; last.current = supportFn
    const initial = seen.current !== rev   // primer paso tras cargar una escena
    if (initial) { seen.current = rev; memo.current.clear(); fps.current.clear() }
    const { lands, lost } = stepGravity(objects, supportFn, memo.current, fps.current, initial, release)
    if (release) onReleased?.()   // la suelta es de un solo paso
    if (!lands.size && !lost.size) return
    const t = sceneClock.t, byId = new Map(objects.map((o) => [o.id, o]))
    for (const [id, lift] of lands) { const o = byId.get(id); if (o && o.lift - lift > 0.01) fallStore.set(id, { t0: t, dy0: o.lift - lift }) }
    if (lost.size) {
      const gs = [...lost].map((id) => byId.get(id)).filter(Boolean).map((o) => { const gid = `fall_${o.id}_${Math.round(t * 100)}`; fallStore.set(gid, { t0: t, ghost: true }); return { ...o, id: gid, ghost: true, until: t + fallTime(o.lift + 120) } })
      setGhosts((g) => [...g.filter((x) => x.until > t), ...gs])
    }
    onChange?.({ lands, lost })
  })
  return null
}

function CaptureController({ wildList, avatar, supportFn, onCaptured, setHud }) {
  const held = useRef(false), prog = useRef(0), cur = useRef(null), shown = useRef('')
  useEffect(() => {
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) && !/^(range|checkbox|radio|button)$/.test(e.target.type ?? '') || e.target?.isContentEditable
    const down = (e) => { if (e.code === 'KeyC' && !e.ctrlKey && !e.altKey && !e.metaKey && !typing(e)) held.current = true }
    const up = (e) => { if (e.code === 'KeyC') held.current = false }
    const off = () => { held.current = false }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', off)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', off) }
  }, [])
  useFrame((_, dt) => {
    let best = null, bd = Infinity
    if (avatar && !avatar.dead && avatar.visible !== false) {
      const t = sceneClock.t, level = supportFn ? supportFn(avatar.avatarX, -avatar.avatarY, 0) : 0
      for (const o of wildList) {
        const m = islandMotion(o.params, t), dx = Math.abs(avatar.avatarX - (o.x + m.x)), dy = Math.abs(avatar.avatarY - (o.y + m.y)), h = o.params.size / 2
        const d = o.params.shape === 'square' ? Math.hypot(Math.max(dx - h, 0), Math.max(dy - h, 0)) : Math.hypot(dx, dy) - h   // distancia al borde de la losa
        const top = o.lift + m.lift + o.params.thick
        if (d <= CAPTURE_REACH && Math.abs(top - level) <= CAPTURE_DZ && d < bd) { best = o; bd = d }
      }
    }
    if (!best || best.id !== cur.current) { cur.current = best ? best.id : null; prog.current = 0 }
    if (best && held.current) prog.current += Math.min(dt, 0.1) / CAPTURE_HOLD; else prog.current = 0
    if (best && prog.current >= 1) { prog.current = 0; held.current = false; onCaptured(best); best = null }
    const label = !best ? '' : held.current ? `Capturando… ${Math.round(prog.current * 20) * 5} %` : 'Mantén C para capturar la isla'
    if (label !== shown.current) { shown.current = label; setHud(label) }
  })
  return null
}

export const VIEWS = {
  face: { pos: [0, -0.1, 6.6], fov: 34, target: [0, -0.45, 0] },
  bust: { pos: [0, -0.5, 8.5], fov: 36, target: [0, -1.1, 0] },
  full: { pos: [0, -3.0, 13.0], fov: 44, target: [0, -3.0, 0] },
  wide: { pos: [0, 2.0, 34.0], fov: 44, target: [0, -3.0, 0] },   // todo el escenario (varios avatares)
}
export const VIEW_ORDER = ['face', 'bust', 'full', 'wide']
export const VIEW_LABEL = { face: '◎ Cara', bust: '◉ Busto', full: '⬜ Completo', wide: '▭ Escenario' }

/** Coloca la cámara según la vista; `yOff` desplaza la vista cuando el avatar está sobre el suelo. */
function CameraController({ viewMode, orbitRef, yOff = 0, size = 1 }) {
  const { camera } = useThree()
  useEffect(() => {
    const v = VIEWS[viewMode] ?? VIEWS.face
    const k = viewMode === 'wide' ? 1 : size   // el encuadre sigue el tamaño del avatar seleccionado (no el de «Escenario»)
    camera.position.set(v.pos[0] * k, (v.pos[1] + yOff) * k, v.pos[2] * k)
    camera.fov = v.fov
    camera.updateProjectionMatrix()
    if (orbitRef.current) {
      orbitRef.current.target.set(v.target[0] * k, (v.target[1] + yOff) * k, v.target[2] * k)
      orbitRef.current.update()
    }
  }, [viewMode, camera, orbitRef, yOff, size])
  return null
}

const ease = (t) => t * t * (3 - 2 * t)   // arranque y llegada suaves

/**
 * La cámara para quien está fuera del lienzo (spec: docs/derecha/mundo/camara.md). Rellena `rigRef.current`:
 *  get()            { pos, target, fov } actuales (coordenadas del mundo: Y arriba)
 *  set(vista)       coloca la cámara de golpe          flyTo(vista, ms)  la lleva con un movimiento suave
 *  setFov(grados)   cambia el campo de visión           stop()  detiene un movimiento o una órbita en curso
 *  orbit(p)         la cámara gira alrededor de un punto (spec: docs/derecha/produccion/guion.md): p = { center, radius,
 *                   height (de la cámara sobre el suelo), speed (rad/s), fov, phase?, arc? }. Con `arc` (rad) no da la vuelta: oscila ±arc
 *                   alrededor de `phase` (0 = delante), a una velocidad máxima `speed`. Llamarla otra vez cambia los valores con suavidad;
 *                   orbit(null) la suelta.
 *  punch(dFov, ms)  un golpe de zoom que vuelve solo al campo de visión de antes
 */
function CameraRig({ rigRef, orbitRef }) {
  const { camera } = useThree()
  const tween = useRef(null)
  const orb = useRef(null)      // órbita activa: { c: valores actuales, to: valores pedidos }
  const punchRef = useRef(null) // { amp, t, ms, base }
  useEffect(() => {
    const orbit = () => orbitRef.current
    const apply = (v) => {
      camera.position.set(...v.pos); camera.fov = v.fov; camera.updateProjectionMatrix()
      if (orbit()) { orbit().target.set(...v.target); orbit().update() }
    }
    rigRef.current = {
      get: () => ({ pos: camera.position.toArray(), target: orbit() ? orbit().target.toArray() : [0, 0, 0], fov: punchRef.current ? punchRef.current.base : camera.fov }),
      set: (v) => { tween.current = null; orb.current = null; punchRef.current = null; apply(v) },
      setFov: (f) => { punchRef.current = null; camera.fov = f; camera.updateProjectionMatrix() },
      stop: () => { tween.current = null; orb.current = null },
      flyTo: (v, ms) => {
        orb.current = null
        if (!(ms > 0)) { tween.current = null; apply(v); return }
        tween.current = { from: rigRef.current.get(), to: v, t: 0, ms }
      },
      orbit: (p) => {
        tween.current = null
        if (!p) { orb.current = null; return }
        const to = { center: p.center, radius: p.radius, height: p.height, speed: p.speed, fov: p.fov, arc: p.arc ?? 0, base: p.arc ? (p.phase ?? 0) : 0 }
        if (!orb.current) {   // empieza desde donde esté la cámara, así no hay salto
          const cp = camera.position, cx = p.center[0], cz = p.center[2]
          orb.current = {
            c: { center: [...p.center], radius: Math.hypot(cp.x - cx, cp.z - cz), height: cp.y, speed: p.speed, fov: camera.fov, arc: 0 },
            phase: p.phase != null && !p.arc ? p.phase : Math.atan2(cp.x - cx, cp.z - cz), t: 0, to,
          }
        } else {
          orb.current.to = to
          if (p.phase != null) orb.current.phase = p.phase
        }
      },
      punch: (dFov, ms) => { punchRef.current = { amp: dFov, t: 0, ms: Math.max(50, ms), base: punchRef.current ? punchRef.current.base : camera.fov } },
    }
    return () => { rigRef.current = null }
  }, [camera, orbitRef, rigRef])
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const o = orbitRef.current
    const tw = tween.current
    if (tw) {
      tw.t += d * 1000
      const k = ease(Math.min(1, tw.t / tw.ms)), mix = (a, b) => a + (b - a) * k
      camera.position.set(mix(tw.from.pos[0], tw.to.pos[0]), mix(tw.from.pos[1], tw.to.pos[1]), mix(tw.from.pos[2], tw.to.pos[2]))
      camera.fov = mix(tw.from.fov, tw.to.fov)
      if (o) o.target.set(mix(tw.from.target[0], tw.to.target[0]), mix(tw.from.target[1], tw.to.target[1]), mix(tw.from.target[2], tw.to.target[2]))
      if (tw.t >= tw.ms) tween.current = null
    }
    const ob = orb.current
    if (ob) {   // los valores actuales se acercan a los pedidos y la cámara avanza por la circunferencia
      const k = 1 - Math.exp(-d * 4), c = ob.c, to = ob.to
      c.radius += (to.radius - c.radius) * k; c.height += (to.height - c.height) * k
      c.speed += (to.speed - c.speed) * k; c.fov += (to.fov - c.fov) * k; c.arc += (to.arc - c.arc) * k
      for (let i = 0; i < 3; i++) c.center[i] += (to.center[i] - c.center[i]) * k
      if (c.arc > 0.02) {   // vaivén: la cámara oscila delante del avatar y se acerca suavemente a esa trayectoria
        ob.t += d
        const tgt = to.base + c.arc * Math.sin(ob.t * (Math.abs(c.speed) / c.arc))
        ob.phase += ((((tgt - ob.phase + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) - Math.PI) * (1 - Math.exp(-d * 6))
      } else ob.phase += c.speed * d
      camera.position.set(c.center[0] + Math.sin(ob.phase) * c.radius, c.height, c.center[2] + Math.cos(ob.phase) * c.radius)
      camera.fov = c.fov
      if (o) o.target.set(...c.center)
    }
    const pu = punchRef.current
    if (pu) {   // el golpe de zoom: arranca fuerte y se relaja hasta el campo de visión de antes
      pu.t += d * 1000
      const u = Math.min(1, pu.t / pu.ms)
      camera.fov = (ob ? camera.fov : pu.base) + pu.amp * (1 - u) * (1 - u)
      if (u >= 1) { if (!ob) camera.fov = pu.base; punchRef.current = null }
    }
    if (tw || ob || pu) { camera.updateProjectionMatrix(); if (o) o.update() }
  })
  return null
}

/** Plano invisible a ras de suelo que recoge los clics para marcar los puntos de una ruta (un clic = un punto; arrastrar no cuenta). */
function RoutePlane({ onPoint }) {
  const { gl } = useThree()
  const r1 = (v) => Math.min(60, Math.max(-60, Math.round(v * 10) / 10))
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}
      onPointerOver={() => { gl.domElement.style.cursor = 'crosshair' }} onPointerOut={() => { gl.domElement.style.cursor = '' }}
      onClick={(e) => { if (e.delta > 4) return; e.stopPropagation(); onPoint(r1(e.point.x), r1(-e.point.z)) }}>
      <planeGeometry args={[200, 200]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

/** Los puntos de la ruta del avatar (numerados; el punto al que va, resaltado) y la línea que los une. */
function RouteMarkers({ route, current, from }) {
  if (!route?.length) return null
  const pts = [[from.x, 0.06, -from.y], ...route.map((p) => [p.x, 0.06, -p.y])]
  return (
    <group>
      <Line points={pts} color="#4a9dff" lineWidth={1.5} dashed dashSize={0.4} gapSize={0.3} transparent opacity={0.8} />
      {route.map((p, i) => (
        <group key={i} position={[p.x, 0.04, -p.y]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={6}>
            <ringGeometry args={[0.3, 0.5, 32]} />
            <meshBasicMaterial color={i === current ? '#ffd24a' : '#4a9dff'} transparent opacity={0.9} depthWrite={false} />
          </mesh>
          <Html center position={[0, 0.6, 0]} style={{ pointerEvents: 'none' }}><div className={'wp' + (i === current ? ' on' : '')}>{i + 1}</div></Html>
        </group>
      ))}
    </group>
  )
}

/** Andar sigiloso (gait = 'sneak' mientras camina): más despacio (la flexión de piernas y tronco la pone Body2). */
const SNEAK_SPEED = 0.6
function gaitOverrides(a) {
  return a.gait === 'sneak' && a.walking ? { walkSpeed: a.walkSpeed * SNEAK_SPEED } : null
}

/** Qué cambia al llegar a un punto de la ruta: pasa al siguiente; al terminar, vuelve al primero (si repite) o se detiene. */
function arrivePatch(a) {
  const n = a.route?.length ?? 0, next = (a.routeI ?? 0) + 1
  if (next < n) return { routeI: next }
  return a.routeLoop && n > 1 ? { routeI: 0 } : { routeI: 0, routing: false, walking: false }
}

/** Aro en el suelo bajo el avatar seleccionado (solo cuando hay varios avatares). */
function SelectionRing({ x, y, size = 1 }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, -y]} scale={size} renderOrder={5}>
      <ringGeometry args={[1.55, 1.8, 56]} />
      <meshBasicMaterial color="#4a9dff" transparent opacity={0.85} depthWrite={false} />
    </mesh>
  )
}

/** Avatar con los manejadores de ratón (clic: elegir; con la tecla de mover: arrastrar). */
function FaceDraggable({ id, x, y, interact, ...props }) {
  const pointer = useGroundDrag(id, x, y, interact, 60)
  return <Face {...props} pointer={pointer} />
}

/**
 * Lienzo 3D con los avatares, el escenario y la cámara. `children` se dibuja encima (insignia, botones).
 * `cast` es el reparto: una lista de { id, a, emo } donde `a` es el estado del avatar (ver
 * state/avatarState.js, sus claves coinciden con las props de Face) y `emo` su estado facial.
 * `onPatch(id, cambios)` cambia el estado de un avatar (p. ej. al terminar un saludo).
 */
export default function Stage({
  cast, selectedId, onPatch, onFell, rigRef, showRing = true, showHelpers = true, backdrop, stage, bgColor, background, floor, light, objects, selectedObject, onSelectObject, onMoveObject, onLiftObject, onSelectAvatar, onMoveAvatar, wild, onCapture, onGravity, loadRev, walkControl, routeMark, routeShow, onRoutePoint, viewMode, grounded, onHeadZ, noGravity, objGravity = true, release, onReleased, children,
}) {
  const orbitRef = useRef()
  const [keyHeld, keyRef] = useMoveKey()
  const interact = useMemo(() => (onSelectObject && onMoveObject ? { onSelect: onSelectObject, onMove: onMoveObject, onLift: onLiftObject, keyRef } : null), [onSelectObject, onMoveObject, onLiftObject, keyRef])
  const interactAv = useMemo(() => (onSelectAvatar && onMoveAvatar ? { onSelect: onSelectAvatar, onMove: onMoveAvatar, keyRef } : null), [onSelectAvatar, onMoveAvatar, keyRef])
  const yOff = grounded ? REST_HEAD_HEIGHT : 0
  const selSize = cast.find((e) => e.id === selectedId)?.a.size ?? 1   // tamaño del avatar seleccionado: los encuadres lo siguen
  const floorSize = floor?.params?.size, floorShape = floor?.params?.shape
  // dónde puede apoyarse el avatar: los objetos y, con gravedad, el piso (su borde es el fin del suelo)
  // islas del vacío (wildIslands.js): salen de la semilla de la escena y del reloj; no son objetos de la escena
  const [wildAll, setWildAll] = useState([])   // las vivas ahora (WildClock)
  const [taken, setTaken] = useState(() => new Set())   // las capturadas en esta sesión
  const [hud, setHud] = useState('')
  const [ghosts, setGhosts] = useState([])   // objetos que acaban de caer al vacío (solo para dibujar la caída)
  useEffect(() => { setTaken(new Set()) }, [wild?.seed])
  const wildList = useMemo(() => wildAll.filter((o) => !taken.has(o.id)), [wildAll, taken])
  const allObjects = useMemo(() => (wildList.length ? [...objects, ...wildList] : objects), [objects, wildList])
  const captured = (o) => {
    // quien iba encima no cae al vacío: pasa al punto más cercano del piso (un poco hacia dentro del borde)
    const m = islandMotion(o.params, sceneClock.t), cx = o.x + m.x, cy = o.y + m.y, h = o.params.size / 2 + 0.3
    const R = Math.max(0, (floorSize ?? 0) - 1.5)
    if (R > 0) for (const e of cast) {
      const { avatarX: x, avatarY: y } = e.a
      if (Math.abs(x - cx) > h || Math.abs(y - cy) > h) continue
      let nx, ny
      if (floorShape === 'square') { nx = Math.max(-R, Math.min(R, x)); ny = Math.max(-R, Math.min(R, y)) }
      else { const d = Math.hypot(x, y) || 1, k = Math.min(1, R / d); nx = x * k; ny = y * k }
      onPatch(e.id, { avatarX: nx, avatarY: ny })
    }
    setTaken((s) => new Set(s).add(o.id)); onCapture?.({ params: { ...o.params }, color: o.color, color2: o.color2 })
  }
  const supportFn = useMemo(() => makeSupportFn(allObjects, grounded && floorSize ? { size: floorSize, shape: floorShape } : null), [allObjects, grounded, floorSize, floorShape])
  const orbitTarget = useMemo(() => {
    const t = VIEWS[viewMode].target, k = viewMode === 'wide' ? 1 : selSize
    return [t[0] * k, (t[1] + yOff) * k, t[2] * k]
  }, [viewMode, yOff, selSize])

  return (
    <div className="stage" style={stageStyle(backdrop, { color: bgColor })}>
      <Canvas camera={{ position: [0, -0.1, 6.6], fov: 34 }} dpr={[1, 2]} shadows
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onPointerMissed={() => onSelectObject && onSelectObject(null)}>
        <SceneBackground backdrop={backdrop} stage={stage} background={background} floor={floor} light={light} />
        <WildClock on={!!wild?.on && grounded && !!floorSize} seed={wild?.seed ?? 0} floorSize={floorSize} floorShape={floorShape} onList={setWildAll} />
        <CaptureController wildList={wildList} avatar={cast.find((e) => e.id === selectedId)?.a} supportFn={supportFn} onCaptured={captured} setHud={setHud} />
        {!noGravity && objGravity && <GravityController objects={objects} supportFn={supportFn} paused={keyHeld} rev={loadRev} onChange={onGravity} setGhosts={setGhosts} release={release} onReleased={onReleased} />}
        <SceneObjects objects={allObjects} ghosts={ghosts} selected={selectedObject} light={light} interact={interact} supportFn={supportFn} />
        <CameraController viewMode={viewMode} orbitRef={orbitRef} yOff={yOff} size={selSize} />
        {rigRef && <CameraRig rigRef={rigRef} orbitRef={orbitRef} />}
        {cast.filter((e) => e.a.visible !== false && !e.a.dead).map((e) => (
          <FaceDraggable key={e.id} id={e.id} x={e.a.avatarX} y={e.a.avatarY} interact={interactAv} {...e.a} widthProfile={e.a.wAdj} {...gaitOverrides(e.a)} pose={e.emo.pose} speaking={e.emo.speaking}
            grounded={grounded} supportFn={supportFn} onHeadZ={e.id === selectedId ? onHeadZ : undefined} onFell={(x, y) => onFell?.(e.id, x, y)}
            onWalkMove={(x, y, yaw) => onPatch(e.id, yaw === undefined ? { avatarX: x, avatarY: y } : { avatarX: x, avatarY: y, avatarYaw: yaw })} control={e.id === selectedId ? walkControl : null} goTo={e.a.routing && e.a.walking ? e.a.route?.[e.a.routeI ?? 0] ?? null : null} onArrive={() => onPatch(e.id, arrivePatch(e.a))} onTurned={() => onPatch(e.id, { turnTo: null })} onWaveDone={() => onPatch(e.id, { waving: false })} onWaveLeftDone={() => onPatch(e.id, { wavingLeft: false })} />
        ))}
        {routeMark && onRoutePoint && <RoutePlane onPoint={onRoutePoint} />}
        {(() => {
          const sel = cast.find((e) => e.id === selectedId)
          return sel && sel.a.route?.length && (routeMark || (routeShow && showHelpers)) ? <RouteMarkers route={sel.a.route} current={sel.a.routing && sel.a.walking ? sel.a.routeI : -1} from={{ x: sel.a.avatarX, y: sel.a.avatarY }} /> : null
        })()}
        {showHelpers && showRing && cast.length > 1 && grounded && (() => {
          const sel = cast.find((e) => e.id === selectedId)
          return sel && sel.a.visible !== false && !sel.a.dead ? <SelectionRing x={sel.a.avatarX} y={sel.a.avatarY} size={sel.a.size ?? 1} /> : null
        })()}
        {showHelpers && (
          <GizmoHelper alignment="top-right" margin={[70, 70]}>
            <AxesGizmo />
          </GizmoHelper>
        )}
        <OrbitControls ref={orbitRef} makeDefault enablePan zoomToCursor target={orbitTarget}
          minDistance={3.6 * Math.min(1, selSize)} maxDistance={200}
          minPolarAngle={0} maxPolarAngle={Math.PI * 85 / 180} />
      </Canvas>
      {interact && (
        <div style={{ position: 'absolute', left: 12, bottom: 12, fontSize: 11, pointerEvents: 'none', color: keyHeld ? '#7fb2ff' : '#9aa4b8', opacity: keyHeld ? 1 : 0.6 }}>
          {keyHeld === 'lift' ? t('Modo altura: arrastra un objeto arriba o abajo') : keyHeld ? t('Modo mover: arrastra un objeto o avatar') : t('Mantén G y arrastra para mover · Z para subir o bajar')}
        </div>
      )}
      {hud && <div style={{ position: 'absolute', left: '50%', bottom: 64, transform: 'translateX(-50%)', fontSize: 12, padding: '4px 10px', borderRadius: 12, background: 'rgba(20,24,34,0.8)', color: '#e6ecff', pointerEvents: 'none' }}>{hud}</div>}
      {children}
    </div>
  )
}
