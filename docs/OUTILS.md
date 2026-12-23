# Outils ajoutés en décembre 2026

Ce qu'il faut savoir pour les mettre en route et les entretenir. Tous fonctionnent après le déploiement normal (`git pull`, `docker compose … up -d --build`), sauf ceux marqués **à activer**.

| Outil | Où | À activer |
|---|---|---|
| Pièces du dossier (scan, PDF, Word, photo) et recherche dans le texte | dossier › Pièces, et recherche Ctrl K | non |
| Notes et tâches | dossier › Notes et tâches, accueil | non |
| Dictée vocale | bouton « Dicter » des notes | **oui** |
| Page de suivi du client | dossier, colonne de droite | non |
| Import Excel ou CSV | Dossiers › Importer depuis Excel | non |
| Google Agenda, Outlook, iPhone | Agenda › Relier à mon agenda | non |
| Relances d'impayés par WhatsApp | Facturation › Relances | non |
| Parrainage | Paramètres › Inviter un confrère | non |
| Calculateur public de délais | `/حساب-أجل-الاستئناف` et `/fr/calcul-delai-appel` | non |
| Sauvegarde hors du VPS | `deploy/sauvegarde.sh` | **oui**, voir INSTALLATION_VPS.md §10 |
| Application Android | `apps/android` | **oui**, voir apps/android/LISEZMOI.md |

## Pièces

Fichiers dans `PIECES_DIR` (volume `/opt/malafipro-pieces`), jamais dans la base. 20 Mo par fichier. Le texte est lu sur le serveur (poppler, tesseract arabe et français, une pièce à la fois) : une page scannée prend quelques secondes. Un texte manuscrit n'est pas lu correctement. Les pièces ne sont **pas** envoyées à l'IA.

## Dictée

Le bouton n'apparaît que si `TRANSCRIPTION_URL` est rempli dans `deploy/.env.prod`. Deux choix :

1. **Service en ligne** (qualité supérieure, son envoyé à un prestataire, payé à la minute) :
   `TRANSCRIPTION_URL=https://api.openai.com/v1`, `TRANSCRIPTION_CLE=…`, `TRANSCRIPTION_MODELE=gpt-4o-transcribe`.
2. **Sur le VPS** (rien ne sort, mais environ 2 Go de mémoire et une darija moins bien comprise) :
   `TRANSCRIPTION_URL=http://dictee:8000/v1`, `TRANSCRIPTION_MODELE=Systran/faster-whisper-small`, puis ajouter `--profile dictee` à la commande de démarrage. Vérifier la mémoire libre avant (`docker stats`).

L'avocat relit toujours le texte avant de l'enregistrer. Le son n'est pas conservé.

## Page de suivi du client

Montre : état du dossier, prochaine audience, étapes, pièces cochées « Visible par le client », coordonnées de l'avocat. Ne montre jamais : délais, notes, analyses, honoraires. Lien valable 1, 6 ou 12 mois, coupé en un clic.

## Agenda externe

Lien `.ics` privé en lecture seule. Google et Outlook décident eux-mêmes de la fréquence de lecture (souvent plusieurs heures) : ce n'est pas un moyen d'alerte.

## Relances

Le message s'ouvre dans le WhatsApp de l'avocat, qui l'envoie lui-même. MalafiPro note seulement la date et le niveau. Rien ne part automatiquement.

## Parrainage

Un mois ajouté à l'abonnement du parrain quand le compte du filleul est activé (ou à son premier paiement), une seule fois par filleul. L'onglet des demandes de l'administration affiche « Invité par ».

## Délais et jours fériés

Règles : `docs/DELAIS_VALIDATION.md` (**à faire relire par un avocat**). Jours fériés : `apps/api/src/utils/feries.json` et `apps/web/lib/feries.json`, deux copies identiques, **à vérifier chaque année** après l'annonce officielle des fêtes religieuses. Le tableau de `components/outils/PageCalcul.tsx` reprend les mêmes durées.
