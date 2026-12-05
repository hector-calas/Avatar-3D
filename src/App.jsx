import { useState } from 'react'
import { Accordion } from './ui/Section.jsx'
import Stage, { VIEW_ORDER, VIEW_LABEL } from './Stage.jsx'
import { STAGES, DEFAULT_STAGE } from './SceneBackground.jsx'
import { defaultBackground } from './backgrounds.js'
import { defaultFloor } from './floors.js'
import { LIGHT_DEFAULT } from './lights.js'
import FileMenu from './panels/FileMenu.jsx'
import FaceTab from './panels/FaceTab.jsx'
import BodyTab from './panels/BodyTab.jsx'
import ClothesTab from './panels/ClothesTab.jsx'
import SceneTab from './panels/SceneTab.jsx'
import ObjectsTab from './panels/ObjectsTab.jsx'
import EmotionsPanel from './panels/EmotionsPanel.jsx'
import PosturesPanel from './panels/PosturesPanel.jsx'
import PositionPanel from './panels/PositionPanel.jsx'
import { useAvatar, serializeAvatar, parseAvatar } from './state/avatarState.js'
import { useEmotions, roundPose } from './state/useEmotions.js'
import { useStepPlayer } from './state/useStepPlayer.js'
import { randomAvatar } from './state/randomize.js'
import { useSequence } from './state/sequenceState.js'
import { postureToPatch } from './state/postureFile.js'
import SequencePanel from './panels/SequencePanel.jsx'
import { downloadJson, readJsonFile } from './state/storage.js'

const LEFT_TABS = [['rostro', 'Rostro'], ['body2', 'Cuerpo'], ['clothes', 'Ropa'], ['scene', 'Escena'], ['objects', 'Objetos']]
const RIGHT_TABS = [['emociones', 'Emociones'], ['posturas', 'Posturas'], ['posicion', 'Posición'], ['secuencias', 'Secuencias']]

function Tabs({ tabs, value, onPick }) {
  return (
    <div className="tabs" role="tablist">
      {tabs.map(([id, label]) => (
        <button key={id} role="tab" aria-selected={value === id}
          className={'tab' + (value === id ? ' on' : '')} onClick={() => onPick(id)}>
          {label}
        </button>
      ))}
    </div>
  )
}

export default function App() {
  const { a, S, patch, reset, applyPose } = useAvatar()
  const emo = useEmotions()

  // reproducción de la secuencia de posturas
  const applyStep = (step) => patch(postureToPatch(step))
  const sequence = useSequence()                                  // secuencia de posturas que se edita
  const seqPlayer = useStepPlayer(applyStep)
  const stopSequences = () => seqPlayer.stop()

  const [viewMode, setViewMode] = useState('full')
  const [stage, setStage] = useState(DEFAULT_STAGE)       // escenario: lo que hay en el espacio 3D
  const [backdrop, setBackdrop] = useState('dark')         // fondo: lo que se ve detrás
  const [bgColor, setBgColor] = useState('#3a5a8c')
  const [background, setBackground] = useState(() => defaultBackground())
  const [floor, setFloor] = useState(() => defaultFloor())   // piso: tipo + parámetros (floors.js)
  const [light, setLight] = useState(() => ({ ...LIGHT_DEFAULT }))   // iluminación (lights.js)
  const [objects, setObjects] = useState([])                // objetos del escenario (objects.js)
  const [selObj, setSelObj] = useState(null)                 // id del objeto seleccionado
  const [leftTab, setLeftTab] = useState('rostro')
  const [rightTab, setRightTab] = useState('emociones')
  const [leftOpen, setLeftOpen] = useState(true)
  const [rightOpen, setRightOpen] = useState(true)
  const [avatarName, setAvatarName] = useState('')
  const [loadError, setLoadError] = useState('')
  const [headZ, setHeadZ] = useState(0)   // altura Z de la cabeza sobre el suelo (la calcula el anclaje)

  const grounded = STAGES[stage]?.type === 'floor'
  // la escena (piso, fondo…) como un objeto, para guardarla y cargarla de una vez
  const scene = { stage, floor, backdrop, bgColor, background, light, objects }
  const loadScene = (s) => {
    setStage(s.stage); setFloor(s.floor); setBackdrop(s.backdrop); setBgColor(s.bgColor); setBackground(s.background); setLight(s.light)
    setObjects(s.objects ?? []); setSelObj(null)
  }

  const resetToBase = () => {
    stopSequences()
    emo.resetEmotion()
    reset()
    setStage(DEFAULT_STAGE)
    setFloor(defaultFloor())
    setLight({ ...LIGHT_DEFAULT })
    setBackdrop('dark')
    setObjects([]); setSelObj(null)
  }

  const randomize = (mode) => {
    emo.stopReaction()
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
    patch(parseAvatar(obj))
    if (typeof obj.intensity === 'number') emo.setIntensity(obj.intensity)
    if (obj.pose && typeof obj.pose === 'object') emo.loadPose(obj.pose)
    if (typeof obj.emotionId === 'string') emo.setEmotionId(obj.emotionId)
  }

  const onLoadFile = (e) => readJsonFile(e, loadAvatar, () => setLoadError('No se pudo leer el archivo'))

  return (
    <div className="app">

      {/* ── Barra izquierda: definición del avatar ── */}
      <aside className={`sidebar sidebar-left${leftOpen ? '' : ' sidebar-closed'}`}>
        <div className="sidebar-head">
          {leftOpen && <Tabs tabs={LEFT_TABS} value={leftTab} onPick={setLeftTab} />}
          <button className="toggle-btn" onClick={() => setLeftOpen((v) => !v)} title={leftOpen ? 'Colapsar' : 'Expandir'}>
            {leftOpen ? '◀' : '▶'}
          </button>
        </div>
        <div className="sidebar-body">
          <Accordion key={leftTab}>
          {leftTab === 'scene' ? (
            <SceneTab stage={stage} setStage={setStage} backdrop={backdrop} setBackdrop={setBackdrop}
              bgColor={bgColor} setBgColor={setBgColor} background={background} setBackground={setBackground}
              floor={floor} setFloor={setFloor} scene={scene} loadScene={loadScene} light={light} setLight={setLight} />
          ) : leftTab === 'objects' ? (
            <ObjectsTab objects={objects} setObjects={setObjects} sel={selObj} setSel={setSelObj} floorSize={floor.params.size} />
          ) : leftTab === 'body2' ? (
            <BodyTab a={a} S={S} />
          ) : leftTab === 'clothes' ? (
            <ClothesTab a={a} S={S} patch={patch} />
          ) : (
            <FaceTab a={a} S={S} patch={patch} />
          )}
          </Accordion>
        </div>
      </aside>

      {/* ── Canvas central ── */}
      <Stage a={a} S={S} pose={emo.pose} speaking={emo.speaking} backdrop={backdrop} stage={stage} floor={floor} light={light} bgColor={bgColor}
        objects={objects} selectedObject={leftTab === 'objects' ? selObj : null} background={background} viewMode={viewMode} grounded={grounded} onHeadZ={setHeadZ}>
        <FileMenu avatarName={avatarName} setAvatarName={setAvatarName} onSaveAvatar={saveAvatar}
          onLoadAvatar={onLoadFile} loadError={loadError} emo={emo}
          a={a} patch={patch} stopSequences={stopSequences}
          sequence={sequence} stopSeq={seqPlayer.stop} scene={scene} loadScene={loadScene} />
        <div className="badge">
          {emo.emotionId ? emo.library[emo.emotionId]?.label : 'Pose manual'}
          {emo.running && <span className="dot" />}
        </div>
        <div className="stage-btns">
          <button className="base-btn" onClick={resetToBase} title="Restaurar avatar por defecto">↺ Base</button>
          <button className="base-btn" title="Cambiar vista"
            onClick={() => setViewMode((v) => VIEW_ORDER[(VIEW_ORDER.indexOf(v) + 1) % VIEW_ORDER.length])}>
            {VIEW_LABEL[viewMode]}
          </button>
          <div className="random-group">
            <button className="random-btn" onClick={() => randomize(1)} title="Distribución normal, sin elementos faltantes">Típico</button>
            <button className="random-btn" onClick={() => randomize(2)} title="Distribución normal, pueden faltar elementos">Variado</button>
            <button className="random-btn" onClick={() => randomize(3)} title="Completamente aleatorio">Libre</button>
          </div>
        </div>
      </Stage>

      {/* ── Barra derecha: emociones, movimientos, posturas, posición ── */}
      <aside className={`sidebar sidebar-right${rightOpen ? '' : ' sidebar-closed'}`}>
        <div className="sidebar-head">
          <button className="toggle-btn" onClick={() => setRightOpen((v) => !v)} title={rightOpen ? 'Colapsar' : 'Expandir'}>
            {rightOpen ? '▶' : '◀'}
          </button>
          {rightOpen && <Tabs tabs={RIGHT_TABS} value={rightTab} onPick={setRightTab} />}
        </div>
        <div className="sidebar-body">
          <Accordion key={rightTab}>
          {rightTab === 'posicion' ? (
            <PositionPanel a={a} S={S} patch={patch} grounded={grounded} headZ={headZ} floorSize={floor.params.size} />
          ) : rightTab === 'posturas' ? (
            <PosturesPanel a={a} S={S} patch={patch} applyPose={applyPose} stopSequences={stopSequences} />
          ) : rightTab === 'secuencias' ? (
            <SequencePanel a={a} sequence={sequence} player={seqPlayer} />
          ) : (
            <EmotionsPanel emo={emo} />
          )}
          </Accordion>
        </div>
      </aside>

    </div>
  )
}
