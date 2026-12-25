import type { CapacitorConfig } from '@capacitor/cli';

/**
 * Configuration native Android / Google Play Store (Capacitor).
 *
 * Par défaut, l'APK/AAB embarque le build compilé (`dist/`).
 * Pour connecter le client natif directement au serveur HTTPS hébergeant les routes `/api/*`
 * (Gemini IA, jurys en direct, économie, administration), définissez :
 *   - `CAPACITOR_SERVER_URL=https://votre-domaine.tld` avant `npx cap sync android`
 *     (mode hybride temps réel), OU
 *   - `VITE_API_BASE_URL=https://votre-domaine.tld` avant `npm run build`
 *     (assets embarqués dans l'APK + appels `/api/*` vers le backend HTTPS).
 */
const serverUrl = process.env.CAPACITOR_SERVER_URL?.trim();

const config: CapacitorConfig = {
  appId: 'cd.aehs.academy',
  appName: 'AEHS Académie',
  webDir: 'dist',
  backgroundColor: '#f8fafc',
  server: serverUrl
    ? {
        url: serverUrl,
        cleartext: false,
        androidScheme: 'https',
        allowNavigation: [
          new URL(serverUrl).hostname,
          '*.firebaseapp.com',
          '*.googleapis.com',
          'accounts.google.com',
        ],
      }
    : {
        androidScheme: 'https',
        cleartext: false,
      },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
    backgroundColor: '#f8fafc',
  },
  plugins: {
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#1877F2',
      overlaysWebView: false,
    },
  },
};

export default config;
