import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, GizmoHelper } from '@react-three/drei'
import Face from './Face.jsx'
import AxesGizmo from './AxesGizmo.jsx'
import SceneBackground, { stageStyle } from './SceneBackground.jsx'
import SceneObjects from './SceneObjects.jsx'
import { useGroundDrag, useMoveKey } from './useGroundDrag.js'
import { makeSupportFn } from './supports.js'
import { REST_HEAD_HEIGHT } from './ground.js'

export const VIEWS = {
  face: { pos: [0, -0.1, 6.6], fov: 34, target: [0, -0.45, 0] },
  bust: { pos: [0, -0.5, 8.5], fov: 36, target: [0, -1.1, 0] },
  full: { pos: [0, -3.0, 13.0], fov: 44, target: [0, -3.0, 0] },
  wide: { pos: [0, 2.0, 34.0], fov: 44, target: [0, -3.0, 0] },   // todo el escenario (varios avatares)
}
export const VIEW_ORDER = ['face', 'bust', 'full', 'wide']
export const VIEW_LABEL = { face: '◎ Cara', bust: '◉ Busto', full: '⬜ Completo', wide: '▭ Escenario' }

/** Coloca la cámara según la vista; `yOff` desplaza la vista cuando el avatar está sobre el suelo. */
function CameraController({ viewMode, orbitRef, yOff = 0 }) {
  const { camera } = useThree()
  useEffect(() => {
    const v = VIEWS[viewMode] ?? VIEWS.face
    camera.position.set(v.pos[0], v.pos[1] + yOff, v.pos[2])
    camera.fov = v.fov
    camera.updateProjectionMatrix()
    if (orbitRef.current) {
      orbitRef.current.target.set(v.target[0], v.target[1] + yOff, v.target[2])
      orbitRef.current.update()
    }
  }, [viewMode, camera, orbitRef, yOff])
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

/** Aro en el suelo bajo el avatar seleccionado (solo cuando hay varios avatares). */
function SelectionRing({ x, y }) {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.03, -y]} renderOrder={5}>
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
  cast, selectedId, onPatch, rigRef, showRing = true, showHelpers = true, backdrop, stage, bgColor, background, floor, light, objects, selectedObject, onSelectObject, onMoveObject, onLiftObject, onSelectAvatar, onMoveAvatar, walkControl, viewMode, grounded, onHeadZ, children,
}) {
  const orbitRef = useRef()
  const [keyHeld, keyRef] = useMoveKey()
  const interact = useMemo(() => (onSelectObject && onMoveObject ? { onSelect: onSelectObject, onMove: onMoveObject, onLift: onLiftObject, keyRef } : null), [onSelectObject, onMoveObject, onLiftObject, keyRef])
  const interactAv = useMemo(() => (onSelectAvatar && onMoveAvatar ? { onSelect: onSelectAvatar, onMove: onMoveAvatar, keyRef } : null), [onSelectAvatar, onMoveAvatar, keyRef])
  const yOff = grounded ? REST_HEAD_HEIGHT : 0
  const supportFn = useMemo(() => makeSupportFn(objects), [objects])   // dónde puede apoyarse el avatar
  const orbitTarget = useMemo(() => {
    const t = VIEWS[viewMode].target
    return [t[0], t[1] + yOff, t[2]]
  }, [viewMode, yOff])

  return (
    <div className="stage" style={stageStyle(backdrop, { color: bgColor })}>
      <Canvas camera={{ position: [0, -0.1, 6.6], fov: 34 }} dpr={[1, 2]} shadows
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onPointerMissed={() => onSelectObject && onSelectObject(null)}>
        <SceneBackground backdrop={backdrop} stage={stage} background={background} floor={floor} light={light} />
        <SceneObjects objects={objects} selected={selectedObject} light={light} interact={interact} />
        <CameraController viewMode={viewMode} orbitRef={orbitRef} yOff={yOff} />
        {rigRef && <CameraRig rigRef={rigRef} orbitRef={orbitRef} />}
        {cast.filter((e) => e.a.visible !== false).map((e) => (
          <FaceDraggable key={e.id} id={e.id} x={e.a.avatarX} y={e.a.avatarY} interact={interactAv} {...e.a} widthProfile={e.a.wAdj} pose={e.emo.pose} speaking={e.emo.speaking}
            grounded={grounded} supportFn={supportFn} onHeadZ={e.id === selectedId ? onHeadZ : undefined}
            onWalkMove={(x, y, yaw) => onPatch(e.id, yaw === undefined ? { avatarX: x, avatarY: y } : { avatarX: x, avatarY: y, avatarYaw: yaw })} control={e.id === selectedId ? walkControl : null} onWaveDone={() => onPatch(e.id, { waving: false })} onWaveLeftDone={() => onPatch(e.id, { wavingLeft: false })} />
        ))}
        {showHelpers && showRing && cast.length > 1 && grounded && (() => {
          const sel = cast.find((e) => e.id === selectedId)
          return sel && sel.a.visible !== false ? <SelectionRing x={sel.a.avatarX} y={sel.a.avatarY} /> : null
        })()}
        {showHelpers && (
          <GizmoHelper alignment="top-right" margin={[70, 70]}>
            <AxesGizmo />
          </GizmoHelper>
        )}
        <OrbitControls ref={orbitRef} makeDefault enablePan zoomToCursor target={orbitTarget}
          minDistance={3.6} maxDistance={100}
          minPolarAngle={Math.PI * 0.25} maxPolarAngle={Math.PI * 0.75} />
      </Canvas>
      {interact && (
        <div style={{ position: 'absolute', left: 12, bottom: 12, fontSize: 11, pointerEvents: 'none', color: keyHeld ? '#7fb2ff' : '#9aa4b8', opacity: keyHeld ? 1 : 0.6 }}>
          {keyHeld === 'lift' ? 'Modo altura: arrastra un objeto arriba o abajo' : keyHeld ? 'Modo mover: arrastra un objeto o avatar' : 'Mantén G y arrastra para mover · Z para subir o bajar'}
        </div>
      )}
      {children}
    </div>
  )
}
