import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls, GizmoHelper } from '@react-three/drei'
import Face from './Face.jsx'
import AxesGizmo from './AxesGizmo.jsx'
import SceneBackground, { stageStyle } from './SceneBackground.jsx'
import SceneObjects from './SceneObjects.jsx'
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
 * La cámara para quien está fuera del lienzo (spec: docs/specs/CAMARAS.md). Rellena `rigRef.current`:
 *  get()            { pos, target, fov } actuales (coordenadas del mundo: Y arriba)
 *  set(vista)       coloca la cámara de golpe          flyTo(vista, ms)  la lleva con un movimiento suave
 *  setFov(grados)   cambia el campo de visión           stop()  detiene un movimiento en curso
 */
function CameraRig({ rigRef, orbitRef }) {
  const { camera } = useThree()
  const tween = useRef(null)
  useEffect(() => {
    const orbit = () => orbitRef.current
    const apply = (v) => {
      camera.position.set(...v.pos); camera.fov = v.fov; camera.updateProjectionMatrix()
      if (orbit()) { orbit().target.set(...v.target); orbit().update() }
    }
    rigRef.current = {
      get: () => ({ pos: camera.position.toArray(), target: orbit() ? orbit().target.toArray() : [0, 0, 0], fov: camera.fov }),
      set: (v) => { tween.current = null; apply(v) },
      setFov: (f) => { camera.fov = f; camera.updateProjectionMatrix() },
      stop: () => { tween.current = null },
      flyTo: (v, ms) => {
        if (!(ms > 0)) { tween.current = null; apply(v); return }
        tween.current = { from: rigRef.current.get(), to: v, t: 0, ms }
      },
    }
    return () => { rigRef.current = null }
  }, [camera, orbitRef, rigRef])
  useFrame((_, dt) => {
    const tw = tween.current
    if (!tw) return
    tw.t += Math.min(dt, 0.05) * 1000
    const k = ease(Math.min(1, tw.t / tw.ms)), mix = (a, b) => a + (b - a) * k
    camera.position.set(mix(tw.from.pos[0], tw.to.pos[0]), mix(tw.from.pos[1], tw.to.pos[1]), mix(tw.from.pos[2], tw.to.pos[2]))
    camera.fov = mix(tw.from.fov, tw.to.fov); camera.updateProjectionMatrix()
    const o = orbitRef.current
    if (o) { o.target.set(mix(tw.from.target[0], tw.to.target[0]), mix(tw.from.target[1], tw.to.target[1]), mix(tw.from.target[2], tw.to.target[2])); o.update() }
    if (tw.t >= tw.ms) tween.current = null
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

/**
 * Lienzo 3D con los avatares, el escenario y la cámara. `children` se dibuja encima (insignia, botones).
 * `cast` es el reparto: una lista de { id, a, emo } donde `a` es el estado del avatar (ver
 * state/avatarState.js, sus claves coinciden con las props de Face) y `emo` su estado facial.
 * `onPatch(id, cambios)` cambia el estado de un avatar (p. ej. al terminar un saludo).
 */
export default function Stage({
  cast, selectedId, onPatch, rigRef, showRing = true, backdrop, stage, bgColor, background, floor, light, objects, selectedObject, viewMode, grounded, onHeadZ, children,
}) {
  const orbitRef = useRef()
  const yOff = grounded ? REST_HEAD_HEIGHT : 0
  const supportFn = useMemo(() => makeSupportFn(objects), [objects])   // dónde puede apoyarse el avatar
  const orbitTarget = useMemo(() => {
    const t = VIEWS[viewMode].target
    return [t[0], t[1] + yOff, t[2]]
  }, [viewMode, yOff])

  return (
    <div className="stage" style={stageStyle(backdrop, { color: bgColor })}>
      <Canvas camera={{ position: [0, -0.1, 6.6], fov: 34 }} dpr={[1, 2]} shadows
        gl={{ antialias: true, preserveDrawingBuffer: true }}>
        <SceneBackground backdrop={backdrop} stage={stage} background={background} floor={floor} light={light} />
        <SceneObjects objects={objects} selected={selectedObject} />
        <CameraController viewMode={viewMode} orbitRef={orbitRef} yOff={yOff} />
        {rigRef && <CameraRig rigRef={rigRef} orbitRef={orbitRef} />}
        {cast.map((e) => (
          <Face key={e.id} {...e.a} widthProfile={e.a.wAdj} pose={e.emo.pose} speaking={e.emo.speaking}
            grounded={grounded} supportFn={supportFn} onHeadZ={e.id === selectedId ? onHeadZ : undefined}
            onWaveDone={() => onPatch(e.id, { waving: false })} onWaveLeftDone={() => onPatch(e.id, { wavingLeft: false })} />
        ))}
        {showRing && cast.length > 1 && grounded && (() => {
          const sel = cast.find((e) => e.id === selectedId)
          return sel ? <SelectionRing x={sel.a.avatarX} y={sel.a.avatarY} /> : null
        })()}
        <GizmoHelper alignment="top-right" margin={[70, 70]}>
          <AxesGizmo />
        </GizmoHelper>
        <OrbitControls ref={orbitRef} makeDefault enablePan zoomToCursor target={orbitTarget}
          minDistance={3.6} maxDistance={45}
          minPolarAngle={Math.PI * 0.25} maxPolarAngle={Math.PI * 0.75} />
      </Canvas>
      {children}
    </div>
  )
}
