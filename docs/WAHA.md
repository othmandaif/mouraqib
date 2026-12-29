# WhatsApp avec WAHA — numéro +212 708 829 841

WAHA est un conteneur Docker qui se relie à WhatsApp comme « WhatsApp Web ». MalafiPro lui envoie les codes de connexion, les alertes de délais et les nouveautés des dossiers.

```
MalafiPro (api)  →  WAHA (Docker)  →  WhatsApp du téléphone +212 708 829 841
```

## À savoir avant de commencer

- **WAHA n'est pas une API officielle de WhatsApp.** WhatsApp peut bloquer le numéro, surtout s'il est neuf et écrit à des gens qui ne l'ont pas enregistré. Ce numéro sert aussi de contact commercial : s'il est bloqué, les deux s'arrêtent.
- **Pour réduire ce risque** : mettez une photo et un nom de profil, utilisez le numéro normalement quelques jours avant d'ouvrir les alertes à tous, demandez aux avocats de l'enregistrer dans leurs contacts, et ne l'utilisez jamais pour de la publicité en masse. MalafiPro espace déjà les messages et n'écrit pas aux numéros sans WhatsApp.
- **Ne jamais ouvrir WAHA sur Internet.** Celui qui y accède contrôle votre WhatsApp. Le port est limité à la machine elle-même (`127.0.0.1`) : n'écrivez pas `3005:3000` sans `127.0.0.1`, et n'ajoutez pas WAHA au Caddyfile.
- Le téléphone garde la SIM et WhatsApp installé. Ouvrez WhatsApp dessus au moins une fois tous les 14 jours, sinon les appareils reliés sont déconnectés.

---

## Partie 1 — Sur votre PC (essai)

Docker Desktop doit être lancé. Dans PowerShell :

**1. Aller dans le projet**

```powershell
cd C:\Users\PC\Documents\projects\mouraqib\mouraqib
```

**2. Ajouter ces lignes à `apps\api\.env`** (inventez deux longues valeurs, lettres et chiffres seulement)

```
WAHA_URL=http://localhost:3005
WAHA_API_KEY=METTEZ_UNE_LONGUE_CLE
WAHA_DASHBOARD_PASSWORD=METTEZ_UN_MOT_DE_PASSE
```

Dans le même fichier, si la ligne existe : `CONTACT_COMMERCIAL_TEL=+212708829841`. Pour le site, dans `apps\web\.env.local`, si la ligne existe : `NEXT_PUBLIC_CONTACT_TEL=+212708829841`.

**3. Démarrer WAHA** (environ 1 Go à télécharger la première fois)

```powershell
docker compose --env-file apps/api/.env up -d waha
docker compose ps waha
```

L'état doit devenir `healthy` en moins d'une minute.

**4. Relier le téléphone**

1. Ouvrez http://localhost:3005/dashboard : utilisateur `malafipro`, mot de passe `WAHA_DASHBOARD_PASSWORD`.
2. Dans **Workers**, ligne « WAHA » : cliquez sur le crayon vert, collez `WAHA_API_KEY` dans **API Key** et enregistrez. La croix rouge devient une coche verte.
3. Dans **Sessions** : **Start New**, tapez **`default`** dans **Name** (obligatoire : MalafiPro utilise ce nom), puis **Create & Start**.
4. Quand l'état est `SCAN_QR_CODE`, affichez le QR code (icône appareil photo).
5. Sur le téléphone du **+212 708 829 841** : WhatsApp → **Appareils connectés** → **Connecter un appareil** → scannez.
6. L'état passe à **`WORKING`**.

**5. Envoyer un message d'essai** (remplacez la clé et mettez votre numéro personnel, sans `+`)

```powershell
$cle = "VOTRE_WAHA_API_KEY"
$corps = @{ session = "default"; chatId = "2126XXXXXXXX@c.us"; text = "Test MalafiPro" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri "http://localhost:3005/api/sendText" -Headers @{ "X-Api-Key" = $cle } -ContentType "application/json" -Body $corps
```

**6. Essayer depuis MalafiPro** : redémarrez l'API, puis Paramètres → WhatsApp → recevoir le code.

**7. Avant de passer au VPS** : dans le tableau de bord, faites **Logout** sur la session, puis `docker compose stop waha`. Sinon votre PC reste relié au numéro officiel.

---

## Partie 2 — Sur le VPS

Poussez d'abord le code avec WAHA sur GitHub, sur la branche que le VPS utilise.

**1. Se connecter et récupérer le code**

```bash
ssh root@IP
cd /opt/malafipro
bash deploy/sauvegarde.sh
git pull
```

**2. Ajouter WAHA à la configuration** (à lancer une seule fois : crée la clé et le mot de passe, et change le numéro affiché)

```bash
cat >> deploy/.env.prod <<EOF

WAHA_URL=http://waha:3000
WAHA_API_KEY=$(openssl rand -hex 32)
WAHA_DASHBOARD_PASSWORD=$(openssl rand -hex 16)
EOF
sed -i 's/^CONTACT_COMMERCIAL_TEL=.*/CONTACT_COMMERCIAL_TEL=+212708829841/' deploy/.env.prod
grep -E '^(WAHA_|CONTACT_COMMERCIAL_TEL)' deploy/.env.prod     # à garder dans un endroit sûr
```

**3. Démarrer WAHA seul** (MalafiPro n'est pas encore modifié)

```bash
C="docker compose -f docker-compose.prod.yml --env-file deploy/.env.prod"
$C up -d waha
$C ps waha        # attendre « healthy »
```

**4. Relier le téléphone, par un tunnel sécurisé.** Dans un **nouveau** PowerShell sur votre PC, à laisser ouvert :

```powershell
ssh -L 3006:localhost:3005 root@IP
```

Ouvrez http://localhost:3006/dashboard et refaites l'étape 4 de la partie 1, avec le mot de passe et la clé du VPS. Attendez **`WORKING`**.

**5. Basculer MalafiPro sur WAHA et sur le nouveau numéro**

```bash
$C up -d --build
```

La reconstruction est nécessaire : le numéro affiché sur le site est inscrit au moment du build.

**6. Vérifier**

```bash
curl -m 5 http://IP:3005/ping        # depuis votre PC : doit ÉCHOUER (WAHA fermé au public)
```

- Paramètres → WhatsApp → recevoir le code : il arrive depuis le +212 708 829 841.
- `/admin/sante` : pas de bandeau rouge « WhatsApp est déconnecté ».
- Le bouton WhatsApp de https://malafipro.ma ouvre le nouveau numéro.

---

## Qui reçoit les notifications

Actives d'office pour **les clients** (avocats, secrétaires, responsables de cabinet) dont le compte est actif, sur le numéro confirmé ou, à défaut, sur le téléphone de l'inscription.

- **Commerciaux et admins** : aucune notification. Ils reçoivent seulement leurs codes de connexion.
- **Rien de nouveau, aucun message.** Toutes les 5 minutes, MalafiPro réunit ce qui attend pour chaque avocat en **un seul message** (carte illustrée, légende courte, lien). Deux messages de nouvelles sont espacés d'au moins 3 heures ; ce qui arrive la nuit part le matin à l'heure choisie dans Paramètres.
- **Délai à agir sous 48 h** : envoyé tout de suite, même la nuit.
- **Carte illustrée** : dessinée par l'API (`services/alerts/bulletin.ts`). Si WAHA la refuse, le même contenu part en texte. `WAHA_IMAGES=0` : toujours en texte.
- **Adresse des liens** : `LIENS_URL` dans `deploy/.env.prod` (ex. `https://malafipro.com`), sinon `DOMAINE`.
- **Préférences respectées** : ce qu'un avocat a coupé dans Paramètres reste coupé. Les rappels à 48 h partent toujours.
- **Sans mobile valide** (vide, fixe 05…) : pas de WhatsApp, les alertes restent dans l'application et par e-mail.
- **Codes de connexion et de mot de passe** : seulement vers un numéro confirmé.
- **Démarrage progressif** : 20 nouveaux destinataires par jour au plus (`WAHA_NOUVEAUX_PAR_JOUR`), les autres attendent le lendemain. Le premier message présente le numéro.
- **Quelqu'un répond « توقف »** (mauvais numéro) : `/admin/comptes` → fiche du compte → « Retirer le téléphone ».
- **Session** : si elle ne s'appelle pas `default` dans WAHA, mettre `WAHA_SESSION=son-nom` dans `deploy/.env.prod`.

---

## Au quotidien

| Situation | Que faire |
|---|---|
| Bandeau « WhatsApp est déconnecté » dans `/admin/sante` | Tunnel (étape 4), redémarrer la session, rescanner si le QR code est demandé. Les alertes en attente partent ensuite toutes seules ; les codes de connexion ne partent pas pendant la coupure. |
| Redémarrage du VPS ou de WAHA | Rien : la liaison est gardée dans le volume `waha_sessions`. |
| Journaux | `$C logs --tail 100 waha` |
| Erreur 463 ou 475 dans les journaux | WhatsApp limite les nouveaux contacts. Ne pas délier ni redémarrer : attendre, la limite se lève seule. |
| Mise à jour | Changer la version de l'image `devlikeapro/waha:gows-…` dans `docker-compose.prod.yml`, puis `$C pull waha && $C up -d waha`. |
| Revenir à Meta | Vider `WAHA_URL=` dans `deploy/.env.prod`, puis `$C up -d api`. |

⛔ `down -v` supprime les volumes : la base de données et la liaison du téléphone.

Documentation : [installation](https://waha.devlike.pro/docs/how-to/install/) · [sécurité](https://waha.devlike.pro/docs/how-to/security/) · [éviter le blocage](https://waha.devlike.pro/docs/overview/%EF%B8%8F-how-to-avoid-blocking/)
