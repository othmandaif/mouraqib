-- Corrections du rapport d'audit du 20/12/2026

-- T-02 : délais du jugement comptés depuis la NOTIFICATION, camp déduit du résultat
CREATE TYPE "ResultatJugement" AS ENUM ('FAVORABLE', 'DEFAVORABLE', 'PARTIEL');
ALTER TABLE "Evenement" ADD COLUMN "dateNotification" TIMESTAMP(3);
ALTER TABLE "Evenement" ADD COLUMN "resultat" "ResultatJugement";

-- Les délais d'appel / d'opposition calculés à partir de la date du JUGEMENT (sans notification connue) étaient faux :
-- ils sont retirés s'ils ne sont pas cochés « faits ». Ils seront recréés à la saisie de la date de notification
-- (fiche du dossier) ou à la lecture de la notification sur mahakim.
DELETE FROM "Alerte" a USING "Echeance" e, "Evenement" v
WHERE a."echeanceId" = e.id AND e."evenementId" = v.id
  AND v."typeEvenement" IN ('JUGEMENT_RENDU', 'ORDONNANCE_RENDUE') AND e."typeDelai" IN ('APPEL', 'OPPOSITION')
  AND NOT e."estComplete";
DELETE FROM "Echeance" e USING "Evenement" v
WHERE e."evenementId" = v.id
  AND v."typeEvenement" IN ('JUGEMENT_RENDU', 'ORDONNANCE_RENDUE') AND e."typeDelai" IN ('APPEL', 'OPPOSITION')
  AND NOT e."estComplete";

-- M-04 : saisie manuelle d'un dossier non publié
ALTER TABLE "Dossier" ADD COLUMN "saisieManuelle" BOOLEAN NOT NULL DEFAULT false;

-- M-21 : TVA réglée une fois, remise et provision sur la facture
ALTER TABLE "ProfilFacturation" ADD COLUMN "tauxTvaDefaut" DOUBLE PRECISION;
ALTER TABLE "Facture" ADD COLUMN "remiseCentimes" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "Facture" ADD COLUMN "provisionCentimes" INTEGER NOT NULL DEFAULT 0;

-- T-04 / M-22 : déduplication des alertes
ALTER TABLE "Alerte" ADD COLUMN "cle" TEXT;
CREATE UNIQUE INDEX "Alerte_userId_canal_cle_key" ON "Alerte"("userId", "canal", "cle");
