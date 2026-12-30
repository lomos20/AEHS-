import React, { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Lock, ShieldAlert, Undo2 } from 'lucide-react';
import { auth } from '../firebase';

interface DeletionRequest {
  uid: string;
  coolingDays: number;
  reason: string;
  requestedAtIso: string;
  scheduledDeletionAtIso: string;
  status: 'en_attente' | 'annulee';
}

interface BirthDateRequest {
  id: string;
  currentBirthDate: string;
  requestedBirthDate: string;
  evidenceRef: string;
  reason: string;
  status: 'en_examen' | 'approuvee' | 'rejetee';
  requestedAtIso: string;
  reviewNote?: string;
}

interface AccountProtectionPanelProps {
  currentBirthDate?: string;
  isAdmin?: boolean;
}

export const AccountProtectionPanel: React.FC<AccountProtectionPanelProps> = ({
  currentBirthDate,
  isAdmin = false,
}) => {
  const [deletionReq, setDeletionReq] = useState<DeletionRequest | null>(null);
  const [coolingDays, setCoolingDays] = useState<15 | 30>(30);
  const [delReason, setDelReason] = useState('');
  const [birthReqs, setBirthReqs] = useState<BirthDateRequest[]>([]);
  const [newBirthDate, setNewBirthDate] = useState('');
  const [evidenceRef, setEvidenceRef] = useState('');
  const [birthReason, setBirthReason] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const getToken = useCallback(async () => {
    try {
      return auth.currentUser ? await auth.currentUser.getIdToken() : null;
    } catch {
      return null;
    }
  }, []);

  const loadStatuses = useCallback(async () => {
    const token = await getToken();
    if (!token) return;
    try {
      const [delResp, bdResp] = await Promise.all([
        fetch('/api/integrated-learning/account/deletion-status', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/integrated-learning/birthdate/requests', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (delResp.ok) {
        const d = (await delResp.json()) as { request?: DeletionRequest | null };
        setDeletionReq(d.request || null);
      }
      if (bdResp.ok) {
        const b = (await bdResp.json()) as { requests?: BirthDateRequest[] };
        setBirthReqs(Array.isArray(b.requests) ? b.requests : []);
      }
    } catch {
      // Hors ligne
    }
  }, [getToken]);

  useEffect(() => {
    void loadStatuses();
  }, [loadStatuses]);

  const handleRequestDeletion = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const token = await getToken();
    if (!token) {
      setMsg('Connectez-vous pour enregistrer une demande de suppression différée.');
      return;
    }
    const resp = await fetch('/api/integrated-learning/account/request-deletion', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ coolingDays, reason: delReason.trim() || 'Demande personnelle' }),
    });
    const data = (await resp.json()) as { error?: string; request?: DeletionRequest };
    if (!resp.ok) {
      setMsg(data.error || 'Impossible d’enregistrer la demande.');
      return;
    }
    setDeletionReq(data.request || null);
    setDelReason('');
    setMsg(`Demande enregistrée avec délai de réflexion protecteur de ${coolingDays} jours.`);
  };

  const handleCancelDeletion = async () => {
    setMsg(null);
    const token = await getToken();
    if (!token) return;
    const resp = await fetch('/api/integrated-learning/account/cancel-deletion', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (resp.ok) {
      const data = (await resp.json()) as { request?: DeletionRequest };
      setDeletionReq(data.request || null);
      setMsg('Demande de suppression annulée. Votre compte et vos acquis restent intacts.');
    }
  };

  const handleRequestBirthDate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg(null);
    const token = await getToken();
    if (!token) {
      setMsg('Connectez-vous pour soumettre une demande avec justificatif.');
      return;
    }
    const resp = await fetch('/api/integrated-learning/birthdate/request-change', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        currentBirthDate: currentBirthDate || 'Non renseignée',
        requestedBirthDate: newBirthDate,
        evidenceRef: evidenceRef.trim(),
        reason: birthReason.trim(),
      }),
    });
    const data = (await resp.json()) as { error?: string };
    if (!resp.ok) {
      setMsg(data.error || 'Demande invalide.');
      return;
    }
    setNewBirthDate('');
    setEvidenceRef('');
    setBirthReason('');
    setMsg('Demande transmise à l’administration (aucune modification directe autorisée).');
    await loadStatuses();
  };

  const handleReviewBirthDate = async (id: string, decision: 'approuvee' | 'rejetee') => {
    setMsg(null);
    const token = await getToken();
    if (!token) return;
    const resp = await fetch(`/api/integrated-learning/birthdate/requests/${encodeURIComponent(id)}/review`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        decision,
        reviewNote:
          decision === 'approuvee'
            ? 'Justificatif vérifié par la gouvernance autorisée.'
            : 'Justificatif insuffisant ou incohérent.',
      }),
    });
    if (resp.ok) {
      setMsg(`Demande ${decision === 'approuvee' ? 'approuvée' : 'rejetée'} et journalisée.`);
      await loadStatuses();
    }
  };

  return (
    <section className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-6 space-y-5">
      <div className="flex items-center gap-2">
        <Lock className="w-4 h-4 text-[#0B57D0] dark:text-[#78A6FA]" />
        <h2 className="text-base font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          Contrôles de protection exécutoires (serveur)
        </h2>
      </div>

      {msg && (
        <p className="text-xs text-[#0B57D0] dark:text-[#78A6FA] bg-[#F8FAFC] dark:bg-[#192336] border border-[#D9E1EC] dark:border-[#243146] rounded-lg px-3 py-2">
          {msg}
        </p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Demande de modification de date de naissance */}
        <form onSubmit={(e) => void handleRequestBirthDate(e)} className="space-y-3">
          <div>
            <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
              Correction de date de naissance (admin + justificatif)
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Date actuelle : {currentBirthDate || 'Non renseignée'}. La protection mineur en dépend directement.
            </p>
          </div>
          <input
            type="date"
            required
            value={newBirthDate}
            onChange={(e) => setNewBirthDate(e.target.value)}
            className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            required
            value={evidenceRef}
            onChange={(e) => setEvidenceRef(e.target.value)}
            placeholder="Réf. justificatif (ex. Acte de naissance / Carte d’identité)"
            className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <input
            type="text"
            required
            value={birthReason}
            onChange={(e) => setBirthReason(e.target.value)}
            placeholder="Motif précis de la correction..."
            className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
          />
          <button
            type="submit"
            className="px-3.5 py-2 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#192336] text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#0B57D0] cursor-pointer whitespace-nowrap shrink-0"
          >
            Soumettre à l’administration
          </button>

          {birthReqs.length > 0 && (
            <div className="pt-2 space-y-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
              {birthReqs.slice(0, 3).map((r) => (
                <div key={r.id} className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    {r.requestedBirthDate} ({r.evidenceRef}) ·{' '}
                    {r.status === 'en_examen' ? 'En examen' : r.status === 'approuvee' ? 'Approuvée' : 'Rejetée'}
                  </span>
                  {isAdmin && r.status === 'en_examen' && (
                    <span className="inline-flex gap-2">
                      <button
                        type="button"
                        onClick={() => void handleReviewBirthDate(r.id, 'approuvee')}
                        className="text-[#0B57D0] dark:text-[#78A6FA] underline cursor-pointer"
                      >
                        Approuver
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleReviewBirthDate(r.id, 'rejetee')}
                        className="text-[#B42318] dark:text-[#F97066] underline cursor-pointer"
                      >
                        Rejeter
                      </button>
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </form>

        {/* Suppression de compte avec délai 15-30 jours */}
        <div className="space-y-3">
          <div>
            <h3 className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9] flex items-center gap-1.5">
              <CalendarClock className="w-4 h-4 text-[#B42318] dark:text-[#F97066]" />
              <span>Suppression de compte (délai de réflexion 15–30 jours)</span>
            </h3>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-0.5">
              Aucune suppression irréversible immédiate : vous pouvez annuler avant la date prévue.
            </p>
          </div>

          {deletionReq && deletionReq.status === 'en_attente' ? (
            <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-3.5 space-y-2 text-xs text-amber-950 dark:text-amber-200">
              <p className="font-medium flex items-center gap-1.5">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Suppression programmée le{' '}
                  {new Date(deletionReq.scheduledDeletionAtIso).toLocaleDateString('fr-FR')} ({deletionReq.coolingDays} j)
                </span>
              </p>
              <button
                type="button"
                onClick={() => void handleCancelDeletion()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white dark:bg-[#111927] border border-amber-300 dark:border-amber-700 font-medium text-[#0F172A] dark:text-[#F1F5F9] cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Annuler la suppression</span>
              </button>
            </div>
          ) : (
            <form onSubmit={(e) => void handleRequestDeletion(e)} className="space-y-3">
              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#475569] dark:text-[#94A3B8]">Délai protecteur :</span>
                {([15, 30] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setCoolingDays(d)}
                    className={`px-2.5 py-1 rounded-md border font-medium cursor-pointer ${
                      coolingDays === d
                        ? 'border-[#0B57D0] bg-[#0B57D0] text-white'
                        : 'border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8]'
                    }`}
                  >
                    {d} jours
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={delReason}
                onChange={(e) => setDelReason(e.target.value)}
                placeholder="Motif facultatif..."
                className="w-full rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B1220] px-3 py-2 text-xs text-[#0F172A] dark:text-[#F1F5F9]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-lg border border-[#B42318]/40 text-[#B42318] dark:text-[#F97066] text-xs font-medium hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer whitespace-nowrap shrink-0"
              >
                Programmer la suppression différée
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
