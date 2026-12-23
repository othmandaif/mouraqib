-- Essai ramené à 14 jours pour tous (décision du 23 déc. 2026), comptes déjà inscrits compris.
-- Seuls les essais encore en cours et sans aucun paiement sont raccourcis : 14 jours après le début de l'abonnement.
-- L'ancienne date de fin est gardée dans la note interne (visible dans /admin) pour pouvoir la remettre au cas par cas.
UPDATE "Abonnement"
SET "note" = concat_ws(E'\n', NULLIF("note", ''), 'Essai ramené à 14 jours (fin prévue avant : ' || to_char("essaiJusquAu", 'YYYY-MM-DD') || ')'),
    "essaiJusquAu" = "dateDebut" + INTERVAL '14 days',
    "dateFin" = "dateDebut" + INTERVAL '14 days',
    "updatedAt" = CURRENT_TIMESTAMP
WHERE "statut" = 'ACTIF'
  AND "payeJusquAu" IS NULL
  AND "essaiJusquAu" > CURRENT_TIMESTAMP
  AND "essaiJusquAu" > "dateDebut" + INTERVAL '14 days';
