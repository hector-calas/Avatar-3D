import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Stage from '../Stage.jsx'
import { toWorld } from '../cameras.js'
import { randomOutfit } from '../scriptActions.js'
import { SHAPES, getShapeW } from '../headShapes.js'
import { OUTFIT_PRESETS } from '../clothes.js'
import { STANCES } from '../stances.js'
import { poseToPatch } from '../state/avatarState.js'
import { EMOTIONS, emotionPose } from '../emotions.js'
import { applyOps } from '../buildLog.js'
import { fallStore } from '../fallStore.js'
import { sceneClock } from '../sceneClock.js'
import { LANGS, useLang } from '../i18n.js'
import { NAME_RE, MIN_PASS, serverInfo, register, login } from '../state/account.js'
import { HOME_SCENES, VISIBLE_SCENES, buildHomeScene, buildPresenter } from './homeScenes.js'
import './home.css'

// Página de inicio (spec: docs/transversal/pagina_de_inicio.md): detrás, el propio motor del juego enseña seis escenarios
// con avatares paseando y la cámara girando; delante, el título, las entradas (entrar, crear cuenta y, si el servidor lo
// permite, el modo administrador) y el selector de idioma. Cada SCENE_MS se pasa a otra escena con un fundido.
// Las cuatro tarjetas de abajo son una exposición: cada una cambia el texto y también lo que hace el escenario de detrás
// (un avatar que cambia de cara, escenarios que pasan deprisa, tomas de cámara con bandas de cine, un taller).

const SCENE_MS = 17000, FADE_MS = 700
const TOPICS = ['avatar', 'worlds', 'stories', 'workshop']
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

/** El escenario vivo de detrás. Es solo decoración: sin ratón ni ayudas. `topic` cambia qué enseña (ver arriba). */
function Backdrop({ idx, topic, onReady, onAct, onBuild }) {
  const rigRef = useRef(null), lastIdx = useRef(null)
  const built = useMemo(() => HOME_SCENES.map((d) => buildHomeScene(d, randomOutfit)), [])
  const presenter = useMemo(() => buildPresenter(randomOutfit), [])
  const sc = built[idx]
  const [cast, setCast] = useState(sc.cast)
  const lookingAtAvatar = topic === 'avatar'
  const building = topic === 'worlds'
  const [built2, setBuilt2] = useState([])   // «Tus mundos»: los objetos que el plano lleva puestos hasta ahora

  // al cambiar de escena o de tema: reparto nuevo y cámara colocada en su órbita
  useEffect(() => {
    setCast(lookingAtAvatar ? [presenter] : building ? [] : sc.cast)
    const d = lookingAtAvatar ? FACE_CAM : building ? (() => { const R = Math.max(30, sc.floor?.params?.size ?? 40); return { ...HOME_SCENES[idx].cam, r: R * 1.45, h: R * 0.85, fov: 44, c: [0, 0, 0] } })() : HOME_SCENES[idx].cam   // construyendo: vista alta y abierta
    const wide = 1
    let raf = 0, tries = 0
    const done = () => { if (lastIdx.current !== idx) { lastIdx.current = idx; onReady?.() } }   // avisa solo al cambiar de escena (no al cambiar de tema)
    const place = () => {   // el lienzo 3D tarda un instante en montarse: se reintenta hasta tener la cámara (máx. ~3 s)
      const rig = rigRef.current
      if (!rig) { if (tries++ < 180) raf = requestAnimationFrame(place); else done(); return }
      const c = toWorld(d.c), ph = lookingAtAvatar ? 0 : Math.random() * Math.PI * 2, r = d.r * wide, h = d.h * (wide > 1 ? 1.35 : 1)
      rig.set({ pos: [c[0] + Math.sin(ph) * r, h, c[2] + Math.cos(ph) * r], target: c, fov: d.fov })
      rig.orbit({ center: c, radius: r, height: h, speed: (d.s * Math.PI) / 180, fov: d.fov, ...(lookingAtAvatar ? SWING : {}) })
      done()
    }
    place()
    return () => cancelAnimationFrame(raf)
  }, [idx, sc, topic, lookingAtAvatar, building, presenter, onReady])

  // de vez en cuando, alguien saluda
  useEffect(() => {
    if (lookingAtAvatar) return undefined
    const t = setInterval(() => setCast((l) => {
      if (!l.length) return l
      const k = Math.floor(Math.random() * l.length)
      return l.map((e, i) => (i === k ? { ...e, a: { ...e.a, waving: true, waveMode: 'ciclos', waveCycles: 3 } } : e))
    }), 5500)
    return () => clearInterval(t)
  }, [lookingAtAvatar])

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

  const onPatch = useCallback((id, p) => setCast((l) => l.map((e) => (e.id === id ? { ...e, a: { ...e.a, ...p } } : e))), [])
  return (
    <div className="home-stage" aria-hidden="true">
      <Stage cast={cast} selectedId={null} onPatch={onPatch} rigRef={rigRef} showHelpers={false} showRing={false}
        backdrop={sc.backdrop} stage={sc.stage} bgColor={sc.bgColor} background={sc.background} floor={sc.floor} light={sc.light}
        objects={building ? built2 : sc.objects} wild={null} loadRev={idx} viewMode="full" grounded noGravity={building} />
    </div>
  )
}

function AuthForm({ mode, t, onBack, onDone }) {
  const [name, setName] = useState(''), [pass, setPass] = useState(''), [pass2, setPass2] = useState('')
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const reg = mode === 'register'
  const submit = async (e) => {
    e.preventDefault()
    if (!NAME_RE.test(name)) return setErr('errName')
    if (pass.length < MIN_PASS) return setErr('errPass')
    if (reg && pass !== pass2) return setErr('errSame')
    setErr(''); setBusy(true)
    const r = await (reg ? register : login)(name, pass)
    setBusy(false)
    if (r.ok) onDone({ mode: 'player', code: r.ok.codigo, name: r.ok.nombre })
    else setErr({ creds: 'errCreds', taken: 'errTaken', name: 'errName', wait: 'errWait', net: 'errNet' }[r.error] ?? 'errServer')
  }
  return (
    <form className="home-card" onSubmit={submit} noValidate>
      <button type="button" className="home-link" onClick={onBack}>{t('back')}</button>
      <h2>{t(reg ? 'registerTitle' : 'loginTitle')}</h2>
      <label>{t('name')}<input value={name} onChange={(e) => setName(e.target.value)} autoComplete="username" maxLength={24} autoFocus /></label>
      <label>{t('password')}<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete={reg ? 'new-password' : 'current-password'} /></label>
      {reg && <label>{t('password2')}<input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} autoComplete="new-password" /></label>}
      {reg && <p className="home-note">{t('registerNote')}</p>}
      {err && <p className="home-err" role="alert">{t(err)}</p>}
      <button className="home-btn primary" type="submit" disabled={busy}>{busy ? t('working') : t(reg ? 'create' : 'enter')}</button>
    </form>
  )
}

export default function Home({ onEnter }) {
  const { lang, setLang, t } = useLang()
  const [idx, setIdx] = useState(0)
  const [fade, setFade] = useState(true)   // empieza tapado y se descubre cuando la primera escena está lista
  const [view, setView] = useState('menu')   // menu | login | register
  const [build, setBuild] = useState({ n: 0, total: 1 })   // avance del plano que se ejecuta en «Tus mundos»
  const [act, setAct] = useState(0)        // acto de «Tu avatar» que se está enseñando
  const [topic, setTopic] = useState(null)   // null o una de TOPICS: la exposición de la tarjeta elegida
  const [info, setInfo] = useState(undefined)   // respuesta de /api/salud; null = sin servidor; undefined = aún no se sabe
  const timer = useRef(0), readyTimer = useRef(0)

  useEffect(() => { document.documentElement.lang = lang }, [lang])
  useEffect(() => { let on = true; serverInfo().then((i) => on && setInfo(i)); return () => { on = false } }, [])

  const go = useCallback((n) => {   // fundido a negro, cambio de escena, fundido de vuelta
    clearTimeout(timer.current); setFade(true)
    timer.current = setTimeout(() => setIdx(n), FADE_MS)
  }, [])
  const ready = useCallback(() => { clearTimeout(readyTimer.current); readyTimer.current = setTimeout(() => setFade(false), 250) }, [])
  const pick = (k) => {   // elegir una tarjeta (o volver al inicio con la misma); algunas fijan la escena
    const next = topic === k ? null : k
    setTopic(next); setView('menu')
    const want = next === 'workshop' ? WORKSHOP_SCENE : next === 'stories' ? STORY_SCENE : next === 'avatar' ? STUDIO_SCENE : topic === 'avatar' ? 0 : null
    if (want != null && want !== idx) go(want)
  }
  useEffect(() => {
    if (topic === 'workshop' || topic === 'stories' || topic === 'avatar') return undefined   // estos temas se quedan en su escena
    const iv = setInterval(() => go((idx + 1) % VISIBLE_SCENES.length), TOPIC_MS[topic] ?? SCENE_MS)
    return () => clearInterval(iv)
  }, [idx, go, topic])
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(readyTimer.current) }, [])

  // el modo administrador: lo abre el servidor (AVATAR3D_ADMIN=1); sin servidor solo en desarrollo o con el archivo abierto en local
  const adminOpen = info ? info.admin === true : info === null && (import.meta.env.DEV || location.protocol === 'file:')
  const lines = t('tagline')
  const tp = topic ? t('topics')[topic] : null

  return (
    <div className={'home' + (view === 'menu' ? '' : ' form-open') + (topic ? ' topic-open topic-' + topic : '')}>
      <Backdrop idx={idx} topic={topic} onReady={ready} onAct={setAct} onBuild={setBuild} />
      <div className="home-shade" />
      {topic === 'worlds' && <div className="home-acts build" aria-hidden="true"><span className="on">{t('building')} · {build.n} / {build.total}</span><i style={{ width: `${Math.round((build.n / build.total) * 100)}%` }} /></div>}
      {topic === 'avatar' && <div className="home-acts" aria-hidden="true">{t('acts').map((n, i) => <span key={i} className={i === act ? 'on' : ''}>{n}</span>)}</div>}
      <div className="home-bars" aria-hidden="true"><span>● REC</span></div>
      <div className={'home-fade' + (fade ? ' on' : '')} />

      <header className="home-top">
        <div className="home-logo"><span className="home-logo-mark" />Avatar 3D</div>
        <div className="home-langs" role="group" aria-label="Language">
          {LANGS.map(([k, short, full]) => (
            <button key={k} className={k === lang ? 'on' : ''} onClick={() => setLang(k)} title={full} aria-pressed={k === lang}>{short}</button>
          ))}
        </div>
      </header>

      <main className={'home-hero' + (view === 'menu' ? '' : ' form')}>
        {view !== 'menu' ? (
          <>
            <h1 className="home-title" key={lang}>{lines.map((l, i) => <span key={i}>{l}</span>)}</h1>
            <AuthForm key={view} mode={view} t={t} onBack={() => setView('menu')} onDone={onEnter} />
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
          </>
        )}
      </main>

      <section className="home-feats" role="tablist" aria-label="Avatar 3D">
        {TOPICS.map((k, i) => (
          <button key={k} role="tab" aria-selected={topic === k} className={'home-feat' + (topic === k ? ' on' : '')} onClick={() => pick(k)}>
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
        <span className="home-ver">{t('version')}</span>
      </footer>
    </div>
  )
}
