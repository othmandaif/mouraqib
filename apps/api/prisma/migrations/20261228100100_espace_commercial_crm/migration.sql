-- Coordonnées du commercial sur ses factures (adresse, ICE, IF, RIB)
ALTER TABLE "User" ADD COLUMN "coordonneesFacture" JSONB;

-- L'espace commercial est en français
UPDATE "User" SET "langue" = 'fr' WHERE "role" = 'COMMERCIAL';

-- « Client » veut maintenant dire « a payé » : les autres comptes ouverts passent à « Inscrit »
UPDATE "Prospect" p SET "etat" = 'INSCRIT'
WHERE p."etat" = 'CLIENT' AND NOT EXISTS (
  SELECT 1 FROM "Paiement" pa JOIN "Abonnement" a ON a."id" = pa."abonnementId"
  WHERE a."userId" = p."compteId" AND pa."statut" = 'REUSSI'
);
