import { randomInt } from 'crypto'
import { CanalAlerte, StatutAlerte, TypeAlerte } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { abonnementDe } from './rappelsAbonnement'
import { estBloque, finCouverture, ouverture, prolonger } from './offres'

const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sans I, L, O, 0, 1 : le code se dicte au téléphone

/** Code de parrainage du compte, créé à la première demande. */
export async function codeDe(userId: string): Promise<string> {
  const u = await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { codeParrainage: true } })
  if (u.codeParrainage) return u.codeParrainage
  for (let i = 0; i < 5; i++) {
    const code = Array.from({ length: 7 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
    try {
      // Seulement s'il n'y en a pas encore : deux onglets ouverts en même temps reçoivent le même code
      const r = await prisma.user.updateMany({ where: { id: userId, codeParrainage: null }, data: { codeParrainage: code } })
      return r.count ? code : (await prisma.user.findUniqueOrThrow({ where: { id: userId }, select: { codeParrainage: true } })).codeParrainage!
    } catch { /* code déjà pris : on en tire un autre */ }
  }
  throw new Error('Code de parrainage indisponible')
}

/**
 * Un mois offert au parrain (un mois d'offre Essentiel s'il est en offre gratuite) quand le compte du filleul est vraiment ouvert : activation par le commercial, ou premier
 * paiement si l'essai s'ouvre sans validation (sinon il suffirait de créer de faux comptes). Une seule fois par filleul.
 */
export async function recompenserParrain(filleulId: string): Promise<boolean> {
  const f = await prisma.user.findUnique({ where: { id: filleulId }, select: { parrainId: true, parrainRecompenseA: true, prenom: true, parrain: { select: { statut: true, langue: true } } } })
  if (!f?.parrainId || f.parrainRecompenseA || f.parrain?.statut !== 'ACTIF') return false
  const a = await abonnementDe(f.parrainId)
  // Compte bloqué : seul l'admin le rouvre. Le mois n'est pas perdu, il est ajouté au prochain paiement du filleul.
  if (estBloque(a)) return false
  const fin = a && finCouverture(a)
  return prisma.$transaction(async (tx) => {
    const pris = await tx.user.updateMany({ where: { id: filleulId, parrainRecompenseA: null }, data: { parrainRecompenseA: new Date() } })
    if (!pris.count) return false
    if (a?.plan === 'GRATUIT') {
      const { statut: _s, ...essentiel } = ouverture('SOLO')
      const fin = prolonger(null, 1)
      await tx.abonnement.update({ where: { id: a.id }, data: { ...essentiel, essaiJusquAu: fin, dateFin: fin, retourGratuit: true } })
    } else if (a && fin) {
      // Le mois s'ajoute à la fin actuelle, quelle qu'elle soit : période payée si c'est elle qui couvre, sinon période offerte
      const nouvelle = prolonger(fin, 1)
      const paye = !!a.payeJusquAu && a.payeJusquAu.getTime() === fin.getTime()
      await tx.abonnement.update({ where: { id: a.id }, data: { ...(paye ? { payeJusquAu: nouvelle } : { essaiJusquAu: nouvelle }), dateFin: nouvelle } })
    }
    const texte = f.parrain!.langue === 'fr'
      ? `${f.prenom} a rejoint MalafiPro grâce à vous : un mois offert a été ajouté à votre abonnement. Merci !`
      : `انضم ${f.prenom} إلى ملفاتي بفضلكم: أُضيف شهر مجاني إلى اشتراككم. شكراً لكم!`
    await tx.alerte.create({ data: { userId: f.parrainId!, canal: CanalAlerte.IN_APP, typeAlerte: TypeAlerte.ABONNEMENT, message: `parrainage:${filleulId}`, messageAr: texte, cle: `parrainage:${filleulId}`, statut: StatutAlerte.ENVOYEE, envoyeAt: new Date() } })
    return true
  })
}
