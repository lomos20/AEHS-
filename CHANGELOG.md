# Changelog — Académie d’Excellence & Hautes Sciences (AEHS)

Toutes les évolutions notables de la plateforme sont documentées chronologiquement dans ce fichier.

## [2026-12-28] — Alignement URL officielle & Identité AEHS
- Uniformisation du titre officiel **Académie d’Excellence & Hautes Sciences (AEHS)** dans `metadata.json`, `vite.config.ts` (manifeste PWA), `index.html`, `package.json`, `.env.example`, `src/utils/whatsappShare.ts`, `src/utils/syscohadaPdf.ts`, `src/components/AboutAndFeedbackModal.tsx` et la documentation.
- Remplacement des anciennes URL (`academie-progressive-parcours-entrep.ai.studio`, `ais-pre-*.run.app`, `academie-aehs.edu`) par l’URL officielle publiée `https://aehs-edtech.ai.studio` (surchargeable via `APP_URL` / `VITE_PUBLIC_APP_URL` pour `https://aehs.com` ou `https://aehs.cd` après configuration DNS).

## [2026-12-27] — Passe d’industrialisation, Accessibilité & Préparation RDC

### Ajouté
- **Multilinguisme réel (`fr`, `en`, `ln`, `sw`)** : catalogues complets dans `src/utils/i18n.ts`, `I18nContext`, détection automatique de la langue du navigateur au premier lancement, sélecteur persistant dans le tiroir d’accessibilité, et badge de langue dans les sessions de cours (`Cours : FR`).
- **Notifications Push réelles (FCM + Android + PWA fermée)** : intégration `@capacitor/push-notifications`, service workers `public/firebase-messaging-sw.js` et `public/sw-sync-push.js`, endpoints `/api/push/register` et `/api/push/dispatch-reminder`, collection Firestore `pushTokens` (écriture propriétaire uniquement, lecture client interdite, protection des mineurs), et **Background Sync API** rejouant les files hors-ligne tout en préservant la résolution de conflits (union monotone + LWW).
- **Composant `StreakCard` visible sur le tableau de bord** : flamme animée (respectant `prefers-reduced-motion` et mode bas débit), calendrier 14 jours, multiplicateur XP exclusif (`1.1x` à 7j, `1.25x` à 30j, `1.5x` à 90j), message de reprise non punitif et rappel explicite du gel à **0 AC**.
- **Tableau de bord « Ma progression » (`LearnerProgressDashboard`)** : 100 % calculé côté client sans appel IA (courbe cumulative des 30 derniers jours, temps d’étude estimé, compétences les plus faibles, révisions SM-2 à venir, matrice des 16 paliers et prochaine étape recommandée).
- **Examens blancs chronométrés RDC (`ENAFEP`, `TENAFEP`, `EXETAT`)** : `src/data/rdcMockExams.ts`, `RdcMockExamModal` avec minuteur, désactivation stricte de l’assistance IA pendant l’épreuve, correction détaillée post-soumission et export PDF (`src/utils/rdcMockExamPdf.ts`) aligné sur `syscohadaPdf.ts`.
- **Interface de parrainage (`ReferralPanel`)** : intégrée dans le Profil et le hub Défis, code et lien partageables via WhatsApp, suivi des filleuls (`en_attente` / `actif`), mention explicite « activées au lancement officiel » (**0 AC gelé**) et garde-fou `isMinorProtected`.
- **Capture d’erreurs frontend légère** : extension d’`ErrorBoundary` et `clientErrorReporter.ts` (anonymisation des emails/téléphones/jetons, rate limiting client + serveur sur `POST /api/client-errors`, agrégation et alerte webhook via `ALERT_WEBHOOK_URL`).
- **Performance & Lighthouse CI** : découpage par `React.lazy` + `Suspense` avec `LoadingSkeleton` accessible sur les modales et hubs lourds (`EnterpriseSimulator`, `VirtualRepublicHub`, `BusinessAcademyHub`, `AcademicResearchPanel`, `ScientificMathWorkbench`, `LiveJuryModal`, etc.) et workflow `.github/workflows/lighthouse-ci.yml` (budgets `LCP < 2.5s`, `CLS < 0.1`, `TBT < 300ms`).
- **SEO Landing Page** : `title`, `meta description`, balise canonique, Open Graph / Twitter Cards, données structurées JSON-LD (`EducationalOrganization` + `WebApplication`), `public/robots.txt` et `public/sitemap.xml`.
- **Documentation & tests** : `README.md` complet en français, ce `CHANGELOG.md`, et extension de `tests/e2eFlows.test.ts` (streak & multiplicateur, sécurité `pushTokens`, examens blancs sans IA, gel 0 AC après parrainage).

### Modifié
- **Découpage modulaire de `server.ts`** : réduit à < 150 lignes (bootstrap Express + montage des routeurs) avec extraction vers `server/middleware/`, `server/providers/`, `server/services/aiCache.ts` et `server/routes/`.
- **Accessibilité WCAG 2.1 AA** : pièges de focus et fermeture `Échap` dans les modales principales, `aria-label` sur les boutons icônes, zones `aria-live` pour les résultats/compteurs, et respect global de `prefers-reduced-motion`.

## [2026-11] — Consolidation Pré-Monétisation & Gouvernance
- Gel pré-monétisation **0 AC** (`AEHS_ECONOMY_MODE = 'pre_monetization_frozen'`).
- Renforcement des règles Firestore (`firestore.rules`) avec deny global par défaut et protection des mineurs (`isMinorProtected`).
- Audit des **16 paliers · 168 cours · 358 séances actives**.

## [2026-10] — Socle Pédagogique & Orchestration IA
- Méthode Maïeutique en 4 temps (`ClassroomStudio`), répétition espacée SM-2 + Leitner (`spiralEngine.ts`).
- Simulateur d’entreprise SYSCOHADA / DGI RDC et export PDF officiel (`syscohadaPdf.ts`).
- Packaging Android via Capacitor 8 et cache hors-ligne PWA.
