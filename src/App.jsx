import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Accordion } from './ui/Section.jsx'
import Stage, { VIEW_ORDER, VIEW_LABEL } from './Stage.jsx'
import { STAGES, DEFAULT_STAGE } from './SceneBackground.jsx'
import { defaultBackground, defaultParams, SKY_PRESETS, ROOM_PRESETS } from './backgrounds.js'
import { defaultFloor, FLOOR_PRESETS, sanitizeFloor } from './floors.js'
import { LIGHT_DEFAULT, LIGHT_PRESETS, LIGHT_FOR } from './lights.js'
import FileMenu from './panels/FileMenu.jsx'
import FaceTab from './panels/FaceTab.jsx'
import BodyTab from './panels/BodyTab.jsx'
import ClothesTab from './panels/ClothesTab.jsx'
import SceneTab from './panels/SceneTab.jsx'
import ObjectsTab from './panels/ObjectsTab.jsx'
import AvatarsTab from './panels/AvatarsTab.jsx'
import CameraTab from './panels/CameraTab.jsx'
import { emptyCamera } from './cameras.js'
import { useCameraTrack } from './state/useCameraTrack.js'
import { useScriptPlayer } from './state/useScriptPlayer.js'
import { emptyScript } from './script.js'
import { randomOutfit, randomBody, ringSlots, ringObjects } from './scriptActions.js'
import ScriptTab from './panels/ScriptTab.jsx'
import { toWorld } from './cameras.js'
import { WILD_DEFAULT } from './state/sceneFile.js'
import { MAX_AVATARS, newActor, slotX, parseActor, emptySeq } from './state/castFile.js'
import EmotionsPanel from './panels/EmotionsPanel.jsx'
import PosturesPanel from './panels/PosturesPanel.jsx'
import ActionsPanel from './panels/ActionsPanel.jsx'
import { useBuildLog } from './state/useBuildLog.js'
import { useWalkKeys } from './state/useWalkKeys.js'
import { useAvatar, serializeAvatar, parseAvatar, makeDefaults, MAX_ROUTE } from './state/avatarState.js'
import { useEmotions, roundPose } from './state/useEmotions.js'
import { useCastPlayer } from './state/useCastPlayer.js'
import { useGestures } from './state/useGestures.js'
import { GESTURES } from './gestures.js'
import { useReactionPlayer } from './state/useReactionPlayer.js'
import { randomAvatar } from './state/randomize.js'
import { OUTFIT_PRESETS } from './clothes.js'
import { emotionPose } from './emotions.js'
import { sanitizeObjects, makeStatue, keepOffFloor, MAX_OBJECTS } from './objects.js'
import { useSequence, placeSteps } from './state/sequenceState.js'
import { postureToPatch } from './state/postureFile.js'
import SequencePanel from './panels/SequencePanel.jsx'
import IconRail, { PanelHead } from './ui/IconRail.jsx'
import NoAvatar from './ui/NoAvatar.jsx'
import { onFloor, makeSupportFn } from './supports.js'
import { releaseSet, snapshotObjects, countFalls } from './gravity.js'
import { downloadJson, readJsonFile } from './state/storage.js'
import { useInventory, newUid } from './state/useInventory.js'
import EmailBanner from './ui/EmailBanner.jsx'
import SettingsTab from './panels/SettingsTab.jsx'

import { t } from './i18n.js'
// Pestañas por grupos (docs/transversal/interfaz.md): la izquierda es para los personajes y la derecha para todo lo demás.
// Los grupos son solo rótulos en la barra; la jerarquía sigue siendo pestaña → sección.
const LEFT_TABS = [
  ['Elenco', [['avatars', 'Avatares', 'avatars']]],
  ['Avatar', [['rostro', 'Rostro', 'face'], ['body2', 'Cuerpo', 'body'], ['clothes', 'Ropa', 'shirt'], ['emociones', 'Emociones', 'heart'], ['posturas', 'Posturas', 'pose']]],
  ['Ajustes', [['settings', 'Ajustes', 'settings']]],
]
const RIGHT_TABS = [
  ['Mundo', [['scene', 'Entorno', 'mountain'], ['objects', 'Objetos', 'cube'], ['camera', 'Cámara', 'camera']]],
  ['Producción', [['acciones', 'Acciones', 'activity'], ['secuencias', 'Secuencias', 'film'], ['script', 'Guion', 'script']]],
]

export default function App({ session, onExit, notice, onDismissNotice }) {
  const { a, S, patch, reset, load, applyPose } = useAvatar()
  const emo = useEmotions()

  // Secuencias: el editor (`sequence`) es el del avatar seleccionado; cada avatar reproduce la suya con
  // su propio temporizador (useCastPlayer), también cuando no está seleccionado.
  const sequence = useSequence()
  const stepRef = useRef(null)                                    // aplica un paso a un avatar (siempre el de este render)
  const faceRef = useRef(null)                                    // cambia la expresión de un avatar cualquiera
  const castPlayer = useCastPlayer((id, step) => stepRef.current(id, step))
  const reactionPlayer = useReactionPlayer((id, f) => faceRef.current(id, f))   // reacciones, también por avatar

  const [viewMode, setViewMode] = useState('full')
  const rigRef = useRef(null)                                   // la cámara del lienzo (Stage.jsx)
  const [helpers, setHelpers] = useState(true)               // ayudas de edición en el lienzo: ejes y aro de selección
  const [script, setScript] = useState(emptyScript)             // el guion: eventos con tiempo (script.js)
  const scriptRef = useRef(null)                                // ejecuta un evento (siempre el de este render)
  const scriptPlayer = useScriptPlayer((cue) => scriptRef.current(cue))
  const [cam, setCam] = useState(emptyCamera)                    // encuadres y recorrido de la cámara (cameras.js)
  const camTrack = useCameraTrack(rigRef)
  const [stage, setStage] = useState(DEFAULT_STAGE)       // escenario: lo que hay en el espacio 3D
  const [backdrop, setBackdrop] = useState('dark')         // fondo: lo que se ve detrás
  const [bgColor, setBgColor] = useState('#3a5a8c')
  const [background, setBackground] = useState(() => defaultBackground())
  const [floor, setFloor] = useState(() => defaultFloor())   // piso: tipo + parámetros (floors.js)
  const [light, setLight] = useState(() => ({ ...LIGHT_DEFAULT }))   // iluminación (lights.js)
  const [wild, setWild] = useState(() => ({ ...WILD_DEFAULT }))      // islas del vacío (wildIslands.js): si aparecen y su semilla; van en el archivo de escena
  const [arsenal, setArsenal, arsenalStatus] = useInventory(session?.mode === 'player' ? session.code : undefined)          // islas capturadas: { uid, creator, owner, params, color, color2 }; viven en el servidor (state/useInventory.js)
  const [objGravity, setObjGravity] = useState(true)             // gravedad de los objetos (gravity.js): apagada se puede montar en el aire; va en el archivo de escena
  const [release, setRelease] = useState(null)                  // ids que se sueltan al volver a encender la gravedad (un solo paso)
  const offSnap = useRef(null)                                   // foto de los objetos al apagarla (gravity.releaseSet)
  const build = useBuildLog({ objGravity })                                // objetos del escenario (objects.js) con deshacer y registro de construcción
  const { objects, setObjects } = build
  // gravedad de los objetos (gravity.js): lo que cae se aplica sin historia; lo que cae al vacío sale de la lista
  const onGravity = useCallback(({ lands, lost }) => build.settleObjects((l) => l.filter((o) => !lost.has(o.id)).map((o) => (lands.has(o.id) ? { ...o, lift: lands.get(o.id) } : o))), [build.settleObjects])
  const [selObj, setSelObj] = useState(null)                 // id del objeto seleccionado
  const [avatars, setAvatars] = useState([{ id: 'a1', ...newActor() }])   // el reparto (state/castFile.js)
  const [selId, setSelId] = useState('a1')                   // avatar seleccionado: el que editan los paneles
  const [showRing, setShowRing] = useState(true)
  const [castError, setCastError] = useState('')
  const [leftTab, setLeftTab] = useState('rostro')
  const [rightTab, setRightTab] = useState('scene')
  const [showRoute, setShowRoute] = useState(true)   // dibujar la trayectoria (aros y línea) cuando no se está marcando
  const [markRoute, setMarkRoute] = useState(false)   // modo «marcar puntos»: cada clic en el suelo añade un punto a la ruta del avatar seleccionado
  const [marked, setMarked] = useState([])                   // objetos marcados con Mayús+clic para agruparlos
  const pickObject = useCallback((id, add = false) => {      // clic en el lienzo
    setSelObj(id); if (id) setLeftTab('objects')
    setMarked((m) => (add && id ? (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]) : []))
  }, [])
  const stashIsland = useCallback((it) => setArsenal((l) => [...l, { uid: newUid(), ...it }]), [setArsenal])   // captura una isla: pasa al arsenal
  const liftObject = useCallback((id, lift) => setObjects((l) => l.map((o) => (o.id === id ? { ...o, lift } : o))), [])
  const moveObject = useCallback((id, x, y) => setObjects((l) => l.map((o) => (o.id === id ? keepOffFloor({ ...o, x, y }, floor.params.size, floor.params.shape) : o))), [floor.params.size, floor.params.shape])
  // Ctrl+Z / Ctrl+Y (o Ctrl+Mayús+Z): deshacer y rehacer los cambios de objetos, en la pestaña Objetos.
  // Se ignora al escribir en un campo de texto (ahí Ctrl+Z es del propio campo); con un deslizador enfocado sí vale.
  const { undo, redo } = build
  useEffect(() => {
    if (rightTab !== 'objects') return undefined
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return
      const t = e.target
      if (t?.tagName === 'TEXTAREA' || t?.isContentEditable || (t?.tagName === 'INPUT' && /^(text|number|search|email|url|password|tel)$/.test(t.type))) return
      const k = e.key.toLowerCase()
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); undo() }
      else if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); redo() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [rightTab, undo, redo])
  // Teclado para caminar y girar el avatar seleccionado (W/↑ camina, A/D o ←/→ giran); ver state/useWalkKeys.js
  const [walkKeys, setWalkKeys] = useState(true)
  const walkCtl = useRef({ turn: 0 })
  const setWalkingSel = useCallback((v, run = false) => patch(v ? { walking: true, gait: run ? 'run' : 'walk', routing: false } : { walking: false, routing: false }), [patch])
  const jumpSel = useCallback(() => patch({ jump: Date.now() }), [patch])
  useWalkKeys({ enabled: walkKeys && !a.dead, avatarId: selId, setWalking: setWalkingSel, control: walkCtl, onJump: jumpSel })
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [avatarName, setAvatarName] = useState('')
  const [loadError, setLoadError] = useState('')
  const [headZ, setHeadZ] = useState(0)   // altura Z de la cabeza sobre el suelo (la calcula el anclaje)

  // El avatar seleccionado vive en los editores (`a`, `emo`, `avatarName`); los demás, en la lista.
  // `cast` junta todos con el estado vivo del seleccionado, para dibujarlos y guardarlos.
  const none = avatars.length === 0   // la escena puede no tener avatares (selId es null); los editores quedan como plantilla sin dibujar
  const cast = useMemo(() => avatars.map((e) => (e.id === selId
    ? { ...e, name: avatarName, a, emo: { pose: emo.pose, emotionId: emo.emotionId, intensity: emo.intensity, speaking: emo.speaking },
        seq: { name: sequence.name, loop: sequence.loop, relative: sequence.relative, steps: sequence.steps } }
    : e)), [avatars, selId, avatarName, a, emo.pose, emo.emotionId, emo.intensity, emo.speaking, sequence.name, sequence.loop, sequence.relative, sequence.steps])
  const st = castPlayer.get(selId)
  // Con posiciones relativas, el paso desde el que se empieza ocurre donde esté el avatar ahora.
  const stepsFor = (e, seq, from) => (seq.relative ? placeSteps(seq.steps, from, { x: e.a.avatarX, y: e.a.avatarY, yaw: e.a.avatarYaw }) : seq.steps)
  const seqPlayer = {   // el reproductor del avatar seleccionado, con la forma que espera el panel de secuencias
    activeId: st.activeId, index: st.index, ended: st.ended,
    play: (o) => castPlayer.play(selId, { ...o, steps: stepsFor(cast.find((e) => e.id === selId), { relative: sequence.relative, steps: o.steps }, o.from ?? 0) }), stop: () => castPlayer.stop(selId), show: (steps, i) => castPlayer.show(selId, steps, i),
  }
  const stopSequences = () => castPlayer.stop(selId)   // al tocar la postura a mano, la secuencia del seleccionado se para
  const nextId = (list) => 'a' + (Math.max(0, ...list.map((e) => +e.id.slice(1))) + 1)

  /** Pone un avatar del reparto en los editores (lo anterior se guarda en la lista con `list`). */
  const enter = (list, entry) => {
    setAvatars(list); setSelId(entry.id)
    load(entry.a); emo.restore(entry.emo); setAvatarName(entry.name ?? '')
    sequence.load(entry.seq ?? emptySeq())
  }
  const selectAvatar = (id) => { if (id !== selId) enter(cast, cast.find((e) => e.id === id)) }
  const addActor = (actor) => {   // actor: { name, a, emo } sin id; se coloca en un sitio libre
    if (cast.length >= MAX_AVATARS) return
    const entry = { id: nextId(cast), ...actor, a: { ...actor.a, avatarX: slotX(cast.length), avatarY: 0, avatarYaw: 0 } }
    enter([...cast, entry], entry)
  }
  const addAvatar = () => addActor(newActor())
  /** Estatua: congela el avatar seleccionado (su postura y su cara de ahora) como objeto, a su lado. */
  const freezeAvatar = () => {
    const cur = cast.find((e) => e.id === selId)
    if (!cur || objects.length >= MAX_OBJECTS) return
    const st = makeStatue(objects, cur, Math.min(60, cur.a.avatarX + 2), cur.a.avatarY, cur.a.avatarYaw)
    setObjects((l) => [...l, st]); setSelObj(st.id)
  }
  /** Da vida a una estatua: vuelve a ser un avatar en su sitio y el objeto desaparece. */
  const animateStatue = (st) => {
    const actor = parseActor(st.statue.actor)
    if (!actor || cast.length >= MAX_AVATARS) return
    const entry = { id: nextId(cast), ...actor, a: { ...actor.a, avatarX: st.x, avatarY: st.y, avatarYaw: st.yaw } }
    enter([...cast, entry], entry)
    setObjects((l) => l.filter((o) => o.id !== st.id)); setSelObj(null)
  }
  const duplicateAvatar = () => {
    const cur = cast.find((e) => e.id === selId)
    if (!cur) return
    addActor({ name: cur.name ? cur.name + ' (copia)' : '', a: { ...cur.a, walking: false, waving: false, wavingLeft: false }, emo: { ...cur.emo, pose: { ...cur.emo.pose } }, seq: { ...cur.seq } })
  }
  const deleteAvatar = () => {
    if (!selId) return
    const rest = cast.filter((e) => e.id !== selId)
    castPlayer.forget(selId); reactionPlayer.stop(selId)
    if (rest.length) enter(rest, rest[0])
    else { setAvatars([]); setSelId(null) }   // escena sin avatares: los editores conservan el último como plantilla, sin dibujarlo
  }
  const loadNewAvatar = (obj) => {
    const actor = obj && parseActor(obj)
    if (!actor) { setCastError('Archivo de avatar no válido'); return }
    setCastError(''); addActor(actor)
  }
  /** Cambios sobre un avatar cualquiera (el seleccionado pasa por su editor). */
  const patchAvatar = (id, p) => {
    if (id === selId) patch(p)
    else setAvatars((l) => l.map((e) => (e.id === id ? { ...e, a: { ...e.a, ...p } } : e)))
  }
  /** Muerte por caída (o por el guion): deja de dibujarse y de actuar, pero sigue en el reparto hasta «Revivir». x, y = dónde reaparecerá. */
  const killAvatar = (id, x, y) => {
    castPlayer.stop(id); reactionPlayer.stop(id)
    patchAvatar(id, { dead: true, walking: false, routing: false, turnTo: null, waving: false, wavingLeft: false, jump: 0, ...(Number.isFinite(x) && Number.isFinite(y) ? { avatarX: x, avatarY: y } : {}) })
  }
  /** Revive: reaparece donde cayó (el último sitio con suelo); si ese punto está fuera del piso, en el centro. */
  const reviveAvatar = (id) => {
    const e = cast.find((q) => q.id === id)
    const outside = e && e.a.gravity !== false && grounded && !onFloor({ size: floor.params.size - 1, shape: floor.params.shape }, e.a.avatarX, e.a.avatarY)
    patchAvatar(id, { dead: false, ...(outside ? { avatarX: 0, avatarY: 0 } : {}) })
  }
  const gestures = useGestures((id) => cast.find((e) => e.id === id)?.a, patchAvatar)   // gestos y cambios de posición del avatar (gestures.js)
  /** Cambia partes de la expresión de un avatar (el seleccionado pasa por su editor, los demás por la lista). */
  const applyFace = (id, f) => {
    if (id === selId) emo.setFace(f)
    else setAvatars((l) => l.map((e) => (e.id === id ? { ...e, emo: { ...e.emo, ...f } } : e)))
  }
  faceRef.current = applyFace
  // un paso de secuencia: la postura (y la posición) y, si la lleva, la expresión
  stepRef.current = (id, step) => {
    patchAvatar(id, postureToPatch(step))
    if (step.emotion) applyFace(id, { pose: step.emotion.pose, emotionId: step.emotion.id, intensity: step.emotion.intensity })
  }
  // lo que ve el panel de emociones: las reacciones son del avatar seleccionado, pero siguen sonando al cambiar de avatar
  const stopMine = (fn) => (...args) => { reactionPlayer.stop(selId); return fn(...args) }
  const emoView = {
    ...emo,
    running: reactionPlayer.running[selId] ?? null,
    runReaction: (r) => { emo.stopReaction(); reactionPlayer.run(selId, r, emo.library) },
    stopReaction: stopMine(emo.stopReaction), pickEmotion: stopMine(emo.pickEmotion), changeIntensity: stopMine(emo.changeIntensity),
    setParam: stopMine(emo.setParam), loadPose: stopMine(emo.loadPose), resetEmotion: stopMine(emo.resetEmotion),
  }
  const face = { id: emo.emotionId, intensity: emo.intensity, pose: roundPose(emo.pose) }

  /** Reproduce la secuencia de cada avatar que tenga una, a la vez; o las para todas. */
  const playAll = () => cast.forEach((e) => {
    if (e.seq.steps.length) castPlayer.play(e.id, { id: 'sequence', steps: stepsFor(e, e.seq, 0), loop: e.seq.loop, from: 0, intervalMs: (s) => s.hold })
  })
  /** Pone la misma secuencia a todos los avatares (el seleccionado ya la tiene en su editor). */
  const applyToAll = (seq) => {
    castPlayer.stopAll()
    setAvatars((l) => l.map((e) => (e.id === selId ? e : { ...e, seq: { ...seq, steps: [...seq.steps] } })))
  }
  const ensemble = {
    items: cast.map((e, i) => ({ id: e.id, name: e.name?.trim() || `Avatar ${i + 1}`, steps: e.seq.steps.length, running: castPlayer.get(e.id).activeId !== null })),
    playAll, stopAll: castPlayer.stopAll, loadAll: applyToAll,
    applyCurrent: () => applyToAll({ name: sequence.name, loop: sequence.loop, relative: sequence.relative, steps: sequence.steps }),
  }


  // ── Guion: ejecuta un evento (script.js) sobre la aplicación ─────────────────
  const runCue = (c) => {
    const ids = (t = 0) => (t === 'all' ? cast.map((e) => e.id) : t === 'others' ? cast.slice(1).map((e) => e.id) : cast[t] ? [cast[t].id] : [])
    const rnd = (arr) => arr[Math.floor(Math.random() * arr.length)]
    switch (c.do) {
      case 'avatar.random': ids(c.target).forEach((id) => {
        const r = randomAvatar(c.mode ?? 3)
        patchAvatar(id, c.body ? { ...r.patch, ...randomBody() } : r.patch)
        if (c.emotion !== false) applyFace(id, { pose: emotionPose(emo.library[r.emotionId] ?? emo.library.neutral, r.intensity), emotionId: r.emotionId, intensity: r.intensity })
      }); break
      case 'avatar.outfit': ids(c.target).forEach((id) => patchAvatar(id, c.preset in OUTFIT_PRESETS ? { garmentP: {}, ...OUTFIT_PRESETS[c.preset] } : randomOutfit())); break
      case 'avatar.set': { const { avatarX, avatarY, avatarYaw, ...p } = parseAvatar({ v: 2, ...c.patch }); ids(c.target).forEach((id) => patchAvatar(id, p)); break }
      case 'avatar.face': { const e = emo.library[c.emotion]; if (e) ids(c.target).forEach((id) => applyFace(id, { pose: emotionPose(e, c.intensity ?? 1), emotionId: c.emotion, intensity: c.intensity ?? 1 })); break }
      case 'avatar.die': ids(c.target).forEach((id) => killAvatar(id)); break
      case 'avatar.revive': ids(c.target).forEach((id) => reviveAvatar(id)); break
      case 'avatar.speak': ids(c.target).forEach((id) => applyFace(id, { speaking: c.on !== false })); break
      case 'avatar.play': ids(c.target).forEach((id) => { const e = cast.find((q) => q.id === id); if (e?.seq.steps.length) castPlayer.play(id, { id: 'sequence', steps: stepsFor(e, e.seq, 0), loop: e.seq.loop, from: 0, intervalMs: (st) => st.hold }) }); break
      case 'avatar.stop': ids(c.target).forEach((id) => castPlayer.stop(id)); break
      case 'avatar.walk': {
        const pts = (Array.isArray(c.points) ? c.points : [{ x: c.x, y: c.y }]).filter((p) => p && Number.isFinite(p.x) && Number.isFinite(p.y)).slice(0, MAX_ROUTE).map((p) => ({ x: p.x, y: p.y }))
        if (pts.length) ids(c.target).forEach((id) => patchAvatar(id, { route: pts, routeI: 0, routeLoop: c.loop === true, routing: true, gait: ['walk', 'jog', 'run', 'sneak'].includes(c.gait) ? c.gait : 'walk', walkSpeed: Number.isFinite(c.speed) ? c.speed : 1, walking: true }))
        break
      }
      case 'avatar.gesture': ids(c.target).forEach((id) => { if (c.gesture === 'wave') patchAvatar(id, { waving: true, waveMode: 'ciclos', waveCycles: c.cycles ?? 3 }); else if (c.gesture in GESTURES) gestures.run(id, c.gesture) }); break
      case 'avatar.turn': {
        const to = Number.isFinite(c.toward) ? cast[c.toward]?.a : null
        const p = to ? { x: to.avatarX, y: to.avatarY } : Number.isFinite(c.x) && Number.isFinite(c.y) ? { x: c.x, y: c.y } : null
        if (p) ids(c.target).forEach((id) => patchAvatar(id, { turnTo: p }))
        break
      }
      case 'world.set': {
        if (c.floor in FLOOR_PRESETS) setFloor(sanitizeFloor({ type: FLOOR_PRESETS[c.floor].type, params: { ...FLOOR_PRESETS[c.floor].params } }))
        const withLight = (name) => { const l = LIGHT_FOR[name]; if (l) setLight({ ...LIGHT_DEFAULT, ...LIGHT_PRESETS[l] }) }
        if (c.sky in SKY_PRESETS) { setBackdrop('param'); setBackground({ v: 1, type: 'sky', params: { ...defaultParams('sky'), ...SKY_PRESETS[c.sky] } }); withLight(c.sky) }
        if (c.room in ROOM_PRESETS) { setBackdrop('param'); setBackground({ v: 1, type: 'room', params: { ...defaultParams('room'), ...ROOM_PRESETS[c.room] } }); withLight(c.room) }
        if (c.light in LIGHT_PRESETS) setLight({ ...LIGHT_DEFAULT, ...LIGHT_PRESETS[c.light] })
        if (c.gradient && typeof c.gradient === 'object') { setBackdrop('param'); setBackground({ v: 1, type: 'gradient', params: { ...defaultParams('gradient'), ...c.gradient } }) }
        if (typeof c.backdrop === 'string') setBackdrop(c.backdrop)
        break
      }
      case 'objects.set': setObjects(sanitizeObjects(c.list)); break
      case 'objects.ring': { const m = cast[0]?.a; setObjects(ringObjects({ ...c, cx: m?.avatarX ?? 0, cy: m?.avatarY ?? 0 })); break }
      case 'objects.clear': setObjects([]); break
      case 'cast.ring': {
        const main = cast[0], n = Math.max(0, Math.min(MAX_AVATARS - 1, c.n ?? 5))
        if (!main) break   // sin avatar principal no hay alrededor de quién colocar el círculo
        castPlayer.stopAll(); if (selId !== main.id) selectAvatar(main.id)
        const slots = ringSlots(n, c.radius ?? 6, main.a.avatarX, main.a.avatarY, c.phase ?? 0)
        const made = slots.map((sl, k) => {
          const r = randomAvatar(c.mode ?? 3)
          return { id: 'a' + (k + 2), name: '', a: { ...makeDefaults(), ...r.patch, ...randomOutfit(), avatarX: sl.x, avatarY: sl.y, avatarYaw: ((sl.deg + 90 + 540) % 360) - 180 },
            emo: { pose: emotionPose(emo.library[r.emotionId] ?? emo.library.neutral, r.intensity), emotionId: r.emotionId, intensity: r.intensity, speaking: false }, seq: { ...main.seq } }
        })
        setAvatars([main, ...made])
        made.forEach((e) => castPlayer.play(e.id, { id: 'sequence', steps: e.seq.steps, loop: e.seq.loop, from: 0, intervalMs: (st) => st.hold }))
        if (main.seq.steps.length) castPlayer.play(main.id, { id: 'sequence', steps: main.seq.steps, loop: main.seq.loop, from: 0, intervalMs: (st) => st.hold })
        break
      }
      case 'cast.clear': { const main = cast[0]; if (main && cast.length > 1) { castPlayer.stopAll(); if (selId !== main.id) selectAvatar(main.id); setAvatars([main]) } break }
      case 'camera.orbit': {
        const rig = rigRef.current; if (!rig) break
        if (c.off) { rig.orbit(null); break }
        const center = toWorld(c.center ?? [0, 0, 3.2])
        rig.orbit({ center, radius: c.radius ?? 14, height: c.height ?? 4, speed: ((c.speed ?? 20) * Math.PI) / 180, fov: c.fov ?? 40, phase: c.phase != null ? (c.phase * Math.PI) / 180 : null, arc: c.arc ? (c.arc * Math.PI) / 180 : 0 })
        break
      }
      case 'camera.shot': {
        const shot = typeof c.shot === 'number' ? cam.shots[c.shot] : cam.shots.find((q) => q.id === c.shot)
        if (shot) rigRef.current?.flyTo({ pos: toWorld(shot.pos), target: toWorld(shot.target), fov: shot.fov }, c.move ?? cam.move)
        break
      }
      case 'camera.punch': rigRef.current?.punch(c.fov ?? -6, c.ms ?? 300); break
      default: break
    }
  }
  scriptRef.current = runCue
  /** Reproduce el guion desde el principio; el primer avatar queda seleccionado. */
  const playScript = (from = 0) => { if (cast[0] && selId !== cast[0].id) selectAvatar(cast[0].id); scriptPlayer.play(script, from) }

  // una toma: las secuencias de los avatares y el recorrido de la cámara a la vez
  const sceneShot = {
    canPlay: ensemble.items.some((x) => x.steps) || cam.track.length > 0,
    play: () => { playAll(); if (cam.track.length) camTrack.play(cam.shots, cam.track, cam.loop) },
    stop: () => { castPlayer.stopAll(); camTrack.stop() },
  }

  const grounded = STAGES[stage]?.type === 'floor'
  /** Enciende o apaga la gravedad de los objetos. Al encender avisa de lo que va a caer (lo montado con ella apagada) y deja cancelar. */
  const toggleObjGravity = (on) => {
    if (!on) { offSnap.current = snapshotObjects(objects); setObjGravity(false); return }
    const fn = makeSupportFn(objects, grounded && floor.params.size ? { size: floor.params.size, shape: floor.params.shape } : null)
    const rel = releaseSet(objects, offSnap.current)
    const { lands, lost } = countFalls(objects, fn, rel)
    if (lands + lost > 0 && !window.confirm(t('Al encender la gravedad, {lands} objeto(s) bajarán hasta su apoyo y {lost} caerán al vacío.\n(Los marcados como «Fijo» se quedan.)\n\n¿Encenderla?', { lands, lost }))) return
    setObjGravity(true); setRelease(rel)
  }
  // la escena (piso, fondo…) como un objeto, para guardarla y cargarla de una vez
  const scene = { stage, floor, backdrop, bgColor, background, light, objects, avatars: cast, camera: cam, script, wild, objGravity }
  const loadScene = (s, opts = {}) => {
    castPlayer.stopAll(); reactionPlayer.stopAll(); camTrack.stop(); scriptPlayer.stop(); rigRef.current?.orbit(null)
    setCam(s.camera ?? emptyCamera()); setScript(s.script ?? emptyScript())
    setStage(s.stage); setFloor(s.floor); setBackdrop(s.backdrop); setBgColor(s.bgColor); setBackground(s.background); setLight(s.light); setWild(s.wild ?? { ...WILD_DEFAULT, on: false })
    setObjGravity(s.objGravity !== false); setRelease(null); offSnap.current = s.objGravity === false ? snapshotObjects(s.objects ?? []) : null
    build.loadObjects(s.objects ?? []); setSelObj(null)
    if (s.avatars) {   // la escena trae su reparto: sustituye al actual; sin él se conservan los avatares
      const list = s.avatars.map((actor, i) => ({ id: 'a' + (i + 1), ...actor }))
      if (list.length) enter(list, list[0])
      else { setAvatars([]); setSelId(null) }   // la escena no tiene avatares
    }
    if (opts.shot) {   // escena nueva: la cámara va al encuadre pedido (cuando ya hay lienzo con ese piso)
      const shot = (s.camera?.shots ?? []).find((q) => q.name === opts.shot)
      if (shot) setTimeout(() => rigRef.current?.flyTo({ pos: toWorld(shot.pos), target: toWorld(shot.target), fov: shot.fov }, 0), 150)
    }
  }

  const resetToBase = () => {
    castPlayer.stopAll(); reactionPlayer.stopAll(); camTrack.stop(); scriptPlayer.stop(); rigRef.current?.orbit(null); setCam(emptyCamera()); setScript(emptyScript()); setViewMode('full')
    emo.resetEmotion()
    reset()
    setAvatars([{ id: 'a1', ...newActor() }]); setSelId('a1'); setAvatarName(''); sequence.load(emptySeq())
    setStage(DEFAULT_STAGE)
    setFloor(defaultFloor())
    setLight({ ...LIGHT_DEFAULT }); setWild({ ...WILD_DEFAULT }); setObjGravity(true); setRelease(null)
    setBackdrop('dark')
    build.loadObjects([]); setSelObj(null)
  }

  const randomize = (mode) => {
    emoView.stopReaction()
    const { patch: p, emotionId, intensity } = randomAvatar(mode)
    patch(p)
    emo.applyEmotion(emotionId, intensity)
  }

  // ── Archivo del avatar ──────────────────────────────────────────────────────
  const saveAvatar = () => {
    const data = {
      ...serializeAvatar(a, avatarName),
      pose: roundPose(emo.pose), emotionId: emo.emotionId, intensity: emo.intensity,
    }
    downloadJson((avatarName || 'avatar') + '.json', data)
  }

  const loadAvatar = (obj) => {
    if (!obj || ![1, 2].includes(obj.v)) { setLoadError('Formato no reconocido'); return }
    setLoadError('')
    if (typeof obj.name === 'string') setAvatarName(obj.name)
    // el archivo guarda también la posición en el escenario; al personalizar el avatar seleccionado se
    // conserva la que tiene ahora (la posición solo se toma al añadir un avatar nuevo desde archivo)
    const { avatarX, avatarY, avatarYaw, visible, dead, ...custom } = parseAvatar(obj)
    patch(custom)
    if (typeof obj.intensity === 'number') emo.setIntensity(obj.intensity)
    if (obj.pose && typeof obj.pose === 'object') emo.loadPose(obj.pose)
    if (typeof obj.emotionId === 'string') emo.setEmotionId(obj.emotionId)
  }

  const onLoadFile = (e) => readJsonFile(e, loadAvatar, () => setLoadError('No se pudo leer el archivo'))

  return (
    <div className="app">

      {/* ── Barra izquierda: los personajes (Elenco y Avatar) ── */}
      <aside className={`sidebar sidebar-left${leftOpen ? '' : ' sidebar-closed'}`}>
        <IconRail side="left" groups={LEFT_TABS} value={leftTab} onPick={(id) => { setLeftTab(id); setLeftOpen(true) }} open={leftOpen} onToggle={() => setLeftOpen((v) => !v)} />
        <div className="panel">
        <PanelHead groups={LEFT_TABS} value={leftTab} />
        <div className="sidebar-body">
          <Accordion key={leftTab} initial={leftTab === 'settings' ? t('Cuenta') : null}>
          {leftTab === 'avatars' ? (
            <AvatarsTab cast={cast} selId={selId} onSelect={selectAvatar} onAdd={addAvatar} onDuplicate={duplicateAvatar}
              onDelete={deleteAvatar} onRevive={() => reviveAvatar(selId)} onFreeze={freezeAvatar} canFreeze={objects.length < MAX_OBJECTS} onLoadNew={loadNewAvatar} runningIds={ensemble.items.filter((x) => x.running).map((x) => x.id)} name={avatarName} setName={setAvatarName}
              showRing={showRing} setShowRing={setShowRing} error={castError}
              a={a} S={S} patch={patch} grounded={grounded} headZ={headZ} floorSize={floor.params.size} />
          ) : leftTab === 'settings' ? (
            <SettingsTab session={session} onExit={onExit} />
          ) : none ? (
            <NoAvatar onGoCast={() => setLeftTab('avatars')} />
          ) : leftTab === 'body2' ? (
            <BodyTab a={a} S={S} />
          ) : leftTab === 'clothes' ? (
            <ClothesTab a={a} S={S} patch={patch} />
          ) : leftTab === 'emociones' ? (
            <EmotionsPanel emo={emoView} />
          ) : leftTab === 'posturas' ? (
            <PosturesPanel a={a} S={S} patch={patch} applyPose={applyPose} stopSequences={stopSequences} />
          ) : (
            <FaceTab a={a} S={S} patch={patch} />
          )}
          </Accordion>
        </div>
        </div>
      </aside>

      {/* ── Canvas central ── */}
      <Stage onGravity={onGravity} loadRev={build.loadRev} objGravity={objGravity} release={release} onReleased={() => setRelease(null)} cast={cast} selectedId={selId} onPatch={patchAvatar} onFell={killAvatar} rigRef={rigRef} showHelpers={helpers} showRing={showRing && rightTab !== 'objects'} backdrop={backdrop} stage={stage} floor={floor} light={light} bgColor={bgColor}
        objects={objects} selectedObject={rightTab === 'objects' ? [...new Set([selObj, ...marked])].filter(Boolean) : null} onSelectObject={pickObject} onMoveObject={moveObject} onLiftObject={liftObject} wild={wild} onCapture={stashIsland} onSelectAvatar={selectAvatar} onMoveAvatar={(id, x, y) => patchAvatar(id, { avatarX: x, avatarY: y })} walkControl={walkCtl} routeMark={markRoute && rightTab === 'acciones' && !none} routeShow={showRoute} onRoutePoint={(x, y) => { if ((a.route?.length ?? 0) < MAX_ROUTE) patch({ route: [...(a.route || []), { x, y }] }) }} background={background} viewMode={viewMode} grounded={grounded} onHeadZ={setHeadZ}>
        <FileMenu avatarName={avatarName} setAvatarName={setAvatarName} onSaveAvatar={saveAvatar}
          onLoadAvatar={onLoadFile} loadError={loadError} emo={emo}
          a={a} patch={patch} stopSequences={stopSequences}
          sequence={sequence} stopSeq={seqPlayer.stop} onSequenceAll={cast.length > 1 ? applyToAll : undefined} scene={scene} loadScene={loadScene} noAvatar={none} />
        {!none && <div className="badge">
          {emo.emotionId ? t(emo.library[emo.emotionId]?.label) : t('Pose manual')}
          {emoView.running && <span className="dot" />}
        </div>}
        <EmailBanner session={session} notice={notice} onDismiss={onDismissNotice} />
        {(build.recording || build.replaying) && (
          <button className="rec-badge" onClick={() => (build.recording ? build.stopRec('') : build.stopPlay())}
            title={build.recording ? t('Parar la grabación') : t('Parar la reproducción')}>
            {build.recording ? `● Grabando · ${build.recCount} pasos · parar` : `▶ Reproduciendo · ${build.progress.index}/${build.progress.total} · parar`}
          </button>
        )}
        <div className="stage-btns">
          {onExit && <button className="base-btn" onClick={onExit}
            title={session?.mode === 'player' ? `Sesión de ${session.name} (${session.code}): salir y volver al inicio` : t('Modo administrador: volver al inicio')}>
            ⏻ {session?.mode === 'player' ? session.name : t('Admin')} · {t('Salir')}
          </button>}
          <button className="base-btn" onClick={resetToBase} title={t('Restaurar avatar por defecto')}>{t('↺ Base')}</button>
          <button className="base-btn" title={t('Cambiar vista')}
            onClick={() => setViewMode((v) => VIEW_ORDER[(VIEW_ORDER.indexOf(v) + 1) % VIEW_ORDER.length])}>
            {t(VIEW_LABEL[viewMode])}
          </button>
          {!none && <div className="random-group">
            <button className="random-btn" onClick={() => randomize(1)} title={t('Distribución normal, sin elementos faltantes')}>{t('Típico')}</button>
            <button className="random-btn" onClick={() => randomize(2)} title={t('Distribución normal, pueden faltar elementos')}>{t('Variado')}</button>
            <button className="random-btn" onClick={() => randomize(3)} title={t('Completamente aleatorio')}>{t('Libre')}</button>
          </div>}
        </div>
      </Stage>

      {/* ── Barra derecha: todo lo que no es un personaje (Mundo y Producción) ── */}
      <aside className={`sidebar sidebar-right${rightOpen ? '' : ' sidebar-closed'}`}>
        <div className="panel">
        <PanelHead groups={RIGHT_TABS} value={rightTab} />
        <div className="sidebar-body">
          <Accordion key={rightTab}>
          {rightTab === 'objects' ? (
            <ObjectsTab build={build} objGravity={objGravity} onToggleGravity={toggleObjGravity} onAnimate={animateStatue} objects={objects} setObjects={setObjects} arsenal={arsenal} setArsenal={setArsenal} arsenalStatus={arsenalStatus} sel={selObj} setSel={setSelObj} marked={marked} setMarked={setMarked} floorSize={floor.params.size} floorShape={floor.params.shape} />
          ) : rightTab === 'camera' ? (
            <CameraTab cam={cam} setCam={setCam} helpers={helpers} setHelpers={setHelpers} rigRef={rigRef} onView={setViewMode} track={camTrack} scene={sceneShot} />
          ) : none && (rightTab === 'acciones' || rightTab === 'secuencias') ? (
            <NoAvatar onGoCast={() => { setLeftTab('avatars'); setLeftOpen(true) }} />
          ) : rightTab === 'acciones' ? (
            <ActionsPanel a={a} S={S} patch={patch} markRoute={markRoute} setMarkRoute={setMarkRoute} showRoute={showRoute} setShowRoute={setShowRoute} onGesture={(g) => gestures.run(selId, g)} others={cast.filter((e) => e.id !== selId).map((e) => ({ id: e.id, name: e.name, x: e.a.avatarX, y: e.a.avatarY }))} walkKeys={walkKeys} setWalkKeys={setWalkKeys} />
          ) : rightTab === 'secuencias' ? (
            <SequencePanel a={a} face={face} sequence={sequence} player={seqPlayer} ensemble={ensemble} />
          ) : rightTab === 'script' ? (
            <ScriptTab script={script} setScript={setScript} player={scriptPlayer} onPlay={playScript} onTest={(c) => scriptRef.current(c)}
              ctx={{ shots: cam.shots.map((s) => [s.id, s.name]), emotions: Object.entries(emo.library).map(([id, e]) => [id, e.label]) }} face={face} rigRef={rigRef} />
          ) : (
            <SceneTab stage={stage} setStage={setStage} backdrop={backdrop} setBackdrop={setBackdrop}
              bgColor={bgColor} setBgColor={setBgColor} background={background} setBackground={setBackground}
              floor={floor} setFloor={setFloor} scene={scene} loadScene={loadScene} light={light} setLight={setLight} wild={wild} setWild={setWild} />
          )}
          </Accordion>
        </div>
        </div>
        <IconRail side="right" groups={RIGHT_TABS} value={rightTab} onPick={(id) => { setRightTab(id); setRightOpen(true) }} open={rightOpen} onToggle={() => setRightOpen((v) => !v)} />
      </aside>

    </div>
  )
}
