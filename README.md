# Académie d’Excellence & Hautes Sciences (AEHS)

Plateforme éducative souveraine couvrant **de la 1re Maternelle au Doctorat et aux Carrières de Direction** (**16 paliers · 168 cours · 358 séances actives**), conçue pour les apprenants de la RDC et d’Afrique francophone, avec fonctionnement hors-ligne, multilinguisme (`fr`, `en`, `ln`, `sw`), méthode maïeutique en 4 temps, simulateur d’entreprise SYSCOHADA / DGI RDC, répétition espacée SM-2 + Leitner et orchestration IA multi-fournisseurs.

**URL officielle (PWA) :** [https://aehs-edtech.ai.studio](https://aehs-edtech.ai.studio) *(domaines personnalisés prévus : `https://aehs.com` / `https://aehs.cd` via DNS)*  
**Portail Super Admin :** [https://aehs-edtech.ai.studio/admin](https://aehs-edtech.ai.studio/admin) *(ou `https://aehs-edtech.ai.studio/?portal=admin`)*

---

## Captures d’écran & Univers visuels

| Accueil & Atelier | Éveil & Maternelle | Commerce & SYSCOHADA | Direction & Exécutif |
| :---: | :---: | :---: | :---: |
| ![Atelier AEHS](src/assets/images/hero_atelier_academy_1798222998412.jpg) | ![Maternelle AEHS](public/images/stage_maternelle_blocks_1796920858752.jpg) | ![Atelier Commerce SYSCOHADA](src/assets/images/stage_atelier_commerce_1798223000104.jpg) | ![Atelier Exécutif](src/assets/images/stage_atelier_executive_1798223001911.jpg) |

---

## Stack technique

- **Client Web / PWA** : React 19, Vite 8, TypeScript 7, Tailwind CSS 4, `vite-plugin-pwa`, Lucide Icons, `jsPDF` + `jspdf-autotable`
- **Mobile Android** : Capacitor 8 (`@capacitor/android`, `@capacitor/push-notifications`, `@capacitor/app`, `@capacitor/status-bar`)
- **Serveur API** : Express 4 modulaire (`server.ts` < 150 lignes) exécuté avec `tsx` / Node.js
- **Base de données & Auth** : Firebase Firestore (règles strictes `server-authoritative`, deny global par défaut) & Firebase Authentication
- **Orchestration IA multi-fournisseurs** : bascule automatique entre Gemini (`@google/genai`), OpenAI, DeepSeek, OpenRouter, Groq et DeepInfra avec cache serveur (`server/services/aiCache.ts`) et garde-fous de quotas (zéro appel IA automatique en arrière-plan)
- **Qualité & CI** : `tsx --test` (tests unitaires, spec maître, parcours E2E), ESLint sécurité Firestore, GitHub Actions Android & Lighthouse CI

---

## Les 16 Paliers de progression

| # | Identifiant | Cycle / Niveau |
| - | :--- | :--- |
| 1 | `stage_m1` | 1re Maternelle — Éveil sensoriel & Langage |
| 2 | `stage_m2` | 2e Maternelle — Logique, Motricité & Vivre-ensemble |
| 3 | `stage_m3` | 3e Maternelle — Pré-lecture, Nombres & Curiosité |
| 4 | `stage_p1` | Primaire inférieur — Fondamentaux Lecture & Calcul |
| 5 | `stage_p2` | Primaire moyen — Grammaire, Fractions & Sciences (prép. ENAFEP) |
| 6 | `stage_p3` | 6e Primaire — Synthèse Primaire & Préparation **ENAFEP / TENAFEP** |
| 7 | `stage_s1` | Cycle d’Orientation (CO) — Abstraction & Méthode |
| 8 | `stage_s2` | Humanités — Tronc commun, Économie & Comptabilité |
| 9 | `stage_s3` | Humanités terminales — Préparation **EXETAT** |
| 10 | `stage_u0` | Classe Préparatoire — Rigorisation Math, Éco & Recherche |
| 11 | `stage_u1` | Licence 1 (L1) — Fondations Universitaires & SYSCOHADA |
| 12 | `stage_u2` | Licence 2 (L2) — Analyse Financière, Droit & Modélisation |
| 13 | `stage_u3` | Licence 3 (L3) — Stratégie, Audit, Marchés & Mémoire |
| 14 | `stage_m_prof` | Master Professionnel (M1–M2) — Ingénierie Financière, IA & Politiques Publiques |
| 15 | `stage_doc` | Doctorat & Recherche — Épistémologie, Publications & Soutenance |
| 16 | `stage_pro` | Carrières de Direction — Gouvernance, Entreprise & État |

---

## Architecture du dépôt

```text
├── server.ts                         # Bootstrap Express (< 150 lignes) et montage des routeurs
├── server/
│   ├── middleware/
│   │   ├── observability.ts          # Métriques Prometheus, latence et journalisation
│   │   ├── rateLimit.ts              # Limitation de débit IP / utilisateur
│   │   ├── securityHeaders.ts        # En-têtes HTTP de sécurité (CSP, CORS, HSTS)
│   │   └── staticAssets.ts           # Distribution assets Vite / SPA fallback
│   ├── providers/
│   │   ├── gemini.ts / openai.ts / deepseek.ts / openrouter.ts / groq.ts / deepinfra.ts
│   │   └── orchestrator.ts           # Bascule automatique multi-fournisseurs
│   ├── services/
│   │   ├── aiCache.ts                # Cache IA mémoire/persistant pour protéger les quotas
│   │   ├── firebaseAuth.ts           # Vérification des jetons Firebase Bearer
│   │   └── storeInstance.ts          # Stockage serveur & résolution de conflits
│   └── routes/
│       ├── health.ts                 # /api/health, /api/metrics
│       ├── aiDiagnostics.ts          # Diagnostics fournisseurs IA (admin)
│       ├── aiLearningRoutes.ts       # Tuteur maïeutique & évaluation
│       ├── economyAdminRoutes.ts     # Gel 0 AC, parrainage /api/referrals/*, gouvernance
│       └── examsAndOpsRoutes.ts      # /api/client-errors, /api/push/*, examens
├── src/
│   ├── contexts/I18nContext.tsx      # Contexte multilingue fr / en / ln / sw
│   ├── utils/i18n.ts                 # 4 catalogues complets + détection auto navigateur
│   ├── utils/pushReminders.ts        # FCM Web/Android + rappels intelligents max 1/jour
│   ├── utils/offlineCache.ts         # Cache hors-ligne + Background Sync API (LWW / union monotone)
│   ├── utils/rdcMockExamPdf.ts       # Export PDF des examens blancs RDC (format SYSCOHADA)
│   ├── utils/clientErrorReporter.ts  # Capture d’erreurs anonymisée vers /api/client-errors
│   ├── data/rdcMockExams.ts          # Épreuves chronométrées ENAFEP, TENAFEP & EXETAT
│   └── components/
│       ├── StreakCard.tsx            # Série quotidienne, flamme animée, calendrier 14j, XP seul
│       ├── LearnerProgressDashboard.tsx # Onglet « Ma progression » 100 % client (0 IA)
│       ├── RdcMockExamModal.tsx      # Examen blanc chronométré sans aide IA + rapport PDF
│       ├── ReferralPanel.tsx         # Parrainage WhatsApp, suivi filleuls, 0 AC gelé
│       ├── LoadingSkeleton.tsx       # Squelette accessible pour React.lazy + Suspense
│       └── ErrorBoundary.tsx         # Capture d’erreurs UI + annonce aria-live
├── public/
│   ├── firebase-messaging-sw.js      # Service worker FCM pour la PWA fermée
│   ├── sw-sync-push.js               # Background Sync API + gestion des clics notification
│   ├── robots.txt                    # Directives SEO moteurs de recherche
│   └── sitemap.xml                   # Plan de site canonique
├── firestore.rules                   # Règles strictes (deny par défaut, pushTokens privé, 0 AC)
├── firebase-blueprint.json           # Schéma des collections Firestore
└── .github/workflows/
    ├── android-build.yml             # Build APK / Capacitor Android
    └── lighthouse-ci.yml             # Budget perf LCP < 2.5s, CLS < 0.1, TBT < 300ms
```

---

## Principes non négociables

1. **Pré-monétisation gelée à 0 AC** (`AEHS_ECONOMY_MODE = 'pre_monetization_frozen'`) : 100 % gratuit pour les apprenants ; le multiplicateur de série (`1.1x` à 7j, `1.25x` à 30j, `1.5x` à 90j) et le parrainage ne créditent jamais d’AEHS Coins (récompenses marquées « activées au lancement officiel »).
2. **Protection des mineurs** (`isMinorProtected`) : blocage automatique des notifications push opt-in, du parrainage, du partage public et des classements non adaptés.
3. **Protection des quotas IA** : aucun appel IA automatique en arrière-plan ; examens blancs chronométrés et tableau « Ma progression » 100 % locaux/déterministes.
4. **Accessibilité WCAG 2.1 AA** : navigation clavier complète (piège de focus + Échap dans les modales), `aria-label`, `aria-live`, contrastes clair/sombre, respect strict de `prefers-reduced-motion`, modes Dyslexie / Daltonien / FALC / Bas Débit.

---

## Installation, build & configuration (Bun)

```bash
# 1. Installer les dépendances avec Bun
bun install

# 2. Copier le modèle de variables d'environnement (ne jamais commiter .env)
cp .env.example .env

# 3. Lancer le serveur de développement full-stack (Express + Vite sur le port 3000)
bun run dev

# 4. Build de production web (Vite + code splitting React.lazy)
bun run build
```

### Variables d’environnement (depuis `.env.example`)

- **IA & Routage serveur** : `GEMINI_API_KEY`, `OPENAI_API_KEY`, `DEEPSEEK_API_KEY`, `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `DEEPINFRA_API_KEY` (+ identifiants de modèles `OPENAI_MODEL`, `DEEPSEEK_MODEL`, etc.).
- **Audio, Recherche & Garde-fous** : `ELEVENLABS_API_KEY`, `DEEPGRAM_API_KEY`, `CROSSREF_CONTACT_EMAIL`, `SEMANTIC_SCHOLAR_API_KEY`, `LAKERA_GUARD_API_KEY`, `WOLFRAM_APP_ID`.
- **Observabilité & Alertes** : `ALERT_WEBHOOK_URL` (Discord/Slack/Telegram pour erreurs critiques 5xx et agrégation `/api/client-errors`), `SENTRY_DSN` (optionnel).
- **Notifications Push (FCM)** : `VITE_FIREBASE_VAPID_KEY` (publique web push), `FCM_SERVICE_ACCOUNT_JSON` (serveur uniquement), `VITE_API_BASE_URL` (optionnel pour Android Capacitor).

---

## Tests & vérifications qualité

```bash
bun run lint              # Vérification TypeScript stricte (tsc --noEmit)
bun run test              # Tests unitaires, spec maître et parcours E2E (node:test via tsx)
bun run content:validate  # Contrôle structurel des 16 paliers / 168 cours / 358 séances
bun run audit:content     # Audit anti-duplication & qualité pédagogique
npx eslint firestore.rules
```

---

## Build Android (Capacitor)

```bash
# Compiler le web app et synchroniser le projet Android (incl. @capacitor/push-notifications)
bun run build:android

# Ouvrir le projet dans Android Studio
bun run cap:android
```

---

## Licence & Gouvernance

Projet **Académie d’Excellence & Hautes Sciences (AEHS)** — toutes les écritures sensibles (règles Firestore, parrainage, tokens push, économie) sont strictement **server-authoritative** et auditées avant déploiement.
