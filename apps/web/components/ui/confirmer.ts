'use client'

import { t as tr } from '@/lib/langue'

/**
 * M-13 : une seule fenêtre de confirmation pour toute l'application (remplace window.confirm).
 * Elle nomme l'objet concerné, se ferme avec Échap, garde le focus et met « Annuler » en premier
 * pour qu'un Entrée réflexe ne supprime rien.
 */
export function confirmer(o: { message: string; action?: string; danger?: boolean }): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false)
  return new Promise((resolve) => {
    const d = document.createElement('dialog')
    d.setAttribute('aria-modal', 'true')
    d.setAttribute('dir', document.documentElement.dir || 'rtl')
    d.style.cssText = 'border:0;border-radius:16px;padding:22px;max-width:min(440px,calc(100vw - 32px));font-family:inherit;color:#15201E;background:#FFFFFF;box-shadow:0 24px 60px -20px rgba(8,59,52,.45)'
    const p = document.createElement('p')
    p.id = `conf-${Date.now()}`
    p.style.cssText = 'margin:0 0 18px;font-size:16px;line-height:1.7'
    p.textContent = o.message
    d.setAttribute('aria-labelledby', p.id)
    const barre = document.createElement('div')
    barre.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap'
    const bouton = (texte: string, style: string) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.textContent = texte
      b.style.cssText = `font-family:inherit;font-size:15px;font-weight:600;border-radius:999px;padding:0 18px;min-height:44px;cursor:pointer;${style}`
      return b
    }
    const annuler = bouton(tr('إلغاء'), 'background:#FFFFFF;color:#15201E;border:1px solid #8C877C')
    const ok = bouton(o.action ?? tr('تأكيد'), o.danger
      ? 'background:#C0392B;color:#FFFFFF;border:0'
      : 'background:var(--mp-action,#F69320);color:var(--mp-action-texte,#15201E);border:0')
    barre.append(annuler, ok)
    d.append(p, barre)
    document.body.appendChild(d)
    const fin = (v: boolean) => { d.close(); d.remove(); resolve(v) }
    annuler.onclick = () => fin(false)
    ok.onclick = () => fin(true)
    d.addEventListener('cancel', (e) => { e.preventDefault(); fin(false) })
    d.addEventListener('click', (e) => { if (e.target === d) fin(false) })
    d.showModal()
    annuler.focus()
  })
}
