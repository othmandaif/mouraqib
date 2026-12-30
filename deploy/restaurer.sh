#!/usr/bin/env bash
# Contrôler ou restaurer une sauvegarde.
#   bash deploy/restaurer.sh --essai [fichier.dump]     restaure dans une base temporaire, compte les lignes, efface la base temporaire
#   bash deploy/restaurer.sh --pour-de-vrai fichier.dump  REMPLACE la base de production (confirmation demandée)
# Sans fichier : la sauvegarde locale la plus récente.
set -euo pipefail
cd "$(dirname "$0")/.."
MODE=${1:-}; DOSSIER=${SAUVEGARDE_DOSSIER:-/opt/malafipro-sauvegardes}
FICHIER=${2:-$(ls -1t "$DOSSIER"/malafipro-*.dump 2>/dev/null | head -1 || true)}
if [ ! -s "$FICHIER" ]; then echo "Aucune sauvegarde trouvée" >&2; exit 1; fi
set -a; . deploy/.env.prod; set +a
UTIL="${POSTGRES_USER:-mouraqib}"; BASE="${POSTGRES_DB:-mouraqib_dev}"
C="docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod"
sql() { $C exec -T postgres psql -v ON_ERROR_STOP=1 -U "$UTIL" -d "$1" -tAc "$2" | tr -d '[:space:]'; }

case "$MODE" in
  --essai)
    T=essai_restauration
    trap 'sql postgres "DROP DATABASE IF EXISTS $T" > /dev/null' EXIT
    sql postgres "DROP DATABASE IF EXISTS $T" > /dev/null; sql postgres "CREATE DATABASE $T" > /dev/null
    $C exec -T postgres pg_restore -U "$UTIL" -d "$T" --no-owner --exit-on-error < "$FICHIER"
    echo "Fichier : $FICHIER"
    for t in '"User"' '"Dossier"' '"Echeance"' '"PieceDossier"' chunk_juridique; do
      if [ "$(sql "$T" "SELECT to_regclass('$t') IS NOT NULL")" = t ]; then echo "$t : $(sql "$T" "SELECT count(*) FROM $t") lignes"; else echo "$t : table absente"; fi
    done
    echo "La sauvegarde se restaure correctement." ;;
  --pour-de-vrai)
    read -r -p "Remplacer la base $BASE par $FICHIER ? Taper RESTAURER : " rep
    [ "$rep" = RESTAURER ] || { echo "Annulé"; exit 1; }
    $C stop api
    # Une seule transaction : si la restauration échoue, la base actuelle reste intacte
    $C exec -T postgres pg_restore -U "$UTIL" -d "$BASE" --clean --if-exists --no-owner --single-transaction < "$FICHIER"
    $C start api
    echo "Base restaurée. Pièces des dossiers : voir INSTALLATION_VPS.md § Restaurer." ;;
  *) sed -n '2,5p' "$0"; exit 1 ;;
esac
