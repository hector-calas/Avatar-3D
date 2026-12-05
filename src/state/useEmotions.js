import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { EMOTIONS, NEUTRAL, clampParam, emotionPose } from '../emotions.js'
import { readJson, writeJson } from './storage.js'

const KEY = 'face3d.customEmotions'
export const roundPose = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, Math.round(v * 100) / 100]))

/** Pose facial válida a partir de un objeto cualquiera: ignora las claves desconocidas y recorta los valores. */
export function sanitizePose(obj) {
  const next = { ...NEUTRAL }
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj)) if (k in NEUTRAL && typeof v === 'number') next[k] = clampParam(k, v)
  }
  return next
}

/** Pose facial (15 parámetros), emoción activa, reacciones temporizadas y emociones propias. */
export function useEmotions() {
  const [pose, setPose] = useState(NEUTRAL)
  const [emotionId, setEmotionId] = useState('neutral')
  const [intensity, setIntensity] = useState(1)
  const [speaking, setSpeaking] = useState(false)
  const [custom, setCustom] = useState(() => readJson(KEY, {}))
  const [running, setRunning] = useState(null)
  const timers = useRef([])

  const library = useMemo(() => ({ ...EMOTIONS, ...custom }), [custom])

  const stopReaction = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
    setRunning(null)
  }, [])
  useEffect(() => stopReaction, [stopReaction])

  const applyEmotion = useCallback((id, k = intensity) => {
    const e = library[id]
    if (!e) return
    setEmotionId(id)
    setPose(emotionPose(e, k))
  }, [library, intensity])

  const pickEmotion = (id) => { stopReaction(); applyEmotion(id) }
  const changeIntensity = (k) => { setIntensity(k); if (emotionId) applyEmotion(emotionId, k) }

  const setParam = (key, v) => {
    stopReaction()
    setEmotionId(null)
    setPose((p) => ({ ...p, [key]: clampParam(key, v) }))
  }

  /** Sustituye la pose completa (ignora las claves desconocidas). */
  const loadPose = (obj) => {
    stopReaction(); setEmotionId(null); setPose(sanitizePose(obj))
  }

  /** Cambia solo las partes indicadas del estado facial ({ pose, emotionId, intensity, speaking }), sin parar nada. */
  const setFace = (f) => {
    if ('pose' in f) setPose(f.pose)
    if ('emotionId' in f) setEmotionId(f.emotionId)
    if ('intensity' in f) setIntensity(f.intensity)
    if ('speaking' in f) setSpeaking(!!f.speaking)
  }

  /** Pone el estado facial completo de otro avatar (al cambiar de avatar seleccionado). */
  const restore = ({ pose: p, emotionId: id, intensity: k, speaking: sp }) => {
    stopReaction(); setPose(p ?? NEUTRAL); setEmotionId(id ?? null); setIntensity(k ?? 1); setSpeaking(!!sp)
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

  const saveCustom = (name) => {
    const label = name.trim()
    if (!label) return
    const id = 'custom-' + label.toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-')
    const next = { ...custom, [id]: { label, pose: roundPose(pose) } }
    setCustom(next); writeJson(KEY, next); setEmotionId(id)
  }

  const deleteCustom = (id) => {
    const next = { ...custom }
    delete next[id]
    setCustom(next); writeJson(KEY, next)
    if (emotionId === id) setEmotionId(null)
  }

  /** Vuelve a la expresión neutra. */
  const resetEmotion = () => {
    stopReaction()
    setEmotionId('neutral'); setPose(NEUTRAL); setIntensity(1); setSpeaking(false)
  }

  return {
    pose, emotionId, intensity, speaking, setSpeaking, running, library,
    stopReaction, applyEmotion, pickEmotion, changeIntensity, setParam, loadPose,
    runReaction, saveCustom, deleteCustom, resetEmotion, setEmotionId, setIntensity, restore, setFace,
  }
}
