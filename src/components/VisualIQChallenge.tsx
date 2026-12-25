import React from 'react';
import { ProtectedTextCanvas } from './ProtectedTextCanvas';

export interface MatrixCellSpec {
  shape: 'circle' | 'triangle' | 'square' | 'diamond';
  count: number;
  rotation: number;
  filled: boolean;
}

export interface VisualMatrixQuestion {
  kind: 'visual_matrix';
  title: string;
  cells: MatrixCellSpec[]; // 8 cells (0..7); cell 8 is target
  options: MatrixCellSpec[]; // 4 SVG choices
  correctIndex: number;
  explanation: string;
}

export interface TrappedAuditQuestion {
  kind: 'trapped_audit';
  title: string;
  documentTitle: string;
  rows: { label: string; colA: string; colB: string }[];
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function generateVisualMatrixChallenge(seedOffset = 0): VisualMatrixQuestion {
  const shapes: MatrixCellSpec['shape'][] = ['triangle', 'square', 'diamond', 'circle'];
  const offset = Math.floor(Math.random() * 4) + seedOffset;

  // Rule: Each row cycles 3 distinct shapes; column cycles count (1,2,3); diagonal alternates fill; rotation steps +90 deg
  const rowShapes = [
    shapes[offset % 4],
    shapes[(offset + 1) % 4],
    shapes[(offset + 2) % 4],
  ];
  const baseRot = (Math.floor(Math.random() * 4) * 90) % 360;

  const makeSpec = (r: number, c: number): MatrixCellSpec => ({
    shape: rowShapes[(r + c) % 3],
    count: ((c + r) % 3) + 1,
    rotation: (baseRot + c * 90) % 360,
    filled: (r + c) % 2 === 0,
  });

  const cells: MatrixCellSpec[] = [];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      if (r === 2 && c === 2) continue;
      cells.push(makeSpec(r, c));
    }
  }

  const target = makeSpec(2, 2);

  const distractors: MatrixCellSpec[] = [
    { ...target, count: target.count === 3 ? 1 : target.count + 1 },
    { ...target, filled: !target.filled },
    { ...target, shape: rowShapes[(rowShapes.indexOf(target.shape) + 1) % 3] },
  ];

  const pool = [
    { spec: target, ok: true },
    ...distractors.map((d) => ({ spec: d, ok: false })),
  ];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }

  return {
    kind: 'visual_matrix',
    title: 'Matrice Logique Visuelle QI (Observez les lignes, colonnes et rotations)',
    cells,
    options: pool.map((p) => p.spec),
    correctIndex: pool.findIndex((p) => p.ok),
    explanation: `La case manquante suit le cycle des formes par diagonale, la progression du nombre d’éléments (${target.count}), la rotation (+90°) et l’alternance plein/contour.`,
  };
}

export function generateTrappedAuditChallenge(
  isYoung: boolean,
  variantSeed = 0
): TrappedAuditQuestion {
  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  const shuffleOpts = (opts: string[], correctIdx: number) => {
    const tagged = opts.map((text, idx) => ({ text, ok: idx === correctIdx }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return {
      options: tagged.map((t) => t.text),
      correctIndex: tagged.findIndex((t) => t.ok),
    };
  };

  if (isYoung) {
    const pick = Math.abs(variantSeed + rand(0, 2)) % 3;
    if (pick === 0) {
      const qty = rand(3, 6);
      const unit = rand(2, 5) * 100;
      const realTotal = qty * unit;
      const err = rand(2, 5) * 100;
      const wrongTotal = realTotal + err;
      const shuffled = shuffleOpts(
        [
          `Le prix des ${qty} cahiers doit être ${realTotal} CDF et non ${wrongTotal} CDF`,
          'Le stylo bleu coûte 2 000 CDF',
          'Il n’y a aucune erreur sur le ticket',
          'On doit additionner 100 CDF de taxe cachée',
        ],
        0
      );
      return {
        kind: 'trapped_audit',
        title: 'Vérification de Reçu Piégé — Papeterie',
        documentTitle: 'Ticket de Caisse — Papeterie du Quartier',
        rows: [
          { label: `${qty} Cahiers`, colA: `${unit} CDF / pièce`, colB: `${wrongTotal} CDF` },
          { label: '1 Stylo bleu', colA: '200 CDF / pièce', colB: '200 CDF' },
          { label: 'Total demandé', colA: 'Vérifiez', colB: `${wrongTotal + 200} CDF` },
        ],
        question: 'Quelle erreur cachée se trouve sur ce reçu ?',
        ...shuffled,
        explanation: `${qty} × ${unit} = ${realTotal} CDF. Le caissier a compté ${err} CDF en trop.`,
      };
    }

    if (pick === 1) {
      const qty = rand(2, 5);
      const unit = rand(3, 6) * 100;
      const realFruits = qty * unit;
      const wrongGrand = realFruits + 500 + 400;
      const shuffled = shuffleOpts(
        [
          `Le total affiché (${wrongGrand} CDF) ajoute 400 CDF en trop : il faut payer ${realFruits + 500} CDF`,
          'Le prix du pain est trop petit',
          'Le reçu est parfaitement juste',
          `Il faut soustraire ${unit} CDF pour chaque fruit`,
        ],
        0
      );
      return {
        kind: 'trapped_audit',
        title: 'Contrôle d’Addition — Marché Local',
        documentTitle: 'Bon d’Achat — Épicerie du Matin',
        rows: [
          { label: `${qty} Mangues`, colA: `${unit} CDF / pièce`, colB: `${realFruits} CDF` },
          { label: '1 Pain frais', colA: '500 CDF / pièce', colB: '500 CDF' },
          { label: 'Total affiché', colA: 'Vérifiez la somme', colB: `${wrongGrand} CDF` },
        ],
        question: 'Quelle anomalie repères-tu dans l’addition finale ?',
        ...shuffled,
        explanation: `${realFruits} + 500 = ${realFruits + 500} CDF, et non ${wrongGrand} CDF (400 CDF facturés en trop).`,
      };
    }

    const paid = 2000;
    const cost = rand(7, 13) * 100;
    const realChange = paid - cost;
    const givenChange = realChange - 200;
    const shuffled = shuffleOpts(
      [
        `Il manque 200 CDF sur la monnaie : il faut rendre ${realChange} CDF`,
        'Le billet donné vaut 1 000 CDF',
        'La monnaie rendue est exacte',
        `Il fallait rendre ${paid} CDF en tout`,
      ],
      0
    );
    return {
      kind: 'trapped_audit',
      title: 'Vérification de Monnaie Rendue',
      documentTitle: 'Ticket de Goûter — Cantine Scolaire',
      rows: [
        { label: 'Billet donné', colA: 'Paiement', colB: `${paid} CDF` },
        { label: 'Prix du goûter', colA: 'Facture', colB: `${cost} CDF` },
        { label: 'Monnaie rendue', colA: 'Vérifiez', colB: `${givenChange} CDF` },
      ],
      question: 'Que dois-tu signaler poliment au vendeur ?',
      ...shuffled,
      explanation: `${paid} − ${cost} = ${realChange} CDF. En rendant ${givenChange} CDF, il manque 200 CDF.`,
    };
  }

  const pick = Math.abs(variantSeed + rand(0, 2)) % 3;
  if (pick === 0) {
    const immo = rand(10, 20) * 1000000;
    const stocks = rand(4, 9) * 1000000;
    const caisse = rand(2, 5) * 1000000;
    const actifTotal = immo + stocks + caisse;
    const capital = immo + 2000000;
    const gap = rand(1, 3) * 1000000;
    const dettes = actifTotal - capital + gap;
    const passifAffiche = capital + dettes;
    const shuffled = shuffleOpts(
      [
        `Déséquilibre patrimonial : le Passif dépasse l’Actif de ${gap.toLocaleString()} CDF (erreur d’enregistrement)`,
        'Le bilan est parfaitement équilibré et certifiable sans réserve',
        'La TVA 16% doit être soustraite des immobilisations',
        'Les stocks doivent figurer au Passif circulant',
      ],
      0
    );
    return {
      kind: 'trapped_audit',
      title: 'Audit Comptable Piégé — Équilibre du Bilan',
      documentTitle: 'Extrait de Bilan OHADA — Contrôle Audit Interne',
      rows: [
        { label: 'Actif Immobilisé + Stocks + Caisse', colA: 'Total Actif', colB: `${actifTotal.toLocaleString()} CDF` },
        { label: 'Capitaux Propres déclarés', colA: 'Passif stable', colB: `${capital.toLocaleString()} CDF` },
        { label: 'Dettes Fournisseurs & Fiscales', colA: 'Passif circulant', colB: `${dettes.toLocaleString()} CDF` },
        { label: 'Total Passif affiché', colA: 'Vérification', colB: `${passifAffiche.toLocaleString()} CDF` },
      ],
      question: 'Quel constat d’audit impose le rejet immédiat de ce bilan ?',
      ...shuffled,
      explanation: `Règle d’or du bilan : Actif Total (${actifTotal.toLocaleString()}) doit être exactement égal au Passif Total. Ici un écart de ${gap.toLocaleString()} CDF révèle une anomalie ou fraude.`,
    };
  }

  if (pick === 1) {
    const ht = rand(5, 15) * 1000000;
    const realTva = Math.round(ht * 0.16);
    const wrongTva = Math.round(ht * 0.2);
    const shuffled = shuffleOpts(
      [
        `TVA erronée : au taux légal de 16%, elle vaut ${realTva.toLocaleString()} CDF et non ${wrongTva.toLocaleString()} CDF`,
        'La facture est régulière car la TVA est toujours de 20% en RDC',
        'La TVA doit être calculée sur le montant TTC',
        'Il faut annuler le montant HT de la facture',
      ],
      0
    );
    return {
      kind: 'trapped_audit',
      title: 'Audit Fiscal Piégé — Contrôle TVA',
      documentTitle: 'Facture Fournisseur — Contrôle DGI / TVA 16%',
      rows: [
        { label: 'Prestation Hors Taxe (HT)', colA: 'Base imposable', colB: `${ht.toLocaleString()} CDF` },
        { label: 'TVA facturée (affichée)', colA: 'Taux appliqué ?', colB: `${wrongTva.toLocaleString()} CDF` },
        { label: 'Total TTC réclamé', colA: 'Vérifiez', colB: `${(ht + wrongTva).toLocaleString()} CDF` },
      ],
      question: 'Quelle anomalie fiscale devez-vous corriger avant paiement ?',
      ...shuffled,
      explanation: `La TVA standard RDC est de 16% : ${ht.toLocaleString()} × 16% = ${realTva.toLocaleString()} CDF. Le fournisseur a facturé 20% (${wrongTva.toLocaleString()} CDF).`,
    };
  }

  const ca = rand(40, 80) * 1000000;
  const charges = rand(25, 38) * 1000000;
  const amortOublie = rand(2, 5) * 1000000;
  const resultatGonfle = ca - charges;
  const resultatReel = resultatGonfle - amortOublie;
  const shuffled = shuffleOpts(
    [
      `Omission de ${amortOublie.toLocaleString()} CDF d’amortissements : le résultat réel est ${resultatReel.toLocaleString()} CDF`,
      'Les amortissements augmentent le bénéfice net comptable',
      'Le résultat affiché est sous-évalué par prudence',
      'Il faut supprimer les charges d’exploitation pour équilibrer',
    ],
    0
  );
  return {
    kind: 'trapped_audit',
    title: 'Audit de Résultat Piégé — Dotations Omises',
    documentTitle: 'Compte de Résultat Provisoire — Clôture Annuelle',
    rows: [
      { label: 'Chiffre d’affaires', colA: 'Produits', colB: `${ca.toLocaleString()} CDF` },
      { label: 'Charges décaissées', colA: 'Hors dotations', colB: `${charges.toLocaleString()} CDF` },
      { label: 'Amortissements annuels (note annexe)', colA: 'Non comptabilisés', colB: `${amortOublie.toLocaleString()} CDF` },
      { label: 'Résultat net affiché', colA: 'Provisoire', colB: `${resultatGonfle.toLocaleString()} CDF` },
    ],
    question: 'Pourquoi ce résultat net ne peut-il pas être distribué tel quel en dividendes ?',
    ...shuffled,
    explanation: `Omettre les dotations aux amortissements gonfle artificiellement le bénéfice : ${resultatGonfle.toLocaleString()} − ${amortOublie.toLocaleString()} = ${resultatReel.toLocaleString()} CDF.`,
  };
}

const MatrixCellSvg: React.FC<{ spec: MatrixCellSpec }> = ({ spec }) => {
  const positions =
    spec.count === 1
      ? [[32, 32]]
      : spec.count === 2
      ? [
          [20, 32],
          [44, 32],
        ]
      : [
          [32, 18],
          [20, 44],
          [44, 44],
        ];

  return (
    <svg viewBox="0 0 64 64" className="w-14 h-14 mx-auto text-slate-900 dark:text-slate-100">
      {positions.map(([cx, cy], idx) => {
        const fill = spec.filled ? '#0F4C81' : 'none';
        const transform = `rotate(${spec.rotation} ${cx} ${cy})`;
        if (spec.shape === 'circle') {
          return (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={7.5}
              fill={fill}
              stroke="currentColor"
              strokeWidth={2.2}
            />
          );
        }
        if (spec.shape === 'square') {
          return (
            <rect
              key={idx}
              x={cx - 7}
              y={cy - 7}
              width={14}
              height={14}
              fill={fill}
              stroke="currentColor"
              strokeWidth={2.2}
              transform={transform}
            />
          );
        }
        if (spec.shape === 'diamond') {
          return (
            <polygon
              key={idx}
              points={`${cx},${cy - 8.5} ${cx + 8.5},${cy} ${cx},${cy + 8.5} ${cx - 8.5},${cy}`}
              fill={fill}
              stroke="currentColor"
              strokeWidth={2.2}
              transform={transform}
            />
          );
        }
        return (
          <polygon
            key={idx}
            points={`${cx},${cy - 8.5} ${cx + 8},${cy + 7} ${cx - 8},${cy + 7}`}
            fill={fill}
            stroke="currentColor"
            strokeWidth={2.2}
            transform={transform}
          />
        );
      })}
    </svg>
  );
};

export const VisualMatrixRenderer: React.FC<{
  challenge: VisualMatrixQuestion;
  selectedOption: number | undefined;
  onSelect: (idx: number) => void;
}> = ({ challenge, selectedOption, onSelect }) => {
  return (
    <div className="space-y-4 select-none">
      <ProtectedTextCanvas text={challenge.title} fontSize={14} />

      <div className="grid grid-cols-3 gap-2 max-w-[260px] mx-auto bg-white dark:bg-[#111927] p-3 rounded-xl border border-[#D9E1EC] dark:border-[#243146]">
        {challenge.cells.map((cell, idx) => (
          <div
            key={idx}
            className="aspect-square bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] rounded-xl flex items-center justify-center"
          >
            <MatrixCellSvg spec={cell} />
          </div>
        ))}
        <div className="aspect-square bg-[#EBF3FA] dark:bg-[#162B44] border-2 border-dashed border-[#0F4C81] dark:border-[#38BDF8] rounded-xl flex items-center justify-center text-lg font-mono font-bold text-[#0F4C81] dark:text-[#38BDF8]">
          ?
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {challenge.options.map((opt, idx) => {
          const isSelected = selectedOption === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 cursor-pointer ${
                isSelected
                  ? 'bg-[#EBF3FA] dark:bg-[#162B44] border-[#0F4C81] dark:border-[#38BDF8] ring-2 ring-[#0F4C81] dark:ring-[#38BDF8]'
                  : 'bg-white dark:bg-[#111927] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50'
              }`}
            >
              <span className="text-[11px] font-mono font-bold text-[#475569] dark:text-[#94A3B8]">
                {String.fromCharCode(65 + idx)}
              </span>
              <MatrixCellSvg spec={opt} />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export const TrappedAuditRenderer: React.FC<{
  challenge: TrappedAuditQuestion;
  selectedOption: number | undefined;
  onSelect: (idx: number) => void;
}> = ({ challenge, selectedOption, onSelect }) => {
  return (
    <div className="space-y-4 select-none">
      <ProtectedTextCanvas text={`${challenge.title} — ${challenge.question}`} fontSize={14} />

      <div className="bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] rounded-xl overflow-hidden">
        <div className="px-4 py-2 bg-[#0F172A] dark:bg-[#0B111B] text-white text-xs font-semibold">
          {challenge.documentTitle}
        </div>
        <div className="divide-y divide-[#D9E1EC] dark:divide-[#243146]">
          {challenge.rows.map((row, idx) => (
            <div key={idx} className="px-4 py-2.5 grid grid-cols-3 gap-2 text-xs">
              <span className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">{row.label}</span>
              <span className="text-[#475569] dark:text-[#94A3B8]">{row.colA}</span>
              <span className="font-mono font-bold text-[#0F172A] dark:text-[#F1F5F9] text-right tabular-nums">
                {row.colB}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        {challenge.options.map((opt, idx) => {
          const isSelected = selectedOption === idx;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onSelect(idx)}
              className={`w-full text-left p-3.5 rounded-xl text-xs font-medium transition-all border cursor-pointer ${
                isSelected
                  ? 'bg-[#0F4C81] dark:bg-[#38BDF8] text-white dark:text-[#0B111B] border-[#0F4C81] dark:border-[#38BDF8]'
                  : 'bg-white dark:bg-[#111927] text-[#0F172A] dark:text-[#F1F5F9] border-[#D9E1EC] dark:border-[#243146] hover:border-[#0F4C81]/50'
              }`}
            >
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
};
