// Page 404 des adresses inconnues. Avec deux layouts racines ((site) en arabe, fr en français), Next n'a plus de
// layout commun pour ces adresses : ce fichier fournit le document complet (option experimental.globalNotFound).
import type { Metadata } from 'next'
import { metadataRacine, viewportRacine } from '@/components/layout/Racine'
import { classesPolices } from '@/lib/polices/ar'
import './globals.css'

export const metadata: Metadata = { ...metadataRacine, title: 'الصفحة غير موجودة · Page introuvable', robots: { index: false, follow: true } }
export const viewport = viewportRacine

export default function GlobalNotFound() {
  return (
    <html lang="ar" dir="rtl" className={classesPolices} suppressHydrationWarning>
      <head>
        {/* I10 : une adresse /fr/… introuvable est une page française (langue et sens corrigés avant l'affichage) */}
        <script dangerouslySetInnerHTML={{ __html: "if(/^\\/fr(\\/|$)/.test(location.pathname)){var h=document.documentElement;h.lang='fr';h.dir='ltr';document.title='Page introuvable · MalafiPro'}" }} />
        <style>{'html[lang=fr] .nf-ar{display:none}html[lang=ar] .nf-fr{display:none}'}</style>
      </head>
      <body>
        <main style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center', fontFamily: "var(--font-plex-ar), var(--font-plex), sans-serif" }}>
          <h1 className="nf-ar" style={{ margin: 0 }}>الصفحة غير موجودة</h1>
          <h1 className="nf-fr" lang="fr" style={{ margin: 0 }}>Page introuvable</h1>
          <p className="nf-ar" lang="fr" dir="ltr" style={{ margin: 0, color: '#3B4A47' }}>Page introuvable</p>
          <p className="nf-fr" lang="ar" dir="rtl" style={{ margin: 0, color: '#3B4A47' }}>الصفحة غير موجودة</p>
          <p style={{ margin: 0, display: 'flex', gap: 20 }}>
            <a href="/">الصفحة الرئيسية</a>
            <a href="/fr" lang="fr" hrefLang="fr">Accueil</a>
          </p>
        </main>
      </body>
    </html>
  )
}
