import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Cpu,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AEHS_DIGITAL_LEARNING_CONTRACT,
} from '../data/aehsInstitution';
import {
  ACTIVITY_CONTINUITY_POLICY,
  type SessionActivityType,
} from '../engine/trustworthyContinuity';
import {
  loadInterfaceProfile,
  mergeInterfaceProfiles,
  restorePreviousInterfacePreferences,
  saveInterfaceProfileLocal,
  updateInterfacePreferences,
  type StoredInterfaceProfile,
} from '../utils/interfacePreferences';
import { SessionContinuityBadge } from './SessionContinuityBadge';

interface ModelReleaseSummary {
  releaseId: string;
  modelId: string;
  provider: 'gemini' | 'openai' | 'openrouter';
  configurationVersion: string;
  promptVersion: string;
  releaseStatus: string;
  testSuiteVersion: string;
  lastTestScorePct?: number;
}

interface InterfaceContinuityPanelProps {
  uid?: string;
  syncState: 'local_only' | 'pending' | 'server_confirmed' | 'submission_accepted' | 'conflict' | 'failed';
  remoteProfile?: StoredInterfaceProfile;
  onProfileChange?: (profile: StoredInterfaceProfile) => void;
}

export const InterfaceContinuityPanel: React.FC<InterfaceContinuityPanelProps> = ({
  uid,
  syncState,
  remoteProfile,
  onProfileChange,
}) => {
  const [profile, setProfile] = useState<StoredInterfaceProfile>(() =>
    mergeInterfaceProfiles(loadInterfaceProfile(uid), remoteProfile)
  );
  const [releases, setReleases] = useState<ModelReleaseSummary[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const merged = mergeInterfaceProfiles(loadInterfaceProfile(uid), remoteProfile);
    saveInterfaceProfileLocal(merged, uid);
    setProfile(merged);
  }, [uid, remoteProfile?.updatedAt]);

  useEffect(() => {
    let active = true;
    fetch('/api/integrated-learning/ai-releases')
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { releases?: ModelReleaseSummary[] } | null) => {
        if (active && data?.releases) setReleases(data.releases);
      })
      .catch(() => {
        // Hors ligne : garder l'état local sans bruit
      });
    return () => {
      active = false;
    };
  }, [uid]);

  const handlePatch = (patch: Partial<StoredInterfaceProfile['current']>) => {
    const next = updateInterfacePreferences(patch, uid);
    setProfile(next);
    onProfileChange?.(next);
    setFeedback(
      onProfileChange
        ? 'Préférence unifiée enregistrée localement et synchronisée avec votre compte.'
        : 'Préférence personnelle enregistrée. Les changements réseau ne la modifieront pas.'
    );
  };

  const handleRestore = () => {
    if (!profile.previous) {
      setFeedback('Aucune configuration antérieure enregistrée à restaurer.');
      return;
    }
    const restored = restorePreviousInterfacePreferences(uid);
    setProfile(restored);
    onProfileChange?.(restored);
    setFeedback('Interface habituelle restaurée.');
  };

  const prefs = profile.current;

  return (
    <div className="space-y-6">
      {/* 1. Continuité fiable des sessions */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#0B57D0] dark:text-[#78A6FA]">
            Proposition n° 49 · Continuité hors connexion
          </p>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            État réel de vos sessions &amp; règles par activité
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            Un enregistrement local sur votre appareil n’est jamais confondu avec une confirmation du serveur.
          </p>
        </div>

        <SessionContinuityBadge
          syncState={syncState}
          activityLabel="Passeport & Formations"
        />

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
          {(['lesson', 'exercise', 'exam', 'project', 'internship'] as SessionActivityType[]).map((kind) => {
            const p = ACTIVITY_CONTINUITY_POLICY[kind];
            return (
              <div
                key={kind}
                className="rounded-lg border border-[#E6ECF3] dark:border-[#1E2A3D] bg-[#F8FAFC] dark:bg-[#162033] p-3"
              >
                <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{p.label}</p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">{p.offlineRule}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Personnalisation réversible et stabilité d'interface */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <SlidersHorizontal className="w-5 h-5 text-[#0B57D0] dark:text-[#78A6FA] mt-0.5 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Personnalisation réversible &amp; accessibilité
              </h2>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                Vos réglages de lecture et de navigation restent fixes même si la connexion ralentit.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRestore}
            disabled={!profile.previous}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] px-3 py-2 text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0B57D0] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restaurer mon interface habituelle</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Taille du texte</span>
            <select
              value={prefs.textScale}
              onChange={(e) => handlePatch({ textScale: e.target.value as 'normal' | 'large' | 'extra-large' })}
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#162033] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="normal">Normale</option>
              <option value="large">Agrandie</option>
              <option value="extra-large">Très grande</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Densité d’affichage</span>
            <select
              value={prefs.contentDensity}
              onChange={(e) => handlePatch({ contentDensity: e.target.value as 'comfortable' | 'compact' })}
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#162033] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="comfortable">Confortable</option>
              <option value="compact">Compacte</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Navigation</span>
            <select
              value={prefs.navigationLayout}
              onChange={(e) => handlePatch({ navigationLayout: e.target.value as 'bottom' | 'sidebar' })}
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#162033] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="sidebar">Latérale / bureau</option>
              <option value="bottom">En bas (mobile)</option>
            </select>
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-[#475569] dark:text-[#94A3B8]">Vue des contenus</span>
            <select
              value={prefs.preferredView}
              onChange={(e) => handlePatch({ preferredView: e.target.value as 'list' | 'grid' })}
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#162033] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="grid">Grille</option>
              <option value="list">Liste</option>
            </select>
          </label>

          <label className="flex items-center gap-2 rounded-lg border border-[#E6ECF3] dark:border-[#1E2A3D] bg-[#F8FAFC] dark:bg-[#162033] px-3 py-2 mt-4 sm:mt-5 cursor-pointer text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={prefs.reducedMotion}
              onChange={(e) => handlePatch({ reducedMotion: e.target.checked })}
              className="rounded"
            />
            <span>Réduire les animations</span>
          </label>
        </div>

        <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
          Source unique unifiée avec le tiroir d’accessibilité · Profil v{prefs.profileVersion}
          {remoteProfile?.updatedAt ? ' · Synchronisation multi-appareils active (priorité au réglage le plus récent).' : ' · Enregistrement local prêt à synchroniser.'}
        </p>

        {feedback && (
          <p className="text-xs text-[#0B57D0] dark:text-[#78A6FA] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>{feedback}</span>
          </p>
        )}
      </section>

      {/* 2b. Garde-fou anti-illusion de maîtrise (4 preuves) */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[#0B57D0] dark:text-[#78A6FA]">
            Anti-illusion de maîtrise · Validation à 4 dimensions
          </p>
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Comprendre une explication IA ne suffit pas à valider une compétence
          </h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
            La maîtrise durable exige quatre preuves cohérentes (sans conflit entre évaluations guidées et autonomes).
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { title: '1. Acquisition', desc: 'Comprendre la notion et réussir les premiers exercices fondamentaux.' },
            { title: '2. Rétention', desc: 'Retrouver la méthode après un délai sans relire le corrigé.' },
            { title: '3. Transfert', desc: 'Appliquer la compétence à une situation PME/OHADA nouvelle.' },
            { title: '4. Autonomie', desc: 'Produire et justifier sa décision sans assistance IA excessive.' },
          ].map((dim) => (
            <div
              key={dim.title}
              className="rounded-lg border border-[#E6ECF3] dark:border-[#1E2A3D] bg-[#F8FAFC] dark:bg-[#162033] p-3"
            >
              <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">{dim.title}</p>
              <p className="text-xs text-[#475569] dark:text-[#94A3B8] mt-1 leading-relaxed">{dim.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Contrat d'environnement numérique AEHS (5 engagements) */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Contrat d’environnement numérique AEHS (5 engagements)
          </h2>
        </div>
        <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
          {AEHS_DIGITAL_LEARNING_CONTRACT.map((c) => (
            <div key={c.id} className="py-3 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">{c.pillar}</p>
                <p className="text-xs text-[#475569] dark:text-[#94A3B8]">{c.guarantee}</p>
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">Réf. : {c.reference}</p>
              </div>
              <p className="text-[11px] text-[#0B57D0] dark:text-[#78A6FA] sm:text-right shrink-0 max-w-xs">
                {c.statusNote}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Contrôle de compatibilité multi-API IA */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Cpu className="w-5 h-5 text-[#0B57D0] dark:text-[#78A6FA]" />
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Versions de modèles IA gouvernées (Gemini, OpenAI, OpenRouter)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#E6ECF3] dark:border-[#1E2A3D] text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-2 pr-3 font-medium">Fournisseur</th>
                <th className="py-2 pr-3 font-medium">Modèle</th>
                <th className="py-2 pr-3 font-medium">Version prompt</th>
                <th className="py-2 pr-3 font-medium">Statut</th>
                <th className="py-2 font-medium text-right">Score suite</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
              {(releases.length > 0 ? releases : []).map((rel) => (
                <tr key={rel.releaseId}>
                  <td className="py-2.5 pr-3 font-semibold uppercase text-[#0F172A] dark:text-[#F1F5F9]">
                    {rel.provider}
                  </td>
                  <td className="py-2.5 pr-3 text-[#475569] dark:text-[#94A3B8]">{rel.modelId}</td>
                  <td className="py-2.5 pr-3 text-[#475569] dark:text-[#94A3B8]">{rel.promptVersion}</td>
                  <td className="py-2.5 pr-3 text-emerald-700 dark:text-emerald-300 font-medium">
                    {rel.releaseStatus}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-[#0F172A] dark:text-[#F1F5F9]">
                    {typeof rel.lastTestScorePct === 'number' ? `${rel.lastTestScorePct} %` : '—'}
                  </td>
                </tr>
              ))}
              {releases.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-3 text-[#64748B] dark:text-[#94A3B8]">
                    Registre chargé hors ligne — vérifié côté serveur dès la reconnexion.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
