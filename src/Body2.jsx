import { useEffect, useMemo } from 'react'
import * as THREE from 'three'

// ── loft: secciones elípticas independientes por nivel ────────────────────────
// Cada nivel define { y, rx, rz } — ancho (X) y profundidad (Z) distintos.
// Reemplaza LatheGeometry en el torso; las extremidades siguen siendo circulares.
function loft(levels, segs = 36) {
  const nL  = levels.length
  const pos = new Float32Array(nL * (segs + 1) * 3)
  const uv  = new Float32Array(nL * (segs + 1) * 2)
  const idx = []

  for (let i = 0; i < nL; i++) {
    const { y, rx, rz } = levels[i]
    for (let j = 0; j <= segs; j++) {
      const a  = (j / segs) * Math.PI * 2
      const vi = i * (segs + 1) + j
      pos[vi * 3]     = rx * Math.cos(a)
      pos[vi * 3 + 1] = y
      pos[vi * 3 + 2] = rz * Math.sin(a)
      uv[vi * 2]      = j / segs
      uv[vi * 2 + 1]  = i / (nL - 1)
    }
  }
  for (let i = 0; i < nL - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const a = i * (segs + 1) + j
      const b = a + 1
      const c = (i + 1) * (segs + 1) + j
      const d = c + 1
      idx.push(a, d, c, a, b, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('uv',       new THREE.BufferAttribute(uv,  2))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return geo
}

function lathe(pairs, segs = 32) {
  return new THREE.LatheGeometry(pairs.map(([r, y]) => new THREE.Vector2(r, y)), segs)
}

export default function Body2({
  bottom        = -0.96,
  neckRadius    = 0.2,
  skin          = '#e8b494',

  // ── torso: ancho (rx) Y profundidad (rz) por zona ─────────────────────────
  shoulderW     = 0.75,   // ancho hombros
  shoulderD     = 0.38,   // profundidad hombros
  chestD        = 0.42,   // profundidad pecho (puede ser mayor que shoulderD)
  waistW        = 0.44,   // ancho cintura
  waistD        = 0.26,   // profundidad cintura
  hipW          = 0.65,   // ancho caderas
  hipD          = 0.38,   // profundidad caderas
  torsoLen      = 0.85,
  neckLen       = 0.22,
  bodyType      = 0.40,   // escala global del grosor de extremidades

  // ── rasgos de volumen (0 = ausente, 1 = máximo) ───────────────────────────
  bustSize      = 0.0,   // busto femenino
  bustSag       = 0.0,   // caída (0 = firme, 1 = caído)
  bustSep       = 0.5,   // separación horizontal
  bustHeight    = 0.5,   // posición vertical (0 = alto, 1 = bajo)
  pectSize      = 0.0,   // pectoral masculino
  glutSize      = 0.0,   // glúteos
  glutRound     = 0.5,   // forma (0 = plano/masc, 1 = redondo/fem)
  glutSep       = 0.5,   // separación entre las dos nalgas
  glutHeight    = 0.5,   // posición vertical (0 = alto, 1 = bajo)
  bellySize     = 0.0,   // abdomen
  bellyLow      = 0.0,   // posición (0 = alto/cervecero, 1 = bajo/caído)

  // ── extremidades (igual que Body1) ────────────────────────────────────────
  upperArmLen   = 0.90,
  forearmLen    = 0.80,
  thighLen      = 1.50,
  shinLen       = 1.30,
  upperArmThick = 1.0,
  forearmThick  = 1.0,
  thighThick    = 1.0,
  shinThick     = 1.0,
}) {
  // ── posiciones Y ────────────────────────────────────────────────────────────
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

  // ancho al nivel del pecho (derivado; hombros se estrechan levemente)
  const chestW = shoulderW * 0.90

  // ── radios base de extremidades ─────────────────────────────────────────────
  const _aR0 = 0.088 + bodyType * 0.028
  const _aR1 = 0.098 + bodyType * 0.034
  const _aR2 = 0.062 + bodyType * 0.016
  const _aR3 = 0.070 + bodyType * 0.018
  const _aR4 = 0.044 + bodyType * 0.010
  const _lR0 = 0.115 + bodyType * 0.042
  const _lR1 = 0.128 + bodyType * 0.048
  const _lR2 = 0.080 + bodyType * 0.024
  const _lR3 = 0.092 + bodyType * 0.028
  const _lR4 = 0.048 + bodyType * 0.012

  const uaR0 = _aR0 * upperArmThick
  const uaR1 = _aR1 * upperArmThick
  const uaR2 = _aR2 * upperArmThick
  const faR0 = _aR2 * forearmThick
  const faR1 = _aR3 * forearmThick
  const faR2 = _aR4 * forearmThick
  const thR0 = _lR0 * thighThick
  const thR1 = _lR1 * thighThick
  const thR2 = _lR2 * thighThick
  const shR0 = _lR2 * shinThick
  const shR1 = _lR3 * shinThick
  const shR2 = _lR4 * shinThick

  // ── geometrías de torso (loft elíptico) ─────────────────────────────────────
  const torsoGeo = useMemo(() => loft([
    { y: 0,               rx: neckRadius * 1.15, rz: neckRadius * 1.10 },
    { y: -0.08,           rx: shoulderW,          rz: shoulderD },
    { y: -0.20,           rx: shoulderW,          rz: shoulderD },
    { y: -0.32,           rx: chestW,             rz: chestD },
    { y: -torsoLen * 0.55,rx: chestW * 0.88,      rz: (chestD + waistD) * 0.52 },
    { y: -torsoLen,       rx: waistW,             rz: waistD },
  ]), [neckRadius, shoulderW, shoulderD, chestW, chestD, waistW, waistD, torsoLen])

  const lowerGeo = useMemo(() => loft([
    { y: 0,     rx: waistW,         rz: waistD },
    { y: -0.22, rx: hipW,           rz: hipD },
    { y: -0.44, rx: hipW  * 0.88,   rz: hipD  * 0.85 },
    { y: -0.64, rx: hipW  * 0.38,   rz: hipD  * 0.35 },
  ]), [waistW, waistD, hipW, hipD])

  // ── geometrías de extremidades (sección circular) ───────────────────────────
  const upperArmGeo = useMemo(() => lathe([
    [uaR0, 0], [uaR1, -UA * 0.35], [uaR2, -UA],
  ]), [uaR0, uaR1, uaR2, UA])

  const forearmGeo = useMemo(() => lathe([
    [faR0, 0], [faR1, -FA * 0.30], [faR2, -FA],
  ]), [faR0, faR1, faR2, FA])

  const thighGeo = useMemo(() => lathe([
    [thR0, 0], [thR1, -TH * 0.30], [thR2, -TH],
  ]), [thR0, thR1, thR2, TH])

  const shinGeo = useMemo(() => lathe([
    [shR0, 0], [shR1, -SH * 0.25], [shR2, -SH],
  ]), [shR0, shR1, shR2, SH])

  useEffect(() => () => torsoGeo.dispose(),   [torsoGeo])
  useEffect(() => () => lowerGeo.dispose(),   [lowerGeo])
  useEffect(() => () => upperArmGeo.dispose(),[upperArmGeo])
  useEffect(() => () => forearmGeo.dispose(), [forearmGeo])
  useEffect(() => () => thighGeo.dispose(),   [thighGeo])
  useEffect(() => () => shinGeo.dispose(),    [shinGeo])

  const skinCol = useMemo(() => new THREE.Color(skin), [skin])
  const m = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} />

  // ── rasgos de volumen: posiciones, radios y escalas ──────────────────────
  // Busto femenino: esferas redondas con caída opcional
  const bustR     = bustSize * 0.24
  const bustSepXv = shoulderW * (0.18 + bustSep * 0.20)
  const bustYwv   = torsoY - torsoLen * (0.20 + bustHeight * 0.25) - bustSag * bustR * 0.3
  const bustZwv   = chestD * 0.85 + bustR * 0.3

  // Pectoral masculino: elipsoide plano y ancho
  const pectR  = pectSize * 0.20
  const pectX  = shoulderW * 0.32
  const pectYw = torsoY - torsoLen * 0.22
  const pectZw = chestD * 0.60 + pectR * 0.3

  // Glúteos: dos nalgas con forma interpolada masc↔fem
  const glutR     = glutSize * 0.24
  const glutSepXv = hipW * (0.10 + glutSep * 0.28)
  const glutYwv   = waistY - (0.08 + glutHeight * 0.22)
  const glutZwv   = -(hipD * 0.90 + glutR * 0.4)
  const gSx       = 1.35 - glutRound * 0.45   // 1.35 (plano) → 0.90 (redondo)
  const gSy       = 0.65 + glutRound * 0.45   // 0.65 (aplastado) → 1.10 (alto)
  const gSz       = 0.90 + glutRound * 0.10   // 0.90 → 1.00

  // Abdomen
  const bellyR   = bellySize * 0.20
  const bellyYwv = waistY - (0.05 + bellyLow * 0.18)
  const bellyZwv = waistD * 0.85 + bellyR * 0.4
  const bellySx  = 1.25 + bellyLow * 0.15
  const bellySy  = 1.10 - bellyLow * 0.15

  return (
    <group>

      {/* ── cuello ── */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        {m()}
      </mesh>

      {/* ── torso superior (loft elíptico) ── */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>{m()}</mesh>

      {/* ── torso inferior / cadera (loft elíptico) ── */}
      <mesh position={[0, waistY, 0]} geometry={lowerGeo}>{m()}</mesh>

      {/* ── busto femenino (×2) ── */}
      {bustSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * bustSepXv, bustYwv, bustZwv]}
          rotation={[bustSag * 0.35, 0, 0]}
          scale={[0.90, 1.0 + bustSag * 0.35, 0.78]}>
          <sphereGeometry args={[bustR, 20, 16]} />
          {m(0.75)}
        </mesh>
      ))}

      {/* ── pectoral masculino (×2) ── */}
      {pectSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * pectX, pectYw, pectZw]}
          rotation={[0.20, 0, s * 0.18]}
          scale={[1.50, 0.75, 0.45]}>
          <sphereGeometry args={[pectR, 20, 16]} />
          {m(0.70)}
        </mesh>
      ))}

      {/* ── glúteos (×2 nalgas) ── */}
      {glutSize > 0.01 && [-1, 1].map((s) => (
        <mesh key={s}
          position={[s * glutSepXv, glutYwv, glutZwv]}
          scale={[gSx, gSy, gSz]}>
          <sphereGeometry args={[glutR, 20, 16]} />
          {m(0.80)}
        </mesh>
      ))}

      {/* ── abdomen ── */}
      {bellySize > 0.01 && (
        <mesh position={[0, bellyYwv, bellyZwv]}
          scale={[bellySx, bellySy, 1.0]}>
          <sphereGeometry args={[bellyR, 20, 16]} />
          {m(0.80)}
        </mesh>
      )}

      {/* ── brazos (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * shoulderW, shoulderY, 0]}>
            <sphereGeometry args={[uaR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          <mesh position={[s * shoulderW, shoulderY, 0]} geometry={upperArmGeo}>{m()}</mesh>
          <mesh position={[s * shoulderW, elbowY, 0]}>
            <sphereGeometry args={[Math.max(uaR2, faR0) * 1.12, 18, 14]} />{m()}
          </mesh>
          <mesh position={[s * shoulderW, elbowY, 0]} geometry={forearmGeo}>{m()}</mesh>
          <mesh position={[s * shoulderW, wristY, 0]}>
            <sphereGeometry args={[faR2 * 1.18, 16, 12]} />{m()}
          </mesh>
          <mesh position={[s * shoulderW, wristY - faR2 * 1.6, 0]}
            scale={[1.0, 0.68, 0.52]}>
            <sphereGeometry args={[faR2 * 2.1, 20, 14]} />{m(0.80)}
          </mesh>
        </group>
      ))}

      {/* ── piernas (×2) ── */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * hipJointX, hipJointY, 0]}>
            <sphereGeometry args={[thR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          <mesh position={[s * hipJointX, hipJointY, 0]} geometry={thighGeo}>{m()}</mesh>
          <mesh position={[s * hipJointX, kneeY, 0]}>
            <sphereGeometry args={[Math.max(thR2, shR0) * 1.14, 20, 16]} />{m()}
          </mesh>
          <mesh position={[s * hipJointX, kneeY, 0]} geometry={shinGeo}>{m()}</mesh>
          <mesh position={[s * hipJointX, ankleY, 0]}>
            <sphereGeometry args={[shR2 * 1.20, 16, 12]} />{m()}
          </mesh>
          <mesh position={[s * hipJointX, ankleY - shR2 * 0.85, shR2 * 1.5]}
            rotation={[-0.22, 0, 0]} scale={[1.05, 0.46, 1.90]}>
            <sphereGeometry args={[shR2 * 1.45, 20, 14]} />{m(0.90)}
          </mesh>
        </group>
      ))}

    </group>
  )
}
