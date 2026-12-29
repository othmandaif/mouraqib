# Outils ajoutés en décembre 2026

Ce qu'il faut savoir pour les mettre en route et les entretenir. Tous fonctionnent après le déploiement normal (`git pull`, `docker compose … up -d --build`), sauf ceux marqués **à activer**.

| Outil | Où | À activer |
|---|---|---|
| Pièces du dossier (scan, PDF, Word, photo) et recherche dans le texte | dossier › Pièces, et recherche Ctrl K | non |
| Notes et tâches | dossier › Notes et tâches, accueil | non |
| Dictée vocale des notes | bouton « Dicter » des notes | **oui** |
| Micro et lecture à voix haute de l'assistant | Assistant juridique | non (meilleur avec la dictée activée) |
| Page de suivi du client | dossier, colonne de droite | non |
| Import Excel ou CSV, avec correction des fautes d'écriture | Dossiers › Importer depuis Excel | clé DeepSeek pour la correction ; sans elle, l'avocat corrige à la main |
| Google Agenda, Outlook, iPhone | trois icônes en haut de l'agenda | non (site en HTTPS) |
| Factures en français ou en arabe, envoi et relance (WhatsApp ou e-mail) | Facturation | e-mail : clé Resend |
| Procédure de relance et envois automatiques | Facturation › Procédure de relance | choix de chaque avocat |
| Carte des dossiers par tribunal | accueil | non |
| Rapport de fin de journée ou de semaine | Rapports de l'assistant ; réglage dans Paramètres › Alertes | clé DeepSeek pour le résumé rédigé |
| Assistant qui agit (factures, relances, rendez-vous, réglages) | Assistant juridique | clé DeepSeek |
| Parrainage | Paramètres › Inviter un confrère | non |
| Calculateur public de délais | `/حساب-أجل-الاستئناف` et `/fr/calcul-delai-appel` | non |
| Sauvegarde hors du VPS | `deploy/sauvegarde.sh` | **oui**, voir INSTALLATION_VPS.md §10 |
| Application Android | `apps/android` | **oui**, voir apps/android/LISEZMOI.md |

## Pièces

Fichiers dans `PIECES_DIR` (volume `/opt/malafipro-pieces`), jamais dans la base. 20 Mo par fichier. Le texte est lu sur le serveur (poppler, tesseract arabe et français, une pièce à la fois) : une page scannée prend quelques secondes. Un texte manuscrit n'est pas lu correctement. Les pièces ne sont **pas** envoyées à l'IA.

### Lecture avancée des scans (Surya OCR)

Tesseract lit chaque scan tout de suite. Si `OCR_URL` est rempli, les scans des offres payantes sont ensuite relus par [Surya OCR 2.5](https://github.com/datalab-to/surya), un modèle ouvert bien meilleur en arabe, installé sur notre serveur : aucun document ne sort du VPS. Sans carte graphique, comptez une à deux minutes par page courante avec 2 cœurs, davantage pour une page dense (essai de décembre 2026 sur un jugement arabe d'une demi-page, scan de mauvaise qualité simulé : 100 s, 2 Go de mémoire, environ 1 % de caractères faux contre 12 % pour Tesseract) ; les pages passent une par une et le texte de Tesseract reste disponible en attendant. En cas d'échec, c'est lui qui est gardé.

```bash
docker stats --no-stream      # il faut environ 3 Go de mémoire libre
docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod --profile ocr up -d ocr
# puis dans deploy/.env.prod : OCR_URL=http://ocr:8080, et relancer l'API
```

Sur le VPS de 8 Go, la mémoire est juste : arrêter la dictée ou prendre un VPS plus grand avant de l'activer. Licence : poids du modèle gratuits pour une entreprise sous 5 M$ de chiffre d'affaires, code Apache 2.0.

## Annuaire des avocats

Page publique `/دليل-المحامين` (`/fr/annuaire-avocats`), une page par ville et par avocat, dans le plan du site. La fiche s'écrit dans « Ma fiche d'annuaire » ou se demande à l'inscription ; elle n'est publique qu'avec la déclaration d'autorisation du bâtonnier et la qualité d'avocat vérifiée (automatique si notre équipe a activé le compte, sinon dans Administration › Annuaire des avocats). Une fiche retirée disparaît du site en 5 à 10 minutes. Une page de ville est proposée à Google à partir de 3 fiches.

Règle à garder : la profession interdit la publicité et le démarchage (loi 66-23). Ni note, ni avis, ni « meilleur avocat », ni mise en avant payante.

## Dictée

Le bouton des notes n'apparaît que si `TRANSCRIPTION_URL` est rempli dans `deploy/.env.prod`. Deux choix :

1. **Service en ligne** (qualité supérieure, son envoyé à un prestataire, payé à la minute) :
   `TRANSCRIPTION_URL=https://api.openai.com/v1`, `TRANSCRIPTION_CLE=…`, `TRANSCRIPTION_MODELE=gpt-4o-transcribe`.
2. **Sur le VPS** (rien ne sort, mais environ 2 Go de mémoire et une darija moins bien comprise) :
   `TRANSCRIPTION_URL=http://dictee:8000/v1`, `TRANSCRIPTION_MODELE=Systran/faster-whisper-small`, puis ajouter `--profile dictee` à la commande de démarrage. Vérifier la mémoire libre avant (`docker stats`).

L'avocat relit toujours le texte avant de l'enregistrer. Le son n'est pas conservé.

Le micro de l'assistant utilise ce même service. S'il n'est pas activé, il passe par la reconnaissance vocale du navigateur, quand elle existe : le son est alors traité par l'éditeur du navigateur (Google, Apple ou Microsoft). La lecture à voix haute utilise la voix de l'appareil.

## Page de suivi du client

Montre : état du dossier, prochaine audience, étapes, pièces cochées « Visible par le client », coordonnées de l'avocat. Ne montre jamais : délais, notes, analyses, honoraires. Lien valable 1, 6 ou 12 mois, coupé en un clic.

## Agenda externe

L'avocat clique sur l'icône de son agenda puis accepte l'ajout. Derrière : un lien `.ics` privé en lecture seule. Google et Outlook doivent pouvoir le lire depuis Internet : cela ne marche ni en local ni sans HTTPS. Les adresses d'ajout direct de Google et d'Outlook ne sont pas documentées officiellement ; si l'une change, « copier le lien » reste possible. Google et Outlook décident eux-mêmes de la fréquence de lecture (souvent plusieurs heures) : ce n'est pas un moyen d'alerte.

## Relances

Un bouton « Relancer », puis WhatsApp ou e-mail. Le message est écrit dans la langue de la facture et ne contient aucun détail du dossier.

- **WhatsApp, numéro de l'avocat** (par défaut) : la conversation s'ouvre avec le message prêt, l'avocat appuie sur Envoyer. Rien ne part tout seul par ce canal.
- **WhatsApp, numéro MalafiPro** : envoi automatique par la passerelle ([WAHA.md](WAHA.md)). Ne le proposer que si le volume reste faible : un numéro qui écrit à beaucoup d'inconnus peut être bloqué par WhatsApp.
- **E-mail** : facture PDF jointe, réponse vers l'adresse du cabinet. Demande `RESEND_API_KEY` et `EMAIL_FROM`.

Chaque avocat définit ses étapes (jours avant ou après l'échéance, ton, canal, texte). Les envois automatiques sont **éteints** au départ. Une fois allumés : une étape par passage, les jours ouvrés de 9 h à 18 h, jamais après paiement complet, et chaque facture peut être suspendue.

## Langue des factures

Le document entier (libellés, montant en lettres, PDF, Word, message, page du client) est dans la langue choisie pour la facture, quelle que soit celle de l'interface. Quand un nom ou une ligne reste dans l'autre langue, l'écran le signale et « Traduire » le complète ; l'avocat relit avant d'émettre. L'écriture du cabinet et du client dans l'autre langue est gardée dans leurs fiches.

## Assistant : actions et rapports

L'assistant prépare, l'avocat approuve : rien n'est créé, envoyé ni modifié sans clic sur « Approuver ». Les droits du membre de l'équipe s'appliquent. Une facture approuvée passe par les mêmes contrôles que l'écran Facturation.

Le rapport est hebdomadaire (vendredi 18 h, par e-mail) tant que l'avocat ne le change pas. Les chiffres et les listes viennent de la base ; l'IA ne rédige que le résumé, et sans clé un résumé simple le remplace.

`DEEPSEEK_MODEL` vaut `deepseek-flash` par défaut. DeepSeek a retiré `deepseek-chat` et `deepseek-reasoner` en juillet 2026 : ces anciens noms sont remplacés automatiquement.

L'offre Premium n'a pas de quota mensuel et utilise `DEEPSEEK_MODEL_PREMIUM` (`deepseek-v4-pro`, avec raisonnement). Au-delà de `IA_PREMIUM_JOUR` demandes par personne et par jour (100), l'assistant continue avec le modèle habituel, pour borner la dépense.

## Parrainage

Un mois ajouté à l'abonnement du parrain quand le compte du filleul est activé (ou à son premier paiement), une seule fois par filleul. L'onglet des demandes de l'administration affiche « Invité par ».

## Délais et jours fériés

Règles : `docs/DELAIS_VALIDATION.md` (**à faire relire par un avocat**). Jours fériés : `apps/api/src/utils/feries.json` et `apps/web/lib/feries.json`, deux copies identiques, **à vérifier chaque année** après l'annonce officielle des fêtes religieuses. Le tableau de `components/outils/PageCalcul.tsx` reprend les mêmes durées.
