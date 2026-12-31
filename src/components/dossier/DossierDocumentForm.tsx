import React from "react";
import { motion } from "motion/react";
import {
  Pill,
  SlidersHorizontal,
  Search,
  HeartPulse,
  Activity,
  X,
  Plus,
  Trash2,
  Sparkles,
  Check,
  FileText,
  User,
  Save,
} from "lucide-react";
import { PrintableDocumentState } from "./usePrintableDocumentState";
import {
  isSimulationPatientId,
  saveSimulationPrescription,
} from "../../data/simulationPrescriptions";

interface DossierDocumentFormProps {
  docState: PrintableDocumentState;
  lang: string;
  isPrescriptionMode: boolean;
  isOrientationMode: boolean;
  isCertificatMode: boolean;
  isAbsenceMode: boolean;
  isRadioMode: boolean;
  isAnalyseMode: boolean;
  onClose: () => void;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
  onSaveDocToTable?: (docInfo: {
    type: "arret" | "justification";
    days?: string;
    date?: string;
    title?: string;
  }) => Promise<void>;
}

export const DossierDocumentForm: React.FC<DossierDocumentFormProps> = ({
  docState,
  isPrescriptionMode,
  isOrientationMode,
  isCertificatMode,
  isAbsenceMode,
  isRadioMode,
  isAnalyseMode,
  onClose,
  setSuccessToast,
  onSaveDocToTable,
}) => {
  const [isShowingLocalPresets, setIsShowingLocalPresets] = React.useState(false);
  const [selectedCertificatPresetId, setSelectedCertificatPresetId] = React.useState<string | null>(null);
  const [selectedOrientationPresetId, setSelectedOrientationPresetId] = React.useState<string | null>(null);

  // Reset presets view and states when mode changes
  React.useEffect(() => {
    setIsShowingLocalPresets(false);
    setSelectedCertificatPresetId(null);
    setSelectedOrientationPresetId(null);
    if (!isOrientationMode) {
      docState.setOrientationContent("");
      docState.setOrientationTitle("");
    }
    if (!isCertificatMode) {
      docState.setCertificatContent("");
      docState.setCertificatTitle("");
    }
    if (!isAbsenceMode) {
      docState.setAbsenceType(null);
      docState.setAbsenceTitle("");
      docState.setAbsenceContent("");
    }
  }, [isPrescriptionMode, isOrientationMode, isCertificatMode, isAbsenceMode, isRadioMode, isAnalyseMode]);

  const {
    // Prescription
    prescriptionModeRows,
    setPrescriptionModeRows,
    medSearch,
    setMedSearch,
    ordonnancePresets,
    setOrdonnancePresets,
    allMeds,
    // Radio
    selectedRadios,
    setSelectedRadios,
    customRadio,
    setCustomRadio,
    standardRadios,
    // Analyses
    selectedAnalyses,
    setSelectedAnalyses,
    customAnalyse,
    setCustomAnalyse,
    standardAnalyses,
    // Orientation & Certificat
    orientationTitle,
    setOrientationTitle,
    orientationContent,
    setOrientationContent,
    certificatTitle,
    setCertificatTitle,
    certificatContent,
    setCertificatContent,
    referralPresets,
    reportPresets,
    // Absence
    absenceType,
    setAbsenceType,
    handleSelectAbsenceType,
    handleAddAbsenceToPrescription,
    absenceTitle,
    setAbsenceTitle,
    absenceContent,
    setAbsenceContent,
    absenceDays,
    setAbsenceDays,
    absenceStartDate,
    setAbsenceStartDate,
    handleResetAbsenceContent,
    // Actions
    handleApplyPreset,
    customPatientName,
    setCustomPatientName,
    customPatientAge,
    setCustomPatientAge,
    customDocDate,
    setCustomDocDate,
    handleResetPatientInfo,
  } = docState;

  // Header Title and Icon
  const getHeaderInfo = () => {
    if (isPrescriptionMode) {
      return {
        title: "Ordonnance",
        icon: <Pill size={22} className="text-white" />,
        hasPresets: true,
        isPresetsOpen: isShowingLocalPresets,
        togglePresets: () => setIsShowingLocalPresets((prev) => !prev),
      };
    }
    if (isRadioMode) {
      return {
        title: "Demande de Radio",
        icon: <HeartPulse size={22} className="text-white" />,
        hasPresets: false,
      };
    }
    if (isAnalyseMode) {
      return {
        title: "Bilan Biologique",
        icon: <HeartPulse size={22} className="text-white" />,
        hasPresets: false,
      };
    }
    if (isOrientationMode) {
      return {
        title: "Orientation",
        icon: <Sparkles size={22} className="text-white" />,
        hasPresets: false,
      };
    }
    if (isCertificatMode) {
      return {
        title: "Certificat / Rapport",
        icon: <Sparkles size={22} className="text-white" />,
        hasPresets: false,
      };
    }
    if (isAbsenceMode) {
      const isArret = absenceType === "arret";
      const isJustif = absenceType === "justification";
      return {
        title: isArret ? "Arrêt de Travail" : isJustif ? "Justification d'absence" : "Justification / Arrêt",
        icon: <Activity size={22} className="text-white" />,
        hasPresets: false,
      };
    }
    return {
      title: "Document Médical",
      icon: <Pill size={22} className="text-white" />,
      hasPresets: false,
    };
  };

  const headerInfo = getHeaderInfo();

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.2 }}
      className="flex flex-col h-full w-full select-none"
    >
      {/* Top Header inside Blue Card */}
      <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/15 shrink-0 pl-12">
        <div>
          <h3 className="text-base font-black uppercase tracking-wide text-white leading-tight">
            {headerInfo.title}
          </h3>
          <span className="text-[10px] font-bold text-blue-200 uppercase tracking-widest">
            Édition du document
          </span>
        </div>

        <div className="relative z-30 shrink-0">
          {headerInfo.hasPresets && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                headerInfo.togglePresets();
              }}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs transition-all active:scale-95 cursor-pointer flex items-center gap-1.5 shadow-lg select-none ${
                headerInfo.isPresetsOpen
                  ? "bg-white text-red-600 border-white ring-2 ring-red-400 shadow-xl font-black"
                  : "bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 border-red-400/80 text-white font-extrabold shadow-red-900/40 hover:shadow-red-900/60"
              }`}
            >
              <Sparkles size={14} className={`pointer-events-none ${headerInfo.isPresetsOpen ? "text-red-600" : "text-white"}`} />
              <span className="pointer-events-none uppercase tracking-wide text-[11px] font-black">
                Choisir un modèle
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area inside Blue Card */}
      <div className="flex-1 overflow-y-auto custom-scrollbar-white pr-1 pb-2 flex flex-col">
        {/* Bénéficiaire du document (Nom, Prénom, Âge & Date modifiables) */}
        <div className="bg-white/10 border border-white/20 rounded-2xl p-3 mb-3 text-white space-y-2 shrink-0 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-100 flex items-center gap-1.5">
              <User size={13} className="text-white" />
              Bénéficiaire & Date
            </span>
            {(customPatientName !== docState.patient?.full_name ||
              customPatientAge !== (docState.patient?.age ? String(docState.patient.age) : "") ||
              customDocDate !== new Date().toLocaleDateString("fr-FR")) && (
              <button
                type="button"
                onClick={handleResetPatientInfo}
                className="text-[10px] font-bold text-amber-200 hover:text-white underline cursor-pointer"
                title="Rétablir les informations originales du patient et la date"
              >
                Rétablir
              </button>
            )}
          </div>
          <div className="grid grid-cols-12 gap-2">
            <div className="col-span-6">
              <label className="text-[9px] uppercase tracking-wider text-blue-200 block mb-1 font-bold">
                Nom & Prénom
              </label>
              <input
                type="text"
                value={customPatientName}
                onChange={(e) => setCustomPatientName(e.target.value)}
                placeholder="Nom & Prénom..."
                className="w-full bg-white/20 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-white/40 font-bold outline-none focus:bg-white/30 focus:border-white transition-all"
              />
            </div>
            <div className="col-span-2">
              <label className="text-[9px] uppercase tracking-wider text-blue-200 block mb-1 font-bold">
                Âge
              </label>
              <input
                type="text"
                value={customPatientAge}
                onChange={(e) => setCustomPatientAge(e.target.value.replace(/[^0-9]/g, ""))}
                placeholder="Adulte"
                className="w-full bg-white/20 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-white/60 font-bold outline-none focus:bg-white/30 focus:border-white transition-all"
              />
            </div>
            <div className="col-span-4">
              <label className="text-[9px] uppercase tracking-wider text-blue-200 block mb-1 font-bold">
                Date
              </label>
              <input
                type="text"
                value={customDocDate}
                onChange={(e) => setCustomDocDate(e.target.value)}
                placeholder="JJ/MM/AAAA"
                className="w-full bg-white/20 border border-white/20 rounded-xl px-2.5 py-1.5 text-xs text-white placeholder-white/40 font-bold outline-none focus:bg-white/30 focus:border-white transition-all font-mono"
                title="Date du document"
              />
            </div>
          </div>
        </div>

        {/* ================= 1. PRESCRIPTION MODE ================= */}
        {isPrescriptionMode && (
          <>
            {isShowingLocalPresets ? (
              /* Presets Drawer */
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black uppercase tracking-wider text-blue-100">
                    Modèles d'ordonnances
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsShowingLocalPresets(false)}
                    className="text-[11px] font-bold text-white/80 hover:text-white underline cursor-pointer"
                  >
                    Retour à la saisie
                  </button>
                </div>

                <div className="space-y-2.5">
                  {ordonnancePresets.map((preset, presetIdx) => (
                    <div
                      key={`${preset.id || "preset"}-${presetIdx}`}
                      className="bg-white/10 hover:bg-white/15 rounded-2xl p-3.5 border border-white/15 transition-all text-left space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase text-white tracking-wide">
                          {preset.title}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPrescriptionModeRows(preset.rows);
                              setIsShowingLocalPresets(false);
                              if (setSuccessToast) {
                                setSuccessToast({
                                  show: true,
                                  message: "Modèle appliqué avec succès",
                                  type: "success",
                                });
                              }
                            }}
                            className="text-[10px] font-black uppercase tracking-wider bg-white text-blue-900 px-3 py-1 rounded-lg hover:bg-blue-50 active:scale-95 transition-all cursor-pointer shadow-sm"
                          >
                            Appliquer
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (window.confirm("Voulez-vous supprimer ce modèle ?")) {
                                setOrdonnancePresets(ordonnancePresets.filter((p) => p.id !== preset.id));
                              }
                            }}
                            className="p-1 hover:text-rose-300 text-white/50 transition-colors cursor-pointer"
                            title="Supprimer le modèle"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1 pl-2 border-l border-white/20 text-[10px] text-blue-100">
                        {preset.rows.map((row, i) => (
                          <div key={i} className="truncate">
                            • <strong className="text-white">{row.medicine}</strong> ({row.dosage} / {row.duration})
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const title = window.prompt("Nom du nouveau modèle :");
                    if (title && title.trim()) {
                      setOrdonnancePresets([
                        ...ordonnancePresets,
                        { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, title: title.trim(), rows: prescriptionModeRows },
                      ]);
                      if (setSuccessToast) {
                        setSuccessToast({
                          show: true,
                          message: "Nouveau modèle enregistré",
                          type: "success",
                        });
                      }
                    }
                  }}
                  className="w-full py-2.5 bg-white/10 hover:bg-white/20 border border-white/20 text-white rounded-xl transition-all text-xs font-bold active:scale-[0.98] cursor-pointer"
                >
                  Enregistrer cette ordonnance comme modèle
                </button>
              </div>
            ) : (
              /* Regular Prescription Rows Form */
              <div className="space-y-3">
                {/* Search Bar */}
                <div className="relative">
                  <input
                    type="text"
                    placeholder="Chercher un médicament..."
                    value={medSearch}
                    onChange={(e) => setMedSearch(e.target.value)}
                    className="w-full bg-white/10 border border-white/20 rounded-xl py-2 pl-9 pr-8 text-white placeholder-white/50 text-xs font-bold outline-none focus:bg-white/20 focus:border-white/40 transition-all"
                  />
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/60 pointer-events-none" />
                  {medSearch && (
                    <button
                      type="button"
                      onClick={() => setMedSearch("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/60 hover:text-white cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>

                {/* Live Search Results Dropdown */}
                {medSearch.trim() && (
                  <div className="bg-blue-950/90 backdrop-blur-md rounded-xl p-2 space-y-1 max-h-[140px] overflow-y-auto custom-scrollbar-white border border-white/20 shadow-xl">
                    {allMeds.filter((m) => m.name.toLowerCase().includes(medSearch.toLowerCase())).length > 0 ? (
                      allMeds
                        .filter((m) => m.name.toLowerCase().includes(medSearch.toLowerCase()))
                        .map((m, mIdx) => (
                          <button
                            key={`${m.id || "med"}-${mIdx}`}
                            type="button"
                            onClick={() => {
                              const last = prescriptionModeRows[prescriptionModeRows.length - 1];
                              if (!last || !last.medicine) {
                                const newRows = [...prescriptionModeRows];
                                if (newRows.length === 0) {
                                  newRows.push({ medicine: m.name, dosage: "", duration: "" });
                                } else {
                                  newRows[newRows.length - 1].medicine = m.name;
                                }
                                setPrescriptionModeRows(newRows);
                              } else {
                                setPrescriptionModeRows([
                                  ...prescriptionModeRows,
                                  { medicine: m.name, dosage: "", duration: "" },
                                ]);
                              }
                              setMedSearch("");
                            }}
                            className="w-full text-left px-3 py-1.5 rounded-lg hover:bg-white/15 transition-colors flex items-center justify-between text-xs cursor-pointer group"
                          >
                            <span className="font-bold text-white group-hover:text-white">{m.name}</span>
                            <Plus size={12} className="text-white/60 group-hover:text-white" />
                          </button>
                        ))
                    ) : (
                      <div className="p-2 text-center text-[11px] font-bold text-white/50 italic">
                        Aucun médicament trouvé
                      </div>
                    )}
                  </div>
                )}

                {/* Prescribed Rows List */}
                <div className="space-y-2.5">
                  {prescriptionModeRows.map((row, idx) => (
                    <div
                      key={idx}
                      className="bg-white/10 rounded-2xl p-3 space-y-2 border border-white/15 relative group"
                    >
                      <div className="flex gap-2 items-center">
                        <span className="w-5 h-5 rounded-full bg-white/20 text-white flex items-center justify-center text-[10px] font-black shrink-0">
                          {idx + 1}
                        </span>
                        <input
                          placeholder="Médicament (nom & forme)..."
                          value={row.medicine}
                          onChange={(e) => {
                            const newRows = [...prescriptionModeRows];
                            newRows[idx].medicine = e.target.value;
                            setPrescriptionModeRows(newRows);
                          }}
                          className="flex-1 bg-white/15 border border-white/20 rounded-xl px-2.5 py-1.5 text-white placeholder-white/40 text-xs font-bold outline-none focus:bg-white/25"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const newRows = prescriptionModeRows.filter((_, i) => i !== idx);
                            setPrescriptionModeRows(
                              newRows.length > 0 ? newRows : [{ medicine: "", dosage: "", duration: "" }],
                            );
                          }}
                          className="p-1.5 text-white/60 hover:text-rose-300 transition-colors cursor-pointer"
                          title="Supprimer cette ligne"
                        >
                          <X size={14} />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 pl-7">
                        <input
                          placeholder="Posologie (ex: 1 cp x 3/j)..."
                          value={row.dosage}
                          onChange={(e) => {
                            const newRows = [...prescriptionModeRows];
                            newRows[idx].dosage = e.target.value;
                            setPrescriptionModeRows(newRows);
                          }}
                          className="bg-white/10 border border-white/20 rounded-xl px-2.5 py-1.5 text-white placeholder-white/40 text-[11px] font-bold outline-none focus:bg-white/25"
                        />
                        <input
                          placeholder="Durée (ex: 5 jours)..."
                          value={row.duration}
                          onChange={(e) => {
                            const newRows = [...prescriptionModeRows];
                            newRows[idx].duration = e.target.value;
                            setPrescriptionModeRows(newRows);
                          }}
                          className="bg-white/10 border border-white/20 rounded-xl px-2.5 py-1.5 text-white placeholder-white/40 text-[11px] font-bold outline-none focus:bg-white/25"
                        />
                      </div>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() =>
                      setPrescriptionModeRows([
                        ...prescriptionModeRows,
                        { medicine: "", dosage: "", duration: "" },
                      ])
                    }
                    className="w-full py-2.5 border-2 border-dashed border-white/30 hover:border-white/60 hover:bg-white/10 rounded-2xl text-white transition-all text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
                  >
                    <Plus size={14} />
                    Ajouter un médicament
                  </button>

                  <button
                    type="button"
                    onClick={async () => {
                      const validRows = prescriptionModeRows.filter(
                        (r) => r.medicine && r.medicine.trim()
                      );
                      if (validRows.length === 0) {
                        if (setSuccessToast) {
                          setSuccessToast({
                            show: true,
                            message: "Veuillez saisir au moins un médicament avec son nom.",
                            type: "warning",
                          });
                        }
                        return;
                      }
                      const patientId = docState.patient?.id;
                      if (!patientId) return;

                      try {
                        const rxPayload = {
                          patientId: String(patientId),
                          date: new Date().toISOString(),
                          medications: validRows.map((r) => ({
                            name: r.medicine,
                            dosage: r.dosage || "",
                            duration: r.duration || "",
                          })),
                        };

                        let savedData: any = null;
                        if (isSimulationPatientId(patientId)) {
                          savedData = saveSimulationPrescription(String(patientId), rxPayload);
                        } else {
                          const res = await fetch(`/api/patients/${patientId}/prescriptions`, {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify(rxPayload),
                          });
                          if (res.ok) {
                            savedData = await res.json().catch(() => null);
                          }
                        }

                        if (savedData) {
                          if (setSuccessToast) {
                            setSuccessToast({
                              show: true,
                              message: "Ordonnance enregistrée au dossier du patient !",
                              type: "success",
                            });
                          }
                          window.dispatchEvent(
                            new CustomEvent("saned:prescriptions-updated", {
                              detail: {
                                patientId,
                                deletedIds: Array.isArray(savedData?.deletedIds)
                                  ? savedData.deletedIds.map(String)
                                  : [],
                                deletedTreatmentIds: Array.isArray(
                                  savedData?.deletedTreatmentIds
                                )
                                  ? savedData.deletedTreatmentIds.map(String)
                                  : [],
                              },
                            })
                          );
                        }
                      } catch (err) {
                        console.error("Erreur enregistrement ordonnance:", err);
                      }
                    }}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-2xl transition-all text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shadow-lg active:scale-[0.98] border border-emerald-400/40"
                  >
                    <Save size={15} />
                    Enregistrer au dossier du patient
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* ================= 2. RADIOGRAPHY MODE ================= */}
        {isRadioMode && (
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase text-blue-200 tracking-wider block mb-2">
                Sélection des examens radiologiques
              </span>
              <div className="grid grid-cols-1 gap-2">
                {standardRadios.map((rad, radIdx) => {
                  const active = selectedRadios.includes(rad);
                  return (
                    <button
                      key={`${rad}-${radIdx}`}
                      type="button"
                      onClick={() => {
                        if (active) {
                          setSelectedRadios(selectedRadios.filter((r) => r !== rad));
                        } else {
                          setSelectedRadios([...selectedRadios, rad]);
                        }
                      }}
                      className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between text-left ${
                        active
                          ? "bg-white border-white text-blue-900 font-black shadow-lg"
                          : "bg-white/10 border-white/15 hover:bg-white/20 text-white font-bold"
                      }`}
                    >
                      <span className="text-xs uppercase tracking-wide">{rad}</span>
                      {active ? (
                        <div className="w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px]">
                          <Check size={12} className="stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-white/40" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/15">
              <span className="text-[10px] font-black uppercase text-blue-200 tracking-wider block">
                Ajouter une radio personnalisée
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Autre prescription de radio..."
                  value={customRadio}
                  onChange={(e) => setCustomRadio(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && customRadio.trim()) {
                      setSelectedRadios([...selectedRadios, customRadio.trim()]);
                      setCustomRadio("");
                    }
                  }}
                  className="flex-1 bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white placeholder-white/40 text-xs font-bold outline-none focus:bg-white/25"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customRadio.trim()) {
                      setSelectedRadios([...selectedRadios, customRadio.trim()]);
                      setCustomRadio("");
                    }
                  }}
                  className="bg-white text-blue-900 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-blue-50 active:scale-95 transition-all cursor-pointer shadow-md"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= 3. BIOLOGICAL ANALYSES MODE ================= */}
        {isAnalyseMode && (
          <div className="space-y-4">
            <div>
              <span className="text-[10px] font-black uppercase text-blue-200 tracking-wider block mb-2">
                Liste des analyses biologiques
              </span>
              <div className="grid grid-cols-1 gap-2">
                {standardAnalyses.map((ana, anaIdx) => {
                  const active = selectedAnalyses.includes(ana);
                  return (
                    <button
                      key={`${ana}-${anaIdx}`}
                      type="button"
                      onClick={() => {
                        if (active) {
                          setSelectedAnalyses(selectedAnalyses.filter((a) => a !== ana));
                        } else {
                          setSelectedAnalyses([...selectedAnalyses, ana]);
                        }
                      }}
                      className={`p-3 rounded-2xl border-2 transition-all cursor-pointer flex items-center justify-between text-left ${
                        active
                          ? "bg-white border-white text-blue-900 font-black shadow-lg"
                          : "bg-white/10 border-white/15 hover:bg-white/20 text-white font-bold"
                      }`}
                    >
                      <span className="text-xs uppercase tracking-wide">{ana}</span>
                      {active ? (
                        <div className="w-5 h-5 rounded-full bg-blue-900 text-white flex items-center justify-center text-[10px]">
                          <Check size={12} className="stroke-[3]" />
                        </div>
                      ) : (
                        <div className="w-5 h-5 rounded-full border border-white/40" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5 pt-2 border-t border-white/15">
              <span className="text-[10px] font-black uppercase text-blue-200 tracking-wider block">
                Ajouter une analyse personnalisée
              </span>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="Autre analyse..."
                  value={customAnalyse}
                  onChange={(e) => setCustomAnalyse(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && customAnalyse.trim()) {
                      setSelectedAnalyses([...selectedAnalyses, customAnalyse.trim()]);
                      setCustomAnalyse("");
                    }
                  }}
                  className="flex-1 bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white placeholder-white/40 text-xs font-bold outline-none focus:bg-white/25"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (customAnalyse.trim()) {
                      setSelectedAnalyses([...selectedAnalyses, customAnalyse.trim()]);
                      setCustomAnalyse("");
                    }
                  }}
                  className="bg-white text-blue-900 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-blue-50 active:scale-95 transition-all cursor-pointer shadow-md"
                >
                  Ajouter
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ================= 4. ORIENTATION MODE ================= */}
        {isOrientationMode && (
          <div className="flex-1 min-h-full flex flex-col space-y-3.5">
            {/* Saisie directe du Titre */}
            <div className="space-y-1 shrink-0">
              <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                Titre du document
              </label>
              <input
                type="text"
                value={orientationTitle || "Lettre d'Orientation"}
                onChange={(e) => setOrientationTitle(e.target.value)}
                className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25 focus:border-white/40 transition-all"
              />
            </div>

            {/* Corps du document */}
            <div className="space-y-1.5 flex-1 min-h-[480px] flex flex-col pb-2">
              <div className="flex items-center justify-between shrink-0">
                <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                  Corps du document
                </label>
              </div>
              <textarea
                value={orientationContent}
                onChange={(e) => setOrientationContent(e.target.value)}
                className="w-full flex-1 min-h-[460px] md:min-h-[500px] bg-white/15 border border-white/20 rounded-2xl p-4 text-white text-xs leading-relaxed font-medium outline-none focus:bg-white/25 focus:border-white/40 transition-all resize-none custom-scrollbar-white shadow-inner"
                placeholder="Saisissez ici le texte du document médical..."
              />
            </div>
          </div>
        )}

        {/* ================= 4.2 CERTIFICAT & RAPPORT MODE ================= */}
        {isCertificatMode && (
          <div className="flex-1 min-h-full flex flex-col space-y-3.5">
            {/* Saisie directe du Titre */}
            <div className="space-y-1 shrink-0">
              <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                Titre du document
              </label>
              <input
                type="text"
                value={certificatTitle || "Certificat Médical"}
                onChange={(e) => setCertificatTitle(e.target.value)}
                className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25 focus:border-white/40 transition-all"
              />
            </div>

            {/* Corps du document */}
            <div className="space-y-1.5 flex-1 min-h-[480px] flex flex-col pb-2">
              <div className="flex items-center justify-between shrink-0">
                <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                  Corps du document
                </label>
              </div>
              <textarea
                value={certificatContent}
                onChange={(e) => setCertificatContent(e.target.value)}
                className="w-full flex-1 min-h-[460px] md:min-h-[500px] bg-white/15 border border-white/20 rounded-2xl p-4 text-white text-xs leading-relaxed font-medium outline-none focus:bg-white/25 focus:border-white/40 transition-all resize-none custom-scrollbar-white shadow-inner"
                placeholder="Saisissez ici le texte du document médical..."
              />
            </div>
          </div>
        )}

        {/* ================= 5. ABSENCE MODE ================= */}
        {isAbsenceMode && (
          <div className="space-y-4">
            {/* Document Type Selector - Must click to choose between Arret and Justification */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-black uppercase text-blue-200 tracking-wider block">
                Type de document
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleSelectAbsenceType("arret")}
                  className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center text-center gap-1 cursor-pointer active:scale-95 ${
                    absenceType === "arret"
                      ? "bg-white text-blue-900 border-white shadow-lg font-black"
                      : "bg-white/10 hover:bg-white/20 border-white/20 text-white font-bold"
                  }`}
                >
                  <Activity size={18} className={absenceType === "arret" ? "text-rose-600" : "text-white/80"} />
                  <span className="text-[11px] uppercase tracking-wide leading-tight">Arrêt de travail</span>
                  <span className="text-[9px] opacity-75 font-normal">Repos médical prescrit</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectAbsenceType("justification")}
                  className={`p-3 rounded-2xl border-2 transition-all flex flex-col items-center text-center gap-1 cursor-pointer active:scale-95 ${
                    absenceType === "justification"
                      ? "bg-white text-blue-900 border-white shadow-lg font-black"
                      : "bg-white/10 hover:bg-white/20 border-white/20 text-white font-bold"
                  }`}
                >
                  <Check size={18} className={absenceType === "justification" ? "text-amber-600" : "text-white/80"} />
                  <span className="text-[11px] uppercase tracking-wide leading-tight">Justification</span>
                  <span className="text-[9px] opacity-75 font-normal">Attestation médicale</span>
                </button>
              </div>
            </div>

            {!absenceType ? (
              <div className="p-5 rounded-2xl bg-black/15 border border-white/15 text-center space-y-2 my-2">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center mx-auto text-blue-200">
                  <Activity size={20} />
                </div>
                <p className="text-xs font-black uppercase text-blue-100 tracking-wide">
                  Choisissez un type de document
                </p>
                <p className="text-[11px] text-blue-200/80 leading-relaxed font-medium max-w-xs mx-auto">
                  Cliquez sur « Arrêt de travail » ou « Justification » ci-dessus pour afficher et renseigner les champs.
                </p>
              </div>
            ) : absenceType === "justification" ? (
              /* Specific Form for Justification d'absence */
              <div className="space-y-3.5 animate-fadeIn">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                    Objet / Titre
                  </label>
                  <input
                    type="text"
                    value={absenceTitle || "Justification d'absence"}
                    onChange={(e) => setAbsenceTitle(e.target.value)}
                    className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25 focus:border-white/40 transition-all"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                    Date de soins / passage
                  </label>
                  <div className="flex gap-2 items-center">
                    <input
                      type="date"
                      value={absenceStartDate}
                      onChange={(e) => setAbsenceStartDate(e.target.value)}
                      className="flex-1 bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        if (handleResetAbsenceContent) handleResetAbsenceContent("justification");
                      }}
                      className="px-3 py-2 bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl text-white text-[10px] font-bold shrink-0 transition-all cursor-pointer"
                      title="Actualiser le texte avec cette date"
                    >
                      Actualiser texte
                    </button>
                  </div>
                </div>

                {/* Direct content textarea */}
                <div className="space-y-1.5 flex-1 min-h-[300px] flex flex-col pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                      Corps du document (modifiable)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (handleResetAbsenceContent) handleResetAbsenceContent("justification");
                      }}
                      className="text-[10px] font-bold text-blue-300 hover:text-white underline cursor-pointer"
                      title="Réinitialiser avec le modèle par défaut"
                    >
                      Réinitialiser
                    </button>
                  </div>
                  <textarea
                    value={absenceContent}
                    onChange={(e) => setAbsenceContent(e.target.value)}
                    className="w-full flex-1 min-h-[220px] bg-white/15 border border-white/20 rounded-2xl p-4 text-white text-xs leading-relaxed font-medium outline-none focus:bg-white/25 focus:border-white/40 transition-all resize-none custom-scrollbar-white shadow-inner"
                    placeholder="Saisissez ou modifiez directement le contenu du document médical ici..."
                  />
                </div>
              </div>
            ) : (
              /* Specific Form for Arrêt de travail (default) */
              <div className="space-y-3.5 animate-fadeIn">
                <div className="space-y-1">
                  <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                    Objet / Titre
                  </label>
                  <input
                    type="text"
                    value={absenceTitle || "Arrêt de Travail"}
                    onChange={(e) => setAbsenceTitle(e.target.value)}
                    className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25 focus:border-white/40 transition-all"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                      Durée (Jours)
                    </label>
                    <input
                      type="number"
                      value={absenceDays}
                      onChange={(e) => setAbsenceDays(e.target.value)}
                      className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25"
                      min="1"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                      À compter du
                    </label>
                    <input
                      type="date"
                      value={absenceStartDate}
                      onChange={(e) => setAbsenceStartDate(e.target.value)}
                      className="w-full bg-white/15 border border-white/20 rounded-xl px-3 py-2 text-white text-xs font-bold outline-none focus:bg-white/25"
                    />
                  </div>
                </div>

                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      if (handleResetAbsenceContent) handleResetAbsenceContent("arret");
                    }}
                    className="text-[10px] font-bold text-blue-200 hover:text-white underline cursor-pointer"
                  >
                    Actualiser le texte avec ces dates
                  </button>
                </div>

                {/* Direct content textarea */}
                <div className="space-y-1.5 flex-1 min-h-[300px] flex flex-col pt-2">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-black uppercase text-blue-200 tracking-wider">
                      Corps du document (modifiable)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        if (handleResetAbsenceContent) handleResetAbsenceContent("arret");
                      }}
                      className="text-[10px] font-bold text-blue-300 hover:text-white underline cursor-pointer"
                      title="Réinitialiser avec le modèle par défaut"
                    >
                      Réinitialiser
                    </button>
                  </div>
                  <textarea
                    value={absenceContent}
                    onChange={(e) => setAbsenceContent(e.target.value)}
                    className="w-full flex-1 min-h-[220px] bg-white/15 border border-white/20 rounded-2xl p-4 text-white text-xs leading-relaxed font-medium outline-none focus:bg-white/25 focus:border-white/40 transition-all resize-none custom-scrollbar-white shadow-inner"
                    placeholder="Saisissez ou modifiez directement le contenu du document médical ici..."
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </motion.div>
  );
};
