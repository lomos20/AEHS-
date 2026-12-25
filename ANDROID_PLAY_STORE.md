# Application Android native (`.apk` & Google Play Store `.aab`)

Ce projet est configuré avec **Capacitor 8** pour générer une vraie application Android native (**identifiant** : `cd.aehs.academy`, **SDK cible** : Android API 36 conforme à Google Play).

## Option 1 — Générer automatiquement l'`.apk` et le `.aab` sans installer Android Studio (Recommandé)

1. Cliquez sur le bouton **GitHub** dans AI Studio pour envoyer le projet vers votre dépôt GitHub.
2. Ouvrez l'onglet **Actions** sur GitHub → le workflow **Build Android APK & Play Store AAB** compile automatiquement l'application sur les serveurs Linux Android.
3. Téléchargez directement vos fichiers dans **Artifacts** :
   - **`AEHS-Academie-debug-apk`** (`app-debug.apk`) : à installer directement sur votre smartphone Android.
   - **`AEHS-Academie-playstore-aab`** (`app-release.aab`) : le bundle officiel à déposer sur la **Google Play Console**.

Sur votre smartphone Android, ouvrez l'exécution réussie dans **Actions**, téléchargez l'artefact **`AEHS-Academie-debug-apk`**, extrayez le ZIP puis ouvrez `app-debug.apk` pour l'installer. Autorisez l'installation depuis cette source si Android le demande. Il s'agit bien d'une application Android (`.apk`), pas de l'installation PWA du navigateur.

### Autoriser la connexion Google de l'APK
Pour les pages embarquées de l'APK, Firebase Auth identifie l'application sous le domaine `localhost`. Dans [Firebase Console → Authentication → Settings → Authorized domains](https://console.firebase.google.com/project/robust-net-1q7xb/authentication/settings), ajoutez `localhost` (et le domaine réel d'hébergement Web si vous utilisez aussi le site). Sans cette autorisation, Firebase renvoie `auth/unauthorized-domain` et la connexion Google échoue.

### Connexion au serveur HTTPS (IA Gemini, Jury oral, Firebase)
L'application embarque toutes ses pages React/TypeScript dans l'APK. Les appels `/api/*` sont redirigés vers votre serveur publié via la variable `AEHS_SERVER_URL` (onglet *Settings → Secrets and variables → Actions → Variables* sur GitHub) ou le champ `server_url` lors du lancement manuel du workflow.

### Signature officielle pour Google Play Store
Créez votre clé de signature une seule fois :
```bash
keytool -genkey -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias aehs-upload
base64 -w 0 upload-keystore.jks > upload-keystore.b64
```
Ajoutez ces 4 secrets GitHub (*Settings → Secrets and variables → Actions → Secrets*) :
- `ANDROID_KEYSTORE_BASE64` : contenu de `upload-keystore.b64`
- `ANDROID_KEYSTORE_PASSWORD` : mot de passe du keystore
- `ANDROID_KEY_ALIAS` : `aehs-upload`
- `ANDROID_KEY_PASSWORD` : mot de passe de la clé

## Option 2 — Compiler localement avec Android Studio
```bash
npm install
VITE_API_BASE_URL=https://votre-url-publiee npm run build:android
npx cap open android
```
Dans Android Studio :
- **APK direct** : *Build → Build Bundle(s) / APK(s) → Build APK(s)*
- **Google Play Store (`.aab`)** : *Build → Generate Signed Bundle / APK → Android App Bundle*
