import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Award, Briefcase, CheckCircle2, Compass, QrCode, ShieldCheck } from 'lucide-react';
import { VirtualLifeState } from '../types/virtualLife';
import { getAppBaseUrl } from '../utils/whatsappShare';
import {
  COMPETENCY_MASTERY_LABELS,
  COMPETENCY_REGISTRY_VERSION,
  evaluateCompetenciesFromLife,
  PILOT_TRACK_ASSISTANT_GESTION_PME,
  SET4JOBS_RDC_SECTORS,
} from '../data/competencyRegistry';
import { SIMULATED_MISSION_TEMPLATES } from '../data/laborMarketAndCivicData';

export const CompetencyPassportPanel: React.FC<{ life: VirtualLifeState }> = ({ life }) => {
  const evaluated = useMemo(() => evaluateCompetenciesFromLife(life), [life]);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const verifyCode = useMemo(() => {
    const clean = (life.learnerName || 'AEHS').replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6);
    const done = (life.completedSessionIds?.length || 0).toString(36).toUpperCase();
    return `AEHS-P-${clean}-${done}-V${COMPETENCY_REGISTRY_VERSION.replace('.', '')}`;
  }, [life.learnerName, life.completedSessionIds]);

  useEffect(() => {
    QRCode.toDataURL(`${getAppBaseUrl()}/?cert=${encodeURIComponent(verifyCode)}`, {
      width: 112,
      margin: 1,
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [verifyCode]);

  return (
    <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 text-xs shadow-xs">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#D9E1EC] dark:border-[#243146]">
        <div className="space-y-1">
          <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
            <Award className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
            <span>Passeport de Compétences AEHS (v{COMPETENCY_REGISTRY_VERSION})</span>
          </h3>
          <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
            Distingue clairement : Réussite ponctuelle → Compréhension confirmée → Maîtrise consolidée → Maîtrise durable (J+10 / J+30). Ne constitue pas un diplôme d’État.
          </p>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-mono text-[#047857] dark:text-emerald-300">
            <QrCode className="w-3.5 h-3.5" />
            <span>Identifiant vérifiable : {verifyCode}</span>
          </div>
        </div>
        {qrDataUrl && (
          <img
            src={qrDataUrl}
            alt={`QR Code de vérification ${verifyCode}`}
            className="w-20 h-20 rounded-lg border border-[#D9E1EC] bg-white p-1 shrink-0"
          />
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {evaluated.map((item) => (
          <div
            key={item.record.id}
            className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] space-y-1"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#0F4C81] dark:text-[#38BDF8] font-bold">
                {item.record.id}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146]">
                {COMPETENCY_MASTERY_LABELS[item.level]}
              </span>
            </div>
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{item.record.title}</div>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">{item.evidenceSummary}</p>
          </div>
        ))}
      </div>

      <div className="p-3.5 rounded-xl bg-[#EBF3FA] dark:bg-[#162B44] border border-[#BFD9F2] dark:border-[#264366] space-y-2">
        <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
          <span>{PILOT_TRACK_ASSISTANT_GESTION_PME.title}</span>
        </div>
        <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
          {PILOT_TRACK_ASSISTANT_GESTION_PME.summary}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {PILOT_TRACK_ASSISTANT_GESTION_PME.milestones.map((m) => (
            <div key={m.id} className="text-[11px] flex items-start gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#0F4C81] dark:text-[#38BDF8] shrink-0 mt-0.5" />
              <span><strong>{m.order}. {m.title}</strong> — {m.deliverable}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const LaborMarketRadarPanel: React.FC = () => (
  <div className="rounded-xl bg-white dark:bg-[#111927] border border-[#D9E1EC] dark:border-[#243146] p-4 sm:p-5 space-y-4 text-xs shadow-xs">
    <div className="space-y-1 pb-2 border-b border-[#D9E1EC] dark:border-[#243146]">
      <h3 className="font-display text-sm font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-2">
        <Compass className="w-4 h-4 text-[#0F4C81] dark:text-[#38BDF8]" />
        <span>Labor Market Radar · 6 Secteurs Prioritaires RDC (SET4Jobs)</span>
      </h3>
      <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
        Aucune offre réelle n’est inventée par l’IA : les missions ci-dessous sont explicitement des <strong>missions pédagogiques simulées</strong> alignées sur les lacunes fréquentes.
      </p>
    </div>

    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
      {SET4JOBS_RDC_SECTORS.map((sec) => (
        <div key={sec.id} className="p-3 rounded-lg bg-[#EFF3F8] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] space-y-1">
          <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{sec.label}</div>
          <div className="text-[10px] text-[#0F4C81] dark:text-[#38BDF8] font-semibold">
            {sec.keySkills.join(' · ')}
          </div>
          <p className="text-[10px] text-[#475569] dark:text-[#94A3B8]">{sec.rdcContextNote}</p>
        </div>
      ))}
    </div>

    <div className="space-y-2">
      <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
        <Briefcase className="w-4 h-4 text-[#047857] dark:text-emerald-400" />
        <span>AEHS Mission Exchange (Missions pédagogiques simulées)</span>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {SIMULATED_MISSION_TEMPLATES.map((m) => (
          <div key={m.id} className="p-3 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#EFF3F8] dark:bg-[#0B111B] space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold uppercase text-[#B45309] dark:text-amber-300">
                Mission simulée · {m.competencyId}
              </span>
              <span className="text-[10px] text-[#475569] dark:text-[#94A3B8]">{m.sector}</span>
            </div>
            <div className="font-bold text-[#0F172A] dark:text-[#F1F5F9]">{m.title}</div>
            <div className="text-[10px] text-rose-700 dark:text-rose-300">Lacune ciblée : {m.gapLabel}</div>
            <p className="text-[11px] opacity-90">{m.scenario}</p>
            <div className="text-[10px] font-semibold text-[#047857] dark:text-emerald-300">Livrable : {m.deliverable}</div>
          </div>
        ))}
      </div>
    </div>
  </div>
);
