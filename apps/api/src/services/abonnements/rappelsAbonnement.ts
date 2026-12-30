import { CanalAlerte, StatutAlerte, TypeAlerte } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { jourMaroc } from '../../utils/dateMaroc'
import { bloqueALaFin, estBloque, etatAbonnement } from './offres'

const jour = (d: Date) => jourMaroc(d).split('-').reverse().join('/')

/**
 * Fin de période offerte ou payée dans 7 jours (ou dépassée) : une alerte dans l'app pour l'avocat,
 * une fois par compte et par fin. Le commercial voit ces comptes dans /admin/comptes (« للمتابعة »).
 */
export async function alerterFinsAbonnement(): Promise<number> {
  const abonnements = await prisma.abonnement.findMany({
    where: { statut: 'ACTIF', userId: { not: null } },
    select: { plan: true, userId: true, essaiJusquAu: true, payeJusquAu: true, dateFin: true, retourGratuit: true, user: { select: { prenom: true, nom: true, telephone: true, langue: true } } },
  })
  let n = 0
  for (const a of abonnements) {
    const { etat, fin } = etatAbonnement(a)
    if (!fin || (etat !== 'A_RENOUVELER' && etat !== 'GRACE')) continue
    const cle = `abonnement:fin:${fin.toISOString().slice(0, 10)}`
    if (await prisma.alerte.findFirst({ where: { userId: a.userId!, message: cle } })) continue
    // Texte dans la langue du compte (Paramètres)
    const fr = a.user?.langue === 'fr'
    // Essai ou abonnement payé : le compte sera bloqué. Mois de parrainage d'un compte gratuit : retour au gratuit.
    const texte = etat === 'GRACE'
      ? fr ? 'Votre période offerte est terminée. Sans abonnement, votre compte passe à l’offre gratuite : vos dossiers restent suivis, mais l’assistant et les ajouts s’arrêtent.'
        : 'انتهت الفترة المهداة. دون اشتراك، ينتقل حسابكم إلى العرض المجاني: تبقى ملفاتكم متابَعة، ويتوقف المساعد وإضافة الملفات.'
      : bloqueALaFin(a) && !a.payeJusquAu
        ? fr ? `Votre essai se termine le ${jour(fin)}. Contactez-nous pour vous abonner : après cette date, votre compte est bloqué, et le suivi de vos dossiers et vos alertes s’arrêtent. Vos données sont conservées.`
          : `تنتهي فترتكم المجانية يوم ${jour(fin)}. تواصلوا معنا للاشتراك: بعد هذا التاريخ يُوقف حسابكم، وتتوقف متابعة ملفاتكم وتنبيهاتها. بياناتكم محفوظة.`
      : a.payeJusquAu
        ? fr ? `Votre abonnement se termine le ${jour(fin)}. Contactez-nous pour le renouveler : après cette date, votre compte est bloqué, et le suivi de vos dossiers et vos alertes s’arrêtent jusqu’au renouvellement. Vos données sont conservées.`
          : `ينتهي اشتراككم يوم ${jour(fin)}. تواصلوا معنا للتجديد: بعد هذا التاريخ يُوقف حسابكم، وتتوقف متابعة ملفاتكم وتنبيهاتها حتى التجديد. بياناتكم محفوظة.`
        : fr ? `Votre période offerte se termine le ${jour(fin)}. Sans abonnement, votre compte passera à l’offre gratuite : vos dossiers restent suivis et les alertes continuent.`
          : `تنتهي الفترة المهداة يوم ${jour(fin)}. دون اشتراك ينتقل حسابكم إلى العرض المجاني: تبقى ملفاتكم متابَعة وتستمر التنبيهات.`
    await prisma.alerte.create({
      data: { userId: a.userId!, canal: CanalAlerte.IN_APP, typeAlerte: TypeAlerte.ABONNEMENT, message: cle, messageAr: texte, statut: StatutAlerte.ENVOYEE, envoyeAt: new Date() },
    })
    n++
  }
  return n
}

/** Abonnement de l'utilisateur, ou celui de son cabinet pour un membre invité. */
export async function abonnementDe(userId: string) {
  const u = await prisma.user.findUnique({ where: { id: userId }, select: { cabinetId: true } })
  return abonnementActif(userId, u?.cabinetId)
}

export const abonnementActif = (userId: string, cabinetId?: string | null) => prisma.abonnement.findFirst({
  where: { statut: 'ACTIF', OR: [{ userId }, ...(cabinetId ? [{ cabinetId }, { user: { cabinetId } }] : [])] },
  orderBy: { dateDebut: 'desc' },
})

/** Essai ou abonnement payé terminé : le compte (et tout son cabinet) n'a plus accès à rien et n'est plus suivi (voir suivi.ts). */
export const compteBloque = async (userId: string) => estBloque(await abonnementDe(userId))
