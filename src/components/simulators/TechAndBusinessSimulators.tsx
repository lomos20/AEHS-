import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Terminal,
  Trash2,
} from 'lucide-react';

// ============================================================================
// 5. SAGE / ERP / FISCALITÉ RDC & AUDIT LAB
// ============================================================================

interface JournalLine {
  id: string;
  journal: 'VEN' | 'ACH' | 'BQ' | 'OD';
  account: string;
  label: string;
  debit: number;
  credit: number;
}

const DEFAULT_JOURNAL: JournalLine[] = [
  { id: 'j1', journal: 'VEN', account: '411', label: 'Client Kinshasa Services', debit: 1160, credit: 0 },
  { id: 'j2', journal: 'VEN', account: '701', label: 'Vente marchandises HT', debit: 0, credit: 1000 },
  { id: 'j3', journal: 'VEN', account: '443', label: 'TVA facturée RDC (16 %)', debit: 0, credit: 160 },
  { id: 'j4', journal: 'ACH', account: '601', label: 'Achat marchandises HT', debit: 500, credit: 0 },
  { id: 'j5', journal: 'ACH', account: '445', label: 'TVA récupérable (16 %)', debit: 80, credit: 0 },
  { id: 'j6', journal: 'ACH', account: '401', label: 'Fournisseur Matadi Import', debit: 0, credit: 580 },
];

export const SageErpSimulator: React.FC = () => {
  const [sub, setSub] = useState<'journal' | 'balance' | 'tax' | 'audit'>('journal');
  const [lines, setLines] = useState<JournalLine[]>(DEFAULT_JOURNAL);
  const [newJ, setNewJ] = useState<'VEN' | 'ACH' | 'BQ' | 'OD'>('BQ');
  const [newAcc, setNewAcc] = useState('521');
  const [newLabel, setNewLabel] = useState('Règlement client virement');
  const [newDebit, setNewDebit] = useState(500);
  const [newCredit, setNewCredit] = useState(0);

  // Tax RDC simulator
  const [caHt, setCaHt] = useState(25000);
  const [achatsHt, setAchatsHt] = useState(14000);
  const [salairesBrut, setSalairesBrut] = useState(4000);
  const [autresCharges, setAutresCharges] = useState(2500);

  // Audit 3-way checks
  const [auditChecks, setAuditChecks] = useState<Record<string, boolean>>({
    bc: false,
    bl: false,
    fact: false,
    sep: false,
    tva: false,
  });

  const totalDebit = lines.reduce((s, l) => s + l.debit, 0);
  const totalCredit = lines.reduce((s, l) => s + l.credit, 0);
  const balanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const balanceByAcc = useMemo(() => {
    const map = new Map<string, { debit: number; credit: number }>();
    for (const l of lines) {
      const prev = map.get(l.account) || { debit: 0, credit: 0 };
      map.set(l.account, { debit: prev.debit + l.debit, credit: prev.credit + l.credit });
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [lines]);

  const tvaCollectee = caHt * 0.16;
  const tvaDeductible = achatsHt * 0.16;
  const tvaNette = tvaCollectee - tvaDeductible;
  const resultatAvantImpot = caHt - achatsHt - salairesBrut - autresCharges;
  const ibpEstime = Math.max(0, resultatAvantImpot * 0.3);
  const cnssEmployeur = salairesBrut * 0.13;
  const onemEmployeur = salairesBrut * 0.002;

  const addLine = () => {
    if (!newAcc.trim() || (!newDebit && !newCredit)) return;
    setLines((prev) => [
      ...prev,
      {
        id: `j_${Date.now()}`,
        journal: newJ,
        account: newAcc.trim(),
        label: newLabel.trim() || 'Écriture diverse',
        debit: Number(newDebit) || 0,
        credit: Number(newCredit) || 0,
      },
    ]);
    setNewDebit(0);
    setNewCredit(0);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'journal', label: 'Journal Sage' },
          { id: 'balance', label: 'Balance & Comptes' },
          { id: 'tax', label: 'Fiscalité RDC' },
          { id: 'audit', label: 'Audit & ERP 3 voies' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'journal' && (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
            <select
              value={newJ}
              onChange={(e) => setNewJ(e.target.value as JournalLine['journal'])}
              className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
            >
              <option value="VEN">VEN</option>
              <option value="ACH">ACH</option>
              <option value="BQ">BQ</option>
              <option value="OD">OD</option>
            </select>
            <input
              type="text"
              value={newAcc}
              onChange={(e) => setNewAcc(e.target.value)}
              placeholder="Compte (ex: 521)"
              className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono"
            />
            <input
              type="text"
              value={newLabel}
              onChange={(e) => setNewLabel(e.target.value)}
              placeholder="Libellé"
              className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
            />
            <input
              type="number"
              value={newDebit}
              onChange={(e) => setNewDebit(Number(e.target.value) || 0)}
              placeholder="Débit"
              className="px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums"
            />
            <div className="flex gap-1.5">
              <input
                type="number"
                value={newCredit}
                onChange={(e) => setNewCredit(Number(e.target.value) || 0)}
                placeholder="Crédit"
                className="w-full px-2.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums"
              />
              <button
                type="button"
                onClick={addLine}
                aria-label="Ajouter l’écriture"
                className="px-3 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-lg">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 dark:bg-[#182235] text-slate-600 dark:text-slate-400">
                <tr>
                  <th className="py-2 px-3">Jrl</th>
                  <th className="py-2 px-3">Compte</th>
                  <th className="py-2 px-3">Libellé</th>
                  <th className="py-2 px-3 text-right">Débit ($)</th>
                  <th className="py-2 px-3 text-right">Crédit ($)</th>
                  <th className="py-2 px-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146] font-mono tabular-nums">
                {lines.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 px-3 text-slate-500">{l.journal}</td>
                    <td className="py-2 px-3 font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{l.account}</td>
                    <td className="py-2 px-3 font-sans">{l.label}</td>
                    <td className="py-2 px-3 text-right">{l.debit ? l.debit.toLocaleString('fr-FR') : '—'}</td>
                    <td className="py-2 px-3 text-right">{l.credit ? l.credit.toLocaleString('fr-FR') : '—'}</td>
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        aria-label="Supprimer la ligne"
                        onClick={() => setLines((prev) => prev.filter((x) => x.id !== l.id))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-50 dark:bg-[#182235] font-mono tabular-nums font-bold">
                <tr>
                  <td colSpan={3} className="py-2.5 px-3 font-sans">
                    Contrôle partie double :{' '}
                    <span className={balanced ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}>
                      {balanced ? 'Journal équilibré (écart 0)' : `Déséquilibre de ${(totalDebit - totalCredit).toFixed(2)} $`}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">{totalDebit.toLocaleString('fr-FR')}</td>
                  <td className="py-2.5 px-3 text-right">{totalCredit.toLocaleString('fr-FR')}</td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {sub === 'balance' && (
        <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-lg">
          <table className="w-full text-left text-xs font-mono tabular-nums">
            <thead className="bg-slate-100 dark:bg-[#182235] text-slate-600 dark:text-slate-400">
              <tr>
                <th className="py-2 px-3">Compte SYSCOHADA</th>
                <th className="py-2 px-3 text-right">Mvt Débit ($)</th>
                <th className="py-2 px-3 text-right">Mvt Crédit ($)</th>
                <th className="py-2 px-3 text-right">Solde débiteur</th>
                <th className="py-2 px-3 text-right">Solde créditeur</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
              {balanceByAcc.map(([acc, v]) => {
                const diff = v.debit - v.credit;
                return (
                  <tr key={acc}>
                    <td className="py-2 px-3 font-bold text-[#0F4C81] dark:text-[#38BDF8]">{acc}</td>
                    <td className="py-2 px-3 text-right">{v.debit.toLocaleString('fr-FR')}</td>
                    <td className="py-2 px-3 text-right">{v.credit.toLocaleString('fr-FR')}</td>
                    <td className="py-2 px-3 text-right">{diff > 0 ? diff.toLocaleString('fr-FR') : '—'}</td>
                    <td className="py-2 px-3 text-right">{diff < 0 ? Math.abs(diff).toLocaleString('fr-FR') : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {sub === 'tax' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235]">
            <label className="block space-y-1">
              <span>Chiffre d’affaires HT ($)</span>
              <input type="number" value={caHt} onChange={(e) => setCaHt(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums" />
            </label>
            <label className="block space-y-1">
              <span>Achats déductibles HT ($)</span>
              <input type="number" value={achatsHt} onChange={(e) => setAchatsHt(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums" />
            </label>
            <label className="block space-y-1">
              <span>Masse salariale brute ($)</span>
              <input type="number" value={salairesBrut} onChange={(e) => setSalairesBrut(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums" />
            </label>
            <label className="block space-y-1">
              <span>Autres charges d’exploitation ($)</span>
              <input type="number" value={autresCharges} onChange={(e) => setAutresCharges(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums" />
            </label>
          </div>
          <div className="space-y-2.5 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono tabular-nums">
            <div className="font-sans font-semibold text-sm pb-1 border-b border-[#D9E1EC] dark:border-[#243146]">
              Synthèse fiscale & sociale indicative (RDC)
            </div>
            <div className="flex justify-between"><span>TVA collectée (16 %)</span><span>{tvaCollectee.toFixed(0)} $</span></div>
            <div className="flex justify-between"><span>TVA récupérable (16 %)</span><span>{tvaDeductible.toFixed(0)} $</span></div>
            <div className="flex justify-between font-bold text-[#0F4C81] dark:text-[#38BDF8]"><span>TVA nette à reverser / crédit</span><span>{tvaNette.toFixed(0)} $</span></div>
            <div className="flex justify-between pt-2 border-t border-[#D9E1EC] dark:border-[#243146]"><span>Résultat avant impôt</span><span>{resultatAvantImpot.toFixed(0)} $</span></div>
            <div className="flex justify-between"><span>IBP indicatif (30 %)</span><span>{ibpEstime.toFixed(0)} $</span></div>
            <div className="flex justify-between"><span>CNSS part employeur (13 %)</span><span>{cnssEmployeur.toFixed(0)} $</span></div>
            <div className="flex justify-between"><span>ONEM employeur (0,2 %)</span><span>{onemEmployeur.toFixed(2)} $</span></div>
            <p className="font-sans text-[11px] text-amber-800 dark:text-amber-300 pt-2">
              Simulation pédagogique : vérifiez toujours les textes DGI/DGRAD/CNSS et lois de finances en vigueur avant déclaration réelle.
            </p>
          </div>
        </div>
      )}

      {sub === 'audit' && (
        <div className="space-y-2.5 text-xs">
          {[
            { id: 'bc', text: 'Bon de commande approuvé par une personne habilitée avant achat.' },
            { id: 'bl', text: 'Bon de livraison signé confirmant la réception physique conforme.' },
            { id: 'fact', text: 'Facture normalisée vérifiée (montant, quantité, NIF, TVA).' },
            { id: 'sep', text: 'Séparation stricte des tâches : celui qui commande ne paie pas.' },
            { id: 'tva', text: 'Concordance entre CA déclaré DGI, grand livre 701 et relevés bancaires 521.' },
          ].map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-2.5 p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(auditChecks[item.id])}
                onChange={() => setAuditChecks((p) => ({ ...p, [item.id]: !p[item.id] }))}
                className="mt-0.5"
              />
              <span>{item.text}</span>
            </label>
          ))}
          <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Contrôles validés : {Object.values(auditChecks).filter(Boolean).length} / 5
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 6. TERMINAL / TERMUX / HTML-CSS LIVE / SQL / TECHNIQUE & SMSI
// ============================================================================

const SAMPLE_CUSTOMERS = [
  { id: 1, nom: 'Kongo Distribution', ville: 'Kinshasa', secteur: 'Commerce', ca_usd: 18400 },
  { id: 2, nom: 'Lubum Mining Support', ville: 'Lubumbashi', secteur: 'Mines', ca_usd: 42000 },
  { id: 3, nom: 'Goma Solar Hub', ville: 'Goma', secteur: 'Energie', ca_usd: 12600 },
  { id: 4, nom: 'Matadi Transit Plus', ville: 'Matadi', secteur: 'Logistique', ca_usd: 29500 },
  { id: 5, nom: 'Limete Pharma', ville: 'Kinshasa', secteur: 'Sante', ca_usd: 15800 },
];

export const TerminalCodeSimulator: React.FC = () => {
  const [sub, setSub] = useState<'termux' | 'web' | 'sql' | 'tech'>('termux');
  const [cmdInput, setCmdInput] = useState('');
  const [cwd, setCwd] = useState('~/aehs');
  const [files, setFiles] = useState<string[]>(['README.md', 'analyse.py', 'ventes.csv', 'notes.txt']);
  const [logs, setLogs] = useState<string[]>([
    'AEHS Termux / Linux Sandbox — Tapez "help" pour voir les commandes disponibles.',
  ]);

  const [htmlCode, setHtmlCode] = useState(
    `<section style="font-family:sans-serif;padding:24px;max-width:420px;border:1px solid #d9e1ec;border-radius:10px;background:#ffffff;color:#0f172a;">\n  <h2 style="margin:0 0 8px;color:#0F4C81;">Service Conseil Kinshasa</h2>\n  <p style="margin:0 0 16px;font-size:14px;color:#475569;line-height:1.5;">Accompagnement comptable SYSCOHADA, bureautique A→Z et transformation digitale.</p>\n  <a href="#contact" style="display:inline-block;padding:10px 16px;background:#0F4C81;color:#ffffff;text-decoration:none;border-radius:6px;font-size:13px;font-weight:600;">Demander un audit</a>\n</section>`
  );

  const [sqlQuery, setSqlQuery] = useState('SELECT nom, ville, ca_usd FROM clients WHERE ville = "Kinshasa" ORDER BY ca_usd DESC');
  const [techChecks, setTechChecks] = useState<Record<string, boolean>>({});

  const runShell = (e: React.FormEvent) => {
    e.preventDefault();
    const raw = cmdInput.trim();
    if (!raw) return;
    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const arg = parts.slice(1).join(' ');
    let out = '';

    switch (cmd) {
      case 'help':
        out = 'Commandes : help, pwd, ls, cd <dir>, mkdir <dir>, touch <file>, cat <file>, echo <texte>, python, git status, pkg list, whoami, uname -a, root-check, clear';
        break;
      case 'pwd':
        out = cwd;
        break;
      case 'ls':
        out = files.join('   ');
        break;
      case 'cd':
        setCwd(arg ? (arg === '..' ? '~/aehs' : `~/aehs/${arg}`) : '~/aehs');
        out = `Répertoire courant changé.`;
        break;
      case 'mkdir':
        if (arg) {
          setFiles((p) => (p.includes(`${arg}/`) ? p : [...p, `${arg}/`]));
          out = `Dossier créé : ${arg}/`;
        } else out = 'Usage : mkdir <nom_dossier>';
        break;
      case 'touch':
        if (arg) {
          setFiles((p) => (p.includes(arg) ? p : [...p, arg]));
          out = `Fichier créé : ${arg}`;
        } else out = 'Usage : touch <nom_fichier>';
        break;
      case 'cat':
        out = arg === 'README.md' ? '# Projet AEHS — Apprendre en pratiquant' : arg ? `Contenu simulé de ${arg} (sandbox sécurisée).` : 'Usage : cat <fichier>';
        break;
      case 'echo':
        out = arg;
        break;
      case 'python':
        out = 'Python 3.12 (sandbox) → Exemple : print(sum([18400, 42000, 12600])) = 73000 USD';
        break;
      case 'git':
        out = 'Sur la branche main — dépôt propre (zéro clé API exposée).';
        break;
      case 'pkg':
        out = 'Paquets Termux recommandés : python, git, nodejs, sqlite, openssh.';
        break;
      case 'whoami':
        out = 'apprenant_aehs (utilisateur standard sans privilège root)';
        break;
      case 'uname':
        out = 'Linux aehs-sandbox 6.1 arm64 Android/Termux';
        break;
      case 'root-check':
        out = 'Alerte sécurité : privilège root désactivé volontairement. Principe du moindre privilège : utilisez un compte standard pour coder et tester.';
        break;
      case 'clear':
        setLogs([]);
        setCmdInput('');
        return;
      default:
        out = `Commande non reconnue : ${cmd}. Tapez "help".`;
    }
    setLogs((prev) => [...prev, `${cwd} $ ${raw}`, out]);
    setCmdInput('');
  };

  const sqlRows = useMemo(() => {
    const q = sqlQuery.trim().toLowerCase();
    let rows = [...SAMPLE_CUSTOMERS];
    const cityMatch = q.match(/ville\s*=\s*["']([^"']+)["']/i);
    if (cityMatch) {
      rows = rows.filter((r) => r.ville.toLowerCase() === cityMatch[1].toLowerCase());
    }
    const minMatch = q.match(/ca_usd\s*>\s*(\d+)/i);
    if (minMatch) {
      rows = rows.filter((r) => r.ca_usd > Number(minMatch[1]));
    }
    if (/order by ca_usd desc/i.test(q)) rows.sort((a, b) => b.ca_usd - a.ca_usd);
    else if (/order by ca_usd asc/i.test(q)) rows.sort((a, b) => a.ca_usd - b.ca_usd);
    return rows;
  }, [sqlQuery]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'termux', label: 'Terminal / Termux' },
          { id: 'web', label: 'HTML / CSS Live' },
          { id: 'sql', label: 'SQL & Python' },
          { id: 'tech', label: 'SMSI, SMT & Transfo' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'termux' && (
        <div className="rounded-lg bg-slate-950 text-slate-100 p-4 font-mono text-xs space-y-3">
          <div className="flex items-center gap-2 text-sky-400 pb-2 border-b border-slate-800">
            <Terminal className="w-4 h-4" />
            <span>Shell Linux / Termux (Bac à sable pédagogique)</span>
          </div>
          <div className="max-h-56 overflow-y-auto space-y-1.5 whitespace-pre-wrap">
            {logs.map((line, i) => (
              <div key={i} className={line.includes(' $ ') ? 'text-emerald-400' : 'text-slate-300'}>
                {line}
              </div>
            ))}
          </div>
          <form onSubmit={runShell} className="flex items-center gap-2 pt-2 border-t border-slate-800">
            <span className="text-emerald-400 shrink-0">{cwd} $</span>
            <input
              type="text"
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder="help, ls, mkdir projet, root-check, python..."
              className="flex-1 bg-transparent outline-none text-white"
            />
            <button type="submit" className="px-3 py-1 rounded bg-sky-500 text-slate-950 font-semibold cursor-pointer">
              Exécuter
            </button>
          </form>
        </div>
      )}

      {sub === 'web' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <textarea
            rows={10}
            value={htmlCode}
            onChange={(e) => setHtmlCode(e.target.value)}
            className="w-full p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-950 text-emerald-300 font-mono text-xs"
            aria-label="Code HTML et CSS"
          />
          <iframe
            title="Aperçu HTML CSS sécurisé"
            sandbox=""
            srcDoc={htmlCode}
            className="w-full min-h-[240px] rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white"
          />
        </div>
      )}

      {sub === 'sql' && (
        <div className="space-y-3 text-xs">
          <input
            type="text"
            value={sqlQuery}
            onChange={(e) => setSqlQuery(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono"
            aria-label="Requête SQL"
          />
          <div className="flex flex-wrap gap-1.5">
            {[
              'SELECT nom, ville, ca_usd FROM clients WHERE ville = "Kinshasa" ORDER BY ca_usd DESC',
              'SELECT * FROM clients WHERE ca_usd > 20000 ORDER BY ca_usd DESC',
              'SELECT * FROM clients ORDER BY ca_usd ASC',
            ].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setSqlQuery(preset)}
                className="px-2.5 py-1 rounded border border-[#D9E1EC] dark:border-[#243146] hover:bg-slate-100 dark:hover:bg-[#182235] cursor-pointer"
              >
                Exemple
              </button>
            ))}
          </div>
          <div className="overflow-x-auto border border-[#D9E1EC] dark:border-[#243146] rounded-lg">
            <table className="w-full text-left font-mono tabular-nums">
              <thead className="bg-slate-100 dark:bg-[#182235]">
                <tr>
                  <th className="py-2 px-3">id</th>
                  <th className="py-2 px-3">nom</th>
                  <th className="py-2 px-3">ville</th>
                  <th className="py-2 px-3">secteur</th>
                  <th className="py-2 px-3 text-right">ca_usd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
                {sqlRows.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 px-3">{r.id}</td>
                    <td className="py-2 px-3 font-sans">{r.nom}</td>
                    <td className="py-2 px-3 font-sans">{r.ville}</td>
                    <td className="py-2 px-3 font-sans">{r.secteur}</td>
                    <td className="py-2 px-3 text-right">{r.ca_usd.toLocaleString('fr-FR')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="text-slate-600 dark:text-slate-400 font-mono">
            {sqlRows.length} ligne(s) · CA cumulé : {sqlRows.reduce((s, r) => s + r.ca_usd, 0).toLocaleString('fr-FR')} USD
          </div>
        </div>
      )}

      {sub === 'tech' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {[
            { id: 'smsi_1', group: 'SMSI / ISO 27001', text: 'Activer le 2FA, le moindre privilège et des sauvegardes 3-2-1 chiffrées testées.' },
            { id: 'smsi_2', group: 'SMSI / ISO 27001', text: 'Maintenir un registre des actifs, risques et procédure de réponse aux incidents.' },
            { id: 'smt_1', group: 'Montage SMT / Microcontrôleur', text: 'Protection ESD (bracelet mis à la terre), contrôle du profil thermique de refusion.' },
            { id: 'smt_2', group: 'Montage SMT / Microcontrôleur', text: 'Inspection optique des ponts de soudure, polarité des composants et alimentation régulée.' },
            { id: 'trf_1', group: 'Maintenance Transformateur', text: 'Consignation complète hors tension (LOTO), vérification absence de tension et EPI.' },
            { id: 'trf_2', group: 'Maintenance Transformateur', text: 'Analyse d’huile diélectrique (DGA), résistance d’isolement, contrôle des traversées et refroidissement.' },
          ].map((item) => (
            <label
              key={item.id}
              className="flex items-start gap-2.5 p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] cursor-pointer"
            >
              <input
                type="checkbox"
                checked={Boolean(techChecks[item.id])}
                onChange={() => setTechChecks((p) => ({ ...p, [item.id]: !p[item.id] }))}
                className="mt-0.5"
              />
              <div>
                <div className="font-semibold text-[#0F4C81] dark:text-[#38BDF8]">{item.group}</div>
                <div className="text-slate-700 dark:text-slate-300">{item.text}</div>
              </div>
            </label>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 7. LABO IA, AGENTS & AUTO-MISE À JOUR CONTINUE AEHS
// ============================================================================

const AI_MODELS = [
  { id: 'gemini', name: 'Gemini', bestFor: 'Contexte très long, multimodal, recherche & intégration AI Studio.' },
  { id: 'chatgpt', name: 'ChatGPT', bestFor: 'Polyvalence, synthèse, structuration produit et rédaction quotidienne.' },
  { id: 'claude', name: 'Claude AI', bestFor: 'Code rigoureux, rédaction nuancée et analyse de longs contrats.' },
  { id: 'deepseek', name: 'DeepSeek', bestFor: 'Raisonnement logique structuré et optimisation coût API.' },
  { id: 'copilot', name: 'Copilot AI', bestFor: 'Assistance intégrée dans Word, Excel, PowerPoint, Outlook & Teams.' },
  { id: 'openrouter', name: 'OpenRouter', bestFor: 'Routage unifié et bascule automatique entre plusieurs fournisseurs IA.' },
];

export const AiLabSimulator: React.FC = () => {
  const [sub, setSub] = useState<'prompt' | 'agent' | 'aehs_sync'>('prompt');
  const [modelId, setModelId] = useState('gemini');
  const [promptDraft, setPromptDraft] = useState(
    'Rôle : Tu es auditeur financier senior.\nContexte : Une PME commerciale à Kinshasa a un BFR en hausse.\nTâche : Propose 3 actions concrètes sous 30 jours.\nContraintes : Anonymisé, chiffré, signale ce qui n’est pas vérifié.\nFormat : Tableau synthétique.'
  );
  const [agentName, setAgentName] = useState('Agent Veille Fiscale & Cours AEHS');
  const [agentTool, setAgentTool] = useState('Base interne vérifiée + API Évolution');
  const [humanGate, setHumanGate] = useState(true);

  // AEHS Real Evolution Sync
  const [evoVersions, setEvoVersions] = useState<Array<{ id: string; title: string; stageId?: string; status?: string }>>([]);
  const [evoTopic, setEvoTopic] = useState('');
  const [evoBusy, setEvoBusy] = useState(false);
  const [evoMsg, setEvoMsg] = useState('');

  useEffect(() => {
    if (sub !== 'aehs_sync') return;
    fetch('/api/evolution/overview', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.success && Array.isArray(d.courseVersions)) {
          setEvoVersions(d.courseVersions.slice(0, 8));
        }
      })
      .catch(() => {});
  }, [sub]);

  const promptChecks = useMemo(() => {
    const p = promptDraft.toLowerCase();
    return [
      { label: 'Rôle défini', ok: /rôle|role|tu es|agis en/.test(p) },
      { label: 'Contexte précis', ok: /contexte|pme|kinshasa|entreprise|classe|objet/.test(p) },
      { label: 'Tâche explicite', ok: /tâche|tache|propose|rédige|redige|analyse|calcule/.test(p) },
      { label: 'Garde-fou / vérification', ok: /vérif|verif|anonym|source|contrainte|limite/.test(p) },
      { label: 'Format de sortie', ok: /format|tableau|liste|json|points|plan/.test(p) },
    ];
  }, [promptDraft]);

  const submitEvoDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (evoTopic.trim().length < 4) return;
    setEvoBusy(true);
    setEvoMsg('');
    try {
      const resp = await fetch('/api/evolution/ai-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stageId: 'formation_continue',
          courseId: 'centre_formation_az',
          topic: evoTopic.trim(),
          cycle: 'continu',
        }),
      });
      const data = await resp.json();
      if (!resp.ok || !data.success) {
        setEvoMsg(data.error || 'Connexion requise ou garde-fou actif.');
      } else {
        setEvoVersions((prev) => [data.draft, ...prev.slice(0, 7)]);
        setEvoTopic('');
        setEvoMsg('Brouillon IA enregistré dans le moteur AEHS (en attente de validation éditoriale humaine).');
      }
    } catch {
      setEvoMsg('Impossible de joindre /api/evolution/ai-suggest pour le moment.');
    } finally {
      setEvoBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'prompt', label: 'Prompts & Modèles IA' },
          { id: 'agent', label: 'Constructeur Agent IA' },
          { id: 'aehs_sync', label: 'Auto-Mise à Jour AEHS' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'prompt' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 space-y-3">
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
            >
              {AI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.bestFor}
                </option>
              ))}
            </select>
            <textarea
              rows={6}
              value={promptDraft}
              onChange={(e) => setPromptDraft(e.target.value)}
              className="w-full p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] leading-relaxed"
            />
          </div>
          <div className="lg:col-span-5 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-2.5">
            <div className="font-semibold text-slate-900 dark:text-slate-100">
              Diagnostic de structure ({promptChecks.filter((c) => c.ok).length}/5)
            </div>
            {promptChecks.map((c) => (
              <div key={c.label} className="flex items-center justify-between gap-2">
                <span>{c.label}</span>
                <span className={c.ok ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-300'}>
                  {c.ok ? 'Présent' : 'À ajouter'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {sub === 'agent' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]">
            <label className="block space-y-1">
              <span>Nom de l’Agent IA</span>
              <input value={agentName} onChange={(e) => setAgentName(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-transparent" />
            </label>
            <label className="block space-y-1">
              <span>Source / Outil connecté</span>
              <input value={agentTool} onChange={(e) => setAgentTool(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-transparent" />
            </label>
            <label className="flex items-center gap-2 cursor-pointer pt-1">
              <input type="checkbox" checked={humanGate} onChange={(e) => setHumanGate(e.target.checked)} />
              <span>Activer la validation humaine obligatoire (Human-in-the-Loop)</span>
            </label>
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-2">
            <div className="font-semibold text-slate-900 dark:text-slate-100">Flux d’exécution gouverné</div>
            <div>1. Déclencheur → Nouvelle mise à jour ou tâche métier.</div>
            <div>2. Outil → {agentTool}.</div>
            <div>3. Contrôle → Anonymisation + vérification des sources.</div>
            <div className={humanGate ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-rose-600 dark:text-rose-400 font-semibold'}>
              4. Décision → {humanGate ? 'Validation humaine active (recommandé).' : 'Attention : exécution autonome non recommandée sur des sujets sensibles.'}
            </div>
          </div>
        </div>
      )}

      {sub === 'aehs_sync' && (
        <div className="space-y-3 text-xs">
          <p className="text-slate-600 dark:text-slate-400">
            Ce module relie le Centre de Formation A→Z au moteur d’évolution continue AEHS : proposez une mise à jour dès qu’une nouveauté apparaît dans l’application, un logiciel (Excel, Sage, IA) ou une norme RDC/OHADA.
          </p>
          <form onSubmit={submitEvoDraft} className="flex flex-wrap gap-2">
            <input
              type="text"
              value={evoTopic}
              onChange={(e) => setEvoTopic(e.target.value)}
              placeholder="Ex : Nouvelles fonctions Excel 365 / Réforme fiscale RDC / Mise à jour module AEHS..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]"
            />
            <button
              type="submit"
              disabled={evoBusy}
              className="px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${evoBusy ? 'animate-spin' : ''}`} />
              <span>Générer brouillon IA</span>
            </button>
          </form>
          {evoMsg && <div className="text-emerald-700 dark:text-emerald-300 font-medium">{evoMsg}</div>}
          <div className="space-y-1.5">
            {evoVersions.length === 0 ? (
              <div className="text-slate-500">Aucun brouillon chargé (vérifiez la connexion serveur si besoin).</div>
            ) : (
              evoVersions.map((v) => (
                <div key={v.id} className="p-2.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{v.title}</span>
                  <span className="font-mono text-slate-500 shrink-0">{v.status || 'draft'}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 8. STUDIO CRÉATIF (CANVA / EXPRESS), MARKETING, ADS & ALIBABA E-COMMERCE
// ============================================================================

export const CreativeMarketingSimulator: React.FC = () => {
  const [sub, setSub] = useState<'design' | 'funnel' | 'import'>('design');
  const [brand, setBrand] = useState('Horizon Conseil RDC');
  const [tagline, setTagline] = useState('Comptabilité · Digital · Formation');
  const [contact, setContact] = useState('+243 000 000 000 · Kinshasa');
  const [accent, setAccent] = useState('#0F4C81');

  const [adBudget, setAdBudget] = useState(500);
  const [cpc, setCpc] = useState(0.25);
  const [convRatePct, setConvRatePct] = useState(4);
  const [avgOrder, setAvgOrder] = useState(45);

  const [unitFob, setUnitFob] = useState(8);
  const [qty, setQty] = useState(100);
  const [freight, setFreight] = useState(350);
  const [dutyPct, setDutyPct] = useState(15);
  const [sellPrice, setSellPrice] = useState(25);

  const clicks = Math.round(adBudget / Math.max(0.05, cpc));
  const sales = Math.round(clicks * (convRatePct / 100));
  const revenue = sales * avgOrder;
  const roas = adBudget > 0 ? revenue / adBudget : 0;

  const landedUnit = ((unitFob * qty + freight) * (1 + dutyPct / 100)) / Math.max(1, qty);
  const netMarginUnit = sellPrice - landedUnit;

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="290" viewBox="0 0 520 290"><rect width="520" height="290" rx="14" fill="#ffffff" stroke="#d9e1ec" stroke-width="2"/><rect width="16" height="290" fill="${accent}"/><text x="48" y="96" font-family="Arial,sans-serif" font-size="28" font-weight="700" fill="#0f172a">${brand.replace(/[<>&]/g, '')}</text><text x="48" y="134" font-family="Arial,sans-serif" font-size="16" fill="${accent}">${tagline.replace(/[<>&]/g, '')}</text><line x1="48" y1="185" x2="470" y2="185" stroke="#e2e8f0" stroke-width="1"/><text x="48" y="224" font-family="Arial,sans-serif" font-size="14" fill="#475569">${contact.replace(/[<>&]/g, '')}</text><text x="48" y="250" font-family="Arial,sans-serif" font-size="11" fill="#94a3b8">Créé dans AEHS Studio Créatif</text></svg>`;

  const downloadSvg = () => {
    const blob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${brand.toLowerCase().replace(/[^a-z0-9]+/gi, '_') || 'carte_visite'}.svg`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'design', label: 'Carte de visite & Affiche' },
          { id: 'funnel', label: 'Campagne Ads & ROAS' },
          { id: 'import', label: 'Alibaba & Coût rendu' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'design' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-5 space-y-2.5">
            <label className="block space-y-1"><span>Nom de marque / Profil</span><input value={brand} onChange={(e) => setBrand(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]" /></label>
            <label className="block space-y-1"><span>Spécialité / Slogan</span><input value={tagline} onChange={(e) => setTagline(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]" /></label>
            <label className="block space-y-1"><span>Téléphone / WhatsApp / Ville</span><input value={contact} onChange={(e) => setContact(e.target.value)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927]" /></label>
            <div className="flex items-center gap-2 pt-1">
              <span>Couleur :</span>
              {['#0F4C81', '#047857', '#B45309', '#1E293B'].map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Choisir la couleur ${c}`}
                  onClick={() => setAccent(c)}
                  className={`w-7 h-7 rounded-md cursor-pointer ${accent === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white' : ''}`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={downloadSvg}
              className="mt-2 px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Télécharger le visuel SVG</span>
            </button>
          </div>
          <div className="lg:col-span-7 flex items-center justify-center p-4 rounded-lg bg-slate-100 dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146]">
            <div className="w-full max-w-[520px] rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden flex">
              <div className="w-4 shrink-0" style={{ backgroundColor: accent }} />
              <div className="p-6 sm:p-8 space-y-5 w-full text-slate-900">
                <div className="space-y-1">
                  <div className="text-xl sm:text-2xl font-bold">{brand}</div>
                  <div className="text-sm font-medium" style={{ color: accent }}>{tagline}</div>
                </div>
                <div className="pt-4 border-t border-slate-200 text-xs text-slate-600">{contact}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {sub === 'funnel' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1"><span>Budget Ads ($)</span><input type="number" value={adBudget} onChange={(e) => setAdBudget(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Coût / clic CPC ($)</span><input type="number" step="0.05" value={cpc} onChange={(e) => setCpc(Number(e.target.value) || 0.05)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Taux conversion (%)</span><input type="number" step="0.5" value={convRatePct} onChange={(e) => setConvRatePct(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Panier moyen ($)</span><input type="number" value={avgOrder} onChange={(e) => setAvgOrder(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] font-mono tabular-nums space-y-2">
            <div className="flex justify-between"><span>Clics estimés</span><span>{clicks.toLocaleString('fr-FR')}</span></div>
            <div className="flex justify-between"><span>Ventes estimées</span><span>{sales}</span></div>
            <div className="flex justify-between"><span>Chiffre d’affaires</span><span>{revenue.toLocaleString('fr-FR')} $</span></div>
            <div className="flex justify-between font-bold text-[#0F4C81] dark:text-[#38BDF8] pt-2 border-t border-[#D9E1EC] dark:border-[#243146]"><span>ROAS</span><span>{roas.toFixed(2)}×</span></div>
          </div>
        </div>
      )}

      {sub === 'import' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <label className="space-y-1"><span>Prix FOB / u ($)</span><input type="number" value={unitFob} onChange={(e) => setUnitFob(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Quantité (MOQ)</span><input type="number" value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value) || 1))} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Fret + assurance ($)</span><input type="number" value={freight} onChange={(e) => setFreight(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1"><span>Douane + taxes (%)</span><input type="number" value={dutyPct} onChange={(e) => setDutyPct(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="space-y-1 col-span-2"><span>Prix de revente cible / u ($)</span><input type="number" value={sellPrice} onChange={(e) => setSellPrice(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] font-mono tabular-nums space-y-2">
            <div className="flex justify-between"><span>Coût rendu unitaire</span><span>{landedUnit.toFixed(2)} $</span></div>
            <div className="flex justify-between font-bold text-emerald-700 dark:text-emerald-400"><span>Marge brute / unité</span><span>{netMarginUnit.toFixed(2)} $</span></div>
            <div className="flex justify-between pt-2 border-t border-[#D9E1EC] dark:border-[#243146]"><span>Profit potentiel sur lot</span><span>{(netMarginUnit * qty).toFixed(0)} $</span></div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 9. SALLE DE MARCHÉS, TRADING, FOREX & CRYPTO WALLET (PAPIER)
// ============================================================================

export const MarketsCryptoSimulator: React.FC = () => {
  const [sub, setSub] = useState<'paper' | 'wallet' | 'credit'>('paper');
  const [capital, setCapital] = useState(10000);
  const [riskPct, setRiskPct] = useState(1);
  const [price, setPrice] = useState(1.085);
  const [position, setPosition] = useState<{ entry: number; units: number } | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [walletChecks, setWalletChecks] = useState<Record<string, boolean>>({});
  const [cfDispo, setCfDispo] = useState(18000);
  const [serviceDette, setServiceDette] = useState(12500);

  const maxRiskUsd = (capital * riskPct) / 100;
  const dscr = serviceDette > 0 ? cfDispo / serviceDette : 0;

  const stepMarket = () => {
    const delta = ((Math.sin(Date.now() / 700) + (Math.random() - 0.5)) * 0.004);
    const next = Math.max(0.95, Number((price + delta).toFixed(4)));
    setPrice(next);
  };

  const openBuy = () => {
    if (position) return;
    setPosition({ entry: price, units: 10000 });
    setHistory((h) => [`Achat EUR/USD @ ${price.toFixed(4)}`, ...h.slice(0, 5)]);
  };

  const closePos = () => {
    if (!position) return;
    const pnl = Math.round((price - position.entry) * position.units * 100) / 100;
    setCapital((c) => Math.round((c + pnl) * 100) / 100);
    setHistory((h) => [`Clôture @ ${price.toFixed(4)} | PnL : ${pnl >= 0 ? '+' : ''}${pnl} $`, ...h.slice(0, 5)]);
    setPosition(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'paper', label: 'Trading Papier & Risque' },
          { id: 'wallet', label: 'Sécurité Binance / Trust Wallet' },
          { id: 'credit', label: 'Banque & Ratio DSCR' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'paper' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 text-xs">
          <div className="lg:col-span-7 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-semibold">EUR / USD (Simulation pédagogique)</div>
              <div className="font-mono text-xl font-bold tabular-nums text-[#0F4C81] dark:text-[#38BDF8]">
                {price.toFixed(4)}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={stepMarket} className="px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] flex items-center gap-1.5 cursor-pointer">
                <Play className="w-3.5 h-3.5" />
                <span>Avancer marché</span>
              </button>
              <button type="button" disabled={Boolean(position)} onClick={openBuy} className="px-3 py-2 rounded-lg bg-emerald-700 text-white font-semibold disabled:opacity-40 cursor-pointer">
                Acheter (Long)
              </button>
              <button type="button" disabled={!position} onClick={closePos} className="px-3 py-2 rounded-lg bg-slate-800 text-white font-semibold disabled:opacity-40 cursor-pointer">
                Clôturer position
              </button>
            </div>
            <div className="font-mono text-slate-600 dark:text-slate-400">
              Capital virtuel : <strong>{capital.toLocaleString('fr-FR')} $</strong> · Perte max autorisée ({riskPct}%) : <strong>{maxRiskUsd.toFixed(0)} $</strong>
            </div>
            <label className="block space-y-1">
              <span>Règle de risque par trade : {riskPct} %</span>
              <input type="range" min={0.5} max={5} step={0.5} value={riskPct} onChange={(e) => setRiskPct(Number(e.target.value))} className="w-full" />
            </label>
          </div>
          <div className="lg:col-span-5 p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-2">
            <div className="font-semibold">Journal des opérations</div>
            {history.length === 0 ? (
              <div className="text-slate-500">Aucun ordre passé pour le moment.</div>
            ) : (
              history.map((h, i) => <div key={i} className="font-mono text-[11px]">{h}</div>)
            )}
          </div>
        </div>
      )}

      {sub === 'wallet' && (
        <div className="space-y-2.5 text-xs">
          {[
            { id: 'w1', text: 'Ne jamais photographier ni partager une phrase secrète Trust Wallet (12/24 mots) sur internet.' },
            { id: 'w2', text: 'Activer le 2FA (application Authenticator) et le code anti-phishing sur Binance.' },
            { id: 'w3', text: 'Vérifier que le réseau (TRC20, BEP20, ERC20) est identique à l’envoi et à la réception.' },
            { id: 'w4', text: 'Effectuer systématiquement un transfert test de petit montant avant un gros envoi.' },
            { id: 'w5', text: 'Refuser toute promesse de rendement garanti quotidien (risque élevé de fraude / Ponzi).' },
          ].map((item) => (
            <label key={item.id} className="flex items-start gap-2.5 p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] cursor-pointer">
              <input type="checkbox" checked={Boolean(walletChecks[item.id])} onChange={() => setWalletChecks((p) => ({ ...p, [item.id]: !p[item.id] }))} className="mt-0.5" />
              <span>{item.text}</span>
            </label>
          ))}
        </div>
      )}

      {sub === 'credit' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-3">
            <label className="block space-y-1"><span>Cash-flow disponible annuel ($)</span><input type="number" value={cfDispo} onChange={(e) => setCfDispo(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
            <label className="block space-y-1"><span>Service de la dette annuel (capital + intérêts $)</span><input type="number" value={serviceDette} onChange={(e) => setServiceDette(Number(e.target.value) || 0)} className="w-full px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] font-mono" /></label>
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50/70 dark:bg-[#182235] space-y-2">
            <div className="text-slate-500">Debt Service Coverage Ratio (DSCR)</div>
            <div className="text-2xl font-mono font-bold tabular-nums">{dscr.toFixed(2)}×</div>
            <div className={dscr >= 1.25 ? 'text-emerald-700 dark:text-emerald-400 font-semibold' : 'text-amber-700 dark:text-amber-300 font-semibold'}>
              {dscr >= 1.25 ? 'Capacité de remboursement confortable (≥ 1,25×).' : 'Marge serrée — revoir montant, durée ou hypothèses.'}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 10. SIMULATEUR D'ENTRETIEN, ÉLOQUENCE SANS NOTES & LEADERSHIP VUCA
// ============================================================================

const INTERVIEW_QS = [
  {
    q: 'Pourquoi vous et non quelqu’un d’autre ?',
    hint: 'Alignez 3 preuves concrètes (compétence technique + résultat chiffré + posture) avec le besoin exact du poste.',
    model: 'Je combine trois atouts immédiatement utiles à votre équipe : la rigueur SYSCOHADA/Excel, une capacité démontrée à automatiser le suivi et un sens constant des délais.',
  },
  {
    q: 'Quels ont été vos impacts ?',
    hint: 'Parlez en Avant → Action → Résultat chiffré.',
    model: 'Dans ma dernière mission, j’ai restructuré le suivi des factures et réduit les retards de paiement de 35 % en trois mois.',
  },
  {
    q: 'Quel était votre salaire ?',
    hint: 'Restez professionnel, véridique et recentré sur la valeur globale du poste visé.',
    model: 'Mon package global se situait dans une fourchette de X à Y. Pour ce poste à responsabilités élargies, je vise un alignement cohérent avec le marché.',
  },
  {
    q: 'Pourquoi avoir quitté l’autre entreprise ?',
    hint: 'Ne dénigrez jamais votre ancien employeur ; parlez d’évolution, d’apprentissage et de projet.',
    model: 'J’ai beaucoup appris dans mon expérience précédente et je souhaite désormais relever des défis à plus fort impact stratégique.',
  },
  {
    q: 'Quels outils maîtrisez-vous ?',
    hint: 'Soyez honnête sur votre vrai niveau et illustrez par un usage concret.',
    model: 'Je maîtrise Word, Excel (SI, SOMME.SI, RECHERCHEX, TCD), PowerPoint, Sage Comptabilité et l’usage responsable des assistants IA.',
  },
  {
    q: 'Quels sont vos pires défauts ?',
    hint: 'Citez un vrai point d’amélioration accompagné d’une méthode corrective active.',
    model: 'J’ai tendance à vouloir tout vérifier moi-même. Pour progresser, j’utilise désormais des checklists claires afin de déléguer avec sérénité.',
  },
  {
    q: 'Est-ce que vous avez d’autres entretiens en cours ?',
    hint: 'Soyez transparent, posé et réaffirmez votre intérêt sincère.',
    model: 'Oui, je poursuis quelques échanges ciblés dans le même domaine, mais votre organisation reste ma priorité pour la qualité du projet.',
  },
];

export const InterviewLeadershipSimulator: React.FC = () => {
  const [sub, setSub] = useState<'interview' | 'speech'>('interview');
  const [qIdx, setQIdx] = useState(0);
  const [answer, setAnswer] = useState('');
  const [showModel, setShowModel] = useState(false);

  const [timerSec, setTimerSec] = useState(60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    if (!running) return;
    if (timerSec <= 0) {
      setRunning(false);
      return;
    }
    const id = window.setTimeout(() => setTimerSec((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [running, timerSec]);

  const current = INTERVIEW_QS[qIdx];
  const wordCount = answer.trim() ? answer.trim().split(/\s+/).length : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1 p-1 rounded-lg bg-slate-100 dark:bg-[#182235] w-fit">
        {([
          { id: 'interview', label: 'Entretien (7 questions)' },
          { id: 'speech', label: 'Orateur sans notes' },
        ] as const).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap cursor-pointer ${
              sub === t.id
                ? 'bg-white dark:bg-[#111927] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {sub === 'interview' && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-1.5">
            {INTERVIEW_QS.map((item, idx) => (
              <button
                key={item.q}
                type="button"
                onClick={() => {
                  setQIdx(idx);
                  setShowModel(false);
                }}
                className={`px-2.5 py-1.5 rounded-md border cursor-pointer ${
                  qIdx === idx
                    ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-transparent font-semibold'
                    : 'border-[#D9E1EC] dark:border-[#243146] text-slate-600 dark:text-slate-300'
                }`}
              >
                Q{idx + 1}
              </button>
            ))}
          </div>
          <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] space-y-2.5">
            <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{current.q}</div>
            <div className="text-slate-500 dark:text-slate-400">Conseil : {current.hint}</div>
            <textarea
              rows={4}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Rédigez votre réponse comme en face du jury..."
              className="w-full p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-slate-50 dark:bg-[#182235]"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-slate-500">{wordCount} mots (cible idéale : 35–80 mots)</span>
              <button
                type="button"
                onClick={() => setShowModel((v) => !v)}
                className="px-3.5 py-1.5 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{showModel ? 'Masquer l’exemple' : 'Comparer au modèle expert'}</span>
              </button>
            </div>
            {showModel && (
              <div className="p-3 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{current.model}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {sub === 'speech' && (
        <div className="p-5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] text-center space-y-4">
          <div className="text-xs text-slate-500">Exercice : présentez 1 idée forte + 2 exemples + 1 appel à l’action sans lire vos notes.</div>
          <div className="text-4xl font-mono font-bold tabular-nums text-[#0F4C81] dark:text-[#38BDF8]">
            {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className="px-4 py-2 rounded-lg bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] font-semibold cursor-pointer"
            >
              {running ? 'Pause' : 'Démarrer'}
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setTimerSec(60);
              }}
              className="px-4 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] flex items-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>60 s</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setTimerSec(120);
              }}
              className="px-4 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] cursor-pointer"
            >
              120 s
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
