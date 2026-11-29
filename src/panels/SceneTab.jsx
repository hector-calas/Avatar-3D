import Section from '../ui/Section.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import BackgroundPanel from '../BackgroundPanel.jsx'
import { STAGES, BACKDROPS } from '../SceneBackground.jsx'
import { BG_TYPES, defaultParams } from '../backgrounds.js'

/** Pestaña «Escena»: el escenario (el espacio 3D donde está el avatar) y el fondo (lo que se ve detrás). */
export default function SceneTab({ stage, setStage, backdrop, setBackdrop, bgColor, setBgColor, background, setBackground }) {
  return (
    <>
      <Section title="Escenario">
        <CatalogChips catalog={STAGES} value={stage} onPick={setStage} />
        <div className="fine-title">Suelo en Z = 0 con sombra; los pies del avatar se apoyan en él.</div>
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
            <BackgroundPanel type={background.type} params={background.params}
              onChange={(params) => setBackground((b) => ({ ...b, params }))} />
          </>
        )}
      </Section>
    </>
  )
}
