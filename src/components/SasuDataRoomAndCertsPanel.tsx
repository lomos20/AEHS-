import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Award,
  Building2,
  CheckCircle2,
  Copy,
  FileCheck2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  EDTECH_CORPORATE_BENCHMARKS,
  IN_PERSON_AND_DIPLOMA_NOTE,
  SASU_LEGAL_CHECKLIST,
  SASU_OBJECT_SOCIAL_DRAFT,
  SASU_REVENUE_AND_EXPENSE_FLOWS,
  SPONSOR_INDEPENDENCE_CLAUSE,
} from '../data/sasuLaunchData';
import { auth } from '../firebase';

interface IssuedCert {
  certId: string;
  holderDisplayName: string;
  title: string;
  legalTierLabel: string;
  competencies: string[];
  stageOrderAtIssue: number;
  issuedBy: string;
  issuedAtIso: string;
  verificationHash: string;
  status: 'valide' | 'revoque';
  revokedReason?: string | null;
  disclaimer?: string;
}

/**
 * Matrice de contrôle visuelle déterministe (sans bibliothèque externe)
 * encodant l'identifiant + l'empreinte SHA-256 pour inspection visuelle rapide.
 */
const DeterministicSealMatrix: React.FC<{ value: string }> = ({ value }) => {
  const cells = useMemo(() => {
    const size = 11;
    const grid: boolean[] = [];
    let seed = 2166136261 >>> 0;
    for (let i = 0; i < value.length; i += 1) {
      seed ^= value.charCodeAt(i);
      seed = Math.imul(seed, 16777619) >>> 0;
    }
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        const inFinder =
          (r < 3 && c < 3) || (r < 3 && c >= size - 3) || (r >= size - 3 && c < 3);
        if (inFinder) {
          const border =
            r === 0 ||
            r === 2 ||
            r === size - 1 ||
            r === size - 3 ||
            c === 0 ||
            c === 2 ||
            c === size - 1 ||
            c === size - 3;
          grid.push(border || (r === 1 && c === 1) || (r === 1 && c === size - 2) || (r === size - 2 && c === 1));
        } else {
          seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
          grid.push((seed & 1) === 1);
        }
      }
    }
    return { size, grid };
  }, [value]);

  return (
    <svg
      width={66}
      height={66}
      viewBox={`0 0 ${cells.size} ${cells.size}`}
      role="img"
      aria-label={`Code visuel de vérification ${value}`}
      className="rounded border border-[#D9E1EC] dark:border-[#243146] bg-white p-1 shrink-0"
    >
      {cells.grid.map((filled, idx) => {
        if (!filled) return null;
        const x = idx % cells.size;
        const y = Math.floor(idx / cells.size);
        return <rect key={idx} x={x} y={y} width={1} height={1} fill="#0F172A" />;
      })}
    </svg>
  );
};

interface SasuDataRoomAndCertsPanelProps {
  holderName: string;
  currentStageOrder: number;
  validatedCompetencies: string[];
}

export const SasuDataRoomAndCertsPanel: React.FC<SasuDataRoomAndCertsPanelProps> = ({
  holderName,
  currentStageOrder,
  validatedCompetencies,
}) => {
  const [myCerts, setMyCerts] = useState<IssuedCert[]>([]);
  const [certTitle, setCertTitle] = useState('Parcours Pratique AEHS — Compétences validées');
  const [legalTier, setLegalTier] = useState<'attestation_participation' | 'certificat_interne_aehs'>(
    'attestation_participation'
  );
  const [verifyInput, setVerifyInput] = useState('');
  const [verifiedResult, setVerifiedResult] = useState<IssuedCert | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const getToken = useCallback(async () => {
    try {
      return auth.currentUser ? await auth.currentUser.getIdToken() : null;
    } catch {
      return null;
    }
  }, []);

  const loadMyCerts = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const resp = await fetch('/api/integrated-learning/certificates/mine', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (resp.ok) {
        const data = (await resp.json()) as { certificates?: IssuedCert[] };
        setMyCerts(Array.isArray(data.certificates) ? data.certificates : []);
      }
    } catch {
      // Hors ligne
    }
  }, [getToken]);

  useEffect(() => {
    void loadMyCerts();
  }, [loadMyCerts]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(label);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      setStatusMsg('Copie manuelle disponible dans le champ affiché.');
    }
  };

  const handleIssueCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    const token = await getToken();
    if (!token) {
      setStatusMsg('Connectez-vous pour émettre un certificat vérifiable.');
      return;
    }
    const resp = await fetch('/api/integrated-learning/certificates/issue', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        holderDisplayName: holderName || 'Apprenant AEHS',
        title: certTitle.trim(),
        legalTier,
        stageOrderAtIssue: currentStageOrder,
        competencies:
          validatedCompetencies.length > 0
            ? validatedCompetencies
            : ['Fondamentaux & méthodologie AEHS'],
      }),
    });
    const data = (await resp.json()) as { error?: string; certificate?: IssuedCert };
    if (!resp.ok) {
      setStatusMsg(data.error || 'Émission impossible pour le moment.');
      return;
    }
    if (data.certificate) {
      setVerifyInput(data.certificate.certId);
      setStatusMsg(`Certificat émis et enregistré : ${data.certificate.certId}`);
    }
    await loadMyCerts();
  };

  const handleVerifyPublic = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setVerifiedResult(null);
    const cleaned = verifyInput.trim().toUpperCase();
    if (!cleaned) return;
    const resp = await fetch(
      `/api/integrated-learning/certificates/verify/${encodeURIComponent(cleaned)}`
    );
    const data = (await resp.json()) as { error?: string; verification?: IssuedCert };
    if (!resp.ok || !data.verification) {
      setStatusMsg(data.error || 'Identifiant introuvable dans le registre.');
      return;
    }
    setVerifiedResult(data.verification);
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] px-4 py-2.5 text-xs sm:text-sm text-[#0F172A] dark:text-[#F1F5F9]">
          {statusMsg}
        </div>
      )}

      {/* 1. Vérification publique des certificats */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Émettre un certificat privé vérifiable
            </h2>
          </div>
          <form onSubmit={(e) => void handleIssueCertificate(e)} className="space-y-3">
            <input
              type="text"
              required
              value={certTitle}
              onChange={(e) => setCertTitle(e.target.value)}
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <select
              value={legalTier}
              onChange={(e) =>
                setLegalTier(
                  e.target.value === 'certificat_interne_aehs'
                    ? 'certificat_interne_aehs'
                    : 'attestation_participation'
                )
              }
              className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm text-[#0F172A] dark:text-[#F1F5F9]"
            >
              <option value="attestation_participation">Attestation de participation (privée AEHS)</option>
              <option value="certificat_interne_aehs">
                Certificat interne AEHS (exige 1 niveau ou 1 preuve synchronisée)
              </option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg bg-[#0B57D0] hover:bg-[#0842A0] text-white text-xs sm:text-sm font-medium cursor-pointer whitespace-nowrap shrink-0"
            >
              Émettre &amp; générer l’identifiant
            </button>
          </form>

          {myCerts.length > 0 && (
            <div className="pt-3 border-t border-[#E6ECF3] dark:border-[#1E2A3D] space-y-3">
              {myCerts.slice(0, 4).map((cert) => (
                <div
                  key={cert.certId}
                  className="flex items-start gap-3 p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E6ECF3] dark:border-[#1E2A3D]"
                >
                  <DeterministicSealMatrix value={`${cert.certId}:${cert.verificationHash}`} />
                  <div className="min-w-0 flex-1 text-xs space-y-1">
                    <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate">
                      {cert.title}
                    </p>
                    <p className="font-mono text-[#0B57D0] dark:text-[#78A6FA]">{cert.certId}</p>
                    <p className="text-[#64748B] dark:text-[#94A3B8]">
                      {cert.legalTierLabel} · Empreinte {cert.verificationHash.slice(0, 12)}…
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleCopy(cert.certId, cert.certId)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0B57D0] dark:text-[#78A6FA] hover:underline cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>{copiedId === cert.certId ? 'ID copié' : 'Copier l’ID de vérification'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-4">
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Vérifier un certificat (employeurs &amp; partenaires)
            </h2>
          </div>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            Contrôle public par identifiant unique — aucune donnée privée (email, UID ou date de
            naissance) n’est exposée.
          </p>
          <form onSubmit={(e) => void handleVerifyPublic(e)} className="flex gap-2">
            <input
              type="text"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="Ex. AEHS-CERT-2026-A1B2C3D4"
              className="flex-1 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-sm font-mono text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] text-xs sm:text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0B57D0] cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="w-4 h-4" />
              <span>Vérifier</span>
            </button>
          </form>

          {verifiedResult && (
            <div className="p-4 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] flex items-start gap-3">
              <DeterministicSealMatrix
                value={`${verifiedResult.certId}:${verifiedResult.verificationHash}`}
              />
              <div className="text-xs space-y-1 min-w-0">
                <p className="font-semibold text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
                  <CheckCircle2
                    className={`w-4 h-4 shrink-0 ${
                      verifiedResult.status === 'valide'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-[#B42318]'
                    }`}
                  />
                  <span>
                    {verifiedResult.status === 'valide' ? 'Authentique & valide' : 'Révoqué'} ·{' '}
                    {verifiedResult.certId}
                  </span>
                </p>
                <p className="text-[#0F172A] dark:text-[#F1F5F9]">
                  Titulaire : {verifiedResult.holderDisplayName} — {verifiedResult.title}
                </p>
                <p className="text-[#64748B] dark:text-[#94A3B8]">
                  {verifiedResult.legalTierLabel} · Palier {verifiedResult.stageOrderAtIssue}/16 ·{' '}
                  {new Date(verifiedResult.issuedAtIso).toLocaleDateString('fr-FR')}
                </p>
                <p className="text-[#64748B] dark:text-[#94A3B8]">
                  Empreinte SHA-256 : <span className="font-mono">{verifiedResult.verificationHash}</span>
                </p>
                {verifiedResult.disclaimer && (
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-1">
                    {verifiedResult.disclaimer}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* 2. Dossier d'entreprise SASU (OHADA / RDC) & Objet social GUCE */}
      <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
              <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                Dossier Entreprise SASU (OHADA / RDC) — Prêt pour Guichet Unique
              </h2>
            </div>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] max-w-3xl">
              Structure choisie : <strong>SASU</strong> (société par actions simplifiée unipersonnelle)
              évoluant vers une <strong>SAS</strong> uniquement lors de l’entrée de cofondateurs ou
              d’investisseurs au capital.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy(SASU_OBJECT_SOCIAL_DRAFT, 'objet')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copiedId === 'objet' ? 'Objet social copié' : 'Copier l’objet social'}</span>
          </button>
        </div>

        <div className="p-4 rounded-lg bg-[#F8FAFC] dark:bg-[#0B1220] border border-[#E6ECF3] dark:border-[#1E2A3D] space-y-2">
          <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Proposition d’objet social large (statuts SASU — RDC / OHADA)
          </p>
          <p className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
            {SASU_OBJECT_SOCIAL_DRAFT}
          </p>
          <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8] pt-1">
            {IN_PERSON_AND_DIPLOMA_NOTE}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#D9E1EC] dark:border-[#243146] text-xs text-[#64748B] dark:text-[#94A3B8]">
                <th className="py-2 pr-3 font-medium">Flux financier</th>
                <th className="py-2 px-3 font-medium">Catégorie SYSCOHADA</th>
                <th className="py-2 px-3 font-medium">Nature juridique</th>
                <th className="py-2 pl-3 font-medium">Pièces justificatives</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
              {SASU_REVENUE_AND_EXPENSE_FLOWS.map((f) => (
                <tr key={f.id}>
                  <td className="py-2.5 pr-3 font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {f.label}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                    {f.syscohadaHint}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#475569] dark:text-[#94A3B8]">
                    {f.legalNature}
                  </td>
                  <td className="py-2.5 pl-3 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {f.proofRequired}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Checklist d'immatriculation, Clause Sponsor & Benchmarks internationaux */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
          <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            Feuille de route légale SASU
          </h2>
          <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
            {SASU_LEGAL_CHECKLIST.map((item) => (
              <div key={item.id} className="py-2.5 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                  {item.step}{' '}
                  <span className="text-[11px] font-normal text-[#0B57D0] dark:text-[#78A6FA]">
                    · {item.priority}
                  </span>
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">{item.detail}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="space-y-6">
          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
                <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                  Clause type Sponsor (indépendance du jury)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => void handleCopy(SPONSOR_INDEPENDENCE_CLAUSE, 'sponsor')}
                className="text-xs font-medium text-[#0B57D0] dark:text-[#78A6FA] hover:underline cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedId === 'sponsor' ? 'Copié' : 'Copier'}
              </button>
            </div>
            <p className="text-xs leading-relaxed text-[#475569] dark:text-[#CBD5E1]">
              {SPONSOR_INDEPENDENCE_CLAUSE}
            </p>
          </section>

          <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-3">
            <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
              Comparatif des structures EdTech &amp; jeux mondiaux
            </h2>
            <div className="divide-y divide-[#E6ECF3] dark:divide-[#1E2A3D]">
              {EDTECH_CORPORATE_BENCHMARKS.map((b) => (
                <div key={b.platform} className="py-2 first:pt-0 last:pb-0 text-xs">
                  <p className="font-medium text-[#0F172A] dark:text-[#F1F5F9]">
                    {b.platform} · <span className="font-normal text-[#64748B] dark:text-[#94A3B8]">{b.entity}</span>
                  </p>
                  <p className="text-[#64748B] dark:text-[#94A3B8]">{b.rationale}</p>
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
