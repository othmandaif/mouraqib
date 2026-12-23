# Application Android MalafiPro

Cette application affiche malafipro.ma en plein écran avec le moteur de Chrome (Trusted Web Activity). Chaque mise à jour du site arrive donc aussitôt dans l'application, sans nouvel envoi sur Google Play. Appareil photo, micro et fichiers fonctionnent comme sur le site.

Identifiant : `ma.malafipro.app` (définitif après la première publication). Android 7 et plus, cible Android 16 (API 36).

## 1. Créer la clé d'envoi (une seule fois)

```bash
keytool -genkeypair -v -keystore malafipro-envoi.jks -alias malafipro -keyalg RSA -keysize 4096 -validity 10000
```

Gardez ce fichier et son mot de passe hors du dépôt, en deux endroits.

## 2. Fabriquer l'application

**Par GitHub (sans rien installer)** : dépôt › Settings › Secrets and variables › Actions, ajoutez `MALAFI_KEYSTORE_BASE64` (résultat de `base64 -w0 malafipro-envoi.jks`) et `MALAFI_KEYSTORE_MDP`. Puis Actions › Application Android › Run workflow. Le résultat contient un `.aab` (Google Play) et un `.apk` (essai sur un téléphone).

**Sur un ordinateur** : ouvrez `apps/android` dans Android Studio, puis Build › Generate Signed App Bundle.

## 3. Publier sur Google Play

1. Compte Play Console : 25 $ une seule fois. Un compte **personnel** récent doit d'abord faire tester l'application par 12 personnes pendant 14 jours ; un compte **entreprise** (numéro D-U-N-S) en est dispensé. Vérifiez la règle du moment dans la console.
2. Créez l'application, envoyez le `.aab` en test interne. Laissez Google gérer la clé de signature.
3. Play Console › Intégrité de l'application › Signature : copiez l'empreinte **SHA-256** de la clé de signature **et** celle de la clé d'envoi.
4. Dans `deploy/.env.prod` : `ANDROID_EMPREINTES=AA:BB:…,CC:DD:…`, puis redémarrez le conteneur web. Contrôle : https://malafipro.ma/.well-known/assetlinks.json ne doit plus afficher `[]`. **Sans cette étape, une barre d'adresse reste visible en haut de l'application.**
5. Fiche : politique de confidentialité `https://malafipro.ma/confidentialite`, suppression de compte dans Paramètres. Donnez à Google un compte de démonstration avec des dossiers fictifs.

Attention : Google refuse qu'une application invite à payer un abonnement numérique hors de Google Play. MalafiPro est vendu en direct, sans paiement dans l'application, mais l'écran « Mon abonnement » affiche un contact commercial : c'est le point le plus susceptible d'être discuté à la validation.

## Mettre à jour

Seulement si l'icône, le nom ou la version d'Android visée changent : augmentez `versionCode` dans `app/build.gradle`, refabriquez, envoyez.
