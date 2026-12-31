import React from "react";
import { motion } from "motion/react";
import { Printer } from "lucide-react";
import { getTranslation } from "../../lib/translations";

export interface DossierPrintSidebarProps {
  showPrintOptions: boolean;
  lang: string;
  shouldHideQuickActions: boolean;
  closeAllSections: () => void;
  setIsPrescriptionMode: (val: boolean) => void;
  setIsAbsenceMode: (val: boolean) => void;
  setAbsenceTitle: (title: string) => void;
  setAbsenceType?: (type: "arret" | "justification" | null) => void;
  setIsOrientationMode: (val: boolean) => void;
  setIsCertificatMode: (val: boolean) => void;
  setIsRadioMode: (val: boolean) => void;
  setActiveDossierTab: (tab: "appointments" | "treatments") => void;
  onPrintDocument?: (id: string) => void;
}

interface PrintOption {
  id: string;
  label: string;
  color: string;
  action: () => void;
}

export const DossierPrintSidebar: React.FC<DossierPrintSidebarProps> = ({
  showPrintOptions,
  lang,
  shouldHideQuickActions,
  closeAllSections,
  setIsPrescriptionMode,
  setIsAbsenceMode,
  setAbsenceTitle,
  setAbsenceType,
  setIsOrientationMode,
  setIsCertificatMode,
  setIsRadioMode,
  setActiveDossierTab,
  onPrintDocument,
}) => {
  const [showAbsenceChoices, setShowAbsenceChoices] = React.useState(false);

  if (!showPrintOptions) return null;

  const t = getTranslation(lang as any).app;

  const handleOpenAbsenceChoice = (type: "arret" | "justification" | null) => {
    closeAllSections();
    setIsAbsenceMode(true);
    if (setAbsenceType) {
      setAbsenceType(type);
    }
    if (type === "arret") {
      setAbsenceTitle("Arrêt de Travail");
    } else if (type === "justification") {
      setAbsenceTitle("Justification d'absence");
    } else {
      setAbsenceTitle("");
    }
    setActiveDossierTab("treatments");
  };

  const printOptions: PrintOption[] = [
    {
      id: "prescription2",
      label: t.printOptionPrescription,
      color: "hover:bg-emerald-500/10 hover:border-emerald-500/30",
      action: () => {
        closeAllSections();
        setIsPrescriptionMode(true);
        setActiveDossierTab("treatments");
      },
    },
    {
      id: "xray",
      label: t.printOptionXray,
      color: "hover:bg-rose-500/10 hover:border-rose-500/30",
      action: () => {
        closeAllSections();
        setIsRadioMode(true);
        setActiveDossierTab("treatments");
      },
    },
    {
      id: "referral",
      label: t.printOptionReferral,
      color: "hover:bg-sky-500/10 hover:border-sky-500/30",
      action: () => {
        closeAllSections();
        setIsOrientationMode(true);
        setActiveDossierTab("treatments");
      },
    },
    {
      id: "report",
      label: t.printOptionReport,
      color: "hover:bg-violet-500/10 hover:border-violet-500/30",
      action: () => {
        closeAllSections();
        setIsCertificatMode(true);
        setActiveDossierTab("treatments");
      },
    },
    {
      id: "absence",
      label: t.printOptionAbsence,
      color: "hover:bg-amber-500/10 hover:border-amber-500/30",
      action: () => {
        setShowAbsenceChoices((prev) => !prev);
        handleOpenAbsenceChoice(null);
      },
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 15 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={`relative flex flex-col items-center text-center space-y-6 px-4 py-5 justify-start ${
        shouldHideQuickActions ? "pb-0" : "pb-6"
      }`}
    >
      {/* Centered Printer Orb Illustration */}
      <div className="relative group">
        <div className="absolute inset-0 bg-blue-500/20 blur-xl rounded-full group-hover:bg-blue-500/30 transition-all duration-300" />
        <div className="relative w-16 h-16 bg-white/10 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/20 transition-all group-hover:scale-105 duration-300 shadow-xl">
          <Printer size={30} className="text-white drop-shadow-[0_0_8px_rgba(255,255,255,0.5)]" />
        </div>
      </div>

      <div className="space-y-5 w-full">
        {/* Title */}
        <div>
          <h3 className="text-lg font-black uppercase tracking-widest text-white leading-tight">
            {t.printCenterTitle}
          </h3>
          <div className="h-[2px] w-12 bg-blue-500 mx-auto mt-2 rounded-full opacity-60" />
        </div>

        {/* Options List without Category Headers and without leading icons */}
        <div className="grid grid-cols-1 gap-2.5 text-center w-full">
          {printOptions.map((opt) => (
            <React.Fragment key={opt.id}>
              <button
                id={`print-sidebar-btn-${opt.id}`}
                onClick={() => {
                  opt.action();
                  if (
                    onPrintDocument &&
                    opt.id !== "prescription2" &&
                    opt.id !== "absence" &&
                    opt.id !== "referral" &&
                    opt.id !== "report" &&
                    opt.id !== "xray"
                  ) {
                    onPrintDocument(opt.id);
                  }
                }}
                className={`flex items-center justify-center py-4 px-4 bg-white/5 border border-white/10 hover:bg-white/15 rounded-2xl transition-all duration-300 active:scale-[0.98] group text-center w-full shadow-sm cursor-pointer ${opt.color}`}
              >
                {/* Label */}
                <span className="text-[16px] md:text-[17px] font-black tracking-wide text-white group-hover:text-white transition-colors">
                  {opt.label}
                </span>
              </button>

              {opt.id === "absence" && showAbsenceChoices && (
                <div className="grid grid-cols-2 gap-2 px-1 pt-1 animate-fadeIn">
                  <button
                    type="button"
                    onClick={() => handleOpenAbsenceChoice("arret")}
                    className="py-2.5 px-2 bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/40 rounded-xl text-white text-[12px] font-black transition-all active:scale-95 flex items-center justify-center cursor-pointer shadow-sm text-center"
                  >
                    {lang === "ar" ? "توقف عن العمل" : lang === "en" ? "Sick Leave" : "Arrêt de travail"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenAbsenceChoice("justification")}
                    className="py-2.5 px-2 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 rounded-xl text-white text-[12px] font-black transition-all active:scale-95 flex items-center justify-center cursor-pointer shadow-sm text-center"
                  >
                    {lang === "ar" ? "تبرير غياب" : lang === "en" ? "Justification" : "Justification"}
                  </button>
                </div>
              )}
            </React.Fragment>
          ))}
        </div>
      </div>
    </motion.div>
  );
};
