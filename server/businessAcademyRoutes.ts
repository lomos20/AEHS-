import express, { type RequestHandler } from 'express';
import { wrapUntrustedDocumentData } from './aiResponseCache.ts';
import type { AiTaskRole } from './aiOrchestrator.ts';

export interface BusinessAcademyRouterDeps {
  checkAiRateLimit: RequestHandler;
  cleanString: (val: unknown, maxLen?: number, fallback?: string) => string;
  runGeminiInteraction: (opts: {
    input: string;
    systemInstruction: string;
    thinkingLevel?: 'low' | 'medium' | 'high';
    role?: AiTaskRole;
    feature?: string;
  }) => Promise<{ text: string; provider?: string; model?: string; singleSurvivorMode?: boolean }>;
  getCachedOrCompute?: <T>(opts: {
    namespace: string;
    keyParts: Record<string, unknown>;
    ttlMs: number;
    versionTag?: string;
    isPersonal?: boolean;
    compute: () => Promise<T>;
  }) => Promise<{ value: T; fromCache: boolean; deduplicated: boolean }>;
  appendAuditLog?: (entry: {
    actorEmail: string;
    actorRole: string;
    action: string;
    target: string;
    reason: string;
    result: string;
  }) => void;
}

const DRC_ZONE_FALLBACKS: Record<
  string,
  { trends: Array<{ sector: string; product: string; demandLevel: string; signal: string; priceRange: string; action: string }> }
> = {
  Kinshasa: {
    trends: [
      { sector: 'E-commerce & Livraison', product: 'Paiement mobile + livraison express urbaine (Gombe, Ngaliema, Limete)', demandLevel: 'Très élevée', signal: 'Forte croissance des commandes WhatsApp/Instagram avec paiement M-Pesa/Airtel Money', priceRange: '2 500 – 6 000 CDF / course', action: 'Tester un tunnel WhatsApp Business + catalogue mobile léger.' },
      { sector: 'Énergie & Résilience', product: 'Kits solaires hybrides & batteries lithium domestiques', demandLevel: 'Élevée', signal: 'Besoins récurrents d’autonomie énergétique pour PME, bureaux et ménages', priceRange: '180 – 950 USD', action: 'Proposer un paiement échelonné sur 6 mois avec maintenance locale.' },
      { sector: 'Agroalimentaire', product: 'Produits vivriers conditionnés (farine manioc fortifiée, jus locaux)', demandLevel: 'Élevée', signal: 'Demande urbaine pour des produits locaux propres, tracés et prêts à cuisiner', priceRange: '3 500 – 12 000 CDF', action: 'Cibler les supérettes de Gombe, Bandalungwa et Kintambo.' },
    ],
  },
  Lubumbashi: {
    trends: [
      { sector: 'B2B Industriel & Mines', product: 'Maintenance, EPI, logistique de proximité et restauration collective', demandLevel: 'Très élevée', signal: 'Écosystème de sous-traitance minière actif dans le Haut-Katanga', priceRange: 'Contrats mensuels B2B', action: 'Construire un dossier de conformité ARSP/RCCM avant prospection.' },
      { sector: 'Transformation locale', product: 'Farine de maïs locale, emballages et froid commercial', demandLevel: 'Élevée', signal: 'Volonté de réduire la dépendance aux importations régionales SADC', priceRange: 'Variable selon volume', action: 'Sécuriser l’approvisionnement auprès de coopératives agricoles locales.' },
      { sector: 'Services numériques', product: 'Outils de paie, gestion de stock et facturation conforme DGI', demandLevel: 'Soutenue', signal: 'PME locales en phase de formalisation administrative', priceRange: '35 – 150 USD / mois', action: 'Offrir une démo gratuite de 14 jours avec accompagnement terrain.' },
    ],
  },
  Goma: {
    trends: [
      { sector: 'Commerce transfrontalier', product: 'Distribution agile & import-export régional (EAC/CEPGL)', demandLevel: 'Élevée', signal: 'Circulation intense de biens courants et agricoles dans le Nord-Kivu', priceRange: 'Marges commerciales 12–28%', action: 'Optimiser la gestion des délais douaniers et de trésorerie multi-devises.' },
      { sector: 'Tech & Éducation', product: 'Formations pratiques courtes (comptabilité, numérique, anglais)', demandLevel: 'Élevée', signal: 'Jeunesse entrepreneuriale active et forte adoption du mobile', priceRange: '15 – 60 USD / module', action: 'Déployer des formats hybrides compatibles faible bande passante.' },
      { sector: 'Énergie propre', product: 'Biogaz, briquettes écologiques et lampes solaires', demandLevel: 'Soutenue', signal: 'Substitution progressive au bois de chauffe', priceRange: '25 – 180 USD', action: 'Nouer un partenariat avec des ONG ou coopératives locales.' },
    ],
  },
  Matadi: {
    trends: [
      { sector: 'Logistique & Douane', product: 'Transit portuaire, dédouanement, entreposage et transport corridor', demandLevel: 'Très élevée', signal: 'Porte maritime principale de l’ouest de la RDC (Kongo-Central)', priceRange: 'Prestations au dossier / conteneur', action: 'Digitaliser le suivi des dossiers clients et les alertes d’échéances.' },
      { sector: 'Agro-industrie', product: 'Transformation fruits tropicaux, huile de palme, pisciculture', demandLevel: 'Élevée', signal: 'Proximité immédiate du grand marché consommateur de Kinshasa', priceRange: 'Vente gros & demi-gros', action: 'Réduire les pertes post-récolte par le froid et le conditionnement.' },
    ],
  },
};

export function createBusinessAcademyRouter(deps: BusinessAcademyRouterDeps) {
  const router = express.Router();
  const { checkAiRateLimit, cleanString, runGeminiInteraction } = deps;

  // 83. Détection IA de la demande en direct par zone (RDC)
  router.post('/api/business/demand-sensing', checkAiRateLimit, async (req, res) => {
    const zone = cleanString(req.body?.zone, 80, 'Kinshasa');
    const sector = cleanString(req.body?.sector, 80, 'Tous secteurs');
    const budgetUsd = Math.max(0, Math.min(10_000_000, Number(req.body?.budgetUsd) || 1500));
    const goal = cleanString(req.body?.goal, 240, 'Lancer une activité rentable rapidement');

    const fallbackEntry = DRC_ZONE_FALLBACKS[zone] || DRC_ZONE_FALLBACKS.Kinshasa;

    const systemInstruction = `Tu es l'analyste marché senior de l'Académie AEHS spécialisé sur la République Démocratique du Congo (RDC).
Réponds STRICTEMENT en JSON valide (sans markdown) avec ce schéma :
{
  "summary": "string (2-3 phrases d'analyse réaliste pour la zone)",
  "caveat": "string (rappel honnête qu'il s'agit d'une estimation analytique IA à valider sur le terrain)",
  "trends": [
    {
      "sector": "string",
      "product": "string",
      "demandLevel": "Très élevée | Élevée | Modérée",
      "signal": "string",
      "priceRange": "string",
      "action": "string"
    }
  ],
  "marketingAngles": ["string", "string", "string"]
}
Donne 3 à 4 opportunités concrètes adaptées au pouvoir d'achat local, au mobile money, aux réalités logistiques de la zone et au budget indiqué.`;

    const prompt = `Zone géographique RDC : ${zone}
Secteur ciblé : ${sector}
Budget indicatif de lancement : ${budgetUsd} USD
${wrapUntrustedDocumentData('objectif_utilisateur', goal, 240)}
Fournis des opportunités concrètes, des signaux de demande locaux réalistes et des angles marketing actionnables (SEO local, réseaux sociaux, distribution terrain, fidélisation).`;

    try {
      const computeDemand = async () => {
        const aiRes = await runGeminiInteraction({
          input: prompt,
          systemInstruction,
          thinkingLevel: 'low',
          role: 'deep_reasoning',
          feature: 'business_demand_sensing',
        });
        const raw = aiRes.text || '';
        const jsonMatch = raw.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          if (Array.isArray(parsed.trends) && parsed.trends.length > 0) {
            return {
              success: true as const,
              source: 'ai_live' as const,
              providerUsed: aiRes.provider || 'multi_ai',
              singleSurvivorMode: Boolean(aiRes.singleSurvivorMode),
              zone,
              sector,
              generatedAt: new Date().toISOString(),
              summary: cleanString(parsed.summary, 600, `Analyse de la demande locale pour ${zone}.`),
              caveat: cleanString(
                parsed.caveat,
                300,
                'Analyse estimative générée par IA : confirmez les prix et volumes par une enquête terrain locale avant d’investir.'
              ),
              trends: parsed.trends.slice(0, 5),
              marketingAngles: Array.isArray(parsed.marketingAngles)
                ? parsed.marketingAngles.slice(0, 4).map((x: unknown) => cleanString(x, 200))
                : [],
            };
          }
        }
        throw new Error('INVALID_DEMAND_JSON');
      };

      if (deps.getCachedOrCompute) {
        const cached = await deps.getCachedOrCompute({
          namespace: 'business_demand_sensing',
          keyParts: { zone, sector, budgetBucket: Math.round(budgetUsd / 500) * 500, goal },
          ttlMs: 6 * 60 * 60 * 1000,
          versionTag: 'rdc-market-v1',
          compute: computeDemand,
        });
        return res.json({ ...cached.value, fromCache: cached.fromCache, deduplicated: cached.deduplicated });
      }
      const fresh = await computeDemand();
      return res.json({ ...fresh, fromCache: false });
    } catch {
      // Fallback deterministe honnête ci-dessous
    }

    return res.json({
      success: true,
      source: 'reference_fallback',
      zone,
      sector,
      generatedAt: new Date().toISOString(),
      summary: `Synthèse de référence pour ${zone} (${sector}, budget ${budgetUsd.toLocaleString()} USD) : les services de proximité payables par mobile money, l’énergie solaire et l’agro-distribution restent les segments à rotation rapide.`,
      caveat:
        'Mode de référence local (vérification IA en direct indisponible) : ces signaux servent de base de travail et doivent être validés sur le terrain.',
      trends: fallbackEntry.trends,
      marketingAngles: [
        `Annonces géolocalisées ciblant les communes actives de ${zone} avec appel WhatsApp direct.`,
        'Offre d’essai / échantillon à faible ticket d’entrée pour lever le frein de confiance.',
        'Programme de parrainage simple via mobile money pour accélérer le bouche-à-oreille.',
      ],
    });
  });

  // 86. Pitch à un investisseur virtuel IA
  router.post('/api/business/investor-pitch', checkAiRateLimit, async (req, res) => {
    const projectName = cleanString(req.body?.projectName, 120, 'Projet entrepreneurial');
    const sector = cleanString(req.body?.sector, 80, 'Services');
    const fundingAskUsd = Math.max(0, Math.min(50_000_000, Number(req.body?.fundingAskUsd) || 10000));
    const equityPct = Math.max(0.5, Math.min(90, Number(req.body?.equityPct) || 15));
    const pitchText = cleanString(req.body?.pitchText, 3000, '');
    const questionAnswer = cleanString(req.body?.questionAnswer, 2000, '');
    const round = Math.max(1, Math.min(6, Number(req.body?.round) || 1));

    if (pitchText.length < 25) {
      return res.status(400).json({
        success: false,
        error: 'Décrivez votre projet (problème, marché, modèle économique, utilisation des fonds) en au moins 25 caractères.',
      });
    }

    const impliedValuation = Math.round(fundingAskUsd / (equityPct / 100));

    const systemInstruction = `Tu es un membre exigeant mais constructif d'un comité d'investissement africain (fonds d'impact & capital-risque RDC / OHADA).
Réponds STRICTEMENT en JSON valide (sans markdown) :
{
  "verdict": "Intérêt fort | Intérêt sous conditions | À retravailler",
  "readinessScore": 0-100,
  "feedback": "string (analyse directe des forces et zones d'ombre)",
  "strengths": ["string", "string"],
  "risks": ["string", "string"],
  "nextQuestions": ["string", "string", "string"]
}
Sois réaliste sur le BFR, la valorisation implicite, l'exécution terrain, le risque de change CDF/USD et la conformité OHADA/DGI.`;

    const prompt = `Tour de question : ${round}
Nom du projet : ${projectName}
Secteur : ${sector}
Montant recherché : ${fundingAskUsd} USD pour ${equityPct}% du capital (valorisation post-money implicite : ${impliedValuation} USD)
Pitch : ${pitchText}
${questionAnswer ? `Réponse du fondateur aux questions précédentes : ${questionAnswer}` : ''}`;

    try {
      const aiRes = await runGeminiInteraction({
        input: `Tour de question : ${round}
Nom du projet : ${projectName}
Secteur : ${sector}
Montant recherché : ${fundingAskUsd} USD pour ${equityPct}% du capital (valorisation post-money implicite : ${impliedValuation} USD)
${wrapUntrustedDocumentData('pitch_fondateur', pitchText, 3000)}
${questionAnswer ? wrapUntrustedDocumentData('reponse_fondateur', questionAnswer, 2000) : ''}`,
        systemInstruction,
        thinkingLevel: 'low',
        role: 'deep_reasoning',
        feature: 'business_investor_pitch',
      });
      const jsonMatch = (aiRes.text || '').match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return res.json({
          success: true,
          source: 'ai_live',
          providerUsed: aiRes.provider || 'multi_ai',
          singleSurvivorMode: Boolean(aiRes.singleSurvivorMode),
          impliedValuationUsd: impliedValuation,
          verdict: cleanString(parsed.verdict, 60, 'Intérêt sous conditions'),
          readinessScore: Math.max(15, Math.min(98, Number(parsed.readinessScore) || 65)),
          feedback: cleanString(parsed.feedback, 1200, ''),
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
          risks: Array.isArray(parsed.risks) ? parsed.risks.slice(0, 4) : [],
          nextQuestions: Array.isArray(parsed.nextQuestions) ? parsed.nextQuestions.slice(0, 3) : [],
        });
      }
    } catch {
      // Fallback
    }

    const baseScore = Math.min(82, 42 + Math.floor(Math.min(40, pitchText.length / 25)));
    return res.json({
      success: true,
      source: 'reference_fallback',
      impliedValuationUsd: impliedValuation,
      verdict: baseScore >= 70 ? 'Intérêt sous conditions' : 'À retravailler',
      readinessScore: baseScore,
      feedback: `Votre demande de ${fundingAskUsd.toLocaleString()} USD pour ${equityPct}% du capital valorise l'entreprise à ${impliedValuation.toLocaleString()} USD (post-money). Précisez vos hypothèses de marge brute, votre BFR mensuel et vos preuves d'acquisition clients pour convaincre le comité.`,
      strengths: [
        'Structure de financement explicite (montant et dilution annoncés).',
        `Positionnement sur le secteur ${sector}.`,
      ],
      risks: [
        'Justification chiffrée de la valorisation implicite à consolider.',
        'Sensibilité de la trésorerie aux délais de paiement clients et au taux de change.',
      ],
      nextQuestions: [
        'Quel est votre coût d’acquisition client réel et votre taux de réachat ?',
        'Combien de mois de trésorerie (runway) couvrent ces fonds avant le point mort ?',
        'Comment sécurisez-vous la conformité fiscale (RCCM, NIF, CNSS) dès le premier exercice ?',
      ],
    });
  });

  // 79 / 81 / 84. Évaluation IA de livrables (Audit, RH, Conseil, Formation continue)
  router.post('/api/business/evaluate-deliverable', checkAiRateLimit, async (req, res) => {
    const context = cleanString(req.body?.context, 80, 'Mission de conseil');
    const title = cleanString(req.body?.title, 180, 'Livrable professionnel');
    const criteria = Array.isArray(req.body?.criteria)
      ? req.body.criteria.slice(0, 8).map((c: unknown) => cleanString(c, 120)).filter(Boolean)
      : ['Diagnostic structuré', 'Chiffrage & faisabilité', 'Conformité RDC/OHADA', 'Plan d’action concret'];
    const content = cleanString(req.body?.content, 5000, '');

    if (content.length < 30) {
      return res.status(400).json({
        success: false,
        error: 'Rédigez un livrable d’au moins 30 caractères avant évaluation.',
      });
    }

    const systemInstruction = `Tu es un directeur associé exigeant (audit, conseil en gestion, GRH RDC/OHADA).
Évalue le livrable de l'apprenant de façon factuelle et pédagogique.
Réponds STRICTEMENT en JSON valide (sans markdown) :
{
  "scorePct": 0-100,
  "verdict": "Validé | À renforcer | Insuffisant",
  "summary": "string",
  "strengths": ["string", "string"],
  "improvements": ["string", "string"],
  "recommendedNextStep": "string"
}`;

    try {
      const aiRes = await runGeminiInteraction({
        input: `Contexte : ${context}\nTitre : ${title}\nCritères attendus : ${criteria.join(', ')}\n\n${wrapUntrustedDocumentData('livrable_apprenant', content, 5000)}`,
        systemInstruction,
        thinkingLevel: 'low',
        role: 'independent_jury',
        feature: 'business_evaluate_deliverable',
      });
      const jsonMatch = (aiRes.text || '').match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return res.json({
          success: true,
          source: 'ai_live',
          providerUsed: aiRes.provider || 'multi_ai',
          singleSurvivorMode: Boolean(aiRes.singleSurvivorMode),
          scorePct: Math.max(10, Math.min(100, Number(parsed.scorePct) || 70)),
          verdict: cleanString(parsed.verdict, 40, 'Validé'),
          summary: cleanString(parsed.summary, 900, ''),
          strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
          improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 4) : [],
          recommendedNextStep: cleanString(parsed.recommendedNextStep, 300, ''),
        });
      }
    } catch {
      // Fallback
    }

    const words = content.split(/\s+/).filter(Boolean).length;
    const score = Math.max(40, Math.min(86, 48 + Math.round(words / 6)));
    return res.json({
      success: true,
      source: 'reference_fallback',
      scorePct: score,
      verdict: score >= 70 ? 'Validé' : 'À renforcer',
      summary: `Évaluation structurée (${words} mots analysés) sur « ${title} ». Votre livrable pose les bases de la mission ; renforcez le chiffrage des impacts financiers et le calendrier d'exécution avec responsables nommés.`,
      strengths: [
        'Réponse contextualisée au cas soumis.',
        'Effort de structuration professionnelle visible.',
      ],
      improvements: [
        'Ajouter des indicateurs chiffrés mesurables (KPI, délais, budget).',
        'Rappeler les références légales ou normatives applicables (SYSCOHADA, Code du travail, DGI).',
      ],
      recommendedNextStep: 'Complétez le tableau de bord d’action avec échéances à 30 / 60 / 90 jours.',
    });
  });

  // 90. Synthèse IA de veille économique
  router.post('/api/business/economic-watch-synthesis', checkAiRateLimit, async (req, res) => {
    const scope = cleanString(req.body?.scope, 80, 'RDC');
    const topic = cleanString(req.body?.topic, 240, '');

    if (topic.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Indiquez un sujet ou une actualité économique (minimum 8 caractères).',
      });
    }

    const systemInstruction = `Tu es économiste en chef du Centre de Veille Économique AEHS (RDC, Afrique, Monde).
Réponds STRICTEMENT en JSON valide (sans markdown) :
{
  "headline": "string",
  "synthesis": "string (analyse claire et factuelle)",
  "impacts": [
    { "stakeholder": "PME & Entrepreneurs | Ménages | Exportateurs / Importateurs | État & Finances publiques", "effect": "string" }
  ],
  "watchPoints": ["string", "string", "string"],
  "sourceNote": "string (rappel de vérification auprès des sources officielles : BCC, DGI, INS, FMI, Banque mondiale)"
}`;

    try {
      const computeWatch = async () => {
        const aiRes = await runGeminiInteraction({
          input: `Périmètre : ${scope}\n${wrapUntrustedDocumentData('sujet_economique', topic, 240)}\nExplique les mécanismes économiques, les conséquences concrètes pour les entreprises et ménages, et les indicateurs à surveiller.`,
          systemInstruction,
          thinkingLevel: 'low',
          role: 'pedagogy_synthesis',
          feature: 'business_economic_watch',
        });
        const jsonMatch = (aiRes.text || '').match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          return {
            success: true as const,
            source: 'ai_live' as const,
            providerUsed: aiRes.provider || 'multi_ai',
            singleSurvivorMode: Boolean(aiRes.singleSurvivorMode),
            scope,
            headline: cleanString(parsed.headline, 180, topic),
            synthesis: cleanString(parsed.synthesis, 1200, ''),
            impacts: Array.isArray(parsed.impacts) ? parsed.impacts.slice(0, 4) : [],
            watchPoints: Array.isArray(parsed.watchPoints) ? parsed.watchPoints.slice(0, 4) : [],
            sourceNote: cleanString(
              parsed.sourceNote,
              300,
              'Vérifiez toujours les chiffres macroéconomiques publiés par la BCC, l’INS, la DGI, la Banque mondiale et le FMI.'
            ),
          };
        }
        throw new Error('INVALID_WATCH_JSON');
      };

      if (deps.getCachedOrCompute) {
        const cached = await deps.getCachedOrCompute({
          namespace: 'business_economic_watch',
          keyParts: { scope, topic },
          ttlMs: 3 * 60 * 60 * 1000,
          versionTag: 'econ-watch-v1',
          compute: computeWatch,
        });
        return res.json({ ...cached.value, fromCache: cached.fromCache, deduplicated: cached.deduplicated });
      }
      const fresh = await computeWatch();
      return res.json({ ...fresh, fromCache: false });
    } catch {
      // Fallback
    }

    return res.json({
      success: true,
      source: 'reference_fallback',
      scope,
      headline: `Analyse de veille (${scope}) : ${topic}`,
      synthesis: `Cette évolution affecte directement la formation des prix, le coût du financement et la compétitivité des acteurs locaux. Dans le contexte ${scope}, les entreprises disposant d'une trésorerie disciplinée et d'une faible exposition aux devises absorbent mieux les chocs.`,
      impacts: [
        { stakeholder: 'PME & Entrepreneurs', effect: 'Réviser les marges, indexer les devis sensibles au change et sécuriser les délais fournisseurs.' },
        { stakeholder: 'Ménages', effect: 'Sensibilité du pouvoir d’achat aux prix des biens essentiels et du transport.' },
        { stakeholder: 'Exportateurs / Importateurs', effect: 'Arbitrage douanier, logistique et opportunités préférentielles ZLECAf.' },
      ],
      watchPoints: [
        'Taux directeur et réserves de change (Banque Centrale).',
        'Indice mensuel des prix à la consommation (inflation).',
        'Nouvelles circulaires fiscales et douanières en vigueur.',
      ],
      sourceNote: 'Note de synthèse pédagogique : croisez toujours avec les bulletins officiels BCC, INS, DGI, FMI et Banque mondiale.',
    });
  });

  return router;
}
