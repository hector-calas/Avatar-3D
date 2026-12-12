import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { OBJECT_TYPES, POS_MAX, isPiece, isStatue, expandObjects } from './objects.js'
import { parseActor } from './state/castFile.js'
import Face from './Face.jsx'
import { LIGHT_DEFAULT } from './lights.js'
import { useGroundDrag } from './useGroundDrag.js'
import { sceneClock } from './sceneClock.js'
import { wildFade } from './wildIslands.js'
import { fallOffset } from './fallStore.js'
import { hullMesh } from './hullGeometry.js'
import { tubeMesh, pillMesh, deformMesh } from './shapeGeometry.js'

// Dibujo de los objetos del escenario (spec: docs/derecha/mundo/objetos.md §6 y §11). Va dentro del <Canvas>.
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
// Torno: el perfil [altura, radio] (0–1) gira alrededor del eje en una geometría unitaria (radio 0,5, altura 1, centrada); se cachea por su clave
const latheCache = new Map()
const latheGeo = (p) => {
  if (!latheCache.has(p.key)) {
    const g = new THREE.LatheGeometry(p.pts.map(([h, r]) => new THREE.Vector2(r * 0.5, h - 0.5)), p.seg ?? 32)
    g.computeVertexNormals()
    latheCache.set(p.key, g)
  }
  return latheCache.get(p.key)
}
// Casco: la malla de hullGeometry.js (caja unitaria centrada), cacheada por forma y superficie
const hullCache = new Map()
const hullGeo = (p) => {
  if (!hullCache.has(p.key)) {
    const { pos, idx } = hullMesh(p.h, p.which)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals()
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2))   // las piezas funden mallas de un color y exigen los mismos atributos (uv) que la caja o el cilindro
    hullCache.set(p.key, g)
  }
  return hullCache.get(p.key)
}
// Tubo, forma redondeada y bloque deformado (shapeGeometry.js). Las del tubo y el bloque van en unidades reales, así que cada tamaño es una
// geometría distinta: la caché se vacía al pasar de MAX_SHAPE_GEOS para que arrastrar un deslizador no acumule mallas sin fin.
const MAX_SHAPE_GEOS = 300
const shapeCache = new Map()
const shapeGeo = (p) => {
  if (!shapeCache.has(p.key)) {
    if (shapeCache.size >= MAX_SHAPE_GEOS) { for (const g of shapeCache.values()) g.dispose(); shapeCache.clear() }
    const m = p.k === 'tube' ? tubeMesh(p.t) : p.k === 'pill' ? pillMesh(p.n) : deformMesh(p.shape, ...p.size, p.taper, p.bend, p.twist)
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(m.pos, 3)); g.setIndex(m.idx); g.computeVertexNormals()
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((m.pos.length / 3) * 2), 2))   // ídem: mismos atributos que el resto para poder fundirse en una pieza
    shapeCache.set(p.key, g)
  }
  return shapeCache.get(p.key)
}
const geoOf = (p) => (p.k === 'cyl' ? cylGeo(p.top ?? 1) : p.k === 'lathe' ? latheGeo(p) : p.k === 'hull' ? hullGeo(p) : p.k === 'tube' || p.k === 'pill' || p.k === 'deform' ? shapeGeo(p) : GEO[p.k])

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

/** ¿Tiene piezas animadas o luminosas? Esos objetos no se funden: se dibujan sueltos. */
const isDynamic = (parts) => parts.some((p) => p.k === 'water' || p.k === 'smoke' || p.fl || p.u || p.g)
const roleColor = (o, p) => (p.r && p.r[0] === '#' ? p.r : o[p.r ?? 'color'])
const _m = new THREE.Matrix4(), _mp = new THREE.Matrix4(), _q = new THREE.Quaternion(), _qy = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _s = new THREE.Vector3()
const Y_UP = new THREE.Vector3(0, 1, 0)

/**
 * Pieza (grupo guardado): los objetos estáticos de dentro se funden en una malla por color (un solo dibujo
 * por color en vez de uno por bloque); los animados o luminosos (fuego, agua, lámparas) van sueltos.
 */
function ScenePiece({ o, selected, interact }) {
  const drag = useGroundDrag(o.id, o.x, o.y, interact, POS_MAX, o.lift)
  const { merged, loose } = useMemo(() => {
    const byColor = new Map(), loose = []
    for (const it of o.piece.items) {
      if (!it.visible || !(it.type in OBJECT_TYPES)) continue
      const parts = OBJECT_TYPES[it.type].build(it.params)
      if (isDynamic(parts)) { loose.push(it); continue }
      _m.compose(_v.set(it.x, it.lift, -it.y), _qy.setFromAxisAngle(Y_UP, (it.yaw * Math.PI) / 180), _s.setScalar(it.scale))
      const mo = _m.clone()
      for (const p of parts) {
        _mp.compose(_v.set(...p.c), _q.setFromEuler(_e.set(...(p.rot ?? [0, 0, 0]))), _s.set(...p.s))
        const g = geoOf(p).clone(); g.clearGroups(); g.applyMatrix4(_m.multiplyMatrices(mo, _mp))
        const color = roleColor(it, p)
        if (!byColor.has(color)) byColor.set(color, [])
        byColor.get(color).push(g.index ? g.toNonIndexed() : g)
      }
    }
    return { merged: [...byColor].map(([color, gs]) => [color, mergeGeometries(gs)]), loose }
  }, [o.piece])
  return (
    <group position={[o.x, o.lift, -o.y]} rotation={[0, (o.yaw * Math.PI) / 180, 0]} scale={o.scale} {...drag}>
      {merged.map(([color, geo]) => <mesh key={color} geometry={geo} material={matFor(color, selected)} castShadow receiveShadow />)}
      {loose.map((it) => <SceneObject key={it.id} o={it} selected={selected} interact={null} />)}
    </group>
  )
}

/**
 * Estatua: un avatar congelado (postura y cara fijas, sin parpadeo). Se dibuja con el mismo componente del avatar,
 * que se apoya en `lift` (su altura sobre el suelo); el clic y el arrastre son los de cualquier objeto.
 */
function SceneStatue({ o, selected, interact, supportFn }) {
  const json = JSON.stringify(o.statue.actor)
  const actor = useMemo(() => parseActor(JSON.parse(json)), [json])
  const drag = useGroundDrag(o.id, o.x, o.y, interact, POS_MAX, o.lift)
  // el suelo de la estatua está a `lift`; sobre él se apoya en los objetos de debajo (una silla, una tarima)
  const support = useMemo(() => (x, z, g) => (supportFn ? supportFn(x, z, g + o.lift) : g + o.lift), [o.lift, supportFn])
  if (!actor) return null
  const { a, emo } = actor
  return (
    <>
      <Face {...a} widthProfile={a.wAdj} pose={emo.pose} speaking={false} still grounded supportFn={support}
        avatarX={o.x} avatarY={o.y} avatarYaw={o.yaw} pointer={drag} />
      {selected && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[o.x, o.lift + 0.03, -o.y]} scale={a.size ?? 1} renderOrder={5}>
          <ringGeometry args={[1.55, 1.8, 56]} />
          <meshBasicMaterial color="#4a9dff" transparent opacity={0.85} depthWrite={false} />
        </mesh>
      )}
    </>
  )
}

function SceneObject({ o, selected, interact, supportFn }) {
  if (isStatue(o)) return <SceneStatue o={o} selected={selected} interact={interact} supportFn={supportFn} />
  if (isPiece(o)) return <ScenePiece o={o} selected={selected} interact={interact} />
  return <PlainObject o={o} selected={selected} interact={interact} />
}

function PlainObject({ o, selected, interact }) {
  const t = OBJECT_TYPES[o.type]
  const pj = JSON.stringify(o.params)
  const parts = useMemo(() => t.build(o.params), [t, pj])   // eslint-disable-line react-hooks/exhaustive-deps
  const drag = useGroundDrag(o.id, o.x, o.y, interact, POS_MAX, o.lift)
  const mover = useRef(), bodyRef = useRef()
  // lo que se mueve solo (isla flotante): el desplazamiento sale del reloj de la escena, el mismo que usa el apoyo (supports.js)
  useFrame(({ clock }) => {
    if (!t.motion || !mover.current) return
    const m = t.motion(o.params, clock.elapsedTime)
    mover.current.position.set(m.x, m.lift, -m.y)
    if (o.wild && bodyRef.current) bodyRef.current.scale.setScalar(o.scale * wildFade(o, clock.elapsedTime))   // las islas del vacío crecen al llegar y se encogen al irse
  })
  const body = (
    // X → x, Y (hacia dentro) → −z, Z (arriba) → y
    <group ref={bodyRef} position={[o.x, o.lift, -o.y]} rotation={[0, (o.yaw * Math.PI) / 180, 0]} scale={o.scale} {...drag}>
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
  return t.motion ? <group ref={mover}>{body}</group> : body
}

/** Copia el reloj de three.js a `sceneClock` al principio de cada fotograma (prioridad más baja), para que el apoyo y el avatar vean el mismo instante que el dibujo. */
function ClockSync() {
  useFrame(({ clock }) => { sceneClock.t = clock.elapsedTime }, -1000)
  return null
}

/** Emisores de luz de los objetos visibles, en coordenadas del mundo: [{ pos, color, i, d, fl, ph }]. */
function collectEmitters(objects) {
  const out = []
  for (const o of expandObjects(objects)) {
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

/** Sube o baja el dibujo de un objeto mientras cae (fallStore.js); sin caída no hace nada. */
function Fall({ id, children }) {
  const ref = useRef()
  useFrame(() => { const g = ref.current; if (!g) return; const d = fallOffset(id, sceneClock.t); if (g.position.y !== d) g.position.y = d })
  return <group ref={ref}>{children}</group>
}

/** Todos los objetos visibles de la escena y sus luces; el seleccionado se tiñe de azul. */
export default function SceneObjects({ objects = [], selected = null, light = LIGHT_DEFAULT, interact = null, supportFn = null, ghosts = [] }) {
  const shown = ghosts.length ? [...objects, ...ghosts] : objects   // los fantasmas son objetos que acaban de caer al vacío: solo se dibujan
  return (
    <>
      {shown.filter((o) => o.visible && (isPiece(o) || isStatue(o) || o.type in OBJECT_TYPES)).map((o) => <Fall key={o.id} id={o.id}><SceneObject o={o} selected={Array.isArray(selected) ? selected.includes(o.id) : o.id === selected} interact={o.wild || o.ghost ? null : interact} supportFn={supportFn} /></Fall>)}
      <ClockSync />
      <Emitters objects={objects} light={light} />
    </>
  )
}
