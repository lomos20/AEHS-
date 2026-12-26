import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Clock, Flag, GraduationCap, ShieldCheck } from 'lucide-react';
import type { AcademicStage } from '../data/curriculumTypes';
import { buildCurriculumProfile } from '../utils/curriculumProfiles';

interface CurriculumProfilePanelProps {
  stage: AcademicStage;
}

export const CurriculumProfilePanel: React.FC<CurriculumProfilePanelProps> = ({ stage }) => {
  const [expanded, setExpanded] = useState(false);
  const profile = useMemo(() => buildCurriculumProfile(stage), [stage]);

  return (
    <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 shadow-xs">
      <button
        type="button"
        onClick={() => setExpanded((value) => !value)}
        aria-expanded={expanded}
        className="w-full flex items-start justify-between gap-3 text-left cursor-pointer"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[#0F4C81] dark:text-[#38BDF8]">
            <GraduationCap className="w-4 h-4" />
            Référentiel académique AEHS · {profile.version}
          </div>
          <h2 className="mt-1 font-display text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
            {profile.title}
          </h2>
          <div className="mt-1 flex flex-wrap gap-3 text-xs text-[#475569] dark:text-[#94A3B8]">
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{profile.indicativeHours} h indicatives</span>
            <span>{profile.courseCount} matières</span>
            <span>{profile.sessionCount} séances</span>
          </div>
        </div>
        {expanded ? <ChevronUp className="w-5 h-5 shrink-0" /> : <ChevronDown className="w-5 h-5 shrink-0" />}
      </button>

      {expanded && (
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-lg border border-[#D9E1EC] dark:border-[#243146] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8]">Prérequis</h3>
            <ul className="list-disc list-inside text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
              {profile.prerequisites.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className="rounded-lg border border-[#D9E1EC] dark:border-[#243146] p-3 space-y-2">
            <h3 className="text-xs font-bold text-[#047857] dark:text-emerald-400 flex items-center gap-1"><Flag className="w-3.5 h-3.5" />Objectifs</h3>
            <ul className="list-disc list-inside text-xs text-[#475569] dark:text-[#94A3B8] space-y-1">
              {profile.learningObjectives.map((item) => <li key={item}>{item}</li>)}
            </ul>
          </div>
          <div className="md:col-span-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] p-3">
            <h3 className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">Évaluations et passage</h3>
            <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {profile.assessments.map((item) => (
                <div key={item} className="text-xs rounded-md bg-[#EFF3F8] dark:bg-[#182235] px-2.5 py-2">{item}</div>
              ))}
              {profile.passageCriteria.map((item) => (
                <div key={item} className="text-xs rounded-md border border-[#D9E1EC] dark:border-[#243146] px-2.5 py-2">Critère : {item}</div>
              ))}
            </div>
          </div>
          <div className="md:col-span-2 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-xs text-amber-900 dark:text-amber-200 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{profile.disclaimer}</span>
          </div>
        </div>
      )}
    </section>
  );
};
