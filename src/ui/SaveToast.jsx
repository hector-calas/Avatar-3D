import { useEffect, useState } from 'react'
import { MARKET_ERRORS } from '../state/market.js'

import { t } from '../i18n.js'
/** Aviso breve al guardar en la cuenta (evento `account-saved` de `saveToAccount`): «Guardado «X» en tu cuenta» o el motivo del fallo. */
export default function SaveToast() {
  const [msg, setMsg] = useState(null)
  useEffect(() => {
    let h
    const on = (e) => {
      const { name, ok, error } = e.detail
      setMsg({ ok, text: ok ? t('Guardado «{n}» en tu cuenta.', { n: name }) : t(MARKET_ERRORS[error] ?? MARKET_ERRORS.server) })
      clearTimeout(h); h = setTimeout(() => setMsg(null), ok ? 3000 : 6000)
    }
    window.addEventListener('account-saved', on)
    return () => { window.removeEventListener('account-saved', on); clearTimeout(h) }
  }, [])
  if (!msg) return null
  return <div className={'save-toast' + (msg.ok ? '' : ' err')} role="status">{msg.text}</div>
}
