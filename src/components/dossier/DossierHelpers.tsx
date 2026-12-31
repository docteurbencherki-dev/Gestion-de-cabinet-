import React from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Search,
  Zap,
  Sparkles,
  Syringe,
  TrendingUp,
  Layers,
  Smile,
  Stethoscope,
  CheckCircle2,
  Activity,
} from "lucide-react";

export const ACT_ICONS: Record<string, any> = {
  omnipratique: Search,
  chirurgie: Zap,
  parodontologie: Sparkles,
  implantologie: Syringe,
  orthodontie: TrendingUp,
  prothese: Layers,
  esthetique: Smile,
  soin_dentaire: Stethoscope,
  eclaircissement: Sparkles,
};

export const PersonInChairIcon: React.FC<{ size?: number; className?: string }> = ({ size = 20, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    {/* Head of person */}
    <circle cx="10" cy="4.75" r="2.25" />
    {/* Person body and sitting legs */}
    <path d="M10 7.5v5.5h5.5v5.5" />
    {/* Person resting arm */}
    <path d="M10 10h4" />
    {/* Chair backrest and rear leg */}
    <path d="M4.5 7.5v12" />
    {/* Chair seat */}
    <path d="M4.5 13.5h11" />
    {/* Chair front leg */}
    <path d="M15.5 13.5v6" />
  </svg>
);

export const DEFAULT_COLORS = {
  bg: "bg-slate-50",
  text: "text-slate-700",
  border: "border-slate-200",
  ring: "ring-slate-500/20",
  iconBg: "bg-slate-100",
};

export const compressImage = (
  base64Str: string,
  maxWidth = 800,
  maxHeight = 800,
  quality = 0.7,
): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.src = base64Str;
    img.onload = () => {
      const canvas = document.createElement("canvas");
      let width = img.width;
      let height = img.height;
      if (width > height) {
        if (width > maxWidth) {
          height *= maxWidth / width;
          width = maxWidth;
        }
      } else {
        if (height > maxHeight) {
          width *= maxHeight / height;
          height = maxHeight;
        }
      }
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => resolve(base64Str);
  });
};

export const ACT_COLORS: Record<
  string,
  { bg: string; text: string; border: string; ring: string; iconBg: string }
> = {
  omnipratique: {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-200",
    ring: "ring-slate-500/20",
    iconBg: "bg-slate-100",
  },
  chirurgie: {
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200",
    ring: "ring-red-500/20",
    iconBg: "bg-red-100",
  },
  parodontologie: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200",
    ring: "ring-emerald-500/20",
    iconBg: "bg-emerald-100",
  },
  implantologie: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-200",
    ring: "ring-rose-500/20",
    iconBg: "bg-rose-100",
  },
  orthodontie: {
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200",
    ring: "ring-purple-500/20",
    iconBg: "bg-purple-100",
  },
  prothese: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200",
    ring: "ring-amber-500/20",
    iconBg: "bg-amber-100",
  },
  esthetique: {
    bg: "bg-pink-50",
    text: "text-pink-700",
    border: "border-pink-200",
    ring: "ring-pink-500/20",
    iconBg: "bg-pink-100",
  },
  radiologie: {
    bg: "bg-indigo-50",
    text: "text-indigo-700",
    border: "border-indigo-200",
    ring: "ring-indigo-500/20",
    iconBg: "bg-indigo-100",
  },
  soin_dentaire: {
    bg: "bg-blue-50",
    text: "text-blue-700",
    border: "border-blue-200",
    ring: "ring-blue-500/20",
    iconBg: "bg-blue-100",
  },
  eclaircissement: {
    bg: "bg-cyan-50",
    text: "text-cyan-700",
    border: "border-cyan-200",
    ring: "ring-cyan-500/20",
    iconBg: "bg-cyan-100",
  },
};

export const ADULT_TEETH = {
  upper: {
    right: [18, 17, 16, 15, 14, 13, 12, 11],
    left: [21, 22, 23, 24, 25, 26, 27, 28],
  },
  lower: {
    right: [48, 47, 46, 45, 44, 43, 42, 41],
    left: [31, 32, 33, 34, 35, 36, 37, 38],
  },
};

export const CHILD_TEETH = {
  upper: {
    right: [55, 54, 53, 52, 51],
    left: [61, 62, 63, 64, 65],
  },
  lower: {
    right: [85, 84, 83, 82, 81],
    left: [71, 72, 73, 74, 75],
  },
};

export interface ToothNumberPickerProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTeeth: string[];
  onToggle: (tooth: string) => void;
  mode: "adult" | "child";
  setMode: (mode: "adult" | "child") => void;
  lang: string;
  treatments: any[];
}

const TEETH_DATA = {
  adult: {
    upper: {
      right: [18, 17, 16, 15, 14, 13, 12, 11],
      left: [21, 22, 23, 24, 25, 26, 27, 28],
    },
    lower: {
      right: [48, 47, 46, 45, 44, 43, 42, 41],
      left: [31, 32, 33, 34, 35, 36, 37, 38],
    },
  },
  child: {
    upper: {
      right: [55, 54, 53, 52, 51],
      left: [61, 62, 63, 64, 65],
    },
    lower: {
      right: [85, 84, 83, 82, 81],
      left: [71, 72, 73, 74, 75],
    },
  },
};

export const ToothNumberPicker: React.FC<ToothNumberPickerProps> = ({
  isOpen,
  onClose,
  selectedTeeth,
  onToggle,
  mode,
  setMode,
  lang,
}) => {
  const currentTeeth = TEETH_DATA[mode] || TEETH_DATA.adult;

  const toggleWisdom = () => {
    ["18", "28", "38", "48"].forEach((t) => onToggle(t));
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2000] bg-slate-900/40 backdrop-blur-md"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[2001] flex flex-col items-center justify-center p-3 sm:p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="pointer-events-auto w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-100 p-5 sm:p-6 relative overflow-hidden"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-black">
                    <Activity size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black text-slate-800">
                      {lang === "ar" ? "اختيار رقم السن (أدونتوقرام)" : "Odontogramme dentaire (FDI)"}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      {lang === "ar" ? "اضغط على رقم السن لتحديده" : "Cliquez sur les numéros pour sélectionner les dents"}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center bg-slate-100 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setMode("adult")}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        mode === "adult"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {lang === "ar" ? "بالغين (11-48)" : "Adultes (11-48)"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMode("child")}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                        mode === "child"
                          ? "bg-white text-blue-600 shadow-sm"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      {lang === "ar" ? "أطفال (51-85)" : "Enfants (51-85)"}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* Shortcuts */}
              {mode === "adult" && (
                <div className="flex items-center justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={toggleWisdom}
                    className="px-3 py-1 rounded-lg text-xs font-bold border border-slate-200 bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-600 transition-all cursor-pointer active:scale-95"
                  >
                    {lang === "ar" ? "أضراس العقل (18, 28, 38, 48)" : "Dents de sagesse (18, 28, 38, 48)"}
                  </button>
                  {selectedTeeth.length > 0 && (
                    <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg border border-blue-200">
                      {selectedTeeth.length} {lang === "ar" ? "سن محدد" : "dent(s) sélectionnée(s)"}
                    </span>
                  )}
                </div>
              )}

              {/* Upper jaw */}
              <div className="mb-4 bg-slate-50/60 p-3 rounded-2xl border border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 mb-2">
                  <span>{lang === "ar" ? "اليمين" : "Quadrant Droit"}</span>
                  <span className="text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md font-extrabold border border-blue-200">
                    {lang === "ar" ? "الفك العلوي" : "Maxillaire (Haut)"}
                  </span>
                  <span>{lang === "ar" ? "اليسار" : "Quadrant Gauche"}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-1">
                  <div className="flex items-center gap-1">
                    {currentTeeth.upper.right.map((t, idx) => {
                      const strT = String(t);
                      const isSelected = selectedTeeth.includes(strT);
                      return (
                        <button
                          key={`upper-r-${strT}-${idx}`}
                          type="button"
                          onClick={() => onToggle(strT)}
                          title={`Dent #${strT}`}
                          className={`w-8 h-10 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm transition-all cursor-pointer select-none ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                              : "bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200"
                          }`}
                        >
                          {strT}
                        </button>
                      );
                    })}
                  </div>
                  <div className="h-8 w-0.5 bg-slate-300 rounded-full mx-1" />
                  <div className="flex items-center gap-1">
                    {currentTeeth.upper.left.map((t, idx) => {
                      const strT = String(t);
                      const isSelected = selectedTeeth.includes(strT);
                      return (
                        <button
                          key={`upper-l-${strT}-${idx}`}
                          type="button"
                          onClick={() => onToggle(strT)}
                          title={`Dent #${strT}`}
                          className={`w-8 h-10 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm transition-all cursor-pointer select-none ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                              : "bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200"
                          }`}
                        >
                          {strT}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Lower jaw */}
              <div className="mb-4 bg-slate-50/60 p-3 rounded-2xl border border-slate-100">
                <div className="flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-slate-400 px-2 mb-2">
                  <span>{lang === "ar" ? "اليمين" : "Quadrant Droit"}</span>
                  <span className="text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-md font-extrabold border border-indigo-200">
                    {lang === "ar" ? "الفك السفلي" : "Mandibulaire (Bas)"}
                  </span>
                  <span>{lang === "ar" ? "اليسار" : "Quadrant Gauche"}</span>
                </div>
                <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-1">
                  <div className="flex items-center gap-1">
                    {currentTeeth.lower.right.map((t, idx) => {
                      const strT = String(t);
                      const isSelected = selectedTeeth.includes(strT);
                      return (
                        <button
                          key={`lower-r-${strT}-${idx}`}
                          type="button"
                          onClick={() => onToggle(strT)}
                          title={`Dent #${strT}`}
                          className={`w-8 h-10 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm transition-all cursor-pointer select-none ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                              : "bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200"
                          }`}
                        >
                          {strT}
                        </button>
                      );
                    })}
                  </div>
                  <div className="h-8 w-0.5 bg-slate-300 rounded-full mx-1" />
                  <div className="flex items-center gap-1">
                    {currentTeeth.lower.left.map((t, idx) => {
                      const strT = String(t);
                      const isSelected = selectedTeeth.includes(strT);
                      return (
                        <button
                          key={`lower-l-${strT}-${idx}`}
                          type="button"
                          onClick={() => onToggle(strT)}
                          title={`Dent #${strT}`}
                          className={`w-8 h-10 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm transition-all cursor-pointer select-none ${
                            isSelected
                              ? "bg-blue-600 text-white shadow-md shadow-blue-200 scale-105"
                              : "bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-600 border border-slate-200"
                          }`}
                        >
                          {strT}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Bottom footer */}
              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                <div className="text-xs font-bold text-slate-600 truncate">
                  {selectedTeeth.length > 0 ? (
                    <span>
                      {lang === "ar" ? "الأسنان المحددة : " : "Sélection : "}
                      <span className="font-mono text-blue-700 font-black">
                        {selectedTeeth.join(", ")}
                      </span>
                    </span>
                  ) : (
                    <span className="text-slate-400 italic">
                      {lang === "ar" ? "انقر على سن للاختيار" : "Cliquez sur une dent pour la sélectionner"}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95 shadow-md shadow-blue-200"
                >
                  {lang === "ar" ? "تأكيد" : "Valider"}
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export interface StatusDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (status: boolean) => void;
  lang: string;
  anchorRect: DOMRect | null;
}

export const StatusDropdown: React.FC<StatusDropdownProps> = ({
  isOpen,
  onClose,
  onSelect,
  lang,
  anchorRect,
}) => {
  if (!anchorRect) return null;

  const top = anchorRect.bottom + window.scrollY + 6;
  const left = anchorRect.left + window.scrollX;
  const width = Math.max(anchorRect.width, 160);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-[4000] cursor-default bg-transparent"
            onClick={onClose}
          />
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.15, ease: "easeOut" }}
            style={{
              position: "absolute",
              top,
              left,
              zIndex: 4001,
              width,
            }}
            className="flex flex-col gap-2 pointer-events-none"
          >
            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelect(true);
                onClose();
              }}
              className="pointer-events-auto w-full flex items-center justify-center gap-2 px-4 py-3 bg-emerald-600 text-white rounded-2xl shadow-[0_10px_20px_rgba(16,185,129,0.2)] hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 transition-all group border border-emerald-500/20"
            >
              <CheckCircle2 size={16} />
              <span className="text-[10px] font-black uppercase tracking-[0.1em]">
                Terminé
              </span>
            </button>

            <button
              onClick={(e) => {
                e.stopPropagation();
                onSelect(false);
                onClose();
              }}
              className="pointer-events-auto w-full flex items-center justify-center gap-2 px-4 py-3 bg-amber-500 text-white rounded-2xl shadow-[0_10px_20px_rgba(245,158,11,0.2)] hover:bg-amber-600 hover:scale-[1.02] active:scale-95 transition-all group border border-amber-400/20"
            >
              <Activity size={16} />
              <span className="text-[10px] font-black uppercase tracking-[0.1em]">
                En cours
              </span>
            </button>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
