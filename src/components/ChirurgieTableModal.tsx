import React, { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Plus,
  Trash2,
  Calendar,
  AlertCircle,
  FileText,
  ChevronDown,
  Hash,
  Check,
  LayoutGrid,
  Stethoscope
} from "lucide-react";
import { Treatment, Patient } from "../types";
import { useCurrency } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import {
  resolvePerformingDoctor,
  getOtherDoctorDisplayName,
  shouldPromptPerformingDoctor,
} from "../logic";
import {
  findActSiblingTreatments,
  hasToothNumberChanged,
  resolveActSharedGroupId,
} from "../lib/actToothSync";
import PerformingDoctorSelector, {
  SelectedPerformingDoctor,
} from "./PerformingDoctorSelector";

interface ChirurgieTableModalProps {
  isOpen: boolean;
  onClose: () => void;
  patient: Patient;
  treatments: Treatment[];
  onAddTreatment: (treatment: Treatment) => Promise<void> | void;
  onUpdateTreatment?: (treatment: Treatment) => Promise<void> | void;
  onDeleteTreatment: (id: string) => Promise<void> | void;
  readOnly?: boolean;
  lang?: string;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
}

const COMMON_CHIRURGIE_ACTS = [
  "Extraction simple",
  "Extraction chirurgicale",
  "Alvéolectomie",
  "Exérèse de kyste",
  "Suture",
  "Frénectomie",
  "Gingivectomie",
  "Régularisation osseuse",
  "Traitement d'alvéolite"
];

export const ChirurgieTableModal: React.FC<ChirurgieTableModalProps> = ({
  isOpen,
  onClose,
  patient,
  treatments,
  onAddTreatment,
  onUpdateTreatment,
  onDeleteTreatment,
  readOnly = false,
  lang,
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const activeLang =
    lang ||
    (typeof document !== "undefined" && document.documentElement.dir === "rtl"
      ? "ar"
      : "fr");
  const currency = useCurrency(activeLang);
  const { currentDoctor, currentUser, loginRole, registeredDoctors, publicDoctors } = useAuth();
  const promptPerformingDoctor = shouldPromptPerformingDoctor({
    patientDoctor: patient?.doctor,
    currentDoctor,
    currentUser,
    loginRole,
    registeredDoctors,
    publicDoctors,
    lockedDoctorName,
    role,
  });
  // Form state
  const [toothNumber, setToothNumber] = useState("");
  const [acteRealise, setActeRealise] = useState("");
  const [price, setPrice] = useState<number | "">("");
  const [paid, setPaid] = useState<number | "">("");
  const [observation, setObservation] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [selectedPerformingDoctor, setSelectedPerformingDoctor] =
    useState<SelectedPerformingDoctor | null>(null);
  const [isAddFormOpen, setIsAddFormOpen] = useState(false);
  const [isOdontogramOpen, setIsOdontogramOpen] = useState(false);
  const [dentitionType, setDentitionType] = useState<"permanent" | "temporary">("permanent");

  const QUADRANT_1 = ["18", "17", "16", "15", "14", "13", "12", "11"];
  const QUADRANT_2 = ["21", "22", "23", "24", "25", "26", "27", "28"];
  const QUADRANT_4 = ["48", "47", "46", "45", "44", "43", "42", "41"];
  const QUADRANT_3 = ["31", "32", "33", "34", "35", "36", "37", "38"];
  const QUADRANT_5 = ["55", "54", "53", "52", "51"];
  const QUADRANT_6 = ["61", "62", "63", "64", "65"];
  const QUADRANT_8 = ["85", "84", "83", "82", "81"];
  const QUADRANT_7 = ["71", "72", "73", "74", "75"];

  const selectedTeethList = toothNumber
    ? toothNumber.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)
    : [];

  const toggleTooth = (tooth: string) => {
    let current = toothNumber.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    if (current.includes(tooth)) {
      current = current.filter((t) => t !== tooth);
    } else {
      current.push(tooth);
    }
    current.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    setToothNumber(current.join(", "));
  };

  const selectWisdomTeeth = () => {
    const wisdom = ["18", "28", "38", "48"];
    let current = toothNumber.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean);
    const allPresent = wisdom.every((w) => current.includes(w));
    let updated = allPresent
      ? current.filter((t) => !wisdom.includes(t))
      : Array.from(new Set([...current, ...wisdom]));
    updated.sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    setToothNumber(updated.join(", "));
  };

  // Editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState<number>(0);
  const [editPaid, setEditPaid] = useState<number>(0);
  const [editObservation, setEditObservation] = useState("");
  const [editActe, setEditActe] = useState("");
  const [editTooth, setEditTooth] = useState("");
  const [editDate, setEditDate] = useState("");

  // Ensure form is collapsed whenever the modal is opened
  useEffect(() => {
    if (isOpen) {
      setIsAddFormOpen(false);
      setEditingId(null);
      setErrorMessage("");
      setSelectedPerformingDoctor(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter surgical treatments
  const chirurgieTreatments = treatments.filter((t) => {
    if (t.isVersement) return false;
    const typeLower = (t.type || "").toLowerCase();
    const actLower = (t.acte_realise || "").toLowerCase();

    // Ignore empty uninitialized placeholder treatments that have no acte and 0 price and 0 paid
    const isBlankPlaceholder =
      (!t.acte_realise || t.acte_realise.trim() === "" || t.acte_realise.toLowerCase() === "chirurgie") &&
      (Number(t.price) || 0) === 0 &&
      (Number(t.paid) || 0) === 0 &&
      (!t.toothNumber || t.toothNumber.length === 0);

    if (isBlankPlaceholder) return false;

    return (
      t.type === "Chirurgie" ||
      typeLower.includes("chirurgie") ||
      typeLower.includes("extraction") ||
      actLower.includes("extraction") ||
      typeLower.includes("جراحة") ||
      typeLower.includes("قلع")
    );
  }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (readOnly || isSubmitting) return;

    if (promptPerformingDoctor && !selectedPerformingDoctor) {
      setErrorMessage("Veuillez sélectionner le médecin ayant réalisé cet acte.");
      return;
    }

    if (!acteRealise.trim()) {
      setErrorMessage("Veuillez indiquer ou choisir l'acte réalisé.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const cleanTeeth = toothNumber
        ? toothNumber
            .split(/[\s,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const numPrice = Number(price) || 0;
      const numPaid = Number(paid) || 0;

      const performingDoc =
        promptPerformingDoctor && selectedPerformingDoctor
          ? selectedPerformingDoctor
          : resolvePerformingDoctor(
              currentDoctor,
              currentUser,
              loginRole,
              registeredDoctors
            );

      const newTreatment: Treatment = {
        id: newId,
        patientId: String(patient.id),
        toothNumber: cleanTeeth,
        type: "Chirurgie",
        price: numPrice,
        paid: numPaid,
        date: date ? new Date(date).toISOString() : new Date().toISOString(),
        acte_realise: acteRealise.trim(),
        observation: observation.trim(),
        motif: "",
        isFinished: false,
        groupId: Date.now().toString(36) + Math.random().toString(36).substring(2),
        globalEstimatedPrice: numPrice,
        doctor: performingDoc?.doctor,
        doctorId: performingDoc?.doctorId,
      };

      await onAddTreatment(newTreatment);

      // Reset form and collapse it
      setToothNumber("");
      setActeRealise("");
      setPrice("");
      setPaid("");
      setObservation("");
      setDate(new Date().toISOString().split("T")[0]);
      setSelectedPerformingDoctor(null);
      setIsAddFormOpen(false);
    } catch (err) {
      console.error("Erreur lors de l'ajout de l'acte chirurgical:", err);
      setErrorMessage("Une erreur s'est produite lors de l'enregistrement.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartEdit = (t: Treatment) => {
    setEditingId(t.id);
    setEditActe(t.acte_realise || t.type || "");
    setEditTooth((t.toothNumber || []).join(", "));
    setEditPrice(Number(t.price) || 0);
    setEditPaid(Number(t.paid) || 0);
    setEditObservation(t.observation || "");
    setEditDate(t.date ? t.date.split("T")[0] : "");
  };

  const handleSaveEdit = async (t: Treatment) => {
    if (!onUpdateTreatment) return;
    const cleanTeeth = editTooth
      ? editTooth
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const updated: Treatment = {
      ...t,
      acte_realise: editActe.trim(),
      toothNumber: cleanTeeth,
      price: Number(editPrice) || 0,
      paid: Number(editPaid) || 0,
      isFree: (Number(editPrice) || 0) === 0 ? Boolean(t.isFree) : false,
      observation: editObservation.trim(),
      date: editDate ? new Date(editDate).toISOString() : t.date,
      globalEstimatedPrice: Number(editPrice) || 0,
    };

    const toothChanged =
      cleanTeeth.length > 0 && hasToothNumberChanged(t.toothNumber, cleanTeeth);
    if (toothChanged) {
      const siblings = findActSiblingTreatments({
        sourceTreatment: t,
        allTreatments: treatments,
        patientId: patient?.id,
      });
      if (siblings.length > 0) {
        const fallbackGroupId =
          t.groupId || Date.now().toString(36) + Math.random().toString(36).substring(2);
        const sharedGroupId = resolveActSharedGroupId(t, siblings, fallbackGroupId);
        const nowIso = new Date().toISOString();
        updated.groupId = sharedGroupId;
        for (const sib of siblings) {
          await onUpdateTreatment({
            ...sib,
            groupId: sharedGroupId,
            toothNumber: cleanTeeth,
            ...((sib as any).tooth_number !== undefined
              ? { tooth_number: cleanTeeth }
              : {}),
            updatedAt: nowIso,
          });
        }
      }
    }

    await onUpdateTreatment(updated);
    setEditingId(null);
  };

  return (
    <div className="fixed inset-0 z-[6000] flex items-center justify-center p-3 sm:p-6">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-md cursor-pointer"
      />

      {/* Modal Container */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: "spring", damping: 26, stiffness: 350 }}
        className="relative z-10 w-full max-w-5xl bg-white rounded-3xl shadow-2xl border-2 border-slate-100 flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Header Bar */}
        <div className="px-6 py-4 bg-gradient-to-r from-rose-700 via-rose-600 to-rose-700 text-white flex items-center justify-between shadow-sm shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center text-white shadow-inner">
              <FileText size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black tracking-wide uppercase">
                  Tableau Chirurgie
                </h3>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider">
                  {chirurgieTreatments.length} acte{chirurgieTreatments.length > 1 ? "s" : ""}
                </span>
              </div>
              <p className="text-xs font-medium text-rose-100">
                Patient : <span className="font-bold">{patient.full_name || patient.name}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-all cursor-pointer active:scale-90"
            title="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6 flex-1">
          {/* Form to Add New Act (Accordion - closed until clicked) */}
          {!readOnly && (
            <div className="bg-rose-50/60 border border-rose-200/80 rounded-2xl overflow-hidden shadow-xs transition-all">
              <button
                type="button"
                onClick={() => setIsAddFormOpen(!isAddFormOpen)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-rose-100/60 transition-all text-left cursor-pointer group select-none"
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all ${
                      isAddFormOpen
                        ? "bg-rose-600 text-white rotate-45 shadow-sm"
                        : "bg-rose-100 text-rose-700 group-hover:bg-rose-600 group-hover:text-white"
                    }`}
                  >
                    <Plus size={16} className="font-bold transition-transform" />
                  </div>
                  <span className="text-xs font-black uppercase text-rose-950 tracking-wider">
                    Ajouter un acte chirurgical
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold text-rose-600 uppercase">
                    {isAddFormOpen ? "Fermer" : "Ouvrir"}
                  </span>
                  <ChevronDown
                    size={16}
                    className={`text-rose-600 transition-transform duration-200 ${
                      isAddFormOpen ? "rotate-180" : ""
                    }`}
                  />
                </div>
              </button>

              <AnimatePresence>
                {isAddFormOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <form onSubmit={handleAdd} className="p-4 sm:p-5 pt-2 border-t border-rose-100 space-y-4">
                      {errorMessage && (
                        <div className="text-xs font-bold text-rose-600 flex items-center gap-1 bg-white p-2 rounded-lg border border-rose-200">
                          <AlertCircle size={13} />
                          {errorMessage}
                        </div>
                      )}

                      {/* Quick suggestion pills */}
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-1">
                          Suggestions :
                        </span>
                        {COMMON_CHIRURGIE_ACTS.slice(0, 6).map((sugg, idx) => (
                          <button
                            key={`${sugg}-${idx}`}
                            type="button"
                            onClick={() => setActeRealise(sugg)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all border ${
                              acteRealise === sugg
                                ? "bg-rose-600 text-white border-rose-600 shadow-xs"
                                : "bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:bg-rose-50"
                            }`}
                          >
                            {sugg}
                          </button>
                        ))}
                      </div>

                      {/* Input Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-12 gap-3 items-end">
                        {/* 1. N° Dent */}
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 tracking-wider">
                            N° Dent
                          </label>
                          <div className="relative">
                            <input
                              type="text"
                              placeholder="Ex: 15, 26..."
                              value={toothNumber}
                              onClick={() => setIsOdontogramOpen(true)}
                              onChange={(e) => setToothNumber(e.target.value)}
                              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none pr-8 cursor-pointer"
                            />
                            <button
                              type="button"
                              tabIndex={-1}
                              onClick={() => setIsOdontogramOpen(true)}
                              className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 transition-all cursor-pointer"
                              title="Sélectionner les dents"
                            >
                              <LayoutGrid size={13} />
                            </button>
                          </div>
                        </div>

                        {/* 2. Acte Réalisé */}
                        <div className="md:col-span-3">
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 tracking-wider">
                            Acte Réalisé *
                          </label>
                          <input
                            type="text"
                            value={acteRealise}
                            onChange={(e) => setActeRealise(e.target.value)}
                            required
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                          />
                        </div>

                        {/* 3. Prix à payer */}
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 tracking-wider">
                            Prix à payer ({currency})
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={price === 0 ? "0" : price}
                            onFocus={(e) => {
                              if (price === 0) {
                                setPrice("");
                              } else {
                                e.target.select();
                              }
                            }}
                            onBlur={() => {
                              if (price === "") {
                                setPrice(0);
                              }
                            }}
                            onChange={(e) => {
                              const cleanDigits = e.target.value.replace(/\D/g, "");
                              if (!cleanDigits) {
                                setPrice("");
                              } else {
                                setPrice(parseInt(cleanDigits, 10));
                              }
                            }}
                            placeholder="0"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                          />
                        </div>

                        {/* 4. Prix payé */}
                        <div className="md:col-span-2">
                          <div className="flex items-center justify-between mb-1">
                            <label className="block text-[11px] font-bold uppercase text-slate-600 tracking-wider">
                              Prix payé ({currency})
                            </label>
                            <button
                              type="button"
                              onClick={() => setPaid(price === "" ? 0 : price)}
                              className="text-[9px] font-black uppercase text-emerald-700 hover:text-white hover:bg-emerald-600 bg-emerald-50 border border-emerald-300 px-1.5 py-0.2 rounded transition-all cursor-pointer flex items-center gap-0.5 active:scale-95 shadow-xs"
                              title="Régler la totalité"
                            >
                              <Check size={10} className="stroke-[3]" />
                              Régler
                            </button>
                          </div>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={paid === 0 ? "0" : paid}
                            onFocus={(e) => {
                              if (paid === 0) {
                                setPaid("");
                              } else {
                                e.target.select();
                              }
                            }}
                            onBlur={() => {
                              if (paid === "") {
                                setPaid(0);
                              }
                            }}
                            onChange={(e) => {
                              const cleanDigits = e.target.value.replace(/\D/g, "");
                              if (!cleanDigits) {
                                setPaid("");
                              } else {
                                setPaid(parseInt(cleanDigits, 10));
                              }
                            }}
                            placeholder="0"
                            className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                          />
                        </div>

                        {/* 5. Date */}
                        <div className="md:col-span-2">
                          <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 tracking-wider">
                            Date
                          </label>
                          <input
                            type="date"
                            value={date}
                            onChange={(e) => setDate(e.target.value)}
                            className="w-full px-2.5 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                          />
                        </div>

                        {/* 6. Submit Button */}
                        <div className="md:col-span-1">
                          <button
                            type="submit"
                            disabled={isSubmitting}
                            className="w-full py-2 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center transition-all shadow-sm shadow-rose-200 cursor-pointer h-[38px]"
                            title="Ajouter l'acte au tableau"
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>

                      {/* Observation Field */}
                      <div>
                        <label className="block text-[11px] font-bold uppercase text-slate-600 mb-1 tracking-wider">
                          Observation
                        </label>
                        <input
                          type="text"
                          value={observation}
                          onChange={(e) => setObservation(e.target.value)}
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:border-rose-500 focus:ring-1 focus:ring-rose-500 outline-none"
                        />
                      </div>

                      {promptPerformingDoctor && (
                        <PerformingDoctorSelector
                          patientDoctor={patient?.doctor}
                          patientDoctorId={patient?.doctorId}
                          value={selectedPerformingDoctor}
                          onChange={(doc) => {
                            setSelectedPerformingDoctor(doc);
                            if (errorMessage === "Veuillez sélectionner le médecin ayant réalisé cet acte.") {
                              setErrorMessage("");
                            }
                          }}
                          lockedDoctorName={lockedDoctorName}
                          role={role}
                          compact
                        />
                      )}
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          {/* Chirurgie Table */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden bg-white shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100/90 text-slate-700 text-[11px] font-black uppercase tracking-wider border-b border-slate-200 divide-x divide-slate-200">
                    <th className="py-3 px-3 text-center w-20 whitespace-nowrap">N° Dent</th>
                    <th className="py-3 px-4 whitespace-nowrap">Acte Réalisé</th>
                    <th className="py-3 px-4 text-left">Observation</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap min-w-[120px]">Prix à payer</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap min-w-[130px]">Prix payé</th>
                    <th className="py-3 px-3 text-center whitespace-nowrap min-w-[110px]">Date</th>
                    {!readOnly && <th className="py-3 px-3 text-center w-24 whitespace-nowrap">Actions</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs font-bold text-slate-800">
                  {chirurgieTreatments.length === 0 ? (
                    <tr>
                      <td colSpan={readOnly ? 6 : 7} className="py-12 text-center text-slate-400">
                        <div className="flex flex-col items-center justify-center gap-2">
                          <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-400 flex items-center justify-center">
                            <FileText size={22} />
                          </div>
                          <p className="text-xs font-black uppercase text-slate-500">
                            Aucun acte chirurgical enregistré
                          </p>
                          <p className="text-[11px] font-medium text-slate-400">
                            Cliquez sur &quot;Ajouter un acte chirurgical&quot; ci-dessus pour ouvrir le formulaire.
                          </p>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    chirurgieTreatments.map((t, idx) => {
                      const isEditing = editingId === t.id;
                      const tTeeth = (t.toothNumber || []).join(", ") || "---";
                      const tPrice = Number(t.price) || 0;
                      const tPaid = Number(t.paid) || 0;
                      const tReste = Math.max(0, tPrice - tPaid);

                      if (isEditing) {
                        return (
                          <tr key={`chirurgie-edit-${t.id || 't'}-${idx}`} className="bg-amber-50/70 border-b border-amber-200 divide-x divide-amber-200">
                            <td className="py-2.5 px-3">
                              <div className="relative">
                                <input
                                  type="text"
                                  placeholder="Dent"
                                  value={editTooth}
                                  onChange={(e) => setEditTooth(e.target.value)}
                                  className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                                />
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <input
                                type="text"
                                value={editActe}
                                onChange={(e) => setEditActe(e.target.value)}
                                className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                              />
                            </td>
                            <td className="py-2.5 px-4">
                              <input
                                type="text"
                                value={editObservation}
                                onChange={(e) => setEditObservation(e.target.value)}
                                placeholder="Observation..."
                                className="w-full px-2 py-1 bg-white border border-slate-300 rounded text-xs font-medium"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                min="0"
                                value={editPrice}
                                onChange={(e) => setEditPrice(Number(e.target.value))}
                                className="w-24 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold text-right ml-auto block"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="number"
                                min="0"
                                value={editPaid}
                                onChange={(e) => setEditPaid(Number(e.target.value))}
                                className="w-24 px-2 py-1 bg-white border border-slate-300 rounded text-xs font-bold text-right ml-auto block"
                              />
                            </td>
                            <td className="py-2.5 px-3">
                              <input
                                type="date"
                                value={editDate}
                                onChange={(e) => setEditDate(e.target.value)}
                                className="w-28 px-1 py-1 bg-white border border-slate-300 rounded text-xs font-bold"
                              />
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleSaveEdit(t)}
                                  className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[11px] font-bold transition-all shadow-xs"
                                >
                                  OK
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingId(null)}
                                  className="px-2 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded text-[11px] font-bold transition-all"
                                >
                                  Annuler
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      }

                      return (
                        <tr key={`chirurgie-view-${t.id || 't'}-${idx}`} className="hover:bg-slate-50/80 transition-colors divide-x divide-slate-200">
                          {/* N° Dent */}
                          <td className="py-3 px-3 text-center">
                            <span className="px-2.5 py-1 bg-rose-50 text-rose-700 rounded-lg text-xs font-black border border-rose-200/60 inline-block min-w-[32px]">
                              {tTeeth}
                            </span>
                          </td>

                          {/* Acte Réalisé */}
                          <td className="py-3 px-4">
                            <div className="flex flex-col gap-1">
                              <span
                                style={{ color: "#2056dc", fontFamily: "Commissioner, sans-serif" }}
                                className="font-bold text-xs uppercase tracking-tight"
                              >
                                {t.acte_realise || t.type || "Chirurgie"}
                              </span>
                              {(() => {
                                const otherDoc = getOtherDoctorDisplayName(
                                  t.doctor,
                                  t.doctorId,
                                  currentDoctor,
                                  currentUser,
                                  loginRole,
                                  registeredDoctors,
                                  patient?.doctor,
                                  patient?.doctorId
                                );
                                return otherDoc ? (
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md w-fit">
                                    <Stethoscope size={11} className="shrink-0" />
                                    <span>Réalisé par {otherDoc}</span>
                                  </span>
                                ) : null;
                              })()}
                            </div>
                          </td>

                          {/* Observation */}
                          <td className="py-3 px-4 text-left">
                            {t.observation ? (
                              <span className="text-xs font-medium text-slate-700 break-words" title={t.observation}>
                                {t.observation}
                              </span>
                            ) : (
                              <span className="text-slate-300 font-bold">-</span>
                            )}
                          </td>

                          {/* Prix à payer */}
                          <td className="py-3 px-3 text-right whitespace-nowrap min-w-[120px]">
                            <span className={`font-black text-xs whitespace-nowrap inline-block ${Boolean(t.isFree) && tPrice === 0 ? "text-emerald-700" : "text-slate-800"}`}>
                              {Boolean(t.isFree) && tPrice === 0 ? "Gratuit" : `${tPrice.toLocaleString()} ${currency}`}
                            </span>
                          </td>

                          {/* Prix payé */}
                          <td className="py-3 px-3 text-right whitespace-nowrap min-w-[130px]">
                            <span className={`font-black text-xs whitespace-nowrap inline-block ${tPaid > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                              {tPaid.toLocaleString()} {currency}
                            </span>
                            {tReste > 0 && (
                              <span className="block text-[9px] font-bold text-amber-600 whitespace-nowrap mt-0.5">
                                Reste: {tReste.toLocaleString()} {currency}
                              </span>
                            )}
                          </td>

                          {/* Date */}
                          <td className="py-3 px-3 text-center text-slate-500 font-bold whitespace-nowrap text-xs min-w-[110px]">
                            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                              <Calendar size={12} className="text-slate-400 shrink-0" />
                              <span>{t.date ? new Date(t.date).toLocaleDateString("fr-FR") : "---"}</span>
                            </span>
                          </td>

                          {/* Actions */}
                          {!readOnly && (
                            <td className="py-3 px-3 text-center">
                              <div className="flex items-center justify-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => handleStartEdit(t)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-all cursor-pointer"
                                  title="Modifier"
                                >
                                  <FileText size={14} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteTreatment(t.id)}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer"
                                  title="Supprimer cet acte"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs font-bold text-slate-500">
            {patient.full_name || patient.name} • Actes de Chirurgie
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 bg-slate-800 hover:bg-slate-900 active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            Fermer
          </button>
        </div>
      </motion.div>

      {/* Modal Pop-up dédié de l'Odontogramme (FDI) */}
      <AnimatePresence>
        {isOdontogramOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-3 sm:p-4 bg-slate-950/70 backdrop-blur-xs">
            <div 
              className="fixed inset-0" 
              onClick={() => setIsOdontogramOpen(false)} 
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              transition={{ duration: 0.18 }}
              className="relative z-10 w-full max-w-2xl bg-white border-2 border-rose-500/50 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
            >
              {/* Header du popup */}
              <div className="flex items-center justify-between px-5 py-4 bg-gradient-to-r from-rose-600 to-rose-700 text-white shadow-sm shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center text-white backdrop-blur-xs shadow-xs">
                    <LayoutGrid size={18} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-black tracking-wide uppercase">
                      Odontogramme Dentaire (FDI)
                    </h3>
                    <p className="text-[11px] text-rose-100 font-medium">
                      Cliquez sur les numéros pour sélectionner les dents concernées
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Sélecteur Adultes / Enfants */}
                  <div className="flex items-center p-1 bg-rose-800/60 rounded-xl text-[11px] font-bold border border-rose-400/30">
                    <button
                      type="button"
                      onClick={() => setDentitionType("permanent")}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        dentitionType === "permanent"
                          ? "bg-white text-rose-900 shadow-xs font-black"
                          : "text-rose-100 hover:text-white"
                      }`}
                    >
                      Adultes (11-48)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDentitionType("temporary")}
                      className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                        dentitionType === "temporary"
                          ? "bg-white text-rose-900 shadow-xs font-black"
                          : "text-rose-100 hover:text-white"
                      }`}
                    >
                      Lactéales (51-85)
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsOdontogramOpen(false)}
                    className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                    title="Fermer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              {/* Corps du popup */}
              <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 bg-slate-50/70">
                {/* Raccourcis rapides */}
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white p-3 rounded-2xl border border-slate-200/90 shadow-2xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    {dentitionType === "permanent" && (
                      <button
                        type="button"
                        onClick={selectWisdomTeeth}
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 active:scale-95 ${
                          ["18", "28", "38", "48"].every((t) =>
                            selectedTeethList.includes(t)
                          )
                            ? "bg-rose-600 border-rose-700 text-white shadow-xs font-black"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:border-rose-400 hover:bg-rose-50/60"
                        }`}
                      >
                        <span>Dents de sagesse (18, 28, 38, 48)</span>
                      </button>
                    )}
                    {selectedTeethList.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setToothNumber("")}
                        className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-all cursor-pointer active:scale-95"
                      >
                        Effacer tout ({selectedTeethList.length})
                      </button>
                    )}
                  </div>

                  {selectedTeethList.length > 0 ? (
                    <div className="text-xs font-bold text-rose-900 bg-rose-100/90 px-3 py-1.5 rounded-xl border border-rose-300 shadow-2xs">
                      Dent(s) sélectionnée(s) :{" "}
                      <span className="font-mono font-black text-rose-950 text-sm">
                        {selectedTeethList.join(", ")}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400 font-medium italic">
                      Aucune dent sélectionnée
                    </span>
                  )}
                </div>

                {/* Grille anatomique */}
                <div className="flex flex-col gap-3 overflow-x-auto py-1">
                  {/* Maxillaire (Haut) */}
                  <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400 px-2 pb-1 border-b border-slate-100">
                      <span>Quadrant Droit</span>
                      <span className="text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-lg font-black border border-rose-200">
                        Maxillaire (Haut)
                      </span>
                      <span>Quadrant Gauche</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 pt-1">
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {(dentitionType === "permanent" ? QUADRANT_1 : QUADRANT_5).map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          return (
                            <button
                              key={`upper-r-${tooth}`}
                              type="button"
                              onClick={() => toggleTooth(tooth)}
                              className={`w-8 h-9 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                isSelected
                                  ? "bg-rose-600 border-rose-700 text-white shadow-md ring-2 ring-rose-300 font-extrabold scale-105"
                                  : "bg-slate-50 hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-400"
                              }`}
                            >
                              {tooth}
                            </button>
                          );
                        })}
                      </div>
                      <div className="h-9 w-0.5 bg-slate-300 rounded-full mx-1.5" />
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {(dentitionType === "permanent" ? QUADRANT_2 : QUADRANT_6).map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          return (
                            <button
                              key={`upper-l-${tooth}`}
                              type="button"
                              onClick={() => toggleTooth(tooth)}
                              className={`w-8 h-9 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                isSelected
                                  ? "bg-rose-600 border-rose-700 text-white shadow-md ring-2 ring-rose-300 font-extrabold scale-105"
                                  : "bg-slate-50 hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-400"
                              }`}
                            >
                              {tooth}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  {/* Mandibulaire (Bas) */}
                  <div className="flex flex-col gap-1.5 bg-white p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400 px-2 pb-1 border-b border-slate-100">
                      <span>Quadrant Droit</span>
                      <span className="text-indigo-700 bg-indigo-50 px-2.5 py-0.5 rounded-lg font-black border border-indigo-200">
                        Mandibulaire (Bas)
                      </span>
                      <span>Quadrant Gauche</span>
                    </div>
                    <div className="flex items-center justify-center gap-1.5 pt-1">
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {(dentitionType === "permanent" ? QUADRANT_4 : QUADRANT_8).map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          return (
                            <button
                              key={`lower-r-${tooth}`}
                              type="button"
                              onClick={() => toggleTooth(tooth)}
                              className={`w-8 h-9 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                isSelected
                                  ? "bg-rose-600 border-rose-700 text-white shadow-md ring-2 ring-rose-300 font-extrabold scale-105"
                                  : "bg-slate-50 hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-400"
                              }`}
                            >
                              {tooth}
                            </button>
                          );
                        })}
                      </div>
                      <div className="h-9 w-0.5 bg-slate-300 rounded-full mx-1.5" />
                      <div className="flex items-center gap-1 sm:gap-1.5">
                        {(dentitionType === "permanent" ? QUADRANT_3 : QUADRANT_7).map((tooth) => {
                          const isSelected = selectedTeethList.includes(tooth);
                          return (
                            <button
                              key={`lower-l-${tooth}`}
                              type="button"
                              onClick={() => toggleTooth(tooth)}
                              className={`w-8 h-9 sm:w-10 sm:h-11 rounded-xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                isSelected
                                  ? "bg-rose-600 border-rose-700 text-white shadow-md ring-2 ring-rose-300 font-extrabold scale-105"
                                  : "bg-slate-50 hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-400"
                              }`}
                            >
                              {tooth}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer du popup */}
              <div className="px-5 py-3.5 bg-slate-100 border-t border-slate-200 flex items-center justify-between shrink-0">
                <span className="text-xs font-bold text-slate-600">
                  {selectedTeethList.length} dent(s) sélectionnée(s)
                </span>
                <button
                  type="button"
                  onClick={() => setIsOdontogramOpen(false)}
                  className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-md shadow-rose-600/30 cursor-pointer"
                >
                  <Check size={16} />
                  <span>Valider la sélection</span>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ChirurgieTableModal;

