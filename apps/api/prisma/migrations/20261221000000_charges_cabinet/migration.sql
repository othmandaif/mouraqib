-- Charges du cabinet (comptabilité de l'avocat : bénéfice = encaissements - charges)
CREATE TYPE "CategorieCharge" AS ENUM ('LOYER', 'SALAIRES', 'FRAIS_JUSTICE', 'DEPLACEMENTS', 'FOURNITURES', 'LOGICIELS', 'IMPOTS', 'AUTRE');

CREATE TABLE "ChargeCabinet" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "cabinetId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "categorie" "CategorieCharge" NOT NULL,
    "libelle" TEXT NOT NULL,
    "montantCentimes" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChargeCabinet_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ChargeCabinet_userId_date_idx" ON "ChargeCabinet"("userId", "date");
