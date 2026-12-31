import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, CheckCircle2, ListChecks, Plus, X } from "lucide-react";
import AddChirurgieModal from "./AddChirurgieModal";
import { Patient, Treatment } from "../types";
import {
  formatMultiToothCountLabel,
  resolveMultiToothStackAfterDismiss,
  resolveMultiToothStackAfterSave,
} from "../lib/multiToothSelection";

export interface MultiToothAddActOverlayProps {
  isOpen: boolean;
  teeth: string[];
  onClose: () => void;
  patient: Patient;
  treatments: Treatment[];
  onAddTreatment?: (treatment: Treatment) => Promise<void> | void;
  onUpdateTreatment?: (treatment: Treatment) => Promise<void> | void;
  onDeleteTreatment?: (id: string) => Promise<void> | void;
  onUpdatePatient?: (updated: Patient) => void;
  lang?: string;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
}

export const MultiToothAddActOverlay: React.FC<MultiToothAddActOverlayProps> = ({
  isOpen,
  teeth,
  onClose,
  patient,
  treatments,
  onAddTreatment,
  onUpdateTreatment,
  onDeleteTreatment,
  onUpdatePatient,
  lang = "fr",
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const teethKey = useMemo(() => teeth.join(","), [teeth]);
  const [activeTeeth, setActiveTeeth] = useState<string[]>(teeth);
  const [savedTeeth, setSavedTeeth] = useState<string[]>([]);
  const [savedSummaryByTooth, setSavedSummaryByTooth] = useState<
    Record<string, { acte: string }>
  >({});
  const [remountSeq, setRemountSeq] = useState<Record<string, number>>({});
  const [activeVisibleTooth, setActiveVisibleTooth] = useState<string | null>(
    teeth[0] ?? null
  );

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!isOpen) return;
    setActiveTeeth(teeth);
    setSavedTeeth([]);
    setSavedSummaryByTooth({});
    setRemountSeq({});
    setActiveVisibleTooth(teeth[0] ?? null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollLeft = 0;
      scrollContainerRef.current.scrollTop = 0;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, teethKey]);

  useEffect(() => {
    if (!isOpen || activeTeeth.length === 0) return;
    const container = scrollContainerRef.current;
    if (!container) return;

    const updateVisibleTooth = () => {
      const containerLeft = container.getBoundingClientRect().left;
      let bestTooth = activeTeeth[0];
      let bestDistance = Number.POSITIVE_INFINITY;
      for (const tooth of activeTeeth) {
        const el = sectionRefs.current[tooth];
        if (!el) continue;
        const dist = Math.abs(el.getBoundingClientRect().left - containerLeft);
        if (dist < bestDistance) {
          bestDistance = dist;
          bestTooth = tooth;
        }
      }
      setActiveVisibleTooth(bestTooth);
    };

    updateVisibleTooth();
    container.addEventListener("scroll", updateVisibleTooth, { passive: true });
    return () => {
      container.removeEventListener("scroll", updateVisibleTooth);
    };
  }, [isOpen, activeTeeth]);

  if (!isOpen || activeTeeth.length === 0) return null;

  const scrollToTooth = (tooth: string) => {
    const el = sectionRefs.current[tooth];
    if (!el) return;
    setActiveVisibleTooth(tooth);
    el.scrollIntoView({ behavior: "smooth", inline: "start", block: "nearest" });
  };

  const handleToothSaved = (tooth: string, savedTreatment: Treatment) => {
    const result = resolveMultiToothStackAfterSave(activeTeeth, savedTeeth, tooth);
    setSavedTeeth(result.savedTeeth);
    setSavedSummaryByTooth((prev) => ({
      ...prev,
      [tooth]: { acte: savedTreatment.acte_realise || savedTreatment.type || "Acte enregistré" },
    }));

    if (result.allSaved) {
      onClose();
      return;
    }

    if (result.nextUnsavedTooth) {
      const nextTarget = result.nextUnsavedTooth;
      window.setTimeout(() => {
        scrollToTooth(nextTarget);
      }, 100);
    }
  };

  const handleDismissTooth = (tooth: string) => {
    const result = resolveMultiToothStackAfterDismiss(activeTeeth, savedTeeth, tooth);
    setActiveTeeth(result.teeth);
    setSavedTeeth(result.savedTeeth);
    if (result.shouldClose) {
      onClose();
    }
  };

  const handleReopenSavedTooth = (tooth: string) => {
    setSavedTeeth((prev) => prev.filter((t) => t !== tooth));
    setRemountSeq((prev) => ({ ...prev, [tooth]: (prev[tooth] || 0) + 1 }));
    window.setTimeout(() => {
      scrollToTooth(tooth);
    }, 60);
  };

  const count = activeTeeth.length;
  const rowContainerClass =
    count === 1
      ? "flex flex-row items-start justify-center p-3 w-full"
      : count === 2
      ? "flex flex-row items-start gap-3 p-3 w-full max-w-[1160px] mx-auto min-w-[660px]"
      : count === 3
      ? "flex flex-row items-start gap-3 p-3 w-full max-w-[1560px] mx-auto min-w-[940px]"
      : count === 4
      ? "flex flex-row items-start gap-2.5 xl:gap-3 p-2.5 sm:p-3 w-full min-w-[1220px]"
      : "flex flex-row items-start gap-3 p-3 w-max min-w-full";

  const sectionWidthClass =
    count === 1
      ? "w-[min(94vw,540px)] shrink-0"
      : count <= 4
      ? "flex-1 min-w-[295px]"
      : "w-[310px] sm:w-[330px] shrink-0";

  const overlay = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ajouter des actes en choix multiple"
      data-testid="multi-tooth-add-overlay"
      dir="ltr"
      className="fixed inset-0 z-[2500] bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6] flex flex-col overflow-hidden select-auto"
    >
      {/* Barre supérieure fixe : navigation rapide entre les dents sélectionnées */}
      <header className="h-12 shrink-0 bg-slate-900/65 backdrop-blur-md border-b border-white/15 px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-4 z-30 shadow-md">
        <div className="flex items-center gap-2 shrink-0">
          <span className="w-7 h-7 rounded-lg bg-emerald-500/20 border border-emerald-400/35 text-emerald-300 flex items-center justify-center shrink-0">
            <ListChecks size={16} />
          </span>
          <div className="hidden sm:flex items-center gap-2">
            <span className="text-xs font-black uppercase tracking-wider text-white">
              Choix multiple
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-bold text-slate-200 tabular-nums">
              {savedTeeth.length} / {activeTeeth.length} • {formatMultiToothCountLabel(activeTeeth.length)}
            </span>
          </div>
          <span className="sm:hidden px-2 py-0.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-black text-white tabular-nums">
            {savedTeeth.length}/{activeTeeth.length}
          </span>
        </div>

        <nav
          aria-label="Dents sélectionnées"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1 min-w-0"
        >
          {activeTeeth.map((tooth) => {
            const isSaved = savedTeeth.includes(tooth);
            const isCurrent = activeVisibleTooth === tooth;
            return (
              <button
                key={`multi-nav-${tooth}`}
                type="button"
                data-testid={`multi-tooth-nav-${tooth}`}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => scrollToTooth(tooth)}
                className={`px-2.5 sm:px-3 py-1 rounded-lg text-xs font-black font-mono transition-all cursor-pointer inline-flex items-center gap-1 shrink-0 border ${
                  isSaved
                    ? isCurrent
                      ? "bg-emerald-500 text-white border-emerald-300 shadow-sm"
                      : "bg-emerald-500/25 text-emerald-200 border-emerald-400/40 hover:bg-emerald-500/35"
                    : isCurrent
                    ? "bg-white text-slate-900 border-white shadow-sm"
                    : "bg-white/10 text-white/90 border-white/15 hover:bg-white/20"
                }`}
              >
                <span>{tooth}</span>
                {isSaved && <Check size={12} strokeWidth={3} />}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          data-testid="multi-tooth-overlay-close"
          onClick={onClose}
          className="px-3 py-1 rounded-xl bg-white/15 hover:bg-rose-600 text-white border border-white/20 text-xs font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
        >
          <X size={15} />
          <span className="hidden sm:inline">Fermer</span>
        </button>
      </header>

      {/* Flux horizontal : toutes les dents sélectionnées côte à côte sur le même niveau */}
      <div
        ref={scrollContainerRef}
        data-testid="multi-tooth-scroll-container"
        className="flex-1 min-h-0 overflow-x-auto overflow-y-auto scroll-smooth snap-x snap-proximity"
      >
        <div className={rowContainerClass}>
          {activeTeeth.map((tooth, idx) => {
            const isSaved = savedTeeth.includes(tooth);
            const summary = savedSummaryByTooth[tooth];

            if (isSaved) {
              return (
                <section
                  key={`multi-section-${tooth}`}
                  ref={(el) => {
                    sectionRefs.current[tooth] = el;
                  }}
                  data-testid={`multi-tooth-section-${tooth}`}
                  data-multi-tooth-num={tooth}
                  data-tooth-saved="true"
                  className={`snap-start self-start ${sectionWidthClass}`}
                >
                  <div className="w-full rounded-2xl bg-emerald-700 border border-emerald-500/60 px-4 py-4 flex flex-col gap-3 shadow-lg">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                        <CheckCircle2 size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-black text-white">
                          Dent {tooth} — Acte enregistré
                        </p>
                        {summary?.acte && (
                          <p className="text-xs font-semibold text-emerald-200 truncate">
                            {summary.acte}
                          </p>
                        )}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleReopenSavedTooth(tooth)}
                      className="w-full px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Ajouter un autre acte</span>
                    </button>
                  </div>
                </section>
              );
            }

            return (
              <section
                key={`multi-section-${tooth}`}
                ref={(el) => {
                  sectionRefs.current[tooth] = el;
                }}
                data-testid={`multi-tooth-section-${tooth}`}
                data-multi-tooth-num={tooth}
                aria-label={`Dent ${tooth}`}
                className={`snap-start self-start relative ${sectionWidthClass}`}
              >
                <AddChirurgieModal
                  key={`multi-tooth-modal-${tooth}-${remountSeq[tooth] || 0}`}
                  embedded
                  compactHorizontal
                  isOpen={true}
                  onClose={() => handleDismissTooth(tooth)}
                  onSavedComplete={(savedTx) => handleToothSaved(tooth, savedTx)}
                  stackPosition={{ index: idx + 1, total: activeTeeth.length }}
                  patient={patient}
                  treatments={treatments}
                  onAddTreatment={onAddTreatment}
                  onUpdateTreatment={onUpdateTreatment}
                  onDeleteTreatment={onDeleteTreatment}
                  onUpdatePatient={onUpdatePatient}
                  category="Soin dentaire"
                  initialToothNumber={tooth}
                  lang={lang}
                  lockedDoctorName={lockedDoctorName}
                  role={role}
                />
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );

  return typeof document !== "undefined" ? createPortal(overlay, document.body) : overlay;
};

export default MultiToothAddActOverlay;
