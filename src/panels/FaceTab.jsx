import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import { SHAPES, getShapeW } from '../headShapes.js'
import { HAIRS, HAIR_CTRL, HAIR_PRESETS, HAIR_PARAMS_DEFAULT } from '../hair.js'
import { NOSES, NOSE_CTRL, NOSE_PARAMS_DEFAULT, EARS, BROWS, EYES, MOUTHS, MUSTACHES, BEARDS } from '../parts.js'

/** Subconjunto de un catálogo: los que llevan (o no) la marca `f`. */
const pick = (cat, f) => Object.fromEntries(Object.entries(cat).filter(([, v]) => !!v.f === f))

/** Narices por familias: «Orgánicas» (fusión de elipsoides) y «Pirámides» (aristas vivas). */
const NOSE_GROUPS = [['org', 'Orgánicas'], ['pyr', 'Pirámides']]
const noseGroup = (id) => NOSES[id]?.group ?? 'org'

function NoseTabs({ a, S }) {
  const [tab, setTab] = useState(noseGroup(a.nose))
  const cat = Object.fromEntries(Object.entries(NOSES).filter(([, v]) => (v.group ?? 'org') === tab))
  return (
    <>
      <div className="chips" role="tablist" style={{ marginBottom: 6 }}>
        {NOSE_GROUPS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id}
            className={'chip' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      <CatalogChips catalog={cat} value={a.nose} onPick={S.nose} />
      {NOSE_CTRL.map(([group, items]) => {
        const org = !NOSES[a.nose]?.pyr
        if (group === 'Orgánicas' && !org) return null
        return (
          <div key={group}>
            <div className="fine-title">{group === 'Orgánicas' ? 'Detalle (solo narices orgánicas)' : 'Ajustes de la nariz'}</div>
            {items.map(([k, label, min, max, step]) => (
              <Slider key={k} label={label} value={(a.noseP ?? NOSE_PARAMS_DEFAULT)[k] ?? NOSE_PARAMS_DEFAULT[k]}
                min={min} max={max} step={step}
                onChange={(v) => S.noseP({ ...NOSE_PARAMS_DEFAULT, ...a.noseP, [k]: v })} />
            ))}
          </div>
        )
      })}
      <button className="chip" style={{ marginTop: 8 }} onClick={() => S.noseP({ ...NOSE_PARAMS_DEFAULT })}>Restablecer ajustes</button>
    </>
  )
}

const FINE_TUNING =[['Barbilla', 0], ['Mandíbula', 1], ['Pómulos', 2], ['Frente', 3]]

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
        <div className="fine-title">Proporciones y rasgos</div>
        <Slider label="Ancho de la cabeza" value={a.headW} onChange={S.headW} min={0.8} max={1.5} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label="Alto de la cabeza" value={a.headH} onChange={S.headH} min={0.75} max={1.2} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label="Separación de los ojos" value={a.eyeSpacing} onChange={S.eyeSpacing} min={0.6} max={1.4} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label="Altura de los ojos y cejas" value={a.eyeLift} onChange={S.eyeLift} min={-0.15} max={0.25} step={0.005} />
        <Slider label="Altura de la boca" value={a.mouthLift} onChange={S.mouthLift} min={-0.2} max={0.2} step={0.005} />
        <Slider label="Anchura de la boca" value={a.mouthW} onChange={S.mouthW} min={0.6} max={1.8} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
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

      <Section title="Peluquería">
        <div className="fine-title">Cualquier cambio activa el peinado «Personalizado». Punto de partida:</div>
        <div className="chips">
          {Object.entries(HAIR_PRESETS).map(([name, over]) => (
            <button key={name} className="chip"
              onClick={() => patch({ hair: 'custom', hairP: { ...HAIR_PARAMS_DEFAULT, ...over } })}>{name}</button>
          ))}
        </div>
        {HAIR_CTRL.map(([group, items]) => (
          <div key={group}>
            <div className="fine-title">{group}</div>
            {items.map(([k, label, min, max, step]) => (
              <Slider key={k} label={label} value={(a.hairP ?? HAIR_PARAMS_DEFAULT)[k] ?? HAIR_PARAMS_DEFAULT[k]}
                min={min} max={max} step={step}
                onChange={(v) => patch({ hair: 'custom', hairP: { ...HAIR_PARAMS_DEFAULT, ...a.hairP, [k]: v } })} />
            ))}
          </div>
        ))}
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
        <NoseTabs a={a} S={S} />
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
