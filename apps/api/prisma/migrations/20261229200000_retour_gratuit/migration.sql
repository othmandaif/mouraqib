-- Mois Essentiel offert par le parrainage à un compte gratuit : à sa fin, retour au gratuit au lieu du blocage
ALTER TABLE "Abonnement" ADD COLUMN "retourGratuit" BOOLEAN NOT NULL DEFAULT false;
-- Mois déjà offerts : l'offre d'avant n'a pas été gardée. Dans le doute, un parrain récompensé qui n'a jamais payé n'est pas bloqué.
UPDATE "Abonnement" a SET "retourGratuit" = true
WHERE a."statut" = 'ACTIF' AND a."plan" = 'SOLO' AND a."payeJusquAu" IS NULL AND a."essaiJusquAu" IS NOT NULL
  AND EXISTS (SELECT 1 FROM "User" f WHERE f."parrainId" = a."userId" AND f."parrainRecompenseA" IS NOT NULL);
