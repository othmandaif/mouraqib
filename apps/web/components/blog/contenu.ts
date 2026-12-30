// Textes des articles, par langue (structure : ./types.ts ; adresses : lib/blog.ts).
import type { Langue } from '@/components/landing/contenu'
import type { ArticleId } from '@/lib/blog'
import type { Article } from './types'
import { ARTICLES_AR } from './articles.ar'
import { ARTICLES_FR } from './articles.fr'
import { ARTICLES2_AR } from './articles2.ar'
import { ARTICLES2_FR } from './articles2.fr'

export const ARTICLES_TEXTES: Record<Langue, Record<ArticleId, Article>> = { ar: { ...ARTICLES_AR, ...ARTICLES2_AR }, fr: { ...ARTICLES_FR, ...ARTICLES2_FR } }
