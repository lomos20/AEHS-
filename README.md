# Académie Progressive AEHS (Académie d’Excellence & Hautes Sciences)

Plateforme éducative souveraine de la **1re Maternelle au Doctorat et aux Carrières de Direction** (**16 paliers · 168 cours · 358 séances actives**), construite sur la **Méthode Maïeutique en 4 Temps**, un **simulateur d’entreprise SYSCOHADA / DGI RDC**, une **répétition espacée SM-2 + Boîtes de Leitner**, et un **orchestrateur IA multi-fournisseurs**.

---

## Architecture & Fonctionnalités Clés

### 1. Parcours Pédagogique & Gamification Éthique
- **Onboarding & Visite Guidée Interactive (5 étapes)** (`InteractiveTourModal.tsx`) : accueil progressif dès la première session, relançable depuis le tableau de bord ou le menu profil.
- **Méthode Maïeutique en 4 Temps** (`ClassroomStudio.tsx`) : Hypothèse initiale → Micro-laboratoires actifs → Cas pratiques OHADA / DGI → Synthèse Feynman & Jury Oral IA.
- **Répétition Espacée SM-2 & 5 Boîtes de Leitner** (`src/utils/spiralEngine.ts`, `SpacedRepetitionModal.tsx`) : facteur de facilité adaptatif (`sm2EaseFactor`), répétitions (`sm2Repetitions`) et score de rétention (`retentionScore`) planifiant automatiquement les rappels de `J+1` à `J+30+`.
- **Série Quotidienne & Multiplicateur XP** (`computeStreakXpMultiplier`) : compteur de jours consécutifs avec **1 jour de grâce hebdomadaire** et multiplicateur XP progressif (`1.0x` → `1.15x` à 3 j → `1.25x` à 7 j → `1.5x` à 14 j+), **sans jamais contourner le gel des AEHS Coins**.
- **Rappels Intelligents de Rythme** (`src/utils/pushReminders.ts`, `NotificationCenter.tsx`) : rappels opt-in basés sur l’inactivité (`>= 2 jours`) ou les fiches SM-2 arrivées à échéance.

### 2. Mode Hors-Ligne, Accessibilité RDC & Appareils Entrée de Gamme
- **Cache Hors-Ligne & File d’Attente IA** (`src/utils/offlineCache.ts`, `AiCoachTab.tsx`) : sauvegarde locale des paliers/exercices/notes et mise en file d’attente des questions IA hors connexion avec relecture automatique dès le retour du réseau.
- **Multilingue (FR / EN / LN / SW)** (`src/utils/i18n.ts`, `AccessibilityDrawer.tsx`) : Français, English, Lingala et Kiswahili avec bouton de détection automatique.
- **Mode Appareil Léger & Bas Débit (`< 5 Mo`)** : réduction des animations, lazy-loading des images (`loading="lazy"`) et économie de bande passante pour appareils Android d’entrée de gamme.
- **Thème Clair / Sombre** (`ThemeToggle.tsx`) et modes Dyslexie / Daltonien WCAG / FALC.

### 3. Entraide & Suivi Parent / Tuteur
- **Vue Parent / Tuteur (`< 16 ans` & Écoles)** (`DirectorAndAnalyticsModal.tsx`, onglet `tutor`) : suivi du temps d’étude, jours actifs, rétention SM-2, compétences à renforcer, protection des mineurs (`isMinorProtected`) et export JSON du rapport tuteur.
- **Salons Pomodoro, Binôme & Mentorat Pair-à-Pair** (`VirtualStudyCoworkingModal.tsx`, onglet `pair`) : défis collaboratifs et entraide modérée respectant la protection des mineurs.

### 4. Sécurité, Gouvernance & Pré-Monétisation
- **Mode Pré-Monétisation (`AEHS_ECONOMY_MODE = 'pre_monetization_frozen'`)** : **100 % gratuit** pour les apprenants ; les AEHS Coins restent verrouillés à **0 AC** et aucune promesse de gain financier n’est active (`AEHS_MONETIZATION_PLANS` affiché en transparence totale).
- **RBAC & Gouvernance** (`AdminCentralPortal.tsx`, `server/masterRoutes.ts`) : accès administratif strictement sur invitation, séparation des rôles institutionnels et validation humaine obligatoire pour toute décision disciplinaire grave.

### 5. Observabilité, Monitoring & Feedback
- **Endpoints de santé & métriques** (`server.ts`) :
  - `GET /api/health` : état des fournisseurs IA, cache réglementaire RDC/OHADA et latence moyenne.
  - `GET /api/metrics` : métriques au format Prometheus (`aehs_uptime_seconds`, `aehs_http_api_requests_total`, `aehs_ai_avg_latency_ms`, `aehs_operational_providers_total`).
  - `POST /api/feedback` & modal **À propos / Changelog / Feedback** (`AboutAndFeedbackModal.tsx`).
- **Alertes critiques optionnelles** : variable `ALERT_WEBHOOK_URL` (Discord/Slack/Telegram) et `SENTRY_DSN` configurables dans `.env`.

---

## Démarrage Rapide & Commandes

```bash
npm install
cp .env.example .env

# Lancer le serveur full-stack (Express + Vite sur port 3000)
npm run dev

# Build de production + bundle Android Capacitor
npm run build
npm run build:android
```

## Vérification & Tests Automatisés

```bash
npm run lint              # Vérification TypeScript stricte
npm test                  # Suite unitaire + spec maître + parcours E2E
npm run content:validate  # Validation structurelle des 16 paliers / 168 cours / 358 séances
npm run audit:content     # Audit anti-duplication & qualité des explications
npx eslint firestore.rules
```
