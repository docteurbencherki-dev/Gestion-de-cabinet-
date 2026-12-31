import React, { createContext, useContext, useState, useEffect } from "react";


export const PRESCRIPTION_SUGGESTIONS = {
  forms: [
    { label: 'Comp', icon: '💊', unitType: 'mass' },
    { label: 'Tab', icon: '◻️', unitType: 'mass' },
    { label: 'Syrup', icon: '🧪', unitType: 'volume' },
    { label: 'Injection', icon: '💉', unitType: 'volume' },
    { label: 'Cream', icon: '🧴', unitType: 'mass' },
    { label: 'Drops', icon: '💧', unitType: 'volume' },
    { label: 'Spray', icon: '💨', unitType: 'volume' },
    { label: 'Sachet', icon: '✉️', unitType: 'mass' }
  ],
  dosages: [
    { label: '500mg', type: 'mass' },
    { label: '600mg', type: 'mass' },
    { label: '1000mg', type: 'mass' },
    { label: '1g', type: 'mass' },
    { label: '2g', type: 'mass' },
    { label: '5ml', type: 'volume' },
    { label: '10ml', type: 'volume' },
    { label: '15ml', type: 'volume' },
    { label: '1 dose', type: 'generic' },
    { label: '2 puff', type: 'generic' }
  ],
  instructions: [
    { label: '1x/j', icon: '☀️' },
    { label: '2x/j', icon: '☀️🌙' },
    { label: '3x/j', icon: '🕒' },
    { label: 'Av. Repas', icon: '🍽️' },
    { label: 'Apr. Repas', icon: '🍲' },
    { label: 'Matin', icon: '🌅' },
    { label: 'Soir', icon: '🌙' },
    { label: 'Si besoin', icon: '❓' }
  ],
  durations: [
    { label: '3j' },
    { label: '5j' },
    { label: '7j' },
    { label: '10j' },
    { label: '15j' },
    { label: '1 mois' },
    { label: '3 mois' },
    { label: 'À vie' }
  ],
  quantities: [
    { label: '1 boîte' },
    { label: '2 boîtes' },
    { label: '3 boîtes' },
    { label: '1 flacon' },
    { label: '1 tube' },
    { label: '5 ampoules' }
  ]
};

interface PrescriptionTemplate {
  clinicNameFr: string;
  doctorNameFr: string;
  specialtyFr: string;
  addressFr: string;
  phone: string;
  clinicNameAr?: string;
  doctorNameAr?: string;
  specialtyAr?: string;
  addressAr?: string;
  footerFr?: string;
  footerAr?: string;
}

interface PrescriptionRow {
  medicine: string;
  dosage: string;
  form: string;
  instructions: string;
  duration: string;
}

interface PrescriptionsContextType {
  medicines: { id: string; name: string; category: string }[];
  setMedicines: React.Dispatch<React.SetStateAction<{ id: string; name: string; category: string }[]>>;
  medicineCategories: { id: string; fr: string; ar?: string; emoji: string }[];
  setMedicineCategories: React.Dispatch<React.SetStateAction<{ id: string; fr: string; ar?: string; emoji: string }[]>>;
  hiddenCategories: string[];
  setHiddenCategories: React.Dispatch<React.SetStateAction<string[]>>;
  customPrescriptionSuggestions: typeof PRESCRIPTION_SUGGESTIONS;
  setCustomPrescriptionSuggestions: React.Dispatch<React.SetStateAction<typeof PRESCRIPTION_SUGGESTIONS>>;
  prescriptionTemplate: PrescriptionTemplate;
  setPrescriptionTemplate: React.Dispatch<React.SetStateAction<PrescriptionTemplate>>;
  prescriptionRows: PrescriptionRow[];
  setPrescriptionRows: React.Dispatch<React.SetStateAction<PrescriptionRow[]>>;
  isPrescriptionSettingsOpen: boolean;
  setIsPrescriptionSettingsOpen: React.Dispatch<React.SetStateAction<boolean>>;
  absenceTemplate: string;
  setAbsenceTemplate: React.Dispatch<React.SetStateAction<string>>;
  stoppageTemplate: string;
  setStoppageTemplate: React.Dispatch<React.SetStateAction<string>>;
  reportPresets: { id: string; title: string; content: string }[];
  setReportPresets: React.Dispatch<React.SetStateAction<{ id: string; title: string; content: string }[]>>;
  referralPresets: { id: string; title: string; content: string }[];
  setReferralPresets: React.Dispatch<React.SetStateAction<{ id: string; title: string; content: string }[]>>;
  labsBank: string[];
  setLabsBank: React.Dispatch<React.SetStateAction<string[]>>;
  xrayBank: string[];
  setXrayBank: React.Dispatch<React.SetStateAction<string[]>>;

  // Settings Management States
  isAddingCategory: boolean;
  setIsAddingCategory: React.Dispatch<React.SetStateAction<boolean>>;
  editingCategory: { id: string; fr: string; ar?: string; emoji: string } | null;
  setEditingCategory: React.Dispatch<React.SetStateAction<{ id: string; fr: string; ar?: string; emoji: string } | null>>;
  newCategory: { fr: string; ar: string; emoji: string };
  setNewCategory: React.Dispatch<React.SetStateAction<{ fr: string; ar: string; emoji: string }>>;
  editingMedicine: { id: string; name: string; category: string } | null;
  setEditingMedicine: React.Dispatch<React.SetStateAction<{ id: string; name: string; category: string } | null>>;
  isAddingMedicineModalOpen: boolean;
  setIsAddingMedicineModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  newMedicineName: string;
  setNewMedicineName: React.Dispatch<React.SetStateAction<string>>;
}

const PrescriptionsContext = createContext<PrescriptionsContextType | undefined>(undefined);

export const PrescriptionsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. medicines
  const [medicines, setMedicines] = useState<{ id: string; name: string; category: string }[]>(() => {
    try {
      const saved = localStorage.getItem("medicines");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse medicines from localStorage", e);
    }
    return [
      { id: '1', name: 'Paracetamol 500mg', category: 'painkiller' },
      { id: '2', name: 'Paracetamol 1g', category: 'painkiller' },
      { id: '3', name: 'Doliprane 1000mg', category: 'painkiller' },
      { id: '4', name: 'Efferalgan 500mg', category: 'painkiller' },
      { id: '5', name: 'Amoxicilline 1g', category: 'antibiotic' },
      { id: '6', name: 'Clamoxyl 1g', category: 'antibiotic' },
      { id: '7', name: 'Augmentin 1g', category: 'antibiotic' },
      { id: '8', name: 'Amoxicilline/Acide Clavulanique 1g', category: 'antibiotic' },
      { id: '9', name: 'Flagyl 500mg (Métronidazole)', category: 'antibiotic' },
      { id: '10', name: 'Birodogyl', category: 'antibiotic' },
      { id: '11', name: 'Rodogyl', category: 'antibiotic' },
      { id: '12', name: 'Dalacine 300mg', category: 'antibiotic' },
      { id: '13', name: 'Ibuprofène 400mg', category: 'anti_inflammatory' },
      { id: '14', name: 'Nifluril 250mg', category: 'anti_inflammatory' },
      { id: '15', name: 'Flector 50mg', category: 'anti_inflammatory' },
      { id: '16', name: 'Apranax 550mg', category: 'anti_inflammatory' },
      { id: '17', name: 'Diclofénac 50mg', category: 'anti_inflammatory' },
      { id: '18', name: 'Solupred 20mg', category: 'corticosteroid' },
      { id: '19', name: 'Célestène 2mg', category: 'corticosteroid' },
      { id: '20', name: 'Eludril Solution', category: 'mouthwash' },
      { id: '21', name: 'Hextril Solution', category: 'mouthwash' },
      { id: '22', name: 'Paroex', category: 'mouthwash' },
      { id: '23', name: 'Bétadine Gargarisme', category: 'mouthwash' },
      { id: '24', name: 'Pansoral Gel', category: 'gum_gel' },
      { id: '25', name: 'Pyralvex Solution', category: 'gum_gel' },
      { id: '26', name: 'Dynexan Gel', category: 'gum_gel' },
      { id: '27', name: 'Daktarin Gel Buccal', category: 'antifungal' },
      { id: '28', name: 'Fungizone Suspension', category: 'antifungal' },
      { id: '29', name: 'Exacyl 500mg', category: 'hemostatic' },
      { id: '30', name: 'Dicynone 500mg', category: 'hemostatic' }
    ];
  });

  // 2. medicineCategories
  const [medicineCategories, setMedicineCategories] = useState<{ id: string; fr: string; ar?: string; emoji: string }[]>(() => {
    try {
      const saved = localStorage.getItem("medicineCategories");
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to parse medicineCategories from localStorage", e);
    }
    return [
      { id: 'painkiller', fr: 'Antalgique', ar: 'مسكن آلام', emoji: '💊' },
      { id: 'antibiotic', fr: 'Antibiotique', ar: 'مضاد حيوي', emoji: '🦠' },
      { id: 'anti_inflammatory', fr: 'Anti-inflammatoire', ar: 'مضاد للالتهاب', emoji: '🩹' },
      { id: 'corticosteroid', fr: 'Corticoïde', ar: 'كورتيكويد', emoji: '💉' },
      { id: 'mouthwash', fr: 'Bain de bouche', ar: 'محلول غسول الفم', emoji: '🧴' },
      { id: 'gum_gel', fr: 'Gel gingival', ar: 'جل لثوي', emoji: '🧪' },
      { id: 'antifungal', fr: 'Antifongique', ar: 'مضاد للفطريات', emoji: '🍄' },
      { id: 'hemostatic', fr: 'Hémostatique', ar: 'مرقئ للدم', emoji: '🩸' },
      { id: 'antihistamine', fr: 'Antihistaminique', ar: 'مضاد للهيستامين', emoji: '🤧' },
      { id: 'vitamins', fr: 'Vitamines', ar: 'فيتامينات', emoji: '🍎' },
      { id: 'other', fr: 'Autres médicaments', ar: 'أدية أخرى', emoji: '📦' },
    ];
  });

  // 3. hiddenCategories
  const [hiddenCategories, setHiddenCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem("hiddenCategories");
    return saved ? JSON.parse(saved) : [];
  });

  // 4. customPrescriptionSuggestions
  const [customPrescriptionSuggestions, setCustomPrescriptionSuggestions] = useState<typeof PRESCRIPTION_SUGGESTIONS>(() => {
    try {
      const saved = localStorage.getItem("customPrescriptionSuggestions");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.quantities) parsed.quantities = PRESCRIPTION_SUGGESTIONS.quantities;
        return parsed;
      }
    } catch (e) {
      console.error("Failed to parse customPrescriptionSuggestions from localStorage", e);
    }
    return PRESCRIPTION_SUGGESTIONS;
  });

  // 5. prescriptionTemplate
  const [prescriptionTemplate, setPrescriptionTemplate] = useState<PrescriptionTemplate>(() => {
    const saved = localStorage.getItem("prescriptionTemplate");
    return saved ? JSON.parse(saved) : {
      clinicNameFr: "Alyakeen Medical Center",
      doctorNameFr: "Dr. Boufelfel Zouhir",
      specialtyFr: "Chirurgie Dentaire",
      addressFr: "Cité 400 Logts, Reghaia",
      phone: "0550 12 34 56",
    };
  });

  // 6. prescriptionRows
  const [prescriptionRows, setPrescriptionRows] = useState<PrescriptionRow[]>(() => 
    Array(4).fill(null).map(() => ({ medicine: "", dosage: "", form: "", instructions: "", duration: "" }))
  );

  // 7. isPrescriptionSettingsOpen
  const [isPrescriptionSettingsOpen, setIsPrescriptionSettingsOpen] = useState(false);

  // 8. templates and presets
  const [absenceTemplate, setAbsenceTemplate] = useState<string>(() => {
    const saved = localStorage.getItem("absenceTemplate");
    return saved || "Je soussigné Dr Boufelfel Zouhir, certifie que M./Mme/Mlle {{patient}} s'est présenté(e) à notre cabinet ce jour pour des soins dentaires.";
  });

  const [stoppageTemplate, setStoppageTemplate] = useState<string>(() => {
    const saved = localStorage.getItem("stoppageTemplate");
    return saved || "Je soussigné Dr Boufelfel Zouhir, certifie avoir examiné ce jour {{prefix}} {{patient}}, et avoir constaté un état de santé nécessitant un repos total et un arrêt de travail d'une durée de {{days}} jour(s) à compter du {{date}}.";
  });

  const [reportPresets, setReportPresets] = useState<{ id: string; title: string; content: string }[]>(() => {
    const saved = localStorage.getItem("reportPresets");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((p: any) => p.title !== 'Examen Radiologique' && p.id !== '99');
        }
      } catch (e) {
        console.error("Failed to parse reportPresets", e);
      }
    }
    return [];
  });

  const [referralPresets, setReferralPresets] = useState<{ id: string; title: string; content: string }[]>(() => {
    const saved = localStorage.getItem("referralPresets");
    const oldIds = ['cardio-1', 'endocrino-1', 'gyneco-1', 'odf-1', 'extraction-1'];
    
    const defaults = [
      { 
        id: 'ref3', 
        title: 'Avis Cardiologique', 
        content: 'Cher confrère, je vous adresse ce patient pour un avis cardiologique détaillé et une évaluation des risques avant d\'entreprendre des soins dentaires. Je vous remercie de bien vouloir me renseigner sur la nature précise de sa pathologie, les précautions pré-opératoires à observer ainsi que les risques éventuels auxquels il est exposé, afin d\'adapter ma prise en charge en toute sécurité.' 
      },
      { 
        id: 'ref4', 
        title: 'Avis Gynécologue', 
        content: 'Cher confrère, je vous adresse cette patiente enceinte pour un avis spécialisé avant d\'entreprendre des soins bucco-dentaires. Je vous remercie de me faire part de vos éventuelles recommandations ou précautions à prendre pour le bon déroulement de sa prise en charge.' 
      },
      {
        id: 'ref5',
        title: 'Avis Endocrinologue',
        content: `Cher Confrère,\n\nJe reçois ce jour M./Mme [Nom du Patient] présentant un diabète [Type I / Type II].\n\nSouhaitant réaliser des soins invasifs, je souhaiterais connaître son dernier taux d'hémoglobine glyquée (HbA1c) ainsi que vos recommandations pour la prise en charge antibiotique et la gestion de son traitement antidiabétique.\n\nCordialement,`
      },
      { 
        id: 'ref1', 
        title: 'Extraction Chirurgicale', 
        content: 'Je vous adresse ce patient pour une prise en charge chirurgicale (Extraction de dent incluse / Extraction chirurgicale de dent de sagesse / Reprise de racine résiduelle / Extraction de dent surnuméraire) de la dent n° [Dents]. Merci de votre collaboration.' 
      },
      { 
        id: 'ref2', 
        title: 'Orientation Orthodontique', 
        content: 'Je vous adresse ce patient pour un bilan orthodontique approfondi et une éventuelle prise en charge ODF.' 
      },
      {
        id: 'ref6',
        title: 'Traitement Endodontique',
        content: 'Je vous adresse ce patient pour une prise en charge endodontique spécialisée de la dent n° [Dents] pour les motifs suivants : (Anatomie canalaire complexe / Reprise de traitement endodontique / Présence d\'une lésion péri-apicale / Instrument fracturé intricanalaire / Canaux calcifiés / Perforation radiculaire ou du plancher / Nécessité d\'une chirurgie endodontique). Merci de votre collaboration confraternelle.'
      }
    ];

    if (saved) {
      try {
        const parsedData = JSON.parse(saved);
        if (Array.isArray(parsedData)) {
          const filtered = parsedData.filter((p: any) => !oldIds.includes(p.id));
          const merged = [...filtered];
          defaults.forEach(def => {
            const idx = merged.findIndex((p: any) => p.id === def.id);
            if (idx !== -1) {
              merged[idx] = def;
            } else {
              merged.push(def);
            }
          });
          return merged;
        }
      } catch (e) {
        return defaults;
      }
    }
    return defaults;
  });

  const [labsBank, setLabsBank] = useState<string[]>(() => {
    const saved = localStorage.getItem("labsBank");
    return saved ? JSON.parse(saved) : ["FNS", "Glycémie", "Urée", "Créatinine", "Bilan lipidique", "ASLO", "CRP"];
  });

  const [xrayBank, setXrayBank] = useState<string[]>(() => {
    const saved = localStorage.getItem("xrayBank");
    return saved ? JSON.parse(saved) : ["Thorax Face", "ASP", "Rachis Cervical", "Genou Face/Profil", "Échographie Abdominale"];
  });

  // Settings Management States
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<{ id: string; fr: string; ar?: string; emoji: string } | null>(null);
  const [newCategory, setNewCategory] = useState({ fr: "", ar: "", emoji: "💊" });
  const [editingMedicine, setEditingMedicine] = useState<{ id: string; name: string; category: string } | null>(null);
  const [isAddingMedicineModalOpen, setIsAddingMedicineModalOpen] = useState(false);
  const [newMedicineName, setNewMedicineName] = useState("");

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem("medicines", JSON.stringify(medicines));
  }, [medicines]);

  useEffect(() => {
    localStorage.setItem("medicineCategories", JSON.stringify(medicineCategories));
  }, [medicineCategories]);

  useEffect(() => {
    localStorage.setItem("hiddenCategories", JSON.stringify(hiddenCategories));
  }, [hiddenCategories]);

  useEffect(() => {
    localStorage.setItem("customPrescriptionSuggestions", JSON.stringify(customPrescriptionSuggestions));
  }, [customPrescriptionSuggestions]);

  useEffect(() => {
    localStorage.setItem("prescriptionTemplate", JSON.stringify(prescriptionTemplate));
  }, [prescriptionTemplate]);

  useEffect(() => {
    localStorage.setItem("absenceTemplate", absenceTemplate);
  }, [absenceTemplate]);

  useEffect(() => {
    localStorage.setItem("stoppageTemplate", stoppageTemplate);
  }, [stoppageTemplate]);

  useEffect(() => {
    localStorage.setItem("reportPresets", JSON.stringify(reportPresets));
  }, [reportPresets]);

  useEffect(() => {
    localStorage.setItem("referralPresets", JSON.stringify(referralPresets));
  }, [referralPresets]);

  useEffect(() => {
    localStorage.setItem("labsBank", JSON.stringify(labsBank));
  }, [labsBank]);

  useEffect(() => {
    localStorage.setItem("xrayBank", JSON.stringify(xrayBank));
  }, [xrayBank]);

  return (
    <PrescriptionsContext.Provider value={{
      medicines,
      setMedicines,
      medicineCategories,
      setMedicineCategories,
      hiddenCategories,
      setHiddenCategories,
      customPrescriptionSuggestions,
      setCustomPrescriptionSuggestions,
      prescriptionTemplate,
      setPrescriptionTemplate,
      prescriptionRows,
      setPrescriptionRows,
      isPrescriptionSettingsOpen,
      setIsPrescriptionSettingsOpen,
      absenceTemplate,
      setAbsenceTemplate,
      stoppageTemplate,
      setStoppageTemplate,
      reportPresets,
      setReportPresets,
      referralPresets,
      setReferralPresets,
      labsBank,
      setLabsBank,
      xrayBank,
      setXrayBank,

      isAddingCategory,
      setIsAddingCategory,
      editingCategory,
      setEditingCategory,
      newCategory,
      setNewCategory,
      editingMedicine,
      setEditingMedicine,
      isAddingMedicineModalOpen,
      setIsAddingMedicineModalOpen,
      newMedicineName,
      setNewMedicineName
    }}>
      {children}
    </PrescriptionsContext.Provider>
  );
};

export const usePrescriptions = () => {
  const context = useContext(PrescriptionsContext);
  if (!context) {
    throw new Error("usePrescriptions must be used within a PrescriptionsProvider");
  }
  return context;
};
