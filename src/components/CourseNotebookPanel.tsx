import React, { useEffect, useMemo, useRef, useState } from 'react';
import { NotebookPen, Plus, Save, Trash2, X } from 'lucide-react';
import { NotebookNote } from '../types/virtualLife';

interface CourseNotebookPanelProps {
  isOpen: boolean;
  onClose: () => void;
  courseId: string;
  courseName: string;
  sessionTitle: string;
  notes: NotebookNote[];
  onSaveNotes?: (nextNotes: NotebookNote[]) => void;
}

export const CourseNotebookPanel: React.FC<CourseNotebookPanelProps> = ({
  isOpen,
  onClose,
  courseId,
  courseName,
  sessionTitle,
  notes,
  onSaveNotes,
}) => {
  const draftKey = `aehs_course_notebook_draft_v1_${courseId}`;
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [localFallbackNotes, setLocalFallbackNotes] = useState<NotebookNote[]>([]);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  const effectiveNotes = notes.length > 0 || onSaveNotes ? notes : localFallbackNotes;

  const courseNotes = useMemo(
    () =>
      effectiveNotes
        .filter((n) => n.courseId === courseId || !n.courseId)
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs),
    [effectiveNotes, courseId]
  );

  useEffect(() => {
    if (!isOpen) return;
    window.setTimeout(() => closeBtnRef.current?.focus(), 20);
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw) as { title?: string; content?: string; tagInput?: string };
        if (!editingId) {
          setTitle(parsed.title || `Note — ${sessionTitle}`);
          setContent(parsed.content || '');
          setTagInput(parsed.tagInput || '');
        }
      } else if (!editingId) {
        setTitle(`Note — ${sessionTitle}`);
      }
    } catch {
      // Ignore storage access errors
    }
  }, [isOpen, draftKey, sessionTitle, editingId]);

  useEffect(() => {
    if (!isOpen || editingId) return;
    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({ title, content, tagInput })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [isOpen, editingId, draftKey, title, content, tagInput]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const commitNotes = (next: NotebookNote[]) => {
    if (onSaveNotes) {
      onSaveNotes(next);
    } else {
      setLocalFallbackNotes(next);
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    const cleanTags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const now = Date.now();
    const noteObj: NotebookNote = {
      id: editingId || `note_${now}_${Math.random().toString(36).slice(2, 6)}`,
      courseId,
      title: title.trim() || `Note — ${sessionTitle}`,
      content: content.trim(),
      tags: cleanTags.length > 0 ? cleanTags : [courseName],
      updatedAtMs: now,
    };

    const next = editingId
      ? effectiveNotes.map((n) => (n.id === editingId ? noteObj : n))
      : [noteObj, ...effectiveNotes];

    commitNotes(next);
    setEditingId(null);
    setContent('');
    setTitle(`Note — ${sessionTitle}`);
    setTagInput('');
    try {
      window.localStorage.removeItem(draftKey);
    } catch {
      // Ignore
    }
    setSaveNotice('Note enregistrée et synchronisée avec votre carnet global.');
  };

  const handleEdit = (note: NotebookNote) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    setTagInput((note.tags || []).join(', '));
    setSaveNotice(null);
  };

  const handleDelete = (noteId: string) => {
    const next = effectiveNotes.filter((n) => n.id !== noteId);
    commitNotes(next);
    if (editingId === noteId) {
      setEditingId(null);
      setContent('');
    }
    setSaveNotice('Note supprimée.');
  };

  return (
    <div
      className="fixed inset-0 z-[92] flex justify-end bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="course-notebook-title"
      onClick={onClose}
    >
      <aside
        className="w-full max-w-md h-full bg-white dark:bg-[#111927] border-l border-[#D9E1EC] dark:border-[#243146] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 sm:p-5 border-b border-[#D9E1EC] dark:border-[#243146] flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-[#0F4C81] dark:text-[#38BDF8]">
              <NotebookPen className="w-4 h-4" />
              <span>Bloc-notes du cours</span>
            </div>
            <h2
              id="course-notebook-title"
              className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9] mt-0.5 line-clamp-1"
            >
              {courseName}
            </h2>
            <p className="text-[11px] text-[#475569] dark:text-[#94A3B8]">
              Brouillon auto-sauvegardé · Enregistré dans votre carnet AEHS
            </p>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Fermer le bloc-notes"
            className="p-1.5 rounded-lg bg-[#EFF3F8] dark:bg-[#182235] border border-[#D9E1EC] dark:border-[#243146] text-[#475569] dark:text-[#94A3B8] hover:text-[#0F172A] dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          <form onSubmit={handleSave} className="space-y-2.5">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Titre de la note..."
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#0B111B] border border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Écrivez vos propres explications, résumés, exemples ou questions à retenir..."
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg bg-[#F8FAFC] dark:bg-[#0B111B] border border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9] focus:outline-none focus:ring-2 focus:ring-[#0F4C81] dark:focus:ring-[#38BDF8]"
            />
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="Mots-clés séparés par des virgules (ex: formule, définition)"
              className="w-full px-3 py-1.5 text-xs rounded-lg bg-[#F8FAFC] dark:bg-[#0B111B] border border-[#CBD5E1] dark:border-[#2B3A52] text-[#0F172A] dark:text-[#F1F5F9]"
            />
            <div className="flex items-center justify-between gap-2">
              {editingId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(null);
                    setTitle(`Note — ${sessionTitle}`);
                    setContent('');
                    setTagInput('');
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[#D9E1EC] dark:border-[#243146] text-xs font-semibold text-[#475569] dark:text-[#94A3B8] cursor-pointer"
                >
                  Annuler
                </button>
              )}
              <button
                type="submit"
                disabled={!content.trim()}
                className="ml-auto px-4 py-2 rounded-lg bg-[#0F4C81] hover:bg-[#0D3F6B] dark:bg-[#38BDF8] dark:text-[#0B111B] disabled:opacity-50 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                <span>{editingId ? 'Mettre à jour la note' : 'Enregistrer la note'}</span>
              </button>
            </div>
          </form>

          {saveNotice && (
            <div
              role="status"
              aria-live="polite"
              className="p-2.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-300/60 dark:border-emerald-700 text-[11px] font-medium text-emerald-800 dark:text-emerald-200"
            >
              {saveNotice}
            </div>
          )}

          <div className="space-y-2.5 pt-2 border-t border-[#D9E1EC] dark:border-[#243146]">
            <div className="text-xs font-bold text-[#0F172A] dark:text-[#F1F5F9]">
              Mes notes sur ce cours ({courseNotes.length})
            </div>
            {courseNotes.length === 0 ? (
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8] italic">
                Aucune note enregistrée pour l’instant. Utilisez ce bloc-notes pour garder vos explications.
              </p>
            ) : (
              courseNotes.map((note) => (
                <div
                  key={note.id}
                  className="p-3 rounded-xl bg-[#F8FAFC] dark:bg-[#0B111B] border border-[#D9E1EC] dark:border-[#243146] space-y-1.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleEdit(note)}
                      className="text-left text-xs font-bold text-[#0F4C81] dark:text-[#38BDF8] hover:underline cursor-pointer"
                    >
                      {note.title}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(note.id)}
                      aria-label={`Supprimer la note ${note.title}`}
                      className="p-1 text-[#64748B] hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="text-xs text-[#334155] dark:text-[#CBD5E1] whitespace-pre-wrap leading-relaxed">
                    {note.content}
                  </p>
                  {note.tags && note.tags.length > 0 && (
                    <div className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                      #{note.tags.join(' #')}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </aside>
    </div>
  );
};
