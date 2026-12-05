import { useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { OBJECT_TYPES, POS_MAX } from './objects.js'
import { LIGHT_DEFAULT } from './lights.js'

// Dibujo de los objetos del escenario (spec: docs/specs/OBJETOS.md §6 y §11). Va dentro del <Canvas>.
// Todas las piezas son geometrías unitarias compartidas y escaladas por malla, así que cambiar un
// parámetro no reconstruye geometrías; los materiales se comparten por color.
// Luz que emite: una pieza con `g` (brillo propio) se ve encendida; una con `u` es una llama o un
// brillo sin sombreado; y los objetos con `emit(p)` (lámparas, fuego, pantallas) añaden luces puntuales
// reales a la escena, hasta MAX_EMISORES (los más cercanos al centro y más potentes).

const MAX_EMISORES = 8
const NO_RAY = () => null   // llamas y humo no reciben clics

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
const geoOf = (p) => (p.k === 'cyl' ? cylGeo(p.top ?? 1) : GEO[p.k])

const matCache = new Map()
function matFor(color, selected, g = 0) {
  const key = color + (selected ? '*' : '') + (g ? '~' + g : '')
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial(g
      ? { color, roughness: 0.6, emissive: color, emissiveIntensity: g }
      : { color, roughness: 0.8, emissive: selected ? '#4a78d8' : '#000000', emissiveIntensity: selected ? 0.12 : 0 }))
  }
  return matCache.get(key)
}
const basicCache = new Map()
const basicFor = (color) => {   // sin sombreado ni niebla: llamas y brillos
  if (!basicCache.has(color)) basicCache.set(color, new THREE.MeshBasicMaterial({ color, toneMapped: false, fog: false }))
  return basicCache.get(color)
}

/** Llama: un cono que respira y se mece (el tiempo sale del reloj de la escena, así que es reproducible). */
function Flame({ p, color }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    const m = ref.current; if (!m) return
    const t = clock.elapsedTime * p.fl.speed + p.fl.ph
    const k = 1 + p.fl.amp * (Math.sin(t) * 0.6 + Math.sin(t * 2.3 + 1.7) * 0.4)
    m.scale.set(p.s[0] * (1 + (1 - k) * 0.5), p.s[1] * k, p.s[2] * (1 + (1 - k) * 0.5))
    m.position.set(p.c[0] + Math.sin(t * 0.7) * 0.04 * p.s[0], p.c[1] - p.s[1] / 2 + (p.s[1] * k) / 2, p.c[2])
  })
  return <mesh ref={ref} geometry={geoOf(p)} material={basicFor(color)} position={p.c} scale={p.s} raycast={NO_RAY} />
}

/** Humo: unas bolas grises que suben, crecen y se desvanecen, en bucle. */
function Smoke({ p, color }) {
  const refs = useRef([])
  const mats = useMemo(() => Array.from({ length: p.n }, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: false })), [p.n, color])
  useFrame(({ clock }) => {
    for (let i = 0; i < p.n; i++) {
      const m = refs.current[i]; if (!m) continue
      const u = (clock.elapsedTime * 0.22 + i / p.n) % 1
      m.position.set(p.c[0] + Math.sin(u * 6 + i) * 0.25 * p.s[0], p.c[1] + u * p.s[1], p.c[2] + Math.cos(u * 5 + i) * 0.25 * p.s[0])
      m.scale.setScalar(p.s[0] * (0.35 + 0.9 * u)); mats[i].opacity = 0.32 * (1 - u) * Math.min(1, u * 6)
    }
  })
  return mats.map((mat, i) => <mesh key={i} ref={(el) => { refs.current[i] = el }} geometry={GEO.sphere} material={mat} raycast={NO_RAY} />)
}

/**
 * Agua: un plano subdividido cuyas olas se calculan en el sombreador (se inyectan en el material estándar:
 * desplazamiento y normal inclinada, así la luz brilla en las crestas). El tiempo es el del reloj de la escena.
 */
const waterGeo = new THREE.PlaneGeometry(1, 1, 80, 80).rotateX(-Math.PI / 2)
function Water({ p, color }) {
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: 0.12, metalness: 0.15, transparent: true, opacity: p.op ?? 0.85 })
    const u = { uT: { value: 0 }, uSize: { value: new THREE.Vector2(p.s[0], p.s[2]) }, uAmp: { value: p.amp }, uK: { value: p.fq }, uDir: { value: new THREE.Vector2(p.flow[0], p.flow[1]) } }
    m.userData.u = u
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u)
      sh.vertexShader = 'uniform float uT; uniform vec2 uSize; uniform float uAmp; uniform float uK; uniform vec2 uDir;\n' +
        `vec3 wv(vec2 q) { // q en unidades del objeto; devuelve (altura, dh/dx, dh/dz)
          float a = dot(q, uDir) * uK - uT * 1.3, b = (q.x * 0.8 - q.y * 0.6) * uK * 1.9 + uT * 1.7, c = (q.x * 0.3 + q.y * 0.95) * uK * 3.1 - uT * 2.3;
          float h = sin(a) * 0.5 + sin(b) * 0.3 + sin(c) * 0.2;
          float dx = cos(a) * uDir.x * 0.5 + cos(b) * 0.8 * 1.9 * 0.3 + cos(c) * 0.3 * 3.1 * 0.2;
          float dz = cos(a) * uDir.y * 0.5 - cos(b) * 0.6 * 1.9 * 0.3 + cos(c) * 0.95 * 3.1 * 0.2;
          return vec3(h, dx, dz) * vec3(uAmp, uAmp * uK, uAmp * uK); }
` +
        sh.vertexShader
          .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
            vec3 w0 = wv(position.xz * uSize); objectNormal = normalize(vec3(-w0.y, 1.0, -w0.z));`)
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            transformed.y += w0.x / 1.0;`)
    }
    return m
  }, [color, p.op, p.s[0], p.s[2], p.amp, p.fq, p.flow[0], p.flow[1]])   // eslint-disable-line react-hooks/exhaustive-deps
  useFrame(({ clock }) => { mat.userData.u.uT.value = clock.elapsedTime * p.speed })
  return <mesh geometry={waterGeo} material={mat} position={p.c} scale={[p.s[0], 1, p.s[2]]} receiveShadow />
}

/**
 * Selección y arrastre con el ratón: pulsar sobre un objeto lo elige y, si se mueve el ratón más de unos
 * píxeles, lo arrastra por un plano horizontal a la altura del punto agarrado (la cámara se bloquea mientras).
 */
function useObjectDrag(o, interact) {
  const { camera, gl, raycaster, controls } = useThree()
  return useMemo(() => {
    if (!interact) return {}
    return {
      onPointerOver: (e) => { e.stopPropagation(); gl.domElement.style.cursor = 'grab' },
      onPointerOut: () => { gl.domElement.style.cursor = '' },
      onPointerDown: (e) => {
        if (e.button !== 0) return
        e.stopPropagation()
        interact.onSelect(o.id)
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -e.point.y)
        const hit = new THREE.Vector3()
        const ray = (ev) => {
          const r = gl.domElement.getBoundingClientRect()
          raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera)
          return raycaster.ray.intersectPlane(plane, hit)
        }
        const start = { x: e.clientX, y: e.clientY }
        const off = { x: o.x - e.point.x, y: o.y + e.point.z }   // objeto − punto agarrado, en coordenadas del escenario
        let moving = false
        const move = (ev) => {
          if (!moving && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) < 4) return
          if (!moving) { moving = true; if (controls) controls.enabled = false; gl.domElement.style.cursor = 'grabbing' }
          if (!ray(ev)) return
          const c = (v) => Math.min(POS_MAX, Math.max(-POS_MAX, Math.round(v * 20) / 20))
          interact.onMove(o.id, c(hit.x + off.x), c(-hit.z + off.y))
        }
        const up = () => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
          if (controls) controls.enabled = true
          gl.domElement.style.cursor = ''
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
      },
    }
  }, [interact, o.id, o.x, o.y, camera, gl, raycaster, controls])   // eslint-disable-line react-hooks/exhaustive-deps
}

function SceneObject({ o, selected, interact }) {
  const t = OBJECT_TYPES[o.type]
  const pj = JSON.stringify(o.params)
  const parts = useMemo(() => t.build(o.params), [t, pj])   // eslint-disable-line react-hooks/exhaustive-deps
  const drag = useObjectDrag(o, interact)
  return (
    // X → x, Y (hacia dentro) → −z, Z (arriba) → y
    <group position={[o.x, o.lift, -o.y]} rotation={[0, (o.yaw * Math.PI) / 180, 0]} scale={o.scale} {...drag}>
      {parts.map((p, i) => {
        const color = p.r && p.r[0] === '#' ? p.r : o[p.r ?? 'color']
        if (p.k === 'water') return <Water key={i} p={p} color={color} />
        if (p.k === 'smoke') return <Smoke key={i} p={p} color={color} />
        if (p.fl) return <Flame key={i} p={p} color={color} />
        return (
          <mesh key={i} geometry={geoOf(p)} material={p.u ? basicFor(color) : matFor(color, selected, p.g)}
            position={p.c} scale={p.s} rotation={p.rot ?? [0, 0, 0]} castShadow={!p.u && !p.g} receiveShadow={!p.u} />
        )
      })}
    </group>
  )
}

/** Emisores de luz de los objetos visibles, en coordenadas del mundo: [{ pos, color, i, d, fl, ph }]. */
function collectEmitters(objects) {
  const out = []
  for (const o of objects) {
    const t = OBJECT_TYPES[o.type]
    if (!o.visible || !t || !t.emit) continue
    const th = (o.yaw * Math.PI) / 180, cs = Math.cos(th), sn = Math.sin(th)
    for (const e of t.emit(o.params)) {
      const [cx, cy, cz] = e.c
      out.push({
        pos: [o.x + (cx * cs + cz * sn) * o.scale, o.lift + cy * o.scale, -o.y + (-cx * sn + cz * cs) * o.scale],
        color: e.color.startsWith('#') ? e.color : o[e.color], i: e.i * o.scale, d: e.d * Math.max(0.6, o.scale), fl: e.fl ?? 0, ph: (o.x * 1.7 + o.y * 0.9) % 6.28,
      })
    }
  }
  return out
}

/**
 * Las luces puntuales de los emisores: siempre MAX_EMISORES ranuras (así el número de luces de la escena no
 * cambia y el sombreado no se recompila) con las más importantes: la potencia entre la distancia al centro.
 */
function Emitters({ objects, light }) {
  const list = useMemo(() => collectEmitters(objects), [objects])
  const best = useMemo(() => [...list].sort((a, b) => b.i / (1 + Math.hypot(b.pos[0], b.pos[2]) ** 2 * 0.02) - a.i / (1 + Math.hypot(a.pos[0], a.pos[2]) ** 2 * 0.02)).slice(0, MAX_EMISORES), [list])
  const refs = useRef([])
  const n = light.emitOn && list.length ? MAX_EMISORES : 0
  useFrame(({ clock }) => {
    for (let k = 0; k < n; k++) {
      const l = refs.current[k], e = best[k]; if (!l) continue
      if (!e) { l.intensity = 0; continue }
      const t = clock.elapsedTime
      const flick = e.fl ? 1 + e.fl * (Math.sin(t * 11 + e.ph) * 0.5 + Math.sin(t * 23 + e.ph * 2) * 0.3) : 1
      l.position.set(...e.pos); l.color.set(e.color); l.distance = e.d; l.intensity = e.i * (light.emitInt ?? 1) * flick
    }
  })
  return Array.from({ length: n }, (_, k) => <pointLight key={k} ref={(el) => { refs.current[k] = el }} intensity={0} decay={2} />)
}

/** Todos los objetos visibles de la escena y sus luces; el seleccionado se tiñe de azul. */
export default function SceneObjects({ objects = [], selected = null, light = LIGHT_DEFAULT, interact = null }) {
  return (
    <>
      {objects.filter((o) => o.visible && o.type in OBJECT_TYPES).map((o) => <SceneObject key={o.id} o={o} selected={o.id === selected} interact={interact} />)}
      <Emitters objects={objects} light={light} />
    </>
  )
}
