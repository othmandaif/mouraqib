-- AlterTable
ALTER TABLE "Client" ADD COLUMN     "langue" TEXT,
ADD COLUMN     "traductions" JSONB;

-- AlterTable
ALTER TABLE "Facture" ADD COLUMN     "langue" TEXT NOT NULL DEFAULT 'ar',
ADD COLUMN     "relancesPausees" BOOLEAN NOT NULL DEFAULT false;

-- AlterTable
ALTER TABLE "ProfilFacturation" ADD COLUMN     "traductions" JSONB;

-- AlterTable
ALTER TABLE "RelanceFacture" ADD COLUMN     "automatique" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "canal" TEXT NOT NULL DEFAULT 'WHATSAPP',
ADD COLUMN     "cle" TEXT,
ADD COLUMN     "erreur" TEXT,
ADD COLUMN     "essais" INTEGER NOT NULL DEFAULT 1,
ADD COLUMN     "etape" INTEGER,
ADD COLUMN     "statut" TEXT NOT NULL DEFAULT 'ENVOYEE',
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- CreateTable
CREATE TABLE "ProcedureRelance" (
    "espace" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "envoiAuto" BOOLEAN NOT NULL DEFAULT false,
    "canalEnvoi" TEXT NOT NULL DEFAULT 'EMAIL',
    "relanceAuto" BOOLEAN NOT NULL DEFAULT false,
    "etapes" JSONB NOT NULL,
    "whatsappMode" TEXT NOT NULL DEFAULT 'PERSONNEL',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProcedureRelance_pkey" PRIMARY KEY ("espace")
);

-- CreateTable
CREATE TABLE "RapportIA" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "periode" TEXT NOT NULL,
    "debut" TIMESTAMP(3) NOT NULL,
    "fin" TIMESTAMP(3) NOT NULL,
    "langue" TEXT NOT NULL,
    "contenu" JSONB NOT NULL,
    "cle" TEXT,
    "luAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RapportIA_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ActionAssistant" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "conversationId" TEXT,
    "messageId" TEXT,
    "type" TEXT NOT NULL,
    "params" JSONB NOT NULL,
    "apercu" JSONB NOT NULL,
    "statut" TEXT NOT NULL DEFAULT 'PROPOSEE',
    "resultat" JSONB,
    "expireAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "decideeAt" TIMESTAMP(3),

    CONSTRAINT "ActionAssistant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "RapportIA_cle_key" ON "RapportIA"("cle");

-- CreateIndex
CREATE INDEX "RapportIA_userId_createdAt_idx" ON "RapportIA"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ActionAssistant_userId_createdAt_idx" ON "ActionAssistant"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "ActionAssistant_conversationId_idx" ON "ActionAssistant"("conversationId");

-- CreateIndex
CREATE UNIQUE INDEX "RelanceFacture_cle_key" ON "RelanceFacture"("cle");

-- AddForeignKey
ALTER TABLE "RapportIA" ADD CONSTRAINT "RapportIA_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ActionAssistant" ADD CONSTRAINT "ActionAssistant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- Factures existantes : gardent la langue dans laquelle l'avocat les voyait (langue de son compte)
UPDATE "Facture" f SET "langue" = u."langue" FROM "User" u WHERE u."id" = f."userId" AND u."langue" IN ('ar', 'fr');
