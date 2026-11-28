import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), segs)
}

// ── Piezas: 1 cuello, 2 torsos, 2×3 brazo, 2×3 pierna = 15 mallas ──────────
export default function Body({
  bottom     = -0.96,
  neckRadius = 0.2,
  skin       = '#e8b494',
  shoulderW  = 0.75,
  torsoLen   = 0.85,
  bodyType   = 0.40,
  neckLen    = 0.22,
  hipW       = 0.65,
  armLen     = 1.0,
  legLen     = 1.0,
  clothingType  = 'shirt',   // none | shirt | pants | full
  clothingColor = '#2a4a7f',
  pantsColor    = '#2a3a2f',
}) {
  // ── dimensiones derivadas ──────────────────────────────────────────────────
  const torsoW = neckRadius * 1.4 + bodyType * 0.38
  const waistW = torsoW * 0.88

  // posiciones Y en espacio mundo
  const neckCY    = bottom - neckLen / 2
  const torsoY    = bottom - neckLen          // origen torso superior
  const waistY    = torsoY - torsoLen          // origen torso inferior

  // hombros (punto 2 del perfil superior, Δy = -0.20)
  const shoulderY = torsoY - 0.20

  // brazo
  const UA = 0.90 * armLen                    // upper arm length
  const FA = 0.80 * armLen                    // forearm length
  const elbowY = shoulderY - UA
  const wristY = elbowY - FA

  // cadera / piernas
  const hipJointX = hipW * 0.45
  const hipJointY = waistY - 0.52            // dentro del torso inferior
  const TH = 1.50 * legLen                   // muslo
  const SH = 1.30 * legLen                   // pierna baja
  const kneeY  = hipJointY - TH
  const ankleY = kneeY - SH

  // radios adaptados al volumen corporal
  const aR1 = 0.080 + bodyType * 0.025       // brazo superior
  const aR2 = 0.065 + bodyType * 0.015       // antebrazo
  const lR1 = 0.110 + bodyType * 0.045       // muslo
  const lR2 = 0.080 + bodyType * 0.025       // pierna baja

  // ── geometrías (solo se recalculan cuando cambian los parámetros) ──────────
  const torsoGeo = useMemo(() => lathe([
    [neckRadius * 1.15, 0           ],
    [shoulderW,        -0.08        ],
    [shoulderW,        -0.20        ],
    [shoulderW * 0.93, -0.32        ],
    [torsoW,           -torsoLen * 0.5],
    [waistW,           -torsoLen    ],
  ]), [neckRadius, shoulderW, torsoW, waistW, torsoLen])

  const lowerGeo = useMemo(() => lathe([
    [waistW,       0    ],
    [hipW,        -0.22 ],
    [hipW * 0.88, -0.44 ],
    [hipW * 0.38, -0.64 ],
  ]), [waistW, hipW])

  const shirtGeo = useMemo(() =>
    clothingType === 'shirt' || clothingType === 'full' ? lathe([
      [shoulderW * 1.02,            -0.20        ],
      [shoulderW * 0.93 * 1.02,     -0.32        ],
      [torsoW * 1.02,               -torsoLen * 0.5],
      [waistW * 1.02,               -torsoLen    ],
    ]) : null,
  [clothingType, shoulderW, torsoW, waistW, torsoLen])

  const pantsGeo = useMemo(() =>
    clothingType === 'pants' || clothingType === 'full' ? lathe([
      [waistW * 1.02,       0    ],
      [hipW * 1.02,        -0.22 ],
      [hipW * 0.88 * 1.02, -0.44 ],
      [hipW * 0.38 * 1.02, -0.64 ],
    ]) : null,
  [clothingType, waistW, hipW])

  useEffect(() => () => torsoGeo.dispose(), [torsoGeo])
  useEffect(() => () => lowerGeo.dispose(), [lowerGeo])
  useEffect(() => () => { shirtGeo?.dispose() }, [shirtGeo])
  useEffect(() => () => { pantsGeo?.dispose() }, [pantsGeo])

  // ── colores ───────────────────────────────────────────────────────────────
  const skinCol  = useMemo(() => new THREE.Color(skin), [skin])
  const shirtCol = useMemo(() => new THREE.Color(clothingColor), [clothingColor])
  const pantsCol = useMemo(() => new THREE.Color(pantsColor), [pantsColor])

  const hasShirt = clothingType === 'shirt' || clothingType === 'full'
  const hasPants = clothingType === 'pants' || clothingType === 'full'

  const mat = (col, rough = 0.75) => (
    <meshStandardMaterial color={col} roughness={rough} />
  )

  return (
    <group>

      {/* ── cuello ── */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        {mat(skinCol)}
      </mesh>

      {/* ── torso superior (piel) ── */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>
        {mat(skinCol)}
      </mesh>

      {/* ── torso inferior / cadera ── */}
      <mesh position={[0, waistY, 0]} geometry={lowerGeo}>
        {mat(hasPants ? pantsCol : skinCol, 0.80)}
      </mesh>

      {/* ── camiseta ── */}
      {shirtGeo && (
        <mesh position={[0, torsoY, 0]} geometry={shirtGeo}>
          {mat(shirtCol, 0.85)}
        </mesh>
      )}

      {/* ── pantalón (cadera) ── */}
      {pantsGeo && (
        <mesh position={[0, waistY, 0]} geometry={pantsGeo}>
          {mat(pantsCol, 0.85)}
        </mesh>
      )}

      {/* ── brazos (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* brazo superior */}
          <mesh position={[s * shoulderW, shoulderY - UA / 2, 0]}>
            <cylinderGeometry args={[aR1 * 0.85, aR1, UA, 20]} />
            {mat(hasShirt ? shirtCol : skinCol, hasShirt ? 0.85 : 0.75)}
          </mesh>
          {/* antebrazo */}
          <mesh position={[s * shoulderW, elbowY - FA / 2, 0]}>
            <cylinderGeometry args={[aR2 * 0.80, aR2, FA, 20]} />
            {mat(skinCol)}
          </mesh>
          {/* mano */}
          <mesh position={[s * shoulderW, wristY - 0.07, 0]} scale={[1.0, 0.72, 0.58]}>
            <sphereGeometry args={[aR2 * 1.15, 16, 12]} />
            {mat(skinCol)}
          </mesh>
        </group>
      ))}

      {/* ── piernas (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* muslo */}
          <mesh position={[s * hipJointX, hipJointY - TH / 2, 0]}>
            <cylinderGeometry args={[lR1 * 0.85, lR1, TH, 24]} />
            {mat(hasPants ? pantsCol : skinCol, hasPants ? 0.85 : 0.75)}
          </mesh>
          {/* pierna baja */}
          <mesh position={[s * hipJointX, kneeY - SH / 2, 0]}>
            <cylinderGeometry args={[lR2 * 0.78, lR2, SH, 24]} />
            {mat(hasPants ? pantsCol : skinCol, hasPants ? 0.85 : 0.75)}
          </mesh>
          {/* pie */}
          <mesh position={[s * hipJointX, ankleY - 0.09, 0.10]}
            rotation={[-0.18, 0, 0]} scale={[1.0, 0.48, 1.65]}>
            <sphereGeometry args={[lR2 * 0.95, 16, 12]} />
            {mat(skinCol, 0.90)}
          </mesh>
        </group>
      ))}

    </group>
  )
}
