// ─────────────────────────────────────────────────────────────────────────────
// Paredes del fondo «Sala» (spec: docs/derecha/mundo/entorno.md). Una textura repetible en horizontal y
// completa en vertical (de suelo a techo): cada material la dibuja en un canvas con los colores
// y medidas del usuario. Todas las paredes miden lo mismo, así que comparten textura.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three'
import { rng, mix, shade } from './floors.js'

/** Periodo horizontal (en unidades del escenario) de cada material. */
const PERIOD = { plain: 4, shoji: (p) => p.panel * 4, wood: (p) => p.panel * 6, brick: (p) => p.panel * 8 }

/**
 * Dibuja la pared: `W×H` píxeles = periodo × altura de la sala. `u` = píxeles por unidad.
 * Orden: material por todo el alto → zócalo (dado) de abajo → moldura sobre el zócalo.
 */
function drawWall(ctx, W, H, u, p) {
  const R = rng(p.seed)
  ctx.fillStyle = p.colorA; ctx.fillRect(0, 0, W, H)
  const top = H - p.dado * u                         // y del borde superior del zócalo (el origen está arriba)
  if (p.material === 'shoji') {                      // papel en bastidores de madera
    const cw = (p.panel * u), rows = Math.ceil(top / (p.panel * 1.6 * u)), rh = top / rows, f = Math.max(2, p.panel * u * 0.05)
    ctx.fillStyle = p.colorB; ctx.fillRect(0, 0, W, top)
    for (let r = 0; r < rows; r++) for (let c = 0; c < 4; c++) {
      ctx.fillStyle = mix(p.colorA, '#ffffff', 0.15 + R() * 0.1); ctx.fillRect(c * cw + f, r * rh + f, cw - 2 * f, rh - 2 * f)
      ctx.strokeStyle = shade(p.colorB, 1.1); ctx.lineWidth = 1   // rejilla fina interior
      for (let k = 1; k < 3; k++) { ctx.beginPath(); ctx.moveTo(c * cw + f + (cw - 2 * f) * k / 3, r * rh + f); ctx.lineTo(c * cw + f + (cw - 2 * f) * k / 3, (r + 1) * rh - f); ctx.stroke() }
    }
  } else if (p.material === 'wood') {                // tablones verticales
    const n = 6, cw = W / n
    for (let c = 0; c < n; c++) {
      ctx.fillStyle = mix(p.colorA, p.colorB, R() * 0.6); ctx.fillRect(c * cw, 0, cw, top)
      ctx.fillStyle = 'rgba(30,15,5,0.5)'; ctx.fillRect(c * cw, 0, Math.max(1.5, u * 0.03), top)
      ctx.strokeStyle = 'rgba(40,20,5,0.18)'
      for (let k = 0; k < 9; k++) { const x = c * cw + (k + R()) / 9 * cw; ctx.beginPath(); ctx.moveTo(x, 0); ctx.bezierCurveTo(x + 3, top * 0.3, x - 3, top * 0.6, x, top); ctx.stroke() }
    }
  } else if (p.material === 'brick') {               // ladrillos a soga y tizón
    const bw = p.panel * u, bh = bw * 0.36, gap = Math.max(1.5, bh * 0.12), rows = Math.ceil(top / bh)
    ctx.fillStyle = p.colorB; ctx.fillRect(0, 0, W, top)
    for (let r = 0; r < rows; r++) for (let c = -1; c < 9; c++) {
      ctx.fillStyle = shade(p.colorA, 0.88 + R() * 0.24)
      ctx.fillRect(c * bw + (r % 2 ? bw / 2 : 0) + gap / 2, r * bh + gap / 2, bw - gap, bh - gap)
    }
  }
  if (p.dado > 0) {                                  // zócalo y moldura
    ctx.fillStyle = shade(p.colorB, 0.85); ctx.fillRect(0, top, W, H - top)
    ctx.fillStyle = shade(p.colorB, 1.25); ctx.fillRect(0, top - Math.max(2, u * 0.08), W, Math.max(2, u * 0.08))
    ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 1
    ctx.beginPath(); ctx.moveTo(0, top); ctx.lineTo(W, top); ctx.stroke()
  }
}

/** Textura de las paredes (null si el material es liso y sin zócalo: basta el color). */
export function makeWallTexture(p) {
  if (p.material === 'plain' && !(p.dado > 0)) return null
  const per = typeof PERIOD[p.material] === 'function' ? PERIOD[p.material](p) : PERIOD[p.material]
  const u = Math.min(64, 2048 / Math.max(per, p.height))
  const W = Math.max(64, Math.round(per * u)), H = Math.max(64, Math.round(p.height * u))
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H
  drawWall(cv.getContext('2d'), W, H, u, p)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.ClampToEdgeWrapping
  tex.anisotropy = 8
  tex.repeat.set((p.distance * 2) / per, 1)
  return tex
}
