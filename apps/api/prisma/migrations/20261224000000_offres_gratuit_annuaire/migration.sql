-- Offre gratuite à la place de l'essai, offre Premium, annuaire public des avocats
ALTER TYPE "PlanAbonnement" ADD VALUE IF NOT EXISTS 'PREMIUM' AFTER 'CABINET';

-- Offre gratuite : 5 dossiers (3 auparavant), sans date de fin. Les essais en cours vont jusqu'à leur terme.
UPDATE "Abonnement" SET "maxDossiers" = 5, "essaiJusquAu" = NULL, "dateFin" = NULL WHERE "plan" = 'GRATUIT' AND "maxDossiers" BETWEEN 0 AND 5;

CREATE TABLE "FicheAvocat" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "nomAr" TEXT,
    "nomFr" TEXT,
    "barreau" TEXT,
    "ville" TEXT NOT NULL,
    "specialites" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "langues" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "anneeSerment" INTEGER,
    "adresse" TEXT,
    "telephone" TEXT,
    "email" TEXT,
    "presentation" TEXT,
    "photo" BOOLEAN NOT NULL DEFAULT false,
    "publiee" BOOLEAN NOT NULL DEFAULT false,
    "accordOrdreAt" TIMESTAMP(3),
    "verifieeAt" TIMESTAMP(3),
    "masqueeAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FicheAvocat_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "FicheAvocat_userId_key" ON "FicheAvocat"("userId");
CREATE UNIQUE INDEX "FicheAvocat_slug_key" ON "FicheAvocat"("slug");
CREATE INDEX "FicheAvocat_ville_idx" ON "FicheAvocat"("ville");

ALTER TABLE "FicheAvocat" ADD CONSTRAINT "FicheAvocat_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
