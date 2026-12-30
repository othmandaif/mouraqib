// Après un déploiement, un onglet ouvert avant la mise en ligne réclame les fichiers JavaScript de l'ANCIENNE
// version (page-<ancien hash>.js) : ils n'existent plus → 404 → « This page couldn't load » (régression du 20/12, 21h08,
// sur /dossiers/[id] et /admin/[onglet]). Une erreur de chargement de code se règle par un rechargement complet,
// qui récupère la nouvelle version. Une seule tentative par adresse et par minute : jamais de boucle.

const CLE = 'mp:recharge-version'

export function estErreurDeChargement(e: unknown): boolean {
  const err = e as { name?: string; message?: string } | null
  const texte = `${err?.name ?? ''} ${err?.message ?? ''}`
  return /ChunkLoadError|Loading chunk|Loading CSS chunk|Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module/i.test(texte)
}

/** Recharge la page une fois (retourne false si une recharge vient déjà d'être tentée pour cette adresse). */
export function rechargerUneFois(): boolean {
  if (typeof window === 'undefined') return false
  try {
    const deja = JSON.parse(sessionStorage.getItem(CLE) || 'null') as { url: string; t: number } | null
    if (deja && deja.url === location.pathname && Date.now() - deja.t < 60_000) return false
    sessionStorage.setItem(CLE, JSON.stringify({ url: location.pathname, t: Date.now() }))
  } catch { /* navigation privée : on recharge quand même une fois */ }
  window.location.reload()
  return true
}
