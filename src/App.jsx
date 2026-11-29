import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, GizmoHelper } from '@react-three/drei'
import AxesGizmo from './AxesGizmo.jsx'
import { REST_HEAD_HEIGHT } from './ground.js'
import { useThree } from '@react-three/fiber'
import Face from './Face.jsx'
import { SHAPES, SKIN_DEFAULT, getShapeW } from './headShapes.js'
import { HAIRS, HAIR_DEFAULT } from './hair.js'
import { NOSES, EARS, BROWS, EYES, MOUTHS, MUSTACHES, BEARDS } from './parts.js'
import { EMOTIONS, NEUTRAL, PARAM_DEFS, clampParam, emotionPose } from './emotions.js'
import { REACTIONS } from './reactions.js'
import SceneBackground, { SCENARIOS, stageStyle } from './SceneBackground.jsx'
import BackgroundPanel from './BackgroundPanel.jsx'
import { BG_TYPES, defaultBackground, defaultParams } from './backgrounds.js'
import { ANANKU } from './ananku.js'
import { SALSA_MOVES } from './salsa.js'

const STORAGE_KEY = 'face3d.customEmotions'
const loadCustom = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} } }
const POSTURES_KEY = 'face3d.postures'
const loadPostures = () => { try { return JSON.parse(localStorage.getItem(POSTURES_KEY) || '{}') } catch { return {} } }
const savePostures = (obj) => { try { localStorage.setItem(POSTURES_KEY, JSON.stringify(obj)) } catch { /* noop */ } }
const saveCustom = (obj) => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)) } catch { /* noop */ } }
const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]))

// ── Avatar base (valores por defecto) ───────────────────────────────────────
const BASE = {
  shape: 'sphere', rounding: 0.35,
  skin: SKIN_DEFAULT,
  hair: 'short', hairColor: HAIR_DEFAULT,
  eyes: 'normal', eyeColor: '#607d54',
  brows: 'natural',
  mouth: 'normal', lipColor: '#c46269',
  nose: 'normal', ears: 'normal',
  mustache: 'none', beard: 'none', facialHairColor: '#2b1d17',
  shoulderW: 0.75, torsoLen: 0.85, bodyType: 0.40, neckLen: 0.22,
  hipW: 0.65,
}

// ── Utilidades de aleatoriedad ───────────────────────────────────────────────
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const rnd  = (min, max) => min + Math.random() * (max - min)
const rndW = () => Math.min(1.4, Math.max(0.08, rnd(0.1, 1.35)))

/** Valor gaussiano centrado en mean con desviación std, acotado a [min, max]. */
function gauss(mean, std, min = -Infinity, max = Infinity) {
  const u1 = Math.random() || 1e-10
  const z  = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * Math.random())
  return Math.min(max, Math.max(min, mean + z * std))
}

/** Pick ponderado sobre un objeto {clave: peso}. */
function wPick(weights) {
  const entries = Object.entries(weights)
  const total   = entries.reduce((s, [, w]) => s + w, 0)
  let r = Math.random() * total
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k }
  return entries[entries.length - 1][0]
}

/** Pick ponderado sobre [{v, w}]. */
function wPickArr(arr) {
  const total = arr.reduce((s, o) => s + o.w, 0)
  let r = Math.random() * total
  for (const o of arr) { r -= o.w; if (r <= 0) return o.v }
  return arr[arr.length - 1].v
}

// ── Pesos para modos Típico y Variado ───────────────────────────────────────
// En modo Típico los pesos de 'none' se anulan antes de llamar a wPick.
const W = {
  shape: { sphere:3, box:2, pyramid:2, oval:4, pear:3, diamond:2, heart:3, square:2, cylinder:1, alien:0.3 },
  hair:  { none:1, short:4, bangs:3, long:4, mohawk:1, afro:2, pony:3 },
  eyes:  { normal:4, big:3, small:3, almond:3, droopy:2, cat:2, goat:1, anime:2, bead:0.5 },
  brows: { none:1, natural:4, thick:3, thin:3, arched:3, straight:2, angular:2, bushy:2, unibrow:1 },
  mouth: { none:1, normal:4, thin:3, full:3, wide:2, small:3, smirk:2, grin:2, pout:2, line:1, robot:1 },
  nose:  { none:1, normal:4, small:3, aquiline:2, wide:2, long:2 },
  ears:  { none:1, normal:4, small:3, big:2, flared:2, elf:1 },
  emo:   { neutral:3, happy:3, sad:2, angry:2, surprised:2, fear:1, disgust:1, contempt:1, thinking:3, embarrassed:2 },
}
const noNone = (w) => Object.fromEntries(Object.entries(w).filter(([k]) => k !== 'none'))

// Paletas ponderadas para colores naturales (modos 1 y 2)
const SKIN_W  = [{v:'#fde8d8',w:2},{v:'#f5c9a0',w:3},{v:'#e8b494',w:4},{v:'#d4956a',w:3},{v:'#c07843',w:3},{v:'#8b5e3c',w:2},{v:'#6b3f28',w:2},{v:'#3d2010',w:1},{v:'#c5d4e8',w:0.3},{v:'#d4b896',w:2}]
const HAIR_CW = [{v:'#1a1008',w:3},{v:'#2b1d17',w:4},{v:'#5c3a1e',w:3},{v:'#7a4a1e',w:3},{v:'#c49a6c',w:2},{v:'#f0d080',w:2},{v:'#d4506a',w:0.5},{v:'#6060c0',w:0.5},{v:'#e0e0e0',w:1},{v:'#808080',w:2},{v:'#40c0a0',w:0.3}]
const EYE_CW  = [{v:'#607d54',w:3},{v:'#3a7abf',w:3},{v:'#8b4513',w:3},{v:'#1e8080',w:2},{v:'#00b4d8',w:1},{v:'#7b5ea7',w:1},{v:'#c06040',w:1},{v:'#405080',w:2},{v:'#20a060',w:2}]
const LIP_CW  = [{v:'#c46269',w:3},{v:'#d4607a',w:2},{v:'#a04050',w:2},{v:'#8899aa',w:2},{v:'#7a2d2d',w:2},{v:'#c0906a',w:3},{v:'#e08080',w:2},{v:'#905060',w:2}]

// Paletas planas para modo Libre
const SKIN_TONES  = ['#fde8d8','#f5c9a0','#e8b494','#d4956a','#c07843','#8b5e3c','#6b3f28','#3d2010','#c5d4e8','#d4b896']
const HAIR_COLORS = ['#1a1008','#2b1d17','#5c3a1e','#7a4a1e','#c49a6c','#f0d080','#d4506a','#6060c0','#e0e0e0','#808080','#40c0a0']
const EYE_COLORS  = ['#607d54','#3a7abf','#8b4513','#00b4d8','#7b5ea7','#c06040','#1e8080','#20a060','#b06030']
const LIP_COLORS  = ['#c46269','#d4607a','#a04050','#8899aa','#7a2d2d','#c0906a','#e08080','#905060']

const VIEWS = {
  face: { pos: [0, -0.1,  6.6], fov: 34, target: [0, -0.45, 0] },
  bust: { pos: [0, -0.5,  8.5], fov: 36, target: [0, -1.1,  0] },
  full: { pos: [0, -3.0, 13.0], fov: 44, target: [0, -3.0,  0] },
}
const VIEW_ORDER = ['face', 'bust', 'full']
const VIEW_LABEL = { face: '◎ Cara', bust: '◉ Busto', full: '⬜ Completo' }

function CameraController({ viewMode, orbitRef, yOff = 0 }) {
  const { camera } = useThree()
  useEffect(() => {
    const v = VIEWS[viewMode] ?? VIEWS.face
    camera.position.set(v.pos[0], v.pos[1] + yOff, v.pos[2])
    camera.fov = v.fov
    camera.updateProjectionMatrix()
    if (orbitRef.current) {
      orbitRef.current.target.set(v.target[0], v.target[1] + yOff, v.target[2])
      orbitRef.current.update()
    }
  }, [viewMode, camera, orbitRef, yOff])
  return null
}

function Section({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="section">
      <button className="section-head" onClick={() => setOpen(v => !v)}>
        <span>{title}</span>
        <span className="section-arrow">{open ? '▾' : '▸'}</span>
      </button>
      {open && <div className="section-body">{children}</div>}
    </div>
  )
}

export default function App() {
  const [pose, setPose] = useState(NEUTRAL)
  const [emotionId, setEmotionId] = useState('neutral')
  const [intensity, setIntensity] = useState(1)
  const [speaking, setSpeaking] = useState(false)
  const [custom, setCustom] = useState(loadCustom)
  const [newName, setNewName] = useState('')
  const [json, setJson] = useState('')
  const [jsonError, setJsonError] = useState('')
  const [running, setRunning] = useState(null)
  const [shape, setShape] = useState('sphere')
  const [rounding, setRounding] = useState(0.35)
  const [skin, setSkin] = useState(SKIN_DEFAULT)
  const [hair, setHair] = useState('short')
  const [hairColor, setHairColor] = useState(HAIR_DEFAULT)
  const [nose, setNose] = useState('normal')
  const [ears, setEars] = useState('normal')
  const [brows, setBrows] = useState('natural')
  const [eyes, setEyes] = useState('normal')
  const [mouth, setMouth] = useState('normal')
  const [lipColor, setLipColor] = useState('#c46269')
  const [eyeColor, setEyeColor] = useState('#607d54')
  const [mustache, setMustache] = useState('none')
  const [beard, setBeard] = useState('none')
  const [facialHairColor, setFacialHairColor] = useState('#2b1d17')
  const [wAdj, setWAdj] = useState(() => getShapeW('sphere'))
  const [shoulderW, setShoulderW]         = useState(0.75)
  const [torsoLen, setTorsoLen]           = useState(0.85)
  const [bodyType, setBodyType]           = useState(0.40)
  const [neckLen, setNeckLen]             = useState(0.22)
  const [hipW, setHipW]                   = useState(0.65)
  const [upperArmLen,   setUpperArmLen]   = useState(0.90)
  const [forearmLen,    setForearmLen]    = useState(0.80)
  const [thighLen,      setThighLen]      = useState(1.50)
  const [shinLen,       setShinLen]       = useState(1.30)
  const [upperArmThick, setUpperArmThick] = useState(1.0)
  const [forearmThick,  setForearmThick]  = useState(1.0)
  const [thighThick,    setThighThick]    = useState(1.0)
  const [shinThick,     setShinThick]     = useState(1.0)
  // Body2: profundidades + rasgos de volumen
  const [shoulderD,  setShoulderD]  = useState(0.38)
  const [chestD,     setChestD]     = useState(0.42)
  const [waistW,     setWaistW]     = useState(0.44)
  const [waistD,     setWaistD]     = useState(0.26)
  const [hipD,       setHipD]       = useState(0.38)
  const [bustSize,   setBustSize]   = useState(0.0)
  const [bustSag,    setBustSag]    = useState(0.0)
  const [bustSep,    setBustSep]    = useState(0.5)
  const [bustHeight, setBustHeight] = useState(0.5)
  const [pectSize,   setPectSize]   = useState(0.0)
  const [glutSize,   setGlutSize]   = useState(0.0)
  const [glutRound,  setGlutRound]  = useState(0.5)
  const [glutSep,    setGlutSep]    = useState(0.5)
  const [glutHeight, setGlutHeight] = useState(0.5)
  const [bellySize,  setBellySize]  = useState(0.0)
  const [bellyLow,   setBellyLow]   = useState(0.0)
  const [walking,    setWalking]    = useState(false)
  const [walkSpeed,  setWalkSpeed]  = useState(1.0)
  const [waving,     setWaving]     = useState(false)
  const [waveMode,       setWaveMode]       = useState('continuo')
  const [waveCycles,     setWaveCycles]     = useState(3)
  const [wavingLeft,     setWavingLeft]     = useState(false)
  const [waveLeftMode,   setWaveLeftMode]   = useState('continuo')
  const [waveLeftCycles, setWaveLeftCycles] = useState(3)
  const [poseArmRaiseR, setPoseArmRaiseR] = useState(0)
  const [poseArmRaiseL, setPoseArmRaiseL] = useState(0)
  const [poseArmFwdR,   setPoseArmFwdR]   = useState(0)
  const [poseArmFwdL,   setPoseArmFwdL]   = useState(0)
  const [poseElbowR,    setPoseElbowR]    = useState(0)
  const [poseElbowL,    setPoseElbowL]    = useState(0)
  const [poseLegFwdR,   setPoseLegFwdR]   = useState(0)
  const [poseLegFwdL,   setPoseLegFwdL]   = useState(0)
  const [poseLegAbdR,   setPoseLegAbdR]   = useState(0)
  const [poseLegAbdL,   setPoseLegAbdL]   = useState(0)
  const [poseKneeR,     setPoseKneeR]     = useState(0)
  const [poseKneeL,     setPoseKneeL]     = useState(0)
  const [poseBodyYaw,   setPoseBodyYaw]   = useState(0)
  const [kataStep,      setKataStep]      = useState(0)
  const [kataRunning,   setKataRunning]   = useState(false)
  const [kataHold,      setKataHold]      = useState(2.0)
  const [salsaActive,   setSalsaActive]   = useState(null)   // null | moveId
  const [salsaBPM,      setSalsaBPM]      = useState(170)
  const [salsaBeat,     setSalsaBeat]     = useState(1)
  // posición del avatar en el escenario (docs/COORDENADAS.md): X, Y sobre el suelo y giro; Z la calcula el anclaje
  const [avatarX,   setAvatarX]   = useState(0)
  const [avatarY,   setAvatarY]   = useState(0)
  const [avatarYaw, setAvatarYaw] = useState(0)
  const [headZ,     setHeadZ]     = useState(0)
  // biblioteca de posturas guardadas: id → { label, pose:{arR..kL, yaw}, pos?:{x,y,yaw} }
  const [postures,    setPostures]    = useState(loadPostures)
  const [postureName, setPostureName] = useState('')
  const [withPos,     setWithPos]     = useState(false)
  const [postureMsg,  setPostureMsg]  = useState('')
  const [viewMode, setViewMode]           = useState('full')
  const orbitRef = useRef()
  const [leftTab, setLeftTab] = useState('rostro')
  const [scenario, setScenario] = useState('dark')
  const [bgColor, setBgColor] = useState('#3a5a8c')
  const [background, setBackground] = useState(() => defaultBackground())
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [rightTab, setRightTab] = useState('emociones')
  const [avatarName, setAvatarName] = useState('')
  const [loadError,  setLoadError]  = useState('')
  const timers       = useRef([])
  const kataTimerRef  = useRef(null)
  const kataStepRef   = useRef(0)
  const salsaTimerRef = useRef(null)
  const salsaSubRef   = useRef(0)

  useEffect(() => () => {
    clearInterval(kataTimerRef.current)
    clearInterval(salsaTimerRef.current)
  }, [])

  const library = useMemo(() => ({ ...EMOTIONS, ...custom }), [custom])

  const stopReaction = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setRunning(null)
  }, [])
  useEffect(() => stopReaction, [stopReaction])

  const applyEmotion = useCallback(
    (id, k = intensity) => {
      const e = library[id]
      if (!e) return
      setEmotionId(id)
      setPose(emotionPose(e, k))
    },
    [library, intensity],
  )

  const onPickEmotion = (id) => { stopReaction(); applyEmotion(id) }

  const onIntensity = (k) => { setIntensity(k); if (emotionId) applyEmotion(emotionId, k) }

  const onSlider = (key, v) => {
    stopReaction()
    setEmotionId(null)
    setPose((p) => ({ ...p, [key]: clampParam(key, v) }))
  }

  const runReaction = (reaction) => {
    stopReaction()
    setRunning(reaction.id)
    let t = 0
    reaction.steps.forEach((step, i) => {
      timers.current.push(setTimeout(() => {
        const e = library[step.emotion]
        if (e) { setEmotionId(step.emotion); setPose(emotionPose(e, step.intensity ?? 1)) }
        setSpeaking(!!step.speak)
      }, t))
      t += step.hold
      if (i === reaction.steps.length - 1) {
        timers.current.push(setTimeout(() => {
          setSpeaking(false); setRunning(null); setEmotionId('neutral'); setPose(NEUTRAL)
        }, t))
      }
    })
  }

  const saveCurrent = () => {
    const name = newName.trim()
    if (!name) return
    const id = 'custom-' + name.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')
    const next = { ...custom, [id]: { label: name, pose: round(pose) } }
    setCustom(next); saveCustom(next); setNewName(''); setEmotionId(id)
  }

  const deleteCustom = (id) => {
    const next = { ...custom }
    delete next[id]
    setCustom(next); saveCustom(next)
    if (emotionId === id) setEmotionId(null)
  }

  const showJson = () => { setJsonError(''); setJson(JSON.stringify(round(pose), null, 2)) }

  const applyJson = () => {
    try {
      const parsed = JSON.parse(json)
      const next = { ...NEUTRAL }
      for (const [k, v] of Object.entries(parsed)) {
        if (k in NEUTRAL && typeof v === 'number') next[k] = clampParam(k, v)
      }
      stopReaction(); setEmotionId(null); setPose(next); setJsonError('')
    } catch { setJsonError('JSON no válido') }
  }

  const resetToBase = useCallback(() => {
    stopReaction()
    setShape(BASE.shape)
    setRounding(BASE.rounding)
    setWAdj(getShapeW(BASE.shape))
    setSkin(BASE.skin)
    setHair(BASE.hair)
    setHairColor(BASE.hairColor)
    setEyes(BASE.eyes)
    setEyeColor(BASE.eyeColor)
    setBrows(BASE.brows)
    setMouth(BASE.mouth)
    setLipColor(BASE.lipColor)
    setNose(BASE.nose)
    setEars(BASE.ears)
    setMustache(BASE.mustache)
    setBeard(BASE.beard)
    setFacialHairColor(BASE.facialHairColor)
    setScenario('dark')
    setAvatarX(0); setAvatarY(0); setAvatarYaw(0)
    setShoulderW(BASE.shoulderW)
    setTorsoLen(BASE.torsoLen)
    setBodyType(BASE.bodyType)
    setNeckLen(BASE.neckLen)
    setHipW(BASE.hipW)
    setEmotionId('neutral')
    setPose(NEUTRAL)
    setIntensity(1)
    setSpeaking(false)
  }, [stopReaction])

  const randomizeAvatar = useCallback((mode = 3) => {
    stopReaction()
    if (mode === 1 || mode === 2) {
      // ── Modos Típico (1) y Variado (2): distribución normal + picks ponderados ──
      const pw = mode === 1 ? (w) => wPick(noNone(w)) : (w) => wPick(w)
      const shapeId = wPick(W.shape)
      const sh      = SHAPES[shapeId]
      const baseW   = getShapeW(shapeId)
      setShape(shapeId)
      setRounding(gauss(sh.defaultRounding ?? 0.35, 0.15, 0, 1))
      setWAdj([
        gauss(baseW[0], 0.12, 0.08, 1.4),
        gauss(baseW[1], 0.12, 0.08, 1.4),
        gauss(baseW[2], 0.12, 0.08, 1.4),
        gauss(baseW[3], 0.12, 0.08, 1.4),
        baseW[4],
      ])
      setSkin(wPickArr(SKIN_W))
      const hairId = pw(W.hair)
      setHair(hairId)
      if (hairId !== 'none') setHairColor(wPickArr(HAIR_CW))
      setEyes(pw(W.eyes))
      setEyeColor(wPickArr(EYE_CW))
      setBrows(pw(W.brows))
      const mouthId = pw(W.mouth)
      setMouth(mouthId)
      if (mouthId !== 'none') setLipColor(wPickArr(LIP_CW))
      setNose(pw(W.nose))
      setEars(pw(W.ears))
      const emoId = wPick(W.emo)
      const emo   = library[emoId] ?? EMOTIONS[emoId]
      if (emo) { setEmotionId(emoId); setPose(emotionPose(emo, gauss(1.0, 0.2, 0.3, 1.4))) }
    } else {
      // ── Modo Libre (3): completamente aleatorio ──
      const shapeId = pick(Object.keys(SHAPES))
      const baseW   = getShapeW(shapeId)
      setShape(shapeId)
      setRounding(Math.random())
      setWAdj([rndW(), rndW(), rndW(), rndW(), baseW[4]])
      setSkin(pick(SKIN_TONES))
      const hairId = pick(Object.keys(HAIRS))
      setHair(hairId)
      if (hairId !== 'none') setHairColor(pick(HAIR_COLORS))
      setEyes(pick(Object.keys(EYES)))
      setEyeColor(pick(EYE_COLORS))
      setBrows(pick(Object.keys(BROWS)))
      const mouthId = pick(Object.keys(MOUTHS))
      setMouth(mouthId)
      if (mouthId !== 'none') setLipColor(pick(LIP_COLORS))
      setNose(pick(Object.keys(NOSES)))
      setEars(pick(Object.keys(EARS)))
      const emoId = pick(Object.keys(EMOTIONS))
      setEmotionId(emoId)
      setPose(emotionPose(EMOTIONS[emoId], rnd(0.6, 1.2)))
    }
  }, [stopReaction, library])

  // ── Guardar / Cargar avatar ─────────────────────────────────────────────────
  const downloadAvatar = () => {
    const data = {
      v: 1, name: avatarName || 'avatar',
      shape, rounding, wAdj,
      skin, hair, hairColor,
      eyes, eyeColor, brows,
      mouth, lipColor, nose, ears,
      mustache, beard, facialHairColor,
      shoulderW, torsoLen, bodyType, neckLen, hipW,
      shoulderD, chestD, waistW, waistD, hipD,
      bustSize, bustSag, bustSep, bustHeight,
      pectSize,
      glutSize, glutRound, glutSep, glutHeight,
      bellySize, bellyLow,
      upperArmLen, forearmLen, thighLen, shinLen,
      upperArmThick, forearmThick, thighThick, shinThick,
      pose: round(pose), emotionId, intensity,
      poseArmRaiseR, poseArmRaiseL, poseArmFwdR, poseArmFwdL,
      poseElbowR, poseElbowL, poseLegFwdR, poseLegFwdL,
      poseLegAbdR, poseLegAbdL, poseKneeR, poseKneeL,
      poseBodyYaw,
      avatarX, avatarY, avatarYaw,
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url
    a.download = (avatarName || 'avatar').replace(/[^a-z0-9áéíóúñ._-]/gi, '_') + '.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const loadFromJson = useCallback((obj) => {
    if (!obj || obj.v !== 1) { setLoadError('Formato no reconocido'); return }
    setLoadError('')
    if (typeof obj.name === 'string') setAvatarName(obj.name)
    if (typeof obj.shape === 'string' && obj.shape in SHAPES) {
      setShape(obj.shape)
      setRounding(typeof obj.rounding === 'number' ? obj.rounding : SHAPES[obj.shape].defaultRounding ?? 0.35)
      setWAdj(Array.isArray(obj.wAdj) && obj.wAdj.length === 5 ? obj.wAdj : getShapeW(obj.shape))
    }
    const str = (k, set) => { if (typeof obj[k] === 'string') set(obj[k]) }
    const num = (k, set) => { if (typeof obj[k] === 'number') set(obj[k]) }
    str('skin', setSkin); str('hair', setHair); str('hairColor', setHairColor)
    str('eyes', setEyes); str('eyeColor', setEyeColor); str('brows', setBrows)
    str('mouth', setMouth); str('lipColor', setLipColor)
    str('nose', setNose); str('ears', setEars)
    str('mustache', setMustache); str('beard', setBeard)
    str('facialHairColor', setFacialHairColor)
    num('shoulderW', setShoulderW); num('torsoLen', setTorsoLen)
    num('bodyType', setBodyType); num('neckLen', setNeckLen); num('hipW', setHipW)
    num('shoulderD', setShoulderD); num('chestD', setChestD)
    num('waistW', setWaistW); num('waistD', setWaistD); num('hipD', setHipD)
    num('bustSize', setBustSize); num('bustSag', setBustSag)
    num('bustSep', setBustSep); num('bustHeight', setBustHeight)
    num('pectSize', setPectSize)
    num('glutSize', setGlutSize); num('glutRound', setGlutRound)
    num('glutSep', setGlutSep); num('glutHeight', setGlutHeight)
    num('bellySize', setBellySize); num('bellyLow', setBellyLow)
    num('upperArmLen', setUpperArmLen); num('forearmLen', setForearmLen)
    num('thighLen', setThighLen); num('shinLen', setShinLen)
    num('upperArmThick', setUpperArmThick); num('forearmThick', setForearmThick)
    num('thighThick', setThighThick); num('shinThick', setShinThick)
    num('intensity', setIntensity)
    num('poseArmRaiseR', setPoseArmRaiseR); num('poseArmRaiseL', setPoseArmRaiseL)
    num('poseArmFwdR',   setPoseArmFwdR);   num('poseArmFwdL',   setPoseArmFwdL)
    num('poseElbowR',    setPoseElbowR);    num('poseElbowL',    setPoseElbowL)
    num('poseLegFwdR',   setPoseLegFwdR);   num('poseLegFwdL',   setPoseLegFwdL)
    num('poseLegAbdR',   setPoseLegAbdR);   num('poseLegAbdL',   setPoseLegAbdL)
    num('poseKneeR',     setPoseKneeR);     num('poseKneeL',     setPoseKneeL)
    num('poseBodyYaw',   setPoseBodyYaw)
    num('avatarX', setAvatarX); num('avatarY', setAvatarY); num('avatarYaw', setAvatarYaw)
    if (obj.pose && typeof obj.pose === 'object') {
      const next = { ...NEUTRAL }
      for (const [k, v] of Object.entries(obj.pose)) {
        if (k in NEUTRAL && typeof v === 'number') next[k] = clampParam(k, v)
      }
      stopReaction(); setPose(next)
    }
    if (typeof obj.emotionId === 'string') setEmotionId(obj.emotionId)
  }, [stopReaction])

  const onLoadFile = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try { loadFromJson(JSON.parse(ev.target.result)) }
      catch { setLoadError('No se pudo leer el archivo') }
    }
    reader.readAsText(f)
    e.target.value = ''
  }

  const applyPose = ({ arR=0,arL=0,afR=0,afL=0,eR=0,eL=0,lfR=0,lfL=0,abdR=0,abdL=0,kR=0,kL=0 }={}) => {
    setPoseArmRaiseR(arR); setPoseArmRaiseL(arL)
    setPoseArmFwdR(afR);   setPoseArmFwdL(afL)
    setPoseElbowR(eR);     setPoseElbowL(eL)
    setPoseLegFwdR(lfR);   setPoseLegFwdL(lfL)
    setPoseLegAbdR(abdR);  setPoseLegAbdL(abdL)
    setPoseKneeR(kR);      setPoseKneeL(kL)
  }

  const kataStop = () => {
    clearInterval(kataTimerRef.current)
    kataTimerRef.current = null
    setKataRunning(false)
  }

  const kataGoTo = (n) => {
    const s = ANANKU[n]; if (!s) return
    kataStepRef.current = n
    setKataStep(n)
    setPoseBodyYaw(s.yaw)
    applyPose(s.p)
  }

  const kataPlay = () => {
    if (kataTimerRef.current) return
    // detener salsa si está activo
    clearInterval(salsaTimerRef.current)
    salsaTimerRef.current = null
    setSalsaActive(null)
    setKataRunning(true)
    kataTimerRef.current = setInterval(() => {
      const next = (kataStepRef.current + 1) % ANANKU.length
      kataStepRef.current = next
      setKataStep(next)
      const s = ANANKU[next]
      setPoseBodyYaw(s.yaw)
      applyPose(s.p)
    }, kataHold * 1000)
  }

  const salsaStop = () => {
    clearInterval(salsaTimerRef.current)
    salsaTimerRef.current = null
    setSalsaActive(null)
  }

  const salsaToggle = (moveId) => {
    if (salsaActive === moveId) { salsaStop(); return }
    // detener kata si está activo
    clearInterval(kataTimerRef.current)
    kataTimerRef.current = null
    setKataRunning(false)
    // limpiar timer previo de salsa
    clearInterval(salsaTimerRef.current)
    salsaTimerRef.current = null

    const move = SALSA_MOVES.find((m) => m.id === moveId)
    if (!move) return
    setSalsaActive(moveId)
    salsaSubRef.current = 0
    // aplicar primer paso inmediatamente
    const s0 = move.steps[0]
    setSalsaBeat(s0.b)
    setPoseBodyYaw(s0.yaw)
    applyPose(s0.p)
    // programar siguientes pasos
    salsaTimerRef.current = setInterval(() => {
      const sub = (salsaSubRef.current + 1) % move.steps.length
      salsaSubRef.current = sub
      const s = move.steps[sub]
      setSalsaBeat(s.b)
      setPoseBodyYaw(s.yaw)
      applyPose(s.p)
    }, Math.round(60000 / salsaBPM))
  }

  // ── Posturas guardadas ──────────────────────────────────────────────────────
  // Una postura son los ángulos del cuerpo + el giro del cuerpo; la posición en el escenario
  // (X, Y, giro) es opcional porque pertenece al escenario, no al cuerpo. La altura Z no se guarda:
  // la calcula el contacto con el suelo.
  const currentPose = () => ({
    arR: poseArmRaiseR, arL: poseArmRaiseL, afR: poseArmFwdR, afL: poseArmFwdL,
    eR: poseElbowR, eL: poseElbowL, lfR: poseLegFwdR, lfL: poseLegFwdL,
    abdR: poseLegAbdR, abdL: poseLegAbdL, kR: poseKneeR, kL: poseKneeL,
    yaw: poseBodyYaw,
  })

  const saveCurrentPosture = () => {
    const name = postureName.trim()
    if (!name) return
    const id = 'p-' + name.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')
    const entry = { label: name, pose: currentPose() }
    if (withPos) entry.pos = { x: avatarX, y: avatarY, yaw: avatarYaw }
    const next = { ...postures, [id]: entry }
    setPostures(next); savePostures(next); setPostureName(''); setPostureMsg('')
  }

  const applyPosture = (entry) => {
    kataStop(); salsaStop()
    const { yaw = 0, ...p } = entry.pose
    applyPose(p)
    setPoseBodyYaw(yaw)
    if (entry.pos) { setAvatarX(entry.pos.x); setAvatarY(entry.pos.y); setAvatarYaw(entry.pos.yaw) }
  }

  const deletePosture = (id) => {
    const next = { ...postures }
    delete next[id]
    setPostures(next); savePostures(next)
  }

  const exportPostures = () => {
    const blob = new Blob([JSON.stringify({ v: 1, postures }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url; a.download = 'posturas.json'; a.click()
    URL.revokeObjectURL(url)
  }

  const importPostures = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      try {
        const obj = JSON.parse(ev.target.result)
        if (!obj || obj.v !== 1 || typeof obj.postures !== 'object') throw new Error('formato')
        const next = { ...postures }
        let n = 0
        for (const [id, e2] of Object.entries(obj.postures)) {
          if (e2 && typeof e2.label === 'string' && e2.pose && typeof e2.pose === 'object') { next[id] = e2; n++ }
        }
        setPostures(next); savePostures(next); setPostureMsg(`${n} postura(s) importada(s)`)
      } catch { setPostureMsg('Archivo de posturas no válido') }
    }
    reader.readAsText(f)
    e.target.value = ''
  }

  const grounded = SCENARIOS[scenario]?.type === 'floor'
  const orbitTarget = useMemo(() => {
    const t = VIEWS[viewMode].target
    return [t[0], t[1] + (grounded ? REST_HEAD_HEIGHT : 0), t[2]]
  }, [viewMode, grounded])

  const groups = useMemo(() => {
    const g = {}
    PARAM_DEFS.forEach((d) => (g[d.group] ||= []).push(d))
    return Object.entries(g)
  }, [])

  return (
    <div className="app">

      {/* ── Barra izquierda: definición del avatar ── */}
      <aside className={`sidebar sidebar-left${leftOpen ? '' : ' sidebar-closed'}`}>
        <div className="sidebar-head">
          {leftOpen && (
            <div className="tabs" role="tablist">
              {[['rostro', 'Rostro'], ['body2', 'Cuerpo'], ['scene', 'Escena']].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={leftTab === id}
                  className={'tab' + (leftTab === id ? ' on' : '')} onClick={() => setLeftTab(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <button className="toggle-btn" onClick={() => setLeftOpen(v => !v)} title={leftOpen ? 'Colapsar' : 'Expandir'}>
            {leftOpen ? '◀' : '▶'}
          </button>
        </div>
        <div className="sidebar-body">
          <Section title="Archivo" defaultOpen={false}>
            <input type="text" value={avatarName} placeholder="nombre del avatar"
              onChange={(e) => setAvatarName(e.target.value)} />
            <div className="save">
              <button className="chip on" onClick={downloadAvatar}>↓ Guardar</button>
              <label className="chip" style={{ cursor: 'pointer' }}>
                ↑ Cargar
                <input type="file" accept=".json" style={{ display: 'none' }} onChange={onLoadFile} />
              </label>
            </div>
            {loadError && <span className="err">{loadError}</span>}
          </Section>
         {leftTab === 'scene' ? (<>
          <Section title="Fondo">
            <div className="chips">
              {Object.entries(SCENARIOS).map(([id, sc]) => (
                <button key={id} className={'chip' + (scenario === id ? ' on' : '')} onClick={() => setScenario(id)}>
                  {sc.label}
                </button>
              ))}
            </div>
            {scenario === 'custom' && (
              <label className="row">
                <span>Fondo</span>
                <input type="color" value={bgColor} onChange={(e) => setBgColor(e.target.value)} />
                <output>{bgColor}</output>
              </label>
            )}
            {scenario === 'param' && (
              <>
                <div className="fine-title">Tipo de fondo</div>
                <div className="chips">
                  {Object.entries(BG_TYPES).map(([id, t]) => (
                    <button key={id} className={'chip' + (background.type === id ? ' on' : '')}
                      onClick={() => setBackground({ v: 1, type: id, params: defaultParams(id) })}>
                      {t.label}
                    </button>
                  ))}
                </div>
                <BackgroundPanel type={background.type} params={background.params}
                  onChange={(params) => setBackground((b) => ({ ...b, params }))} />
              </>
            )}
          </Section>
         </>) : leftTab === 'body2' ? (<>
          <Section title="Torso">
            {[
              ['Hombros ancho', shoulderW,  setShoulderW,  0.45, 1.10, 0.01],
              ['Hombros prof.',  shoulderD,  setShoulderD,  0.15, 0.60, 0.01],
              ['Pecho prof.',    chestD,     setChestD,     0.20, 0.65, 0.01],
              ['Cintura ancho', waistW,     setWaistW,     0.30, 0.80, 0.01],
              ['Cintura prof.',  waistD,     setWaistD,     0.12, 0.50, 0.01],
              ['Caderas ancho', hipW,       setHipW,       0.40, 0.90, 0.01],
              ['Caderas prof.',  hipD,       setHipD,       0.15, 0.60, 0.01],
              ['Largo torso',   torsoLen,   setTorsoLen,   0.50, 1.30, 0.01],
              ['Cuello',        neckLen,    setNeckLen,    0.10, 0.35, 0.01],
              ['Vol. extremid.', bodyType,   setBodyType,   0.00, 1.00, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Volumen" defaultOpen={false}>
            <div className="fine-title">Busto (fem.)</div>
            {[
              ['Tamaño',     bustSize,   setBustSize,   0, 1, 0.01],
              ['Caída',      bustSag,    setBustSag,    0, 1, 0.01],
              ['Separación', bustSep,    setBustSep,    0, 1, 0.01],
              ['Posición',   bustHeight, setBustHeight, 0, 1, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
            <div className="fine-title">Pectoral (masc.)</div>
            {[
              ['Tamaño', pectSize, setPectSize, 0, 1, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
            <div className="fine-title">Glúteos</div>
            {[
              ['Tamaño',     glutSize,   setGlutSize,   0, 1, 0.01],
              ['Forma',      glutRound,  setGlutRound,  0, 1, 0.01],
              ['Separación', glutSep,    setGlutSep,    0, 1, 0.01],
              ['Posición',   glutHeight, setGlutHeight, 0, 1, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
            <div className="fine-title">Abdomen</div>
            {[
              ['Tamaño',   bellySize, setBellySize, 0, 1, 0.01],
              ['Posición', bellyLow,  setBellyLow,  0, 1, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Brazos" defaultOpen={false}>
            <div className="fine-title">Brazo superior</div>
            {[
              ['Largo',  upperArmLen,   setUpperArmLen,   0.40, 1.40, 0.01],
              ['Grosor', upperArmThick, setUpperArmThick, 0.40, 2.00, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
            <div className="fine-title">Antebrazo</div>
            {[
              ['Largo',  forearmLen,   setForearmLen,   0.30, 1.20, 0.01],
              ['Grosor', forearmThick, setForearmThick, 0.40, 2.00, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Piernas" defaultOpen={false}>
            <div className="fine-title">Muslo</div>
            {[
              ['Largo',  thighLen,   setThighLen,   0.80, 2.50, 0.01],
              ['Grosor', thighThick, setThighThick, 0.40, 2.00, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
            <div className="fine-title">Tibia</div>
            {[
              ['Largo',  shinLen,   setShinLen,   0.60, 2.00, 0.01],
              ['Grosor', shinThick, setShinThick, 0.40, 2.00, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
         </>) : (<>
          <Section title="Cabeza">
            <div className="chips">
              {Object.entries(SHAPES).map(([id, sh]) => (
                <button key={id} className={'chip' + (shape === id ? ' on' : '')}
                  onClick={() => { setShape(id); setRounding(sh.defaultRounding ?? 0.35); setWAdj(getShapeW(id)) }}>
                  {sh.label}
                </button>
              ))}
            </div>
            <label className={'row' + (shape === 'sphere' ? ' off' : '')}>
              <span>Redondeo</span>
              <input type="range" min="0" max="1" step="0.01" value={rounding}
                disabled={shape === 'sphere'} onChange={(e) => setRounding(+e.target.value)} />
              <output>{Math.round(rounding * 100)}%</output>
            </label>
            <label className="row">
              <span>Piel</span>
              <input type="color" value={skin} onChange={(e) => setSkin(e.target.value)} />
              <output>{skin}</output>
            </label>
            <div className="fine-title">Ajuste fino</div>
            {[['Barbilla', 0], ['Mandíbula', 1], ['Pómulos', 2], ['Frente', 3]].map(([label, idx]) => (
              <label key={idx} className="row">
                <span>{label}</span>
                <input type="range" min="0.08" max="1.4" step="0.01" value={wAdj[idx]}
                  onChange={(e) => setWAdj((prev) => { const next = [...prev]; next[idx] = +e.target.value; return next })} />
                <output>{wAdj[idx].toFixed(2)}</output>
              </label>
            ))}
          </Section>

          <Section title="Pelo">
            <div className="chips">
              {Object.entries(HAIRS).map(([id, h]) => (
                <button key={id} className={'chip' + (hair === id ? ' on' : '')} onClick={() => setHair(id)}>
                  {h.label}
                </button>
              ))}
            </div>
            <label className={'row' + (hair === 'none' ? ' off' : '')}>
              <span>Color</span>
              <input type="color" value={hairColor} disabled={hair === 'none'}
                onChange={(e) => setHairColor(e.target.value)} />
              <output>{hairColor}</output>
            </label>
          </Section>

          <Section title="Ojos">
            <div className="chips">
              {Object.entries(EYES).map(([id, n]) => (
                <button key={id} className={'chip' + (eyes === id ? ' on' : '')} onClick={() => setEyes(id)}>
                  {n.label}
                </button>
              ))}
            </div>
            <label className={'row' + (EYES[eyes].bead ? ' off' : '')}>
              <span>Iris</span>
              <input type="color" value={eyeColor} disabled={!!EYES[eyes].bead}
                onChange={(e) => setEyeColor(e.target.value)} />
              <output>{eyeColor}</output>
            </label>
          </Section>

          <Section title="Cejas">
            <div className="chips">
              {Object.entries(BROWS).map(([id, n]) => (
                <button key={id} className={'chip' + (brows === id ? ' on' : '')} onClick={() => setBrows(id)}>
                  {n.label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Boca">
            <div className="chips">
              {Object.entries(MOUTHS).map(([id, n]) => (
                <button key={id} className={'chip' + (mouth === id ? ' on' : '')} onClick={() => setMouth(id)}>
                  {n.label}
                </button>
              ))}
            </div>
            <label className={'row' + (mouth === 'none' ? ' off' : '')}>
              <span>Labios</span>
              <input type="color" value={lipColor} disabled={mouth === 'none'}
                onChange={(e) => setLipColor(e.target.value)} />
              <output>{lipColor}</output>
            </label>
          </Section>

          <Section title="Nariz">
            <div className="chips">
              {Object.entries(NOSES).map(([id, n]) => (
                <button key={id} className={'chip' + (nose === id ? ' on' : '')} onClick={() => setNose(id)}>
                  {n.label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Orejas">
            <div className="chips">
              {Object.entries(EARS).map(([id, n]) => (
                <button key={id} className={'chip' + (ears === id ? ' on' : '')} onClick={() => setEars(id)}>
                  {n.label}
                </button>
              ))}
            </div>
          </Section>

          <Section title="Barba / Bigote" defaultOpen={false}>
            <div className="fine-title">Bigote</div>
            <div className="chips">
              {Object.entries(MUSTACHES).map(([id, n]) => (
                <button key={id} className={'chip' + (mustache === id ? ' on' : '')} onClick={() => setMustache(id)}>
                  {n.label}
                </button>
              ))}
            </div>
            <div className="fine-title">Barba</div>
            <div className="chips">
              {Object.entries(BEARDS).map(([id, n]) => (
                <button key={id} className={'chip' + (beard === id ? ' on' : '')} onClick={() => setBeard(id)}>
                  {n.label}
                </button>
              ))}
            </div>
            <label className={'row' + (mustache === 'none' && beard === 'none' ? ' off' : '')}>
              <span>Color</span>
              <input type="color" value={facialHairColor}
                disabled={mustache === 'none' && beard === 'none'}
                onChange={(e) => setFacialHairColor(e.target.value)} />
              <output>{facialHairColor}</output>
            </label>
          </Section>
         </>)}
        </div>
      </aside>

      {/* ── Canvas central ── */}
      <div className="stage" style={stageStyle(scenario, { color: bgColor })}>
        <Canvas
          camera={{ position: [0, -0.1, 6.6], fov: 34 }}
          dpr={[1, 2]}
          shadows
          gl={{ antialias: true, preserveDrawingBuffer: true }}
        >
          <SceneBackground scenario={scenario} background={background} />
          <CameraController viewMode={viewMode} orbitRef={orbitRef} yOff={grounded ? REST_HEAD_HEIGHT : 0} />
          <Face pose={pose} speaking={speaking} shape={shape} rounding={rounding} skin={skin}
            hair={hair} hairColor={hairColor} nose={nose} ears={ears} brows={brows}
            eyes={eyes} eyeColor={eyeColor} mouth={mouth} lipColor={lipColor}
            widthProfile={wAdj}
            shoulderW={shoulderW} torsoLen={torsoLen} bodyType={bodyType}
            neckLen={neckLen} hipW={hipW}
            upperArmLen={upperArmLen} forearmLen={forearmLen}
            thighLen={thighLen} shinLen={shinLen}
            upperArmThick={upperArmThick} forearmThick={forearmThick}
            thighThick={thighThick} shinThick={shinThick}
            shoulderD={shoulderD} chestD={chestD}
            waistW={waistW} waistD={waistD} hipD={hipD}
            bustSize={bustSize} bustSag={bustSag} bustSep={bustSep} bustHeight={bustHeight}
            pectSize={pectSize}
            glutSize={glutSize} glutRound={glutRound} glutSep={glutSep} glutHeight={glutHeight}
            bellySize={bellySize} bellyLow={bellyLow}
            walking={walking} walkSpeed={walkSpeed}
            waving={waving} waveMode={waveMode} waveCycles={waveCycles}
            onWaveDone={() => setWaving(false)}
            wavingLeft={wavingLeft} waveLeftMode={waveLeftMode} waveLeftCycles={waveLeftCycles}
            onWaveLeftDone={() => setWavingLeft(false)}
            poseArmRaiseR={poseArmRaiseR} poseArmRaiseL={poseArmRaiseL}
            poseArmFwdR={poseArmFwdR}     poseArmFwdL={poseArmFwdL}
            poseElbowR={poseElbowR}       poseElbowL={poseElbowL}
            poseLegFwdR={poseLegFwdR}     poseLegFwdL={poseLegFwdL}
            poseLegAbdR={poseLegAbdR}     poseLegAbdL={poseLegAbdL}
            poseKneeR={poseKneeR}         poseKneeL={poseKneeL}
            poseBodyYaw={poseBodyYaw}
            grounded={grounded}
            avatarX={avatarX} avatarY={avatarY} avatarYaw={avatarYaw} onHeadZ={setHeadZ}
            mustache={mustache} beard={beard} facialHairColor={facialHairColor} />
          <GizmoHelper alignment="top-right" margin={[70, 70]}>
            <AxesGizmo />
          </GizmoHelper>
          <OrbitControls ref={orbitRef} makeDefault enablePan={false}
            target={orbitTarget}
            minDistance={3.6} maxDistance={14}
            minPolarAngle={Math.PI * 0.25} maxPolarAngle={Math.PI * 0.75} />
        </Canvas>
        <div className="badge">
          {emotionId ? library[emotionId]?.label : 'Pose manual'}
          {running && <span className="dot" />}
        </div>
        <div className="stage-btns">
          <button className="base-btn" onClick={resetToBase} title="Restaurar avatar por defecto">↺ Base</button>
          <button className="base-btn"
            onClick={() => setViewMode(v => VIEW_ORDER[(VIEW_ORDER.indexOf(v) + 1) % VIEW_ORDER.length])}
            title="Cambiar vista">
            {VIEW_LABEL[viewMode]}
          </button>
          <div className="random-group">
            <button className="random-btn" onClick={() => randomizeAvatar(1)} title="Distribución normal, sin elementos faltantes">Típico</button>
            <button className="random-btn" onClick={() => randomizeAvatar(2)} title="Distribución normal, pueden faltar elementos">Variado</button>
            <button className="random-btn" onClick={() => randomizeAvatar(3)} title="Completamente aleatorio">Libre</button>
          </div>
        </div>
      </div>

      {/* ── Barra derecha: emociones / movimientos ── */}
      <aside className={`sidebar sidebar-right${rightOpen ? '' : ' sidebar-closed'}`}>
        <div className="sidebar-head">
          <button className="toggle-btn" onClick={() => setRightOpen(v => !v)} title={rightOpen ? 'Colapsar' : 'Expandir'}>
            {rightOpen ? '▶' : '◀'}
          </button>
          {rightOpen && (
            <div className="tabs" role="tablist">
              {[['emociones', 'Emociones'], ['movimientos', 'Movimientos'], ['posturas', 'Posturas'], ['posicion', 'Posición']].map(([id, label]) => (
                <button key={id} role="tab" aria-selected={rightTab === id}
                  className={'tab' + (rightTab === id ? ' on' : '')} onClick={() => setRightTab(id)}>
                  {label}
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="sidebar-body">
         {rightTab === 'posicion' ? (<>
          <Section key="pos-escenario" title="Posición en el escenario" defaultOpen={true}>
            <div className="fine-title">Ejes: X derecha · Y hacia dentro · Z arriba</div>
            {[
              ['X', avatarX, setAvatarX, -8, 8, 0.05, ''],
              ['Y', avatarY, setAvatarY, -8, 8, 0.05, ''],
              ['Giro', avatarYaw, setAvatarYaw, -180, 180, 1, '°'],
            ].map(([label, val, set, min, max, step, unit]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{step < 1 ? val.toFixed(2) : val}{unit}</output>
              </label>
            ))}
            <div className="chips" style={{ marginTop: 4 }}>
              <button className="chip" onClick={() => { setAvatarX(0); setAvatarY(0); setAvatarYaw(0) }}>Centrar</button>
            </div>
          </Section>
          <Section key="pos-coord" title="Coordenadas" defaultOpen={true}>
            <div className="fine-title">Escenario (suelo en Z = 0)</div>
            <label className="row"><span>X</span><output>{avatarX.toFixed(2)}</output></label>
            <label className="row"><span>Y</span><output>{avatarY.toFixed(2)}</output></label>
            <label className="row">
              <span>Z cabeza</span>
              <output>{grounded ? headZ.toFixed(2) : '—'}</output>
            </label>
            {!grounded && <div className="fine-title">La altura Z solo se calcula con el escenario «Suelo».</div>}
            <div className="fine-title">Avatar (origen = centro de la cabeza)</div>
            <label className="row">
              <span>Suelo</span>
              <output>{grounded ? (-headZ).toFixed(2) : '—'}</output>
            </label>
          </Section>
         </>) : rightTab === 'posturas' ? (<>
          <Section key="mis-posturas" title="Mis posturas" defaultOpen={true}>
            <div className="save">
              <input type="text" value={postureName} placeholder="Guardar postura como…"
                onChange={(e) => setPostureName(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') saveCurrentPosture() }} />
              <button className="chip on" onClick={saveCurrentPosture} disabled={!postureName.trim()}>Guardar</button>
            </div>
            <label className="row" style={{ cursor: 'pointer' }}>
              <input type="checkbox" checked={withPos} onChange={(e) => setWithPos(e.target.checked)} />
              <span>Incluir posición en el escenario</span>
            </label>
            {Object.keys(postures).length === 0 && <div className="fine-title">Aún no hay posturas guardadas.</div>}
            <div className="chips">
              {Object.entries(postures).map(([id, e]) => (
                <span key={id} style={{ display: 'inline-flex', gap: 2 }}>
                  <button className="chip" onClick={() => applyPosture(e)}
                    title={e.pos ? `Postura + posición (X ${e.pos.x}, Y ${e.pos.y}, giro ${e.pos.yaw}°)` : 'Solo postura'}>
                    {e.label}{e.pos ? ' ⌖' : ''}
                  </button>
                  <button className="chip" onClick={() => deletePosture(id)} title="Borrar">✕</button>
                </span>
              ))}
            </div>
            <div className="save">
              <button className="chip" onClick={exportPostures} disabled={Object.keys(postures).length === 0}>↓ Exportar</button>
              <label className="chip" style={{ cursor: 'pointer' }}>
                ↑ Importar
                <input type="file" accept=".json" style={{ display: 'none' }} onChange={importPostures} />
              </label>
            </div>
            {postureMsg && <span className="err">{postureMsg}</span>}
          </Section>
          <Section title="Orientación" defaultOpen={true}>
            <label className="row">
              <span>Giro (yaw)</span>
              <input type="range" min={-180} max={180} step={1} value={poseBodyYaw}
                onChange={(e) => setPoseBodyYaw(+e.target.value)} />
              <output>{poseBodyYaw}°</output>
            </label>
            <div className="chips" style={{ marginTop: 4 }}>
              {[['12:00',0],['2:00',-60],['11:00',30],['9:00',90],['3:00',-90],['6:00',180]].map(([lbl,yaw]) => (
                <button key={lbl} className={'chip' + (poseBodyYaw === yaw ? ' on' : '')}
                  onClick={() => setPoseBodyYaw(yaw)}>{lbl}</button>
              ))}
            </div>
          </Section>
          <Section title="Brazos">
            <div className="fine-title">Levantar (lateral)</div>
            {[
              ['Derecho', poseArmRaiseR, setPoseArmRaiseR],
              ['Izquierdo', poseArmRaiseL, setPoseArmRaiseL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={0} max={160} step={1} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val}°</output>
              </label>
            ))}
            <div className="fine-title">Adelantar / Atrasar</div>
            {[
              ['Derecho', poseArmFwdR, setPoseArmFwdR],
              ['Izquierdo', poseArmFwdL, setPoseArmFwdL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={-20} max={130} step={1} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val}°</output>
              </label>
            ))}
            <div className="fine-title">Doblar codo</div>
            {[
              ['Derecho', poseElbowR, setPoseElbowR],
              ['Izquierdo', poseElbowL, setPoseElbowL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={0} max={1} step={0.01} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Piernas">
            <div className="fine-title">Adelantar / Atrasar</div>
            {[
              ['Derecha', poseLegFwdR, setPoseLegFwdR],
              ['Izquierda', poseLegFwdL, setPoseLegFwdL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={-50} max={160} step={1} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val}°</output>
              </label>
            ))}
            <div className="fine-title">Apertura lateral</div>
            {[
              ['Derecha', poseLegAbdR, setPoseLegAbdR],
              ['Izquierda', poseLegAbdL, setPoseLegAbdL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={0} max={90} step={1} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val}°</output>
              </label>
            ))}
            <div className="fine-title">Doblar rodilla</div>
            {[
              ['Derecha', poseKneeR, setPoseKneeR],
              ['Izquierda', poseKneeL, setPoseKneeL],
            ].map(([label, val, set]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={-150} max={0} step={1} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val}°</output>
              </label>
            ))}
          </Section>
          <Section title="Acciones" defaultOpen={false}>
            <div className="fine-title">Genéricas</div>
            <div className="chips">
              <button className="chip" onClick={() => applyPose()}>Reposo</button>
              <button className="chip" onClick={() => applyPose({arR:90,arL:90})}>Cruz (T)</button>
              <button className="chip" onClick={() => applyPose({arR:45,arL:45})}>A-pose</button>
              <button className="chip" onClick={() => applyPose({afR:-15,afL:-15,eR:0.15,eL:0.15})}>Atención</button>
            </div>
            <div className="fine-title" style={{marginTop:10}}>Jyoshinmon Shorin-Ryu</div>
            <div className="chips">
              {/* 1 Zenkutsu-dachi — pierna derecha adelante */}
              <button className="chip" title="Postura adelantada — pierna der. al frente"
                onClick={() => applyPose({arR:15,arL:10,afR:50,afL:35,eR:0.5,eL:0.65,lfR:45,lfL:-15,kR:-50,kL:0})}>
                Zenkutsu
              </button>
              {/* 2 Kokutsu-dachi — pierna derecha al frente, peso en izquierda */}
              <button className="chip" title="Postura atrasada — peso en pierna izq."
                onClick={() => applyPose({arR:10,arL:15,afR:40,afL:50,eR:0.6,eL:0.4,lfR:25,lfL:0,kR:-15,kL:-75})}>
                Kokutsu
              </button>
              {/* 3 Kiba-dachi — jinete: piernas abiertas ~40°, rodillas dobladas */}
              <button className="chip" title="Postura del jinete"
                onClick={() => applyPose({arR:20,arL:20,afR:20,afL:20,eR:0.7,eL:0.7,abdR:40,abdL:40,kR:-60,kL:-60})}>
                Kiba
              </button>
              {/* 4 Naihanchi-dachi — más estrecha que kiba, pies algo girados adentro */}
              <button className="chip" title="Postura Naihanchi — más estrecha que kiba"
                onClick={() => applyPose({arR:20,arL:20,afR:20,afL:20,eR:0.7,eL:0.7,abdR:22,abdL:22,kR:-40,kL:-40})}>
                Naihanchi
              </button>
              {/* 5 Shiko-dachi — sumo: más ancha que kiba, rodillas más bajas */}
              <button className="chip" title="Postura de sumo"
                onClick={() => applyPose({arR:15,arL:15,afR:25,afL:25,eR:0.65,eL:0.65,abdR:50,abdL:50,kR:-75,kL:-75})}>
                Shiko
              </button>
              {/* 6 Neko-ashi-dachi — pie der. al frente */}
              <button className="chip" title="Postura del gato — pie der. al frente, peso en izq."
                onClick={() => applyPose({arR:10,arL:15,afR:45,afL:55,eR:0.5,eL:0.5,lfR:30,lfL:0,kR:-20,kL:-85})}>
                Nekoashi
              </button>
              {/* 7 Kosa-dachi — pie der. cruza detrás */}
              <button className="chip" title="Postura cruzada — pie der. cruza detrás del izq."
                onClick={() => applyPose({arR:10,arL:10,afR:30,afL:30,eR:0.5,eL:0.5,lfR:-12,lfL:10,kR:-38,kL:-38})}>
                Kosa
              </button>
              {/* 8 Tsuru/Sagi-ashi-dachi — pie der. levantado */}
              <button className="chip" title="Postura de la grulla — pie der. levantado"
                onClick={() => applyPose({arR:90,arL:20,afR:20,afL:40,eR:0.5,eL:0.6,lfR:70,lfL:0,kR:-115,kL:-10})}>
                Tsuru
              </button>
              {/* 9 Hachiji-dachi — postura natural */}
              <button className="chip" title="Postura natural abierta — yoi"
                onClick={() => applyPose({afR:10,afL:10,eR:0.1,eL:0.1,kR:-5,kL:-5})}>
                Hachiji
              </button>
              {/* 10 Heisoku / Musubi — saludo formal */}
              <button className="chip" title="Postura formal — heisoku/musubi dachi"
                onClick={() => applyPose()}>
                Heisoku
              </button>
            </div>
          </Section>
         </>) : rightTab === 'movimientos' ? (<>
          <Section title="Marcha">
            <label className="check">
              <input type="checkbox" checked={walking} onChange={(e) => setWalking(e.target.checked)} />
              Caminar
            </label>
            <label className={'row' + (!walking ? ' off' : '')} style={{ marginTop: 8 }}>
              <span>Velocidad</span>
              <input type="range" min={0.3} max={2.5} step={0.05} value={walkSpeed}
                disabled={!walking} onChange={(e) => setWalkSpeed(+e.target.value)} />
              <output>{walkSpeed.toFixed(2)}</output>
            </label>
          </Section>

          <Section title="Gestos" defaultOpen={true}>
            <div className="fine-title">Mano derecha</div>
            <label className="check">
              <input type="checkbox" checked={waving} onChange={(e) => setWaving(e.target.checked)} />
              Saludo
            </label>
            <div className="chips" style={{ marginTop: 6, opacity: waving ? 1 : 0.4 }}>
              {[['continuo', 'Continuo'], ['ciclos', 'N ciclos']].map(([id, label]) => (
                <button key={id} disabled={!waving}
                  className={'chip' + (waveMode === id ? ' on' : '')}
                  onClick={() => setWaveMode(id)}>
                  {label}
                </button>
              ))}
            </div>
            <label className={'row' + (waveMode !== 'ciclos' ? ' off' : '')} style={{ marginTop: 2 }}>
              <span>Ciclos</span>
              <input type="range" min={1} max={10} step={1} value={waveCycles}
                disabled={waveMode !== 'ciclos'}
                onChange={(e) => setWaveCycles(+e.target.value)} />
              <output>{waveCycles}</output>
            </label>

            <div className="fine-title" style={{ marginTop: 10 }}>Mano izquierda</div>
            <label className="check">
              <input type="checkbox" checked={wavingLeft} onChange={(e) => setWavingLeft(e.target.checked)} />
              Saludo
            </label>
            <div className="chips" style={{ marginTop: 6, opacity: wavingLeft ? 1 : 0.4 }}>
              {[['continuo', 'Continuo'], ['ciclos', 'N ciclos']].map(([id, label]) => (
                <button key={id} disabled={!wavingLeft}
                  className={'chip' + (waveLeftMode === id ? ' on' : '')}
                  onClick={() => setWaveLeftMode(id)}>
                  {label}
                </button>
              ))}
            </div>
            <label className={'row' + (waveLeftMode !== 'ciclos' ? ' off' : '')} style={{ marginTop: 2 }}>
              <span>Ciclos</span>
              <input type="range" min={1} max={10} step={1} value={waveLeftCycles}
                disabled={waveLeftMode !== 'ciclos'}
                onChange={(e) => setWaveLeftCycles(+e.target.value)} />
              <output>{waveLeftCycles}</output>
            </label>
          </Section>


          <Section title="Kata Ananku" defaultOpen={true}>
            <div style={{ padding: '2px 0 6px' }}>
              <div style={{ fontWeight: 600, marginBottom: 2 }}>
                Paso {ANANKU[kataStep].n} / {ANANKU.length - 1} — {ANANKU[kataStep].label}
              </div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>{ANANKU[kataStep].stance}</div>
              <div style={{ fontSize: 11, opacity: 0.75 }}>{ANANKU[kataStep].tech} · {ANANKU[kataStep].direction}</div>
            </div>
            <div className="chips">
              <button className="chip"
                onClick={() => { kataStop(); kataGoTo(Math.max(0, kataStep - 1)) }}>◀ Ant.</button>
              <button className={'chip' + (kataRunning ? ' on' : '')}
                onClick={() => kataRunning ? kataStop() : kataPlay()}>
                {kataRunning ? '⏸ Pausa' : '▶ Play'}
              </button>
              <button className="chip"
                onClick={() => { kataStop(); kataGoTo(Math.min(ANANKU.length - 1, kataStep + 1)) }}>Sig. ▶</button>
            </div>
            <label className="row" style={{ marginTop: 6 }}>
              <span>Intervalo</span>
              <input type="range" min={0.5} max={6} step={0.5} value={kataHold}
                onChange={(e) => setKataHold(+e.target.value)} />
              <output>{kataHold}s</output>
            </label>
            <div style={{ marginTop: 8, maxHeight: 190, overflowY: 'auto', fontSize: 11 }}>
              {ANANKU.map((s, i) => (
                <div key={i}
                  style={{ padding: '2px 6px', cursor: 'pointer', borderRadius: 4,
                    background: kataStep === i ? 'rgba(255,255,255,0.18)' : 'transparent' }}
                  onClick={() => { kataStop(); kataGoTo(i) }}>
                  {s.n}. {s.label}
                </div>
              ))}
            </div>
          </Section>

          <Section title="Baile · Salsa" defaultOpen={true}>
            <label className="row">
              <span>BPM</span>
              <input type="range" min={120} max={220} step={5} value={salsaBPM}
                onChange={(e) => setSalsaBPM(+e.target.value)} />
              <output>{salsaBPM}</output>
            </label>
            {salsaActive && (
              <div style={{ padding: '2px 0 6px', fontSize: 11, opacity: 0.80 }}>
                {SALSA_MOVES.find((m) => m.id === salsaActive)?.desc}
                <span style={{ marginLeft: 8, fontWeight: 600 }}>beat {salsaBeat}</span>
              </div>
            )}
            <div className="chips" style={{ marginTop: 4 }}>
              {SALSA_MOVES.map((m) => (
                <button key={m.id}
                  className={'chip' + (salsaActive === m.id ? ' on' : '')}
                  title={m.desc}
                  onClick={() => salsaToggle(m.id)}>
                  {m.label}
                </button>
              ))}
              {salsaActive && (
                <button className="chip" onClick={salsaStop}>⏹</button>
              )}
            </div>
          </Section>
         </>) : (<>
          <Section title="Emociones">
            <div className="chips">
              {Object.entries(library).map(([id, e]) => (
                <span key={id} className="chipwrap">
                  <button className={'chip' + (emotionId === id ? ' on' : '')} onClick={() => onPickEmotion(id)}>
                    {e.label}
                  </button>
                  {id.startsWith('custom-') && (
                    <button className="x" title="Eliminar" onClick={() => deleteCustom(id)}>×</button>
                  )}
                </span>
              ))}
            </div>
            <label className="row">
              <span>Intensidad</span>
              <input type="range" min="0" max="1.4" step="0.05" value={intensity}
                onChange={(e) => onIntensity(+e.target.value)} />
              <output>{Math.round(intensity * 100)}%</output>
            </label>
            <div className="save">
              <input type="text" placeholder="Guardar como…" value={newName}
                onChange={(e) => setNewName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && saveCurrent()} />
              <button className="chip on" onClick={saveCurrent} disabled={!newName.trim()}>
                Guardar
              </button>
            </div>
          </Section>

          <Section title="Reacciones" defaultOpen={false}>
            <div className="chips">
              {REACTIONS.map((r) => (
                <button key={r.id} className={'chip' + (running === r.id ? ' on' : '')}
                  onClick={() => runReaction(r)}>
                  {r.label}
                </button>
              ))}
            </div>
            <label className="check">
              <input type="checkbox" checked={speaking} onChange={(e) => setSpeaking(e.target.checked)} />
              Hablando
            </label>
          </Section>

          <Section title="Control directo" defaultOpen={false}>
            {groups.map(([group, defs]) => (
              <div key={group} className="param-group">
                <div className="param-group-title">{group}</div>
                {defs.map((d) => (
                  <label key={d.key} className="row">
                    <span>{d.label}</span>
                    <input type="range" min={d.min} max={d.max} step="0.01"
                      value={pose[d.key]} onChange={(e) => onSlider(d.key, +e.target.value)} />
                    <output>{pose[d.key].toFixed(2)}</output>
                  </label>
                ))}
              </div>
            ))}
          </Section>

          <Section title="JSON de la pose" defaultOpen={false}>
            <div className="json">
              <button className="chip" onClick={showJson}>Ver pose actual</button>
              <textarea value={json} onChange={(e) => setJson(e.target.value)} rows={9} spellCheck={false} />
              <button className="chip" onClick={applyJson} disabled={!json.trim()}>Aplicar</button>
              {jsonError && <span className="err">{jsonError}</span>}
            </div>
          </Section>
         </>)}
        </div>
      </aside>

    </div>
  )
}
