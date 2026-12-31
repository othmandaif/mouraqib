# MalafiPro — ملفاتي

> Anciennement **Mouraqib**. Voir la section « Marque » plus bas.

SaaS de surveillance judiciaire pour avocats marocains. Surveille mahakim.ma, calcule les délais CPC, envoie des alertes WhatsApp.

## Marque — MalafiPro

Nouveau nom (octobre 2026) : **MalafiPro — ملفاتي** (« mes dossiers »). Ancien nom : Mouraqib (مراقب).
Guide complet : [`docs/MARQUE.md`](docs/MARQUE.md).

- **Couleurs** : Vert Malafi `#0E5A4E` (primaire), Vert profond `#083B34` (fonds sombres), **Ambre Signal `#F2A93B` (uniquement alertes, badges, délais proches)**, Encre `#15201E` (texte), Papier `#F5F3EE` (fond), Menthe `#E3F0EC`, Gris ardoise `#5E6B67`, Rouge délai `#C0392B`.
- **Jamais de texte blanc sur l'ambre** (contraste 2,0) — texte sur ambre = Encre.
- **Orange Action `#F69320`** (oct. 2026) : bouton principal et élément actif de la barre latérale (classe `.mp-action`, texte **Encre #15201E**, gras — le blanc échouait le contraste, audit déc. 2026) ; options choisies (classe `.mp-choix` : fond `#FEF0DC` + liseré `#C2620C`, texte Encre). Le vert reste la structure ; l'ambre reste réservé aux alertes. Variables dans `apps/web/app/globals.css`.
- **Logo** : dossier vert avec étiquette + pastille ambre cochée. Polices : IBM Plex Sans Arabic (UI), Inter (latin, chiffres).
- **Seuls identifiants techniques encore nommés `mouraqib`** (volontairement) : dépôt GitHub, base Docker `mouraqib_dev` / utilisateur `mouraqib` / conteneur (**ne pas renommer** : données). Tout le reste est `malafipro` : packages `@malafipro/*`, domaine `malafipro.ma`, clé `localStorage('malafipro_token')` (l'ancienne clé `mouraqib_token` est relue puis supprimée par `lib/api.ts`).
- **Contact commercial (production)** : WhatsApp +212708829841, contact@malafipro.ma.

## Architecture

```
apps/api/   — Express + TypeScript + Prisma + BullMQ
apps/web/   — Next.js 14 App Router + Tailwind
packages/shared/ — Types TypeScript partagés
apps/android/ — Application Android (affiche le site, voir LISEZMOI.md)
```

## Commandes essentielles

```bash
# Démarrer l'environnement local
docker-compose up -d            # PostgreSQL + Redis

# API
cd apps/api
npm run db:migrate              # Appliquer migrations Prisma
npm run db:seed                 # Insérer les 73 tribunaux
npm run dev                     # Dev server :3001

# Frontend
cd apps/web
npm run dev                     # Next.js :3000

# Tests
cd apps/api && npm test         # Vitest (NLP + délais)
```

## Variables d'environnement requises

Copier `.env.example` → `.env` et remplir :
- `DATABASE_URL`, `REDIS_URL`
- `JWT_SECRET` (256 bits min), `CREDENTIALS_ENCRYPTION_KEY` (32 bytes hex)
- `WAHA_URL`, `WAHA_API_KEY`, `WAHA_DASHBOARD_PASSWORD` : passerelle WhatsApp auto-hébergée ([`docs/WAHA.md`](docs/WAHA.md)). `WAHA_URL` vide = API Meta
- `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_ACCESS_TOKEN`, `WHATSAPP_VERIFY_TOKEN`
- `OPENAI_API_KEY` (fallback NLP)
- `CONTACT_COMMERCIAL_TEL`, `CONTACT_COMMERCIAL_EMAIL` (vente directe : contact affiché aux avocats)
- `PIECES_DIR` (fichiers des pièces), `TRANSCRIPTION_URL` / `_CLE` / `_MODELE` (dictée, vide = bouton masqué), `ANDROID_EMPREINTES` (web) : voir [`docs/OUTILS.md`](docs/OUTILS.md)
- `OCR_URL`, `OCR_CLE` (lecture avancée des scans), `DEEPSEEK_MODEL_PREMIUM`, `IA_PREMIUM_JOUR` (assistant Premium) : facultatifs, voir [`docs/OUTILS.md`](docs/OUTILS.md)
- `WHATSAPP_APP_SECRET` (facultatif : signature des webhooks Meta)

## Structure API

| Route | Description |
|-------|-------------|
| POST `/api/v1/auth/register` | Créer un compte |
| POST `/api/v1/auth/login` | Connexion → JWT |
| GET `/api/v1/dossiers` | Liste dossiers surveillés |
| POST `/api/v1/dossiers` | Ajouter un dossier |
| GET `/api/v1/echeances` | Délais en cours |
| PATCH `/api/v1/echeances/:id/complete` | Marquer fait |
| GET `/api/v1/dashboard/stats` | KPIs dashboard |
| GET `/api/v1/webhooks/whatsapp` | Vérification webhook Meta |
| GET `/api/v1/abonnements/current` | Offre, état, limites (`droits`), consommation (`usage`), contact commercial |
| GET/PUT/DELETE `/api/v1/annuaire/ma-fiche` · GET `/annuaire` · `/annuaire/:slug` | Annuaire des avocats : fiche de l'avocat connecté ; recherche et fiche **publiques** |
| GET `/api/v1/admin/annuaire` · POST `/admin/annuaire/:id/verifier` · `/masquer` · `/reafficher` | Commercial : vérifier une fiche avant qu'elle soit publique, ou la retirer |
| GET/POST `/api/v1/admin/comptes` | Commercial : comptes, offres (rôle ADMIN) |
| POST `/api/v1/admin/comptes/:id/paiements` | Commercial : paiement reçu (virement, chèque) |
| GET `/api/v1/admin/sante` | Santé de la chaîne des délais |
| POST `/api/v1/admin/comptes/:id/activer` | Activer une demande d'inscription (offre, période offerte) |
| POST `/api/v1/admin/comptes/:id/desactiver` · `/reactiver` | Couper / rouvrir l'accès (sessions fermées, plus de synchro ni d'alertes) |
| POST `/api/v1/admin/comptes/:id/debloquer` | Rouvrir pour N jours un compte bloqué (essai ou abonnement payé terminé) |
| DELETE `/api/v1/admin/demandes/:id` | Refuser une demande (supprimée) |
| GET/POST/DELETE `/api/v1/admin/depenses` · GET `/admin/compta?annee=` | Comptabilité : dépenses et synthèse mensuelle |
| `/api/v1/pieces` · `/notes` (`/notes/dictee`) · `/partages/:dossierId` | Pièces (fichiers + texte lu), notes et tâches, lien de suivi du client |
| GET `/api/v1/suivi/:jeton` · `/agenda/:jeton.ics` · `/outils/delais` | **Publics, sans compte** : page du client, agenda externe, calculateur |
| `/api/v1/facturation/…` | Factures (`langue` ar ou fr pour TOUT le document), `/factures/:id/pdf`, envoi et relance, `/procedure` (étapes et envois automatiques) |
| GET `/api/v1/facture-client/:jeton` (et `/pdf`) | **Public** : facture vue par le client |
| GET `/api/v1/dashboard/carte` | Dossiers en cours par tribunal (carte animée) |
| `/api/v1/rapports` | Rapports de fin de journée ou de semaine, bilan du mois (`MOIS`, envoyé le 1er) |
| GET `/api/v1/pieces/:id/notification?evenement=` · `/dossiers/:id/evenements/:evId/apercu-delais?date=` | Date lue sur l'acte de notification (proposée, jamais appliquée d'office) et délais qu'elle donnerait |
| POST `/api/v1/auth/export` → GET `/auth/export/:jeton/:partie` | Archive ZIP des données et des pièces, même compte bloqué (mot de passe, lien d'une heure) |
| `/api/v1/commercial/…` (rôle COMMERCIAL) | Espace du commercial : `accueil`, `prospects` (liste commune, PATCH = état), `pipeline`, `filtres`, `clients`, `factures` (`/:ref/pdf`), `coordonnees`, `formation` (`/:code-<ar\|fr>/video`) |
| `/api/v1/admin/commerciaux` · `/admin/prospects/import` · `/admin/formation/:code-<ar\|fr>/video` | Admin : comptes commerciaux, factures de commission à payer (`/:id/factures`, `/verser`), liste des avocats à contacter (CSV), vidéos de formation |
| POST `/api/v1/assistant/actions/:id/approuver` · `/refuser` | Actions préparées par l'assistant (`services/ai/agent/outils.ts`) : jamais exécutées sans approbation |
| GET/POST/DELETE `/api/v1/dossiers/:id/lies` · POST `/lies/creer` | Dossiers reliés (appel, notification, exécution…), ceux que mahakim cite, et création rapide avec le seul numéro |
| `/api/v1/suivis` (`/:id/etapes`, `/paiements`, `/dossier`, `/verifier`, `/services`) | Procès-verbaux de la police judiciaire et exécutions contre les assurances |
| PATCH `/api/v1/dossiers/frequence-lot` · POST `/dossiers/import/etat` | Fréquence de lecture sur mahakim (`frequenceVerif` en heures, `null` = automatique, `services/scraper/frequence.ts`) ; après un import, dossiers lus et introuvables (`introuvableAt`) |
| POST `/api/v1/dossiers/import` · GET `/api/v1/parrainage` · `/facturation/relances` | Import Excel (lots de 50), parrainage, impayés à relancer |

## Points d'attention critiques

1. **Scraping** : les sélecteurs CSS dans `mahakimScraper.ts` sont à adapter après analyse manuelle de mahakim.ma
2. **Dossiers non vérifiés** : mahakim non lu depuis 48 h = bandeau (tableau de bord, délais, onglet des dossiers) et une alerte par avocat, panne de mahakim comprise (`services/scraper/nonVerifies.ts`). Ne jamais le passer sous silence.
   **Délais légaux** : faire valider `delaiRules.ts` par un avocat marocain avant prod (fiche prête : [`docs/DELAIS_VALIDATION.md`](docs/DELAIS_VALIDATION.md)). **Ne rien écrire sur le site à propos d'une validation par un avocat** (ni faite, ni manquante). La loi applicable dépend de la **date de la décision** (loi 58.25 depuis le 24/08/2026). `feries.json` (API et web, copies identiques) à mettre à jour chaque année
3. **Vente directe** : pas de paiement en ligne. L'inscription sur le site crée une **demande** (`User.statut = EN_ATTENTE`, connexion refusée) ; Inscription en deux étapes (avocat, puis cabinet : spécialités, jours et moment de l'appel de bienvenue), puis page de suivi `/demande` (jeton de suivi dans `localStorage('malafipro_demande')`, `GET /auth/demande`) visible jusqu'à l'activation ; le commercial l'appelle puis l'active dans `/admin` (onglet طلبات التسجيل). `INSCRIPTION_ESSAI_IMMEDIAT=1` ouvre le compte gratuit sans validation. Il peut aussi créer un compte à la main (lien d'activation). Offres (GRATUIT, SOLO « Essentiel », CABINET, PREMIUM, SUR_MESURE) et leurs limites dans `services/abonnements/offres.ts`, copiées pour l'affichage dans `apps/web/lib/prix.ts`. Essai = jours offerts par l'admin sur une offre payante. **Essai ou abonnement payé terminé = compte bloqué** le lendemain (`estBloque()`, contrôlé dans `requireAuth`, code `COMPTE_BLOQUE`, écran `CompteBloque.tsx`, tout le cabinet) : rien n'est supprimé, mais tout s'arrête : mahakim, classement, délais, alertes (WhatsApp, e-mail, application), relances, rapports, agenda externe et page de suivi du client ; seuls les codes de connexion partent encore, et l'avocat peut toujours télécharger ses données (`services/export/archive.ts`). Toute nouvelle tâche automatique doit filtrer avec `compteSuivi()` (`services/abonnements/suivi.ts`). À la réouverture, `reprendreSuivi()` relit les dossiers et le travail en attente est rattrapé. L'admin débloque (paiement, jours accordés, ou offre gratuite). Exceptions, qui reviennent aux limites de l'offre gratuite 15 jours après la fin : offre ouverte sans essai et jamais payée, et mois de parrainage d'un compte gratuit (`retourGratuit`)
4. **Credentials mahakim** : actuellement stockées en mémoire → ajouter colonnes chiffrées en base pour prod
5. **Annuaire des avocats** : la profession interdit la publicité (loi 66-23). Fiche factuelle, choisie par l'avocat, avec déclaration d'autorisation du bâtonnier ; ni note, ni classement, ni témoignage. Toute lecture publique passe par `VISIBLE` (`services/annuaire/fiches.ts`)
6. **WhatsApp** : vérifier les numéros OTP avant tout envoi. Notifications **pour les clients seulement** (`ROLES_CLIENTS`, contrôlé dans `numeroAlertes()`), jamais les commerciaux ni les admins (codes de connexion seulement). Rien de nouveau = aucun message : `AlertService.envoyerAlertesEnAttente` réunit ce qui attend en un message par avocat (`services/alerts/bulletin.ts` : carte + légende, ou texte), espacés de 3 h, la nuit retenue jusqu'à `digestHeure` ; délai à agir ≤ 48 h immédiat. Pas de résumé quotidien
7. **Espace commercial** (`/commercial`, déc. 2026) : le commercial est un indépendant externe. Interface **en français seulement** (textes directs, sans `t()`, sauf composants partagés avec l'admin). Liste fermée des routes permises (`OUVERT_COMMERCIAL`, `middleware/auth.ts`) : jamais de dossier, de pièce ni de client d'un avocat. **Liste des avocats commune** : tous voient l'état et le responsable ; seul le commercial responsable change l'état (le premier qui agit le devient, « À contacter » libère l'avocat) ; une note n'est lue que par son auteur. États « Inscrit » (compte créé) et « Client » (premier paiement) automatiques : appeler `majProspect()` après toute inscription, activation ou paiement. **Pas de lien personnel** : l'avocat nomme son commercial à l'inscription (`demande.commercialId`, liste publique `/auth/commerciaux`), l'admin valide à l'activation (`User.commercialId`). Commission figée à l'enregistrement du paiement (`services/commercial/commissions.ts`) : 30 % des 12 premiers mois payés, puis 10 % ; regroupée en une facture par mois, payée ou non payée, PDF (`services/commercial/factures.ts`). Formation : textes arabe standard et français dans `components/commercial/programme.json` (ajouter une leçon = l'ajouter au JSON), vidéos dans `PIECES_DIR/_formation/<code>-<ar|fr>.mp4` (à l'envoi, un numéro devant le nom est accepté : `videoDuFichier()`). **Ne jamais mettre les listes d'avocats ni les vidéos dans Git**
8. **Appel, PV et assurance** (déc. 2026) : `services/dossiers/liens.ts` relit recours et dossiers liés à chaque synchronisation ; un appel **nouvellement** cité par mahakim est ajouté au suivi (si l'offre le permet), relié, et sa première audience annoncée (`Evenement.premiereAudience`). Les onglets du portail ne se chargent qu'au clic (`lireOnglet`) : `rawData.lus` dit lesquels ont vraiment été reçus ; vide et non reçu ≠ « il n'y en a pas ». PV et exécutions : lus une fois par jour (`services/suivis/lecture.ts`, `services/scraper/suivisMahakim.ts`) si l'avocat a donné numéro, tribunal (et service pour un PV) ; sinon étapes notées à la main et rappels. mahakim ne fait jamais reculer une étape. Pages relevées sans vrai résultat sous les yeux : **à confirmer sur de vrais numéros**. Une lecture ratée n'est jamais présentée comme « introuvable »

## Conventions

- Toujours TypeScript strict.
- Zod pour valider toutes les entrées API.
- Chaque service dans `apps/api/src/services/`.
- Ne jamais logger les données sensibles (numéros de dossier, noms).
- UI : confirmation = `confirmer()` (`components/ui/confirmer.ts`, jamais `window.confirm`) ; date = `<ChampDate>` (JJ/MM/AAAA, jamais `type="date"` visible) ; nombre + nom = `pluriel()` / `motDossiers()` (`lib/langue.ts`) ; tout texte arabe passe par `t()` avec sa traduction dans `lib/i18n/fr.ts`.
- Offres : le menu est le même pour tous ; une page non comprise reste visible avec un cadenas (`PageVerrouillee`), une fonction dans une page ouverte = `<LienVerrou offre=…>` (`components/ui/Verrou.tsx`, `hooks/useOffre.ts`), et l'API refuse toujours de son côté. Ne pas afficher le quota de l'assistant ni le stockage aux clients.
- Simplicité (déc. 2026) : `components/aide/` = bouton « Aide » (explication de chaque page : ajouter la page dans `Aide.tsx` quand on en crée une), visite guidée (`data-visite` dans `AppShell` et le tableau de bord), texte plus grand, confettis `feter()`. Accueil simple par défaut, « Tous les détails » pour le reste ; compte sans dossier = `PremiersPas`. Toute nouvelle carte de l'accueil va dans la vue détaillée.
- Captures de la landing : `public/landing/ecrans/<nom>-<ar|fr>-<série>-<800|1200|1600|2400>.webp`, prises en densité 2 (2400 px, jamais agrandies), compte de démonstration, données fictives. Images gardées un an par les navigateurs : nouvelle capture = nouvelle série (`SERIE` dans `components/site/accueilContenu.ts`, et `components/pages/contenu.ts`).
- Pages légales : `components/pages/legal.ts` ; identité de l'éditeur via `NEXT_PUBLIC_EDITEUR_*` (à renseigner avant la mise en ligne).
- Après chaque déploiement : `BASE_URL=… EMAIL=… MOT_DE_PASSE=… node deploy/test-fumee.mjs` (ouvre un dossier et les pages admin).
- Spécification d'origine : `MOURAQIB_BUILD_SPEC.md` (nom de fichier historique, conservé).
- ⚠️ Windows ignore la casse des noms de fichiers : un import doit avoir exactement la même casse que le fichier, sinon l'API plante sous Linux (Railway/Docker). Pour renommer en changeant seulement la casse : `git mv A.ts tmp.ts` puis `git mv tmp.ts a.ts`. Ne jamais créer deux fichiers qui ne diffèrent que par la casse (ex. `CLAUDE.md` / `claude.md`).

## Prisma

```bash
# Après modification du schema
npx prisma generate
npx prisma migrate dev --name <description>
```

## Workers BullMQ

Les workers démarrent automatiquement avec le serveur. Queues :
- `scraper` — Playwright scraping mahakim.ma (concurrency 1)
- `nlp` — Classification Arabic rules + GPT-4o-mini
- `deadlines` — Calcul et mise à jour des délais
- `alerts` — Envoi WhatsApp (retry 3x)
- `pieces` — Lecture du texte des pièces (poppler, tesseract ara+fra, concurrency 1)
- `ocr` — Relecture des scans par Surya OCR (`OCR_URL`, offres payantes, concurrency 1)

Scheduler cron : scraping 4h, NLP 30min, alertes 5min, délais 1h.
