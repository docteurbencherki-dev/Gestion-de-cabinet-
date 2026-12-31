import React, { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowLeft,
  Check,
  FolderOpen,
  Info,
  Minus,
  Pencil,
  X,
} from "lucide-react";
import {
  Appointment,
  ODFDossierData,
  ODFSeanceRecord,
  Patient,
  Treatment,
} from "../../types";
import {
  mergeWithDefaultOdfDossier,
  PatientOrthodontieDossierMalade,
} from "./PatientOrthodontieDossierMalade";
import { PatientOrthodontieSeancesView } from "./PatientOrthodontieSeancesView";
import { PatientOrthodontieBrefInfoView } from "./PatientOrthodontieBrefInfoView";
import { PatientOrthodontiePhotosView } from "./PatientOrthodontiePhotosView";
import type { OdfPatientMediaSectionProps } from "./OdfPatientMediaSection";
import { useOdfTheme } from "../../context/SettingsContext";

function buildInitialDossierFromPatient(
  patient: Patient,
  treatments: Treatment[]
): ODFDossierData {
  if (patient.odfDossier) {
    return mergeWithDefaultOdfDossier(patient.odfDossier);
  }
  const firstOdf = treatments.find((t) => t.odfData?.initialBilan);
  const exam = firstOdf?.odfData?.initialBilan?.clinicalExam;
  const hist = firstOdf?.odfData?.initialBilan?.history;

  if (!exam && !hist) {
    return mergeWithDefaultOdfDossier(null);
  }

  return mergeWithDefaultOdfDossier({
    motifConsultation: hist?.motifConsultation || "",
    examenDeFace: {
      symetrie:
        exam?.symmetry === "Symétrique" || exam?.symmetry === "Asymétrique"
          ? exam.symmetry
          : "",
      egaliteEtages:
        exam?.egaliteEtages === "Égaux" || exam?.egaliteEtages === "Inégaux"
          ? exam.egaliteEtages
          : "",
      etageInferieur:
        exam?.lowerThird === "Normal" ||
        exam?.lowerThird === "Augmenté" ||
        exam?.lowerThird === "Diminué"
          ? exam.lowerThird
          : "",
      sourireGingival:
        exam?.gummySmile === "Absent" ||
        exam?.gummySmile === "Modéré" ||
        exam?.gummySmile === "Sévère"
          ? exam.gummySmile
          : "",
      observations: exam?.faceNotes || "",
    },
    examenDeProfil: {
      profil:
        exam?.profile === "Droit" ||
        exam?.profile === "Convexe" ||
        exam?.profile === "Concave"
          ? exam.profile
          : "",
      planFrancfort:
        exam?.planFrancfort === "Normal" || exam?.planFrancfort === "Incliné"
          ? exam.planFrancfort
          : "",
      angleNasoLabial:
        exam?.nasolabialAngle === "Normal" ||
        exam?.nasolabialAngle === "Ouvert" ||
        exam?.nasolabialAngle === "Fermé"
          ? exam.nasolabialAngle
          : "",
      levres:
        exam?.lips === "Compétentes" || exam?.lips === "Incompétentes"
          ? exam.lips
          : "",
      observations: exam?.profileNotes || "",
    },
    examenRelationsOcclusion: {
      relationMolaireGauche:
        exam?.molarRelationGauche === "Classe I" ||
        exam?.molarRelationGauche === "Classe II" ||
        exam?.molarRelationGauche === "Classe III"
          ? exam.molarRelationGauche
          : exam?.molarRelation === "Classe I" ||
            exam?.molarRelation === "Classe II" ||
            exam?.molarRelation === "Classe III"
          ? exam.molarRelation
          : "",
      relationMolaireDroit:
        exam?.molarRelationDroit === "Classe I" ||
        exam?.molarRelationDroit === "Classe II" ||
        exam?.molarRelationDroit === "Classe III"
          ? exam.molarRelationDroit
          : exam?.molarRelation === "Classe I" ||
            exam?.molarRelation === "Classe II" ||
            exam?.molarRelation === "Classe III"
          ? exam.molarRelation
          : "",
      relationCanineGauche:
        exam?.canineRelationGauche === "Classe I" ||
        exam?.canineRelationGauche === "Classe II" ||
        exam?.canineRelationGauche === "Classe III"
          ? exam.canineRelationGauche
          : exam?.canineRelation === "Classe I" ||
            exam?.canineRelation === "Classe II" ||
            exam?.canineRelation === "Classe III"
          ? exam.canineRelation
          : "",
      relationCanineDroit:
        exam?.canineRelationDroit === "Classe I" ||
        exam?.canineRelationDroit === "Classe II" ||
        exam?.canineRelationDroit === "Classe III"
          ? exam.canineRelationDroit
          : exam?.canineRelation === "Classe I" ||
            exam?.canineRelation === "Classe II" ||
            exam?.canineRelation === "Classe III"
          ? exam.canineRelation
          : "",
      ligneMediane:
        exam?.midline === "Centrée"
          ? "Centrée"
          : exam?.midline === "à Droite"
          ? "À droite"
          : exam?.midline === "à Gauche"
          ? "À gauche"
          : "",
      overjet:
        exam?.overjet !== undefined && exam?.overjet !== null
          ? String(exam.overjet)
          : "",
      overbite:
        exam?.overbite !== undefined && exam?.overbite !== null
          ? String(exam.overbite)
          : "",
      courbeDeSpee:
        exam?.curveOfSpee === "Flat"
          ? "Plate"
          : exam?.curveOfSpee === "Deep"
          ? "Profonde"
          : exam?.curveOfSpee === "Moderate"
          ? "Moyenne"
          : "",
      malocclusions: exam?.otherMalocclusions
        ? exam.otherMalocclusions
            .split("+")
            .map((s) => s.trim())
            .filter(Boolean)
        : [],
      observations: exam?.relationsNotes || exam?.dentalNotes || "",
    },
    examenEspaceEncombrement: {
      diasteme:
        exam?.diastema === "Absent" || exam?.diastema === "Présent"
          ? exam.diastema
          : "",
      encombrementArcadeSup:
        exam?.upperArchCrowding === "Aucun" ||
        exam?.upperArchCrowding === "Léger" ||
        exam?.upperArchCrowding === "Modéré" ||
        exam?.upperArchCrowding === "Sévère"
          ? exam.upperArchCrowding
          : "",
      encombrementArcadeInf:
        exam?.lowerArchCrowding === "Aucun" ||
        exam?.lowerArchCrowding === "Léger" ||
        exam?.lowerArchCrowding === "Modéré" ||
        exam?.lowerArchCrowding === "Sévère"
          ? exam.lowerArchCrowding
          : "",
      formeArcade:
        exam?.archShape === "Oval"
          ? "Oval"
          : exam?.archShape === "Carré"
          ? "Carrée"
          : exam?.archShape === "Triangulaire"
          ? "Triangulaire"
          : "",
      hygiene:
        exam?.hygiene === "Bonne" ||
        exam?.hygiene === "Moyenne" ||
        exam?.hygiene === "Insuffisante"
          ? exam.hygiene
          : "",
      observations: exam?.crowdingNotes || "",
    },
    antecedentOrthodontique: {
      hasAntecedent:
        hist?.orthoHistory || hist?.orthoApplianceType || hist?.orthoYear
          ? "Oui"
          : "Non",
      typeAppareil: hist?.orthoApplianceType || "Aucun",
      typeAppareilAutre: hist?.orthoApplianceTypeCustom || "",
      anneeTraitement: hist?.orthoYear || "",
      arcade:
        hist?.orthoHistoryArch === "sup"
          ? "Supérieure"
          : hist?.orthoHistoryArch === "inf"
          ? "Inférieure"
          : hist?.orthoHistoryArch === "both"
          ? "Les deux"
          : "Non précisée",
      extractionsEffectuees: hist?.extractedTeethForOldOrtho?.trim()
        ? "Oui"
        : "Non",
      dentsExtraites: hist?.extractedTeethForOldOrtho || "",
      actesRealises: hist?.orthoHistory || "",
      observations: "",
    },
    repriseTraitement: {
      isReprise:
        hist?.repriseApplianceType || hist?.repriseYear ? "Oui" : "Non",
      appareilDejaPose: hist?.repriseApplianceType ? "Oui" : "Non",
      typeAppareil: hist?.repriseApplianceType || "Aucun",
      typeAppareilAutre: hist?.repriseApplianceTypeCustom || "",
      arcade:
        hist?.repriseHistoryArch === "sup"
          ? "Supérieure"
          : hist?.repriseHistoryArch === "inf"
          ? "Inférieure"
          : hist?.repriseHistoryArch === "both"
          ? "Les deux"
          : "Non précisée",
      anneeDebut: hist?.repriseYear || "",
      observations: "",
    },
  });
}

export interface PatientOrthodontieFullViewProps {
  patient: Patient;
  treatments: Treatment[];
  allTreatments?: Treatment[];
  storage?: OdfPatientMediaSectionProps["storage"];
  lang?: string;
  appointments?: Appointment[];
  onAddAppointment?: (appointment: Appointment) => void;
  onAddAct?: () => void;
  onEditTreatment?: (treatment: Treatment) => void;
  onSaveDossier?: (
    dossier: ODFDossierData,
    options?: { silent?: boolean }
  ) => Promise<void>;
  onUpdateProfilePhoto?: (photoUrl: string) => Promise<void> | void;
  onClose: () => void;
  onMinimize?: () => void;
  isModalOpen?: boolean;
  isHidden?: boolean;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
}

export const PatientOrthodontieFullView: React.FC<
  PatientOrthodontieFullViewProps
> = ({
  patient,
  treatments,
  allTreatments,
  storage,
  lang = "fr",
  appointments,
  onAddAppointment,
  onSaveDossier,
  onUpdateProfilePhoto,
  onClose,
  onMinimize,
  isModalOpen = false,
  isHidden = false,
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const l = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const odfTheme = useOdfTheme();
  const [dossierData, setDossierData] = useState<ODFDossierData>(() =>
    buildInitialDossierFromPatient(patient, treatments)
  );
  const [activeTab, setActiveTab] = useState<
    "dossier" | "brefInfo" | "photos"
  >("brefInfo");
  const [isSeanceModalOpen, setIsSeanceModalOpen] = useState(false);
  const [isQuickAddSeanceOpen, setIsQuickAddSeanceOpen] = useState(false);
  const [quickEditSeanceId, setQuickEditSeanceId] = useState<string | null>(null);
  const [isPhotosModalOpen, setIsPhotosModalOpen] = useState(false);
  const [isDossierModalOpen, setIsDossierModalOpen] = useState(false);
  const [isProfilePhotoModalOpen, setIsProfilePhotoModalOpen] = useState(false);
  const [isMotifModalOpen, setIsMotifModalOpen] = useState(false);
  const [motifDraft, setMotifDraft] = useState("");
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const latestDossierRef = useRef<ODFDossierData>(dossierData);
  latestDossierRef.current = dossierData;

  const onSaveDossierRef = useRef(onSaveDossier);
  onSaveDossierRef.current = onSaveDossier;

  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirtyVersionRef = useRef(0);
  const savedVersionRef = useRef(0);
  const isSavingInFlightRef = useRef(false);

  const flushAutoSave = useCallback(async () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const saveFn = onSaveDossierRef.current;
    if (!saveFn || isSavingInFlightRef.current) return;
    if (dirtyVersionRef.current <= savedVersionRef.current) return;

    const targetVersion = dirtyVersionRef.current;
    const payload: ODFDossierData = {
      ...latestDossierRef.current,
      updatedAt: new Date().toISOString(),
    };

    isSavingInFlightRef.current = true;
    try {
      await saveFn(payload, { silent: true });
      savedVersionRef.current = Math.max(savedVersionRef.current, targetVersion);
    } catch (err) {
      console.error("Erreur lors de l'enregistrement automatique du dossier ODF :", err);
    } finally {
      isSavingInFlightRef.current = false;
      if (dirtyVersionRef.current > savedVersionRef.current) {
        void flushAutoSave();
      }
    }
  }, []);

  useEffect(() => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const initial = buildInitialDossierFromPatient(patient, treatments);
    setDossierData(initial);
    latestDossierRef.current = initial;
    dirtyVersionRef.current = 0;
    savedVersionRef.current = 0;
    setActiveTab("brefInfo");
    setIsSeanceModalOpen(false);
    setIsQuickAddSeanceOpen(false);
    setQuickEditSeanceId(null);
    setIsPhotosModalOpen(false);
    setIsDossierModalOpen(false);
    setIsProfilePhotoModalOpen(false);
    setIsMotifModalOpen(false);
    setMotifDraft("");
  }, [patient.id]);

  useEffect(() => {
    mainScrollRef.current?.scrollTo({ top: 0 });
    if (activeTab !== "brefInfo") {
      setIsQuickAddSeanceOpen(false);
      setQuickEditSeanceId(null);
    }
  }, [activeTab]);

  useEffect(() => {
    if (
      patient.odfDossier &&
      dirtyVersionRef.current === savedVersionRef.current &&
      !isSavingInFlightRef.current
    ) {
      const merged = mergeWithDefaultOdfDossier(patient.odfDossier);
      setDossierData(merged);
      latestDossierRef.current = merged;
    }
  }, [patient.odfDossier]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dirtyVersionRef.current > savedVersionRef.current) {
        void flushAutoSave();
      }
    };
  }, [flushAutoSave]);

  const handleBackNavigation = useCallback(() => {
    if (dirtyVersionRef.current > savedVersionRef.current) {
      void flushAutoSave();
    }
    if (activeTab !== "brefInfo") {
      setActiveTab("brefInfo");
      return;
    }
    onClose();
  }, [activeTab, flushAutoSave, onClose]);

  const handleExitFullView = useCallback(() => {
    if (dirtyVersionRef.current > savedVersionRef.current) {
      void flushAutoSave();
    }
    onClose();
  }, [flushAutoSave, onClose]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isMotifModalOpen) {
          e.stopPropagation();
          setIsMotifModalOpen(false);
          return;
        }
        if (
          !isModalOpen &&
          !isSeanceModalOpen &&
          !isQuickAddSeanceOpen &&
          !isPhotosModalOpen &&
          !isDossierModalOpen &&
          !isProfilePhotoModalOpen
        ) {
          handleBackNavigation();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleBackNavigation,
    isModalOpen,
    isSeanceModalOpen,
    isQuickAddSeanceOpen,
    isPhotosModalOpen,
    isDossierModalOpen,
    isProfilePhotoModalOpen,
    isMotifModalOpen,
  ]);

  const handleDossierChange = (next: ODFDossierData) => {
    setDossierData(next);
    latestDossierRef.current = next;
    dirtyVersionRef.current += 1;
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null;
      void flushAutoSave();
    }, 400);
  };

  const handleSeancesChange = useCallback(
    (nextSeances: ODFSeanceRecord[]) => {
      const prevSeances = Array.isArray(latestDossierRef.current.seances)
        ? latestDossierRef.current.seances
        : [];
      const prevIds = new Set(prevSeances.map((s) => s.id));
      const addedSessions = nextSeances.filter((s) => s.id && !prevIds.has(s.id));

      let nextProchainRdv = latestDossierRef.current.prochainRdv;
      if (addedSessions.length > 0) {
        const newestAdded = addedSessions[addedSessions.length - 1];
        nextProchainRdv = {
          date: newestAdded.prochainRdvDate || "",
          observations: newestAdded.observations?.trim() || "",
        };
      } else {
        const sortedNext = [...nextSeances].sort((a, b) => {
          const dateCmp = (a.date || "").localeCompare(b.date || "");
          if (dateCmp !== 0) return dateCmp;
          return (a.createdAt || "").localeCompare(b.createdAt || "");
        });
        const latestSession =
          sortedNext.length > 0 ? sortedNext[sortedNext.length - 1] : null;
        nextProchainRdv = latestSession
          ? {
              date: latestSession.prochainRdvDate || "",
              observations: latestSession.observations?.trim() || "",
            }
          : { date: "", observations: "" };
      }

      const next: ODFDossierData = {
        ...latestDossierRef.current,
        seances: nextSeances,
        prochainRdv: nextProchainRdv,
      };
      setDossierData(next);
      latestDossierRef.current = next;
      dirtyVersionRef.current += 1;
      void flushAutoSave();
    },
    [flushAutoSave]
  );

  const content = (
    <div
      dir="ltr"
      style={{ backgroundColor: odfTheme.pageBgHex }}
      className={`fixed inset-0 z-[200] ${isHidden ? "hidden" : "flex"} flex-col overflow-hidden select-auto ${odfTheme.pageBgClass} print:top-0 print:h-auto print:static`}
    >
      {/* Barre supérieure dédiée Orthodontie */}
      <header className={`w-full shrink-0 ${odfTheme.headerBg} border-b border-white/15 shadow-md print:hidden`}>
        <div className="w-full max-w-[1440px] mx-auto px-3 sm:px-5 md:px-6 py-2.5 flex flex-wrap md:flex-nowrap items-center justify-between gap-2 md:gap-3">
          <div className="order-1 md:order-none flex items-center gap-2 md:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleExitFullView}
              className="h-9 md:h-10 px-3 sm:px-4 rounded-xl bg-red-600 hover:bg-red-500 text-white border border-red-400/50 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0 group"
              title={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
              aria-label={l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}
            >
              <ArrowLeft
                size={16}
                strokeWidth={2.5}
                className="shrink-0 transition-transform group-hover:-translate-x-0.5"
              />
              <span>{l === "ar" ? "رجوع" : l === "en" ? "Back" : "Retour"}</span>
            </button>

            <div
              className="hidden sm:block h-7 w-[1px] bg-white/20 rounded-full shrink-0"
              aria-hidden="true"
            />

            <nav
              id="orthodontie-top-bar-slots"
              aria-label={
                l === "ar"
                  ? "أقسام تقويم الأسنان"
                  : l === "en"
                    ? "Orthodontic sections"
                    : "Sections Orthodontie"
              }
              className="grid grid-cols-2 gap-1.5 w-[180px] sm:w-[215px] shrink-0"
            >
            <button
              type="button"
              onClick={() => setActiveTab("dossier")}
              aria-pressed={activeTab === "dossier"}
              className={`h-9 md:h-10 px-2 rounded-xl border text-[10.5px] md:text-[11px] font-black uppercase tracking-tight flex items-center justify-center gap-1 whitespace-nowrap min-w-0 transition-all cursor-pointer active:scale-95 ${
                activeTab === "dossier"
                  ? odfTheme.navActiveClass
                  : odfTheme.navIdleClass
              }`}
            >
              <FolderOpen size={13} className="shrink-0" />
              <span className="truncate">Dossier</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("brefInfo")}
              aria-pressed={activeTab === "brefInfo"}
              className={`h-9 md:h-10 px-2 rounded-xl border text-[10.5px] md:text-[11px] font-black uppercase tracking-tight flex items-center justify-center gap-1 whitespace-nowrap min-w-0 transition-all cursor-pointer active:scale-95 ${
                activeTab === "brefInfo"
                  ? odfTheme.navActiveClass
                  : odfTheme.navIdleClass
              }`}
            >
              <Info size={13} className="shrink-0" />
              <span className="md:hidden truncate">Info</span>
              <span className="hidden md:inline truncate">Bref Info</span>
            </button>
            </nav>
          </div>

          {/* Motif de consultation */}
          <div className="order-3 w-full md:order-none md:w-auto md:flex-1 min-w-0 rounded-xl bg-white/10 border border-white/20 shadow-inner px-3 py-1.5 flex items-center justify-between gap-2.5 min-h-[38px] md:min-h-[40px]">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <span className={`px-2 py-0.5 rounded-md bg-white/20 border border-white/30 ${odfTheme.accentIcon} text-[10px] font-black uppercase tracking-wider shrink-0`}>
                Motif de consultation
              </span>
              <span
                className="text-xs sm:text-[13px] font-bold text-white truncate"
                title={dossierData.motifConsultation.trim() || "Non précisé"}
              >
                {dossierData.motifConsultation.trim() || "Non précisé"}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setMotifDraft(dossierData.motifConsultation || "");
                setIsMotifModalOpen(true);
              }}
              title="Modifier le motif de consultation"
              aria-label="Modifier le motif de consultation"
              className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <Pencil size={13} />
            </button>
          </div>

          <div className="order-2 md:order-none flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={async () => {
                if (onMinimize) {
                  onMinimize();
                  return;
                }
                if (window.electronAPI?.minimizeWindow) {
                  try {
                    await window.electronAPI.minimizeWindow();
                    return;
                  } catch (err) {
                    console.error("Electron minimizeWindow error:", err);
                  }
                }
                if (typeof document !== "undefined" && document.fullscreenElement && document.exitFullscreen) {
                  try {
                    await document.exitFullscreen();
                  } catch (err) {
                    console.error("Exit fullscreen error:", err);
                  }
                }
              }}
              className="w-9 h-9 md:w-10 md:h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 shadow-md flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0 group"
              title="Réduire le programme"
              aria-label="Réduire le programme"
            >
              <Minus
                size={18}
                strokeWidth={3}
                className="text-white transition-transform group-hover:scale-110"
              />
            </button>
          </div>
        </div>
      </header>

      {/* Contenu principal plein écran */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        <main
          ref={mainScrollRef}
          style={{ backgroundColor: odfTheme.pageBgHex }}
          className={`flex-1 overflow-y-auto overflow-x-hidden px-3 sm:px-5 md:px-6 pt-3 sm:pt-4 pb-4 sm:pb-6 ${odfTheme.pageBgClass}`}
        >
          <div className="w-full max-w-[1440px] mx-auto">
            {activeTab === "dossier" ? (
              <PatientOrthodontieDossierMalade
                patient={patient}
                allTreatments={allTreatments ?? treatments}
                storage={storage}
                data={dossierData}
                onChange={handleDossierChange}
                lang={l}
                onModalOpenChange={setIsDossierModalOpen}
              />
            ) : activeTab === "photos" ? (
              <PatientOrthodontiePhotosView
                patient={patient}
                allTreatments={allTreatments ?? treatments}
                storage={storage}
                onModalOpenChange={setIsPhotosModalOpen}
                onClose={() => setActiveTab("brefInfo")}
              />
            ) : (
              <PatientOrthodontieBrefInfoView
                patient={patient}
                dossierData={dossierData}
                treatments={treatments}
                allTreatments={allTreatments ?? treatments}
                storage={storage}
                lang={l}
                onUpdateExamenEtatDentaire={(examenEtatDentaire) =>
                  handleDossierChange({
                    ...latestDossierRef.current,
                    examenEtatDentaire,
                  })
                }
                onUpdateProfilePhoto={onUpdateProfilePhoto}
                onProfilePhotoModalOpenChange={setIsProfilePhotoModalOpen}
                onUpdateDossier={handleDossierChange}
                onNavigateTab={(tab) => setActiveTab(tab)}
                onOpenAddSessionModal={() => {
                  setQuickEditSeanceId(null);
                  setIsQuickAddSeanceOpen(true);
                }}
                onOpenEditSessionModal={(sessionId) => {
                  setQuickEditSeanceId(sessionId);
                  setIsQuickAddSeanceOpen(true);
                }}
              />
            )}
          </div>
        </main>
      </div>

      {activeTab === "brefInfo" && isQuickAddSeanceOpen && (
        <PatientOrthodontieSeancesView
          patient={patient}
          dossierData={dossierData}
          storage={storage}
          onUpdateSeances={handleSeancesChange}
          appointments={appointments}
          onAddAppointment={onAddAppointment}
          onModalOpenChange={setIsSeanceModalOpen}
          modalOnlyNewSession={true}
          modalOnlySessionId={quickEditSeanceId}
          lockedDoctorName={lockedDoctorName}
          role={role}
          onCloseModalOnly={() => {
            setIsQuickAddSeanceOpen(false);
            setQuickEditSeanceId(null);
            setIsSeanceModalOpen(false);
          }}
        />
      )}

      {isMotifModalOpen && (
        <div
          className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
          onClick={() => setIsMotifModalOpen(false)}
        >
          <div
            dir="ltr"
            role="dialog"
            aria-modal="true"
            aria-labelledby="odf-motif-modal-title"
            className={`w-full max-w-xl rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto flex flex-col`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <Pencil size={16} className={`${odfTheme.accentIcon} shrink-0`} />
                <h3
                  id="odf-motif-modal-title"
                  className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                >
                  Modifier — Motif de consultation
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsMotifModalOpen(false)}
                aria-label="Fermer"
                className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <X size={16} />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleDossierChange({
                  ...latestDossierRef.current,
                  motifConsultation: motifDraft.trim(),
                });
                setIsMotifModalOpen(false);
              }}
              className="p-4 sm:p-5 space-y-4 bg-slate-50"
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="odf-motif-input"
                  className={`block text-xs font-bold ${odfTheme.accentText}`}
                >
                  Motif de consultation
                </label>
                <textarea
                  id="odf-motif-input"
                  rows={4}
                  autoFocus
                  value={motifDraft}
                  onChange={(e) => setMotifDraft(e.target.value)}
                  placeholder="Décrire le motif principal de consultation..."
                  className={`w-full rounded-xl bg-white border border-slate-300 px-3 py-2.5 text-xs sm:text-[13px] font-medium text-slate-800 placeholder:text-slate-400 outline-none ${odfTheme.focusBorder} resize-y leading-relaxed`}
                />
              </div>

              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsMotifModalOpen(false)}
                  className="h-9 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className={`h-9 px-5 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm`}
                >
                  <Check size={14} strokeWidth={2.8} />
                  <span>Enregistrer</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  return typeof document !== "undefined" ? createPortal(content, document.body) : content;
};

export default PatientOrthodontieFullView;
