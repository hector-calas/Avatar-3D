import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import Face from './Face.jsx'
import { SHAPES, SKIN_DEFAULT, getShapeW } from './headShapes.js'
import { HAIRS, HAIR_DEFAULT } from './hair.js'
import { NOSES, EARS, BROWS, EYES, MOUTHS } from './parts.js'
import { EMOTIONS, NEUTRAL, PARAM_DEFS, clampParam, emotionPose } from './emotions.js'
import { REACTIONS } from './reactions.js'
import SceneBackground, { SCENARIOS, stageStyle } from './SceneBackground.jsx'
import BackgroundPanel from './BackgroundPanel.jsx'
import { BG_TYPES, defaultBackground, defaultParams } from './backgrounds.js'

const STORAGE_KEY = 'face3d.customEmotions'
const loadCustom = () => { try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}') } catch { return {} } }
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
  shoulderW: 0.75, torsoLen: 0.85, bodyType: 0.40, neckLen: 0.22,
  hipW: 0.65, armLen: 1.0, legLen: 1.0,
  clothingType: 'shirt', clothingColor: '#2a4a7f', pantsColor: '#2a3a2f',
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

function CameraController({ viewMode, orbitRef }) {
  const { camera } = useThree()
  useEffect(() => {
    const v = VIEWS[viewMode] ?? VIEWS.face
    camera.position.set(...v.pos)
    camera.fov = v.fov
    camera.updateProjectionMatrix()
    if (orbitRef.current) {
      orbitRef.current.target.set(...v.target)
      orbitRef.current.update()
    }
  }, [viewMode, camera, orbitRef])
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
  const [wAdj, setWAdj] = useState(() => getShapeW('sphere'))
  const [shoulderW, setShoulderW]         = useState(0.75)
  const [torsoLen, setTorsoLen]           = useState(0.85)
  const [bodyType, setBodyType]           = useState(0.40)
  const [neckLen, setNeckLen]             = useState(0.22)
  const [hipW, setHipW]                   = useState(0.65)
  const [armLen, setArmLen]               = useState(1.0)
  const [legLen, setLegLen]               = useState(1.0)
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
  const [glutSize,   setGlutSize]   = useState(0.0)
  const [bellySize,  setBellySize]  = useState(0.0)
  const [clothingType, setClothingType]   = useState('shirt')
  const [clothingColor, setClothingColor] = useState('#2a4a7f')
  const [pantsColor, setPantsColor]       = useState('#2a3a2f')
  const [viewMode, setViewMode]           = useState('full')
  const orbitRef = useRef()
  const [leftTab, setLeftTab] = useState('rostro')
  const [scenario, setScenario] = useState('dark')
  const [bgColor, setBgColor] = useState('#3a5a8c')
  const [bgImage, setBgImage] = useState(null)
  const [background, setBackground] = useState(() => defaultBackground())
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const timers = useRef([])

  // libera la URL temporal de la imagen de fondo al cambiarla o al salir
  useEffect(() => () => { if (bgImage) URL.revokeObjectURL(bgImage) }, [bgImage])
  const onBgImage = (e) => {
    const f = e.target.files?.[0]
    if (!f) return
    setBgImage(URL.createObjectURL(f)); setScenario('image')
    e.target.value = ''
  }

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
    setScenario('dark')
    setShoulderW(BASE.shoulderW)
    setTorsoLen(BASE.torsoLen)
    setBodyType(BASE.bodyType)
    setNeckLen(BASE.neckLen)
    setHipW(BASE.hipW)
    setArmLen(BASE.armLen)
    setLegLen(BASE.legLen)
    setClothingType(BASE.clothingType)
    setClothingColor(BASE.clothingColor)
    setPantsColor(BASE.pantsColor)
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
              {[['rostro', 'Rostro'], ['cuerpo', 'Cuerpo'], ['body1', 'Cpo.1'], ['body2', 'Cpo.2'], ['scene', 'Escena']].map(([id, label]) => (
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
            {scenario === 'image' && (
              <label className="row">
                <span>Imagen</span>
                <input type="file" accept="image/*" onChange={onBgImage} />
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
            {SCENARIOS[scenario]?.type === 'env' && (
              <div className="fine-title">Requiere conexión la primera vez (HDR de drei)</div>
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
            {[
              ['Busto',    bustSize,  setBustSize,  0, 1, 0.01],
              ['Glúteos',  glutSize,  setGlutSize,  0, 1, 0.01],
              ['Abdomen',  bellySize, setBellySize, 0, 1, 0.01],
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
         </>) : leftTab === 'body1' ? (<>
          <Section title="Torso">
            {[
              ['Hombros', shoulderW, setShoulderW, 0.45, 1.10, 0.01],
              ['Caderas', hipW,      setHipW,      0.40, 0.90, 0.01],
              ['Volumen', bodyType,  setBodyType,  0.00, 1.00, 0.01],
              ['Largo',   torsoLen,  setTorsoLen,  0.50, 1.30, 0.01],
              ['Cuello',  neckLen,   setNeckLen,   0.10, 0.35, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Brazos">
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
          <Section title="Piernas">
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
         </>) : leftTab === 'cuerpo' ? (<>
          <Section title="Ropa">
            <div className="chips">
              {[['none','Sin ropa'],['shirt','Camiseta'],['pants','Pantalón'],['full','Conjunto']].map(([id, label]) => (
                <button key={id} className={'chip' + (clothingType === id ? ' on' : '')}
                  onClick={() => setClothingType(id)}>
                  {label}
                </button>
              ))}
            </div>
            <label className={'row' + (clothingType === 'none' || clothingType === 'pants' ? ' off' : '')}>
              <span>Camiseta</span>
              <input type="color" value={clothingColor}
                disabled={clothingType === 'none' || clothingType === 'pants'}
                onChange={(e) => setClothingColor(e.target.value)} />
              <output>{clothingColor}</output>
            </label>
            <label className={'row' + (clothingType === 'none' || clothingType === 'shirt' ? ' off' : '')}>
              <span>Pantalón</span>
              <input type="color" value={pantsColor}
                disabled={clothingType === 'none' || clothingType === 'shirt'}
                onChange={(e) => setPantsColor(e.target.value)} />
              <output>{pantsColor}</output>
            </label>
          </Section>
          <Section title="Torso">
            {[
              ['Hombros', shoulderW, setShoulderW, 0.45, 1.10, 0.01],
              ['Caderas', hipW,      setHipW,      0.40, 0.90, 0.01],
              ['Volumen', bodyType,  setBodyType,  0.00, 1.00, 0.01],
              ['Torso',   torsoLen,  setTorsoLen,  0.50, 1.30, 0.01],
              ['Cuello',  neckLen,   setNeckLen,   0.10, 0.35, 0.01],
            ].map(([label, val, set, min, max, step]) => (
              <label key={label} className="row">
                <span>{label}</span>
                <input type="range" min={min} max={max} step={step} value={val}
                  onChange={(e) => set(+e.target.value)} />
                <output>{val.toFixed(2)}</output>
              </label>
            ))}
          </Section>
          <Section title="Extremidades">
            {[
              ['Brazos', armLen, setArmLen, 0.5, 1.6, 0.01],
              ['Piernas', legLen, setLegLen, 0.5, 1.6, 0.01],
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
         </>)}
        </div>
      </aside>

      {/* ── Canvas central ── */}
      <div className="stage" style={stageStyle(scenario, { color: bgColor, image: bgImage })}>
        <Canvas
          camera={{ position: [0, -0.1, 6.6], fov: 34 }}
          dpr={[1, 2]}
          gl={{ antialias: true, preserveDrawingBuffer: true }}
        >
          <SceneBackground scenario={scenario} background={background} />
          <CameraController viewMode={viewMode} orbitRef={orbitRef} />
          <Face pose={pose} speaking={speaking} shape={shape} rounding={rounding} skin={skin}
            hair={hair} hairColor={hairColor} nose={nose} ears={ears} brows={brows}
            eyes={eyes} eyeColor={eyeColor} mouth={mouth} lipColor={lipColor}
            widthProfile={wAdj}
            shoulderW={shoulderW} torsoLen={torsoLen} bodyType={bodyType}
            neckLen={neckLen} hipW={hipW} armLen={armLen} legLen={legLen}
            clothingType={clothingType} clothingColor={clothingColor} pantsColor={pantsColor}
            bodyVariant={leftTab === 'body2' ? 'v2' : leftTab === 'body1' ? 'v1' : 'v0'}
            upperArmLen={upperArmLen} forearmLen={forearmLen}
            thighLen={thighLen} shinLen={shinLen}
            upperArmThick={upperArmThick} forearmThick={forearmThick}
            thighThick={thighThick} shinThick={shinThick}
            shoulderD={shoulderD} chestD={chestD}
            waistW={waistW} waistD={waistD} hipD={hipD}
            bustSize={bustSize} glutSize={glutSize} bellySize={bellySize} />
          <OrbitControls ref={orbitRef} enablePan={false}
            target={VIEWS[viewMode].target}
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

      {/* ── Barra derecha: control de emociones ── */}
      <aside className={`sidebar sidebar-right${rightOpen ? '' : ' sidebar-closed'}`}>
        <div className="sidebar-head">
          <button className="toggle-btn" onClick={() => setRightOpen(v => !v)} title={rightOpen ? 'Colapsar' : 'Expandir'}>
            {rightOpen ? '▶' : '◀'}
          </button>
          {rightOpen && <span className="sidebar-title">Control</span>}
        </div>
        <div className="sidebar-body">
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
        </div>
      </aside>

    </div>
  )
}
