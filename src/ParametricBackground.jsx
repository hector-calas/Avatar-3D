import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BG_TYPES } from './backgrounds.js'
import { makeWallTexture } from './walls.js'
import { GROUND_Y } from './ground.js'

// ─────────────────────────────────────────────────────────────────────────────
// Fondos 2d: un plano a pantalla completa con ShaderMaterial, dibujado detrás de
// todo (sin depender de la cámara) con depthTest desactivado.
// El vértice trabaja en coordenadas de clip, así que siempre cubre el lienzo.
//
// Los shaders operan con colores en sRGB «crudos» (los mismos números que un
// selector de color o CSS) y no usan conversión de espacio de color, de modo que
// el resultado coincide con los fondos CSS.
// ─────────────────────────────────────────────────────────────────────────────
const VERT = /* glsl */ `
  void main() {
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`

const FRAG_HEAD = /* glsl */ `
  precision mediump float;
  uniform vec2  uRes;
  uniform float uTime;
  uniform vec3  uColorA;
  uniform vec3  uColorB;
  uniform vec3  uColorC;
  uniform float uScale;
  uniform float uSoft;
  uniform float uIntensity;
  uniform float uMode;
  uniform float uAngle;
  uniform float uStops;

  const float PI = 3.14159265;

  // coordenadas centradas, corregidas por proporción (alto = 1)
  vec2 coords() { return (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; }
`

const FRAG_BODY = {
  // A3.2 · degradado lineal / radial / cónico con 2 o 3 colores
  gradient: /* glsl */ `
    vec3 ramp(float t) {
      t = clamp(t, 0.0, 1.0);
      t = mix(t, t * t * (3.0 - 2.0 * t), uSoft);        // suavidad: easing smoothstep
      if (uStops < 2.5) return mix(uColorA, uColorB, t);
      return t < 0.5 ? mix(uColorA, uColorB, t * 2.0) : mix(uColorB, uColorC, (t - 0.5) * 2.0);
    }

    void main() {
      vec2 uv = gl_FragCoord.xy / uRes;
      float t;
      if (uMode < 0.5) {
        // lineal: el degradado abarca exactamente el lienzo a lo largo del ángulo
        vec2 p = coords();
        vec2 d = vec2(cos(uAngle), sin(uAngle));
        float aspect = uRes.x / uRes.y;
        float extent = abs(d.x) * aspect + abs(d.y);
        t = (dot(p, d) / extent) / uScale + 0.5;
      } else if (uMode < 1.5) {
        // radial: elipse «farthest-corner» con centro al 35 % desde arriba (como el CSS de «Oscuro»)
        vec2 c = vec2(0.5, 0.65) + 0.03 * vec2(sin(uTime * 0.7), cos(uTime * 0.5)) * step(0.0001, abs(uTime));
        vec2 r = max(c, 1.0 - c) * 1.41421356;
        t = length((uv - c) / r) / uScale;
      } else {
        // cónico (espejado para que no haya costura)
        vec2 p = coords();
        float a = atan(p.y, p.x) / (2.0 * PI) + uAngle / (2.0 * PI);
        t = 1.0 - abs(2.0 * fract(a * uScale) - 1.0);
      }
      gl_FragColor = vec4(ramp(t) * uIntensity, 1.0);
    }
  `,
}

const fragmentFor = (type) => FRAG_HEAD + (FRAG_BODY[type] ?? FRAG_BODY.gradient)

const MODES = { linear: 0, radial: 1, conic: 2 }

/** Color en sRGB «crudo» (los números del selector), sin conversión a espacio lineal. */
const setRaw = (target, hex) => {
  target.set(hex)
  target.convertLinearToSRGB()
}

/** Fondo paramétrico 2d. Va dentro del <Canvas>. */
function Background2d({ background }) {
  const { type, params } = background
  const def = BG_TYPES[type]
  // el tiempo vive en el material para que sobreviva a re-renders sin saltos
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: fragmentFor(type),
        depthTest: false,
        depthWrite: false,
        uniforms: {
          uRes: { value: new THREE.Vector2(1, 1) },
          uTime: { value: 0 },
          uColorA: { value: new THREE.Color() },
          uColorB: { value: new THREE.Color() },
          uColorC: { value: new THREE.Color() },
          uScale: { value: 1 },
          uSoft: { value: 0 },
          uIntensity: { value: 1 },
          uMode: { value: 1 },
          uAngle: { value: 0 },
          uStops: { value: 2 },
        },
      }),
    [type],
  )

  useFrame((state, dt) => {
    const u = material.uniforms
    if (params.animate) u.uTime.value += Math.min(dt, 0.05) * params.speed
    else u.uTime.value = 0
    u.uRes.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr)
    setRaw(u.uColorA.value, params.colorA)
    setRaw(u.uColorB.value, params.colorB)
    setRaw(u.uColorC.value, params.colorC ?? params.colorB)
    u.uScale.value = params.scale
    u.uSoft.value = params.softness
    u.uIntensity.value = params.intensity
    u.uMode.value = MODES[params.mode] ?? 1
    // en lineal y cónico el movimiento es una rotación lenta del ángulo
    u.uAngle.value = ((params.angle ?? 0) * Math.PI) / 180 + (params.mode === 'radial' ? 0 : u.uTime.value * 0.35)
    u.uStops.value = +(params.stops ?? 2)
  }, -20)

  if (!def || def.kind !== '2d') return null
  return (
    <mesh renderOrder={-1} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}


// ── Cielo: cúpula que acompaña a la cámara ───────────────────────────────────
const SKY_VERT = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const SKY_FRAG = /* glsl */ `
  precision highp float;
  varying vec3 vDir;
  uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunColor, uCloudColor;
  uniform float uHaze, uSunSize, uSunGlow, uClouds, uStars, uTime, uIntensity;
  uniform float uSilType, uSilLayers, uSilHeight, uSilDetail, uSilFog, uSilWin, uSilSeed;
  uniform vec3 uSilColor;

  float h21(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float h31(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
  float vnoise(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h21(i), h21(i + vec2(1, 0)), f.x), mix(h21(i + vec2(0, 1)), h21(i + vec2(1, 1)), f.x), f.y);
  }
  float fbm(vec2 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }

  // relieve normalizado (0-1) de una capa en el angulo a (0..1 vuelta); n = numero de accidentes, tipo 1-4
  float rnd(float i, float seed) { return h21(vec2(i, seed)); }
  float relief(float a, float n, float seed, float type, out float cell) {
    float x = a * n;
    float i0 = floor(x), f = fract(x);
    float i1 = mod(i0 + 1.0, n);
    i0 = mod(i0, n);
    cell = i0;
    float r0 = rnd(i0, seed), r1 = rnd(i1, seed);
    if (type < 1.5) {                                   // montañas: crestas afiladas con un segundo detalle
      float m = mix(0.08 + 0.92 * r0 * r0, 0.08 + 0.92 * r1 * r1, f);
      float x2 = a * n * 2.7 + seed; float j = floor(x2);
      float m2 = mix(rnd(mod(j, n * 3.0), seed + 3.0), rnd(mod(j + 1.0, n * 3.0), seed + 3.0), fract(x2));
      return 0.6 * m + 0.4 * m2 * m2;
    } else if (type < 2.5) {                            // colinas: suaves
      float s = f * f * (3.0 - 2.0 * f);
      return 0.3 + 0.7 * mix(r0, r1, s);
    } else if (type < 3.5) {                            // ciudad: bloques con hueco entre edificios
      float hgt = 0.12 + 0.88 * pow(r0, 1.6);
      return f > 0.93 ? 0.0 : hgt;
    }                                                   // bosque: pinos triangulares de altura variable
    float tall = 0.45 + 0.55 * r0;
    float tri = 1.0 - abs(2.0 * f - 1.0);
    return tall * (0.25 + 0.75 * pow(tri, 1.15));
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    // degradado del cielo y del terreno lejano
    float t = pow(clamp(h, 0.0, 1.0), mix(0.3, 1.6, uHaze));
    vec3 col = mix(uHorizon, uZenith, t);
    col = mix(col, uGround, smoothstep(0.0, -0.12, h));

    // sol: disco, halo y resplandor cálido hacia él
    float sd = dot(d, uSunDir);
    float cosR = cos(uSunSize);
    float disc = smoothstep(cosR - 0.0015, cosR + 0.0006, sd);
    float glow = pow(max(sd, 0.0), 48.0) * 0.8 + pow(max(sd, 0.0), 5.0) * 0.3;
    float above = smoothstep(-0.03, 0.02, h);
    col += uSunColor * (glow * uSunGlow) * above;
    col = mix(col, uSunColor, disc * above);

    // nubes: ruido proyectado sobre un plano alto; se pierden hacia el horizonte
    float cm = 0.0;
    if (h > 0.0 && uClouds > 0.0) {
      vec2 uv = d.xz / (h + 0.22) * 1.4 + vec2(uTime * 0.02, uTime * 0.007);
      float n = fbm(uv);
      cm = smoothstep(1.0 - uClouds * 0.85, 1.0 - uClouds * 0.85 + 0.28, n) * smoothstep(0.0, 0.22, h);
      vec3 cc = uCloudColor * (0.8 + 0.2 * smoothstep(0.35, 0.8, n)) + uSunColor * glow * uSunGlow * 0.35;
      col = mix(col, cc, cm * 0.92);
    }

    // estrellas: solo se ven sobre el cielo oscuro y despejado
    if (uStars > 0.0) {
      vec3 cell = floor(d * 260.0);
      float r = h31(cell);
      float star = step(1.0 - 0.014 * uStars, r) * smoothstep(0.02, 0.2, h);
      float tw = 0.65 + 0.35 * sin(uTime * 2.5 + r * 60.0);
      float dark = smoothstep(0.55, 0.12, dot(col, vec3(0.333)));
      col += vec3(1.0) * star * tw * dark * (1.0 - cm);
    }
    // siluetas de horizonte: capas de la más lejana a la más cercana; las lejanas se velan hacia el horizonte
    if (uSilType > 0.5 && h > -0.03) {
      float az = atan(d.x, -d.z) / 6.2831853 + 0.5;
      for (int i = 0; i < 4; i++) {
        if (float(i) >= uSilLayers) break;
        float k = uSilLayers > 1.5 ? float(i) / (uSilLayers - 1.0) : 1.0;   // 0 = lejana, 1 = cercana
        float n = floor(uSilDetail * (0.7 + 0.6 * k) + 0.5);
        float cell;
        float rel = relief(az, n, uSilSeed + float(i) * 13.7, uSilType, cell);
        float top = uSilHeight * (1.0 - 0.3 * (1.0 - k)) * rel;
        vec3 lc = mix(uSilColor, uHorizon, uSilFog * (1.0 - k) * 0.9);
        float inside = (1.0 - smoothstep(top - 0.0015, top + 0.0015, h)) * smoothstep(-0.03, 0.0, h);
        // ciudad: ventanas encendidas en las capas cercanas
        if (uSilType > 2.5 && uSilType < 3.5 && uSilWin > 0.0 && k > 0.4) {
          float wx = floor(fract(az * n) * 5.0), wy = floor(h / 0.011);
          float lit = step(0.72, h21(vec2(cell * 7.0 + wx, wy + uSilSeed))) * step(0.01, h) * step(0.2, fract(fract(az * n) * 5.0)) * step(fract(h / 0.011), 0.65);
          lc += vec3(1.0, 0.82, 0.45) * lit * uSilWin * (0.5 + 0.5 * k);
        }
        col = mix(col, lc, inside);
      }
    }
    gl_FragColor = vec4(col * uIntensity, 1.0);
  }
`

const SIL_TYPES = { none: 0, mountains: 1, hills: 2, city: 3, forest: 4 }

function SkyDome({ params }) {
  const mesh = useRef()
  const material = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: SKY_VERT,
    fragmentShader: SKY_FRAG,
    side: THREE.BackSide,
    depthTest: false,
    depthWrite: false,
    uniforms: {
      uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() }, uGround: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunColor: { value: new THREE.Color() }, uCloudColor: { value: new THREE.Color() },
      uHaze: { value: 0.5 }, uSunSize: { value: 0.04 }, uSunGlow: { value: 0.5 }, uClouds: { value: 0.3 },
      uStars: { value: 0 }, uTime: { value: 0 }, uIntensity: { value: 1 },
      uSilType: { value: 0 }, uSilLayers: { value: 3 }, uSilHeight: { value: 0.14 }, uSilDetail: { value: 14 },
      uSilFog: { value: 0.6 }, uSilWin: { value: 0 }, uSilSeed: { value: 7 }, uSilColor: { value: new THREE.Color() },
    },
  }), [])
  useEffect(() => () => material.dispose(), [material])

  useFrame((state, dt) => {
    const u = material.uniforms
    if (params.animate) u.uTime.value += Math.min(dt, 0.05) * params.speed
    setRaw(u.uZenith.value, params.zenith)
    setRaw(u.uHorizon.value, params.horizon)
    setRaw(u.uGround.value, params.ground)
    setRaw(u.uSunColor.value, params.sunColor)
    setRaw(u.uCloudColor.value, params.cloudColor)
    // dirección del sol: azimut sobre el suelo (0° = hacia −Z, la «pared» del fondo) y altura
    const az = (params.sunAz * Math.PI) / 180, el = (params.sunEl * Math.PI) / 180
    u.uSunDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el))
    u.uHaze.value = params.haze
    u.uSunSize.value = params.sunSize
    u.uSunGlow.value = params.sunGlow
    u.uClouds.value = params.clouds
    u.uStars.value = params.stars
    u.uIntensity.value = params.intensity
    u.uSilType.value = SIL_TYPES[params.silhouette] ?? 0
    u.uSilLayers.value = params.silLayers
    u.uSilHeight.value = params.silHeight
    u.uSilDetail.value = params.silDetail
    u.uSilFog.value = params.silFog
    u.uSilWin.value = params.windows
    u.uSilSeed.value = params.silSeed
    setRaw(u.uSilColor.value, params.silColor)
    if (mesh.current) mesh.current.position.copy(state.camera.position)   // la cúpula acompaña a la cámara: sin paralaje
  }, -20)

  return (
    <mesh ref={mesh} renderOrder={-1} frustumCulled={false} material={material}>
      <sphereGeometry args={[500, 48, 32]} />
    </mesh>
  )
}

// ── Sala: paredes de geometría real ──────────────────────────────────────────
function Room({ params }) {
  const { material, colorA, colorB, dado, panel, seed, distance: d, height: H, sides, ceiling, ceilColor, baseColor } = params
  const map = useMemo(() => makeWallTexture({ material, colorA, colorB, dado, panel, seed, distance: d, height: H }),
    [material, colorA, colorB, dado, panel, seed, d, H])
  useEffect(() => () => map && map.dispose(), [map])
  const y = GROUND_Y + H / 2
  const walls = [
    { key: 'back', pos: [0, y, -d], rot: [0, 0, 0] },
    ...(sides !== 'back' ? [{ key: 'left', pos: [-d, y, 0], rot: [0, Math.PI / 2, 0] }] : []),
    ...(sides === 'three' || sides === 'all' ? [{ key: 'right', pos: [d, y, 0], rot: [0, -Math.PI / 2, 0] }] : []),
    ...(sides === 'all' ? [{ key: 'front', pos: [0, y, d], rot: [0, Math.PI, 0] }] : []),
  ]
  return (
    <>
      {walls.map((w) => (
        <mesh key={w.key} position={w.pos} rotation={w.rot}>
          <planeGeometry args={[2 * d, H]} />
          <meshStandardMaterial key={map ? 'm' : 'c'} map={map} color={map ? '#ffffff' : colorA} roughness={0.95} />
        </mesh>
      ))}
      {/* suelo de la sala, bajo el piso: el borde difuminado del piso se funde con él */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y - 0.06, 0]}>
        <planeGeometry args={[2 * d, 2 * d]} />
        <meshStandardMaterial color={baseColor} roughness={1} />
      </mesh>
      {ceiling && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, GROUND_Y + H, 0]}>
          <planeGeometry args={[2 * d, 2 * d]} />
          <meshStandardMaterial color={ceilColor} roughness={1} />
        </mesh>
      )}
    </>
  )
}

/** Fondo paramétrico: 2d (plano a pantalla completa), cielo (cúpula) o sala (paredes). Va dentro del <Canvas>. */
export default function ParametricBackground({ background }) {
  if (background.type === 'sky') return <SkyDome params={background.params} />
  if (background.type === 'room') return <Room params={background.params} />
  return <Background2d background={background} />
}
