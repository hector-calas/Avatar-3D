import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame } from '@react-three/fiber'

// Puntos de la suela en el sistema local del pie, [y, z] en unidades del radio del tobillo
// (talón, bola, dedos, punta). Sirven para hallar el punto más bajo del pie.
const SOLE_PTS = [[-1.3, -0.5], [-1.52, 1.5], [-1.4, 3.0], [-1.15, 4.0]]
const _sole = new THREE.Vector3()

// ── loft: secciones elípticas independientes por nivel ────────────────────────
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

  // ── torso ─────────────────────────────────────────────────────────────────
  shoulderW     = 0.75,
  shoulderD     = 0.38,
  chestD        = 0.42,
  waistW        = 0.44,
  waistD        = 0.26,
  hipW          = 0.65,
  hipD          = 0.38,
  torsoLen      = 0.85,
  neckLen       = 0.22,
  bodyType      = 0.40,

  // ── rasgos de volumen ─────────────────────────────────────────────────────
  bustSize      = 0.0,
  bustSag       = 0.0,
  bustSep       = 0.5,
  bustHeight    = 0.5,
  pectSize      = 0.0,
  glutSize      = 0.0,
  glutRound     = 0.5,
  glutSep       = 0.5,
  glutHeight    = 0.5,
  bellySize     = 0.0,
  bellyLow      = 0.0,

  // ── extremidades ──────────────────────────────────────────────────────────
  upperArmLen   = 0.90,
  forearmLen    = 0.80,
  thighLen      = 1.50,
  shinLen       = 1.30,
  upperArmThick = 1.0,
  forearmThick  = 1.0,
  thighThick    = 1.0,
  shinThick     = 1.0,

  // ── postura estática (se aplica cuando no hay animación activa en ese joint)
  poseArmRaiseR = 0,    // 0=abajo  1=horizontal
  poseArmRaiseL = 0,
  poseArmFwdR   = 0,    // -1=atrás 0=neutral 1=adelante
  poseArmFwdL   = 0,
  poseElbowR    = 0,    // 0=recto  1=90°
  poseElbowL    = 0,
  poseLegFwdR   = 0,    // -20–160 °
  poseLegFwdL   = 0,
  poseLegAbdR   = 0,    // 0–90 ° apertura lateral
  poseLegAbdL   = 0,
  poseKneeR     = 0,    // 0–(-150) °
  poseKneeL     = 0,

  // ── movimiento ────────────────────────────────────────────────────────────
  walking       = false,
  walkSpeed     = 1.0,
  waving        = false,
  waveMode      = 'continuo',
  waveCycles    = 3,
  onWaveDone,
  wavingLeft    = false,
  waveLeftMode  = 'continuo',
  waveLeftCycles = 3,
  onWaveLeftDone,

  // ── anclaje al suelo (null = desactivado) ─────────────────────────────────
  anchorRef     = null,   // grupo que se desplaza en Y (lo posee Face)
  groundY       = null,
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

  const hipJointX = hipW * 0.45
  const hipJointY = waistY - 0.52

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

  // ── geometrías ──────────────────────────────────────────────────────────────
  const torsoGeo = useMemo(() => loft([
    { y: 0,               rx: neckRadius * 1.15, rz: neckRadius * 1.10 },
    { y: -0.08,           rx: shoulderW,          rz: shoulderD },
    { y: -0.20,           rx: shoulderW,          rz: shoulderD },
    { y: -0.32,           rx: chestW,             rz: chestD },
    { y: -torsoLen * 0.55,rx: chestW * 0.88,      rz: (chestD + waistD) * 0.52 },
    { y: -torsoLen,       rx: waistW,             rz: waistD },
  ]), [neckRadius, shoulderW, shoulderD, chestW, chestD, waistW, waistD, torsoLen])

  const lowerGeo = useMemo(() => loft([
    { y: 0,     rx: waistW,       rz: waistD },
    { y: -0.22, rx: hipW,         rz: hipD },
    { y: -0.44, rx: hipW * 0.88,  rz: hipD * 0.85 },
    { y: -0.64, rx: hipW * 0.38,  rz: hipD * 0.35 },
  ]), [waistW, waistD, hipW, hipD])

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

  useEffect(() => () => torsoGeo.dispose(),    [torsoGeo])
  useEffect(() => () => lowerGeo.dispose(),    [lowerGeo])
  useEffect(() => () => upperArmGeo.dispose(), [upperArmGeo])
  useEffect(() => () => forearmGeo.dispose(),  [forearmGeo])
  useEffect(() => () => thighGeo.dispose(),    [thighGeo])
  useEffect(() => () => shinGeo.dispose(),     [shinGeo])

  const skinCol = useMemo(() => new THREE.Color(skin), [skin])
  const m  = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} />
  // LatheGeometry es un tubo abierto sin tapas → DoubleSide para que no parezca hueco
  const mD = (rough = 0.72) => <meshStandardMaterial color={skinCol} roughness={rough} side={THREE.DoubleSide} />

  // ── rasgos de volumen ────────────────────────────────────────────────────────
  const bustR     = bustSize * 0.24
  const bustSepXv = shoulderW * (0.18 + bustSep * 0.20)
  const bustYwv   = torsoY - torsoLen * (0.20 + bustHeight * 0.25) - bustSag * bustR * 0.3
  const bustZwv   = chestD * 0.85 + bustR * 0.3

  const pectR  = pectSize * 0.20
  const pectX  = shoulderW * 0.32
  const pectYw = torsoY - torsoLen * 0.22
  const pectZw = chestD * 0.60 + pectR * 0.3

  const glutR     = glutSize * 0.24
  const glutSepXv = hipW * (0.10 + glutSep * 0.28)
  const glutYwv   = waistY - (0.08 + glutHeight * 0.22)
  const glutZwv   = -(hipD * 0.90 + glutR * 0.4)
  const gSx       = 1.35 - glutRound * 0.45
  const gSy       = 0.65 + glutRound * 0.45
  const gSz       = 0.90 + glutRound * 0.10

  const bellyR   = bellySize * 0.20
  const bellyYwv = waistY - (0.05 + bellyLow * 0.18)
  const bellyZwv = waistD * 0.85 + bellyR * 0.4
  const bellySx  = 1.25 + bellyLow * 0.15
  const bellySy  = 1.10 - bellyLow * 0.15

  // ── refs de animación ───────────────────────────────────────────────────────
  // i=0 → lado izquierdo (s=-1), i=1 → lado derecho (s=1)
  const walkPhase      = useRef(0)
  const wavePhase      = useRef(0)
  const waveCountRef   = useRef(0)
  const waveDoneRef    = useRef(false)
  const waveLeftPhase      = useRef(0)
  const waveLeftCountRef   = useRef(0)
  const waveLeftDoneRef    = useRef(false)
  const bodyRef        = useRef()
  const shoulderRefs   = useRef([null, null])
  const elbowRefs      = useRef([null, null])
  const hipRefs        = useRef([null, null])
  const kneeRefs       = useRef([null, null])
  const footRefs       = useRef([null, null])
  const armPush        = useRef([0, 0])   // abducción extra (rad) para que los brazos no atraviesen el suelo

  useEffect(() => {
    if (waving) {
      wavePhase.current    = 0
      waveCountRef.current = 0
      waveDoneRef.current  = false
    }
  }, [waving])

  useEffect(() => {
    if (wavingLeft) {
      waveLeftPhase.current    = 0
      waveLeftCountRef.current = 0
      waveLeftDoneRef.current  = false
    }
  }, [wavingLeft])

  useFrame((_, dt) => {
    if (walking) walkPhase.current = (walkPhase.current + dt * walkSpeed * 5.5) % (Math.PI * 2)

    const isWavingActive = waving && !waveDoneRef.current
    if (isWavingActive) {
      const prev = wavePhase.current
      wavePhase.current = (prev + dt * 6.0) % (Math.PI * 2)
      if (wavePhase.current < prev) {
        waveCountRef.current += 1
        if (waveMode === 'ciclos' && waveCountRef.current >= waveCycles) {
          waveDoneRef.current = true
          onWaveDone?.()
        }
      }
    }

    const isWavingLeftActive = wavingLeft && !waveLeftDoneRef.current
    if (isWavingLeftActive) {
      const prev = waveLeftPhase.current
      waveLeftPhase.current = (prev + dt * 6.0) % (Math.PI * 2)
      if (waveLeftPhase.current < prev) {
        waveLeftCountRef.current += 1
        if (waveLeftMode === 'ciclos' && waveLeftCountRef.current >= waveLeftCycles) {
          waveLeftDoneRef.current = true
          onWaveLeftDone?.()
        }
      }
    }

    const p   = walkPhase.current
    const wp  = wavePhase.current
    const wlp = waveLeftPhase.current
    const decay = Math.exp(-dt * 7)
    const k     = 1 - Math.exp(-dt * 8)   // factor de aproximación suave

    for (let i = 0; i < 2; i++) {
      const isRight  = i === 1
      const legPhase = p + i * Math.PI
      const armPhase = p + (1 - i) * Math.PI

      const hip      = hipRefs.current[i]
      const knee     = kneeRefs.current[i]
      const foot     = footRefs.current[i]
      const shoulder = shoulderRefs.current[i]
      const elbow    = elbowRefs.current[i]

      // ── piernas ───────────────────────────────────────────────────────────
      if (walking) {
        const hipT  = 0.42 * Math.sin(legPhase)
        const kneeT = 0.40 * Math.max(0, Math.sin(legPhase + 0.55))
        if (hip)  hip.rotation.x  = hipT
        if (knee) knee.rotation.x = kneeT
        if (foot) foot.rotation.x = -(hipT + kneeT) * 0.52
      } else {
        const pLeg  = -(isRight ? poseLegFwdR : poseLegFwdL) * Math.PI / 180
        const pKnee = -(isRight ? poseKneeR : poseKneeL) * Math.PI / 180
        if (hip)  hip.rotation.x  += (pLeg  - hip.rotation.x)  * k
        if (knee) knee.rotation.x += (pKnee - knee.rotation.x) * k
        if (foot) foot.rotation.x *= decay
      }

      // apertura lateral: siempre hacia la pose, independiente de walking
      const pAbd = isRight ? poseLegAbdR * Math.PI / 180 : -poseLegAbdL * Math.PI / 180
      if (hip) hip.rotation.z += (pAbd - hip.rotation.z) * k

      // ── hombros: saludo tiene prioridad sobre marcha y postura ───────────
      if (shoulder) {
        if (isRight && isWavingActive) {
          shoulder.rotation.x += (-0.40 - shoulder.rotation.x) * k
          shoulder.rotation.z += ( 1.48 - shoulder.rotation.z) * k
          if (elbow) elbow.rotation.z += ( 1.57 + Math.sin(wp)  * 0.42 - elbow.rotation.z) * k
        } else if (!isRight && isWavingLeftActive) {
          shoulder.rotation.x += (-0.40 - shoulder.rotation.x) * k
          shoulder.rotation.z += (-1.48 - shoulder.rotation.z) * k
          if (elbow) elbow.rotation.z += (-1.57 - Math.sin(wlp) * 0.42 - elbow.rotation.z) * k
        } else {
          const pushZ   = (groundY != null ? armPush.current[i] : 0)
          const pRaiseZ = isRight ?  poseArmRaiseR * Math.PI / 180 + pushZ : -poseArmRaiseL * Math.PI / 180 - pushZ
          const pFwdX   = isRight ? -poseArmFwdR * Math.PI / 180 : -poseArmFwdL  * Math.PI / 180
          const pElbX   = isRight ? -poseElbowR  * Math.PI / 2   : -poseElbowL  * Math.PI / 2
          if (walking) {
            shoulder.rotation.x  = 0.28 * Math.sin(armPhase)      // swing normal
            shoulder.rotation.z += (pRaiseZ - shoulder.rotation.z) * k  // mantener postura lateral
          } else {
            shoulder.rotation.x += (pFwdX   - shoulder.rotation.x) * k
            shoulder.rotation.z += (pRaiseZ - shoulder.rotation.z) * k
          }
          if (elbow) {
            elbow.rotation.x += (pElbX - elbow.rotation.x) * k
            elbow.rotation.z *= decay  // resetear z (podría venir de un saludo previo)
          }
        }
      }
    }

    // bob vertical leve: dos pulsos por ciclo de paso
    if (bodyRef.current) {
      const bobTarget = walking ? 0.013 * Math.abs(Math.sin(p)) : 0
      bodyRef.current.position.y +=
        (bobTarget - bodyRef.current.position.y) * (walking ? 0.35 : 1 - decay)
    }

    // ── anclaje al suelo: sube/baja el avatar para que la suela más baja toque groundY ──
    const lift = anchorRef?.current
    if (groundY == null) armPush.current[0] = armPush.current[1] = 0
    if (lift && groundY != null) {
      lift.updateMatrixWorld(true)            // poses ya actualizadas arriba
      let minY = Infinity
      for (let i = 0; i < 2; i++) {
        const foot = footRefs.current[i]
        if (!foot) continue
        for (const [py, pz] of SOLE_PTS) {
          _sole.set(0, py * shR2, pz * shR2)
          foot.localToWorld(_sole)
          if (_sole.y < minY) minY = _sole.y
        }
      }
      // resto del cuerpo: esferas de contacto (pelvis, muslos, rodillas, codos, manos).
      // Si alguna queda por debajo del suelo, todo el avatar sube hasta apoyarla.
      const touch = (obj, x, y, z, r) => {
        if (!obj) return
        _sole.set(x, y, z)
        obj.localToWorld(_sole)
        if (_sole.y - r < minY) minY = _sole.y - r
      }
      touch(bodyRef.current, 0, waistY - 0.58, -hipD * 0.45, 0.12)               // pelvis / glúteos
      for (let i = 0; i < 2; i++) {
        touch(hipRefs.current[i],      0, -TH * 0.30, -thR1 * 0.35, thR1)         // muslo (parte trasera)
        touch(kneeRefs.current[i],     0, 0, 0, Math.max(thR2, shR0) * 1.14)      // rodilla
        touch(kneeRefs.current[i],     0, -SH * 0.5, 0, shR1)                     // pantorrilla
        touch(shoulderRefs.current[i], 0, 0, 0, uaR0)                              // hombro
      }
      let delta = 0
      if (Number.isFinite(minY)) { delta = groundY - minY; lift.position.y += delta }
      // brazos: no sostienen el cuerpo; si codo o mano atraviesan el suelo, el hombro los
      // separa lateralmente (como apoyar la mano junto a la cadera al sentarse)
      for (let i = 0; i < 2; i++) {
        let low = Infinity
        const lowest = (obj, x, y, z, r) => {
          if (!obj) return
          _sole.set(x, y, z); obj.localToWorld(_sole)
          low = Math.min(low, _sole.y + delta - r)
        }
        lowest(elbowRefs.current[i], 0, 0, 0, uaR2)
        lowest(elbowRefs.current[i], 0, -FA, 0, faR2 * 1.8)
        const pen = groundY - low
        if (pen > 0) armPush.current[i] = Math.min(1.5, armPush.current[i] + Math.min(0.15, pen * 0.6))
        else if (pen < -0.08) armPush.current[i] = Math.max(0, armPush.current[i] - 0.03)
      }
    }
  })

  return (
    <group ref={bodyRef}>

      {/* ── cuello ── */}
      <mesh position={[0, neckCY, 0]}>
        <cylinderGeometry args={[neckRadius, neckRadius * 1.15, neckLen, 32]} />
        {m()}
      </mesh>

      {/* ── torso superior ── */}
      <mesh position={[0, torsoY, 0]} geometry={torsoGeo}>{m()}</mesh>

      {/* ── torso inferior / cadera ── */}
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

      {/* ── brazos (×2) — articulados ── */}
      {[-1, 1].map((s, i) => (
        <group key={s}
          ref={(el) => { shoulderRefs.current[i] = el }}
          position={[s * shoulderW, shoulderY, 0]}>
          <mesh>
            <sphereGeometry args={[uaR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          <mesh geometry={upperArmGeo}>{mD()}</mesh>
          {/* codo */}
          <group ref={(el) => { elbowRefs.current[i] = el }} position={[0, -UA, 0]}>
            <mesh>
              <sphereGeometry args={[Math.max(uaR2, faR0) * 1.12, 18, 14]} />{m()}
            </mesh>
            <mesh geometry={forearmGeo}>{mD()}</mesh>
            {/* muñeca + mano */}
            <group position={[0, -FA, 0]}>
              <mesh>
                <sphereGeometry args={[faR2 * 1.18, 16, 12]} />{m()}
              </mesh>
              <mesh position={[0, -faR2 * 1.6, 0]} scale={[1.0, 0.68, 0.52]}>
                <sphereGeometry args={[faR2 * 2.1, 20, 14]} />{m(0.80)}
              </mesh>
            </group>
          </group>
        </group>
      ))}

      {/* ── piernas (×2) — articuladas ── */}
      {[-1, 1].map((s, i) => (
        <group key={s}
          ref={(el) => { hipRefs.current[i] = el }}
          position={[s * hipJointX, hipJointY, 0]}>
          <mesh>
            <sphereGeometry args={[thR0 * 1.08, 20, 16]} />{m()}
          </mesh>
          <mesh geometry={thighGeo}>{mD()}</mesh>
          {/* rodilla */}
          <group ref={(el) => { kneeRefs.current[i] = el }}
            position={[0, -TH, 0]}>
            <mesh>
              <sphereGeometry args={[Math.max(thR2, shR0) * 1.14, 20, 16]} />{m()}
            </mesh>
            <mesh geometry={shinGeo}>{mD()}</mesh>
            {/* tobillo + pie */}
            <group ref={(el) => { footRefs.current[i] = el }}
              position={[0, -SH, 0]}>
              <mesh>
                <sphereGeometry args={[shR2 * 1.20, 16, 12]} />{m()}
              </mesh>
              <mesh position={[0, -shR2 * 0.85, shR2 * 1.5]}
                rotation={[-0.22, 0, 0]} scale={[1.05, 0.46, 1.90]}>
                <sphereGeometry args={[shR2 * 1.45, 20, 14]} />{m(0.90)}
              </mesh>
            </group>
          </group>
        </group>
      ))}

    </group>
  )
}
