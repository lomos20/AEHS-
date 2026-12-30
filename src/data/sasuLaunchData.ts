// Dossier de structuration juridique SASU (OHADA / RDC) & Data Room Partenaires AEHS
// Prépare l'immatriculation au Guichet Unique (GUCE), la séparation comptable SYSCOHADA,
// la transparence envers les sponsors et le passage futur SASU -> SAS.

export interface SasuFlowCategory {
  id: string;
  label: string;
  syscohadaHint: string;
  legalNature: string;
  proofRequired: string;
}

export const SASU_OBJECT_SOCIAL_DRAFT = `Édition, développement et exploitation de plateformes numériques éducatives (EdTech), fourniture de services par abonnement, formation continue, organisation de séminaires, ateliers, bootcamps et conférences en présentiel et à distance, régie et commercialisation d’espaces publicitaires et de sponsoring, organisation d’événements, concours, défis éducatifs et promotionnels avec attribution de prix, conseil et prestations de services numériques, ainsi que toutes opérations connexes se rattachant à l’objet social.`;

export const SASU_REVENUE_AND_EXPENSE_FLOWS: SasuFlowCategory[] = [
  {
    id: 'subscriptions',
    label: 'Abonnements utilisateurs',
    syscohadaHint: 'Produits d’exploitation (classe 706 — services vendus)',
    legalNature: 'Chiffre d’affaires classique de prestations numériques',
    proofRequired: 'Factures électroniques horodatées & relevés d’encaissement',
  },
  {
    id: 'ads',
    label: 'Revenus publicitaires (vidéos Ads)',
    syscohadaHint: 'Produits d’exploitation (publicité numérique)',
    legalNature: 'Prestation de diffusion d’espaces publicitaires',
    proofRequired: 'Relevés de régie, factures mensuelles et virements bancaires',
  },
  {
    id: 'sponsoring',
    label: 'Sponsoring & bourses partenaires',
    syscohadaHint: 'Comptabilité distincte (fonds dédiés vs prestation de visibilité)',
    legalNature: 'Partenariat contractuel strictement isolé des décisions du jury',
    proofRequired: 'Convention de sponsoring signée + clause d’indépendance jury',
  },
  {
    id: 'prizes',
    label: 'Prix & rémunération des créateurs / gagnants',
    syscohadaHint: 'Charges d’exploitation / frais de concours (classe 62 / 63)',
    legalNature: 'Bénéficiaires de prix ou prestataires indépendants (non associés)',
    proofRequired: 'Règlement du concours + reçus Airtel/Orange Money ou virement nominatif',
  },
  {
    id: 'payroll',
    label: 'Salaires & primes de l’équipe administrative',
    syscohadaHint: 'Charges de personnel (classe 66)',
    legalNature: 'Contrats de travail conformes au Code du travail (RDC)',
    proofRequired: 'Contrats écrits, bulletins de paie et déclarations sociales/fiscales',
  },
  {
    id: 'president',
    label: 'Président / mandataire social (associé unique)',
    syscohadaHint: 'Indemnités de fonction (distinctes d’un salaire)',
    legalNature: 'Mandat social OHADA (contrat séparé requis si cumul salarial effectif)',
    proofRequired: 'Procès-verbal de décision de l’associé unique',
  },
];

export const SASU_LEGAL_CHECKLIST: Array<{
  id: string;
  step: string;
  detail: string;
  priority: 'Immédiat' | 'Avant sponsors' | 'Croissance';
}> = [
  {
    id: 'chk_guce',
    step: 'Immatriculation SASU au Guichet Unique (GUCE)',
    detail: 'Obtenir RCCM, ID. NAT et NIF avec objet social large (EdTech, Ads, concours, présentiel).',
    priority: 'Immédiat',
  },
  {
    id: 'chk_bank',
    step: 'Compte bancaire professionnel dédié',
    detail: 'Séparer intégralement les fonds AEHS des comptes personnels dès le premier franc encaissé.',
    priority: 'Immédiat',
  },
  {
    id: 'chk_ip',
    step: 'Dépôt de marque AEHS & cession des droits',
    detail: 'Protéger le nom, le logo et transférer formellement le code/contenus à la société SASU.',
    priority: 'Immédiat',
  },
  {
    id: 'chk_syscohada',
    step: 'Comptabilité SYSCOHADA & pièces justificatives',
    detail: 'Tenir des écritures rigoureuses pour sécuriser la déductibilité des charges réelles (salaires, serveurs, prix).',
    priority: 'Immédiat',
  },
  {
    id: 'chk_cgu_contest',
    step: 'CGU, Politique mineurs & Règlement officiel de concours',
    detail: 'Distinguer légalement les défis au mérite de tout jeu de hasard et tracer les paiements mobile money.',
    priority: 'Avant sponsors',
  },
  {
    id: 'chk_sponsor_contract',
    step: 'Contrat type Sponsor (clause d’indépendance jury)',
    detail: 'Garantir qu’un sponsor finance la visibilité ou les bourses sans jamais influencer les notes.',
    priority: 'Avant sponsors',
  },
  {
    id: 'chk_sas_upgrade',
    step: 'Transition SASU → SAS (ouverture du capital)',
    detail: 'Conserver la SASU tant que vous êtes seul associé ; passer en SAS uniquement lors de l’entrée d’un cofondateur ou investisseur.',
    priority: 'Croissance',
  },
  {
    id: 'chk_asbl_arm',
    step: 'ASBL / Fondation philanthropique (optionnelle)',
    detail: 'À créer uniquement comme bras distinct pour dons, bourses et subventions ONG — jamais pour lever du capital commercial.',
    priority: 'Croissance',
  },
];

export const EDTECH_CORPORATE_BENCHMARKS: Array<{
  platform: string;
  entity: string;
  rationale: string;
}> = [
  {
    platform: 'Duolingo',
    entity: 'Duolingo, Inc. (société par actions, Delaware)',
    rationale: 'Capital ouvert, marchés financiers et plans d’actions pour attirer les talents.',
  },
  {
    platform: 'Coursera',
    entity: 'Coursera, Inc. (société par actions + filiales régionales)',
    rationale: 'Contrats B2B/universités à grande échelle et structuration multi-pays.',
  },
  {
    platform: 'Dream League Soccer (DLS)',
    entity: 'First Touch Games Ltd (société commerciale britannique)',
    rationale: 'Studio commercial privé dédié à l’édition et à la monétisation.',
  },
  {
    platform: 'eFootball',
    entity: 'Konami Digital Entertainment Co., Ltd.',
    rationale: 'Filiale commerciale structurée pour licences, sponsoring et distribution mondiale.',
  },
];

export const SPONSOR_INDEPENDENCE_CLAUSE = `Clause d’indépendance pédagogique : Le Partenaire/Sponsor reconnaît expressément que son financement contribue exclusivement aux bourses, infrastructures, prix de concours ou espaces de visibilité mentionnés aux présentes. Il ne confère aucun droit d’intervention sur le contenu des épreuves, la notation, la composition des jurys ni la délivrance des certificats AEHS.`;

export const IN_PERSON_AND_DIPLOMA_NOTE = `Une SASU peut dispenser librement des séminaires, bootcamps et formations pratiques en présentiel ou à distance et délivrer des attestations et certificats privés vérifiables. La délivrance de diplômes académiques officiels d’État (graduat, licence, master) demeure soumise à un agrément ministériel spécifique (EPST/ESU) ou à une convention avec un établissement déjà agréé.`;
