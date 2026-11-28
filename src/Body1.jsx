import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(
    pairs.map(([r, y]) => new THREE.Vector2(r, y)),
    segs,
  )
}

export default function Body1({
  bottom        = -0.96,
  neckRadius    = 0.2,
  skin          = '#e8b494',
  shoulderW     = 0.75,
  torsoLen      = 0.85,
  bodyType      = 0.40,
  neckLen       = 0.22,
  hipW          = 0.65,
  // longitudes independientes por segmento
  upperArmLen   = 0.90,
  forearmLen    = 0.80,
  thighLen      = 1.50,
  shinLen       = 1.30,
  // multiplicadores de grosor por segmento (1.0 = proporción base)
  upperArmThick = 1.0,
  forearmThick  = 1.0,
  thighThick    = 1.0,
  shinThick     = 1.0,
}) {
  // ── dimensiones derivadas ──────────────────────────────────────────────────
  const torsoW = neckRadius * 1.4 + bodyType * 0.38
  const waistW = torsoW * 0.88

  const neckCY    = bottom - neckLen / 2
  const torsoY    = bottom - neckLen
  const waistY    = torsoY - torsoLen
  const shoulderY = torsoY - 0.20

  const UA = upperArmLen
  const FA = forearmLen
  const TH = thighLen
  const SH = shinLen

  const elbowY    = shoulderY - UA
  const wristY    = elbowY    - FA
  const hipJointX = hipW * 0.45
  const hipJointY = waistY - 0.52
  const kneeY     = hipJointY - TH
  const ankleY    = kneeY     - SH

  // ── radios base proporcionales al volumen corporal ─────────────────────────
  const _aR0 = 0.088 + bodyType * 0.028   // hombro
  const _aR1 = 0.098 + bodyType * 0.034   // pico bíceps
  const _aR2 = 0.062 + bodyType * 0.016   // codo (compartido)
  const _aR3 = 0.070 + bodyType * 0.018   // vientre antebrazo
  const _aR4 = 0.044 + bodyType * 0.010   // muñeca

  const _lR0 = 0.115 + bodyType * 0.042   // cadera
  const _lR1 = 0.128 + bodyType * 0.048   // pico cuádriceps
  const _lR2 = 0.080 + bodyType * 0.024   // rodilla (compartida)
  const _lR3 = 0.092 + bodyType * 0.028   // pico gemelo
  const _lR4 = 0.048 + bodyType * 0.012   // tobillo

  // ── radios aplicados: base × multiplicador del segmento ───────────────────
  const uaR0 = _aR0 * upperArmThick
  const uaR1 = _aR1 * upperArmThick
  const uaR2 = _aR2 * upperArmThick   // salida brazo

  const faR0 = _aR2 * forearmThick    // entrada antebrazo
  const faR1 = _aR3 * forearmThick
  const faR2 = _aR4 * forearmThick    // muñeca

  const thR0 = _lR0 * thighThick
  const thR1 = _lR1 * thighThick
  const thR2 = _lR2 * thighThick      // salida muslo

  const shR0 = _lR2 * shinThick       // entrada tibia
  const shR1 = _lR3 * shinThick
  const shR2 = _lR4 * shinThick       // tobillo

  // ── geometrías de extremidades ─────────────────────────────────────────────
  const upperArmGeo = useMemo(() => lathe([
    [uaR0,  0         ],
    [uaR1, -UA * 0.35 ],
    [uaR2, -UA        ],
  ]), [uaR0, uaR1, uaR2, UA])

  const forearmGeo = useMemo(() => lathe([
    [faR0,  0         ],
    [faR1, -FA * 0.30 ],
    [faR2, -FA        ],
  ]), [faR0, faR1, faR2, FA])

  const thighGeo = useMemo(() => lathe([
    [thR0,  0         ],
    [thR1, -TH * 0.30 ],
    [thR2, -TH        ],
  ]), [thR0, thR1, thR2, TH])

  const shinGeo = useMemo(() => lathe([
    [shR0,  0         ],
    [shR1, -SH * 0.25 ],
    [shR2, -SH        ],
  ]), [shR0, shR1, shR2, SH])

  // ── geometrías de torso ────────────────────────────────────────────────────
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
            <sphereGeometry args={[uaR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          {/* brazo superior */}
          <mesh position={[s * shoulderW, shoulderY, 0]} geometry={upperArmGeo}>{m()}</mesh>
          {/* articulación codo: radio = max de los dos segmentos adyacentes */}
          <mesh position={[s * shoulderW, elbowY, 0]}>
            <sphereGeometry args={[Math.max(uaR2, faR0) * 1.12, 18, 14]} />{m()}
          </mesh>
          {/* antebrazo */}
          <mesh position={[s * shoulderW, elbowY, 0]} geometry={forearmGeo}>{m()}</mesh>
          {/* articulación muñeca */}
          <mesh position={[s * shoulderW, wristY, 0]}>
            <sphereGeometry args={[faR2 * 1.18, 16, 12]} />{m()}
          </mesh>
          {/* mano */}
          <mesh position={[s * shoulderW, wristY - faR2 * 1.6, 0]}
            scale={[1.0, 0.68, 0.52]}>
            <sphereGeometry args={[faR2 * 2.1, 20, 14]} />{m(0.80)}
          </mesh>
        </group>
      ))}

      {/* ── piernas (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          {/* articulación cadera */}
          <mesh position={[s * hipJointX, hipJointY, 0]}>
            <sphereGeometry args={[thR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          {/* muslo */}
          <mesh position={[s * hipJointX, hipJointY, 0]} geometry={thighGeo}>{m()}</mesh>
          {/* articulación rodilla */}
          <mesh position={[s * hipJointX, kneeY, 0]}>
            <sphereGeometry args={[Math.max(thR2, shR0) * 1.14, 20, 16]} />{m()}
          </mesh>
          {/* tibia */}
          <mesh position={[s * hipJointX, kneeY, 0]} geometry={shinGeo}>{m()}</mesh>
          {/* articulación tobillo */}
          <mesh position={[s * hipJointX, ankleY, 0]}>
            <sphereGeometry args={[shR2 * 1.20, 16, 12]} />{m()}
          </mesh>
          {/* pie */}
          <mesh position={[s * hipJointX, ankleY - shR2 * 0.85, shR2 * 1.5]}
            rotation={[-0.22, 0, 0]} scale={[1.05, 0.46, 1.90]}>
            <sphereGeometry args={[shR2 * 1.45, 20, 14]} />{m(0.90)}
          </mesh>
        </group>
      ))}

    </group>
  )
}
