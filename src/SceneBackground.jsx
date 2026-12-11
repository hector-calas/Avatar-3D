import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import ParametricBackground from './ParametricBackground.jsx'
import { GROUND_Y } from './ground.js'
import { makeFloorTexture } from './floors.js'
import { LIGHT_DEFAULT, lightDir } from './lights.js'

// ─────────────────────────────────────────────────────────────────────────────
// Dos cosas independientes:
//   ESCENARIO (STAGES): lo que hay en el espacio 3D donde está el avatar. Hoy solo «Suelo»:
//      disco, sombra proyectada y anclaje de los pies (ver ground.js y docs/transversal/coordenadas.md).
//   FONDO (BACKDROPS): lo que se ve detrás. css = lo pinta el CSS de .stage (el canvas es
//      transparente); param = shader a pantalla completa. La iluminación es aparte (lights.js).
// ─────────────────────────────────────────────────────────────────────────────

export const STAGES = {
  floor: { label: 'Suelo', type: 'floor' },
}
export const DEFAULT_STAGE = 'floor'

export const BACKDROPS = {
  dark:      { label: 'Oscuro',     type: 'css', css: 'radial-gradient(ellipse at 50% 35%, #2a3347 0%, #12151c 70%)' },
  studio:    { label: 'Estudio',    type: 'css', css: '#e8e8e8' },
  softgray:  { label: 'Gris suave', type: 'css', css: 'linear-gradient(180deg, #c0c4cc 0%, #e8e8ed 100%)' },
  // libres: el fondo sale de las opciones del usuario
  custom:      { label: 'Color libre',  type: 'css' },
  transparent: { label: 'Transparente', type: 'css' },
  // paramétrico (A3): lo dibuja ParametricBackground con el catálogo de backgrounds.js
  param:       { label: 'Paramétrico',  type: 'param', css: '#12151c' },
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

/**
 * Cuerpo del piso cuando el borde es «Isla»: la losa que le da grosor y la roca que cuelga debajo (cono invertido en el disco,
 * tres escalones en el cuadrado), la misma receta que la isla flotante (objectTypes/floating.js). Solo es aspecto: el soporte
 * sigue siendo la cara superior (supports.js) y por debajo del piso no hay nada que pisar.
 */
function IslandBody({ R, square, rock, depth, thick }) {
  const y0 = GROUND_Y - 0.05   // justo bajo la cara superior, sin pelearse con ella
  const mat = <meshStandardMaterial color={rock} roughness={0.95} flatShading />
  if (square) {
    const steps = [[1, 0], [0.7, 1], [0.45, 2], [0.2, 3]]   // [fracción del lado, escalón]
    const hs = depth / 3
    return (
      <>
        <mesh position={[0, y0 - thick / 2, 0]}><boxGeometry args={[2 * R, thick, 2 * R]} />{mat}</mesh>
        {steps.slice(1).map(([f, k]) => (
          <mesh key={k} position={[0, y0 - thick - hs * (k - 0.5), 0]}><boxGeometry args={[2 * R * f, hs, 2 * R * f]} />{mat}</mesh>
        ))}
      </>
    )
  }
  return (
    <>
      <mesh position={[0, y0 - thick / 2, 0]}><cylinderGeometry args={[R, R, thick, 96]} />{mat}</mesh>
      <mesh position={[0, y0 - thick - depth / 2, 0]}><cylinderGeometry args={[R * 0.97, R * 0.1, depth, 48]} />{mat}</mesh>
    </>
  )
}

/** Piso: forma, tamaño, material (textura procedural de floors.js), borde y sombra proyectada. */
function Floor({ floor }) {
  const { size: R, shape, edge, roughness, shadow, color, rock, depth, thick } = floor.params
  const square = shape === 'square'
  // la textura solo se rehace si cambia algo que la afecta (no la forma del borde, la aspereza, la sombra ni la roca)
  const texKey = JSON.stringify([floor.type, { ...floor.params, edge: 0, roughness: 0, shadow: 0, shape: 0, rock: 0, depth: 0, thick: 0 }])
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
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - 0.02, 0]}>
        {geo}
        <meshStandardMaterial key={(map ? 'm' : 'c') + (fade ? 'f' : 'n')} map={map} color={map ? '#ffffff' : color}
          roughness={roughness} transparent={!!fade} alphaMap={fade} depthWrite={!fade} />
      </mesh>
      {edge === 'island' && <IslandBody R={R} square={square} rock={rock} depth={depth} thick={thick} />}
      {/* sombra: ShadowMaterial solo pinta la sombra proyectada por la luz de abajo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y + 0.004, 0]} receiveShadow>
        {geo}
        <shadowMaterial opacity={shadow} transparent depthWrite={false} />
      </mesh>
    </>
  )
}

/** Luces de la escena (lights.js): ambiente, principal (con la sombra) y relleno. Van dentro del <Canvas>. */
function Lights({ light, reach }) {
  const key = lightDir(light.keyAz, light.keyEl), fill = lightDir(light.fillAz, light.fillEl)
  const at = (v, r) => v.map((c) => c * r)
  // La cámara de sombras es ortográfica y mira al origen desde `dist`. Tiene que quedar fuera de todo lo que
  // proyecta (objetos hasta ±60 y 30 de alto) y su fondo (`far`) llegar al otro extremo del piso; con valores
  // fijos (16 y 45) las sombras se cortaban en un piso grande.
  const dist = Math.max(16, reach * 1.5 + 30), far = dist + reach * 1.8 + 40
  // three no recalcula la proyección de la cámara de sombras al cambiar sus límites: sin esto se quedaba con los del
  // piso con que arrancó la aplicación y las sombras se cortaban al cargar un piso más grande
  const keyRef = useRef()
  useLayoutEffect(() => { keyRef.current?.shadow.camera.updateProjectionMatrix() }, [reach, far])
  return (
    <>
      <hemisphereLight args={[light.skyColor, light.groundColor, light.ambient]} />
      <directionalLight ref={keyRef} position={at(key, dist)} intensity={light.keyInt} color={light.keyColor} castShadow={light.keyShadow}
        shadow-mapSize={[4096, 4096]} shadow-bias={-0.018 / far} shadow-normalBias={0.02}
        shadow-camera-left={-reach} shadow-camera-right={reach} shadow-camera-top={reach} shadow-camera-bottom={-reach}
        shadow-camera-near={1} shadow-camera-far={far} />
      <directionalLight position={at(fill, 6)} intensity={light.fillInt} color={light.fillColor} />
    </>
  )
}

/** Luces + escenario + fondo paramétrico (si procede). Va dentro del <Canvas>. */
export default function SceneBackground({ backdrop, stage, background, floor, light = LIGHT_DEFAULT }) {
  const bd = BACKDROPS[backdrop] ?? BACKDROPS.dark
  const R = floor?.params?.size ?? 25
  return (
    <>
      <Lights light={light} reach={floor?.params?.shape === 'square' ? R * 1.45 : R} />
      {STAGES[stage]?.type === 'floor' && floor && <Floor floor={floor} />}
      {bd.type === 'param' && background && <ParametricBackground background={background} />}
    </>
  )
}
