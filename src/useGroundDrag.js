import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

export const MOVE_KEY = 'KeyG'   // tecla que hay que mantener pulsada para mover (así no se arrastra nada por accidente)

/** Si la tecla de mover está pulsada: [estado (para pintar), ref (para los manejadores)]. Se ignora al escribir en un campo. */
export function useMoveKey() {
  const [held, setHeld] = useState(false)
  const ref = useRef(false)
  useEffect(() => {
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
    const set = (v) => { ref.current = v; setHeld(v) }
    const down = (e) => { if (e.code === MOVE_KEY && !typing(e)) set(true) }
    const up = (e) => { if (e.code === MOVE_KEY) set(false) }
    const off = () => set(false)
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', off)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', off) }
  }, [])
  return [held, ref]
}

/**
 * Manejadores de ratón para un objeto o avatar (`id`, posición del escenario `x`, `y`):
 *  · un clic lo elige (`interact.onSelect(id, añadir)`; con Mayús se suma a los marcados para agrupar);
 *  · con la tecla de mover pulsada (`interact.keyRef`), pulsar y arrastrar lo mueve por un plano horizontal
 *    a la altura del punto agarrado (`interact.onMove(id, x, y)`), y la cámara se bloquea mientras.
 * Sin `interact` no devuelve nada (el elemento no reacciona al ratón).
 */
export function useGroundDrag(id, x, y, interact, posMax = 60) {
  const { camera, gl, raycaster, controls } = useThree()
  return useMemo(() => {
    if (!interact) return {}
    return {
      onPointerOver: (e) => { e.stopPropagation(); gl.domElement.style.cursor = interact.keyRef.current ? 'grab' : 'pointer' },
      onPointerOut: () => { gl.domElement.style.cursor = '' },
      onClick: (e) => { e.stopPropagation(); interact.onSelect(id, !!e.nativeEvent?.shiftKey) },
      onPointerDown: (e) => {
        if (e.button !== 0 || !interact.keyRef.current) return
        e.stopPropagation()
        interact.onSelect(id)
        if (controls) controls.enabled = false
        gl.domElement.style.cursor = 'grabbing'
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -e.point.y)
        const hit = new THREE.Vector3()
        const off = { x: x - e.point.x, y: y + e.point.z }   // posición − punto agarrado, en coordenadas del escenario
        const move = (ev) => {
          const r = gl.domElement.getBoundingClientRect()
          raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera)
          if (!raycaster.ray.intersectPlane(plane, hit)) return
          const c = (v) => Math.min(posMax, Math.max(-posMax, Math.round(v * 20) / 20))
          interact.onMove(id, c(hit.x + off.x), c(-hit.z + off.y))
        }
        const up = () => {
          window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up)
          if (controls) controls.enabled = true
          gl.domElement.style.cursor = ''
        }
        window.addEventListener('pointermove', move); window.addEventListener('pointerup', up)
      },
    }
  }, [interact, id, x, y, posMax, camera, gl, raycaster, controls])
}
