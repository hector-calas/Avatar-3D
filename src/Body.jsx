import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), segs)
}

export default function Body({
  bottom     = -0.96,
  neckRadius = 0.2,
  skin       = '#e8b494',
  shoulderW  = 0.75,
  torsoLen   = 0.85,
  bodyType   = 0.40,
  neckLen    = 0.22,
  clothingType  = 'shirt',
  clothingColor = '#2a4a7f',
}) {
  const torsoW  = neckRadius * 1.4 + bodyType * 0.38
  const neckCY  = bottom - neckLen / 2        // centro del cilindro del cuello
  const torsoY  = bottom - neckLen            // origen del LatheGeometry del torso

  // ── geometrías ────────────────────────────────────────────────────────────
  const torsoGeo = useMemo(() => lathe([
    [neckRadius * 1.15,      0              ],
    [shoulderW,             -0.08           ],
    [shoulderW,             -0.20           ],
    [shoulderW * 0.93,      -0.32           ],
    [torsoW,                -torsoLen * 0.5 ],
    [torsoW * 0.88,         -torsoLen       ],
  ]), [neckRadius, shoulderW, torsoW, torsoLen])

  const clothGeo = useMemo(() => clothingType !== 'none' ? lathe([
    [shoulderW * 1.02,            -0.20           ],
    [shoulderW * 0.93 * 1.02,     -0.32           ],
    [torsoW * 1.02,               -torsoLen * 0.5 ],
    [torsoW * 0.88 * 1.02,        -torsoLen       ],
  ]) : null, [clothingType, shoulderW, torsoW, torsoLen])

  useEffect(() => () => torsoGeo.dispose(), [torsoGeo])
  useEffect(() => () => { clothGeo?.dispose() }, [clothGeo])

  // ── colores ───────────────────────────────────────────────────────────────
  const skinCol  = useMemo(() => new THREE.Color(skin), [skin])
  const shirtCol = useMemo(() => new THREE.Color(clothingColor), [clothingColor])

  return (
    <group>
      {/* cuello */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        <meshStandardMaterial color={skinCol} roughness={0.75} />
      </mesh>

      {/* hombros + torso (piel) */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>
        <meshStandardMaterial color={skinCol} roughness={0.75} />
      </mesh>

      {/* ropa */}
      {clothGeo && (
        <mesh position={[0, torsoY, 0]} geometry={clothGeo}>
          <meshStandardMaterial color={shirtCol} roughness={0.85} />
        </mesh>
      )}
    </group>
  )
}
