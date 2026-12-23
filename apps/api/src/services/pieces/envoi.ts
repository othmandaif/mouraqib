import type { Response } from 'express'
import { cheminAbsolu, TYPES_PIECES, type MimePiece } from './stockage'

/** Envoie une pièce au navigateur (affichage dans l'onglet, ou téléchargement). Jamais gardée en cache. */
export function envoyerPiece(res: Response, p: { nom: string; mime: string; chemin: string }, telecharger = false): void {
  const ext = TYPES_PIECES[p.mime as MimePiece] ?? 'bin'
  const nom = p.nom.toLowerCase().endsWith(`.${ext}`) ? p.nom : `${p.nom}.${ext}`
  const enLigne = !telecharger && ext !== 'docx'
  res.setHeader('Content-Type', p.mime)
  res.setHeader('Content-Disposition', `${enLigne ? 'inline' : 'attachment'}; filename="piece.${ext}"; filename*=UTF-8''${encodeURIComponent(nom)}`)
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'; frame-ancestors 'none'")
  res.sendFile(cheminAbsolu(p.chemin), { cacheControl: false }, (err) => {
    if (err && !res.headersSent) res.status(404).json({ error: 'Fichier introuvable' })
  })
}
