import { CanalAlerte, StatutAlerte, TypeAlerte } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { etatAbonnement } from './offres'

/**
 * Fin de période offerte ou payée dans 7 jours (ou dépassée) : une alerte dans l'app pour l'avocat,
 * une fois par compte et par fin. Le commercial voit ces comptes dans /admin/comptes (« للمتابعة »).
 */
export async function alerterFinsAbonnement(): Promise<number> {
  const abonnements = await prisma.abonnement.findMany({
    where: { statut: 'ACTIF', userId: { not: null } },
    select: { plan: true, userId: true, essaiJusquAu: true, payeJusquAu: true, dateFin: true, user: { select: { prenom: true, nom: true, telephone: true, langue: true } } },
  })
  let n = 0
  for (const a of abonnements) {
    const { etat, fin, joursRestants } = etatAbonnement(a)
    if (!fin || (etat !== 'A_RENOUVELER' && etat !== 'GRACE')) continue
    const cle = `abonnement:fin:${fin.toISOString().slice(0, 10)}`
    if (await prisma.alerte.findFirst({ where: { userId: a.userId!, message: cle } })) continue
    // Texte dans la langue du compte (Paramètres)
    const texte = a.user?.langue === 'fr'
      ? joursRestants! >= 0
        ? `Votre abonnement se termine dans ${joursRestants} jours. Contactez-nous pour le renouveler. Sinon, votre compte passera à l'offre gratuite : vos dossiers restent suivis et les alertes continuent.`
        : 'Votre abonnement est arrivé à échéance. Sans renouvellement, votre compte passe à l’offre gratuite : vos dossiers restent suivis, mais l’assistant et les ajouts s’arrêtent.'
      : joursRestants! >= 0
      ? `تنتهي فترة اشتراككم بعد ${joursRestants} أيام. تواصلوا معنا للتجديد. وإلا ينتقل حسابكم إلى العرض المجاني: تبقى ملفاتكم متابَعة وتستمر التنبيهات.`
      : 'انتهت فترة اشتراككم. دون تجديد، ينتقل حسابكم إلى العرض المجاني: تبقى ملفاتكم متابَعة، ويتوقف المساعد وإضافة الملفات.'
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
  return prisma.abonnement.findFirst({
    where: { statut: 'ACTIF', OR: [{ userId }, ...(u?.cabinetId ? [{ cabinetId: u.cabinetId }, { user: { cabinetId: u.cabinetId } }] : [])] },
    orderBy: { dateDebut: 'desc' },
  })
}
