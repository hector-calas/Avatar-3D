import { useMemo } from 'react'
import * as THREE from 'three'
import { OBJECT_TYPES } from './objects.js'

// Dibujo de los objetos del escenario (spec: docs/specs/OBJETOS.md §6). Va dentro del <Canvas>.
// Todas las piezas son geometrías unitarias compartidas y escaladas por malla, así que cambiar un
// parámetro no reconstruye geometrías; los materiales se comparten por color.

const wedge = (() => {
  // triángulo en el plano (profundidad, altura), extruido a lo ancho; alto por detrás (−z)
  const shape = new THREE.Shape()
  shape.moveTo(-0.5, -0.5); shape.lineTo(0.5, -0.5); shape.lineTo(0.5, 0.5); shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  g.rotateY(Math.PI / 2)
  return g
})()

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  sphere: new THREE.SphereGeometry(0.5, 32, 20),
  wedge,
}
const cylCache = new Map()
const cylGeo = (top) => {
  const key = top.toFixed(3)
  if (!cylCache.has(key)) cylCache.set(key, new THREE.CylinderGeometry(0.5 * top, 0.5, 1, 40))
  return cylCache.get(key)
}

const matCache = new Map()
function matFor(color, selected) {
  const key = color + (selected ? '*' : '')
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({
      color, roughness: 0.8, emissive: selected ? '#4a78d8' : '#000000', emissiveIntensity: selected ? 0.12 : 0,
    }))
  }
  return matCache.get(key)
}

function SceneObject({ o, selected }) {
  const t = OBJECT_TYPES[o.type]
  const pj = JSON.stringify(o.params)
  const parts = useMemo(() => t.build(o.params), [t, pj])   // eslint-disable-line react-hooks/exhaustive-deps
  return (
    // X → x, Y (hacia dentro) → −z, Z (arriba) → y
    <group position={[o.x, o.lift, -o.y]} rotation={[0, (o.yaw * Math.PI) / 180, 0]} scale={o.scale}>
      {parts.map((p, i) => (
        <mesh key={i} geometry={p.k === 'cyl' ? cylGeo(p.top ?? 1) : GEO[p.k]}
          material={matFor(o[p.r ?? 'color'], selected)}
          position={p.c} scale={p.s} rotation={p.rot ?? [0, 0, 0]} castShadow receiveShadow />
      ))}
    </group>
  )
}

/** Todos los objetos visibles de la escena; el seleccionado se tiñe de azul. */
export default function SceneObjects({ objects = [], selected = null }) {
  return objects.filter((o) => o.visible && o.type in OBJECT_TYPES)
    .map((o) => <SceneObject key={o.id} o={o} selected={o.id === selected} />)
}
