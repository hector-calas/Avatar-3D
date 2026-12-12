import { useState } from 'react'
import Section from '../ui/Section.jsx'
import Slider from '../ui/Slider.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import OutfitFile from './OutfitFile.jsx'
import { TOPS, BOTTOMS, SHOES, OUTFIT_PRESETS, TOP_CTRL, BOTTOM_CTRL } from '../clothes.js'

import { t } from '../i18n.js'
/** Pestaña «Ropa»: conjuntos, sastrería (diseño de cada prenda por parámetros), calzado y cinturón. */
export default function ClothesTab({ a, S, patch }) {
  // prenda que se está diseñando: por defecto la que lleve puesta
  const [sel, setSel] = useState(a.topWear !== 'none' ? a.topWear : a.bottomWear)
  const isTop = !!TOPS[sel]?.p
  const cat = isTop ? TOPS : BOTTOMS
  const g = cat[sel]
  const ctrl = isTop ? TOP_CTRL : BOTTOM_CTRL
  const slot = isTop ? 'topWear' : 'bottomWear'
  const cur = g?.p ? { ...g.p, ...a.garmentP?.[sel] } : null

  const wear = (id, kind) => { // kind: 'topWear' | 'bottomWear'
    patch({ [kind]: id })
    if (id !== 'none') setSel(id)
  }
  const setParam = (k, v) => patch({ [slot]: sel, garmentP: { ...a.garmentP, [sel]: { ...cur, [k]: v } } })
  const reset = () => { const { [sel]: _, ...rest } = a.garmentP ?? {}; patch({ garmentP: rest }) }
  const edited = !!a.garmentP?.[sel]

  return (
    <>
      <Section title={t('Guardar / cargar ropa')}>
        <OutfitFile a={a} patch={patch} />
        <div className="fine-title">{t('Archivo .json aparte del avatar: prendas, ajustes de sastrería, calzado, cinturón y colores. Se puede cargar en otro avatar.')}</div>
      </Section>

      <Section title={t('Conjuntos')}>
        <div className="chips">
          {Object.entries(OUTFIT_PRESETS).map(([name, over]) => (
            <button key={name} className="chip" onClick={() => { patch(over); const w = over.topWear !== 'none' ? over.topWear : over.bottomWear; if (w !== 'none') setSel(w) }}>{t(name)}</button>
          ))}
        </div>
        <div className="fine-title">{t('Rellenan prendas, calzado, cinturón y colores de una vez.')}</div>
      </Section>

      <Section title={t('Sastrería')}>
        <div className="fine-title">{t('Camisas, sacos y abrigos')}</div>
        <CatalogChips catalog={TOPS} value={a.topWear} onPick={(id) => wear(id, 'topWear')} />
        <div className="fine-title">{t('Pantalones')}</div>
        <CatalogChips catalog={BOTTOMS} value={a.bottomWear} onPick={(id) => wear(id, 'bottomWear')} />
        {cur ? (
          <>
            <div className="fine-title" style={{ marginTop: 12 }}>{t('Diseñar: {nombre}', { nombre: t(g.label) })}{edited ? ` ${t('(modificada)')}` : ''}</div>
            {ctrl.map(([group, items]) => (
              <div key={group}>
                <div className="fine-title">{t(group)}</div>
                {items.map(([k, label, min, max, step]) => (
                  <Slider key={k} label={label} value={cur[k]} min={min} max={max} step={step} onChange={(v) => setParam(k, v)} />
                ))}
              </div>
            ))}
            <ColorRow label={t('Color')} value={isTop ? a.clothColor : a.pantsColor}
              onChange={isTop ? S.clothColor : S.pantsColor} />
            {isTop && <ColorRow label={t('Botones')} value={a.buttonColor} onChange={S.buttonColor} disabled={!(cur.buttons >= 1)} />}
            <button className="chip" style={{ marginTop: 8 }} disabled={!edited} onClick={reset}>{t('Restablecer prenda')}</button>
            <div className="fine-title">{t('Los ajustes se guardan por prenda: al volver a elegirla recupera tu diseño.')}</div>
          </>
        ) : (
          <div className="fine-title" style={{ marginTop: 10 }}>{t('Elige una prenda para diseñarla.')}</div>
        )}
      </Section>

      <Section title={t('Calzado')}>
        <CatalogChips catalog={SHOES} value={a.shoes} onPick={S.shoes} />
        <ColorRow label={t('Color')} value={a.shoeColor} onChange={S.shoeColor} disabled={a.shoes === 'none'} />
      </Section>

      <Section title={t('Cinturón')}>
        <div className="chips">
          <button className={'chip' + (!a.beltOn ? ' on' : '')} onClick={() => S.beltOn(false)}>{t('Sin cinturón')}</button>
          <button className={'chip' + (a.beltOn ? ' on' : '')} onClick={() => S.beltOn(true)}>{t('Con cinturón')}</button>
        </div>
        <ColorRow label={t('Color')} value={a.beltColor} onChange={S.beltColor} disabled={!a.beltOn} />
      </Section>
    </>
  )
}
