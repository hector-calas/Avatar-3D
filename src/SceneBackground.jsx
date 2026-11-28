import { Component, Suspense } from 'react'
import { Environment } from '@react-three/drei'
import ParametricBackground from './ParametricBackground.jsx'

// ─────────────────────────────────────────────────────────────────────────────
// Escenarios de fondo.
//   css : el fondo lo pinta el CSS de .stage (el canvas es transparente) y las
//         luces explícitas se escalan con `light`.
//   env : HDR de drei como fondo y fuente de luz; las luces explícitas se anulan
//         (salvo `light`, p. ej. un empujón tenue en «Noche»).
// Los escenarios «libres» (color, imagen, transparente) usan la iluminación del
// preset `dark` salvo que se indique otra cosa.
// ─────────────────────────────────────────────────────────────────────────────
const DARK_LIGHT = { hemi: 1, dir1: 1, dir2: 1 }
const NO_LIGHT = { hemi: 0, dir1: 0, dir2: 0 }

export const SCENARIOS = {
  dark:      { label: 'Oscuro',     type: 'css', css: 'radial-gradient(ellipse at 50% 35%, #2a3347 0%, #12151c 70%)', light: DARK_LIGHT },
  studio:    { label: 'Estudio',    type: 'css', css: '#e8e8e8', light: { hemi: 0.6, dir1: 0.8, dir2: 0.6 } },
  softgray:  { label: 'Gris suave', type: 'css', css: 'linear-gradient(180deg, #c0c4cc 0%, #e8e8ed 100%)', light: { hemi: 0.7, dir1: 0.9, dir2: 0.7 } },
  sunset:    { label: 'Atardecer',  type: 'env', env: 'sunset', light: NO_LIGHT },
  dawn:      { label: 'Amanecer',   type: 'env', env: 'dawn',   light: NO_LIGHT },
  city:      { label: 'Ciudad',     type: 'env', env: 'city',   light: NO_LIGHT },
  forest:    { label: 'Bosque',     type: 'env', env: 'forest', light: NO_LIGHT },
  night:     { label: 'Noche',      type: 'env', env: 'night',  light: { hemi: 0, dir1: 0.25, dir2: 0 } },
  // libres: el fondo sale de las opciones del usuario
  custom:      { label: 'Color libre',  type: 'css', light: { hemi: 0.8, dir1: 0.9, dir2: 0.7 } },
  image:       { label: 'Imagen',       type: 'css', light: { hemi: 0.8, dir1: 0.9, dir2: 0.7 } },
  transparent: { label: 'Transparente', type: 'css', light: DARK_LIGHT },
  // paramétrico (A3): lo dibuja ParametricBackground con el catálogo de backgrounds.js
  param:       { label: 'Paramétrico',  type: 'param', css: '#12151c', light: DARK_LIGHT },
}

/** Estilo de fondo del contenedor .stage para el escenario elegido. */
export function stageStyle(id, { color, image }) {
  const sc = SCENARIOS[id]
  if (!sc || sc.type === 'env') return {}
  if (id === 'custom') return { background: color }
  if (id === 'image') {
    return image
      ? { backgroundImage: `url("${image}")`, backgroundSize: 'cover', backgroundPosition: 'center' }
      : { background: '#12151c' }
  }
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
  return { background: sc.css }
}

// Si el HDR no se puede descargar (sin internet) se deja el fondo transparente en vez de romper la app.
class EnvBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidUpdate(prev) {
    if (prev.envKey !== this.props.envKey && this.state.failed) this.setState({ failed: false })
  }
  render() { return this.state.failed ? null : this.props.children }
}

/** Luces explícitas + (si procede) entorno HDR. Va dentro del <Canvas>. */
export default function SceneBackground({ scenario, background }) {
  const sc = SCENARIOS[scenario] ?? SCENARIOS.dark
  const { hemi, dir1, dir2 } = sc.light
  return (
    <>
      <hemisphereLight args={['#ffffff', '#8a7f78', 0.75 * hemi]} />
      <directionalLight position={[3, 4, 5]} intensity={1.9 * dir1} />
      <directionalLight position={[-4, 1, 3]} intensity={0.55 * dir2} color="#8fb0ff" />
      {sc.type === 'param' && background && <ParametricBackground background={background} />}
      {sc.type === 'env' && (
        <EnvBoundary envKey={sc.env}>
          <Suspense fallback={null}>
            <Environment preset={sc.env} background />
          </Suspense>
        </EnvBoundary>
      )}
    </>
  )
}
