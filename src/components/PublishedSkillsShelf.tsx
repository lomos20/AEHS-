import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, RefreshCw, Search } from 'lucide-react';
import { fetchPublishedSkills, type PublishedSkillItem } from '../utils/studioFirestoreSync';

/**
 * Compact, zero-AI-call shelf inside LibraryAndDocsHub displaying validated book skills
 * published by AEHS admins/creators (bounded Firestore query, limit <= 25).
 */
export const PublishedSkillsShelf: React.FC = () => {
  const [items, setItems] = useState<PublishedSkillItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});

  const loadSkills = async () => {
    setLoading(true);
    const res = await fetchPublishedSkills();
    if (res.ok && res.data) {
      setItems(res.data);
    }
    setLoading(false);
  };

  useEffect(() => {
    void loadSkills();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        s.keyConcepts.some((c) => c.toLowerCase().includes(q)) ||
        s.glossary.some(
          (g) => g.term.toLowerCase().includes(q) || g.definition.toLowerCase().includes(q)
        )
    );
  }, [items, search]);

  if (!loading && items.length === 0) {
    return null;
  }

  return (
    <div className="rounded-xl border border-[#D9E1EC] dark:border-[#243146] bg-white dark:bg-[#111927] p-4 sm:p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#1877F2] dark:text-[#60A5FA]" />
          <h3 className="text-sm font-bold text-[#0F172A] dark:text-white">
            Fiches &amp; Quiz publiés ({items.length})
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-[#64748B] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer les fiches…"
              className="pl-8 pr-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B121E] text-xs text-[#0F172A] dark:text-slate-100 placeholder:text-[#64748B] focus:outline-none focus:border-[#1877F2] w-44 sm:w-56"
            />
          </div>
          <button
            type="button"
            onClick={() => void loadSkills()}
            className="p-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] text-[#475569] dark:text-slate-300 cursor-pointer"
            title="Actualiser les fiches"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && items.length === 0 ? (
        <div className="text-xs text-[#64748B] dark:text-slate-400 py-3">
          Chargement des fiches validées…
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((skill) => {
            const open = expandedId === skill.id;
            return (
              <div
                key={skill.id}
                className="rounded-xl border border-[#E2E8F0] dark:border-[#243146] bg-[#F8FAFC] dark:bg-[#0B121E]/70 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : skill.id)}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-[#F1F5F9] dark:hover:bg-[#162032]"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[#0F172A] dark:text-white truncate">
                      {skill.title}
                    </div>
                    <div className="text-[11px] text-[#64748B] dark:text-slate-400">
                      {skill.author} · {skill.chapterCount} ch. · {skill.glossary.length} déf. ·{' '}
                      {skill.quiz.length} QCM
                    </div>
                  </div>
                  {open ? (
                    <ChevronUp className="w-4 h-4 text-[#64748B] shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#64748B] shrink-0" />
                  )}
                </button>

                {open && (
                  <div className="px-4 pb-4 pt-2 border-t border-[#E2E8F0] dark:border-[#243146] space-y-3">
                    <p className="text-xs text-[#334155] dark:text-slate-200 leading-relaxed">
                      {skill.summary}
                    </p>

                    {skill.keyConcepts.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {skill.keyConcepts.map((c) => (
                          <span
                            key={c}
                            className="px-2 py-0.5 rounded bg-white dark:bg-[#111927] border border-[#CBD5E1] dark:border-[#243146] text-[11px] text-[#334155] dark:text-slate-200"
                          >
                            {c}
                          </span>
                        ))}
                      </div>
                    )}

                    {skill.glossary.length > 0 && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {skill.glossary.map((g, idx) => (
                          <div
                            key={`${g.term}-${idx}`}
                            className="p-2.5 rounded-lg bg-white dark:bg-[#111927] border border-[#E2E8F0] dark:border-[#243146] text-xs"
                          >
                            <div className="font-bold text-[#1877F2] dark:text-[#60A5FA]">
                              {g.term}
                            </div>
                            <div className="text-[#475569] dark:text-slate-300 mt-0.5">
                              {g.definition}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {skill.quiz.length > 0 && (
                      <div className="space-y-2.5 pt-1">
                        <div className="text-[11px] font-bold uppercase tracking-wide text-[#475569] dark:text-slate-400">
                          Auto-évaluation rapide
                        </div>
                        {skill.quiz.map((q) => {
                          const key = `${skill.id}:${q.id}`;
                          const chosen = quizAnswers[key];
                          const answered = typeof chosen === 'number';
                          return (
                            <div
                              key={key}
                              className="p-3 rounded-lg bg-white dark:bg-[#111927] border border-[#E2E8F0] dark:border-[#243146] space-y-2"
                            >
                              <div className="text-xs font-semibold text-[#0F172A] dark:text-slate-100">
                                {q.prompt}
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                                {q.options.map((opt, idx) => {
                                  const isRight = idx === q.correctIndex;
                                  const isChosen = chosen === idx;
                                  let cls =
                                    'bg-[#F8FAFC] dark:bg-[#0B121E] border-[#CBD5E1] dark:border-[#243146] text-[#334155] dark:text-slate-200 hover:bg-[#EFF6FF] dark:hover:bg-[#162032]';
                                  if (answered && isRight) {
                                    cls =
                                      'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-400 text-emerald-800 dark:text-emerald-200';
                                  } else if (answered && isChosen && !isRight) {
                                    cls =
                                      'bg-rose-50 dark:bg-rose-500/15 border-rose-400 text-rose-800 dark:text-rose-200';
                                  }
                                  return (
                                    <button
                                      key={idx}
                                      type="button"
                                      onClick={() =>
                                        setQuizAnswers((prev) => ({ ...prev, [key]: idx }))
                                      }
                                      className={`text-left px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${cls}`}
                                    >
                                      {String.fromCharCode(65 + idx)}. {opt}
                                    </button>
                                  );
                                })}
                              </div>
                              {answered && (
                                <div className="text-[11px] text-[#475569] dark:text-slate-400">
                                  {q.explanation}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
