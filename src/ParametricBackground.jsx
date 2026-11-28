import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BG_TYPES } from './backgrounds.js'

// ─────────────────────────────────────────────────────────────────────────────
// Fondos 2d: un plano a pantalla completa con ShaderMaterial, dibujado detrás de
// todo (sin depender de la cámara) con depthTest desactivado.
// El vértice trabaja en coordenadas de clip, así que siempre cubre el lienzo.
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
  uniform float uScale;
  uniform float uSoft;
  uniform float uIntensity;

  // coordenadas centradas, corregidas por proporción (alto = 1)
  vec2 coords() { return (gl_FragCoord.xy - 0.5 * uRes) / uRes.y; }
`

const FRAG_TAIL = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

// A3.1 · tipo de prueba: degradado vertical + damero que se desplaza.
const FRAG_BODY = {
  test: /* glsl */ `
    void main() {
      vec2 p = coords();
      float t = clamp(gl_FragCoord.y / uRes.y, 0.0, 1.0);
      vec3 base = mix(uColorA, uColorB, t);
      vec2 q = (p + vec2(uTime, 0.0)) * (4.0 / uScale);
      float chk = mod(floor(q.x) + floor(q.y), 2.0);
      vec3 col = mix(base, base * 1.35, chk * 0.35 * (1.0 - uSoft));
      gl_FragColor = vec4(col * uIntensity, 1.0);
      ${FRAG_TAIL}
    }
  `,
}

const fragmentFor = (type) => FRAG_HEAD + (FRAG_BODY[type] ?? FRAG_BODY.test)

/** Fondo paramétrico 2d. Va dentro del <Canvas>. */
export default function ParametricBackground({ background }) {
  const { type, params } = background
  const def = BG_TYPES[type]
  const mat = useRef()
  const clock = useRef(0)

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
          uScale: { value: 1 },
          uSoft: { value: 0.35 },
          uIntensity: { value: 1 },
        },
      }),
    [type],
  )

  useFrame((state, dt) => {
    const u = material.uniforms
    if (params.animate) clock.current += Math.min(dt, 0.05) * params.speed
    u.uTime.value = clock.current
    u.uRes.value.set(state.size.width * state.viewport.dpr, state.size.height * state.viewport.dpr)
    u.uColorA.value.set(params.colorA)
    u.uColorB.value.set(params.colorB)
    u.uScale.value = params.scale
    u.uSoft.value = params.softness
    u.uIntensity.value = params.intensity
  }, -20)

  if (!def || def.kind !== '2d') return null
  return (
    <mesh renderOrder={-1} frustumCulled={false} material={material} ref={mat}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  )
}
