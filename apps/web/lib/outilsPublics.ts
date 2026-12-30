// Outils gratuits du site public. Même forme que PAGES_FONCTIONS (adresse arabe, dossier interne latin, adresse française).
import { encoder } from './pagesPubliques'

export const PAGE_CALCUL = { ar: '/حساب-أجل-الاستئناف', arRoute: '/hisab-alajal', fr: '/fr/calcul-delai-appel', maj: '2026-12-23' }
export const cheminCalcul = (lang: 'ar' | 'fr') => encoder(PAGE_CALCUL[lang])
