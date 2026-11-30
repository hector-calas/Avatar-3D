import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import { SHAPES, getShapeW } from '../headShapes.js'
import { HAIRS } from '../hair.js'
import { NOSES, EARS, BROWS, EYES, MOUTHS, MUSTACHES, BEARDS } from '../parts.js'

/** Subconjunto de un catálogo: los que llevan (o no) la marca `f`. */
const pick = (cat, f) => Object.fromEntries(Object.entries(cat).filter(([, v]) => !!v.f === f))

const FINE_TUNING = [['Barbilla', 0], ['Mandíbula', 1], ['Pómulos', 2], ['Frente', 3]]

/** Pestaña «Rostro»: forma de la cabeza y rasgos. */
export default function FaceTab({ a, S, patch }) {
  const noFacialHair = a.mustache === 'none' && a.beard === 'none'
  return (
    <>
      <Section title="Sexo">
        <div className="chips">
          <button className={'chip' + (a.sex < 0 ? ' on' : '')} onClick={() => S.sex(-1)}>Hombre</button>
          <button className={'chip' + (a.sex === 0 ? ' on' : '')} onClick={() => S.sex(0)}>Neutro</button>
          <button className={'chip' + (a.sex > 0 ? ' on' : '')}
            onClick={() => patch({ sex: 1, mustache: 'none', beard: 'none' })}>Mujer</button>
        </div>
        <Slider label="Masculino ↔ Femenino" value={a.sex} onChange={S.sex} min={-1} max={1} step={0.05}
          format={(v) => (v === 0 ? 'neutro' : v < 0 ? Math.round(-v * 100) + '% masc.' : Math.round(v * 100) + '% fem.')} />
        <div className="fine-title">Modifica mandíbula, mentón, cejas, ojos, nariz y labios sobre el tipo elegido; se puede ajustar a mano después. «Mujer» quita además el bigote y la barba.</div>
      </Section>

      <Section title="Cabeza">
        <div className="chips">
          {Object.entries(SHAPES).map(([id, sh]) => (
            <button key={id} className={'chip' + (a.shape === id ? ' on' : '')}
              onClick={() => patch({ shape: id, rounding: sh.defaultRounding ?? 0.35, wAdj: getShapeW(id) })}>
              {sh.label}
            </button>
          ))}
        </div>
        <Slider label="Redondeo" value={a.rounding} onChange={S.rounding} min={0} max={1}
          disabled={a.shape === 'sphere'} format={(v) => Math.round(v * 100) + '%'} />
        <ColorRow label="Piel" value={a.skin} onChange={S.skin} />
        <div className="fine-title">Ajuste fino</div>
        {FINE_TUNING.map(([label, i]) => (
          <Slider key={i} label={label} value={a.wAdj[i]} min={0.08} max={1.4}
            onChange={(v) => S.wAdj((prev) => { const next = [...prev]; next[i] = v; return next })} />
        ))}
      </Section>

      <Section title="Pelo">
        <CatalogChips catalog={pick(HAIRS, false)} value={a.hair} onPick={S.hair} />
        <div className="fine-title">Peinados femeninos</div>
        <CatalogChips catalog={pick(HAIRS, true)} value={a.hair} onPick={S.hair} />
        <ColorRow label="Color" value={a.hairColor} onChange={S.hairColor} disabled={a.hair === 'none'} />
      </Section>

      <Section title="Ojos">
        <CatalogChips catalog={EYES} value={a.eyes} onPick={S.eyes} />
        <ColorRow label="Iris" value={a.eyeColor} onChange={S.eyeColor} disabled={!!EYES[a.eyes].bead} />
      </Section>

      <Section title="Cejas">
        <CatalogChips catalog={BROWS} value={a.brows} onPick={S.brows} />
      </Section>

      <Section title="Boca">
        <CatalogChips catalog={MOUTHS} value={a.mouth} onPick={S.mouth} />
        <ColorRow label="Labios" value={a.lipColor} onChange={S.lipColor} disabled={a.mouth === 'none'} />
      </Section>

      <Section title="Nariz">
        <CatalogChips catalog={NOSES} value={a.nose} onPick={S.nose} />
      </Section>

      <Section title="Orejas">
        <CatalogChips catalog={EARS} value={a.ears} onPick={S.ears} />
      </Section>

      <Section title="Barba / Bigote" defaultOpen={false}>
        <div className="fine-title">Bigote</div>
        <CatalogChips catalog={MUSTACHES} value={a.mustache} onPick={S.mustache} />
        <div className="fine-title">Barba</div>
        <CatalogChips catalog={BEARDS} value={a.beard} onPick={S.beard} />
        <ColorRow label="Color" value={a.facialHairColor} onChange={S.facialHairColor} disabled={noFacialHair} />
      </Section>
    </>
  )
}
