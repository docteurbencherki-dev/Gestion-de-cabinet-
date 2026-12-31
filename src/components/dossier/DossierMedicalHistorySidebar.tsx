import React from "react";
import { motion } from "motion/react";
import { Activity, Check, Pencil, Pill } from "lucide-react";
import { Patient } from "../../types";
import { MedicalHistoryPicker } from "../RegistrationHelpers";
import { COMMON_DISEASES } from "../../constants";
import { getTranslation, getDiseaseName } from "../../lib/translations";

export interface DossierMedicalHistorySidebarProps {
  showMedicalBanner: boolean;
  showMedicationBanner: boolean;
  readOnly: boolean;
  lang: string;
  currentPatient: Patient;
  isEditingMedicalSidebar: boolean;
  setIsEditingMedicalSidebar: (val: boolean) => void;
  sidebarMedicalAlerts: string;
  setSidebarMedicalAlerts: (val: string) => void;
  sidebarMedication: string;
  setSidebarMedication: (val: string) => void;
  diseaseList: any[];
  showDiseasesTable: boolean;
  setShowDiseasesTable: (val: boolean) => void;
  showConduiteTable: boolean;
  setShowConduiteTable: (val: boolean) => void;
  handleSaveSidebarMedical: () => void;
}

export const DossierMedicalHistorySidebar: React.FC<DossierMedicalHistorySidebarProps> = ({
  showMedicalBanner,
  showMedicationBanner,
  readOnly,
  lang,
  currentPatient,
  isEditingMedicalSidebar,
  setIsEditingMedicalSidebar,
  sidebarMedicalAlerts,
  setSidebarMedicalAlerts,
  sidebarMedication,
  setSidebarMedication,
  diseaseList,
  showDiseasesTable,
  setShowDiseasesTable,
  showConduiteTable,
  setShowConduiteTable,
  handleSaveSidebarMedical,
}) => {
  if (!showMedicalBanner && !showMedicationBanner) return null;

  const t = getTranslation(lang as any).app;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center text-center space-y-3 px-4 py-4 justify-start no-scrollbar"
    >
      <div className="relative">
        <button
          disabled={readOnly}
          onClick={() => {
            if (!readOnly) {
              if (isEditingMedicalSidebar) {
                handleSaveSidebarMedical();
                setShowDiseasesTable(false);
                setShowConduiteTable(false);
              } else {
                setSidebarMedicalAlerts(
                  currentPatient.medicalAlerts?.join(", ") || ""
                );
                setSidebarMedication(
                  currentPatient.currentMedication || ""
                );
                setIsEditingMedicalSidebar(true);
                setShowDiseasesTable(true);
                setShowConduiteTable(false);
              }
            }
          }}
          className={`w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30 transition-all ${
            !readOnly ? "hover:bg-white/30 active:scale-95 cursor-pointer" : ""
          }`}
        >
          <Activity size={32} className="text-rose-400" />
        </button>
        {!readOnly && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              if (isEditingMedicalSidebar) {
                handleSaveSidebarMedical();
                setShowDiseasesTable(false);
                setShowConduiteTable(false);
              } else {
                setSidebarMedicalAlerts(
                  currentPatient.medicalAlerts?.join(", ") || ""
                );
                setSidebarMedication(
                  currentPatient.currentMedication || ""
                );
                setIsEditingMedicalSidebar(true);
                setShowDiseasesTable(true);
                setShowConduiteTable(false);
              }
            }}
            className={`absolute -top-2 -right-2 w-8 h-8 ${
              isEditingMedicalSidebar ? "bg-emerald-500" : "bg-rose-500"
            } text-white rounded-full flex items-center justify-center shadow-lg border-2 border-blue-600 hover:brightness-110 transition-all active:scale-90`}
          >
            {isEditingMedicalSidebar ? (
              <Check size={20} className="stroke-[3]" />
            ) : (
              <Pencil size={18} className="stroke-[3]" />
            )}
          </button>
        )}
      </div>

      <div className="space-y-2 w-full">
        <div className="space-y-4 w-full">
          {isEditingMedicalSidebar ? (
            <div className="space-y-4">
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-black text-rose-400 uppercase tracking-widest px-1">
                  {t.medicalHistoryComma}
                </label>
                <MedicalHistoryPicker
                  selectedHistory={sidebarMedicalAlerts}
                  onChange={(val) => setSidebarMedicalAlerts(val)}
                  customDiseases={diseaseList}
                  lang={lang}
                  onArrowClick={() => {
                    const newState = !showDiseasesTable;
                    setShowDiseasesTable(newState);
                    if (newState) {
                      setShowConduiteTable(false);
                    }
                  }}
                  className="w-full bg-white/10 border-2 border-white/20 rounded-2xl py-4 px-6 outline-none focus:bg-white/20 transition-all font-bold text-white text-sm min-h-[120px] resize-none pr-12"
                />
              </div>
              <div className="space-y-1.5 text-left">
                <label className="text-[10px] font-black text-amber-500 uppercase tracking-widest px-1">
                  {t.currentMedication}
                </label>
                <textarea
                  rows={3}
                  className="w-full bg-white/10 border-2 border-white/20 rounded-2xl py-4 px-6 outline-none focus:bg-white/20 transition-all font-bold text-white text-sm resize-none"
                  value={sidebarMedication}
                  onChange={(e) => setSidebarMedication(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <button
                  onClick={handleSaveSidebarMedical}
                  className="w-full bg-rose-600 text-white font-black py-3 rounded-xl shadow-xl hover:bg-rose-700 active:scale-[0.98] transition-all uppercase tracking-[0.2em] text-xs flex items-center justify-center gap-2"
                >
                  {getTranslation(lang as any).common.save}
                </button>
              </div>
            </div>
          ) : (
            <>
              {currentPatient.medicalAlerts &&
                currentPatient.medicalAlerts.length > 0 && (
                  <div
                    onClick={() => {
                      const newState = !showConduiteTable;
                      setShowConduiteTable(newState);
                      if (newState) {
                        setShowDiseasesTable(false);
                      }
                    }}
                    className="flex flex-wrap justify-center gap-2 cursor-pointer hover:brightness-110 active:scale-[0.98] transition-all"
                  >
                    {currentPatient.medicalAlerts.map((alert, idx) => {
                      if (!alert || typeof alert !== "string") return null;
                      const normalizedAlert = alert.trim().toLowerCase();
                      const disease = (
                        diseaseList && diseaseList.length > 0
                          ? diseaseList
                          : COMMON_DISEASES
                      ).find(
                        (d: any) =>
                          d &&
                          ((d.fr || "").toLowerCase().trim() === normalizedAlert ||
                            (d.ar || "").trim() === alert.trim())
                      );
                      const displayTitle = disease ? getDiseaseName(disease, lang as any) : alert;

                      return (
                        <div
                          key={idx}
                          className="px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest bg-rose-500 text-white shadow-md"
                        >
                          {displayTitle}
                        </div>
                      );
                    })}
                  </div>
                )}

              {currentPatient.currentMedication && (
                <div
                  onClick={() => {
                    const newState = !showConduiteTable;
                    setShowConduiteTable(newState);
                    if (newState) {
                      setShowDiseasesTable(false);
                    }
                  }}
                  className="p-5 bg-white/10 backdrop-blur-sm rounded-[2rem] border border-white/20 shadow-inner w-full cursor-pointer hover:bg-white/20 transition-all active:scale-[0.98]"
                >
                  <div className="flex items-center justify-center gap-2 mb-2 text-amber-500 font-black text-[10px] uppercase tracking-widest">
                    <Pill size={14} />
                    {t.currentMedication}
                  </div>
                  <p className="text-sm font-bold text-white leading-relaxed text-center">
                    {currentPatient.currentMedication}
                  </p>
                </div>
              )}

              {(!currentPatient.medicalAlerts ||
                currentPatient.medicalAlerts.length === 0) &&
                !currentPatient.currentMedication && (
                  <p className="text-sm font-bold text-white/40 italic">
                    {t.noMedicalHistory}
                  </p>
                )}
            </>
          )}
        </div>
      </div>
    </motion.div>
  );
};
