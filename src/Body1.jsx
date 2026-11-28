import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

// ─────────────────────────────────────────────────────────────────────────────
// Body1 — cuerpo orgánico sin ropa.
//
// Mejoras sobre Body.jsx:
//  · Cada segmento de extremidad usa LatheGeometry en lugar de cilindro plano:
//    el perfil define bultos (bíceps, gemelo) y el estrechamiento natural.
//  · Esferas de articulación en los 6 joints por lado (12 total) que cubren
//    los huecos entre segmentos y dan aspecto de articulación real.
//  · Torso idéntico al de Body.jsx (ya es LatheGeometry).
// ─────────────────────────────────────────────────────────────────────────────

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(
    pairs.map(([r, y]) => new THREE.Vector2(r, y)),
    segs,
  )
}

export default function Body1({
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
}) {
  // ── dimensiones derivadas ──────────────────────────────────────────────────
  const torsoW = neckRadius * 1.4 + bodyType * 0.38
  const waistW = torsoW * 0.88

  const neckCY    = bottom - neckLen / 2
  const torsoY    = bottom - neckLen
  const waistY    = torsoY - torsoLen
  const shoulderY = torsoY - 0.20        // pico del hombro (punto 2 del torso superior)

  const UA = 0.90 * armLen               // longitud brazo superior
  const FA = 0.80 * armLen               // longitud antebrazo
  const elbowY = shoulderY - UA
  const wristY = elbowY   - FA

  const hipJointX = hipW * 0.45
  const hipJointY = waistY - 0.52
  const TH = 1.50 * legLen              // muslo
  const SH = 1.30 * legLen              // pierna baja
  const kneeY  = hipJointY - TH
  const ankleY = kneeY     - SH

  // ── radios orgánicos (bodyType escala los más gruesos) ─────────────────────
  // Brazo: hombro → bíceps → codo
  const aR0 = 0.088 + bodyType * 0.028  // entrada brazo (hombro)
  const aR1 = 0.098 + bodyType * 0.034  // pico bíceps (~35 % del brazo)
  const aR2 = 0.062 + bodyType * 0.016  // codo (salida brazo / entrada antebrazo)
  // Antebrazo: codo → vientre antebrazo → muñeca
  const aR3 = 0.070 + bodyType * 0.018  // vientre antebrazo (~30 %)
  const aR4 = 0.044 + bodyType * 0.010  // muñeca

  // Pierna: cadera → cuádriceps → rodilla
  const lR0 = 0.115 + bodyType * 0.042  // entrada muslo (cadera)
  const lR1 = 0.128 + bodyType * 0.048  // pico cuádriceps (~30 %)
  const lR2 = 0.080 + bodyType * 0.024  // rodilla (salida muslo / entrada tibia)
  // Tibia: rodilla → gemelo → tobillo
  const lR3 = 0.092 + bodyType * 0.028  // pico gemelo (~25 %)
  const lR4 = 0.048 + bodyType * 0.012  // tobillo

  // ── geometrías de extremidades ─────────────────────────────────────────────
  const upperArmGeo = useMemo(() => lathe([
    [aR0,  0         ],
    [aR1, -UA * 0.35 ],   // bíceps
    [aR2, -UA        ],
  ]), [aR0, aR1, aR2, UA])

  const forearmGeo = useMemo(() => lathe([
    [aR2,  0         ],
    [aR3, -FA * 0.30 ],   // vientre antebrazo
    [aR4, -FA        ],
  ]), [aR2, aR3, aR4, FA])

  const thighGeo = useMemo(() => lathe([
    [lR0,  0         ],
    [lR1, -TH * 0.30 ],   // cuádriceps
    [lR2, -TH        ],
  ]), [lR0, lR1, lR2, TH])

  const shinGeo = useMemo(() => lathe([
    [lR2,  0         ],
    [lR3, -SH * 0.25 ],   // gemelo
    [lR4, -SH        ],
  ]), [lR2, lR3, lR4, SH])

  // ── geometrías de torso (igual que Body.jsx) ───────────────────────────────
  const torsoGeo = useMemo(() => lathe([
    [neckRadius * 1.15,  0              ],
    [shoulderW,         -0.08           ],
    [shoulderW,         -0.20           ],
    [shoulderW * 0.93,  -0.32           ],
    [torsoW,            -torsoLen * 0.5 ],
    [waistW,            -torsoLen       ],
  ]), [neckRadius, shoulderW, torsoW, waistW, torsoLen])

  const lowerGeo = useMemo(() => lathe([
    [waistW,       0    ],
    [hipW,        -0.22 ],
    [hipW * 0.88, -0.44 ],
    [hipW * 0.38, -0.64 ],
  ]), [waistW, hipW])

  useEffect(() => () => upperArmGeo.dispose(), [upperArmGeo])
  useEffect(() => () => forearmGeo.dispose(),  [forearmGeo])
  useEffect(() => () => thighGeo.dispose(),    [thighGeo])
  useEffect(() => () => shinGeo.dispose(),     [shinGeo])
  useEffect(() => () => torsoGeo.dispose(),    [torsoGeo])
  useEffect(() => () => lowerGeo.dispose(),    [lowerGeo])

  const skinCol = useMemo(() => new THREE.Color(skin), [skin])
  const m = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} />

  return (
    <group>

      {/* ── cuello ── */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        {m()}
      </mesh>

      {/* ── torso superior ── */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>{m()}</mesh>

      {/* ── torso inferior / cadera ── */}
      <mesh position={[0, waistY, 0]} geometry={lowerGeo}>{m()}</mesh>

      {/* ── brazos (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* articulación hombro */}
          <mesh position={[s * shoulderW, shoulderY, 0]}>
            <sphereGeometry args={[aR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          {/* brazo superior */}
          <mesh position={[s * shoulderW, shoulderY, 0]} geometry={upperArmGeo}>{m()}</mesh>
          {/* articulación codo */}
          <mesh position={[s * shoulderW, elbowY, 0]}>
            <sphereGeometry args={[aR2 * 1.12, 18, 14]} />{m()}
          </mesh>
          {/* antebrazo */}
          <mesh position={[s * shoulderW, elbowY, 0]} geometry={forearmGeo}>{m()}</mesh>
          {/* articulación muñeca */}
          <mesh position={[s * shoulderW, wristY, 0]}>
            <sphereGeometry args={[aR4 * 1.18, 16, 12]} />{m()}
          </mesh>
          {/* mano */}
          <mesh position={[s * shoulderW, wristY - aR4 * 1.6, 0]}
            scale={[1.0, 0.68, 0.52]}>
            <sphereGeometry args={[aR4 * 2.1, 20, 14]} />{m(0.80)}
          </mesh>
        </group>
      ))}

      {/* ── piernas (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* articulación cadera */}
          <mesh position={[s * hipJointX, hipJointY, 0]}>
            <sphereGeometry args={[lR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          {/* muslo */}
          <mesh position={[s * hipJointX, hipJointY, 0]} geometry={thighGeo}>{m()}</mesh>
          {/* articulación rodilla */}
          <mesh position={[s * hipJointX, kneeY, 0]}>
            <sphereGeometry args={[lR2 * 1.14, 20, 16]} />{m()}
          </mesh>
          {/* pierna baja */}
          <mesh position={[s * hipJointX, kneeY, 0]} geometry={shinGeo}>{m()}</mesh>
          {/* articulación tobillo */}
          <mesh position={[s * hipJointX, ankleY, 0]}>
            <sphereGeometry args={[lR4 * 1.20, 16, 12]} />{m()}
          </mesh>
          {/* pie */}
          <mesh position={[s * hipJointX, ankleY - lR4 * 0.85, lR4 * 1.5]}
            rotation={[-0.22, 0, 0]} scale={[1.05, 0.46, 1.90]}>
            <sphereGeometry args={[lR4 * 1.45, 20, 14]} />{m(0.90)}
          </mesh>
        </group>
      ))}

    </group>
  )
}
