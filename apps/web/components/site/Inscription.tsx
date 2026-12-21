'use client'
// Fenêtre d'inscription du site public. Tous les boutons « essai gratuit » sont des liens vers /register marqués
// data-inscription : sans JavaScript, ils mènent à la page ; avec, ils ouvrent cette fenêtre (<dialog> natif :
// focus piégé, Échap pour fermer). Le formulaire n'est téléchargé qu'au premier clic : la landing reste légère.
// Clic du milieu, Ctrl/⌘ + clic : comportement normal du lien (nouvel onglet).
import { useEffect, useRef, useState, type ComponentType } from 'react'
import { X } from 'lucide-react'
import type { Langue } from '@/components/landing/contenu'

type Formulaire = ComponentType<{ titre?: 'h1' | 'h2' }>

export function Inscription({ lang }: { lang: Langue }) {
  const ref = useRef<HTMLDialogElement>(null)
  const [Form, setForm] = useState<Formulaire | null>(null)
  const [ouverte, setOuverte] = useState(false)

  useEffect(() => {
    const clic = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const lien = (e.target as Element | null)?.closest?.('a[data-inscription]')
      const d = ref.current
      if (!lien || !d || typeof d.showModal !== 'function') return
      e.preventDefault()
      import('@/components/auth/FormulaireInscription').then((m) => setForm(() => m.FormulaireInscription))
      if (!d.open) d.showModal()
      setOuverte(true)
    }
    document.addEventListener('click', clic)
    return () => document.removeEventListener('click', clic)
  }, [])

  const fermer = () => ref.current?.close()

  return (
    <dialog ref={ref} className="st-modale" aria-label={lang === 'ar' ? 'إنشاء حساب' : 'Créer un compte'} onClose={() => setOuverte(false)}
      onClick={(e) => { if (e.target === e.currentTarget) fermer() }}>
      <div className="st-modale-tete">
        <button type="button" onClick={fermer} aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}><X size={20} aria-hidden /></button>
      </div>
      <div className="st-modale-corps">
        {ouverte && (Form ? <Form titre="h2" /> : <p role="status" style={{ margin: '24px 0', textAlign: 'center', color: '#5E6B67' }}>{lang === 'ar' ? 'جارٍ التحميل…' : 'Chargement…'}</p>)}
      </div>
    </dialog>
  )
}
