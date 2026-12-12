import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import { STAGES, BACKDROPS } from '../SceneBackground.jsx'
import { BG_TYPES, SKY_PRESETS, ROOM_PRESETS, defaultParams } from '../backgrounds.js'
import SceneFile from './SceneFile.jsx'
import { LIGHT_DEFS, LIGHT_PRESETS, LIGHT_FOR, LIGHT_DEFAULT } from '../lights.js'
import { FLOOR_COMMON, FLOOR_TYPES, FLOOR_PRESETS, floorDefs, sanitizeFloor } from '../floors.js'

import { t } from '../i18n.js'
/** Pestaña «Escena»: el escenario (el espacio 3D donde está el avatar) y el fondo (lo que se ve detrás). */
export default function SceneTab({ stage, setStage, backdrop, setBackdrop, bgColor, setBgColor, background, setBackground, floor, setFloor, scene, loadScene, light, setLight, wild, setWild }) {
  // al elegir un punto de partida de cielo o sala se propone también su luz (se puede cambiar después)
  const withLight = (name) => { const l = LIGHT_FOR[name]; if (l) setLight({ ...LIGHT_DEFAULT, ...LIGHT_PRESETS[l] }) }
  return (
    <>
      <Section title={t('Guardar / cargar escena')}>
        <SceneFile scene={scene} onLoad={loadScene} />
        <div className="fine-title">{t('Archivo .json aparte del avatar con todo el escenario: piso, luz, fondo, objetos y los avatares (cada uno con su postura, su emoción y su secuencia). La cámara se añadirá aquí.')}</div>
      </Section>

      <Section title={t('Piso')}>
        <div className="fine-title">{t('Puntos de partida')}</div>
        <div className="chips">
          {Object.entries(FLOOR_PRESETS).map(([name, p]) => (
            <button key={name} className="chip" onClick={() => setFloor(sanitizeFloor({ type: p.type, params: { ...p.params } }))}>{t(name)}</button>
          ))}
        </div>
        <div className="fine-title">{t('Tipo')}</div>
        <div className="chips">
          {Object.entries(FLOOR_TYPES).map(([id, ty]) => (
            <button key={id} className={'chip' + (floor.type === id ? ' on' : '')}
              onClick={() => setFloor((f) => sanitizeFloor({ type: id, params: Object.fromEntries(Object.entries(f.params).filter(([k]) => k in FLOOR_COMMON)) }))}>{t(ty.label)}</button>
          ))}
        </div>
        <BackgroundPanel defs={floorDefs(floor.type)} params={floor.params}
          onChange={(params) => setFloor((f) => ({ ...f, params }))} />
        <div className="fine-title">{t('Suelo en Z = 0 con sombra; los pies del avatar se apoyan en él. Cambiar de tipo conserva los parámetros que coinciden (tamaño, forma, borde…).')}</div>
      </Section>

      <Section title={t('Islas del vacío')}>
        <label className="row" style={{ alignItems: 'center', gap: 6 }}>
          <input type="checkbox" checked={wild.on} onChange={(e) => setWild((w) => ({ ...w, on: e.target.checked }))} />
          <span>{t('Aparecen islas flotantes alrededor del piso')}</span>
        </label>
        {wild.on && <Slider label={t('Semilla')} value={wild.seed} onChange={(seed) => setWild((w) => ({ ...w, seed }))} min={0} max={999} step={1} />}
        <div className="fine-title">{t('Cuadradas de 10 a 20, a la altura del piso: salen solas, al azar, de 0 a 3 a la vez, y se van al cabo de 1 o 2 minutos. Solo 1 de cada 7 pasa al alcance de un salto; si el avatar está cerca de una de esas, mantener C la captura y pasa al arsenal (pestaña Objetos). Con la misma semilla salen las mismas.')}</div>
      </Section>

      <Section title={t('Luz')}>
        <div className="fine-title">{t('Puntos de partida')}</div>
        <div className="chips">
          {Object.entries(LIGHT_PRESETS).map(([name, over]) => (
            <button key={name} className="chip" onClick={() => setLight({ ...LIGHT_DEFAULT, ...over })}>{t(name)}</button>
          ))}
        </div>
        <BackgroundPanel defs={LIGHT_DEFS} params={light} onChange={setLight} />
        <div className="fine-title">{t('La luz principal proyecta la sombra del avatar. Los cielos y salas proponen su luz al elegirlos; puedes cambiarla después.')}</div>
      </Section>

      <Section title={t('Fondo')}>
        <CatalogChips catalog={BACKDROPS} value={backdrop} onPick={setBackdrop} />
        {backdrop === 'custom' && <ColorRow label={t('Fondo')} value={bgColor} onChange={setBgColor} />}
        {backdrop === 'param' && (
          <>
            <div className="fine-title">{t('Tipo de fondo')}</div>
            <div className="chips">
              {Object.entries(BG_TYPES).map(([id, ty]) => (
                <button key={id} className={'chip' + (background.type === id ? ' on' : '')}
                  onClick={() => setBackground({ v: 1, type: id, params: defaultParams(id) })}>
                  {t(ty.label)}
                </button>
              ))}
            </div>
            {background.type === 'sky' && (
              <>
                <div className="fine-title">{t('Puntos de partida')}</div>
                <div className="chips">
                  {Object.entries(SKY_PRESETS).map(([name, over]) => (
                    <button key={name} className="chip"
                      onClick={() => { setBackground({ v: 1, type: 'sky', params: { ...defaultParams('sky'), ...over } }); withLight(name) }}>{t(name)}</button>
                  ))}
                </div>
              </>
            )}
            {background.type === 'room' && (
              <>
                <div className="fine-title">{t('Puntos de partida')}</div>
                <div className="chips">
                  {Object.entries(ROOM_PRESETS).map(([name, over]) => (
                    <button key={name} className="chip"
                      onClick={() => { setBackground({ v: 1, type: 'room', params: { ...defaultParams('room'), ...over } }); withLight(name) }}>{t(name)}</button>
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
