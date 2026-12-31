import React, { useState, useRef, useEffect } from "react";
import {
  Printer,
  X,
  Plus,
  Trash2,
  Pill,
  Save,
  Edit2,
  Sparkles,
  Box,
  Package,
  Calendar,
  Clipboard,
  MousePointer2,
  Check,
  Search,
  ExternalLink,
  Eye,
  Maximize2,
  Minimize2,
  User,
  Layout,
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { printElement } from "../../lib/printUtils";
import { Patient, Medication, Prescription } from "../../types";

export interface PrescriptionPadProps {
  patient: Patient;
  onClose: () => void;
  onSave: (prescription: Prescription) => void;
  lang: "ar" | "fr";
  settings: any;
  initialPrescription?: Prescription | null;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
}

export const PrescriptionPad: React.FC<PrescriptionPadProps> = ({
  patient,
  onClose,
  onSave,
  lang,
  settings,
  initialPrescription,
  setSuccessToast,
}) => {
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [customPatientName, setCustomPatientName] = useState(patient?.full_name || "");
  const [customPatientAge, setCustomPatientAge] = useState(patient?.age ? String(patient.age) : "");

  useEffect(() => {
    setCustomPatientName(patient?.full_name || "");
    setCustomPatientAge(patient?.age ? String(patient.age) : "");
  }, [patient?.full_name, patient?.age]);

  const [medications, setMedications] = useState<Medication[]>(() => {
    if (initialPrescription && Array.isArray(initialPrescription.medications) && initialPrescription.medications.length > 0) {
      return initialPrescription.medications;
    }
    return [
      {
        category: "",
        name: "",
        dosage: "",
        duration: "",
        instructions: "",
      },
    ];
  });

  useEffect(() => {
    if (initialPrescription && Array.isArray(initialPrescription.medications) && initialPrescription.medications.length > 0) {
      setMedications(initialPrescription.medications);
    }
  }, [initialPrescription]);
  const [medicationBank, setMedicationBank] = useState<Medication[]>(() => {
    const saved = localStorage.getItem("prescription_med_bank");
    return saved ? JSON.parse(saved) : [];
  });
  const [bankSearch, setBankSearch] = useState("");

  useEffect(() => {
    localStorage.setItem(
      "prescription_med_bank",
      JSON.stringify(medicationBank),
    );
  }, [medicationBank]);

  const [activeTab, setActiveTab] = useState<{
    index: number;
    field: string;
  } | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isPrinting, setIsPrinting] = useState(false);
  const previewScrollRef = useRef<HTMLDivElement>(null);

  const [docHeaderImage, setDocHeaderImage] = useState(
    () => localStorage.getItem("docHeaderImage") || "",
  );
  const [docHeader] = useState(
    () =>
      localStorage.getItem("docHeader") ||
      settings.clinicName ||
      "Clinique Alyakeen",
  );
  const [docSubHeader] = useState(
    () => localStorage.getItem("docSubHeader") || "Chirurgie Dentaire",
  );
  const [docFooter] = useState(
    () => localStorage.getItem("docFooter") || settings.footerAr || "",
  );

  const handleHeaderImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setDocHeaderImage(base64);
        localStorage.setItem("docHeaderImage", base64);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemoveHeaderImage = () => {
    setDocHeaderImage("");
    localStorage.removeItem("docHeaderImage");
  };

  const SUGGESTIONS = {
    category: [
      "Antibiotique",
      "Antalgique",
      "Anti-inflammatoire",
      "Bain de bouche",
      "Corticoïde",
      "Antifongique",
      "Anesthésique",
    ],
    name: [
      "Amoxicilline",
      "Clamoxyl",
      "Augmentin",
      "Flagyl",
      "Rodogyl",
      "Birodogyl",
      "Paracétamol",
      "Doliprane",
      "Efferalgan",
      "Algidex",
      "Profenid",
      "Bi-Profenid",
      "Diclofénac",
      "Voltarène",
      "Spasfon",
      "Solupred",
      "Célestène",
      "Extencilline",
      "Eludril (Bain de bouche)",
      "Hextril",
      "Pansoral",
      "Givalex",
    ],
    dosage: [
      "com",
      "gel",
      "caps",
      "sachet",
      "ampoule",
      "sirop",
      "ovule",
      "suppo",
      "crème",
      "pommade",
    ],
    duration: [
      "5 jours",
      "7 jours",
      "10 jours",
      "3 jours",
      "15 jours",
      "Pendant 1 mois",
    ],
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (previewScrollRef.current) {
        previewScrollRef.current.scrollTop = 150;
      }
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const handleAddMed = () => {
    setMedications([
      ...medications,
      {
        category: "",
        name: "",
        dosage: "",
        duration: "",
        instructions: "",
      },
    ]);

    // Auto focus the name field of the new medicine
    setTimeout(() => {
      setActiveTab({ index: medications.length, field: "name" });
    }, 100);
  };

  const handleRemoveMed = (index: number) => {
    setMedications(medications.filter((_, i) => i !== index));
    if (activeTab?.index === index) setActiveTab(null);
  };

  const handleChange = (index: number, field: string, value: string) => {
    const updated = [...medications];
    (updated[index] as any)[field] = value;
    setMedications(updated);
  };

  const handleSelectSuggestion = (
    index: number,
    field: string,
    value: string,
  ) => {
    // If setting the name, check for duplicates in other rows
    if (field === "name" && value) {
      const isDuplicate = medications.some(
        (m, i) =>
          i !== index &&
          m.name.toLowerCase().trim() === value.toLowerCase().trim(),
      );
      if (isDuplicate) {
        if (setSuccessToast) {
          setSuccessToast({
            show: true,
            message: "Ce médicament est déjà dans l'ordonnance",
            type: "warning",
          });
        } else {
          alert("Ce médicament est déjà dans l'ordonnance");
        }
        return;
      }
    }

    const updated = [...medications];
    (updated[index] as any)[field] = value;
    setMedications(updated);

    // Auto-focus next field for smoother flow
    const fields = ["category", "name", "dosage", "duration", "instructions"];
    const nextFieldIndex = fields.indexOf(field) + 1;

    if (nextFieldIndex < fields.length) {
      setActiveTab({ index, field: fields[nextFieldIndex] });
      setSearchQuery("");
    } else {
      setActiveTab(null);
      setSearchQuery("");
    }
  };

  const t = {
    en: {
      title: "Ordonnance Médicale",
      patient: "Patient",
      date: "Date",
      category: "Catégorie",
      medName: "Nom du médicament",
      dosage: "Dosage",
      form: "Forme",
      boxCount: "Nombre de boites",
      dailyQty: "Quantité journalière",
      duration: "Durée",
      instructions: "Instructions",
      add: "Ajouter Médicament",
      save: "Sauvegarder & Imprimer",
      print: "Imprimer",
      close: "Fermer",
      clinic: settings.clinicNameFr || "Clinique Alyakeen Dentaire",
      address: settings.addressFr || "Adresse de la clinique",
      phone: settings.phone || "05XX XX XX XX",
      doctor: "Dr. Bencherki",
      age: "Âge",
    },
    fr: {
      title: "Ordonnance Médicale",
      patient: "Patient",
      date: "Date",
      category: "Catégorie",
      medName: "Nom du médicament",
      dosage: "Dosage",
      form: "Forme",
      boxCount: "Nombre de boites",
      dailyQty: "Quantité journalière",
      duration: "Durée",
      instructions: "Instructions",
      add: "Ajouter Médicament",
      save: "Sauvegarder & Imprimer",
      print: "Imprimer",
      close: "Fermer",
      clinic: settings.clinicNameFr || "Clinique Alyakeen Dentaire",
      address: settings.addressFr || "Adresse de la clinique",
      phone: settings.phone || "05XX XX XX XX",
      doctor: "Dr. Bencherki",
      age: "Âge",
    },
    ar: {
      title: "Ordonnance Médicale",
      patient: "Patient",
      date: "Date",
      category: "Catégorie",
      medName: "Nom du médicament",
      dosage: "Dosage",
      form: "Forme",
      boxCount: "Nombre de boites",
      dailyQty: "Quantité journalière",
      duration: "Durée",
      instructions: "Instructions",
      add: "Ajouter Médicament",
      save: "Sauvegarder & Imprimer",
      print: "Imprimer",
      close: "Fermer",
      clinic: settings.clinicNameFr || "Clinique Alyakeen Dentaire",
      address: settings.addressFr || "Adresse de la clinique",
      phone: settings.phone || "05XX XX XX XX",
      doctor: "Dr. Bencherki",
      age: "Âge",
    },
  }[lang] || {
    title: "Ordonnance Médicale",
    patient: "Patient",
    date: "Date",
    category: "Catégorie",
    medName: "Nom du médicament",
    dosage: "Dosage",
    form: "Forme",
    boxCount: "Nombre de boites",
    dailyQty: "Quantité journalière",
    duration: "Durée",
    instructions: "Instructions",
    add: "Ajouter Médicament",
    save: "Sauvegarder & Imprimer",
    print: "Imprimer",
    close: "Fermer",
    clinic: settings.clinicNameFr || "Clinique Alyakeen Dentaire",
    address: settings.addressFr || "Adresse de la clinique",
    phone: settings.phone || "05XX XX XX XX",
    doctor: "Dr. Bencherki",
    age: "Âge",
  };

  const renderEditor = () => (
    <div className="space-y-6">
      <div className="flex items-center justify-between px-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <Plus size={20} />
          </div>
          <div>
            <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest leading-none mb-1">
              {t.add}
            </h4>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              {medications.length} Médicaments
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6 pb-20">
        {/* Bénéficiaire du document */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-[2rem] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <User size={15} className="text-indigo-600" />
              Bénéficiaire de l'ordonnance
            </span>
            {(customPatientName !== patient.full_name || customPatientAge !== (patient.age ? String(patient.age) : "")) && (
              <button
                type="button"
                onClick={() => {
                  setCustomPatientName(patient.full_name);
                  setCustomPatientAge(patient.age ? String(patient.age) : "");
                }}
                className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
              >
                Rétablir patient original
              </button>
            )}
          </div>
          <p className="text-[10px] text-slate-400">
            Modifiez le nom et l'âge si l'ordonnance doit être rédigée au nom d'une autre personne (enfant, conjoint, etc.).
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">
                Nom & Prénom
              </label>
              <input
                type="text"
                value={customPatientName}
                onChange={(e) => setCustomPatientName(e.target.value)}
                placeholder="Nom du patient..."
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 transition-all shadow-xs"
              />
            </div>
            <div>
              <label className="text-[9px] font-bold text-slate-400 uppercase tracking-wide block mb-1">
                Âge (ans)
              </label>
              <input
                type="text"
                value={customPatientAge}
                onChange={(e) => setCustomPatientAge(e.target.value)}
                placeholder="Âge..."
                className="w-full bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500 transition-all shadow-xs"
              />
            </div>
          </div>
        </div>

        {/* En-tête de l'ordonnance (Image plein format — طرف لطرف) */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-[2rem] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 flex items-center gap-2">
              <Layout size={15} className="text-indigo-600" />
              En-tête de l'ordonnance (Image plein format — طرف لطرف)
            </span>
            {docHeaderImage && (
              <button
                type="button"
                onClick={handleRemoveHeaderImage}
                className="text-[10px] font-bold text-rose-600 hover:underline cursor-pointer"
              >
                Supprimer l'en-tête
              </button>
            )}
          </div>
          <p className="text-[10px] text-slate-400">
            L'image chargée s'étendra d'un bord à l'autre (طرف لطرف) sur l'ordonnance sans marge.
          </p>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="prescription-header-img-input"
            onChange={handleHeaderImageUpload}
          />
          {docHeaderImage ? (
            <div className="rounded-2xl overflow-hidden border border-slate-200 bg-white shadow-xs">
              <div className="w-full bg-slate-100 flex items-center justify-center overflow-hidden max-h-24">
                <img
                  src={docHeaderImage}
                  alt="En-tête"
                  className="w-full h-auto block"
                />
              </div>
              <div className="p-2.5 bg-white flex justify-between items-center border-t border-slate-100">
                <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1">
                  <Check size={12} /> Image active (pleine largeur طرف لطرف)
                </span>
                <button
                  type="button"
                  onClick={() => document.getElementById("prescription-header-img-input")?.click()}
                  className="text-[10px] font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  Remplacer l'image
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => document.getElementById("prescription-header-img-input")?.click()}
              className="w-full py-3.5 border-2 border-dashed border-slate-300 hover:border-indigo-500 rounded-2xl bg-white hover:bg-indigo-50/30 text-slate-500 hover:text-indigo-600 text-xs font-bold transition-all flex items-center justify-center gap-2 cursor-pointer group"
            >
              <Layout size={15} className="text-slate-400 group-hover:text-indigo-600" />
              <span>Charger une image d'en-tête (طرف لطرف)</span>
            </button>
          )}
        </div>

        {/* Medication Bank / Quick Selection */}
        {medicationBank.length > 0 && (
          <div className="bg-indigo-50/30 p-6 rounded-[2.5rem] border border-indigo-100/50 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Sparkles size={14} className="text-indigo-500 animate-pulse" />
                <h5 className="text-[10px] font-black text-indigo-500 uppercase tracking-widest leading-none">
                  Médicaments Favoris
                </h5>
              </div>
              <div className="relative w-48">
                <Search
                  size={12}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-300"
                />
                <input
                  type="text"
                  placeholder="Recherche..."
                  className="w-full pl-8 pr-3 py-1.5 bg-white/50 border border-indigo-100 rounded-full text-[10px] font-bold outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto no-scrollbar p-1">
              {medicationBank
                .filter(
                  (m) =>
                    m.name?.toLowerCase().includes(bankSearch.toLowerCase()) ||
                    m.category
                      ?.toLowerCase()
                      .includes(bankSearch.toLowerCase()),
                )
                .map((m, i) => (
                  <div key={i} className="relative group">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        // Check for duplicates
                        const isDuplicate = medications.some(
                          (med) =>
                            med.name.toLowerCase().trim() ===
                            m.name.toLowerCase().trim(),
                        );
                        if (isDuplicate) {
                          if (setSuccessToast) {
                            setSuccessToast({
                              show: true,
                              message: "Ce médicament est déjà dans l'ordonnance",
                              type: "warning",
                            });
                          } else {
                            alert("Ce médicament est déjà dans l'ordonnance");
                          }
                          return;
                        }

                        // If last item is empty, replace it, otherwise add new
                        const last = medications[medications.length - 1];
                        if (
                          medications.length === 1 &&
                          !last.name &&
                          !last.dosage &&
                          !last.category
                        ) {
                          setMedications([m]);
                        } else {
                          setMedications([...medications, m]);
                        }
                      }}
                      className="bg-white hover:bg-indigo-600 border border-indigo-100 hover:border-indigo-600 p-3 rounded-2xl flex flex-col items-start gap-1 group/btn transition-all shadow-sm hover:shadow-md"
                    >
                      <span className="text-[10px] font-black uppercase text-indigo-600 group-hover/btn:text-white transition-colors">
                        {m.name}
                      </span>
                      <span className="text-[8px] font-bold text-slate-400 group-hover/btn:text-indigo-100 transition-colors uppercase tracking-wider">
                        {m.dosage}
                      </span>
                    </motion.button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setMedicationBank(
                          medicationBank.filter((_, idx) => idx !== i),
                        );
                      }}
                      className="absolute -top-1 -right-1 w-5 h-5 bg-white shadow-md rounded-full flex items-center justify-center text-slate-300 hover:text-rose-500 transition-all z-10"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        )}

        {medications.map((med, index) => (
          <div
            key={index}
            className="bg-white rounded-[2rem] border border-slate-100 shadow-xl shadow-slate-200/40 overflow-hidden relative group"
          >
            {/* Header info for the card */}
            <div className="bg-slate-50/50 px-6 py-3 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    if (med.name) {
                      const isAlreadySaved = medicationBank.some(
                        (m) => m.name === med.name && m.dosage === med.dosage,
                      );
                      if (isAlreadySaved) {
                        alert("Déjà dans les favoris");
                      } else {
                        setMedicationBank([...medicationBank, { ...med }]);
                      }
                    }
                  }}
                  title="Ajouter aux favoris"
                  className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:bg-amber-50 hover:text-amber-500 transition-all active:scale-90"
                >
                  <Sparkles size={16} />
                </button>
                <span className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-black text-slate-500">
                  {index + 1}
                </span>
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                  {med.name || "---"}
                </span>
              </div>
              <button
                onClick={() => handleRemoveMed(index)}
                className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-300 hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-90"
              >
                <Trash2 size={16} />
              </button>
            </div>

            <div
              className={`flex flex-col md:flex-row min-h-[400px] bg-white`}
              dir="ltr"
            >
              {/* INPUT COLUMN */}
              <div
                className={`w-full md:w-[300px] p-4 bg-slate-50/80 space-y-3 shrink-0 transition-all border-r border-slate-200`}
              >
                {[
                  {
                    id: "category",
                    label: t.category,
                    placeholders: "...",
                    icon: Box,
                  },
                  {
                    id: "name",
                    label: t.medName,
                    placeholders: "...",
                    icon: Pill,
                  },
                  {
                    id: "dosage",
                    label: t.dosage,
                    placeholders: "...",
                    icon: Package,
                  },
                  {
                    id: "duration",
                    label: t.duration,
                    placeholders: "...",
                    icon: Calendar,
                  },
                  {
                    id: "instructions",
                    label: t.instructions,
                    placeholders: "...",
                    icon: Clipboard,
                  },
                ].map((field) => (
                  <div key={field.id} className="space-y-1">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] flex items-center gap-2 px-1">
                      <field.icon size={11} className="text-indigo-500" />
                      {field.label}
                    </label>
                    {field.id === "instructions" ? (
                      <div className="flex justify-center bg-white rounded-xl border-2 border-slate-100 p-1.5">
                        <textarea
                          placeholder={field.placeholders}
                          value={(med as any)[field.id] || ""}
                          onChange={(e) =>
                            handleChange(index, field.id as any, e.target.value)
                          }
                          onFocus={() => {
                            setActiveTab({ index, field: field.id });
                            setSearchQuery("");
                          }}
                          className={`w-full max-w-[360px] p-2 bg-slate-50 border-none rounded-lg font-bold text-xs outline-none transition-all min-h-[80px] custom-scrollbar focus:ring-4 focus:ring-indigo-500/10 ${
                            activeTab?.index === index &&
                            activeTab.field === field.id
                              ? "shadow-inner"
                              : ""
                          }`}
                          dir="ltr"
                        />
                      </div>
                    ) : (
                      <input
                        placeholder={field.placeholders}
                        value={(med as any)[field.id] || ""}
                        onChange={(e) =>
                          handleChange(index, field.id as any, e.target.value)
                        }
                        onFocus={() => {
                          setActiveTab({ index, field: field.id });
                          setSearchQuery("");
                        }}
                        className={`w-full p-2.5 bg-white border-2 rounded-xl font-bold text-xs outline-none transition-all ${
                          activeTab?.index === index &&
                          activeTab.field === field.id
                            ? "border-indigo-500 shadow-lg shadow-indigo-100 ring-4 ring-indigo-500/5"
                            : "border-white hover:border-slate-200"
                        }`}
                        dir="ltr"
                      />
                    )}
                  </div>
                ))}
              </div>

              {/* SUGGESTION AREA */}
              <div className="flex-1 p-8 bg-white overflow-y-auto">
                {activeTab?.index === index ? (
                  <div className="h-full">
                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 shadow-lg shadow-indigo-200 text-white flex items-center justify-center">
                          {(() => {
                            const Icon =
                              [
                                { id: "category", icon: Pill },
                                { id: "dosage", icon: Package },
                                { id: "duration", icon: Calendar },
                              ].find((f) => f.id === activeTab.field)?.icon ||
                              Edit2;
                            return <Icon size={24} />;
                          })()}
                        </div>
                        <div>
                          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] mb-1">
                            SÉLECTION
                          </h5>
                          <h5 className="text-sm font-black text-slate-800 uppercase tracking-[0.1em]">
                            {(() => {
                              const fieldLabels: Record<string, string> = {
                                category: t.category,
                                dosage: t.dosage,
                                form: t.form,
                                boxCount: t.boxCount,
                                dailyQty: t.dailyQty,
                                duration: t.duration,
                              };
                              return fieldLabels[activeTab.field];
                            })()}
                          </h5>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 bg-indigo-50 px-4 py-2 rounded-full border border-indigo-100">
                        <Sparkles
                          size={14}
                          className="text-indigo-500 animate-pulse"
                        />
                        <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">
                          Suggestions auto
                        </span>
                      </div>
                    </div>

                    <div className="relative mb-8 group">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Recherche..."
                        className="w-full h-14 bg-slate-50 border-2 border-slate-100 rounded-2xl pl-12 pr-12 text-sm font-bold text-slate-700 outline-none focus:border-indigo-500 focus:bg-white focus:ring-8 focus:ring-indigo-500/5 transition-all shadow-sm"
                      />
                      <div className="absolute top-1/2 -translate-y-1/2 text-slate-300 group-focus-within:text-indigo-500 transition-colors left-4">
                        <Edit2 size={20} />
                      </div>
                    </div>

                    <div className="mb-4 flex items-center gap-2">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                        Résultats
                      </span>
                      <div className="flex-1 h-[1px] bg-slate-50"></div>
                    </div>

                    <AnimatePresence mode="wait">
                      <motion.div
                        key={activeTab.field + searchQuery}
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.2 }}
                        className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 content-start"
                      >
                        {SUGGESTIONS[
                          activeTab.field as keyof typeof SUGGESTIONS
                        ]
                          ?.filter((s) =>
                            (s || "")
                              .toLowerCase()
                              .includes(searchQuery.toLowerCase()),
                          )
                          ?.map((s, sIdx) => (
                            <button
                              key={`${s}-${sIdx}`}
                              onClick={() =>
                                handleSelectSuggestion(
                                  index,
                                  activeTab.field!,
                                  s,
                                )
                              }
                              className={`group relative py-2 px-4 rounded-2xl border-2 transition-all text-left flex items-center justify-between gap-3 active:scale-95 ${
                                med[activeTab.field as keyof Medication] === s
                                  ? "bg-indigo-600 border-indigo-600 shadow-xl shadow-indigo-300"
                                  : "bg-white border-slate-50 hover:border-indigo-200 hover:bg-indigo-50/30 shadow-sm"
                              }`}
                            >
                              <span
                                className={`text-[11px] font-black uppercase tracking-wide leading-tight transition-colors truncate ${
                                  med[activeTab.field as keyof Medication] === s
                                    ? "text-white"
                                    : "text-slate-800"
                                }`}
                              >
                                {s}
                              </span>
                              <div
                                className={`flex items-center gap-1 shrink-0 transition-all ${
                                  med[activeTab.field as keyof Medication] === s
                                    ? "text-white/40"
                                    : "text-indigo-200 group-hover:text-indigo-500"
                                }`}
                              >
                                <MousePointer2 size={10} />
                              </div>
                            </button>
                          ))}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center space-y-6">
                    {med.name && med.dosage ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.8, y: 20 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        className="flex flex-col items-center text-center space-y-6"
                      >
                        <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-500 text-white flex items-center justify-center shadow-2xl shadow-emerald-200 relative">
                          <Check size={48} strokeWidth={3} />
                          <motion.div
                            animate={{
                              scale: [1, 1.2, 1],
                              opacity: [0.5, 0, 0.5],
                            }}
                            transition={{ duration: 2, repeat: Infinity }}
                            className="absolute inset-0 rounded-[2.5rem] border-4 border-emerald-500/30"
                          />
                        </div>
                        <div className="space-y-1">
                          <h6 className="text-sm font-black text-slate-800 uppercase tracking-widest">
                            MÉDICAMENT PRÊT
                          </h6>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                            Vous pouvez ajouter un autre ou enregistrer
                          </p>
                        </div>
                      </motion.div>
                    ) : (
                      <div className="flex flex-col items-center opacity-10 space-y-4">
                        <Pill size={80} />
                        <span className="text-xs font-black uppercase tracking-[0.3em]">
                          Sélectionnez un champ
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        ))}

        <button
          onClick={handleAddMed}
          className="w-full py-10 border-2 border-dashed border-slate-200 rounded-[2.5rem] bg-white text-slate-400 font-black uppercase text-xs tracking-[0.3em] hover:border-indigo-500 hover:text-indigo-500 hover:bg-indigo-50/50 transition-all flex flex-col items-center justify-center gap-4 group"
        >
          <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-300 group-hover:bg-indigo-100 group-hover:text-indigo-500 transition-all">
            <Plus size={24} />
          </div>
          {t.add}
        </button>
      </div>
    </div>
  );

  const renderPreview = () => (
    <div
      id="printable-prescription-pad"
      className="bg-white shadow-2xl flex flex-col font-sans text-slate-900 transition-all duration-300 origin-top relative w-[14.8cm] h-[21cm] min-h-[21cm] max-h-[21cm] pb-4 mx-auto print:p-0 print:shadow-none print:w-full print:max-w-full print:h-full overflow-hidden rounded-[1rem] print:rounded-none"
      dir="ltr"
    >
      {/* Clinic Header */}
      <div
        className={`${docHeaderImage ? "m-0 p-0 w-full" : "border-b-2 border-slate-100 pb-2 px-8 pt-8"} shrink-0`}
      >
        {docHeaderImage ? (
          <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
            <img
              src={docHeaderImage}
              alt="Header"
              className="w-full h-auto block doc-header-img"
              style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <div className="flex justify-between items-start">
            <div className="ps-4 mt-2">
              <h1 className="text-xl font-black uppercase tracking-tight leading-none text-[#BA2343] mb-1">
                {docHeader}
              </h1>
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest leading-none">
                {docSubHeader || "Cabinet Dentaire"}
              </p>
            </div>
            <div className="pe-4 mt-2 text-right">
              <p className="text-[10px] font-black font-mono text-black">
                {t.phone}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="px-10 flex-1 flex flex-col pt-4" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%", boxSizing: "border-box" }}>
        {/* Patient Info Section */}
        <div className="py-2 border-b border-slate-50 flex justify-between items-end shrink-0" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", width: "100%", boxSizing: "border-box" }}>
          <div className="space-y-1.5 flex-1 max-w-[70%]" style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, maxWidth: "70%", boxSizing: "border-box" }}>
            <div className="flex items-center gap-1.5 flex-wrap" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span className="text-[7px] font-black uppercase tracking-widest text-slate-400 leading-none">
                {t.patient} :
              </span>
              <input
                type="text"
                dir="auto"
                value={customPatientName}
                onChange={(e) => setCustomPatientName(e.target.value)}
                placeholder="Nom du patient"
                className="font-black text-slate-900 text-xs italic underline underline-offset-2 decoration-slate-200 leading-none bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 rounded px-1 py-0.5 outline-none transition-all w-52 sm:w-64"
                title="Modifier le nom sur l'ordonnance"
              />
            </div>
            <div className="flex items-center gap-1.5" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span className="text-[7px] font-black uppercase tracking-widest text-slate-400 leading-none">
                {t.age} :
              </span>
              <div className="flex items-center gap-1" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                <input
                  type="text"
                  value={customPatientAge}
                  onChange={(e) => setCustomPatientAge(e.target.value)}
                  placeholder="Âge"
                  className="font-bold text-slate-800 text-xs bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 rounded px-1 py-0.5 outline-none transition-all w-16"
                  title="Modifier l'âge sur l'ordonnance"
                />
                <span className="text-[10px] text-slate-600 font-bold">ans</span>
              </div>
            </div>
          </div>
          <div className="text-right space-y-1 shrink-0" style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
            <p className="text-[9px] font-bold text-slate-500 uppercase tracking-tight">
              Le : {new Date().toLocaleDateString("fr-FR")}
            </p>
          </div>
        </div>

        {/* Title */}
        <div className="text-center py-6 shrink-0">
          <h2 className="text-xs font-black uppercase tracking-[0.3em] border-y border-slate-900 py-1 px-8 inline-block">
            {t.title}
          </h2>
        </div>

        {/* Content: Medicines */}
        <div className="flex-1 space-y-4 py-2 min-h-0 overflow-visible">
          {medications.some((m) => m.name) ? (
            <div className="flex flex-col gap-y-4">
              {medications
                .filter((m) => m.name)
                .map((row, i) => (
                  <div
                    key={i}
                    className="border-b border-slate-50 pb-2 relative ps-6"
                  >
                    <div className="absolute start-0 top-1.5 w-1.5 h-1.5 bg-slate-900 rounded-full"></div>
                    <p className="font-bold text-slate-900 text-xs break-words">
                      Rp/ {row.name}
                    </p>
                    <div className="flex flex-col gap-1 text-[9px] text-slate-400 font-medium italic mt-1">
                      <div className="flex gap-4">
                        {row.dosage && <span>• {row.dosage}</span>}
                        {row.duration && <span>• {row.duration}</span>}
                      </div>
                      {row.instructions && (
                        <div className="bg-slate-50 p-2 rounded-lg border-s-2 border-slate-200 mt-1 max-w-[90%]">
                          <p className="leading-relaxed whitespace-pre-wrap break-words">
                            {row.instructions}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          ) : (
            <div className="space-y-4 opacity-5 py-10">
              <div className="h-4 bg-slate-400 rounded w-3/4"></div>
              <div className="h-4 bg-slate-400 rounded w-1/2"></div>
              <div className="h-4 bg-slate-400 rounded w-2/3"></div>
            </div>
          )}
        </div>



        {/* Footer Address */}
        <div className="mt-auto pt-4 border-t border-slate-100 flex justify-between items-end pb-4 shrink-0">
          <div className="text-[7px] font-bold text-slate-400 uppercase tracking-widest space-y-1 whitespace-pre-line leading-tight max-w-[70%]">
            {docFooter}
          </div>
          <div className="text-[5px] text-slate-200 font-medium">
            Cabinet Elyakine
          </div>
        </div>
      </div>
    </div>
  );

  const handlePrint = () => {
    if (isPrinting) return;
    setIsPrinting(true);

    printElement("printable-prescription-pad", {
      format: "A5",
      orientation: "portrait",
      title: "Ordonnance",
    });

    setTimeout(() => {
      setIsPrinting(false);
    }, 1000);
  };

  return (
    <div
      className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-[251] flex items-center justify-center p-0 md:p-4 print:p-0 print:bg-white print:backdrop-blur-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        dir="ltr"
        className="bg-white md:rounded-3xl w-full max-w-[1600px] h-full md:h-[96vh] overflow-hidden shadow-2xl flex flex-col relative print:shadow-none print:rounded-none print:max-w-none print:h-screen"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Floating Action Icons - Hidden on Print */}
        <div className="absolute top-4 end-4 flex flex-col gap-2 z-[300] no-print">
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center hover:bg-blue-700 transition-all shadow-lg active:scale-95 cursor-pointer"
            title="Aperçu Plein Écran (100% net)"
          >
            <Maximize2 size={18} />
          </button>
          <button
            onClick={handlePrint}
            disabled={isPrinting}
            className={`w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg active:scale-95 ${isPrinting ? "opacity-50" : ""}`}
            title={t.print}
          >
            {isPrinting ? (
              <Sparkles size={18} className="animate-spin" />
            ) : (
              <Printer size={18} />
            )}
          </button>
          <button
            onClick={() => {
              const cleanedMeds = medications.filter((m) => m.name.trim());
              const uniqueNames = new Set(
                cleanedMeds.map((m) => m.name.toLowerCase().trim()),
              );

              if (uniqueNames.size < cleanedMeds.length) {
                if (setSuccessToast) {
                  setSuccessToast({
                    show: true,
                    message: "Il y a des médicaments en double",
                    type: "error",
                  });
                } else {
                  alert("Il y a des médicaments en double");
                }
                return;
              }

              onSave({
                id: initialPrescription?.id || `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                patientId: patient.id,
                date: initialPrescription?.date || new Date().toISOString(),
                medications: medications
                  .filter((m) => m.name)
                  .map((m) => ({
                    category: m.category,
                    name: m.name,
                    dosage: m.dosage,
                    duration: m.duration,
                    instructions: m.instructions,
                  })),
              });
            }}
            className="w-10 h-10 bg-emerald-500 text-white rounded-xl flex items-center justify-center hover:bg-emerald-600 transition-all shadow-lg active:scale-95"
            title={t.save}
          >
            <Save size={18} />
          </button>

          {window.self !== window.top && (
            <button
              onClick={() => {
                const screenW = window.screen?.availWidth || 1280;
                const screenH = window.screen?.availHeight || 850;
                const winW = Math.min(1250, Math.round(screenW * 0.92));
                const winH = Math.min(950, Math.round(screenH * 0.95));
                const left = Math.max(0, Math.round((screenW - winW) / 2));
                const top = Math.max(0, Math.round((screenH - winH) / 2));
                const features = `popup=yes,width=${winW},height=${winH},left=${left},top=${top},location=no,toolbar=no,menubar=no,status=no`;
                window.open(window.location.href, "_blank", features);
              }}
              className="w-10 h-10 bg-blue-500 text-white rounded-xl flex items-center justify-center hover:bg-blue-600 transition-all shadow-lg active:scale-95"
              title="Ouvrir dans une nouvelle fenêtre (sans barre d'adresse)"
            >
              <ExternalLink size={18} />
            </button>
          )}

          <button
            onClick={onClose}
            className="w-10 h-10 bg-white text-slate-400 rounded-xl flex items-center justify-center hover:bg-rose-500 hover:text-white transition-all shadow-md active:scale-95 border border-slate-100 group"
            title={t.close}
          >
            <X
              size={24}
              className="group-hover:rotate-90 transition-transform duration-300"
            />
          </button>
        </div>

        {/* Modal Header - Hidden on Print */}
        <div className="p-2 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0 no-print pe-20">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-600 text-white rounded-lg flex items-center justify-center shadow-lg">
              <Pill size={16} />
            </div>
            <h3 className="font-black uppercase tracking-widest text-[10px] text-slate-800">
              {t.title}
            </h3>
            <button
              onClick={() => {
                const screenW = window.screen?.availWidth || 1280;
                const screenH = window.screen?.availHeight || 850;
                const winW = Math.min(1250, Math.round(screenW * 0.92));
                const winH = Math.min(950, Math.round(screenH * 0.95));
                const left = Math.max(0, Math.round((screenW - winW) / 2));
                const top = Math.max(0, Math.round((screenH - winH) / 2));
                const features = `popup=yes,width=${winW},height=${winH},left=${left},top=${top},location=no,toolbar=no,menubar=no,status=no`;
                window.open(window.location.href, "_blank", features);
              }}
              className="w-6 h-6 bg-white text-slate-400 rounded-lg flex items-center justify-center hover:text-indigo-600 transition-all active:scale-95 shadow-sm border border-slate-100"
              title="Ouvrir dans une nouvelle fenêtre"
            >
              <ExternalLink size={10} />
            </button>
          </div>
        </div>

        {/* Prescription Form / Content View (Full Width) */}
        <div className="flex-1 overflow-hidden flex flex-col no-print">
          <div className="flex-1 p-6 overflow-y-auto bg-white custom-scrollbar">
            {renderEditor()}
          </div>
        </div>

        {/* Hidden Preview for Printing */}
        <div className="hidden print:block print-only">{renderPreview()}</div>

        {/* Full-Screen Preview Lightbox */}
        <AnimatePresence>
          {isPreviewOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[400] bg-slate-950/85 backdrop-blur-md flex flex-col items-center overflow-y-auto p-4 sm:p-8"
              onClick={() => setIsPreviewOpen(false)}
            >
              <div 
                className="sticky top-0 z-50 mb-6 px-5 py-2.5 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200 flex items-center gap-4 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-xs font-black uppercase tracking-wider text-slate-800">
                    Aperçu Plein Écran (100% Réel)
                  </span>
                </div>
                <div className="h-4 w-px bg-slate-200"></div>
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-wider rounded-xl flex items-center gap-2 shadow-md transition-all active:scale-95 cursor-pointer"
                >
                  <Printer size={16} />
                  <span>Imprimer</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsPreviewOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 hover:text-slate-900 transition-all cursor-pointer"
                  title="Fermer le plein écran"
                >
                  <Minimize2 size={18} />
                </button>
              </div>

              <div 
                className="bg-white rounded-2xl shadow-2xl p-2 sm:p-6 my-auto"
                onClick={(e) => e.stopPropagation()}
              >
                {renderPreview()}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
};

export default PrescriptionPad;
