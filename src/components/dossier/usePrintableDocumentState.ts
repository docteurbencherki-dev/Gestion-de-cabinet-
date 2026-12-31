import { useState, useEffect, useCallback } from "react";
import { Patient } from "../../types";
import { printElement } from "../../lib/printUtils";

export interface PrescriptionRow {
  medicine: string;
  dosage: string;
  duration: string;
  quantity?: string;
  notes?: string;
  instructions?: string;
}

export interface PrintableDocumentState {
  patient?: Patient;
  docHeader: string;
  setDocHeader: (val: string) => void;
  docSubHeader: string;
  setDocSubHeader: (val: string) => void;
  docFooter: string;
  setDocFooter: (val: string) => void;
  docHeaderImage: string;
  setDocHeaderImage: (val: string) => void;
  docFooterImage: string;
  setDocFooterImage: (val: string) => void;
  docDoctorName: string;
  setDocDoctorName: (val: string) => void;
  isDocumentFlipped: boolean;
  setIsDocumentFlipped: (val: boolean) => void;
  prescriptionModeRows: PrescriptionRow[];
  setPrescriptionModeRows: React.Dispatch<React.SetStateAction<PrescriptionRow[]>>;
  medSearch: string;
  setMedSearch: (val: string) => void;
  isShowingOrdonnancePresets: boolean;
  setIsShowingOrdonnancePresets: (val: boolean) => void;
  ordonnancePresets: { id: string; title: string; rows: PrescriptionRow[] }[];
  setOrdonnancePresets: React.Dispatch<React.SetStateAction<{ id: string; title: string; rows: PrescriptionRow[] }[]>>;
  allMeds: { id: string; name: string }[];
  selectedRadios: string[];
  setSelectedRadios: (val: string[]) => void;
  customRadio: string;
  setCustomRadio: (val: string) => void;
  standardRadios: string[];
  selectedAnalyses: string[];
  setSelectedAnalyses: (val: string[]) => void;
  customAnalyse: string;
  setCustomAnalyse: (val: string) => void;
  standardAnalyses: string[];
  orientationTitle: string;
  setOrientationTitle: (val: string) => void;
  orientationContent: string;
  setOrientationContent: (val: string) => void;
  certificatTitle: string;
  setCertificatTitle: (val: string) => void;
  certificatContent: string;
  setCertificatContent: (val: string) => void;
  isShowingOrientationPresets: boolean;
  setIsShowingOrientationPresets: (val: boolean) => void;
  referralPresets: { id: string; title: string; content: string }[];
  setReferralPresets: React.Dispatch<React.SetStateAction<{ id: string; title: string; content: string }[]>>;
  reportPresets: { id: string; title: string; content: string }[];
  setReportPresets: React.Dispatch<React.SetStateAction<{ id: string; title: string; content: string }[]>>;
  absenceType: "arret" | "justification" | null;
  setAbsenceType: (val: "arret" | "justification" | null) => void;
  handleSelectAbsenceType: (type: "arret" | "justification") => void;
  handleAddAbsenceToPrescription: (type?: "arret" | "justification") => void;
  absenceTitle: string;
  setAbsenceTitle: (val: string) => void;
  absenceContent: string;
  setAbsenceContent: (val: string) => void;
  absenceDays: string;
  setAbsenceDays: React.Dispatch<React.SetStateAction<string>>;
  absenceStartDate: string;
  setAbsenceStartDate: (val: string) => void;
  absencePresets: any[];
  setAbsencePresets: React.Dispatch<React.SetStateAction<any[]>>;
  handleResetAbsenceContent: (type?: "arret" | "justification") => void;
  getJustificationDefaultContent: (name?: string, doc?: string, date?: string) => string;
  getArretDefaultContent: (name?: string, doc?: string, days?: string, date?: string) => string;
  handleApplyPreset: (type: "orient" | "report" | "absence", preset: { id: string; title: string; content: string }) => void;
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>, target: "header" | "footer") => void;
  handlePrintLocal: () => void;
  handlePreviewLocal: () => void;
  getSubstitutedText: (template: string) => string;
  customPatientName: string;
  setCustomPatientName: (val: string) => void;
  customPatientAge: string;
  setCustomPatientAge: (val: string) => void;
  customDocDate: string;
  setCustomDocDate: (val: string) => void;
  radioNotes: string;
  setRadioNotes: (val: string) => void;
  analyseNotes: string;
  setAnalyseNotes: (val: string) => void;
  handleResetPatientInfo: () => void;
}

export const standardRadios = [
  "Panoramique dentaire (OPG)",
  "Scanner 3D (CBCT)",
  "Téléradiographie de Profil",
  "Téléradiographie de Face",
  "Bite-Wing (Interproximal)",
  "IRM des ATM",
  "Céphalométrie",
];

export const standardAnalyses = [
  "NFS (FNS)",
  "TP / INR",
  "Glycémie à jeun",
  "Urée / Créatinine",
  "Bilan d'hémostase",
  "Sérologie VIH / VHB / VHC",
  "Calcémie",
  "Vitesse de sédimentation (VS)",
];

export interface UsePrintableDocumentStateProps {
  patient?: Patient;
  isPrescriptionMode?: boolean;
  isOrientationMode?: boolean;
  isCertificatMode?: boolean;
  isAbsenceMode?: boolean;
  isRadioMode?: boolean;
  isAnalyseMode?: boolean;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
}

export const usePrintableDocumentState = ({
  patient,
  isPrescriptionMode = false,
  isOrientationMode = false,
  isCertificatMode = false,
  isAbsenceMode = false,
  isRadioMode = false,
  isAnalyseMode = false,
  setSuccessToast,
}: UsePrintableDocumentStateProps = {}): PrintableDocumentState => {
  const [docHeader, setDocHeader] = useState(
    () => localStorage.getItem("docHeader") || "AL YAKEEN DENTAL"
  );
  const [docSubHeader, setDocSubHeader] = useState(
    () => localStorage.getItem("docSubHeader") || "Cabinet Dentaire Spécialisé"
  );
  const [docFooter, setDocFooter] = useState(
    () =>
      localStorage.getItem("docFooter") ||
      "Cité 500 Logements, Batiment B\nTipaza, Algérie | Tél: 0550 00 00 00"
  );
  const [docHeaderImage, setDocHeaderImage] = useState(
    () => localStorage.getItem("docHeaderImage") || ""
  );
  const [docFooterImage, setDocFooterImage] = useState(
    () => localStorage.getItem("docFooterImage") || ""
  );
  const [docDoctorName, setDocDoctorName] = useState(
    () => localStorage.getItem("docDoctorName") || "[docteur]"
  );
  const [isDocumentFlipped, setIsDocumentFlipped] = useState(false);

  useEffect(() => {
    localStorage.setItem("docHeader", docHeader);
    localStorage.setItem("docSubHeader", docSubHeader);
    localStorage.setItem("docFooter", docFooter);
    localStorage.setItem("docHeaderImage", docHeaderImage);
    localStorage.setItem("docFooterImage", docFooterImage);
    localStorage.setItem("docDoctorName", docDoctorName);
  }, [docHeader, docSubHeader, docFooter, docHeaderImage, docFooterImage, docDoctorName]);

  const [customPatientName, setCustomPatientName] = useState(
    patient?.full_name || ""
  );
  const [customPatientAge, setCustomPatientAge] = useState(
    patient?.age ? String(patient.age) : ""
  );
  const [customDocDate, setCustomDocDate] = useState(() =>
    new Date().toLocaleDateString("fr-FR")
  );

  useEffect(() => {
    setCustomPatientName(patient?.full_name || "");
    setCustomPatientAge(patient?.age ? String(patient.age) : "");
  }, [patient?.full_name, patient?.age]);

  const handleResetPatientInfo = useCallback(() => {
    setCustomPatientName(patient?.full_name || "");
    setCustomPatientAge(patient?.age ? String(patient.age) : "");
    setCustomDocDate(new Date().toLocaleDateString("fr-FR"));
  }, [patient?.full_name, patient?.age]);

  const [prescriptionModeRows, setPrescriptionModeRows] = useState<PrescriptionRow[]>([
    { medicine: "", dosage: "", duration: "", quantity: "" },
  ]);
  const [medSearch, setMedSearch] = useState("");
  const [isShowingOrdonnancePresets, setIsShowingOrdonnancePresets] = useState(false);

  const [ordonnancePresets, setOrdonnancePresets] = useState<{ id: string; title: string; rows: PrescriptionRow[] }[]>(() => {
    const saved = localStorage.getItem("ordonnancePresets");
    try {
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "1",
              title: "Ordonnance Standard 1",
              rows: [
                { medicine: "Amoxicilline 1g", dosage: "1 gélule 2 fois/jour", duration: "7 jours" },
                { medicine: "Paracétamol 1g", dosage: "1 comprimé toutes les 6h", duration: "5 jours" },
              ],
            },
            {
              id: "2",
              title: "Ordonnance Standard 2",
              rows: [
                { medicine: "Ibuprofène 400mg", dosage: "1 comprimé 3 fois/jour", duration: "5 jours" },
                { medicine: "Eludril", dosage: "Bain de bouche 3 fois/jour", duration: "10 jours" },
              ],
            },
          ];
    } catch {
      return [];
    }
  });

  const [allMeds] = useState<{ id: string; name: string }[]>(() => {
    try {
      const saved = localStorage.getItem("medicines");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "1", name: "Paracétamol 1g" },
      { id: "2", name: "Amoxicilline 1g" },
      { id: "3", name: "Clamoxyl 1g" },
      { id: "4", name: "Augmentin 1g" },
      { id: "5", name: "Flagyl 500mg" },
      { id: "6", name: "Ibuprofène 400mg" },
      { id: "7", name: "Solupred 20mg" },
      { id: "8", name: "Eludril" },
    ];
  });

  useEffect(() => {
    localStorage.setItem("ordonnancePresets", JSON.stringify(ordonnancePresets));
  }, [ordonnancePresets]);

  // Radios and Analyses
  const [selectedRadios, setSelectedRadios] = useState<string[]>([]);
  const [customRadio, setCustomRadio] = useState("");
  const [radioNotes, setRadioNotes] = useState("");

  const [selectedAnalyses, setSelectedAnalyses] = useState<string[]>([]);
  const [customAnalyse, setCustomAnalyse] = useState("");
  const [analyseNotes, setAnalyseNotes] = useState("");

  // Orientation & Certificats
  const [orientationTitle, setOrientationTitle] = useState("");
  const [orientationContent, setOrientationContent] = useState("");
  const [certificatTitle, setCertificatTitle] = useState("");
  const [certificatContent, setCertificatContent] = useState("");
  const [isShowingOrientationPresets, setIsShowingOrientationPresets] = useState(false);

  const [referralPresets, setReferralPresets] = useState<{ id: string; title: string; content: string }[]>(() => {
    const saved = localStorage.getItem("referralPresets");
    try {
      const parsed = saved ? JSON.parse(saved) : [];
      const defaults = [
        {
          id: "ref3",
          title: "Avis Cardiologique",
          content:
            "Cher confrère, je sollicite votre avis spécialisé pour la prise en charge bucco-dentaire de ce patient. Je vous remercie de bien vouloir me notifier les détails de sa pathologie cardiaque, les précautions pré-opératoires à observer ainsi que les risques éventuels liés à son état, afin d'adapter ma pratique en toute sécurité.",
        },
        {
          id: "ref4",
          title: "Avis Gynécologue",
          content:
            "Cher confrère, je sollicite votre avis spécialisé concernant la prise en charge bucco-dentaire de cette patiente enceinte. Je vous remercie de bien vouloir me notifier vos recommandations ou précautions spécifiques à observer pour le bon déroulement de ses soins.",
        },
        {
          id: "ref5",
          title: "Avis Endocrinologue",
          content:
            "Cher Confrère,\n\nJe reçois ce jour M./Mme [Nom du Patient] présentant un diabète [Type I / Type II].\n\nSouhaitant réaliser des soins invasifs, je souhaiterais connaître son dernier taux d'hémoglobine glyquée (HbA1c) ainsi que vos recommandations pour la prise en charge antibiotique et la gestion de son traitement antidiabétique.\n\nCordialement,",
        },
        {
          id: "ref1",
          title: "Extraction Chirurgicale",
          content:
            "Je vous adresse ce patient pour une prise en charge chirurgicale (Extraction de dent incluse / Extraction chirurgicale de dent de sagesse / Reprise de racine résiduelle / Extraction de dent surnuméraire) de la dent n° [Dents]. Merci de votre collaboration.",
        },
        {
          id: "ref2",
          title: "Orientation Orthodontique",
          content:
            "Je vous adresse ce patient pour un bilan orthodontique approfondi et une éventuelle prise en charge ODF.",
        },
        {
          id: "ref6",
          title: "Traitement Endodontique",
          content:
            "Je vous adresse ce patient pour une prise en charge endodontique spécialisée de la dent n° [Dents] pour les motifs suivants : (Anatomie canalaire complexe / Reprise de traitement endodontique / Présence d'une lésion péri-apicale / Instrument fracturé intricanalaire / Canaux calcifiés / Perforation radiculaire ou du plancher / Nécessité d'une chirurgie endodontique). Merci de votre collaboration confraternelle.",
        },
      ];
      const res = Array.isArray(parsed) ? [...parsed] : [];
      defaults.forEach((d) => {
        if (!res.some((p) => p.id === d.id)) res.push(d);
      });
      return res;
    } catch {
      return [];
    }
  });

  const [reportPresets, setReportPresets] = useState<{ id: string; title: string; content: string }[]>(() => {
    const saved = localStorage.getItem("reportPresets");
    try {
      const parsed = saved ? JSON.parse(saved) : [];
      const defaults = [
        {
          id: "report-1",
          title: "Rapport Médical",
          content:
            "RAPPORT MÉDICAL\n\nJe soussigné, Docteur [docteur], Chirurgien-Dentiste, certifie avoir examiné ce jour M./Mme [Nom du Patient].\n\nDétails cliniques :-\n\nConclusion :-\n\nFait pour servir et valoir ce que de droit.",
        },
        {
          id: "cert-1",
          title: "Certificat Médical",
          content:
            "CERTIFICAT MÉDICAL\n\nJe soussigné, Docteur [docteur], Chirurgien-Dentiste, certifie que l'état de santé de M./Mme [Nom du Patient] nécessite :-\n\nFait pour servir et valoir ce que de droit.",
        },
        {
          id: "cr-1",
          title: "Compte Rendu",
          content:
            "COMPTE RENDU CLINIQUE\n\nPatient : [Nom du Patient]\nDate : [Date]\n\nObservations :-\nInterventions pratiquées :-\nRecommandations :-\n",
        },
      ];
      const res = Array.isArray(parsed) ? [...parsed] : [];
      defaults.forEach((d) => {
        if (!res.some((p) => p.id === d.id)) res.push(d);
      });
      return res;
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("referralPresets", JSON.stringify(referralPresets));
  }, [referralPresets]);

  useEffect(() => {
    localStorage.setItem("reportPresets", JSON.stringify(reportPresets));
  }, [reportPresets]);

  const getSubstitutedText = useCallback(
    (text: string) => {
      if (!text) return "";
      let res = text;
      res = res.replace(/\[Nom du Patient\]/gi, customPatientName || patient?.full_name || "");
      res = res.replace(/\[docteur\]/gi, docDoctorName || "");
      res = res.replace(/\[Date\]/gi, customDocDate || new Date().toLocaleDateString("fr-FR"));
      res = res.replace(/\[Dents\]/gi, "...");
      return res;
    },
    [customPatientName, patient?.full_name, docDoctorName, customDocDate]
  );

  // Absence & Arret
  const [absenceType, setAbsenceType] = useState<"arret" | "justification" | null>(null);
  const [absenceTitle, setAbsenceTitle] = useState("");
  const [absenceContent, setAbsenceContent] = useState("");
  const [absenceDays, setAbsenceDays] = useState("1");
  const [absenceStartDate, setAbsenceStartDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );
  const [absencePresets, setAbsencePresets] = useState<any[]>(() => {
    const saved = localStorage.getItem("absencePresets");
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const getJustificationDefaultContent = useCallback(
    (name?: string, doc?: string, date?: string) => {
      const pName = name || customPatientName || patient?.full_name || "[Nom du Patient]";
      const dName = doc || docDoctorName || "[docteur]";
      const dt = date || customDocDate || new Date().toLocaleDateString("fr-FR");
      return `Je soussigné, Docteur ${dName}, certifie que M./Mme ${pName} s'est présenté(e) à mon cabinet ce jour (${dt}) pour recevoir des soins bucco-dentaires.\n\nCertificat médical établi pour servir et valoir ce que de droit.`;
    },
    [customPatientName, patient?.full_name, docDoctorName, customDocDate]
  );

  const getArretDefaultContent = useCallback(
    (name?: string, doc?: string, days?: string, date?: string) => {
      const pName = name || customPatientName || patient?.full_name || "[Nom du Patient]";
      const dName = doc || docDoctorName || "[docteur]";
      const dCount = days || absenceDays || "1";
      const plural = (Number(dCount) || 1) > 1 ? "s" : "";
      const dt = date || (absenceStartDate ? new Date(absenceStartDate).toLocaleDateString("fr-FR") : customDocDate || new Date().toLocaleDateString("fr-FR"));
      return `Je soussigné, Docteur ${dName}, certifie après examen clinique que l'état de santé de M./Mme ${pName} nécessite un arrêt de travail et repos total d'une durée de ${dCount} jour${plural} à compter du ${dt}.\n\nCertificat médical établi pour servir et valoir ce que de droit.`;
    },
    [customPatientName, patient?.full_name, docDoctorName, absenceDays, absenceStartDate, customDocDate]
  );

  const handleResetAbsenceContent = useCallback(
    (type?: "arret" | "justification") => {
      setAbsenceContent((type || absenceType || "arret") === "arret" ? getArretDefaultContent() : getJustificationDefaultContent());
    },
    [absenceType, getArretDefaultContent, getJustificationDefaultContent]
  );

  const handleSelectAbsenceType = useCallback(
    (type: "arret" | "justification") => {
      setAbsenceType(type);
      if (type === "arret") {
        setAbsenceTitle("Arrêt de Travail");
        setAbsenceDays((prev) => (prev && prev !== "0" ? prev : "1"));
        setAbsenceContent(getArretDefaultContent());
      } else {
        setAbsenceTitle("Justification d'absence");
        setAbsenceContent(getJustificationDefaultContent());
      }
    },
    [getArretDefaultContent, getJustificationDefaultContent]
  );

  useEffect(() => {
    if (isAbsenceMode && absenceType && !absenceContent.trim()) {
      handleResetAbsenceContent(absenceType);
    }
  }, [isAbsenceMode, absenceType, absenceContent, handleResetAbsenceContent]);

  const handleAddAbsenceToPrescription = useCallback(
    (type?: "arret" | "justification") => {
      const isArret = (type || absenceType || (absenceTitle.toLowerCase().includes("justification") ? "justification" : "arret")) === "arret";
      const dt = absenceStartDate ? new Date(absenceStartDate).toLocaleDateString("fr-FR") : new Date().toLocaleDateString("fr-FR");
      const title = isArret ? `Arrêt de travail (${absenceDays || 1} j)` : "Justification d'absence";
      const dosage = isArret
        ? `Repos médical de ${absenceDays || 1} jour(s) à compter du ${dt}`
        : `Justification de soins bucco-dentaires le ${dt}`;
      const duration = isArret ? `${absenceDays || 1} jours` : "1 jour";

      setPrescriptionModeRows((prev) => [
        ...prev.filter((r) => r.medicine.trim() !== ""),
        { medicine: title, dosage, duration },
      ]);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message: `« ${title} » ajouté à l'ordonnance`,
          type: "success",
        });
      }
    },
    [absenceType, absenceTitle, absenceDays, absenceStartDate, setSuccessToast]
  );

  useEffect(() => {
    localStorage.setItem("absencePresets", JSON.stringify(absencePresets));
  }, [absencePresets]);

  const handleApplyPreset = (
    type: "orient" | "report" | "absence",
    preset: { id: string; title: string; content: string }
  ) => {
    const subst = getSubstitutedText(preset.content);
    if (type === "orient") {
      setOrientationTitle(preset.title);
      setOrientationContent(subst);
      setIsShowingOrientationPresets(false);
    } else if (type === "report") {
      setCertificatTitle(preset.title);
      setCertificatContent(subst);
    } else if (type === "absence") {
      setAbsenceTitle(preset.title);
      setAbsenceContent(subst);
    }
    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message: "Modèle appliqué avec succès",
        type: "success",
      });
    }
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    target: "header" | "footer"
  ) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (target === "header") setDocHeaderImage(result);
        else setDocFooterImage(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePrintLocal = () => {
    if (isPrescriptionMode) {
      printElement("printable-prescription", { format: "A5", orientation: "portrait", title: "Ordonnance" });
    } else if (isRadioMode) {
      printElement("printable-radio", { format: "A5", orientation: "portrait", title: "Demande_Radio" });
    } else if (isAnalyseMode) {
      printElement("printable-analyse", { format: "A5", orientation: "portrait", title: "Bilan_Biologique" });
    } else if (isOrientationMode || isCertificatMode) {
      printElement("printable-orientation", { format: "A5", orientation: "portrait", title: isOrientationMode ? "Orientation" : "Certificat_Medical" });
    } else if (isAbsenceMode) {
      printElement("printable-absence", { format: "A5", orientation: "portrait", title: absenceType === "arret" ? "Arret_de_Travail" : "Justification_Absence" });
    } else {
      window.print();
    }
  };

  return {
    patient,
    docHeader,
    setDocHeader,
    docSubHeader,
    setDocSubHeader,
    docFooter,
    setDocFooter,
    docHeaderImage,
    setDocHeaderImage,
    docFooterImage,
    setDocFooterImage,
    docDoctorName,
    setDocDoctorName,
    isDocumentFlipped,
    setIsDocumentFlipped,
    prescriptionModeRows,
    setPrescriptionModeRows,
    medSearch,
    setMedSearch,
    isShowingOrdonnancePresets,
    setIsShowingOrdonnancePresets,
    ordonnancePresets,
    setOrdonnancePresets,
    allMeds,
    selectedRadios,
    setSelectedRadios,
    customRadio,
    setCustomRadio,
    standardRadios,
    selectedAnalyses,
    setSelectedAnalyses,
    customAnalyse,
    setCustomAnalyse,
    standardAnalyses,
    orientationTitle,
    setOrientationTitle,
    orientationContent,
    setOrientationContent,
    certificatTitle,
    setCertificatTitle,
    certificatContent,
    setCertificatContent,
    isShowingOrientationPresets,
    setIsShowingOrientationPresets,
    referralPresets,
    setReferralPresets,
    reportPresets,
    setReportPresets,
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
    absencePresets,
    setAbsencePresets,
    handleResetAbsenceContent,
    getJustificationDefaultContent,
    getArretDefaultContent,
    handleApplyPreset,
    handleImageUpload,
    handlePrintLocal,
    handlePreviewLocal: handlePrintLocal,
    getSubstitutedText,
    customPatientName,
    setCustomPatientName,
    customPatientAge,
    setCustomPatientAge,
    customDocDate,
    setCustomDocDate,
    radioNotes,
    setRadioNotes,
    analyseNotes,
    setAnalyseNotes,
    handleResetPatientInfo,
  };
};

export default usePrintableDocumentState;
