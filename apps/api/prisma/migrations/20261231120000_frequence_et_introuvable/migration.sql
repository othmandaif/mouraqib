-- Fréquence de lecture sur mahakim choisie par l'avocat (heures ; NULL = automatique), et dossier que mahakim ne connaît pas
ALTER TABLE "Dossier" ADD COLUMN "frequenceVerif" INTEGER;
ALTER TABLE "Dossier" ADD COLUMN "introuvableAt" TIMESTAMP(3);
