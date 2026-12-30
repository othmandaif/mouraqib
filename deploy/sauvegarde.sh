#!/usr/bin/env bash
# Sauvegarde quotidienne : base complète (textes de loi compris) et pièces des dossiers.
#  1. copie locale de la base dans /opt/malafipro-sauvegardes, 14 jours gardés ;
#  2. copie CHIFFRÉE hors du VPS si SAUVEGARDE_DISTANTE est renseigné (rclone, voir INSTALLATION_VPS.md § 10).
# Planifiée par cron. Contrôle d'une sauvegarde : bash deploy/restaurer.sh --essai
set -euo pipefail
cd "$(dirname "$0")/.."
DOSSIER=${SAUVEGARDE_DOSSIER:-/opt/malafipro-sauvegardes}
FICHIER="$DOSSIER/malafipro-$(date +%Y-%m-%d_%H%M%S).dump"
set -a; . deploy/.env.prod; set +a
UTIL="${POSTGRES_USER:-mouraqib}"; BASE="${POSTGRES_DB:-mouraqib_dev}"
PIECES="${PIECES_HOTE:-/opt/malafipro-pieces}"
C="docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod"

mkdir -p "$DOSSIER"; chmod 700 "$DOSSIER"
# Échec à n'importe quelle étape : pas de faux fichier gardé, et le message part dans le journal du cron
trap 'echo "ÉCHEC de la sauvegarde $(date -Iseconds)" >&2; rm -f "$FICHIER.partiel"' ERR

$C exec -T postgres pg_dump -U "$UTIL" -d "$BASE" -Fc > "$FICHIER.partiel"
if [ "$(stat -c %s "$FICHIER.partiel")" -lt 10000 ]; then echo "Sauvegarde trop petite" >&2; false; fi

# Les textes de loi ne sont recréés par aucun script : la sauvegarde doit les contenir si la base les contient
if [ "$($C exec -T postgres psql -U "$UTIL" -d "$BASE" -tAc "SELECT to_regclass('chunk_juridique') IS NOT NULL" | tr -d '[:space:]')" = "t" ]; then
  # Pas de « grep -q » : il ferme le tube trop tôt et pg_restore finirait en erreur (pipefail)
  if ! $C exec -T postgres pg_restore -l < "$FICHIER.partiel" | grep "TABLE DATA public chunk_juridique" > /dev/null; then
    echo "Textes de loi (chunk_juridique) absents de la sauvegarde" >&2; false
  fi
else
  echo "Attention : la base n'a pas de textes de loi (table chunk_juridique absente)" >&2
fi

mv "$FICHIER.partiel" "$FICHIER"; chmod 600 "$FICHIER"
find "$DOSSIER" -name 'malafipro-*.dump' -mtime +14 -delete
echo "OK local $FICHIER ($(du -h "$FICHIER" | cut -f1))"

DISTANT=non
if [ -n "${SAUVEGARDE_DISTANTE:-}" ]; then
  R="${SAUVEGARDE_DISTANTE%/}"
  case "$R" in *:) ;; *:*) R="$R/" ;; *) echo "SAUVEGARDE_DISTANTE doit ressembler à « secours: »" >&2; false ;; esac
  rclone copyto "$FICHIER" "${R}base/$(basename "$FICHIER")" --retries 5
  # Une pièce supprimée par l'avocat est gardée 30 jours à part, puis effacée aussi hors du VPS
  if [ -d "$PIECES" ]; then
    rclone sync "$PIECES" "${R}pieces" --backup-dir "${R}pieces-supprimees/$(date +%Y-%m-%d)" --max-delete 500 --retries 5
    # Dossiers nommés par date de suppression (« --min-age » regarderait la date du fichier, donc son dépôt)
    LIMITE=$(date -d '30 days ago' +%Y-%m-%d)
    for J in $(rclone lsf --dirs-only "${R}pieces-supprimees" 2>/dev/null || true); do
      if [[ "${J%/}" < "$LIMITE" ]]; then rclone purge "${R}pieces-supprimees/${J%/}"; fi
    done
  fi
  # Anciennes copies : effacées seulement après un envoi réussi
  rclone delete "${R}base" --min-age "${SAUVEGARDE_DISTANTE_JOURS:-60}d"
  DISTANT=oui
  echo "OK hors du VPS ${R}"
else
  echo "Attention : aucune copie hors du VPS (SAUVEGARDE_DISTANTE vide)" >&2
fi

# Affiché dans /admin › سلامة النظام
$C exec -T redis redis-cli SET sauvegarde:derniere "{\"date\":\"$(date -u +%Y-%m-%dT%H:%M:%SZ)\",\"distante\":\"$DISTANT\"}" > /dev/null || true
