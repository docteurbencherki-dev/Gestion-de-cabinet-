import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, StickyNote, Trash2, X } from 'lucide-react';
import { getApiBaseUrl } from '../../lib/apiConfig';
import {
  MAX_QUICK_MEMO_LENGTH,
  QUICK_MEMO_SETTINGS_KEY,
  QUICK_MEMO_STORAGE_KEY,
  type QuickMemoItem,
  addQuickMemo,
  clearDoneQuickMemos,
  deleteQuickMemo,
  formatMemoTime,
  normalizeQuickMemos,
  toggleQuickMemo,
} from '../../lib/clinicQuickMemo';

function readLocalMemos(): QuickMemoItem[] {
  try {
    const raw = window.localStorage.getItem(QUICK_MEMO_STORAGE_KEY);
    return normalizeQuickMemos(raw);
  } catch {
    return [];
  }
}

function writeLocalMemos(items: ReadonlyArray<QuickMemoItem>): void {
  try {
    window.localStorage.setItem(QUICK_MEMO_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

const ClinicQuickMemoCard: React.FC = () => {
  const [items, setItems] = useState<QuickMemoItem[]>(() => readLocalMemos());
  const [draft, setDraft] = useState('');
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('idle');
  const saveFeedbackTimer = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let active = true;
    const loadFromServer = async () => {
      try {
        const res = await fetch(`${getApiBaseUrl()}/api/settings`);
        if (!res.ok) return;
        const data = await res.json();
        if (!active || !data || typeof data !== 'object') return;
        if (Object.prototype.hasOwnProperty.call(data, QUICK_MEMO_SETTINGS_KEY)) {
          const normalized = normalizeQuickMemos(
            (data as Record<string, unknown>)[QUICK_MEMO_SETTINGS_KEY]
          );
          setItems(normalized);
          writeLocalMemos(normalized);
        }
      } catch {
        // Fallback silently to localStorage cache
      }
    };
    loadFromServer();
    return () => {
      active = false;
      if (saveFeedbackTimer.current !== null) {
        window.clearTimeout(saveFeedbackTimer.current);
      }
    };
  }, []);

  const persist = useCallback(async (nextItems: QuickMemoItem[]) => {
    setItems(nextItems);
    writeLocalMemos(nextItems);
    setSaveState('saving');
    try {
      await fetch(`${getApiBaseUrl()}/api/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [QUICK_MEMO_SETTINGS_KEY]: nextItems }),
      });
    } catch {
      // Kept in localStorage when offline
    }
    setSaveState('saved');
    if (saveFeedbackTimer.current !== null) {
      window.clearTimeout(saveFeedbackTimer.current);
    }
    saveFeedbackTimer.current = window.setTimeout(() => {
      setSaveState('idle');
    }, 1800);
  }, []);

  const handleAdd = useCallback(
    (e?: React.FormEvent) => {
      if (e) e.preventDefault();
      const trimmed = draft.trim();
      if (!trimmed) {
        inputRef.current?.focus();
        return;
      }
      const next = addQuickMemo(items, trimmed);
      setDraft('');
      void persist(next);
    },
    [draft, items, persist]
  );

  const handleToggle = useCallback(
    (id: string) => {
      void persist(toggleQuickMemo(items, id));
    },
    [items, persist]
  );

  const handleDelete = useCallback(
    (id: string) => {
      void persist(deleteQuickMemo(items, id));
    },
    [items, persist]
  );

  const handleClearDone = useCallback(() => {
    void persist(clearDoneQuickMemos(items));
  }, [items, persist]);

  const { pendingCount, doneCount } = useMemo(() => {
    let pending = 0;
    let done = 0;
    for (const item of items) {
      if (item.done) done += 1;
      else pending += 1;
    }
    return { pendingCount: pending, doneCount: done };
  }, [items]);

  return (
    <div
      dir="ltr"
      aria-label="Mémo rapide"
      className="md:col-span-2 h-full min-h-[268px] sm:min-h-[296px] max-h-[296px] rounded-3xl bg-gradient-to-b from-[#fffef9] via-[#fffcf2] to-[#f8f1dc] border border-white border-b-[6px] border-b-[#e5cf8e] p-5 shadow-[0_22px_38px_-14px_rgba(120,84,12,0.18),0_8px_16px_-6px_rgba(15,50,74,0.10),inset_0_2px_0_rgba(255,255,255,0.98)] flex flex-col gap-3 text-start min-w-0"
    >
      {/* En-tête */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-b from-amber-300 to-amber-500 text-white flex items-center justify-center shadow-[0_6px_12px_-4px_rgba(217,119,6,0.45)] shrink-0">
            <StickyNote size={19} strokeWidth={2.3} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[15px] sm:text-base font-extrabold text-amber-950 leading-tight truncate">
              Mémo rapide
            </h2>
            <p className="text-[11px] font-semibold text-amber-800/75 leading-tight truncate">
              Achats, médicaments, rappels
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {saveState === 'saving' && (
            <span className="text-[10px] font-semibold text-amber-700/80">
              ...
            </span>
          )}
          {saveState === 'saved' && (
            <span className="text-[10px] font-semibold text-emerald-700">
              Enregistré
            </span>
          )}
          {doneCount > 0 && (
            <button
              type="button"
              onClick={handleClearDone}
              title="Effacer les mémos terminés"
              aria-label="Effacer les mémos terminés"
              className="inline-flex items-center gap-1 rounded-lg bg-amber-100/90 hover:bg-amber-200/90 text-amber-900 px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer"
            >
              <Trash2 size={12} aria-hidden="true" />
              <span className="hidden xl:inline">Effacer</span>
            </button>
          )}
          {pendingCount > 0 && (
            <span
              className="min-w-[23px] h-[23px] px-1.5 rounded-full bg-amber-500 text-white text-xs font-extrabold font-mono tabular-nums flex items-center justify-center shadow-sm"
              aria-label={`${pendingCount} en cours`}
            >
              {pendingCount}
            </span>
          )}
        </div>
      </div>

      {/* Champ d'ajout rapide */}
      <form onSubmit={handleAdd} className="flex items-center gap-2 shrink-0">
        <input
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={MAX_QUICK_MEMO_LENGTH}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Ex : acheter un médicament..."
          aria-label="Nouvelle note rapide"
          className="allow-select flex-1 min-w-0 rounded-xl bg-white/90 border border-amber-200/90 px-3 py-2 text-sm font-medium text-slate-800 placeholder:text-slate-400 shadow-inner focus:outline-none focus:ring-2 focus:ring-amber-400/60 focus:border-amber-400 transition-all"
        />
        <button
          type="submit"
          aria-label="Ajouter la note"
          title="Ajouter"
          className="shrink-0 h-[38px] w-[38px] rounded-xl bg-gradient-to-b from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-600 text-white flex items-center justify-center shadow-[0_6px_14px_-6px_rgba(217,119,6,0.55)] border-b-2 border-amber-700 active:translate-y-px transition-all cursor-pointer"
        >
          <Plus size={18} strokeWidth={2.7} aria-hidden="true" />
        </button>
      </form>

      {/* Liste des mémos */}
      <div
        data-testid="clinic-quick-memo-list"
        className="flex-1 min-h-0 overflow-y-auto table-scroll-container pr-1 flex flex-col gap-1.5"
      >
        {items.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center py-4 px-2">
            <p className="text-sm font-semibold text-amber-900/55">
              Aucune note pour le moment
            </p>
            <p className="text-xs font-medium text-amber-800/45 mt-0.5">
              Écrivez ici un médicament ou une chose à ne pas oublier.
            </p>
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              className={`group flex items-start gap-2 rounded-xl px-2.5 py-2 border transition-colors ${
                item.done
                  ? 'bg-amber-50/40 border-amber-100/70'
                  : 'bg-white/85 border-amber-200/60 hover:border-amber-300/90'
              }`}
            >
              <button
                type="button"
                onClick={() => handleToggle(item.id)}
                aria-label={
                  item.done
                    ? `Marquer "${item.text}" comme à faire`
                    : `Marquer "${item.text}" comme terminé`
                }
                className={`mt-0.5 w-[18px] h-[18px] rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                  item.done
                    ? 'bg-emerald-500 text-white border border-emerald-600'
                    : 'bg-white border-2 border-amber-300 hover:border-amber-500'
                }`}
              >
                {item.done && <Check size={11} strokeWidth={3} aria-hidden="true" />}
              </button>

              <p
                className={`allow-select flex-1 min-w-0 text-[13px] leading-snug break-words ${
                  item.done
                    ? 'line-through text-slate-400 font-medium'
                    : 'text-slate-800 font-semibold'
                }`}
              >
                {item.text}
              </p>

              <div className="flex items-center gap-1 shrink-0 mt-0.5">
                <span className="text-[10px] font-mono tabular-nums font-semibold text-amber-800/50">
                  {formatMemoTime(item.createdAt)}
                </span>
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  title="Supprimer cette note"
                  aria-label={`Supprimer "${item.text}"`}
                  className="w-5 h-5 rounded-md flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <X size={13} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ClinicQuickMemoCard;
