-- CreateEnum
CREATE TYPE "EtatProspect" AS ENUM ('A_APPELER', 'CONTACTE', 'SANS_REPONSE', 'A_RAPPELER', 'INTERESSE', 'RENDEZ_VOUS', 'CLIENT', 'REFUSE', 'NUMERO_FAUX');

-- AlterEnum
ALTER TYPE "UserRole" ADD VALUE 'COMMERCIAL';

-- AlterTable
ALTER TABLE "Paiement" ADD COLUMN     "mois" INTEGER;

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "commercialId" TEXT,
ADD COLUMN     "formationFaite" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "Prospect" (
    "id" TEXT NOT NULL,
    "nom" TEXT NOT NULL,
    "telephone" TEXT NOT NULL,
    "telephone2" TEXT,
    "mobile" BOOLEAN NOT NULL DEFAULT true,
    "ville" TEXT NOT NULL,
    "priorite" TEXT NOT NULL DEFAULT 'B',
    "source" TEXT,
    "etat" "EtatProspect" NOT NULL DEFAULT 'A_APPELER',
    "commercialId" TEXT,
    "compteId" TEXT,
    "contacteAt" TIMESTAMP(3),
    "rappelAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Prospect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SuiviProspect" (
    "id" TEXT NOT NULL,
    "prospectId" TEXT NOT NULL,
    "commercialId" TEXT,
    "etat" "EtatProspect" NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "SuiviProspect_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Commission" (
    "id" TEXT NOT NULL,
    "commercialId" TEXT NOT NULL,
    "paiementId" TEXT,
    "clientId" TEXT NOT NULL,
    "plan" TEXT NOT NULL,
    "moisAnnee" TEXT NOT NULL,
    "baseCentimes" INTEGER NOT NULL,
    "montantCentimes" INTEGER NOT NULL,
    "verseeAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Commission_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_telephone_key" ON "Prospect"("telephone");

-- CreateIndex
CREATE UNIQUE INDEX "Prospect_compteId_key" ON "Prospect"("compteId");

-- CreateIndex
CREATE INDEX "Prospect_commercialId_etat_idx" ON "Prospect"("commercialId", "etat");

-- CreateIndex
CREATE INDEX "Prospect_priorite_nom_idx" ON "Prospect"("priorite", "nom");

-- CreateIndex
CREATE INDEX "Prospect_ville_idx" ON "Prospect"("ville");

-- CreateIndex
CREATE INDEX "SuiviProspect_prospectId_createdAt_idx" ON "SuiviProspect"("prospectId", "createdAt");

-- CreateIndex
CREATE INDEX "SuiviProspect_commercialId_createdAt_idx" ON "SuiviProspect"("commercialId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Commission_paiementId_key" ON "Commission"("paiementId");

-- CreateIndex
CREATE INDEX "Commission_commercialId_moisAnnee_idx" ON "Commission"("commercialId", "moisAnnee");

-- CreateIndex
CREATE INDEX "Commission_clientId_idx" ON "Commission"("clientId");

-- CreateIndex
CREATE INDEX "User_commercialId_idx" ON "User"("commercialId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_commercialId_fkey" FOREIGN KEY ("commercialId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prospect" ADD CONSTRAINT "Prospect_commercialId_fkey" FOREIGN KEY ("commercialId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prospect" ADD CONSTRAINT "Prospect_compteId_fkey" FOREIGN KEY ("compteId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SuiviProspect" ADD CONSTRAINT "SuiviProspect_prospectId_fkey" FOREIGN KEY ("prospectId") REFERENCES "Prospect"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SuiviProspect" ADD CONSTRAINT "SuiviProspect_commercialId_fkey" FOREIGN KEY ("commercialId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_commercialId_fkey" FOREIGN KEY ("commercialId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Commission" ADD CONSTRAINT "Commission_paiementId_fkey" FOREIGN KEY ("paiementId") REFERENCES "Paiement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

