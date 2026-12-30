-- CreateEnum
CREATE TYPE "NatureLien" AS ENUM ('APPEL', 'CASSATION', 'NOTIFICATION', 'EXECUTION', 'CONNEXE');

-- CreateEnum
CREATE TYPE "TypeSuivi" AS ENUM ('PV', 'ASSURANCE');

-- CreateEnum
CREATE TYPE "StatutSuivi" AS ENUM ('PV_ENQUETE', 'PV_PARQUET', 'PV_DOSSIER', 'PV_CLASSE', 'EXE_PREPARATION', 'EXE_DEPOSEE', 'EXE_NOTIFIEE', 'EXE_DIFFICULTE', 'EXE_CONSIGNEE', 'EXE_PAYEE', 'EXE_REMISE');

-- AlterEnum
ALTER TYPE "TypeAlerte" ADD VALUE 'SUIVI';

-- AlterTable
ALTER TABLE "Alerte" ADD COLUMN     "suiviId" TEXT;

-- AlterTable
ALTER TABLE "Evenement" ADD COLUMN     "premiereAudience" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "LienDossier" (
    "id" TEXT NOT NULL,
    "origineId" TEXT NOT NULL,
    "suiteId" TEXT NOT NULL,
    "nature" "NatureLien" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LienDossier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Suivi" (
    "id" TEXT NOT NULL,
    "type" "TypeSuivi" NOT NULL,
    "statut" "StatutSuivi" NOT NULL,
    "numero" TEXT,
    "service" TEXT,
    "typePolice" INTEGER,
    "datePv" TIMESTAMP(3),
    "compagnie" TEXT,
    "numeroInaba" TEXT,
    "montantCentimes" INTEGER,
    "courAppel" TEXT,
    "tribunal" TEXT,
    "objet" TEXT,
    "luAt" TIMESTAMP(3),
    "lu" JSONB,
    "rappelJours" INTEGER NOT NULL DEFAULT 15,
    "rappelAt" TIMESTAMP(3),
    "userId" TEXT NOT NULL,
    "clientId" TEXT,
    "dossierId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Suivi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EtapeSuivi" (
    "id" TEXT NOT NULL,
    "suiviId" TEXT NOT NULL,
    "statut" "StatutSuivi" NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "note" TEXT,
    "montantCentimes" INTEGER,
    "reference" TEXT,
    "auto" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EtapeSuivi_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "LienDossier_suiteId_idx" ON "LienDossier"("suiteId");

-- CreateIndex
CREATE UNIQUE INDEX "LienDossier_origineId_suiteId_key" ON "LienDossier"("origineId", "suiteId");

-- CreateIndex
CREATE INDEX "Suivi_userId_type_idx" ON "Suivi"("userId", "type");

-- CreateIndex
CREATE INDEX "Suivi_dossierId_idx" ON "Suivi"("dossierId");

-- CreateIndex
CREATE INDEX "Suivi_rappelAt_idx" ON "Suivi"("rappelAt");

-- CreateIndex
CREATE INDEX "EtapeSuivi_suiviId_date_idx" ON "EtapeSuivi"("suiviId", "date");

-- AddForeignKey
ALTER TABLE "LienDossier" ADD CONSTRAINT "LienDossier_origineId_fkey" FOREIGN KEY ("origineId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LienDossier" ADD CONSTRAINT "LienDossier_suiteId_fkey" FOREIGN KEY ("suiteId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suivi" ADD CONSTRAINT "Suivi_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suivi" ADD CONSTRAINT "Suivi_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "Client"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Suivi" ADD CONSTRAINT "Suivi_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EtapeSuivi" ADD CONSTRAINT "EtapeSuivi_suiviId_fkey" FOREIGN KEY ("suiviId") REFERENCES "Suivi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alerte" ADD CONSTRAINT "Alerte_suiviId_fkey" FOREIGN KEY ("suiviId") REFERENCES "Suivi"("id") ON DELETE CASCADE ON UPDATE CASCADE;

