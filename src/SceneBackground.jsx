import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import ParametricBackground from './ParametricBackground.jsx'
import { GROUND_Y } from './ground.js'
import { makeFloorTexture } from './floors.js'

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

/** Piso: forma, tamaño, material (textura procedural de floors.js), borde y sombra proyectada. */
function Floor({ floor }) {
  const { size: R, shape, edge, roughness, shadow, color } = floor.params
  const square = shape === 'square'
  // la textura solo se rehace si cambia algo que la afecta (no la forma del borde, la aspereza ni la sombra)
  const texKey = JSON.stringify([floor.type, { ...floor.params, edge: 0, roughness: 0, shadow: 0, shape: 0 }])
  const map = useMemo(() => makeFloorTexture(floor), [texKey])   // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => map && map.dispose(), [map])
  // difuminado del borde: radial para el disco, por distancia al borde para el cuadrado
  const fade = useMemo(() => {
    if (edge !== 'fade') return null
    const N = 256, c = document.createElement('canvas'); c.width = c.height = N
    const g = c.getContext('2d')
    if (square) {
      const img = g.createImageData(N, N)
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const d = Math.max(Math.abs(x / (N - 1) - 0.5), Math.abs(y / (N - 1) - 0.5)) * 2   // 0 centro … 1 borde
        const v = Math.round(255 * Math.min(1, Math.max(0, (1 - d) / 0.45)))
        const i = (y * N + x) * 4; img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255
      }
      g.putImageData(img, 0, 0)
    } else {
      const grad = g.createRadialGradient(N / 2, N / 2, 0, N / 2, N / 2, N / 2)
      grad.addColorStop(0, '#fff'); grad.addColorStop(0.55, '#aaa'); grad.addColorStop(1, '#000')
      g.fillStyle = grad; g.fillRect(0, 0, N, N)
    }
    return new THREE.CanvasTexture(c)
  }, [edge, square])
  useEffect(() => () => fade && fade.dispose(), [fade])
  const geo = square ? <planeGeometry args={[2 * R, 2 * R]} /> : <circleGeometry args={[R, 96]} />
  const reach = square ? R * 1.45 : R
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - 0.02, 0]}>
        {geo}
        <meshStandardMaterial key={(map ? 'm' : 'c') + (fade ? 'f' : 'n')} map={map} color={map ? '#ffffff' : color}
          roughness={roughness} transparent={!!fade} alphaMap={fade} depthWrite={!fade} />
      </mesh>
      {/* sombra: ShadowMaterial solo pinta la sombra proyectada por la luz de abajo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.004, 0]} receiveShadow>
        {geo}
        <shadowMaterial opacity={shadow} transparent depthWrite={false} />
      </mesh>
      {/* luz casi nula: existe solo para generar el mapa de sombras (el ShadowMaterial no depende de su intensidad) */}
      <directionalLight position={[1.5, 16, 2.5]} intensity={0.01} castShadow
        shadow-mapSize={[4096, 4096]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach}
        shadow-camera-near={1} shadow-camera-far={45} />
    </>
  )
}

/** Luces explícitas + escenario + fondo paramétrico (si procede). Va dentro del <Canvas>. */
export default function SceneBackground({ backdrop, stage, background, floor }) {
  const bd = BACKDROPS[backdrop] ?? BACKDROPS.dark
  const { hemi, dir1, dir2 } = bd.light
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a7f78', 0.75 * hemi]} />
      <directionalLight position={[3, 4, 5]} intensity={1.9 * dir1} />
      <directionalLight position={[-4, 1, 3]} intensity={0.55 * dir2} color="#8fb0ff" />
      {STAGES[stage]?.type === 'floor' && floor && <Floor floor={floor} />}
      {bd.type === 'param' && background && <ParametricBackground background={background} />}
    </>
  )
}
