import { Component, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Stage from '../Stage.jsx'
import { toWorld } from '../cameras.js'
import { randomOutfit } from '../scriptActions.js'
import { SHAPES, getShapeW } from '../headShapes.js'
import { OUTFIT_PRESETS } from '../clothes.js'
import { STANCES } from '../stances.js'
import { poseToPatch } from '../state/avatarState.js'
import { postureToPatch } from '../state/postureFile.js'
import { EMOTIONS, emotionPose } from '../emotions.js'
import { applyOps } from '../buildLog.js'
import { fallStore } from '../fallStore.js'
import { sceneClock } from '../sceneClock.js'
import { LANGS, useLang, tr as trKey, legalUrl } from '../i18n.js'
import { NAME_RE, EMAIL_RE, MIN_PASS, serverInfo, register, login, forgotPassword, resetPassword } from '../state/account.js'
import GoogleButton from './GoogleButton.jsx'
import { HOME_SCENES, VISIBLE_SCENES, buildHomeScene, buildPresenter, buildFriend, buildDancer } from './homeScenes.js'
import { BASE_OBJECTS, SHOWCASE_PIECES, baseObject } from './showcase.js'
import { POSE_SHOW, ACTION_SEQS, DANCES, mainJoints } from './posturas.js'
import { useGestures } from '../state/useGestures.js'
import { placeSteps } from '../state/sequenceState.js'
import './home.css'

// Página de inicio (spec: docs/transversal/pagina_de_inicio.md): detrás, el propio motor del juego enseña seis escenarios
// con avatares paseando y la cámara girando; delante, el título, las entradas (entrar, crear cuenta y, si el servidor lo
// permite, el modo administrador) y el selector de idioma. Cada SCENE_MS se pasa a otra escena con un fundido.
// Las cuatro tarjetas de abajo son una exposición: cada una cambia el texto y también lo que hace el escenario de detrás
// (un avatar que cambia de cara, escenarios que pasan deprisa, tomas de cámara con bandas de cine, un taller).

const SCENE_MS = 17000, FADE_MS = 700
const TOPICS = ['avatar', 'objects', 'worlds', 'poses', 'actions', 'dance', 'stories', 'workshop']
const RING = (r, n, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = ((a0 + (360 / n) * i) * Math.PI) / 180; return { x: +(Math.cos(a) * r).toFixed(1), y: +(Math.sin(a) * r).toFixed(1) } })
// «Tus acciones»: lo que hace el avatar, una cosa tras otra. `group`: proc (se calcula a cada instante), gesture (hecha con posturas), seq (cadena de posturas de un archivo).
const ACTION_CAM = { r: 34, h: 9, s: 6, fov: 44, c: [0, 0, 3.2] }
const POSE_MS = 1500   // «Tus posturas»: lo que se mantiene cada postura
const KATA_PAUSE_MS = 2600, KATA_SHOT_MS = 4600   // «Tus coreografías»: pausa antes de repetir la kata y tiempo de cada encuadre
const OBJ_MS = 1700, PIECE_BUILD_MS = 8000, PIECE_HOLD_MS = 3800   // «Tus objetos»: lo que dura cada objeto base y cada pieza armándose y terminada
const OBJ_CAM = { r: 14, h: 5, s: 6, fov: 40, c: [0, 0, 3] }
const BUILD_MS = 9000, HOLD_MS = 4500   // «Tus mundos»: lo que dura ejecutar el plano (comprimido) y lo que se contempla terminado
const TOPIC_MS = { worlds: BUILD_MS + HOLD_MS + 900 }
// «Tu avatar»: un estudio y un avatar que va enseñando, acto a acto, lo que se puede cambiar. Cada acto son tres cambios seguidos.
const FACE_CAM = { r: 11, h: 5.4, s: 7, fov: 34, c: [0, 0, 5.0] }   // primer plano: cara, peinado, emociones
const BODY_CAM = { r: 24, h: 3.8, s: 7, fov: 40, c: [0, 0, 3.0] }   // cuerpo entero: ropa, cuerpo, postura
const STEP_MS = 1900
const SWING = { arc: (55 * Math.PI) / 180, phase: 0 }   // en el estudio la cámara se balancea delante del avatar (no da la vuelta: detrás hay paneles y lámparas)
const ACTS = [
  { cam: FACE_CAM, steps: ['oval', 'pear', 'heart'].map((id) => () => ({ shape: id, rounding: SHAPES[id].defaultRounding ?? 0.35, wAdj: getShapeW(id), ...poseToPatch({}) })) },
  { cam: FACE_CAM, steps: ['long', 'mohawk', 'afro'].map((hair) => () => ({ hair })) },
  { cam: BODY_CAM, steps: ['Deporte', 'Quitón', 'Casual'].map((k) => () => ({ garmentP: {}, ...OUTFIT_PRESETS[k] })) },
  { cam: FACE_CAM, steps: ['happy', 'surprised', 'angry'].map((id) => () => ({ emo: id })) },
  { cam: BODY_CAM, steps: [{ thighLen: 1.15, shinLen: 1.0, shoulderW: 0.6 }, { thighLen: 1.5, shinLen: 1.3, shoulderW: 0.75 }, { thighLen: 1.85, shinLen: 1.6, shoulderW: 0.95 }].map((b) => () => ({ ...b })) },
  { cam: BODY_CAM, steps: ['Kiba', 'Tsuru', 'Zenkutsu'].map((n) => () => ({ ...poseToPatch(STANCES.find((s) => s.label === n).p) })) },
]
const WORKSHOP_SCENE = HOME_SCENES.findIndex((s) => s.id === 'espacio')
const STORY_SCENE = HOME_SCENES.findIndex((s) => s.id === 'calle')
const STUDIO_SCENE = HOME_SCENES.findIndex((s) => s.id === 'estudio')
const KATA_SCENE = HOME_SCENES.findIndex((s) => s.id === 'kata')
// «Tus coreografías»: una detrás de otra. `dancers`: [avatar de ejemplo, baile, x, y, retraso en ms]; `dur`: lo que dura. La kata usa la secuencia y los avatares de su escena.
const CHOREOS = [
  { id: 'kata', scene: 'kata' },
  { id: 'ymca', scene: 'baile', dur: 16000, dancers: [['V1', 'YMCA', -7.5, 0, 0], ['V2', 'YMCA', -2.5, 0, 0], ['V3', 'YMCA', 2.5, 0, 0], ['V5', 'YMCA', 7.5, 0, 0]] },
  { id: 'viral', scene: 'baile', dur: 14000, dancers: [['V2', 'Floss', -6, 0, 0], ['pepe', 'Dab', 0, 0, 0], ['V4', 'Running man', 6, 0, 0]] },
  { id: 'canon', scene: 'baile', dur: 13000, dancers: [['V1', 'Disco', -7.5, 0, 0], ['V3', 'Disco', -2.5, 0, 600], ['V2', 'Disco', 2.5, 0, 1200], ['V5', 'Disco', 7.5, 0, 1800]] },
]

/** El escenario vivo de detrás. Es solo decoración: sin ratón ni ayudas. `topic` cambia qué enseña (ver arriba). */
/** ¿Puede este navegador dibujar 3D (WebGL)? Si no, el fondo es un degradado fijo y no se intenta crear el lienzo. */
function hasWebGL() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')) } catch { return false }
}

/** Si el 3D falla al dibujar (contexto perdido, error en una escena), muestra el fondo fijo en vez de dejar la página en blanco. */
class SafeBackdrop extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  componentDidCatch(e) { console.warn('Fondo 3D no disponible:', e); this.props.onFail?.() }
  render() { return this.state.failed ? <div className="home-stage static" aria-hidden="true" /> : this.props.children }
}

function Backdrop({ idx, topic, chor, onChorDone, onReady, onAct, onBuild, onShow }) {
  const rigRef = useRef(null), lastIdx = useRef(null)
  const built = useMemo(() => HOME_SCENES.map((d) => buildHomeScene(d, randomOutfit)), [])
  const presenter = useMemo(() => buildPresenter(randomOutfit), [])
  const friend = useMemo(() => buildFriend(randomOutfit), [])
  const sc = built[idx]
  const [cast, setCast] = useState(sc.cast)
  const castRef = useRef(cast); castRef.current = cast
  const patchAv = useCallback((id, p) => setCast((l) => l.map((e) => (e.id === id ? { ...e, a: { ...e.a, ...p } } : e))), [])
  const gestures = useGestures((id) => castRef.current.find((e) => e.id === id)?.a, patchAv)
  const gRef = useRef(gestures); gRef.current = gestures   // el objeto cambia en cada dibujo: los efectos usan el de la ref
  const lookingAtAvatar = topic === 'avatar'
  const building = topic === 'worlds'
  const showing = topic === 'objects'
  const dancing = topic === 'dance'
  const posing = topic === 'poses'
  const acting = topic === 'actions'
  const [shown, setShown] = useState([])   // «Tus objetos»: lo que hay en pantalla (un objeto base, o la pieza que se va armando)
  const [built2, setBuilt2] = useState([])   // «Tus mundos»: los objetos que el plano lleva puestos hasta ahora

  // al cambiar de escena o de tema: reparto nuevo y cámara colocada en su órbita
  useEffect(() => {
    setCast(lookingAtAvatar || posing ? [presenter] : acting ? [presenter, friend] : building || showing ? [] : sc.cast)
    const d = lookingAtAvatar ? FACE_CAM : posing ? BODY_CAM : acting ? ACTION_CAM : showing ? OBJ_CAM : building ? (() => { const R = Math.max(30, sc.floor?.params?.size ?? 40); return { ...HOME_SCENES[idx].cam, r: R * 1.45, h: R * 0.85, fov: 44, c: [0, 0, 0] } })() : HOME_SCENES[idx].cam   // construyendo: vista alta y abierta
    const wide = 1
    let raf = 0, tries = 0
    const done = () => { if (lastIdx.current !== idx) { lastIdx.current = idx; onReady?.() } }   // avisa solo al cambiar de escena (no al cambiar de tema)
    const place = () => {   // el lienzo 3D tarda un instante en montarse: se reintenta hasta tener la cámara (máx. ~3 s)
      const rig = rigRef.current
      if (!rig) { if (tries++ < 180) raf = requestAnimationFrame(place); else done(); return }
      if (dancing) {   // la cámara no orbita: se coloca en el primer encuadre de la escena (los siguientes los pone la coreografía)
        const sh = sc.camera?.shots?.[0]
        if (sh) { rig.orbit(null); rig.set({ pos: toWorld(sh.pos), target: toWorld(sh.target), fov: sh.fov }); done(); return }
      }
      const c = toWorld(d.c), ph = lookingAtAvatar || showing || posing || acting ? 0 : Math.random() * Math.PI * 2, r = d.r * wide, h = d.h * (wide > 1 ? 1.35 : 1)
      rig.set({ pos: [c[0] + Math.sin(ph) * r, h, c[2] + Math.cos(ph) * r], target: c, fov: d.fov })
      rig.orbit({ center: c, radius: r, height: h, speed: (d.s * Math.PI) / 180, fov: d.fov, ...(lookingAtAvatar || showing || posing || acting ? SWING : {}) })
      done()
    }
    place()
    return () => cancelAnimationFrame(raf)
  }, [idx, sc, topic, lookingAtAvatar, building, showing, dancing, posing, acting, presenter, friend, onReady])

  // de vez en cuando, alguien saluda
  useEffect(() => {
    if (lookingAtAvatar || dancing || posing || acting) return undefined
    const t = setInterval(() => setCast((l) => {
      if (!l.length) return l
      const k = Math.floor(Math.random() * l.length)
      return l.map((e, i) => (i === k ? { ...e, a: { ...e.a, waving: true, waveMode: 'ciclos', waveCycles: 3 } } : e))
    }), 5500)
    return () => clearInterval(t)
  }, [lookingAtAvatar, dancing, posing, acting])

  // «Tu avatar»: acto a acto (forma de cabeza, peinado, ropa, emociones, cuerpo, postura), tres cambios por acto
  useEffect(() => {
    if (!lookingAtAvatar) return undefined
    let n = 0
    const step = () => {
      const act = Math.floor(n / 3) % ACTS.length, i = n % 3, A = ACTS[act]
      const out = A.steps[i]()
      setCast((l) => l.map((e) => (out.emo
        ? { ...e, emo: { ...e.emo, emotionId: out.emo, intensity: 1, pose: emotionPose(EMOTIONS[out.emo], 1), speaking: i === 1 } }
        : { ...e, a: { ...e.a, ...out }, emo: { ...e.emo, emotionId: 'neutral', intensity: 1, pose: emotionPose(EMOTIONS.neutral, 1), speaking: false } })))
      if (i === 0) {   // al empezar un acto la cámara se acerca o se aleja (la órbita se acomoda sola)
        const c = A.cam, rig = rigRef.current
        rig?.orbit({ center: toWorld(c.c), radius: c.r, height: c.h, speed: (c.s * Math.PI) / 180, fov: c.fov, ...SWING })
        onAct?.(act)
      }
      n++
    }
    step()
    const t = setInterval(step, STEP_MS)
    return () => clearInterval(t)
  }, [lookingAtAvatar, onAct])

  // «Tus mundos»: se ejecuta el plano del mundo (su registro de construcción, `Registros/`) sin avatares. El tiempo del registro se
  // comprime a BUILD_MS; cada objeto cae desde arriba al ponerse (fallStore: el mismo dibujo que la caída por gravedad).
  useEffect(() => {
    if (!building || !sc.log) { setBuilt2([]); return undefined }
    const log = sc.log, total = log.entries.length, scale = log.durationMs > 0 ? BUILD_MS / log.durationMs : 0
    let list = [], next = 0, t0 = 0
    setBuilt2([]); onBuild?.({ n: 0, total })
    const start = setTimeout(() => {
      t0 = performance.now()
      iv = setInterval(() => {
        const el = performance.now() - t0, before = list
        while (next < total && log.entries[next].ms * scale <= el) {
          list = applyOps(list, log.entries[next].ops); next++
        }
        if (list !== before) {
          const old = new Set(before.map((o) => o.id))
          for (const o of list) if (!old.has(o.id)) fallStore.set(o.id, { t0: sceneClock.t, dy0: 9 + Math.random() * 4 })
          setBuilt2(list); onBuild?.({ n: next, total })
        }
        if (next >= total) clearInterval(iv)
      }, 60)
    }, 900)
    let iv = 0
    return () => { clearTimeout(start); clearInterval(iv) }
  }, [building, sc, onBuild])

  // «Tus objetos»: primero los objetos base, de uno en uno (algunos cambian de forma mientras se miran) y luego las piezas armándose con su
  // registro de montaje (comprimido a PIECE_BUILD_MS, cada objeto cae desde arriba). Se repite sin fin.
  useEffect(() => {
    if (!showing) { setShown([]); return undefined }
    const timers = [], ivs = []
    let alive = true, n = 0
    const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn() }, ms); timers.push(t) }
    const aim = (center, radius, height, fov) => rigRef.current?.orbit({ center: toWorld([0, 0, center]), radius, height, speed: (6 * Math.PI) / 180, fov, ...SWING })
    const nextStep = () => {
      const total = BASE_OBJECTS.length + SHOWCASE_PIECES.length, k = n++ % total
      if (k < BASE_OBJECTS.length) {
        const it = BASE_OBJECTS[k], t0 = performance.now()
        fallStore.set('showcase', { t0: sceneClock.t, dy0: 6 })
        setShown([baseObject(it, it.morph?.from)]); onShow?.({ kind: 'obj', cat: it.cat, type: it.type })
        aim(it.cz, it.r * 2.6, it.cz + it.r * 0.8, 40)
        if (it.morph) ivs.push(setInterval(() => setShown([baseObject(it, it.morph.from + (it.morph.to - it.morph.from) * Math.min(1, (performance.now() - t0) / (OBJ_MS * 0.9)))]), 70))
        later(() => { ivs.splice(0).forEach(clearInterval); nextStep() }, OBJ_MS)
      } else {
        const pc = SHOWCASE_PIECES[k - BASE_OBJECTS.length], log = pc.log, tot = log.entries.length
        const scale = log.durationMs > 0 ? PIECE_BUILD_MS / log.durationMs : 0
        let list = [], i = 0
        setShown([]); onShow?.({ kind: 'piece', id: pc.id, counts: {}, n: 0, total: tot })
        aim(pc.cam.cz, pc.cam.r, pc.cam.h, pc.cam.fov)
        later(() => {
          const t0 = performance.now()
          ivs.push(setInterval(() => {
            const el = performance.now() - t0, before = list
            while (i < tot && log.entries[i].ms * scale <= el) { list = applyOps(list, log.entries[i].ops); i++ }
            if (list === before) return
            const old = new Set(before.map((o) => o.id)), counts = {}
            for (const o of list) { if (!old.has(o.id)) fallStore.set(o.id, { t0: sceneClock.t, dy0: 9 + Math.random() * 4 }); counts[o.type] = (counts[o.type] ?? 0) + 1 }
            setShown(list); onShow?.({ kind: 'piece', id: pc.id, counts, n: i, total: tot })
            if (i >= tot) { ivs.splice(0).forEach(clearInterval); later(nextStep, PIECE_HOLD_MS) }
          }, 60))
        }, 700)
      }
    }
    nextStep()
    return () => { alive = false; timers.forEach(clearTimeout); ivs.forEach(clearInterval) }
  }, [showing, onShow])

  // «Tus acciones»: el avatar hace una acción tras otra (caminar, trotar, correr, ir sigiloso, saltar, saludar, girarse hacia su compañero, seguir una
  // ruta, cuatro gestos, agacharse y una patada y un golpe hechos con posturas). Las de la marcha las calcula el motor; los gestos y los golpes son
  // cadenas de posturas. Cada una empieza desde el centro, quieta y con la postura base.
  useEffect(() => {
    if (!acting) return undefined
    const timers = []
    let alive = true, n = 0
    const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn() }, ms); timers.push(t) }
    const ME = 'presenter', FR = 'friend'
    const rest = { avatarX: 0, avatarY: 0, avatarYaw: 0, walking: false, routing: false, turnTo: null, waving: false, jump: 0, route: [], routeI: 0, ...poseToPatch({}) }
    const walkAct = (gait, speed, ms) => ({ key: gait, group: 'proc', ms, go: () => patchAv(ME, { route: RING(5.5, 6, -90), routeI: 0, routeLoop: true, routing: true, walking: true, gait, walkSpeed: speed }) })
    const seqAct = (key, seq) => ({ key, group: 'seq', ms: 2600, go: () => { seq.steps.forEach((s, i) => later(() => patchAv(ME, postureToPatch({ pose: { sp: 3, ...s.pose } })), seq.steps.slice(0, i).reduce((a, q) => a + q.hold, 0))) } })
    const gestAct = (key, ms = 2000) => ({ key, group: 'gesture', ms, go: () => gRef.current.run(ME, key) })
    const ACTIONS = [
      walkAct('walk', 1, 4200), walkAct('jog', 1.1, 3600), walkAct('run', 1, 3400), walkAct('sneak', 1, 3800),
      { key: 'jump', group: 'proc', ms: 3000, go: () => { patchAv(ME, { jump: Date.now() }); later(() => patchAv(ME, { jump: Date.now() }), 1300) } },
      { key: 'wave', group: 'proc', ms: 2800, go: () => patchAv(ME, { waving: true, waveMode: 'ciclos', waveCycles: 3 }) },
      { key: 'turn', group: 'proc', ms: 2400, go: () => patchAv(ME, { turnTo: { x: 7, y: 1.5 } }) },
      { key: 'route', group: 'proc', ms: 6500, go: () => patchAv(ME, { route: [{ x: -5, y: 3 }, { x: -2, y: -5 }, { x: 4, y: -4 }, { x: 5, y: 4 }, { x: 0, y: 0 }], routeI: 0, routeLoop: false, routing: true, walking: true, gait: 'walk', walkSpeed: 1.4 }) },
      gestAct('bow', 2300), gestAct('nod', 1700), gestAct('shake', 1700), gestAct('point', 2300),
      { key: 'crouch', group: 'gesture', ms: 2300, go: () => { gRef.current.run(ME, 'crouch'); later(() => gRef.current.run(ME, 'rise'), 1400) } },
      seqAct('kick', ACTION_SEQS.kick), seqAct('punch', ACTION_SEQS.punch),
    ]
    const step = () => {
      const act = ACTIONS[n++ % ACTIONS.length]
      gRef.current.cancel(ME)
      patchAv(ME, rest); patchAv(FR, { turnTo: { x: 0, y: 0 } })
      onShow?.({ kind: 'action', key: act.key, group: act.group })
      later(act.go, 350)
      later(step, act.ms)
    }
    patchAv(FR, { turnTo: { x: 0, y: 0 } })
    step()
    return () => { alive = false; timers.forEach(clearTimeout); gRef.current.cancel(ME) }
  }, [acting, onShow, patchAv])

  // «Tus posturas»: un avatar con ropa deportiva toma, una tras otra, las posturas hechas (base, karate, golpes, patadas y pasos de baile);
  // el rótulo dice cuál es y cuáles son sus ángulos principales. La rapidez de llegada es la de cada postura (o 2,5 si no trae).
  useEffect(() => {
    if (!posing) return undefined
    let n = 0
    const step = () => {
      const it = POSE_SHOW[n++ % POSE_SHOW.length]
      setCast((l) => l.map((e) => ({ ...e, a: { ...e.a, garmentP: {}, ...OUTFIT_PRESETS.Deporte, ...postureToPatch({ pose: { sp: 2.5, ...it.pose } }) } })))
      onShow?.({ kind: 'pose', fam: it.fam, name: it.name, key: it.key, step: it.step, of: it.of, joints: mainJoints(it.pose) })
    }
    step()
    const t = setInterval(step, POSE_MS)
    return () => clearInterval(t)
  }, [posing, onShow])

  // «Tus coreografías»: una coreografía tras otra (CHOREOS). La kata: los cuatro avatares de su escena hacen a la vez la misma secuencia (cada paso con su
  // tiempo y, si lleva, su cara). Los bailes: cada bailarín repite la secuencia de su baile (con retraso si es un canon) mientras dure. La cámara salta
  // entre los encuadres de la escena. Al acabar se avisa (`onChorDone`) y Home pasa a la siguiente, cambiando de escena si hace falta.
  useEffect(() => {
    if (!dancing || chor.scene !== HOME_SCENES[idx].id) return undefined   // la escena de esa coreografía aún no está puesta
    const timers = []
    let alive = true
    const later = (fn, ms) => { const t = setTimeout(() => { if (alive) fn() }, ms); timers.push(t) }
    const shots = sc.camera?.shots ?? []
    const fly = (sh) => rigRef.current?.flyTo({ pos: toWorld(sh.pos), target: toWorld(sh.target), fov: sh.fov }, 1600)
    let dur
    if (chor.id === 'kata') {
      const seq = sc.kata
      if (!seq) return undefined
      dur = seq.steps.reduce((a, s) => a + s.hold, 0)
      setCast(sc.cast)
      sc.cast.forEach((e) => {
        const steps = placeSteps(seq.steps, 0, { x: e.a.avatarX, y: e.a.avatarY, yaw: e.a.avatarYaw })   // la secuencia es relativa: cada avatar la hace desde su sitio
        let i = 0
        const go = () => {
          const st = steps[i]
          setCast((l) => l.map((q) => (q.id !== e.id ? q : { ...q, a: { ...q.a, ...postureToPatch(st) }, emo: st.emotion ? { ...q.emo, emotionId: st.emotion.id, intensity: st.emotion.intensity, pose: st.emotion.pose } : q.emo })))
          if (e.id === 'h1') onShow?.({ kind: 'dance', chor: 'kata', name: st.name, n: i + 1, total: steps.length })
          if (++i < steps.length) later(go, st.hold)
        }
        go()
      })
    } else {
      dur = chor.dur
      const dancers = chor.dancers.map(([key, , x, y], k) => buildDancer(key, x, y, randomOutfit, 'd' + (k + 1)))
      setCast(dancers)
      chor.dancers.forEach(([, dance, , , delay], k) => {
        const seq = DANCES[dance]
        let t = delay, i = 0
        while (t < dur) {
          const st = seq.steps[i % seq.steps.length], at = t, idxStep = i % seq.steps.length
          later(() => {
            setCast((l) => l.map((q) => (q.id !== 'd' + (k + 1) ? q : { ...q, a: { ...q.a, ...postureToPatch({ pose: { sp: 3, ...st.pose } }) } })))
            if (k === 0) onShow?.({ kind: 'dance', chor: chor.id, name: [...new Set(chor.dancers.map((q) => q[1]))].join(' · '), n: idxStep + 1, total: seq.steps.length })
          }, at)
          t += st.holdMs; i++
        }
      })
      later(() => setCast((l) => l.map((q) => ({ ...q, a: { ...q.a, ...poseToPatch({}) } }))), dur)
    }
    if (shots[0]) { rigRef.current?.orbit(null); rigRef.current?.set({ pos: toWorld(shots[0].pos), target: toWorld(shots[0].target), fov: shots[0].fov }) }
    const cuts = Math.max(2, Math.round(dur / KATA_SHOT_MS))
    for (let k = 1; k < cuts; k++) later(() => fly(shots[k % Math.min(shots.length, 4)] ?? shots[0]), (k * dur) / cuts)
    later(() => shots[0] && fly(shots[0]), dur + 300)
    later(() => onChorDone?.(), dur + KATA_PAUSE_MS)
    return () => { alive = false; timers.forEach(clearTimeout) }
  }, [dancing, sc, idx, chor, onShow, onChorDone])

  // «Tus historias»: la cámara cambia de toma cada pocos segundos, con un golpe de zoom
  useEffect(() => {
    if (topic !== 'stories') return undefined
    const d = HOME_SCENES[idx].cam, shots = [[0.9, 0.8, 40], [1.2, 1.3, 48], [0.8, 0.7, 38], [1, 1.1, 44]]
    let n = 0
    const t = setInterval(() => {
      const rig = rigRef.current; if (!rig) return
      const [kr, kh, fov] = shots[n++ % shots.length], c = toWorld(d.c)
      rig.orbit({ center: c, radius: d.r * kr, height: d.h * kh, speed: ((n % 2 ? 1 : -1) * Math.abs(d.s) * 1.6 * Math.PI) / 180, fov })
      rig.punch(-7, 420)
    }, 3300)
    return () => clearInterval(t)
  }, [topic, idx])

  const onPatch = patchAv
  return (
    <div className="home-stage" aria-hidden="true">
      <Stage cast={cast} selectedId={null} onPatch={onPatch} rigRef={rigRef} showHelpers={false} showRing={false}
        backdrop={sc.backdrop} stage={sc.stage} bgColor={sc.bgColor} background={sc.background} floor={sc.floor} light={sc.light}
        objects={showing ? shown : building ? built2 : sc.objects} wild={null} loadRev={idx} viewMode="full" grounded noGravity={building || showing} />
    </div>
  )
}

function AuthForm({ mode, t, lang, google, resetToken, onMode, onBack, onDone }) {
  const [name, setName] = useState(''), [email, setEmail] = useState(''), [pass, setPass] = useState(''), [pass2, setPass2] = useState('')
  const [accept, setAccept] = useState(false)
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false)
  const reg = mode === 'register', forgot = mode === 'forgot', reset = mode === 'reset'
  const submit = async (e) => {
    e.preventDefault()
    if (forgot) {
      if (!EMAIL_RE.test(email.trim())) return setErr('errEmail')
      setErr(''); setBusy(true)
      const r = await forgotPassword(email.trim())
      setBusy(false)
      if (r.ok) setSent(true); else setErr({ wait: 'errWait', net: 'errNet', email: 'errEmail' }[r.error] ?? 'errServer')
      return
    }
    if (reset) {
      if (pass.length < MIN_PASS) return setErr('errPass')
      if (pass !== pass2) return setErr('errSame')
      setErr(''); setBusy(true)
      const r = await resetPassword(resetToken, pass)
      setBusy(false)
      if (r.ok) { setPass(''); setPass2(''); setSent(true) } else setErr({ badLink: 'errResetLink', pass: 'errPass', wait: 'errWait', net: 'errNet' }[r.error] ?? 'errServer')
      return
    }
    if (reg) {
      if (!NAME_RE.test(name)) return setErr('errName')
      if (!EMAIL_RE.test(email.trim())) return setErr('errEmail')
      if (pass.length < MIN_PASS) return setErr('errPass')
      if (pass !== pass2) return setErr('errSame')
      if (!accept) return setErr('errTerms')
    } else if ((!NAME_RE.test(name.trim()) && !EMAIL_RE.test(name.trim())) || !pass) return setErr('errCreds')
    setErr(''); setBusy(true)
    const r = await (reg ? register(name, email.trim(), pass) : login(name.trim(), pass))
    setBusy(false)
    if (r.ok) onDone({ mode: 'player', code: r.ok.codigo, name: r.ok.nombre, email: r.ok.correo, verified: r.ok.verificado })
    else setErr({ creds: 'errCreds', taken: 'errTaken', takenMail: 'errTakenMail', name: 'errName', email: 'errEmail', pass: 'errPass', terms: 'errTerms', wait: 'errWait', net: 'errNet' }[r.error] ?? 'errServer')
  }
  if ((forgot || reset) && sent) {
    return (
      <div className="home-card">
        <h2>{t(forgot ? 'forgotTitle' : 'resetTitle')}</h2>
        <p className="home-note" role="status">{t(forgot ? 'forgotSent' : 'resetDone')}</p>
        <button type="button" className="home-btn primary" onClick={() => onMode('login')}>{t('enter')}</button>
      </div>
    )
  }
  return (
    <form className="home-card" onSubmit={submit} noValidate>
      <button type="button" className="home-link" onClick={onBack}>{t('back')}</button>
      <h2>{t(reg ? 'registerTitle' : forgot ? 'forgotTitle' : reset ? 'resetTitle' : 'loginTitle')}</h2>
      {forgot && <p className="home-note">{t('forgotNote')}</p>}
      {!forgot && !reset && <label>{t(reg ? 'name' : 'nameOrEmail')}<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={reg ? 24 : 254} autoFocus /></label>}
      {(reg || forgot) && <label>{t('email')}<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" maxLength={254} autoFocus={forgot} /></label>}
      {!forgot && <label>{t(reset ? 'newPassword' : 'password')}<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={reg || reset ? 'new-password' : 'current-password'} autoFocus={reset} /></label>}
      {(reg || reset) && <label>{t('password2')}<input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" /></label>}
      {reg && <p className="home-note">{t('registerNote')}</p>}
      {reg && <label className="home-check"><input type="checkbox" checked={accept} onChange={(e) => setAccept(e.target.checked)} /> <span>{t('acceptPre')} <a href={legalUrl('condiciones', lang)} target="_blank" rel="noopener">{t('terms')}</a> {t('acceptAnd')} <a href={legalUrl('privacidad', lang)} target="_blank" rel="noopener">{t('privacy')}</a></span></label>}
      {err && <p className="home-err" role="alert">{t(err)}</p>}
      <button className="home-btn primary" type="submit" disabled={busy}>{busy ? t('working') : t(reg ? 'create' : forgot ? 'forgotSend' : reset ? 'resetSave' : 'enter')}</button>
      {mode === 'login' && <button type="button" className="home-link" onClick={() => onMode('forgot')}>{t('forgotLink')}</button>}
      {(mode === 'login' || reg) && google && <GoogleButton clientId={google} t={t} lang={lang} onDone={onDone} />}
    </form>
  )
}

/** El nombre de un paso de la kata sin el número, con las pocas palabras en español traducidas (los términos japoneses se dejan como están). */
function techName(name, lang) {
  let n = name.replace(/^\d+\s+/, '')
  for (const [es, tr] of tr_words(lang)) n = n.replace(es, tr)
  return n
}
const tr_words = (lang) => trKey('kataWords', lang)

export default function Home({ onEnter, notice, onDismissNotice, resetToken }) {
  const { lang, setLang, t } = useLang()
  const [gl3d, setGl3d] = useState(hasWebGL)   // false: sin WebGL (o el 3D falló): fondo fijo, sin fundidos ni cambio de escena
  const [loaded, setLoaded] = useState(false)   // la primera escena ya está lista
  const [idx, setIdx] = useState(0)
  const [fade, setFade] = useState(true)   // empieza tapado y se descubre cuando la primera escena está lista
  const [view, setView] = useState(resetToken ? 'reset' : 'menu')   // menu | login | register | forgot | reset (enlace del correo)
  const [build, setBuild] = useState({ n: 0, total: 1 })   // avance del plano que se ejecuta en «Tus mundos»
  const [act, setAct] = useState(0)        // acto de «Tu avatar» que se está enseñando
  const [chorIdx, setChorIdx] = useState(0)   // coreografía en curso de «Tus coreografías» (CHOREOS)
  const chorRef = useRef(0)
  const [show, setShow] = useState(null)    // lo que enseña «Tus objetos»: { kind: 'obj', cat, type } o { kind: 'piece', id, counts, n, total }
  const [topic, setTopic] = useState(null)   // null o una de TOPICS: la exposición de la tarjeta elegida
  const [info, setInfo] = useState(undefined)   // respuesta de /api/salud; null = sin servidor; undefined = aún no se sabe
  const timer = useRef(0), readyTimer = useRef(0)

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { let on = true; serverInfo().then((i) => on && setInfo(i)); return () => { on = false } }, [])

  const go = useCallback((n) => {   // fundido a negro, cambio de escena, fundido de vuelta
    clearTimeout(timer.current); setFade(true)
    timer.current = setTimeout(() => setIdx(n), FADE_MS)
  }, [])
  const ready = useCallback(() => { clearTimeout(readyTimer.current); readyTimer.current = setTimeout(() => { setFade(false); setLoaded(true) }, 250) }, [])
  /** Termina una coreografía: pasa a la siguiente (la última da la vuelta a la primera) y, si es de otra escena, hace el fundido. */
  const onChorDone = useCallback(() => {
    const cur = chorRef.current, nx = (cur + 1) % CHOREOS.length
    chorRef.current = nx
    if (CHOREOS[nx].scene !== CHOREOS[cur].scene) go(HOME_SCENES.findIndex((s) => s.id === CHOREOS[nx].scene))
    setChorIdx(nx)
  }, [go])
  const pick = (k) => {   // elegir una tarjeta (o volver al inicio con la misma); algunas fijan la escena
    const next = topic === k ? null : k
    setTopic(next); setView('menu')
    if (next === 'dance') { chorRef.current = 0; setChorIdx(0) }
    const want = next === 'workshop' ? WORKSHOP_SCENE : next === 'stories' ? STORY_SCENE : next === 'avatar' || next === 'objects' || next === 'poses' || next === 'actions' ? STUDIO_SCENE : next === 'dance' ? KATA_SCENE : topic === 'avatar' || topic === 'objects' || topic === 'dance' || topic === 'poses' || topic === 'actions' ? 0 : null
    if (want != null && want !== idx) go(want)
  }
  useEffect(() => {
    if (topic === 'workshop' || topic === 'stories' || topic === 'avatar' || topic === 'objects' || topic === 'dance' || topic === 'poses' || topic === 'actions') return undefined   // estos temas se quedan en su escena
    if (!gl3d) return undefined
    const iv = setInterval(() => go((idx + 1) % VISIBLE_SCENES.length), TOPIC_MS[topic] ?? SCENE_MS)
    return () => clearInterval(iv)
  }, [idx, go, topic, gl3d])
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(readyTimer.current) }, [])

  // el modo administrador: lo abre el servidor (AVATAR3D_ADMIN=1); sin servidor solo en desarrollo o con el archivo abierto en local
  const adminOpen = info ? info.admin === true : info === null && (import.meta.env.DEV || location.protocol === 'file:')
  const lines = t('tagline')
  const tp = topic ? t('topics')[topic] : null

  return (
    <div className={'home' + (view === 'menu' ? '' : ' form-open') + (topic ? ' topic-open topic-' + topic : '')}>
      {gl3d
        ? <SafeBackdrop onFail={() => setGl3d(false)}><Backdrop idx={idx} topic={topic} chor={CHOREOS[chorIdx]} onChorDone={onChorDone} onReady={ready} onAct={setAct} onBuild={setBuild} onShow={setShow} /></SafeBackdrop>
        : <div className="home-stage static" aria-hidden="true" />}
      <div className="home-shade" />
      {topic === 'worlds' && <div className="home-acts build" aria-hidden="true"><span className="on">{t('building')} · {build.n} / {build.total}</span><i style={{ width: `${Math.round((build.n / build.total) * 100)}%` }} /></div>}
      {topic === 'actions' && show?.kind === 'action' && (
        <div className="home-acts show" aria-hidden="true">
          <small>{t('actionGroups')[show.group]}</small>
          <span className="on">{t('actionNames')[show.key]}</span>
        </div>
      )}
      {topic === 'poses' && show?.kind === 'pose' && (
        <div className="home-acts show" aria-hidden="true">
          <small>{t('poseFams')[show.fam]}{show.step ? ` · ${show.step}` : ''}</small>
          <span className="on">{show.key ? t('poseNames')[show.key] : show.fam === 'dance' ? (t('danceNames')[show.name] ?? show.name) : show.name}</span>
          {show.joints.map(([k, v]) => <span key={k}>{t('joints')[k]} {v > 0 ? '+' : ''}{Math.round(v)}°</span>)}
        </div>
      )}
      {topic === 'dance' && show?.kind === 'dance' && (
        <div className="home-acts show" aria-hidden="true">
          <small>{t('choreoNames')[show.chor]} · {show.n} / {show.total}</small>
          <span className="on">{show.chor === 'kata' ? techName(show.name, lang) : show.name.split(' · ').map((d) => t('danceNames')[d] ?? d).join(' · ')}</span>
          <i style={{ width: `${Math.round((show.n / show.total) * 100)}%` }} />
        </div>
      )}
      {topic === 'objects' && show && (
        <div className="home-acts show" aria-hidden="true">
          {show.kind === 'obj' ? (<>
            <small>{t('basePart')} · {t('objCats')[show.cat]}</small>
            <span className="on">{t('objNames')[show.type]}</span>
          </>) : (<>
            <small>{t('assembling')} · {show.n} / {show.total}</small>
            <span className="on">{t('pieceNames')[show.id]}</span>
            {Object.entries(show.counts).sort((a, b) => b[1] - a[1]).map(([ty, c]) => <span key={ty}>{c} × {t('objNames')[ty] ?? ty}</span>)}
            <i style={{ width: `${Math.round((show.n / show.total) * 100)}%` }} />
          </>)}
        </div>
      )}
      {topic === 'avatar' && <div className="home-acts" aria-hidden="true">{t('acts').map((n, i) => <span key={i} className={i === act ? 'on' : ''}>{n}</span>)}</div>}
      <div className="home-bars" aria-hidden="true"><span>● REC</span></div>
      <div className={'home-fade' + (fade && gl3d ? ' on' : '')} />
      {gl3d && !loaded && <div className="home-loading" role="status">{t('loading')}</div>}

      <header className="home-top">
        <div className="home-logo"><span className="home-logo-mark" />Avatar 3D</div>
        <div className="home-langs" role="group" aria-label="Language">
          {LANGS.map(([k, short, full]) => (
            <button key={k} className={k === lang ? 'on' : ''} onClick={() => setLang(k)} title={full} aria-pressed={k === lang}>{short}</button>
          ))}
        </div>
      </header>

      {notice && (
        <p className={'home-notice ' + notice.kind} role="status">
          {t(notice.kind === 'verified' ? 'verifiedOk' : 'verifyBad')}
          <button type="button" onClick={onDismissNotice} aria-label="×">×</button>
        </p>
      )}
      <main className={'home-hero' + (view === 'menu' ? '' : ' form')}>
        {view !== 'menu' ? (
          <>
            <h1 className="home-title" key={lang}>{lines.map((l, i) => <span key={i}>{l}</span>)}</h1>
            <AuthForm key={view} mode={view} t={t} lang={lang} google={info?.google} resetToken={resetToken} onMode={setView} onBack={() => setView('menu')} onDone={onEnter} />
          </>
        ) : tp ? (
          <section className="home-topic" key={topic + lang}>
            <button className="home-link" onClick={() => pick(topic)}>{t('home')}</button>
            <div className="home-kicker">{t('feat' + (TOPICS.indexOf(topic) + 1) + 't')}{topic === 'workshop' && <em>{t('soon')}</em>}</div>
            <h2>{tp.head}</h2>
            <p className="home-intro">{tp.intro}</p>
            <ul>{tp.points.map((p, i) => <li key={i} style={{ animationDelay: `${0.15 + i * 0.12}s` }}>{p}</li>)}</ul>
            <div className="home-actions show">
              <button className="home-btn primary" onClick={() => setView('register')}>{t('create')}</button>
              <button className="home-btn" onClick={() => setView('login')}>{t('enter')}</button>
            </div>
          </section>
        ) : (
          <>
            <h1 className="home-title" key={lang}>
              {lines.map((l, i) => <span key={i} style={{ animationDelay: `${0.15 + i * 0.22}s` }}>{l}</span>)}
            </h1>
            <p className="home-sub" key={'s' + lang}>{t('sub')}</p>
            <div className="home-actions">
              <button className="home-btn primary" onClick={() => setView('login')}>{t('enter')}</button>
              <button className="home-btn" onClick={() => setView('register')}>{t('create')}</button>
              {adminOpen && <button className="home-btn ghost" onClick={() => onEnter({ mode: 'admin' })} title={t('adminHint')}>{t('admin')}</button>}
            </div>
            {!gl3d && <p className="home-nogl" role="note">{t('noWebgl')}</p>}
          </>
        )}
      </main>

      <section className="home-feats" role="tablist" aria-label="Avatar 3D">
        {TOPICS.map((k, i) => (
          <button key={k} role="tab" aria-selected={topic === k} className={'home-feat' + (topic === k ? ' on' : '')} onClick={() => pick(k)} title={t('feat' + (i + 1))}>
            <h3>{t('feat' + (i + 1) + 't')}{k === 'workshop' && <em>{t('soon')}</em>}</h3>
            <p>{t('feat' + (i + 1))}</p>
          </button>
        ))}
      </section>

      <footer className="home-caption">
        <span className="home-cap-label">{t('now')}</span>
        <strong>{HOME_SCENES[idx].name[lang]}</strong>
        <span className="home-dots">
          {VISIBLE_SCENES.map((s, i) => (
            <button key={s.id} className={i === idx ? 'on' : ''} onClick={() => { if (i !== idx) { setTopic(null); go(i) } }} aria-label={s.name[lang]} />
          ))}
        </span>
        <span className="home-legal"><a href={legalUrl('condiciones', lang)} target="_blank" rel="noopener">{t('terms')}</a> · <a href={legalUrl('privacidad', lang)} target="_blank" rel="noopener">{t('privacy')}</a></span>
        <span className="home-ver">{t('version')}</span>
      </footer>
    </div>
  )
}
