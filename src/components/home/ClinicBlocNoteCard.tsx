import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, NotebookPen, Plus, Trash2, X } from 'lucide-react';
import { getApiBaseUrl } from '../../lib/apiConfig';
import {
  QUICK_MEMO_SETTINGS_KEY,
  QUICK_MEMO_STORAGE_KEY,
  normalizeQuickMemos,
} from '../../lib/clinicQuickMemo';

const BLOC_NOTE_SETTINGS_KEY = 'clinicBlocNote';
const BLOC_NOTE_STORAGE_KEY = 'saned_clinic_bloc_note_v1';

interface BlocNoteItem {
  id: string;
  text: string;
  createdAt: number;
}

interface BlocNotePayload {
  items: BlocNoteItem[];
  updatedAt: number;
}

function makeItemId(index = 0): string {
  return `bn-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`;
}

function textToBlocNoteItems(text: string, baseTime = Date.now()): BlocNoteItem[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line, idx) => ({
      id: `bn-mig-${baseTime}-${idx}`,
      text: line,
      createdAt: baseTime + idx,
    }));
}

function normalizeBlocNoteItems(raw: unknown): BlocNoteItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: BlocNoteItem[] = [];
  for (let i = 0; i < raw.length; i++) {
    const entry = raw[i];
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Partial<BlocNoteItem>;
    const text = typeof obj.text === 'string' ? obj.text : '';
    if (!text.trim()) continue;
    const id = String(obj.id || '').trim() || makeItemId(i);
    if (seen.has(id)) continue;
    seen.add(id);
    const createdAt =
      typeof obj.createdAt === 'number' && Number.isFinite(obj.createdAt)
        ? obj.createdAt
        : Date.now();
    out.push({ id, text, createdAt });
  }
  return out;
}

function parseBlocNotePayload(raw: unknown): BlocNotePayload | null {
  if (raw === null || raw === undefined) return null;
  let value: unknown = raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return { items: [], updatedAt: 0 };
    try {
      value = JSON.parse(trimmed);
    } catch {
      return { items: textToBlocNoteItems(raw), updatedAt: 0 };
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const updatedAt = typeof obj.updatedAt === 'number' ? obj.updatedAt : 0;
    if (Array.isArray(obj.items)) {
      return { items: normalizeBlocNoteItems(obj.items), updatedAt };
    }
    if (typeof obj.content === 'string') {
      return {
        items: textToBlocNoteItems(obj.content, updatedAt || Date.now()),
        updatedAt,
      };
    }
  }
  if (Array.isArray(value)) {
    return { items: normalizeBlocNoteItems(value), updatedAt: 0 };
  }
  return null;
}

function readLocalBlocNote(): BlocNotePayload | null {
  try {
    const raw = window.localStorage.getItem(BLOC_NOTE_STORAGE_KEY);
    if (!raw) return null;
    return parseBlocNotePayload(raw);
  } catch {
    return null;
  }
}

function readLegacyQuickMemosAsItems(): BlocNoteItem[] {
  try {
    const raw = window.localStorage.getItem(QUICK_MEMO_STORAGE_KEY);
    const memos = normalizeQuickMemos(raw);
    return memos.map((memo) => ({
      id: memo.id,
      text: memo.done ? `✓ ${memo.text}` : memo.text,
      createdAt: memo.createdAt,
    }));
  } catch {
    return [];
  }
}

function writeLocalBlocNote(payload: BlocNotePayload): void {
  try {
    window.localStorage.setItem(BLOC_NOTE_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage errors
  }
}

function formatLineCountLabel(count: number): string {
  if (count === 0) return 'Aucune ligne';
  if (count === 1) return '1 ligne';
  return `${count} lignes`;
}

interface ClinicBlocNoteCardProps {
  variant?: 'default' | 'tile';
}

const ClinicBlocNoteCard: React.FC<ClinicBlocNoteCardProps> = ({ variant = 'default' }) => {
  const [items, setItems] = useState<BlocNoteItem[]>(() => {
    const local = readLocalBlocNote();
    if (local !== null) return local.items;
    return readLegacyQuickMemosAsItems();
  });
  const [isOpen, setIsOpen] = useState(false);
  const [newLineDraft, setNewLineDraft] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const [confirmClear, setConfirmClear] = useState(false);

  const newInputRef = useRef<HTMLInputElement>(null);
  const autoSaveTimerRef = useRef<number | null>(null);
  const savedBadgeTimerRef = useRef<number | null>(null);
  const itemsRef = useRef<BlocNoteItem[]>(items);

  itemsRef.current = items;

  useEffect(() => {
    let active = true;
    const loadFromServer = async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/api/settings`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data || typeof data !== 'object') return;
        const record = data as Record<string, unknown>;

        if (Object.prototype.hasOwnProperty.call(record, BLOC_NOTE_SETTINGS_KEY)) {
          const parsed = parseBlocNotePayload(record[BLOC_NOTE_SETTINGS_KEY]);
          if (parsed) {
            const local = readLocalBlocNote();
            if (!local || parsed.updatedAt >= local.updatedAt) {
              setItems(parsed.items);
              writeLocalBlocNote(parsed);
            }
          }
          return;
        }

        if (
          !readLocalBlocNote() &&
          Object.prototype.hasOwnProperty.call(record, QUICK_MEMO_SETTINGS_KEY)
        ) {
          const legacyItems = normalizeQuickMemos(record[QUICK_MEMO_SETTINGS_KEY]);
          if (legacyItems.length > 0) {
            setItems(
              legacyItems.map((memo) => ({
                id: memo.id,
                text: memo.done ? `✓ ${memo.text}` : memo.text,
                createdAt: memo.createdAt,
              }))
            );
          }
        }
      } catch {
        // Fallback silencieux vers le cache local
      }
    };
    void loadFromServer();
    return () => {
      active = false;
      if (autoSaveTimerRef.current !== null) window.clearTimeout(autoSaveTimerRef.current);
      if (savedBadgeTimerRef.current !== null) window.clearTimeout(savedBadgeTimerRef.current);
    };
  }, []);

  const persistItems = useCallback(async (nextItems: BlocNoteItem[]) => {
    const cleaned = nextItems.filter((item) => item.text.trim().length > 0);
    const payload: BlocNotePayload = {
      items: cleaned,
      updatedAt: Date.now(),
    };
    writeLocalBlocNote(payload);
    setSaveState('saving');
    try {
      await fetch(`${getApiBaseUrl()}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [BLOC_NOTE_SETTINGS_KEY]: payload }),
      });
    } catch {
      // Conservé en localStorage si hors ligne
    }
    setSaveState('saved');
    if (savedBadgeTimerRef.current !== null) {
      window.clearTimeout(savedBadgeTimerRef.current);
    }
    savedBadgeTimerRef.current = window.setTimeout(() => {
      setSaveState('idle');
    }, 1600);
  }, []);

  const schedulePersist = useCallback(
    (nextItems: BlocNoteItem[]) => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = window.setTimeout(() => {
        autoSaveTimerRef.current = null;
        void persistItems(nextItems);
      }, 450);
    },
    [persistItems]
  );

  const openModal = useCallback(() => {
    setNewLineDraft('');
    setConfirmClear(false);
    setSaveState('idle');
    setIsOpen(true);
  }, []);

  const closeModal = useCallback(async () => {
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    const cleaned = itemsRef.current.filter((item) => item.text.trim().length > 0);
    if (cleaned.length !== itemsRef.current.length) {
      setItems(cleaned);
    }
    await persistItems(cleaned);
    setConfirmClear(false);
    setNewLineDraft('');
    setIsOpen(false);
  }, [persistItems]);

  const handleAddLine = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const trimmed = newLineDraft.trim();
      if (!trimmed) {
        newInputRef.current?.focus();
        return;
      }
      const nextItem: BlocNoteItem = {
        id: makeItemId(itemsRef.current.length),
        text: trimmed,
        createdAt: Date.now(),
      };
      const nextItems = [...itemsRef.current, nextItem];
      setItems(nextItems);
      setNewLineDraft('');
      setConfirmClear(false);
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      void persistItems(nextItems);
      newInputRef.current?.focus();
    },
    [newLineDraft, persistItems]
  );

  const handleUpdateLine = useCallback(
    (id: string, nextText: string) => {
      const nextItems = itemsRef.current.map((item) =>
        item.id === id ? { ...item, text: nextText } : item
      );
      setItems(nextItems);
      setConfirmClear(false);
      schedulePersist(nextItems);
    },
    [schedulePersist]
  );

  const handleDeleteLine = useCallback(
    (id: string) => {
      const nextItems = itemsRef.current.filter((item) => item.id !== id);
      setItems(nextItems);
      setConfirmClear(false);
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
      void persistItems(nextItems);
    },
    [persistItems]
  );

  const handleClearAll = useCallback(async () => {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    setItems([]);
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
    await persistItems([]);
    newInputRef.current?.focus();
  }, [confirmClear, persistItems]);

  useEffect(() => {
    if (!isOpen) return;
    const focusTimer = window.setTimeout(() => {
      newInputRef.current?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        void closeModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeModal]);

  const activeCount = items.filter((item) => item.text.trim().length > 0).length;

  return (
    <>
      {variant === 'tile' ? (
        <button
          type="button"
          data-testid="home-bloc-note-card"
          onClick={openModal}
          title="Ouvrir le bloc note"
          aria-label={activeCount > 0 ? `Bloc note (${activeCount})` : 'Bloc note'}
          className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#fffef8] to-[#fef6dd] hover:to-[#fceec4] text-slate-900 border border-white border-b-[5px] border-b-[#fcd34d] px-4 py-4 min-h-[156px] sm:min-h-[168px] flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(217,119,6,0.26),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
        >
          {activeCount > 0 && (
            <span
              data-testid="bloc-note-count-badge"
              className="absolute top-2.5 right-2.5 min-w-[26px] h-[26px] px-1.5 rounded-full bg-gradient-to-b from-amber-500 to-amber-600 text-white border-2 border-white shadow-[0_6px_12px_-4px_rgba(180,83,9,0.55)] font-mono tabular-nums text-xs font-extrabold flex items-center justify-center leading-none"
            >
              {activeCount}
            </span>
          )}
          <div className="w-[74px] h-[74px] sm:w-[80px] sm:h-[80px] flex items-center justify-center shrink-0">
            <div className="w-[64px] h-[64px] sm:w-[70px] sm:h-[70px] rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-white flex items-center justify-center shadow-[0_10px_18px_-6px_rgba(217,119,6,0.5),inset_0_2px_0_rgba(255,255,255,0.45)] border-b-[3px] border-b-amber-600/80 transition-transform duration-200 group-hover:scale-105">
              <NotebookPen size={33} strokeWidth={2.2} aria-hidden="true" />
            </div>
          </div>
          <div className="min-w-0 max-w-full">
            <p className="text-[15px] sm:text-base font-extrabold leading-tight text-amber-950 group-hover:text-amber-900 inline-flex items-center justify-center gap-1.5">
              <span className="truncate">Bloc note</span>
              <ArrowRight
                size={15}
                className="shrink-0 text-amber-600/75 group-hover:text-amber-800 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                aria-hidden="true"
              />
            </p>
          </div>
        </button>
      ) : (
        <div
          data-testid="home-bloc-note-card"
          className="relative z-20 md:col-span-2 h-full min-h-[268px] sm:min-h-[296px] rounded-3xl bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border border-white border-b-[6px] border-b-[#c5d4e0] p-5 sm:p-6 shadow-[0_22px_38px_-14px_rgba(15,50,74,0.26),0_8px_16px_-6px_rgba(15,50,74,0.14),inset_0_2px_0_rgba(255,255,255,0.98)] flex items-center justify-center min-w-0"
        >
          <button
            type="button"
            onClick={openModal}
            title="Ouvrir le bloc note"
            aria-label={activeCount > 0 ? `Bloc note (${activeCount})` : 'Bloc note'}
            className="group relative w-[190px] sm:w-[216px] rounded-3xl bg-gradient-to-b from-white via-[#fffef8] to-[#fef6dd] hover:to-[#fceec4] border border-amber-200/80 border-b-[5px] border-b-[#fcd34d] px-6 py-6 sm:py-7 flex flex-col items-center justify-center text-center gap-3.5 transition-all duration-200 ease-out hover:-translate-y-1 active:translate-y-0 shadow-[0_14px_26px_-10px_rgba(217,119,6,0.28),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
          >
            {activeCount > 0 && (
              <span
                data-testid="bloc-note-count-badge"
                className="absolute -top-2.5 -right-2.5 min-w-[30px] h-[30px] px-2 rounded-full bg-gradient-to-b from-amber-500 to-amber-600 text-white border-2 border-white shadow-[0_6px_14px_-4px_rgba(180,83,9,0.55)] font-mono tabular-nums text-sm font-extrabold flex items-center justify-center leading-none"
              >
                {activeCount}
              </span>
            )}

            <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 text-white flex items-center justify-center shadow-[0_10px_18px_-6px_rgba(217,119,6,0.52),inset_0_2px_0_rgba(255,255,255,0.45)] border-b-[3px] border-b-amber-600/80 transition-transform duration-300 group-hover:scale-105 shrink-0">
              <NotebookPen size={34} strokeWidth={2.1} aria-hidden="true" />
            </div>

            <p className="text-base sm:text-lg font-extrabold text-amber-950 group-hover:text-amber-900 inline-flex items-center justify-center gap-1.5 leading-tight whitespace-nowrap">
              <span>Bloc note</span>
              <ArrowRight
                size={16}
                className="shrink-0 text-amber-600/75 group-hover:text-amber-800 group-hover:translate-x-0.5 transition-all"
                aria-hidden="true"
              />
            </p>
          </button>
        </div>
      )}

      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="bloc-note-modal-title"
            dir="ltr"
            onClick={() => void closeModal()}
            className="fixed inset-0 z-[7000] bg-slate-900/45 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl rounded-3xl bg-[#fffef9] border border-amber-200/80 shadow-[0_32px_64px_-20px_rgba(15,23,42,0.45)] flex flex-col overflow-hidden max-h-[88vh]"
            >
              {/* En-tête */}
              <div className="px-5 sm:px-6 py-4 bg-gradient-to-b from-[#fffbf0] to-[#fdf3d7] border-b border-amber-200/80 flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-white flex items-center justify-center shadow-[0_6px_12px_-4px_rgba(217,119,6,0.45)] shrink-0">
                    <NotebookPen size={20} strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="bloc-note-modal-title"
                      className="text-lg font-extrabold text-amber-950 leading-tight truncate"
                    >
                      Bloc note
                    </h2>
                    <p className="text-xs font-medium text-amber-800/75 leading-tight truncate">
                      {saveState === 'saving'
                        ? 'Enregistrement...'
                        : saveState === 'saved'
                        ? 'Enregistré'
                        : formatLineCountLabel(activeCount)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void closeModal()}
                  aria-label="Fermer le bloc note"
                  title="Fermer"
                  className="w-9 h-9 rounded-xl bg-white/80 hover:bg-white border border-amber-200/80 text-amber-900 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={18} strokeWidth={2.4} aria-hidden="true" />
                </button>
              </div>

              {/* Ajout d'une nouvelle ligne */}
              <form
                onSubmit={handleAddLine}
                className="px-4 sm:px-5 pt-4 pb-3 bg-[#fffef9] border-b border-amber-100 flex items-center gap-2.5 shrink-0"
              >
                <input
                  ref={newInputRef}
                  type="text"
                  dir="auto"
                  value={newLineDraft}
                  onChange={(e) => setNewLineDraft(e.target.value)}
                  placeholder="Écrire une nouvelle ligne..."
                  aria-label="Nouvelle ligne"
                  className="allow-select flex-1 min-w-0 rounded-xl bg-white border border-amber-200/90 focus:border-amber-400 focus:ring-2 focus:ring-amber-300/60 px-3.5 py-2.5 text-[15px] font-medium text-slate-800 placeholder:text-slate-400 shadow-inner outline-none transition-all"
                />
                <button
                  type="submit"
                  aria-label="Ajouter une ligne"
                  title="Ajouter"
                  className="shrink-0 h-[44px] px-4 rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-600 text-white border-b-2 border-amber-700 shadow-sm active:translate-y-px inline-flex items-center justify-center gap-1.5 text-sm font-bold transition-all cursor-pointer"
                >
                  <Plus size={18} strokeWidth={2.6} aria-hidden="true" />
                  <span>Ajouter</span>
                </button>
              </form>

              {/* Liste des lignes modifiables et supprimables une par une */}
              <div className="p-4 sm:p-5 flex-1 min-h-[260px] max-h-[52vh] overflow-y-auto table-scroll-container flex flex-col gap-2.5 bg-[#fffef9]">
                {items.length === 0 ? (
                  <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
                    <p className="text-sm font-bold text-amber-900/60">
                      Aucune ligne pour le moment
                    </p>
                    <p className="text-xs font-medium text-amber-800/50 mt-1">
                      Ajoutez une première ligne ci-dessus.
                    </p>
                  </div>
                ) : (
                  items.map((item, idx) => (
                    <div
                      key={item.id}
                      className="group flex items-center gap-2.5 rounded-xl bg-white border border-amber-200/80 hover:border-amber-300 focus-within:border-amber-400 focus-within:ring-2 focus-within:ring-amber-300/50 px-2.5 py-2 shadow-xs transition-all"
                    >
                      <span className="w-7 h-7 rounded-lg bg-amber-100/90 text-amber-900 font-mono tabular-nums text-xs font-extrabold flex items-center justify-center shrink-0 select-none">
                        {idx + 1}
                      </span>

                      <input
                        type="text"
                        dir="auto"
                        value={item.text}
                        onChange={(e) => handleUpdateLine(item.id, e.target.value)}
                        placeholder="Écrire ici..."
                        aria-label={`Ligne ${idx + 1}`}
                        className="allow-select flex-1 min-w-0 bg-transparent px-1 py-1 text-[15px] font-medium text-slate-800 placeholder:text-slate-400 outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => handleDeleteLine(item.id)}
                        title="Supprimer cette ligne"
                        aria-label={`Supprimer la ligne ${idx + 1}`}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                      >
                        <Trash2 size={16} strokeWidth={2.2} aria-hidden="true" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Pied de fenêtre */}
              <div className="px-5 sm:px-6 py-3.5 bg-[#fbf6e7] border-t border-amber-200/80 flex flex-wrap items-center justify-between gap-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  {items.length > 0 && (
                    <button
                      type="button"
                      onClick={() => void handleClearAll()}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                        confirmClear
                          ? 'bg-rose-600 hover:bg-rose-700 text-white'
                          : 'bg-white/90 hover:bg-rose-50 text-rose-700 border border-rose-200/80'
                      }`}
                    >
                      <Trash2 size={14} aria-hidden="true" />
                      <span>{confirmClear ? 'Confirmer' : 'Effacer tout'}</span>
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => void closeModal()}
                  className="ms-auto rounded-xl px-5 py-2 text-xs sm:text-sm font-bold text-white bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-600 border-b-2 border-amber-700 shadow-sm active:translate-y-px transition-all cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default ClinicBlocNoteCard;
