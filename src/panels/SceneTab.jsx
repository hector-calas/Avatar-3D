import Section from '../ui/Section.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import { STAGES, BACKDROPS } from '../SceneBackground.jsx'
import { BG_TYPES, SKY_PRESETS, ROOM_PRESETS, defaultParams } from '../backgrounds.js'
import SceneFile from './SceneFile.jsx'
import { FLOOR_COMMON, FLOOR_TYPES, FLOOR_PRESETS, floorDefs, sanitizeFloor } from '../floors.js'

/** Pestaña «Escena»: el escenario (el espacio 3D donde está el avatar) y el fondo (lo que se ve detrás). */
export default function SceneTab({ stage, setStage, backdrop, setBackdrop, bgColor, setBgColor, background, setBackground, floor, setFloor, scene, loadScene }) {
  return (
    <>
      <Section title="Guardar / cargar escena">
        <SceneFile scene={scene} onLoad={loadScene} />
        <div className="fine-title">Archivo .json aparte del avatar: piso y fondo (luz, objetos y cámara se añadirán aquí).</div>
      </Section>

      <Section title="Piso">
        <div className="fine-title">Puntos de partida</div>
        <div className="chips">
          {Object.entries(FLOOR_PRESETS).map(([name, p]) => (
            <button key={name} className="chip" onClick={() => setFloor(sanitizeFloor({ type: p.type, params: { ...p.params } }))}>{name}</button>
          ))}
        </div>
        <div className="fine-title">Tipo</div>
        <div className="chips">
          {Object.entries(FLOOR_TYPES).map(([id, t]) => (
            <button key={id} className={'chip' + (floor.type === id ? ' on' : '')}
              onClick={() => setFloor((f) => sanitizeFloor({ type: id, params: Object.fromEntries(Object.entries(f.params).filter(([k]) => k in FLOOR_COMMON)) }))}>{t.label}</button>
          ))}
        </div>
        <BackgroundPanel defs={floorDefs(floor.type)} params={floor.params}
          onChange={(params) => setFloor((f) => ({ ...f, params }))} />
        <div className="fine-title">Suelo en Z = 0 con sombra; los pies del avatar se apoyan en él. Cambiar de tipo conserva los parámetros que coinciden (tamaño, forma, borde…).</div>
      </Section>

      <Section title="Fondo">
        <CatalogChips catalog={BACKDROPS} value={backdrop} onPick={setBackdrop} />
        {backdrop === 'custom' && <ColorRow label="Fondo" value={bgColor} onChange={setBgColor} />}
        {backdrop === 'param' && (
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
            {background.type === 'sky' && (
              <>
                <div className="fine-title">Puntos de partida</div>
                <div className="chips">
                  {Object.entries(SKY_PRESETS).map(([name, over]) => (
                    <button key={name} className="chip"
                      onClick={() => setBackground({ v: 1, type: 'sky', params: { ...defaultParams('sky'), ...over } })}>{name}</button>
                  ))}
                </div>
              </>
            )}
            {background.type === 'room' && (
              <>
                <div className="fine-title">Puntos de partida</div>
                <div className="chips">
                  {Object.entries(ROOM_PRESETS).map(([name, over]) => (
                    <button key={name} className="chip"
                      onClick={() => setBackground({ v: 1, type: 'room', params: { ...defaultParams('room'), ...over } })}>{name}</button>
                  ))}
                </div>
              </>
            )}
            <BackgroundPanel type={background.type} params={background.params}
              onChange={(params) => setBackground((b) => ({ ...b, params }))} />
          </>
        )}
      </Section>
    </>
  )
}
