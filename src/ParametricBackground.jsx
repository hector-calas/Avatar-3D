import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BG_TYPES } from './backgrounds.js'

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
export default function ParametricBackground({ background }) {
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
