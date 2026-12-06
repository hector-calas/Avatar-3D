import { useEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

export const MOVE_KEY = 'KeyG'   // tecla que hay que mantener pulsada para mover (así no se arrastra nada por accidente)
export const LIFT_KEY = 'KeyZ'   // tecla que hay que mantener pulsada para subir o bajar un objeto (eje Z)
const MAX_LIFT = 30              // igual que LIFT_MAX de objects.js

/**
 * Tecla de mover pulsada: [modo (para pintar), ref (para los manejadores)]. El modo es 'move' (G: por el suelo),
 * 'lift' (Z: en altura) o false. Se ignora al escribir en un campo.
 */
export function useMoveKey() {
  const [held, setHeld] = useState(false)
  const ref = useRef(false)
  const keys = useRef({ move: false, lift: false })
  useEffect(() => {
    const typing = (e) => /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName) || e.target?.isContentEditable
    const refresh = () => { const m = keys.current.lift ? 'lift' : keys.current.move ? 'move' : false; ref.current = m; setHeld(m) }
    const down = (e) => {
      if (typing(e)) return
      if (e.code === MOVE_KEY) keys.current.move = true
      else if (e.code === LIFT_KEY) keys.current.lift = true
      else return
      refresh()
    }
    const up = (e) => {
      if (e.code === MOVE_KEY) keys.current.move = false
      else if (e.code === LIFT_KEY) keys.current.lift = false
      else return
      refresh()
    }
    const off = () => { keys.current = { move: false, lift: false }; refresh() }
    window.addEventListener('keydown', down); window.addEventListener('keyup', up); window.addEventListener('blur', off)
    return () => { window.removeEventListener('keydown', down); window.removeEventListener('keyup', up); window.removeEventListener('blur', off) }
  }, [])
  return [held, ref]
}

/**
 * Manejadores de ratón para un objeto o avatar (`id`, posición del escenario `x`, `y`):
 *  · un clic lo elige (`interact.onSelect(id, añadir)`; con Mayús se suma a los marcados para agrupar);
 *  · con G pulsada (`interact.keyRef`), pulsar y arrastrar lo mueve por un plano horizontal
 *    a la altura del punto agarrado (`interact.onMove(id, x, y)`), y la cámara se bloquea mientras;
 *  · con Z pulsada, arrastrar arriba o abajo cambia su altura (`interact.onLift(id, lift)`), si `interact` lo trae
 *    (los avatares no: su altura la calcula el anclaje).
 * Sin `interact` no devuelve nada (el elemento no reacciona al ratón).
 */
export function useGroundDrag(id, x, y, interact, posMax = 60, lift = 0) {
  const { camera, gl, raycaster, controls } = useThree()
  return useMemo(() => {
    if (!interact) return {}
    return {
      onPointerOver: (e) => { e.stopPropagation(); gl.domElement.style.cursor = interact.keyRef.current ? (interact.keyRef.current === 'lift' ? 'ns-resize' : 'grab') : 'pointer' },
      onPointerOut: () => { gl.domElement.style.cursor = '' },
      onClick: (e) => { e.stopPropagation(); interact.onSelect(id, !!e.nativeEvent?.shiftKey) },
      onPointerDown: (e) => {
        const mode = interact.keyRef.current
        if (e.button !== 0 || !mode) return
        e.stopPropagation()
        interact.onSelect(id)
        if (mode === 'lift' && !interact.onLift) return   // los avatares no suben ni bajan a mano
        if (controls) controls.enabled = false
        gl.domElement.style.cursor = mode === 'lift' ? 'ns-resize' : 'grabbing'
        // en altura: plano vertical que mira a la cámara, por el punto agarrado
        const fwd = camera.getWorldDirection(new THREE.Vector3()); fwd.y = 0
        const vplane = new THREE.Plane().setFromNormalAndCoplanarPoint(fwd.lengthSq() ? fwd.normalize() : new THREE.Vector3(0, 0, 1), e.point)
        const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -e.point.y)
        const hit = new THREE.Vector3()
        const off = { x: x - e.point.x, y: y + e.point.z }   // posición − punto agarrado, en coordenadas del escenario
        const move = (ev) => {
          const r = gl.domElement.getBoundingClientRect()
          raycaster.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera)
          if (mode === 'lift') {
            if (!raycaster.ray.intersectPlane(vplane, hit)) return
            interact.onLift(id, Math.min(MAX_LIFT, Math.max(0, Math.round((lift + hit.y - e.point.y) * 20) / 20)))
            return
          }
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
  }, [interact, id, x, y, posMax, lift, camera, gl, raycaster, controls])
}
