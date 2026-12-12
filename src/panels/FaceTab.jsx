import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import { SHAPES, getShapeW } from '../headShapes.js'
import { HAIRS, HAIR_CTRL, HAIR_PRESETS, HAIR_PARAMS_DEFAULT } from '../hair.js'
import { NOSES, NOSE_CTRL, NOSE_PARAMS_DEFAULT, EARS, BROWS, EYES, MOUTHS, MUSTACHES, BEARDS } from '../parts.js'

import { t } from '../i18n.js'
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
            className={'chip' + (tab === id ? ' on' : '')} onClick={() => setTab(id)}>{t(label)}</button>
        ))}
      </div>
      <CatalogChips catalog={cat} value={a.nose} onPick={S.nose} />
      {NOSE_CTRL.map(([group, items]) => {
        const org = !NOSES[a.nose]?.pyr
        if (group === 'Orgánicas' && !org) return null
        return (
          <div key={group}>
            <div className="fine-title">{group === 'Orgánicas' ? t('Detalle (solo narices orgánicas)') : t('Ajustes de la nariz')}</div>
            {items.map(([k, label, min, max, step]) => (
              <Slider key={k} label={label} value={(a.noseP ?? NOSE_PARAMS_DEFAULT)[k] ?? NOSE_PARAMS_DEFAULT[k]}
                min={min} max={max} step={step}
                onChange={(v) => S.noseP({ ...NOSE_PARAMS_DEFAULT, ...a.noseP, [k]: v })} />
            ))}
          </div>
        )
      })}
      <button className="chip" style={{ marginTop: 8 }} onClick={() => S.noseP({ ...NOSE_PARAMS_DEFAULT })}>{t('Restablecer ajustes')}</button>
    </>
  )
}

const FINE_TUNING =[['Barbilla', 0], ['Mandíbula', 1], ['Pómulos', 2], ['Frente', 3]]

/** Pestaña «Rostro»: forma de la cabeza y rasgos. */
export default function FaceTab({ a, S, patch }) {
  const noFacialHair = a.mustache === 'none' && a.beard === 'none'
  return (
    <>
      <Section title={t('Sexo')}>
        <div className="chips">
          <button className={'chip' + (a.sex < 0 ? ' on' : '')} onClick={() => S.sex(-1)}>{t('Hombre')}</button>
          <button className={'chip' + (a.sex === 0 ? ' on' : '')} onClick={() => S.sex(0)}>{t('Neutro')}</button>
          <button className={'chip' + (a.sex > 0 ? ' on' : '')}
            onClick={() => patch({ sex: 1, mustache: 'none', beard: 'none' })}>{t('Mujer')}</button>
        </div>
        <Slider label={t('Masculino ↔ Femenino')} value={a.sex} onChange={S.sex} min={-1} max={1} step={0.05}
          format={(v) => (v === 0 ? t('neutro') : v < 0 ? t('{p}% masc.', { p: Math.round(-v * 100) }) : t('{p}% fem.', { p: Math.round(v * 100) }))} />
        <div className="fine-title">{t('Modifica mandíbula, mentón, cejas, ojos, nariz y labios sobre el tipo elegido; se puede ajustar a mano después. «Mujer» quita además el bigote y la barba.')}</div>
      </Section>

      <Section title={t('Cabeza')}>
        <div className="chips">
          {Object.entries(SHAPES).map(([id, sh]) => (
            <button key={id} className={'chip' + (a.shape === id ? ' on' : '')}
              onClick={() => patch({ shape: id, rounding: sh.defaultRounding ?? 0.35, wAdj: getShapeW(id) })}>
              {t(sh.label)}
            </button>
          ))}
        </div>
        <Slider label={t('Redondeo')} value={a.rounding} onChange={S.rounding} min={0} max={1}
          disabled={a.shape === 'sphere'} format={(v) => Math.round(v * 100) + '%'} />
        <ColorRow label={t('Piel')} value={a.skin} onChange={S.skin} />
        <div className="fine-title">{t('Proporciones y rasgos')}</div>
        <Slider label={t('Ancho de la cabeza')} value={a.headW} onChange={S.headW} min={0.8} max={1.5} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label={t('Alto de la cabeza')} value={a.headH} onChange={S.headH} min={0.75} max={1.2} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label={t('Separación de los ojos')} value={a.eyeSpacing} onChange={S.eyeSpacing} min={0.6} max={1.4} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <Slider label={t('Altura de los ojos y cejas')} value={a.eyeLift} onChange={S.eyeLift} min={-0.15} max={0.25} step={0.005} />
        <Slider label={t('Altura de la boca')} value={a.mouthLift} onChange={S.mouthLift} min={-0.2} max={0.2} step={0.005} />
        <Slider label={t('Anchura de la boca')} value={a.mouthW} onChange={S.mouthW} min={0.6} max={1.8} step={0.01} format={(v) => Math.round(v * 100) + '%'} />
        <div className="fine-title">{t('Ajuste fino')}</div>
        {FINE_TUNING.map(([label, i]) => (
          <Slider key={i} label={label} value={a.wAdj[i]} min={0.08} max={1.4}
            onChange={(v) => S.wAdj((prev) => { const next = [...prev]; next[i] = v; return next })} />
        ))}
      </Section>

      <Section title={t('Pelo')}>
        <CatalogChips catalog={pick(HAIRS, false)} value={a.hair} onPick={S.hair} />
        <div className="fine-title">{t('Peinados femeninos')}</div>
        <CatalogChips catalog={pick(HAIRS, true)} value={a.hair} onPick={S.hair} />
        <ColorRow label={t('Color')} value={a.hairColor} onChange={S.hairColor} disabled={a.hair === 'none'} />
      </Section>

      <Section title={t('Peluquería')}>
        <div className="fine-title">{t('Cualquier cambio activa el peinado «Personalizado». Punto de partida:')}</div>
        <div className="chips">
          {Object.entries(HAIR_PRESETS).map(([name, over]) => (
            <button key={name} className="chip"
              onClick={() => patch({ hair: 'custom', hairP: { ...HAIR_PARAMS_DEFAULT, ...over } })}>{t(name)}</button>
          ))}
        </div>
        {HAIR_CTRL.map(([group, items]) => (
          <div key={group}>
            <div className="fine-title">{t(group)}</div>
            {items.map(([k, label, min, max, step]) => (
              <Slider key={k} label={label} value={(a.hairP ?? HAIR_PARAMS_DEFAULT)[k] ?? HAIR_PARAMS_DEFAULT[k]}
                min={min} max={max} step={step}
                onChange={(v) => patch({ hair: 'custom', hairP: { ...HAIR_PARAMS_DEFAULT, ...a.hairP, [k]: v } })} />
            ))}
          </div>
        ))}
      </Section>

      <Section title={t('Ojos')}>
        <CatalogChips catalog={EYES} value={a.eyes} onPick={S.eyes} />
        <ColorRow label={t('Iris')} value={a.eyeColor} onChange={S.eyeColor} disabled={!!EYES[a.eyes].bead} />
      </Section>

      <Section title={t('Cejas')}>
        <CatalogChips catalog={BROWS} value={a.brows} onPick={S.brows} />
      </Section>

      <Section title={t('Boca')}>
        <CatalogChips catalog={MOUTHS} value={a.mouth} onPick={S.mouth} />
        <ColorRow label={t('Labios')} value={a.lipColor} onChange={S.lipColor} disabled={a.mouth === 'none'} />
      </Section>

      <Section title={t('Nariz')}>
        <NoseTabs a={a} S={S} />
      </Section>

      <Section title={t('Orejas')}>
        <CatalogChips catalog={EARS} value={a.ears} onPick={S.ears} />
      </Section>

      <Section title={t('Barba / Bigote')} defaultOpen={false}>
        <div className="fine-title">{t('Bigote')}</div>
        <CatalogChips catalog={MUSTACHES} value={a.mustache} onPick={S.mustache} />
        <div className="fine-title">{t('Barba')}</div>
        <CatalogChips catalog={BEARDS} value={a.beard} onPick={S.beard} />
        <ColorRow label={t('Color')} value={a.facialHairColor} onChange={S.facialHairColor} disabled={noFacialHair} />
      </Section>
    </>
  )
}
