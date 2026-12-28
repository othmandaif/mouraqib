-- Avocat inscrit sur la plateforme, pas encore client payant. Seul dans sa migration : PostgreSQL interdit d'utiliser une valeur d'enum dans la transaction qui l'ajoute.
ALTER TYPE "EtatProspect" ADD VALUE IF NOT EXISTS 'INSCRIT' BEFORE 'CLIENT';
