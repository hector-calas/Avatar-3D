import Section from '../ui/Section.jsx'
import CatalogChips, { ColorRow } from '../ui/Chips.jsx'
import { TOPS, BOTTOMS, SHOES, OUTFIT_PRESETS } from '../clothes.js'

/** Pestaña «Ropa»: conjuntos y una sección por tipo de prenda (catálogo en clothes.js). */
export default function ClothesTab({ a, S, patch }) {
  return (
    <>
      <Section title="Conjuntos">
        <div className="chips">
          {Object.entries(OUTFIT_PRESETS).map(([name, over]) => (
            <button key={name} className="chip" onClick={() => patch(over)}>{name}</button>
          ))}
        </div>
        <div className="fine-title">Rellenan arriba, abajo, calzado, cinturón y colores de una vez.</div>
      </Section>

      <Section title="Arriba">
        <CatalogChips catalog={TOPS} value={a.topWear} onPick={S.topWear} />
        <ColorRow label="Color" value={a.clothColor} onChange={S.clothColor} disabled={a.topWear === 'none'} />
      </Section>

      <Section title="Abajo">
        <CatalogChips catalog={BOTTOMS} value={a.bottomWear} onPick={S.bottomWear} />
        <ColorRow label="Color" value={a.pantsColor} onChange={S.pantsColor} disabled={a.bottomWear === 'none'} />
      </Section>

      <Section title="Calzado">
        <CatalogChips catalog={SHOES} value={a.shoes} onPick={S.shoes} />
        <ColorRow label="Color" value={a.shoeColor} onChange={S.shoeColor} disabled={a.shoes === 'none'} />
      </Section>

      <Section title="Cinturón">
        <div className="chips">
          <button className={'chip' + (!a.beltOn ? ' on' : '')} onClick={() => S.beltOn(false)}>Sin cinturón</button>
          <button className={'chip' + (a.beltOn ? ' on' : '')} onClick={() => S.beltOn(true)}>Con cinturón</button>
        </div>
        <ColorRow label="Color" value={a.beltColor} onChange={S.beltColor} disabled={!a.beltOn} />
      </Section>
    </>
  )
}
