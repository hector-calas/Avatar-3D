import { createContext, useContext, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { NEUTRAL } from './emotions.js'
import { makeHead, getShapeW, SKIN_DEFAULT } from './headShapes.js'
import { sexHead, sexStyle } from './sexMorph.js'
import { makeHair, HAIR_DEFAULT } from './hair.js'
import { NOSES, tweakNose, EARS, BROWS, EYES, MOUTHS, MUSTACHES, BEARDS } from './parts.js'
import Body2 from './Body2.jsx'
import { GROUND_Y } from './ground.js'

// ─────────────────────────────────────────────────────────────────────────────
// La cabeza se genera por código (headShapes.js) según la forma elegida. Todo lo
// que se mueve (ojos, cejas, boca, rubor) se coloca sobre su superficie frontal,
// que tiene fórmula cerrada: cambiar de forma recoloca los rasgos sin más.
// ─────────────────────────────────────────────────────────────────────────────
const { lerp, clamp } = THREE.MathUtils
const rgb = (c) => new THREE.Color().setRGB(c[0] / 255, c[1] / 255, c[2] / 255, THREE.SRGBColorSpace)

const COLORS = { lips: rgb([196, 98, 105]), brow: rgb([60, 42, 34]), shirt: rgb([58, 74, 112]) }
// surfaceZ es la superficie de la cabeza DE ESTE avatar (varios avatares → varias superficies)
const Style = createContext({ skinHex: SKIN_DEFAULT, surfaceZ: () => 0, sex: 0 })

const _n = new THREE.Vector3()
const _z = new THREE.Vector3(0, 0, 1)
const H_EPS = 0.03

/** Coloca un objeto sobre la superficie, orientado según su normal. */
function placeOnSurface(obj, x, y, offset, surfaceZ) {
  const z = surfaceZ(x, y)
  const dzdx = (surfaceZ(x + H_EPS, y) - surfaceZ(x - H_EPS, y)) / (2 * H_EPS)
  const dzdy = (surfaceZ(x, y + H_EPS) - surfaceZ(x, y - H_EPS)) / (2 * H_EPS)
  _n.set(-dzdx, -dzdy, 1).normalize()
  obj.position.set(x + _n.x * offset, y + _n.y * offset, z + _n.z * offset)
  obj.quaternion.setFromUnitVectors(_z, _n)
}

// ── Simulación: suaviza la pose objetivo y añade parpadeo, habla e idle ─────
function useFaceSimulation(poseRef, speakingRef, stillRef) {
  const cur = useRef({ ...NEUTRAL, talk: 0, eyeOpenFinal: NEUTRAL.eyeOpen })
  const blink = useRef({ next: 1.5, t: -1 })

  useFrame((state, dtRaw) => {
    const dt = Math.min(dtRaw, 0.05)
    const time = state.clock.elapsedTime
    const target = poseRef.current
    const c = cur.current
    const k = 1 - Math.exp(-dt * 9)

    for (const key of Object.keys(NEUTRAL)) c[key] += (target[key] - c[key]) * k

    const talkTarget = speakingRef.current
      ? 0.1 + 0.5 * Math.abs(Math.sin(time * 10.3)) * Math.abs(Math.sin(time * 3.7 + 1))
      : 0
    c.talk += (talkTarget - c.talk) * (1 - Math.exp(-dt * 18))

    const b = blink.current
    if (b.t < 0 && time > b.next && !stillRef?.current) b.t = 0   // una estatua no parpadea
    let blinkK = 0
    if (b.t >= 0) {
      b.t += dt / 0.17
      blinkK = Math.sin(Math.PI * Math.min(b.t, 1))
      if (b.t >= 1) {
        b.t = -1
        b.next = time + 1.8 + Math.random() * 4
      }
    }
    c.eyeOpenFinal = c.eyeOpen * (1 - 0.2 * c.squint) * (1 - blinkK)
  }, -10)

  return cur
}

// ── Piezas ──────────────────────────────────────────────────────────────────
const IRIS_BOOST = (c) => {
  const col = rgb(c)
  const hsl = {}
  col.getHSL(hsl)
  return col.setHSL(hsl.h, Math.min(1, hsl.s * 1.25 + 0.05), clamp(hsl.l * 1.05, 0.25, 0.6))
}

function Eye({ data, cur, kind, color }) {
  const ball = useRef()
  const upper = useRef()
  const lower = useRef()
  const pupil = useRef()
  const anchor = useRef()
  const { skinHex, surfaceZ, sex } = useContext(Style)

  const st = useMemo(() => sexStyle('eyes', EYES[kind] || EYES.normal, sex), [kind, sex])
  const side = Math.sign(data.x) || 1
  const R = 0.43 * data.width * st.size
  const irisR = data.irisRadius * st.iris
  const irisTheta = Math.asin(Math.min(0.95, irisR / R))
  const irisColor = useMemo(() => {
    const c = new THREE.Color(color)
    return IRIS_BOOST([c.r * 255, c.g * 255, c.b * 255])
  }, [color])
  const lidGeo = useMemo(
    () => new THREE.SphereGeometry(R * 1.09, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2),
    [R],
  )

  useEffect(() => {
    anchor.current.position.set(data.x, data.y, surfaceZ(data.x, data.y) - 0.5 * R)
  }, [data, R, surfaceZ])

  useFrame(() => {
    const p = cur.current
    ball.current.rotation.set(-p.gazeY * 0.4, p.gazeX * 0.5, 0)
    upper.current.rotation.x = lerp(1.5, -1.0, clamp(p.eyeOpenFinal, 0, 1))
    lower.current.rotation.x = Math.PI - lerp(-1.3, -0.15, p.squint)
    pupil.current.scale.set(p.pupil * st.pupil[0], p.pupil * st.pupil[1], 1)
  })

  return (
    <group ref={anchor}>
     <group rotation={[0, 0, side * st.tilt]} scale={[1, st.sy, 1]}>
      <group ref={ball}>
        <mesh>
          <sphereGeometry args={[R, 40, 28]} />
          <meshStandardMaterial color={st.sclera || '#f4efe9'} roughness={0.35} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} visible={!st.bead}>
          <sphereGeometry args={[R * 1.002, 40, 16, 0, Math.PI * 2, 0, irisTheta]} />
          <meshStandardMaterial color={irisColor} roughness={0.3} />
        </mesh>
        <group ref={pupil} visible={!st.bead}>
          <mesh position={[0, 0, R * 1.012]}>
            <circleGeometry args={[irisR * 0.5, 32]} />
            <meshBasicMaterial color="#0b0b10" />
          </mesh>
        </group>
        <mesh position={[R * 0.31, R * 0.34, R * 0.87]}>
          <sphereGeometry args={[R * 0.08, 12, 12]} />
          <meshBasicMaterial color="#ffffff" />
        </mesh>
      </group>
      <group ref={upper}>
        <mesh geometry={lidGeo}>
          <meshStandardMaterial color={skinHex} roughness={0.7} side={THREE.DoubleSide} />
        </mesh>
        {/* línea de pestañas: borde oscuro del párpado superior */}
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R * 1.09, R * 0.055, 8, 40, Math.PI]} />
          <meshStandardMaterial color="#1b1416" roughness={0.8} />
        </mesh>
      </group>
      <mesh ref={lower} geometry={lidGeo} scale={1.002}>
        <meshStandardMaterial color={skinHex} roughness={0.7} side={THREE.DoubleSide} />
      </mesh>
     </group>
    </group>
  )
}

const BROW_COLOR = COLORS.brow.clone().multiplyScalar(0.55)

function makeBrowGeometry(data, st) {
  const e = st.join ? Math.max(0, Math.abs(data.x) - (data.length * st.len) / 2 + 0.01) : 0 // prolongación hasta el centro
  const L = data.length * st.len + e
  const T = clamp(data.thickness * st.T, 0.02, 0.11)
  const arch = clamp(data.archY * 0.9 * st.arch, 0, 0.11)
  const n = 16
  const rnd = (k) => {
    const v = Math.sin(k * 12.9898) * 43758.5453
    return v - Math.floor(v) - 0.5
  }
  const up = []
  const lo = []
  for (let i = 0; i <= n; i++) {
    const t = i / n // 0 = extremo interno, 1 = externo
    const x = (t - 0.5) * L - e / 2
    const yc = st.angular
      ? arch * (t < st.peak ? t / st.peak : (1 - t) / (1 - st.peak))
      : arch * Math.sin(Math.PI * Math.min(1, (t * 0.5) / st.peak))
    const taper = t > 0.75 ? 1 - ((t - 0.75) / 0.25) * st.taper : 1
    const th = (T * (0.6 + 0.4 * (1 - t)) * taper) / 2
    const j = st.jitter ?? 0
    up.push([x, yc + th + rnd(i * 2) * j])
    lo.push([x, yc - th + rnd(i * 2 + 1) * j])
  }
  const shape = new THREE.Shape()
  shape.moveTo(up[0][0], up[0][1])
  up.forEach(([x, y]) => shape.lineTo(x, y))
  lo.reverse().forEach(([x, y]) => shape.lineTo(x, y))
  shape.closePath()
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: 0.012,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.008,
    bevelSegments: 2,
    curveSegments: 4,
  })
  g.translate(0, 0, -0.006)
  return g
}

function Brow({ data, cur, kind }) {
  const anchor = useRef()
  const tilt = useRef()
  const side = Math.sign(data.x) || 1
  const { surfaceZ, sex } = useContext(Style)
  const st = useMemo(() => sexStyle('brows', BROWS[kind], sex), [kind, sex])
  const geo = useMemo(() => (st && st.T ? makeBrowGeometry(data, st) : null), [data, st])
  useEffect(() => () => geo && geo.dispose(), [geo])

  useFrame(() => {
    if (!anchor.current) return
    const p = cur.current
    placeOnSurface(anchor.current, data.x, data.y + p.browHeight * 0.1, 0.02, surfaceZ)
    tilt.current.rotation.z = -side * (data.tilt + p.browTilt * 0.5)
  })

  if (!geo) return null
  return (
    <group ref={anchor}>
      <group ref={tilt}>
        <mesh geometry={geo} scale={[side, 1, 1]}>
          <meshStandardMaterial color={BROW_COLOR} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  )
}

const blushTexture = (() => {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(230,70,90,0.9)')
  grad.addColorStop(1, 'rgba(230,70,90,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
})()

function Cheek({ data, cur }) {
  const ref = useRef()
  const mat = useRef()
  const { surfaceZ } = useContext(Style)
  useEffect(() => placeOnSurface(ref.current, data.x, data.y, 0.012, surfaceZ), [data, surfaceZ])
  useFrame(() => {
    mat.current.opacity = clamp(cur.current.blush, 0, 1) * 0.7
  })
  return (
    <mesh ref={ref}>
      <planeGeometry args={[0.4, 0.3]} />
      <meshBasicMaterial ref={mat} map={blushTexture} transparent opacity={0} depthWrite={false} polygonOffset polygonOffsetFactor={-2} />
    </mesh>
  )
}

// Boca: cuatro cintas (interior, dientes, labio superior, labio inferior)
// reconstruidas cada frame a partir de los parámetros de la pose.
const N = 36
const LIP_COLOR = COLORS.lips

function makeStrip(rows) {
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * (rows + 1) * 3), 3))
  const idx = []
  for (let i = 0; i < N; i++) {
    for (let r = 0; r < rows; r++) {
      const A = i * (rows + 1) + r
      const B = A + 1
      const C = (i + 1) * (rows + 1) + r
      const D = C + 1
      idx.push(A, B, C, B, D, C)
    }
  }
  geo.setIndex(idx)
  geo.userData.rows = rows
  return geo
}

// Cada columna se divide en `rows` tramos que siguen la superficie (si no, el
// interior de la boca queda por detrás de la barbilla y asoma la piel).
function fillStrip(geo, xs, top, bot, off, surfaceZ) {
  const rows = geo.userData.rows
  const a = geo.attributes.position.array
  for (let i = 0; i <= N; i++) {
    for (let r = 0; r <= rows; r++) {
      const y = top[i] + ((bot[i] - top[i]) * r) / rows
      const o = (i * (rows + 1) + r) * 3
      a[o] = xs[i]
      a[o + 1] = y
      a[o + 2] = surfaceZ(xs[i], y) + off
    }
  }
  geo.attributes.position.needsUpdate = true
  geo.computeVertexNormals()
}

function Mouth({ cur, data: MOUTH, kind, lipHex }) {
  const { surfaceZ, sex } = useContext(Style)
  const st = useMemo(() => sexStyle('mouth', MOUTHS[kind] || MOUTHS.normal, sex), [kind, sex])
  const lipColor = useMemo(() => new THREE.Color(lipHex), [lipHex])
  const geo = useMemo(
    () => ({ interior: makeStrip(8), teeth: makeStrip(3), upper: makeStrip(2), lower: makeStrip(2) }),
    [],
  )
  const buf = useMemo(
    () => ({
      xs: new Float32Array(N + 1),
      yu: new Float32Array(N + 1),
      yl: new Float32Array(N + 1),
      lipU: new Float32Array(N + 1),
      lipL: new Float32Array(N + 1),
      teeth: new Float32Array(N + 1),
    }),
    [],
  )

  useFrame(() => {
    if (!st.w) return
    const p = cur.current
    const thU = MOUTH.upperThickness * 0.65 * st.tu
    const thL = MOUTH.lowerThickness * 0.65 * st.tl
    const smile = clamp(p.smile + st.bias, -1.2, 1.4)
    const asym = p.asym + st.skew
    const open = clamp(p.mouthOpen + p.talk, 0, 1)
    const w = MOUTH.halfWidth * st.w * (1 + 0.32 * p.mouthWidth + 0.12 * Math.max(smile, 0))
    const yBase = MOUTH.y - open * 0.02
    const { xs, yu, yl, lipU, lipL, teeth } = buf

    for (let i = 0; i <= N; i++) {
      const t = -1 + (2 * i) / N
      const shape = Math.pow(Math.max(0, 1 - t * t), st.sh)
      const arch = smile * 0.085 * (t * t - 0.4)
      const side = asym > 0 ? Math.max(t, 0) : Math.max(-t, 0)
      const smirk = Math.abs(asym) * 0.075 * side * side
      const gap = Math.max(open * 0.22 * shape, st.minGap * shape)

      xs[i] = t * w
      yu[i] = yBase + arch + smirk
      yl[i] = yu[i] - gap
      const taper = 0.35 + 0.65 * shape
      lipU[i] = yu[i] + thU * taper
      lipL[i] = yl[i] - thL * taper
      teeth[i] = yu[i] - Math.min(gap * 0.8, st.teeth * shape)
    }

    fillStrip(geo.interior, xs, yu, yl, 0.004, surfaceZ)
    fillStrip(geo.teeth, xs, yu, teeth, 0.007, surfaceZ)
    fillStrip(geo.upper, xs, lipU, yu, 0.011, surfaceZ)
    fillStrip(geo.lower, xs, yl, lipL, 0.011, surfaceZ)
  })

  const layer = (n) => ({ polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -n })
  if (!st.w) return null
  return (
    <group>
      <mesh geometry={geo.interior} frustumCulled={false}>
        <meshBasicMaterial color="#3b0d12" side={THREE.DoubleSide} {...layer(1)} />
      </mesh>
      <mesh geometry={geo.teeth} frustumCulled={false}>
        <meshBasicMaterial color="#f4f0e6" side={THREE.DoubleSide} {...layer(2)} />
      </mesh>
      <mesh geometry={geo.upper} frustumCulled={false}>
        <meshStandardMaterial color={lipColor.clone().multiplyScalar(0.92)} roughness={0.5} side={THREE.DoubleSide} {...layer(3)} />
      </mesh>
      <mesh geometry={geo.lower} frustumCulled={false}>
        <meshStandardMaterial color={lipColor} roughness={0.45} side={THREE.DoubleSide} {...layer(3)} />
      </mesh>
    </group>
  )
}

// ── Cara completa ───────────────────────────────────────────────────────────
/**
 * Nariz como UNA sola superficie: unión suave (máximo polinómico) de cuatro elipsoides
 * —puente, punta y dos alas— y de la propia cabeza. Se evalúa como campo de alturas
 * z(x, y) sobre un parche de malla, así que no hay costuras ni piezas que se crucen.
 */
function smax(a, b, k) {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.max(a, b) + h * h * k * 0.25
}

function makeNoseGeometry(p, y0, surface) {
  // elipsoides: centro (cx, cy), semiejes s, inclinación rx. Su ecuador queda en la piel,
  // y el semieje z incluye la parte que antes sobresalía para conservar la altura de la cima.
  const ell = (p.bridge ? [
    { cx: 0, cy: y0 + p.bridge.y, s: p.bridge.s, rx: p.bridge.rx, up: 0.03 },
    { cx: 0, cy: y0 + p.tip.y, s: p.tip.s, rx: 0, up: p.tip.z },
    ...[-1, 1].map((sg) => ({ cx: sg * p.alae.x, cy: y0 + p.alae.y, s: p.alae.s, rx: 0, up: p.alae.z })),
  ] : []).map((e) => ({ ...e, sz: (e.s[2] + e.up) * 1.3, cz: surface(e.cx, e.cy) - 0.005 }))

  const zAt = (x, y) => {
    let z = surface(x, y)
    for (const e of ell) {
      const px = x - e.cx
      const py = y - e.cy
      const c = Math.cos(e.rx)
      const s = Math.sin(e.rx)
      const [sx, sy] = e.s
      const A = (s / sy) ** 2 + (c / e.sz) ** 2
      const B = 2 * s * c * py * (1 / (sy * sy) - 1 / (e.sz * e.sz))
      const C = (px / sx) ** 2 + ((c * py) / sy) ** 2 + ((s * py) / e.sz) ** 2 - 1
      const disc = B * B - 4 * A * C
      if (disc < 0) continue
      const zi = e.cz + (-B + Math.sqrt(disc)) / (2 * A)
      z = smax(z, zi, p.k ?? 0.035)
    }
    if (p.pyr) {   // pirámide de cuatro caras con aristas vivas: altura = h·(1 − distancia normalizada al ápice)
      const { y: py0, hw, hu, hl, h, up } = p.pyr
      const dy = y - (y0 + py0)
      if (up) {   // punta hacia arriba: base ancha abajo, la cresta frontal baja hasta cero en la punta
        if (p.pyr.flat) {   // girada 90°: una cara plana mira al frente y las laterales caen con pendiente fuerte
          const t = dy / hu
          const w = hw * (1 - t)
          if (dy >= 0 && t < 1) z += Math.max(0, Math.min(h * (1 - t), (w - Math.abs(x)) * (6 * h) / hw))
        } else {
          const d = Math.abs(x) / hw + dy / hu
          if (dy >= 0 && d < 1) z += h * (1 - d)
        }
      } else {
        const d = Math.max(Math.abs(x) / hw, dy >= 0 ? dy / hu : -dy / hl)
        if (d < 1) z += h * (1 - d)
      }
    }
    return z
  }

  const NX = 72
  const NY = 96
  const X0 = -0.3
  const X1 = 0.3
  const Y0 = y0 - 0.32
  const Y1 = y0 + 0.34
  const pos = new Float32Array(NX * NY * 3)
  const bump = new Float32Array(NX * NY)
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = X0 + ((X1 - X0) * i) / (NX - 1)
      const y = Y0 + ((Y1 - Y0) * j) / (NY - 1)
      const z = zAt(x, y)
      const k = j * NX + i
      bump[k] = z - surface(x, y)
      pos.set([x, y, z - 0.004], k * 3) // hundido: el borde queda oculto bajo la piel
    }
  }
  const idx = []
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i
      const b = a + 1
      const c = a + NX
      const d = c + 1
      if (Math.max(bump[a], bump[b], bump[c], bump[d]) < 0.003) continue
      idx.push(a, b, c, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return { geometry: g, zAt }
}

function Nose({ data, kind, surface, params }) {
  const { skinHex, sex } = useContext(Style)
  const p = useMemo(() => tweakNose(sexStyle('nose', NOSES[kind], sex), params), [kind, sex, params])
  const dark = useMemo(() => new THREE.Color(skinHex).multiplyScalar(0.35), [skinHex])
  const y0 = data.y + (params?.lift ?? 0)
  const built = useMemo(
    () => (p && (p.bridge || p.pyr) ? makeNoseGeometry(p, y0, surface) : null),
    [p, y0, surface],
  )
  useEffect(() => () => built && built.geometry.dispose(), [built])
  if (!built) return null
  const shade = new THREE.Color(skinHex).multiplyScalar(0.96)
  return (
    <group>
      <mesh geometry={built.geometry}>
        <meshStandardMaterial color={shade} roughness={0.75} />
      </mesh>
      {(p.nostril ? [-1, 1] : []).map((s) => {
        const x = s * p.nostril.x
        const y = y0 + p.nostril.y
        return (
          <mesh key={s} position={[x, y, built.zAt(x, y) + 0.004]} rotation={[0, 0, s * 0.3]} scale={[0.022 * (p.nostril.size ?? 1), 0.012 * (p.nostril.size ?? 1), 0.01]}>
            <sphereGeometry args={[1, 10, 8]} />
            <meshBasicMaterial color={dark} />
          </mesh>
        )
      })}
    </group>
  )
}

/** Oreja: lóbulo aplanado con la concha más oscura; la variante élfica añade una punta. */
function Ear({ data, kind }) {
  const { skinHex } = useContext(Style)
  const p = EARS[kind]
  const inner = useMemo(() => new THREE.Color(skinHex).multiplyScalar(0.72), [skinHex])
  if (!p || !p.s) return null
  const o = data.side
  const [sx, sy, sz] = p.s
  return (
    <group position={[data.x, data.y, data.z]} rotation={[0, 0, data.rotZ]}>
      <mesh position={[o * p.out, 0, 0]} rotation={[0, o * p.flare, 0]} scale={p.s}>
        <sphereGeometry args={[1, 20, 16]} />
        <meshStandardMaterial color={skinHex} roughness={0.75} />
      </mesh>
      <mesh
        position={[o * (p.out + sx * 0.8 + 0.01), -0.01, 0.01]}
        rotation={[0, o * p.flare, 0]}
        scale={[sx * 0.25, sy * 0.62, sz * 0.58]}
      >
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={inner} roughness={0.85} />
      </mesh>
      {p.tip && (
        <mesh position={[o * (p.out + 0.03), sy + 0.06, 0]} rotation={[0, 0, -o * 0.22]} scale={[0.4, 1, 0.9]}>
          <coneGeometry args={[sz * 0.55, 0.26, 12]} />
          <meshStandardMaterial color={skinHex} roughness={0.75} />
        </mesh>
      )}
    </group>
  )
}

// ── Bigote ──────────────────────────────────────────────────────────────────
function makeMustacheGeo(mouthY, halfWidth, st, surfFn) {
  const NM = 44, rows = 3
  const baseY = mouthY + 0.058
  const W = halfWidth * st.w
  const H = 0.038 * st.T
  const off = 0.013
  const curlAbs = st.curlAbs ?? 0
  const droopAbs = st.droopAbs ?? 0
  const droopStart = st.droopStart ?? 0.6
  const taper = st.taper ?? 0.6
  const arch = st.arch ?? 0
  const pos = new Float32Array((NM + 1) * (rows + 1) * 3)
  const idx = []
  for (let i = 0; i <= NM; i++) {
    const t = i / NM
    const absT = Math.abs(t - 0.5) * 2
    const x = (t - 0.5) * 2 * W
    const archY = arch * H * Math.max(0, 1 - absT * absT * 2.5)
    const tT = Math.max(0, (absT - 0.55) / 0.45)
    const curlY = curlAbs * tT * tT
    const droopT = droopStart < 1 ? Math.max(0, (absT - droopStart) / (1 - droopStart)) : 0
    const droopY = droopAbs * Math.pow(droopT, 1.4)
    const th = H * Math.pow(Math.max(0.05, 1 - absT * taper), 0.7)
    const topY = baseY + archY + curlY - droopY
    const botY = topY - th
    for (let r = 0; r <= rows; r++) {
      const y = topY + (botY - topY) * r / rows
      const vi = (i * (rows + 1) + r) * 3
      pos[vi] = x; pos[vi + 1] = y; pos[vi + 2] = surfFn(x, y) + off
    }
  }
  for (let i = 0; i < NM; i++) {
    for (let r = 0; r < rows; r++) {
      const A = i * (rows + 1) + r, B = A + 1
      const C = (i + 1) * (rows + 1) + r, D = C + 1
      idx.push(A, B, C, B, D, C)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function Mustache({ data, kind, color, surface }) {
  const st = MUSTACHES[kind]
  const facialColor = useMemo(() => new THREE.Color(color), [color])
  const geo = useMemo(
    () => (st && st.w ? makeMustacheGeo(data.y, data.halfWidth, st, surface) : null),
    [data, st, surface],
  )
  useEffect(() => () => geo && geo.dispose(), [geo])
  if (!geo) return null
  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshStandardMaterial color={facialColor} roughness={0.85} side={THREE.DoubleSide} />
    </mesh>
  )
}

// ── Barba ────────────────────────────────────────────────────────────────────
function makeBeardGeo(mouthY, st, surfFn) {
  const NX = 42, NY = 50
  const X0 = -0.42, X1 = 0.42
  const Y0 = mouthY - 0.50, Y1 = mouthY - 0.012
  const { height, sharpness, regions } = st
  const rgs = regions.map((e) => ({ ...e, cy: mouthY + e.dcy }))
  const pos = new Float32Array(NX * NY * 3)
  const bump = new Float32Array(NX * NY)
  for (let j = 0; j < NY; j++) {
    for (let i = 0; i < NX; i++) {
      const x = X0 + (X1 - X0) * i / (NX - 1)
      const y = Y0 + (Y1 - Y0) * j / (NY - 1)
      let cov = 0
      for (const r of rgs) {
        const d = Math.sqrt(((x - r.cx) / r.rx) ** 2 + ((y - r.cy) / r.ry) ** 2)
        const c = Math.max(0, 1 - d)
        if (c > cov) cov = c
      }
      cov = Math.pow(cov, sharpness)
      const k = j * NX + i
      bump[k] = cov
      pos.set([x, y, surfFn(x, y) + cov * height - 0.003], k * 3)
    }
  }
  const idx = []
  for (let j = 0; j < NY - 1; j++) {
    for (let i = 0; i < NX - 1; i++) {
      const a = j * NX + i, b = a + 1, c = a + NX, d = c + 1
      if (Math.max(bump[a], bump[b], bump[c], bump[d]) < 0.04) continue
      idx.push(a, b, c, b, d, c)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function Beard({ data, kind, color, surface }) {
  const st = BEARDS[kind]
  const facialColor = useMemo(() => new THREE.Color(color), [color])
  const geo = useMemo(
    () => (st && st.regions ? makeBeardGeo(data.y, st, surface) : null),
    [data, st, surface],
  )
  useEffect(() => () => geo && geo.dispose(), [geo])
  if (!geo) return null
  return (
    <mesh geometry={geo} frustumCulled={false}>
      <meshStandardMaterial color={facialColor} roughness={0.9} />
    </mesh>
  )
}

const GOTO_RADIUS = 0.3   // distancia a la que se da por llegado al destino
const TURN_FACE_DEG_S = 240   // velocidad máxima al girarse hacia alguien (°/s)
const TURN_DEG_S = 100   // velocidad de giro con el teclado (grados por segundo)

export default function Face({
  pose,
  speaking,
  shape = 'sphere',
  rounding = 0.35,
  widthProfile = null,
  headW = 1, headH = 1,                       // proporciones de la cabeza (escala ancho / alto)
  eyeSpacing = 1, eyeLift = 0,                // separación y altura de los ojos (y de las cejas)
  mouthLift = 0, mouthW = 1,                  // altura y anchura de la boca (y del bigote)
  sex = 0,   // −1 masculino · 0 neutro · +1 femenino (ver sexMorph.js)
  skin = SKIN_DEFAULT,
  hair = 'short',
  hairColor = HAIR_DEFAULT,
  topWear = 'none',
  bottomWear = 'none',
  shoes = 'none',
  garmentP = null,
  beltOn = false,
  clothColor = '#f2f2ee',
  pantsColor = '#f2f2ee',
  shoeColor = '#2a2a2e',
  beltColor = '#141414',
  buttonColor = '#2b2b2b',
  noseP = null,   // ajustes de la nariz (NOSE_PARAMS_DEFAULT)
  hairP = null,   // parámetros de la peluquería (peinado «Personalizado»)
  nose = 'normal',
  ears = 'normal',
  brows = 'natural',
  eyes = 'normal',
  eyeColor = '#607d54',
  mouth = 'normal',
  lipColor = '#' + LIP_COLOR.getHexString(),
  mustache = 'none',
  beard = 'none',
  facialHairColor = '#2b1d17',
  poseBodyYaw = 0,
  grounded = false,
  supportFn = null,   // soporte de los objetos del escenario (supports.js)
  avatarX = 0,        // posición en el escenario (ver docs/transversal/coordenadas.md)
  avatarY = 0,
  avatarYaw = 0,
  still = false,      // estatua: sin parpadeo
  pointer = null,     // manejadores de ratón del avatar (clic para elegirlo, arrastre para moverlo; ver useGroundDrag.js)
  onHeadZ,
  size = 1,           // escala del avatar entero
  gravity = false,    // cae si no hay soporte (fuera del piso); las estatuas no lo usan
  onFell,             // (x, y): cayó por debajo de DEATH_Y; x, y = el último sitio con suelo
  shoulderW = 0.75,
  torsoLen = 0.85,
  bodyType = 0.40,
  neckLen = 0.22,
  hipW = 0.65,
  shoulderD  = 0.38,
  chestD     = 0.42,
  waistW     = 0.44,
  waistD     = 0.26,
  hipD       = 0.38,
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
  walking       = false,
  walkSpeed     = 1.0,
  gait          = 'walk',
  jump          = 0,
  goTo          = null,   // { x, y }: destino en el escenario; mientras `walking`, el avatar gira hacia él y al llegar avisa con onArrive
  onArrive      = null,
  turnTo        = null,   // { x, y }: se gira en el sitio hasta mirar a ese punto y avisa con onTurned
  onTurned      = null,
  waving        = false,
  waveMode      = 'continuo',
  waveCycles    = 3,
  onWaveDone,
  wavingLeft    = false,
  waveLeftMode  = 'continuo',
  waveLeftCycles = 3,
  onWaveLeftDone,
  onWalkMove = null,  // (x, y, yaw?): la posición del avatar al caminar (y su giro si lo giran con el teclado), unas 4 veces por segundo y al parar (para que el estado la siga)
  control = null,     // ref { turn: −1 | 0 | 1 }: giro continuo por teclado (state/useWalkKeys.js); solo lo recibe el avatar seleccionado
  poseArmRaiseR = 0,
  poseArmRaiseL = 0,
  poseArmFwdR   = 0,
  poseArmFwdL   = 0,
  poseElbowR    = 0,
  poseElbowL    = 0,
  poseArmTwistR = 0,
  poseArmTwistL = 0,
  poseLegFwdR   = 0,
  poseLegFwdL   = 0,
  poseLegAbdR   = 0,
  poseLegAbdL   = 0,
  poseKneeR     = 0,
  poseKneeL     = 0,
  poseLegTwistR = 0,
  poseLegTwistL = 0,
  poseTorsoBend = 0,
  poseTorsoLean = 0,
  poseTorsoTwist = 0,
  poseHipYaw = 0,
  poseSpeed = 1,
  poseHeadTurn = 0,
  poseHeadNod = 0,
  poseHeadTilt = 0,
  upperArmLen   = 0.90,
  forearmLen    = 0.80,
  thighLen      = 1.50,
  shinLen       = 1.30,
  upperArmThick = 1.0,
  forearmThick  = 1.0,
  thighThick    = 1.0,
  shinThick     = 1.0,
}) {
  const poseRef = useRef(pose)
  const speakingRef = useRef(speaking)
  poseRef.current = pose
  speakingRef.current = speaking

  const stillRef = useRef(still)
  stillRef.current = still
  const cur = useFaceSimulation(poseRef, speakingRef, stillRef)
  const pivot = useRef()
  const headPose = useRef({ turn: 0, nod: 0, tilt: 0 })   // giro, asentir e inclinar de la cabeza (rad, suavizados)
  const root = useRef()
  const lastZ = useRef({ t: 0, z: null })
  const bendRef = useRef({ bend: 0, twist: 0, lean: 0, hipYaw: 0 })   // giros del tronco y la pelvis (rad); los escribe Body2 y los lee la cabeza
  const headHip = useRef()
  const headBend = useRef()
  const place = useRef()   // grupo exterior: posición y giro en el escenario
  const placeCur = useRef({ x: avatarX, y: avatarY, yaw: avatarYaw })
  const walkAdv = useRef({ prevT: null, x: 0, z: 0, arrived: false, faced: false, wasDriven: false, turned: false, tReport: 0, settle: 0 })   // avance al caminar (lo escribe Body2) y su informe al estado
  const lift = useRef() // grupo exterior: Body2 lo sube/baja para apoyar los pies en el suelo
  const safe = useRef({ x: avatarX, y: avatarY })   // último sitio donde había suelo bajo los pies (para revivir tras una caída)

  // cabeza nueva → superficie nueva (se fija antes de que los hijos coloquen sus rasgos)
  const head = useMemo(() => {
    const eff = sexHead(widthProfile ?? getShapeW(shape), rounding, sex)
    return makeHead(shape, eff.rounding, eff.w)
  }, [shape, rounding, widthProfile, sex])
  useEffect(() => () => head.geometry.dispose(), [head])
  const features = useMemo(() => {
    const f = head.features
    if (eyeSpacing === 1 && eyeLift === 0 && mouthLift === 0 && mouthW === 1) return f
    return {
      ...f,
      eyes: f.eyes.map((e) => ({ ...e, x: e.x * eyeSpacing, y: e.y + eyeLift })),
      brows: f.brows.map((e) => ({ ...e, x: e.x * eyeSpacing, y: e.y + eyeLift })),
      mouth: { ...f.mouth, y: f.mouth.y + mouthLift, halfWidth: f.mouth.halfWidth * mouthW },
    }
  }, [head, eyeSpacing, eyeLift, mouthLift, mouthW])
  const waistY = head.bottom - neckLen - torsoLen   // mismo valor que calcula Body2
  const hairGeos = useMemo(() => makeHair(hair, head, hairColor, hairP), [hair, head, hairColor, hairP])
  useEffect(() => () => hairGeos.forEach((g) => g.dispose()), [hairGeos])

  const skinColor = useMemo(() => new THREE.Color(skin), [skin])
  const style = useMemo(() => ({ skinHex: skin, surfaceZ: head.surfaceZ, sex }), [skin, head, sex])

  // las mallas del avatar proyectan sombra solo cuando hay suelo (se re-aplica al cambiar rasgos)
  useEffect(() => {
    lift.current.traverse((o) => { if (o.isMesh) o.castShadow = grounded })
  })

  useFrame((state, dt) => {
    const p = cur.current
    const t = state.clock.elapsedTime
    const H = headPose.current, kh = 1 - Math.exp(-Math.min(dt, 0.05) * 8), d2r = Math.PI / 180
    H.turn += (poseHeadTurn * d2r - H.turn) * kh
    H.nod  += (poseHeadNod  * d2r - H.nod)  * kh
    H.tilt += (-poseHeadTilt * d2r - H.tilt) * kh   // rotation.z positivo lleva la cabeza a −x: se niega para que + sea el lado R
    pivot.current.rotation.set(
      H.nod + p.headPitch + Math.sin(t * 0.7) * 0.012,
      H.turn + p.headYaw + Math.sin(t * 0.45) * 0.03,
      H.tilt + p.headRoll + Math.sin(t * 0.33) * 0.01,
      'YXZ',
    )
    root.current.scale.setScalar(size * (1 + Math.sin(t * 1.6) * 0.003))
    const kBody = 1 - Math.exp(-Math.min(dt, 0.05) * 6)
    root.current.rotation.y += (poseBodyYaw * Math.PI / 180 - root.current.rotation.y) * kBody
    // posición en el escenario: se acerca suavemente a la pedida (el giro por el camino corto)
    const kp = 1 - Math.exp(-Math.min(dt, 0.05) * 5)
    const c = placeCur.current
    const wa = walkAdv.current
    const wrap = (v) => ((v + 540) % 360) - 180
    const turning = !!control && control.current.turn !== 0
    const facing = !!turnTo && !walking && !turning
    // soporte móvil (isla flotante): el avatar viaja con la superficie que lo sostiene (Body2 anota cuál en lift.userData.supId)
    let carried = false
    const sid = lift.current.userData.supId
    if (grounded && supportFn?.shift && sid >= 0 && wa.prevT != null && t > wa.prevT) {
      const s = supportFn.shift(sid, wa.prevT, t)
      if (s && (s.dx || s.dz)) { c.x = Math.max(-60, Math.min(60, c.x + s.dx)); c.y = Math.max(-60, Math.min(60, c.y - s.dz)); carried = true }
    }
    wa.prevT = t
    const driven = walking || turning || facing || carried   // el avatar se mueve por sí mismo (camina, lo giran con el teclado o lo lleva una isla): el estado lo sigue
    const round2 = (v) => Math.round(v * 100) / 100
    if (driven) {
      // al caminar el avatar avanza lo que le pide el pie de apoyo (Body2) y no se acerca a la posición del estado: es el estado quien lo sigue
      if (walking) { c.x = Math.max(-60, Math.min(60, c.x + wa.x)); c.y = Math.max(-60, Math.min(60, c.y - wa.z)) }
      const seek = goTo && walking && !turning
      if (seek) {
        const dx = goTo.x - c.x, dy = goTo.y - c.y
        if (Math.hypot(dx, dy) < GOTO_RADIUS) {
          if (!wa.arrived) { wa.arrived = true; onArrive?.() }
        } else {
          wa.arrived = false
          const want = (Math.atan2(dx, -dy) * 180) / Math.PI   // rumbo hacia el destino (adelante = (sin yaw, cos yaw) en el mundo; y del escenario = −z)
          c.yaw = wrap(c.yaw + wrap(want - c.yaw) * (1 - Math.exp(-Math.min(dt, 0.05) * 8)))
          wa.turned = true
        }
      } else wa.arrived = false
      if (facing) {
        const want = (Math.atan2(turnTo.x - c.x, -(turnTo.y - c.y)) * 180) / Math.PI, diff = wrap(want - c.yaw)
        if (Math.abs(diff) < 1.5) { if (!wa.faced) { wa.faced = true; c.yaw = want; onTurned?.() } }
        else {
          wa.faced = false; wa.turned = true
          const step = diff * (1 - Math.exp(-Math.min(dt, 0.05) * 6))
          c.yaw = wrap(c.yaw + Math.sign(step) * Math.min(Math.abs(step) + 20 * Math.min(dt, 0.05), Math.abs(diff), TURN_FACE_DEG_S * Math.min(dt, 0.05)))
        }
      } else wa.faced = false
      if (turning) { c.yaw = wrap(c.yaw + control.current.turn * TURN_DEG_S * Math.min(dt, 0.05)); wa.turned = true }
      else if (!seek && !facing) c.yaw += wrap(avatarYaw - c.yaw) * kp   // caminando y girando con el deslizador: el giro sigue al estado
      if (onWalkMove && state.clock.elapsedTime - wa.tReport > 0.25) { wa.tReport = state.clock.elapsedTime; onWalkMove(round2(c.x), round2(c.y), wa.turned ? round2(c.yaw) : undefined) }
      wa.wasDriven = true; wa.settle = state.clock.elapsedTime + 1
    } else {
      if (wa.wasDriven) { wa.wasDriven = false; onWalkMove?.(round2(c.x), round2(c.y), wa.turned ? round2(c.yaw) : undefined) }   // al parar, el estado recibe la posición final
      // hasta que el estado la alcance no se tira de ella hacia la posición vieja
      const caught = Math.abs(avatarX - c.x) < 0.03 && Math.abs(avatarY - c.y) < 0.03 && Math.abs(wrap(avatarYaw - c.yaw)) < 0.5
      if (!onWalkMove || caught || state.clock.elapsedTime > wa.settle) {
        c.x += (avatarX - c.x) * kp; c.y += (avatarY - c.y) * kp; c.yaw += wrap(avatarYaw - c.yaw) * kp
        wa.settle = 0; wa.turned = false
      }
    }
    wa.x = 0; wa.z = 0
    place.current.position.set(c.x, 0, -c.y)
    place.current.rotation.y = (c.yaw * Math.PI) / 180
    if (!grounded) lift.current.position.y = 0
    if (lift.current.userData.supported) safe.current = { x: c.x, y: c.y }
    const T = bendRef.current
    headHip.current.position.set(T.px || 0, 0, T.pz || 0)   // la cabeza acompaña la cintura, sin heredar el giro de la cadera
    headBend.current.rotation.set(T.bend + (T.gl || 0), T.twist, T.lean, 'YXZ')
    // altura Z de la cabeza sobre el suelo (salida del anclaje); se informa ~5 veces por segundo
    if (onHeadZ && state.clock.elapsedTime - lastZ.current.t > 0.2) {
      const z = Math.round(lift.current.position.y * 100) / 100
      if (z !== lastZ.current.z) onHeadZ(z)
      lastZ.current = { t: state.clock.elapsedTime, z }
    }
  })

  return (
    <Style.Provider value={style}>
     <group ref={place} {...pointer}>
     <group ref={lift}>
      <group ref={root} position={[0, 0, 0]}>
        <Body2
          anchorRef={lift}
          groundY={grounded ? GROUND_Y : null}
          supportFn={supportFn}
          canFall={grounded && gravity}
          onFell={() => onFell?.(safe.current.x, safe.current.y)}
          bottom={head.bottom}
          neckRadius={features.neckRadius}
          skin={skin}
          topWear={topWear}
          bottomWear={bottomWear}
          shoes={shoes}
          garmentP={garmentP}
          beltOn={beltOn}
          clothColor={clothColor}
          pantsColor={pantsColor}
          shoeColor={shoeColor}
          beltColor={beltColor}
          buttonColor={buttonColor}
          shoulderW={shoulderW}
          shoulderD={shoulderD}
          chestD={chestD}
          waistW={waistW}
          waistD={waistD}
          hipW={hipW}
          hipD={hipD}
          torsoLen={torsoLen}
          neckLen={neckLen}
          bodyType={bodyType}
          bustSize={bustSize}
          bustSag={bustSag}
          bustSep={bustSep}
          bustHeight={bustHeight}
          pectSize={pectSize}
          glutSize={glutSize}
          glutRound={glutRound}
          glutSep={glutSep}
          glutHeight={glutHeight}
          bellySize={bellySize}
          bellyLow={bellyLow}
          upperArmLen={upperArmLen}
          forearmLen={forearmLen}
          thighLen={thighLen}
          shinLen={shinLen}
          upperArmThick={upperArmThick}
          forearmThick={forearmThick}
          thighThick={thighThick}
          shinThick={shinThick}
          walking={walking}
          walkSpeed={walkSpeed / Math.sqrt(size)}   // un avatar grande camina con pasos más lentos (la frecuencia baja con la raíz del tamaño)
          size={size}
          gait={gait}
          jump={jump}
          onAdvance={(dx, dz) => { walkAdv.current.x += dx * size; walkAdv.current.z += dz * size }}
          waving={waving}
          waveMode={waveMode}
          waveCycles={waveCycles}
          onWaveDone={onWaveDone}
          wavingLeft={wavingLeft}
          waveLeftMode={waveLeftMode}
          waveLeftCycles={waveLeftCycles}
          onWaveLeftDone={onWaveLeftDone}
          poseArmRaiseR={poseArmRaiseR}
          poseArmRaiseL={poseArmRaiseL}
          poseArmFwdR={poseArmFwdR}
          poseArmFwdL={poseArmFwdL}
          poseElbowR={poseElbowR}
          poseElbowL={poseElbowL}
          poseArmTwistR={poseArmTwistR}
          poseArmTwistL={poseArmTwistL}
          poseLegFwdR={poseLegFwdR}
          poseLegFwdL={poseLegFwdL}
          poseLegAbdR={poseLegAbdR}
          poseLegAbdL={poseLegAbdL}
          poseKneeR={poseKneeR}
          poseKneeL={poseKneeL}
          poseLegTwistR={poseLegTwistR}
          poseLegTwistL={poseLegTwistL}
          poseTorsoBend={poseTorsoBend}
          poseTorsoLean={poseTorsoLean}
          poseTorsoTwist={poseTorsoTwist}
          poseHipYaw={poseHipYaw}
          poseSpeed={poseSpeed}
          bendRef={bendRef}
        />

        {/* la cabeza sigue a la pelvis (giro) y al tronco (inclinación y giro, alrededor de la cintura) */}
        <group ref={headHip}>
        <group ref={headBend} position={[0, waistY, 0]}>
          <group position={[0, -waistY, 0]}>
        <group position={[0, -0.85, -0.15]} ref={pivot}>
          <group position={[0, 0.85, 0.15]} scale={[headW, headH, 1]}>
            <mesh geometry={head.geometry}>
              <meshStandardMaterial color={skin} roughness={0.75} />
            </mesh>

            {hairGeos.map((g, i) => (
              <mesh key={i} geometry={g}>
                <meshStandardMaterial vertexColors roughness={0.65} side={THREE.DoubleSide} />
              </mesh>
            ))}

            <Eye data={features.eyes[0]} cur={cur} kind={eyes} color={eyeColor} />
            <Eye data={features.eyes[1]} cur={cur} kind={eyes} color={eyeColor} />
            <Brow data={features.brows[0]} cur={cur} kind={brows} />
            <Brow data={features.brows[1]} cur={cur} kind={brows} />
            <Cheek data={features.cheeks[0]} cur={cur} />
            <Cheek data={features.cheeks[1]} cur={cur} />
            <Mouth cur={cur} data={features.mouth} kind={mouth} lipHex={lipColor} />
            <Nose data={features.nose} kind={nose} surface={head.surfaceZ} params={noseP} />
            <Mustache data={features.mouth} kind={mustache} color={facialHairColor} surface={head.surfaceZ} />
            <Beard data={features.mouth} kind={beard} color={facialHairColor} surface={head.surfaceZ} />
            {features.ears.map((e) => (
              <Ear key={e.side} data={e} kind={ears} />
            ))}
          </group>
        </group>
          </group>
        </group>
        </group>
      </group>
     </group>
     </group>
    </Style.Provider>
  )
}
