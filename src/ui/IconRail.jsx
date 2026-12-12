import { Fragment } from 'react'
import Icon from './Icons.jsx'

import { t } from '../i18n.js'
/**
 * Barra de iconos de un lado: un icono por pestaña, agrupados con separadores, y el botón de plegar la barra entera.
 * `groups` = [[nombre del grupo, [[id, etiqueta, icono], …]], …]. Cada botón es un `role="tab"` con el nombre de la pestaña
 * como nombre accesible (y como aviso al pasar el ratón: «Grupo · Pestaña»). Plegada, los iconos siguen visibles y elegir uno despliega el panel.
 */
export default function IconRail({ side, groups, value, onPick, open, onToggle }) {
  const arrow = side === 'left' ? (open ? '◀' : '▶') : (open ? '▶' : '◀')
  return (
    <div className={`rail rail-${side}`} role="tablist" aria-orientation="vertical">
      <button className="toggle-btn" onClick={onToggle} title={open ? t('Plegar la barra') : t('Desplegar la barra')} aria-label={open ? t('Plegar la barra') : t('Desplegar la barra')}>{arrow}</button>
      {groups.map(([group, tabs], gi) => (
        <Fragment key={group}>
          {gi > 0 && <div className="rail-sep" role="presentation" />}
          {tabs.map(([id, label, icon]) => (
            <button key={id} role="tab" aria-selected={value === id} aria-label={t(label)} data-tip={`${t(group)} · ${t(label)}`}
              className={'rail-btn' + (value === id ? ' on' : '')} onClick={() => onPick(id)}>
              <Icon name={icon} />
            </button>
          ))}
        </Fragment>
      ))}
    </div>
  )
}

/** Cabecera del panel: el grupo en pequeño y el nombre de la pestaña activa. */
export function PanelHead({ groups, value }) {
  for (const [group, tabs] of groups) {
    const tab = tabs.find((x) => x[0] === value)
    if (tab) return <div className="panel-head"><span className="panel-group">{t(group)}</span><span className="panel-title">{t(tab[1])}</span></div>
  }
  return null
}
