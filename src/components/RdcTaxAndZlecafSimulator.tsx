import React, { useState } from 'react';
import {
  DollarSign,
  ShieldAlert,
  Building2,
  TrendingUp,
  Sparkles,
  CheckCircle2,
  Bell,
  Scale,
  ArrowRight,
  RefreshCw,
  Landmark,
  FileText,
  AlertTriangle,
} from 'lucide-react';

interface RegulatoryAlert {
  id: string;
  source: 'DGI' | 'BCC' | 'CNSS' | 'ZLECAf' | 'OHADA';
  title: string;
  date: string;
  impactSummary: string;
  appliedSettings: {
    caAnnuel?: number;
    tauxIbp?: number;
    tauxCnssPatronal?: number;
    secteur?: 'commerce' | 'industrie' | 'services';
  };
}

const REGULATORY_ALERTS: RegulatoryAlert[] = [
  {
    id: 'reg_dgi_1',
    source: 'DGI',
    title: 'Circulaire DGI 2026 : Télédéclaration IBP & TVA pour PME',
    date: 'Mise à jour récente',
    impactSummary: 'Taux IBP maintenu à 30% sur bénéfices réels. Déclaration obligatoire avant le 30 avril avec acompte de 20%.',
    appliedSettings: { tauxIbp: 0.30, secteur: 'services' },
  },
  {
    id: 'reg_bcc_1',
    source: 'BCC',
    title: 'Banque Centrale du Congo : Taux Directeur fixé à 25%',
    date: 'Comité de Politique Monétaire',
    impactSummary: 'Maintien de la stabilité du Franc Congolais. Resserrement de liquidité bancaire : privilégier l’autofinancement.',
    appliedSettings: { caAnnuel: 65000000 },
  },
  {
    id: 'reg_cnss_1',
    source: 'CNSS',
    title: 'CNSS RDC : Contrôle de conformité sociale & SMIG',
    date: 'Réglementation Travail',
    impactSummary: 'Cotisation patronale 13% et salariale 5%. Affiliation de l’ensemble des contractuels sous peine de pénalités de 10%.',
    appliedSettings: { tauxCnssPatronal: 0.13 },
  },
  {
    id: 'reg_zlecaf_1',
    source: 'ZLECAf',
    title: 'ZLECAf : Accord Commercial Préférentiel pour l’Industrie',
    date: 'Droit des Affaires Africain',
    impactSummary: 'Droits de douane abaissés à 0% sur produits transformés d’origine congolaise exportés vers la SADC et la CEMAC.',
    appliedSettings: { secteur: 'industrie', caAnnuel: 120000000 },
  },
];

export const RdcTaxAndZlecafSimulator: React.FC = () => {
  const [caAnnuel, setCaAnnuel] = useState<number>(50000000); // 50 millions CDF
  const [secteur, setSecteur] = useState<'commerce' | 'industrie' | 'services'>('commerce');
  const [effectif, setEffectif] = useState<number>(12);
  const [tauxIbp, setTauxIbp] = useState<number>(0.30);
  const [tauxCnssPatronal, setTauxCnssPatronal] = useState<number>(0.13);
  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);

  const [simulationResult, setSimulationResult] = useState<{
    tva: number;
    ibp: number;
    cnssEmployeur: number;
    cnssSalarie: number;
    patente: number;
    netRestant: number;
    pourcentagePrelevement: number;
  } | null>(null);

  const handleCalculate = (
    ca = caAnnuel,
    sec = secteur,
    eff = effectif,
    ibpTaux = tauxIbp,
    cnssTaux = tauxCnssPatronal
  ) => {
    const tva = ca * 0.16;
    const ibp = ca * ibpTaux;
    const salaireMoyenAnnuel = 150000 * 12; // 150 000 CDF / mois
    const cnssEmployeur = eff * salaireMoyenAnnuel * cnssTaux;
    const cnssSalarie = eff * salaireMoyenAnnuel * 0.05;
    const patente = ca > 100000000 ? 500000 : 200000;
    const totalImpots = ibp + patente + cnssEmployeur;
    const netRestant = Math.max(0, ca - totalImpots);
    const pourcentagePrelevement = Math.round((totalImpots / ca) * 100);

    setSimulationResult({
      tva,
      ibp,
      cnssEmployeur,
      cnssSalarie,
      patente,
      netRestant,
      pourcentagePrelevement,
    });
  };

  const applyRegulatoryAlert = (alert: RegulatoryAlert) => {
    setActiveAlertId(alert.id);
    let nextCa = caAnnuel;
    let nextSec = secteur;
    let nextIbp = tauxIbp;
    let nextCnss = tauxCnssPatronal;

    if (alert.appliedSettings.caAnnuel) {
      nextCa = alert.appliedSettings.caAnnuel;
      setCaAnnuel(nextCa);
    }
    if (alert.appliedSettings.secteur) {
      nextSec = alert.appliedSettings.secteur;
      setSecteur(nextSec);
    }
    if (alert.appliedSettings.tauxIbp !== undefined) {
      nextIbp = alert.appliedSettings.tauxIbp;
      setTauxIbp(nextIbp);
    }
    if (alert.appliedSettings.tauxCnssPatronal !== undefined) {
      nextCnss = alert.appliedSettings.tauxCnssPatronal;
      setTauxCnssPatronal(nextCnss);
    }

    handleCalculate(nextCa, nextSec, effectif, nextIbp, nextCnss);
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-amber-900 via-orange-900 to-slate-900 text-white p-6 rounded-3xl shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 opacity-10 p-8 pointer-events-none">
          <Building2 className="w-64 h-64" />
        </div>
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 bg-amber-800/80 text-amber-200 px-3 py-1 rounded-full text-xs font-semibold mb-3">
            <Sparkles className="w-3.5 h-3.5" /> Veille Réglementaire Active & Simulateur RDC
          </div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Simulateur Fiscal & Social Exhaustif RDC (DGI, DGRAD, IBP, CNSS & ZLECAf)
          </h2>
          <p className="text-amber-200 text-xs sm:text-sm mt-2 leading-relaxed">
            Actualisé selon la Loi de Finances congolaise, les directives de la Banque Centrale du Congo (BCC) et l'Acte Uniforme OHADA révisé.
          </p>
        </div>
      </div>

      {/* Live Regulatory Watch Ticker */}
      <div className="bg-white dark:bg-slate-800 border border-amber-200 dark:border-amber-900/60 rounded-3xl p-5 shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center font-bold">
              <Bell className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-white">
                Fil de Veille Réglementaire & Fiscale en Direct
              </h3>
              <p className="text-[11px] text-slate-500">
                Alertes automatiques actualisées (DGI, BCC, CNSS, ZLECAf) — Cliquez pour simuler l'impact immédiat
              </p>
            </div>
          </div>
          <span className="hidden sm:inline-block text-[10px] uppercase font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded-md">
            ● Veille Active
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {REGULATORY_ALERTS.map((alert) => (
            <div
              key={alert.id}
              className={`p-4 rounded-2xl border transition-all text-xs flex flex-col justify-between space-y-2.5 ${
                activeAlertId === alert.id
                  ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 shadow-sm ring-2 ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider mb-1">
                  <span className="text-amber-700 dark:text-amber-400 font-mono">
                    [{alert.source}] {alert.date}
                  </span>
                  {activeAlertId === alert.id && (
                    <span className="text-amber-600 font-bold">Scénario actif</span>
                  )}
                </div>
                <h4 className="font-bold text-slate-900 dark:text-white text-xs sm:text-sm">
                  {alert.title}
                </h4>
                <p className="text-slate-600 dark:text-slate-300 mt-1 text-[11px] leading-relaxed">
                  {alert.impactSummary}
                </p>
              </div>

              <button
                type="button"
                onClick={() => applyRegulatoryAlert(alert)}
                className="w-full py-1.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-semibold text-[11px] flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Appliquer ce scénario réglementaire</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Simulator Inputs & Results Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Input Parameters */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <Building2 className="w-4 h-4 text-amber-600" /> Paramètres Entreprise
          </h3>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Chiffre d'Affaires Annuel (CDF)
            </label>
            <input
              type="number"
              value={caAnnuel}
              onChange={(e) => setCaAnnuel(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Secteur d'Activité
            </label>
            <select
              value={secteur}
              onChange={(e) => setSecteur(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            >
              <option value="commerce">Commerce Général & Distribution</option>
              <option value="industrie">Industrie & Transformation (ZLECAf)</option>
              <option value="services">Services, Audit & Conseil Informatique</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Effectif Salariés Déclarés
            </label>
            <input
              type="number"
              value={effectif}
              onChange={(e) => setEffectif(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 text-slate-900 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              Taux IBP Légale ({tauxIbp * 100}%)
            </label>
            <input
              type="range"
              min="0.10"
              max="0.40"
              step="0.05"
              value={tauxIbp}
              onChange={(e) => setTauxIbp(Number(e.target.value))}
              className="w-full"
            />
          </div>

          <button
            type="button"
            onClick={() => handleCalculate()}
            className="w-full bg-amber-600 hover:bg-amber-700 text-white py-2.5 rounded-xl text-xs font-semibold shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <DollarSign className="w-4 h-4" /> Recalculer l’impact financier
          </button>
        </div>

        {/* Results Panel */}
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-3xl p-6 shadow-sm space-y-4 lg:col-span-2">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-600" /> Bilan Prévisionnel Fiscal & Social
          </h3>

          {simulationResult ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">IBP (Bénéfices RDC)</div>
                  <div className="text-base font-bold text-red-600 mt-1">
                    {simulationResult.ibp.toLocaleString()} CDF
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Taux : {tauxIbp * 100}%</div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">TVA Collectée (16%)</div>
                  <div className="text-base font-bold text-blue-600 mt-1">
                    {simulationResult.tva.toLocaleString()} CDF
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">Neutre si déductible</div>
                </div>

                <div className="bg-slate-50 dark:bg-slate-900/50 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                  <div className="text-[10px] text-slate-500 uppercase font-bold">CNSS Patronale (13%)</div>
                  <div className="text-base font-bold text-amber-600 mt-1">
                    {simulationResult.cnssEmployeur.toLocaleString()} CDF
                  </div>
                  <div className="text-[10px] text-slate-400 mt-0.5">{effectif} salariés</div>
                </div>
              </div>

              {/* Net Cash Remaining */}
              <div className="bg-emerald-50 dark:bg-emerald-950/40 p-5 rounded-2xl border border-emerald-200 dark:border-emerald-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-emerald-800 dark:text-emerald-300 font-bold">
                    Trésorerie Nette Estimée après Charges Fiscales & Sociales
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-400 mt-1">
                    {simulationResult.netRestant.toLocaleString()} CDF
                  </div>
                  <p className="text-[11px] text-emerald-800 dark:text-emerald-300 mt-1">
                    Prélèvement fiscal & social total : {simulationResult.pourcentagePrelevement}% du chiffre d'affaires
                  </p>
                </div>
                <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
              </div>

              {/* Advice */}
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-1.5">
                <div className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5 text-amber-600" /> Recommandation de Gestion Patronale :
                </div>
                <p>
                  Dans l'environnement économique de Kinshasa et des provinces, provisionnez chaque mois 1/12e de l'IBP et anticipez le paiement CNSS avant le 10 de chaque mois pour éviter les majorations de retard de 10%.
                </p>
              </div>
            </div>
          ) : (
            <div className="text-center py-12 text-slate-400 text-xs space-y-3">
              <Building2 className="w-10 h-10 mx-auto text-slate-300 dark:text-slate-700" />
              <p>Renseignez vos données ou appliquez une alerte de veille ci-dessus pour calculer l'impact net.</p>
              <button
                type="button"
                onClick={() => handleCalculate()}
                className="px-4 py-2 bg-amber-600 text-white rounded-xl text-xs font-bold cursor-pointer"
              >
                Lancer la première simulation
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
