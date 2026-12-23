import { logger } from '../../utils/logger'

/**
 * Envoi d'e-mails via l'API HTTP de Resend (pas de dépendance ajoutée).
 * Variables : RESEND_API_KEY, EMAIL_FROM (ex. « MalafiPro <noreply@malafipro.ma> », domaine vérifié chez Resend).
 */
const RESEND_URL = process.env.RESEND_URL || 'https://api.resend.com/emails'

export const emailConfigure = () => !!process.env.RESEND_API_KEY && !!process.env.EMAIL_FROM

export interface OptionsEmail {
  /** Nom affiché de l'expéditeur (cabinet) ; l'adresse reste celle du domaine vérifié. */
  nomExpediteur?: string
  /** La réponse du client arrive chez l'avocat, pas chez MalafiPro. */
  repondreA?: string | null
  piecesJointes?: { nom: string; contenu: Buffer }[]
}

/** « Cabinet Alaoui via MalafiPro <noreply@…> » : guillemets, chevrons et retours à la ligne retirés du nom. */
export function expediteur(nom?: string): string {
  const base = process.env.EMAIL_FROM ?? ''
  const adresse = /<([^>]+)>/.exec(base)?.[1] ?? base.trim()
  const propre = nom?.replace(/[\r\n"<>\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80)
  return propre ? `"${propre} via MalafiPro" <${adresse}>` : base
}

export async function envoyerEmail(m: { to: string; subject: string; html: string; text: string } & OptionsEmail): Promise<boolean> {
  if (!emailConfigure()) return false
  try {
    const r = await fetch(RESEND_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: expediteur(m.nomExpediteur), to: [m.to], subject: m.subject, html: m.html, text: m.text,
        ...(m.repondreA ? { reply_to: m.repondreA } : {}),
        ...(m.piecesJointes?.length ? { attachments: m.piecesJointes.map((p) => ({ filename: p.nom, content: p.contenu.toString('base64') })) } : {}),
      }),
      signal: AbortSignal.timeout(m.piecesJointes?.length ? 30_000 : 15_000),
    })
    if (!r.ok) {
      // Jamais l'adresse dans les journaux : seulement le statut et le message de Resend
      logger.error(`E-mail refusé par Resend : HTTP ${r.status} — ${(await r.text()).slice(0, 300)}`)
      return false
    }
    return true
  } catch (e: any) {
    logger.error(`E-mail non envoyé : ${e?.message ?? e}`)
    return false
  }
}

const echapper = (t: string) => t.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/** Code de réinitialisation du mot de passe (6 chiffres, 10 minutes). */
export function messageCodeReinitialisation(prenom: string, code: string, langue: string = 'ar') {
  const lisible = `${code.slice(0, 3)} ${code.slice(3)}`
  const p = echapper(prenom)
  if (langue === 'fr') return messageCodeReinitialisationFr(p, prenom, lisible)
  return {
    subject: `رمز إعادة تعيين كلمة المرور: ${lisible} · MalafiPro`,
    text: `مرحباً ${prenom}،\n\nرمز إعادة تعيين كلمة المرور على ملفاتي: ${lisible}\nصالح لمدة 10 دقائق. لا تشاركوه مع أي أحد.\n\nإن لم تطلبوا هذا الرمز، تجاهلوا هذه الرسالة: كلمة مروركم لم تتغير.\n\nMalafiPro — ملفاتي`,
    html: `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#F5F3EE;font-family:Tahoma,Arial,sans-serif;color:#15201E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F3EE;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;overflow:hidden">
<tr><td style="background:#083B34;padding:18px 24px;color:#FFFFFF;font-size:20px;font-weight:bold" dir="ltr" align="right">MalafiPro</td></tr>
<tr><td style="padding:24px;text-align:right;font-size:15px;line-height:1.8">
<p style="margin:0 0 12px">مرحباً ${p}،</p>
<p style="margin:0 0 16px">هذا رمز إعادة تعيين كلمة المرور على ملفاتي:</p>
<p dir="ltr" style="margin:0 0 16px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:6px;color:#0E5A4E;background:#E3F0EC;border-radius:12px;padding:14px 0">${lisible}</p>
<p style="margin:0 0 8px;color:#3B4A47">صالح لمدة 10 دقائق. لا تشاركوه مع أي أحد، ولن نطلبه منكم أبداً.</p>
<p style="margin:0;color:#5E6B67;font-size:13px">إن لم تطلبوا هذا الرمز، تجاهلوا هذه الرسالة: كلمة مروركم لم تتغير.</p>
</td></tr></table></td></tr></table></body></html>`,
  }
}

/** Même message pour un compte réglé en français (Paramètres). */
function messageCodeReinitialisationFr(p: string, prenom: string, lisible: string) {
  return {
    subject: `Code de réinitialisation du mot de passe : ${lisible} · MalafiPro`,
    text: `Bonjour ${prenom},\n\nVotre code de réinitialisation du mot de passe MalafiPro : ${lisible}\nValable 10 minutes. Ne le communiquez à personne.\n\nSi vous n'avez pas demandé ce code, ignorez ce message : votre mot de passe n'a pas changé.\n\nMalafiPro`,
    html: `<!doctype html><html lang="fr" dir="ltr"><body style="margin:0;background:#F5F3EE;font-family:Arial,sans-serif;color:#15201E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F3EE;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;overflow:hidden">
<tr><td style="background:#083B34;padding:18px 24px;color:#FFFFFF;font-size:20px;font-weight:bold" align="left">MalafiPro</td></tr>
<tr><td style="padding:24px;text-align:left;font-size:15px;line-height:1.7">
<p style="margin:0 0 12px">Bonjour ${p},</p>
<p style="margin:0 0 16px">Voici votre code de réinitialisation du mot de passe MalafiPro :</p>
<p style="margin:0 0 16px;text-align:center;font-size:32px;font-weight:bold;letter-spacing:6px;color:#0E5A4E;background:#E3F0EC;border-radius:12px;padding:14px 0">${lisible}</p>
<p style="margin:0 0 8px;color:#3B4A47">Valable 10 minutes. Ne le communiquez à personne : nous ne vous le demanderons jamais.</p>
<p style="margin:0;color:#5E6B67;font-size:13px">Si vous n'avez pas demandé ce code, ignorez ce message : votre mot de passe n'a pas changé.</p>
</td></tr></table></td></tr></table></body></html>`,
  }
}

/**
 * Message générique (alertes de délais, invitations, avis à l'administrateur) dans la langue du compte.
 * `lignes` : paragraphes en texte brut (échappés ici) ; `bouton` : lien principal facultatif.
 */
export function messageSimple(o: { langue?: string; sujet: string; titre: string; lignes: string[]; bouton?: { texte: string; url: string }; pied?: string; enTete?: string }) {
  const fr = o.langue === 'fr'
  const dir = fr ? 'ltr' : 'rtl', align = fr ? 'left' : 'right'
  const corps = o.lignes.map((l) => `<p style="margin:0 0 12px">${echapper(l).replace(/\n/g, '<br>')}</p>`).join('')
  const bouton = o.bouton
    ? `<p style="margin:18px 0 8px;text-align:center"><a href="${echapper(o.bouton.url)}" style="display:inline-block;background:#083B34;color:#FFFFFF;text-decoration:none;font-weight:bold;border-radius:999px;padding:12px 22px">${echapper(o.bouton.texte)}</a></p>`
    : ''
  const pied = o.pied ?? (fr ? 'MalafiPro — suivi de vos dossiers sur mahakim.ma. Réglez vos alertes dans Paramètres › Notifications.' : 'ملفاتي — متابعة ملفاتكم على محاكم. عدّلوا التنبيهات من الإعدادات › التنبيهات.')
  return {
    subject: o.sujet,
    text: [o.titre, '', ...o.lignes, ...(o.bouton ? ['', `${o.bouton.texte} : ${o.bouton.url}`] : []), '', pied].join('\n'),
    html: `<!doctype html><html lang="${fr ? 'fr' : 'ar'}" dir="${dir}"><body style="margin:0;background:#F5F3EE;font-family:${fr ? 'Arial' : 'Tahoma,Arial'},sans-serif;color:#15201E">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F3EE;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#FFFFFF;border:1px solid #E4E0D6;border-radius:16px;overflow:hidden">
<tr><td style="background:#083B34;padding:18px 24px;color:#FFFFFF;font-size:20px;font-weight:bold" dir="${o.enTete ? dir : 'ltr'}" align="${align}">${o.enTete ? echapper(o.enTete) : 'MalafiPro'}</td></tr>
<tr><td dir="${dir}" style="padding:24px;text-align:${align};font-size:15px;line-height:1.8">
<p style="margin:0 0 14px;font-size:18px;font-weight:bold">${echapper(o.titre)}</p>${corps}${bouton}
<p style="margin:16px 0 0;color:#5E6B67;font-size:12px">${echapper(pied)}</p>
</td></tr></table></td></tr></table></body></html>`,
  }
}
