import fs from 'node:fs';
import path from 'node:path';
import * as jspdfModule from 'jspdf';
import autoTable from 'jspdf-autotable';

const jsPDF = (jspdfModule as any).jsPDF || (jspdfModule as any).default || jspdfModule;

function sanitize(text: string): string {
  return text
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/[•·]/g, '-')
    .replace(/[éèêë]/g, 'e')
    .replace(/[ÉÈÊË]/g, 'E')
    .replace(/[àâä]/g, 'a')
    .replace(/[ÀÂÄ]/g, 'A')
    .replace(/[îï]/g, 'i')
    .replace(/[ÎÏ]/g, 'I')
    .replace(/[ôö]/g, 'o')
    .replace(/[ÔÖ]/g, 'O')
    .replace(/[ùûü]/g, 'u')
    .replace(/[ÙÛÜ]/g, 'U')
    .replace(/[ç]/g, 'c')
    .replace(/[Ç]/g, 'C');
}

export function generateSetupGuidePdf(): Buffer {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  const addHeader = (title: string, sub: string) => {
    doc.setFillColor(15, 76, 129); // Cobalt AEHS #0F4C81
    doc.rect(0, 0, pageWidth, 28, 'F');
    doc.setFillColor(56, 189, 248); // Cyan Accent #38BDF8
    doc.rect(0, 28, pageWidth, 2, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('ACADEMIE D\'EXCELLENCE & HAUTES SCIENCES (AEHS)', 14, 11);

    doc.setFontSize(13);
    doc.text(sanitize(title), 14, 19);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text(sanitize(sub), 14, 25);
  };

  const addFooter = (pageNum: number, totalPages: number) => {
    doc.setDrawColor(217, 225, 236);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.text('AEHS - Architecture PWA & Serveur Hybride Node.js / React 19 / Firebase / Capacitor', 14, pageHeight - 7);
    doc.text(`Page ${pageNum} / ${totalPages}`, pageWidth - 32, pageHeight - 7);
  };

  // ---------------- PAGE 1 : VUE D'ENSEMBLE & INITIALISATION ----------------
  addHeader('GUIDE DE REPRODUCTION & DEPLOIEMENT INTEGRAL', 'Toutes les commandes, configurations et architecture pour creer l\'application AEHS');

  let currentY = 36;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. RESUME DU PROJET & STACK TECHNIQUE OFFICIELLE', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Composant', 'Technologie', 'Version / Role']],
    body: [
      ['Frontend SPA', 'React 19 + TypeScript + Vite', 'React v19.0.1, Vite v8.3.0, TypeScript v7'],
      ['Styling & UI', 'Tailwind CSS v4 + Lucide Icons', 'Zero-pill, contraste WCAG AAA, Mode Sombre'],
      ['Moteur 3D Quiz', 'Three.js (@types/three)', 'Objets 3D uniquement en phases de quiz/questions'],
      ['Backend API', 'Express sur tsx / node.js', 'server.ts avec middlewares Vite montes en dev'],
      ['Base de Donnees', 'Firebase Cloud Firestore', 'Collections securisees, regles <= 90 cles'],
      ['Authentification', 'Firebase Auth (Google + Email/ID)', 'Resolution @identifiant unique ou email direct'],
      ['PWA & Mobile', 'Vite-Plugin-PWA + Capacitor 8', 'Cache IndexedDB offline, build APK Android natif'],
      ['Audio & Documents', 'Web Audio API + jsPDF + Mammoth', 'Synthese de sons legere 0 Mo, exports PDF officiels'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 8, cellPadding: 2 },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. ETAPE 1 : INITIALISATION DU PROJET & REPERTOIRE', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['#', 'Action', 'Commande Terminal Bash']],
    body: [
      ['1', 'Creer le dossier du projet', 'mkdir aehs-academie && cd aehs-academie'],
      ['2', 'Initialiser Vite React TS', 'npm create vite@latest . -- --template react-ts'],
      ['3', 'Initialiser Git', 'git init && git branch -M main'],
      ['4', 'Creer le dossier du serveur', 'mkdir -p server/routes server/services server/middleware server/providers'],
      ['5', 'Creer les dossiers de l\'app', 'mkdir -p src/components/spatial src/engine src/data src/utils src/types tests'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 8, font: 'courier', cellPadding: 2.2 },
    columnStyles: { 0: { cellWidth: 8, font: 'helvetica' }, 1: { cellWidth: 50, font: 'helvetica' }, 2: { cellWidth: 'auto' } },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. ETAPE 2 : INSTALLATION DES DEPENDANCES COMPLETES', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Type', 'Commande npm exacte']],
    body: [
      [
        'Production (Runtime)',
        'npm install express dotenv three zod mathjs mammoth @google/genai @capacitor/push-notifications',
      ],
      [
        'Developpement (Dev)',
        'npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/node @types/express @types/three tailwindcss @tailwindcss/vite jspdf jspdf-autotable qrcode @types/qrcode tsx esbuild eslint firebase vite-plugin-pwa @capacitor/core @capacitor/cli @capacitor/android @capacitor/app @capacitor/status-bar lucide-react',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, font: 'courier', cellPadding: 2.5 },
    columnStyles: { 0: { cellWidth: 40, font: 'helvetica', fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(1, 4);

  // ---------------- PAGE 2 : CONFIGURATION DU SERVEUR & SCRIPTS ----------------
  doc.addPage();
  addHeader('SCRIPTS, SERVEUR HYBRIDE & CONFIGURATIONS', 'Configuration de package.json, server.ts, vite.config.ts et Tailwind CSS v4');
  currentY = 36;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. ETAPE 3 : SCRIPTS DU PACKAGE.JSON', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Nom du script', 'Commande', 'Description']],
    body: [
      ['npm run dev', 'tsx server.ts', 'Lance le serveur complet Express + Vite HMR sur port 3000'],
      ['npm run build', 'vite build', 'Compile le bundle frontend de production dans dist/'],
      ['npm run start', 'node server.ts', 'Demarre l\'application full-stack en mode production'],
      ['npm run lint', 'tsc --noEmit', 'Verifie 100% de la conformite du typage TypeScript'],
      ['npm test', 'tsx --test tests/*.test.ts', 'Execute l\'ensemble des 142 tests unitaires et e2e'],
      ['npm run cap:sync', 'cap sync android', 'Synchronise le build web vers le projet Android natif'],
      ['npm run cap:android', 'cap open android', 'Ouvre le projet dans Android Studio pour compiler l\'APK'],
      ['npm run build:android', 'vite build && cap sync android', 'Compile le web et met a jour Android en une etape'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: { 0: { font: 'courier', fontStyle: 'bold', cellWidth: 35 }, 1: { font: 'courier', cellWidth: 48 } },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('5. ETAPE 4 : ARCHITECTURE DU FICHIER SERVER.TS', 14, currentY);
  currentY += 6;

  doc.setTextColor(30, 41, 59);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.5);
  const serverCodeSnippet = [
    'import express from "express";',
    'import dotenv from "dotenv";',
    'import { createSocialRouter } from "./server/routes/socialRoutes.ts";',
    'import { createEconomyAdminRouter } from "./server/routes/economyAdminRoutes.ts";',
    '',
    'dotenv.config();',
    'const app = express();',
    'app.use(express.json({ limit: "10mb" }));',
    '',
    '// Enregistrement des routes API autorisees',
    'app.use(createSocialRouter());',
    'app.use(createEconomyAdminRouter());',
    '',
    '// Montage de Vite en developpement ou des fichiers statiques en production',
    'if (process.env.NODE_ENV !== "production") {',
    '  const { createServer } = await import("vite");',
    '  const vite = await createServer({ server: { middlewareMode: true } });',
    '  app.use(vite.middlewares);',
    '} else {',
    '  app.use(express.static("dist"));',
    '}',
    '',
    'app.listen(3000, () => console.log("AEHS tourne sur http://localhost:3000"));',
  ];
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, currentY, pageWidth - 28, 62, 2, 2, 'F');
  doc.text(serverCodeSnippet, 18, currentY + 6);
  currentY += 68;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('6. ETAPE 5 : CONFIGURATION VITE.CONFIG.TS & TAILWIND V4', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Fichier', 'Lignes cles a inserer']],
    body: [
      [
        'vite.config.ts',
        'import tailwindcss from "@tailwindcss/vite";\nimport react from "@vitejs/plugin-react";\nimport { VitePWA } from "vite-plugin-pwa";\nexport default defineConfig({ plugins: [react(), tailwindcss(), VitePWA({ registerType: "autoUpdate" })] });',
      ],
      [
        'src/index.css',
        '@import "tailwindcss";\n/* Aucun framework tiers : variables css natives et contrastes WCAG AAA */',
      ],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, font: 'courier', cellPadding: 2.5 },
    columnStyles: { 0: { font: 'helvetica', fontStyle: 'bold', cellWidth: 35 } },
    margin: { left: 14, right: 14 },
  });

  addFooter(2, 4);

  // ---------------- PAGE 3 : FIREBASE & SECURITE ----------------
  doc.addPage();
  addHeader('SECURITE FIREBASE, FIRESTORE & AUTHENTIFICATION', 'Regles de securite, collection users, plafonds de cles et authentification');
  currentY = 36;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('7. ETAPE 6 : INSTALLATION & DEPLOIEMENT DE FIREBASE', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Commande Firebase CLI', 'Objectif']],
    body: [
      ['npm install -g firebase-tools', 'Installe les outils officiels Google Firebase en global'],
      ['firebase login', 'Connexion a votre compte Google Cloud / Firebase Console'],
      ['firebase init firestore', 'Initialise Firestore et genere le fichier firestore.rules'],
      ['firebase deploy --only firestore:rules', 'Deploie les regles de securite sur votre projet de production'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 8, font: 'courier', cellPadding: 2.2 },
    columnStyles: { 0: { cellWidth: 85, fontStyle: 'bold' }, 1: { font: 'helvetica' } },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('8. REGLES FIRESTORE CRITIQUES (FIRESTORE.RULES)', 14, currentY);
  currentY += 6;

  doc.setTextColor(30, 41, 59);
  doc.setFont('courier', 'normal');
  doc.setFontSize(7.2);
  const rulesSnippet = [
    'rules_version = "2";',
    'service cloud.firestore {',
    '  match /databases/{database}/documents {',
    '    function isOwner(userId) { return request.auth != null && request.auth.uid == userId; }',
    '',
    '    // Schema utilisateur : <= 90 cles autorisees pour eviter les rejets Firestore',
    '    function isValidUserCore(data, userId) {',
    '      return data.keys().size() <= 90',
    '        && data.uid == userId',
    '        && data.startingAge == 2',
    '        && (!("aehsCoins" in data) || data.aehsCoins == 0) // Pre-monetisation gelee a 0 AC',
    '        && (!("isMinorProtected" in data) || data.isMinorProtected == false || data.leaderboardOptIn == false);',
    '    }',
    '',
    '    match /users/{userId} {',
    '      allow get: if isOwner(userId);',
    '      allow create: if isOwner(userId) && isValidUserCore(request.resource.data, userId);',
    '      allow update: if isOwner(userId) && isValidUserCore(request.resource.data, userId);',
    '    }',
    '    match /presence/{userId} { allow read, write: if request.auth != null; }',
    '  }',
    '}',
  ];
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, currentY, pageWidth - 28, 64, 2, 2, 'F');
  doc.text(rulesSnippet, 18, currentY + 5.5);
  currentY += 70;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('9. VARIABLES D\'ENVIRONNEMENT REQUISES (.ENV)', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Variable', 'Cote', 'Description']],
    body: [
      ['VITE_FIREBASE_API_KEY', 'Client', 'Cle API publique de votre projet Firebase Console'],
      ['VITE_FIREBASE_AUTH_DOMAIN', 'Client', 'Domaine d\'authentification (ex: mon-projet.firebaseapp.com)'],
      ['VITE_FIREBASE_PROJECT_ID', 'Client/Serveur', 'Identifiant de projet Google Cloud'],
      ['GEMINI_API_KEY', 'Serveur uniquement', 'Cle secrete Google GenAI pour les corrections IA et tuteurs'],
      ['SUPER_ADMIN_ALLOWLIST_EMAILS', 'Serveur uniquement', 'Email du super admin pour le panneau de gouvernance'],
      ['FOUNDER_ALLOWLIST_EMAILS', 'Serveur uniquement', 'Emails des fondateurs autorises a l\'encaissement sans plafond'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, font: 'courier', cellPadding: 2 },
    columnStyles: { 0: { cellWidth: 58, fontStyle: 'bold' }, 1: { cellWidth: 32, font: 'helvetica' }, 2: { font: 'helvetica' } },
    margin: { left: 14, right: 14 },
  });

  addFooter(3, 4);

  // ---------------- PAGE 4 : ANDROID (CAPACITOR), MOTEUR PEDAGOGIQUE & VERIFICATION ----------------
  doc.addPage();
  addHeader('COMPILATION ANDROID, MOTEURS & CHECKLIST', 'Commandes Capacitor, regles de verrouillage 16 paliers et validation');
  currentY = 36;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('10. ETAPE 7 : EXPORT MOBILE ANDROID (CAPACITOR)', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Etape', 'Commande', 'Resultat attendu']],
    body: [
      ['1. Initialiser Capacitor', 'npx cap init "AEHS" "org.aehs.academie" --web-dir dist', 'Cree le fichier capacitor.config.ts'],
      ['2. Ajouter la plateforme Android', 'npx cap add android', 'Genere le dossier android/ complet avec Gradle'],
      ['3. Build Web & Sync', 'npm run build && npx cap sync android', 'Injecte le frontend compile dans l\'APK'],
      ['4. Lancement Android Studio', 'npx cap open android', 'Ouvre l\'IDE pour compiler l\'APK Debug ou Release'],
    ],
    theme: 'grid',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' }, 1: { font: 'courier', cellWidth: 70 } },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('11. REGLES PEDAGOGIQUES NON NEGOCIABLES DU CODE', 14, currentY);
  currentY += 6;

  autoTable(doc, {
    startY: currentY,
    head: [['Module', 'Regle de merite appliquee dans le code']],
    body: [
      ['Verrouillage 16 Paliers', 'Commence obligatoirement en Maternelle 1. Aucun acces aux paliers superieurs sans examen QI >= 80%.'],
      ['Prerequis sequentiels', 'Ordre obligatoire : 1. Cours (80% d\'heures) -> 2. Pratique entreprise -> 3. Projet -> 4. Jury IA -> 5. Examen QI.'],
      ['Pertes d\'XP (Anti-Hoarding)', '-15 XP par jour des 3j d\'absence, -20 XP pour abandon d\'epreuve chronometree, -15 XP validation precipitee.'],
      ['Pre-monetisation', 'Gelee absolue a 0 AC (AEHS Coins). Aucun paiement reel requis. Encaissement sans plafond reserve aux fondateurs.'],
      ['Interactions 3D Three.js', 'Strictement cantonnees aux questions et quiz (QuizInteractive3DStage). Zero 3D parasite sur les menus.'],
      ['Social Media & Classements', 'Classements par 12h, 24h, semaine, mois, annee bases sur XP reel, presence reelle et parrainages reels.'],
    ],
    theme: 'striped',
    headStyles: { fillColor: [15, 76, 129], textColor: [255, 255, 255], fontSize: 8 },
    styles: { fontSize: 7.5, cellPadding: 2 },
    columnStyles: { 0: { cellWidth: 42, fontStyle: 'bold' } },
    margin: { left: 14, right: 14 },
  });

  currentY = (doc as any).lastAutoTable.finalY + 8;

  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('12. CHECKLIST DE LANCEMENT & COMMANDES DE VALIDATION', 14, currentY);
  currentY += 6;

  const checklistItems = [
    '[OK] 1. npm test -> Tous les 142 tests unitaires passent sans echec.',
    '[OK] 2. npm run lint -> Aucune erreur TypeScript (tsc --noEmit propre a 100%).',
    '[OK] 3. firebase deploy --only firestore:rules -> Regles de securite appliquees.',
    '[OK] 4. npm run dev -> L\'application tourne sur port 3000 pret pour les apprenants.',
  ];

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(14, currentY, pageWidth - 28, 26, 2, 2, 'F');
  doc.setTextColor(15, 76, 129);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(checklistItems, 18, currentY + 6);

  addFooter(4, 4);

  return Buffer.from(doc.output('arraybuffer'));
}

// Execution en script autonome pour generer le fichier PDF physique dans public/
const pdfBuffer = generateSetupGuidePdf();
const outDir = path.resolve(process.cwd(), 'public');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });
const targetPdfPath = path.join(outDir, 'AEHS_Guide_Deploiement_Complet.pdf');
fs.writeFileSync(targetPdfPath, pdfBuffer);
console.log(`[OK] Guide PDF genere avec succes : ${targetPdfPath} (${pdfBuffer.length} octets)`);
