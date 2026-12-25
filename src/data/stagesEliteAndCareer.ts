import { AcademicStage, BeyondMission } from './curriculumTypes';

const IMG_UNIVERSITE = '/images/stage_universite_campus_1796920859652.jpg';

export const STAGES_ELITE_AND_CAREER: AcademicStage[] = [
  {
    id: 'stage_u3',
    order: 13,
    title: 'Licence 3 (L3) — Stratégie, Audit, Marchés & Mémoire',
    subtitle: 'Programme L3 intégral (Semestre 1 & Semestre 2 — 12 cours) · Défense devant Jury IA',
    category: 'universite',
    ageLabel: '21 ans',
    nextAge: 22,
    years: '21 ans · Licence 3 (L3) AEHS',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Prof. Mukendi · Cycle Licence 3 & Audit',
    totalHours: 160,
    hasJuryDefense: true,
    juryTitle: 'Soutenance de Mémoire de Licence 3 — Jury en Direct',
    juryTopicPrompt:
      'Vous défendez devant le Jury de Licence 3 votre mémoire portant sur l’audit financier et le déploiement commercial d’une PME dans l’espace régional (ZLECAf).',
    iqTimerSeconds: 45,
    description:
      'Couronnement du premier cycle universitaire (12 cours sur 2 semestres) : pilotage stratégique, audit légal, finance de marché, contrôle de gestion, droit des sociétés OHADA, économétrie, économie internationale, entrepreneuriat bancable, supply chain, gouvernance, ZLECAf et soutenance orale devant un jury interactif.',
    milestoneTitle: 'Diplôme de Licence (L3) — Hautes Sciences Commerciales & EGPME',
    courses: [
      {
        id: 'u3_strategie',
        name: 'Management Stratégique & Avantage Concurrentiel',
        code: 'L3-STR',
        totalHours: 30,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Matrices SWOT/PESTEL/Porter, barrières à l’entrée, diversification et positionnement international.',
        simType: 'entrepreneurship',
        keyTopics: ['5 Forces de Porter', 'Avantage coût vs différenciation', 'Expansion régionale'],
        practiceScenario: {
          roleTitle: 'Directeur Stratégie Adjoint — Groupe Industriel Régional',
          companyContext:
            'Un nouvel entrant à bas prix attaque votre cœur de marché. Vous disposez d’une marque réputée, d’un réseau logistique national et d’une équipe R&D agile.',
          taskPrompt: 'Quelle riposte stratégique protège durablement vos marges sans guerre de prix destructrice ?',
          inputType: 'choice',
          inputLabel: 'Décision stratégique',
          options: [
            'Renforcer la différenciation (qualité, service après-vente, exclusivités) et verrouiller les canaux clés',
            'Vendre à perte pendant 3 ans sans trésorerie',
            'Licencier toute l’équipe commerciale',
            'Ignorer le nouvel entrant en espérant qu’il disparaisse',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Une guerre de prix détruit la rentabilité sectorielle. La différenciation et le contrôle de la distribution créent des barrières défendables.',
        },
        sessions: [
          {
            id: 'u3_c1_s1',
            title: 'Séance 1 : Analyse structurelle (PESTEL & 5 Forces de Porter)',
            durationHours: 15,
            objective: 'Cartographier la profitabilité d’un secteur avant d’y investir.',
            lessonBody:
              'Un dirigeant évalue le macro-environnement (Politique, Économique, Sociologique, Technologique, Écologique, Légal) puis l’intensité concurrentielle (pouvoir des clients, fournisseurs, substituts, nouveaux entrants, rivalité interne).',
            concreteExample:
              'Dans la transformation agroalimentaire, le pouvoir des fournisseurs locaux baisse lorsque l’entreprise contractualise directement avec des coopératives.',
            checkQuestion: 'Pourquoi un marché avec de faibles barrières à l’entrée voit-il souvent ses marges comprimées ?',
            checkOptions: [
              'De nouveaux concurrents entrent facilement dès que le secteur devient rentable',
              'Les clients n’achètent plus rien',
              'La comptabilité devient inutile',
              'Les impôts disparaissent automatiquement',
            ],
            correctIndex: 0,
            checkExplanation: 'Sans barrière (brevet, marque, capital, logistique), la concurrence s’intensifie vite.',
          },
          {
            id: 'u3_c1_s2',
            title: 'Séance 2 : Évaluation d’entreprise (Multiples & DCF)',
            durationHours: 15,
            objective: 'Estimer la valeur économique d’une entreprise par ses flux futurs.',
            lessonBody:
              'Une entreprise ne vaut pas que ses meubles : elle vaut la somme actualisée de ses flux de trésorerie disponibles futurs (Discounted Cash Flows — DCF), ajustée de la dette nette.',
            concreteExample:
              'Si une PME génère un EBITDA de 40 M CDF dans un secteur valorisé à 5× EBITDA avec 30 M de dette nette, sa valeur des titres est 200 M - 30 M = 170 M CDF.',
            checkQuestion: 'Pour passer de la Valeur d’Entreprise (EV) à la Valeur des Fonds Propres (Equity Value), on :',
            checkOptions: [
              'Soustrait la dette financière nette',
              'Multiplie par l’âge du directeur',
              'Ajoute les charges de loyer passées',
              'Divise par le taux de TVA',
            ],
            correctIndex: 0,
            checkExplanation: 'Valeur des actions = Valeur d’Entreprise - Dette Nette.',
          },
        ],
        quizQuestions: [
          {
            question: 'EBITDA = 50 M, Multiple sectoriel = 6×, Dette nette = 40 M. Quelle est la valeur des capitaux propres ?',
            options: ['260 M', '340 M', '300 M', '90 M'],
            correctIndex: 0,
            explanation: 'EV = 50 × 6 = 300 M. Equity = 300 M - 40 M = 260 M.',
          },
        ],
      },
      {
        id: 'u3_audit',
        name: 'Audit Interne, Contrôle de Gestion & Gouvernance',
        code: 'L3-AUD',
        totalHours: 30,
        semester: 1,
        skillDomain: 'logique',
        description:
          'Séparation des tâches, cartographie des risques de fraude, piste d’audit fiable et conformité.',
        simType: 'accounting',
        keyTopics: ['Contrôle interne', 'Séparation des fonctions', 'Audit financier'],
        practiceScenario: {
          roleTitle: 'Auditeur Interne — Mission de Contrôle',
          companyContext:
            'Dans une filiale, le même employé crée les fiches fournisseurs, approuve les factures et signe les virements bancaires sans double validation.',
          taskPrompt: 'Quel principe fondamental du contrôle interne est gravement violé ?',
          inputType: 'choice',
          inputLabel: 'Constat d’audit',
          options: [
            'La séparation stricte des fonctions incompatibles (engagement, contrôle, paiement)',
            'La taille de l’écran d’ordinateur',
            'L’absence de pause café',
            'La couleur du cachet de la société',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Jamais la même personne ne doit pouvoir autoriser une dépense, l’enregistrer et exécuter le paiement.',
        },
        sessions: [
          {
            id: 'u3_c2_s1',
            title: 'Séance 1 : Les 3 lignes de défense et séparation des tâches',
            durationHours: 15,
            objective: 'Prévenir erreurs et fraudes par l’architecture organisationnelle.',
            lessonBody:
              'Un contrôle interne robuste sépare l’opérationnel qui commande, le comptable qui enregistre/vérifie la pièce justificative, et le trésorier/dirigeant qui approuve le paiement.',
            concreteExample:
              'Double signature obligatoire au-dessus d’un seuil financier et rapprochement bancaire mensuel indépendant.',
            checkQuestion: 'Quel contrôle mensuel permet de détecter immédiatement un écart entre caisse comptable et relevé réel ?',
            checkOptions: [
              'Le rapprochement bancaire et l’inventaire physique inopiné',
              'Le sondage d’opinion sur les réseaux sociaux',
              'La suppression des factures',
              'L’augmentation des prix',
            ],
            correctIndex: 0,
            checkExplanation: 'Le rapprochement bancaire confronte les mouvements réels de la banque à la comptabilité.',
          },
          {
            id: 'u3_c2_s2',
            title: 'Séance 2 : Démarche du Commissaire aux Comptes & Opinion d’audit',
            durationHours: 15,
            objective: 'Comprendre certification pure, réserves et refus de certifier.',
            lessonBody:
              'L’auditeur externe vérifie la régularité, la sincérité et l’image fidèle des états financiers par sondages ciblés sur les cycles à risque (trésorerie, stocks, ventes).',
            concreteExample:
              'Si 30 % des stocks sont impossibles à inspecter, l’auditeur émet une réserve motivée dans son rapport.',
            checkQuestion: 'Que signifie "Image fidèle" dans un rapport d’audit financier ?',
            checkOptions: [
              'Les comptes reflètent sincèrement la situation patrimoniale et le résultat réel de l’entité',
              'Le rapport contient des photographies en couleur du siège',
              'L’entreprise a réalisé le maximum de bénéfice',
              'Les impôts ont été supprimés',
            ],
            correctIndex: 0,
            checkExplanation: 'L’image fidèle est l’objectif ultime de la certification comptable.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi interdire à une seule personne d’initier un achat et d’en valider le paiement ?',
            options: [
              'Pour appliquer la séparation des tâches et prévenir les détournements',
              'Pour ralentir volontairement les livraisons',
              'Pour doubler le budget marketing',
              'Pour éviter d’utiliser des factures',
            ],
            correctIndex: 0,
            explanation: 'Le contrôle réciproque sécurise les actifs de l’entreprise.',
          },
        ],
      },
      {
        id: 'u3_finance_marche',
        name: 'Finance de Marché, Portefeuille & Couverture de Risque',
        code: 'L3-MAR',
        totalHours: 5,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Allocation d’actifs, modèle MEDAF (CAPM), courbe des taux obligataires et diversification efficiente.',
        simType: 'finance',
        keyTopics: ['MEDAF (CAPM) & Bêta', 'Obligations vs Actions', 'Diversification de Markowitz'],
        practiceScenario: {
          roleTitle: 'Analyste Gestion d’Actifs — Institution Financière',
          companyContext:
            'Un titre minier coté affiche un bêta β = 1,4. Le taux sans risque (bons du Trésor) est Rf = 5 % et le rendement attendu du marché Rm = 12 %.',
          taskPrompt: 'Quel est le taux de rendement exigé par les actionnaires selon le MEDAF (Rf + β × (Rm - Rf)) en % ?',
          inputType: 'number',
          inputLabel: 'Rendement exigé (%)',
          unit: '%',
          expectedNumber: 14.8,
          tolerance: 0.2,
          stepByStepHint: 'Prime de risque = 12 - 5 = 7 %. Rendement = 5 + (1,4 × 7) = 5 + 9,8 = 14,8 %.',
        },
        sessions: [
          {
            id: 'u3_fm_s1',
            title: 'Séance 1 : Couple rendement-risque et frontière efficiente',
            durationHours: 3,
            objective: 'Distinguer risque spécifique diversifiable et risque systématique de marché.',
            lessonBody:
              'La diversification entre actifs faiblement corrélés élimine le risque spécifique d’une seule entreprise sans réduire l’espérance de gain. Seul le risque systématique (mesuré par le Bêta β) est rémunéré par le marché selon le MEDAF : E(Ri) = Rf + βi(E(Rm) − Rf).',
            concreteExample:
              'Un portefeuille mêlant agro-industrie locale, télécoms et bons souverains amortit mieux un choc sectoriel qu’une concentration sur une seule action.',
            checkQuestion: 'Quel risque disparaît lorsqu’on diversifie convenablement un portefeuille de titres ?',
            checkOptions: [
              'Le risque spécifique (idiosyncratique) lié à une entreprise isolée',
              'Le risque macroéconomique global (systématique)',
              'La fiscalité sur les dividendes',
              'L’existence du taux sans risque',
            ],
            correctIndex: 0,
            checkExplanation: 'La diversification neutralise les aléas propres à chaque société, mais pas le risque de marché.',
          },
          {
            id: 'u3_fm_s2',
            title: 'Séance 2 : Valorisation obligataire et sensibilité aux taux',
            durationHours: 2,
            objective: 'Comprendre la relation inverse entre taux d’intérêt de marché et prix d’une obligation.',
            lessonBody:
              'Le prix d’une obligation est la somme actualisée de ses coupons futurs et de son remboursement final. Lorsque les taux directeurs montent, les anciennes obligations à coupon plus faible perdent de la valeur sur le marché secondaire ; la duration mesure cette sensibilité.',
            concreteExample:
              'Une obligation à 10 ans avec un coupon fixe de 7 % voit son prix baisser si les nouvelles émissions d’État offrent 10 %.',
            checkQuestion: 'Si les taux d’intérêt du marché montent fortement, le prix d’une obligation déjà émise à taux fixe :',
            checkOptions: [
              'Baisse sur le marché secondaire',
              'Double mécaniquement',
              'Reste figé par décret',
              'Devient supérieur au remboursement final sans raison',
            ],
            correctIndex: 0,
            checkExplanation: 'Pour rendre son rendement compétitif face aux nouveaux titres, son prix décote.',
          },
        ],
        quizQuestions: [
          {
            question: 'Avec Rf = 4 %, Rm = 10 % et β = 1,5, quel est le rendement attendu MEDAF ?',
            options: ['13 %', '15 %', '10 %', '19 %'],
            correctIndex: 0,
            explanation: '4 % + 1,5 × (10 % − 4 %) = 4 % + 9 % = 13 %.',
          },
        ],
      },
      {
        id: 'u3_controle_gestion',
        name: 'Contrôle de Gestion Stratégique & Balanced Scorecard',
        code: 'L3-CG',
        totalHours: 5,
        semester: 1,
        skillDomain: 'logique',
        description:
          'Tableau de bord prospectif (4 axes Kaplan-Norton), centres de responsabilité, écarts budgétaires et prix de cession interne.',
        simType: 'accounting',
        keyTopics: ['Balanced Scorecard', 'Centres de profit', 'Analyse des écarts prix/volume'],
        practiceScenario: {
          roleTitle: 'Contrôleur de Gestion Groupe',
          companyContext:
            'Vous aviez budgété 1 000 tonnes vendues à 2 000 USD/t (2 000 000 USD). Réalisé : 1 100 tonnes vendues à 1 900 USD/t (2 090 000 USD).',
          taskPrompt: 'Calculez l’écart sur volume (en USD) valorisé au prix budgété : (Q_réelle - Q_budget) × P_budget.',
          inputType: 'number',
          inputLabel: 'Écart sur volume (USD)',
          unit: 'USD',
          expectedNumber: 200000,
          tolerance: 100,
          stepByStepHint: '(1 100 - 1 000) × 2 000 USD = +100 × 2 000 = +200 000 USD favorable.',
        },
        sessions: [
          {
            id: 'u3_cg_s1',
            title: 'Séance 1 : Décomposition des écarts (Volume vs Prix)',
            durationHours: 3,
            objective: 'Isoler la performance commerciale réelle de l’effet de remise tarifaire.',
            lessonBody:
              'Un chiffre d’affaires global en hausse peut masquer une érosion des prix ou inversement. L’analyse des écarts décompose l’écart total en Écart sur Volume = (Qr − Qb) × Pb et Écart sur Prix = (Pr − Pb) × Qr pour cibler les actions correctives.',
            concreteExample:
              'Dans le cas précédent, +200 000 USD d’écart volume favorable sont partiellement mangés par −110 000 USD d’écart prix défavorable (−100 × 1 100), donnant +90 000 USD net.',
            checkQuestion: 'Pourquoi décomposer un écart budgétaire entre effet volume et effet prix ?',
            checkOptions: [
              'Pour distinguer un problème d’écoulement des quantités d’une dérive des remises tarifaires',
              'Pour supprimer la comptabilité analytique',
              'Pour remplacer les factures clients',
              'Pour ignorer les coûts directs',
            ],
            correctIndex: 0,
            checkExplanation: 'Chaque cause appelle un responsable et une décision managériale distincte.',
          },
          {
            id: 'u3_cg_s2',
            title: 'Séance 2 : Balanced Scorecard & Prix de Cession Interne',
            durationHours: 2,
            objective: 'Piloter au-delà du seul court terme financier.',
            lessonBody:
              'Le Balanced Scorecard équilibre 4 axes : Financier (ROCE, cash), Clients (rétention, NPS), Processus internes (taux de défaut, délais) et Apprentissage/Croissance (formation, rétention des talents). Les prix de cession interne régulent les échanges entre divisions sans pénaliser le groupe.',
            concreteExample:
              'Sabrer le budget formation gonfle le profit du trimestre (axe financier) tout en détruisant l’axe Apprentissage et la qualité future.',
            checkQuestion: 'Quels sont les quatre axes classiques du Balanced Scorecard de Kaplan et Norton ?',
            checkOptions: [
              'Financier, Clients, Processus internes, Apprentissage organisationnel',
              'TVA, Douane, Loyers, Fournitures',
              'Marketing, Parking, Cafétéria, Imprimerie',
              'Passif, Actif, Hors-bilan, Annexe',
            ],
            correctIndex: 0,
            checkExplanation: 'Les trois axes non financiers sont les moteurs avancés de la performance financière future.',
          },
        ],
        quizQuestions: [
          {
            question: 'Budget : 500 unités à 100 USD. Réel : 450 unités à 110 USD. Quel est l’écart sur prix ?',
            options: ['+4 500 USD favorable', '−5 000 USD défavorable', '+5 000 USD favorable', '−500 USD'],
            correctIndex: 0,
            explanation: 'Écart sur prix = (110 − 100) × 450 = +4 500 USD favorable.',
          },
        ],
      },
      {
        id: 'u3_droit_societes_ma',
        name: 'Droit des Sociétés OHADA, Pactes & Restructurations',
        code: 'L3-DRO',
        totalHours: 5,
        semester: 1,
        skillDomain: 'social',
        description:
          'Acte uniforme OHADA (AUSCGIE), gouvernance SA/SAS/SARL, droit préférentiel de souscription, pactes d’associés et fusions.',
        simType: 'law_case',
        keyTopics: ['AUSCGIE OHADA', 'Pacte d’actionnaires', 'Droit préférentiel de souscription'],
        practiceScenario: {
          roleTitle: 'Juriste Corporate & Conseil OHADA',
          companyContext:
            'Une SA décide une augmentation de capital en numéraire. Un actionnaire minoritaire détenant 20 % du capital craint d’être dilué au profit d’un nouvel investisseur.',
          taskPrompt: 'Quel mécanisme légal OHADA protège prioritairement cet actionnaire contre la dilution forcée ?',
          inputType: 'choice',
          inputLabel: 'Protection corporate',
          options: [
            'Le Droit Préférentiel de Souscription (DPS) lui permettant de souscrire à hauteur de sa quote-part avant tout tiers',
            'L’annulation pure des statuts',
            'La vente de ses actions sans son consentement',
            'La suppression de l’Assemblée Générale Extraordinaire',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'L’AUSCGIE accorde aux associés existants un DPS irréductible proportionnel à leurs actions lors d’une augmentation de capital en numéraire.',
        },
        sessions: [
          {
            id: 'u3_dro_s1',
            title: 'Séance 1 : SAS, SA et clauses des pactes d’associés',
            durationHours: 3,
            objective: 'Structurer l’entrée d’investisseurs tout en protégeant fondateurs et minoritaires.',
            lessonBody:
              'La SAS OHADA offre une grande liberté statutaire complétée par des pactes extrastatutaires : clause d’agrément, préemption, sortie conjointe (tag-along protégeant le minoritaire) et sortie forcée (drag-along permettant la cession totale).',
            concreteExample:
              'Grâce à la clause de tag-along, si le majoritaire vend ses 70 % à un groupe tiers, le minoritaire à 30 % peut exiger que ses parts soient rachetées au même prix par action.',
            checkQuestion: 'À quoi sert une clause de sortie conjointe (tag-along) dans un pacte d’associés ?',
            checkOptions: [
              'Permettre aux minoritaires de vendre leurs titres aux mêmes conditions si le majoritaire cède le contrôle',
              'Interdire toute assemblée générale',
              'Supprimer le commissaire aux comptes',
              'Exonérer la société de TVA',
            ],
            correctIndex: 0,
            checkExplanation: 'Le tag-along protège les minoritaires contre l’arrivée d’un nouveau majoritaire imposé.',
          },
          {
            id: 'u3_dro_s2',
            title: 'Séance 2 : Fusions, scissions et transmission universelle de patrimoine',
            durationHours: 2,
            objective: 'Maîtriser les conséquences juridiques d’une restructuration OHADA.',
            lessonBody:
              'Dans une fusion-absorption, la société absorbée est dissoute sans liquidation et transfère l’universalité de son patrimoine (actifs et dettes) à l’absorbante, sous le contrôle d’un commissaire à la fusion protégeant la parité d’échange.',
            concreteExample:
              'Les contrats de travail en cours sont automatiquement maintenus chez la société absorbante pour protéger les salariés.',
            checkQuestion: 'Lors d’une fusion-absorption régulière en droit OHADA, qu’advient-il des dettes de la société absorbée ?',
            checkOptions: [
              'Elles sont transmises de plein droit à la société absorbante (transmission universelle du patrimoine)',
              'Elles sont automatiquement effacées au détriment des créanciers',
              'Elles sont payées par le greffe du tribunal',
              'Elles deviennent des dividendes',
            ],
            correctIndex: 0,
            checkExplanation: 'La fusion transfère actifs ET passifs à l’entité absorbante.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quelle clause oblige un minoritaire à vendre ses titres aux mêmes conditions lorsqu’une offre porte sur 100 % du capital acceptée par la majorité qualifiée ?',
            options: ['La clause d’entraînement (drag-along)', 'Le droit de timbre', 'Le bail commercial', 'La prescription décennale'],
            correctIndex: 0,
            explanation: 'Le drag-along évite qu’un petit porteur bloque la cession intégrale de l’entreprise.',
          },
        ],
      },
      {
        id: 'u3_econometrie_l3',
        name: 'Économétrie Appliquée & Prévision d’Entreprise',
        code: 'L3-ECM',
        totalHours: 5,
        semester: 1,
        skillDomain: 'logique',
        description:
          'Régression linéaire simple et multiple (MCO/OLS), coefficient R², test de Student (t-stat) et détection d’autocorrélation.',
        simType: 'survey_stats',
        keyTopics: ['Moindres Carrés Ordinaires (MCO)', 'Significativité (t-stat / p-value)', 'Prévision des ventes'],
        practiceScenario: {
          roleTitle: 'Data Analyst Économique — Direction Commerciale',
          companyContext:
            'Votre modèle MCO prédit les ventes mensuelles (en M CDF) selon le budget publicitaire X : Ventes = 12 + 2,5 × X (avec R² = 0,84 et p-value = 0,002).',
          taskPrompt: 'Pour un budget publicitaire X = 8 M CDF, quelles sont les ventes mensuelles prévues (en M CDF) ?',
          inputType: 'number',
          inputLabel: 'Ventes prévues (M CDF)',
          unit: 'M CDF',
          expectedNumber: 32,
          tolerance: 0.2,
          stepByStepHint: 'Remplacez X par 8 : Ventes = 12 + (2,5 × 8) = 12 + 20 = 32 M CDF.',
        },
        sessions: [
          {
            id: 'u3_ecm_s1',
            title: 'Séance 1 : Régression MCO, pente marginale et R² ajusté',
            durationHours: 3,
            objective: 'Interpréter rigoureusement coefficients, variance expliquée et seuil de significativité.',
            lessonBody:
              'La méthode des Moindres Carrés Ordinaires (MCO) minimise la somme des carrés des résidus. Un R² de 0,84 indique que 84 % de la variance des ventes est expliquée par le modèle ; une p-value < 0,05 prouve que l’effet n’est pas dû au hasard.',
            concreteExample:
              'En régression multiple, on préfère le R² ajusté car le R² brut augmente artificiellement dès qu’on ajoute n’importe quelle variable inutile.',
            checkQuestion: 'Pourquoi regarde-t-on le R² ajusté plutôt que le R² simple lorsqu’on ajoute des variables explicatives ?',
            checkOptions: [
              'Le R² ajusté pénalise l’ajout de variables qui n’améliorent pas réellement le pouvoir explicatif',
              'Le R² ajusté vaut toujours 100 %',
              'Le R² simple ne peut jamais dépasser 0,10',
              'Le R² ajusté ignore l’échantillon',
            ],
            correctIndex: 0,
            checkExplanation: 'Il évite le surajustement (overfitting) par empilement de variables inutiles.',
          },
          {
            id: 'u3_ecm_s2',
            title: 'Séance 2 : Pièges économétriques (Multicolinéarité & Saisonnalité)',
            durationHours: 2,
            objective: 'Éviter les prévisions faussées en séries temporelles.',
            lessonBody:
              'Deux variables explicatives quasi identiques (multicolinéarité, mesurée par le VIF) rendent les coefficients instables. Sur des données mensuelles, il faut inclure des variables indicatrices saisonnières (décembre, rentrée scolaire) avant d’extrapoler.',
            concreteExample:
              'Projeter les ventes de janvier à partir du pic de décembre sans désaisonnalisation provoque un surstock coûteux.',
            checkQuestion: 'Quel symptôme révèle une forte multicolinéarité entre deux variables explicatives ?',
            checkOptions: [
              'Un R² global élevé alors que les coefficients individuels deviennent instables ou non significatifs (VIF élevé)',
              'Une absence totale d’observations',
              'Des données toutes égales à zéro',
              'Un logiciel trop lent',
            ],
            correctIndex: 0,
            checkExplanation: 'Les deux variables se partagent la même information, brouillant l’estimation de chacune.',
          },
        ],
        quizQuestions: [
          {
            question: 'Dans Y = 20 + 3X, si la p-value associée au coefficient 3 est de 0,42 (au seuil 5 %), on conclut :',
            options: [
              'Que l’effet de X n’est pas statistiquement significatif au seuil de 5 %',
              'Que X explique 100 % de Y',
              'Que 3 est égal à 0,42',
              'Qu’il faut augmenter les prix de 42 %',
            ],
            correctIndex: 0,
            explanation: 'Une p-value > 0,05 ne permet pas de rejeter l’hypothèse nulle d’absence d’effet.',
          },
        ],
      },
      {
        id: 'u3_zlecaf_droit',
        name: 'Commerce International, ZLECAf & Rédaction de Mémoire',
        code: 'L3-INT',
        totalHours: 30,
        semester: 2,
        skillDomain: 'social',
        description:
          'Incoterms 2020, règles d’origine ZLECAf, financement du commerce extérieur et défense orale de mémoire.',
        simType: 'law_case',
        keyTopics: ['Incoterms CIF/FOB', 'ZLECAf & Règles d’origine', 'Mémoire de Licence'],
        practiceScenario: {
          roleTitle: 'Responsable Export — PME Manufacturière',
          companyContext:
            'Vous exportez vers un pays voisin membre de la ZLECAf. L’acheteur réclame l’exonération préférentielle des droits de douane.',
          taskPrompt: 'Quel document officiel prouve que vos produits respectent les critères de transformation locale ZLECAf ?',
          inputType: 'choice',
          inputLabel: 'Conformité douanière',
          options: [
            'Le Certificat d’Origine ZLECAf délivré par l’autorité douanière compétente',
            'Une facture manuscrite sans en-tête',
            'Un simple ticket de péage routier',
            'Une publicité radio',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Les préférences tarifaires de la ZLECAf s’appliquent exclusivement aux biens accompagnés d’un Certificat d’Origine conforme.',
        },
        sessions: [
          {
            id: 'u3_c3_s1',
            title: 'Séance 1 : Incoterms, Crédit Documentaire et ZLECAf',
            durationHours: 15,
            objective: 'Sécuriser les paiements et le transfert de risques à l’international.',
            lessonBody:
              'Les Incoterms (FOB, CIF, DDP) définissent exactement qui paie le transport, l’assurance et supporte le risque de perte à chaque étape. Le Crédit Documentaire (L/C) sécurise exportateur et importateur via deux banques.',
            concreteExample:
              'En FOB, le vendeur assume les risques jusqu’à l’embarquement sur le navire ; en CIF, il paie aussi le fret et l’assurance jusqu’au port de destination.',
            checkQuestion: 'Quel instrument bancaire garantit le paiement à l’exportateur contre remise de documents conformes ?',
            checkOptions: [
              'Le Crédit Documentaire (Lettre de Crédit / L/C)',
              'Un chèque postdaté non certifié',
              'Une promesse téléphonique',
              'Un bon d’achat interne',
            ],
            correctIndex: 0,
            checkExplanation: 'La L/C engage la banque émettrice dès que les documents d’expédition sont conformes.',
          },
          {
            id: 'u3_c3_s2',
            title: 'Séance 2 : Soutenance de Mémoire & Argumentation devant Jury',
            durationHours: 15,
            objective: 'Exposer sa méthodologie, ses résultats chiffrés et répondre aux objections.',
            lessonBody:
              'Une défense de mémoire réussie suit un tempo clair : contexte et problématique, démarche empirique, résultats chiffrés vérifiés, limites honnêtes et recommandations actionnables.',
            concreteExample:
              'Face à une objection du jury sur un échantillon limité, reconnaissez la limite méthodologique et expliquez comment la triangulation de sources la compense.',
            checkQuestion: 'Lorsqu’un membre du jury pointe une limite de votre étude, la meilleure posture est de :',
            checkOptions: [
              'La reconnaître avec rigueur scientifique et expliquer comment vos conclusions restent encadrées',
              'Soutenir que l’étude n’a aucune limite',
              'Changer de sujet immédiatement',
              'Couper la parole au jury',
            ],
            correctIndex: 0,
            checkExplanation: 'L’honnêteté scientifique est le signe de maturité d’un chercheur.',
          },
        ],
        quizQuestions: [
          {
            question: 'Sous l’Incoterm DDP (Delivered Duty Paid), qui supporte le dédouanement import et l’acheminement jusqu’au client ?',
            options: ['Le vendeur (exportateur)', 'Uniquement le transporteur maritime', 'La douane locale', 'L’acheteur seul'],
            correctIndex: 0,
            explanation: 'DDP représente l’obligation maximale pour le vendeur jusqu’à destination dédouanée.',
          },
        ],
      },
      {
        id: 'u3_eco_internationale',
        name: 'Économie Internationale, Change & Balance des Paiements',
        code: 'L3-ECI',
        totalHours: 10,
        semester: 2,
        skillDomain: 'economie',
        description:
          'Avantages comparatifs de Ricardo, parité des pouvoirs d’achat, balance commerciale vs financière et compétitivité hors-prix.',
        simType: 'macro_policy',
        keyTopics: ['Balance des paiements', 'Taux de change réel', 'Substitution aux importations'],
        practiceScenario: {
          roleTitle: 'Économiste Commerce Extérieur',
          companyContext:
            'Un pays exporte 12 milliards USD de minerais bruts et importe 13,5 milliards USD de biens transformés et alimentaires.',
          taskPrompt: 'Quel est le solde de sa balance commerciale (Exportations - Importations) en milliards USD ?',
          inputType: 'number',
          inputLabel: 'Solde commercial (Mds USD)',
          unit: 'Mds USD',
          expectedNumber: -1.5,
          tolerance: 0.1,
          stepByStepHint: '12 - 13,5 = -1,5 milliard USD (déficit commercial).',
        },
        sessions: [
          {
            id: 'u3_eci_s1',
            title: 'Séance 1 : Balance des Paiements et vulnérabilité aux chocs externes',
            durationHours: 5,
            objective: 'Lire compte courant, IDE (Investissements Directs Étrangers) et réserves de change.',
            lessonBody:
              'Un déficit chronique des transactions courantes exige un financement par entrées de capitaux (IDE ou emprunts) ou puise dans les réserves de change. Transformer localement les ressources améliore durablement les termes de l’échange.',
            concreteExample:
              'Exporter des câbles de cuivre ou des aliments transformés retient 3 à 5 fois plus de valeur ajoutée que l’exportation brute.',
            checkQuestion: 'Comment renforcer durablement le solde courant d’une économie importatrice nette ?',
            checkOptions: [
              'Développer la transformation industrielle locale et diversifier les exportations à forte valeur ajoutée',
              'Fermer toutes les usines locales',
              'Épuiser les réserves de change en importations de luxe',
              'Interdire la comptabilité douanière',
            ],
            correctIndex: 0,
            checkExplanation: 'La valeur ajoutée locale substitue les importations et accroît les recettes d’exportation.',
          },
          {
            id: 'u3_eci_s2',
            title: 'Séance 2 : Taux de change nominal, réel et effet J',
            durationHours: 5,
            objective: 'Comprendre pourquoi une dépréciation monétaire ne suffit pas sans offre locale.',
            lessonBody:
              'Une dépréciation renchérit immédiatement les importations ; si le pays ne produit pas de substituts locaux (élasticité d’offre faible), la facture d’importation grimpe avant que les exportations n’augmentent (courbe en J).',
            concreteExample:
              'Dévaluer sans énergie électrique fiable ni crédit PME crée surtout de l’inflation importée.',
            checkQuestion: 'Pourquoi une dépréciation monétaire échoue-t-elle à stimuler les exportations si l’offre industrielle locale est bloquée ?',
            checkOptions: [
              'Parce que les usines ne peuvent pas augmenter la production et continuent d’importer des intrants plus chers',
              'Parce que le change n’affecte jamais les prix à l’import',
              'Parce que les ports ferment automatiquement',
              'Parce que les clients refusent la qualité gratuitement',
            ],
            correctIndex: 0,
            checkExplanation: 'Sans capacité productive et logistique, le gain de compétitivité-prix reste théorique.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quels flux entrent dans le Compte Financier de la Balance des Paiements ?',
            options: [
              'Les Investissements Directs Étrangers (IDE) et investissements de portefeuille',
              'Uniquement les ventes de pain locales',
              'Les factures d’électricité des ménages',
              'Les notes d’examen universitaires',
            ],
            correctIndex: 0,
            explanation: 'Le compte financier enregistre les acquisitions d’actifs financiers et investissements directs transfrontaliers.',
          },
        ],
      },
      {
        id: 'u3_entrepreneuriat_bp',
        name: 'Entrepreneuriat Innovant & Business Plan Bancable',
        code: 'L3-ENT',
        totalHours: 10,
        semester: 2,
        skillDomain: 'economie',
        description:
          'Unit economics (CAC, LTV, Payback), plan de trésorerie mensuel sur 36 mois, dossier de crédit bancaire et levée de fonds.',
        simType: 'entrepreneurship',
        keyTopics: ['LTV / CAC', 'Besoin en Financement Initial', 'Pitch Comité de Crédit'],
        practiceScenario: {
          roleTitle: 'Fondateur EGPME — Comité d’Investissement',
          companyContext:
            'Votre service B2B coûte 120 USD pour acquérir un client (CAC). Chaque client génère 30 USD de marge brute par mois et reste en moyenne 16 mois (LTV = 480 USD).',
          taskPrompt: 'Quel est votre ratio LTV / CAC (Valeur Vie Client sur Coût d’Acquisition) ?',
          inputType: 'number',
          inputLabel: 'Ratio LTV / CAC',
          unit: '×',
          expectedNumber: 4,
          tolerance: 0.1,
          stepByStepHint: 'Divisez 480 USD (LTV) par 120 USD (CAC) = 4× (seuil sain > 3×).',
        },
        sessions: [
          {
            id: 'u3_ent_s1',
            title: 'Séance 1 : Unit Economics (LTV, CAC et Marge sur Coût Variable)',
            durationHours: 5,
            objective: 'Prouver qu’une croissance accélérée génère du cash plutôt que des pertes.',
            lessonBody:
              'Un business model sain exige un ratio LTV/CAC ≥ 3 et un remboursement du CAC inférieur à 12 mois. Si chaque nouveau client perd de l’argent, croître accélère la faillite.',
            concreteExample:
              'Réduire le taux de résiliation (churn) de 8 % à 4 % par mois double la LTV sans dépenser un franc supplémentaire en publicité.',
            checkQuestion: 'Un business plan où LTV/CAC = 0,8 indique :',
            checkOptions: [
              'Que l’entreprise dépense plus pour acquérir un client qu’il ne lui rapporte en marge brute sur sa durée de vie',
              'Une rentabilité exceptionnelle prête pour l’introduction en bourse',
              'Une exonération fiscale automatique',
              'Une absence de charges fixes',
            ],
            correctIndex: 0,
            checkExplanation: 'Sous 1×, chaque vente détruit directement de la trésorerie.',
          },
          {
            id: 'u3_ent_s2',
            title: 'Séance 2 : Dossier Bancable & Plan de Trésorerie sur 36 mois',
            durationHours: 5,
            objective: 'Convaincre un banquier ou un fonds par la cohérence financière et les sûretés.',
            lessonBody:
              'Un comité de crédit examine la capacité de remboursement (DSCR = Cash-Flow Opérationnel / Service de la Dette ≥ 1,3), l’apport personnel des fondateurs (skin in the game), le calendrier mensuel de BFR et le plan B en cas de retard de ventes de −25 %.',
            concreteExample:
              'Inclure un scénario stressé (−25 % de chiffre d’affaires) prouve la lucidité du dirigeant devant le banquier.',
            checkQuestion: 'Pourquoi une banque exige-t-elle un DSCR (Ratio de Couverture de la Dette) supérieur à 1,3 ?',
            checkOptions: [
              'Pour garder une marge de sécurité de 30 % au-delà des annuités d’emprunt en cas d’aléa',
              'Pour empêcher toute entreprise rentable d’emprunter',
              'Pour calculer le taux de TVA',
              'Pour supprimer les statuts',
            ],
            correctIndex: 0,
            checkExplanation: 'Un DSCR > 1,3 prouve que l’exploitation absorbe un ralentissement sans défaut.',
          },
        ],
        quizQuestions: [
          {
            question: 'Si CAC = 150 USD et marge mensuelle = 25 USD, quel est le délai de récupération du CAC ?',
            options: ['6 mois', '12 mois', '3 mois', '15 mois'],
            correctIndex: 0,
            explanation: '150 / 25 = 6 mois.',
          },
        ],
      },
      {
        id: 'u3_supply_chain',
        name: 'Supply Chain, Achats Stratégiques & Logistique Portuaire',
        code: 'L3-LOG',
        totalHours: 10,
        semester: 2,
        skillDomain: 'logique',
        description:
          'Modèle de Wilson (EOQ), stock de sécurité, Coût Total de Possession (TCO) et corridors logistiques.',
        simType: 'production_ro',
        keyTopics: ['Quantité Économique de Commande', 'Stock de sécurité', 'Coût Total de Possession (TCO)'],
        practiceScenario: {
          roleTitle: 'Directeur Achats & Supply Chain',
          companyContext:
            'Fournisseur A propose une machine à 100 000 USD avec 25 000 USD/an de maintenance et pièces sur 4 ans (TCO = 200 000 USD). Fournisseur B propose 115 000 USD avec 12 000 USD/an sur 4 ans (TCO = 163 000 USD).',
          taskPrompt: 'Quelle économie totale réelle réalise-t-on sur 4 ans en choisissant le TCO optimal (Fournisseur B) ?',
          inputType: 'number',
          inputLabel: 'Économie TCO (USD)',
          unit: 'USD',
          expectedNumber: 37000,
          tolerance: 100,
          stepByStepHint: '200 000 (TCO A) - 163 000 (TCO B) = 37 000 USD économisés.',
        },
        sessions: [
          {
            id: 'u3_log_s1',
            title: 'Séance 1 : Arbitrage commande / stockage (Wilson) et Stock de sécurité',
            durationHours: 5,
            objective: 'Éviter à la fois les ruptures de chaîne et le surstockage coûteux.',
            lessonBody:
              'Commander trop souvent multiplie les frais administratifs et de transport ; commander trop rarement immobilise du cash en stock et entraîne des pertes/avaries. La formule de Wilson équilibre coût de passation et coût de possession, complétée par un stock de sécurité couvrant la variabilité des délais fournisseurs.',
            concreteExample:
              'Sur un corridor portuaire où le dédouanement varie entre 10 et 18 jours, le stock de sécurité couvre ces 8 jours d’aléa pour les intrants critiques.',
            checkQuestion: 'À quoi sert le stock de sécurité dans une usine ou un entrepôt ?',
            checkOptions: [
              'Absorber les retards de livraison ou pics imprévus de demande sans arrêter les opérations',
              'Augmenter volontairement les coûts de loyer sans besoin',
              'Remplacer la comptabilité des ventes',
              'Éviter d’avoir des fournisseurs qualifiés',
            ],
            correctIndex: 0,
            checkExplanation: 'Il protège la continuité de service contre l’incertitude d’approvisionnement.',
          },
          {
            id: 'u3_log_s2',
            title: 'Séance 2 : Achats responsables et Coût Total de Possession (TCO)',
            durationHours: 5,
            objective: 'Ne jamais juger une offre uniquement sur son prix facial d’achat.',
            lessonBody:
              'Le TCO additionne prix d’achat, transport/douane, consommation énergétique, maintenance, pièces détachées, taux de rebut et valeur résiduelle. Le moins-disant facial est souvent le plus cher à l’usage.',
            concreteExample:
              'Un groupe électrogène bon marché mais gourmand en carburant coûte deux fois plus cher dès la 2e année qu’un modèle sobre.',
            checkQuestion: 'Le Coût Total de Possession (TCO) intègre :',
            checkOptions: [
              'Prix d’acquisition + fret/douane + exploitation/énergie + maintenance sur toute la durée de vie',
              'Uniquement le prix affiché sur le devis initial',
              'Uniquement les frais de publicité',
              'Uniquement le salaire du gardien',
            ],
            correctIndex: 0,
            checkExplanation: 'Le TCO mesure le coût économique complet de l’équipement de l’achat à la réforme.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi le fournisseur le moins cher à l’achat peut-il être le plus coûteux en TCO ?',
            options: [
              'En raison des pannes fréquentes, surconsommations d’énergie et retards de livraison',
              'Parce que la TVA devient négative',
              'Parce que le prix baisse chaque mois',
              'Parce qu’il livre trop vite',
            ],
            correctIndex: 0,
            explanation: 'Coûts cachés d’exploitation et arrêts de production explosent le TCO.',
          },
        ],
      },
      {
        id: 'u3_gouvernance_ethique',
        name: 'Gouvernance d’Entreprise, RSE & Éthique des Affaires',
        code: 'L3-GOU',
        totalHours: 10,
        semester: 2,
        skillDomain: 'social',
        description:
          'Rôle du Conseil d’Administration, gestion des conflits d’intérêts, conformité anti-corruption et création de valeur durable (ESG).',
        simType: 'law_case',
        keyTopics: ['Administrateurs indépendants', 'Conflits d’intérêts', 'Conformité ESG & Anti-corruption'],
        practiceScenario: {
          roleTitle: 'Membre du Comité d’Éthique & Gouvernance',
          companyContext:
            'Un directeur technique propose d’attribuer sans appel d’offres un marché de 400 000 USD à une société appartenant secrètement à son beau-frère.',
          taskPrompt: 'Quelle règle absolue de gouvernance impose l’annulation immédiate de cette procédure ?',
          inputType: 'choice',
          inputLabel: 'Règle de gouvernance',
          options: [
            'La prévention des conflits d’intérêts : déclaration obligatoire, retrait du décideur et mise en concurrence transparente',
            'L’approbation discrète tant que le contrat reste oral',
            'L’augmentation du montant pour éviter tout contrôle',
            'La suppression du Comité d’Audit',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Tout lien familial ou financier avec un fournisseur doit être déclaré par écrit et entraîne le déport immédiat du décideur.',
        },
        sessions: [
          {
            id: 'u3_gou_s1',
            title: 'Séance 1 : Architecture du Conseil d’Administration et contre-pouvoirs',
            durationHours: 5,
            objective: 'Équilibrer pouvoir exécutif du PDG et supervision indépendante.',
            lessonBody:
              'La gouvernance d’élite sépare la gestion quotidienne (DG) de la surveillance stratégique (Conseil d’Administration comportant Comité d’Audit et administrateurs indépendants). L’objectif est d’éviter l’abus de biens sociaux et le court-termisme.',
            concreteExample:
              'Une convention réglementée entre la société et son dirigeant doit être soumise à l’autorisation préalable du Conseil et au rapport spécial du commissaire aux comptes.',
            checkQuestion: 'Pourquoi intégrer des administrateurs indépendants et un Comité d’Audit au Conseil ?',
            checkOptions: [
              'Pour garantir un regard objectif, libre de liens d’intérêt avec la direction exécutive',
              'Pour retarder volontairement tous les paiements de salaires',
              'Pour remplacer les clients',
              'Pour dissimuler les résultats financiers',
            ],
            correctIndex: 0,
            checkExplanation: 'L’indépendance protège l’intérêt social de l’entreprise contre les intérêts particuliers.',
          },
          {
            id: 'u3_gou_s2',
            title: 'Séance 2 : Lutte anti-corruption, KYC et performance ESG durable',
            durationHours: 5,
            objective: 'Protéger la réputation et l’accès aux financements internationaux.',
            lessonBody:
              'Les banques et grands donneurs d’ordres internationaux exigent des procédures anti-corruption, de connaissance des tiers (KYC/KYB) et le respect des normes sociales et environnementales (ESG). La probité ouvre les marchés mondiaux.',
            concreteExample:
              'Une PME minière ou agro-industrielle certifiée sans travail des enfants et avec traçabilité financière accède à des prêts verts à taux préférentiels.',
            checkQuestion: 'Quel bénéfice économique concret procure une gouvernance propre et conforme aux standards ESG ?',
            checkOptions: [
              'Accès à des capitaux internationaux moins chers, grands contrats B2B et pérennité juridique',
              'Perte immédiate de tous les clients sérieux',
              'Suppression des audits externes',
              'Exonération de toute comptabilité',
            ],
            correctIndex: 0,
            checkExplanation: 'La confiance institutionnelle réduit la prime de risque et abaisse le coût du capital.',
          },
        ],
        quizQuestions: [
          {
            question: 'Que doit faire un dirigeant confronté à un conflit d’intérêts sur un marché fournisseur ?',
            options: [
              'Le déclarer formellement et s’abstenir de toute participation à l’évaluation et au vote',
              'Signer le contrat au plus vite sans procès-verbal',
              'Cacher le lien familial aux auditeurs',
              'Facturer des frais personnels à l’entreprise',
            ],
            correctIndex: 0,
            explanation: 'Transparence et déport (abstention) préservent la légalité et l’équité.',
          },
        ],
      },
      {
        id: 'u3_memoire_l3',
        name: 'Séminaire de Mémoire L3, Recherche Empirique & Rhétorique',
        code: 'L3-MEM',
        totalHours: 10,
        semester: 2,
        skillDomain: 'langage',
        description:
          'De la question de recherche à la soutenance : état de l’art, hypothèses testables, collecte de terrain et prise de parole devant jury.',
        simType: 'thesis_defense',
        keyTopics: ['Problématique scientifique', 'Hypothèses réfutables', 'Art de la soutenance'],
        practiceScenario: {
          roleTitle: 'Candidat au Mémoire de Licence 3',
          companyContext:
            'Vous avez rédigé un thème trop flou : "Les entreprises en RDC". Votre directeur de mémoire exige une problématique précise, mesurable et limitée dans le temps et l’espace.',
          taskPrompt: 'Quelle formulation constitue une véritable problématique scientifique de Licence 3 ?',
          inputType: 'choice',
          inputLabel: 'Problématique retenue',
          options: [
            'Dans quelle mesure l’adoption du SYSCOHADA révisé et du contrôle interne améliore-t-elle l’accès au crédit bancaire des PME commerciales de Kinshasa (2022–2025) ?',
            'Pourquoi tout va mal ou bien dans le monde des affaires ?',
            'Histoire générale de l’argent depuis l’Antiquité',
            'Liste des 50 magasins du quartier sans question précise',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Une bonne problématique relie deux variables mesurables (cause/mécanisme et effet) sur un terrain délimité et une période précise.',
        },
        sessions: [
          {
            id: 'u3_mem_s1',
            title: 'Séance 1 : Architecture du mémoire (IMRAD / Théorie + Empirie)',
            durationHours: 5,
            objective: 'Structurer revue de littérature, méthodologie et analyse des résultats.',
            lessonBody:
              'Un mémoire solide ne juxtapose pas des résumés de livres : il pose une question centrale, confronte les auteurs clés, présente un terrain d’observation chiffré (bilan, enquête, entretiens) et teste ses hypothèses sans manipuler les chiffres.',
            concreteExample:
              'Même si une hypothèse est infirmée par vos données de terrain, l’expliquer rigoureusement valorise votre honnêteté scientifique.',
            checkQuestion: 'Que doit-on faire si les données collectées sur le terrain contredisent votre hypothèse initiale ?',
            checkOptions: [
              'Rapporter fidèlement le résultat réel et en analyser les causes économiques ou organisationnelles',
              'Modifier les questionnaires pour forcer le résultat espéré',
              'Supprimer le chapitre des résultats',
              'Citer un auteur fictif',
            ],
            correctIndex: 0,
            checkExplanation: 'Falsifier des données détruit la crédibilité ; expliquer un résultat inattendu fait progresser la science.',
          },
          {
            id: 'u3_mem_s2',
            title: 'Séance 2 : Soutenance orale percutante & Gestion des objections',
            durationHours: 5,
            objective: 'Maîtriser le temps de parole (10 minutes) et les questions imprévues.',
            lessonBody:
              'On ne lit jamais son mémoire mot à mot en soutenance. On présente l’essentiel (problème, méthode, 3 chiffres majeurs, recommandations applicables), puis on écoute chaque question du jury jusqu’au bout avant de répondre calmement, preuve à l’appui.',
            concreteExample:
              'Structurer ses réponses en 3 points : accord/clarification, argument chiffré issu du mémoire, ouverture concrète.',
            checkQuestion: 'Durant une soutenance orale, la règle d’or de la présentation est de :',
            checkOptions: [
              'Synthétiser problématique, méthode, résultats clés et limites avec maîtrise du temps sans lire ses feuilles',
              'Lire à toute vitesse les 60 pages du document',
              'Éviter de donner le moindre chiffre d’enquête',
              'Répondre agressivement aux remarques des professeurs',
            ],
            correctIndex: 0,
            checkExplanation: 'La maîtrise synthétique et le sang-froid convainquent le jury.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quels éléments définissent une problématique de mémoire de qualité ?',
            options: [
              'Une question précise reliant variables mesurables, terrain concret et horizon temporel défini',
              'Un titre vague d’un seul mot sans question',
              'Un copier-coller d’encyclopédie sans terrain',
              'Une opinion personnelle sans données',
            ],
            correctIndex: 0,
            explanation: 'Précision conceptuelle et ancrage empirique guident toute la recherche.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_u3',
      typeLabel: 'Projet Tutoré L3 & Mémoire',
      title: 'Audit Complet & Stratégie d’Expansion ZLECAf d’une Entreprise',
      location: 'Salle de Soutenance & Cabinet Conseil',
      description: 'Auditer les risques, valoriser la société et défendre son plan d’exportation.',
      situation:
        'Une entreprise agro-industrielle réalisant 150 M CDF d’EBITDA avec 200 M de dette nette souhaite s’étendre sur deux marchés voisins ZLECAf mais souffre de faiblesses de contrôle interne.',
      tasks: [
        'Estimer sa valeur des capitaux propres sur un multiple prudent de 5× EBITDA.',
        'Corriger une faille de séparation des tâches en trésorerie.',
        'Préparer votre argumentaire de soutenance de Licence 3.',
      ],
      reflectionPrompt: 'Présentez votre synthèse de mémoire L3 :',
    },
    passageExamQuestions: [
      {
        question: 'Une société affiche EBITDA = 80 M, multiple = 4×, dette nette = 70 M. Valeur des capitaux propres ?',
        options: ['250 M', '390 M', '320 M', '150 M'],
        correctIndex: 0,
        explanation: 'EV = 320 M ; Equity = 320 M - 70 M = 250 M.',
        difficulty: 'avance',
      },
      {
        question: 'Quel mécanisme sécurise un exportateur face au risque d’impayé d’un acheteur étranger ?',
        options: ['Le Crédit Documentaire irrévocable et confirmé', 'La facture proforma simple', 'L’envoi sans contrat', 'La remise d’espèce non déclarée'],
        correctIndex: 0,
        explanation: 'La banque confirmatrice garantit le règlement contre documents conformes.',
        difficulty: 'intermediaire',
      },
      {
        question: 'L’auditeur interne rattache hiérarchiquement ses rapports de risque :',
        options: [
          'À la Direction Générale et au Comité d’Audit pour garantir son indépendance',
          'Au magasinier qu’il contrôle',
          'Aux concurrents directs',
          'À aucun responsable',
        ],
        correctIndex: 0,
        explanation: 'L’indépendance rattache l’audit au plus haut organe de gouvernance.',
        difficulty: 'base',
      },
      {
        question: 'Les 5 Forces de Porter évaluent principalement :',
        options: [
          'L’attractivité structurelle et l’intensité concurrentielle d’une industrie',
          'La température des bureaux',
          'Le nombre de pages du code fiscal',
          'La vitesse d’impression des billets',
        ],
        correctIndex: 0,
        explanation: 'Porter mesure les pressions qui déterminent la rentabilité potentielle d’un secteur.',
        difficulty: 'base',
      },
      {
        question: 'Selon le MEDAF, si Rf = 4 %, Rm = 12 % et β = 1,25, quel est le rendement exigé ?',
        options: ['14 %', '16 %', '10 %', '8 %'],
        correctIndex: 0,
        explanation: '4 + 1,25 × (12 − 4) = 4 + 10 = 14 %.',
        difficulty: 'avance',
      },
      {
        question: 'Dans un pacte d’associés OHADA, la clause de tag-along protège principalement :',
        options: [
          'Les associés minoritaires en leur donnant le droit de sortir au même prix que le majoritaire',
          'Uniquement les banques sans participation',
          'Les fournisseurs de fournitures de bureau',
          'L’exonération de tout impôt',
        ],
        correctIndex: 0,
        explanation: 'Le droit de sortie conjointe empêche que le minoritaire soit abandonné sous un nouvel actionnaire.',
        difficulty: 'intermediaire',
      },
    ],
  },
  {
    id: 'stage_m_prof',
    order: 14,
    title: 'Master — Ingénierie Financière, IA & Politiques Publiques',
    subtitle: 'Programme Master [Proposition / À valider] (S1 & S2 — 10 cours) · Défense devant Jury IA',
    category: 'universite',
    ageLabel: '22 - 23 ans',
    nextAge: 24,
    years: '22 - 23 ans · Master d’Élite AEHS',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Prof. Tshisekedi · École Supérieure de Stratégie AEHS',
    totalHours: 160,
    hasJuryDefense: true,
    juryTitle: 'Soutenance de Mémoire de Master — Jury en Direct',
    juryTopicPrompt:
      'Vous soutenez votre mémoire de Master sur une opération de restructuration M&A ou un plan national d’industrialisation et de souveraineté budgétaire.',
    iqTimerSeconds: 45,
    description:
      '[Proposition / À valider avec le programme officiel] Formation des stratèges, financiers et futurs décideurs publics (10 cours avancés sur 2 semestres) : ingénierie financière & LBO/M&A, modélisation DCF, trésorerie groupe, régulation Bâle III/AML, transformation IA, macroéconomie d’État & BCC, financement de projets PPP, fiscalité internationale, évaluation des politiques publiques et mémoire de Master.',
    milestoneTitle: 'Diplôme de Master — Stratégie, Finance & État',
    courses: [
      {
        id: 'm_ingenierie_ma',
        name: 'Ingénierie Financière, LBO & Fusions-Acquisitions (M&A)',
        code: 'MAS-FIN',
        totalHours: 35,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Structuration de levées de fonds, effet de levier (LBO), synergies d’acquisition et due diligence complète.',
        simType: 'finance',
        keyTopics: ['Effet de levier financier', 'Synergies M&A', 'Due Diligence'],
        practiceScenario: {
          roleTitle: 'Directeur M&A — Banque d’Affaires',
          companyContext:
            'Un fonds rachète une entreprise industrielle pour 500 M CDF en apportant 200 M CDF en fonds propres et 300 M CDF par dette senior à 8 % d’intérêt annuel.',
          taskPrompt: 'Si l’entreprise génère 90 M CDF de résultat opérationnel (EBIT) la 1re année et paie 24 M d’intérêts (sans impôt simplifié), quel est le rendement avant impôt sur fonds propres (ROE) ?',
          inputType: 'number',
          inputLabel: 'ROE avant impôt (%)',
          unit: '%',
          expectedNumber: 33,
          tolerance: 1,
          stepByStepHint:
            'Bénéfice après intérêts = 90 - 24 = 66 M CDF. Divisez 66 M par les fonds propres investis (200 M) × 100 = 33 %.',
        },
        sessions: [
          {
            id: 'm_c1_s1',
            title: 'Séance 1 : Effet de levier positif vs effet de massue',
            durationHours: 18,
            objective: 'Maîtriser le risque de la dette dans les acquisitions.',
            lessonBody:
              'L’effet de levier amplifie la rentabilité des fonds propres tant que la rentabilité économique (ROCE) dépasse le coût de la dette. Si la conjoncture se retourne et que ROCE < taux d’intérêt, l’effet devient un effet de massue qui détruit les fonds propres.',
            concreteExample:
              'Emprunter à 8 % pour investir dans un actif qui rapporte 18 % dope le ROE ; emprunter à 18 % pour un actif à 7 % mène au défaut.',
            checkQuestion: 'Quand l’endettement améliore-t-il mathématiquement la rentabilité des actionnaires ?',
            checkOptions: [
              'Lorsque la rentabilité économique de l’actif est supérieure au taux d’intérêt de la dette',
              'Lorsque les taux d’intérêt dépassent 50 %',
              'Lorsque l’entreprise n’a aucun chiffre d’affaires',
              'Dans tous les cas sans exception',
            ],
            correctIndex: 0,
            checkExplanation: 'ROCE > Coût de la dette => levier positif.',
          },
          {
            id: 'm_c1_s2',
            title: 'Séance 2 : Due Diligence Financière, Fiscale & Juridique',
            durationHours: 17,
            objective: 'Débusquer les passifs cachés avant de signer un rachat.',
            lessonBody:
              'Avant de racheter une société, l’équipe M&A vérifie la qualité des bénéfices (QoE), les litiges fiscaux ou sociaux latents, les contrats clients transférables et impose des garanties d’actif et de passif (GAP).',
            concreteExample:
              'Un redressement fiscal latent non provisionné vient directement réduire le prix d’acquisition payé au vendeur.',
            checkQuestion: 'À quoi sert une Garantie d’Actif et de Passif (GAP) lors d’un rachat d’entreprise ?',
            checkOptions: [
              'Protéger l’acheteur si des dettes antérieures cachées apparaissent après la vente',
              'Garantir l’absence totale de concurrents pendant 50 ans',
              'Éviter d’enregistrer l’opération',
              'Remplacer les statuts de la société',
            ],
            correctIndex: 0,
            checkExplanation: 'La GAP indemnise l’acquéreur en cas de passif caché antérieur à la cession.',
          },
        ],
        quizQuestions: [
          {
            question: 'ROCE = 14 %, coût de la dette après impôt = 9 %. L’effet de levier est :',
            options: ['Positif (amplifie le ROE)', 'Négatif (effet de massue)', 'Nul', 'Impossible à calculer'],
            correctIndex: 0,
            explanation: '14 % > 9 % crée un différentiel favorable aux fonds propres.',
          },
        ],
      },
      {
        id: 'm_ia_transfo',
        name: 'Transformation Digitale, Data & IA Stratégique en Entreprise',
        code: 'MAS-IA',
        totalHours: 30,
        semester: 1,
        skillDomain: 'logique',
        description:
          'Intégrer l’automatisation, l’analyse prédictive et la gouvernance des données dans une organisation réelle.',
        simType: 'bureau_excel',
        keyTopics: ['ROI d’un projet Data/IA', 'Automatisation des processus', 'Souveraineté des données'],
        practiceScenario: {
          roleTitle: 'Chief Digital & Strategy Officer',
          companyContext:
            'Un projet d’automatisation de facturation et prévision des stocks coûte 24 000 000 CDF la 1re année et économise 3 000 000 CDF par mois en pertes et erreurs.',
          taskPrompt: 'En combien de mois l’investissement est-il intégralement amorti (Payback) ?',
          inputType: 'number',
          inputLabel: 'Délai de récupération (mois)',
          unit: 'mois',
          expectedNumber: 8,
          tolerance: 0.5,
          stepByStepHint:
            'Divisez le coût total du projet (24 000 000) par l’économie mensuelle générée (3 000 000) = 8 mois.',
        },
        sessions: [
          {
            id: 'm_c3_s1',
            title: 'Séance 1 : Piloter par la donnée fiable et le ROI technologique',
            durationHours: 15,
            objective: 'Évaluer la rentabilité concrète des outils numériques.',
            lessonBody:
              'La technologie n’est jamais une mode : elle doit réduire les délais, fiabiliser la traçabilité financière ou augmenter la rétention client, avec un délai de récupération (Payback) mesuré.',
            concreteExample:
              'Digitaliser les bons de commande supprime les doublons de paiement et accélère la clôture comptable mensuelle de 15 jours à 48 heures.',
            checkQuestion: 'Avant de déployer un outil d’IA dans une entreprise, quelle condition préalable est indispensable ?',
            checkOptions: [
              'Disposer de données propres, structurées et gouvernées avec un objectif métier précis',
              'Supprimer tous les contrôles humains',
              'Acheter le logiciel le plus cher sans cahier des charges',
              'Effacer les archives comptables',
            ],
            correctIndex: 0,
            checkExplanation: 'Une IA nourrie de données incohérentes produit des erreurs à grande vitesse.',
          },
          {
            id: 'm_c3_s2',
            title: 'Séance 2 : Cybersécurité et souveraineté numérique des organisations',
            durationHours: 15,
            objective: 'Protéger les actifs informationnels stratégiques.',
            lessonBody:
              'Les données clients, brevets industriels et registres publics constituent un capital critique. Chiffrement, sauvegarde redondante et contrôle d’accès strict sont indispensables.',
            concreteExample:
              'Exiger l’authentification forte et des sauvegardes hors ligne protège contre les rançongiciels.',
            checkQuestion: 'Pourquoi le contrôle d’accès par moindre privilège protège-t-il l’entreprise ?',
            checkOptions: [
              'Chaque collaborateur accède uniquement aux données nécessaires à sa mission',
              'Tout le monde partage le même mot de passe administrateur',
              'Les serveurs restent ouverts sans authentification',
              'Les sauvegardes sont désactivées',
            ],
            correctIndex: 0,
            checkExplanation: 'Le moindre privilège limite la surface d’attaque interne et externe.',
          },
        ],
        quizQuestions: [
          {
            question: 'Un logiciel coûte 18 M CDF et économise 2 M CDF/mois. Quel est son payback ?',
            options: ['9 mois', '18 mois', '6 mois', '12 mois'],
            correctIndex: 0,
            explanation: '18 / 2 = 9 mois.',
          },
        ],
      },
      {
        id: 'm_modelisation_dcf',
        name: 'Modélisation Financière Avancée, CMPC (WACC) & DCF',
        code: 'MAS-DCF',
        totalHours: 7,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Coût Moyen Pondéré du Capital (WACC), Free Cash Flow to Firm (FCFF), valeur terminale Gordon-Shapiro et table de sensibilité.',
        simType: 'finance',
        keyTopics: ['Calcul du WACC', 'Free Cash Flow (FCFF)', 'Valeur Terminale Gordon-Shapiro'],
        practiceScenario: {
          roleTitle: 'Senior Financial Modeler — Corporate Finance',
          companyContext:
            'Une entreprise est financée à 60 % par fonds propres (coût Ke = 15 %) et 40 % par dette (coût Kd avant impôt = 10 %, taux d’impôt IS = 30 %, donc Kd net = 7 %).',
          taskPrompt: 'Quel est le Coût Moyen Pondéré du Capital (WACC) en % ?',
          inputType: 'number',
          inputLabel: 'WACC (%)',
          unit: '%',
          expectedNumber: 11.8,
          tolerance: 0.2,
          stepByStepHint: '(0,60 × 15 %) + (0,40 × 10 % × (1 - 0,30)) = 9 % + 2,8 % = 11,8 %.',
        },
        sessions: [
          {
            id: 'm_dcf_s1',
            title: 'Séance 1 : Bouclage du WACC et bouclier fiscal de la dette',
            durationHours: 4,
            objective: 'Pondérer correctement capitaux propres et dette nette aux valeurs de marché.',
            lessonBody:
              'Le WACC reflète l’exigence moyenne de tous les apporteurs de capitaux : WACC = (E/V)×Ke + (D/V)×Kd×(1 − T). Parce que les intérêts sont fiscalement déductibles, l’État subventionne partiellement le coût de la dette via le bouclier fiscal (1 − T).',
            concreteExample:
              'Utiliser les poids comptables au lieu des valeurs de marché sous-estime souvent le poids des fonds propres sur une société en forte croissance.',
            checkQuestion: 'Pourquoi multiplie-t-on le coût de la dette Kd par (1 − Taux d’impôt) dans la formule du WACC ?',
            checkOptions: [
              'Parce que les intérêts d’emprunt sont déductibles du bénéfice imposable (économie d’impôt)',
              'Parce que les banques remboursent la TVA',
              'Parce que les actionnaires ne paient jamais de dividendes',
              'Parce que le capital social est gratuit',
            ],
            correctIndex: 0,
            checkExplanation: 'La déductibilité fiscale des charges financières réduit le coût effectif de la dette.',
          },
          {
            id: 'm_dcf_s2',
            title: 'Séance 2 : Free Cash Flow (FCFF) et Valeur Terminale',
            durationHours: 3,
            objective: 'Projeter la trésorerie disponible et éviter l’illusion d’une croissance perpétuelle irréaliste.',
            lessonBody:
              'FCFF = EBIT×(1 − T) + Dotations aux amortissements − CAPEX − Variation du BFR. Au-delà de l’horizon explicite (5 ans), la Valeur Terminale vaut FCF_N+1 / (WACC − g), où g (croissance perpétuelle) ne doit jamais dépasser la croissance nominale du PIB à long terme.',
            concreteExample:
              'Avec FCF_6 = 22 M, WACC = 12 % et g = 2 %, Valeur Terminale en année 5 = 22 / (0,12 − 0,02) = 220 M.',
            checkQuestion: 'Dans la formule de Gordon-Shapiro VT = FCF/(WACC − g), quelle règle borne le taux g ?',
            checkOptions: [
              'g doit rester inférieur au WACC et cohérent avec la croissance économique de long terme (2–3 %)',
              'g doit dépasser 50 % par an',
              'g est toujours égal au WACC',
              'g doit égaler le taux de TVA',
            ],
            correctIndex: 0,
            checkExplanation: 'Si g ≥ WACC, l’entreprise aurait mathématiquement une valeur infinie ou négative, ce qui est absurde.',
          },
        ],
        quizQuestions: [
          {
            question: 'Un actif génère un FCF perpétuel initial de 30 M l’an prochain, WACC = 12 %, g = 2 %. Valeur actuelle ?',
            options: ['300 M', '250 M', '360 M', '210 M'],
            correctIndex: 0,
            explanation: '30 / (0,12 − 0,02) = 30 / 0,10 = 300 M.',
          },
        ],
      },
      {
        id: 'm_tresorerie_groupe',
        name: 'Trésorerie Groupe, Cash Pooling & Risque de Change',
        code: 'MAS-TRE',
        totalHours: 7,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Centralisation de trésorerie (cash pooling), contrats à terme (forwards), options de change et gestion de liquidité multi-devises.',
        simType: 'finance',
        keyTopics: ['Cash Pooling ZBA', 'Couverture à terme (Forward)', 'Risque de change transactionnel'],
        practiceScenario: {
          roleTitle: 'Trésorier Groupe Multi-Filiales',
          companyContext:
            'Une holding détient deux filiales : Filiale A dispose de +40 M CDF d’excédent rémunéré à 2 %, tandis que Filiale B paie un découvert bancaire à 16 % sur −30 M CDF.',
          taskPrompt: 'Quel montant net reste disponible dans le compte maître centralisé après mise en place du Cash Pooling ZBA (en M CDF) ?',
          inputType: 'number',
          inputLabel: 'Position nette centralisée (M CDF)',
          unit: 'M CDF',
          expectedNumber: 10,
          tolerance: 0.5,
          stepByStepHint: '+40 M (Filiale A) - 30 M (Filiale B) = +10 M CDF nets, supprimant totalement le découvert à 16 %.',
        },
        sessions: [
          {
            id: 'm_tre_s1',
            title: 'Séance 1 : Cash Pooling et optimisation des frais financiers intra-groupe',
            durationHours: 4,
            objective: 'Éviter d’emprunter cher à la banque quand une autre filiale dort sur du cash.',
            lessonBody:
              'Le Zero Balancing Account (ZBA) remonte chaque soir les excédents des filiales vers un compte central et couvre les déficits des autres filiales par avance intra-groupe documentée (convention de trésorerie rémunérée au taux de marché).',
            concreteExample:
              'Supprimer un découvert de 30 M à 16 % fait économiser 4,8 M/an de frais financiers sans augmenter les ventes.',
            checkQuestion: 'Quel avantage immédiat procure le cash pooling dans un groupe ?',
            checkOptions: [
              'Compenser excédents et besoins entre filiales afin de réduire l’endettement bancaire extérieur',
              'Éviter toute facturation aux clients',
              'Supprimer les comptes bancaires individuels légalement',
              'Transformer les dettes en immobilisations',
            ],
            correctIndex: 0,
            checkExplanation: 'Le groupe optimise sa position nette de trésorerie avant de solliciter les banques.',
          },
          {
            id: 'm_tre_s2',
            title: 'Séance 2 : Couverture du risque de change (Forward vs Option)',
            durationHours: 3,
            objective: 'Verrouiller sa marge commerciale face aux fluctuations EUR/USD/CDF.',
            lessonBody:
              'Un contrat à terme (Forward) fixe aujourd’hui le cours de change d’un paiement futur : certitude totale, sans surprise, mais on renonce à un gain si le cours évolue favorablement. Une option d’achat/vente donne un droit sans obligation moyennant une prime.',
            concreteExample:
              'Un importateur ayant vendu en CDF un équipement payé en USD dans 90 jours fige son cours d’achat à terme pour protéger sa marge nette.',
            checkQuestion: 'Quelle différence fondamentale distingue un contrat à terme (Forward) d’une option de change ?',
            checkOptions: [
              'Le Forward est un engagement ferme des deux côtés ; l’option donne un droit (sans obligation) contre une prime',
              'Le Forward est toujours gratuit même après défaut',
              'L’option ne porte jamais sur des devises',
              'Aucune différence juridique ou financière',
            ],
            correctIndex: 0,
            checkExplanation: 'L’option protège contre la perte tout en laissant profiter d’une évolution favorable.',
          },
        ],
        quizQuestions: [
          {
            question: 'Filiale 1 : +80 M, Filiale 2 : −50 M, Filiale 3 : −10 M. Solde du compte centralisateur ZBA ?',
            options: ['+20 M', '+140 M', '−60 M', '+30 M'],
            correctIndex: 0,
            explanation: '80 − 50 − 10 = +20 M.',
          },
        ],
      },
      {
        id: 'm_regulation_bale',
        name: 'Régulation Bancaire, Bâle III & Conformité AML/CFT',
        code: 'MAS-BAL',
        totalHours: 6,
        semester: 1,
        skillDomain: 'social',
        description:
          'Ratios de fonds propres CET1 (Bâle III), liquidité LCR, actifs pondérés par les risques (RWA) et lutte anti-blanchiment (LBC/FT).',
        simType: 'law_case',
        keyTopics: ['Ratio CET1 & RWA', 'Ratio de liquidité LCR', 'Conformité KYC / AML'],
        practiceScenario: {
          roleTitle: 'Responsable Risques & Conformité Bancaire',
          companyContext:
            'Une banque commerciale détient 48 M USD de fonds propres durs (CET1) et 400 M USD d’actifs pondérés par les risques (RWA).',
          taskPrompt: 'Quel est son ratio de solvabilité CET1 (CET1 / RWA × 100) en % ?',
          inputType: 'number',
          inputLabel: 'Ratio CET1 (%)',
          unit: '%',
          expectedNumber: 12,
          tolerance: 0.2,
          stepByStepHint: '(48 / 400) × 100 = 12 % (supérieur aux planchers Bâle III avec coussin de sécurité).',
        },
        sessions: [
          {
            id: 'm_bal_s1',
            title: 'Séance 1 : Solvabilité Bâle III (CET1) et liquidité à 30 jours (LCR)',
            durationHours: 3,
            objective: 'Éviter les faillites bancaires par excès d’actifs risqués ou illiquidité.',
            lessonBody:
              'Un prêt risqué à une société non notée pèse 100 % ou 150 % en RWA, alors qu’un bon du Trésor ou dépôt banque centrale pèse 0 %. Le ratio LCR exige assez d’actifs liquides de haute qualité (HQLA) pour survivre à 30 jours de retraits massifs.',
            concreteExample:
              'Une banque très solvable sur papier peut faire faillite en 72 heures si elle manque de liquidités disponibles face à une panique de retraits.',
            checkQuestion: 'Que mesure le ratio de liquidité à court terme (LCR) imposé par Bâle III ?',
            checkOptions: [
              'La capacité d’une banque à couvrir 30 jours de sorties nettes de trésorerie en scénario de stress',
              'Le nombre d’agences ouvertes le samedi',
              'La part des frais de publicité dans le PNB',
              'Le taux de TVA bancaire',
            ],
            correctIndex: 0,
            checkExplanation: 'Le LCR prévient les crises de liquidité soudaines.',
          },
          {
            id: 'm_bal_s2',
            title: 'Séance 2 : Lutte Anti-Blanchiment (AML/LBC), KYC et Déclarations de Soupçon',
            durationHours: 3,
            objective: 'Protéger le système financier et préserver les relations de banque correspondante.',
            lessonBody:
              'Les établissements financiers doivent identifier le bénéficiaire effectif réel (UBO) derrière toute société écran, tracer l’origine licite des fonds et transmettre une Déclaration d’Opération Suspecte (DOS) confidentielle à la cellule financière (CENAREF/CRF) sans prévenir le client (interdiction de tipping-off).',
            concreteExample:
              'Fractionner volontairement 9 dépôts en espèces juste sous le seuil déclaratif (smurfing) est un indicateur majeur de blanchiment.',
            checkQuestion: 'Lorsqu’une banque soupçonne une opération de blanchiment et déclare à la cellule financière, elle doit :',
            checkOptions: [
              'Maintenir la confidentialité absolue vis-à-vis du client (interdiction de tipping-off)',
              'Téléphoner au client pour lui lire la déclaration',
              'Publier le dossier sur internet',
              'Ignorer l’opération contre commission',
            ],
            correctIndex: 0,
            checkExplanation: 'Alerter le suspect ferait disparaître les fonds avant enquête.',
          },
        ],
        quizQuestions: [
          {
            question: 'CET1 = 60 M USD, RWA = 500 M USD. Quel est le ratio CET1 ?',
            options: ['12 %', '8,3 %', '15 %', '10 %'],
            correctIndex: 0,
            explanation: '60 / 500 = 12 %.',
          },
        ],
      },
      {
        id: 'm_politiques_etat',
        name: 'Macroéconomie Publique, Budget de l’État & Banque Centrale',
        code: 'MAS-PUB',
        totalHours: 35,
        semester: 2,
        skillDomain: 'social',
        description:
          'Politique monétaire (taux directeur, réserves obligatoires), soutenabilité de la dette publique et réformes d’État.',
        simType: 'macro_policy',
        keyTopics: ['Politique monétaire BCC', 'Multiplicateur budgétaire', 'Soutenabilité de la dette'],
        practiceScenario: {
          roleTitle: 'Conseiller Macroéconomique — Ministère des Finances & Banque Centrale',
          companyContext:
            'L’inflation annuelle grimpe à 18 % en raison d’une création monétaire excessive et d’une dépréciation du change. Les investissements productifs attendent de la stabilité.',
          taskPrompt: 'Quel dosage de politique économique stabilise prioritairement les prix sans étouffer la production ?',
          inputType: 'choice',
          inputLabel: 'Policy Mix recommandé',
          options: [
            'Rester strict sur l’émission monétaire (taux directeur), assainir la dépense improductive et stimuler l’offre productive locale',
            'Imprimer deux fois plus de billets pour couvrir le déficit',
            'Supprimer toute collecte d’impôts et bloquer les ports',
            'Fermer le marché interbancaire',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Combattre l’inflation exige de maîtriser l’excès de liquidité monétaire tout en débloquant les goulets d’étranglement de l’offre locale (énergie, routes, PME).',
        },
        sessions: [
          {
            id: 'm_c2_s1',
            title: 'Séance 1 : Instruments de la Banque Centrale & Stabilité du Change',
            durationHours: 18,
            objective: 'Comprendre taux directeur, réserves obligatoires et réserves de change.',
            lessonBody:
              'La Banque Centrale pilote le coût du refinancement bancaire via son taux directeur et le coefficient de réserves obligatoires. Sa crédibilité repose sur l’indépendance opérationnelle et l’accumulation de réserves internationales issues des exportations.',
            concreteExample:
              'En relevant les réserves obligatoires sur les dépôts, la Banque Centrale réduit la liquidité spéculative qui attaque la monnaie nationale.',
            checkQuestion: 'Pourquoi la monétisation directe des déficits publics alimente-t-elle l’inflation ?',
            checkOptions: [
              'Elle injecte de la monnaie sans hausse correspondante de biens et services produits',
              'Elle augmente instantanément les usines du pays',
              'Elle diminue la quantité de billets en circulation',
              'Elle garantit une monnaie forte',
            ],
            correctIndex: 0,
            checkExplanation: 'Trop de monnaie face à une production stagnante fait monter les prix et déprécie le change.',
          },
          {
            id: 'm_c2_s2',
            title: 'Séance 2 : Qualité de la dépense publique & Dette soutenable',
            durationHours: 17,
            objective: 'Distinguer dette productive (infrastructures) et dette de consommation.',
            lessonBody:
              'Un État peut s’endetter sainement si les fonds financent des infrastructures à fort multiplicateur (énergie, routes, éducation, numérique) dont la croissance générée rembourse l’emprunt.',
            concreteExample:
              'Financer une centrale hydroélectrique réduit les coûts industriels de 40 % et élargit durablement l’assiette fiscale.',
            checkQuestion: 'À long terme, une dette publique reste soutenable lorsque :',
            checkOptions: [
              'La croissance économique et les recettes fiscales progressent plus vite que le coût de la dette',
              'On cesse de tenir la comptabilité publique',
              'On finance uniquement des dépenses courantes à crédit à taux élevé',
              'On annule l’éducation nationale',
            ],
            correctIndex: 0,
            checkExplanation: 'La règle d’or lie l’emprunt public aux investissements générateurs de croissance.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel investissement public génère le multiplicateur économique le plus durable ?',
            options: [
              'Énergie fiable, infrastructures logistiques et éducation technique',
              'Subventions non ciblées à des importations de luxe',
              'Dépenses de prestige sans entretien',
              'Blocage administratif des PME',
            ],
            correctIndex: 0,
            explanation: 'Énergie, logistique et capital humain démultiplient la productivité privée.',
          },
        ],
      },
      {
        id: 'm_project_finance_ppp',
        name: 'Financement de Projets (Project Finance) & PPP Infrastructures',
        code: 'MAS-PPP',
        totalHours: 10,
        semester: 2,
        skillDomain: 'economie',
        description:
          'Société de projet dédiée (SPV), financement sans recours, matrice de partage des risques État-privé et soutenabilité tarifaire.',
        simType: 'finance',
        keyTopics: ['SPV sans recours', 'DSCR & LLCR', 'Matrice des risques PPP'],
        practiceScenario: {
          roleTitle: 'Structureur PPP & Infrastructures — Banque de Développement',
          companyContext:
            'Une centrale solaire en SPV génère un Cash-Flow Disponible pour le Service de la Dette (CFADS) de 19,5 M USD par an pour un service annuel de la dette de 15 M USD.',
          taskPrompt: 'Calculez le DSCR (Debt Service Coverage Ratio) de ce projet.',
          inputType: 'number',
          inputLabel: 'DSCR (ratio)',
          unit: '×',
          expectedNumber: 1.3,
          tolerance: 0.05,
          stepByStepHint: 'DSCR = CFADS / Service de la dette = 19,5 / 15 = 1,30×.',
        },
        sessions: [
          {
            id: 'm_ppp_s1',
            title: 'Séance 1 : Architecture du SPV et cascade de paiements (Cash Waterfall)',
            durationHours: 5,
            objective: 'Comprendre pourquoi les prêteurs financent uniquement sur les flux futurs du projet.',
            lessonBody:
              'Contrairement au financement corporate sur bilan, le Project Finance isole l’actif dans une société dédiée (SPV). Les créanciers sont payés uniquement par les recettes du projet selon une cascade stricte : OPEX prioritaires, puis service de la dette senior, réserves DSRA, et enfin dividendes.',
            concreteExample:
              'Un contrat d’achat d’électricité long terme (PPA) avec garantie souveraine de paiement sécurise les revenus de la SPV sur 20 ans.',
            checkQuestion: 'En Project Finance, sur quelle garantie principale reposent les banques qui financent une infrastructure ?',
            checkOptions: [
              'La prévisibilité des flux de trésorerie futurs de la SPV et la solidité des contrats (EPC, O&M, PPA)',
              'Les biens personnels des étudiants du quartier',
              'L’absence de contrat écrit',
              'La revente immédiate des pylônes démontés',
            ],
            correctIndex: 0,
            checkExplanation: 'Les flux contractuels prévisibles du projet assurent le remboursement sans recours sur les sponsors.',
          },
          {
            id: 'm_ppp_s2',
            title: 'Séance 2 : Allocation optimale des risques en Partenariat Public-Privé (PPP)',
            durationHours: 5,
            objective: 'Éviter que l’État n’absorbe toutes les pertes pendant que le privé garde tous les gains.',
            lessonBody:
              'La règle d’or d’un PPP réussi : chaque risque est attribué à la partie la mieux placée pour le maîtriser au moindre coût (risque de construction et performance technique au partenaire privé ; risque d’expropriation foncière et de changement législatif discriminatoire à l’État).',
            concreteExample:
              'Si le constructeur privé dépasse son budget chantier, c’est son contrat forfaitaire EPC qui absorbe le surcoût, non le contribuable.',
            checkQuestion: 'Selon les meilleures pratiques PPP, qui doit porter le risque de dépassement de coûts de construction ?',
            checkOptions: [
              'Le consortium privé / constructeur via un contrat EPC clé en main à prix ferme',
              'Les ménages ruraux par impôt rétroactif',
              'Personne, le chantier s’arrête indéfiniment',
              'La caisse des retraites sans contrepartie',
            ],
            correctIndex: 0,
            checkExplanation: 'Le privé maîtrise l’ingénierie et les chantiers : il doit donc assumer ce risque technique.',
          },
        ],
        quizQuestions: [
          {
            question: 'Dans la cascade des flux (waterfall) d’une SPV, qui est payé avant les actionnaires ?',
            options: [
              'Les dépenses d’exploitation (OPEX) puis les prêteurs seniors et comptes de réserve',
              'Les dividendes passent avant les salaires et réparations',
              'Les frais de prestige des sponsors',
              'Aucun créancier n’est prioritaire',
            ],
            correctIndex: 0,
            explanation: 'Maintenir l’actif opérationnel et servir la dette précèdent toute distribution de dividendes.',
          },
        ],
      },
      {
        id: 'm_fiscalite_internationale',
        name: 'Droit Fiscal International, Conventions & Prix de Transfert',
        code: 'MAS-FIS',
        totalHours: 10,
        semester: 2,
        skillDomain: 'social',
        description:
          'Établissement stable, élimination des doubles impositions, principe de pleine concurrence (arm’s length) et lutte contre le transfert de bénéfices (BEPS).',
        simType: 'tax',
        keyTopics: ['Prix de transfert OCDE', 'Établissement stable', 'Retenue à la source & BEPS'],
        practiceScenario: {
          roleTitle: 'Inspecteur Fiscal Grands Groupes / Avocat Fiscaliste',
          companyContext:
            'Une filiale locale achète à sa société-mère située dans un paradis fiscal un logiciel de gestion facturé 4 M USD/an, alors que des prestataires indépendants comparables facturent 600 000 USD/an.',
          taskPrompt: 'Quel principe fiscal international fonde le redressement de l’excédent de 3,4 M USD ?',
          inputType: 'choice',
          inputLabel: 'Fondement juridique',
          options: [
            'Le principe de pleine concurrence (arm’s length) en matière de prix de transfert',
            'L’exonération de la TVA à l’export',
            'La liberté de ne jamais déposer de bilan',
            'La dépréciation linéaire des terrains',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Les transactions intra-groupes doivent être facturées au prix qu’auraient convenu deux entreprises indépendantes sur le marché.',
        },
        sessions: [
          {
            id: 'm_fis_s1',
            title: 'Séance 1 : Établissement stable et conventions de non-double imposition',
            durationHours: 5,
            objective: 'Déterminer quel État a le droit d’imposer les bénéfices transfrontaliers.',
            lessonBody:
              'Une entreprise étrangère exerçant une activité régulière via un bureau fixe, un chantier durable ou un agent dépendant dans un pays y crée un Établissement Stable, rendant ses bénéfices locaux imposables dans le pays source. Les conventions fiscales évitent ensuite que le même revenu soit taxé deux fois.',
            concreteExample:
              'Des redevances techniques payées vers l’étranger subissent souvent une retenue à la source protectrice de l’assiette nationale.',
            checkQuestion: 'Qu’est-ce qu’un Établissement Stable en droit fiscal international ?',
            checkOptions: [
              'Une installation fixe d’affaires (ou chantier/agent durable) soumettant l’entreprise étrangère à l’impôt local sur les bénéfices générés',
              'Une exonération perpétuelle de tout impôt',
              'Un compte bancaire personnel du gérant',
              'Un hôtel utilisé pour des vacances privées',
            ],
            correctIndex: 0,
            checkExplanation: 'Il ancre le droit d’imposition là où la valeur économique est physiquement créée.',
          },
          {
            id: 'm_fis_s2',
            title: 'Séance 2 : Prix de transfert et documentation anti-érosion (BEPS)',
            durationHours: 5,
            objective: 'Détecter les sur-facturations de services ou sous-facturations de matières premières.',
            lessonBody:
              'Pour éviter que les profits ne fuient vers des juridictions à fiscalité nulle, les États imposent le dossier prix de transfert (Master File & Local File) justifiant par comparables indépendants la justesse des marges, intérêts et redevances intra-groupe.',
            concreteExample:
              'Vendre du minerai brut à bas prix à une filiale commerciale offshore avant de le revendre au cours mondial transfère artificiellement la marge imposable hors du pays producteur.',
            checkQuestion: 'Le principe de pleine concurrence (arm’s length) signifie que :',
            checkOptions: [
              'Les prix entre sociétés liées doivent correspondre à ceux pratiqués entre entreprises indépendantes sur un marché libre',
              'Les filiales doivent toujours vendre à perte',
              'Seules les PME paient l’impôt sur les sociétés',
              'Les factures intra-groupes sont dispensées de justificatif',
            ],
            correctIndex: 0,
            checkExplanation: 'Il garantit une juste répartition de la base taxable entre États.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi les administrations fiscales exigent-elles une documentation des prix de transfert ?',
            options: [
              'Pour vérifier que les transactions intra-groupe respectent les prix de marché et n’érodent pas la base fiscale nationale',
              'Pour interdire tout commerce international',
              'Pour fixer le prix du pain dans les quartiers',
              'Pour supprimer les commissaires aux comptes',
            ],
            correctIndex: 0,
            explanation: 'La transparence sur les flux intra-groupes protège les recettes publiques.',
          },
        ],
      },
      {
        id: 'm_eval_politiques',
        name: 'Évaluation des Politiques Publiques & Budget-Programme',
        code: 'MAS-EVL',
        totalHours: 10,
        semester: 2,
        skillDomain: 'social',
        description:
          'Chaîne des résultats (intrants, réalisations, effets, impact), budget orienté performance et revue des dépenses publiques.',
        simType: 'macro_policy',
        keyTopics: ['Budget-Programme', 'Indicateurs d’impact vs moyens', 'Chaîne logique de réforme'],
        practiceScenario: {
          roleTitle: 'Directeur du Budget-Programme & Évaluation',
          companyContext:
            'Un ministère célèbre avoir dépensé 100 % de son budget d’achat de tablettes scolaires (10 M USD), mais aucun contrôle n’a mesuré si les élèves savent mieux lire ou calculer.',
          taskPrompt: 'Quelle confusion méthodologique commet ce rapport ministériel ?',
          inputType: 'choice',
          inputLabel: 'Diagnostic d’évaluation',
          options: [
            'Il confond exécution des moyens/réalisations (outputs) avec l’impact réel sur les apprentissages (outcomes)',
            'Il a oublié de dépenser 200 % du budget',
            'Il mesure trop précisément la lecture',
            'Il réduit la corruption en mesurant les résultats',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Acheter des tablettes est un moyen/réalisation ; la réussite aux tests de lecture et de calcul est l’impact réel de la politique.',
        },
        sessions: [
          {
            id: 'm_evl_s1',
            title: 'Séance 1 : Du budget de moyens au budget-programme orienté résultats',
            durationHours: 5,
            objective: 'Lier chaque franc public à un objectif mesurable et vérifiable.',
            lessonBody:
              'Le budget traditionnel distribue des lignes de frais (carburant, papier, missions) sans obligation de résultat. Le budget-programme rattache chaque crédit à un programme, un responsable nommé et des indicateurs de performance annuels contrôlés par le Parlement et la Cour des Comptes.',
            concreteExample:
              'Financer une route agricole se mesure par la baisse du coût de transport par tonne et le temps de trajet entre bassin de production et marché, pas seulement par les décaissements.',
            checkQuestion: 'Dans un budget-programme moderne, quel indicateur mesure réellement l’effet d’une politique routière rurale ?',
            checkOptions: [
              'La réduction du temps et du coût d’acheminement des récoltes vers les marchés',
              'Le nombre de dossiers papier imprimés au ministère',
              'La quantité d’essence consommée par les voitures de fonction',
              'La durée des discours d’inauguration',
            ],
            correctIndex: 0,
            checkExplanation: 'L’impact mesure le changement concret de bien-être économique pour les citoyens.',
          },
          {
            id: 'm_evl_s2',
            title: 'Séance 2 : Coût-Efficacité et Reallocation des Dépenses Publiques',
            durationHours: 5,
            objective: 'Éliminer les dépenses stériles pour financer l’investissement productif.',
            lessonBody:
              'Évaluer coût contre impact permet de comparer deux solutions publiques : à budget égal, laquelle crée le plus d’emplois formels, de diplômés compétents ou de mégawatts disponibles ? L’évaluation sert à réallouer courageusement.',
            concreteExample:
              'Remplacer une subvention généraliste captée par les plus aisés par des bourses ciblées et des cantines scolaires améliore l’équité à coût budgétaire moindre.',
            checkQuestion: 'Quel est le but ultime de l’évaluation des politiques publiques ?',
            checkOptions: [
              'Améliorer, réorienter ou arrêter les programmes inefficaces sur la base de preuves mesurées',
              'Publier des slogans électoraux sans chiffres',
              'Maintenir à vie tout programme inefficace',
              'Supprimer le contrôle parlementaire',
            ],
            correctIndex: 0,
            checkExplanation: 'La preuve empirique guide la bonne allocation des deniers publics.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’est-ce qu’un indicateur d’impact (outcome) par opposition à un indicateur d’intrant (input) ?',
            options: [
              'L’impact mesure la transformation réelle obtenue (ex : baisse de la mortalité ou hausse des compétences), l’intrant mesure les ressources injectées',
              'L’impact est toujours égal au budget dépensé',
              'L’intrant mesure le bonheur des citoyens',
              'Aucune différence n’existe entre les deux',
            ],
            correctIndex: 0,
            explanation: 'Ne jamais confondre l’argent dépensé (input) avec le résultat obtenu sur la société (outcome).',
          },
        ],
      },
      {
        id: 'm_memoire_master',
        name: 'Séminaire de Recherche & Mémoire de Master d’Élite',
        code: 'MAS-MEM',
        totalHours: 10,
        semester: 2,
        skillDomain: 'langage',
        description:
          'Conception d’une étude de cas stratégique ou réforme macro-financière complète, rédaction scientifique et défense devant jury mixte.',
        simType: 'thesis_defense',
        keyTopics: ['Architecture du mémoire Master', 'Triangulation financière & empirique', 'Défense face à un jury exécutif'],
        practiceScenario: {
          roleTitle: 'Candidat au Master Stratégie, Finance & État',
          companyContext:
            'Votre mémoire propose un montage combinant obligations vertes et fonds de garantie PME. Un membre du jury demande quel est votre principal risque d’exécution et comment vous le chiffrez.',
          taskPrompt: 'Quelle réponse démontre le niveau attendu d’un diplômé de Master d’élite ?',
          inputType: 'choice',
          inputLabel: 'Réponse devant le Jury Master',
          options: [
            'Quantifier le taux de défaut stressé sur les PME, montrer comment le fonds de première perte l’absorbe et fixer des covenants trimestriels',
            'Affirmer qu’il n’existe aucun risque dans votre projet',
            'Répondre que la question n’est pas dans votre plan',
            'Suggérer d’emprunter sans aucune garantie',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Un stratège Master anticipe l’échec potentiel, le chiffre en scénario de stress et prévoit le mécanisme contractuel d’atténuation.',
        },
        sessions: [
          {
            id: 'm_mem_s1',
            title: 'Séance 1 : De l’analyse descriptive à la recommandation actionnable chiffrée',
            durationHours: 5,
            objective: 'Produire un mémoire utilisable dès le lendemain par un Conseil d’Administration ou un Ministre.',
            lessonBody:
              'Un mémoire de Master n’est ni un exposé scolaire ni un vœu pieux. Chaque recommandation s’accompagne d’un budget estimatif, d’un calendrier d’exécution, d’un porteur responsable et d’indicateurs de suivi.',
            concreteExample:
              'Au lieu d’écrire « il faut améliorer la trésorerie », chiffrez l’impact d’un recul de 15 jours du DSO clients sur la libération de 45 M CDF de cash.',
            checkQuestion: 'Ce qui distingue un mémoire de Master professionnel d’une simple dissertation théorique est :',
            checkOptions: [
              'La modélisation chiffrée, l’analyse des risques et des recommandations opérationnelles budgétées',
              'La longueur exagérée de l’introduction historique',
              'L’absence totale de chiffres et de graphiques',
              'Le refus d’étudier les contraintes juridiques',
            ],
            correctIndex: 0,
            checkExplanation: 'La rigueur analytique débouche sur une feuille de route exécutable.',
          },
          {
            id: 'm_mem_s2',
            title: 'Séance 2 : Joute intellectuelle & Soutenance Master en Direct',
            durationHours: 5,
            objective: 'Défendre ses arbitrages face à des praticiens et universitaires exigeants.',
            lessonBody:
              'En soutenance Master, le jury teste votre capacité à tenir sous la contradiction : cohérence entre hypothèses DCF et réalité terrain, légalité OHADA des montages, soutenabilité budgétaire. Répondez avec précision, humilité méthodologique et autorité calme.',
            concreteExample:
              'Préparer 3 diapositives d’annexe chiffrées (sensibilité WACC, calendrier fiscal, comparables sectoriels) permet de répondre instantanément aux questions pointues.',
            checkQuestion: 'Comment réagir si un praticien du jury conteste une de vos hypothèses de marge ?',
            checkOptions: [
              'Présenter l’analyse de sensibilité montrant comment votre décision reste viable même si la marge baisse',
              'Ignorer l’objection et changer de diapositive',
              'Soutenir que la concurrence n’existe pas',
              'Abandonner votre soutenance',
            ],
            correctIndex: 0,
            checkExplanation: 'L’analyse de sensibilité transforme une objection en démonstration de maîtrise.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi intégrer systématiquement une matrice de sensibilité dans un mémoire de finance ou de politique publique ?',
            options: [
              'Pour prouver la robustesse de la décision face aux variations réalistes des hypothèses clés',
              'Pour cacher les erreurs d’addition',
              'Pour éviter d’utiliser un tableur',
              'Pour doubler le nombre de pages sans contenu',
            ],
            correctIndex: 0,
            explanation: 'Aucune prévision n’est certaine ; tester les bornes haute et basse sécurise la décision.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_m_prof',
      typeLabel: 'Projet Tutoré M&A & Stratégie',
      title: 'Structuration d’Acquisition & Redressement Industriel',
      location: 'Salle du Conseil Stratégique · Master',
      description: 'Monter un dossier complet d’acquisition avec levier maîtrisé et gouvernance digitale.',
      situation:
        'Vous dirigez la reprise d’une PME agro-industrielle de 600 M CDF de valeur (250 M de fonds propres, 350 M de dette à 9 %). Son EBIT annuel est de 100 M CDF et vous voulez intégrer la facturation digitale.',
      tasks: [
        'Vérifier si le ROCE (100/600 = 16,7 %) dépasse le coût de la dette (9 %).',
        'Énoncer 2 clauses clés de Garantie d’Actif et de Passif (GAP).',
        'Justifier l’impact sur la création d’emplois formels.',
      ],
      reflectionPrompt: 'Présentez votre mémo d’investissement Master :',
    },
    passageExamQuestions: [
      {
        question: 'Si ROCE = 16 % et taux d’intérêt de la dette = 10 %, quelle est l’orientation de l’effet de levier ?',
        options: ['Positif : la dette augmente le ROE', 'Négatif : effet de massue', 'Neutre', 'Nul'],
        correctIndex: 0,
        explanation: 'Tant que ROCE > coût de la dette, le levier amplifie la rentabilité des fonds propres.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Un projet digital coûte 36 M CDF et génère 4,5 M CDF d’économies mensuelles. Payback exact ?',
        options: ['8 mois', '12 mois', '6 mois', '9 mois'],
        correctIndex: 0,
        explanation: '36 / 4,5 = 8 mois.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Quelle politique macroéconomique combat durablement l’inflation importée ?',
        options: [
          'Maîtrise monétaire + soutien à la production locale substituable aux importations',
          'Émission monétaire illimitée',
          'Interdiction de la comptabilité',
          'Suppression des réserves de change',
        ],
        correctIndex: 0,
        explanation: 'La stabilité monétaire couplée à l’augmentation de l’offre productive nationale ancre les prix.',
        difficulty: 'avance',
      },
      {
        question: 'La Due Diligence M&A vise avant tout à :',
        options: [
          'Vérifier la réalité des flux, des contrats et détecter les passifs cachés avant le closing',
          'Choisir le logo de la fête d’inauguration',
          'Supprimer les statuts de la société',
          'Ignorer les dettes fiscales passées',
        ],
        correctIndex: 0,
        explanation: 'La due diligence protège l’acquéreur avant le transfert de propriété.',
        difficulty: 'base',
      },
      {
        question: 'Financement 50 % equity (Ke = 14 %) et 50 % dette (Kd net d’impôt = 6 %). Quel est le WACC ?',
        options: ['10 %', '20 %', '8 %', '12 %'],
        correctIndex: 0,
        explanation: '(0,5 × 14 %) + (0,5 × 6 %) = 7 % + 3 % = 10 %.',
        difficulty: 'avance',
      },
      {
        question: 'Dans un PPP, pourquoi le risque de surcoût de construction est-il affecté au consortium privé ?',
        options: [
          'Parce qu’il est le mieux placé pour maîtriser l’ingénierie et l’exécution du chantier',
          'Parce que l’État n’a aucun droit de regard',
          'Pour que le chantier ne commence jamais',
          'Pour supprimer la qualité technique',
        ],
        correctIndex: 0,
        explanation: 'Principe d’allocation optimale des risques au moindre coût.',
        difficulty: 'intermediaire',
      },
    ],
  },
  {
    id: 'stage_doc',
    order: 15,
    title: 'Doctorat (Ph.D.) — Haut Savant, Souveraineté & Thèse Suprême',
    subtitle: 'Programme Doctoral [Proposition / À valider] (S1 & S2 — 8 séminaires) · Jury Suprême IA',
    category: 'universite',
    ageLabel: '24 - 26 ans',
    nextAge: 27,
    years: '24 - 26 ans · Cycle Doctoral AEHS',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Collège des Professeurs Émérites · École Doctorale AEHS',
    totalHours: 160,
    hasJuryDefense: true,
    juryTitle: 'Soutenance de Thèse Doctorale — Jury Suprême en Direct',
    juryTopicPrompt:
      'Vous défendez votre Thèse Doctorale devant le Jury Suprême (Président, Rapporteur Scientifique, Haut Conseiller d’État) sur un modèle original de souveraineté économique, création de richesse et gouvernance.',
    iqTimerSeconds: 50,
    description:
      '[Proposition / À valider avec l’école doctorale] Le sommet académique (8 séminaires doctoraux sur 2 semestres) : épistémologie et systèmes complexes, économétrie causale & théorie des jeux, économie institutionnelle, théorie monétaire & crises, architecture d’État & souveraineté, droit constitutionnel comparé, méthodologie de publication internationale, didactique supérieure et soutenance devant le Jury Suprême.',
    milestoneTitle: 'Doctorat (Ph.D.) — Habilitation de Haut Savant',
    courses: [
      {
        id: 'doc_epistemologie',
        name: 'Épistémologie, Systèmes Complexes & Recherche Originale',
        code: 'DOC-EPI',
        totalHours: 40,
        semester: 1,
        skillDomain: 'langage',
        description:
          'Réfutabilité scientifique (Popper), causalité structurelle, conception de paradigmes nouveaux.',
        simType: 'thesis_defense',
        keyTopics: ['Réfutabilité', 'Modélisation causale', 'Contribution originale'],
        practiceScenario: {
          roleTitle: 'Doctorant Chercheur — Séminaire Doctoral',
          companyContext:
            'Un collègue formule une théorie économique si vague qu’aucune donnée statistique possible ne pourrait jamais la contredire.',
          taskPrompt: 'Selon le critère épistémologique de Karl Popper, quel défaut majeur frappe cette théorie ?',
          inputType: 'choice',
          inputLabel: 'Critique épistémologique',
          options: [
            'Elle n’est pas réfutable (non falsifiable) et sort donc du champ scientifique rigoureux',
            'Elle contient trop de chiffres précis',
            'Elle est trop courte',
            'Elle cite des données officielles',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Une proposition scientifique doit énoncer clairement quelles observations permettraient de prouver qu’elle est fausse.',
        },
        sessions: [
          {
            id: 'doc_c1_s1',
            title: 'Séance 1 : De l’érudition à la création de connaissance originale',
            durationHours: 20,
            objective: 'Formuler une thèse originale testable et non une simple compilation.',
            lessonBody:
              'Un docteur ne se contente pas de répéter les manuels existants : il identifie un angle mort dans la littérature scientifique, bâtit un modèle mathématique ou institutionnel testable et démontre sa validité empirique.',
            concreteExample:
              'Tester économétriquement l’impact d’un crédit garanti par des récépissés d’entrepôt sur la formalisation des PME rurales.',
            checkQuestion: 'Ce qui distingue une thèse doctorale d’un rapport de stage est :',
            checkOptions: [
              'L’apport d’une contribution originale, méthodologiquement rigoureuse et réfutable',
              'Uniquement la couleur de la couverture',
              'L’absence de bibliographie',
              'Le refus d’analyser les données contradictoires',
            ],
            correctIndex: 0,
            checkExplanation: 'La thèse crée un savoir nouveau vérifié.',
          },
          {
            id: 'doc_c1_s2',
            title: 'Séance 2 : Systèmes complexes, boucles de rétroaction et politiques',
            durationHours: 20,
            objective: 'Anticiper les effets de second ordre d’une loi ou d’une stratégie.',
            lessonBody:
              'Une réforme fiscale ou monétaire déclenche des adaptations des acteurs (effet de second ordre). Un grand penseur modélise non seulement l’impact immédiat, mais la réaction d’équilibre du système entier.',
            concreteExample:
              'Plafonner autoritairement un prix en dessous du coût de production réduit l’offre et crée un marché parallèle plus cher : c’est un effet pervers de second ordre.',
            checkQuestion: 'Pourquoi analyser les effets de second ordre d’une décision d’État ?',
            checkOptions: [
              'Pour anticiper les réactions des ménages et entreprises et éviter les pénuries ou fuites',
              'Pour retarder toute action publique indéfiniment',
              'Pour ignorer le budget national',
              'Pour supprimer les lois statistiques',
            ],
            correctIndex: 0,
            checkExplanation: 'La pensée systémique évite les réformes contre-productives.',
          },
        ],
        quizQuestions: [
          {
            question: 'Une politique publique qui génère une pénurie involontaire en plafonnant sous le coût marginal illustre :',
            options: [
              'Un effet de second ordre négligé par une analyse linéaire',
              'Une croissance infinie de l’offre',
              'Une baisse des coûts de transport',
              'La disparition des besoins',
            ],
            correctIndex: 0,
            explanation: 'Ignorer les incitations des producteurs provoque le rationnement.',
          },
        ],
      },
      {
        id: 'doc_econometrie',
        name: 'Économétrie Avancée & Modélisation Décisionnelle',
        code: 'DOC-MOD',
        totalHours: 40,
        semester: 1,
        skillDomain: 'logique',
        description:
          'Régression multivariée, variables instrumentales, biais d’endogénéité et décision sous incertitude.',
        simType: 'survey_stats',
        keyTopics: ['Biais d’endogénéité', 'R² ajusté & p-value', 'Inférence causale'],
        practiceScenario: {
          roleTitle: 'Économètre Senior — Modélisation de Politique Publique',
          companyContext:
            'Une régression montre que les villes ayant plus de policiers ont aussi plus de délits enregistrés. Un commentateur en conclut que la police crée le crime.',
          taskPrompt: 'Quel biais économétrique classique explique ce résultat apparent ?',
          inputType: 'choice',
          inputLabel: 'Diagnostic économétrique',
          options: [
            'La causalité inverse / endogénéité (l’État affecte davantage d’effectifs là où l’insécurité préexistait)',
            'Une erreur d’addition sur les pourcentages',
            'L’absence de clavier numérique',
            'La linéarité parfaite de l’offre',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Lorsque la variable explicative dépend elle-même du problème étudié, on a un biais de causalité inverse (endogénéité).',
        },
        sessions: [
          {
            id: 'doc_c2_s1',
            title: 'Séance 1 : Inférence causale et lutte contre l’endogénéité',
            durationHours: 20,
            objective: 'Isoler le vrai effet d’une réforme grâce aux variables instrumentales ou différences-en-différences.',
            lessonBody:
              'Observer deux variables corrélées ne suffit jamais en sciences sociales. Les méthodes quasi-expérimentales (Diff-in-Diff, variables instrumentales) comparent un groupe traité à un groupe témoin crédible.',
            concreteExample:
              'Comparer la croissance des PME dans deux provinces similaires avant et après l’ouverture d’un guichet unique numérique dans une seule d’entre elles.',
            checkQuestion: 'La méthode des différences-en-différences compare :',
            checkOptions: [
              'L’évolution avant/après d’un groupe traité par rapport à un groupe témoin comparable',
              'Uniquement deux chiffres aléatoires sans groupe témoin',
              'Deux bilans de la même journée',
              'Les noms des dirigeants',
            ],
            correctIndex: 0,
            checkExplanation: 'Diff-in-Diff neutralise les tendances macroéconomiques communes.',
          },
          {
            id: 'doc_c2_s2',
            title: 'Séance 2 : Théorie des jeux & Négociations stratégiques',
            durationHours: 20,
            objective: 'Modéliser les équilibres de Nash dans la concurrence et la diplomatie.',
            lessonBody:
              'Dans une négociation commerciale ou diplomatique, chaque camp anticipe la riposte de l’autre. Transformer un dilemme du prisonnier destructeur en coopération stable exige des engagements crédibles et vérifiables.',
            concreteExample:
              'Des traités commerciaux avec mécanisme d’arbitrage rapide rendent la tricherie coûteuse et stabilisent la coopération.',
            checkQuestion: 'Un équilibre de Nash décrit une situation où :',
            checkOptions: [
              'Aucun acteur n’a intérêt à modifier unilatéralement sa stratégie étant donné celle des autres',
              'Tous les acteurs ignorent leurs intérêts',
              'Les prix sont toujours nuls',
              'Une seule entreprise existe sans clients',
            ],
            correctIndex: 0,
            checkExplanation: 'C’est le point fixe stratégique de la théorie des jeux.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pour prouver l’impact causal d’une politique publique face au biais de sélection, l’économètre utilise notamment :',
            options: [
              'Un groupe témoin et la méthode différences-en-différences',
              'Une opinion non vérifiée',
              'La suppression des valeurs aberrantes sans trace',
              'La répétition d’un slogan',
            ],
            correctIndex: 0,
            explanation: 'Le contrefactuel robuste fonde la preuve causale.',
          },
        ],
      },
      {
        id: 'doc_eco_institutionnelle',
        name: 'Économie Institutionnelle, Droits de Propriété & Développement',
        code: 'DOC-INS',
        totalHours: 5,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Coûts de transaction (Coase), institutions inclusives vs extractives (Acemoglu-Robinson), sécurité foncière et formalisation.',
        simType: 'macro_policy',
        keyTopics: ['Coûts de transaction (Coase)', 'Institutions inclusives (North/Acemoglu)', 'Sécurité juridique des contrats'],
        practiceScenario: {
          roleTitle: 'Chercheur en Économie Institutionnelle',
          companyContext:
            'Deux régions ont des dotations minières et agricoles similaires. La région A protège les titres fonciers, exécute rapidement les contrats commerciaux et ouvre les marchés ; la région B laisse les règles arbitraires.',
          taskPrompt: 'Pourquoi l’investissement productif privé décolle-t-il durablement dans la région A selon Douglass North ?',
          inputType: 'choice',
          inputLabel: 'Analyse institutionnelle',
          options: [
            'La sécurité des droits de propriété et l’impartialité judiciaire abaissent les coûts de transaction et allongent l’horizon d’investissement',
            'Parce que les routes poussent sans budget',
            'Parce que les contrats oraux suffisent pour les usines de 50 M USD',
            'Parce que les taxes changent chaque matin',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Des institutions prévisibles réduisent la prime d’incertitude, libèrent le crédit garanti par titres et encouragent l’innovation.',
        },
        sessions: [
          {
            id: 'doc_ins_s1',
            title: 'Séance 1 : Coûts de transaction et théorie des droits de propriété',
            durationHours: 3,
            objective: 'Relier l’efficacité des tribunaux et cadastres à la croissance du PIB.',
            lessonBody:
              'Selon Ronald Coase et Douglass North, les marchés ne fonctionnent pas sans friction : chercher l’information, négocier, surveiller et faire respecter un contrat coûte cher. Des institutions transparentes réduisent ces coûts et permettent aux PME de dépasser le cercle familial.',
            concreteExample:
              'Un titre foncier numérique incontestable transforme un terrain dormant en collatéral bancable pour financer une unité de transformation.',
            checkQuestion: 'Pourquoi la formalisation des titres de propriété stimule-t-elle le financement bancaire des PME ?',
            checkOptions: [
              'Elle crée des garanties réelles vérifiables réduisant le risque et le taux d’intérêt exigé',
              'Elle empêche la banque de récupérer ses créances',
              'Elle supprime les intérêts bancaires par magie',
              'Elle détruit la valeur des terrains',
            ],
            correctIndex: 0,
            checkExplanation: 'La traçabilité juridique sécurise le crédit à long terme.',
          },
          {
            id: 'doc_ins_s2',
            title: 'Séance 2 : Institutions inclusives vs institutions extractives',
            durationHours: 2,
            objective: 'Comprendre les déterminants politiques de la prospérité de long terme.',
            lessonBody:
              'Les institutions extractives concentrent les rentes sur un cercle fermé et découragent l’entrée de nouveaux entrepreneurs. Les institutions inclusives garantissent l’État de droit, l’égalité fiscale, l’éducation de masse et la concurrence loyale — moteurs de l’enrichissement collectif.',
            concreteExample:
              'Un guichet unique d’immatriculation en 48 heures à coût fixe supprime la barrière administrative qui protégeait des monopoles rentiers.',
            checkQuestion: 'Qu’est-ce qui caractérise une institution économique inclusive ?',
            checkOptions: [
              'L’accès ouvert et équitable aux marchés, à la propriété protégée, au crédit et à l’éducation pour tous les talents',
              'Le monopole perpétuel accordé sans concurrence à un groupe privilégié',
              'L’arbitraire fiscal selon les relations personnelles',
              'La fermeture des tribunaux de commerce',
            ],
            correctIndex: 0,
            checkExplanation: 'L’inclusion libère le potentiel entrepreneurial de toute la population.',
          },
        ],
        quizQuestions: [
          {
            question: 'Selon Douglass North, les institutions constituent :',
            options: [
              'Les règles formelles et informelles du jeu économique qui structurent les incitations humaines',
              'Uniquement les bâtiments physiques en béton',
              'Le prix ponctuel d’une marchandise',
              'Une méthode de comptabilité analytique',
            ],
            correctIndex: 0,
            explanation: 'Lois, justice, normes et contrats définissent les incitations à produire ou à capter des rentes.',
          },
        ],
      },
      {
        id: 'doc_theorie_monetaire',
        name: 'Théorie Monétaire Approfondie & Crises Financières',
        code: 'DOC-MON',
        totalHours: 5,
        semester: 1,
        skillDomain: 'economie',
        description:
          'Règle de Taylor, anticipation d’inflation, crises bancaires/de change (Krugman/Minsky) et stratégie de dédollarisation crédible.',
        simType: 'macro_policy',
        keyTopics: ['Règle de Taylor', 'Instabilité financière (Minsky)', 'Dédollarisation crédible'],
        practiceScenario: {
          roleTitle: 'Membre Senior — Comité Scientifique Monétaire',
          companyContext:
            'Dans une économie fortement dollarisée (75 % des dépôts en devises), un décret brutal interdit du jour au lendemain l’usage de toute devise sans stabiliser l’inflation ni offrir d’épargne rémunératrice en monnaie nationale.',
          taskPrompt: 'Quel effet de second ordre immédiat provoque cette dédollarisation coercitive sans crédibilité ?',
          inputType: 'choice',
          inputLabel: 'Prévision monétaire',
          options: [
            'Une fuite des dépôts hors du système bancaire formel et l’émergence d’un marché parallèle de change',
            'Une multiplication immédiate de la confiance dans le billet national',
            'Une baisse automatique de l’inflation à 0 %',
            'Une hausse de 100 % des réserves bancaires formelles',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'La monnaie repose sur la confiance : la dédollarisation durable passe par une inflation faible, des taux réels positifs en monnaie locale et la discipline budgétaire, non par la seule contrainte.',
        },
        sessions: [
          {
            id: 'doc_mon_s1',
            title: 'Séance 1 : Crédibilité monétaire, règle de Taylor et ancrage des anticipations',
            durationHours: 3,
            objective: 'Comprendre comment la banque centrale oriente les anticipations d’inflation.',
            lessonBody:
              'La règle de Taylor relie le taux directeur à l’écart d’inflation et à l’écart de production. Plus la banque centrale est crédible (indépendante et transparente), moins il coûte de croissance pour juguler une poussée inflationniste grâce à l’ancrage des anticipations.',
            concreteExample:
              'Un taux d’intérêt directeur réel positif (taux nominal supérieur à l’inflation anticipée) rend attractive la détention d’épargne en monnaie nationale.',
            checkQuestion: 'Pourquoi la dédollarisation réussie exige-t-elle d’abord la maîtrise durable de l’inflation et du déficit ?',
            checkOptions: [
              'Parce que les agents économiques choisissent volontairement la monnaie locale lorsqu’elle préserve leur pouvoir d’achat',
              'Parce que les banques n’aiment pas les dépôts',
              'Parce que les taux d’intérêt réels doivent être très négatifs',
              'Parce que l’exportation devient inutile',
            ],
            correctIndex: 0,
            checkExplanation: 'La stabilité macroéconomique fonde la souveraineté monétaire durable.',
          },
          {
            id: 'doc_mon_s2',
            title: 'Séance 2 : Hypothèse d’instabilité financière de Minsky & Prêteur en dernier ressort',
            durationHours: 2,
            objective: 'Détecter les bulles spéculatives avant le retournement brutal.',
            lessonBody:
              'Hyman Minsky montre que la stabilité prolongée engendre la prise de risque excessive : on passe du financement prudent (flux couvrant capital + intérêts), au spéculatif (flux ne couvrant que les intérêts), puis au Ponzi (nécessitant la hausse perpétuelle des prix des actifs). La Banque Centrale intervient comme prêteur en dernier ressort pour éviter la contagion systémique, mais contre garanties solides (Bagehot).',
            concreteExample:
              'Accorder des crédits immobiliers supposant que les prix monteront toujours de +20 % par an est un schéma fragile de type Ponzi.',
            checkQuestion: 'Selon la doctrine classique de Bagehot, comment la Banque Centrale doit-elle prêter en crise bancaire ?',
            checkOptions: [
              'Librement aux banques illiquides mais solvables, contre bonnes garanties (collatéral) et à taux pénalisant',
              'Gratuitement à des banques insolvables sans aucune garantie',
              'Jamais, même si le système de paiement s’effondre',
              'Uniquement après la faillite de tous les déposants',
            ],
            correctIndex: 0,
            checkExplanation: 'On sauve la liquidité du système sans subventionner l’insolvabilité ni l’aléa moral.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’est-ce qu’un taux d’intérêt réel ?',
            options: [
              'Le taux d’intérêt nominal corrigé (diminué) du taux d’inflation',
              'Le taux affiché sur la vitrine sans tenir compte des prix',
              'Le taux de TVA appliqué aux banques',
              'Un taux réservé aux devises étrangères',
            ],
            correctIndex: 0,
            explanation: 'Seul le taux réel mesure le gain véritable de pouvoir d’achat de l’épargne.',
          },
        ],
      },
      {
        id: 'doc_souverainete',
        name: 'Architecture d’État, Souveraineté Économique & Thèse Finale',
        code: 'DOC-ETAT',
        totalHours: 40,
        semester: 2,
        skillDomain: 'social',
        description:
          'Souveraineté monétaire, industrielle et numérique, éthique du pouvoir et soutenance suprême.',
        simType: 'thesis_defense',
        keyTopics: ['Souveraineté productive', 'Cyber-résilience d’État', 'Éthique républicaine'],
        practiceScenario: {
          roleTitle: 'Architecte de Stratégie Nationale',
          companyContext:
            'Un État souhaite passer d’une économie dépendante de l’exportation brute à une puissance industrielle et technologique souveraine en 10 ans.',
          taskPrompt: 'Quel triptyque institutionnel constitue la fondation irréductible de cette transformation ?',
          inputType: 'choice',
          inputLabel: 'Architecture de souveraineté',
          options: [
            'Énergie & logistique + Capital humain/ingénierie + État de droit fiscal et numérique transparent',
            'Blocage des universités + Endettement de consommation',
            'Importation intégrale sans formation technique',
            'Instabilité réglementaire permanente',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Aucune nation ne s’industrialise sans énergie fiable, compétences scientifiques/managériales et sécurité juridique.',
        },
        sessions: [
          {
            id: 'doc_c3_s1',
            title: 'Séance 1 : Souveraineté industrielle, financière et cyber-résilience',
            durationHours: 20,
            objective: 'Relier défense des infrastructures critiques et indépendance économique.',
            lessonBody:
              'La souveraineté moderne ne se limite plus aux frontières : elle repose sur la maîtrise des paiements numériques, des chaînes de valeur agro-industrielles, de l’énergie et des infrastructures de données.',
            concreteExample:
              'Digitaliser les marchés publics et sécuriser les systèmes fiscaux augmente les recettes sans hausser les taux d’impôt.',
            checkQuestion: 'Pourquoi la numérisation transparente des marchés publics renforce-t-elle l’État ?',
            checkOptions: [
              'Elle réduit les fuites budgétaires, stimule la concurrence loyale et renforce la confiance citoyenne',
              'Elle empêche les PME de soumissionner',
              'Elle augmente la corruption administrative',
              'Elle supprime l’audit public',
            ],
            correctIndex: 0,
            checkExplanation: 'La transparence digitale assainit la dépense et élargit l’accès aux entrepreneurs méritants.',
          },
          {
            id: 'doc_c3_s2',
            title: 'Séance 2 : Collation Doctorale & Posture de Savant Universel',
            durationHours: 20,
            objective: 'Soutenir face au Jury Suprême avec maîtrise intellectuelle absolue.',
            lessonBody:
              'Lors de la soutenance doctorale, le candidat répond sans notes fuyantes aux objections économiques, juridiques et méthodologiques en démontrant sang-froid, hauteur morale et vision opérationnelle.',
            concreteExample:
              'Synthétiser sa thèse en 3 minutes percutantes avant de répondre précisément aux questions techniques du jury.',
            checkQuestion: 'La marque suprême d’un Docteur appelé à enseigner, entreprendre ou gouverner est :',
            checkOptions: [
              'L’alliance de la preuve scientifique, du courage éthique et de l’impact concret sur la société',
              'Le mépris des faits chiffrés',
              'L’isolement loin de toute réalité économique',
              'La répétition dogmatique sans écoute',
            ],
            correctIndex: 0,
            checkExplanation: 'Savoir, rigueur éthique et action transformatrice définissent le haut savant.',
          },
        ],
        quizQuestions: [
          {
            question: 'Une réforme fiscale qui élargit l’assiette grâce à la formalisation numérique des PME permet :',
            options: [
              'D’augmenter les recettes publiques tout en rendant la concurrence plus équitable',
              'De réduire le nombre d’entreprises légales',
              'D’encourager la fraude',
              'De supprimer le budget de l’État',
            ],
            correctIndex: 0,
            explanation: 'Plus de contribuables formels permet des taux modérés et des recettes plus solides.',
          },
        ],
      },
      {
        id: 'doc_droit_constit_etat',
        name: 'Droit Constitutionnel Comparé, Cour des Comptes & Réforme de l’État',
        code: 'DOC-CON',
        totalHours: 10,
        semester: 2,
        skillDomain: 'social',
        description:
          'Contrôle parlementaire des finances publiques, indépendance juridictionnelle de la Cour des Comptes, décentralisation fiscale et État de droit.',
        simType: 'law_case',
        keyTopics: ['Cour des Comptes', 'Décentralisation budgétaire', 'Redevabilité constitutionnelle'],
        practiceScenario: {
          roleTitle: 'Haut Conseiller Constitutionnel & Finances Publiques',
          companyContext:
            'Un ministère dépense hors budget voté par le Parlement des fonds non retracés dans les comptes publics ni contrôlés par la Cour des Comptes.',
          taskPrompt: 'Quel principe fondamental du droit constitutionnel financier est violé ?',
          inputType: 'choice',
          inputLabel: 'Principe budgétaire',
          options: [
            'L’autorisation parlementaire préalable, l’universalité budgétaire et le contrôle indépendant des comptes publics',
            'La liberté commerciale des boutiques privées',
            'L’amortissement dégressif comptable',
            'Le secret bancaire des particuliers',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Aucun franc public ne peut être engagé ni dépensé hors de l’autorisation législative annuelle et du contrôle indépendant.',
        },
        sessions: [
          {
            id: 'doc_con_s1',
            title: 'Séance 1 : Séparation des pouvoirs et contrôle suprême des finances publiques',
            durationHours: 5,
            objective: 'Garantir l’intégrité de l’exécution budgétaire par les contre-pouvoirs.',
            lessonBody:
              'La séparation entre ordonnateurs (qui décident la dépense) et comptables publics (qui vérifient la régularité et paient), complétée par une Cour des Comptes indépendante publiant ses rapports annuels, forme le rempart contre la capture de l’État.',
            concreteExample:
              'Rendre obligatoire la publication des audits de marchés publics sous 30 jours décourage les surfacturations.',
            checkQuestion: 'Pourquoi sépare-t-on strictement l’ordonnateur et le comptable public en finances publiques ?',
            checkOptions: [
              'Afin que celui qui décide l’opportunité d’une dépense ne puisse pas lui-même manipuler les caisses ni s’auto-contrôler',
              'Pour doubler le coût du papier',
              'Pour supprimer les lois de finances',
              'Pour retarder le paiement des enseignants',
            ],
            correctIndex: 0,
            checkExplanation: 'La séparation ordonnateur-comptable applique à l’État la rigueur du contrôle interne.',
          },
          {
            id: 'doc_con_s2',
            title: 'Séance 2 : Décentralisation fiscale, péréquation et efficacité locale',
            durationHours: 5,
            objective: 'Relier compétences transférées aux provinces et ressources financières réelles.',
            lessonBody:
              'Transférer écoles, cliniques et routes aux entités décentralisées sans transférer ni fiscalité propre ni mécanisme transparent de péréquation paralyse le développement local. L’équilibre exige autonomie encadrée et reddition de comptes locale.',
            concreteExample:
              'Une caisse de péréquation d’investissement publie des critères objectifs (population, retard d’infrastructure) plutôt qu’une distribution discrétionnaire.',
            checkQuestion: 'Quel principe garantit qu’une province puisse assumer les services publics décentralisés ?',
            checkOptions: [
              'La concomitance des transferts de compétences et des ressources financières accompagnée d’audits locaux',
              'Le transfert des charges sans aucun budget',
              'La suppression de toute comptabilité provinciale',
              'L’interdiction des investissements locaux',
            ],
            correctIndex: 0,
            checkExplanation: 'Compétence sans financement crée l’impuissance ; financement sans contrôle crée le gaspillage.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quel organe constitutionnel contrôle a posteriori la régularité et la performance des comptes de l’État ?',
            options: [
              'La Cour des Comptes',
              'Le service marketing d’une entreprise privée',
              'Un syndicat étudiant',
              'La bourse des matières premières',
            ],
            correctIndex: 0,
            explanation: 'La Cour des Comptes juge les comptes publics et éclaire le Parlement et les citoyens.',
          },
        ],
      },
      {
        id: 'doc_publication_scientifique',
        name: 'Méthodologie Quantitative, Reproductibilité & Publication Internationale',
        code: 'DOC-PUB',
        totalHours: 10,
        semester: 2,
        skillDomain: 'logique',
        description:
          'Protocoles d’articles à comité de lecture (peer-review), réplicabilité statistique, tests de robustesse et réponse aux rapporteurs anonymes.',
        simType: 'survey_stats',
        keyTopics: ['Comité de lecture (Peer-review)', 'Tests de robustesse', 'Éthique de publication'],
        practiceScenario: {
          roleTitle: 'Auteur Correspondant — Revue Scientifique Internationale',
          companyContext:
            'Un rapporteur anonyme critique votre article car vos résultats économétriques pourraient dépendre de 3 observations extrêmes (outliers).',
          taskPrompt: 'Quelle réponse scientifique satisfait rigoureusement l’exigence du comité de lecture ?',
          inputType: 'choice',
          inputLabel: 'Protocole de réponse',
          options: [
            'Produire un tableau de robustesse (sans outliers, winsorisation, spécification alternative) prouvant que la conclusion tient toujours',
            'Supprimer secrètement les données gênantes sans le mentionner',
            'Insulter le rapporteur anonyme dans la lettre de réponse',
            'Retirer toute la bibliographie',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'La transparence et les tests de sensibilité/robustesse démontrent la solidité de votre découverte.',
        },
        sessions: [
          {
            id: 'doc_pub_s1',
            title: 'Séance 1 : Structure d’un article international et tests de robustesse',
            durationHours: 5,
            objective: 'Écrire court, dense et irréfutable selon les standards des revues indexées.',
            lessonBody:
              'Une publication internationale prouve dès l’abstract : quel vide théorique est comblé, quelle stratégie d’identification causale est employée, et quels résultats résistent aux spécifications alternatives.',
            concreteExample:
              'Archiver son code et ses tableaux de données nettoyés assure la réplicabilité par d’autres chercheurs mondiaux.',
            checkQuestion: 'Pourquoi les revues scientifiques exigent-elles des tests de robustesse ?',
            checkOptions: [
              'Pour vérifier que le résultat principal ne dépend pas d’un choix arbitraire d’échantillon ou d’estimateur',
              'Pour allonger inutilement l’article',
              'Pour éviter de relire les tableaux',
              'Pour supprimer l’hypothèse nulle',
            ],
            correctIndex: 0,
            checkExplanation: 'Un résultat robuste reste stable sous plusieurs méthodes raisonnables.',
          },
          {
            id: 'doc_pub_s2',
            title: 'Séance 2 : Répondre aux rapporteurs (Revise & Resubmit) et éthique',
            durationHours: 5,
            objective: 'Transformer la critique anonyme en amélioration décisive.',
            lessonBody:
              'Le plagiat, la fabrication de données ou le p-hacking (tester 100 régressions pour ne publier que la seule p < 0,05) disqualifient définitivement un chercheur. Face à un "Revise & Resubmit", répondez point par point avec courtoisie et preuves supplémentaires.',
            concreteExample:
              'Tenir un tableau à deux colonnes (Remarque du Rapporteur / Modification effectuée page X) facilite l’acceptation finale.',
            checkQuestion: 'Qu’est-ce que le "p-hacking" proscrit en recherche rigoureuse ?',
            checkOptions: [
              'Manipuler multiples tests et variables jusqu’à obtenir artificiellement une p-value < 0,05 par hasard',
              'Protéger ses données par chiffrement',
              'Publier en libre accès',
              'Citer ses prédécesseurs avec exactitude',
            ],
            correctIndex: 0,
            checkExplanation: 'Le p-hacking produit de fausses découvertes non reproductibles.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’est-ce que la réplicabilité scientifique ?',
            options: [
              'La possibilité pour d’autres chercheurs d’obtenir les mêmes résultats en appliquant le protocole aux données documentées',
              'Recopier un article déjà publié sous son propre nom',
              'Refuser de publier sa méthode',
              'Imprimer 1 000 copies papier',
            ],
            correctIndex: 0,
            explanation: 'La vérifiabilité indépendante fonde l’autorité de la science.',
          },
        ],
      },
      {
        id: 'doc_didactique_superieure',
        name: 'Didactique Supérieure, Direction de Chaire & Transmission Magistrale',
        code: 'DOC-DID',
        totalHours: 10,
        semester: 2,
        skillDomain: 'langage',
        description:
          'Pédagogie active universitaire (apprentissage par problèmes & cas réels), évaluation par compétences, mentorat doctoral et autorité morale du Professeur.',
        simType: 'thesis_defense',
        keyTopics: ['Pédagogie par cas réels', 'Évaluation critériée', 'Mentorat & Chaire académique'],
        practiceScenario: {
          roleTitle: 'Professeur Titulaire de Chaire — Université d’Élite',
          companyContext:
            'Vous prenez la direction d’un cours de Finance d’Entreprise où 70 % des étudiants mémorisent des définitions par cœur sans savoir lire un vrai bilan SYSCOHADA.',
          taskPrompt: 'Quelle réforme pédagogique transforme durablement les étudiants en praticiens savants ?',
          inputType: 'choice',
          inputLabel: 'Ingénierie pédagogique',
          options: [
            'Articuler chaque théorème à l’étude d’états financiers réels, avec simulations décidées sous contrainte et correction expliquée',
            'Dicter encore plus de définitions à réciter mot à mot',
            'Supprimer tous les exercices chiffrés des examens',
            'Interdire les questions pendant le cours',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'La véritable maîtrise naît de la confrontation répétée entre théorie rigoureuse et problèmes concrets authentiques.',
        },
        sessions: [
          {
            id: 'doc_did_s1',
            title: 'Séance 1 : Taxonomie de Bloom et apprentissage par résolution de problèmes',
            durationHours: 5,
            objective: 'Hisser les apprenants de la simple mémorisation vers l’analyse, l’évaluation et la création.',
            lessonBody:
              'Un grand Professeur ne teste pas que la mémoire (niveau bas de Bloom) : il entraîne ses disciples à appliquer, analyser des bilans contradictoires, évaluer des politiques et concevoir des modèles originaux.',
            concreteExample:
              'Remplacer « Définissez la VAN » par « Arbitrez entre ces deux investissements incompatibles et défendez votre choix devant un comité ».',
            checkQuestion: 'Dans la taxonomie de Bloom, quels sont les niveaux cognitifs supérieurs visés à l’université ?',
            checkOptions: [
              'Analyser, Évaluer et Créer (concevoir des solutions originales)',
              'Recopier mécaniquement sans comprendre',
              'Mémoriser sans appliquer',
              'Éviter toute synthèse',
            ],
            correctIndex: 0,
            checkExplanation: 'Analyser, évaluer et créer forgent les bâtisseurs et les savants.',
          },
          {
            id: 'doc_did_s2',
            title: 'Séance 2 : Direction de recherches et intégrité de la Chaire',
            durationHours: 5,
            objective: 'Former des générations autonomes plus fortes que soi-même.',
            lessonBody:
              'La grandeur d’un maître se mesure à la qualité de ses élèves et chercheurs. Donner des retours exigeants mais constructifs, respecter la propriété intellectuelle des étudiants et exiger l’exemplarité éthique perpétue l’excellence académique.',
            concreteExample:
              'Toujours créditer les doctorants co-auteurs selon leur contribution réelle dans les publications de laboratoire.',
            checkQuestion: 'Qu’est-ce qui honore le plus un Professeur directeur de chaire ?',
            checkOptions: [
              'Former des disciples rigoureux, honnêtes et capables de produire des percées scientifiques ou entrepreneuriales autonomes',
              'Bloquer la progression des jeunes chercheurs par jalousie',
              'Vendre des notes sans compétence',
              'Répéter des polycopiés obsolètes depuis 25 ans',
            ],
            correctIndex: 0,
            checkExplanation: 'La transmission exigeante élève toute une nation.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi l’apprentissage par cas réels dépasse-t-il le pur cours magistral passif ?',
            options: [
              'Il force le cerveau à mobiliser les concepts en contexte incertain et ancre durablement la compétence',
              'Il dispense d’apprendre la théorie',
              'Il élimine toute rigueur mathématique',
              'Il réduit le nombre d’heures de travail personnel',
            ],
            correctIndex: 0,
            explanation: 'Théorie rigoureuse + pratique réelle = maîtrise durable et transférable.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_doc',
      typeLabel: 'Thèse Doctorale & Souveraineté',
      title: 'Architecture Complète de Souveraineté Économique & Thèse',
      location: 'Chaire Doctorale & Conseil Suprême',
      description: 'Rédiger la synthèse exécutive de votre thèse avant la soutenance orale en direct.',
      situation:
        'Vous présentez devant le Jury Suprême un modèle combinant formalisation des PME (EGPME), financement bancaire de l’industrie locale, cyber-gouvernance fiscale et discipline monétaire.',
      tasks: [
        'Formuler la thèse centrale et son critère de réfutabilité empirique.',
        'Identifier un biais économétrique à contrôler dans l’évaluation de la réforme.',
        'Exposer deux effets de second ordre positifs sur le PIB et l’emploi.',
      ],
      reflectionPrompt: 'Déposez votre synthèse de thèse doctorale :',
    },
    passageExamQuestions: [
      {
        question: 'Une hypothèse est dite scientifique selon Popper lorsqu’elle est :',
        options: ['Réfutable par l’observation empirique', 'Impossible à tester', 'Toujours vraie par définition', 'Exprimée sans aucune variable'],
        correctIndex: 0,
        explanation: 'La falsifiabilité démarque la science du dogme.',
        difficulty: 'base',
      },
      {
        question: 'Le biais d’endogénéité survient lorsque :',
        options: [
          'La variable explicative est corrélée au terme d’erreur ou causée en sens inverse par la variable étudiée',
          'Le nombre d’observations dépasse 1 000',
          'Les unités sont exprimées en francs',
          'La moyenne est calculée exactement',
        ],
        correctIndex: 0,
        explanation: 'L’endogénéité fausse l’estimation causale simple (OLS).',
        difficulty: 'avance',
      },
      {
        question: 'Dans la théorie des jeux, comment sortir d’un dilemme du prisonnier destructeur ?',
        options: [
          'Par des mécanismes institutionnels rendant les engagements crédibles et les défauts vérifiables',
          'En interdisant toute communication',
          'En supprimant les contrats',
          'En augmentant le hasard',
        ],
        correctIndex: 0,
        explanation: 'Répétition du jeu et sanctions crédibles stabilisent la coopération.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Quelle stratégie fiscale favorise à la fois la croissance des PME et les recettes de l’État ?',
        options: [
          'Simplifier la conformité numérique, élargir l’assiette formelle et réinvestir dans les infrastructures',
          'Surtaxer uniquement les 10 entreprises les plus visibles',
          'Changer la loi fiscale chaque semaine',
          'Ignorer les factures électroniques',
        ],
        correctIndex: 0,
        explanation: 'L’élargissement de l’assiette soutient l’équité fiscale et la croissance.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Selon Douglass North, pourquoi des institutions inclusives accélèrent-elles la croissance ?',
        options: [
          'Elles protègent les droits de propriété, réduisent les coûts de transaction et ouvrent l’entrepreneuriat',
          'Elles réservent le commerce à une seule famille',
          'Elles interdisent l’épargne bancaire',
          'Elles suppriment les tribunaux',
        ],
        correctIndex: 0,
        explanation: 'La sécurité juridique et la concurrence loyale libèrent l’investissement productif.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Selon la règle de Bagehot en crise de liquidité, la Banque Centrale doit :',
        options: [
          'Prêter largement aux banques solvables contre bonnes garanties et à taux pénalisant',
          'Financer à perte des établissements frauduleux sans garantie',
          'Fermer définitivement la chambre de compensation',
          'Imprimer des billets pour des dépenses non budgétées',
        ],
        correctIndex: 0,
        explanation: 'Préserver la liquidité systémique sans créer d’aléa moral.',
        difficulty: 'avance',
      },
    ],
  },
  {
    id: 'stage_pro',
    order: 16,
    title: 'Vie Professionnelle — Salarié Cadre, Entrepreneur PDG & Homme d’État',
    subtitle: '8 modules exécutifs du monde réel · Diriger, redresser, lever des fonds, former ou gouverner',
    category: 'carriere',
    ageLabel: '27+ ans',
    nextAge: 30,
    years: '27+ ans · Monde Réel & Souveraineté',
    image: IMG_UNIVERSITE,
    teacherTitle: 'Conseil d’Administration & Grand Conseil d’État AEHS',
    totalHours: 120,
    hasJuryDefense: true,
    juryTitle: 'Grand Conseil de Direction & Politique Publique (Oral en Direct)',
    juryTopicPrompt:
      'Vous intervenez en direct devant un Conseil d’Administration ou un Parlement économique pour défendre vos résultats, vendre votre expertise de formateur/consultant ou faire voter votre réforme budgétaire.',
    iqTimerSeconds: 45,
    description:
      'Vous avez bâti votre savoir depuis la 1re Maternelle jusqu’au Doctorat. Maîtrisez et exercez 8 dimensions réelles de sommet : PDG Fondateur, Cadre DAF Salarié, Professeur & Homme d’État, Négociation complexe, Redressement d’entreprise (Turnaround), Capital-Investissement (PE/VC), Ingénierie de formation B2B et Gouvernance de Conseil d’Administration.',
    milestoneTitle: 'Maître Bâtisseur — Entrepreneur, Savant & Dirigeant Public',
    courses: [
      {
        id: 'pro_entrepreneur',
        name: 'Chef d’Entreprise (PDG) : Créer, Recruter, Vendre ses Compétences',
        code: 'PRO-PDG',
        totalHours: 30,
        skillDomain: 'economie',
        description:
          'Diriger votre propre société ou cabinet de conseil : fixation des honoraires, pilotage de trésorerie multi-clients et scaling.',
        simType: 'entrepreneurship',
        keyTopics: ['Cabinet & Entreprise propre', 'Rentabilité client', 'Pilotage de crise'],
        practiceScenario: {
          roleTitle: 'PDG Fondateur — Cabinet & Entreprise Propre',
          companyContext:
            'Votre entreprise de conseil & solutions réalise 45 000 USD de facturation mensuelle avec 28 000 USD de coûts directs et salaires, plus 7 000 USD de frais fixes.',
          taskPrompt: 'Quel est votre Résultat Opérationnel mensuel net (avant impôt) en USD ?',
          inputType: 'number',
          inputLabel: 'Résultat mensuel (USD)',
          unit: 'USD',
          expectedNumber: 10000,
          tolerance: 10,
          stepByStepHint:
            '45 000 - 28 000 (coûts directs) - 7 000 (frais fixes) = 10 000 USD de résultat mensuel.',
        },
        sessions: [
          {
            id: 'pro_c1_s1',
            title: 'Séance 1 : Transformer son expertise en offre à haute valeur vendable',
            durationHours: 15,
            objective: 'Facturer des solutions mesurables plutôt que de simples heures.',
            lessonBody:
              'Un grand entrepreneur-formateur vend un résultat mesurable (redressement de trésorerie, mise en conformité SYSCOHADA, automatisation de processus), avec un contrat clair, acompte de démarrage et indicateurs de succès.',
            concreteExample:
              'Proposer un audit + plan d’optimisation à 15 % des économies documentées crée une offre irrésistible pour un PDG client.',
            checkQuestion: 'Comment sécuriser la trésorerie d’une entreprise de conseil B2B ?',
            checkOptions: [
              'Contrat écrit, acompte de 40 % à la commande et jalons facturés à la livraison',
              'Tout facturer 6 mois après la fin sans contrat',
              'Travailler gratuitement pour tous les prospects',
              'Confondre compte personnel et compte de la société',
            ],
            correctIndex: 0,
            checkExplanation: 'L’acompte et le jalonnement financent le BFR dès le démarrage.',
          },
          {
            id: 'pro_c1_s2',
            title: 'Séance 2 : Recruter l’excellence et déléguer sans perdre le contrôle',
            durationHours: 15,
            objective: 'Mettre en place des tableaux de bord hebdomadaires (KPI) clairs.',
            lessonBody:
              'Le chef d’entreprise ne fait pas tout lui-même : il recrute sur la compétence et l’éthique, définit des objectifs chiffrés et suit 5 KPI hebdomadaires (cash disponible, marge brute, pipeline ventes, satisfaction client, délais).',
            concreteExample:
              'Un comité de direction hebdomadaire de 30 minutes centré sur les 5 KPI prévient toute dérive silencieuse.',
            checkQuestion: 'Quel indicateur le PDG doit-il vérifier en priorité chaque semaine ?',
            checkOptions: [
              'La trésorerie nette disponible et les encaissements à venir à 30 jours',
              'Uniquement le nombre de likes sur une publication',
              'La marque des stylos du secrétariat',
              'Les résultats d’il y a 5 ans uniquement',
            ],
            correctIndex: 0,
            checkExplanation: 'La visibilité sur le cash à 30 jours garantit la souveraineté de l’entreprise.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pour passer de consultant isolé à chef d’entreprise structuré, il faut :',
            options: [
              'Standardiser les méthodes, former une équipe et piloter par les marges et la trésorerie',
              'Tout garder secret sans procédure écrite',
              'Refuser d’émettre des factures',
              'Embaucher sans fiche de poste',
            ],
            correctIndex: 0,
            explanation: 'La standardisation des process permet la croissance reproductible.',
          },
        ],
      },
      {
        id: 'pro_salarie_cadre',
        name: 'Cadre Dirigeant Salarié : Haute Finance, Banque & Industrie',
        code: 'PRO-CAD',
        totalHours: 30,
        skillDomain: 'logique',
        description:
          'Exercer au sommet dans n’importe quelle grande entreprise (Banque, Industrie, Télécoms, Logistique) comme Directeur Financier ou Opérationnel.',
        simType: 'finance',
        keyTopics: ['Direction Financière (DAF)', 'Arbitrage CAPEX', 'Performance opérationnelle'],
        practiceScenario: {
          roleTitle: 'Directeur Financier (DAF) — Grande Entreprise Industrielle',
          companyContext:
            'Vous avez le choix entre deux projets d’investissement mutuellement exclusifs pour le même budget de 100 M CDF : Projet A (VAN = +34 M, TRI = 19 %) ou Projet B (VAN = +21 M, TRI = 22 %, durée très courte).',
          taskPrompt: 'Selon la règle stricte de maximisation de la richesse de l’entreprise, quel critère tranche en faveur du Projet A ?',
          inputType: 'choice',
          inputLabel: 'Arbitrage DAF',
          options: [
            'La Valeur Actuelle Nette (VAN = +34 M) car elle mesure la création de valeur absolue maximale',
            'Le TRI seul même s’il détruit de la valeur absolue',
            'Le tirage au sort en réunion',
            'Le projet au nom le plus court',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'En cas de conflit entre VAN et TRI sur deux projets mutuellement exclusifs, la VAN est le critère souverain de création de valeur.',
        },
        sessions: [
          {
            id: 'pro_c2_s1',
            title: 'Séance 1 : Gouvernance de grande entreprise & Pilotage DAF',
            durationHours: 15,
            objective: 'Arbitrer budget, CAPEX, risque de change et dialogue avec les actionnaires.',
            lessonBody:
              'En tant que cadre dirigeant salarié, vous représentez la rigueur fiduciaire : vous challengez chaque département sur le retour sur capital investi (ROIC), sécurisez les lignes de crédit bancaires et présentez des comptes transparents au Conseil.',
            concreteExample:
              'Renégocier les taux bancaires en présentant un prévisionnel de trésorerie crédible à 12 mois économise des millions en frais financiers.',
            checkQuestion: 'Lorsqu’un DAF arbitre entre deux investissements mutuellement exclusifs de même coût, le critère roi est :',
            checkOptions: [
              'La VAN (Valeur Actuelle Nette) la plus élevée',
              'L’ancienneté du chef de projet',
              'La dépense publicitaire la plus forte',
              'Le délai le plus long sans revenu',
            ],
            correctIndex: 0,
            checkExplanation: 'La VAN mesure directement l’enrichissement net apporté à l’entreprise.',
          },
          {
            id: 'pro_c2_s2',
            title: 'Séance 2 : Leadership transversal & Résolution de conflits',
            durationHours: 15,
            objective: 'Aligner production, RH, commercial et conformité sous pression.',
            lessonBody:
              'Un cadre d’élite transforme les conflits entre services (Commercial qui veut vendre vite vs Finance qui veut sécuriser le paiement) en règles communes gagnant-gagnant (scoring client et primes indexées sur l’encaissement réel).',
            concreteExample:
              'Indexer une part de la prime commerciale sur l’encaissement effectif des factures aligne ventes et trésorerie.',
            checkQuestion: 'Comment aligner la force de vente avec la santé financière de l’entreprise ?',
            checkOptions: [
              'Lier la rémunération variable au chiffre d’affaires encaissé et à la marge réalisée',
              'Payer des commissions sur des factures jamais recouvrées',
              'Interdire toute communication entre ventes et finance',
              'Supprimer le suivi des créances',
            ],
            correctIndex: 0,
            checkExplanation: 'Une vente n’est complète que lorsque la marge est encaissée.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi les primes commerciales doivent-elles intégrer la marge et l’encaissement ?',
            options: [
              'Pour éviter de vendre à perte à des clients insolvables',
              'Pour réduire les ventes rentables',
              'Pour compliquer la paie sans raison',
              'Pour éliminer le marketing',
            ],
            correctIndex: 0,
            explanation: 'L’alignement des incitations protège le bilan.',
          },
        ],
      },
      {
        id: 'pro_etat_prof',
        name: 'Professeur, Formateur & Homme d’État : Chaire & Réforme Publique',
        code: 'PRO-ETAT',
        totalHours: 30,
        skillDomain: 'social',
        description:
          'Transmettre le savoir en tant que Professeur/Formateur d’élite et concevoir des politiques publiques nationales en Homme d’État.',
        simType: 'macro_policy',
        keyTopics: ['Pédagogie de haut niveau', 'Budget de l’État & Lois de finances', 'Leadership républicain'],
        practiceScenario: {
          roleTitle: 'Ministre / Grand Formateur — Réforme d’Éducation & PME',
          companyContext:
            'Vous défendez devant l’Assemblée un programme de 120 M USD financé sans déficit inflationniste : 60 % par réallocation de subventions inefficaces et 40 % par digitalisation fiscale élargissant l’assiette.',
          taskPrompt: 'Quel impact macroéconomique majeur distingue ce montage responsable d’un financement par planche à billets ?',
          inputType: 'choice',
          inputLabel: 'Argument d’État',
          options: [
            'Il finance l’investissement productif sans créer d’inflation ni déprécier la monnaie nationale',
            'Il détruit le pouvoir d’achat des ménages',
            'Il supprime toutes les entreprises formelles',
            'Il double la dette extérieure improductive',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Réallouer la dépense inefficace et élargir l’assiette fiscale maintient l’équilibre budgétaire et protège la stabilité monétaire.',
        },
        sessions: [
          {
            id: 'pro_c3_s1',
            title: 'Séance 1 : L’art du Grand Professeur & Formateur de Dirigeants',
            durationHours: 15,
            objective: 'Vulgariser les concepts les plus complexes sans jamais sacrifier la rigueur.',
            lessonBody:
              'Le vrai maître rend limpide l’analyse financière, le droit OHADA ou l’économétrie en reliant chaque théorème à un cas vécu, une décision chiffrée et une éthique d’action.',
            concreteExample:
              'Former une promotion d’entrepreneurs en partant de leurs vrais bilans d’entreprise crée une transformation immédiate.',
            checkQuestion: 'Ce qui fait un formateur et professeur inoubliable est :',
            checkOptions: [
              'Sa capacité à relier rigueur théorique absolue et mise en pratique réelle',
              'L’usage de mots obscurs pour empêcher les questions',
              'Le refus d’actualiser ses cours depuis 30 ans',
              'L’absence d’exercices pratiques',
            ],
            correctIndex: 0,
            checkExplanation: 'Maîtrise scientifique + pédagogie pratique forment des disciples brillants.',
          },
          {
            id: 'pro_c3_s2',
            title: 'Séance 2 : L’Homme d’État — Loi de Finances, Éthique & Prospérité Nationale',
            durationHours: 15,
            objective: 'Arbitrer un budget public transparent au service de l’intérêt général.',
            lessonBody:
              'L’homme d’État visionnaire ne cherche pas le gain immédiat au détriment des générations futures : il bâtit des institutions impartiales, investit dans l’école, l’énergie et les entrepreneurs locaux, et rend compte de chaque franc public.',
            concreteExample:
              'Publier en open-data l’exécution trimestrielle de chaque ministère renforce la confiance des citoyens et des partenaires.',
            checkQuestion: 'Quelle qualité distingue un véritable Homme d’État d’un simple tacticien ?',
            checkOptions: [
              'Le courage des réformes structurelles à long terme et la redevabilité devant les citoyens',
              'Le secret absolu sur les dépenses publiques',
              'Le favoritisme dans les marchés publics',
              'L’oubli de l’éducation et de la science',
            ],
            correctIndex: 0,
            checkExplanation: 'L’éthique, la compétence technique et la vision intergénérationnelle fondent l’autorité morale.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pour financer une réforme éducative et industrielle sans provoquer d’inflation, l’État privilégie :',
            options: [
              'L’élargissement équitable de l’assiette fiscale et la réallocation des dépenses improductives',
              'L’impression illimitée de billets',
              'L’arrêt des écoles publiques',
              'La fermeture des banques',
            ],
            correctIndex: 0,
            explanation: 'La rigueur budgétaire préserve le pouvoir d’achat et la souveraineté.',
          },
        ],
      },
      {
        id: 'pro_negociation_diplomatie',
        name: 'Négociation Complexe, Médiation & Diplomatie d’Affaires',
        code: 'PRO-NEG',
        totalHours: 6,
        skillDomain: 'social',
        description:
          'Préparation de BATNA/MESORE, zone d’accord possible (ZOPA), négociation multi-critères et accords souverains ou B2B.',
        simType: 'law_case',
        keyTopics: ['BATNA (MESORE)', 'ZOPA & Création de valeur', 'Négociation multi-parties'],
        practiceScenario: {
          roleTitle: 'Négociateur Principal — Contrat Industriel Stratégique',
          companyContext:
            'Votre fournisseur unique de pièces vous demande une hausse de +35 % immédiate. Vous avez déjà qualifié en secret un second fournisseur alternatif dont l’offre totale est +8 % supérieure à l’ancien prix.',
          taskPrompt: 'Quelle est votre MESORE (BATNA) dans cette négociation et quel pouvoir vous donne-t-elle ?',
          inputType: 'choice',
          inputLabel: 'Maîtrise de la MESORE',
          options: [
            'Le second fournisseur à +8 % fixe votre plafond absolu : vous refusez tout accord au-dessus de +8 % avec calme',
            'Vous êtes forcé d’accepter +35 % sans discuter',
            'Vous révélez immédiatement le nom de votre fournisseur alternatif pour le saboter',
            'Vous signez un contrat sans prix défini',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Plus votre solution de repli (BATNA/MESORE) est préparée avant la table de négociation, plus vous résistez aux ultimatums.',
        },
        sessions: [
          {
            id: 'pro_neg_s1',
            title: 'Séance 1 : BATNA, ZOPA et passage des positions aux intérêts',
            durationHours: 3,
            objective: 'Débloquer une impasse apparente en élargissant les variables d’échange.',
            lessonBody:
              'La négociation raisonnée distingue les positions figées (« Je veux 100 USD ») des intérêts réels (trésorerie rapide, volume garanti, durée). En ajoutant délais de paiement, exclusivité ou maintenance, on élargit la ZOPA pour rendre les deux parties gagnantes.',
            concreteExample:
              'Accorder un engagement de volume sur 24 mois contre une remise de 12 % satisfait la visibilité du vendeur et la marge de l’acheteur.',
            checkQuestion: 'Pourquoi définir sa BATNA (Meilleure Solution de Rechange) avant de négocier ?',
            checkOptions: [
              'Pour connaître son point de rupture objectif et ne jamais signer un mauvais accord sous pression',
              'Pour rompre systématiquement toute négociation sans écouter',
              'Pour cacher les coûts dans le bilan',
              'Pour éviter de rédiger un contrat final',
            ],
            correctIndex: 0,
            checkExplanation: 'La BATNA est votre boussole de valeur : en dessous d’elle, il vaut mieux quitter la table.',
          },
          {
            id: 'pro_neg_s2',
            title: 'Séance 2 : Négociation diplomatique, culturelle et clauses de sortie',
            durationHours: 3,
            objective: 'Sécuriser l’exécution dans la durée, pas seulement la poignée de main.',
            lessonBody:
              'Un accord magnifique sur le papier échoue s’il ne prévoit ni calendrier de jalons, ni pénalités de retard équilibrées, ni clause d’arbitrage rapide (CCJA/OHADA ou ICC) en cas de différend futur.',
            concreteExample:
              'Prévoir un mécanisme de médiation en 15 jours avant l’arbitrage CCJA préserve la relation commerciale lors d’un litige technique.',
            checkQuestion: 'À quoi sert une clause d’arbitrage CCJA (OHADA) dans un contrat d’affaires majeur ?',
            checkOptions: [
              'Garantir une résolution rapide, confidentielle et exécutoire des litiges par des arbitres spécialisés',
              'Empêcher le client de payer sa facture',
              'Supprimer les obligations contractuelles',
              'Remplacer l’objet même du contrat',
            ],
            correctIndex: 0,
            checkExplanation: 'La sécurité de l’exécution contractuelle protège les grands investissements.',
          },
        ],
        quizQuestions: [
          {
            question: 'Qu’est-ce que la ZOPA (Zone of Possible Agreement) ?',
            options: [
              'L’intervalle de valeurs compris entre les prix de réserve des deux parties où un accord mutuellement avantageux existe',
              'Une zone fiscale exemptée de comptabilité',
              'Un logiciel de paie',
              'Une taxe douanière régionale',
            ],
            correctIndex: 0,
            explanation: 'S’il n’y a aucun recouvrement entre seuils de réserve, la ZOPA est vide et il faut changer la structure de l’offre ou activer sa BATNA.',
          },
        ],
      },
      {
        id: 'pro_redressement_crise',
        name: 'Redressement d’Entreprise en Difficulté (Turnaround & OHADA)',
        code: 'PRO-TUR',
        totalHours: 6,
        skillDomain: 'logique',
        description:
          'Plan de trésorerie hebdomadaire sur 13 semaines, renégociation de dette, cessions d’actifs non stratégiques et prévention OHADA (AUPC).',
        simType: 'accounting',
        keyTopics: ['Cash-flow 13 semaines', 'Procédures préventives OHADA', 'Plan de retournement opérationnel'],
        practiceScenario: {
          roleTitle: 'Directeur de Retournement (CRO) — Entreprise en Crise',
          companyContext:
            'Une entreprise industrielle n’a plus que 18 M CDF de cash et perd 6 M CDF par semaine en exploitation déficitaire. Elle possède un entrepôt inutilisé vendable rapidement à 30 M CDF et peut couper 4 M CDF/semaine de charges non essentielles.',
          taskPrompt: 'Sans intervention, dans combien de semaines l’entreprise est-elle en cessation de paiements totale (cash = 0) ?',
          inputType: 'number',
          inputLabel: 'Autonomie de cash (semaines)',
          unit: 'semaines',
          expectedNumber: 3,
          tolerance: 0.1,
          stepByStepHint: '18 M CDF / 6 M CDF de perte hebdomadaire = 3 semaines avant la panne sèche !',
        },
        sessions: [
          {
            id: 'pro_tur_s1',
            title: 'Séance 1 : Sauver le cash d’urgence (13-Week Cash Flow) & Stopper l’hémorragie',
            durationHours: 3,
            objective: 'Gagner du temps vital pour exécuter le retournement structurel.',
            lessonBody:
              'En crise de liquidité, le compte de résultat annuel ne suffit plus : le dirigeant passe en pilotage hebdomadaire sur 13 semaines. Priorité 1 : geler tout CAPEX non critique, recouvrer les créances anciennes, liquider les stocks dormants et couper les lignes produits déficitaires.',
            concreteExample:
              'Vendre l’entrepôt inutilisé à 30 M tout en ramenant la perte de 6 M à 2 M/semaine donne plus de 24 semaines pour négocier sereinement.',
            checkQuestion: 'Lors d’une crise aiguë de trésorerie, quel outil de pilotage devient vital dès le premier jour ?',
            checkOptions: [
              'Le prévisionnel de trésorerie encaissements/décaissements semaine par semaine sur 13 semaines',
              'Une prévision vague à horizon 10 ans sans détail de caisse',
              'Le changement de logo de l’entreprise',
              'L’arrêt du recouvrement des créances clients',
            ],
            correctIndex: 0,
            checkExplanation: 'La granularité hebdomadaire identifie au jour près les tensions de paie et de fournisseurs critiques.',
          },
          {
            id: 'pro_tur_s2',
            title: 'Séance 2 : Procédures préventives OHADA (AUPC) et concordat de rééchelonnement',
            durationHours: 3,
            objective: 'Utiliser le droit des difficultés d’entreprises avant la liquidation fatale.',
            lessonBody:
              'L’Acte Uniforme OHADA (AUPC) propose la conciliation et le règlement préventif avant la cessation de paiements pour négocier un moratoire avec les créanciers, ou le redressement judiciaire avec plan concordataire crédible lorsque l’outil productif reste viable.',
            concreteExample:
              'Agir avant d’être en cessation de paiements préserve la confiance des banques et la direction de l’entreprise.',
            checkQuestion: 'Quel intérêt offre le règlement préventif OHADA au dirigeant lucide ?',
            checkOptions: [
              'Suspendre temporairement les poursuites individuelles pour négocier un rééchelonnement ordonné avant l’asphyxie',
              'Effacer les salaires dus sans justification',
              'Dissoudre immédiatement les contrats rentables',
              'Cacher les dettes aux juges',
            ],
            correctIndex: 0,
            checkExplanation: 'La prévention précoce maximise les chances de survie de l’entreprise et des emplois.',
          },
        ],
        quizQuestions: [
          {
            question: 'Pourquoi les dirigeants échouent-ils souvent dans le redressement des entreprises ?',
            options: [
              'Parce qu’ils attendent trop longtemps avant d’agir sur le cash et de solliciter les mécanismes préventifs',
              'Parce qu’ils analysent trop la trésorerie',
              'Parce qu’ils recouvrent leurs créances trop vite',
              'Parce qu’ils éliminent les coûts inutiles',
            ],
            correctIndex: 0,
            explanation: 'Le déni face à l’érosion de trésorerie réduit les options de sauvetage.',
          },
        ],
      },
      {
        id: 'pro_capital_investissement',
        name: 'Capital-Investissement (PE/VC), Levée de Fonds & Sortie',
        code: 'PRO-PE',
        totalHours: 6,
        skillDomain: 'economie',
        description:
          'Term sheet, valorisation pré-money vs post-money, dilution, gouvernance d’investissement et scénarios de sortie (IPO, M&A secondaire).',
        simType: 'finance',
        keyTopics: ['Pre-money vs Post-money', 'Term Sheet & Gouvernance', 'Multiple de sortie (MOIC / IRR)'],
        practiceScenario: {
          roleTitle: 'Associé Gérant — Fonds de Capital-Investissement',
          companyContext:
            'Une entreprise en croissance négocie une levée de fonds de 2 M USD sur une valorisation pré-money de 8 M USD (soit une valorisation post-money de 10 M USD).',
          taskPrompt: 'Quel pourcentage exact du capital post-money reçoit l’investisseur pour ses 2 M USD ?',
          inputType: 'number',
          inputLabel: 'Part de capital (%)',
          unit: '%',
          expectedNumber: 20,
          tolerance: 0.2,
          stepByStepHint: 'Part = Investissement / Valorisation Post-money = 2 M / (8 M + 2 M) = 2 / 10 = 20 %.',
        },
        sessions: [
          {
            id: 'pro_pe_s1',
            title: 'Séance 1 : Mécanique de valorisation (Pre/Post-money) et Term Sheet',
            durationHours: 3,
            objective: 'Négocier une levée de fonds sans perdre le contrôle stratégique ni démotiver les fondateurs.',
            lessonBody:
              'La valorisation Post-money = Pre-money + Montant investi. Une Term Sheet fixe le prix par action, les droits de véto sur les décisions majeures (nouvel endettement, cession d’actifs, salaire des dirigeants), les préférences de liquidation et le calendrier de libération par tranches.',
            concreteExample:
              'Accepter une valorisation pré-money excessive crée le risque d’un "down round" destructeur si la croissance retarde.',
            checkQuestion: 'Si un fonds investit 3 M USD à une valorisation pré-money de 9 M USD, quelle part du capital détient-il après l’opération ?',
            checkOptions: [
              '25 % (3 M sur 12 M post-money)',
              '33,3 %',
              '15 %',
              '50 %',
            ],
            correctIndex: 0,
            checkExplanation: 'Post-money = 9 + 3 = 12 M ; 3 / 12 = 25 %.',
          },
          {
            id: 'pro_pe_s2',
            title: 'Séance 2 : Création de valeur opérationnelle et Stratégies de sortie (Exit)',
            durationHours: 3,
            objective: 'Multiplier la valeur des titres entre l’entrée et la sortie à 5–7 ans.',
            lessonBody:
              'Un fonds crée du multiple (MOIC) par trois moteurs : croissance de l’EBITDA, désendettement progressif et expansion du multiple de sortie grâce à la professionnalisation (audit certifié, gouvernance, expansion ZLECAf). La sortie se fait par cession industrielle, rachat par un autre fonds ou introduction en bourse.',
            concreteExample:
              'Passer l’EBITDA de 2 M à 5 M tout en améliorant la gouvernance permet de vendre à un acteur industriel régional à un multiple plus élevé.',
            checkQuestion: 'Pourquoi la professionnalisation de l’audit et de la gouvernance augmente-t-elle le multiple de valorisation à la sortie ?',
            checkOptions: [
              'Parce qu’elle réduit le risque perçu par l’acquéreur final et prouve la pérennité des profits',
              'Parce qu’elle supprime les clients',
              'Parce qu’elle augmente le taux de fraude interne',
              'Parce qu’elle empêche toute croissance',
            ],
            correctIndex: 0,
            checkExplanation: 'Un actif transparent, audité et moins risqué vaut nettement plus cher à l’achat.',
          },
        ],
        quizQuestions: [
          {
            question: 'Un fonds entre à 4 M USD et cède ses parts 5 ans plus tard à 12 M USD. Quel est son Multiple sur Capital Investi (MOIC) ?',
            options: ['3,0×', '4,0×', '2,0×', '8,0×'],
            correctIndex: 0,
            explanation: '12 M / 4 M = 3,0× le capital investi.',
          },
        ],
      },
      {
        id: 'pro_ingenierie_formation',
        name: 'Ingénierie de Formation & Conseil B2B : Vendre son Expertise',
        code: 'PRO-FOR',
        totalHours: 6,
        skillDomain: 'langage',
        description:
          'Concevoir des programmes exécutifs pour entreprises et ministères, tarification à la valeur (value-based pricing) et mesure du ROI formation (Kirkpatrick).',
        simType: 'entrepreneurship',
        keyTopics: ['Value-based pricing', 'Modèle Kirkpatrick (4 niveaux)', 'Vente de compétences B2B'],
        practiceScenario: {
          roleTitle: 'Directeur Fondateur — Cabinet de Formation & Conseil Exécutif',
          companyContext:
            'Vous proposez à un groupe de distribution un séminaire pratique SYSCOHADA + Trésorerie + Recouvrement pour 25 cadres, permettant de récupérer 80 000 USD de cash bloqué en créances et pénalités fiscales évitées dès le 1er trimestre.',
          taskPrompt: 'Quelle approche commerciale justifie des honoraires de 15 000 USD bien plus facilement qu’un tarif journalier bas ?',
          inputType: 'choice',
          inputLabel: 'Stratégie de tarification',
          options: [
            'La tarification basée sur la valeur créée (15 000 USD pour 80 000 USD de gains mesurés = ROI > 400 % pour le client)',
            'Casser les prix à 200 USD en présentant la formation comme une dépense théorique sans impact',
            'Refuser de signer un programme détaillé',
            'Promettre des diapositives copiées sans cas réel de l’entreprise',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Un dirigeant client n’hésite jamais à payer 15 000 USD si votre intervention démontre un gain net chiffré de 80 000 USD.',
        },
        sessions: [
          {
            id: 'pro_for_s1',
            title: 'Séance 1 : Diagnostic des compétences et Value-Based Pricing',
            durationHours: 3,
            objective: 'Ne jamais vendre un simple "cours catalogue", mais résoudre une perte économique client.',
            lessonBody:
              'Avant de chiffrer votre offre de formateur-consultant, réalisez un diagnostic rapide des douleurs mesurables du client (taux de rebut, retards de facturation, pénalités fiscales, turnover). Concevez ensuite un parcours sur mesure garantissant des livrables applicables dès le lundi matin.',
            concreteExample:
              'Intégrer 2 demi-journées de mise en œuvre directement sur le logiciel et les vrais dossiers du client rend l’offre irremplaçable.',
            checkQuestion: 'Comment un formateur d’élite fixe-t-il ses honoraires auprès d’une entreprise ?',
            checkOptions: [
              'En proportion de la valeur économique, des économies ou de la conformité critique générée pour le client',
              'Au hasard sans diagnostic préalable',
              'Toujours moins cher que ses propres frais de déplacement',
              'Sans contrat de prestation',
            ],
            correctIndex: 0,
            checkExplanation: 'La valeur démontrée rend le prix secondaire face au retour sur investissement.',
          },
          {
            id: 'pro_for_s2',
            title: 'Séance 2 : Évaluation à 4 niveaux de Kirkpatrick & Fidélisation B2B',
            durationHours: 3,
            objective: 'Prouver l’impact à 90 jours pour décrocher des contrats annuels récurrents.',
            lessonBody:
              'Donald Kirkpatrick évalue la formation sur 4 paliers : 1) Réaction des participants, 2) Apprentissage mesuré (test), 3) Transfert en comportement au poste de travail, 4) Résultats financiers/opérationnels sur l’entreprise à J+90.',
            concreteExample:
              'Revenir 60 jours après le séminaire pour auditer les gains de délais de clôture comptable transforme un client ponctuel en partenaire pluriannuel.',
            checkQuestion: 'Quel niveau de Kirkpatrick convainc définitivement un PDG ou un DAF de renouveler votre contrat de formation ?',
            checkOptions: [
              'Le Niveau 4 : l’impact mesurable sur les résultats opérationnels et financiers de l’entreprise',
              'Uniquement la qualité des pauses café',
              'Le nombre de stylos distribués',
              'L’absence totale d’évaluation post-formation',
            ],
            correctIndex: 0,
            checkExplanation: 'La preuve du transfert sur les KPI d’entreprise fidélise les grands comptes.',
          },
        ],
        quizQuestions: [
          {
            question: 'Quels sont les 4 niveaux d’évaluation de la formation selon Kirkpatrick ?',
            options: [
              'Réaction, Apprentissage, Comportement (transfert au poste), Résultats d’entreprise',
              'Prix, Acompte, Facture, Relance',
              'Maternelle, Primaire, Secondaire, Master',
              'Actif, Passif, Produits, Charges',
            ],
            correctIndex: 0,
            explanation: 'Aller jusqu’aux niveaux 3 et 4 distingue les vrais experts des simples conférenciers.',
          },
        ],
      },
      {
        id: 'pro_conseil_admin',
        name: 'Gouvernance de Conseil d’Administration & Audit Public Souverain',
        code: 'PRO-CA',
        totalHours: 6,
        skillDomain: 'social',
        description:
          'Devoir fiduciaire d’administrateur, animation du Comité d’Audit et des Risques, rémunération des dirigeants et contrôle des entreprises publiques.',
        simType: 'law_case',
        keyTopics: ['Devoir fiduciaire (Loyauté & Diligence)', 'Comité d’Audit & Risques', 'Gouvernance d’entreprises publiques'],
        practiceScenario: {
          roleTitle: 'Administrateur Indépendant — Président du Comité d’Audit',
          companyContext:
            'Lors de l’arrêté des comptes annuels d’une grande société d’État, la Direction Générale vous demande d’approuver une écriture comptable gonflant artificiellement le résultat de 12 M USD avant la remise de primes.',
          taskPrompt: 'Quelle obligation légale et éthique dicte votre conduite au Conseil d’Administration ?',
          inputType: 'choice',
          inputLabel: 'Décision d’administrateur',
          options: [
            'Exiger la correction immédiate des comptes avec le Commissaire aux Comptes et consigner votre opposition formelle au procès-verbal',
            'Signer discrètement pour ne pas déranger la Direction Générale',
            'Accepter contre un complément de jetons de présence',
            'Ignorer le rapport des auditeurs externes',
          ],
          expectedOptionIndex: 0,
          stepByStepHint:
            'Le devoir fiduciaire de diligence et de loyauté engage la responsabilité civile et pénale personnelle des administrateurs qui valident sciemment des comptes inexacts.',
        },
        sessions: [
          {
            id: 'pro_ca_s1',
            title: 'Séance 1 : Devoirs de diligence, loyauté et responsabilité de l’administrateur',
            durationHours: 3,
            objective: 'Siéger avec compétence critique plutôt que d’être un simple figurant.',
            lessonBody:
              'Un administrateur compétent étudie chaque dossier avant séance, challenge les hypothèses de risque (liquidité, conformité, cybersécurité), déclare tout conflit d’intérêts et exige la traçabilité écrite de ses réserves au procès-verbal.',
            concreteExample:
              'En droit OHADA, l’administrateur qui n’a pas fait acter son opposition écrite reste solidairement exposé aux fautes de gestion collégiales.',
            checkQuestion: 'Quels sont les deux piliers juridiques du devoir fiduciaire d’un administrateur de société ?',
            checkOptions: [
              'Le devoir de diligence (s’informer et contrôler sérieusement) et le devoir de loyauté (servir l’intérêt social sans conflit d’intérêts)',
              'Le devoir de silence et d’obéissance aveugle',
              'Le droit d’utiliser la trésorerie à titre personnel',
              'L’absence de présence aux réunions',
            ],
            correctIndex: 0,
            checkExplanation: 'Diligence et loyauté protègent les actionnaires, les salariés et l’intérêt public.',
          },
          {
            id: 'pro_ca_s2',
            title: 'Séance 2 : Redresser la gouvernance des entreprises du portefeuille de l’État',
            durationHours: 3,
            objective: 'Appliquer contrats de performance et transparence aux sociétés publiques.',
            lessonBody:
              'Une entreprise publique (énergie, port, transport, mines) doit être soumise à la même discipline qu’un champion privé : conseil professionnalisé recruté sur mérite, contrat-programme triennal chiffré, comptes certifiés publiés chaque année et séparation stricte entre mission de service public financée et gestion commerciale.',
            concreteExample:
              'Publier chaque année les états financiers certifiés des grandes sociétés publiques réduit drastiquement le besoin de subventions d’équilibre.',
            checkQuestion: 'Quel mécanisme assainit durablement les grandes entreprises publiques ?',
            checkOptions: [
              'Contrats de performance chiffrés, administrateurs nommés sur compétence, audit indépendant et publication annuelle des comptes',
              'Absence totale d’audit externe et de bilan annuel',
              'Nomination sans qualification technique',
              'Confusion entre budget de l’entreprise et caisses personnelles',
            ],
            correctIndex: 0,
            checkExplanation: 'Transparence et contrats de performance transforment les entreprises publiques en moteurs budgétaires.',
          },
        ],
        quizQuestions: [
          {
            question: 'Que doit faire un administrateur en désaccord sérieux avec une décision illégale ou risquée votée par la majorité du Conseil ?',
            options: [
              'Voter contre et faire consigner expressément son opposition motivée au procès-verbal de la séance',
              'Voter pour afin de garder une bonne ambiance',
              'Ne pas lire le procès-verbal',
              'Détruire les archives du Comité d’Audit',
            ],
            correctIndex: 0,
            explanation: 'L’opposition consignée au procès-verbal matérialise la diligence de l’administrateur.',
          },
        ],
      },
    ],
    workshop: {
      id: 'ws_pro',
      typeLabel: 'Simulation Souveraine de Carrière',
      title: 'Décision de Direction Générale, Entrepreneuriat ou Cabinet d’État',
      location: 'Conseil d’Administration & Parlement Économique',
      description: 'Prendre une décision chiffrée de haut niveau dans votre voie professionnelle.',
      situation:
        'Que vous soyez DAF salarié, PDG créateur de votre cabinet ou Ministre réformateur, on vous confie 50 M USD pour redresser une filière industrielle déficitaire en 18 mois avec tolérance zéro sur la corruption.',
      tasks: [
        'Définir votre rôle choisi (Cadre Salarié, PDG Entrepreneur, ou Professeur/Homme d’État).',
        'Énoncer 3 décisions financières/opérationnelles chiffrées.',
        'Présenter le mécanisme d’audit garantissant la transparence totale.',
      ],
      reflectionPrompt: 'Exposez votre plan d’action exécutif :',
    },
    passageExamQuestions: [
      {
        question: 'Pour évaluer la création de valeur absolue d’un investissement stratégique, le DAF retient :',
        options: ['La VAN (Valeur Actuelle Nette)', 'Le coût d’achat brut seul', 'La taille des bureaux', 'Uniquement le délai'],
        correctIndex: 0,
        explanation: 'La VAN mesure la valeur nette ajoutée actualisée.',
        difficulty: 'intermediaire',
      },
      {
        question: 'Un fonds investit 3 M USD à 9 M USD pré-money. Sa part post-money est de :',
        options: ['25 %', '33,3 %', '20 %', '12 %'],
        correctIndex: 0,
        explanation: '3 / (9 + 3) = 25 %.',
        difficulty: 'intermediaire',
      },
      {
        question: 'En crise aiguë de trésorerie, quel instrument pilote les encaissements et sorties à court terme ?',
        options: [
          'Le plan de trésorerie hebdomadaire sur 13 semaines',
          'Une étude marketing de notoriété sur 5 ans',
          'La modification du logo de l’entreprise',
          'Le blocage des factures clients',
        ],
        correctIndex: 0,
        explanation: 'Le suivi hebdomadaire 13 semaines évite la cessation de paiements surprise.',
        difficulty: 'base',
      },
      {
        question: 'La BATNA (MESORE) en négociation désigne :',
        options: [
          'La meilleure solution de repli dont vous disposez en cas d’échec des pourparlers',
          'Une remise accordée sans contrepartie',
          'L’impôt sur les dividendes',
          'Le coût historique d’un actif amorti',
        ],
        correctIndex: 0,
        explanation: 'Elle détermine votre pouvoir de négociation et votre point de rupture.',
        difficulty: 'intermediaire',
      },
    ],
  },
];

export const BEYOND_CLASS_MISSIONS: BeyondMission[] = [
  {
    id: 'beyond_bcc',
    categoryLabel: 'Immersion Haute Banque',
    title: 'Stage d’Observation en Haute Banque (BCC) & Politique Monétaire',
    institution: 'Banque Centrale & Stabilité Macroéconomique',
    difficulty: 'Niveau Élite · Libre d’accès',
    description:
      'Observer les mécanismes réels du taux directeur, des réserves obligatoires, des adjudications de devises et de la lutte contre l’inflation.',
    situation:
      'La liquidité excédentaire sur le marché interbancaire fait pression sur le taux de change (+8 % en 2 mois). Vous êtes observateur au Comité de Politique Monétaire et devez rédiger un avis technique.',
    deliverables: [
      'Diagnostiquer l’impact d’un relèvement du taux directeur de +200 points de base.',
      'Expliquer l’effet combiné d’une hausse du coefficient de réserves obligatoires.',
      'Recommander une mesure de coordination avec le Trésor Public.',
    ],
    reflectionPrompt: 'Soumettez votre note d’observation monétaire (ou passez à l’oral devant le Jury) :',
    supportsLiveJury: true,
  },
  {
    id: 'beyond_zlecaf',
    categoryLabel: 'Diplomatie Économique',
    title: 'Stage d’Immersion en Cabinet Stratégique & Diplomatie ZLECAf',
    institution: 'Cabinet Stratégique Panafricain & Commerce Extérieur',
    difficulty: 'Niveau Élite · Libre d’accès',
    description:
      'Structurer des accords commerciaux transfrontaliers, règles d’origine et corridors industriels dans la Zone de Libre-Échange Continentale Africaine.',
    situation:
      'Deux pays voisins souhaitent supprimer les barrières non tarifaires sur les produits manufacturés tout en protégeant la traçabilité douanière contre la réexportation frauduleuse.',
    deliverables: [
      'Définir le mécanisme des Certificats d’Origine numériques vérifiables aux frontières.',
      'Proposer un corridor logistique et guichet unique frontalier.',
      'Chiffrer l’impact attendu sur la compétitivité des PME exportatrices.',
    ],
    reflectionPrompt: 'Présentez votre mémo de diplomatie économique ZLECAf :',
    supportsLiveJury: true,
  },
  {
    id: 'beyond_ma',
    categoryLabel: 'Projet Tutoré M&A',
    title: 'Projet Tutoré d’Ingénierie Financière & Fusions-Acquisitions (M&A)',
    institution: 'Banque d’Affaires & Structuration de Capitaux',
    difficulty: 'Niveau Élite · Libre d’accès',
    description:
      'Monter de A à Z un dossier de fusion-acquisition avec valorisation DCF/Multiples, structuration dette/equity et clause de Garantie d’Actif et de Passif.',
    situation:
      'Vous conseillez le rachat d’un réseau logistique générant 120 M CDF d’EBITDA avec 80 M de dette nette, valorisé à 5,5× EBITDA. Le financement combine 60 % de fonds propres et 40 % de dette senior.',
    deliverables: [
      'Calculer la Valeur d’Entreprise (EV) et la Valeur des Fonds Propres (Equity).',
      'Vérifier la capacité de remboursement de la dette senior.',
      'Rédiger deux points clés de Due Diligence fiscale et sociale.',
    ],
    reflectionPrompt: 'Déposez votre modèle d’ingénierie M&A :',
    supportsLiveJury: true,
  },
  {
    id: 'beyond_cyber',
    categoryLabel: 'Mission d’État',
    title: 'Mission d’État en Cyber-Souveraineté & Infrastructures Critiques',
    institution: 'Conseil National du Numérique & Infrastructures Critiques',
    difficulty: 'Souveraineté Nationale · Libre d’accès',
    description:
      'Protéger les registres fiscaux, systèmes de paiement nationaux, réseaux énergétiques et données publiques souveraines.',
    situation:
      'L’État migre ses registres fonciers, fiscaux et marchés publics vers une infrastructure numérique unifiée. Vous dirigez la mission d’audit de résilience et de souveraineté.',
    deliverables: [
      'Exiger le chiffrement de bout en bout, la journalisation infalsifiable et le principe du moindre privilège.',
      'Planifier la continuité d’activité (PCA) et les sauvegardes géoredondantes.',
      'Établir une gouvernance stricte empêchant toute fuite ou altération de données.',
    ],
    reflectionPrompt: 'Présentez votre rapport de mission d’État en cyber-souveraineté :',
    supportsLiveJury: true,
  },
  {
    id: 'beyond_these',
    categoryLabel: 'Jury Suprême en Direct',
    title: 'Soutenance de Thèse Doctorale — Jury Suprême (Voix & Direct)',
    institution: 'Chaire Suprême des Hauts Savants & Hommes d’État',
    difficulty: 'Excellence Absolue · Oral en Direct',
    description:
      'Espace dédié à la rédaction de votre thèse souveraine et à sa défense orale en face-à-face direct devant le Jury Suprême IA.',
    situation:
      'Face à un jury de trois hauts professeurs et stratèges d’État, défendez votre vision complète unissant Entrepreneuriat (EGPME), Finance publique rigoureuse et Transformation scientifique de la société.',
    deliverables: [
      'Formuler votre thèse centrale en 3 à 5 phrases denses.',
      'Démontrer la viabilité économique, juridique et éthique de votre modèle.',
      'Passer l’échange oral en direct devant le Jury Suprême IA.',
    ],
    reflectionPrompt: 'Rédigez l’abstract de votre thèse avant l’ouverture du Jury en direct :',
    supportsLiveJury: true,
  },
];
