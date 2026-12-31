import React, { useState, useEffect, useMemo } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Save,
  Activity,
  Pill,
  X,
  Phone,
  MapPin,
  User,
  Calendar,
  Clock,
  Users,
  AlertTriangle,
  Trash2,
  Plus,
  Check,
  Info,
  Search,
  ChevronDown,
} from "lucide-react";
import { Patient, Treatment } from "../../types";
import { COMMON_DISEASES } from "../../constants";
import ConfirmDialog from "../ui/ConfirmDialog";
import { useTreatments } from "../../context/TreatmentsContext";
import { useSettings, normalizeAppColorTheme, getDossierGenderPalette } from "../../context/SettingsContext";

export interface PatientEditDossierProps {
  isEditingPatient: boolean;
  lang: string;
  customization: {
    nameFormat: "full" | "split";
    birthFormat?: "full" | "short" | "year" | "age";
    showAddress?: boolean;
    showMedicalAlerts?: boolean;
    showMedication?: boolean;
    showGeneralInfo?: boolean;
    hiddenGenders?: string[];
  };
  editPatientData: Partial<Patient>;
  setEditPatientData: (
    val: Partial<Patient> | ((prev: Partial<Patient>) => Partial<Patient>)
  ) => void;
  handleUpdatePatient: (e: React.FormEvent) => Promise<void>;
  shouldHideQuickActions?: boolean;
  role?: string;
  medicalAlertsInput?: string;
  setMedicalAlertsInput?: (val: string) => void;
  onCancel?: () => void;
  showDiseasesTable?: boolean;
  setShowDiseasesTable?: (val: boolean) => void;
  setShowConduiteTable?: (val: boolean) => void;
  onDeletePatient?: () => void;
  diseaseList?: any[];
  treatments?: Treatment[];
}

// Fonction utilitaire pour scinder le nom complet en Nom (1er mot) et Prénom (reste)
const splitFullNameHelper = (nameStr?: string) => {
  const trimmed = (nameStr || "").trim();
  if (!trimmed) return { lastName: "", firstName: "" };
  const parts = trimmed.split(/\s+/).filter(Boolean);
  const lastName = parts[0] || "";
  const firstName = parts.slice(1).join(" ") || "";
  return { lastName, firstName };
};

export const PatientEditDossier: React.FC<PatientEditDossierProps> = ({
  isEditingPatient,
  lang,
  customization,
  editPatientData,
  setEditPatientData,
  handleUpdatePatient,
  role,
  medicalAlertsInput,
  setMedicalAlertsInput,
  onCancel,
  showDiseasesTable,
  setShowDiseasesTable,
  setShowConduiteTable,
  onDeletePatient,
  diseaseList = [],
  treatments = [],
}) => {
  const { getPatientTreatments } = useTreatments();
  const { receptionSettings } = useSettings();
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showTreatmentsExistAlert, setShowTreatmentsExistAlert] = useState(false);
  const [patientTreatmentsCount, setPatientTreatmentsCount] = useState(0);
  const [isCheckingTreatments, setIsCheckingTreatments] = useState(false);
  const [newMedInput, setNewMedInput] = useState("");
  const [newAlertInput, setNewAlertInput] = useState("");
  const [isDiseasesOpen, setIsDiseasesOpen] = useState(false);
  const [isMedsOpen, setIsMedsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [birthInputMode, setBirthInputMode] = useState<'date' | 'age'>(() => {
    return customization.birthFormat === 'full' && editPatientData.birthDate ? 'date' : 'age';
  });

  useEffect(() => {
    if (isEditingPatient) {
      setIsDiseasesOpen(false);
      setIsMedsOpen(false);
    }
  }, [isEditingPatient]);

  useEffect(() => {
    if (!isEditingPatient) return;
    const handleModalEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (showTreatmentsExistAlert || showDeleteConfirm || isSubmitting) {
        return;
      }
      event.preventDefault();
      onCancel?.();
    };
    window.addEventListener("keydown", handleModalEscape);
    return () => window.removeEventListener("keydown", handleModalEscape);
  }, [isEditingPatient, showTreatmentsExistAlert, showDeleteConfirm, isSubmitting, onCancel]);

  const availableDiseases = useMemo(() => {
    const source = diseaseList && diseaseList.length > 0 ? diseaseList : COMMON_DISEASES;
    return source.filter((d: any) => d && !d.hidden);
  }, [diseaseList]);

  const normalizeSearchStr = (s: string) =>
    (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();

  const filteredDiseaseOptions = useMemo(() => {
    const q = normalizeSearchStr(newAlertInput);
    if (!q) return availableDiseases;
    return availableDiseases.filter((d: any) => {
      const fr = normalizeSearchStr(d.fr || "");
      const ar = normalizeSearchStr(d.ar || "");
      const en = normalizeSearchStr(d.en || "");
      return fr.includes(q) || ar.includes(q) || en.includes(q);
    });
  }, [availableDiseases, newAlertInput]);

  // Synchronisation automatique des champs Nom et Prénom si le format est scindé
  useEffect(() => {
    const rawFullName = editPatientData.full_name || editPatientData.name || "";
    if (rawFullName && (editPatientData.lastName === undefined || editPatientData.firstName === undefined)) {
      const { lastName, firstName } = splitFullNameHelper(rawFullName);
      setEditPatientData((prev) => ({
        ...prev,
        lastName: prev.lastName !== undefined ? prev.lastName : lastName,
        firstName: prev.firstName !== undefined ? prev.firstName : firstName,
        full_name: prev.full_name || `${lastName} ${firstName}`.trim(),
      }));
    }
  }, [editPatientData.full_name, editPatientData.name, editPatientData.lastName, editPatientData.firstName, setEditPatientData]);

  const handleDeleteClick = async () => {
    // 1. Vérification dans les soins passés par props
    let count = Array.isArray(treatments) ? treatments.length : 0;

    // 2. Vérification dans le contexte TreatmentsContext
    const patientId = editPatientData.id ? String(editPatientData.id) : null;
    if (patientId) {
      const ctxTreatments = getPatientTreatments(patientId);
      if (ctxTreatments && ctxTreatments.length > count) {
        count = ctxTreatments.length;
      }
    }

    // 3. Double vérification en direct via l'API pour être sûr à 100%
    if (patientId) {
      try {
        setIsCheckingTreatments(true);
        const res = await fetch(`/api/treatments?t=${Date.now()}`);
        if (res.ok) {
          const allTxs = await res.json();
          if (Array.isArray(allTxs)) {
            const dbTxs = allTxs.filter(
              (t: any) => String(t.patientId || t.patient_id) === patientId
            );
            if (dbTxs.length > 0) {
              count = Math.max(count, dbTxs.length);
            }
          }
        }
      } catch (err) {
        console.warn("Vérification des soins côté serveur:", err);
      } finally {
        setIsCheckingTreatments(false);
      }
    }

    // S'il existe des soins enregistrés, interdire la suppression et afficher l'alerte
    if (count > 0) {
      setPatientTreatmentsCount(count);
      setShowTreatmentsExistAlert(true);
      return;
    }

    // Aucun soin : afficher la confirmation de suppression
    setShowDeleteConfirm(true);
  };

  const getCalculatedAge = (birthDateStr?: string, ageNum?: number) => {
    if (birthDateStr) {
      const birth = new Date(birthDateStr);
      if (!isNaN(birth.getTime())) {
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
          age--;
        }
        if (age >= 0 && age <= 130) return age;
      }
    }
    if (ageNum !== undefined && ageNum !== null && !isNaN(ageNum) && ageNum >= 0) {
      return ageNum;
    }
    return null;
  };

  if (!isEditingPatient) return null;

  const isFemale = (() => {
    const g = String(editPatientData?.gender || "").toLowerCase();
    return (
      g.includes("woman") ||
      g.includes("femme") ||
      g.includes("female") ||
      g === "f" ||
      g === "أنثى"
    );
  })();

  const genderPalette = getDossierGenderPalette(
    normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme),
    isFemale
  );

  const labelColorClass = genderPalette.editModalLabel;
  const iconColorClass = genderPalette.editModalIcon;
  const inputThemeClass = genderPalette.editModalInput;

  const patientName =
    editPatientData.full_name ||
    [editPatientData.lastName, editPatientData.firstName]
      .filter(Boolean)
      .join(" ") ||
    editPatientData.name ||
    (lang === "ar" ? "هذا المريض" : lang === "en" ? "this patient" : "ce patient");

  // Parse active alerts
  const rawAlerts =
    medicalAlertsInput !== undefined
      ? medicalAlertsInput
      : Array.isArray(editPatientData.medicalAlerts)
      ? editPatientData.medicalAlerts.join(", ")
      : editPatientData.medicalAlerts || "";

  const alertsList = rawAlerts
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const removeAlert = (alertToRemove: string) => {
    const updated = alertsList.filter(
      (a) => a.toLowerCase() !== alertToRemove.toLowerCase()
    );
    const updatedStr = updated.join(", ");
    if (setMedicalAlertsInput) setMedicalAlertsInput(updatedStr);
    setEditPatientData((prev) => ({
      ...prev,
      medicalAlerts: updated,
    }));
  };

  const addAlert = (alertToAdd: string) => {
    const trimmed = alertToAdd.trim();
    if (!trimmed) return;
    if (alertsList.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setNewAlertInput("");
      return;
    }
    const updated = [...alertsList, trimmed];
    const updatedStr = updated.join(", ");
    if (setMedicalAlertsInput) setMedicalAlertsInput(updatedStr);
    setEditPatientData((prev) => ({
      ...prev,
      medicalAlerts: updated,
    }));
    setNewAlertInput("");
  };

  const toggleDiseaseAlert = (disease: any) => {
    const storedValue = (disease.fr || disease.en || disease.ar || "").trim();
    if (!storedValue) return;
    const variants = [storedValue, disease.fr, disease.ar, disease.en]
      .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
      .map((v) => v.trim().toLowerCase());

    const isSelected = alertsList.some((a) =>
      variants.includes(a.trim().toLowerCase())
    );
    const updated = isSelected
      ? alertsList.filter((a) => !variants.includes(a.trim().toLowerCase()))
      : [...alertsList, storedValue];

    const updatedStr = updated.join(", ");
    if (setMedicalAlertsInput) setMedicalAlertsInput(updatedStr);
    setEditPatientData((prev) => ({
      ...prev,
      medicalAlerts: updated,
    }));
  };

  // Parse active medications
  const rawMeds = editPatientData.currentMedication || "";
  const medsList = rawMeds
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const removeMed = (indexToRemove: number) => {
    const updated = medsList.filter((_, idx) => idx !== indexToRemove);
    setEditPatientData((prev) => ({
      ...prev,
      currentMedication: updated.join(", "),
    }));
  };

  const addMed = (medToAdd: string) => {
    const trimmed = medToAdd.trim();
    if (!trimmed) return;
    if (medsList.some((m) => m.toLowerCase() === trimmed.toLowerCase())) {
      setNewMedInput("");
      return;
    }
    const updated = [...medsList, trimmed];
    setEditPatientData((prev) => ({
      ...prev,
      currentMedication: updated.join(", "),
    }));
    setNewMedInput("");
  };

  const currentLastName =
    editPatientData.lastName !== undefined && editPatientData.lastName !== null
      ? editPatientData.lastName
      : splitFullNameHelper(editPatientData.full_name || editPatientData.name).lastName;

  const currentFirstName =
    editPatientData.firstName !== undefined && editPatientData.firstName !== null
      ? editPatientData.firstName
      : splitFullNameHelper(editPatientData.full_name || editPatientData.name).firstName;

  const onSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      if (customization.nameFormat === "split") {
        const computedFull = `${currentLastName} ${currentFirstName}`.trim();
        setEditPatientData((prev) => ({
          ...prev,
          lastName: currentLastName,
          firstName: currentFirstName,
          full_name: computedFull || prev.full_name || "",
        }));
      }
      await handleUpdatePatient(e);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalContent = (
    <div
      onClick={() => {
        if (!isSubmitting && onCancel) {
          onCancel();
        }
      }}
      className="fixed inset-0 z-[300] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        dir={lang === "ar" ? "rtl" : "ltr"}
        className={`w-full max-w-5xl max-h-[92vh] bg-white rounded-2xl sm:rounded-[2rem] border-2 ${genderPalette.editModalBorder} shadow-2xl overflow-hidden flex flex-col relative animate-in fade-in zoom-in-95 duration-200 transition-colors duration-300`}
      >
        {/* Modal Header */}
        <div
          className={`${genderPalette.editModalHeaderGrad} px-5 py-3.5 flex items-center justify-between gap-3 shrink-0 transition-colors duration-300`}
        >
          <div className="flex items-center gap-2.5 text-white min-w-0">
            <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <User size={17} strokeWidth={2.4} />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-black uppercase tracking-wider truncate leading-tight">
                {lang === "ar"
                  ? "تعديل ملف المريض"
                  : lang === "en"
                  ? "Edit Patient Record"
                  : "Modifier le dossier patient"}
              </h3>
              {patientName && (
                <p className={`text-[11px] font-bold truncate ${genderPalette.editModalSubText}`}>
                  {patientName}
                </p>
              )}
            </div>
          </div>
          {onCancel && (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onCancel}
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 disabled:opacity-50"
              aria-label={lang === "ar" ? "إغلاق" : lang === "en" ? "Close" : "Fermer"}
            >
              <X size={18} strokeWidth={2.5} />
            </button>
          )}
        </div>

        {/* Main Form Body */}
        <form onSubmit={onSubmitForm} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className={`p-4 sm:p-6 flex-1 overflow-y-auto min-h-0 ${genderPalette.editModalBodyBg} transition-colors duration-300`}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
            {/* Colonne 1: Informations du patient (Nom/Prénom, Sexe, Âge, Téléphone, Adresse, Informations générales) */}
            <div
              className={`${genderPalette.editModalCardClass} border-2 rounded-2xl p-5 shadow-2xs flex flex-col transition-colors duration-300`}
            >
              <div className="flex flex-col gap-3.5 flex-1">
                {/* 1. Nom et Prénom */}
                {customization.nameFormat === "full" ? (
                  <div className="space-y-1 relative">
                    <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                      <User size={12} className={`${iconColorClass} font-black`} />
                      <span>{lang === "ar" ? "الاسم واللقب" : lang === "en" ? "Full Name" : "Nom et Prénom"}</span>
                      <span className="text-red-600 font-black">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      className={`w-full px-4 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                      value={editPatientData.full_name || ""}
                      onChange={(e) => {
                        const full = e.target.value;
                        const { lastName, firstName } = splitFullNameHelper(full);
                        setEditPatientData({
                          ...editPatientData,
                          full_name: full,
                          lastName,
                          firstName,
                        });
                      }}
                    />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1 relative">
                      <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                        <User size={12} className={`${iconColorClass} font-black`} />
                        <span>{lang === "ar" ? "اللقب" : lang === "en" ? "Last Name" : "Nom"}</span>
                        <span className="text-red-600 font-black">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className={`w-full px-4 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                        value={currentLastName}
                        onChange={(e) => {
                          const lname = e.target.value;
                          const fname = currentFirstName;
                          setEditPatientData({
                            ...editPatientData,
                            lastName: lname,
                            firstName: fname,
                            full_name: `${lname} ${fname}`.trim(),
                          });
                        }}
                      />
                    </div>
                    <div className="space-y-1 relative">
                      <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                        <User size={12} className={`${iconColorClass} font-black`} />
                        <span>{lang === "ar" ? "الاسم" : lang === "en" ? "First Name" : "Prénom"}</span>
                        <span className="text-red-600 font-black">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        className={`w-full px-4 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                        value={currentFirstName}
                        onChange={(e) => {
                          const fname = e.target.value;
                          const lname = currentLastName;
                          setEditPatientData({
                            ...editPatientData,
                            firstName: fname,
                            lastName: lname,
                            full_name: `${lname} ${fname}`.trim(),
                          });
                        }}
                      />
                    </div>
                  </div>
                )}

                {/* 2. Sexe (Homme / Femme) */}
                <div className="space-y-1 relative">
                  <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                    <User size={12} className={`${iconColorClass} font-black`} />
                    <span>{lang === "ar" ? "الجنس" : lang === "en" ? "Gender" : "Sexe"}</span>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setEditPatientData((prev) => ({ ...prev, gender: "man" }))}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                        editPatientData.gender === "man"
                          ? "bg-blue-600 border-blue-700 text-white shadow-md shadow-blue-600/30 font-black"
                          : `bg-white border-slate-200 text-slate-700 ${genderPalette.editModalHoverBg} font-bold`
                      }`}
                    >
                      <span className="text-base">👨</span>
                      <span className="text-xs font-black uppercase tracking-wider">{lang === "ar" ? "ذكر" : lang === "en" ? "Male" : "Homme"}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditPatientData((prev) => ({ ...prev, gender: "woman" }))}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 transition-all cursor-pointer active:scale-95 ${
                        editPatientData.gender === "woman"
                          ? "bg-pink-600 border-pink-700 text-white shadow-md shadow-pink-600/30 font-black"
                          : `bg-white border-slate-200 text-slate-700 ${genderPalette.editModalHoverBg} font-bold`
                      }`}
                    >
                      <span className="text-base">👩</span>
                      <span className="text-xs font-black uppercase tracking-wider">{lang === "ar" ? "أنثى" : lang === "en" ? "Female" : "Femme"}</span>
                    </button>
                  </div>
                </div>

                {/* 3. Date de naissance / Âge (avec switcher) */}
                <div className="space-y-1 relative">
                  <div className="flex items-center justify-between px-1">
                    <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest flex items-center gap-1.5`}>
                      {birthInputMode === "date" ? (
                        <>
                          <Calendar size={12} className={`${iconColorClass} font-black`} />
                          <span>{lang === "ar" ? "تاريخ الميلاد" : lang === "en" ? "Date of Birth" : "Date de naissance"}</span>
                        </>
                      ) : (
                        <>
                          <Clock size={12} className={`${iconColorClass} font-black`} />
                          <span>{lang === "ar" ? "العمر" : lang === "en" ? "Age" : "Âge"}</span>
                        </>
                      )}
                      <span className="text-red-600 font-black">*</span>
                    </label>
                    {getCalculatedAge(editPatientData.birthDate, editPatientData.age) !== null &&
                      getCalculatedAge(editPatientData.birthDate, editPatientData.age)! > 0 && (
                        <span
                          className={`${genderPalette.editModalAgeBadge} border text-[10px] font-black px-2 py-0.5 rounded-md`}
                        >
                          {getCalculatedAge(editPatientData.birthDate, editPatientData.age)} {lang === "ar" ? "سنة" : lang === "en" ? "yrs" : "ans"}
                        </span>
                      )}
                  </div>

                  <div className="relative flex items-center">
                    {birthInputMode === "date" ? (
                      <input
                        type="date"
                        className={`w-full ${lang === "ar" ? "pr-4 pl-36 xl:pl-40" : "pl-4 pr-36 xl:pr-40"} py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                        value={editPatientData.birthDate || ""}
                        onChange={(e) => {
                          const date = e.target.value;
                          let computedAge = editPatientData.age;
                          if (date) {
                            const bDate = new Date(date);
                            if (!isNaN(bDate.getTime())) {
                              const today = new Date();
                              let age = today.getFullYear() - bDate.getFullYear();
                              const m = today.getMonth() - bDate.getMonth();
                              if (m < 0 || (m === 0 && today.getDate() < bDate.getDate())) {
                                age--;
                              }
                              if (age >= 0 && age <= 130) computedAge = age;
                            }
                          }
                          setEditPatientData((prev) => ({
                            ...prev,
                            birthDate: date,
                            age: computedAge,
                          }));
                        }}
                      />
                    ) : (
                      <input
                        type="number"
                        min="0"
                        max="125"
                        placeholder=""
                        className={`w-full ${lang === "ar" ? "pr-4 pl-36 xl:pl-40" : "pl-4 pr-36 xl:pr-40"} py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                        value={
                          editPatientData.age !== undefined && editPatientData.age !== null && editPatientData.age > 0
                            ? editPatientData.age
                            : ""
                        }
                        onFocus={(e) => {
                          if (!editPatientData.age || editPatientData.age === 0) {
                            setEditPatientData((prev) => ({ ...prev, age: undefined }));
                          } else {
                            e.target.select();
                          }
                        }}
                        onClick={(e) => {
                          if (!editPatientData.age || editPatientData.age === 0) {
                            setEditPatientData((prev) => ({ ...prev, age: undefined }));
                          } else {
                            (e.target as HTMLInputElement).select();
                          }
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const num = val === "" ? undefined : parseInt(val, 10);
                          const currentYear = new Date().getFullYear();
                          let computedBirthDate = editPatientData.birthDate;
                          if (num !== undefined && !isNaN(num) && num >= 0 && num <= 130) {
                            const yr = currentYear - num;
                            computedBirthDate = `${yr}-01-01`;
                          }
                          setEditPatientData((prev) => ({
                            ...prev,
                            age: num,
                            birthDate: computedBirthDate,
                          }));
                        }}
                      />
                    )}

                    {/* Sélecteur Date / Âge dans l'extrême droite de la boîte de saisie */}
                    <div className="absolute right-1.5 inset-y-1.5 flex items-center p-0.5 bg-slate-100/90 rounded-lg border border-slate-200/80 z-10 shadow-2xs">
                      <button
                        type="button"
                        onClick={(e) => {
                          if (birthInputMode === "date") {
                            const input = e.currentTarget
                              .closest(".relative")
                              ?.querySelector('input[type="date"]') as HTMLInputElement;
                            input?.showPicker?.();
                          } else {
                            setBirthInputMode("date");
                            const val = editPatientData.age;
                            if (val && val <= 130 && !editPatientData.birthDate) {
                              const yr = new Date().getFullYear() - val;
                              setEditPatientData((prev) => ({ ...prev, birthDate: `${yr}-01-01` }));
                            }
                          }
                        }}
                        className={`flex items-center gap-1 px-2 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          birthInputMode === "date"
                            ? genderPalette.editModalActiveTab
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                        }`}
                        title={lang === "ar" ? "اختيار حسب تاريخ الميلاد" : lang === "en" ? "Select by date of birth" : "Choisir par date de naissance"}
                      >
                        <Calendar
                          size={11}
                          className={birthInputMode === "date" ? "text-white" : iconColorClass}
                        />
                        <span>{lang === "ar" ? "تاريخ الميلاد" : lang === "en" ? "Birth Date" : "Date de naiss."}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBirthInputMode("age");
                          if (editPatientData.birthDate) {
                            const calculated = getCalculatedAge(editPatientData.birthDate);
                            if (calculated !== null) {
                              setEditPatientData((prev) => ({ ...prev, age: calculated }));
                            }
                          }
                        }}
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                          birthInputMode === "age"
                            ? genderPalette.editModalActiveTab
                            : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/60"
                        }`}
                        title={lang === "ar" ? "اختيار حسب العمر" : lang === "en" ? "Select by age" : "Choisir par âge"}
                      >
                        <Clock
                          size={11}
                          className={birthInputMode === "age" ? "text-white" : iconColorClass}
                        />
                        <span>{lang === "ar" ? "العمر" : lang === "en" ? "Age" : "Âge"}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4. Téléphone et Adresse côte à côte sous l'Âge */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {/* Téléphone */}
                  <div className="space-y-1 relative">
                    <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                      <Phone size={12} className={`${iconColorClass} font-black`} />
                      <span>{lang === "ar" ? "الهاتف" : lang === "en" ? "Phone" : "Téléphone"}</span>
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      className={`w-full px-4 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                      value={editPatientData.phone || ""}
                      onChange={(e) =>
                        setEditPatientData({
                          ...editPatientData,
                          phone: e.target.value,
                        })
                      }
                    />
                  </div>

                  {/* Adresse */}
                  <div className="space-y-1 relative">
                    <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                      <MapPin size={12} className={`${iconColorClass} font-black`} />
                      <span>{lang === "ar" ? "العنوان" : lang === "en" ? "Address" : "Adresse"}</span>
                    </label>
                    <input
                      type="text"
                      className={`w-full px-4 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-sm font-bold text-slate-900 outline-none transition-all`}
                      value={editPatientData.address || ""}
                      onChange={(e) =>
                        setEditPatientData({
                          ...editPatientData,
                          address: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                {/* 5. Informations générales & Remarques sous Téléphone & Adresse */}
                {role !== "nurse" && (
                  <div className="space-y-1 relative flex-1 flex flex-col">
                    <label className={`text-[10px] font-black ${labelColorClass} uppercase tracking-widest px-1 flex items-center gap-1.5`}>
                      <Info size={13} className={`${iconColorClass} font-black`} />
                      <span>{lang === "ar" ? "معلومات عامة وملاحظات" : lang === "en" ? "General Information & Notes" : "Informations générales & Remarques"}</span>
                    </label>
                    <textarea
                      rows={3}
                      className={`w-full flex-1 px-3.5 py-2.5 bg-white border-2 ${inputThemeClass} rounded-xl text-xs font-bold text-slate-900 outline-none transition-all resize-y min-h-[96px]`}
                      value={editPatientData.information || ""}
                      onChange={(e) =>
                        setEditPatientData({
                          ...editPatientData,
                          information: e.target.value,
                        })
                      }
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Colonne 2: Maladies & Antécédents + Médicaments en cours (fermés par défaut, ouverture au clic) */}
            <div className="flex flex-col gap-4">
              {/* Maladies & Antécédents Médicaux */}
              <div className="bg-[#fdf2f4] border-2 border-rose-200/90 rounded-2xl shadow-2xs overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => setIsDiseasesOpen((prev) => !prev)}
                  aria-expanded={isDiseasesOpen}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-rose-100/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs font-black text-rose-950 uppercase tracking-wider">
                    <Activity size={16} className="text-rose-600 shrink-0" />
                    <span>{lang === "ar" ? "الأمراض والسوابق الطبية" : lang === "en" ? "Conditions & Medical History" : "Maladies & Antécédents"}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-rose-700/80 tabular-nums">
                      {alertsList.length > 0
                        ? `${alertsList.length} sélectionné${alertsList.length > 1 ? "s" : ""}`
                        : "Aucune sélection"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-rose-600 transition-transform duration-200 ${
                        isDiseasesOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                {/* Active selection summary (visible whether open or collapsed when items exist) */}
                {alertsList.length > 0 && (
                  <div className="px-4 sm:px-5 pb-3 pt-1">
                    <div className="flex flex-wrap gap-1.5 bg-white/85 border border-rose-200/90 rounded-xl p-2 max-h-24 overflow-y-auto custom-scrollbar">
                      {alertsList.map((alert, idx) => (
                        <button
                          key={`${alert}-${idx}`}
                          type="button"
                          onClick={() => removeAlert(alert)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer active:scale-95"
                          title="Retirer"
                        >
                          <AlertTriangle size={11} className="text-rose-100 shrink-0" />
                          <span>{alert}</span>
                          <X size={11} strokeWidth={3} className="text-rose-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isDiseasesOpen && (
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-rose-200/70 flex flex-col gap-3">
                    {/* Search / Add custom disease input */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Search
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-rose-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          placeholder="Rechercher ou saisir une maladie..."
                          className="w-full bg-white border-2 border-rose-200 hover:border-rose-300 focus:border-rose-500 focus:ring-4 focus:ring-rose-100 rounded-xl py-2 pl-9 pr-8 outline-none font-bold text-slate-900 text-xs transition-all placeholder:text-slate-400 placeholder:font-medium"
                          value={newAlertInput}
                          onChange={(e) => setNewAlertInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addAlert(newAlertInput);
                            }
                          }}
                        />
                        {newAlertInput && (
                          <button
                            type="button"
                            onClick={() => setNewAlertInput("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-rose-600 cursor-pointer p-0.5"
                            aria-label="Effacer la recherche"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addAlert(newAlertInput)}
                        disabled={!newAlertInput.trim()}
                        className="px-3.5 py-2 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-200 disabled:text-rose-400 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                      >
                        <Plus size={14} strokeWidth={2.5} />
                        <span>Ajouter</span>
                      </button>
                    </div>

                    {/* Direct 1-click toggle grid for diseases */}
                    <div className="min-h-[110px] max-h-[175px] overflow-y-auto pr-0.5 custom-scrollbar">
                      {filteredDiseaseOptions.length > 0 ? (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                          {filteredDiseaseOptions.map((disease: any, idx: number) => {
                            const storedValue = disease.fr || disease.en || disease.ar || "";
                            const displayLabel =
                              (lang === "ar" ? disease.ar : lang === "en" ? disease.en : disease.fr) ||
                              storedValue;
                            const isSelected = alertsList.some(
                              (a) =>
                                a.toLowerCase() === storedValue.toLowerCase() ||
                                (disease.ar && a.toLowerCase() === disease.ar.toLowerCase()) ||
                                (disease.en && a.toLowerCase() === disease.en.toLowerCase())
                            );
                            return (
                              <button
                                key={`${disease.id || "disease"}-${idx}`}
                                type="button"
                                onClick={() => toggleDiseaseAlert(disease)}
                                className={`flex items-center justify-between gap-1.5 px-2.5 py-2 rounded-xl text-[11px] font-bold transition-all cursor-pointer border text-left active:scale-[0.98] ${
                                  isSelected
                                    ? "bg-rose-600 text-white border-rose-700 shadow-xs"
                                    : "bg-white hover:bg-rose-50 text-slate-700 border-rose-200/80 hover:border-rose-300"
                                }`}
                              >
                                <span className="truncate">{displayLabel}</span>
                                {isSelected ? (
                                  <Check size={13} strokeWidth={3} className="shrink-0 text-white" />
                                ) : (
                                  <Plus size={12} className="shrink-0 text-rose-400" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addAlert(newAlertInput)}
                          className="w-full py-3 px-4 rounded-xl bg-white hover:bg-rose-50 text-rose-700 border border-dashed border-rose-300 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                        >
                          <Plus size={14} className="text-rose-600" />
                          <span>Ajouter « {newAlertInput.trim()} »</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Médicaments en cours (saisie manuelle uniquement, fermé par défaut) */}
              <div className="bg-[#edf5ff] border-2 border-sky-200/90 rounded-2xl shadow-2xs overflow-hidden flex flex-col">
                <button
                  type="button"
                  onClick={() => setIsMedsOpen((prev) => !prev)}
                  aria-expanded={isMedsOpen}
                  className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-sky-100/50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 text-xs font-black text-sky-950 uppercase tracking-wider">
                    <Pill size={16} className="text-sky-600 shrink-0" />
                    <span>{lang === "ar" ? "الأدوية الحالية" : lang === "en" ? "Current Medications" : "Médicaments en cours"}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-sky-700/80 tabular-nums">
                      {medsList.length > 0
                        ? `${medsList.length} ajouté${medsList.length > 1 ? "s" : ""}`
                        : "Aucun médicament"}
                    </span>
                    <ChevronDown
                      size={16}
                      className={`text-sky-600 transition-transform duration-200 ${
                        isMedsOpen ? "rotate-180" : ""
                      }`}
                    />
                  </div>
                </button>

                {/* Active medications summary (visible when items exist even if collapsed) */}
                {medsList.length > 0 && !isMedsOpen && (
                  <div className="px-4 sm:px-5 pb-3 pt-1">
                    <div className="flex flex-wrap gap-1.5 bg-white/85 border border-sky-200/90 rounded-xl p-2 max-h-24 overflow-y-auto custom-scrollbar">
                      {medsList.map((med, idx) => (
                        <button
                          key={`${med}-${idx}`}
                          type="button"
                          onClick={() => removeMed(idx)}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer active:scale-95"
                          title="Retirer"
                        >
                          <Pill size={11} className="text-sky-100 shrink-0" />
                          <span>{med}</span>
                          <X size={11} strokeWidth={3} className="text-sky-100" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {isMedsOpen && (
                  <div className="px-4 sm:px-5 pb-4 sm:pb-5 pt-2 border-t border-sky-200/70 flex flex-col gap-3">
                    {/* Manual medication entry input */}
                    <div className="flex items-center gap-2">
                      <div className="relative flex-1 min-w-0">
                        <Pill
                          size={14}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-sky-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          placeholder="Saisir un médicament manuellement..."
                          className="w-full bg-white border-2 border-sky-200 hover:border-sky-300 focus:border-sky-500 focus:ring-4 focus:ring-sky-100 rounded-xl py-2 pl-9 pr-8 outline-none font-bold text-slate-900 text-xs transition-all placeholder:text-slate-400 placeholder:font-medium"
                          value={newMedInput}
                          onChange={(e) => setNewMedInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addMed(newMedInput);
                            }
                          }}
                        />
                        {newMedInput && (
                          <button
                            type="button"
                            onClick={() => setNewMedInput("")}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-sky-600 cursor-pointer p-0.5"
                            aria-label="Effacer la saisie"
                          >
                            <X size={13} />
                          </button>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addMed(newMedInput)}
                        disabled={!newMedInput.trim()}
                        className="px-3.5 py-2 bg-sky-600 hover:bg-sky-700 disabled:bg-sky-200 disabled:text-sky-400 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 shrink-0 whitespace-nowrap"
                      >
                        <Plus size={14} strokeWidth={2.5} />
                        <span>Ajouter</span>
                      </button>
                    </div>

                    {/* Manually added medications container */}
                    <div className="min-h-[84px] max-h-[140px] overflow-y-auto bg-white border-2 border-sky-200/90 rounded-xl p-2.5 custom-scrollbar">
                      {medsList.length > 0 ? (
                        <div className="flex flex-wrap content-start gap-1.5">
                          {medsList.map((med, idx) => (
                            <button
                              key={`${med}-${idx}`}
                              type="button"
                              onClick={() => removeMed(idx)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-bold transition-colors cursor-pointer active:scale-95"
                              title="Retirer"
                            >
                              <Pill size={11} className="text-sky-100 shrink-0" />
                              <span>{med}</span>
                              <X size={11} strokeWidth={3} className="text-sky-100" />
                            </button>
                          ))}
                        </div>
                      ) : (
                        <div className="h-full min-h-[60px] flex items-center justify-center text-center px-2">
                          <span className="text-xs font-semibold text-slate-400">
                            Aucun médicament en cours
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions Bar */}
        <div
          dir="ltr"
          className={`p-4 sm:p-5 border-t-2 ${genderPalette.editModalFooter} flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-lg transition-colors duration-300`}
        >
          {onDeletePatient && (
            <button
              type="button"
              onClick={handleDeleteClick}
              disabled={isCheckingTreatments}
              className="px-5 py-2.5 bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border-2 border-rose-300 hover:border-rose-600 rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-xs flex items-center gap-2 cursor-pointer active:scale-95 group disabled:opacity-60"
              title={lang === "ar" ? "حذف هذا المريض" : lang === "en" ? "Delete this patient" : "Supprimer ce patient"}
            >
              <Trash2 size={15} className="text-rose-600 group-hover:text-white transition-colors" />
              <span>
                {isCheckingTreatments
                  ? (lang === "ar" ? "جارٍ التحقق..." : lang === "en" ? "Checking..." : "Vérification...")
                  : (lang === "ar" ? "حذف المريض" : lang === "en" ? "Delete Patient" : "Supprimer le patient")}
              </span>
            </button>
          )}

          <div className="ml-auto flex items-center gap-2.5">
            {onCancel && (
              <button
                type="button"
                onClick={onCancel}
                className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold text-xs uppercase tracking-wider hover:bg-slate-100 transition-all cursor-pointer"
              >
                {lang === "ar" ? "إلغاء" : lang === "en" ? "Cancel" : "Annuler"}
              </button>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2.5 rounded-xl ${genderPalette.editModalSaveBtn} active:scale-95 text-white font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg transition-all cursor-pointer disabled:opacity-50`}
            >
              <Check size={16} />
              <span>
                {isSubmitting
                  ? (lang === "ar" ? "جارٍ الحفظ..." : lang === "en" ? "Saving..." : "Enregistrement...")
                  : (lang === "ar" ? "حفظ التعديلات" : lang === "en" ? "Save" : "Enregistrer")}
              </span>
            </button>
          </div>
        </div>
      </form>
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== "undefined" ? createPortal(modalContent, document.body) : null}

      {/* Avertissement si le patient a encore des soins/traitements enregistrés avant suppression */}
      <ConfirmDialog
        isOpen={showTreatmentsExistAlert}
        title="Attention : soins enregistrés"
        message={`Ce patient possède encore ${patientTreatmentsCount} soin(s) ou traitement(s) enregistré(s) dans son dossier. En confirmant, le patient ainsi que tous ses soins seront définitivement supprimés.`}
        type="warning"
        lang={lang as any}
        onConfirm={() => {
          setShowTreatmentsExistAlert(false);
          if (onDeletePatient) onDeletePatient();
        }}
        onCancel={() => setShowTreatmentsExistAlert(false)}
      />

      {/* Confirmation Modal avant suppression */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        title={lang === "ar" ? "تأكيد حذف المريض" : lang === "en" ? "Confirm Deletion" : "Confirmation de suppression"}
        message={
          lang === "ar"
            ? `هل أنت متأكد من رغبتك في حذف المريض "${patientName}" نهائياً من النظام؟ لا يمكن التراجع عن هذا الإجراء.`
            : lang === "en"
            ? `Are you sure you want to permanently delete patient "${patientName}" from the system? This action is irreversible.`
            : `Êtes-vous sûr de vouloir supprimer définitivement le patient "${patientName}" du système ? Cette action est irréversible.`
        }
        type="danger"
        lang={lang as any}
        onConfirm={() => {
          setShowDeleteConfirm(false);
          if (onDeletePatient) onDeletePatient();
        }}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  );
};
