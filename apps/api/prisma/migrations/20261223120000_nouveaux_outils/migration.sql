-- CreateEnum
CREATE TYPE "StatutTexte" AS ENUM ('EN_ATTENTE', 'PRET', 'VIDE', 'INDISPONIBLE', 'ECHEC');

-- AlterTable
ALTER TABLE "User" ADD COLUMN     "codeParrainage" TEXT,
ADD COLUMN     "parrainId" TEXT,
ADD COLUMN     "parrainRecompenseA" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "PieceDossier" (
    "id" TEXT NOT NULL,
    "dossierId" TEXT NOT NULL,
    "auteurId" TEXT,
    "nom" TEXT NOT NULL,
    "mime" TEXT NOT NULL,
    "taille" INTEGER NOT NULL,
    "chemin" TEXT NOT NULL,
    "statutTexte" "StatutTexte" NOT NULL DEFAULT 'EN_ATTENTE',
    "texte" TEXT,
    "recherche" TEXT,
    "partageClient" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PieceDossier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NoteDossier" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "dossierId" TEXT,
    "texte" TEXT NOT NULL,
    "estTache" BOOLEAN NOT NULL DEFAULT false,
    "echeance" TIMESTAMP(3),
    "faiteAt" TIMESTAMP(3),
    "dictee" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "NoteDossier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartageDossier" (
    "id" TEXT NOT NULL,
    "dossierId" TEXT NOT NULL,
    "langue" TEXT NOT NULL DEFAULT 'ar',
    "message" TEXT,
    "expireAt" TIMESTAMP(3) NOT NULL,
    "vues" INTEGER NOT NULL DEFAULT 0,
    "derniereVue" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PartageDossier_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RelanceFacture" (
    "id" TEXT NOT NULL,
    "factureId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "niveau" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RelanceFacture_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PieceDossier_dossierId_createdAt_idx" ON "PieceDossier"("dossierId", "createdAt");

-- CreateIndex
CREATE INDEX "PieceDossier_statutTexte_idx" ON "PieceDossier"("statutTexte");

-- CreateIndex
CREATE INDEX "NoteDossier_userId_faiteAt_idx" ON "NoteDossier"("userId", "faiteAt");

-- CreateIndex
CREATE INDEX "NoteDossier_dossierId_createdAt_idx" ON "NoteDossier"("dossierId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "PartageDossier_dossierId_key" ON "PartageDossier"("dossierId");

-- CreateIndex
CREATE INDEX "RelanceFacture_factureId_createdAt_idx" ON "RelanceFacture"("factureId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "User_codeParrainage_key" ON "User"("codeParrainage");

-- CreateIndex
CREATE INDEX "User_parrainId_idx" ON "User"("parrainId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_parrainId_fkey" FOREIGN KEY ("parrainId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PieceDossier" ADD CONSTRAINT "PieceDossier_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteDossier" ADD CONSTRAINT "NoteDossier_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoteDossier" ADD CONSTRAINT "NoteDossier_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartageDossier" ADD CONSTRAINT "PartageDossier_dossierId_fkey" FOREIGN KEY ("dossierId") REFERENCES "Dossier"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RelanceFacture" ADD CONSTRAINT "RelanceFacture_factureId_fkey" FOREIGN KEY ("factureId") REFERENCES "Facture"("id") ON DELETE CASCADE ON UPDATE CASCADE;

