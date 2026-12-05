import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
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

/**
 * Lienzo 3D con el avatar, el escenario y la cámara. `children` se dibuja encima (insignia, botones).
 * `a` es el estado del avatar (ver state/avatarState.js): sus claves coinciden con las props de Face.
 */
export default function Stage({
  a, S, pose, speaking, backdrop, stage, bgColor, background, floor, light, objects, selectedObject, viewMode, grounded, onHeadZ, children,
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
        <Face {...a} widthProfile={a.wAdj} pose={pose} speaking={speaking}
          grounded={grounded} supportFn={supportFn} onHeadZ={onHeadZ}
          onWaveDone={() => S.waving(false)} onWaveLeftDone={() => S.wavingLeft(false)} />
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
