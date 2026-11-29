import { useMemo } from 'react'
import * as THREE from 'three'

// Ejes de referencia con convención diestra (regla de la mano derecha) y Z arriba:
//   X → derecha de la pantalla, Y → hacia dentro (lejos de la cámara), Z → arriba.
// En el sistema interno de three.js (Y arriba) eso es: X = +x, Y = −z, Z = +y.
// Solo se dibujan los semiejes positivos, terminados en flecha. Va dentro de <GizmoHelper>.
const AXES = [
  { label: 'X', color: '#ff5d5d', dir: [1, 0, 0] },
  { label: 'Y', color: '#5dd25d', dir: [0, 0, -1] },
  { label: 'Z', color: '#5d9bff', dir: [0, 1, 0] },
]

const _up = new THREE.Vector3(0, 1, 0)

function labelTexture(text, color) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')
  g.font = 'bold 44px sans-serif'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = color
  g.fillText(text, 32, 34)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Axis({ label, color, dir }) {
  const quat = useMemo(() => new THREE.Quaternion().setFromUnitVectors(_up, new THREE.Vector3(...dir)), [dir])
  const tex = useMemo(() => labelTexture(label, color), [label, color])
  const pos = dir.map((v) => v * 1.4)
  return (
    <group>
      <group quaternion={quat}>
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[0.035, 0.035, 0.8, 10]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <coneGeometry args={[0.1, 0.3, 14]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
      <sprite position={pos} scale={0.55} renderOrder={10}>
        <spriteMaterial map={tex} depthTest={false} transparent toneMapped={false} />
      </sprite>
    </group>
  )
}

export default function AxesGizmo() {
  return (
    <group scale={38}>
      {AXES.map((a) => <Axis key={a.label} {...a} />)}
    </group>
  )
}
