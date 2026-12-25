export type RegulatoryCategory =
  | 'acte_uniforme_ohada'
  | 'fiscalite_rdc'
  | 'social_travail_rdc'
  | 'reglementation_financiere';

export type RegulatoryStatus = 'en_vigueur' | 'modifie' | 'abroge';

export type RegulatoryEmitter =
  | 'OHADA'
  | 'DGI'
  | 'DGRAD'
  | 'CNSS'
  | 'ONEM'
  | 'INPP'
  | 'BCC'
  | 'Législateur RDC';

export interface RegulatorySourceRecord {
  id: string;
  title: string;
  referenceNumber: string;
  category: RegulatoryCategory;
  emitter: RegulatoryEmitter;
  officialUrl: string;
  effectiveDate: string;
  abrogationDate?: string;
  lastVerifiedDate: string;
  status: RegulatoryStatus;
  supersededBy?: string;
  summary: string;
  verifiedRates?: Record<string, number | string>;
  keywords: string[];
}

export const REGULATORY_CATEGORY_LABELS: Record<RegulatoryCategory, string> = {
  acte_uniforme_ohada: 'Actes uniformes OHADA & SYSCOHADA',
  fiscalite_rdc: 'Fiscalité RDC (DGI / DGRAD)',
  social_travail_rdc: 'Droit du travail & Social (CNSS / ONEM / INPP)',
  reglementation_financiere: 'Réglementation financière & Change (BCC)',
};

export const REGULATORY_STATUS_LABELS: Record<RegulatoryStatus, string> = {
  en_vigueur: 'En vigueur',
  modifie: 'Modifié / Actualisé',
  abroge: 'Abrogé (ne plus appliquer)',
};

export const OFFICIAL_RDC_OHADA_REGISTRY: RegulatorySourceRecord[] = [
  {
    id: 'ohada_audcif_syscohada_2017',
    title: 'Acte uniforme relatif au droit comptable et à l’information financière (AUDCIF & SYSCOHADA révisé)',
    referenceNumber: 'AUDCIF — Adopté le 26 janvier 2017 (JO OHADA)',
    category: 'acte_uniforme_ohada',
    emitter: 'OHADA',
    officialUrl: 'https://www.ohada.org/',
    effectiveDate: '2018-01-01',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Référentiel comptable obligatoire dans l’espace OHADA (y compris en RDC) structurant les comptes classes 1 à 9, les états financiers annuels (Bilan, Compte de résultat, TFT, Notes annexes) et l’approche par composants.',
    keywords: ['audcif', 'syscohada', 'ohada', 'comptable', 'bilan', 'tft', 'classe 1', '475', 'compte'],
  },
  {
    id: 'ohada_auscgie_2014',
    title: 'Acte uniforme relatif au droit des sociétés commerciales et du GIE (AUSCGIE révisé)',
    referenceNumber: 'AUSCGIE — Révisé le 30 janvier 2014',
    category: 'acte_uniforme_ohada',
    emitter: 'OHADA',
    officialUrl: 'https://www.ohada.org/',
    effectiveDate: '2014-05-05',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Définit les formes sociétaires (SARL, SA, SAS, SNC, SCS), les règles de libération des apports (numéraire et nature), la gouvernance et l’alerte du commissaire aux comptes.',
    keywords: ['auscgie', 'sarl', 'sas', 'sa', 'societe', 'apport', 'capital', 'ohada'],
  },
  {
    id: 'ohada_audcg_rccm_2010',
    title: 'Acte uniforme portant sur le droit commercial général (AUDCG — Statut de l’entreprenant & RCCM)',
    referenceNumber: 'AUDCG — Révisé le 15 décembre 2010',
    category: 'acte_uniforme_ohada',
    emitter: 'OHADA',
    officialUrl: 'https://www.ohada.org/',
    effectiveDate: '2011-05-16',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Encadre l’immatriculation au Registre du Commerce et du Crédit Mobilier (RCCM), le statut simplifié de l’entreprenant, les baux professionnels et les prescriptions commerciales.',
    keywords: ['audcg', 'rccm', 'entreprenant', 'bail', 'commercial', 'ohada'],
  },
  {
    id: 'ohada_aupc_2015',
    title: 'Acte uniforme portant organisation des procédures collectives d’apurement du passif (AUPC)',
    referenceNumber: 'AUPC — Révisé le 10 septembre 2015',
    category: 'acte_uniforme_ohada',
    emitter: 'OHADA',
    officialUrl: 'https://www.ohada.org/',
    effectiveDate: '2015-12-24',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Organise la conciliation, le règlement préventif, le redressement judiciaire et la liquidation des biens des entreprises en difficulté.',
    keywords: ['aupc', 'faillite', 'redressement', 'liquidation', 'passif', 'ohada'],
  },
  {
    id: 'rdc_dgi_tva_2010',
    title: 'Ordonnance-loi n°10/001 portant institution de la Taxe sur la Valeur Ajoutée (TVA) en RDC',
    referenceNumber: 'Ordonnance-loi n°10/001 du 20 août 2010 (modifiée)',
    category: 'fiscalite_rdc',
    emitter: 'DGI',
    officialUrl: 'https://www.dgi.gouv.cd/',
    effectiveDate: '2012-01-01',
    lastVerifiedDate: '2026-03-01',
    status: 'modifie',
    summary:
      'Institue la TVA au taux normal de 16 % en République Démocratique du Congo (remplaçant l’ICA) avec mécanisme de TVA collectée, déductible et déclaration mensuelle à la DGI.',
    verifiedRates: {
      tvaStandardPct: 16,
      declarationDeadlineDay: 15,
    },
    keywords: ['tva', 'dgi', '16%', 'taxe valeur ajoutee', 'ordonnance-loi 10/001', 'facture'],
  },
  {
    id: 'rdc_dgi_ibp_ipr_code_impots',
    title: 'Code des Impôts RDC — Impôt sur les Bénéfices et Profits (IBP) & IPR sur les rémunérations',
    referenceNumber: 'Code des Impôts RDC (DGI · Dispositions cédulaires actualisées)',
    category: 'fiscalite_rdc',
    emitter: 'DGI',
    officialUrl: 'https://www.dgi.gouv.cd/',
    effectiveDate: '2013-01-01',
    lastVerifiedDate: '2026-03-01',
    status: 'modifie',
    summary:
      'Fixe l’IBP de droit commun à 30 % du bénéfice imposable (avec minimum fiscal de 1 % du chiffre d’affaires en cas de déficit ou bénéfice insuffisant) et le barème progressif de l’IPR plafonné.',
    verifiedRates: {
      ibpRatePct: 30,
      ibpMinTurnoverPct: 1,
      iprCapPct: 30,
    },
    keywords: ['ibp', 'ipr', 'dgi', 'impot', 'benefice', '30%', 'remuneration', 'minimum fiscal'],
  },
  {
    id: 'rdc_dgi_ica_1969_abroge',
    title: 'Ordonnance-loi n°69-058 relative à l’Impôt sur le Chiffre d’Affaires (ICA)',
    referenceNumber: 'Ordonnance-loi n°69-058 (Abrogée)',
    category: 'fiscalite_rdc',
    emitter: 'DGI',
    officialUrl: 'https://www.dgi.gouv.cd/',
    effectiveDate: '1969-12-05',
    abrogationDate: '2012-01-01',
    lastVerifiedDate: '2026-03-01',
    status: 'abroge',
    supersededBy: 'rdc_dgi_tva_2010',
    summary:
      'Ancien impôt en cascade sur le chiffre d’affaires en RDC. Strictement abrogé depuis l’entrée en vigueur de la TVA (01/01/2012) : ne doit plus être appliqué dans aucun calcul fiscal actuel.',
    keywords: ['ica', 'chiffre affaires 69-058', 'ancien impot'],
  },
  {
    id: 'rdc_dgrad_recettes_non_fiscales',
    title: 'Nomenclature DGRAD des recettes administratives, judiciaires, domaniales et de participations',
    referenceNumber: 'Décrets & Arrêtés interministériels DGRAD',
    category: 'fiscalite_rdc',
    emitter: 'DGRAD',
    officialUrl: 'https://www.dgrad.cd/',
    effectiveDate: '2018-03-09',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Encadre la constatation, la liquidation et l’ordonnancement des droits, taxes administratives, redevances minières et permis perçus au profit du Trésor public via la DGRAD.',
    keywords: ['dgrad', 'recettes non fiscales', 'redevance', 'permis', 'note de perception'],
  },
  {
    id: 'rdc_cnss_regime_general_2016',
    title: 'Loi n°16/009 du 15 juillet 2016 fixant les règles relatives au Régime Général de la Sécurité Sociale (CNSS)',
    referenceNumber: 'Loi n°16/009 du 15 juillet 2016',
    category: 'social_travail_rdc',
    emitter: 'CNSS',
    officialUrl: 'https://www.cnss.cd/',
    effectiveDate: '2018-07-15',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Remplace l’ancien décret-loi INSS de 1961. Fixe les cotisations sociales CNSS à 18 % au total (branche pensions 10 % = 5 % employeur + 5 % travailleur ; prestations familiales 6,5 % employeur ; risques professionnels 1,5 % employeur).',
    verifiedRates: {
      cnssTotalPct: 18,
      cnssEmployerPct: 13,
      cnssEmployeePct: 5,
    },
    keywords: ['cnss', 'securite sociale', 'cotisation', '18%', '13%', '5%', '16/009', 'paie'],
  },
  {
    id: 'rdc_code_travail_onem_inpp',
    title: 'Code du Travail RDC (Loi 015/2002 modifiée par Loi 16/010) — Contributions ONEM & INPP',
    referenceNumber: 'Loi n°015/2002 & Loi n°16/010 du 15 juillet 2016',
    category: 'social_travail_rdc',
    emitter: 'ONEM',
    officialUrl: 'https://www.onem.cd/',
    effectiveDate: '2016-07-15',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Régit les contrats de travail (CDD/CDI), la durée légale de travail, les congés, la déclaration d’embauche auprès de l’ONEM (contribution patronale 0,2 %) et la formation professionnelle INPP (1 % à 3 %).',
    verifiedRates: {
      onemEmployerPct: 0.2,
      inppPrivatePctRange: '1-3%',
    },
    keywords: ['onem', 'inpp', 'code travail', 'contrat', 'salaire', '0.2%', '16/010'],
  },
  {
    id: 'rdc_bcc_reglementation_change',
    title: 'Réglementation de change et instruction monétaire — Banque Centrale du Congo (BCC)',
    referenceNumber: 'Instructifs BCC de Change & Paiements électroniques',
    category: 'reglementation_financiere',
    emitter: 'BCC',
    officialUrl: 'https://www.bcc.cd/',
    effectiveDate: '2020-01-01',
    lastVerifiedDate: '2026-03-01',
    status: 'en_vigueur',
    summary:
      'Encadre les opérations en Franc Congolais (CDF) et en devises étrangères, les réserves obligatoires des banques et la surveillance de la monnaie électronique.',
    keywords: ['bcc', 'banque centrale', 'change', 'cdf', 'usd', 'monnaie', 'inflation'],
  },
];

export const UNVERIFIED_REGULATORY_MESSAGE =
  'Information non vérifiée dans le registre réglementaire AEHS. Aucune conclusion juridique ou fiscale définitive ne peut être fournie.';

export interface RegulatoryVerificationResult {
  query: string;
  verified: boolean;
  isAbrogated: boolean;
  source?: RegulatorySourceRecord;
  supersededBySource?: RegulatorySourceRecord;
  statusLabel: string;
  warning?: string;
  officialNotice?: string;
}

function normalizeQuery(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function getRegulatorySourceById(id: string): RegulatorySourceRecord | undefined {
  return OFFICIAL_RDC_OHADA_REGISTRY.find((item) => item.id === id);
}

export function filterRegulatorySources(options?: {
  category?: RegulatoryCategory | 'all';
  status?: RegulatoryStatus | 'all';
  emitter?: RegulatoryEmitter | 'all';
  query?: string;
}): RegulatorySourceRecord[] {
  const q = normalizeQuery(options?.query || '');
  return OFFICIAL_RDC_OHADA_REGISTRY.filter((src) => {
    if (options?.category && options.category !== 'all' && src.category !== options.category) {
      return false;
    }
    if (options?.status && options.status !== 'all' && src.status !== options.status) {
      return false;
    }
    if (options?.emitter && options.emitter !== 'all' && src.emitter !== options.emitter) {
      return false;
    }
    if (!q) return true;
    const haystack = normalizeQuery(
      `${src.id} ${src.title} ${src.referenceNumber} ${src.emitter} ${src.summary} ${src.keywords.join(' ')}`
    );
    return haystack.includes(q);
  });
}

/**
 * Vérifie strictement qu'une citation réglementaire ou un ID correspond à une source
 * réelle du référentiel officiel AEHS RDC/OHADA. Aucune source non trouvée n'est validée.
 */
export function verifyRegulatoryCitation(citationOrId: string): RegulatoryVerificationResult {
  const clean = citationOrId.trim();
  if (!clean) {
    return {
      query: citationOrId,
      verified: false,
      isAbrogated: false,
      statusLabel: 'Non vérifié',
      warning: UNVERIFIED_REGULATORY_MESSAGE,
      officialNotice: UNVERIFIED_REGULATORY_MESSAGE,
    };
  }

  const byId = getRegulatorySourceById(clean);
  let matched = byId;

  if (!matched) {
    const q = normalizeQuery(clean);
    matched = OFFICIAL_RDC_OHADA_REGISTRY.find((src) => {
      const refNorm = normalizeQuery(src.referenceNumber);
      const titleNorm = normalizeQuery(src.title);
      const urlNorm = normalizeQuery(src.officialUrl);
      if (refNorm === q || titleNorm === q || urlNorm === q) return true;
      if (q.length >= 3 && (titleNorm.includes(q) || refNorm.includes(q))) return true;
      return src.keywords.some((kw) => q === normalizeQuery(kw) || (q.length >= 4 && normalizeQuery(kw).includes(q)));
    });
  }

  if (!matched) {
    return {
      query: clean,
      verified: false,
      isAbrogated: false,
      statusLabel: 'Non vérifié dans le registre AEHS',
      warning: UNVERIFIED_REGULATORY_MESSAGE,
      officialNotice: UNVERIFIED_REGULATORY_MESSAGE,
    };
  }

  if (matched.status === 'abroge') {
    const replacement = matched.supersededBy ? getRegulatorySourceById(matched.supersededBy) : undefined;
    return {
      query: clean,
      verified: true,
      isAbrogated: true,
      source: matched,
      supersededBySource: replacement,
      statusLabel: REGULATORY_STATUS_LABELS[matched.status],
      warning: replacement
        ? `Texte abrogé depuis le ${matched.abrogationDate || 'remplacement'} : remplacé par « ${replacement.title} » (${replacement.officialUrl}).`
        : 'Texte abrogé : ne plus utiliser pour des calculs actuels.',
    };
  }

  return {
    query: clean,
    verified: true,
    isAbrogated: false,
    source: matched,
    statusLabel: `${REGULATORY_STATUS_LABELS[matched.status]} · Vérifié le ${matched.lastVerifiedDate}`,
  };
}

export interface FiscalRateAuditInput {
  tvaRatePct?: number;
  ibpRatePct?: number;
  cnssTotalPct?: number;
  onemEmployerPct?: number;
}

export interface FiscalRateAuditResult {
  valid: boolean;
  issues: string[];
  verifiedSourceIds: string[];
}

/**
 * Contrôle programmatique indépendant des taux fiscaux et sociaux RDC face au registre officiel.
 */
export function auditFiscalRatesAgainstRegistry(
  input: FiscalRateAuditInput
): FiscalRateAuditResult {
  const issues: string[] = [];
  const verifiedSourceIds: string[] = [];

  const tvaRec = getRegulatorySourceById('rdc_dgi_tva_2010');
  const ibpRec = getRegulatorySourceById('rdc_dgi_ibp_ipr_code_impots');
  const cnssRec = getRegulatorySourceById('rdc_cnss_regime_general_2016');
  const onemRec = getRegulatorySourceById('rdc_code_travail_onem_inpp');

  if (typeof input.tvaRatePct === 'number' && tvaRec?.verifiedRates) {
    verifiedSourceIds.push(tvaRec.id);
    if (input.tvaRatePct !== Number(tvaRec.verifiedRates.tvaStandardPct)) {
      issues.push(
        `Taux TVA saisi (${input.tvaRatePct} %) différent du taux normal DGI en vigueur (${tvaRec.verifiedRates.tvaStandardPct} %).`
      );
    }
  }

  if (typeof input.ibpRatePct === 'number' && ibpRec?.verifiedRates) {
    verifiedSourceIds.push(ibpRec.id);
    if (input.ibpRatePct !== Number(ibpRec.verifiedRates.ibpRatePct)) {
      issues.push(
        `Taux IBP saisi (${input.ibpRatePct} %) différent du droit commun DGI (${ibpRec.verifiedRates.ibpRatePct} %).`
      );
    }
  }

  if (typeof input.cnssTotalPct === 'number' && cnssRec?.verifiedRates) {
    verifiedSourceIds.push(cnssRec.id);
    if (input.cnssTotalPct !== Number(cnssRec.verifiedRates.cnssTotalPct)) {
      issues.push(
        `Taux CNSS global (${input.cnssTotalPct} %) différent du régime général CNSS (${cnssRec.verifiedRates.cnssTotalPct} %).`
      );
    }
  }

  if (typeof input.onemEmployerPct === 'number' && onemRec?.verifiedRates) {
    verifiedSourceIds.push(onemRec.id);
    if (Math.abs(input.onemEmployerPct - Number(onemRec.verifiedRates.onemEmployerPct)) > 0.001) {
      issues.push(
        `Taux ONEM (${input.onemEmployerPct} %) différent de la contribution légale (${onemRec.verifiedRates.onemEmployerPct} %).`
      );
    }
  }

  return {
    valid: issues.length === 0,
    issues,
    verifiedSourceIds: Array.from(new Set(verifiedSourceIds)),
  };
}

export function formatRagVerifiedCorpusSummary(): string {
  const active = OFFICIAL_RDC_OHADA_REGISTRY.filter((s) => s.status !== 'abroge');
  const abrogated = OFFICIAL_RDC_OHADA_REGISTRY.filter((s) => s.status === 'abroge');
  const activeLines = active.map(
    (s) =>
      `- [${s.id}] ${s.title} | Émetteur: ${s.emitter} | Statut: ${s.status} | Effet: ${s.effectiveDate} | Vérifié: ${s.lastVerifiedDate} | URL: ${s.officialUrl}`
  );
  const abrogatedLines = abrogated.map(
    (s) =>
      `- [${s.id}] ABROGÉ (${s.abrogationDate}): ${s.title} -> Remplacé par [${s.supersededBy}]`
  );
  return [...activeLines, ...abrogatedLines].join('\n');
}
