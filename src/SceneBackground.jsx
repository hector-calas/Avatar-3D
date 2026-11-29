import { useMemo } from 'react'
import * as THREE from 'three'
import ParametricBackground from './ParametricBackground.jsx'
import { GROUND_Y, STAGE_RADIUS } from './ground.js'

// ─────────────────────────────────────────────────────────────────────────────
// Dos cosas independientes:
//   ESCENARIO (STAGES): lo que hay en el espacio 3D donde está el avatar. Hoy solo «Suelo»:
//      disco, sombra proyectada y anclaje de los pies (ver ground.js y docs/COORDENADAS.md).
//   FONDO (BACKDROPS): lo que se ve detrás. css = lo pinta el CSS de .stage (el canvas es
//      transparente); param = shader a pantalla completa. `light` escala las luces explícitas.
// ─────────────────────────────────────────────────────────────────────────────
const DARK_LIGHT = { hemi: 1, dir1: 1, dir2: 1 }

export const STAGES = {
  floor: { label: 'Suelo', type: 'floor' },
}
export const DEFAULT_STAGE = 'floor'

export const BACKDROPS = {
  dark:      { label: 'Oscuro',     type: 'css', css: 'radial-gradient(ellipse at 50% 35%, #2a3347 0%, #12151c 70%)', light: DARK_LIGHT },
  studio:    { label: 'Estudio',    type: 'css', css: '#e8e8e8', light: { hemi: 0.6, dir1: 0.8, dir2: 0.6 } },
  softgray:  { label: 'Gris suave', type: 'css', css: 'linear-gradient(180deg, #c0c4cc 0%, #e8e8ed 100%)', light: { hemi: 0.7, dir1: 0.9, dir2: 0.7 } },
  // libres: el fondo sale de las opciones del usuario
  custom:      { label: 'Color libre',  type: 'css', light: { hemi: 0.8, dir1: 0.9, dir2: 0.7 } },
  transparent: { label: 'Transparente', type: 'css', light: DARK_LIGHT },
  // paramétrico (A3): lo dibuja ParametricBackground con el catálogo de backgrounds.js
  param:       { label: 'Paramétrico',  type: 'param', css: '#12151c', light: DARK_LIGHT },
}

/** Estilo de fondo del contenedor .stage para el fondo elegido. */
export function stageStyle(id, { color }) {
  const bd = BACKDROPS[id]
  if (!bd) return {}
  if (id === 'custom') return { background: color }
  if (id === 'transparent') {
    return {
      backgroundColor: '#fff',
      backgroundImage:
        'linear-gradient(45deg,#d8d8d8 25%,transparent 25%,transparent 75%,#d8d8d8 75%),' +
        'linear-gradient(45deg,#d8d8d8 25%,transparent 25%,transparent 75%,#d8d8d8 75%)',
      backgroundSize: '24px 24px',
      backgroundPosition: '0 0, 12px 12px',
    }
  }
  return { background: bd.css }
}

/** Suelo: disco que se desvanece hacia el borde + sombra proyectada de los pies. */
function Floor() {
  const fade = useMemo(() => {
    const c = document.createElement('canvas')
    c.width = c.height = 256
    const g = c.getContext('2d')
    const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.55, '#aaa')
    grad.addColorStop(1, '#000')
    g.fillStyle = grad
    g.fillRect(0, 0, 256, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - 0.02, 0]}>
        <circleGeometry args={[STAGE_RADIUS, 96]} />
        <meshStandardMaterial color="#5b6784" roughness={0.9} transparent alphaMap={fade} depthWrite={false} />
      </mesh>
      {/* sombra: ShadowMaterial solo pinta la sombra proyectada por la luz de abajo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.004, 0]} receiveShadow>
        <circleGeometry args={[STAGE_RADIUS, 96]} />
        <shadowMaterial opacity={0.6} transparent depthWrite={false} />
      </mesh>
      {/* luz casi nula: existe solo para generar el mapa de sombras (el ShadowMaterial no depende de su intensidad) */}
      <directionalLight position={[1.5, 16, 2.5]} intensity={0.01} castShadow
        shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-STAGE_RADIUS} shadow-camera-right={STAGE_RADIUS} shadow-camera-top={STAGE_RADIUS} shadow-camera-bottom={-STAGE_RADIUS}
        shadow-camera-near={1} shadow-camera-far={45} />
    </>
  )
}

/** Luces explícitas + escenario + fondo paramétrico (si procede). Va dentro del <Canvas>. */
export default function SceneBackground({ backdrop, stage, background }) {
  const bd = BACKDROPS[backdrop] ?? BACKDROPS.dark
  const { hemi, dir1, dir2 } = bd.light
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a7f78', 0.75 * hemi]} />
      <directionalLight position={[3, 4, 5]} intensity={1.9 * dir1} />
      <directionalLight position={[-4, 1, 3]} intensity={0.55 * dir2} color="#8fb0ff" />
      {STAGES[stage]?.type === 'floor' && <Floor />}
      {bd.type === 'param' && background && <ParametricBackground background={background} />}
    </>
  )
}
