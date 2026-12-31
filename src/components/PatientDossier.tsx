import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import { createPortal } from "react-dom";

import ReactMarkdown from "react-markdown";
import FormCustomizationModal from "./FormCustomizationModal";
import { PrintableDocumentsModule } from "./PrintableDocumentsModule";
import { motion, AnimatePresence } from "motion/react";
import { printElement } from "../lib/printUtils";
import { playCardFlipSound } from "../lib/audio";
import { SPECIALTY_CIRCLE_IMAGES } from "../lib/specialtyAssets";
import {
  isSimulationPatientId,
  getSimulationPrescriptionsForPatient,
  saveSimulationPrescription,
  deleteSimulationPrescription,
} from "../data/simulationPrescriptions";
import {
  ChevronLeft,
  ArrowLeft,
  ArrowRight,
  Camera,
  Images,
  AlertTriangle,
  Trash2,
  Pencil,
  Minus,
  Maximize,
  X,
  Users,
  Grid,
  UserPlus,
  Search,
  Plus,
  LogIn,
  RotateCcw,
  LogOut,
  Phone,
  Clock,
  Calendar,
  Activity,
  Menu,
  LayoutGrid,
  Bell,
  LayoutList,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Printer,
  Pill,
  ClipboardList,
  Settings,
  Globe,
  Stethoscope,
  History,
  DollarSign,
  Save,
  AlertCircle,
  TrendingUp,
  CheckCircle2,
  ArrowRightLeft,
  CreditCard,
  Microscope,
  HeartPulse,
  Receipt,
  MapPin,
  CalendarDays,
  Info,
  Baby,
  Heart,
  SlidersHorizontal,
  ScrollText,
  Sparkles,
  Zap,
  Syringe,
  RotateCw,
  MessageCircle,
  MessageSquare,
  Hammer,
  FileText,
  Wallet,
  Smartphone,
  Eye,
  Loader2,
  ShieldAlert,
  CheckCircle,
  Check,
  Upload,
  Image as ImageIcon,
  Edit3,
  Droplet,
  Target,
  Volume2,
  Send,
  Monitor,
  Layout,
  ExternalLink,
  Tv,
  MonitorPlay,
  BrainCircuit,
  Video,
  FileVideo,
  Pause,
  SkipForward,
  SkipBack,
  Brain,
  Sparkle,
  StickyNote,
  Database,
  Crown,
} from "lucide-react";

import {
  ACT_ICONS,
  DEFAULT_COLORS,
  compressImage,
  ACT_COLORS,
  PersonInChairIcon,
  ToothNumberPicker,
  StatusDropdown,
  ADULT_TEETH,
  CHILD_TEETH,
} from "./dossier/DossierHelpers";
import { DossierAppointmentsSidebar } from "./dossier/DossierAppointmentsSidebar";
import { DossierPrintSidebar } from "./dossier/DossierPrintSidebar";
import { DossierNotesSidebar } from "./dossier/DossierNotesSidebar";
import { DossierMedicalHistorySidebar } from "./dossier/DossierMedicalHistorySidebar";
import { DossierWaitingConfirmation } from "./dossier/DossierWaitingConfirmation";
import { PatientEditDossier } from "./dossier/PatientEditDossier";
import { PatientBioCard } from "./dossier/PatientBioCard";
import { DossierDocumentForm } from "./dossier/DossierDocumentForm";
import { DossierPhotoLightboxModal } from "./dossier/DossierPhotoLightboxModal";
import { usePrintableDocumentState } from "./dossier/usePrintableDocumentState";
import {
  Patient,
  Treatment,
  
  PatientPhoto,
  Appointment,
  
  FormCustomization,
  PaymentRecord,
  PatientDossierProps,
  Prescription,
} from "../types";
import ReceiptModal from "./ReceiptModal";
import { PrescriptionPad } from "./dossier/PrescriptionPad";
import { PatientPrescriptionsModal } from "./dossier/PatientPrescriptionsModal";
import ConfirmDialog from "./ui/ConfirmDialog";
import CalendarView from "./CalendarView";
import { MedicalHistoryPicker } from "./RegistrationHelpers";
import { PaymentModal } from "./dossier/FinancialLogger";
import ChirurgieInlinePanel from "./ChirurgieInlinePanel";
import AddChirurgieModal from "./AddChirurgieModal";
import MultiToothAddActOverlay from "./MultiToothAddActOverlay";
import RadiologySuggestionsPanel from "./dossier/RadiologySuggestionsPanel";
import {
  isProtheseTotaleTreatment,
  isProthesePartielleTreatment,
} from "./dossier/ProtheseOdontogramSection";
import MedicationSuggestionsPanel from "./dossier/MedicationSuggestionsPanel";
import PrintableDocumentSettingsModal from "./dossier/PrintableDocumentSettingsModal";
import PerformingDoctorSelector, {
  SelectedPerformingDoctor,
} from "./PerformingDoctorSelector";
import { PatientOdontogramView } from "./dossier/PatientOdontogramView";
import { PatientSpecialtyPanel } from "./dossier/PatientSpecialtyPanel";
import { PatientOrthodontieFullView } from "./dossier/PatientOrthodontieFullView";
import {
  PatientCreditPanel,
  CreditVersementModal,
  CreditItem,
} from "./dossier/PatientCreditPanel";

import { DEFAULT_PROTOCOLS, Protocol } from "../medicalProtocols";
import {
  COMMON_DISEASES,
  COMMON_DENTAL_ACTS,
  
  DENTAL_ACT_SUB_OPTIONS,
  SubAct,
} from "../constants";

import { safeDateFormat, isVersementTreatment, getPatientCreditSummary, isPatientWaitingToday, matchesDoctorFilter, resolvePerformingDoctor, getOtherDoctorDisplayName, normalizeDoctorName, DOCTOR_COLOR_THEMES, getDoctorColorThemeForName, getVisibleDoctorOptions, shouldPromptPerformingDoctor, hasPatientOdfDossierData } from "../logic";
import { getTranslation, getActName } from "../lib/translations";
import {
  useSettings,
  useCurrency,
  APP_THEME_PALETTES,
  normalizeAppColorTheme,
  getDossierGenderPalette,
  getConfiguredMotifOptions,
  getConfiguredMotifSpecialties,
  getReadableContrastText,
  normalizeMotifText,
} from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";

const PatientDossier: React.FC<PatientDossierProps> = ({
  patient,
  patients = [],
  onBack,
  role,
  readOnly,
  storage,
  onStatusUpdate,
  onSendToWaitingRoom,
  onRemoveFromWaitingRoom,
  onAnesthesia,
  appointments: propAppointments,
  onScheduleAppointment,
  onAddAppointment,
  onOpenCalendar,
  onUpdateAppointment,
  onDeleteAppointment,
  onNavigateToPatient,
  onPrintDocument,
  settings,
  treatmentTypes = [],
  dentalActs = [],
  protocols = {},
  diseaseList = [],
  initialShowAppointments = false,
  onUpdatePatient,
  onDeletePatient,
  quickPrices = [],
  subOptions = {},
  onOpenSettings,
  setSuccessToast,
  usageCounts,
  paymentMode = "total_price",
  lang = "fr",
  t,
  onWorkspaceActiveChange,
  isOdontogramOpen = true,
  onToggleOdontogram,
  onCloseOdontogram,
  onMinimize,
  isOverlayHidden = false,
  lockedDoctorName = null,
}) => {
  const { receptionSettings: liveReceptionSettings } = useSettings();
  const { registeredDoctors, publicDoctors, currentDoctor, currentUser, loginRole } = useAuth();
  const performingDoctorInfo = useMemo(
    () =>
      role === "nurse"
        ? null
        : resolvePerformingDoctor(currentDoctor, currentUser, loginRole, registeredDoctors),
    [role, currentDoctor, currentUser, loginRole, registeredDoctors],
  );
  const stampNewTreatmentDoctor = useCallback(
    (tx: Treatment): Treatment => {
      if (tx.doctor || !performingDoctorInfo) return tx;
      return {
        ...tx,
        doctor: performingDoctorInfo.doctor,
        ...(performingDoctorInfo.doctorId ? { doctorId: performingDoctorInfo.doctorId } : {}),
      };
    },
    [performingDoctorInfo],
  );
  const promptWorkspacePerformingDoctor = useMemo(
    () =>
      shouldPromptPerformingDoctor({
        patientDoctor: patient?.doctor,
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors,
        publicDoctors,
        lockedDoctorName,
        role,
      }),
    [
      patient?.doctor,
      currentDoctor,
      currentUser,
      loginRole,
      registeredDoctors,
      publicDoctors,
      lockedDoctorName,
      role,
    ],
  );
  const doctorOptions = useMemo(() => {
    const list = getVisibleDoctorOptions(registeredDoctors, publicDoctors);
    if (lockedDoctorName) {
      const matched = list.filter((doc) => matchesDoctorFilter(doc.name, lockedDoctorName));
      return matched.length > 0 ? matched : list.slice(0, 0);
    }
    return list;
  }, [registeredDoctors, publicDoctors, lockedDoctorName]);
  const appTranslation = getTranslation(lang as any).app;
  const isRtl = lang === "ar";
  const currency = useCurrency(lang);
  let paymentCollector = liveReceptionSettings?.paymentCollector || settings?.paymentCollector || "nurse";
  try {
    if (!liveReceptionSettings?.paymentCollector && !settings?.paymentCollector) {
      const saved = localStorage.getItem("receptionSettings");
      if (saved) {
        paymentCollector = JSON.parse(saved).paymentCollector || "nurse";
      }
    }
  } catch (e) {}

  const isAudioFlagEnabled = (key: "enableDebtAlert" | "enableDiseaseAlert"): boolean => {
    const isEnabledValue = (val: unknown) =>
      val !== false && val !== "false" && val !== 0 && val !== "0";
    if (liveReceptionSettings?.audioSettings && key in liveReceptionSettings.audioSettings) {
      return isEnabledValue((liveReceptionSettings.audioSettings as any)[key]);
    }
    if (settings?.audioSettings && key in settings.audioSettings) {
      return isEnabledValue(settings.audioSettings[key]);
    }
    try {
      const raw = localStorage.getItem("receptionSettings");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.audioSettings && key in parsed.audioSettings) {
          return isEnabledValue(parsed.audioSettings[key]);
        }
      }
    } catch {}
    return true;
  };
  const [viewportSize, setViewportSize] = useState({
    width: typeof window !== "undefined" ? window.innerWidth : 1024,
    height: typeof window !== "undefined" ? window.innerHeight : 768,
  });

  useEffect(() => {
    const handleResize = () => {
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const isDraggingFloatingBubbleRef = useRef(false);
  const hasDroppedInZoneRef = useRef(false);
  const [showDossierActs, setShowDossierActs] = useState(true);
  const [selectedDossierActType, setSelectedDossierActType] = useState<string | null>(null);
  const [showMotifOptionsInSidebar, setShowMotifOptionsInSidebar] = useState(false);
  const [selectedToothInWorkspace, setSelectedToothInWorkspace] = useState<string | null>(null);
  const [localPatient, setLocalPatient] = useState<Patient>(
    patient || ({} as Patient),
  );
  useEffect(() => {
    if (patient) {
      setLocalPatient(patient);
    }
  }, [patient]);
  const currentPatient = localPatient || patient;
  const isFemalePatient = useMemo(() => {
    const g = String(currentPatient?.gender || localPatient?.gender || patient?.gender || '').toLowerCase();
    return g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f' || g === 'أنثى';
  }, [currentPatient?.gender, localPatient?.gender, patient?.gender]);
  const resolvedColorTheme = normalizeAppColorTheme(liveReceptionSettings?.interfaceConfig?.doctor?.appColorTheme || settings?.interfaceConfig?.doctor?.appColorTheme);
  const appTheme = APP_THEME_PALETTES[resolvedColorTheme];
  const genderPalette = getDossierGenderPalette(resolvedColorTheme, isFemalePatient);
  const [isAbsenceMode, setIsAbsenceMode] = useState(false);
  const [isOrientationMode, setIsOrientationMode] = useState(false);
  const [_showOrientationTitles, setShowOrientationTitles] = useState(false);
  const [isCertificatMode, setIsCertificatMode] = useState(false);
  const [_showCertificatTitles, setShowCertificatTitles] = useState(false);
  const [isAnalyseMode, setIsAnalyseMode] = useState(false);
  const [isRadioMode, setIsRadioMode] = useState(false);
  const [isPrescriptionMode, setIsPrescriptionMode] = useState(false);
  const isAnyDocMode =
    isPrescriptionMode ||
    isRadioMode ||
    isAnalyseMode ||
    isOrientationMode ||
    isCertificatMode ||
    isAbsenceMode;

  const docState = usePrintableDocumentState({
    patient: currentPatient,
    isPrescriptionMode,
    isRadioMode,
    isAnalyseMode,
    isOrientationMode,
    isCertificatMode,
    isAbsenceMode,
    setSuccessToast,
  });
  const [_isDocumentFlipped, setIsDocumentFlipped] = useState(false);
  const [docHeader, _setDocHeader] = useState(
    () => localStorage.getItem("docHeader") || "AL YAKEEN DENTAL",
  );
  const [docSubHeader, _setDocSubHeader] = useState(
    () => localStorage.getItem("docSubHeader") || "Cabinet Dentaire Spécialisé",
  );
  const [docFooter, _setDocFooter] = useState(
    () =>
      localStorage.getItem("docFooter") ||
      "Cité 500 Logements, Batiment B\nTipaza, Algérie | Tél: 0550 00 00 00",
  );
  const [docHeaderImage, _setDocHeaderImage] = useState(
    () => localStorage.getItem("docHeaderImage") || "",
  );
  const [docFooterImage, _setDocFooterImage] = useState(
    () => localStorage.getItem("docFooterImage") || "",
  );
  const [docDoctorName, _setDocDoctorName] = useState(
    () => localStorage.getItem("docDoctorName") || "[docteur]",
  );
  const [isDocumentBackFlipped, setIsDocumentBackFlipped] = useState(false);
  const [_docBackContent, setDocBackContent] = useState("");

  useEffect(() => {
    localStorage.setItem("docHeader", docHeader);
    localStorage.setItem("docSubHeader", docSubHeader);
    localStorage.setItem("docFooter", docFooter);
    localStorage.setItem("docHeaderImage", docHeaderImage);
    localStorage.setItem("docFooterImage", docFooterImage);
    localStorage.setItem("docDoctorName", docDoctorName);
  }, [
    docHeader,
    docSubHeader,
    docFooter,
    docHeaderImage,
    docFooterImage,
    docDoctorName,
  ]);

  const [_orientationTitle, _setOrientationTitle] = useState("");
  const [_orientationContent, _setOrientationContent] = useState("");
  const [_certificatTitle, _setCertificatTitle] = useState("");
  const [_certificatContent, _setCertificatContent] = useState("");
  const [_radioTitle, _setRadioTitle] = useState("");
  const [_analyseTitle, _setAnalyseTitle] = useState("");
  const [_selectedAnalyses, _setSelectedAnalyses] = useState<string[]>([]);
  const [_selectedRadios, _setSelectedRadios] = useState<string[]>([]);
  const [referralPresets, setReferralPresets] = useState<
    { id: string; title: string; content: string }[]
  >(() => {
    const saved = localStorage.getItem("referralPresets");
    try {
      const savedData = saved ? JSON.parse(saved) : [];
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
          content: `Cher Confrère,

Je reçois ce jour M./Mme [Nom du Patient] présentant un diabète [Type I / Type II].

Souhaitant réaliser des soins invasifs, je souhaiterais connaître son dernier taux d'hémoglobine glyquée (HbA1c) ainsi que vos recommandations pour la prise en charge antibiotique et la gestion de son traitement antidiabétique.

Cordialement,`,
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
            "Je vous adresse ce patient pour un bilan orthodontique approfondي et une éventuelle prise en charge ODF.",
        },
        {
          id: "ref6",
          title: "Traitement Endodontique",
          content:
            "Je vous adresse ce patient pour une prise en charge endodontique spécialisée de la dent n° [Dents] pour les motifs suivants : (Anatomie canalaire complexe / Reprise de traitement endodontique / Présence d'une lésion péri-apicale / Instrument fracturé intricanalaire / Canaux calcifiés / Perforation radiculaire ou du plancher / Nécessité d'une chirurgie endodontique). Merci de votre collaboration confraternelle.",
        },
      ];

      const merged = Array.isArray(savedData) ? [...savedData] : [];
      defaults.forEach((def) => {
        const index = merged.findIndex((p) => p.id === def.id);
        if (index !== -1) {
          merged[index] = def;
        } else {
          merged.push(def);
        }
      });
      return merged;
    } catch {
      return [];
    }
  });
  const [reportPresets, setReportPresets] = useState<
    { id: string; title: string; content: string }[]
  >(() => {
    const saved = localStorage.getItem("reportPresets");
    const defaults = [
      {
        id: "report-1",
        title: "Rapport Médical",
        content: `RAPPORT MÉDICAL

Je soussigné, Docteur [docteur], Chirurgien-Dentiste, certifie avoir examiné ce jour, M./Mme [Nom du Patient].

Détails cliniques :
- 
- 

Conclusion :
- 

Fait pour servir et valoir ce que de droit.`,
      },
      {
        id: "cert-1",
        title: "Certificat Médical",
        content: `CERTIFICAT MÉDICAL

Je soussigné, Docteur [docteur], Chirurgien-Dentiste, certifie que l'état de santé de M./Mme [Nom du Patient] nécessite :

- 
- 

Fait pour servir et valoir ce que de droit.`,
      },
      {
        id: "cr-1",
        title: "Compte Rendu",
        content: `COMPTE RENDU CLINIQUE

Patient : [Nom du Patient]
Date : ${new Date().toLocaleDateString("fr-FR")}

Observations :
- 

Interventions pratiquées :
- 

Recommandations :
- `,
      },
      {
        id: "agression-1",
        title: "Certificat d'agression",
        content: `CERTIFICAT MÉDICAL DE CONSTATATION

Je soussigné, Docteur [docteur], Chirurgien-Dentiste, certifie avoir examiné ce jour, M./Mme [Nom du Patient].

L'intéressé(e) déclare avoir été victime d'une agression physique le [Détails de la date].

L'examen de la sphère oro-faciale révèle les lésions suivantes :
- 
- 

Ces constatations cliniques apparaissent compatibles avec les faits relatés par le patient.

Certificat établi pour servir et valoir ce que de droit.`,
      },
      {
        id: "non-foyer-1",
        title:
          lang === "ar"
            ? "شهادة خلو من بؤر العدوى"
            : "Certificat de non-foyer infectieux",
        content:
          lang === "ar"
            ? `أنا الموقع أدناه الدكتور: [docteur]
أشهد أنني فحصت المعني بالأمر
والذي لا يعاني من بؤر عدوى معلنة أو كامنة.`
            : `JE SOUSIGNE DR: [docteur]
CERTIFIE AVOIR EXAMINE LE SUS NOMMÉ
QUI NE PRÉSENTE PAS DE FOYERS INFECTIEUX DÉCLARÉS NI LATENTS.`,
      },
    ];

    try {
      const parsed = saved ? JSON.parse(saved) : [];

      // Filter out removed preset
      const filteredParsed = Array.isArray(parsed)
        ? parsed.filter(
            (p) =>
              p.title !== "Examen Radiologique" &&
              p.id !== "2" &&
              p.id !== "gyneco-1" &&
              p.id !== "99",
          )
        : [];

      if (filteredParsed.length === 0) return defaults;

      const merged = [...filteredParsed];
      defaults.forEach((def) => {
        if (!merged.some((p) => p.id === def.id)) {
          merged.push(def);
        }
      });
      return merged;
    } catch {
      return defaults;
    }
  });
  const [absencePresets, setAbsencePresets] = useState<
    { id: string; title: string; content: string }[]
  >(() => {
    const saved = localStorage.getItem("absencePresets");
    try {
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [_absenceTitle, setAbsenceTitle] = useState("");
  const [_absenceContent, _setAbsenceContent] = useState("");
  const [_absenceDays, _setAbsenceDays] = useState("1");
  const [_absenceStartDate, _setAbsenceStartDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [_orientationPrescriptionRows, _setOrientationPrescriptionRows] =
    useState<any[]>([{ medicine: "", dosage: "", duration: "" }]);
  const [_certificatPrescriptionRows, _setCertificatPrescriptionRows] = useState<
    any[]
  >([{ medicine: "", dosage: "", duration: "" }]);
  const [_prescriptionModeRows, _setPrescriptionModeRows] = useState<any[]>([
    { medicine: "", dosage: "", duration: "" },
  ]);
  const [_medSearch, _setMedSearch] = useState("");

  // Context Menu State
  const [presetContextMenu, setPresetContextMenu] = useState<{
    x: number;
    y: number;
    presetId: string;
    type: "referral" | "report" | "absence";
  } | null>(null);
  const [isOtherSpecialtyOpen, setIsOtherSpecialtyOpen] = useState(false);
  const [otherSpecialtyMenuPos, setOtherSpecialtyMenuPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const otherSpecialtyDesktopBtnRef = useRef<HTMLButtonElement | null>(null);
  const otherSpecialtyMobileBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!isOtherSpecialtyOpen) return;
    const handleCloseMenu = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("[data-other-specialty-menu]") ||
        target?.closest("[data-other-specialty-trigger]")
      ) {
        return;
      }
      setIsOtherSpecialtyOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOtherSpecialtyOpen(false);
    };
    const handleScrollOrResize = () => {
      setIsOtherSpecialtyOpen(false);
    };
    document.addEventListener("mousedown", handleCloseMenu);
    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScrollOrResize, true);
    window.addEventListener("resize", handleScrollOrResize);
    return () => {
      document.removeEventListener("mousedown", handleCloseMenu);
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScrollOrResize, true);
      window.removeEventListener("resize", handleScrollOrResize);
    };
  }, [isOtherSpecialtyOpen]);

  const [_allMeds] = useState(() => {
    try {
      const saved = localStorage.getItem("medicines");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "1", name: "Paracetamol 1g" },
      { id: "2", name: "Amoxicilline 1g" },
      { id: "3", name: "Clamoxyl 1g" },
      { id: "4", name: "Augmentin 1g" },
      { id: "5", name: "Flagyl 500mg" },
      { id: "6", name: "Ibuprofène 400mg" },
      { id: "7", name: "Solupred 20mg" },
      { id: "8", name: "Eludril" },
    ];
  });
  const [_isShowingOrdonnancePresets, setIsShowingOrdonnancePresets] =
    useState(false);
  const [_isShowingOrientationPresets, _setIsShowingOrientationPresets] =
    useState(false);
  const [ordonnancePresets, _setOrdonnancePresets] = useState<
    { id: string; title: string; rows: any[] }[]
  >(() => {
    const saved = localStorage.getItem("ordonnancePresets");
    try {
      return saved
        ? JSON.parse(saved)
        : [
            {
              id: "1",
              title: "Ordonnance Standard 1",
              rows: [
                {
                  medicine: "Amoxicilline 1g",
                  dosage: "1 gélule 2 fois/jour",
                  duration: "7 jours",
                },
                {
                  medicine: "Paracétamol 1g",
                  dosage: "1 comprimé toutes les 6h",
                  duration: "5 jours",
                },
              ],
            },
            {
              id: "2",
              title: "Ordonnance Standard 2",
              rows: [
                {
                  medicine: "Ibuprofène 400mg",
                  dosage: "1 comprimé 3 fois/jour",
                  duration: "5 jours",
                },
                {
                  medicine: "Eludril",
                  dosage: "Bain de bouche 3 fois/jour",
                  duration: "10 jours",
                },
              ],
            },
          ];
    } catch {
      return [];
    }
  });
  const [_currentOrdonnancePresetIdx, _setCurrentOrdonnancePresetIdx] =
    useState(0);

  useEffect(() => {
    localStorage.setItem(
      "ordonnancePresets",
      JSON.stringify(ordonnancePresets),
    );
  }, [ordonnancePresets]);

  useEffect(() => {
    localStorage.setItem("referralPresets", JSON.stringify(referralPresets));
  }, [referralPresets]);

  useEffect(() => {
    localStorage.setItem("reportPresets", JSON.stringify(reportPresets));
  }, [reportPresets]);

  useEffect(() => {
    localStorage.setItem("absencePresets", JSON.stringify(absencePresets));
  }, [absencePresets]);


  const [activeDossierTab, setActiveDossierTab] = useState<
    | "treatments"
    | "appointments"
    | "odontogram"
    | "prescriptions"
    | "parodontologie"
    | "prothese"
    | "orthodontie"
    | "esthetique"
    | "autreActeGeneral"
    | "credit"
  >("odontogram");
  const [isMobileOdontogramOpen, setIsMobileOdontogramOpen] = useState(false);

  const [selectedOdontogramTooth, setSelectedOdontogramTooth] = useState<string | null>(null);
  const [ordonnanceTargetTooth, setOrdonnanceTargetTooth] = useState<string | null>(null);
  const [restoredOdontogramTooth, setRestoredOdontogramTooth] = useState<string | null>(null);
  const [restoredOdontogramToothSeq, setRestoredOdontogramToothSeq] = useState(0);
  const [initialProtheseTab, setInitialProtheseTab] = useState<string | null>(null);
  const [initialProtheseTabSeq, setInitialProtheseTabSeq] = useState(0);
  const [isCardCreditVersementOpen, setIsCardCreditVersementOpen] = useState(false);

  useEffect(() => {
    setActiveDossierTab("odontogram");
    setIsMobileOdontogramOpen(false);
    setSelectedOdontogramTooth(null);
    setOrdonnanceTargetTooth(null);
    setRestoredOdontogramTooth(null);
    setRestoredOdontogramToothSeq(0);
    setInitialProtheseTab(null);
    setIsCardCreditVersementOpen(false);
    setShowAllDetails(false);
  }, [patient?.id, isOdontogramOpen]);

  useEffect(() => {
    if (activeDossierTab !== "odontogram") {
      setSelectedOdontogramTooth(null);
      setRestoredOdontogramTooth(null);
      setIsMobileOdontogramOpen(false);
    }
    if (activeDossierTab !== "prothese") {
      setInitialProtheseTab(null);
    }
    if (activeDossierTab !== "odontogram" && activeDossierTab !== "treatments") {
      setShowAllDetails(false);
    }
  }, [activeDossierTab]);

  // Entertainment & AI States
  const [showEntertainment, setShowEntertainment] = useState(false);
  const [videoWhiteBg, setVideoWhiteBg] = useState(false);
  const [_activeEntertainmentTab, _setActiveEntertainmentTab] = useState<
    "video" | "cctv" | "ai"
  >("video");
  const [videoUrl, setVideoUrl] = useState("");
  const [isLocalVideo, setIsLocalVideo] = useState(false);
  const [isAudio, setIsAudio] = useState(false);
  const [selectedMediaName, setSelectedMediaName] = useState("");
  const [mediaError, setMediaError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileVideo = (
    e: React.ChangeEvent<HTMLInputElement> | React.DragEvent,
  ) => {
    let file: File | null = null;
    if ("files" in e.target && e.target.files && e.target.files[0]) {
      file = e.target.files[0];
    } else if (
      "dataTransfer" in e &&
      e.dataTransfer.files &&
      e.dataTransfer.files[0]
    ) {
      file = e.dataTransfer.files[0];
    }

    if (file) {
      setMediaError(null);
      // Validate format - expanded to support virtually all video & audio formats including avi
      const supportedExtensions = [
        "mp4",
        "mkv",
        "avi",
        "webm",
        "mov",
        "wmv",
        "flv",
        "3gp",
        "mpg",
        "mpeg",
        "asf",
        "mp3",
        "wav",
        "ogg",
        "m4a",
        "aac",
        "flac",
        "opus",
        "wma",
        "amr",
      ];
      const fileExtension = file.name.split(".").pop()?.toLowerCase();

      if (!fileExtension || !supportedExtensions.includes(fileExtension)) {
        if (setSuccessToast) {
          setSuccessToast({
            show: true,
            message:
              lang === "ar"
                ? "صيغة غير مدعومة. يرجى استخدام MP4, MKV, AVI, WebM"
                : "Format non supporté. formats suggérés: MP4, MKV, AVI, WebM",
            type: "warning",
          });
        }
        return;
      }

      const audioExtensions = [
        "mp3",
        "wav",
        "ogg",
        "m4a",
        "aac",
        "flac",
        "opus",
        "wma",
        "amr",
      ];
      const isAudioFile = audioExtensions.includes(fileExtension || "");
      setIsAudio(isAudioFile);
      setSelectedMediaName(file.name);

      const url = URL.createObjectURL(file);
      setVideoUrl(url);
      setIsLocalVideo(true);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? isAudioFile
                ? "تم تحميل الصوت بنجاح"
                : "تم تحميل الفيديو بنجاح (avi/mp4/mkv)"
              : isAudioFile
                ? "Audio chargé avec succès"
                : "Médias chargé avec succès (avi/mp4/mkv)",
          type: "success",
        });
      }
    }
  };
  const [_cctvFrame, _setCctvFrame] = useState(0);
  const [isAiAnalyzing, setIsAiAnalyzing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState("");
  const [showAiPanel, setShowAiPanel] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [notesContent, setNotesContent] = useState("");
  const [treatments, setTreatments] = useState<Treatment[]>([]);
  const [recentSoinSession, setRecentSoinSession] = useState<Treatment | null>(null);
  const [recentSoinSessions, setRecentSoinSessions] = useState<Treatment[]>([]);
  const [_showQuickActionConfirm, _setShowQuickActionConfirm] = useState(false);
  const [manualFlipState, setManualFlipState] = useState<boolean | null>(null);
  const [dossierMotifConsultation, setDossierMotifConsultation] = useState("");
  const [originalMotif, setOriginalMotif] = useState("");
  const [tempDossierMotifConsultation, setTempDossierMotifConsultation] = useState("");

  useEffect(() => {
    if (showMotifOptionsInSidebar) {
      setOriginalMotif(dossierMotifConsultation || "");
      setTempDossierMotifConsultation(dossierMotifConsultation || "");
    }
  }, [showMotifOptionsInSidebar, dossierMotifConsultation]);

  useEffect(() => {
    setManualFlipState(null);
  }, [selectedToothInWorkspace]);

  const toothSessions = useMemo(() => {
    if (!selectedToothInWorkspace) return [];
    const combined = [...treatments, ...recentSoinSessions];
    const unique = combined.reduce((acc: Treatment[], current) => {
      const isForTooth = current.toothNumber && current.toothNumber.includes(selectedToothInWorkspace);
      if (!isForTooth) return acc;
      const hasAlready = acc.some((item) => item.id && item.id === current.id);
      if (!hasAlready) {
        acc.push(current);
      }
      return acc;
    }, []);
    return unique.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [selectedToothInWorkspace, treatments, recentSoinSessions]);

  const _treatedTeethList = useMemo(() => {
    const combined = [...treatments, ...recentSoinSessions];
    const teethSet = new Set<string>();
    combined.forEach((t) => {
      const tn = t.toothNumber as any;
      if (tn) {
        if (Array.isArray(tn)) {
          tn.forEach((tooth: any) => {
            if (typeof tooth === "string") {
              const clean = tooth.trim();
              if (clean && !isNaN(Number(clean))) teethSet.add(clean);
            } else if (typeof tooth === "number") {
              teethSet.add(String(tooth));
            }
          });
        } else if (typeof tn === "string") {
          tn.split(",").forEach((tooth: string) => {
            const clean = tooth.trim();
            if (clean && !isNaN(Number(clean))) teethSet.add(clean);
          });
        }
      }
    });
    // Sort teeth numerically
    return Array.from(teethSet).sort((a, b) => {
      const na = parseInt(a, 10);
      const nb = parseInt(b, 10);
      return na - nb;
    });
  }, [treatments, recentSoinSessions]);

  useEffect(() => {
    if (selectedToothInWorkspace) {
      const lastSessionWithMotif = toothSessions.find((s) => s.motifConsultation);
      if (lastSessionWithMotif) {
        setDossierMotifConsultation(lastSessionWithMotif.motifConsultation || "");
      } else {
        setDossierMotifConsultation("");
      }
    } else {
      setDossierMotifConsultation("");
    }
  }, [selectedToothInWorkspace, toothSessions]);

  const [activeQuickAction, _setActiveQuickAction] = useState<string | null>(
    null,
  );
  const [_quickActionGlobalPrice, setQuickActionGlobalPrice] = useState<
    number | ""
  >("");
  const [_quickActionPrice, setQuickActionPrice] = useState<number | "">("");
  const [_quickActionPaid, setQuickActionPaid] = useState<number | "">("");
  const [_quickActionTab, _setQuickActionTab] = useState<
    "traitement" | "consultation" | "detartrage"
  >("traitement");
  const [_confirmingActions, _setConfirmingActions] = useState<
    { tooth: string; type: string; surfaces?: string[] }[]
  >([]);
  const [_quickActionInitialPayment, _setQuickActionInitialPayment] = useState({
    price: 0,
    paid: 0,
  });
  const [showMedicalBanner, setShowMedicalBanner] = useState(false);
  const [showMedicationBanner, setShowMedicationBanner] = useState(false);
  const [statusMenuTreatmentItems, setStatusMenuTreatmentItems] = useState<
    Treatment[] | null
  >(null);
  const [statusMenuAnchor, setStatusMenuAnchor] = useState<DOMRect | null>(
    null,
  );
  const [activeProtocolIds, setActiveProtocolIds] = useState<string[]>([]);
  const [expandedProtocols, setExpandedProtocols] = useState<string[]>([]);

  const _handlePrintLocal = () => {
    if (isDocumentBackFlipped) {
      printElement("printable-back");
      return;
    }
    if (isPrescriptionMode) printElement("printable-prescription", { format: "A5", orientation: "portrait", title: "Ordonnance" });
    else if (isRadioMode) printElement("printable-radio", { format: "A5", orientation: "portrait", title: "Demande_Radio" });
    else if (isAnalyseMode) printElement("printable-analyse", { format: "A5", orientation: "portrait", title: "Bilan_Biologique" });
    else if (isOrientationMode || isCertificatMode)
      printElement("printable-orientation", { format: "A5", orientation: "portrait", title: isOrientationMode ? "Orientation" : "Certificat_Medical" });
    else if (isAbsenceMode) printElement("printable-absence", { format: "A5", orientation: "portrait", title: "Justification_Absence" });
    else window.print();
  };
  const [contextMenu, setContextMenu] = useState<{
    x: number;
    y: number;
    app: Appointment;
  } | null>(null);
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type?: "danger" | "warning" | "info";
    isAlert?: boolean;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  const showConfirm = (
    title: string,
    message: string,
    onConfirm: () => void,
    type: "danger" | "warning" | "info" = "danger",
    isAlert: boolean = false,
  ) => {
    setConfirmDialog({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
      },
      type,
      isAlert,
    });
  };

  const showAlert = (
    title: string,
    message: string,
    type: "danger" | "warning" | "info" = "info",
  ) => {
    showConfirm(title, message, () => {}, type, true);
  };

  const handleContextAction = (
    action: "cancel" | "move" | "confirm" | "delete" | "edit",
  ) => {
    if (!contextMenu) return;
    const app = contextMenu.app;
    const app_id = app.id || (app as any).id;

    setContextMenu(null);

    setTimeout(() => {
      if (action === "cancel") {
        const patientName = app.patientName || (app as any).full_name || "";
        const title = "Annuler le RDV";
        const confirmMsg = `Annuler le rendez-vous de ${patientName} ?`;

        showConfirm(title, confirmMsg, () => {
          onUpdateAppointment?.({ ...app, id: app_id, status: "cancelled" });
          setAllAppointments((prev) =>
            prev.map((a) =>
              String(a.id) === String(app_id)
                ? { ...a, status: "cancelled" }
                : a,
            ),
          );
        });
      } else if (action === "delete") {
        const patientName = app.patientName || (app as any).full_name || "";
        const title = "Supprimer le RDV";
        const confirmMsg = `Supprimer définitivement le rendez-vous de ${patientName} ?`;

        showConfirm(title, confirmMsg, () => {
          if (onDeleteAppointment && app_id) {
            onDeleteAppointment(String(app_id));
            setAllAppointments((prev) =>
              prev.filter((a) => String(a.id) !== String(app_id)),
            );
          }
        });
      } else if (action === "move") {
        onOpenCalendar?.(app, true);
      } else if (action === "edit") {
        onOpenCalendar?.(app, false, true);
      } else if (action === "confirm") {
        onUpdateAppointment?.({ ...app, id: app_id, status: "confirmed" });
        setAllAppointments((prev) =>
          prev.map((a) =>
            String(a.id) === String(app_id) ? { ...a, status: "confirmed" } : a,
          ),
        );
      }
    }, 50);
  };
  const [_showNextActions, setShowNextActions] = useState(false);
  const [_showGlobalPaymentModal, setShowGlobalPaymentModal] = useState(false);
  const [globalPaymentAmount, setGlobalPaymentAmount] = useState<number | "">(
    "",
  );
  const [isSubmittingGlobalPayment, setIsSubmittingGlobalPayment] =
    useState(false);
  const [globalPaymentMethod, _setGlobalPaymentMethod] = useState<
    "cash" | "card" | "check" | "wallet" | "other"
  >("cash");
  const bannerTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const debtAlertPlayedRef = useRef<string | null>(null);
  const debtAlertTimeoutRef = useRef<any>(null);
  const searchRequestId = useRef(0);
  const touchTimerRef = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActive = useRef(false);

  const [isCustomizingForm, setIsCustomizingForm] = useState(false);
  const [customization, setCustomization] = useState<FormCustomization>(() => {
    const isV2Migrated = localStorage.getItem("patient_form_defaults_v2") === "1";
    const saved = localStorage.getItem("patient_form_customization");
    const defaults: FormCustomization = {
      nameFormat: "full",
      birthFormat: "year",
      genderStyle: "binary",
      hiddenGenders: [],
      showMedicalAlerts: true,
      showMedication: true,
      showGeneralInfo: true,
      showDoctorSelection: true,
      showReason: true,
      showAddress: true,
    };
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!isV2Migrated) {
          localStorage.setItem("patient_form_defaults_v2", "1");
          return { ...defaults, ...parsed, nameFormat: "full", birthFormat: "year" };
        }
        return { ...defaults, ...parsed };
      } catch {
        // ignore JSON parse error
      }
    }
    if (!isV2Migrated) {
      localStorage.setItem("patient_form_defaults_v2", "1");
    }
    return defaults;
  });

  useEffect(() => {
    localStorage.setItem(
      "patient_form_customization",
      JSON.stringify(customization),
    );
  }, [customization]);

  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "patient_form_customization" && e.newValue) {
        setCustomization(JSON.parse(e.newValue));
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

  useEffect(() => {
    const handleUpdateEvent = async () => {
      if (patient?.id) {
        try {
          const res = await fetch(`/api/treatments?t=${Date.now()}`);
          if (res.ok) {
            const all = await res.json();
            const patientTreatments = Array.from(
              new Map(
                all
                  .filter((t: any) => String(t.patientId) === String(patient.id))
                  .map((t: any) => [String(t.id), t]),
              ).values(),
            ) as Treatment[];
            setTreatments((prev) => {
              const serverIds = new Set(
                patientTreatments.map((t: any) => String(t.id)),
              );
              const pending = prev.filter(
                (p) => !serverIds.has(String(p.id)),
              );
              return [...pending, ...patientTreatments];
            });
            return;
          }
        } catch (e) {}

        const rawData = (await storage.getPatientTreatments(patient.id)) || [];
        const data = Array.from(
          new Map(rawData.map((t: any) => [String(t.id), t])).values(),
        ) as Treatment[];
        setTreatments((prev) => {
          const incomingIds = new Set(
            data.map((t: any) => String(t.id)),
          );
          const pending = prev.filter(
            (p) => !incomingIds.has(String(p.id)),
          );
          return [...pending, ...data];
        });
      }
    };
    window.addEventListener("update-treatments", handleUpdateEvent);
    return () =>
      window.removeEventListener("update-treatments", handleUpdateEvent);
  }, [patient?.id, storage]);

  // Synchroniser les séances de soin récentes avec les traitements actuels pour retirer immédiatement les actes supprimés
  useEffect(() => {
    if (treatments.length === 0 && recentSoinSessions.length === 0) return;
    const treatmentIds = new Set(treatments.map((t) => String(t.id)));
    setRecentSoinSessions((prev) => {
      const filtered = prev.filter((item) => treatmentIds.has(String(item.id)));
      if (filtered.length !== prev.length) {
        return filtered;
      }
      return prev;
    });
  }, [treatments]);

  const _startLongPress = (
    e: React.TouchEvent | React.MouseEvent,
    app: Appointment,
  ) => {
    const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
    const clientY = "touches" in e ? e.touches[0].clientY : e.clientY;

    if (touchTimerRef.current) clearTimeout(touchTimerRef.current);

    isLongPressActive.current = false;
    touchTimerRef.current = setTimeout(() => {
      setContextMenu({ x: clientX, y: clientY, app });
      isLongPressActive.current = true;
      touchTimerRef.current = null;
      if ("vibrate" in navigator) {
        navigator.vibrate(50);
      }
    }, 600);
  };

  const _cancelLongPress = () => {
    if (touchTimerRef.current) {
      clearTimeout(touchTimerRef.current);
      touchTimerRef.current = null;
    }
  };

  // Sound alert on open
  useEffect(() => {
    if (showMedicalBanner || showMedicationBanner) {
      const audio = new Audio(
        "https://assets.mixkit.co/active_storage/sfx/2358/2358-preview.mp3",
      );
      audio.volume = 0.4;
      audio.play().catch((e) => {
        if (e.name === "NotAllowedError") {
          console.warn(
            "Autoplay blocked: user hasn't interacted with document yet.",
          );
        } else {
          console.warn("Audio play failed", e);
        }
      });
    }
  }, [showMedicalBanner, showMedicationBanner]); // Re-trigger if banner is toggled back on

  // Text-To-Speech translation alert in French/Arabic when opening a patient dossier with a medical alert
  useEffect(() => {
    let cancelled = false;
    if (patient?.id && isAudioFlagEnabled("enableDiseaseAlert")) {
      const hasRealContent = (val: any): boolean => {
        if (!val) return false;
        if (typeof val === "string") {
          const s = val.trim().toLowerCase();
          return (
            s !== "" &&
            s !== "aucun" &&
            s !== "néant" &&
            s !== "neant" &&
            s !== "none" &&
            s !== "[]" &&
            s !== "null" &&
            s !== "undefined" &&
            s !== "pas d'antécédents" &&
            s !== "sans antécédents" &&
            s !== "لا يوجد" &&
            s !== "لايوجد"
          );
        }
        if (Array.isArray(val)) {
          return val.some((item) => hasRealContent(item));
        }
        return false;
      };

      const hasAlertsList =
        hasRealContent((patient as any).medical_alerts) ||
        hasRealContent(patient.medicalAlerts) ||
        hasRealContent(patient.generalHealth) ||
        hasRealContent((patient as any).general_health) ||
        hasRealContent((patient as any).current_medication) ||
        hasRealContent(patient.currentMedication);

      if (hasAlertsList) {
        if (typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();

          const isAr = lang === "ar";
          const speakAlert = () => {
            if (cancelled || !isAudioFlagEnabled("enableDiseaseAlert")) return;
            const phrase = isAr
              ? "انتبه، هذا المريض لديه مرض."
              : "Attention, ce patient a une maladie.";
            const utterance = new SpeechSynthesisUtterance(phrase);
            utterance.lang = isAr ? "ar-SA" : "fr-FR";
            utterance.rate = 0.95;
            const voices = window.speechSynthesis.getVoices();
            const preferredVoice = voices.find((v) =>
              v.lang.startsWith(isAr ? "ar" : "fr"),
            );
            if (preferredVoice) {
              utterance.voice = preferredVoice;
            }
            window.speechSynthesis.speak(utterance);
          };

          if (window.speechSynthesis.getVoices().length > 0) {
            speakAlert();
          } else {
            window.speechSynthesis.onvoiceschanged = () => {
              speakAlert();
              window.speechSynthesis.onvoiceschanged = null;
            };
          }
        }
      }
    }
    return () => {
      cancelled = true;
    };
  }, [
    patient?.id,
    lang,
    settings?.audioSettings?.enableDiseaseAlert,
    liveReceptionSettings?.audioSettings?.enableDiseaseAlert,
  ]);

  // Clear timeout if protocol is clicked
  useEffect(() => {
    if (activeProtocolIds.length > 0 && bannerTimeoutRef.current) {
      clearTimeout(bannerTimeoutRef.current);
      bannerTimeoutRef.current = null;
    }
  }, [activeProtocolIds]);
  const [editingProtocol, setEditingProtocol] = useState<Protocol | null>(null);
  const [customProtocols, setCustomProtocols] = useState<Protocol[]>(() => {
    const saved = localStorage.getItem("custom_medical_protocols");
    if (!saved) return DEFAULT_PROTOCOLS;

    // Merge saved with DEFAULT_PROTOCOLS to ensure new ones appear
    const savedProtocols: Protocol[] = JSON.parse(saved);
    const merged = [...savedProtocols];

    DEFAULT_PROTOCOLS.forEach((def) => {
      if (!merged.find((m) => m.id === def.id)) {
        merged.push(def);
      }
    });

    return merged;
  });

  const _getProtocolForAlert = (alert: string) => {
    if (!alert) return undefined;
    const cleanAlert = alert.toLowerCase().trim();
    const diseasesToSearch =
      diseaseList.length > 0 ? diseaseList : COMMON_DISEASES;
    const disease = diseasesToSearch.find(
      (d: any) =>
        (d.id && cleanAlert.includes(d.id.toLowerCase())) ||
        (d.ar && cleanAlert.includes(d.ar.toLowerCase())) ||
        (d.fr && cleanAlert.includes(d.fr.toLowerCase())) ||
        (d.en && cleanAlert.includes(d.en.toLowerCase())) ||
        (d.ar && d.ar.includes(cleanAlert)) ||
        (d.fr && d.fr.toLowerCase().includes(cleanAlert)),
    );

    if (disease) {
      return customProtocols.find((p) => p.id === disease.id);
    }

    return customProtocols.find((p) => p.name_fr === alert);
  };

  const totalODFDebt = useMemo(() => {
    return treatments
      .filter((t) => t.type === "orthodontie" && t.odfData)
      .reduce((acc, t) => {
        const total = t.odfData?.financial?.totalAgreement || t.price || 0;
        const _paid =
          t.odfData?.sessions?.reduce?.(
            (sAcc, s) => sAcc + (s.amount || 0),
            0,
          ) || 0;
        const advance = t.odfData?.financial?.advancePayment || t.paid || 0;
        const extraPaid =
          t.odfData?.financial?.installments?.reduce?.(
            (instAcc, inst) => instAcc + inst.amount,
            0,
          ) || 0;
        return acc + Math.max(0, total - (advance + extraPaid));
      }, 0);
  }, [treatments]);

  const handleScheduleWithAlert = () => {
    if (totalODFDebt > 0) {
      showAlert(
        lang === "ar" ? "تنبيه مالي" : "Alerte de Paiement",
        lang === "ar"
          ? `هذا المريض لديه ديون عالقة في ODF بقيمة ${totalODFDebt.toLocaleString()} ${currency}. يرجى تذكيره بالدفع.`
          : `Ce patient a une dette ODF en cours de ${totalODFDebt.toLocaleString()} ${currency}. Veuillez lui rappeler de régulariser sa situation.`,
        "warning",
      );
    }
    onScheduleAppointment?.();
  };

  // Replace references to onScheduleAppointment with handleScheduleWithAlert where appropriate

  const _handleCreateNewProtocol = (alertName: string) => {
    const newId = `custom_${Date.now()}`;
    const newP: Protocol = {
      id: newId,
      name_fr: alertName,
      content_fr: "",
    };
    const updated = [...customProtocols, newP];
    setCustomProtocols(updated);
    localStorage.setItem("custom_medical_protocols", JSON.stringify(updated));
    setEditingProtocol(newP);
    setActiveProtocolIds([newId]);
  };

  const handleSaveProtocol = () => {
    if (!editingProtocol) return;
    const updated = customProtocols.map((p) =>
      p.id === editingProtocol.id ? editingProtocol : p,
    );
    setCustomProtocols(updated);
    localStorage.setItem("custom_medical_protocols", JSON.stringify(updated));
    setEditingProtocol(null);
  };

  const handleResetProtocol = (id: string) => {
    const defaultP = DEFAULT_PROTOCOLS.find((p) => p.id === id);
    if (!defaultP) return;
    const updated = customProtocols.map((p) => (p.id === id ? defaultP : p));
    setCustomProtocols(updated);
    localStorage.setItem("custom_medical_protocols", JSON.stringify(updated));
    if (editingProtocol?.id === id) setEditingProtocol(defaultP);
  };
  const [viewPhotoUrl, setViewPhotoUrl] = useState<string | null>(null);
  const [viewPhotoGallery, setViewPhotoGallery] = useState<PatientPhoto[]>([]);
  const [viewPhotoIndex, setViewPhotoIndex] = useState<number>(-1);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!viewPhotoUrl || viewPhotoGallery.length <= 1) return;
      if (e.key === "ArrowLeft") {
        const nextIndex =
          (viewPhotoIndex - 1 + viewPhotoGallery.length) %
          viewPhotoGallery.length;
        setViewPhotoIndex(nextIndex);
        setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
      } else if (e.key === "ArrowRight") {
        const nextIndex = (viewPhotoIndex + 1) % viewPhotoGallery.length;
        setViewPhotoIndex(nextIndex);
        setViewPhotoUrl(viewPhotoGallery[nextIndex].url);
      } else if (e.key === "Escape") {
        setViewPhotoUrl(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [viewPhotoUrl, viewPhotoIndex, viewPhotoGallery]);

  const [sessionPhotos, setSessionPhotos] = useState<{
    photo1: string | null;
    photo2: string | null;
  }>({ photo1: null, photo2: null });

  const [sessionPhotoChoice, setSessionPhotoChoice] = useState<{
    treatmentId: string;
    index: 1 | 2;
    isNew: boolean;
  } | null>(null);

  const handleCapturePhoto = async (
    index: 1 | 2,
    captureType: "camera" | "upload" = "camera",
  ) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    if (captureType === "camera") {
      input.capture = "environment";
    }
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = async (event: any) => {
          const compressed = await compressImage(event.target.result);
          setSessionPhotos((prev) => ({
            ...prev,
            [`photo${index}`]: compressed,
          }));
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const [_sessionPhotoAction, setSessionPhotoAction] = useState<{
    treatmentId: string;
    index: 1 | 2;
    url: string;
  } | null>(null);

  const handleCaptureSessionPhoto = async (
    treatmentId: string,
    index: 1 | 2,
    captureType: "camera" | "upload",
  ) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    if (captureType === "camera") {
      input.capture = "environment";
    }
    input.onchange = (e: any) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = async (event: any) => {
          const photoUrl = await compressImage(event.target.result);
          const photoId = `session-${treatmentId}-${index}-${Date.now()}`;

          await storage.savePhoto({
            id: photoId,
            patientId: currentPatient.id,
            treatmentKey: treatmentId,
            type: `session_photo_${index}`,
            url: photoUrl,
            date: new Date().toISOString(),
          });

          setLoadedPhotoIds((prev) => new Set(prev).add(photoId));
          setRefreshKey((prev) => prev + 1);
          setSessionPhotoAction(null);
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  const [_refreshKey, setRefreshKey] = useState(0);

  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const [editingPaymentValue, setEditingPaymentValue] = useState<string>("");

  const handleSavePaymentEdit = async (payment: Treatment) => {
    if (!editingPaymentId) return;
    const newVal = Number(editingPaymentValue);
    if (isNaN(newVal)) {
      setEditingPaymentId(null);
      return;
    }

    try {
      const updated = { ...payment, paid: newVal };
      await storage.updateTreatment(updated);
      setTreatments((prev) =>
        prev.map((t) => (t.id === payment.id ? updated : t)),
      );
      setEditingPaymentId(null);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم تحديث مبلغ الدفع"
              : "Montant du paiement mis à jour",
          type: "success",
        });
      }
    } catch (error) {
      console.error("Failed to update payment:", error);
      setEditingPaymentId(null);
    }
  };

  const [photoContextMenu, setPhotoContextMenu] = useState<{
    x: number;
    y: number;
    photo: PatientPhoto;
    treatmentId: string;
    index: 1 | 2;
  } | null>(null);

  const [treatmentContextMenu, setTreatmentContextMenu] = useState<{
    x: number;
    y: number;
    treatment: Treatment;
  } | null>(null);

  const handleTreatmentContextMenu = (
    e: React.MouseEvent,
    treatment: Treatment,
  ) => {
    e.preventDefault();
    e.stopPropagation();
    setTreatmentContextMenu({
      x: e.clientX,
      y: e.clientY,
      treatment,
    });
  };

  const [loadedPhotoIds, setLoadedPhotoIds] = useState<Set<string>>(new Set());

  const togglePhotoLoaded = (photoId: string) => {
    setLoadedPhotoIds((prev) => {
      const next = new Set(prev);
      if (next.has(photoId)) next.delete(photoId);
      else next.add(photoId);
      return next;
    });
  };

  const renderSessionPhotoGallery = (treatmentId: string) => {
    if (!patient || !patient.id) return null;

    const isNew = treatmentId === "new";
    let photos: PatientPhoto[] = [];

    if (isNew) {
      if (sessionPhotos.photo1)
        photos.push({
          id: "new-p1",
          patientId: patient.id,
          type: "session_photo_1",
          url: sessionPhotos.photo1,
          date: new Date().toISOString(),
        });
      if (sessionPhotos.photo2)
        photos.push({
          id: "new-p2",
          patientId: patient.id,
          type: "session_photo_2",
          url: sessionPhotos.photo2,
          date: new Date().toISOString(),
        });
    } else {
      const allPhotos = storage.getPatientPhotos(patient.id) || [];
      photos = allPhotos
        .filter(
          (p) =>
            p.treatmentKey === treatmentId &&
            (p.type === "session_photo_1" ||
              p.type === "session_photo_2" ||
              p.type === "status"),
        )
        .sort((a, b) => (a.type || "").localeCompare(b.type || ""));
    }

    // handleTreatmentContextMenu moved above

    const handlePhotoClick = (photo: PatientPhoto) => {
      if (!loadedPhotoIds.has(photo.id)) {
        togglePhotoLoaded(photo.id);
      } else {
        const allPatientPhotos = storage.getPatientPhotos(patient.id) || [];
        // Include session photos if they are not yet saved
        const gallery = isNew
          ? [...photos, ...allPatientPhotos]
          : allPatientPhotos;
        setViewPhotoGallery(gallery);
        setViewPhotoIndex(gallery.findIndex((p) => p.id === photo.id));
        setViewPhotoUrl(photo.url);
      }
    };

    const handlePhotoContextMenu = (
      e: React.MouseEvent,
      photo: PatientPhoto,
      index: 1 | 2,
    ) => {
      e.preventDefault();
      e.stopPropagation();
      setPhotoContextMenu({
        x: e.clientX,
        y: e.clientY,
        photo,
        treatmentId,
        index,
      });
    };

    // handleTreatmentContextMenu moved above

    return (
      <div className="flex flex-col items-center justify-center py-2 h-full min-h-[100px]">
        <div className="relative flex flex-col items-center">
          {photos.map((p, idx) => {
            const photoIndex = ((p.type || "").endsWith("2") ? 2 : 1) as 1 | 2;
            return (
              <div
                key={p.id ? `photo-${p.id}-${idx}` : `photo-idx-${idx}`}
                className="relative group/photo overflow-hidden rounded-2xl border-2 border-white shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
                style={{
                  width: "85px",
                  height: "85px",
                  marginTop: idx === 0 ? "0" : "-65px",
                  zIndex: 20 - idx,
                  transform: `rotate(${idx === 0 ? "-3" : "3"}deg)`,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  handlePhotoClick(p);
                }}
                onContextMenu={(e) => handlePhotoContextMenu(e, p, photoIndex)}
              >
                {!loadedPhotoIds.has(p.id) ? (
                  <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center gap-1">
                    <ImageIcon size={24} className="text-blue-500" />
                    <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">
                      Click to load
                    </span>
                  </div>
                ) : (
                  <img
                    src={p.url}
                    className="w-full h-full object-cover"
                    alt="Session"
                  />
                )}
                <div className="absolute inset-0 bg-black/10 opacity-0 group-hover/photo:opacity-100 transition-opacity" />
              </div>
            );
          })}

          {photos.length < 2 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                // Find which index is missing
                const has1 = photos.some(
                  (p) =>
                    p.id === "new-p1" ||
                    p.type === "session_photo_1" ||
                    (p.type === "status" && photos.indexOf(p) === 0),
                );
                const missingIndex = (!has1 ? 1 : 2) as 1 | 2;

                setSessionPhotoChoice({
                  treatmentId,
                  index: missingIndex,
                  isNew,
                });
              }}
              className={`${photos.length === 0 ? "w-20 h-20" : "absolute -bottom-2 -right-2 w-12 h-12 shadow-xl"} bg-blue-600 text-white rounded-2xl flex items-center justify-center hover:bg-blue-700 transition-all hover:scale-110 active:scale-90 z-[30] border-4 border-white`}
            >
              <Plus
                size={photos.length === 0 ? 32 : 20}
                className="drop-shadow-sm"
              />
            </button>
          )}
        </div>
      </div>
    );
  };

  const [workspaceLeftPanel, setWorkspaceLeftPanel] = useState<
    "prices" | "actTypes" | "acts" | "motifs" | "teeth"
  >("actTypes");
  const [workspaceDentitionMode, setWorkspaceDentitionMode] = useState<"adult" | "child">("adult");
  const [selectedActCategory, setSelectedActCategory] = useState<string | null>(
    null,
  );
  const [selectedSubAct, setSelectedSubAct] = useState<SubAct | null>(null);
  const [_acteDropdownOpen, setActeDropdownOpen] = useState(false);
  const motifRef = useRef<HTMLDivElement>(null);
  const sidebarContainerRef = useRef<HTMLDivElement>(null);
  const acteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (acteRef.current && !acteRef.current.contains(event.target as Node)) {
        setActeDropdownOpen(false);
      }
      const target = event.target as HTMLElement;
      const clickedOutsideMotif = !motifRef.current || !motifRef.current.contains(target);
      const clickedOutsideSidebar = !sidebarContainerRef.current || !sidebarContainerRef.current.contains(target);
      
      if (clickedOutsideMotif && clickedOutsideSidebar) {
        if (!target.closest('[data-motif-option="true"]')) {
          setShowMotifOptionsInSidebar(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const COMMON_MOTIFS = [
    { ar: "ألم", fr: "Douleur", en: "Pain" },
    { ar: "فحص", fr: "Contrôle", en: "Check-up" },
    { ar: "تنظيف", fr: "Détartrage", en: "Scaling" },
    { ar: "قلع", fr: "Extraction", en: "Extraction" },
    { ar: "حشو", fr: "Obturation", en: "Filling" },
    { ar: "تبييض", fr: "Blanchiment", en: "Whitening" },
    { ar: "تقويم", fr: "Orthodontie", en: "Orthodontics" },
    { ar: "حالة مستعجلة", fr: "Urgence", en: "Emergency" },
  ];

  const TEETH_MOTIFS = [
    { ar: "ألم محفز", fr: "Douleur provoque", en: "Provoked pain" },
    { ar: "ألم تلقائي", fr: "Douleur spontanée", en: "Spontaneous pain" },
    { ar: "حالة مستعجلة", fr: "Urgence", en: "Emergency" },
    { ar: "تجميل", fr: "Esthétique", en: "Esthetics" },
    { ar: "وقائي", fr: "Préventive", en: "Preventive" },
    { ar: "خراج", fr: "Abces", en: "Abscess" },
  ];

  const [newTreatment, setNewTreatment] = useState<Partial<Treatment>>({
    type: "",
    price: 0,
    paid: 0,
    date: new Date().toISOString(),
    toothNumber: [],
    description: "",
    observation: "",
    acte_realise: "",
    globalEstimatedPrice: 0,
    cavityData: { locations: [], depth: "" },
  });

  const [quickAddActeModal, setQuickAddActeModal] = useState<{
    isOpen: boolean;
    groupKeyType: string;
    acteRealise: string;
    toothNumber: string;
    price: number;
    paid: number;
    isUrgent?: boolean;
    notes?: string;
    duree?: string;
  }>({
    isOpen: false,
    groupKeyType: "",
    acteRealise: "",
    toothNumber: "",
    price: 0,
    paid: 0,
    isUrgent: false,
    notes: "",
    duree: "",
  });

  const [quickAddToothError, setQuickAddToothError] = useState(false);
  const [isSavingQuickAdd, setIsSavingQuickAdd] = useState(false);
  const [_expandedChirurgieGroup, setExpandedChirurgieGroup] = useState<string | null>(null);
  const [forceShowSurgicalTeeth, setForceShowSurgicalTeeth] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!quickAddActeModal.isOpen) {
      setExpandedChirurgieGroup(null);
    }
  }, [quickAddActeModal.isOpen]);

  const [_showQuickAddSuggestions, _setShowQuickAddSuggestions] = useState(false);
  const [isQuickAddBypassed, setIsQuickAddBypassed] = useState(false);

  const [editingTreatment, setEditingTreatment] = useState<Treatment | null>(
    null,
  );
  const [isAddingTreatment, setIsAddingTreatment] = useState(false);
  const [selectedWorkspacePerformingDoctor, setSelectedWorkspacePerformingDoctor] =
    useState<SelectedPerformingDoctor | null>(null);
  const [workspaceDoctorError, setWorkspaceDoctorError] = useState("");
  useEffect(() => {
    if (!isAddingTreatment) {
      setSelectedWorkspacePerformingDoctor(null);
      setWorkspaceDoctorError("");
    }
  }, [isAddingTreatment]);
  const [_isBudgetWarningOpen, setIsBudgetWarningOpen] = useState(false);
  const [highlightedGroupId, setHighlightedGroupId] = useState<string | null>(
    null,
  );
  const [isSubmittingTreatment, setIsSubmittingTreatment] = useState(false);
  const [formSubmitted, setFormSubmitted] = useState(false);
  const [isSubmittingRelative, setIsSubmittingRelative] = useState(false);
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [_showFinishPrompt, setShowFinishPrompt] = useState(false);
  const [treatmentToFinalize, setTreatmentToFinalize] =
    useState<Treatment | null>(null);
  const [isNewSessionPage, setIsNewSessionPage] = useState(false);
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [isDoctorPaymentBypassActive, setIsDoctorPaymentBypassActive] =
    useState(false);

  const [isAddActeMenuOpen, setIsAddActeMenuOpen] = useState(false);
  const addActeMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        addActeMenuRef.current &&
        !addActeMenuRef.current.contains(event.target as Node)
      ) {
        setIsAddActeMenuOpen(false);
      }
    };
    if (isAddActeMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isAddActeMenuOpen]);

  const handleAddQuickActChoice = async (
    actKey: "soin_dentaire" | "parodontologie" | "chirurgie",
  ) => {
    setIsAddActeMenuOpen(false);
    if (readOnly) return;

    if (actKey === "chirurgie") {
      setExpandedGroups((prev) => ({
        ...prev,
        "Chirurgie|global-chirurgie": true,
        Chirurgie: true,
      }));
      setChirurgieModalCategory("Chirurgie");
      setIsChirurgieAddFormOpen(true);
      return;
    }

    if (actKey === "soin_dentaire") {
      setExpandedGroups((prev) => ({
        ...prev,
        "Soin dentaire|global-soin": true,
        "Soin dentaire": true,
        Standard: true,
      }));
      setChirurgieModalCategory("Soin dentaire");
      setIsChirurgieAddFormOpen(true);
      return;
    }

    if (actKey === "parodontologie") {
      setExpandedGroups((prev) => ({
        ...prev,
        "Parodontologie|global-paro": true,
        Parodontologie: true,
      }));
      setChirurgieModalCategory("Parodontologie");
      setIsChirurgieAddFormOpen(true);
      return;
    }

    let groupKeyType = "";

    if (actKey === "soin_dentaire") {
      groupKeyType = "Soin dentaire";
    } else if (actKey === "parodontologie") {
      groupKeyType = "Parodontologie";
    } else {
      groupKeyType = "Chirurgie";
    }

    const isSoinDentaire = groupKeyType === "Soin dentaire";
    const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const initializedTreatment: Treatment = {
      id: newId,
      patientId: String(patient.id),
      toothNumber: [],
      type: groupKeyType,
      price: 0,
      paid: 0,
      isRegistration: isSoinDentaire ? false : undefined,
      groupId:
        Date.now().toString(36) + Math.random().toString(36).substring(2),
      globalEstimatedPrice: 0,
      date: new Date().toISOString(),
      acte_realise: "",
      observation: "",
      motif: "",
      isFinished: false,
    };

    setTreatments((prev) => {
      const exists = prev.some((t) => String(t.id) === String(initializedTreatment.id));
      if (exists) return prev;
      return [initializedTreatment, ...prev];
    });

    try {
      await storage.saveTreatment(initializedTreatment);
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to save treatment to DB:", err);
    }

    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message: `${groupKeyType} ajouté avec succès`,
        type: "success",
      });
    }
  };

  const notifyNursePaymentAtDoctor = async () => {
    try {
      await fetch("/api/notify-payment-doctor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patientId: patient.id }),
      });
    } catch (err) {
      console.error("Error triggering nurse notification", err);
    }
  };

  useEffect(() => {
    if (!isPriceModalOpen) {
      setIsDoctorPaymentBypassActive(false);
    }
  }, [isPriceModalOpen]);

  const [trackWalletForPriceModal, setTrackWalletForPriceModal] = useState(0);
  const [isDateModalOpen, setIsDateModalOpen] = useState(false);
  const [isClinicalModalOpen, setIsClinicalModalOpen] = useState(false);
  const [isGeneralModalOpen, setIsGeneralModalOpen] = useState(false);
  const [priceModalTreatment, setPriceModalTreatment] =
    useState<Treatment | null>(null);

  const priceModalLimit = useMemo(() => {
    if (!priceModalTreatment || !priceModalTreatment.groupId) return null;
    const othersPaid = treatments
      .filter(
        (t) =>
          t.groupId === priceModalTreatment.groupId &&
          t.id !== priceModalTreatment.id,
      )
      .reduce((sum, t) => sum + (Number(t.paid) || 0), 0);
    const budget = Number(priceModalTreatment.globalEstimatedPrice || 0);
    return {
      rest: Math.max(0, budget - othersPaid),
      othersPaid,
      budget,
    };
  }, [priceModalTreatment, treatments]);
  const [dateModalTreatment, setDateModalTreatment] =
    useState<Treatment | null>(null);
  const [clinicalModalTreatment, setClinicalModalTreatment] =
    useState<Treatment | null>(null);
  const [generalModalTreatment, setGeneralModalTreatment] =
    useState<Treatment | null>(null);
  const [isEditingGlobalTreatment, setIsEditingGlobalTreatment] = useState<
    boolean | null
  >(true);

  const [_photoModalTreatmentKey, setPhotoModalTreatmentKey] = useState<
    string | null
  >(null);
  const [editingTreatmentId, setEditingTreatmentId] = useState<string | null>(
    null,
  );
  const [_selectedActId, setSelectedActId] = useState<string | null>(null);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>(
    {},
  );
  const [isTypePickerOpen, setIsTypePickerOpen] = useState(false);
  const [_isSubActPickerOpen, _setIsSubActPickerOpen] = useState(false);
  const [isToothPickerOpen, setIsToothPickerOpen] = useState(false);
  const [isEditToothPickerOpen, setIsEditToothPickerOpen] = useState(false);
  const [toothPickerMode, setToothPickerMode] = useState<"adult" | "child">(
    "adult",
  );
  const [isPaymentMethodOpen, setIsPaymentMethodOpen] = useState(false);
  const [currentPaymentMethod, setCurrentPaymentMethod] = useState<
    "cash" | "card" | "check" | "wallet" | "other"
  >("cash");
  const [addingPaymentToId, setAddingPaymentToId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (isAddingTreatment && !editingTreatmentId && !isNewSessionPage) {
      const isGlobal = true;
      setIsEditingGlobalTreatment(isGlobal);
      if (!isGlobal) {
        setNewTreatment((prev) => ({ ...prev, globalEstimatedPrice: 0 }));
      }
    }
  }, [paymentMode, isAddingTreatment, editingTreatmentId, isNewSessionPage]);
  const [_viewingHistoryId, _setViewingHistoryId] = useState<string | null>(null);
  const [newPaymentAmount, setNewPaymentAmount] = useState<number>(0);

  const _generatedQuickPrices = useMemo(() => {
    const price = Number(newTreatment.price || 0);
    if (price <= 0) return [];
    const suggestions = [price];
    let current = Math.floor(price / 1000) * 1000;
    if (current === price) current -= 1000;

    while (current > 0 && suggestions.length < 8) {
      if (!suggestions.includes(current)) {
        suggestions.push(current);
      }
      current -= 1000;
    }
    return suggestions;
  }, [newTreatment.price]);

  // Auto-infer act ID for sub-options
  useEffect(() => {
    if (newTreatment.type) {
      const act = (
        dentalActs.length > 0 ? dentalActs : COMMON_DENTAL_ACTS
      ).find((a) => a.ar === newTreatment.type || a.fr === newTreatment.type);
      if (act) {
        setSelectedActId(act.id);
      }
    }
  }, [newTreatment.type, dentalActs]);

  useEffect(() => {
    if (highlightedGroupId) {
      const timer = setTimeout(() => {
        setHighlightedGroupId(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [highlightedGroupId]);

  const handleUpdatePrice = async () => {
    if (!priceModalTreatment) return;
    try {
      const updatedBudget = Number(
        priceModalTreatment.globalEstimatedPrice || 0,
      );

      // Check if total paid in group exceeds budget
      if (priceModalLimit && priceModalLimit.budget > 0) {
        const currentPaid = Number(priceModalTreatment.paid || 0);
        const totalPaidInGroup = priceModalLimit.othersPaid + currentPaid;

        if (totalPaidInGroup > priceModalLimit.budget) {
          alert(
            lang === "ar"
              ? `المبلغ يتجاوز الباقي (${priceModalLimit.rest.toLocaleString()} ${currency}). إذا قمت بزيادة السعر، يرجى تعديل الميزانية الإجمالية أولاً.`
              : `Le montant dépasse le reste (${priceModalLimit.rest.toLocaleString()} ${currency}). Si vous avez augmenté le prix, modifiez le budget global.`,
          );
          return;
        }
      }

      // Update the main session first
      const updatedMain = {
        ...priceModalTreatment,
        price: Number(priceModalTreatment.price),
        paid: Number(priceModalTreatment.paid),
        motif: priceModalTreatment.motif,
        type: priceModalTreatment.type,
        acte_realise: priceModalTreatment.acte_realise,
        observation: priceModalTreatment.observation,
        globalEstimatedPrice: updatedBudget,
      };

      if (updatedMain.protheseTotaleData) {
        const newPaid = Number(updatedMain.paid || 0);
        const instSum = (
          updatedMain.protheseTotaleData.financial?.installments || []
        ).reduce((sum, inst) => sum + inst.amount, 0);
        const stepsSum = (updatedMain.protheseTotaleData.steps || []).reduce(
          (sum: number, step: any) => sum + (step.amount || 0),
          0,
        );
        updatedMain.protheseTotaleData = {
          ...updatedMain.protheseTotaleData,
          financial: {
            ...updatedMain.protheseTotaleData.financial,
            totalAgreement: updatedBudget,
            advancePayment: Math.max(0, newPaid - instSum - stepsSum),
          },
        };
      }

      await storage.updateTreatment(updatedMain);

      // Also sync budget in the database for all related sessions in the same group
      if (priceModalTreatment.groupId) {
        const related = treatments.filter(
          (t) =>
            t.groupId === priceModalTreatment.groupId &&
            t.id !== priceModalTreatment.id,
        );
        for (const t of related) {
          const updatedRelated = {
            ...t,
            globalEstimatedPrice: updatedBudget,
          };
          if (updatedRelated.protheseTotaleData) {
            const newPaid = Number(updatedRelated.paid || 0);
            const instSum = (
              updatedRelated.protheseTotaleData.financial?.installments || []
            ).reduce((sum, inst) => sum + inst.amount, 0);
            const stepsSum = (
              updatedRelated.protheseTotaleData.steps || []
            ).reduce((sum: number, step: any) => sum + (step.amount || 0), 0);
            updatedRelated.protheseTotaleData = {
              ...updatedRelated.protheseTotaleData,
              financial: {
                ...updatedRelated.protheseTotaleData.financial,
                totalAgreement: updatedBudget,
                advancePayment: Math.max(0, newPaid - instSum - stepsSum),
              },
            };
          }
          await storage.updateTreatment(updatedRelated);
        }
      }

      setTreatments((prev) =>
        prev.map((t) => {
          if (t.id === priceModalTreatment.id) {
            const ut = {
              ...t,
              price: Number(priceModalTreatment.price),
              paid: Number(priceModalTreatment.paid),
              motif: priceModalTreatment.motif,
              type: priceModalTreatment.type,
              acte_realise: priceModalTreatment.acte_realise,
              observation: priceModalTreatment.observation,
              globalEstimatedPrice: updatedBudget,
            };
            if (ut.protheseTotaleData) {
              const newPaid = Number(priceModalTreatment.paid || 0);
              const instSum = (
                ut.protheseTotaleData.financial?.installments || []
              ).reduce((sum, inst) => sum + inst.amount, 0);
              const stepsSum = (ut.protheseTotaleData.steps || []).reduce(
                (sum: number, step: any) => sum + (step.amount || 0),
                0,
              );
              ut.protheseTotaleData = {
                ...ut.protheseTotaleData,
                financial: {
                  ...ut.protheseTotaleData.financial,
                  totalAgreement: updatedBudget,
                  advancePayment: Math.max(0, newPaid - instSum - stepsSum),
                },
              };
            }
            return ut;
          }
          // Also sync budget for all sessions in the same group to maintain consistency in state
          if (t.groupId && t.groupId === priceModalTreatment.groupId) {
            const ut = {
              ...t,
              globalEstimatedPrice: updatedBudget,
            };
            if (ut.protheseTotaleData) {
              const newPaid = Number(ut.paid || 0);
              const instSum = (
                ut.protheseTotaleData.financial?.installments || []
              ).reduce((sum, inst) => sum + inst.amount, 0);
              const stepsSum = (ut.protheseTotaleData.steps || []).reduce(
                (sum: number, step: any) => sum + (step.amount || 0),
                0,
              );
              ut.protheseTotaleData = {
                ...ut.protheseTotaleData,
                financial: {
                  ...ut.protheseTotaleData.financial,
                  totalAgreement: updatedBudget,
                  advancePayment: Math.max(0, newPaid - instSum - stepsSum),
                },
              };
            }
            return ut;
          }
          return t;
        }),
      );

      setIsPriceModalOpen(false);

      if (
        isDoctorPaymentBypassActive &&
        priceModalTreatment &&
        Number(priceModalTreatment.paid || 0) > 0
      ) {
        await notifyNursePaymentAtDoctor();
        setIsDoctorPaymentBypassActive(false);
      }

      setPriceModalTreatment(null);

      // Handle wallet deduction if tracked
      if (trackWalletForPriceModal > 0) {
        const updatedPatient = {
          ...patient,
          walletBalance: Math.max(
            0,
            (patient.walletBalance || 0) - trackWalletForPriceModal,
          ),
        };
        await storage.updatePatient(updatedPatient);
        if (onUpdatePatient) onUpdatePatient(updatedPatient);
        setLocalPatient(updatedPatient);
        setTrackWalletForPriceModal(0);
      }
    } catch (error) {
      console.error("Error updating price:", error);
    }
  };

  const handleUpdateDate = async () => {
    if (!dateModalTreatment) return;
    try {
      await storage.updateTreatment({
        ...dateModalTreatment,
        date: dateModalTreatment.date,
      });

      setTreatments((prev) =>
        prev.map((t) =>
          t.id === dateModalTreatment.id
            ? {
                ...t,
                date: dateModalTreatment.date,
              }
            : t,
        ),
      );

      setIsDateModalOpen(false);
      setDateModalTreatment(null);
    } catch (error) {
      console.error("Error updating date:", error);
    }
  };

  const handleUpdateGeneral = async () => {
    if (!generalModalTreatment) return;
    try {
      const budgetVal = Number(generalModalTreatment.globalEstimatedPrice || 0);
      const updatedTreatment = {
        ...generalModalTreatment,
        type: generalModalTreatment.type,
        motif: generalModalTreatment.motif,
        globalEstimatedPrice: budgetVal,
      };

      if (updatedTreatment.protheseTotaleData) {
        updatedTreatment.protheseTotaleData = {
          ...updatedTreatment.protheseTotaleData,
          financial: {
            ...updatedTreatment.protheseTotaleData.financial,
            totalAgreement: budgetVal,
          },
        };
      }

      await storage.updateTreatment(updatedTreatment);

      setTreatments((prev) =>
        prev.map((t) => {
          if (t.id === generalModalTreatment.id) {
            const ut = {
              ...t,
              type: generalModalTreatment.type,
              motif: generalModalTreatment.motif,
              globalEstimatedPrice: budgetVal,
            };
            if (ut.protheseTotaleData) {
              ut.protheseTotaleData = {
                ...ut.protheseTotaleData,
                financial: {
                  ...ut.protheseTotaleData.financial,
                  totalAgreement: budgetVal,
                },
              };
            }
            return ut;
          }
          return t;
        }),
      );

      setIsGeneralModalOpen(false);
      setGeneralModalTreatment(null);
    } catch (error) {
      console.error("Error updating general details:", error);
    }
  };

  const handleUpdateClinical = async () => {
    if (!clinicalModalTreatment) return;
    try {
      await storage.updateTreatment({
        ...clinicalModalTreatment,
        acte_realise: clinicalModalTreatment.acte_realise,
        observation: clinicalModalTreatment.observation,
      });

      setTreatments((prev) =>
        prev.map((t) =>
          t.id === clinicalModalTreatment.id
            ? {
                ...t,
                acte_realise: clinicalModalTreatment.acte_realise,
                observation: clinicalModalTreatment.observation,
              }
            : t,
        ),
      );

      setIsClinicalModalOpen(false);
      setClinicalModalTreatment(null);
    } catch (error) {
      console.error("Error updating clinical details:", error);
    }
  };

  const sortedDentalActs = useMemo(() => {
    const list = dentalActs.length > 0 ? dentalActs : COMMON_DENTAL_ACTS;
    if (!usageCounts) return list;
    return [...list].sort((a, b) => {
      // Sort by the usage of the name
      const uA = usageCounts[a.fr] || usageCounts[a.id] || 0;
      const uB = usageCounts[b.fr] || usageCounts[b.id] || 0;
      return uB - uA;
    });
  }, [dentalActs, usageCounts]);

  const isFirstSession = useMemo(() => {
    // If we have a groupId, use it for accurate grouping
    if (newTreatment.groupId) {
      const groupTreatments = treatments.filter(
        (t) => t.groupId === newTreatment.groupId,
      );
      if (editingTreatmentId) {
        const sortedByDate = [...groupTreatments].sort(
          (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
        );
        return sortedByDate[0]?.id === editingTreatmentId;
      }
      return groupTreatments.length === 0;
    }

    const currentKey = newTreatment.toothNumber?.join(",") || "No-Dent";
    const relatedTreatments = treatments.filter(
      (t) => (t.toothNumber?.join(",") || "No-Dent") === currentKey,
    );
    if (editingTreatmentId) {
      const sortedByDate = [...relatedTreatments].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
      return sortedByDate[0]?.id === editingTreatmentId;
    }
    return relatedTreatments.length === 0;
  }, [
    newTreatment.toothNumber,
    newTreatment.groupId,
    treatments,
    editingTreatmentId,
  ]);

  // Global act suggestions flattened from all categories
  const allAvailableActs = useMemo(() => {
    const acts: {
      categoryId: string;
      categoryLabelAr: string;
      categoryLabelFr: string;
      categoryLabelEn: string;
      label: string;
      labelAr?: string;
      labelEn?: string;
      prices: number[];
    }[] = [];
    const categories =
      dentalActs && dentalActs.length > 0 ? dentalActs : COMMON_DENTAL_ACTS;

    categories.forEach((cat) => {
      const subOptionsList =
        (subOptions?.[cat.id] || DENTAL_ACT_SUB_OPTIONS[cat.id])?.fr || [];
      subOptionsList.forEach((sub) => {
        acts.push({
          categoryId: cat.id,
          categoryLabelAr: cat.ar || cat.nameAr || "",
          categoryLabelFr: cat.fr || cat.nameFr || "",
          categoryLabelEn: cat.en || cat.fr || "",
          label: sub.label,
          labelAr: sub.labelAr || sub.label,
          labelEn: sub.labelEn || sub.label,
          prices: sub.prices,
        });
      });
    });
    return acts;
  }, [dentalActs, subOptions]);

  const getTranslatedActName = useCallback(
    (label: string) => {
      if (!label) return "";
      const lowerLabel = label.toLowerCase();
      if (
        lowerLabel === "versement effectué" ||
        lowerLabel === "وصل دفع (فارسمو)" ||
        lowerLabel.includes("versement")
      ) {
        return "Versement";
      }

      if (lang === "ar") {
        const match = allAvailableActs.find(
          (act) => act.label.toLowerCase() === lowerLabel,
        );
        if (match && match.labelAr) {
          return match.labelAr;
        }
      } else if (lang === "en") {
        const match = allAvailableActs.find(
          (act) => act.label.toLowerCase() === lowerLabel,
        );
        if (match && match.labelEn) {
          return match.labelEn;
        }
      }
      return label;
    },
    [allAvailableActs, lang],
  );

  const [isGeneralTypePickerOpen, setIsGeneralTypePickerOpen] = useState(false);
  const [showClinicalActSuggestions, setShowClinicalActSuggestions] =
    useState(false);

  const filteredClinicalActSuggestions = useMemo(() => {
    const input = clinicalModalTreatment?.acte_realise || "";
    if (!input || input.length < 2) return [];
    return allAvailableActs
      .filter((act) => act.label.toLowerCase().includes(input.toLowerCase()))
      .slice(0, 8);
  }, [allAvailableActs, clinicalModalTreatment?.acte_realise]);

  // Filtered suggestions based on user typing
  const [_showActSuggestions, _setShowActSuggestions] = useState(false);
  const [showPriceModalActSuggestions, setShowPriceModalActSuggestions] =
    useState(false);

  const _filteredActSuggestions = useMemo(() => {
    const input = (newTreatment.acte_realise || "").toLowerCase();
    const selectedType = (newTreatment.type || "").toLowerCase();

    let filtered = allAvailableActs;

    // Filter by selected Type d'acte if it exists
    if (selectedType) {
      filtered = filtered.filter(
        (act) =>
          act.categoryId.toLowerCase() === selectedType ||
          act.categoryLabelFr.toLowerCase() === selectedType ||
          (act.categoryLabelAr || "").toLowerCase() === selectedType,
      );
    }

    if (!input || input.length < 1) return filtered.slice(0, 40);

    return filtered
      .filter(
        (act) =>
          act.label.toLowerCase().includes(input) ||
          act.categoryLabelFr.toLowerCase().includes(input) ||
          (act.categoryLabelAr || "").toLowerCase().includes(input),
      )
      .sort((a, b) => {
        const aLabel = a.label.toLowerCase();
        const bLabel = b.label.toLowerCase();
        const aStarts = aLabel.startsWith(input);
        const bStarts = bLabel.startsWith(input);

        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;

        // Secondary priority: category starts with input
        const aCatFr = a.categoryLabelFr.toLowerCase();
        const aCatAr = (a.categoryLabelAr || "").toLowerCase();
        const bCatFr = b.categoryLabelFr.toLowerCase();
        const bCatAr = (b.categoryLabelAr || "").toLowerCase();

        const aCatStarts = aCatFr.startsWith(input) || aCatAr.startsWith(input);
        const bCatStarts = bCatFr.startsWith(input) || bCatAr.startsWith(input);

        if (aCatStarts && !bCatStarts) return -1;
        if (!aCatStarts && bCatStarts) return 1;

        return aLabel.localeCompare(bLabel);
      })
      .slice(0, 50);
  }, [allAvailableActs, newTreatment.acte_realise, newTreatment.type]);

  const filteredPriceModalActSuggestions = useMemo(() => {
    if (!priceModalTreatment) return [];
    const input = priceModalTreatment.acte_realise || "";
    if (!input || input.length < 2) return [];

    return allAvailableActs
      .filter((act) => act.label.toLowerCase().includes(input.toLowerCase()))
      .slice(0, 8);
  }, [allAvailableActs, priceModalTreatment?.acte_realise]);

  const toothMatches = (t: Treatment, toothNum: string) => {
    if (!t.toothNumber) return false;
    const tn = t.toothNumber as any;
    if (Array.isArray(tn)) {
      return tn.some((n) => String(n).trim() === toothNum.trim());
    }
    if (typeof tn === "string" && tn) {
      return tn.split(/[\s,]+/).some((part) => part.trim() === toothNum.trim());
    }
    return false;
  };

  const getDistinctTeeth = (
    items: Treatment[],
    isStandard: boolean = false,
  ) => {
    const distinctTeeth: string[] = [];
    items.forEach((item) => {
      if (item.toothNumber && Array.isArray(item.toothNumber)) {
        item.toothNumber.forEach((tooth) => {
          if (tooth && !distinctTeeth.includes(tooth)) {
            distinctTeeth.push(tooth);
          }
        });
      } else if (typeof item.toothNumber === "string" && item.toothNumber) {
        const parts = (item.toothNumber as string).split(/[\s,]+/);
        parts.forEach((part) => {
          if (part && !distinctTeeth.includes(part)) {
            distinctTeeth.push(part);
          }
        });
      }
      if (item.chirurgieData && Array.isArray(item.chirurgieData.steps)) {
        item.chirurgieData.steps.forEach((step: any) => {
          if (step.toothNumber) {
            const toothStr = String(step.toothNumber).trim();
            if (toothStr && !distinctTeeth.includes(toothStr)) {
              distinctTeeth.push(toothStr);
            }
          }
        });
      }
    });

    if (isStandard && patient?.id) {
      try {
        const saved = localStorage.getItem(`added_teeth_${patient.id}`);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            parsed.forEach((tooth) => {
              const toothStr = String(tooth).trim();
              if (toothStr && !distinctTeeth.includes(toothStr)) {
                // Ensure the tooth does not exist and is standard
                distinctTeeth.push(toothStr);
              }
            });
          }
        }
      } catch (e) {
        console.error("Failed to load added teeth in getDistinctTeeth", e);
      }
    }

    return distinctTeeth.sort((a, b) => {
      const valA = parseInt(a);
      const valB = parseInt(b);
      if (isNaN(valA) || isNaN(valB)) return a.localeCompare(b);
      return valA - valB;
    });
  };

  const getTreatmentGroupStats = (
    related: Treatment[],
    isStandard: boolean = false,
  ) => {
    if (isStandard && related.length > 0) {
      const byTooth: Record<string, Treatment[]> = {};
      related.forEach((t) => {
        const teeth = t.toothNumber || t.tooth_number || [];
        const tKey = teeth.join(",") || "No-Dent";
        if (!byTooth[tKey]) byTooth[tKey] = [];
        byTooth[tKey].push(t);
      });

      const subStatsList = Object.values(byTooth).map((subGroup) =>
        getTreatmentGroupStats(subGroup, false),
      );

      const globalPrice = subStatsList.reduce(
        (sum, s) => sum + s.globalPrice,
        0,
      );
      const globalBudget = subStatsList.reduce(
        (sum, s) => sum + s.globalBudget,
        0,
      );
      const totalWorkDone = subStatsList.reduce(
        (sum, s) => sum + s.totalWorkDone,
        0,
      );
      const totalPaid = subStatsList.reduce((sum, s) => sum + s.totalPaid, 0);
      const sessionCount = subStatsList.reduce(
        (sum, s) => sum + s.sessionCount,
        0,
      );
      const rest = subStatsList.reduce((sum, s) => sum + s.rest, 0);
      const sessionRest = subStatsList.reduce(
        (sum, s) => sum + s.sessionRest,
        0,
      );

      const isCompleted = subStatsList.every((s) => s.isCompleted);
      const hasDebt = subStatsList.some((s) => s.hasDebt);

      let isFinishedResult = isCompleted;
      if (patient?.id) {
        const distinctTeeth = getDistinctTeeth(related, true);
        if (distinctTeeth.length > 0) {
          isFinishedResult = distinctTeeth.every(
            (tooth) =>
              localStorage.getItem(`treatment_status_${tooth}`) === "termine",
          );
        }
      }

      const firstSubStats = subStatsList[0] || { motif: "", observation: "" };

      return {
        globalPrice,
        globalBudget,
        totalWorkDone,
        totalPaid,
        motif: firstSubStats.motif,
        observation: firstSubStats.observation,
        rest,
        sessionRest,
        isCompleted,
        isFinished: isFinishedResult,
        hasDebt,
        sessionCount,
      };
    }

    const sorted = [...related].sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
    );

    // globalBudget is the one set in the first session (or replicated)
    const explicitBudget = Math.max(
      ...related.map((t) => t.globalEstimatedPrice || 0),
      0,
    );

    // totalWorkDone is the sum of session prices (Sum_Sessions_Price)
    const totalWorkDone = related.reduce((sum, t) => sum + (t.price || 0), 0);

    const globalBudget = explicitBudget || totalWorkDone;

    // totalPaid is the sum of actual paid amounts (Sum_Paid_Amount)
    const totalPaid = related.reduce((sum, t) => sum + (t.paid || 0), 0);

    // New logic for completion: Sum of previous session paid amounts + Last session price
    const sumPaidPrior =
      sorted.length > 1
        ? sorted.slice(0, -1).reduce((sum, t) => sum + (t.paid || 0), 0)
        : 0;
    const lastPrice =
      sorted.length > 0 ? sorted[sorted.length - 1].price || 0 : 0;
    const completionMetric = sumPaidPrior + lastPrice;

    const sessionCount = related.filter((t) => {
      if (t.isRegistration === true) return false;
      if (t.isRegistration === false) return true;
      // Fallback for old data: the very first entry was always the registration only if there are multiple sessions
      return sorted.length > 1 ? t.id !== sorted[0]?.id : true;
    }).length;

    // Completed if (Sum_Prior_Paid + Last_Price) >= Global_Budget
    const isCompleted = globalBudget > 0 && completionMetric >= globalBudget;

    // Debt if Sum_Paid_Amount < Global_Budget
    const hasDebt = totalPaid < globalBudget;

    const motif = [...sorted].reverse().find((t) => t.motif)?.motif || "";
    const observation =
      [...sorted].reverse().find((t) => t.observation)?.observation || "";

    // globalPrice is the price of the first session
    const globalPrice = sorted[0]?.price || 0;

    // Manual override logic:
    // If any session has a manual status set (true/false), we use manual logic.
    // Manual rule: It's finished only if ALL sessions are explicitly true.
    // If no manual status is set, we use the automatic isCompleted logic.
    const hasManualOverride = related.some((t) => t.isFinished !== undefined);
    const isManualFinished =
      hasManualOverride && related.every((t) => t.isFinished === true);
    let isFinishedResult = hasManualOverride ? isManualFinished : isCompleted;

    const isChirurgieGroup = related.some((t) => {
      const typeLower = (t.type || "").toLowerCase();
      const actLower = (t.acte_realise || "").toLowerCase();
      const combined = `${typeLower} ${actLower}`;
      return (
        combined.includes("chirurgie") ||
        combined.includes("extraction") ||
        combined.includes("جراحة") ||
        combined.includes("قلع") ||
        typeLower.includes("chirurgie") ||
        typeLower.includes("جراحة") ||
        (t.toothNumber && t.toothNumber.includes("Chirurgie"))
      );
    });

    if (isChirurgieGroup) {
      isFinishedResult = true;
    }

    if (isStandard && patient?.id) {
      const distinctTeeth = getDistinctTeeth(related, true);
      if (distinctTeeth.length > 0) {
        isFinishedResult = distinctTeeth.every(
          (tooth) =>
            localStorage.getItem(`treatment_status_${tooth}`) === "termine",
        );
      }
    }

    return {
      globalPrice,
      globalBudget,
      totalWorkDone,
      totalPaid,
      motif,
      observation,
      rest: globalBudget - totalPaid,
      sessionRest: totalWorkDone - totalPaid,
      isCompleted,
      isFinished: isFinishedResult,
      hasDebt,
      sessionCount,
    };
  };

  const calculatePatientTotalDebt = (treatmentsList: Treatment[]) => {
    return getPatientCreditSummary(treatmentsList, undefined, currentPatient).totalCredit;
  };

  const speakPatientDebtAlert = () => {
    if (!isAudioFlagEnabled("enableDebtAlert")) return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const translatedText = getTranslation(lang as any).patient.patientHasDebts;
    const utterance = new SpeechSynthesisUtterance(translatedText);
    if (lang === "ar") {
      utterance.lang = "ar-SA";
      utterance.rate = 0.9;
    } else if (lang === "en") {
      utterance.lang = "en-US";
      utterance.rate = 0.95;
    } else {
      utterance.lang = "fr-FR";
      utterance.rate = 0.95;
    }
    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = null;
    if (lang === "ar") {
      selectedVoice = voices.find(
        (v) =>
          v.lang.startsWith("ar") ||
          v.lang.includes("SA") ||
          v.lang.includes("AE"),
      );
    } else if (lang === "en") {
      selectedVoice = voices.find(
        (v) =>
          v.lang.startsWith("en") ||
          v.lang.includes("US") ||
          v.lang.includes("GB"),
      );
    } else {
      selectedVoice = voices.find(
        (v) =>
          v.lang.startsWith("fr") ||
          v.lang.includes("FR") ||
          v.lang.includes("CA"),
      );
    }
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
    const triggerSpeak = () => {
      if (!isAudioFlagEnabled("enableDebtAlert")) return;
      window.speechSynthesis.speak(utterance);
    };
    if (window.speechSynthesis.getVoices().length > 0) {
      triggerSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        triggerSpeak();
        window.speechSynthesis.onvoiceschanged = null;
      };
    }
  };

  useEffect(() => {
    if (!isAudioFlagEnabled("enableDebtAlert")) {
      if (debtAlertTimeoutRef.current) {
        clearTimeout(debtAlertTimeoutRef.current);
        debtAlertTimeoutRef.current = null;
      }
      return;
    }
    if (
      patient?.id &&
      treatments &&
      treatments.length > 0 &&
      debtAlertPlayedRef.current !== patient.id
    ) {
      const totalDebt = calculatePatientTotalDebt(treatments);
      if (totalDebt > 0) {
        debtAlertPlayedRef.current = patient.id;

        if (debtAlertTimeoutRef.current) {
          clearTimeout(debtAlertTimeoutRef.current);
          debtAlertTimeoutRef.current = null;
        }

        const hasRealContent = (val: any): boolean => {
          if (!val) return false;
          if (typeof val === "string") {
            const s = val.trim().toLowerCase();
            return (
              s !== "" &&
              s !== "aucun" &&
              s !== "néant" &&
              s !== "neant" &&
              s !== "none" &&
              s !== "[]" &&
              s !== "null" &&
              s !== "undefined" &&
              s !== "pas d'antécédents" &&
              s !== "sans antécédents" &&
              s !== "لا يوجد" &&
              s !== "لايوجد"
            );
          }
          if (Array.isArray(val)) {
            return val.some((item) => hasRealContent(item));
          }
          return false;
        };

        const hasDiseaseAlert =
          hasRealContent((patient as any).medical_alerts) ||
          hasRealContent(patient.medicalAlerts) ||
          hasRealContent(patient.generalHealth) ||
          hasRealContent((patient as any).general_health) ||
          hasRealContent((patient as any).current_medication) ||
          hasRealContent(patient.currentMedication);

        if (hasDiseaseAlert && isAudioFlagEnabled("enableDiseaseAlert")) {
          debtAlertTimeoutRef.current = setTimeout(() => {
            speakPatientDebtAlert();
            debtAlertTimeoutRef.current = null;
          }, 5000);
        } else {
          speakPatientDebtAlert();
        }
      }
    }
    return () => {
      if (debtAlertTimeoutRef.current) {
        clearTimeout(debtAlertTimeoutRef.current);
        debtAlertTimeoutRef.current = null;
      }
    };
  }, [
    patient?.id,
    treatments,
    settings,
    liveReceptionSettings?.audioSettings?.enableDebtAlert,
    liveReceptionSettings?.audioSettings?.enableDiseaseAlert,
    lang,
  ]);

  const _currentGroupStats = useMemo(() => {
    if (!newTreatment.groupId) return null;
    const groupItems = treatments.filter(
      (t) => t.groupId === newTreatment.groupId,
    );
    return getTreatmentGroupStats(groupItems);
  }, [newTreatment.groupId, treatments]);

  const _budgetValidation = useMemo(() => {
    if (!isNewSessionPage || !newTreatment.groupId)
      return {
        exceeds: false,
        diff: 0,
        currentTotal: 0,
        globalBudget: 0,
        restTotal: Math.max(
          0,
          (Number(newTreatment.globalEstimatedPrice) ||
            Number(newTreatment.price) ||
            0) - Number(newTreatment.paid || 0),
        ),
        restPrevious: 0,
        restFuture: 0,
      };

    const related = treatments.filter(
      (t) => t.groupId === newTreatment.groupId,
    );
    if (related.length === 0)
      return {
        exceeds: false,
        diff: 0,
        currentTotal: 0,
        globalBudget: 0,
        restTotal: 0,
        restPrevious: 0,
        restFuture: 0,
      };

    const stats = getTreatmentGroupStats(related);
    const newPrice = Number(newTreatment.price || 0);
    const newPaid = Number(newTreatment.paid || 0);

    // Future remaining = Global Budget - (Sum of previous session prices + Current session price)
    const _restFuture = Math.max(
      0,
      stats.globalBudget - (stats.totalWorkDone + newPrice),
    );

    // Previous debt = Sum of previous session prices - Sum of previous paid amounts
    const _restPrevious = Math.max(0, stats.totalWorkDone - stats.totalPaid);

    // Current session debt = Current Price - Current Paid
    const _restCurrent = Math.max(0, newPrice - newPaid);

    // Total remaining = Budget - (Everything Paid so far + what we are paying now)
    const restTotal =
      stats.globalBudget > 0
        ? Math.max(0, stats.globalBudget - (stats.totalPaid + newPaid))
        : Math.max(
            0,
            stats.totalWorkDone + newPrice - (stats.totalPaid + newPaid),
          );

    const totalWithNew = stats.totalWorkDone + newPrice;

    return {
      exceeds: stats.globalBudget > 0 && totalWithNew > stats.globalBudget,
      diff: Math.max(0, totalWithNew - stats.globalBudget),
      globalBudget: stats.globalBudget,
      currentTotal: stats.totalWorkDone,
      newFullTotal: totalWithNew,
      restTotal,
      restPrevious: 0,
      restFuture: 0,
      restCurrent: 0,
    };
  }, [
    isNewSessionPage,
    newTreatment.groupId,
    newTreatment.price,
    newTreatment.paid,
    newTreatment.globalEstimatedPrice,
    treatments,
  ]);

  const totalFinancials = useMemo(() => {
    // Group treatments by tooth/plan to check their overall completion status
    const groupedTreatments: Record<string, Treatment[]> = {};
    treatments.forEach((t) => {
      const key = t.toothNumber?.join(",") || "No-Dent";
      if (!groupedTreatments[key]) groupedTreatments[key] = [];
      groupedTreatments[key].push(t);
    });

    const stats = {
      totalPrice: 0,
      totalPaid: 0,
      finishedDebt: 0,
      ongoingDebt: 0,
    };

    Object.values(groupedTreatments).forEach((group) => {
      const groupTotalPrice = group.reduce((sum, t) => sum + (t.price || 0), 0);
      const groupTotalPaid = group.reduce((sum, t) => sum + (t.paid || 0), 0);
      const groupDebt = Math.max(0, groupTotalPrice - groupTotalPaid);

      const _sorted = [...group].sort(
        (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime(),
      );
      const globalBudget = Math.max(
        ...group.map((t) => t.globalEstimatedPrice || 0),
        0,
      );

      // A treatment plan is considered finished if any session in it is marked as finished
      // or if work done >= global budget (if global budget exists)
      const isFinished =
        group.some((t) => t.isFinished) ||
        (globalBudget > 0 && groupTotalPrice >= globalBudget);

      stats.totalPrice += groupTotalPrice;
      stats.totalPaid += groupTotalPaid;

      if (groupDebt > 0) {
        if (isFinished) {
          stats.finishedDebt += groupDebt;
        } else {
          stats.ongoingDebt += groupDebt;
        }
      }
    });

    return stats;
  }, [treatments]);

  const _dossierDebt = totalFinancials.totalPrice - totalFinancials.totalPaid;

  // Sync Global Budget and Motif for subsequent sessions within the SAME group
  useEffect(() => {
    if (editingTreatmentId) return; // Don't sync when editing an existing session

    const toothPart =
      newTreatment.toothNumber && newTreatment.toothNumber.length > 0
        ? [...newTreatment.toothNumber]
            .sort((a, b) => parseInt(a) - parseInt(b))
            .join(", ")
        : "No-Dent";

    // Use the correctly filtered items for the group
    const relatedItems = treatments.filter((t) => {
      const tTooth =
        t.toothNumber && t.toothNumber.length > 0
          ? [...t.toothNumber]
              .sort((a, b) => parseInt(a) - parseInt(b))
              .join(", ")
          : "No-Dent";
      if (tTooth !== toothPart) return false;
      const tGid = t.groupId || t.id;
      return newTreatment.groupId ? tGid === newTreatment.groupId : false;
    });

    const stats = getTreatmentGroupStats(relatedItems);
    if (
      !isFirstSession &&
      stats.globalBudget > 0 &&
      newTreatment.globalEstimatedPrice !== stats.globalBudget
    ) {
      setNewTreatment((prev) => ({
        ...prev,
        globalEstimatedPrice: stats.globalBudget,
        motif: prev.motif || stats.motif, // Also sync motif if empty
      }));
    }
  }, [
    newTreatment.toothNumber,
    newTreatment.groupId,
    isFirstSession,
    editingTreatmentId,
  ]);



  // Quick Action State
  const [selectedToothForQuickAction, setSelectedToothForQuickAction] =
    useState<string | null>(null);
  const [selectedSurfaceForQuickAction, setSelectedSurfaceForQuickAction] =
    useState<string | null>(null);
  const [showActSuggestionsSidebar, setShowActSuggestionsSidebar] =
    useState(false);
  const [_selectedActForPrices, setSelectedActForPrices] = useState<any | null>(
    null,
  );
  const [_showWaitingCloud, _setShowWaitingCloud] = useState(false);
  const [showDiseasesTable, setShowDiseasesTable] = useState(false);
  const [showConduiteTable, setShowConduiteTable] = useState(false);

  // Edit Patient State
  const [isEditingPatient, setIsEditingPatient] = useState(false);
  const [isEditingMedicalSidebar, setIsEditingMedicalSidebar] = useState(false);
  const [sidebarMedicalAlerts, setSidebarMedicalAlerts] = useState("");
  const [sidebarMedication, setSidebarMedication] = useState("");
  const [editPatientData, setEditPatientData] = useState<Partial<Patient>>({});
  const [medicalAlertsInput, setMedicalAlertsInput] = useState("");
  const [medInputValue, setMedInputValue] = useState("");
  const [printingTreatment, setPrintingTreatment] = useState<Treatment | null>(
    null,
  );
  const [isAddingPrescription, setIsAddingPrescription] = useState(false);
  const [patientPrescriptions, setPatientPrescriptions] = useState<Prescription[]>([]);
  const [selectedPrescriptionForPad, setSelectedPrescriptionForPad] = useState<Prescription | null>(null);

  // Fetch prescriptions for this patient
  const fetchPatientPrescriptions = useCallback(async () => {
    if (!patient?.id) return;
    if (isSimulationPatientId(patient.id)) {
      const simDoc =
        patient.doctor ||
        settings?.doctorName ||
        (settings as any)?.clinicDoctorName ||
        "admin";
      setPatientPrescriptions(
        getSimulationPrescriptionsForPatient(String(patient.id), simDoc)
      );
      return;
    }
    try {
      const res = await fetch(`/api/patients/${patient.id}/prescriptions`);
      if (res.ok) {
        const data = await res.json();
        setPatientPrescriptions(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error("Erreur chargement ordonnances:", err);
    }
  }, [patient?.id, patient?.doctor, settings?.doctorName]);

  useEffect(() => {
    fetchPatientPrescriptions();
  }, [fetchPatientPrescriptions]);

  useEffect(() => {
    const handlePrescriptionUpdate = (e: any) => {
      if (!e?.detail?.patientId || String(e.detail.patientId) === String(patient?.id)) {
        const deletedTxIds: string[] = Array.isArray(e?.detail?.deletedTreatmentIds)
          ? e.detail.deletedTreatmentIds.map(String)
          : [];
        if (deletedTxIds.length > 0) {
          const delTxSet = new Set(deletedTxIds);
          setTreatments((prev) => prev.filter((t) => !delTxSet.has(String(t.id))));
        }
        fetchPatientPrescriptions();
      }
    };
    window.addEventListener("saned:prescriptions-updated", handlePrescriptionUpdate);
    return () => window.removeEventListener("saned:prescriptions-updated", handlePrescriptionUpdate);
  }, [patient?.id, fetchPatientPrescriptions]);

  const isOdontogramQuickType = (t: Treatment) =>
    t.type === "Urgence" ||
    t.type === "Visite" ||
    t.type === "Soin dentaire" ||
    t.type === "Chirurgie" ||
    t.type === "Couronne" ||
    t.type === "Autre acte général";

  const parodontologieTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (t.isVersement || isOdontogramQuickType(t)) return false;
      if (t.type === "Parodontologie") return true;
      if (
        t.type === "Prothèse" ||
        t.type === "Bridge" ||
        t.type === "Orthodontie" ||
        t.type === "orthodontie" ||
        t.type === "Esthétique" ||
        t.type === "Radiologie"
      ) {
        return false;
      }
      const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
      if (
        typeStr.includes("orthodont") ||
        typeStr.includes("odf")
      ) {
        return false;
      }
      return (
        typeStr.includes("parodont") ||
        typeStr.includes("détartrage") ||
        typeStr.includes("detartrage") ||
        (typeStr.includes("curetage") &&
          !typeStr.includes("alvéol") &&
          !typeStr.includes("alveol") &&
          !typeStr.includes("pansement") &&
          !typeStr.includes("calmant")) ||
        typeStr.includes("surfaçage") ||
        typeStr.includes("surfacage") ||
        typeStr.includes("gingivectomie") ||
        typeStr.includes("poche parodontale") ||
        typeStr.includes("contention") ||
        typeStr.includes("تنظيف")
      );
    });
  }, [treatments]);

  const protheseTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (t.isVersement || isOdontogramQuickType(t)) return false;
      if (t.type === "Prothèse" || t.type === "Bridge") return true;
      if (
        t.type === "Parodontologie" ||
        t.type === "Orthodontie" ||
        t.type === "orthodontie" ||
        t.type === "Esthétique" ||
        t.type === "Radiologie"
      ) {
        return false;
      }
      const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
      if (
        typeStr.includes("orthodont") ||
        typeStr.includes("odf")
      ) {
        return false;
      }
      if (
        (typeStr.includes("implant") || typeStr.includes("زراعة")) &&
        !typeStr.includes("proth") &&
        !typeStr.includes("couronne") &&
        !typeStr.includes("bridge")
      ) {
        return false;
      }
      return (
        typeStr.includes("proth") ||
        typeStr.includes("couronne") ||
        typeStr.includes("crown") ||
        typeStr.includes("bridge") ||
        typeStr.includes("stellite") ||
        typeStr.includes("inlay-core") ||
        typeStr.includes("faux moignon") ||
        typeStr.includes("rebasage") ||
        typeStr.includes("réparation de prothèse") ||
        typeStr.includes("reparation de prothese") ||
        typeStr.includes("طقم") ||
        typeStr.includes("جسر") ||
        typeStr.includes("تاج") ||
        typeStr.includes("بدلة")
      );
    });
  }, [treatments]);

  const orthodontieTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (t.isVersement || isOdontogramQuickType(t)) return false;
      if (t.type === "Orthodontie" || t.type === "orthodontie" || !!t.odfData) {
        return true;
      }
      if (
        t.type === "Parodontologie" ||
        t.type === "Prothèse" ||
        t.type === "Bridge" ||
        t.type === "Esthétique" ||
        t.type === "Radiologie"
      ) {
        return false;
      }
      const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
      return (
        typeStr.includes("orthodont") ||
        typeStr.includes("odf") ||
        typeStr.includes("ortho") ||
        typeStr.includes("multi-attache") ||
        typeStr.includes("aligneur") ||
        typeStr.includes("disjoncteur") ||
        typeStr.includes("mainteneur d'espace") ||
        typeStr.includes("تقويم")
      );
    });
  }, [treatments]);

  const hasSavedOdfDossier = useMemo(() => {
    return hasPatientOdfDossierData(currentPatient);
  }, [currentPatient]);

  const esthetiqueTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (t.isVersement || isOdontogramQuickType(t)) return false;
      if (t.type === "Esthétique") return true;
      if (
        t.type === "Parodontologie" ||
        t.type === "Prothèse" ||
        t.type === "Bridge" ||
        t.type === "Orthodontie" ||
        t.type === "orthodontie" ||
        t.type === "Radiologie"
      ) {
        return false;
      }
      const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""}`.toLowerCase();
      if (
        typeStr.includes("orthodont") ||
        typeStr.includes("odf")
      ) {
        return false;
      }
      return (
        typeStr.includes("esthét") ||
        typeStr.includes("esthet") ||
        typeStr.includes("facette") ||
        typeStr.includes("blanchiment") ||
        typeStr.includes("éclaircissement") ||
        typeStr.includes("eclaircissement") ||
        typeStr.includes("bijou") ||
        typeStr.includes("strass") ||
        typeStr.includes("cristal") ||
        typeStr.includes("diastème") ||
        typeStr.includes("diasteme") ||
        typeStr.includes("gingivoplastie") ||
        typeStr.includes("dépigmentation") ||
        typeStr.includes("depigmentation") ||
        typeStr.includes("sourire gingival") ||
        typeStr.includes("wax-up") ||
        typeStr.includes("mock-up") ||
        typeStr.includes("micro-abrasion") ||
        typeStr.includes("infiltration") ||
        typeStr.includes("تجميل")
      );
    });
  }, [treatments]);

  const autreActeGeneralTreatments = useMemo(() => {
    return treatments.filter(
      (t) => !t.isVersement && t.type === "Autre acte général"
    );
  }, [treatments]);

  const soinsDentaireEtExoTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (isVersementTreatment(t)) return false;
      if (
        t.type === "Parodontologie" ||
        t.type === "Prothèse" ||
        t.type === "Orthodontie" ||
        t.type === "Esthétique" ||
        t.type === "Autre acte général"
      ) {
        return false;
      }
      return true;
    });
  }, [treatments]);

  const handleSavePrescription = async (prescription: Prescription) => {
    if (isSimulationPatientId(patient?.id)) {
      const saved = saveSimulationPrescription(String(patient.id), prescription);
      const deletedRxSet = new Set(saved.deletedIds.map(String));
      setPatientPrescriptions((prev) => {
        const filtered = prev.filter((p) => !deletedRxSet.has(String(p.id)));
        const idx = filtered.findIndex((p) => p.id === saved.id);
        if (idx >= 0) {
          const next = [...filtered];
          next[idx] = saved;
          return next;
        }
        return [saved, ...filtered];
      });
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message: "Ordonnance enregistrée avec succès",
          type: "success",
        });
      }
      setIsAddingPrescription(false);
      setSelectedPrescriptionForPad(null);
      return;
    }

    try {
      const res = await fetch(`/api/patients/${patient.id}/prescriptions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(prescription),
      });
      if (res.ok) {
        const saved = await res.json();
        const deletedRxSet = new Set(
          Array.isArray(saved?.deletedIds) ? saved.deletedIds.map(String) : []
        );
        const deletedTxSet = new Set(
          Array.isArray(saved?.deletedTreatmentIds)
            ? saved.deletedTreatmentIds.map(String)
            : []
        );
        setPatientPrescriptions((prev) => {
          const filtered = prev.filter((p) => !deletedRxSet.has(String(p.id)));
          const idx = filtered.findIndex((p) => p.id === saved.id);
          if (idx >= 0) {
            const next = [...filtered];
            next[idx] = saved;
            return next;
          }
          return [saved, ...filtered];
        });
        if (deletedTxSet.size > 0) {
          setTreatments((prev) => prev.filter((t) => !deletedTxSet.has(String(t.id))));
        }
        if (setSuccessToast) {
          setSuccessToast({
            show: true,
            message: "Ordonnance enregistrée avec succès",
            type: "success",
          });
        }
      }
    } catch (err) {
      console.error("Erreur enregistrement ordonnance:", err);
    }
    setIsAddingPrescription(false);
    setSelectedPrescriptionForPad(null);
  };

  const deleteLinkedPrescriptionsForTreatments = useCallback(
    async (deletedTreatments: Treatment[]) => {
      const ordonnanceTreatments = deletedTreatments.filter(
        (t) => t && (t.type === "Ordonnance" || t.acte_realise === "Ordonnance")
      );
      if (ordonnanceTreatments.length === 0 || !patient?.id) return;

      let availablePrescriptions: Prescription[] = patientPrescriptions;
      if (availablePrescriptions.length === 0) {
        try {
          const res = await fetch(`/api/patients/${patient.id}/prescriptions`);
          if (res.ok) {
            const data = await res.json();
            if (Array.isArray(data)) availablePrescriptions = data;
          }
        } catch (err) {
          console.error("Failed to fetch prescriptions for cleanup:", err);
        }
      }

      const idsToDelete = new Set<string>();
      const consumedRxIds = new Set<string>();

      for (const tx of ordonnanceTreatments) {
        // 1. Direct link stored in groupId
        if (tx.groupId) {
          const directMatch = availablePrescriptions.find(
            (p) => String(p.id) === String(tx.groupId) && !consumedRxIds.has(String(p.id))
          );
          if (directMatch) {
            idsToDelete.add(String(directMatch.id));
            consumedRxIds.add(String(directMatch.id));
            continue;
          }
          if (String(tx.groupId).startsWith("rx_")) {
            idsToDelete.add(String(tx.groupId));
            consumedRxIds.add(String(tx.groupId));
            continue;
          }
        }

        // 2. Fallback for existing ordonnances saved prior to groupId linking: exact timestamp match
        const exactDateMatch = availablePrescriptions.find(
          (p) =>
            !consumedRxIds.has(String(p.id)) &&
            p.date &&
            tx.date &&
            String(p.date) === String(tx.date)
        );
        if (exactDateMatch) {
          idsToDelete.add(String(exactDateMatch.id));
          consumedRxIds.add(String(exactDateMatch.id));
          continue;
        }

        // 3. Secondary fallback: same calendar day + matching medication summary
        const txDay = tx.date ? String(tx.date).slice(0, 10) : "";
        const txObs = (tx.observation || "").trim().toLowerCase();
        if (txObs) {
          const summaryMatch = availablePrescriptions.find((p) => {
            if (consumedRxIds.has(String(p.id))) return false;
            const rxDay = p.date ? String(p.date).slice(0, 10) : "";
            const rxSummary = Array.isArray(p.medications)
              ? p.medications
                  .map((m: any) => String(m?.name || "").trim())
                  .filter(Boolean)
                  .join(", ")
                  .toLowerCase()
              : "";
            return rxSummary === txObs && (!txDay || !rxDay || rxDay === txDay);
          });
          if (summaryMatch) {
            idsToDelete.add(String(summaryMatch.id));
            consumedRxIds.add(String(summaryMatch.id));
          }
        }
      }

      if (idsToDelete.size === 0) return;

      const successfullyDeleted = new Set<string>();
      for (const rxId of idsToDelete) {
        if (isSimulationPatientId(patient?.id) || String(rxId).startsWith("sim-")) {
          if (deleteSimulationPrescription(rxId)) {
            successfullyDeleted.add(rxId);
          }
          continue;
        }
        try {
          const res = await fetch(`/api/prescriptions/${encodeURIComponent(rxId)}`, {
            method: "DELETE",
          });
          if (res.ok) {
            successfullyDeleted.add(rxId);
          }
        } catch (err) {
          console.error("Erreur suppression ordonnance liée:", err);
        }
      }

      if (successfullyDeleted.size > 0) {
        setPatientPrescriptions((prev) => {
          const remaining = prev.filter((p) => !successfullyDeleted.has(String(p.id)));
          if (remaining.length === 0) {
            setActiveDossierTab((tab) =>
              tab === "prescriptions" ? "odontogram" : tab
            );
          }
          return remaining;
        });
        window.dispatchEvent(
          new CustomEvent("saned:prescriptions-updated", {
            detail: { patientId: patient.id },
          })
        );
      }
    },
    [patient?.id, patientPrescriptions]
  );

  const handleDeletePrescription = async (prescriptionId: string) => {
    const deletedRx = patientPrescriptions.find(
      (p) => String(p.id) === String(prescriptionId)
    );
    try {
      let deletedOk = false;
      if (isSimulationPatientId(patient?.id) || String(prescriptionId).startsWith("sim-")) {
        deletedOk = deleteSimulationPrescription(prescriptionId);
      } else {
        const res = await fetch(`/api/prescriptions/${prescriptionId}`, {
          method: "DELETE",
        });
        deletedOk = res.ok;
      }
      if (deletedOk) {
        const remaining = patientPrescriptions.filter((p) => p.id !== prescriptionId);
        setPatientPrescriptions(remaining);
        if (remaining.length === 0) {
          setActiveDossierTab((tab) =>
            tab === "prescriptions" ? "odontogram" : tab
          );
        }

        // Supprimer également l'acte Ordonnance lié sur la dent (s'il existe)
        const linkedToothTreatments = treatments.filter((t) => {
          const isOrd = t.type === "Ordonnance" || t.acte_realise === "Ordonnance";
          if (!isOrd) return false;
          if (t.groupId && String(t.groupId) === String(prescriptionId)) return true;
          if (deletedRx?.date && t.date && String(t.date) === String(deletedRx.date)) return true;
          return false;
        });
        if (linkedToothTreatments.length > 0) {
          const linkedIds = new Set(linkedToothTreatments.map((t) => String(t.id)));
          setTreatments((prev) => prev.filter((t) => !linkedIds.has(String(t.id))));
          for (const linkedTx of linkedToothTreatments) {
            try {
              await storage.deleteTreatment(String(linkedTx.id));
            } catch (err) {
              console.error("Erreur suppression acte ordonnance sur dent:", err);
            }
          }
          window.dispatchEvent(new CustomEvent("update-treatments"));
        }

        if (setSuccessToast) {
          setSuccessToast({
            show: true,
            message: "Ordonnance supprimée",
            type: "info",
          });
        }
      }
    } catch (err) {
      console.error("Erreur suppression ordonnance:", err);
    }
  };

  const [showAllDetails, setShowAllDetails] = useState(false);
  const [_alwaysShowAllActTypes, _setAlwaysShowAllActTypes] = useState<boolean>(
    () => {
      const saved = localStorage.getItem(
        `always_show_all_act_types_${patient.id}`,
      );
      return saved !== null ? saved === "true" : true;
    },
  );
  const [_patientSelectedActTypes, _setPatientSelectedActTypes] = useState<
    string[]
  >(() => {
    try {
      const saved = localStorage.getItem(
        `patient_selected_act_types_${patient.id}`,
      );
      return saved ? JSON.parse(saved) : ["Soin dentaire"];
    } catch (e) {
      return ["Soin dentaire"];
    }
  });
  const [_isSettingsModalOpen, _setIsSettingsModalOpen] = useState(false);
  const [_isEditingInfo, setIsEditingInfo] = useState(false);
  const [activeODFTreatment, setActiveODFTreatment] =
    useState<Treatment | null>(null);
  const [activePTTreatment, setActivePTTreatment] = useState<Treatment | null>(
    null,
  );
  const [activeBridgeTreatment, setActiveBridgeTreatment] =
    useState<Treatment | null>(null);
  const [activeImplantologyTreatment, setActiveImplantologyTreatment] =
    useState<Treatment | null>(null);
  const [activeFacetteCeramiqueTreatment, setActiveFacetteCeramiqueTreatment] =
    useState<Treatment | null>(null);
  const [activeFacetteEmaxTreatment, setActiveFacetteEmaxTreatment] =
    useState<Treatment | null>(null);
  const [activeFacetteCompositeTreatment, setActiveFacetteCompositeTreatment] =
    useState<Treatment | null>(null);
  const [
    activeRestaurationEsthetiqueTreatment,
    setActiveRestaurationEsthetiqueTreatment,
  ] = useState<Treatment | null>(null);
  const [showExtractionRegister, setShowExtractionRegister] = useState(false);
  const [showCystRegister, setShowCystRegister] = useState(false);

  const [isChirurgieAddFormOpen, setIsChirurgieAddFormOpen] = useState(false);
  const [chirurgieModalCategory, setChirurgieModalCategory] = useState<string>("Chirurgie");
  const [chirurgieModalSubType, setChirurgieModalSubType] = useState<string>("");
  const [initialToothForChirurgieModal, setInitialToothForChirurgieModal] = useState<string>("");
  const [initialActeForChirurgieModal, setInitialActeForChirurgieModal] = useState<string>("");
  const [targetGroupIdForChirurgieModal, setTargetGroupIdForChirurgieModal] = useState<string>("");
  const [forceNewGroupForChirurgieModal, setForceNewGroupForChirurgieModal] = useState<boolean>(false);
  const [editingTreatmentForChirurgieModal, setEditingTreatmentForChirurgieModal] = useState<Treatment | null>(null);
  const [multiToothAddList, setMultiToothAddList] = useState<string[]>([]);
  const isMultiToothOverlayOpenRef = useRef(false);
  isMultiToothOverlayOpenRef.current = multiToothAddList.length > 0;
  useEffect(() => {
    setMultiToothAddList([]);
  }, [patient?.id]);

  const openCorrectChirurgieRegister = (treatment?: Treatment | null, targetGroupKey: string = "") => {
    const key =
      targetGroupKey ||
      (treatment && treatment.toothNumber && treatment.toothNumber.length > 0
        ? `Chirurgie|${[...treatment.toothNumber].sort().join(", ")}`
        : "Chirurgie|global-chirurgie");
    setExpandedGroups((prev) => ({
      ...prev,
      [key]: true,
      "Chirurgie|global-chirurgie": true,
      Chirurgie: true,
    }));
  };

  const handleChirurgieAddTreatment = async (rawNewTx: Treatment) => {
    const newTx = stampNewTreatmentDoctor(rawNewTx);
    setTreatments((prev) => {
      const exists = prev.some((t) => t.id === newTx.id);
      if (exists) return prev;
      return [newTx, ...prev];
    });
    const isNonOdontogramSpecialty =
      newTx.type === "Parodontologie" ||
      newTx.type === "Prothèse" ||
      newTx.type === "Orthodontie" ||
      newTx.type === "Esthétique" ||
      newTx.type === "Autre acte général" ||
      newTx.isVersement ||
      newTx.type === "Versement" ||
      newTx.type === "Versement Global";
    const rawToothSource = newTx.toothNumber ?? (newTx as any).tooth_number;
    const extractedTeeth = Array.isArray(rawToothSource)
      ? rawToothSource.map((s) => String(s).trim()).filter(Boolean)
      : typeof rawToothSource === "string"
      ? rawToothSource.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)
      : [];
    if (
      !isMultiToothOverlayOpenRef.current &&
      !isNonOdontogramSpecialty &&
      extractedTeeth.length > 0 &&
      (activeDossierTab === "odontogram" || activeDossierTab === "treatments")
    ) {
      if (selectedOdontogramTooth && extractedTeeth.includes(selectedOdontogramTooth)) {
        setShowAllDetails(false);
      } else if (showAllDetails) {
        setRestoredOdontogramTooth(null);
        setSelectedOdontogramTooth(null);
        setShowAllDetails(true);
      } else {
        setShowAllDetails(false);
        setRestoredOdontogramTooth(extractedTeeth[0]);
        setRestoredOdontogramToothSeq((prev) => prev + 1);
      }
    }
    try {
      await storage.saveTreatment(newTx);
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to save surgical treatment:", err);
    }
    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? "تم تسجيل الإجراء بنجاح"
            : lang === "en"
            ? "Procedure saved successfully"
            : "Acte enregistré avec succès",
        type: "success",
      });
    }
  };

  const handleChirurgieUpdateTreatment = async (updatedTx: Treatment) => {
    setTreatments((prev) =>
      prev.map((t) => (t.id === updatedTx.id ? updatedTx : t))
    );
    try {
      await storage.saveTreatment(updatedTx);
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to update treatment:", err);
    }
    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? "تم تحديث الإجراء بنجاح"
            : lang === "en"
            ? "Procedure updated successfully"
            : "Acte mis à jour avec succès",
        type: "success",
      });
    }
  };

  const handleSaveDocToTable = async (docInfo: {
    type: "arret" | "justification";
    days?: string;
    date?: string;
    title?: string;
  }) => {
    const isArret = docInfo.type === "arret";
    const actName = isArret
      ? lang === "ar"
        ? `توقف عن العمل (${docInfo.days || 1} يوم)`
        : lang === "en"
        ? `Sick leave (${docInfo.days || 1} day${Number(docInfo.days || 1) > 1 ? "s" : ""})`
        : `Arrêt de travail (${docInfo.days || 1} jour${Number(docInfo.days || 1) > 1 ? "s" : ""})`
      : lang === "ar"
      ? "تبرير الغياب"
      : lang === "en"
      ? "Absence justification"
      : "Justification d'absence";

    const newTx: Treatment = stampNewTreatmentDoctor({
      id: String(Date.now()),
      patientId: currentPatient.id,
      type: "Certificat",
      acte_realise: actName,
      price: 0,
      paid: 0,
      date: new Date().toISOString(),
      isFinished: true,
      toothNumber: [],
    });

    setTreatments((prev) => [newTx, ...prev]);
    try {
      await storage.saveTreatment(newTx);
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to save document to table:", err);
    }

    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? `تم تسجيل « ${actName} » في الجدول`
            : lang === "en"
            ? `"${actName}" recorded in table`
            : `« ${actName} » enregistré dans le tableau`,
        type: "success",
      });
    }
  };

  const handleSavePrescriptionToTooth = useCallback(
    async (
      tooth: string,
      summary: {
        treatmentId?: string;
        prescriptionId?: string;
        medicationsSummary: string;
        date: string;
      }
    ): Promise<string> => {
      const targetId = summary.treatmentId || String(Date.now());
      const exists = Boolean(
        summary.treatmentId &&
          treatments.some((t) => String(t.id) === String(summary.treatmentId))
      );
      const existingRx = exists
        ? treatments.find((t) => String(t.id) === String(summary.treatmentId))
        : undefined;
      const rxTreatment: Treatment = existingRx
        ? {
            id: targetId,
            patientId: currentPatient.id,
            type: "Ordonnance",
            acte_realise: "Ordonnance",
            observation: summary.medicationsSummary || "",
            groupId: summary.prescriptionId || undefined,
            price: 0,
            paid: 0,
            date: summary.date || new Date().toISOString(),
            isFinished: true,
            toothNumber: [tooth],
            doctor: existingRx.doctor,
            doctorId: existingRx.doctorId,
          }
        : stampNewTreatmentDoctor({
            id: targetId,
            patientId: currentPatient.id,
            type: "Ordonnance",
            acte_realise: "Ordonnance",
            observation: summary.medicationsSummary || "",
            groupId: summary.prescriptionId || undefined,
            price: 0,
            paid: 0,
            date: summary.date || new Date().toISOString(),
            isFinished: true,
            toothNumber: [tooth],
          });

      const toDayKey = (d: string) => {
        if (!d) return "";
        const parsed = new Date(d);
        if (!isNaN(parsed.getTime())) {
          return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, "0")}-${String(parsed.getDate()).padStart(2, "0")}`;
        }
        return String(d).slice(0, 10);
      };
      const targetDay = toDayKey(rxTreatment.date);

      setTreatments((prev) => {
        const filtered = prev.filter((t) => {
          const isOrd = t.type === "Ordonnance" || t.acte_realise === "Ordonnance";
          if (!isOrd) return true;
          if (String(t.id) === String(targetId)) return true;
          if (targetDay && toDayKey(t.date) === targetDay) return false;
          return true;
        });
        const idx = filtered.findIndex((t) => String(t.id) === String(targetId));
        if (idx >= 0) {
          const next = [...filtered];
          next[idx] = { ...next[idx], ...rxTreatment };
          return next;
        }
        return [rxTreatment, ...filtered];
      });

      try {
        if (exists) {
          await storage.updateTreatment(rxTreatment);
        } else {
          await storage.saveTreatment(rxTreatment);
        }
        window.dispatchEvent(new CustomEvent("update-treatments"));
      } catch (err) {
        console.error("Failed to record prescription act on tooth:", err);
      }

      return targetId;
    },
    [currentPatient.id, storage, treatments]
  );

  const clearOrphanedProtheseArchStates = useCallback(
    (nextTreatments: Treatment[]) => {
      if (!currentPatient?.id) return;
      let baseStates: Record<string, any> = {};
      if (
        currentPatient.toothStates &&
        typeof currentPatient.toothStates === "object" &&
        !Array.isArray(currentPatient.toothStates)
      ) {
        baseStates = { ...currentPatient.toothStates };
      } else if (typeof (currentPatient as any).tooth_states === "string") {
        try {
          const parsed = JSON.parse((currentPatient as any).tooth_states);
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            baseStates = { ...parsed };
          }
        } catch {
          // ignore invalid JSON
        }
      } else if (
        (currentPatient as any).tooth_states &&
        typeof (currentPatient as any).tooth_states === "object"
      ) {
        baseStates = { ...(currentPatient as any).tooth_states };
      }

      let changed = false;
      if (
        baseStates.__protheseTotaleArch !== undefined &&
        !nextTreatments.some(isProtheseTotaleTreatment)
      ) {
        delete baseStates.__protheseTotaleArch;
        changed = true;
      }
      if (
        baseStates.__prothesePartielleArch !== undefined &&
        !nextTreatments.some(isProthesePartielleTreatment)
      ) {
        delete baseStates.__prothesePartielleArch;
        changed = true;
      }

      if (!changed) return;

      const updatedPatient = { ...currentPatient, toothStates: baseStates };
      setLocalPatient(updatedPatient);
      onUpdatePatient?.(updatedPatient);
      fetch(`/api/patients/${currentPatient.id}/tooth-states`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toothStates: baseStates }),
      }).catch((err) => {
        console.error("Failed to clear orphaned prothese arch state:", err);
      });
    },
    [currentPatient, onUpdatePatient]
  );

  const handleChirurgieDeleteTreatment = async (id: string) => {
    const targetTx = treatments.find((t) => String(t.id) === String(id));
    const isOrdonnanceTx =
      targetTx &&
      (targetTx.type === "Ordonnance" || targetTx.acte_realise === "Ordonnance");
    const nextTreatments = treatments.filter((t) => String(t.id) !== String(id));
    setTreatments(nextTreatments);
    clearOrphanedProtheseArchStates(nextTreatments);
    try {
      await storage.deleteTreatment(id);
      if (targetTx) {
        await deleteLinkedPrescriptionsForTreatments([targetTx]);
      }
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to delete surgical treatment:", err);
    }
    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message: isOrdonnanceTx
          ? lang === "ar"
            ? "تم حذف الوصفة"
            : lang === "en"
            ? "Prescription deleted"
            : "Ordonnance supprimée"
          : lang === "ar"
          ? "تم حذف الإجراء"
          : lang === "en"
          ? "Procedure deleted"
          : "Acte supprimé",
        type: "success",
      });
    }
  };

  const [activeChirurgieTreatment, setActiveChirurgieTreatment] =
    useState<Treatment | null>(null);
  const [activeParodontologieTreatment, setActiveParodontologieTreatment] =
    useState<Treatment | null>(null);
  const [activeStandardGroupKey, setActiveStandardGroupKey] = useState<
    string | null
  >(null);

  // Track workspace / sub-view active state to notify main App component
  const isWorkspaceActive = !!(
    activeODFTreatment ||
    activePTTreatment ||
    activeBridgeTreatment ||
    activeImplantologyTreatment ||
    activeFacetteCeramiqueTreatment ||
    activeFacetteEmaxTreatment ||
    activeFacetteCompositeTreatment ||
    activeRestaurationEsthetiqueTreatment ||
    activeChirurgieTreatment ||
    activeParodontologieTreatment ||
    isAddingTreatment ||
    showExtractionRegister ||
    showCystRegister ||
    selectedOdontogramTooth ||
    showAllDetails ||
    activeDossierTab !== "odontogram" ||
    selectedToothInWorkspace ||
    activeStandardGroupKey ||
    isPrescriptionMode ||
    isRadioMode ||
    isAnalyseMode ||
    isOrientationMode ||
    isCertificatMode ||
    isAbsenceMode ||
    isEditingPatient ||
    isChirurgieAddFormOpen ||
    multiToothAddList.length > 0 ||
    isCardCreditVersementOpen ||
    showDiseasesTable ||
    showConduiteTable ||
    isMobileOdontogramOpen
  );

  useEffect(() => {
    if (onWorkspaceActiveChange) {
      onWorkspaceActiveChange(isWorkspaceActive);
    }
    return () => {
      if (onWorkspaceActiveChange) {
        onWorkspaceActiveChange(false);
      }
    };
  }, [isWorkspaceActive]);

  // Redirect standard treatment groups to the new Clinical Workspace (three cards layout)
  useEffect(() => {
    if (activeStandardGroupKey) {
      const parts = activeStandardGroupKey.split("|");
      const tooth = parts[2];
      setSelectedToothInWorkspace(tooth || null);
      setActiveStandardGroupKey(null);
    }
  }, [activeStandardGroupKey]);

  const [infoValue, setInfoValue] = useState(patient.information || "");
  const [showAppointments, setShowAppointments] = useState(
    initialShowAppointments,
  );
  const [showPrintOptions, setShowPrintOptions] = useState(false);
  const [showDocumentSettingsModal, setShowDocumentSettingsModal] = useState(false);
  const [hoveredPrintSubmenu, setHoveredPrintSubmenu] = useState<"orientation" | "certificat" | null>(null);
  const printDropdownRef = useRef<HTMLDivElement>(null);
  const appointmentsDropdownRef = useRef<HTMLDivElement>(null);
  const waitingRoomDropdownRef = useRef<HTMLDivElement>(null);
  const appointmentDoctorDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!showPrintOptions) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (printDropdownRef.current && !printDropdownRef.current.contains(e.target as Node)) {
        setShowPrintOptions(false);
        setHoveredPrintSubmenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowPrintOptions(false);
        setHoveredPrintSubmenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showPrintOptions]);

  useEffect(() => {
    if (!showAppointments) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (appointmentsDropdownRef.current && !appointmentsDropdownRef.current.contains(e.target as Node)) {
        setShowAppointments(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowAppointments(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [showAppointments]);

  const [isWaitingConfirmOpen, setIsWaitingConfirmOpen] = useState(false);
  const [showWaitingDoctorSelect, setShowWaitingDoctorSelect] = useState(false);
  const [selectedWaitingReason, setSelectedWaitingReason] = useState<string>(patient?.reason || "");
  const [waitingDropdownPos, setWaitingDropdownPos] = useState<{ top: number; right: number; maxHeight: number } | null>(null);
  const [isAppointmentDoctorOpen, setIsAppointmentDoctorOpen] = useState(false);
  const [selectedAppointmentReason, setSelectedAppointmentReason] = useState<string>("");
  const [appointmentDropdownPos, setAppointmentDropdownPos] = useState<{ top: number; right: number; maxHeight: number } | null>(null);
  const [selectedAgendaTabDoctor, setSelectedAgendaTabDoctor] = useState<string | null>(null);
  const [selectedAgendaTabReason, setSelectedAgendaTabReason] = useState<string | null>(null);

  const computeHeaderDropdownPos = useCallback((anchorEl: HTMLElement | null) => {
    if (!anchorEl || typeof window === "undefined") return null;
    const rect = anchorEl.getBoundingClientRect();
    const top = Math.min(window.innerHeight - 160, Math.max(8, rect.bottom + 8));
    const right = Math.max(12, window.innerWidth - rect.right);
    const maxHeight = Math.max(220, window.innerHeight - top - 14);
    return { top, right, maxHeight };
  }, []);

  const patientProchainRdvOptions = useMemo(() => {
    const pid = String(currentPatient?.id || "");
    if (!pid) return [];
    const seen = new Set<string>();
    return (treatments || [])
      .filter((tr) => {
        const trPid = String(tr.patientId || (tr as any).patient_id || "");
        if (trPid && trPid !== pid) return false;
        return typeof tr.prochainRdv === "string" && tr.prochainRdv.trim().length > 0;
      })
      .sort((a, b) => {
        const da = a.date ? new Date(a.date).getTime() : 0;
        const db = b.date ? new Date(b.date).getTime() : 0;
        return db - da;
      })
      .reduce<{ id: string; rawText: string; teethLabel: string; reasonValue: string }[]>((acc, tr) => {
        const rawText = (tr.prochainRdv || "").trim();
        const rawTooth = tr.toothNumber ?? (tr as any).tooth_number;
        const teeth = Array.isArray(rawTooth)
          ? rawTooth.map((s) => String(s).trim()).filter(Boolean)
          : typeof rawTooth === "string"
          ? rawTooth.split(/[\s,]+/).map((s) => s.trim()).filter(Boolean)
          : [];
        const teethLabel =
          teeth.length > 0
            ? `Dent ${teeth.join(", ")}`
            : (tr.acte_realise || tr.type || "").trim();
        const dedupKey = `${normalizeMotifText(rawText)}|${normalizeMotifText(teethLabel)}`;
        if (seen.has(dedupKey)) return acc;
        seen.add(dedupKey);
        const reasonValue =
          teeth.length > 0 && !normalizeMotifText(rawText).includes(normalizeMotifText(teeth.join(", ")))
            ? `${rawText} (Dent ${teeth.join(", ")})`
            : rawText;
        acc.push({
          id: String(tr.id || dedupKey),
          rawText,
          teethLabel,
          reasonValue,
        });
        return acc;
      }, []);
  }, [treatments, currentPatient?.id]);

  useEffect(() => {
    if (!isAppointmentDoctorOpen) {
      setSelectedAppointmentReason("");
      return;
    }
    const updatePos = () => {
      const pos = computeHeaderDropdownPos(appointmentDoctorDropdownRef.current);
      if (pos) setAppointmentDropdownPos(pos);
    };
    updatePos();
    const handleClickOutside = (e: MouseEvent) => {
      const targetEl = e.target as Element | null;
      if (targetEl?.closest?.('[data-appointment-doctor-dropdown="true"]')) {
        return;
      }
      setIsAppointmentDoctorOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsAppointmentDoctorOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [isAppointmentDoctorOpen, computeHeaderDropdownPos]);

  useEffect(() => {
    if (!isWaitingConfirmOpen) {
      setShowWaitingDoctorSelect(false);
      return;
    }
    setSelectedWaitingReason((localPatient?.reason || patient?.reason || "").trim());
    const updatePos = () => {
      const pos = computeHeaderDropdownPos(waitingRoomDropdownRef.current);
      if (pos) setWaitingDropdownPos(pos);
    };
    updatePos();
    const handleClickOutside = (e: MouseEvent) => {
      const targetEl = e.target as Element | null;
      if (targetEl?.closest?.('[data-waiting-room-dropdown="true"]')) {
        return;
      }
      if (waitingRoomDropdownRef.current && !waitingRoomDropdownRef.current.contains(e.target as Node)) {
        setIsWaitingConfirmOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsWaitingConfirmOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", updatePos);
    window.addEventListener("scroll", updatePos, true);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", updatePos);
      window.removeEventListener("scroll", updatePos, true);
    };
  }, [isWaitingConfirmOpen, computeHeaderDropdownPos]);

  // Hover handlers for top bar dropdowns (Impression, Rendez-vous, Salle d'attente)
  const printHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const appointmentsHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const waitingRoomHoverTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handlePrintMouseEnter = useCallback(() => {
    if (printHoverTimeoutRef.current) clearTimeout(printHoverTimeoutRef.current);
    if (appointmentsHoverTimeoutRef.current) clearTimeout(appointmentsHoverTimeoutRef.current);
    if (waitingRoomHoverTimeoutRef.current) clearTimeout(waitingRoomHoverTimeoutRef.current);
    setShowAppointments(false);
    setIsWaitingConfirmOpen(false);
    setIsAppointmentDoctorOpen(false);
    setShowPrintOptions(true);
  }, []);

  const handlePrintMouseLeave = useCallback(() => {
    printHoverTimeoutRef.current = setTimeout(() => {
      setShowPrintOptions(false);
      setHoveredPrintSubmenu(null);
    }, 280);
  }, []);

  const handleAppointmentsMouseEnter = useCallback(() => {
    if (printHoverTimeoutRef.current) clearTimeout(printHoverTimeoutRef.current);
    if (appointmentsHoverTimeoutRef.current) clearTimeout(appointmentsHoverTimeoutRef.current);
    if (waitingRoomHoverTimeoutRef.current) clearTimeout(waitingRoomHoverTimeoutRef.current);
    setShowPrintOptions(false);
    setIsWaitingConfirmOpen(false);
    setShowAppointments(true);
  }, []);

  const handleAppointmentsMouseLeave = useCallback(() => {
    appointmentsHoverTimeoutRef.current = setTimeout(() => {
      setShowAppointments(false);
    }, 180);
  }, []);

  const handleWaitingRoomMouseEnter = useCallback(() => {
    if (printHoverTimeoutRef.current) clearTimeout(printHoverTimeoutRef.current);
    if (appointmentsHoverTimeoutRef.current) clearTimeout(appointmentsHoverTimeoutRef.current);
    if (waitingRoomHoverTimeoutRef.current) clearTimeout(waitingRoomHoverTimeoutRef.current);
    setShowPrintOptions(false);
    setShowAppointments(false);
    setIsWaitingConfirmOpen(true);
  }, []);

  const handleWaitingRoomMouseLeave = useCallback(() => {
    waitingRoomHoverTimeoutRef.current = setTimeout(() => {
      setIsWaitingConfirmOpen(false);
    }, 180);
  }, []);

  useEffect(() => {
    return () => {
      if (printHoverTimeoutRef.current) clearTimeout(printHoverTimeoutRef.current);
      if (appointmentsHoverTimeoutRef.current) clearTimeout(appointmentsHoverTimeoutRef.current);
      if (waitingRoomHoverTimeoutRef.current) clearTimeout(waitingRoomHoverTimeoutRef.current);
    };
  }, []);

  const [isFlipped, setIsFlipped] = useState(false);

  // Nurse note on the back of the patient card
  const [dossierNurseNote, setDossierNurseNote] = useState(
    patient?.nurse_note || "",
  );
  const [nurseNoteInput, setNurseNoteInput] = useState(
    patient?.nurse_note || "",
  );
  const [isEditingNurseNote, setIsEditingNurseNote] = useState(false);
  const [isSavingNurseNote, setIsSavingNurseNote] = useState(false);

  useEffect(() => {
    const note = (
      typeof localPatient?.nurse_note === "string"
        ? localPatient.nurse_note
        : typeof patient?.nurse_note === "string"
        ? patient.nurse_note
        : ""
    ).trim();
    setDossierNurseNote(note);
    if (!isEditingNurseNote) {
      setNurseNoteInput(note);
    }
  }, [localPatient?.nurse_note, patient?.nurse_note, isEditingNurseNote]);

  useEffect(() => {
    if (role !== "nurse" && isEditingNurseNote) {
      setIsEditingNurseNote(false);
    }
  }, [role, isEditingNurseNote]);

  const hasNurseNote = !!(dossierNurseNote && dossierNurseNote.trim().length > 0);

  const handleSaveNurseNote = async (newNote: string) => {
    setIsSavingNurseNote(true);
    const updatedNote = (newNote || "").trim();
    try {
      setDossierNurseNote(updatedNote);
      setNurseNoteInput(updatedNote);
      setIsEditingNurseNote(false);

      if (patient) {
        (patient as any).nurse_note = updatedNote;
      }

      const updatedPatient: Patient = {
        ...localPatient,
        nurse_note: updatedNote,
      };
      setLocalPatient(updatedPatient);
      onUpdatePatient?.(updatedPatient);

      try {
        await fetch(`/api/patients/${patient.id}/note`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ nurse_note: updatedNote }),
        });
      } catch (err) {
        console.warn("PATCH note API warning:", err);
      }

      if (storage?.updatePatient) {
        try {
          await storage.updatePatient(updatedPatient);
        } catch (e) {
          console.warn("storage.updatePatient error:", e);
        }
      }

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message: updatedNote
            ? "Note enregistrée avec succès"
            : "Note supprimée avec succès",
          type: "success",
        });
      }
    } catch (err) {
      console.error("Erreur enregistrement note:", err);
    } finally {
      setIsSavingNurseNote(false);
    }
  };

  // Drag and drop deletion states
  const [draggedGroup, setDraggedGroup] = useState<{ groupKey: string; groupItems: any[] } | null>(null);
  const [dragPosition, setDragPosition] = useState<{ x: number; y: number } | null>(null);
  const [isOverTrashArea, setIsOverTrashArea] = useState(false);

  const isPatientCardFlipped = isFlipped;

  const isOverTrash = (clientX: number, clientY: number) => {
    if (!sidebarContainerRef.current) return false;
    const rect = sidebarContainerRef.current.getBoundingClientRect();
    return (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    );
  };

  const handlePointerDown = (e: React.PointerEvent, groupKey: string, groupItems: any[]) => {
    if (!isPatientCardFlipped) return; // Only draggable if patient card is flipped
    
    const target = e.target as HTMLElement;
    if (
      target.tagName?.toLowerCase() === "button" ||
      target.tagName?.toLowerCase() === "input" ||
      target.tagName?.toLowerCase() === "select" ||
      target.tagName?.toLowerCase() === "textarea" ||
      target.closest("button") ||
      target.closest("input") ||
      target.closest("a")
    ) {
      return;
    }

    e.preventDefault();
    setDraggedGroup({ groupKey, groupItems });
    setDragPosition({ x: e.clientX, y: e.clientY });
    setIsOverTrashArea(false);
  };

  useEffect(() => {
    if (!draggedGroup) return;

    let totalMovement = 0;
    let lastX = dragPosition?.x || 0;
    let lastY = dragPosition?.y || 0;

    const handlePointerMove = (e: PointerEvent) => {
      setDragPosition({ x: e.clientX, y: e.clientY });
      const over = isOverTrash(e.clientX, e.clientY);
      setIsOverTrashArea(over);

      if (lastX !== 0 && lastY !== 0) {
        totalMovement += Math.sqrt(Math.pow(e.clientX - lastX, 2) + Math.pow(e.clientY - lastY, 2));
      }
      lastX = e.clientX;
      lastY = e.clientY;
    };

    const handlePointerUp = async (_e: PointerEvent) => {
      if (draggedGroup && totalMovement > 5) {
        const groupToDelete = draggedGroup;
        showConfirm(
          lang === "ar" ? "حذف العلاج" : "Supprimer le traitement",
          lang === "ar"
            ? "هل أنت متأكد من حذف هذا العلاج ككل بجميع حصصه بوضعه في سلة المهملات؟"
            : "Voulez-vous vraiment supprimer tout ce traitement et toutes ses séances en le glissant dans la corbeille ?",
          async () => {
            try {
              const idsToDelete = groupToDelete.groupItems.map((t) => String(t.id));
              if (storage.deleteTreatmentBulk) {
                await storage.deleteTreatmentBulk(idsToDelete);
              } else {
                for (const id of idsToDelete) {
                  await storage.deleteTreatment(id);
                }
              }
              const idsSet = new Set(idsToDelete);
              setTreatments((prev) =>
                prev.filter((t) => !idsSet.has(String(t.id)))
              );
              await deleteLinkedPrescriptionsForTreatments(groupToDelete.groupItems);
              window.dispatchEvent(new CustomEvent("update-treatments"));
            } catch (error) {
              console.error("Error deleting treatments via drag-and-drop:", error);
            }
          }
        );
      }
      setDraggedGroup(null);
      setDragPosition(null);
      setIsOverTrashArea(false);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [draggedGroup, lang]);

  const isAnyToggledSectionActive =
    showMedicalBanner ||
    showMedicationBanner ||
    showEntertainment ||
    showAiPanel;

  const isAnyEditingSidebar = isEditingMedicalSidebar;
  const isAnySectionActive =
    isAnyEditingSidebar ||
    isAbsenceMode ||
    isOrientationMode ||
    isCertificatMode ||
    isAnalyseMode ||
    isRadioMode ||
    isPrescriptionMode ||
    showActSuggestionsSidebar;

  const shouldHideQuickActions =
    isFlipped ||
    isAnyEditingSidebar ||
    isPrescriptionMode ||
    showActSuggestionsSidebar;

  const getActColors = useCallback(
    (type: string) => {
      const normalized = (type || "").toLowerCase();
      const allActs = [...dentalActs, ...COMMON_DENTAL_ACTS];
      const act = allActs.find(
        (a) =>
          a.id === normalized ||
          a.ar === type ||
          a.fr === type ||
          (a as any).en === type,
      );

      return ACT_COLORS[act?.id || ""] || DEFAULT_COLORS;
    },
    [dentalActs, dentalActs.length],
  );
  const [localIp, setLocalIp] = useState("");
  const [futureAppointment, setFutureAppointment] =
    useState<Appointment | null>(null);

  const _treatmentProgress = useMemo(() => {
    if (!treatments || treatments.length === 0) return 0;
    // @ts-ignore
    const completed = treatments.filter(
      (t) =>
        t.isFinished === true ||
        (t as any).is_completed === true ||
        (t as any).status === "completed",
    ).length;
    return Math.round((completed / treatments.length) * 100);
  }, [treatments]);

  const appointmentCountdown = useMemo(() => {
    if (!futureAppointment) return null;
    const now = new Date();
    const appDate = new Date(futureAppointment.date);
    const diff = appDate.getTime() - now.getTime();
    if (diff < 0) return null;

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    return { days, hours };
  }, [futureAppointment]);
  const [allAppointments, setAllAppointments] = useState<Appointment[]>([]);

  // Initialize quick action prices when tooth or action changes
  useEffect(() => {
    if (selectedToothForQuickAction && activeQuickAction) {
      const PRESET_PRICES: Record<string, number[]> = {
        carie: [1500, 2500, 4000],
        obturation: [2000, 3500, 5000],
        endo: [4000, 6000, 8000],
        couronne: [15000, 20000, 25000],
        implant: [80000, 100000, 120000],
        onlay: [15000, 20000, 25000],
        inlay: [10000, 15000, 20000],
        inlay_core: [5000, 7000, 10000],
        facette: [25000, 35000, 50000],
        absent: [0, 1500, 2500],
        racine_fracturee: [1500, 2500, 4000],
        racine: [1500, 2500, 4000],
        lime: [0, 5000, 10000],
        check: [0, 1000, 2000],
        radio: [500, 1000, 1500],
        detartrage_simple: [2000, 3000, 4000],
        detartrage_complet: [4000, 5000, 6000],
        polissage: [1000, 2000, 3000],
      };

      const prices = PRESET_PRICES[activeQuickAction];
      if (prices) {
        setQuickActionPrice(prices[0]);
        setQuickActionGlobalPrice(prices[1] || prices[0]);
        setQuickActionPaid(prices[0]); // Default to fully paid session
      } else {
        setQuickActionPrice("");
        setQuickActionGlobalPrice("");
        setQuickActionPaid("");
      }
    }
  }, [selectedToothForQuickAction, activeQuickAction]);

  const closeAllSections = useCallback(() => {
    setActiveDossierTab("odontogram");
    setShowMedicalBanner(false);
    setShowMedicationBanner(false);
    setShowAppointments(false);
    setIsEditingPatient(false);
    setIsEditingMedicalSidebar(false);
    setShowPrintOptions(false);
    setIsAddingTreatment(false);
    setFormSubmitted(false);
    setIsNewSessionPage(false);
    setIsAddingPrescription(false);
    setEditingProtocol(null);
    setActiveProtocolIds([]);
    setShowNextActions(false);
    setShowActSuggestionsSidebar(false);
    setSelectedActForPrices(null);
    setSelectedSubAct(null);
    setIsWaitingConfirmOpen(false);
    setIsAppointmentDoctorOpen(false);
    setIsFlipped(false);
    setIsDocumentFlipped(false);
    setIsPrescriptionMode(false);
    setOrdonnanceTargetTooth(null);
    setRestoredOdontogramTooth(null);
    setIsShowingOrdonnancePresets(false);

    setSelectedToothForQuickAction(null);
    setIsAbsenceMode(false);
    setIsOrientationMode(false);
    setIsCertificatMode(false);
    setIsAnalyseMode(false);
    setIsRadioMode(false);
    setShowCertificatTitles(false);
    setShowOrientationTitles(false);
    setIsDocumentBackFlipped(false);
    setDocBackContent("");
    setShowDiseasesTable(false);
    setShowConduiteTable(false);
    setShowEntertainment(false);
    setShowAiPanel(false);
    setShowNotes(false);
    setIsMobileOdontogramOpen(false);
    setSelectedOdontogramTooth(null);
    setShowAllDetails(false);
  }, []);

  // Écoute des actions d'impression déclenchées depuis la barre supérieure (bouton Impression à gauche d'Agenda)
  useEffect(() => {
    const handlePrintTrigger = (e: any) => {
      const { action, preset, absenceType, absenceTitle } = e.detail || {};
      closeAllSections();
      if (action === "ordonnance") {
        setIsPrescriptionMode(true);
        setActiveDossierTab("odontogram");
      } else if (action === "radio") {
        setIsRadioMode(true);
        setActiveDossierTab("odontogram");
      } else if (action === "orientation") {
        if (preset) {
          docState.handleApplyPreset("orient", preset);
        } else {
          docState.setOrientationTitle("Lettre d'Orientation");
          docState.setOrientationContent("");
        }
        setIsOrientationMode(true);
        setActiveDossierTab("odontogram");
      } else if (action === "certificat") {
        if (preset) {
          docState.handleApplyPreset("report", preset);
        } else {
          docState.setCertificatTitle("Certificat Médical");
          docState.setCertificatContent("");
        }
        setIsCertificatMode(true);
        setActiveDossierTab("odontogram");
      } else if (action === "absence") {
        setIsAbsenceMode(true);
        if (docState.handleSelectAbsenceType) {
          docState.handleSelectAbsenceType(absenceType || "arret");
        } else if (docState.setAbsenceType) {
          docState.setAbsenceType(absenceType || "arret");
        }
        setAbsenceTitle(absenceTitle || "Arrêt de Travail");
        setActiveDossierTab("odontogram");
      } else if (action === "settings") {
        setShowDocumentSettingsModal(true);
      }
    };

    window.addEventListener("dossier-trigger-print", handlePrintTrigger);
    return () => {
      window.removeEventListener("dossier-trigger-print", handlePrintTrigger);
    };
  }, [closeAllSections, docState, setAbsenceTitle]);

  const analyzeWithAi = async () => {
    setIsAiAnalyzing(true);
    closeAllSections();
    setIsFlipped(true);
    setShowAiPanel(true);
    setAiAnalysis("");
    try {
      const response = await fetch("/api/ai/analyze-patient", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient: currentPatient,
          treatments: treatments,
          appointments: propAppointments || [],
        }),
      });

      if (response.status === 429) {
        setAiAnalysis(
          "### ⚠️ Quota AI dépassé\n\nLa limite quotidienne de 20 analyses gratuites a été atteinte pour ce projet. Veuillez réessayer demain ou configurer une clé API payante dans les réglages.",
        );
        return;
      }

      const data = await response.json();
      if (data.error) throw new Error(data.error);
      setAiAnalysis(data.analysis);
    } catch (error: any) {
      setAiAnalysis("### ⚠️ Erreur d'analyse\n" + error.message);
    } finally {
      setIsAiAnalyzing(false);
    }
  };

  useEffect(() => {
    if (propAppointments && patient.id) {
      const patientApps = propAppointments.filter(
        (a) => String(a.patientId) === String(patient.id),
      );

      // If we already have appointments from a direct fetch, we might want to keep them if propAppointments is empty
      // but usually propAppointments IS the source of truth from App.tsx.
      // We only update if propAppointments actually changed or was populated.
      setAllAppointments((prev) => {
        // If propAppointments is just empty but prev had stuff, it might be a global fetch failure in App.tsx
        // In that case, we might want to keep the local fetch results.
        if (
          patientApps.length === 0 &&
          prev.length > 0 &&
          propAppointments.length === 0
        ) {
          return prev;
        }
        return patientApps;
      });

      const future = patientApps.find((a: Appointment) => {
        const appDate = new Date(a.date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return (
          appDate >= today &&
          (a.status === "scheduled" || a.status === "confirmed")
        );
      });
      setFutureAppointment(future || null);
    }
  }, [propAppointments, patient.id]);

  useEffect(() => {
    if (patient.id) {
      setLocalPatient(patient);
      setTreatments(storage.getPatientTreatments(patient.id));
      setInfoValue(patient.information || "");
      setNotesContent(patient.information || "");

      // Staggered loading for API calls to avoid connection pool issues
      const loadData = async () => {
        try {
          await loadTreatments();
          await new Promise((r) => setTimeout(r, 200));
          await checkFutureAppointment();
          await new Promise((r) => setTimeout(r, 200));
          await fetchLocalIp();
        } catch (err) {
          console.error("Error loading dossier data:", err);
        }
      };

      loadData();

      // Ensure we scroll to the top when opening a new dossier
      window.scrollTo(0, 0);
    }
  }, [patient.id]);

  useEffect(() => {
    // Hide scrollbar on mount
    document.body.classList.add("no-scrollbar");
    return () => {
      // Restore scrollbar on unmount
      document.body.classList.remove("no-scrollbar");
    };
  }, []);


  const fetchLocalIp = async (retries = 2) => {
    // Avoid redundant fetches if we already have a value and it's not a retry
    if (localIp && retries === 2) return;

    const savedIp = localStorage.getItem("custom_local_ip");
    if (savedIp) {
      setLocalIp(savedIp);
      return;
    }
    try {
      const url = `/api/local-ip`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        const detectedIp = data.ip || "localhost";
        setLocalIp(detectedIp);
      } else {
        // If server returns an error, don't retry as it's likely a persistent issue
        console.warn(`Local IP fetch returned status: ${res.status}`);
        if (!localIp) {
          setLocalIp("localhost");
        }
      }
    } catch (e) {
      // Graceful handling for network errors (common in some sandboxed/preview environments)
      if (retries > 0) {
        setTimeout(() => fetchLocalIp(retries - 1), 3000);
      } else {
        if (!localIp) {
          setLocalIp("localhost");
        }
      }
    }
  };

  const checkFutureAppointment = async (retries = 2) => {
    if (!patient.id) return;

    // Preference: use props if available and they contain appointments for this patient
    if (propAppointments && propAppointments.length > 0) {
      const patientApps = propAppointments.filter(
        (a) => String(a.patientId) === String(patient.id),
      );
      if (patientApps.length > 0) {
        setAllAppointments(patientApps);
        const future = patientApps.find((a: Appointment) => {
          const appDate = new Date(a.date);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return (
            appDate >= today &&
            (a.status === "scheduled" || a.status === "confirmed")
          );
        });
        if (future) {
          setFutureAppointment(future);
        }
        return;
      }
    }

    try {
      const url = `/api/patients/${encodeURIComponent(patient.id)}/appointments?t=${Date.now()}`;
      const res = await fetch(url);
      if (res.ok) {
        const apps = await res.json();

        // Use the appointments from server as the source of truth for this patient
        setAllAppointments(apps || []);

        const future = apps.find((a: Appointment) => {
          const appDate = new Date(a.date);
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          return (
            appDate >= today &&
            (a.status === "scheduled" || a.status === "confirmed")
          );
        });
        if (future) {
          setFutureAppointment(future);
        }
      } else {
        console.warn(
          `[Dossier] Failed to fetch appointments for patient ${patient.id}. Status: ${res.status}`,
        );
      }
    } catch (e: any) {
      // If it's a "Failed to fetch" (Network Error), don't spam the console too much
      if (e.message === "Failed to fetch") {
        // Redundant log removed
      } else {
        console.error(
          `[Dossier] Error fetching appointments for patient ${patient.id}:`,
          e.message,
        );
      }

      if (retries > 0) {
        setTimeout(() => checkFutureAppointment(retries - 1), 3000);
      }
    }
  };

    const loadTreatments = async (retries = 5) => {
    if (!patient.id) return;
    try {
      const ts = await storage.getPatientTreatments(patient.id);
      setTreatments(ts || []);
    } catch (e) {
      console.error(
        `Failed to fetch treatments (retries left: ${retries}):`,
        e,
      );
      if (retries > 0) {
        setTimeout(() => loadTreatments(retries - 1), 3000);
      }
    }
  };

  const _renderTypeActeField = () => (
    <div
      className={`space-y-2 group ${(isEditingGlobalTreatment === null && !isNewSessionPage) || (isNewSessionPage && !!newTreatment.groupId) ? "opacity-50 pointer-events-none" : ""}`}
    >
      <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-2 group-focus-within:text-blue-600 transition-colors flex items-center gap-2">
        <Activity size={12} className="text-blue-600" />
        {lang === "ar" ? "نوع العلاج" : "Type d'acte"}
      </label>
      <div className="space-y-2">
        <div className="relative group/input">
          <input
            type="text"
            required
            readOnly={
              (isEditingGlobalTreatment === null && !isNewSessionPage) ||
              (isNewSessionPage && !!newTreatment.groupId)
            }
            disabled={
              (isEditingGlobalTreatment === null && !isNewSessionPage) ||
              (isNewSessionPage && !!newTreatment.groupId)
            }
            className={`w-full border-2 rounded-2xl py-3 px-4 pr-10 outline-none focus:ring-4 transition-all font-black text-sm shadow-[0_8px_20px_-8px_rgba(30,58,138,0.3)] ${
              newTreatment.type
                ? `${getActColors(newTreatment.type).bg} ${getActColors(newTreatment.type).text} ${getActColors(newTreatment.type).border} focus:ring-indigo-100 focus:border-indigo-500`
                : (isEditingGlobalTreatment === null && !isNewSessionPage) ||
                    (isNewSessionPage && !!newTreatment.groupId)
                  ? "bg-slate-50 border-slate-200 text-slate-400"
                  : "bg-white border-blue-400 text-slate-950 focus:ring-blue-100 focus:border-blue-700"
            }`}
            value={newTreatment.type || ""}
            onChange={(e) => {
              const newType = e.target.value;
              const currentAct = newTreatment.acte_realise;
              let updatedAct = currentAct;
              let updatedPrice = newTreatment.price;
              let updatedGlobal = newTreatment.globalEstimatedPrice;

              if (currentAct && newType) {
                const actMatch = allAvailableActs.find(
                  (a) => a.label === currentAct,
                );
                if (actMatch) {
                  const isCompatible =
                    actMatch.categoryId.toLowerCase() ===
                      newType.toLowerCase() ||
                    actMatch.categoryLabelFr.toLowerCase() ===
                      newType.toLowerCase() ||
                    (actMatch.categoryLabelAr || "").toLowerCase() ===
                      newType.toLowerCase();
                  if (!isCompatible) {
                    updatedAct = "";
                    updatedPrice = 0;
                    updatedGlobal = 0;
                  }
                }
              }

              setNewTreatment({
                ...newTreatment,
                type: newType,
                acte_realise: updatedAct,
                price: updatedPrice,
                globalEstimatedPrice: updatedGlobal,
              });
              setShowActSuggestionsSidebar(true);
              setSelectedActForPrices(null);
            }}
            onFocus={() => {
              if (isEditingGlobalTreatment !== null || isNewSessionPage) {
                setShowActSuggestionsSidebar(true);
                setSelectedActForPrices(null);
              }
            }}
            onClick={() => {
              if (isEditingGlobalTreatment !== null || isNewSessionPage) {
                setShowActSuggestionsSidebar(true);
                setSelectedActForPrices(null);
              }
            }}
            placeholder={
              lang === "ar"
                ? "اختر أو اكتب نوع العلاج (ODF, détartrage...)"
                : "Saisir le type d'acte (ODF, détartrage...)"
            }
          />
          <button
            type="button"
            disabled={
              (isEditingGlobalTreatment === null && !isNewSessionPage) ||
              (isNewSessionPage && !!newTreatment.groupId)
            }
            onClick={() => setIsTypePickerOpen(true)}
            className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center hover:bg-blue-600 hover:text-white transition-all shadow-sm border border-blue-100 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronDown
              size={18}
              className={`transition-transform duration-300 ${isTypePickerOpen ? "rotate-180" : ""}`}
            />
          </button>
        </div>
      </div>
    </div>
  );

  const _renderActeRealiseField = () => (
    <div
      className={`space-y-2 group relative ${isEditingGlobalTreatment === null && !isNewSessionPage ? "opacity-50 pointer-events-none" : ""}`}
    >
      <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-2 group-focus-within:text-blue-700 transition-colors flex items-center gap-2">
        <ClipboardList size={14} className="text-blue-700" />
        "Acte réalisé"
      </label>
      <div className="relative">
        <textarea
          disabled={isEditingGlobalTreatment === null && !isNewSessionPage}
          className={`w-full border-2 rounded-2xl py-3 pl-4 pr-12 outline-none focus:ring-4 transition-all font-black text-slate-950 text-sm shadow-[0_10px_25px_-10px_rgba(30,58,138,0.4)] min-h-[52px] ${
            isEditingGlobalTreatment === null && !isNewSessionPage
              ? "bg-slate-50 border-slate-200 text-slate-400"
              : formSubmitted &&
                  (!newTreatment.acte_realise ||
                    newTreatment.acte_realise.trim() === "")
                ? "bg-rose-50 border-rose-500 focus:ring-rose-100 focus:border-rose-700 animate-pulse"
                : "bg-white border-blue-500 focus:ring-blue-100 focus:border-blue-700"
          }`}
          value={newTreatment.acte_realise || ""}
          onChange={(e) => {
            const val = e.target.value;
            const isClearing = !val || val.trim() === "";
            setNewTreatment({
              ...newTreatment,
              acte_realise: val,
              price: isClearing ? 0 : newTreatment.price,
              globalEstimatedPrice: isClearing
                ? 0
                : newTreatment.globalEstimatedPrice,
            });
            setSelectedActForPrices(null);
          }}
          onFocus={(e) => {
            if (isEditingGlobalTreatment !== null || isNewSessionPage) {
              setSelectedActForPrices(null);
              e.currentTarget.setSelectionRange(
                0,
                e.currentTarget.value.length,
              );
            }
          }}
          onClick={(e) => {
            if (isEditingGlobalTreatment !== null || isNewSessionPage) {
              setSelectedActForPrices(null);
              e.currentTarget.setSelectionRange(
                0,
                e.currentTarget.value.length,
              );
            }
          }}
          placeholder={
            lang === "ar"
              ? "اكتب أو اختر الإجراء..."
              : "Taper ou choisir l'acte réalisé..."
          }
        />
      </div>
    </div>
  );

  const _renderMotifField = () => (
    <div
      className={`space-y-2 group ${(isEditingGlobalTreatment === null && !isNewSessionPage) || (isNewSessionPage && !!newTreatment.groupId) ? "opacity-50 pointer-events-none" : ""}`}
    >
      <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-2 group-focus-within:text-blue-600 transition-colors flex items-center gap-2">
        <FileText size={12} className="text-indigo-600" />
        {lang === "ar" ? "سبب الاستشارة" : "Motif"}
      </label>
      <input
        type="text"
        disabled={
          (isEditingGlobalTreatment === null && !isNewSessionPage) ||
          (isNewSessionPage && !!newTreatment.groupId)
        }
        className={`w-full border-2 rounded-2xl py-3 px-4 outline-none focus:ring-4 transition-all font-black text-slate-950 text-sm shadow-sm ${
          (isEditingGlobalTreatment === null && !isNewSessionPage) ||
          (isNewSessionPage && !!newTreatment.groupId)
            ? "bg-slate-50 border-slate-200 text-slate-400"
            : "bg-white border-indigo-200 focus:ring-indigo-100 focus:border-indigo-500"
        }`}
        value={newTreatment.motif || ""}
        onChange={(e) =>
          setNewTreatment({ ...newTreatment, motif: e.target.value })
        }
        placeholder="Motif..."
      />
    </div>
  );

  const _handleDeleteTreatment = async (
    id: string,
    isGroup: boolean = false,
  ) => {
    const title =
      lang === "ar"
        ? "حذف العلاج"
        : lang === "fr"
          ? "Supprimer le traitement"
          : "Delete treatment";
    const confirmMsg = isGroup
      ? lang === "ar"
        ? "هل أنت متأكد من حذف هذا العلاج بالكامل؟"
        : lang === "en"
        ? "Are you sure you want to delete this entire treatment?"
        : "Voulez-vous vraiment supprimer tout ce traitement ?"
      : lang === "ar"
        ? "هل أنت متأكد من حذف هذه الحصة؟"
        : lang === "en"
        ? "Are you sure you want to delete this session?"
        : "Voulez-vous vraiment supprimer cette séance ?";

    showConfirm(title, confirmMsg, async () => {
      try {
        const targetTx = treatments.find((t) => String(t.id) === String(id));
        const success = await storage.deleteTreatment(String(id));
        if (success) {
          const nextTreatments = treatments.filter(
            (t) => String(t.id) !== String(id),
          );
          setTreatments(nextTreatments);
          clearOrphanedProtheseArchStates(nextTreatments);
          if (targetTx) {
            await deleteLinkedPrescriptionsForTreatments([targetTx]);
          }
        } else {
          alert(
            lang === "ar"
              ? "فشل الحذف. ربما لم يعد موجوداً."
              : lang === "en"
              ? "Deletion failed. It may no longer exist."
              : "Échec de la suppression. Elle n'existe peut-être plus."
          );
        }
      } catch (e) {
        console.error("Failed to delete treatment:", e);
      }
    });
  };

  const _handleSaveStandardSession = async (session: Partial<Treatment>) => {
    if (!activeStandardGroupKey) return;

    try {
      const groupItems = treatments.filter((t) => {
        const tKey =
          t.toothNumber && t.toothNumber.length > 0
            ? [...t.toothNumber]
                .sort((a, b) => parseInt(a) - parseInt(b))
                .join(", ")
            : "No-Dent";
        return tKey === activeStandardGroupKey;
      });

      const referenceItem: any = groupItems[0] || {};

      const treatmentToSave: Treatment = {
        id:
          session.id ||
          `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
        patientId: patient.id,
        toothNumber:
          activeStandardGroupKey === "No-Dent"
            ? []
            : activeStandardGroupKey.split(",").map((s) => s.trim()),
        type: session.type || "",
        price: session.price || 0,
        paid: session.paid || 0,
        date: session.date || new Date().toISOString(),
        observation: session.observation || "",
        groupId:
          referenceItem.groupId ||
          Date.now().toString(36) + Math.random().toString(36).substring(2),
        globalEstimatedPrice: session.id
          ? (session.globalEstimatedPrice ??
            referenceItem.globalEstimatedPrice ??
            0)
          : referenceItem.globalEstimatedPrice || 0,
        acte_realise: session.type || "",
        isFinished: referenceItem.isFinished || false,
        cavityData: referenceItem.cavityData || { locations: [], depth: "" },
        subSessions: session.id
          ? session.subSessions || referenceItem.subSessions || []
          : session.subSessions || [],
      };

      if (session.id) {
        await storage.updateTreatment(treatmentToSave);
      } else {
        await storage.saveTreatment(treatmentToSave);
      }

      const refreshTreatments = await storage.getPatientTreatments(patient.id);
      setTreatments(refreshTreatments);

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم الحفظ بنجاح"
              : lang === "en"
              ? "Saved successfully"
              : "Enregistré avec succès",
          type: "success",
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (err) {
      console.error("Failed to save standard session:", err);
    }
  };

  const _handleDeleteStandardSession = async (sessionId: string) => {
    try {
      const targetTx = treatments.find((t) => String(t.id) === String(sessionId));
      await storage.deleteTreatment(sessionId);
      if (targetTx) {
        await deleteLinkedPrescriptionsForTreatments([targetTx]);
      }
      const refreshTreatments = await storage.getPatientTreatments(patient.id);
      setTreatments(refreshTreatments);
      clearOrphanedProtheseArchStates(refreshTreatments);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم الحذف بنجاح"
              : lang === "en"
              ? "Deleted successfully"
              : "Supprimé avec succès",
          type: "success",
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (err) {
      console.error("Failed to delete standard session:", err);
    }
  };

  const _handleDeleteTreatmentGroup = async (groupItems: any[]) => {
    const sessionCount = groupItems.filter(
      (item) => !item.isRegistration,
    ).length;
    const title =
      lang === "ar"
        ? "حذف المجموعة"
        : lang === "en"
        ? "Delete group"
        : "Supprimer le groupe";
    const confirmMsg =
      lang === "ar"
        ? `هل أنت متأكد من حذف كامل العلاج (${sessionCount} حصص)؟`
        : lang === "en"
        ? `Are you sure you want to delete the entire treatment (${sessionCount} session${sessionCount > 1 ? "s" : ""})?`
        : `Êtes-vous sûr de vouloir supprimer tout le traitement (${sessionCount} séances) ?`;

    showConfirm(title, confirmMsg, async () => {
      try {
        const idsToDelete = groupItems.map((t) => String(t.id));

        let success = false;
        if (storage.deleteTreatmentBulk) {
          success = await storage.deleteTreatmentBulk(idsToDelete);
        } else {
          for (const id of idsToDelete) {
            await storage.deleteTreatment(id);
          }
          success = true;
        }
        if (success) {
          const idsSet = new Set(idsToDelete);
          const nextTreatments = treatments.filter(
            (t) => !idsSet.has(String(t.id)),
          );
          setTreatments(nextTreatments);
          clearOrphanedProtheseArchStates(nextTreatments);
          await deleteLinkedPrescriptionsForTreatments(groupItems);
        } else {
          alert(
            lang === "ar"
              ? "فشل حذف المجموعة."
              : lang === "en"
              ? "Failed to delete group."
              : "Échec de la suppression du groupe."
          );
        }
      } catch (e) {
        console.error("Failed to delete treatment group:", e);
      }
    });
  };

  const handleUpdateTreatment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingTreatment) {
      await storage.updateTreatment(editingTreatment);

      // Auto-finish previous sessions logic
      if (editingTreatment.isFinished) {
        const groupKey =
          editingTreatment.toothNumber &&
          editingTreatment.toothNumber.length > 0
            ? [...editingTreatment.toothNumber]
                .sort((a, b) => parseInt(a) - parseInt(b))
                .join(", ")
            : "No-Dent";

        const currentTreatmentDate = new Date(editingTreatment.date).getTime();

        const siblings = treatments.filter((t) => {
          const tKey =
            t.toothNumber && t.toothNumber.length > 0
              ? [...t.toothNumber]
                  .sort((a, b) => parseInt(a) - parseInt(b))
                  .join(", ")
              : "No-Dent";
          return (
            tKey === groupKey &&
            t.id !== editingTreatment.id &&
            !t.isFinished &&
            new Date(t.date).getTime() < currentTreatmentDate
          );
        });

        for (const sibling of siblings) {
          await storage.saveTreatment({ ...sibling, isFinished: true });
        }

        // Refresh local state for all siblings
        setTreatments((prev) =>
          prev.map((t) => {
            const isSibling = siblings.some((s) => s.id === t.id);
            if (t.id === editingTreatment.id) return editingTreatment;
            if (isSibling) return { ...t, isFinished: true };
            return t;
          }),
        );
      } else {
        setTreatments((prev) =>
          prev.map((t) =>
            t.id === editingTreatment.id ? editingTreatment : t,
          ),
        );
      }

      setEditingTreatment(null);

      if (onStatusUpdate) {
        onStatusUpdate("finished");
      }
    }
  };

  const handleAddTreatment = async (
    e?: React.FormEvent | null,
    treatmentOverride?: Partial<Treatment>,
  ) => {
    if (e) e.preventDefault();
    if (isSubmittingTreatment) return;

    const tx = treatmentOverride
      ? { ...newTreatment, ...treatmentOverride }
      : newTreatment;

    if (
      !editingTreatmentId &&
      promptWorkspacePerformingDoctor &&
      !tx.doctor &&
      !selectedWorkspacePerformingDoctor
    ) {
      setWorkspaceDoctorError("Veuillez sélectionner le médecin ayant réalisé cet acte.");
      return;
    }

    // Allowed saving a treatment without filling the 'acte_realise' field as requested by the user
    setWorkspaceDoctorError("");
    setFormSubmitted(false);
    setIsSubmittingTreatment(true);
    try {
      if (tx.type && tx.price !== undefined) {
        if (editingTreatmentId) {
          // Handle Update
          const original = treatments.find((t) => t.id === editingTreatmentId)!;
          const updatedTreatment: Treatment = {
            ...original,
            ...tx,
            id: editingTreatmentId,
            patientId: currentPatient.id,
            price: Number(tx.price || 0),
            paid: Number(tx.paid || 0),
            globalEstimatedPrice: Number(
              tx.globalEstimatedPrice || original.globalEstimatedPrice || 0,
            ),
          } as Treatment;

          // Sync specialized financial data
          if (updatedTreatment.odfData) {
            updatedTreatment.odfData.financial.totalAgreement =
              updatedTreatment.globalEstimatedPrice;
          }
          if (updatedTreatment.protheseTotaleData) {
            const newPaid = Number(updatedTreatment.paid || 0);
            const instSum = (
              updatedTreatment.protheseTotaleData.financial?.installments || []
            ).reduce((sum, inst) => sum + inst.amount, 0);
            const stepsSum = (
              updatedTreatment.protheseTotaleData.steps || []
            ).reduce((sum: number, step: any) => sum + (step.amount || 0), 0);
            updatedTreatment.protheseTotaleData.financial = {
              ...updatedTreatment.protheseTotaleData.financial,
              totalAgreement: updatedTreatment.globalEstimatedPrice,
              advancePayment: Math.max(0, newPaid - instSum - stepsSum),
            };
          }
          if (updatedTreatment.bridgeData) {
            updatedTreatment.bridgeData.financial.totalAgreement =
              updatedTreatment.globalEstimatedPrice;
          }

          await storage.saveTreatment(updatedTreatment);

          const groupKey =
            updatedTreatment.toothNumber &&
            updatedTreatment.toothNumber.length > 0
              ? [...updatedTreatment.toothNumber]
                  .sort((a, b) => parseInt(a) - parseInt(b))
                  .join(", ")
              : "No-Dent";

          // Auto-finish siblings if this one is marked as finished
          let updatedSiblings: string[] = [];
          if (tx.isFinished) {
            const currentTreatmentDate = new Date(
              updatedTreatment.date,
            ).getTime();

            const siblings = treatments.filter((t) => {
              const tKey =
                t.toothNumber && t.toothNumber.length > 0
                  ? [...t.toothNumber]
                      .sort((a, b) => parseInt(a) - parseInt(b))
                      .join(", ")
                  : "No-Dent";
              return (
                tKey === groupKey &&
                t.id !== editingTreatmentId &&
                !t.isFinished &&
                new Date(t.date).getTime() < currentTreatmentDate
              );
            });

            for (const sibling of siblings) {
              await storage.saveTreatment({
                ...sibling,
                isFinished: true,
                globalEstimatedPrice: updatedTreatment.globalEstimatedPrice,
              });
              updatedSiblings.push(sibling.id);
            }
          } else if (
            tx.globalEstimatedPrice !== original.globalEstimatedPrice
          ) {
            // Even if not finishing, propagate global price change to all siblings
            const siblings = treatments.filter((t) => {
              const tKey =
                t.toothNumber && t.toothNumber.length > 0
                  ? [...t.toothNumber]
                      .sort((a, b) => parseInt(a) - parseInt(b))
                      .join(", ")
                  : "No-Dent";
              return tKey === groupKey && t.id !== editingTreatmentId;
            });
            for (const sibling of siblings) {
              await storage.saveTreatment({
                ...sibling,
                globalEstimatedPrice: updatedTreatment.globalEstimatedPrice,
              });
            }
          }

          setTreatments((prev) =>
            prev.map((t) => {
              const tKey =
                t.toothNumber && t.toothNumber.length > 0
                  ? [...t.toothNumber]
                      .sort((a, b) => parseInt(a) - parseInt(b))
                      .join(", ")
                  : "No-Dent";

              if (t.id === editingTreatmentId) return updatedTreatment;
              if (tKey === groupKey) {
                return {
                  ...t,
                  isFinished: updatedSiblings.includes(t.id)
                    ? true
                    : t.isFinished,
                  globalEstimatedPrice: updatedTreatment.globalEstimatedPrice,
                };
              }
              return t;
            }),
          );

          setIsAddingTreatment(false);
          setIsEditingGlobalTreatment(false);
          setEditingTreatmentId(null);
          setSelectedSubAct(null);
          setShowActSuggestionsSidebar(false);
        } else {
          // Handle New
          const typeLower = tx.type?.toLowerCase() || "";
          const actLower = tx.acte_realise?.toLowerCase() || "";
          const combined = `${typeLower} ${actLower}`;
          const isODF =
            combined.includes("odf") ||
            combined.includes("تقويم") ||
            combined.includes("ortho");
          const isPT =
            combined.includes("totale") ||
            combined.includes("طقم كامل") ||
            combined.includes("طقم") ||
            combined.includes("prophèse totale");
          const isBridge =
            combined.includes("bridge") ||
            combined.includes("جسر") ||
            combined.includes("جسور") ||
            combined.includes("fixe");
          const isImplantology =
            (combined.includes("implant") ||
              combined.includes("زراعة") ||
              combined.includes("implantologie")) &&
            !combined.includes("prothes") &&
            !combined.includes("prothès") &&
            !combined.includes("بدلة") &&
            !combined.includes("طقم");
          const isChirurgie =
            combined.includes("chirurgie") ||
            combined.includes("extraction") ||
            combined.includes("جراحة") ||
            combined.includes("قلع");
          const isFacetteCeramique =
            combined.includes("facette") &&
            (combined.includes("céram") || combined.includes("ceram"));
          const isFacetteEmax =
            combined.includes("emax") || combined.includes("e-max");
          const isFacetteComposite =
            combined.includes("facette") && combined.includes("composite");
          const isRestaurationEsthetique =
            combined.includes("restauration") &&
            (combined.includes("esth") ||
              combined.includes("esthetique") ||
              combined.includes("esthétique"));
          const isParodontologie =
            combined.includes("parodont") ||
            combined.includes("détartrage") ||
            combined.includes("detartrage") ||
            combined.includes("أمراض اللثة") ||
            combined.includes("تنظيف الأسنان");

          if (isParodontologie) {
            const existing = treatments.find((t) => {
              const tTypeLower = (t.type || "").toLowerCase();
              const tActLower = (t.acte_realise || "").toLowerCase();
              const tCombined = `${tTypeLower} ${tActLower}`;
              return (
                tCombined.includes("parodont") ||
                tCombined.includes("détartrage") ||
                tCombined.includes("detartrage") ||
                tCombined.includes("أمراض اللثة") ||
                tCombined.includes("تنظيف الأسنان") ||
                tTypeLower.includes("parodont") ||
                tTypeLower.includes("أمراض اللثة")
              );
            });

            if (existing) {
              const currentData = existing.parodontologieData || {
                initialBilan: {
                  photos: [],
                  indicePlaque: "Moyen",
                  indiceTartre: "Modéré",
                  mobiliteDentaire: "Aucune",
                  saignementSondage: "Non",
                  observations: "",
                },
                steps: [],
                financial: {
                  totalAgreement: 0,
                  advancePayment: 0,
                  installments: [],
                },
              };

              const newStep = {
                id: "step_" + Date.now(),
                date: new Date().toISOString().split("T")[0],
                step: tx.acte_realise || tx.type || "Détartrage supra-gingival",
                notes: tx.observation || "",
                amount: Number(tx.price || 0),
                toothNumber:
                  tx.toothNumber && tx.toothNumber.length > 0
                    ? tx.toothNumber[0]
                    : "",
              };

              const updatedSteps = [...(currentData.steps || []), newStep];
              const additionalPrice = Number(tx.price || 0);
              const additionalPaid = Number(tx.paid || 0);

              const newPriceSync =
                (currentData.financial?.totalAgreement ||
                  existing.globalEstimatedPrice ||
                  0) + additionalPrice;
              const newPaidSync = (existing.paid || 0) + additionalPaid;

              const updatedParodontologieData = {
                ...currentData,
                steps: updatedSteps,
                financial: {
                  ...currentData.financial,
                  totalAgreement: newPriceSync,
                  advancePayment: newPaidSync,
                },
              };

              const updatedTreatment = {
                ...existing,
                paid: newPaidSync,
                globalEstimatedPrice: newPriceSync,
                price: (existing.price || 0) + additionalPrice,
                parodontologieData: updatedParodontologieData,
              };

              await storage.updateTreatment(updatedTreatment);

              setTreatments((prev) =>
                prev.map((t) =>
                  t.id === updatedTreatment.id ? updatedTreatment : t,
                ),
              );

              setIsAddingTreatment(false);
              setIsEditingGlobalTreatment(false);
              setShowActSuggestionsSidebar(false);
              setActiveParodontologieTreatment(updatedTreatment);

              setFormSubmitted(false);
              setNewTreatment({
                type: "",
                price: 0,
                paid: 0,
                globalEstimatedPrice: 0,
                date: new Date().toISOString(),
                toothNumber: [],
                description: "",
                observation: "",
                motif: "",
                acte_realise: "",
                isFinished: false,
              });
              setSelectedSubAct(null);

              if (setSuccessToast) {
                setSuccessToast({
                  show: true,
                  message:
                    lang === "ar"
                      ? "تمت إضافة الخطوة للملف بنجاح"
                      : lang === "en"
                      ? "Step added to file successfully"
                      : "Étape ajoutée au dossier avec succès",
                  type: "success",
                });
                setTimeout(
                  () => setSuccessToast({ show: false, message: "" }),
                  3050,
                );
              }
              return;
            }
          }

          if (isChirurgie) {
            const existing = treatments.find((t) => {
              const tTypeLower = (t.type || "").toLowerCase();
              const tActLower = (t.acte_realise || "").toLowerCase();
              const tCombined = `${tTypeLower} ${tActLower}`;
              return (
                tCombined.includes("chirurgie") ||
                tCombined.includes("extraction") ||
                tCombined.includes("جراحة") ||
                tCombined.includes("قلع") ||
                tTypeLower.includes("chirurgie") ||
                tTypeLower.includes("جراحة")
              );
            });

            if (existing) {
              const currentData = existing.chirurgieData || {
                initialBilan: {
                  photos: [],
                  typeAnesthesie: "Locale",
                  saignement: "Normal",
                  complications: "Aucune",
                  observations: "",
                },
                steps: [],
                financial: {
                  totalAgreement: 0,
                  advancePayment: 0,
                  installments: [],
                },
              };

              const newStep = {
                id: "step_" + Date.now(),
                date: new Date().toISOString().split("T")[0],
                step: tx.acte_realise || tx.type || "Extraction simple",
                notes: tx.observation || "",
                amount: Number(tx.price || 0),
                toothNumber:
                  tx.toothNumber && tx.toothNumber.length > 0
                    ? tx.toothNumber[0]
                    : "",
              };

              const updatedSteps = [...(currentData.steps || []), newStep];
              const additionalPrice = Number(tx.price || 0);
              const additionalPaid = Number(tx.paid || 0);

              const newPriceSync =
                (currentData.financial?.totalAgreement ||
                  existing.globalEstimatedPrice ||
                  0) + additionalPrice;
              const newPaidSync = (existing.paid || 0) + additionalPaid;

              const updatedChirurgieData = {
                ...currentData,
                steps: updatedSteps,
                financial: {
                  ...currentData.financial,
                  totalAgreement: newPriceSync,
                  advancePayment: newPaidSync,
                },
              };

              const updatedTreatment = {
                ...existing,
                paid: newPaidSync,
                globalEstimatedPrice: newPriceSync,
                price: (existing.price || 0) + additionalPrice,
                chirurgieData: updatedChirurgieData,
              };

              await storage.updateTreatment(updatedTreatment);

              setTreatments((prev) =>
                prev.map((t) =>
                  t.id === updatedTreatment.id ? updatedTreatment : t,
                ),
              );

              setIsAddingTreatment(false);
              setIsEditingGlobalTreatment(false);
              setShowActSuggestionsSidebar(false);
              openCorrectChirurgieRegister(updatedTreatment);

              setFormSubmitted(false);
              setNewTreatment({
                type: "",
                price: 0,
                paid: 0,
                globalEstimatedPrice: 0,
                date: new Date().toISOString(),
                toothNumber: [],
                description: "",
                observation: "",
                motif: "",
                acte_realise: "",
                isFinished: false,
              });
              setSelectedSubAct(null);

              if (setSuccessToast) {
                setSuccessToast({
                  show: true,
                  message:
                    lang === "ar"
                      ? "تمت إضافة الخطوة للملف بنجاح"
                      : lang === "en"
                      ? "Step added to file successfully"
                      : "Étape ajoutée au dossier avec succès",
                  type: "success",
                });
                setTimeout(
                  () => setSuccessToast({ show: false, message: "" }),
                  3050,
                );
              }
              return;
            }
          }

          // FOR NEW TREATMENTS (not new sessions for existing ones)
          // If the user chooses "Single Session" (isEditingGlobalTreatment is false), it's finished immediately
          const isSingleSession =
            !isNewSessionPage && !isEditingGlobalTreatment;

          const finalPrice =
            isNewSessionPage || isSingleSession || isEditingGlobalTreatment
              ? Number(tx.price || 0)
              : 0;
          const finalPaid = Number(tx.paid || 0);

          const treatmentId = `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
          const treatment: Treatment = stampNewTreatmentDoctor({
            id: treatmentId,
            patientId: currentPatient.id,
            toothNumber: [],
            type: tx.type!,
            price: finalPrice,
            paid: finalPaid,
            isRegistration: !isNewSessionPage && !isSingleSession,
            isFinished: isSingleSession || tx.isFinished,
            date: new Date().toISOString(),
            globalEstimatedPrice: isSingleSession
              ? finalPrice
              : Number(tx.globalEstimatedPrice || 0),
            groupId: tx.groupId || treatmentId,
            payments:
              finalPaid > 0
                ? [
                    {
                      id: Date.now().toString(),
                      date: new Date().toISOString(),
                      amount: finalPaid,
                      method: currentPaymentMethod,
                      notes: isNewSessionPage
                        ? "Paiement séance"
                        : "Paiement initial / Acompte",
                    },
                  ]
                : [],
            ...tx,
            ...(promptWorkspacePerformingDoctor && selectedWorkspacePerformingDoctor && !tx.doctor
              ? {
                  doctor: selectedWorkspacePerformingDoctor.doctor,
                  doctorId: selectedWorkspacePerformingDoctor.doctorId,
                }
              : {}),
            odfData: isODF
              ? {
                  initialBilan: {
                    photos: [],
                    radios: [],
                    cephalometry: { vertical: "", horizontal: "", notes: "" },
                    occlusionClass: "",
                  },
                  sessions: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    installments: [],
                  },
                  expectedSessions: 12,
                  timeline: [],
                  wireTracker: [],
                }
              : undefined,
            protheseTotaleData: isPT
              ? {
                  initialBilan: {
                    photos: [],
                    dvo: "",
                    teinte: "",
                    forme: "",
                    observations: "",
                    labNotes: "",
                    protheseType: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    labName: "",
                    labCost: 0,
                    installments: [],
                  },
                }
              : undefined,
            bridgeData: isBridge
              ? {
                  initialBilan: {
                    photos: [],
                    material: "",
                    limitType: "",
                    articulator: "",
                    selectedTeeth: [],
                    occlusionNotes: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    labName: "",
                    labCost: 0,
                    installments: [],
                  },
                }
              : undefined,
            implantologieData: isImplantology
              ? {
                  initialBilan: {
                    photos: [],
                    boneDensity: "D2",
                    boneVolume: "Suffisant",
                    sinusAlert: "Éloigné",
                    implantBrand: "",
                    surgicalGuide: "Aucun",
                    observations: "",
                  },
                  details: {
                    toothNumber: "",
                    length: "10mm",
                    diameter: "4.0mm",
                    torque: "35",
                    isqValue: "70",
                    immediateLoading: false,
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    labName: "",
                    labCost: 0,
                    installments: [],
                  },
                }
              : undefined,
            facetteCeramiqueData: isFacetteCeramique
              ? {
                  initialBilan: {
                    photos: [],
                    teinte: "",
                    prepType: "Standard",
                    adaptation: "Excellente",
                    translucency: "Moyenne",
                    selectedTeeth: [],
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    labName: "",
                    labCost: 0,
                    installments: [],
                  },
                }
              : undefined,
            facetteEmaxData: isFacetteEmax
              ? {
                  initialBilan: {
                    photos: [],
                    teinteMoignon: "",
                    teinteDefinite: "",
                    selectedTeeth: [],
                    translucencyLevel: "HT (High Translucency)",
                    prepStyle: "Micro-prep",
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    labName: "",
                    labCost: 0,
                    installments: [],
                  },
                }
              : undefined,
            facetteCompositeData: isFacetteComposite
              ? {
                  initialBilan: {
                    photos: [],
                    selectedTeeth: [],
                    compositeTeinte: "",
                    layeringMethod: "Stratification Directe",
                    polishingBrand: "Sof-Lex & Astropol",
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    installments: [],
                  },
                }
              : undefined,
            restaurationEsthetiqueData: isRestaurationEsthetique
              ? {
                  initialBilan: {
                    photos: [],
                    selectedTeeth: [],
                    restorationType: "Fermeture de diastème",
                    materialUsed: "Composite Nano-hybride",
                    teinteSys: "Système VITA",
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    installments: [],
                  },
                }
              : undefined,
            chirurgieData: isChirurgie
              ? {
                  initialBilan: {
                    photos: [],
                    typeAnesthesie: "Locale",
                    saignement: "Normal",
                    complications: "Aucune",
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    installments: [],
                  },
                }
              : undefined,
            parodontologieData: isParodontologie
              ? {
                  initialBilan: {
                    photos: [],
                    indicePlaque: "Moyen",
                    indiceTartre: "Modéré",
                    mobiliteDentaire: "Aucune",
                    saignementSondage: "Non",
                    observations: "",
                  },
                  steps: [],
                  financial: {
                    totalAgreement: Number(
                      tx.globalEstimatedPrice || tx.price || 0,
                    ),
                    advancePayment: Number(tx.paid || 0),
                    installments: [],
                  },
                }
              : undefined,
          });

          // Nouveau Logique de Paiement/Fin d'acte demandé par l'utilisateur
          // Logic: Sum of previous payments + current requested price >= Total Price
          if (!treatment.isFinished) {
            const groupKey =
              treatment.toothNumber && treatment.toothNumber.length > 0
                ? [...treatment.toothNumber]
                    .sort((a, b) => parseInt(a) - parseInt(b))
                    .join(", ")
                : "No-Dent";

            const related = treatments.filter((t) => {
              const tKey =
                t.toothNumber && t.toothNumber.length > 0
                  ? [...t.toothNumber]
                      .sort((a, b) => parseInt(a) - parseInt(b))
                      .join(", ")
                  : "No-Dent";
              return tKey === groupKey && t.groupId === treatment.groupId;
            });

            // On prend les paiements existants (hors celui-ci s'il est déjà dedans, mais ici treatments est l'état actuel avant sauvegarde)
            const _sumPaidPrior = related
              .filter((t) => t.id !== treatment.id)
              .reduce((sum, t) => sum + (t.paid || 0), 0);

            const _currentPrice = Number(treatment.price || 0);

            // Le budget peut être dans le nouveau ou les anciens
            const _globalBudget = Math.max(
              ...related.map((t) => t.globalEstimatedPrice || 0),
              treatment.globalEstimatedPrice || 0,
              0,
            );

            // Skip finish prompt per user request
          }

          await storage.saveTreatment(treatment);
          setTreatments((prev) => {
            const updated = [treatment, ...prev];
            return Array.from(new Map(updated.map((t) => [t.id, t])).values());
          });

          // Handle wallet deduction if applicable
          if (currentPaymentMethod === "wallet" && treatment.paid > 0) {
            const updatedPatient = {
              ...patient,
              walletBalance: Math.max(
                0,
                (patient.walletBalance || 0) - treatment.paid,
              ),
            };
            await storage.updatePatient(updatedPatient);
            if (onUpdatePatient) onUpdatePatient(updatedPatient);
            setLocalPatient(updatedPatient);
          }

          // Save Session Photos
          if (sessionPhotos.photo1) {
            await storage.savePhoto({
              id: `p1-${treatment.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
              patientId: currentPatient.id,
              treatmentKey: treatment.id,
              type: "session_photo_1",
              url: sessionPhotos.photo1,
              date: new Date().toISOString(),
            });
          }
          if (sessionPhotos.photo2) {
            await storage.savePhoto({
              id: `p2-${treatment.id}-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
              patientId: currentPatient.id,
              treatmentKey: treatment.id,
              type: "session_photo_2",
              url: sessionPhotos.photo2,
              date: new Date().toISOString(),
            });
          }

          setSessionPhotos({ photo1: null, photo2: null });

          // Auto-finish siblings if new one is finished
          if (tx.isFinished) {
            const groupKey =
              treatment.toothNumber && treatment.toothNumber.length > 0
                ? [...treatment.toothNumber]
                    .sort((a, b) => parseInt(a) - parseInt(b))
                    .join(", ")
                : "No-Dent";

            const siblings = treatments.filter((t) => {
              const tKey =
                t.toothNumber && t.toothNumber.length > 0
                  ? [...t.toothNumber]
                      .sort((a, b) => parseInt(a) - parseInt(b))
                      .join(", ")
                  : "No-Dent";
              return tKey === groupKey && !t.isFinished;
            });

            for (const sibling of siblings) {
              await storage.saveTreatment({ ...sibling, isFinished: true });
            }
          }
          setIsAddingTreatment(false);
          setIsEditingGlobalTreatment(false);
          setShowActSuggestionsSidebar(false);

          if (isODF) {
            setActiveODFTreatment(treatment);
          } else if (isPT) {
            setActivePTTreatment(treatment);
          } else if (isBridge) {
            setActiveBridgeTreatment(treatment);
          } else if (isImplantology) {
            setActiveImplantologyTreatment(treatment);
          } else if (isFacetteCeramique) {
            setActiveFacetteCeramiqueTreatment(treatment);
          } else if (isFacetteEmax) {
            setActiveFacetteEmaxTreatment(treatment);
          } else if (isFacetteComposite) {
            setActiveFacetteCompositeTreatment(treatment);
          } else if (isRestaurationEsthetique) {
            setActiveRestaurationEsthetiqueTreatment(treatment);
          } else if (isChirurgie) {
            openCorrectChirurgieRegister(treatment);
          } else if (isParodontologie) {
            setActiveParodontologieTreatment(treatment);
          }
        }

        setFormSubmitted(false);
        setIsBudgetWarningOpen(false);
        setNewTreatment({
          type: "",
          price: 0,
          paid: 0,
          globalEstimatedPrice: 0,
          date: new Date().toISOString(),
          toothNumber: [],
          description: "",
          observation: "",
          motif: "",
          acte_realise: "",
          isFinished: false,
        });
        setSelectedSubAct(null);

        // Auto-finish trigger
        if (onStatusUpdate) {
          onStatusUpdate("finished");
        }
      }
    } catch (err: any) {
      console.error("Failed to save treatment:", err);
      alert(
        lang === "ar"
          ? `فشل الحفظ: ${err.message}`
          : `Échec de l'enregistrement: ${err.message}`,
      );
    } finally {
      setIsSubmittingTreatment(false);
    }
  };

  const handleAddPayment = async (treatmentId: string) => {
    if (newPaymentAmount <= 0) return;
    if (isSubmittingPayment) return;

    const sourceTreatment = treatments.find((t) => t.id === treatmentId);
    if (!sourceTreatment) return;

    setIsSubmittingPayment(true);
    try {
      const paymentId = Date.now().toString();
      const newPayment: PaymentRecord = {
        id: paymentId,
        date: new Date().toISOString(),
        amount: newPaymentAmount,
        method: currentPaymentMethod,
        notes: "Versement",
      };

      // Instead of updating the old treatment's 'paid' field,
      // we create a NEW treatment which acts as a "Versement" session.
      // This matches the user request: "Versement behaves like a new treatment/session"
      const versementDate = new Date().toISOString();
      const versementTreatment: Treatment = stampNewTreatmentDoctor({
        id: `v-${paymentId}`,
        patientId: patient.id,
        date: versementDate,
        type: "Versement",
        acte_realise: "Versement",
        price: 0,
        paid: newPaymentAmount,
        groupId: sourceTreatment.groupId || sourceTreatment.id,
        toothNumber: sourceTreatment.toothNumber,
        isVersement: true, // Marker for styling
        payments: [newPayment],
      });

      await storage.saveTreatment(versementTreatment);

      // Handle wallet deduction if applicable
      if (currentPaymentMethod === "wallet") {
        const updatedPatient = {
          ...patient,
          walletBalance: Math.max(
            0,
            (patient.walletBalance || 0) - newPaymentAmount,
          ),
        };
        await storage.updatePatient(updatedPatient);
        if (onUpdatePatient) onUpdatePatient(updatedPatient);
        setLocalPatient(updatedPatient);
      }

      setTreatments((prev) => {
        const updated = [versementTreatment, ...prev];
        return Array.from(new Map(updated.map((t) => [t.id, t])).values());
      });
      window.dispatchEvent(new CustomEvent("update-treatments"));

      setAddingPaymentToId(null);
      setNewPaymentAmount(0);

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم تسجيل الدفع بنجاح"
              : lang === "en"
              ? "Payment recorded successfully"
              : "Versement enregistré avec succès",
          type: "success",
        });
      }
    } catch (error: any) {
      console.error("Error adding payment:", error);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? `فشل تسجيل الدفع: ${error.message || "خطأ في الشبكة"}`
              : lang === "en"
              ? `Failed to record payment: ${error.message || "Network error"}`
              : `Échec de l'enregistrement du paiement: ${error.message || "Erreur réseau"}`,
          type: "error",
        });
      }
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleCreditVersement = async (
    amount: number,
    targetCreditItemId?: string,
  ) => {
    if (!amount || amount <= 0) return;

    const targetItems = targetCreditItemId
      ? patientCreditSummary.items.filter((i) => i.id === targetCreditItemId)
      : patientCreditSummary.items;

    if (targetItems.length === 0) return;

    let remaining = amount;
    const createdItems: Treatment[] = [];
    const baseTimestamp = Date.now();

    for (let idx = 0; idx < targetItems.length; idx++) {
      if (remaining <= 0) break;
      const item = targetItems[idx];
      const payAmount = Math.min(item.credit, remaining);
      if (payAmount <= 0) continue;
      remaining -= payAmount;

      const primary = item.primaryTreatment;
      const rawTeeth: unknown =
        (primary as any)?.toothNumber ?? (primary as any)?.tooth_number;
      const normalizedTeeth: string[] = Array.isArray(rawTeeth)
        ? rawTeeth.map(String).filter(Boolean)
        : typeof rawTeeth === "string" && rawTeeth.trim()
        ? rawTeeth
            .split(/[\s,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

      const paymentId = `${baseTimestamp}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
      const versementDate = new Date().toISOString();
      const formatCreditDelay = (startRaw?: string, endRaw?: string): string => {
        const sameDay = lang === "ar" ? "نفس اليوم" : lang === "en" ? "Same day" : "Même jour";
        if (!startRaw || !endRaw) return "";
        const d1 = new Date(startRaw);
        const d2 = new Date(endRaw);
        if (isNaN(d1.getTime()) || isNaN(d2.getTime())) return "";
        const start = new Date(d1.getFullYear(), d1.getMonth(), d1.getDate());
        const end = new Date(d2.getFullYear(), d2.getMonth(), d2.getDate());
        if (end.getTime() <= start.getTime()) return sameDay;

        let years = end.getFullYear() - start.getFullYear();
        let months = end.getMonth() - start.getMonth();
        let days = end.getDate() - start.getDate();

        if (days < 0) {
          months -= 1;
          const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
          days += prevMonthDays;
        }
        if (months < 0) {
          years -= 1;
          months += 12;
        }

        const parts: string[] = [];
        if (years > 0) {
          parts.push(
            lang === "ar"
              ? `${years} س`
              : lang === "en"
              ? `${years} ${years > 1 ? "yrs" : "yr"}`
              : `${years} ${years > 1 ? "ans" : "an"}`
          );
        }
        if (months > 0) {
          parts.push(
            lang === "ar"
              ? `${months} ش`
              : lang === "en"
              ? `${months} ${months > 1 ? "mos" : "mo"}`
              : `${months} mois`
          );
        }
        if (days > 0) {
          parts.push(
            lang === "ar"
              ? `${days} ي`
              : lang === "en"
              ? `${days} d`
              : `${days} j`
          );
        }

        if (parts.length === 0) return sameDay;
        if (parts.length === 2) {
          return parts.join(lang === "ar" ? " و " : lang === "en" ? " and " : " et ");
        }
        return parts.join(" ");
      };

      const delayObservation = formatCreditDelay(primary?.date || item.date, versementDate);

      const newPayment: PaymentRecord = {
        id: paymentId,
        date: versementDate,
        amount: payAmount,
        method: "cash",
        notes: delayObservation || "Versement de crédit",
      };

      const versementTreatment: Treatment = stampNewTreatmentDoctor({
        id: `vc-${paymentId}`,
        patientId: String(patient.id),
        date: versementDate,
        type: "Versement",
        acte_realise: "Versement de crédit",
        price: 0,
        paid: payAmount,
        groupId: primary?.groupId || primary?.id || "",
        toothNumber: normalizedTeeth,
        observation: delayObservation,
        isVersement: true,
        payments: [newPayment],
      });

      await storage.saveTreatment(versementTreatment);
      createdItems.push(versementTreatment);
    }

    if (createdItems.length > 0) {
      setTreatments((prev) => {
        const updated = [...createdItems, ...prev];
        return Array.from(new Map(updated.map((t) => [t.id, t])).values());
      });
      window.dispatchEvent(new CustomEvent("update-treatments"));

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم تسجيل دفعة الدين بنجاح"
              : lang === "en"
              ? "Balance payment recorded successfully"
              : "Versement de crédit enregistré avec succès",
          type: "success",
        });
      }
    }
  };

  const _handleGlobalPayment = async () => {
    if (!globalPaymentAmount || Number(globalPaymentAmount) <= 0) return;
    if (isSubmittingGlobalPayment) return;

    setIsSubmittingGlobalPayment(true);
    try {
      let remaining = Number(globalPaymentAmount);

      // If we are using the wallet, deduct the total amount from it first
      if (globalPaymentMethod === "wallet") {
        const updatedPatient = {
          ...patient,
          walletBalance: Math.max(0, (patient.walletBalance || 0) - remaining),
        };
        await storage.updatePatient(updatedPatient);
        if (onUpdatePatient) onUpdatePatient(updatedPatient);
        setLocalPatient(updatedPatient);
      }

      const newItems: Treatment[] = [];

      // fresh groups
      const toothGroups: Record<string, Treatment[]> = {};
      treatments.forEach((t) => {
        const key = t.toothNumber.join(",") || "general";
        if (!toothGroups[key]) toothGroups[key] = [];
        toothGroups[key].push(t);
      });

      const allGroups = Object.values(toothGroups)
        .flatMap((items) => {
          const byGid: Record<string, Treatment[]> = {};
          items.forEach((t) => {
            const gid = t.groupId || t.id;
            if (!byGid[gid]) byGid[gid] = [];
            byGid[gid].push(t);
          });
          return Object.values(byGid);
        })
        .map((groupItems) => ({
          items: groupItems,
          stats: getTreatmentGroupStats(groupItems),
        }));

      const sortedGroups = allGroups.sort((a, b) => {
        if (a.stats.isFinished && !b.stats.isFinished) return -1;
        if (!a.stats.isFinished && b.stats.isFinished) return 1;
        const dateA = new Date(a.items[0].date).getTime();
        const dateB = new Date(b.items[0].date).getTime();
        return dateA - dateB;
      });

      for (const group of sortedGroups) {
        if (remaining <= 0) break;

        const actualDebt =
          group.stats.globalBudget > 0
            ? group.stats.rest
            : group.stats.sessionRest;

        if (actualDebt > 0) {
          const paymentAmount = Math.min(actualDebt, remaining);
          remaining -= paymentAmount;

          const sortedItems = [...group.items].sort(
            (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
          );
          const lastSession = sortedItems[0];

          const paymentId = `${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
          const newPayment: PaymentRecord = {
            id: paymentId,
            date: new Date().toISOString(),
            amount: paymentAmount,
            method: globalPaymentMethod,
            notes: lang === "ar" ? "تسديد شامل" : lang === "en" ? "Global Payment" : "Versement Global",
          };

          const versementTreatment: Treatment = stampNewTreatmentDoctor({
            id: `gv-${paymentId}`,
            patientId: patient.id,
            date: new Date().toISOString(),
            type: "Versement",
            acte_realise: "Versement",
            price: 0,
            paid: paymentAmount,
            groupId: lastSession.groupId || lastSession.id,
            toothNumber: lastSession.toothNumber,
            isVersement: true,
            payments: [newPayment],
          });

          await storage.saveTreatment(versementTreatment);
          newItems.push(versementTreatment);
        }
      }

      // If there is still money left, add it to the patient's wallet
      if (remaining > 0) {
        const updatedPatient = {
          ...patient,
          walletBalance: (patient.walletBalance || 0) + remaining,
        };
        await storage.updatePatient(updatedPatient);
        if (onUpdatePatient) onUpdatePatient(updatedPatient);
        setLocalPatient(updatedPatient);
      }

      setTreatments((prev) => {
        const updated = [...newItems, ...prev];
        return Array.from(new Map(updated.map((t) => [t.id, t])).values());
      });
      window.dispatchEvent(new CustomEvent("update-treatments"));

      setShowGlobalPaymentModal(false);
      setGlobalPaymentAmount("");

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? remaining > 0
                ? `تم بنجاح (تم إضافة ${remaining} ${currency} للمحفظة)`
                : "تم معالجة التسديد الشامل بنجاح"
              : lang === "en"
              ? remaining > 0
                ? `Success (${remaining} ${currency} added to wallet)`
                : "Global payment processed successfully"
              : remaining > 0
                ? `Succès (${remaining} ${currency} ajouté au portefeuille)`
                : "Versement global traité avec succès",
          type: "success",
        });
      }
    } catch (error) {
      console.error("Global payment error:", error);
    } finally {
      setIsSubmittingGlobalPayment(false);
    }
  };

  const _handleQuickTreatment = async (type: string, price: number) => {
    if (!selectedToothForQuickAction) return;

    const treatment: Treatment = stampNewTreatmentDoctor({
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      patientId: patient.id, // Current patient ID
      toothNumber: [selectedToothForQuickAction],
      type: type,
      price: price,
      paid: 0,
      date: new Date().toISOString(),
      acte_realise: selectedSurfaceForQuickAction
        ? lang === "ar"
          ? `على السطح ${selectedSurfaceForQuickAction}`
          : `Sur la face ${selectedSurfaceForQuickAction}`
        : "",
      observation: `Traitement rapide pour la dent ${selectedToothForQuickAction}${selectedSurfaceForQuickAction ? ` face ${selectedSurfaceForQuickAction}` : ""}`,
    });

    await storage.saveTreatment(treatment);
    setTreatments((prev) => {
      const updated = [treatment, ...prev];
      return Array.from(new Map(updated.map((t) => [t.id, t])).values());
    });
    setSelectedToothForQuickAction(null);
    setSelectedSurfaceForQuickAction(null);
  };

  const groupedTreatments = treatments
    .filter((t) => t.type !== "Diagnostic")
    .reduce(
      (acc, t) => {
        const typeStr = (t.type || "").toLowerCase();
        const labelStr = (t.acte_realise || "").toLowerCase();
        const combined = `${typeStr} ${labelStr}`;

        const isODF =
          combined.includes("odf") ||
          combined.includes("تقويم") ||
          combined.includes("orthodontie") ||
          combined.includes("ortho") ||
          (t.toothNumber && t.toothNumber.includes("Orthodontie"));
        const isPT =
          combined.includes("totale") ||
          combined.includes("طقم كامل") ||
          combined.includes("طقم") ||
          combined.includes("prothetique") ||
          (t.toothNumber &&
            t.toothNumber.includes("Prothèse") &&
            (combined.includes("totale") || combined.includes("طقم")));
        const isBridge =
          combined.includes("bridge") ||
          combined.includes("جسور") ||
          combined.includes("fixe") ||
          combined.includes("جسر") ||
          (t.toothNumber && t.toothNumber.includes("Bridge"));
        const isProthese =
          combined.includes("prothes") ||
          combined.includes("prothès") ||
          combined.includes("طقم") ||
          combined.includes("بدوية") ||
          (t.toothNumber && t.toothNumber.includes("Prothèse"));
        const isImplantology =
          (combined.includes("implant") ||
            combined.includes("زراعة") ||
            combined.includes("implantologie")) &&
          !combined.includes("prothes") &&
          !combined.includes("prothès") &&
          !combined.includes("بدلة") &&
          !combined.includes("طقم");
        const isChirurgie =
          combined.includes("chirurgie") ||
          combined.includes("extraction") ||
          combined.includes("alvéol") ||
          combined.includes("alveol") ||
          combined.includes("جراحة") ||
          combined.includes("قلع") ||
          typeStr.includes("chirurgie") ||
          typeStr.includes("جراحة") ||
          (t.toothNumber && t.toothNumber.includes("Chirurgie"));
        const isParodontologie =
          combined.includes("parodont") ||
          combined.includes("détartrage") ||
          combined.includes("detartrage") ||
          combined.includes("أمراض اللثة") ||
          combined.includes("تنظيف الأسنان") ||
          typeStr.includes("parodont") ||
          typeStr.includes("أمراض اللثة");
        const isFacetteCeramique =
          combined.includes("facette") &&
          (combined.includes("céram") || combined.includes("ceram"));
        const isFacetteEmax =
          combined.includes("emax") || combined.includes("e-max");
        const isFacetteComposite =
          combined.includes("facette") && combined.includes("composite");
        const isRestaurationEsthetique =
          combined.includes("restauration") &&
          (combined.includes("esth") ||
            combined.includes("esthetique") ||
            combined.includes("esthétique"));
        const isCouronne =
          combined.includes("couronne") ||
          combined.includes("couron") ||
          combined.includes("crown") ||
          combined.includes("تاج") ||
          combined.includes("كورون");
        const isReparationProthese =
          combined.includes("reparation") ||
          combined.includes("réparation") ||
          combined.includes("ريباراسيو") ||
          combined.includes("اصلاح");

        let toothKey = "";
        if (isODF) toothKey = `Orthodontie|global-odf`;
        else if (isImplantology) toothKey = `Implantologie|global-implantology`;
        else if (isChirurgie) toothKey = `Chirurgie|global-chirurgie`;
        else if (isParodontologie)
          toothKey = `Parodontologie|global-parodontologie`;
        else if (
          isPT ||
          isProthese ||
          isBridge ||
          isCouronne ||
          isReparationProthese
        ) {
          toothKey = `Prothèse|global-prosthetics`;
        } else if (
          isFacetteCeramique ||
          isFacetteEmax ||
          isFacetteComposite ||
          isRestaurationEsthetique
        ) {
          toothKey = `Esthétique|global-aesthetic`;
        } else {
          toothKey = `Standard|Soin dentaire`;
        }

        if (!acc[toothKey]) acc[toothKey] = [];
        acc[toothKey].push(t);
        return acc;
      },
      {} as Record<string, Treatment[]>,
    );

  const hasStripeForCat = (catId: string): boolean => {
    let prefix = "";
    if (
      catId === "soin_dentaire" ||
      catId === "omnipratique" ||
      catId === "radiologie" ||
      catId === "eclaircissement"
    ) {
      prefix = "Standard";
    } else if (catId === "parodontologie") {
      prefix = "Parodontologie";
    } else if (catId === "chirurgie") {
      prefix = "Chirurgie";
    } else if (catId === "implantologie") {
      prefix = "Implantologie";
    } else if (catId === "orthodontie") {
      prefix = "Orthodontie";
    } else if (catId === "prothese") {
      prefix = "Prothèse";
    } else if (catId === "esthetique") {
      prefix = "Esthétique";
    }

    if (!prefix) return false;

    return Object.keys(groupedTreatments).some((key) => {
      if (key.startsWith(prefix + "|")) {
        const items = groupedTreatments[key] || [];
        return items.length > 0;
      }
      return false;
    });
  };

  // Pre-configured list of all modern ACT types matching the exact keys we use
  const ALL_ACT_TYPES = [
    "Soin dentaire",
    "Orthodontie",
    "Prothèse",
    "Bridge",
    "Implantologie",
    "Chirurgie",
    "Esthétique",
    "Parodontologie",
  ];

  const _getGroupKeyForActType = (actType: string): string => {
    if (actType === "Soin dentaire") return "Standard|Soin dentaire";
    if (actType === "Esthétique") return "Esthétique|global-aesthetic";
    if (actType === "Orthodontie") return "Orthodontie|global-odf";
    if (actType === "Prothèse") return "Prothèse|global-prosthetics";
    if (actType === "Implantologie") return "Implantologie|global-implantology";
    if (actType === "Chirurgie") return "Chirurgie|global-chirurgie";
    if (actType === "Parodontologie")
      return "Parodontologie|global-parodontologie";
    return `${actType}|empty`;
  };

  // Empty treatment categories are no longer pre-loaded in groupedTreatments
  // This ensures that only actual treatments that have been registered or dragged/dropped appear as bars/strips
  // Leaving the space initially completely empty showing 'Aucun traitement / لا يوجد أي علاج' as requested.

  const sortedGroupKeys = Object.keys(groupedTreatments).sort((a, b) => {
    const mapA = (groupedTreatments[a] || []).map((t) =>
      new Date(t.date).getTime(),
    );
    const mapB = (groupedTreatments[b] || []).map((t) =>
      new Date(t.date).getTime(),
    );
    const dateA = mapA.length > 0 ? Math.max(...mapA) : 0;
    const dateB = mapB.length > 0 ? Math.max(...mapB) : 0;

    // Sort empty groups nicely at the bottom using ALL_ACT_TYPES order
    if (dateA === 0 && dateB === 0) {
      const typeA = a.split("|")[0];
      const typeB = b.split("|")[0];
      const normA = typeA === "Standard" ? "Soin dentaire" : typeA;
      const normB = typeB === "Standard" ? "Soin dentaire" : typeB;
      return ALL_ACT_TYPES.indexOf(normA) - ALL_ACT_TYPES.indexOf(normB);
    }
    if (dateA === 0) return 1;
    if (dateB === 0) return -1;

    return dateB - dateA;
  });

  // Action to dynamically register/initialize a treatment of this type when clicking an empty group eye
  const _handleOpenEmptyGroupModule = async (groupKeyType: string) => {
    if (readOnly) return;

    // Construct a new localized treatment of target type
    const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const initializedTreatment: Treatment = stampNewTreatmentDoctor({
      id: newId,
      patientId: patient.id,
      toothNumber: [],
      type: groupKeyType,
      price: 0,
      paid: 0,
      groupId:
        Date.now().toString(36) + Math.random().toString(36).substring(2),
      globalEstimatedPrice: 0,
      date: new Date().toISOString(),
      acte_realise: "",
      observation: "",
      motif: "",
      isFinished: false,
    });

    await storage.saveTreatment(initializedTreatment);

    setTreatments((prev) => [initializedTreatment, ...prev]);

    // Keep UI response snappy and open corresponding Clinical Module
    setTimeout(() => {
      if (groupKeyType === "Orthodontie") {
        setActiveODFTreatment(initializedTreatment);
      } else if (groupKeyType === "Prothèse") {
        setActivePTTreatment(initializedTreatment);
      } else if (groupKeyType === "Bridge") {
        setActiveBridgeTreatment(initializedTreatment);
      } else if (groupKeyType === "Implantologie") {
        setActiveImplantologyTreatment(initializedTreatment);
      } else if (groupKeyType === "Chirurgie") {
        openCorrectChirurgieRegister(initializedTreatment);
      } else if (groupKeyType === "Parodontologie") {
        setActiveParodontologieTreatment(initializedTreatment);
      } else if (groupKeyType === "Facette Céramique") {
        setActiveFacetteCeramiqueTreatment(initializedTreatment);
      } else if (groupKeyType === "Facette Emax") {
        setActiveFacetteEmaxTreatment(initializedTreatment);
      } else if (groupKeyType === "Facette Composite") {
        setActiveFacetteCompositeTreatment(initializedTreatment);
      } else if (groupKeyType === "Restauration Esthétique") {
        setActiveRestaurationEsthetiqueTreatment(initializedTreatment);
      } else if (groupKeyType === "Soin dentaire") {
        setActiveStandardGroupKey(`Standard|Soin dentaire`);
      }
    }, 100);
  };

  const _handleInstantProtheseAdd = async (label: string, price: number) => {
    if (readOnly) return;

    const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const initializedTreatment: Treatment = stampNewTreatmentDoctor({
      id: newId,
      patientId: patient.id,
      toothNumber: [],
      type: "Prothèse",
      price: price || 0,
      paid: 0,
      groupId: Date.now().toString(36) + Math.random().toString(36).substring(2),
      globalEstimatedPrice: price || 0,
      date: new Date().toISOString(),
      acte_realise: label,
      observation: `Prothèse: ${label} (Ajout rapide)`,
      motif: "",
      isFinished: false,
    });

    await storage.saveTreatment(initializedTreatment);
    setTreatments((prev) => [initializedTreatment, ...prev]);

    try {
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (e) {}

    setQuickAddActeModal({
      isOpen: false,
      groupKeyType: "",
      acteRealise: "",
      toothNumber: "",
      price: 0,
      paid: 0,
    });

    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? `تم تسجيل العلاج "${label}" بنجاح`
            : lang === "en"
            ? `Procedure "${label}" saved successfully`
            : `Acte "${label}" enregistré avec succès`,
        type: "success",
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    }
  };

  const handleOpenQuickAddActe = (groupKeyType) => {
    if (readOnly) return;
    const isChirurgie =
      groupKeyType === "Chirurgie" ||
      groupKeyType?.toLowerCase().includes("chirurg") ||
      groupKeyType?.toLowerCase().includes("extraction") ||
      groupKeyType?.toLowerCase().includes("جراحة");
    if (isChirurgie) {
      setExpandedGroups((prev) => ({
        ...prev,
        "Chirurgie|global-chirurgie": true,
        Chirurgie: true,
      }));
      setChirurgieModalCategory("Chirurgie");
      setIsChirurgieAddFormOpen(true);
      return;
    }

    const isSoinDentaire =
      groupKeyType === "Soin dentaire" ||
      groupKeyType === "Standard" ||
      groupKeyType?.toLowerCase().includes("soin") ||
      groupKeyType?.toLowerCase().includes("علاج الأسنان");
    if (isSoinDentaire) {
      setExpandedGroups((prev) => ({
        ...prev,
        "Soin dentaire|global-soin": true,
        "Soin dentaire": true,
        Standard: true,
      }));
      setChirurgieModalCategory("Soin dentaire");
      setIsChirurgieAddFormOpen(true);
      return;
    }

    const isParodontologie =
      groupKeyType === "Parodontologie" ||
      groupKeyType?.toLowerCase().includes("parodont") ||
      groupKeyType?.toLowerCase().includes("détartrage") ||
      groupKeyType?.toLowerCase().includes("detartrage") ||
      groupKeyType?.toLowerCase().includes("أمراض اللثة") ||
      groupKeyType?.toLowerCase().includes("تنظيف");
    if (isParodontologie) {
      setExpandedGroups((prev) => ({
        ...prev,
        "Parodontologie|global-paro": true,
        Parodontologie: true,
      }));
      setChirurgieModalCategory("Parodontologie");
      setIsChirurgieAddFormOpen(true);
      return;
    }
    setIsQuickAddBypassed(false);
    setQuickAddActeModal({
      isOpen: true,
      groupKeyType,
      acteRealise: "",
      toothNumber: "",
      price: 0,
      paid: 0,
    });
  };

  const handleSaveQuickAddActe = async (keepOpenByStamp?: boolean) => {
    if (isSavingQuickAdd) return;
    try {
      setIsSavingQuickAdd(true);
    if (readOnly) return;

    const {
      groupKeyType,
      acteRealise,
      toothNumber,
      price,
      paid: originalPaid,
      notes,
      duree,
    } = quickAddActeModal;
    const paid =
      paymentCollector === "nurse" && !isQuickAddBypassed
        ? 0
        : originalPaid || 0;

    const finalActe = acteRealise.trim() || groupKeyType;
    const cleanTeeth = toothNumber
      ? toothNumber
          .split(/[\s,]+/)
          .map((s) => s.trim())
          .filter((s) => s !== "")
      : [];

    const isNoTeethByDefaultAct = [
      "alvéolectomie",
      "alvelectomie",
      "exérèse de kyste",
      "exerese de kyste",
      "exérèse de fibrome",
      "exerese de fibrome",
      "frénulectomie",
      "frenulectomie",
      "frénectomie",
      "frenectomie",
      "gingivectomie",
      "régularisation osseuse",
      "regularisation osseuse",
      "résection apicale",
      "resection apicale",
      "suture"
    ].includes(finalActe.trim().toLowerCase());

    if (groupKeyType === "Chirurgie" && cleanTeeth.length === 0 && !isNoTeethByDefaultAct) {
      setQuickAddToothError(true);
      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message: lang === "ar"
            ? "الرجاء اختيار رقم السن للجراحة"
            : lang === "en"
            ? "Please select at least one tooth number for Surgery"
            : "Veuillez sélectionner au moins un numéro de dent pour la Chirurgie",
          type: "error",
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
      return;
    }

    setQuickAddToothError(false);

    const isSoinDentaire = groupKeyType === "Soin dentaire";
    const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const initializedTreatment: Treatment = stampNewTreatmentDoctor({
      id: newId,
      patientId: patient.id,
      toothNumber: cleanTeeth,
      type: isSoinDentaire ? finalActe : groupKeyType,
      price: price || 0,
      paid: paid || 0,
      isRegistration: isSoinDentaire ? false : undefined,
      groupId:
        Date.now().toString(36) + Math.random().toString(36).substring(2),
      globalEstimatedPrice: price || 0,
      date: new Date().toISOString(),
      acte_realise: finalActe,
      observation: notes || `Acte ajouté directement`,
      motif: duree ? `Durée estimée: ${duree}` : "",
      isFinished: false,
      odfData: groupKeyType === "Orthodontie" ? {
        initialBilan: {
          photos: [],
          radios: [],
          cephalometry: { vertical: "Normo-divergent" },
          occlusionClass: "Classe I",
          applianceType: finalActe,
          expectedSessions: duree || "",
          treatmentPlan: notes || ""
        },
        timeline: [],
        wireTracker: [],
        sessions: [],
        financial: {
          totalAgreement: price || 0,
          advancePayment: paid || 0,
          installments: paid > 0 ? [{ date: new Date().toISOString().substring(0, 10), amount: paid, notes: "Acompte initial", method: "Espèces" }] : []
        },
        expectedSessions: parseInt(duree || "12") || 12
      } : undefined
    });

    if (isSoinDentaire && cleanTeeth.length > 0) {
      try {
        const saved = localStorage.getItem(`added_teeth_${patient.id}`);
        let teethList: string[] = [];
        if (saved) {
          teethList = JSON.parse(saved);
        }
        let updated = [...teethList];
        cleanTeeth.forEach((t) => {
          if (!updated.includes(t)) {
            updated.push(t);
          }
        });
        localStorage.setItem(
          `added_teeth_${patient.id}`,
          JSON.stringify(updated),
        );
      } catch (e) {
        console.error("Failed to update added_teeth storage in quick add", e);
      }
    }

    await storage.saveTreatment(initializedTreatment);

    setTreatments((prev) => [initializedTreatment, ...prev]);

    try {
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (e) {}

    if (!keepOpenByStamp) {
      setQuickAddActeModal({
        isOpen: false,
        groupKeyType: "",
        acteRealise: "",
        toothNumber: "",
        price: 0,
        paid: 0,
        notes: "",
        duree: "",
      });
    }

    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? "تم تسجيل الإجراء بنجاح"
            : lang === "en"
            ? "Procedure saved successfully"
            : "Acte enregistré avec succès",
        type: "success",
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    }
    } catch (err) {
      console.error("Error saving quick add treatment:", err);
    } finally {
      setIsSavingQuickAdd(false);
    }
  };

  const handleRegisterCategoryFromDrag = async (bottomActId: string) => {
    if (readOnly) return;

    let groupKeyType = "";
    let finalActe = "";

    if (bottomActId === "soin_dentaire") {
      groupKeyType = "Soin dentaire";
      finalActe = "Soin dentaire";
    } else if (bottomActId === "prothese") {
      groupKeyType = "Prothèse";
      finalActe = "Prothèse";
    } else if (bottomActId === "implant") {
      groupKeyType = "Implantologie";
      finalActe = "Implantologie";
    } else if (bottomActId === "chirurgie") {
      groupKeyType = "Chirurgie";
      finalActe = "Chirurgie";
    } else if (bottomActId === "esthetique") {
      groupKeyType = "Esthétique";
      finalActe = "Esthétique";
    } else if (bottomActId === "paro") {
      groupKeyType = "Parodontologie";
      finalActe = "Détartrage";
    } else if (bottomActId === "radiologie") {
      groupKeyType = "Soin dentaire";
      finalActe = "Radiologie";
    } else if (bottomActId === "omnipratique") {
      groupKeyType = "Soin dentaire";
      finalActe = "Omnipratique";
    } else if (bottomActId === "eclaircissement") {
      groupKeyType = "Soin dentaire";
      finalActe = "Éclaircissement";
    } else {
      groupKeyType = bottomActId;
      finalActe = bottomActId;
    }

    const isSoinDentaire = groupKeyType === "Soin dentaire";
    const newId = `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
    const initializedTreatment: Treatment = stampNewTreatmentDoctor({
      id: newId,
      patientId: patient.id,
      toothNumber: [],
      type: isSoinDentaire ? finalActe : groupKeyType,
      price: 0,
      paid: 0,
      isRegistration: isSoinDentaire ? false : undefined,
      groupId: Date.now().toString(36) + Math.random().toString(36).substring(2),
      globalEstimatedPrice: 0,
      date: new Date().toISOString(),
      acte_realise: finalActe,
      observation: `Acte ajouté directement depuis le bas (glisser-déposer)`,
      motif: "",
      isFinished: false,
    });

    // Optimistic Update: Update React state synchronously
    setTreatments((prev) => [initializedTreatment, ...prev]);

    // Save treatment in database first, then dispatch update event
    try {
      await storage.saveTreatment(initializedTreatment);
      window.dispatchEvent(new CustomEvent("update-treatments"));
    } catch (err) {
      console.error("Failed to save treatment to DB:", err);
    }

    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message:
          lang === "ar"
            ? "تم تسجيل الإجراء بنجاح"
            : lang === "en"
            ? "Procedure saved successfully"
            : "Acte enregistré avec succès",
        type: "success",
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    }
  };

  // Define if an item is a payment (Versement)
  const isVersementItem = (item: any) => isVersementTreatment(item);

  const getSurgicalCategory = (t: any) => {
    if (!t) return "Chirurgie";
    const labelLower = (t.acte_realise || t.type || "").toLowerCase();
    
    // 1. Kyste
    if (labelLower.includes("kyste") || labelLower.includes("كيس") || labelLower.includes("cyst") || t.kysteData) {
      return "Kyste";
    }
    // 2. Traitement d'alvéolite
    if (labelLower.includes("alveolite") || labelLower.includes("alvéolite")) {
      return "Traitement d'alvéolite";
    }
    // 3. Gingivectomie
    if (labelLower.includes("gingivectomie")) {
      return "Gingivectomie";
    }
    // 4. Greffe osseuse
    if (labelLower.includes("greffe osseuse") || labelLower.includes("osseuse")) {
      return "Greffe osseuse";
    }
    // 5. Incision d'abcès
    if (labelLower.includes("abcès") || labelLower.includes("abces") || labelLower.includes("incision")) {
      return "Incision d'abcès";
    }
    // 6. Suture
    if (labelLower.includes("suture")) {
      return "Suture";
    }
    
    // 7. Check if it's strictly an extraction
    const isExtraction = 
      labelLower.includes("extraction") || 
      labelLower.includes("قلع") || 
      labelLower.includes("خلع") || 
      labelLower.includes("ext") || 
      labelLower.includes("lait") || 
      labelLower.includes("lacté") || 
      labelLower.includes("lacte");
      
    if (isExtraction) {
      if (labelLower.includes("chirurg") || labelLower.includes("جراحي")) {
        return "Extraction chirurgicale";
      }
      if (labelLower.includes("dent de sagesse") || labelLower.includes("sagesse") || labelLower.includes("عقل")) {
        return "Extraction dent de sagesse";
      }
      if (labelLower.includes("lacté") || labelLower.includes("lacte") || labelLower.includes("لبني")) {
        return "Extraction dent lactéale";
      }
      return (t.acte_realise && t.acte_realise.toLowerCase() !== "chirurgie") ? t.acte_realise : "Extraction";
    }
    
    // 8. Other acts stand as their own separate category/box!
    return t.acte_realise || t.type || "Chirurgie";
  };

  const handleUpdatePatient = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const updatedAlerts = medicalAlertsInput
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "");
      const computedFullName = (
        editPatientData.full_name ||
        `${editPatientData.lastName || ""} ${editPatientData.firstName || ""}`
      ).trim();
      const updated = await storage.updatePatient({
        ...currentPatient,
        ...editPatientData,
        full_name: computedFullName || currentPatient.full_name,
        lastName: editPatientData.lastName,
        firstName: editPatientData.firstName,
        medicalAlerts: updatedAlerts,
        currentMedication: editPatientData.currentMedication,
        information: editPatientData.information !== undefined ? editPatientData.information.trim() : (infoValue ? infoValue.trim() : ""),
      } as Patient);
      setLocalPatient(updated as Patient);
      setInfoValue(updated.information || "");
      onUpdatePatient?.(updated as Patient);
      setIsEditingPatient(false);
      setIsEditingInfo(false);
    } catch (e: any) {
      console.error("Failed to update patient:", e);
      setSuccessToast?.({
        show: true,
        message:
          lang === "ar"
            ? `فشل في تحديث بيانات المريض: ${e.message || e}`
            : lang === "en"
            ? `Failed to update patient: ${e.message || e}`
            : `Échec de la mise à jour du patient: ${e.message || e}`,
        type: "error",
      });
      setTimeout(() => setSuccessToast?.({ show: false, message: "" }), 3000);
    }
  };

  const _handleSaveInfo = async () => {
    try {
      const updated = await storage.updatePatient({
        ...currentPatient,
        information: infoValue,
      } as Patient);
      setLocalPatient(updated as Patient);
      onUpdatePatient?.(updated as Patient);
      setIsEditingInfo(false);
    } catch (e: any) {
      console.error("Failed to update information:", e);
      setSuccessToast?.({
        show: true,
        message:
          lang === "ar"
            ? `فشل في تحديث المعلومات: ${e.message || e}`
            : lang === "en"
            ? `Failed to update information: ${e.message || e}`
            : `Échec de la mise à jour des informations: ${e.message || e}`,
        type: "error",
      });
      setTimeout(() => setSuccessToast?.({ show: false, message: "" }), 3000);
    }
  };

  const handleSaveSidebarMedical = async () => {
    try {
      const updatedAlerts = sidebarMedicalAlerts
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s !== "");
      const updated = await storage.updatePatient({
        ...currentPatient,
        medicalAlerts: updatedAlerts,
        currentMedication: sidebarMedication,
      } as Patient);
      setLocalPatient(updated as Patient);
      onUpdatePatient?.(updated as Patient);
      setIsEditingMedicalSidebar(false);
      setShowDiseasesTable(false);
      setShowConduiteTable(false);
    } catch (e: any) {
      console.error("Failed to update medical sidebar:", e);
      setSuccessToast?.({
        show: true,
        message:
          lang === "ar"
            ? `فشل في تحديث البيانات الطبية: ${e.message || e}`
            : lang === "en"
            ? `Failed to update medical data: ${e.message || e}`
            : `Échec de la mise à jour des données médicales: ${e.message || e}`,
        type: "error",
      });
      setTimeout(() => setSuccessToast?.({ show: false, message: "" }), 3000);
    }
  };


  const handleSaveQuickActions = async (
    isConsultation: boolean,
    actions: any[],
    price?: number,
    paid?: number,
  ) => {
    try {
      const treatment: Treatment = stampNewTreatmentDoctor({
        id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        patientId: patient.id,
        date: new Date().toISOString(),
        type: isConsultation
          ? lang === "ar"
            ? "معاينة"
            : lang === "en"
            ? "Consultation"
            : "Consultation"
          : lang === "ar"
            ? "علاج"
            : lang === "en"
            ? "Treatment"
            : "Traitement",
        acte_realise: actions
          .map(
            (a) =>
              `${a.type} (${lang === "ar" ? "السن" : lang === "en" ? "tooth" : "dent"} ${a.tooth}${a.surfaces ? ` ${lang === "ar" ? "سطح" : lang === "en" ? "surface" : "face"} ${a.surfaces.join("")}` : ""})`,
          )
          .join(", "),
        price: price || 0,
        paid: paid || 0,
        toothNumber: Array.from(new Set(actions.map((a) => a.tooth))),
        isFinished: true,
      });

      await storage.saveTreatment(treatment);
      setTreatments((prev) => [treatment, ...prev]);

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? "تم الحفظ بنجاح"
              : lang === "en"
              ? "Saved successfully"
              : "Enregistré avec succès",
          type: "success",
        });
      }
    } catch (err) {
      console.error("Failed to save quick actions:", err);
    }
  };

  const visibility =
    role === "nurse"
      ? settings.interfaceConfig?.nurse?.dossierVisibility || "full"
      : "full";
  const canSeeTreatments =
    (role === "doctor" ||
      settings.interfaceConfig?.nurse?.canSeeTreatments !== false) &&
    visibility !== "empty";
  const canSeePrices = role === "doctor" || visibility === "full";
  const _canSeeDebts =
    role === "doctor" ||
    visibility === "full" ||
    visibility === "treatments_debts";

  const totalAmount = treatments.reduce((sum, t) => sum + (t.price || 0), 0);
  const totalPaid = treatments.reduce((sum, t) => sum + (t.paid || 0), 0);
  const totalRemaining = totalAmount - totalPaid;

  // Logical Global Budget: Sum of global budgets across tooth groups
  const groupStatsMap = sortedGroupKeys.map((toothKey) => {
    const items = groupedTreatments[toothKey];
    return getTreatmentGroupStats(items);
  });
  const totalGlobalBudget = groupStatsMap.reduce(
    (sum, s) => sum + s.globalBudget,
    0,
  );
  const totalRemainingToComplete =
    totalGlobalBudget > 0 ? totalGlobalBudget - totalPaid : totalRemaining;

  // New accurate debt breakdown
  const debtBreakdown = groupStatsMap.reduce(
    (acc, stats) => {
      const isBudgetProject = stats.globalBudget > 0;
      const isActuallyFinished = stats.isFinished;

      // Work Debt: Owed for sessions ALREADY performed
      const workDebt = Math.max(0, stats.totalWorkDone - stats.totalPaid);

      // Future Rest: Remaining work to be done in a budget project
      const futureRest = isBudgetProject
        ? Math.max(0, stats.globalBudget - stats.totalWorkDone)
        : 0;

      if (isActuallyFinished) {
        acc.finished += workDebt;
      } else {
        acc.ongoing += workDebt;
        acc.futureBudget += futureRest;
      }
      return acc;
    },
    { finished: 0, ongoing: 0, futureBudget: 0 },
  );

  const _totalRealDebt = debtBreakdown.finished + debtBreakdown.ongoing;

  const patientCreditSummary = useMemo(() => {
    const summary = getPatientCreditSummary(treatments, undefined, currentPatient);
    return {
      totalCredit: summary.totalCredit,
      items: summary.items as CreditItem[],
    };
  }, [treatments, currentPatient]);

  const treatmentTimes = treatments
    .map((t) => new Date(t.date).getTime())
    .filter((time) => !isNaN(time));

  const firstVisit =
    treatmentTimes.length > 0 ? new Date(Math.min(...treatmentTimes)) : null;
  const lastVisit =
    treatmentTimes.length > 0 ? new Date(Math.max(...treatmentTimes)) : null;

  const getDaysAgo = (date: Date) => {
    const now = new Date();
    const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const totalDays = Math.floor((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

    if (totalDays <= 0) return appTranslation.today;
    if (totalDays === 1) return appTranslation.yesterday;

    let years = end.getFullYear() - start.getFullYear();
    let months = end.getMonth() - start.getMonth();
    let days = end.getDate() - start.getDate();

    if (days < 0) {
      months -= 1;
      const prevMonthDays = new Date(end.getFullYear(), end.getMonth(), 0).getDate();
      days += prevMonthDays;
    }
    if (months < 0) {
      years -= 1;
      months += 12;
    }

    if (years === 0 && months === 0) {
      return appTranslation.agoDays.replace("{days}", String(days));
    }

    const parts: string[] = [];
    if (years > 0) {
      if (lang === "ar") {
        parts.push(`${years} ${years === 1 ? "سنة" : years === 2 ? "سنتان" : years <= 10 ? "سنوات" : "سنة"}`);
      } else if (lang === "en") {
        parts.push(`${years} ${years > 1 ? "years" : "year"}`);
      } else {
        parts.push(`${years} ${years > 1 ? "ans" : "an"}`);
      }
    }
    if (months > 0) {
      if (lang === "ar") {
        parts.push(`${months} ${months === 1 ? "شهر" : months === 2 ? "شهران" : months <= 10 ? "أشهر" : "شهراً"}`);
      } else if (lang === "en") {
        parts.push(`${months} ${months > 1 ? "months" : "month"}`);
      } else {
        parts.push(`${months} mois`);
      }
    }
    if (days > 0 && (years === 0 || months === 0)) {
      if (lang === "ar") {
        parts.push(`${days} ${days === 1 ? "يوم" : days === 2 ? "يومان" : days <= 10 ? "أيام" : "يوماً"}`);
      } else if (lang === "en") {
        parts.push(`${days} ${days > 1 ? "days" : "day"}`);
      } else {
        parts.push(`${days} ${days > 1 ? "jours" : "jour"}`);
      }
    }

    if (lang === "ar") {
      return `منذ ${parts.join(" و ")}`;
    }
    if (lang === "en") {
      return `${parts.join(" and ")} ago`;
    }
    if (parts.length === 1) {
      return `Il y a ${parts[0]}`;
    }
    return `Il y a ${parts.join(" et ")}`;
  };

  const _handleConfirmFinish = async () => {
    if (!treatmentToFinalize) return;
    try {
      const finalized = { ...treatmentToFinalize, isFinished: true };
      await storage.saveTreatment(finalized);

      // Also finish siblings in the same group
      const groupKey =
        finalized.toothNumber && finalized.toothNumber.length > 0
          ? [...finalized.toothNumber]
              .sort((a, b) => parseInt(a) - parseInt(b))
              .join(", ")
          : "No-Dent";

      const siblings = treatments.filter((t) => {
        const tKey =
          t.toothNumber && t.toothNumber.length > 0
            ? [...t.toothNumber]
                .sort((a, b) => parseInt(a) - parseInt(b))
                .join(", ")
            : "No-Dent";
        return (
          tKey === groupKey &&
          t.groupId === finalized.groupId &&
          !t.isFinished &&
          t.id !== finalized.id
        );
      });

      for (const sibling of siblings) {
        await storage.saveTreatment({ ...sibling, isFinished: true });
      }

      // Refresh treatment list in state
      const updatedTreatments = await storage.getPatientTreatments(
        currentPatient.id,
      );
      setTreatments(updatedTreatments);

      setShowFinishPrompt(false);
      setTreatmentToFinalize(null);
    } catch (e) {
      console.error("Failed to finalize treatment:", e);
    }
  };

  const _handleCancelFinish = async () => {
    if (!treatmentToFinalize) {
      setShowFinishPrompt(false);
      return;
    }
    try {
      // Si on dit NON, on doit s'assurer qu'aucun traitement de ce groupe n'est marqué comme fini
      const groupKey =
        treatmentToFinalize.toothNumber &&
        treatmentToFinalize.toothNumber.length > 0
          ? [...treatmentToFinalize.toothNumber]
              .sort((a, b) => parseInt(a) - parseInt(b))
              .join(", ")
          : "No-Dent";

      const siblingsToUnfinish = treatments.filter((t) => {
        const tKey =
          t.toothNumber && t.toothNumber.length > 0
            ? [...t.toothNumber]
                .sort((a, b) => parseInt(a) - parseInt(b))
                .join(", ")
            : "No-Dent";
        return (
          tKey === groupKey &&
          t.groupId === treatmentToFinalize.groupId &&
          t.isFinished
        );
      });

      for (const sibling of siblingsToUnfinish) {
        await storage.saveTreatment({ ...sibling, isFinished: false });
      }

      // On s'assure aussi que la séance actuelle n'est pas finie (même si elle l'était par défaut)
      if (treatmentToFinalize.isFinished) {
        await storage.saveTreatment({
          ...treatmentToFinalize,
          isFinished: false,
        });
      }

      const updatedTreatments = await storage.getPatientTreatments(
        currentPatient.id,
      );
      setTreatments(updatedTreatments);
      setShowFinishPrompt(false);
      setTreatmentToFinalize(null);
    } catch (e) {
      console.error("Failed to un-finalize treatments:", e);
      setShowFinishPrompt(false);
      setTreatmentToFinalize(null);
    }
  };

  const handleToggleGroupFinish = async (
    groupTreatments: Treatment[],
    currentStatus: boolean,
  ) => {
    try {
      for (const t of groupTreatments) {
        await storage.saveTreatment({ ...t, isFinished: !currentStatus });
      }
      const updated = await storage.getPatientTreatments(currentPatient.id);
      setTreatments(updated);

      if (setSuccessToast) {
        setSuccessToast({
          show: true,
          message:
            lang === "ar"
              ? !currentStatus
                ? "تم تمييز العلاج كمنتهٍ"
                : "تم إلغاء تمييز العلاج"
              : lang === "en"
                ? !currentStatus
                  ? "Treatment marked as completed"
                  : "Status reset"
                : !currentStatus
                  ? "Traitement marqué comme terminé"
                  : "Statut réinitialisé",
          type: "success",
        });
      }
    } catch (e) {
      console.error("Failed to toggle finish status:", e);
    }
  };

  const executeDeletePatient = async () => {
    try {
      const res = await fetch(`/api/patients/${currentPatient.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        if (setSuccessToast) {
          setSuccessToast({
            show: true,
            message:
              lang === "ar"
                ? "تم حذف المريض بنجاح"
                : lang === "en"
                ? "Patient deleted successfully"
                : "Patient supprimé avec succès",
            type: "success",
          });
        }
        setIsEditingPatient(false);
        if (onDeletePatient) {
          onDeletePatient(String(currentPatient.id));
        } else {
          onBack();
        }
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(
          errData.error ||
            (lang === "ar"
              ? "حدث خطأ أثناء حذف المريض"
              : lang === "en"
              ? "Error while deleting patient"
              : "Erreur lors de la suppression du patient")
        );
      }
    } catch (err: any) {
      console.error("Error deleting patient:", err);
      alert(
        lang === "ar"
          ? `خطأ: ${err.message}`
          : lang === "en"
          ? `Error: ${err.message}`
          : `Erreur : ${err.message}`
      );
    }
  };

  const _handleTriggerDeletePatient = () => {
    const patientTreatments = (treatments || []).filter(
      (t) => String(t.patientId || (t as any).patient_id) === String(currentPatient.id)
    );
    if (patientTreatments.length > 0) {
      setConfirmDialog({
        isOpen: true,
        title: "Attention : soins enregistrés",
        message: `Ce patient possède encore ${patientTreatments.length} soin(s) ou traitement(s) enregistré(s) dans son dossier. En confirmant, le dossier du patient ainsi que tous ses soins seront définitivement supprimés.`,
        type: "warning",
        onConfirm: executeDeletePatient,
      });
      return;
    }

    setConfirmDialog({
      isOpen: true,
      title:
        lang === "ar"
          ? "حذف المريض"
          : lang === "en"
          ? "Delete patient"
          : "Supprimer le patient",
      message:
        lang === "ar"
          ? `هل أنت متأكد تماماً من حذف ملف ${currentPatient.firstName || currentPatient.full_name || "هذا المريض"} نهائياً؟ لا يمكن التراجع عن هذا الإجراء.`
          : lang === "en"
          ? `Are you sure you want to permanently delete the file of ${currentPatient.firstName || currentPatient.full_name || "this patient"}? This action cannot be undone.`
          : `Êtes-vous absolument sûr de vouloir supprimer définitivement le dossier de ${currentPatient.firstName || currentPatient.full_name || "ce patient"} ? Cette action est irréversible.`,
      type: "danger",
      onConfirm: executeDeletePatient,
    });
  };

  const isDeleteConfirm = !!(confirmDialog.isOpen && confirmDialog.type === "danger" && (
    confirmDialog.title.toLowerCase().includes("supprimer") ||
    confirmDialog.title.toLowerCase().includes("delete") ||
    confirmDialog.title.includes("حذف")
  ));

  const canShowDossierSpecialtyArea =
    !isAnyDocMode &&
    canSeeTreatments &&
    (!isAddingTreatment || (isAddingTreatment && !isNewSessionPage)) &&
    !showConduiteTable &&
    !showDiseasesTable &&
    (activeDossierTab === "odontogram" ||
      activeDossierTab === "treatments" ||
      activeDossierTab === "parodontologie" ||
      activeDossierTab === "prothese" ||
      activeDossierTab === "orthodontie" ||
      activeDossierTab === "esthetique" ||
      activeDossierTab === "autreActeGeneral");

  const shouldShowSpecialtyButtons = canShowDossierSpecialtyArea;

  const resetSpecialtyPanelsForButton = () => {
    setShowPrintOptions(false);
    setIsWaitingConfirmOpen(false);
    setIsEditingPatient(false);
    setShowDiseasesTable(false);
    setShowConduiteTable(false);
    setIsAddingTreatment(false);
    setIsPrescriptionMode(false);
    setIsRadioMode(false);
    setIsAnalyseMode(false);
    setIsOrientationMode(false);
    setIsCertificatMode(false);
    setIsAbsenceMode(false);
    setIsMobileOdontogramOpen(false);
    setShowAllDetails(false);
  };

  const renderSpecialtyButtons = (variant: "mobile" | "desktop") => {
    const isMobile = variant === "mobile";
    const idSuffix = isMobile ? "-mobile" : "";

    const circleBaseClass =
      "w-24 h-24 md:w-[108px] md:h-[108px] rounded-full shrink-0 flex flex-col items-center justify-center gap-2 p-2.5 border-2 transition-all duration-150 active:scale-95 cursor-pointer group text-center relative pointer-events-auto";

    const renderSpecialtyCircle = ({
      id,
      onClick,
      illustratedBorderClasses,
      badgeBgClass,
      label,
      badgeText,
      badgeTitle,
      title,
      imageSrc,
      showCloseBadge,
      singleLineLabel = false,
    }: {
      id: string;
      onClick: () => void;
      isActive?: boolean;
      activeClasses?: string;
      inactiveClasses?: string;
      illustratedBorderClasses: string;
      badgeBgClass: string;
      label: string;
      badgeText: string;
      badgeTitle?: string;
      title: string;
      imageSrc: string;
      showCloseBadge: boolean;
      singleLineLabel?: boolean;
    }) => {
      return (
        <button
          type="button"
          id={id}
          onClick={onClick}
          className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group text-center relative pointer-events-auto focus:outline-none pb-2"
          title={title}
        >
          <div
            className={`min-h-[12px] w-24 md:w-[108px] flex items-end justify-center ${
              singleLineLabel ? "px-0 overflow-visible" : "px-1"
            }`}
          >
            <span
              className={`${
                singleLineLabel
                  ? "text-[8px] md:text-[9px] tracking-tighter whitespace-nowrap"
                  : "text-[9.5px] md:text-[10px] tracking-tight line-clamp-2"
              } font-black uppercase leading-[1.15] text-center text-slate-700 group-hover:text-slate-950 transition-colors`}
            >
              {label}
            </span>
          </div>
          <div
            className={`w-24 h-24 md:w-[108px] md:h-[108px] rounded-full shrink-0 border-2 relative transition-all duration-150 group-active:scale-95 ${illustratedBorderClasses}`}
          >
            <div className="absolute inset-0 rounded-full overflow-hidden pointer-events-none">
              <img
                src={imageSrc}
                alt={label}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </div>
            <span
              className={`absolute -bottom-2 left-1/2 -translate-x-1/2 z-10 px-2.5 py-0.5 rounded-full font-black text-[10px] leading-tight text-center shrink-0 tabular-nums text-white border-2 border-white shadow-sm ${badgeBgClass}`}
              title={badgeTitle}
            >
              {badgeText}
            </span>
            {showCloseBadge && (
              <span className="absolute top-0 right-0 z-20 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md border-2 border-white">
                <X size={12} strokeWidth={3} />
              </span>
            )}
          </div>
        </button>
      );
    };

    return (
      <>
        {/* Bouton + Autre spécialité (cercle en pointillés à gauche, aligné avec l'odontogramme) */}
        {(protheseTreatments.length === 0 ||
          esthetiqueTreatments.length === 0 ||
          parodontologieTreatments.length === 0 ||
          (orthodontieTreatments.length === 0 && !hasSavedOdfDossier) ||
          autreActeGeneralTreatments.length === 0) && (() => {
          const otherSpecialtyBtn = (
            <button
              ref={isMobile ? otherSpecialtyMobileBtnRef : otherSpecialtyDesktopBtnRef}
              type="button"
              id={`card-btn-autre-specialite${idSuffix}`}
              data-other-specialty-trigger="true"
              onClick={(e) => {
                e.stopPropagation();
                if (isOtherSpecialtyOpen) {
                  setIsOtherSpecialtyOpen(false);
                  return;
                }
                const availableCount =
                  (protheseTreatments.length === 0 ? 1 : 0) +
                  (esthetiqueTreatments.length === 0 ? 1 : 0) +
                  (parodontologieTreatments.length === 0 ? 1 : 0) +
                  (orthodontieTreatments.length === 0 && !hasSavedOdfDossier ? 1 : 0) +
                  (autreActeGeneralTreatments.length === 0 ? 1 : 0);
                const rect = (
                  isMobile
                    ? otherSpecialtyMobileBtnRef.current
                    : otherSpecialtyDesktopBtnRef.current
                )?.getBoundingClientRect();
                if (rect) {
                  const menuHeight = availableCount * 40 + 16;
                  const menuWidth = 224;
                  const spaceBelow = window.innerHeight - rect.bottom;
                  const top =
                    spaceBelow < menuHeight + 12 && rect.top > menuHeight + 8
                      ? Math.max(8, rect.top - menuHeight - 8)
                      : Math.min(window.innerHeight - menuHeight - 8, rect.bottom + 8);
                  const left = Math.max(
                    8,
                    Math.min(
                      rect.left + rect.width / 2 - menuWidth / 2,
                      window.innerWidth - menuWidth - 8
                    )
                  );
                  setOtherSpecialtyMenuPos({ top, left });
                }
                setIsOtherSpecialtyOpen(true);
              }}
              className={`${circleBaseClass} border-dashed gap-1 ${
                isOtherSpecialtyOpen
                  ? "border-blue-500 bg-blue-50/95 text-blue-800 ring-4 ring-blue-500/20 shadow-md"
                  : "border-slate-400/90 bg-white/75 hover:bg-white hover:border-blue-500 text-slate-700 hover:text-blue-700 shadow-xs"
              }`}
              title="Choisir une autre spécialité"
              aria-expanded={isOtherSpecialtyOpen}
              aria-haspopup="menu"
            >
              <span className="text-base font-black leading-none">+</span>
              <span className="text-[9.5px] sm:text-[10px] font-black uppercase tracking-tight leading-[1.2] text-center px-1">
                Autre spécialité
              </span>
            </button>
          );

          return (
            <div className="flex flex-col items-center shrink-0 pb-2">
              {otherSpecialtyBtn}
            </div>
          );
        })()}

        {/* Bouton Parodontologie (cercle) */}
        {parodontologieTreatments.length > 0 &&
          renderSpecialtyCircle({
            id: `card-btn-parodontologie${idSuffix}`,
            onClick: () => {
              resetSpecialtyPanelsForButton();
              setActiveDossierTab((prev) =>
                prev === "parodontologie" ? "odontogram" : "parodontologie"
              );
            },
            isActive: activeDossierTab === "parodontologie",
            activeClasses:
              "border-cyan-600 bg-cyan-200/95 text-cyan-950 ring-4 ring-cyan-500/25 shadow-md",
            inactiveClasses:
              "border-cyan-300 bg-cyan-100/90 hover:bg-cyan-200/80 hover:border-cyan-400 text-cyan-950 shadow-sm",
            illustratedBorderClasses:
              activeDossierTab === "parodontologie"
                ? "border-cyan-600 ring-4 ring-cyan-500/30 shadow-md"
                : "border-cyan-400/90 hover:border-cyan-500 shadow-sm",
            badgeBgClass: "bg-cyan-600",
            label:
              lang === "ar"
                ? "أمراض اللثة"
                : lang === "en"
                  ? "Periodontics"
                  : "Parodontologie",
            badgeText: String(parodontologieTreatments.length).padStart(2, "0"),
            title:
              activeDossierTab === "parodontologie"
                ? lang === "ar"
                  ? "إغلاق أمراض اللثة"
                  : lang === "en"
                    ? "Close Periodontics"
                    : "Fermer la parodontologie"
                : lang === "ar"
                  ? "إدارة علاجات اللثة للمريض"
                  : lang === "en"
                    ? "Manage patient periodontic procedures"
                    : "Gérer les actes de parodontologie du patient",
            imageSrc: SPECIALTY_CIRCLE_IMAGES.parodontologie,
            showCloseBadge: activeDossierTab === "parodontologie",
          })}

        {/* Bouton Orthodontie (cercle) */}
        {(orthodontieTreatments.length > 0 || hasSavedOdfDossier) &&
          renderSpecialtyCircle({
            id: `card-btn-orthodontie${idSuffix}`,
            onClick: () => {
              resetSpecialtyPanelsForButton();
              setActiveDossierTab((prev) =>
                prev === "orthodontie" ? "odontogram" : "orthodontie"
              );
            },
            isActive: activeDossierTab === "orthodontie",
            activeClasses:
              "border-purple-600 bg-purple-200/95 text-purple-950 ring-4 ring-purple-500/25 shadow-md",
            inactiveClasses:
              "border-purple-300 bg-purple-100/90 hover:bg-purple-200/80 hover:border-purple-400 text-purple-950 shadow-sm",
            illustratedBorderClasses:
              activeDossierTab === "orthodontie"
                ? "border-purple-600 ring-4 ring-purple-500/30 shadow-md"
                : "border-purple-400/90 hover:border-purple-500 shadow-sm",
            badgeBgClass:
              orthodontieTreatments.length > 0 ? "bg-purple-600" : "bg-emerald-600",
            label:
              lang === "ar"
                ? "تقويم الأسنان"
                : lang === "en"
                  ? "Orthodontics"
                  : "Orthodontie",
            badgeText:
              orthodontieTreatments.length > 0
                ? String(orthodontieTreatments.length).padStart(2, "0")
                : "ODF",
            badgeTitle:
              orthodontieTreatments.length > 0
                ? undefined
                : lang === "ar"
                  ? "تم حفظ ملف مريض تقويم الأسنان"
                  : lang === "en"
                    ? "Orthodontic patient record saved"
                    : "Dossier malade ODF enregistré",
            title:
              activeDossierTab === "orthodontie"
                ? lang === "ar"
                  ? "إغلاق تقويم الأسنان"
                  : lang === "en"
                    ? "Close Orthodontics"
                    : "Fermer l'orthodontie"
                : lang === "ar"
                  ? "إدارة ملف وعلاجات تقويم الأسنان للمريض"
                  : lang === "en"
                    ? "Manage patient orthodontic record & procedures"
                    : "Gérer le dossier et les actes d'orthodontie du patient",
            imageSrc: SPECIALTY_CIRCLE_IMAGES.orthodontie,
            showCloseBadge: activeDossierTab === "orthodontie",
          })}

        {/* Bouton Esthétique (cercle) */}
        {esthetiqueTreatments.length > 0 &&
          renderSpecialtyCircle({
            id: `card-btn-esthetique${idSuffix}`,
            onClick: () => {
              resetSpecialtyPanelsForButton();
              setActiveDossierTab((prev) =>
                prev === "esthetique" ? "odontogram" : "esthetique"
              );
            },
            isActive: activeDossierTab === "esthetique",
            activeClasses:
              "border-amber-600 bg-amber-200/95 text-amber-950 ring-4 ring-amber-500/25 shadow-md",
            inactiveClasses:
              "border-amber-300 bg-amber-100/90 hover:bg-amber-200/80 hover:border-amber-400 text-amber-950 shadow-sm",
            illustratedBorderClasses:
              activeDossierTab === "esthetique"
                ? "border-amber-600 ring-4 ring-amber-500/30 shadow-md"
                : "border-amber-400/90 hover:border-amber-500 shadow-sm",
            badgeBgClass: "bg-amber-600",
            label:
              lang === "ar"
                ? "تجميل الأسنان"
                : lang === "en"
                  ? "Esthetics"
                  : "Esthétique",
            badgeText: String(esthetiqueTreatments.length).padStart(2, "0"),
            title:
              activeDossierTab === "esthetique"
                ? lang === "ar"
                  ? "إغلاق تجميل الأسنان"
                  : lang === "en"
                    ? "Close Esthetics"
                    : "Fermer l'esthétique"
                : lang === "ar"
                  ? "إدارة علاجات تجميل الأسنان للمريض"
                  : lang === "en"
                    ? "Manage patient dental esthetic procedures"
                    : "Gérer les actes d'esthétique dentaire du patient",
            imageSrc: SPECIALTY_CIRCLE_IMAGES.esthetique,
            showCloseBadge: activeDossierTab === "esthetique",
          })}

        {/* Bouton Acte général (cercle) */}
        {autreActeGeneralTreatments.length > 0 &&
          renderSpecialtyCircle({
            id: `card-btn-autre-acte-general${idSuffix}`,
            onClick: () => {
              resetSpecialtyPanelsForButton();
              setActiveDossierTab((prev) =>
                prev === "autreActeGeneral" ? "odontogram" : "autreActeGeneral"
              );
            },
            isActive: activeDossierTab === "autreActeGeneral",
            activeClasses:
              "border-teal-600 bg-teal-200/95 text-teal-950 ring-4 ring-teal-500/25 shadow-md",
            inactiveClasses:
              "border-teal-300 bg-teal-100/90 hover:bg-teal-200/80 hover:border-teal-400 text-teal-950 shadow-sm",
            illustratedBorderClasses:
              activeDossierTab === "autreActeGeneral"
                ? "border-teal-600 ring-4 ring-teal-500/30 shadow-md"
                : "border-teal-400/90 hover:border-teal-500 shadow-sm",
            badgeBgClass: "bg-teal-600",
            label:
              lang === "ar"
                ? "إجراء عام آخر"
                : lang === "en"
                  ? "Other General Procedure"
                  : "Acte général",
            badgeText: String(autreActeGeneralTreatments.length).padStart(2, "0"),
            title:
              activeDossierTab === "autreActeGeneral"
                ? lang === "ar"
                  ? "إغلاق الإجراءات العامة الأخرى"
                  : lang === "en"
                    ? "Close Other General Procedures"
                    : "Fermer Acte général"
                : lang === "ar"
                  ? "إدارة الإجراءات العامة الأخرى للمريض"
                  : lang === "en"
                    ? "Manage patient other general procedures"
                    : "Gérer les actes généraux du patient",
            imageSrc: SPECIALTY_CIRCLE_IMAGES.autreActeGeneral,
            showCloseBadge: activeDossierTab === "autreActeGeneral",
          })}

        {/* Bouton Prothèse et implant (cercle — premier à droite) */}
        {protheseTreatments.length > 0 &&
          renderSpecialtyCircle({
            id: `card-btn-prothese${idSuffix}`,
            onClick: () => {
              resetSpecialtyPanelsForButton();
              if (activeDossierTab !== "prothese") {
                setInitialProtheseTab("Prothèse totale");
                setInitialProtheseTabSeq((prev) => prev + 1);
                setActiveDossierTab("prothese");
              } else {
                setActiveDossierTab("odontogram");
              }
            },
            isActive: activeDossierTab === "prothese",
            activeClasses:
              "border-blue-600 bg-blue-200/95 text-blue-950 ring-4 ring-blue-500/25 shadow-md",
            inactiveClasses:
              "border-blue-300 bg-blue-100/90 hover:bg-blue-200/80 hover:border-blue-400 text-blue-950 shadow-sm",
            illustratedBorderClasses:
              activeDossierTab === "prothese"
                ? "border-blue-600 ring-4 ring-blue-500/30 shadow-md"
                : "border-blue-400/90 hover:border-blue-500 shadow-sm",
            badgeBgClass: "bg-blue-600",
            label:
              lang === "ar"
                ? "التركيبات السنية"
                : lang === "en"
                  ? "Prosthodontics"
                  : "Prothèse et implant",
            singleLineLabel: lang !== "ar" && lang !== "en",
            badgeText: String(protheseTreatments.length).padStart(2, "0"),
            title:
              activeDossierTab === "prothese"
                ? lang === "ar"
                  ? "إغلاق التركيبات السنية"
                  : lang === "en"
                    ? "Close Prosthodontics"
                    : "Fermer Prothèse et implant"
                : lang === "ar"
                  ? "إدارة علاجات التركيبات السنية للمريض"
                  : lang === "en"
                    ? "Manage patient prosthodontic procedures"
                    : "Gérer les actes de prothèse et implant du patient",
            imageSrc: SPECIALTY_CIRCLE_IMAGES.protheseImplant,
            showCloseBadge: activeDossierTab === "prothese",
          })}
      </>
    );
  };

  const renderWaitingRoomControl = (placement: "mobile-card" | "odontogram-header") => {
    const isHeader = placement === "odontogram-header";
    const currentPatientForWaiting =
      patients.find((p) => String(p.id) === String(currentPatient.id)) ||
      currentPatient;
    const currentWaitingStatus =
      currentPatientForWaiting?.status ?? currentPatient.status;
    const isCurrentPatientInWaitingRoom = Boolean(
      (currentWaitingStatus === "waiting" ||
        currentWaitingStatus === "called") &&
        isPatientWaitingToday(currentPatientForWaiting)
    );

    const assignedDoctorName = (currentPatientForWaiting?.doctor || "").trim();
    const assignedDoctorTheme = getDoctorColorThemeForName(
      assignedDoctorName || currentDoctor?.name,
      doctorOptions,
      1
    );

    return (
      <div
        ref={isHeader ? waitingRoomDropdownRef : undefined}
        data-waiting-room-dropdown="true"
        dir="ltr"
        className={`relative shrink-0 select-none ${
          isWaitingConfirmOpen ? "z-40" : "z-30"
        } ${
          isHeader ? "w-auto" : "md:hidden w-full"
        }`}
      >
        <button
          type="button"
          id={isHeader ? "card-btn-salle-attente" : "card-btn-salle-attente-mobile"}
          data-control-button="true"
          onClick={(e) => {
            setShowPrintOptions(false);
            setShowAppointments(false);
            setIsAppointmentDoctorOpen(false);
            if (isHeader) {
              const pos = computeHeaderDropdownPos(e.currentTarget.parentElement);
              if (pos) setWaitingDropdownPos(pos);
            }
            setIsWaitingConfirmOpen((prev) => !prev);
          }}
          aria-label={
            isCurrentPatientInWaitingRoom
              ? assignedDoctorName
                ? `Patient orienté vers ${assignedDoctorName}`
                : "Patient présent en salle d'attente"
              : "Orienter vers la salle d'attente"
          }
          title={
            isCurrentPatientInWaitingRoom
              ? assignedDoctorName
                ? `En salle d'attente chez ${assignedDoctorName}`
                : "Patient présent en salle d'attente"
              : "Orienter vers la salle d'attente"
          }
          className={`${
            isHeader
              ? isCurrentPatientInWaitingRoom
                ? "h-[36px] sm:h-[38px] px-2.5 sm:px-3 rounded-xl gap-1.5 max-w-[230px]"
                : "h-[36px] sm:h-[38px] px-2.5 rounded-xl gap-1.5"
              : "w-full h-[44px] px-4 rounded-2xl gap-2"
          } flex items-center justify-center border-2 transition-all active:scale-[0.98] duration-200 cursor-pointer whitespace-nowrap relative group ${
            isCurrentPatientInWaitingRoom
              ? `${assignedDoctorTheme.badgeClass} hover:brightness-95 shadow-md`
              : `${isHeader ? "bg-[#f1f5f9]" : "bg-[#eef1fc]/90"} hover:bg-white border-slate-300/90 hover:border-blue-500 text-slate-700 hover:text-blue-700 shadow-xs hover:shadow-md`
          } ${
            isWaitingConfirmOpen
              ? isCurrentPatientInWaitingRoom
                ? "ring-2 ring-slate-400/60 shadow-lg"
                : "bg-white border-blue-500 text-blue-700 ring-2 ring-blue-300/70 shadow-md"
              : ""
          }`}
        >
          {isCurrentPatientInWaitingRoom ? (
            <>
              <Stethoscope size={16} className={`shrink-0 ${assignedDoctorTheme.badgeIconClass}`} />
              {isHeader ? (
                <span className="flex flex-col items-start text-left min-w-0 leading-[1.08]">
                  <span className="text-[9px] font-bold opacity-90 tracking-tight">
                    En salle d&apos;attente
                  </span>
                  <span className="text-[10px] font-black tracking-tight truncate max-w-[165px]">
                    {assignedDoctorName ? `Chez ${assignedDoctorName}` : "Présent(e)"}
                  </span>
                </span>
              ) : (
                <span className="text-xs font-black tracking-wide truncate">
                  {assignedDoctorName
                    ? `En salle d'attente • Chez ${assignedDoctorName}`
                    : "En salle d'attente"}
                </span>
              )}
            </>
          ) : (
            <>
              <PersonInChairIcon
                size={isHeader ? 21 : 22}
                className="shrink-0 transition-colors text-blue-600 group-hover:text-blue-700"
              />
              {isHeader ? (
                <span className="flex flex-col items-start text-left leading-[1.08] text-[9.5px] font-black tracking-tight">
                  <span>Orienter vers</span>
                  <span>la salle d'attente</span>
                </span>
              ) : (
                <>
                  <span className="text-xs font-black uppercase tracking-wider truncate">
                    Orienter vers la salle d'attente
                  </span>
                  <ChevronDown
                    size={14}
                    className={`shrink-0 text-slate-400 group-hover:text-blue-600 transition-transform duration-200 ${
                      isWaitingConfirmOpen ? "rotate-180 text-blue-600" : ""
                    }`}
                  />
                </>
              )}
            </>
          )}
        </button>

        {(() => {
          const waitingDropdownNode = (
            <AnimatePresence>
              {isWaitingConfirmOpen && (
                <motion.div
                  key={`card-waiting-room-dropdown-menu-${placement}`}
                  data-waiting-room-dropdown="true"
                  dir="ltr"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  style={
                    isHeader && waitingDropdownPos
                      ? {
                          top: waitingDropdownPos.top,
                          right: waitingDropdownPos.right,
                          maxHeight: waitingDropdownPos.maxHeight,
                        }
                      : undefined
                  }
                  className={
                    isHeader
                      ? `fixed ${
                          isCurrentPatientInWaitingRoom && !showWaitingDoctorSelect
                            ? "w-[360px]"
                            : "w-[460px]"
                        } max-w-[calc(100vw-24px)] overflow-y-auto table-scroll-container bg-gradient-to-b from-white via-[#fcfdff] to-[#f1f6fa] border border-white border-b-[5px] border-b-cyan-300 rounded-3xl shadow-[0_26px_54px_-16px_rgba(15,50,74,0.28),0_10px_22px_-8px_rgba(15,50,74,0.14),inset_0_1px_0_rgba(255,255,255,1)] p-4 sm:p-5 z-[9990] flex flex-col gap-3.5`
                      : "absolute left-0 right-0 top-full mt-2 bg-gradient-to-b from-white via-[#fcfdff] to-[#f1f6fa] border border-white border-b-[5px] border-b-cyan-300 rounded-3xl shadow-[0_26px_54px_-16px_rgba(15,50,74,0.28),0_10px_22px_-8px_rgba(15,50,74,0.14),inset_0_1px_0_rgba(255,255,255,1)] p-4 sm:p-5 z-[130] flex flex-col gap-3.5 before:content-[''] before:absolute before:-top-3 before:left-0 before:right-0 before:h-3"
                  }
                >
                  {(() => {
                    const effSettings = liveReceptionSettings || settings;
                    const motifSpecialties = getConfiguredMotifSpecialties(effSettings);
                    const specMap = new Map(motifSpecialties.map((s) => [s.id, s]));
                    const motifOptions = getConfiguredMotifOptions(effSettings);

                    const waitingPopupHeader = (
                      <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-50 to-sky-100 border border-cyan-200/80 text-[#0e6f89] shadow-[0_2px_6px_-2px_rgba(14,111,137,0.22)] flex items-center justify-center shrink-0">
                            <Stethoscope size={18} />
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-sm font-black text-[#0e4a5f] tracking-tight leading-tight truncate">
                              Salle d'attente
                            </h3>
                            <p className="text-[11px] font-semibold text-slate-500 leading-tight truncate">
                              {isCurrentPatientInWaitingRoom
                                ? "Patient actuellement en salle d'attente"
                                : "Sélectionnez le médecin"}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setShowWaitingDoctorSelect(false);
                            setIsWaitingConfirmOpen(false);
                          }}
                          className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/80 hover:border-rose-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          title="Fermer"
                          aria-label="Fermer"
                        >
                          <X size={15} />
                        </button>
                      </div>
                    );

                    const waitingMotifPicker = (
                      <div className="flex flex-col gap-2.5 pb-3.5 border-b border-slate-200/80">
                        <div className="flex items-center justify-between gap-2 px-0.5">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e4a5f]/85">
                            Motif de consultation
                          </span>
                          {selectedWaitingReason && (
                            <button
                              type="button"
                              onClick={() => setSelectedWaitingReason("")}
                              className="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-[11px] font-bold text-rose-700 hover:text-rose-800 transition-colors cursor-pointer"
                            >
                              Effacer
                            </button>
                          )}
                        </div>
                        <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 ${isHeader ? "" : "max-h-[340px] overflow-y-auto table-scroll-container pr-1"}`}>
                      {patientProchainRdvOptions.length > 0 ? (
                        patientProchainRdvOptions.map((prOpt) => {
                        const isSelected =
                          normalizeMotifText(selectedWaitingReason) === normalizeMotifText(prOpt.reasonValue) ||
                          normalizeMotifText(selectedWaitingReason) === normalizeMotifText(prOpt.rawText);
                        return (
                          <button
                            key={`waiting-prochain-rdv-${prOpt.id}`}
                            type="button"
                            onClick={() =>
                              setSelectedWaitingReason((prev) =>
                                normalizeMotifText(prev) === normalizeMotifText(prOpt.reasonValue) ||
                                normalizeMotifText(prev) === normalizeMotifText(prOpt.rawText)
                                  ? ""
                                  : prOpt.reasonValue
                              )
                            }
                            className={`col-span-2 sm:col-span-3 w-full min-w-0 flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold border transition-all cursor-pointer ${
                              isSelected
                                ? "bg-amber-500 border-amber-500 text-white shadow-[0_6px_14px_-6px_rgba(217,119,6,0.45)]"
                                : "bg-amber-50 hover:bg-amber-100/80 border-amber-300 text-amber-900 shadow-[0_1px_2px_rgba(180,83,9,0.08)]"
                            }`}
                            title={`Prochain RDV : ${prOpt.rawText}${prOpt.teethLabel ? ` (${prOpt.teethLabel})` : ""}`}
                          >
                            <span className="inline-flex items-center gap-2 min-w-0">
                              <Calendar
                                size={14}
                                className={`shrink-0 ${isSelected ? "text-white" : "text-amber-600"}`}
                              />
                              <span
                                className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-amber-200/70 text-amber-900"
                                }`}
                              >
                                Prochain RDV
                              </span>
                              <span className="leading-snug text-left">{prOpt.rawText}</span>
                            </span>
                            {prOpt.teethLabel && (
                              <span
                                className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                                  isSelected
                                    ? "bg-white/20 text-white"
                                    : "bg-white text-amber-800 border border-amber-200"
                                }`}
                              >
                                {prOpt.teethLabel}
                              </span>
                            )}
                          </button>
                        );
                      })
                      ) : (
                        <div className="col-span-2 sm:col-span-3 relative flex items-center">
                          <input
                            type="text"
                            value={selectedWaitingReason}
                            onChange={(e) => setSelectedWaitingReason(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key !== "Escape") e.stopPropagation();
                            }}
                            placeholder="Écrire un motif personnalisé..."
                            aria-label="Motif personnalisé"
                            className="w-full px-3.5 py-2.5 pr-9 rounded-xl text-xs sm:text-[13px] font-semibold bg-slate-50/90 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-slate-800 placeholder:text-slate-400 placeholder:font-medium shadow-[inset_0_1px_2px_rgba(15,50,74,0.04)] outline-none transition-all allow-select"
                          />
                          {selectedWaitingReason && (
                            <button
                              type="button"
                              onClick={() => setSelectedWaitingReason("")}
                              className="absolute right-2.5 w-6 h-6 rounded-lg bg-slate-200/70 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                              title="Effacer le motif"
                              aria-label="Effacer le motif"
                            >
                              <X size={13} />
                            </button>
                          )}
                        </div>
                      )}
                      {motifOptions.map((opt) => {
                        const spec = specMap.get(opt.specialtyId) || motifSpecialties[0];
                        const color = spec?.color || "#64748b";
                        const isSelected = normalizeMotifText(selectedWaitingReason) === normalizeMotifText(opt.label);
                        const contrast = getReadableContrastText(color);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() =>
                              setSelectedWaitingReason((prev) =>
                                normalizeMotifText(prev) === normalizeMotifText(opt.label) ? "" : opt.label
                              )
                            }
                            style={
                              isSelected
                                ? { backgroundColor: color, borderColor: color, color: contrast }
                                : { borderColor: `${color}55` }
                            }
                            className={`w-full min-w-0 inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold border transition-all cursor-pointer text-left ${
                              isSelected
                                ? "shadow-[0_6px_14px_-6px_rgba(15,50,74,0.35)]"
                                : "bg-white hover:bg-slate-50/90 text-slate-700 hover:text-slate-900 shadow-[0_2px_4px_-2px_rgba(15,50,74,0.06)] hover:shadow-[0_4px_10px_-4px_rgba(15,50,74,0.12)]"
                            }`}
                            title={spec?.label ? `${opt.label} (${spec.label})` : opt.label}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{
                                backgroundColor: isSelected ? contrast : color,
                                boxShadow: isSelected ? "none" : "inset 0 0 0 1px rgba(15,23,42,0.12)",
                              }}
                            />
                            <span className="leading-snug break-words">{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );

                if (isCurrentPatientInWaitingRoom) {
                  return (
                    <>
                      {waitingPopupHeader}
                      {doctorOptions.length > 1 && (
                        showWaitingDoctorSelect ? (
                          <div className="flex flex-col gap-2.5">
                            <div className="flex items-center justify-between gap-2 px-0.5">
                              <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e4a5f]/85 flex items-center gap-1.5">
                                <Stethoscope size={13} className="text-[#0e6f89] shrink-0" />
                                <span>Changer de médecin</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowWaitingDoctorSelect(false)}
                                className="px-2.5 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200/80 text-xs font-bold text-slate-600 hover:text-[#0e4a5f] transition-colors cursor-pointer"
                              >
                                Retour
                              </button>
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {doctorOptions.map((doc, idx) => {
                                const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                                const isSelectedDoc = matchesDoctorFilter(
                                  currentPatientForWaiting?.doctor,
                                  doc.name
                                );
                                return (
                                  <button
                                    key={doc.id || doc.name}
                                    type="button"
                                    onClick={async () => {
                                      const chosenReason = selectedWaitingReason.trim() || undefined;
                                      if (onSendToWaitingRoom) {
                                        await onSendToWaitingRoom(String(currentPatient.id), doc.name, chosenReason);
                                      } else {
                                        onStatusUpdate?.("waiting", doc.name, chosenReason);
                                      }
                                      setLocalPatient((prev) => ({
                                        ...prev,
                                        doctor: doc.name,
                                        ...(chosenReason !== undefined ? { reason: chosenReason } : {}),
                                      }));
                                      setSuccessToast?.({
                                        show: true,
                                        message: `${currentPatient.full_name} orienté vers ${doc.name}`,
                                        type: "success",
                                      });
                                      setTimeout(
                                        () => setSuccessToast?.({ show: false, message: "" }),
                                        3000
                                      );
                                      setShowWaitingDoctorSelect(false);
                                      setIsWaitingConfirmOpen(false);
                                    }}
                                    style={
                                      isSelectedDoc
                                        ? {
                                            borderColor: docTheme.buttonBgHex,
                                            backgroundColor: `${docTheme.buttonBgHex}14`,
                                            boxShadow: `0 6px 16px -8px ${docTheme.buttonBgHex}55`,
                                          }
                                        : undefined
                                    }
                                    className={`w-full py-2.5 px-3 rounded-2xl text-sm font-bold transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                                      isSelectedDoc
                                        ? "text-[#0e4a5f]"
                                        : "bg-white hover:bg-sky-50/70 border-slate-200/90 hover:border-sky-300/90 text-slate-800 shadow-[0_2px_6px_-2px_rgba(15,50,74,0.06)] hover:shadow-[0_6px_14px_-6px_rgba(15,50,74,0.14)]"
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5 truncate">
                                      <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${docTheme.iconBg}`}>
                                        <Stethoscope size={14} className="shrink-0" />
                                      </span>
                                      <span className="truncate">{doc.name}</span>
                                    </span>
                                    {isSelectedDoc && (
                                      <Check
                                        size={15}
                                        className="shrink-0 stroke-[3]"
                                        style={{ color: docTheme.buttonBgHex }}
                                      />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setShowWaitingDoctorSelect(true)}
                            className="w-full py-2.5 px-4 bg-sky-50 hover:bg-sky-100/90 border border-sky-200/90 text-[#0e4a5f] font-bold text-sm rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_2px_4px_-2px_rgba(14,74,95,0.08)]"
                          >
                            <Stethoscope size={15} className="shrink-0 text-[#0e6f89]" />
                            <span>Changer de médecin</span>
                          </button>
                        )
                      )}

                      <button
                        type="button"
                        onClick={async () => {
                          if (onRemoveFromWaitingRoom) {
                            await onRemoveFromWaitingRoom(String(currentPatient.id));
                          }
                          setIsWaitingConfirmOpen(false);
                        }}
                        className="w-full py-2.5 px-4 bg-rose-50 hover:bg-rose-100/90 border border-rose-200/90 text-rose-700 hover:text-rose-800 font-bold text-sm rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap"
                      >
                        <X size={15} className="stroke-[2.5]" />
                        <span>Retirer de la salle d'attente</span>
                      </button>
                    </>
                  );
                }

                if (!lockedDoctorName && doctorOptions.length > 0) {
                  return (
                    <div className="flex flex-col gap-3.5">
                      {waitingPopupHeader}
                      <div className="flex flex-col gap-2.5">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e4a5f]/85 flex items-center gap-1.5 px-0.5">
                          <Stethoscope size={13} className="text-[#0e6f89] shrink-0" />
                          <span>Choisir le médecin</span>
                        </span>

                        <div className={`grid grid-cols-1 ${doctorOptions.length > 1 ? "sm:grid-cols-2" : ""} gap-2.5`}>
                          {doctorOptions.map((doc, idx) => {
                            const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                            const isAssigned = matchesDoctorFilter(
                              currentPatientForWaiting?.doctor,
                              doc.name
                            );
                            const isCurrent = matchesDoctorFilter(
                              currentDoctor?.name,
                              doc.name
                            );
                            const isHighlighted = isAssigned || isCurrent;
                            return (
                              <button
                                key={doc.id || doc.name}
                                type="button"
                                onClick={async () => {
                                  const chosenReason = selectedWaitingReason.trim() || undefined;
                                  setLocalPatient((prev) => ({
                                    ...prev,
                                    doctor: doc.name,
                                    ...(chosenReason !== undefined ? { reason: chosenReason } : {}),
                                  }));
                                  if (onSendToWaitingRoom) {
                                    await onSendToWaitingRoom(
                                      String(currentPatient.id),
                                      doc.name,
                                      chosenReason
                                    );
                                    setSuccessToast?.({
                                      show: true,
                                      message: `${currentPatient.full_name} envoyé en salle d'attente (${doc.name})`,
                                      type: "success",
                                    });
                                    setTimeout(
                                      () => setSuccessToast?.({ show: false, message: "" }),
                                      3000
                                    );
                                  } else {
                                    onStatusUpdate?.("waiting", doc.name, chosenReason);
                                  }
                                  setShowWaitingDoctorSelect(false);
                                  setIsWaitingConfirmOpen(false);
                                }}
                                style={
                                  isHighlighted
                                    ? {
                                        borderColor: docTheme.buttonBgHex,
                                        backgroundColor: `${docTheme.buttonBgHex}14`,
                                        boxShadow: `0 6px 16px -8px ${docTheme.buttonBgHex}55`,
                                      }
                                    : undefined
                                }
                                className={`w-full py-2.5 px-3 rounded-2xl font-bold text-sm transition-all cursor-pointer flex items-center justify-between gap-2 border whitespace-nowrap hover:-translate-y-[1px] ${
                                  isHighlighted
                                    ? "text-[#0e4a5f]"
                                    : "bg-white hover:bg-sky-50/70 border-slate-200/90 hover:border-sky-300/90 text-slate-800 shadow-[0_2px_6px_-2px_rgba(15,50,74,0.06)] hover:shadow-[0_6px_14px_-6px_rgba(15,50,74,0.14)]"
                                }`}
                              >
                                <span className="flex items-center gap-2.5 truncate">
                                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${docTheme.iconBg}`}>
                                    <Stethoscope size={14} className="shrink-0" />
                                  </span>
                                  <span className="truncate">{doc.name}</span>
                                </span>
                                {isHighlighted && (
                                  <span
                                    className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide shrink-0"
                                    style={{ color: docTheme.buttonBgHex }}
                                  >
                                    <Check size={12} className="stroke-[3]" />
                                    {isAssigned ? "Assigné" : "Actuel"}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="flex flex-col gap-3.5">
                    {waitingPopupHeader}
                    <button
                      type="button"
                      onClick={async () => {
                        const lockedTargetDoctor = lockedDoctorName || doctorOptions[0]?.name || undefined;
                        const chosenReason = selectedWaitingReason.trim() || undefined;
                        if (chosenReason !== undefined || lockedTargetDoctor) {
                          setLocalPatient((prev) => ({
                            ...prev,
                            ...(lockedTargetDoctor ? { doctor: lockedTargetDoctor } : {}),
                            ...(chosenReason !== undefined ? { reason: chosenReason } : {}),
                          }));
                        }
                        if (onSendToWaitingRoom) {
                          await onSendToWaitingRoom(String(currentPatient.id), lockedTargetDoctor, chosenReason);
                          setSuccessToast?.({
                            show: true,
                            message: `${currentPatient.full_name} envoyé en salle d'attente`,
                            type: "success",
                          });
                          setTimeout(
                            () => setSuccessToast?.({ show: false, message: "" }),
                            3000
                          );
                        } else {
                          onStatusUpdate?.("waiting", lockedTargetDoctor, chosenReason);
                        }
                        setIsWaitingConfirmOpen(false);
                      }}
                      className="w-full py-2.5 px-4 bg-gradient-to-b from-[#11809e] to-[#0c6680] hover:from-[#138cae] hover:to-[#0f7490] border border-[#0c6680] border-b-[3px] border-b-[#084557] text-white font-bold text-sm rounded-2xl transition-all cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_8px_18px_-8px_rgba(12,102,128,0.5)] active:translate-y-[1px]"
                    >
                      <Check size={15} className="stroke-[3]" />
                      <span>Envoyer en salle d'attente</span>
                    </button>
                  </div>
                );
              })()}
            </motion.div>
          )}
        </AnimatePresence>
          );
          return isHeader && typeof document !== "undefined"
            ? createPortal(waitingDropdownNode, document.body)
            : waitingDropdownNode;
        })()}
      </div>
    );
  };

  const openAgendaForDoctor = (chosenDoctorName?: string | null, chosenReason?: string | null) => {
    setShowPrintOptions(false);
    setIsWaitingConfirmOpen(false);
    setShowAppointments(false);
    setIsAppointmentDoctorOpen(false);
    if (totalODFDebt > 0) {
      showAlert(
        "Alerte de Paiement",
        `Ce patient a une dette ODF en cours de ${totalODFDebt.toLocaleString()} ${currency}. Veuillez lui rappeler de régulariser sa situation.`,
        "warning",
      );
    }
    if (onOpenCalendar) {
      onOpenCalendar(undefined, true, false, false, chosenDoctorName || undefined, chosenReason || undefined);
    } else {
      setSelectedAgendaTabDoctor(chosenDoctorName || null);
      setSelectedAgendaTabReason(chosenReason || null);
      setActiveDossierTab("appointments");
    }
  };

  const renderAppointmentControl = (placement: "mobile-card" | "odontogram-header") => {
    const isHeader = placement === "odontogram-header";
    const currentPatientForAppt =
      patients.find((p) => String(p.id) === String(currentPatient.id)) ||
      currentPatient;
    const canChooseDoctor = !lockedDoctorName && doctorOptions.length > 0;
    const effSettings = liveReceptionSettings || settings;
    const motifSpecialties = getConfiguredMotifSpecialties(effSettings);
    const specMap = new Map(motifSpecialties.map((s) => [s.id, s]));
    const motifOptions = getConfiguredMotifOptions(effSettings);

    const appointmentMotifPicker = (
      <div className="flex flex-col gap-2.5 pb-3.5 border-b border-slate-200/80">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e4a5f]/85">
            Motif de consultation
          </span>
          {selectedAppointmentReason && (
            <button
              type="button"
              onClick={() => setSelectedAppointmentReason("")}
              className="px-2.5 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200/80 text-[11px] font-bold text-rose-700 hover:text-rose-800 transition-colors cursor-pointer"
            >
              Effacer
            </button>
          )}
        </div>
        <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 ${isHeader ? "" : "max-h-[340px] overflow-y-auto table-scroll-container pr-1"}`}>
          {patientProchainRdvOptions.length > 0 ? (
            patientProchainRdvOptions.map((prOpt) => {
            const isSelected =
              normalizeMotifText(selectedAppointmentReason) === normalizeMotifText(prOpt.reasonValue) ||
              normalizeMotifText(selectedAppointmentReason) === normalizeMotifText(prOpt.rawText);
            return (
              <button
                key={`appt-prochain-rdv-${prOpt.id}`}
                type="button"
                onClick={() =>
                  setSelectedAppointmentReason((prev) =>
                    normalizeMotifText(prev) === normalizeMotifText(prOpt.reasonValue) ||
                    normalizeMotifText(prev) === normalizeMotifText(prOpt.rawText)
                      ? ""
                      : prOpt.reasonValue
                  )
                }
                className={`col-span-2 sm:col-span-3 w-full min-w-0 flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold border transition-all cursor-pointer ${
                  isSelected
                    ? "bg-amber-500 border-amber-500 text-white shadow-[0_6px_14px_-6px_rgba(217,119,6,0.45)]"
                    : "bg-amber-50 hover:bg-amber-100/80 border-amber-300 text-amber-900 shadow-[0_1px_2px_rgba(180,83,9,0.08)]"
                }`}
                title={`Prochain RDV : ${prOpt.rawText}${prOpt.teethLabel ? ` (${prOpt.teethLabel})` : ""}`}
              >
                <span className="inline-flex items-center gap-2 min-w-0">
                  <Calendar
                    size={14}
                    className={`shrink-0 ${isSelected ? "text-white" : "text-amber-600"}`}
                  />
                  <span
                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-amber-200/70 text-amber-900"
                    }`}
                  >
                    Prochain RDV
                  </span>
                  <span className="leading-snug text-left">{prOpt.rawText}</span>
                </span>
                {prOpt.teethLabel && (
                  <span
                    className={`text-[10px] font-black px-2 py-0.5 rounded-md shrink-0 ${
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-white text-amber-800 border border-amber-200"
                    }`}
                  >
                    {prOpt.teethLabel}
                  </span>
                )}
              </button>
            );
          })
          ) : (
            <div className="col-span-2 sm:col-span-3 relative flex items-center">
              <input
                type="text"
                value={selectedAppointmentReason}
                onChange={(e) => setSelectedAppointmentReason(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== "Escape") e.stopPropagation();
                }}
                placeholder="Écrire un motif personnalisé..."
                aria-label="Motif personnalisé"
                className="w-full px-3.5 py-2.5 pr-9 rounded-xl text-xs sm:text-[13px] font-semibold bg-slate-50/90 hover:bg-white focus:bg-white border border-slate-200/90 focus:border-sky-500 focus:ring-2 focus:ring-sky-500/15 text-slate-800 placeholder:text-slate-400 placeholder:font-medium shadow-[inset_0_1px_2px_rgba(15,50,74,0.04)] outline-none transition-all allow-select"
              />
              {selectedAppointmentReason && (
                <button
                  type="button"
                  onClick={() => setSelectedAppointmentReason("")}
                  className="absolute right-2.5 w-6 h-6 rounded-lg bg-slate-200/70 hover:bg-rose-100 text-slate-500 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                  title="Effacer le motif"
                  aria-label="Effacer le motif"
                >
                  <X size={13} />
                </button>
              )}
            </div>
          )}
          {motifOptions.map((opt) => {
            const spec = specMap.get(opt.specialtyId) || motifSpecialties[0];
            const color = spec?.color || "#64748b";
            const isSelected = normalizeMotifText(selectedAppointmentReason) === normalizeMotifText(opt.label);
            const contrast = getReadableContrastText(color);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  setSelectedAppointmentReason((prev) =>
                    normalizeMotifText(prev) === normalizeMotifText(opt.label) ? "" : opt.label
                  )
                }
                style={
                  isSelected
                    ? { backgroundColor: color, borderColor: color, color: contrast }
                    : { borderColor: `${color}55` }
                }
                className={`w-full min-w-0 inline-flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-bold border transition-all cursor-pointer text-left ${
                  isSelected
                    ? "shadow-[0_6px_14px_-6px_rgba(15,50,74,0.35)]"
                    : "bg-white hover:bg-slate-50/90 text-slate-700 hover:text-slate-900 shadow-[0_2px_4px_-2px_rgba(15,50,74,0.06)] hover:shadow-[0_4px_10px_-4px_rgba(15,50,74,0.12)]"
                }`}
                title={spec?.label ? `${opt.label} (${spec.label})` : opt.label}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{
                    backgroundColor: isSelected ? contrast : color,
                    boxShadow: isSelected ? "none" : "inset 0 0 0 1px rgba(15,23,42,0.12)",
                  }}
                />
                <span className="leading-snug break-words">{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    );

    return (
      <div
        ref={isHeader ? appointmentDoctorDropdownRef : undefined}
        data-appointment-doctor-dropdown="true"
        dir="ltr"
        className={`relative shrink-0 select-none ${
          isAppointmentDoctorOpen ? "z-40" : "z-30"
        } ${
          isHeader ? "w-auto" : "md:hidden w-full"
        }`}
      >
        <button
          type="button"
          id={isHeader ? "card-btn-prendre-rdv" : "card-btn-prendre-rdv-mobile"}
          data-control-button="true"
          disabled={readOnly}
          onClick={() => {
            if (readOnly) return;
            openAgendaForDoctor(lockedDoctorName || null);
          }}
          aria-label="Prendre un rendez-vous"
          title="Prendre un rendez-vous"
          className={`${
            isHeader
              ? "h-[36px] sm:h-[38px] px-2.5 rounded-xl gap-1.5"
              : "w-full h-[44px] px-4 rounded-2xl gap-2"
          } flex items-center justify-center border-2 transition-all active:scale-[0.98] duration-200 cursor-pointer whitespace-nowrap relative group ${
            isHeader ? "bg-[#f1f5f9]" : "bg-[#eef1fc]/90"
          } hover:bg-white border-slate-300/90 hover:border-blue-500 text-slate-700 hover:text-blue-700 shadow-xs hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          <CalendarDays
            size={isHeader ? 19 : 20}
            className="shrink-0 transition-colors text-blue-600 group-hover:text-blue-700"
          />
          {isHeader ? (
            <span className="flex flex-col items-start text-left leading-[1.08] text-[9.5px] font-black tracking-tight">
              <span>Prendre un</span>
              <span>rendez-vous</span>
            </span>
          ) : (
            <span className="text-xs font-black uppercase tracking-wider truncate">
              Prendre un rendez-vous
            </span>
          )}
        </button>

        {(() => {
          const appointmentDropdownNode = (
            <AnimatePresence>
              {isAppointmentDoctorOpen && canChooseDoctor && (
                <motion.div
                  key={`card-appointment-doctor-dropdown-menu-${placement}`}
                  data-appointment-doctor-dropdown="true"
                  dir="ltr"
                  initial={{ opacity: 0, y: -8, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.96 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  style={
                    isHeader && appointmentDropdownPos
                      ? {
                          top: appointmentDropdownPos.top,
                          right: appointmentDropdownPos.right,
                          maxHeight: appointmentDropdownPos.maxHeight,
                        }
                      : undefined
                  }
                  className={
                    isHeader
                      ? "fixed w-[560px] max-w-[calc(100vw-24px)] overflow-y-auto table-scroll-container bg-gradient-to-b from-white via-[#fcfdff] to-[#f1f6fa] border border-white border-b-[5px] border-b-sky-300 rounded-3xl shadow-[0_26px_54px_-16px_rgba(15,50,74,0.28),0_10px_22px_-8px_rgba(15,50,74,0.14),inset_0_1px_0_rgba(255,255,255,1)] p-4 sm:p-5 z-[9990] flex flex-col gap-3.5"
                      : "absolute left-0 right-0 top-full mt-2 bg-gradient-to-b from-white via-[#fcfdff] to-[#f1f6fa] border border-white border-b-[5px] border-b-sky-300 rounded-3xl shadow-[0_26px_54px_-16px_rgba(15,50,74,0.28),0_10px_22px_-8px_rgba(15,50,74,0.14),inset_0_1px_0_rgba(255,255,255,1)] p-4 sm:p-5 z-[130] flex flex-col gap-3.5 before:content-[''] before:absolute before:-top-3 before:left-0 before:right-0 before:h-3"
                  }
                >
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/80">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-50 to-blue-100 border border-sky-200/80 text-blue-600 shadow-[0_2px_6px_-2px_rgba(37,99,235,0.22)] flex items-center justify-center shrink-0">
                    <CalendarDays size={18} />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-black text-[#0e4a5f] tracking-tight leading-tight truncate">
                      Rendez-vous
                    </h3>
                    <p className="text-[11px] font-semibold text-slate-500 leading-tight truncate">
                      Sélectionnez le motif et le médecin
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAppointmentDoctorOpen(false)}
                  className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/80 hover:border-rose-200 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title="Fermer"
                  aria-label="Fermer"
                >
                  <X size={15} />
                </button>
              </div>
              {appointmentMotifPicker}
              <div className="flex flex-col gap-2.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0e4a5f]/85 flex items-center gap-1.5 px-0.5">
                  <Stethoscope size={13} className="text-blue-600 shrink-0" />
                  <span>Choisir le médecin</span>
                </span>

                <div className={`grid grid-cols-1 ${doctorOptions.length > 1 ? "sm:grid-cols-2" : ""} gap-2.5`}>
                  {doctorOptions.map((doc, idx) => {
                    const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                    const isAssigned = matchesDoctorFilter(
                      currentPatientForAppt?.doctor,
                      doc.name
                    );
                    const isCurrent = matchesDoctorFilter(
                      currentDoctor?.name,
                      doc.name
                    );
                    const isHighlighted = isAssigned || isCurrent;
                    return (
                      <button
                        key={doc.id || doc.name}
                        type="button"
                        onClick={() => openAgendaForDoctor(doc.name, selectedAppointmentReason.trim() || undefined)}
                        style={
                          isHighlighted
                            ? {
                                borderColor: docTheme.buttonBgHex,
                                backgroundColor: `${docTheme.buttonBgHex}14`,
                                boxShadow: `0 6px 16px -8px ${docTheme.buttonBgHex}55`,
                              }
                            : undefined
                        }
                        className={`w-full py-2.5 px-3 rounded-2xl font-bold text-sm transition-all cursor-pointer flex items-center justify-between gap-2 border whitespace-nowrap hover:-translate-y-[1px] ${
                          isHighlighted
                            ? "text-[#0e4a5f]"
                            : "bg-white hover:bg-sky-50/70 border-slate-200/90 hover:border-sky-300/90 text-slate-800 shadow-[0_2px_6px_-2px_rgba(15,50,74,0.06)] hover:shadow-[0_6px_14px_-6px_rgba(15,50,74,0.14)]"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 truncate">
                          <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${docTheme.iconBg}`}>
                            <Stethoscope size={14} className="shrink-0" />
                          </span>
                          <span className="truncate">{doc.name}</span>
                        </span>
                        {isHighlighted && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wide shrink-0"
                            style={{ color: docTheme.buttonBgHex }}
                          >
                            <Check size={12} className="stroke-[3]" />
                            {isAssigned ? "Assigné" : "Actuel"}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
          );
          return isHeader && typeof document !== "undefined"
            ? createPortal(appointmentDropdownNode, document.body)
            : appointmentDropdownNode;
        })()}
      </div>
    );
  };

  const renderOdontogramHeaderRightControls = () => (
    <div dir="ltr" className="flex items-center gap-2 shrink-0">
      {renderAppointmentControl("odontogram-header")}
      {renderWaitingRoomControl("odontogram-header")}
    </div>
  );

  return (
    <div className="w-full max-w-full flex-1 min-h-full flex flex-col bg-medical-bg relative overflow-x-clip">


      {/* Main Dossier Content */}
      <div
        dir="ltr"
        className={`w-full max-w-full ${
          isAnyDocMode
            ? "pt-1 sm:pt-2 pb-2 px-1 sm:px-2"
            : "pt-2 sm:pt-4 md:pt-5 lg:pt-6 pb-6 md:pb-1 px-1 sm:px-4 md:px-6"
        } flex flex-col md:flex-row items-stretch ${
          (isRadioMode || isPrescriptionMode) ? "md:gap-4 lg:gap-6" : "gap-3 sm:gap-4 md:gap-6"
        } transition-all duration-500 relative patient-dossier-root-container flex-1 min-w-0 overflow-x-clip ${appTheme.pageBgClass}`}
      >
      {/* Sidebar (Top section on mobile, sidebar on desktop) */}
      <div
        ref={sidebarContainerRef}
        dir={lang === "ar" ? "rtl" : "ltr"}
        className={`${
          isAnyDocMode && !isRadioMode && !isPrescriptionMode
            ? "hidden md:hidden w-0 h-0 overflow-hidden absolute pointer-events-none"
            : isAddingTreatment && isNewSessionPage
            ? "hidden md:block md:w-[348px] md:opacity-0 md:pointer-events-none md:scale-95"
            : isPrescriptionMode
            ? "w-full md:w-[780px] lg:w-[840px] opacity-100 scale-100"
            : "w-full md:w-[348px] opacity-100 scale-100"
        } shrink-0 space-y-0 md:space-y-4 md:self-start md:h-fit flex flex-col ${showPrintOptions ? "relative z-[120]" : "z-10 md:z-0"} transition-all duration-500 block translate-x-0 w-full max-w-full min-w-0`}
      >
        {/* Header Card (Now Sidebar) Wrapper */}
        <div 
          dir="ltr"
          className={`relative w-full flex flex-col items-stretch gap-3 transition-all duration-500 ${isAnyDocMode ? "min-h-[620px]" : "min-h-fit"}`}
        >
          {isRadioMode ? (
            /* Panneau des suggestions radiologiques à gauche de la demande de radio */
            <RadiologySuggestionsPanel
              selectedRadios={docState.selectedRadios}
              setSelectedRadios={docState.setSelectedRadios}
              customRadio={docState.customRadio}
              setCustomRadio={docState.setCustomRadio}
              standardRadios={docState.standardRadios}
              radioNotes={docState.radioNotes}
              setRadioNotes={docState.setRadioNotes}
            />
          ) : isPrescriptionMode ? (
            /* Panneau des médicaments à gauche de l'ordonnance */
            <MedicationSuggestionsPanel
              prescriptionRows={docState.prescriptionModeRows}
              setPrescriptionRows={docState.setPrescriptionModeRows}
              allMeds={docState.allMeds}
            />
          ) : isAnyDocMode ? (
            /* Espace vide réservé sur la gauche pour les autres documents imprimables */
            <div 
              className="w-full rounded-2xl min-h-0 md:min-h-[620px] md:h-[calc(100vh-85px)] shrink-0" 
              aria-label="Zone réservée documents"
            />
          ) : (
            <>
              <div
                dir={lang === "ar" ? "rtl" : "ltr"}
                className={`w-full max-w-full rounded-2xl p-4 sm:p-5 ${shouldHideQuickActions && isAnyDocMode ? "pb-0" : "pb-4 sm:pb-5"} ${genderPalette.cardBgClass} text-slate-800 shadow-xs relative flex flex-col shrink-0 transition-all duration-500 ${isAnyDocMode ? "min-h-fit md:min-h-[620px] md:h-[calc(100vh-85px)]" : `min-h-[380px] md:h-[502px] md:max-h-[502px] ${showPrintOptions ? "overflow-visible z-[120]" : "overflow-hidden"}`}`}
                style={{ backgroundColor: genderPalette.cardBgHex }}
              >
          <div className="absolute inset-0 rounded-2xl overflow-hidden pointer-events-none">
            <div className="absolute top-0 right-0 w-64 h-64 bg-slate-100/50 rounded-full -mr-32 -mt-32 blur-3xl"></div>
          </div>

          {/* Custom deletion confirmation overlay inside the Patient Card */}
          {isDeleteConfirm && (
            <div 
              className="absolute inset-0 z-[250] bg-slate-950/95 backdrop-blur-sm px-6 py-8 rounded-2xl flex flex-col items-center justify-center text-center animate-fade-in transition-all duration-300 border-2 border-dashed border-red-500"
            >
              <div className="w-16 h-16 rounded-3xl bg-red-500/10 border border-red-500/20 text-red-500 flex items-center justify-center mb-4 shadow-inner animate-bounce">
                <Trash2 size={32} className="text-red-400" />
              </div>
              
              <h3 className="text-lg font-black text-white mb-2 tracking-wider uppercase font-sans">
                {confirmDialog.title}
              </h3>
              
              <p className="text-rose-100/70 text-xs font-bold leading-relaxed mb-6 max-w-[240px]">
                {confirmDialog.message}
              </p>

              <div className="w-full flex gap-3 px-2">
                <button
                  type="button"
                  onClick={() => setConfirmDialog((prev) => ({ ...prev, isOpen: false }))}
                  className="flex-1 py-3 bg-white/10 text-white rounded-2xl font-black text-xs uppercase tracking-wider border border-white/20 hover:bg-white/20 hover:border-white/30 transition-all active:scale-[0.98] cursor-pointer"
                >
                  {lang === "ar" ? "إلغاء" : lang === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    const action = confirmDialog.onConfirm;
                    setConfirmDialog((prev) => ({ ...prev, isOpen: false }));
                    if (action) {
                      await action();
                    }
                  }}
                  className="flex-1 py-3 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white rounded-2xl font-black text-xs uppercase tracking-wider shadow-lg shadow-red-900/30 transition-all active:scale-[0.98] cursor-pointer border border-red-500"
                >
                  {lang === "ar" ? "تأكيد" : lang === "en" ? "Confirm" : "Confirmer"}
                </button>
              </div>
            </div>
          )}

          {/* Big trash bin overlay when dragging */}
          {draggedGroup && (
            <div 
              className={`absolute inset-0 z-[200] rounded-2xl flex flex-col items-center justify-center p-6 text-center transition-all duration-300 ${
                isOverTrashArea 
                  ? "bg-red-600/95 scale-[1.02] border-4 border-white shadow-2xl animate-pulse" 
                  : "bg-rose-950/90 backdrop-blur-sm border-2 border-dashed border-red-500"
              }`}
            >
              <div className={`transition-transform duration-300 ${isOverTrashArea ? "scale-125 rotate-12" : "scale-100"}`}>
                <Trash2 size={84} className="text-white drop-shadow-lg" />
              </div>
              <h3 className="text-2xl font-black uppercase text-white mt-4 tracking-wider">
                {lang === "ar" ? "إفلات للحذف" : lang === "en" ? "DROP TO DELETE" : "DÉPOSER POUR SUPPRIMER"}
              </h3>
              <p className="text-rose-100/70 text-xs font-bold mt-2 max-w-[200px]">
                {lang === "ar" 
                  ? "ضع العلاج هنا لحذفه نهائياً" 
                  : lang === "en"
                  ? "Drop the treatment here to delete it permanently"
                  : "Glissez le traitement ici pour le supprimer définitivement"}
              </p>
            </div>
          )}




          {recentSoinSession && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.35, ease: "easeOut" }}
              className={`absolute inset-0 z-[120] ${genderPalette.overlayGrad} flex flex-col p-6 overflow-hidden rounded-2xl text-white`}
            >
              {/* Header inside the custom sidebar mode */}
              <div className="flex items-center justify-between pb-4 border-b border-white/10 mb-5 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="overflow-hidden">
                    <h3 className={`text-[10px] font-black uppercase tracking-wider ${genderPalette.overlaySubText}`}>
                      {showMotifOptionsInSidebar
                        ? lang === "ar"
                          ? "سبب الاستشارة"
                          : lang === "en"
                          ? "Reason for Visit"
                          : "Motif de Consultation"
                        : lang === "ar"
                        ? "تقرير الحصص"
                        : lang === "en"
                        ? "Session Report"
                        : "Rapport des Séances"}
                    </h3>
                    <h4 className="text-base font-black truncate max-w-[130px] sm:max-w-[160px]">
                      {showMotifOptionsInSidebar
                        ? lang === "ar"
                          ? "اختر السبب"
                          : lang === "en"
                          ? "Select a reason"
                          : "Sélectionner un motif"
                        : (() => {
                        const s = recentSoinSession || toothSessions.find(s => s.acte_realise);
                        if (!s || !s.acte_realise) {
                          return lang === "ar"
                            ? "ترميم أولي"
                            : lang === "en"
                            ? "Initial restoration"
                            : "Restauration initiale";
                        }

                        const isEndo = s.motif === "Endodontie" || (s.motif && s.motif.toLowerCase() === "endodontie");
                        if (isEndo) {
                          const desc = s.description;
                          if (desc) {
                            const descLower = desc.toLowerCase();
                            if (descLower.includes("bio-pulpectomie") || descLower.includes("bio pulpectomie")) return "Bio-pulpectomie";
                            if (descLower.includes("nécro") || descLower.includes("necro")) return "Nécro-pulpectomie";
                            if (descLower.includes("reprise")) return "Reprise de traitement";
                          }
                          
                          const actLower = s.acte_realise.toLowerCase();
                          if (actLower.includes("bio") || actLower.includes("pulpectomie") || actLower.includes("canal") || actLower.includes("irrigation")) {
                            if (actLower.includes("nécro") || actLower.includes("necro")) {
                              return "Nécro-pulpectomie";
                            }
                            return "Bio-pulpectomie";
                          }
                          if (actLower.includes("reprise") || actLower.includes("désobturation") || actLower.includes("desobturation") || actLower.includes("bypass") || actLower.includes("instrument")) {
                            return "Reprise de traitement";
                          }
                          return "Bio-pulpectomie";
                        }

                        const actLower = s.acte_realise.toLowerCase();
                        if (actLower.includes("bio-pulpectomie") || actLower.includes("bio pulpectomie")) return "Bio-pulpectomie";
                        if (actLower.includes("nécro") || actLower.includes("necro")) return "Nécro-pulpectomie";
                        if (actLower.includes("reprise")) return "Reprise de traitement";
                        if (actLower.includes("réfection") || actLower.includes("refection")) return "Réfection de restauration";
                        return s.acte_realise;
                      })()}
                    </h4>
                  </div>
                </div>

                {/* Case d'ajout de nouvelle séance */}
                {!showMotifOptionsInSidebar && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const base = recentSoinSessions.find(
                        (t) => !isVersementItem(t)
                      ) || recentSoinSession;

                      if (base) {
                        let initialAct = "Restauration initiale";
                        const isEndo = base.motif === "Endodontie" || (base.motif && base.motif.toLowerCase() === "endodontie");
                        if (isEndo) {
                          const desc = base.description;
                          if (desc) {
                            const descLower = desc.toLowerCase();
                            if (descLower.includes("bio-pulpectomie") || descLower.includes("bio pulpectomie")) initialAct = "Bio-pulpectomie";
                            else if (descLower.includes("nécro") || descLower.includes("necro")) initialAct = "Nécro-pulpectomie";
                            else if (descLower.includes("reprise")) initialAct = "Reprise de traitement";
                          }
                          if (initialAct === "Restauration initiale") {
                            const actLower = (base.acte_realise || "").toLowerCase();
                            if (actLower.includes("bio") || actLower.includes("pulpectomie") || actLower.includes("canal") || actLower.includes("irrigation")) {
                              if (actLower.includes("nécro") || actLower.includes("necro")) {
                                initialAct = "Nécro-pulpectomie";
                              } else {
                                initialAct = "Bio-pulpectomie";
                              }
                            } else if (actLower.includes("reprise") || actLower.includes("désobturation") || actLower.includes("desobturation") || actLower.includes("bypass") || actLower.includes("instrument")) {
                              initialAct = "Reprise de traitement";
                            } else {
                              initialAct = "Bio-pulpectomie";
                            }
                          }
                        }
                        setNewTreatment({
                          id: `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                          patientId: patient.id,
                          toothNumber: base.toothNumber || [selectedToothInWorkspace || ""],
                          type: base.type,
                          price: 0,
                          paid: 0,
                          groupId: base.groupId || base.id,
                          globalEstimatedPrice: base.globalEstimatedPrice || 0,
                          motif: base.motif || "",
                          date: new Date().toISOString(),
                          acte_realise: "",
                          observation: "",
                          description: initialAct,
                          isFinished: false,
                          cavityData: base.cavityData || { locations: [], depth: "" },
                          isConservativeForceShow: true,
                        });
                      } else {
                        setNewTreatment({
                          id: `nt-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
                          patientId: patient.id,
                          toothNumber: [],
                          type: "",
                          price: 0,
                          paid: 0,
                          groupId: Date.now().toString(36) + Math.random().toString(36).substring(2),
                          globalEstimatedPrice: 0,
                          motif: "",
                          date: new Date().toISOString(),
                          acte_realise: "",
                          observation: "",
                          isFinished: false,
                        });
                      }
                      setIsAddingTreatment(true);
                      setIsNewSessionPage(true);
                      setWorkspaceLeftPanel("actTypes");
                      setIsEditingGlobalTreatment(false);
                    }}
                    className={`px-4 py-2 rounded-2xl bg-white ${genderPalette.overlayAccentText} ${genderPalette.overlayBtnShadow} active:scale-95 transition-all text-[10px] font-black uppercase tracking-wider flex flex-col items-center justify-center leading-[1.1] text-center shrink-0 border border-white/15 hover:border-white/30 cursor-pointer`}
                    title={lang === "ar" ? "حصة جديدة" : lang === "en" ? "New session" : "Nouvelle séance"}
                  >
                    <span className="block">{lang === "ar" ? "حصة" : lang === "en" ? "New" : "Nouvelle"}</span>
                    <span className="block">{lang === "ar" ? "جديدة" : lang === "en" ? "Session" : "Séance"}</span>
                  </button>
                )}
              </div>

              {/* Details of the sessions - scrollable list */}
              {showMotifOptionsInSidebar ? (
                <div className="flex-grow flex flex-col overflow-hidden animate-fade-in gap-3">
                  <div className="flex-grow overflow-y-auto custom-scrollbar space-y-2.5 pr-1 pb-4">
                    {(selectedToothInWorkspace ? TEETH_MOTIFS : COMMON_MOTIFS).map((motif, index) => {
                      const label = lang === "ar" ? motif.ar : lang === "en" ? motif.en : motif.fr;
                      const isSelected = tempDossierMotifConsultation === label;
                      return (
                        <button
                          key={index}
                          data-motif-option="true"
                          id={`motif-option-btn-2-${index}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setTempDossierMotifConsultation(isSelected ? "" : label);
                          }}
                          className={`w-full flex items-center gap-3 p-3.5 rounded-2xl transition-all border ${isRtl ? "text-right" : "text-left"} cursor-pointer ${
                            isSelected
                              ? `bg-white ${genderPalette.overlayAccentText} border-white font-bold scale-[1.02] shadow-md`
                              : "bg-white/10 hover:bg-white/20 text-white border-white/10 hover:border-white/20"
                          }`}
                        >
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? genderPalette.overlayAccentIconBg : "bg-white/10 text-white"}`}>
                            <Database size={14} className="stroke-[2.5]" />
                          </div>
                          <span className="text-xs font-black uppercase tracking-wider">
                            {label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Motif selection confirm/cancel action footer */}
                  <div className="grid grid-cols-2 gap-2 mt-auto pt-3 border-t border-white/10 shrink-0">
                    <button
                      type="button"
                      id="btn-motif-confirm-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        setDossierMotifConsultation(tempDossierMotifConsultation);
                        setShowMotifOptionsInSidebar(false);
                      }}
                      className={`bg-white hover:bg-white/90 active:scale-95 ${genderPalette.overlayAccentText} font-black text-xs uppercase tracking-widest py-3 px-4 rounded-xl shadow-md transition-all text-center flex items-center justify-center cursor-pointer border border-transparent`}
                    >
                      {lang === "ar" ? "حفظ" : lang === "en" ? "Save" : "enregistrer"}
                    </button>
                    <button
                      type="button"
                      id="btn-motif-cancel-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        setTempDossierMotifConsultation(originalMotif);
                        setShowMotifOptionsInSidebar(false);
                      }}
                      className="bg-white/10 hover:bg-white/20 active:scale-95 text-white font-bold text-xs uppercase tracking-widest py-3 px-4 rounded-xl transition-all text-center flex items-center justify-center cursor-pointer border border-white/10"
                    >
                      {lang === "ar" ? "إلغاء" : lang === "en" ? "Cancel" : "annuler"}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex-grow overflow-y-auto custom-scrollbar space-y-4 pr-1 pb-4">
                  {toothSessions.map((session, index) => (
                    <div 
                      key={`${session.id ?? "session"}-${index}`}
                      className="bg-white/10 rounded-2xl p-4 border border-white/10 space-y-3 relative overflow-hidden"
                    >
                      {toothSessions.length > 1 && (
                        <div className={`absolute top-0 left-0 w-1 h-full ${genderPalette.overlaySessionBar}`}></div>
                      )}
                      
                      <div className="flex justify-between items-start gap-3">
                        <div className="space-y-1">
                          <span className={`text-[9px] font-bold ${genderPalette.overlaySessionMeta} uppercase tracking-widest block`}>
                            {lang === "ar" ? "الحصة" : lang === "en" ? "Session" : "Séance"} #{toothSessions.length - index}
                          </span>
                          <h5 className="text-xs font-black text-white leading-relaxed">
                            {session.acte_realise || (lang === "ar" ? "لم يتم تسجيل أي إجراء" : lang === "en" ? "No procedure recorded" : "Aucun acte enregistré")}
                          </h5>
                          {(() => {
                            const otherDoc = getOtherDoctorDisplayName(
                              session.doctor,
                              session.doctorId,
                              currentDoctor,
                              currentUser,
                              loginRole,
                              registeredDoctors,
                              currentPatient?.doctor,
                              currentPatient?.doctorId
                            );
                            if (!otherDoc) return null;
                            return (
                              <span className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-bold text-indigo-100 bg-white/15 border border-white/20 px-2 py-0.5 rounded-md w-fit">
                                <Stethoscope size={10} className="shrink-0" />
                                <span>Réalisé par {otherDoc}</span>
                              </span>
                            );
                          })()}
                        </div>
                      </div>

                      <div className={`pt-2.5 border-t border-white/5 flex items-center justify-between text-[10px] font-black ${genderPalette.overlaySessionDate}`}>
                        <div className="flex items-center gap-1.5">
                          <Calendar size={12} className={genderPalette.overlaySessionMeta} />
                          <span>
                            {(() => {
                              const formatted = new Date(session.date).toLocaleString(
                                lang === "ar" ? "ar-DZ" : lang === "en" ? "en-US" : "fr-FR",
                                {
                                  day: "2-digit",
                                  month: "long",
                                  year: "numeric",
                                  hour: "2-digit",
                                  minute: "2-digit"
                                }
                              );
                              return lang === "fr" ? formatted.replace(",", " à") : formatted;
                            })()}
                          </span>
                        </div>
                        <span className={`bg-white ${genderPalette.overlayAccentText} text-[11px] font-black px-2.5 py-1 rounded-lg shadow-sm text-center`}>
                          {session.price || 0} {currency}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {showEntertainment && (
            <div
              className={`absolute inset-0 z-[100] ${videoWhiteBg ? "bg-white" : "bg-slate-950"} flex flex-col p-6 animate-in fade-in zoom-in-95 duration-500 overflow-hidden rounded-[2.5rem] transition-colors duration-500`}
            >
              {/* Header with Title and Close */}
              <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-lg ${videoWhiteBg ? "bg-indigo-600/10" : "bg-indigo-500/20"} flex items-center justify-center`}
                  >
                    <Tv
                      size={18}
                      className={
                        videoWhiteBg ? "text-indigo-600" : "text-indigo-400"
                      }
                    />
                  </div>
                  <h3
                    className={`text-sm font-black uppercase tracking-widest ${videoWhiteBg ? "text-slate-900" : "text-white"}`}
                  >
                    {lang === "ar"
                      ? "مشغل الوسائط (فيديو / صوت)"
                      : lang === "en"
                        ? "Media Player (Video / Audio)"
                        : "Lecteur Média (Vidéo / Audio)"}
                  </h3>

                  {/* Background Toggle Button */}
                  <button
                    onClick={() => setVideoWhiteBg(!videoWhiteBg)}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all active:scale-95 ${
                      videoWhiteBg
                        ? "bg-slate-100 border-slate-200 text-slate-400"
                        : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10 hover:text-white"
                    }`}
                    title={lang === "ar" ? "تبديل الخلفية" : lang === "en" ? "Toggle background" : "Changer le fond"}
                  >
                    <div
                      className={`w-3 h-3 rounded-full ${videoWhiteBg ? "bg-slate-300" : "bg-white"}`}
                    ></div>
                  </button>

                  {/* Universal Media Upload Button for Touch/Tablet Devices */}
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className={`w-8 h-8 rounded-lg border flex items-center justify-center transition-all active:scale-95 ${
                      videoWhiteBg
                        ? "bg-indigo-50 border-indigo-200 text-indigo-600 hover:bg-indigo-100"
                        : "bg-indigo-505/10 border-indigo-500/30 text-indigo-400 hover:bg-indigo-505/20"
                    }`}
                    title={
                      lang === "ar"
                        ? "تحميل / تغيير ملف الميديا"
                        : lang === "en"
                          ? "Load / change media file"
                          : "Charger / Changer de média"
                    }
                  >
                    <Upload size={14} />
                  </button>
                </div>
                <button
                  onClick={() => setShowEntertainment(false)}
                  className={`w-10 h-10 rounded-xl transition-all active:scale-90 flex items-center justify-center border ${
                    videoWhiteBg
                      ? "bg-slate-100 border-slate-200 text-slate-400 hover:bg-rose-500 hover:text-white hover:border-rose-500"
                      : "bg-white/5 border-white/10 text-white/40 hover:bg-rose-500 hover:text-white"
                  }`}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 flex flex-col gap-4 w-full min-h-0 relative group">
                <div
                  className={`flex-1 w-full rounded-[2.5rem] overflow-hidden border ${videoWhiteBg ? "border-slate-200" : "border-white/10"} shadow-2xl ${videoWhiteBg ? "bg-white" : "bg-black"} relative`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFileVideo(e as any);
                  }}
                >
                  {/* Top Hover Controls - Moved inside the relative container as an overlay at the top (Always visible on mobile/tablets, hover zoom on lg desktops) */}
                  <div className="absolute top-6 left-6 right-6 z-10 opacity-100 translate-y-0 pointer-events-auto lg:opacity-0 lg:group-hover:opacity-100 lg:translate-y-[-10px] lg:group-hover:translate-y-0 transition-all duration-300 lg:pointer-events-none lg:group-hover:pointer-events-auto">
                    <input
                      type="file"
                      ref={fileInputRef}
                      hidden
                      accept="video/*,audio/*,.avi,.mkv,.mov,.mp4,.wmv,.3gp,.flv"
                      onChange={handleFileVideo}
                    />
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full ${videoWhiteBg ? "bg-slate-100/95 text-slate-900 border-slate-300" : "bg-white/95 text-slate-900 border-white/20"} backdrop-blur-md py-3 rounded-2xl transition-all active:scale-95 flex items-center justify-center gap-3 shrink-0 shadow-2xl font-black uppercase tracking-[0.1em] text-[10px] hover:bg-white border-t`}
                    >
                      <Upload size={16} className="text-indigo-600" />
                      {lang === "ar"
                        ? "اختيار ملف (فيديو / صوت) من الجهاز"
                        : lang === "en"
                          ? "Choose a local media file (Video / Audio)"
                          : "Choisir un média (Vidéo / Audio) local"}
                    </button>
                  </div>

                  {isLocalVideo ? (
                    isAudio ? (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none bg-slate-900 text-white rounded-[2.5rem]">
                        <div className="w-20 h-20 rounded-full bg-indigo-500/15 border border-indigo-500/20 flex items-center justify-center mb-4 relative">
                          <Volume2
                            size={36}
                            className="text-indigo-400 animate-pulse"
                          />
                          <div className="absolute inset-0 rounded-full border border-indigo-500/30 animate-ping opacity-30 pointer-events-none"></div>
                        </div>
                        <p
                          className="font-extrabold text-xs text-slate-200 mb-1 max-w-[220px] truncate px-4"
                          title={selectedMediaName}
                        >
                          {selectedMediaName}
                        </p>
                        <p className="font-bold text-[9px] text-slate-500 uppercase tracking-widest mb-4">
                          {lang === "ar" ? "ملف صوتي" : lang === "en" ? "Audio File" : "Fichier Audio"}
                        </p>
                        <audio
                          key={videoUrl}
                          src={videoUrl}
                          controls
                          autoPlay
                          className="w-full max-w-xs mt-2 rounded-xl"
                          onError={() =>
                            setMediaError(
                              lang === "ar"
                                ? "صيغة الصوت غير مدعومة"
                                : lang === "en"
                                  ? "Unsupported audio format"
                                  : "Format audio non supporté"
                            )
                          }
                        />
                      </div>
                    ) : (
                      <div className="relative w-full h-full flex flex-col justify-center items-center">
                        {mediaError ? (
                          <div className="absolute inset-0 z-10 bg-slate-950/95 flex flex-col items-center justify-center p-6 text-center text-white rounded-[2.5rem]">
                            <div className="w-16 h-16 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-500 mb-4 animate-bounce">
                              <AlertCircle size={32} />
                            </div>
                            <h4 className="text-sm font-black uppercase text-amber-400 tracking-wider mb-2">
                              {lang === "ar"
                                ? "تنبيه تشغيل الفيديو (.avi)"
                                : lang === "en"
                                  ? "Video Format Compatibility (.avi)"
                                  : "Compatibilité du format (.avi) spéciale"}
                            </h4>
                            <p className="text-[11px] font-medium text-slate-300 max-w-sm mb-4 leading-relaxed">
                              {lang === "ar"
                                ? "صيغة الفيديو هذه قد لا تدعمها بعض المتصفحات مباشرة بسبب اختلاف الترميز."
                                : lang === "en"
                                  ? "This video format is not natively supported by your browser due to its compression codecs."
                                  : "Ce format de vidéo n'est pas supporté nativement par votre navigateur en raison de ses codecs de compression."}
                            </p>
                            <div className="flex gap-2">
                              <button
                                onClick={() => {
                                  setMediaError(null);
                                  setIsLocalVideo(false);
                                  setVideoUrl("");
                                }}
                                className="px-6 py-2 bg-red-600 hover:bg-red-500 text-white rounded-xl text-[10.5px] font-bold uppercase tracking-wider transition-all"
                              >
                                {lang === "ar"
                                  ? "إلغاء وتغيير الملف"
                                  : lang === "en"
                                    ? "Back / Change"
                                    : "Retour / Changer"}
                              </button>
                            </div>
                          </div>
                        ) : null}
                        <video
                          key={videoUrl}
                          src={videoUrl}
                          controls
                          autoPlay
                          onError={() => {
                            console.warn(
                              "HTML5 Video Error: Échec du chargement ou codec non supporté",
                            );
                            setMediaError("Codec non supporté");
                          }}
                          className="w-full h-full object-cover rounded-[2.5rem]"
                        />
                      </div>
                    )
                  ) : (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className={`w-full h-full flex flex-col items-center justify-center cursor-pointer p-6 transition-all duration-300 ${
                        videoWhiteBg
                          ? "text-slate-400 border-slate-200 bg-slate-50 hover:bg-slate-100/90 hover:border-indigo-300"
                          : "text-white/20 border-white/5 bg-white/[0.01] hover:bg-white/[0.04] hover:border-indigo-500/35"
                      } border-4 border-dashed rounded-[2.5rem]`}
                    >
                      <div
                        className={`w-20 h-20 rounded-full ${videoWhiteBg ? "bg-slate-100 text-indigo-600" : "bg-white/5 text-indigo-400"} flex items-center justify-center mb-4 transition-transform duration-300 hover:scale-105`}
                      >
                        <MonitorPlay size={40} />
                      </div>

                      <p
                        className={`text-xs font-black uppercase tracking-widest text-center max-w-[220px] leading-relaxed mb-4 ${
                          videoWhiteBg ? "text-slate-500" : "text-slate-300"
                        }`}
                      >
                        {lang === "ar"
                          ? "اضغط هنا لاختيار ملف (فيديو/صوت) أو اسحبه هنا"
                          : lang === "en"
                            ? "Click here to choose a media file (Video/Audio) or drag it here"
                            : "Appuyez ici pour choisir un média (Vidéo/Audio) ou glissez-le ici"}
                      </p>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          fileInputRef.current?.click();
                        }}
                        className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white border border-indigo-500 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg flex items-center gap-2"
                      >
                        <Upload size={14} />
                        {lang === "ar"
                          ? "اختيار ملف وسائط"
                          : lang === "en"
                            ? "Choose a file"
                            : "Choisir un fichier"}
                      </button>
                    </div>
                  )}

                  {!isLocalVideo && (
                    <div className="absolute inset-0 bg-indigo-600/10 opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity flex items-center justify-center">
                      <p className="text-[10px] font-black text-white uppercase tracking-widest bg-indigo-600 px-6 py-3 rounded-full backdrop-blur-md shadow-2xl">
                        {lang === "ar"
                          ? "أفلت الملف للبدء"
                          : lang === "en"
                            ? "Drop to play"
                            : "Relâchez pour lire"}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}





          {/* Bouton Modifier (Stylo) - Toujours à droite */}
          {!isFlipped && (
            <div className="absolute top-2 right-2 z-[60] flex items-center gap-1.5 transition-all duration-300">
              <div className="relative flex flex-col gap-1">
                <button
                  type="button"
                  onClick={() => {
                    if (readOnly) return;
                    const newState = !isEditingPatient;
                    if (newState) {
                      const rawFullName = (currentPatient.full_name || currentPatient.name || "").trim();
                      const parts = rawFullName ? rawFullName.split(/\s+/).filter(Boolean) : [];
                      const lName = currentPatient.lastName ?? (parts.length > 0 ? parts[0] : "");
                      const fName = currentPatient.firstName ?? (parts.length > 1 ? parts.slice(1).join(" ") : "");
                      setEditPatientData({
                        ...currentPatient,
                        lastName: lName,
                        firstName: fName,
                        full_name: rawFullName || `${lName} ${fName}`.trim(),
                      });
                      setMedicalAlertsInput(
                        currentPatient.medicalAlerts
                          ? currentPatient.medicalAlerts.join(", ")
                          : ""
                      );
                    }
                    setIsEditingPatient(newState);
                  }}
                  disabled={readOnly}
                  className={`p-1.5 rounded-lg border transition-all active:scale-95 relative cursor-pointer ${
                    readOnly ? "opacity-50 cursor-not-allowed" : ""
                  } ${
                    isEditingPatient
                      ? "bg-blue-600 text-white border-blue-600 ring-2 ring-blue-300 scale-105 shadow-sm"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200"
                  }`}
                  title={lang === "ar" ? "تعديل الملف" : lang === "en" ? "Edit record" : "Modifier le dossier"}
                >
                  <Pencil
                    size={18}
                    className={
                      isEditingPatient
                        ? "text-white stroke-[2.5]"
                        : "text-slate-600 hover:text-slate-900"
                    }
                  />
                </button>
              </div>
            </div>
          )}

          {/* Bouton Retour (Toujours à gauche de la carte patient), Flip Button & Imprimante */}
          <div
            className={`absolute top-2 left-2 flex flex-col items-start gap-1.5 transition-all duration-300 ${
              showPrintOptions ? "z-[130]" : "z-[60]"
            }`}
          >
            <div className="flex items-center gap-1.5">
              {!isFlipped && (
                <button
                  type="button"
                  onClick={onBack}
                  className="p-1.5 rounded-lg border transition-all active:scale-95 relative cursor-pointer bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200"
                  title="Retour"
                  aria-label="Retour"
                >
                  <ArrowLeft
                    size={18}
                    className="text-slate-600 hover:text-slate-900"
                  />
                </button>
              )}

              {/* Flip Button - Hidden when a mode or section is active */}
              {!isAnyToggledSectionActive &&
                !isAnyEditingSidebar &&
                !isPrescriptionMode &&
                !isOrientationMode &&
                !isCertificatMode &&
                !isAbsenceMode &&
                !isRadioMode &&
                !isAnalyseMode &&
                !isAnySectionActive &&
                (hasNurseNote || isFlipped || (role === "nurse" && !readOnly)) && (
                  <button
                    onClick={() => {
                      closeAllSections();
                      setIsFlipped(!isFlipped);
                      playCardFlipSound();
                    }}
                    className={`p-1.5 rounded-lg border transition-all active:scale-95 relative cursor-pointer ${
                      isFlipped
                        ? "bg-slate-100 hover:bg-rose-50 text-slate-700 hover:text-rose-600 border-slate-300 hover:border-rose-300 shadow-xs"
                        : hasNurseNote
                        ? "bg-gradient-to-tr from-amber-400 to-amber-500 text-slate-950 border-amber-200 ring-4 ring-amber-400/40 shadow-lg shadow-amber-500/50"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200"
                    }`}
                    title={
                      isFlipped
                        ? lang === "ar"
                          ? "إغلاق / العودة إلى الملف"
                          : lang === "en"
                            ? "Close / Return to record"
                            : "Fermer / Retourner au dossier"
                        : hasNurseNote
                        ? lang === "ar"
                          ? "ملاحظة هامة مكتوبة في الخلف - اضغط للقراءة"
                          : lang === "en"
                            ? "Important note on the back - Click to read"
                            : "Note importante rédigée au dos - Cliquez pour lire"
                        : appTranslation.flipCard
                    }
                    aria-label={
                      isFlipped
                        ? lang === "ar"
                          ? "إغلاق / خروج"
                          : lang === "en"
                            ? "Close / Exit"
                            : "Fermer / Quitter"
                        : lang === "ar"
                          ? "قلب البطاقة"
                          : lang === "en"
                            ? "Flip card"
                            : "Retourner la carte"
                    }
                  >
                    {isFlipped ? (
                      <X
                        size={18}
                        className="text-slate-700 hover:text-rose-600 stroke-[2.5] transition-transform active:scale-90"
                      />
                    ) : (
                      <RotateCw
                        size={18}
                        className={`transition-transform duration-500 ${
                          hasNurseNote
                            ? "animate-spin text-slate-950 stroke-[2.5]"
                            : ""
                        }`}
                        style={
                          hasNurseNote
                            ? { animationDuration: "3s" }
                            : undefined
                        }
                      />
                    )}

                    {/* Pulsing notification badge when a note is present */}
                    {hasNurseNote && !isFlipped && (
                      <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-rose-500 border-2 border-white shadow-sm"></span>
                      </span>
                    )}
                  </button>
              )}
            </div>

            {!isFlipped && (
              <>
                <div className="w-8 border-t border-slate-100/90" aria-hidden="true" />

                <div ref={printDropdownRef} className="relative shrink-0">
                  <button
                    type="button"
                    id="dossier-btn-impression"
                    aria-haspopup="menu"
                    aria-expanded={showPrintOptions}
                    onClick={() => {
                      setShowPrintOptions((prev) => {
                        if (prev) setHoveredPrintSubmenu(null);
                        return !prev;
                      });
                    }}
                    className={`p-1.5 rounded-lg border transition-all active:scale-95 relative cursor-pointer ${
                      showPrintOptions
                        ? "bg-sky-600 text-white border-sky-500 ring-2 ring-sky-300/70 shadow-sm"
                        : "bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 border-slate-200"
                    }`}
                    title="Documents et impression"
                    aria-label="Documents et impression"
                  >
                    <Printer size={18} aria-hidden="true" />
                  </button>

                  <AnimatePresence>
                    {showPrintOptions && (
                      <>
                        <div
                          className="fixed inset-0 z-[120] cursor-default"
                          onClick={() => {
                            setShowPrintOptions(false);
                            setHoveredPrintSubmenu(null);
                          }}
                        />
                        <motion.div
                          key="dossier-impression-dropdown-menu"
                          role="menu"
                          aria-label="Documents et impression"
                          initial={{ opacity: 0, y: -6, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: -6, scale: 0.95 }}
                          transition={{ duration: 0.15, ease: "easeOut" }}
                          dir="ltr"
                          className="absolute left-0 top-full mt-2 text-left w-64 max-w-[calc(100vw-24px)] bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-2 z-[130] flex flex-col gap-1 ring-1 ring-black/40"
                        >
                          <div className="px-3 py-1.5 border-b border-white/10 flex items-center justify-between mb-1">
                            <span className="text-[11px] font-black uppercase tracking-wider text-blue-300">
                              Documents &amp; Impression
                            </span>
                            <Printer size={12} className="text-blue-300 opacity-60" aria-hidden="true" />
                          </div>

                          <button
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setHoveredPrintSubmenu(null)}
                            onClick={() => {
                              setShowPrintOptions(false);
                              setHoveredPrintSubmenu(null);
                              window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "ordonnance" } }));
                            }}
                            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-white hover:bg-emerald-500/20 hover:border-emerald-500/40 border border-transparent transition-all group cursor-pointer text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 group-hover:scale-110 transition-transform shrink-0">
                              <Pill size={16} />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-emerald-300 transition-colors">
                              Ordonnance
                            </span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setHoveredPrintSubmenu(null)}
                            onClick={() => {
                              setShowPrintOptions(false);
                              setHoveredPrintSubmenu(null);
                              window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "radio" } }));
                            }}
                            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-white hover:bg-rose-500/20 hover:border-rose-500/40 border border-transparent transition-all group cursor-pointer text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-rose-500/20 border border-rose-400/30 flex items-center justify-center text-rose-400 group-hover:scale-110 transition-transform shrink-0">
                              <Sparkles size={16} />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-rose-300 transition-colors">
                              Demande de radio
                            </span>
                          </button>

                          {/* Lettre d'Orientation avec sous-menu */}
                          <div
                            className="relative"
                            onMouseEnter={() => setHoveredPrintSubmenu("orientation")}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              aria-expanded={hoveredPrintSubmenu === "orientation"}
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredPrintSubmenu((prev) => (prev === "orientation" ? null : "orientation"));
                              }}
                              className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-white transition-all group cursor-pointer text-left ${
                                hoveredPrintSubmenu === "orientation"
                                  ? "bg-sky-500/25 border border-sky-400/50 shadow-inner"
                                  : "hover:bg-sky-500/20 hover:border-sky-500/40 border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 group-hover:scale-110 transition-transform shrink-0">
                                  <Send size={16} />
                                </div>
                                <span className="text-xs font-bold text-white group-hover:text-sky-300 transition-colors truncate">
                                  Lettre d&apos;Orientation
                                </span>
                              </div>
                              <ChevronRight
                                size={14}
                                className={`transition-all duration-200 shrink-0 ${
                                  hoveredPrintSubmenu === "orientation"
                                    ? "text-sky-300 translate-x-1"
                                    : "text-white/40 group-hover:text-sky-300"
                                }`}
                              />
                            </button>

                            <AnimatePresence>
                              {hoveredPrintSubmenu === "orientation" && (
                                <motion.div
                                  initial={{ opacity: 0, x: -8, scale: 0.95 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: -8, scale: 0.95 }}
                                  transition={{ duration: 0.15, ease: "easeOut" }}
                                  className="md:absolute md:left-full md:ml-1.5 md:top-0 mt-1 md:mt-0 w-full md:w-72 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-2 z-[140] flex flex-col gap-1 ring-1 ring-black/40 md:before:content-[''] md:before:absolute md:before:-left-4 md:before:top-0 md:before:bottom-0 md:before:w-4 max-h-72 overflow-y-auto"
                                >
                                  <div className="px-2.5 py-1 border-b border-white/10 flex items-center justify-between mb-0.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-sky-300 flex items-center gap-1.5">
                                      <Send size={11} className="text-sky-400" />
                                      Modèles d&apos;Orientation
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowPrintOptions(false);
                                      setHoveredPrintSubmenu(null);
                                      window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "orientation" } }));
                                    }}
                                    className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-xl text-white hover:bg-sky-500/20 hover:border-sky-500/40 border border-transparent transition-all group/sub cursor-pointer text-left"
                                  >
                                    <div className="w-5 h-5 rounded-md bg-sky-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 shrink-0">
                                      <Plus size={12} className="stroke-[2.5]" />
                                    </div>
                                    <span className="text-xs font-bold text-white group-hover/sub:text-sky-300 transition-colors">
                                      Modèle Vierge
                                    </span>
                                  </button>
                                  {referralPresets.map((preset, presetIdx) => (
                                    <button
                                      key={`${preset.id || "ref"}-${presetIdx}`}
                                      type="button"
                                      onClick={() => {
                                        setShowPrintOptions(false);
                                        setHoveredPrintSubmenu(null);
                                        window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "orientation", preset } }));
                                      }}
                                      className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-xl text-white hover:bg-sky-500/20 hover:border-sky-500/40 border border-transparent transition-all group/sub cursor-pointer text-left"
                                    >
                                      <div className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" />
                                      <span className="text-xs font-bold text-white group-hover/sub:text-sky-300 transition-colors truncate">
                                        {preset.title}
                                      </span>
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          {/* Rapport / Certificat avec sous-menu */}
                          <div
                            className="relative"
                            onMouseEnter={() => setHoveredPrintSubmenu("certificat")}
                          >
                            <button
                              type="button"
                              role="menuitem"
                              aria-expanded={hoveredPrintSubmenu === "certificat"}
                              onClick={(e) => {
                                e.stopPropagation();
                                setHoveredPrintSubmenu((prev) => (prev === "certificat" ? null : "certificat"));
                              }}
                              className={`flex items-center justify-between w-full px-3 py-2 rounded-xl text-white transition-all group cursor-pointer text-left ${
                                hoveredPrintSubmenu === "certificat"
                                  ? "bg-violet-500/25 border border-violet-400/50 shadow-inner"
                                  : "hover:bg-violet-500/20 hover:border-violet-500/40 border border-transparent"
                              }`}
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-8 h-8 rounded-lg bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-400 group-hover:scale-110 transition-transform shrink-0">
                                  <FileText size={16} />
                                </div>
                                <span className="text-xs font-bold text-white group-hover:text-violet-300 transition-colors truncate">
                                  Rapport / Certificat
                                </span>
                              </div>
                              <ChevronRight
                                size={14}
                                className={`transition-all duration-200 shrink-0 ${
                                  hoveredPrintSubmenu === "certificat"
                                    ? "text-violet-300 translate-x-1"
                                    : "text-white/40 group-hover:text-violet-300"
                                }`}
                              />
                            </button>

                            <AnimatePresence>
                              {hoveredPrintSubmenu === "certificat" && (
                                <motion.div
                                  initial={{ opacity: 0, x: -8, scale: 0.95 }}
                                  animate={{ opacity: 1, x: 0, scale: 1 }}
                                  exit={{ opacity: 0, x: -8, scale: 0.95 }}
                                  transition={{ duration: 0.15, ease: "easeOut" }}
                                  className="md:absolute md:left-full md:ml-1.5 md:top-0 mt-1 md:mt-0 w-full md:w-72 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-2 z-[140] flex flex-col gap-1 ring-1 ring-black/40 md:before:content-[''] md:before:absolute md:before:-left-4 md:before:top-0 md:before:bottom-0 md:before:w-4 max-h-72 overflow-y-auto"
                                >
                                  <div className="px-2.5 py-1 border-b border-white/10 flex items-center justify-between mb-0.5">
                                    <span className="text-[10px] font-black uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                                      <FileText size={11} className="text-violet-400" />
                                      Modèles de Certificats
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setShowPrintOptions(false);
                                      setHoveredPrintSubmenu(null);
                                      window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "certificat" } }));
                                    }}
                                    className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-xl text-white hover:bg-violet-500/20 hover:border-violet-500/40 border border-transparent transition-all group/sub cursor-pointer text-left"
                                  >
                                    <div className="w-5 h-5 rounded-md bg-violet-500/20 border border-violet-400/30 flex items-center justify-center text-violet-400 shrink-0">
                                      <Plus size={12} className="stroke-[2.5]" />
                                    </div>
                                    <span className="text-xs font-bold text-white group-hover/sub:text-violet-300 transition-colors">
                                      Modèle Vierge
                                    </span>
                                  </button>
                                  {reportPresets.map((preset, presetIdx) => (
                                    <button
                                      key={`${preset.id || "rep"}-${presetIdx}`}
                                      type="button"
                                      onClick={() => {
                                        setShowPrintOptions(false);
                                        setHoveredPrintSubmenu(null);
                                        window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "certificat", preset } }));
                                      }}
                                      className="flex items-center gap-2.5 w-full px-2.5 py-1.5 rounded-xl text-white hover:bg-violet-500/20 hover:border-violet-500/40 border border-transparent transition-all group/sub cursor-pointer text-left"
                                    >
                                      <div className="w-1.5 h-1.5 rounded-full bg-violet-400 shrink-0" />
                                      <span className="text-xs font-bold text-white group-hover/sub:text-violet-300 transition-colors truncate">
                                        {preset.title}
                                      </span>
                                    </button>
                                  ))}
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>

                          <div className="my-1 border-t border-white/10" />

                          <button
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setHoveredPrintSubmenu(null)}
                            onClick={() => {
                              setShowPrintOptions(false);
                              setHoveredPrintSubmenu(null);
                              window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "absence", absenceType: "arret", absenceTitle: "Arrêt de Travail" } }));
                            }}
                            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-white hover:bg-amber-500/20 hover:border-amber-500/40 border border-transparent transition-all group cursor-pointer text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-400/30 flex items-center justify-center text-amber-400 group-hover:scale-110 transition-transform shrink-0">
                              <Clock size={16} />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-amber-300 transition-colors">
                              Arrêt de Travail
                            </span>
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setHoveredPrintSubmenu(null)}
                            onClick={() => {
                              setShowPrintOptions(false);
                              setHoveredPrintSubmenu(null);
                              window.dispatchEvent(new CustomEvent("dossier-trigger-print", { detail: { action: "absence", absenceType: "justification", absenceTitle: "Justification d'absence" } }));
                            }}
                            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-white hover:bg-teal-500/20 hover:border-teal-500/40 border border-transparent transition-all group cursor-pointer text-left"
                          >
                            <div className="w-8 h-8 rounded-lg bg-teal-500/20 border border-teal-400/30 flex items-center justify-center text-teal-400 group-hover:scale-110 transition-transform shrink-0">
                              <ClipboardList size={16} />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-teal-300 transition-colors">
                              Justification d&apos;absence
                            </span>
                          </button>

                          <div className="my-1 border-t border-white/10" />

                          <button
                            type="button"
                            role="menuitem"
                            onMouseEnter={() => setHoveredPrintSubmenu(null)}
                            onClick={() => {
                              setShowPrintOptions(false);
                              setHoveredPrintSubmenu(null);
                              setShowDocumentSettingsModal(true);
                            }}
                            className="flex items-center gap-3 w-full px-3 py-2 rounded-xl text-white hover:bg-blue-500/20 hover:border-blue-500/40 border border-transparent transition-all group cursor-pointer text-left"
                            title="Configurer l'en-tête, le pied de page et le praticien"
                          >
                            <div className="w-8 h-8 rounded-lg bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 group-hover:scale-110 transition-transform shrink-0">
                              <Settings size={16} />
                            </div>
                            <span className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">
                              Paramètres
                            </span>
                          </button>
                        </motion.div>
                      </>
                    )}
                  </AnimatePresence>
                </div>
              </>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar pr-1 -mr-1 transition-all duration-300">
            <AnimatePresence mode="wait">
              {isFlipped ? (
                <motion.div
                  key="back"
                  initial={{ opacity: 0, rotateY: -180 }}
                  animate={{ opacity: 0.95, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: 180 }}
                  transition={{
                    duration: 0.6,
                    type: "spring",
                    stiffness: 100,
                    damping: 20,
                  }}
                  className="min-h-full flex flex-col pt-3 items-center justify-start text-center p-4 space-y-4"
                >
                  {/* Header */}
                  <div className="flex items-center gap-3 w-full justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 bg-amber-400/20 border border-amber-300/40 rounded-xl flex items-center justify-center text-amber-700 shadow-xs shrink-0">
                        <MessageSquare size={18} />
                      </div>
                      <div className={isRtl ? "text-right" : "text-left"}>
                        <h3 className="text-xs font-black uppercase tracking-wider text-slate-900">
                          {lang === "ar"
                            ? "ملاحظات وتبليغات"
                            : lang === "en"
                              ? "Notes & Handover"
                              : "Note & Transmissions"}
                        </h3>
                        <p className="text-[10px] font-semibold text-slate-500">
                          {role === "nurse"
                            ? lang === "ar"
                              ? "للطبيب المعالج"
                              : lang === "en"
                                ? "For the attending doctor"
                                : "Pour le médecin traitant"
                            : lang === "ar"
                              ? "كتبتها الممرضة"
                              : lang === "en"
                                ? "Written by the nurse"
                                : "Rédigée par l'infirmière"}
                        </p>
                      </div>
                    </div>

                    {role === "nurse" && hasNurseNote && !isEditingNurseNote && (
                      <button
                        type="button"
                        onClick={() => {
                          setNurseNoteInput(dossierNurseNote);
                          setIsEditingNurseNote(true);
                        }}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Pencil size={11} />
                        <span>{lang === "ar" ? "تعديل" : lang === "en" ? "Edit" : "Modifier"}</span>
                      </button>
                    )}
                  </div>

                  {/* Main Transmission Note Area */}
                  {role !== "nurse" ? (
                    // DOCTOR VIEW: CAN ONLY READ AND DELETE (OR LEAVE IT)
                    <div className={`w-full flex-1 flex flex-col ${isRtl ? "text-right" : "text-left"} space-y-4`}>
                      {hasNurseNote ? (
                        <div className="space-y-4 w-full">
                          {/* Display Note Card */}
                          <div className="p-4 bg-amber-50/80 border-2 border-amber-200 rounded-2xl shadow-xs relative group">
                            <div className="flex items-center gap-1.5 mb-2 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                              <Sparkles size={12} className="text-amber-500" />
                              <span>
                                {lang === "ar"
                                  ? "ملاحظة الممرضة"
                                  : lang === "en"
                                    ? "Nurse's Note"
                                    : "Remarque de l'infirmière"}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-amber-950 whitespace-pre-wrap leading-relaxed">
                              {dossierNurseNote}
                            </p>
                          </div>

                          {/* Doctor action: ONLY Delete (or leave it) */}
                          <div className="pt-2">
                            <button
                              type="button"
                              disabled={isSavingNurseNote}
                              onClick={() => handleSaveNurseNote("")}
                              className="w-full bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 font-bold py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs active:scale-95 disabled:opacity-50"
                              title={
                                lang === "ar"
                                  ? "حذف الملاحظة"
                                  : lang === "en"
                                    ? "Delete note"
                                    : "Supprimer la note"
                              }
                            >
                              <Trash2 size={14} />
                              <span>
                                {isSavingNurseNote
                                  ? lang === "ar"
                                    ? "جاري الحذف..."
                                    : lang === "en"
                                      ? "Deleting..."
                                      : "Suppression..."
                                  : lang === "ar"
                                    ? "حذف الملاحظة"
                                    : lang === "en"
                                      ? "Delete note"
                                      : "Supprimer la note"}
                              </span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="py-12 text-center space-y-2.5">
                          <div className="w-12 h-12 bg-slate-100 rounded-2xl mx-auto flex items-center justify-center text-slate-400 border border-slate-200 shadow-xs">
                            <MessageSquare size={22} />
                          </div>
                          <p className="text-xs font-bold text-slate-700">
                            {lang === "ar"
                              ? "لا توجد ملاحظة من الممرضة"
                              : lang === "en"
                                ? "No nurse note"
                                : "Aucune note de l'infirmière"}
                          </p>
                          <p className="text-[10px] font-medium text-slate-400 max-w-[220px] mx-auto leading-relaxed">
                            {lang === "ar"
                              ? "ستظهر هنا الملاحظات التي تكتبها الممرضة للطبيب."
                              : lang === "en"
                                ? "Notes written by the nurse for the doctor will appear here."
                                : "Les remarques écrites par l'infirmière pour le médecin s'afficheront ici."}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    // NURSE VIEW: CAN WRITE, EDIT, SAVE AND DELETE
                    <div className={`w-full flex-1 flex flex-col ${isRtl ? "text-right" : "text-left"} space-y-3`}>
                      {isEditingNurseNote || !hasNurseNote ? (
                        <div className="space-y-3 w-full">
                          <div className="relative">
                            <textarea
                              rows={6}
                              value={nurseNoteInput}
                              onChange={(e) => setNurseNoteInput(e.target.value)}
                              onKeyDown={(e) => e.stopPropagation()}
                              placeholder={
                                lang === "ar"
                                  ? "اكتب معلومة أو ملاحظة حول المريض للطبيب..."
                                  : lang === "en"
                                    ? "Write an update or remark about the patient for the doctor..."
                                    : "Écrivez une information ou remarque concernant le patient pour le médecin..."
                              }
                              className="w-full bg-slate-50 border-2 border-slate-200 focus:border-amber-400 focus:bg-white rounded-2xl p-3.5 text-slate-800 font-semibold text-xs placeholder:text-slate-400 outline-none transition-all resize-none shadow-inner custom-scrollbar"
                              autoFocus={isEditingNurseNote}
                            />
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isSavingNurseNote}
                              onClick={() => handleSaveNurseNote(nurseNoteInput)}
                              className="flex-1 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black py-2.5 px-4 rounded-xl text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                            >
                              <Check size={14} className="stroke-[3]" />
                              <span>
                                {isSavingNurseNote
                                  ? lang === "ar"
                                    ? "جاري الحفظ..."
                                    : lang === "en"
                                      ? "Saving..."
                                      : "Enregistrement..."
                                  : lang === "ar"
                                    ? "حفظ"
                                    : lang === "en"
                                      ? "Save"
                                      : "Enregistrer"}
                              </span>
                            </button>

                            {hasNurseNote && (
                              <button
                                type="button"
                                onClick={() => handleSaveNurseNote("")}
                                className="px-3 py-2.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                                title={
                                  lang === "ar"
                                    ? "مسح الملاحظة"
                                    : lang === "en"
                                      ? "Clear note"
                                      : "Effacer la note"
                                }
                              >
                                <Trash2 size={14} />
                              </button>
                            )}

                            {isEditingNurseNote && hasNurseNote && (
                              <button
                                type="button"
                                onClick={() => {
                                  setNurseNoteInput(dossierNurseNote);
                                  setIsEditingNurseNote(false);
                                }}
                                className="px-3 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200 rounded-xl text-xs font-bold transition-all cursor-pointer"
                              >
                                {lang === "ar" ? "إلغاء" : lang === "en" ? "Cancel" : "Annuler"}
                              </button>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 w-full">
                          {/* Display Note Card */}
                          <div className="p-4 bg-amber-50/80 border-2 border-amber-200 rounded-2xl shadow-xs relative group">
                            <div className="flex items-center gap-1.5 mb-2 text-amber-800 text-[10px] font-black uppercase tracking-wider">
                              <Sparkles size={12} className="text-amber-500" />
                              <span>
                                {lang === "ar"
                                  ? "ملاحظة للطبيب"
                                  : lang === "en"
                                    ? "Note for the doctor"
                                    : "Note pour le médecin"}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-amber-950 whitespace-pre-wrap leading-relaxed">
                              {dossierNurseNote}
                            </p>
                          </div>

                          {/* Quick Action buttons for Nurse */}
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => {
                                setNurseNoteInput(dossierNurseNote);
                                setIsEditingNurseNote(true);
                              }}
                              className="flex-1 bg-white/10 hover:bg-white/20 text-white font-bold py-2 px-3 rounded-xl text-xs transition-all flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Pencil size={13} />
                              <span>
                                {lang === "ar"
                                  ? "تعديل الملاحظة"
                                  : lang === "en"
                                    ? "Edit note"
                                    : "Modifier la note"}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSaveNurseNote("")}
                              className="px-3 py-2 bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold rounded-xl text-xs transition-all flex items-center gap-1 cursor-pointer"
                              title={
                                lang === "ar"
                                  ? "تحديد كمقروءة ومسح"
                                  : lang === "en"
                                    ? "Mark as read and clear"
                                    : "Marquer comme lue et effacer"
                              }
                            >
                              <Trash2 size={13} />
                              <span>{lang === "ar" ? "مسح" : lang === "en" ? "Clear" : "Effacer"}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </motion.div>
              ) : isAnyDocMode ? (
                <DossierDocumentForm
                  key="dossier-doc-form"
                  docState={docState}
                  lang={lang}
                  isPrescriptionMode={isPrescriptionMode}
                  isOrientationMode={isOrientationMode}
                  isCertificatMode={isCertificatMode}
                  isAbsenceMode={isAbsenceMode}
                  isRadioMode={isRadioMode}
                  isAnalyseMode={isAnalyseMode}
                  onClose={() => {
                    setIsPrescriptionMode(false);
                    setIsRadioMode(false);
                    setIsAnalyseMode(false);
                    setIsOrientationMode(false);
                    setIsCertificatMode(false);
                    setIsAbsenceMode(false);
                  }}
                  setSuccessToast={setSuccessToast}
                  onSaveDocToTable={handleSaveDocToTable}
                />
              ) : (
                <motion.div
                  key="main-info"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="min-h-full flex flex-col pt-2"
                >
                  {!(
                    showEntertainment ||
                    showAiPanel ||
                    showNotes
                  ) ? (
                    <PatientBioCard
                      localPatient={localPatient}
                      customization={customization}
                      currentPatient={currentPatient}
                      lang={lang}
                      role={role}
                      genderPalette={genderPalette}
                      showMedicalBanner={showMedicalBanner}
                      diseaseList={diseaseList}
                      appointmentCountdown={appointmentCountdown}
                      firstVisit={firstVisit}
                      lastVisit={lastVisit}
                      getDaysAgo={getDaysAgo}
                      onOpenMedicalBanner={(diseaseName?: string) => {
                        if (showMedicalBanner && diseaseName && expandedProtocols[0] === diseaseName) {
                          setShowMedicalBanner(false);
                          setShowMedicationBanner(false);
                          setShowConduiteTable(false);
                          return;
                        }
                        closeAllSections();
                        if (diseaseName) {
                          setExpandedProtocols([diseaseName, ...(currentPatient.medicalAlerts || [])]);
                        } else if (currentPatient.medicalAlerts && currentPatient.medicalAlerts.length > 0) {
                          setExpandedProtocols(currentPatient.medicalAlerts);
                        }
                        setShowConduiteTable(true);
                        setSidebarMedicalAlerts(currentPatient.medicalAlerts?.join(", ") || "");
                        setSidebarMedication(currentPatient.currentMedication || "");
                        setShowMedicalBanner(true);
                        setShowMedicationBanner(true);
                      }}
                      onOpenDiseasesTable={() => {
                        closeAllSections();
                        setShowDiseasesTable(true);
                        setShowConduiteTable(false);
                      }}
                    />
                  ) : (
                    <div className="space-y-6 w-full flex-1 overflow-y-auto custom-scrollbar px-2 pb-6">


                      <DossierNotesSidebar
                        showNotes={showNotes}
                        lang={lang}
                        notesContent={notesContent}
                        setNotesContent={setNotesContent}
                        storage={storage}
                        currentPatient={currentPatient}
                        setLocalPatient={setLocalPatient}
                        onUpdatePatient={onUpdatePatient}
                      />
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          </div>

          {/* Boutons Prendre RDV et Salle d'attente en mobile uniquement (déplacés dans l'en-tête de l'odontogramme sur desktop) */}
          {!isFlipped && (
            <div className="md:hidden w-full flex flex-col gap-2">
              {renderAppointmentControl("mobile-card")}
              {renderWaitingRoomControl("mobile-card")}
            </div>
          )}

          {/* Bouton Odontogramme en mobile uniquement */}
          {!isFlipped && (
            <button
              type="button"
              onClick={() => {
                resetSpecialtyPanelsForButton();
                setActiveDossierTab("odontogram");
                setIsMobileOdontogramOpen(true);
              }}
              className="md:hidden w-full h-[44px] px-4 rounded-2xl flex items-center justify-center gap-2 border-2 bg-white hover:bg-slate-50 border-slate-300/90 hover:border-blue-500 text-slate-700 hover:text-blue-700 shadow-xs transition-all active:scale-[0.98] cursor-pointer text-xs font-black uppercase tracking-wider"
              title="Ouvrir l'odontogramme"
            >
              <LayoutGrid size={16} className="text-blue-600 shrink-0" />
              <span>Odontogramme</span>
              {soinsDentaireEtExoTreatments.length > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black leading-none tabular-nums">
                  {String(soinsDentaireEtExoTreatments.length).padStart(2, "0")}
                </span>
              )}
            </button>
          )}

          {/* ======================================================== */}
          {/* ACTIONS DU DOSSIER PATIENT (Crédit & Ordonnance en cercles) */}
          {/* ======================================================== */}
          {!isFlipped && ((_canSeeDebts && patientCreditSummary.totalCredit > 0) || patientPrescriptions.length > 0) && (
            <div className="w-full shrink-0 select-none pt-1 flex flex-col gap-2">
              <div dir="ltr" className="w-full flex flex-wrap items-center justify-center gap-3">
                {/* Bouton Crédit (cercle) */}
                {_canSeeDebts && patientCreditSummary.totalCredit > 0 && (
                  <button
                    type="button"
                    id="card-btn-credit"
                    onClick={() => {
                      resetSpecialtyPanelsForButton();
                      setActiveDossierTab((prev) =>
                        prev === "credit" ? "odontogram" : "credit"
                      );
                    }}
                    className={`w-24 h-24 md:w-[108px] md:h-[108px] rounded-full shrink-0 flex flex-col items-center justify-center gap-1.5 p-2 border-2 transition-all duration-150 active:scale-95 cursor-pointer group text-center relative ${
                      activeDossierTab === "credit"
                        ? "border-rose-600 bg-rose-200/95 text-rose-950 ring-4 ring-rose-500/25 shadow-md"
                        : "border-rose-300 bg-rose-100/90 hover:bg-rose-200/80 hover:border-rose-400 text-rose-950 shadow-sm"
                    }`}
                    title={
                      lang === "ar"
                        ? "عرض رصيد الدين والإجراءات غير المسددة للمريض"
                        : lang === "en"
                          ? "View patient balance & unpaid treatments"
                          : "Consulter le crédit et les actes non soldés du patient"
                    }
                  >
                    <span className="text-[9.5px] md:text-[10px] font-black uppercase tracking-tight leading-none text-center max-w-full">
                      {lang === "ar" ? "الدين" : lang === "en" ? "Balance" : "Crédit"}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full font-black text-[10px] leading-tight text-center max-w-full truncate bg-rose-600 text-white shadow-2xs tabular-nums">
                      {patientCreditSummary.totalCredit.toLocaleString("fr-FR")} {currency}
                    </span>
                    {activeDossierTab === "credit" && (
                      <span className="absolute top-0 right-0 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md border-2 border-white">
                        <X size={12} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                )}

                {/* Bouton Ordonnance en forme de feuille d'ordonnance (masqué si aucune ordonnance) */}
                {patientPrescriptions.length > 0 && (
                <button
                  type="button"
                  id="card-btn-ordonnance"
                  onClick={() => {
                    resetSpecialtyPanelsForButton();
                    setActiveDossierTab((prev) =>
                      prev === "prescriptions" ? "odontogram" : "prescriptions"
                    );
                  }}
                  className={`relative w-[88px] h-[106px] md:w-[96px] md:h-[114px] shrink-0 flex flex-col items-center justify-center gap-1.5 pt-4 pb-3 px-2 text-center font-bold text-xs transition-all duration-150 active:scale-95 cursor-pointer group ${
                    activeDossierTab === "prescriptions"
                      ? "text-indigo-950 drop-shadow-md"
                      : "text-indigo-950 drop-shadow-sm hover:drop-shadow-md"
                  }`}
                  title={
                    activeDossierTab === "prescriptions"
                      ? "Fermer les ordonnances"
                      : "Gérer les ordonnances du patient"
                  }
                >
                  <svg
                    viewBox="0 0 96 114"
                    aria-hidden="true"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <path
                      d="M 12 2 H 72 L 94 24 V 102 A 10 10 0 0 1 84 112 H 12 A 10 10 0 0 1 2 102 V 12 A 10 10 0 0 1 12 2 Z"
                      className={`transition-colors duration-150 ${
                        activeDossierTab === "prescriptions"
                          ? "fill-indigo-200 stroke-indigo-600"
                          : "fill-indigo-50/95 group-hover:fill-indigo-100 stroke-indigo-300 group-hover:stroke-indigo-400"
                      }`}
                      strokeWidth={activeDossierTab === "prescriptions" ? 2.5 : 2}
                      strokeLinejoin="round"
                    />
                    <path
                      d="M 72 2 V 16 A 8 8 0 0 0 80 24 H 94 Z"
                      className={`transition-colors duration-150 ${
                        activeDossierTab === "prescriptions"
                          ? "fill-indigo-300 stroke-indigo-600"
                          : "fill-indigo-200/80 group-hover:fill-indigo-200 stroke-indigo-300 group-hover:stroke-indigo-400"
                      }`}
                      strokeWidth={activeDossierTab === "prescriptions" ? 2.2 : 1.8}
                      strokeLinejoin="round"
                    />
                    <text
                      x="12"
                      y="22"
                      className="fill-indigo-600 font-black"
                      fontSize="13"
                      fontFamily="serif"
                    >
                      ℞
                    </text>
                    <line
                      x1="12"
                      y1="29"
                      x2="84"
                      y2="29"
                      className="stroke-indigo-300/80"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                    <line
                      x1="16"
                      y1="91"
                      x2="80"
                      y2="91"
                      className="stroke-indigo-300/65"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                    <line
                      x1="16"
                      y1="99"
                      x2="62"
                      y2="99"
                      className="stroke-indigo-300/50"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                  <span className="relative z-10 text-[9.5px] md:text-[10px] font-black uppercase tracking-tight leading-[1.15] text-center max-w-full">
                    Ordonnance
                  </span>
                  <span className="relative z-10 px-2.5 py-0.5 rounded-full font-black text-[10px] leading-tight text-center shrink-0 tabular-nums bg-indigo-600 text-white shadow-2xs">
                    {String(patientPrescriptions.length).padStart(2, "0")}
                  </span>
                  {activeDossierTab === "prescriptions" && (
                    <span className="absolute -top-1.5 -right-1.5 z-20 w-6 h-6 rounded-full bg-red-600 text-white flex items-center justify-center shadow-md border-2 border-white">
                      <X size={12} strokeWidth={3} />
                    </span>
                  )}
                </button>
                )}
              </div>
            </div>
          )}

          {/* En mode mobile : Soins dentaire et exo et spécialités sous la carte patient, séparés par une ligne horizontale */}
          {!isFlipped &&
            canShowDossierSpecialtyArea && (
              <div
                dir="ltr"
                className="md:hidden w-full shrink-0 select-none pt-3 border-t border-slate-300/80"
              >
                <div className="w-full flex flex-wrap items-end justify-center gap-3">
                  {renderSpecialtyButtons("mobile")}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>

      {/* Main Content */}
      <div 
        dir={isAnyDocMode ? "ltr" : (lang === "ar" ? "rtl" : "ltr")}
        className={`flex-1 w-full max-w-full min-w-0 ${isAnyDocMode ? "space-y-1" : shouldShowSpecialtyButtons ? "space-y-3 md:space-y-3.5" : "space-y-4 md:space-y-6"} relative z-10 overflow-x-clip`}
      >
        {isPrescriptionMode ||
        isRadioMode ||
        isAnalyseMode ||
        isOrientationMode ||
        isCertificatMode ||
        isAbsenceMode ? (
          <PrintableDocumentsModule
            patient={currentPatient}
            lang={lang}
            role={role}
            isPrescriptionMode={isPrescriptionMode}
            isRadioMode={isRadioMode}
            isAnalyseMode={isAnalyseMode}
            isOrientationMode={isOrientationMode}
            isCertificatMode={isCertificatMode}
            isAbsenceMode={isAbsenceMode}
            onClose={() => {
              setIsPrescriptionMode(false);
              setOrdonnanceTargetTooth(null);
              setIsRadioMode(false);
              setIsAnalyseMode(false);
              setIsOrientationMode(false);
              setIsCertificatMode(false);
              setIsAbsenceMode(false);
            }}
            setSuccessToast={setSuccessToast}
            docState={docState}
            targetTooth={ordonnanceTargetTooth}
            onSavePrescriptionToTooth={handleSavePrescriptionToTooth}
            onOpenDocSettings={() => setShowDocumentSettingsModal(true)}
            onSavePatientAge={async (newAge: number) => {
              if (currentPatient.age && Number(currentPatient.age) > 0) return;
              try {
                const updated = await storage.updatePatient({
                  ...currentPatient,
                  age: newAge,
                } as Patient);
                setLocalPatient(updated as Patient);
                onUpdatePatient?.(updated as Patient);
              } catch (err) {
                console.error("Failed to auto-save patient age:", err);
              }
            }}
          />
        ) : (
          <>
            {/* Protocol Edit Modal */}
            <AnimatePresence>
              {editingProtocol && (
                <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 20 }}
                    className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100"
                  >
                    <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                      <div>
                        <h3 className="text-xl font-black text-slate-800">
                          {lang === "ar"
                            ? "تعديل خطة التصرف"
                            : lang === "en"
                              ? "Edit Clinical Protocol"
                              : "Modifier la conduite à tenir"}
                        </h3>
                        <p className="text-xs font-bold text-rose-500 uppercase tracking-widest mt-1">
                          {editingProtocol.name_fr}
                        </p>
                      </div>
                      <button
                        onClick={() => setEditingProtocol(null)}
                        className="p-2 hover:bg-slate-100 rounded-xl text-slate-400"
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <div className="p-6 space-y-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "البروتوكول والتوجيهات"
                            : lang === "en"
                              ? "Protocol & Clinical Guidelines"
                              : "Protocole & Conduite à tenir"}
                        </label>
                        <textarea
                          rows={8}
                          className="w-full p-4 bg-slate-50 border-2 border-slate-100 rounded-2xl text-sm font-bold text-slate-700 focus:border-blue-500 outline-none transition-all resize-none"
                          value={editingProtocol.content_fr}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingProtocol((prev) =>
                              prev
                                ? {
                                    ...prev,
                                    content_fr: val,
                                  }
                                : null,
                            );
                          }}
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() =>
                            handleResetProtocol(editingProtocol.id)
                          }
                          className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all"
                        >
                          {lang === "ar" ? "إعادة ضبط" : lang === "en" ? "Reset" : "Réinitialiser"}
                        </button>
                        <button
                          onClick={handleSaveProtocol}
                          className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest hover:bg-blue-700 shadow-lg shadow-blue-100 transition-all"
                        >
                          {lang === "ar" ? "تأكيد" : lang === "en" ? "Confirm" : "Confirmer"}
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </div>
              )}
            </AnimatePresence>

            {/* Back Button - Removed DOSSIER PATIENT and moved back button to sidebar */}

            {/* Appointments Section removed and moved to sidebar */}

            {/* Edit Patient Section - Moved to central workspace */}

            {/* Nurse Debts Summary (if configured) */}
            {role === "nurse" &&
              !isAddingTreatment &&
              visibility === "treatments_debts" &&
              (totalRemaining > 0 || totalGlobalBudget > 0) && (
                <div className="bg-white p-6 rounded-[2.5rem] shadow-xl shadow-slate-100 border border-slate-100 relative z-10 mb-6">
                  <div className="p-6 bg-rose-50 rounded-3xl border border-rose-100">
                    <h4 className="text-xs font-black uppercase tracking-widest text-rose-600 mb-2 flex items-center gap-2">
                      <AlertTriangle size={16} />{" "}
                      {lang === "ar"
                        ? "المتبقي لإتمام العلاج"
                        : lang === "en"
                          ? "Remaining to complete"
                          : "Reste à compléter"}
                    </h4>
                    <p className="text-3xl font-black text-rose-700">
                      {totalRemainingToComplete} {currency}
                    </p>
                    {totalGlobalBudget > 0 && (
                      <p className="text-[10px] font-bold text-rose-400 mt-2 uppercase tracking-widest">
                        {lang === "ar"
                          ? `من إجمالي: ${totalGlobalBudget} ${currency}`
                          : lang === "en"
                            ? `Out of a total of: ${totalGlobalBudget} ${currency}`
                            : `Sur un total de: ${totalGlobalBudget} ${currency}`}
                      </p>
                    )}
                  </div>
                </div>
              )}

            {/* History Card */}
            {canSeeTreatments && (
              <>
                {/* START_TREATMENT_WORKSPACE */}
                <AnimatePresence>
                  {isAddingTreatment && isNewSessionPage && (
                    <motion.div
                      initial={{ opacity: 0, y: "100%" }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: "100%" }}
                      transition={{
                        type: "spring",
                        damping: 25,
                        stiffness: 200,
                      }}
                      className="fixed inset-0 z-[100] bg-white flex flex-col overflow-hidden"
                    >
                      <div className="w-full h-full flex flex-col md:flex-row gap-0 relative">
                        {/* LEFT PANEL (Dynamic Content) */}
                        <div className="flex-1 bg-slate-50/30 flex flex-col min-h-0 overflow-hidden order-2 md:order-1 h-2/3 md:h-auto border-t-2 md:border-t-0 border-slate-200">
                          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2">
                              {workspaceLeftPanel === "actTypes" && (
                                <Activity
                                  size={16}
                                  className="text-emerald-500"
                                />
                              )}
                              {workspaceLeftPanel === "acts" && (
                                <CheckCircle
                                  size={16}
                                  className="text-blue-500"
                                />
                              )}
                              {workspaceLeftPanel === "motifs" && (
                                <MessageSquare
                                  size={16}
                                  className="text-purple-500"
                                />
                              )}
                              {workspaceLeftPanel === "teeth" && (
                                <LayoutGrid size={16} className="text-[#BA2343]" />
                              )}
                              {workspaceLeftPanel === "prices" && (
                                <Wallet size={16} className="text-amber-500" />
                              )}

                              {workspaceLeftPanel === "actTypes"
                                ? lang === "ar"
                                  ? "نوع العلاج"
                                  : lang === "en"
                                    ? "Procedure Categories"
                                    : "Catégories d'actes"
                                : workspaceLeftPanel === "acts"
                                  ? lang === "ar"
                                    ? "العلاج المنجز"
                                    : lang === "en"
                                      ? "Specific Procedures"
                                      : "Actes spécifiques"
                                  : workspaceLeftPanel === "motifs"
                                    ? lang === "ar"
                                      ? "سبب الزيارة"
                                      : lang === "en"
                                        ? "Visit Reason"
                                        : "Motif de visite"
                                    : workspaceLeftPanel === "teeth"
                                      ? lang === "ar"
                                        ? "أدونتوقرام الأسنان (FDI)"
                                        : lang === "en"
                                          ? "Dental Odontogram (FDI)"
                                          : "Odontogramme dentaire (FDI)"
                                      : lang === "ar"
                                        ? "الأسعار المقترحة"
                                        : lang === "en"
                                          ? "Suggested Prices"
                                          : "Tarifs suggérés"}
                            </h3>
                            <button
                              onClick={() => setWorkspaceLeftPanel("prices")}
                              className={`p-2 text-slate-400 hover:text-rose-500 transition-all ${workspaceLeftPanel === "prices" ? "opacity-0 pointer-events-none" : "opacity-100"}`}
                            >
                              <X size={32} strokeWidth={3} />
                            </button>
                          </div>

                          <div className="flex-1 overflow-auto p-4 md:p-8 flex items-center justify-center bg-slate-50/10">
                            {workspaceLeftPanel === "actTypes" ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl p-8 overflow-y-auto no-scrollbar">
                                {(dentalActs && dentalActs.length > 0
                                  ? dentalActs
                                  : COMMON_DENTAL_ACTS
                                )
                                  .filter((cat) => !hasStripeForCat(cat.id))
                                  .map((cat, catIdx) => (
                                    <button
                                      key={`${cat.id || "cat"}-${catIdx}`}
                                      onClick={() => {
                                        setSelectedActCategory(cat.id);
                                        setNewTreatment((prev) => ({
                                          ...prev,
                                          type: getActName(cat, lang as any),
                                          toothNumber: prev.toothNumber,
                                          acte_realise: prev.acte_realise,
                                        }));
                                        setWorkspaceLeftPanel("acts");
                                      }}
                                      className={`group p-6 rounded-[2rem] border-2 transition-all flex items-center gap-4 text-left active:scale-95 ${
                                        newTreatment.type === cat.id ||
                                        newTreatment.type === cat.fr ||
                                        newTreatment.type === cat.ar ||
                                        newTreatment.type ===
                                          getActName(cat, lang as any)
                                          ? "bg-emerald-600 border-emerald-600 text-white shadow-xl scale-105"
                                          : "bg-white border-slate-100 text-slate-800 hover:border-emerald-200 hover:shadow-lg"
                                      }`}
                                    >
                                      <div
                                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-all ${
                                          newTreatment.type === cat.id ||
                                          newTreatment.type === cat.fr ||
                                          newTreatment.type === cat.ar ||
                                          newTreatment.type ===
                                            getActName(cat, lang as any)
                                            ? "bg-white/20"
                                            : "bg-emerald-50 group-hover:bg-emerald-100"
                                        }`}
                                      >
                                        <Activity
                                          size={24}
                                          className={
                                            newTreatment.type === cat.id ||
                                            newTreatment.type === cat.fr ||
                                            newTreatment.type === cat.ar ||
                                            newTreatment.type ===
                                              getActName(cat, lang as any)
                                              ? "text-white"
                                              : "text-emerald-600"
                                          }
                                        />
                                      </div>
                                      <span className="text-xs font-black uppercase tracking-widest leading-tight">
                                        {getActName(cat, lang as any)}
                                      </span>
                                    </button>
                                  ))}
                              </div>
                            ) : workspaceLeftPanel === "motifs" ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl p-8 overflow-y-auto no-scrollbar">
                                {(newTreatment.toothNumber &&
                                newTreatment.toothNumber.length > 0
                                  ? TEETH_MOTIFS
                                  : COMMON_MOTIFS
                                ).map((motif, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => {
                                      setNewTreatment((prev) => ({
                                        ...prev,
                                        motif:
                                          lang === "ar"
                                            ? motif.ar
                                            : lang === "en"
                                              ? motif.en || motif.fr
                                              : motif.fr,
                                      }));
                                      setWorkspaceLeftPanel("prices");
                                    }}
                                  >
                                    <div
                                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                                        newTreatment.motif ===
                                        (lang === "ar"
                                          ? motif.ar
                                          : lang === "en"
                                            ? motif.en || motif.fr
                                            : motif.fr)
                                          ? "bg-white/20"
                                          : "bg-purple-50"
                                      }`}
                                    >
                                      <MessageSquare
                                        size={24}
                                        className={
                                          newTreatment.motif ===
                                          (lang === "ar"
                                            ? motif.ar
                                            : lang === "en"
                                              ? motif.en || motif.fr
                                              : motif.fr)
                                            ? "text-white"
                                            : "text-purple-500"
                                        }
                                      />
                                    </div>
                                    <span className="text-xs font-black uppercase tracking-widest">
                                      {lang === "ar"
                                        ? motif.ar
                                        : lang === "en"
                                          ? motif.en || motif.fr
                                          : motif.fr}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            ) : workspaceLeftPanel === "acts" ? (
                              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 w-full max-w-4xl p-8 overflow-y-auto no-scrollbar">
                                {(selectedActCategory === "orthodontie"
                                  ? DENTAL_ACT_SUB_OPTIONS["orthodontie"]?.fr ||
                                    []
                                  : subOptions &&
                                      subOptions[
                                        selectedActCategory || "soin_dentaire"
                                      ]
                                    ? subOptions[
                                        selectedActCategory || "soin_dentaire"
                                      ].fr || []
                                    : DENTAL_ACT_SUB_OPTIONS[
                                        selectedActCategory || "soin_dentaire"
                                      ]?.fr || []
                                )
                                  .filter((sub: any) => !sub.hidden && sub.label !== "Dent de sagesse")
                                  .map((sub, idx) => {
                                    const isExtractionSimple = sub.label === "Extraction simple";
                                    return (
                                      <div key={idx} className="flex flex-col gap-2 w-full">
                                        {isExtractionSimple && (
                                          <div className="bg-rose-50 text-rose-700 text-[10px] font-black px-4 py-2 rounded-xl flex items-center justify-between border border-rose-200">
                                            <span>
                                              {lang === "ar"
                                                ? "أضراس العقل: 18، 28، 38، 48"
                                                : lang === "en"
                                                  ? "Wisdom teeth: 18, 28, 38, 48"
                                                  : "Dents de sagesse : 18, 28, 38, 48"}
                                            </span>
                                            <span className="text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold uppercase">
                                              {lang === "ar"
                                                ? "العقل"
                                                : lang === "en"
                                                  ? "Wisdom"
                                                  : "Sagesse"}
                                            </span>
                                          </div>
                                        )}
                                        <button
                                          onClick={() => {
                                            let updatedToothNumber = [
                                              ...(newTreatment.toothNumber || []),
                                            ];

                                            const updatedTx = {
                                              ...newTreatment,
                                              acte_realise: sub.label,
                                              toothNumber: updatedToothNumber,
                                            };

                                            if (
                                              sub.label.toLowerCase().includes("obturation") ||
                                              sub.label.toLowerCase().includes("composite")
                                            ) {
                                              setChirurgieModalCategory("Soin dentaire");
                                              setInitialToothForChirurgieModal(updatedToothNumber.join(", "));
                                              setInitialActeForChirurgieModal(sub.label);
                                              setEditingTreatmentForChirurgieModal(null);
                                              setIsChirurgieAddFormOpen(true);
                                              return;
                                            }

                                            setSelectedSubAct(sub);
                                            setNewTreatment(updatedTx);
                                            setWorkspaceLeftPanel("prices");
                                          }}
                                          className={`group w-full p-6 rounded-[2.5rem] border-2 transition-all flex items-center gap-4 active:scale-95 ${
                                            lang === "ar"
                                              ? "flex-row-reverse text-right"
                                              : "text-left"
                                          } ${
                                            newTreatment.acte_realise === sub.label
                                              ? "bg-blue-600 border-blue-600 text-white shadow-xl scale-105"
                                              : "bg-white border-slate-100 text-slate-800 hover:border-blue-200 hover:shadow-lg"
                                          }`}
                                        >
                                          <div
                                            className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
                                              newTreatment.acte_realise ===
                                              sub.label
                                                ? "bg-white/20"
                                                : "bg-blue-50"
                                            }`}
                                          >
                                            <CheckCircle
                                              size={24}
                                              className={
                                                newTreatment.acte_realise ===
                                                sub.label
                                                  ? "text-white"
                                                  : "text-blue-500"
                                              }
                                            />
                                          </div>
                                          <span className="text-xs font-black uppercase tracking-widest">
                                            {lang === "ar"
                                              ? sub.labelAr || sub.label
                                              : lang === "en"
                                                ? (sub as any).labelEn || getTranslatedActName(sub.label) || sub.label
                                                : sub.label}
                                          </span>
                                        </button>
                                      </div>
                                    );
                                  })}
                              </div>
                            ) : workspaceLeftPanel === "teeth" ? (
                              <div className="flex flex-col gap-4 w-full max-w-4xl p-2 sm:p-4 overflow-y-auto no-scrollbar">
                                {/* Controls Header */}
                                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                                  <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-[#BA2343] flex items-center justify-center font-black">
                                      <LayoutGrid size={18} />
                                    </div>
                                    <div>
                                      <span className="text-xs font-black uppercase tracking-wider text-slate-800 block">
                                        {lang === "ar"
                                          ? "أدونتوقرام الأسنان (FDI)"
                                          : lang === "en"
                                            ? "Dental Odontogram (FDI)"
                                            : "Odontogramme dentaire (FDI)"}
                                      </span>
                                      <span className="text-[11px] text-slate-500 font-medium">
                                        {lang === "ar"
                                          ? "اضغط على أرقام الأسنان لتحديدها أو إلغائها"
                                          : lang === "en"
                                            ? "Click tooth numbers to select or deselect them"
                                            : "Cliquez sur les numéros pour sélectionner les dents concernées"}
                                      </span>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-2 flex-wrap">
                                    {/* Dentition type switch */}
                                    <div className="flex items-center p-1 bg-slate-100 rounded-xl text-xs font-bold">
                                      <button
                                        type="button"
                                        onClick={() => setWorkspaceDentitionMode("adult")}
                                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                          workspaceDentitionMode === "adult"
                                            ? "bg-white text-[#BA2343] shadow-xs font-black"
                                            : "text-slate-600 hover:text-slate-900"
                                        }`}
                                      >
                                        {lang === "ar"
                                          ? "بالغين (11-48)"
                                          : lang === "en"
                                            ? "Adults (11-48)"
                                            : "Adultes (11-48)"}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setWorkspaceDentitionMode("child")}
                                        className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                                          workspaceDentitionMode === "child"
                                            ? "bg-white text-[#BA2343] shadow-xs font-black"
                                            : "text-slate-600 hover:text-slate-900"
                                        }`}
                                      >
                                        {lang === "ar"
                                          ? "أطفال (51-85)"
                                          : lang === "en"
                                            ? "Children (51-85)"
                                            : "Enfants (51-85)"}
                                      </button>
                                    </div>

                                    {/* Wisdom teeth button (only adult) */}
                                    {workspaceDentitionMode === "adult" && (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setNewTreatment((prev) => {
                                            const current = prev.toothNumber || [];
                                            const wisdom = ["18", "28", "38", "48"];
                                            const allSelected = wisdom.every((w) => current.includes(w));
                                            const updated = allSelected
                                              ? current.filter((t) => !wisdom.includes(t))
                                              : Array.from(new Set([...current, ...wisdom]));
                                            return { ...prev, toothNumber: updated };
                                          });
                                        }}
                                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer flex items-center gap-1 active:scale-95 ${
                                          ["18", "28", "38", "48"].every((t) => (newTreatment.toothNumber || []).includes(t))
                                            ? "bg-[#BA2343] border-[#BA2343] text-white shadow-xs font-black"
                                            : "bg-white border-slate-200 text-slate-700 hover:border-rose-400 hover:bg-rose-50/50"
                                        }`}
                                      >
                                        <span>
                                          {lang === "ar"
                                            ? "أضراس العقل (18, 28, 38, 48)"
                                            : lang === "en"
                                              ? "Wisdom teeth (18, 28, 38, 48)"
                                              : "Dents de sagesse (18, 28, 38, 48)"}
                                        </span>
                                      </button>
                                    )}

                                    {/* Clear selection */}
                                    {(newTreatment.toothNumber || []).length > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => setNewTreatment((prev) => ({ ...prev, toothNumber: [] }))}
                                        className="px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-bold transition-all cursor-pointer active:scale-95"
                                      >
                                        {lang === "ar"
                                          ? "إلغاء التحديد"
                                          : lang === "en"
                                            ? "Clear"
                                            : "Effacer"}{" "}
                                        ({(newTreatment.toothNumber || []).length})
                                      </button>
                                    )}
                                  </div>
                                </div>

                                {/* Anatomical Quadrants */}
                                <div className="flex flex-col gap-3.5 bg-white p-4 sm:p-5 rounded-3xl border border-slate-200/80 shadow-sm">
                                  {/* MÂCHOIRE SUPÉRIEURE (MAXILLAIRE) */}
                                  <div className="flex flex-col gap-2 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400 px-2">
                                      <span>
                                        {lang === "ar"
                                          ? "اليمين (الربع 1)"
                                          : lang === "en"
                                            ? "Right Quadrant"
                                            : "Quadrant Droit"}
                                      </span>
                                      <span className="text-[#BA2343] bg-rose-50 px-3 py-0.5 rounded-lg font-extrabold border border-rose-100">
                                        {lang === "ar"
                                          ? "الفك العلوي"
                                          : lang === "en"
                                            ? "Maxilla (Upper)"
                                            : "Maxillaire (Haut)"}
                                      </span>
                                      <span>
                                        {lang === "ar"
                                          ? "اليسار (الربع 2)"
                                          : lang === "en"
                                            ? "Left Quadrant"
                                            : "Quadrant Gauche"}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-1">
                                      {/* Upper Right */}
                                      <div className="flex items-center gap-1 sm:gap-1.5">
                                        {(workspaceDentitionMode === "adult"
                                          ? ADULT_TEETH.upper.right
                                          : CHILD_TEETH.upper.right
                                        ).map((tooth) => {
                                          const strT = String(tooth);
                                          const isSelected = (newTreatment.toothNumber || []).includes(strT);
                                          return (
                                            <button
                                              key={`upper-r-${strT}`}
                                              type="button"
                                              onClick={() => {
                                                setNewTreatment((prev) => {
                                                  const current = prev.toothNumber || [];
                                                  const updated = current.includes(strT)
                                                    ? current.filter((t) => t !== strT)
                                                    : [...current, strT];
                                                  return { ...prev, toothNumber: updated };
                                                });
                                              }}
                                              className={`w-8 h-10 sm:w-11 sm:h-12 rounded-xl sm:rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                                isSelected
                                                  ? "bg-[#BA2343] border-[#BA2343] text-white shadow-md shadow-rose-200 ring-2 ring-rose-400 font-extrabold scale-105"
                                                  : "bg-white hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-300"
                                              }`}
                                              title={
                                                lang === "ar"
                                                  ? `السن رقم ${strT}`
                                                  : lang === "en"
                                                    ? `Tooth #${strT}`
                                                    : `Dent n° ${strT}`
                                              }
                                            >
                                              {strT}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      {/* Midline Separator */}
                                      <div
                                        className="h-9 w-0.5 bg-slate-300 rounded-full mx-1 shrink-0"
                                        title={
                                          lang === "ar"
                                            ? "الخط الناصف"
                                            : lang === "en"
                                              ? "Midline"
                                              : "Ligne médiane"
                                        }
                                      />

                                      {/* Upper Left */}
                                      <div className="flex items-center gap-1 sm:gap-1.5">
                                        {(workspaceDentitionMode === "adult"
                                          ? ADULT_TEETH.upper.left
                                          : CHILD_TEETH.upper.left
                                        ).map((tooth) => {
                                          const strT = String(tooth);
                                          const isSelected = (newTreatment.toothNumber || []).includes(strT);
                                          return (
                                            <button
                                              key={`upper-l-${strT}`}
                                              type="button"
                                              onClick={() => {
                                                setNewTreatment((prev) => {
                                                  const current = prev.toothNumber || [];
                                                  const updated = current.includes(strT)
                                                    ? current.filter((t) => t !== strT)
                                                    : [...current, strT];
                                                  return { ...prev, toothNumber: updated };
                                                });
                                              }}
                                              className={`w-8 h-10 sm:w-11 sm:h-12 rounded-xl sm:rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                                isSelected
                                                  ? "bg-[#BA2343] border-[#BA2343] text-white shadow-md shadow-rose-200 ring-2 ring-rose-400 font-extrabold scale-105"
                                                  : "bg-white hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-300"
                                              }`}
                                              title={
                                                lang === "ar"
                                                  ? `السن رقم ${strT}`
                                                  : lang === "en"
                                                    ? `Tooth #${strT}`
                                                    : `Dent n° ${strT}`
                                              }
                                            >
                                              {strT}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>

                                  {/* MÂCHOIRE INFÉRIEURE (MANDIBULAIRE) */}
                                  <div className="flex flex-col gap-2 bg-slate-50/70 p-3.5 rounded-2xl border border-slate-100">
                                    <div className="flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-slate-400 px-2">
                                      <span>
                                        {lang === "ar"
                                          ? "اليمين (الربع 4)"
                                          : lang === "en"
                                            ? "Right Quadrant"
                                            : "Quadrant Droit"}
                                      </span>
                                      <span className="text-indigo-600 bg-indigo-50 px-3 py-0.5 rounded-lg font-extrabold border border-indigo-100">
                                        {lang === "ar"
                                          ? "الفك السفلي"
                                          : lang === "en"
                                            ? "Mandible (Lower)"
                                            : "Mandibulaire (Bas)"}
                                      </span>
                                      <span>
                                        {lang === "ar"
                                          ? "اليسار (الربع 3)"
                                          : lang === "en"
                                            ? "Left Quadrant"
                                            : "Quadrant Gauche"}
                                      </span>
                                    </div>

                                    <div className="flex items-center justify-center gap-1.5 overflow-x-auto py-1">
                                      {/* Lower Right */}
                                      <div className="flex items-center gap-1 sm:gap-1.5">
                                        {(workspaceDentitionMode === "adult"
                                          ? ADULT_TEETH.lower.right
                                          : CHILD_TEETH.lower.right
                                        ).map((tooth) => {
                                          const strT = String(tooth);
                                          const isSelected = (newTreatment.toothNumber || []).includes(strT);
                                          return (
                                            <button
                                              key={`lower-r-${strT}`}
                                              type="button"
                                              onClick={() => {
                                                setNewTreatment((prev) => {
                                                  const current = prev.toothNumber || [];
                                                  const updated = current.includes(strT)
                                                    ? current.filter((t) => t !== strT)
                                                    : [...current, strT];
                                                  return { ...prev, toothNumber: updated };
                                                });
                                              }}
                                              className={`w-8 h-10 sm:w-11 sm:h-12 rounded-xl sm:rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                                isSelected
                                                  ? "bg-[#BA2343] border-[#BA2343] text-white shadow-md shadow-rose-200 ring-2 ring-rose-400 font-extrabold scale-105"
                                                  : "bg-white hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-300"
                                              }`}
                                              title={
                                                lang === "ar"
                                                  ? `السن رقم ${strT}`
                                                  : lang === "en"
                                                    ? `Tooth #${strT}`
                                                    : `Dent n° ${strT}`
                                              }
                                            >
                                              {strT}
                                            </button>
                                          );
                                        })}
                                      </div>

                                      {/* Midline Separator */}
                                      <div
                                        className="h-9 w-0.5 bg-slate-300 rounded-full mx-1 shrink-0"
                                        title={
                                          lang === "ar"
                                            ? "الخط الناصف"
                                            : lang === "en"
                                              ? "Midline"
                                              : "Ligne médiane"
                                        }
                                      />

                                      {/* Lower Left */}
                                      <div className="flex items-center gap-1 sm:gap-1.5">
                                        {(workspaceDentitionMode === "adult"
                                          ? ADULT_TEETH.lower.left
                                          : CHILD_TEETH.lower.left
                                        ).map((tooth) => {
                                          const strT = String(tooth);
                                          const isSelected = (newTreatment.toothNumber || []).includes(strT);
                                          return (
                                            <button
                                              key={`lower-l-${strT}`}
                                              type="button"
                                              onClick={() => {
                                                setNewTreatment((prev) => {
                                                  const current = prev.toothNumber || [];
                                                  const updated = current.includes(strT)
                                                    ? current.filter((t) => t !== strT)
                                                    : [...current, strT];
                                                  return { ...prev, toothNumber: updated };
                                                });
                                              }}
                                              className={`w-8 h-10 sm:w-11 sm:h-12 rounded-xl sm:rounded-2xl font-black font-mono text-xs sm:text-sm flex items-center justify-center transition-all cursor-pointer border active:scale-90 ${
                                                isSelected
                                                  ? "bg-[#BA2343] border-[#BA2343] text-white shadow-md shadow-rose-200 ring-2 ring-rose-400 font-extrabold scale-105"
                                                  : "bg-white hover:bg-rose-50 text-slate-700 border-slate-200 hover:border-rose-300"
                                              }`}
                                              title={
                                                lang === "ar"
                                                  ? `السن رقم ${strT}`
                                                  : lang === "en"
                                                    ? `Tooth #${strT}`
                                                    : `Dent n° ${strT}`
                                              }
                                            >
                                              {strT}
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {/* Summary and Next Step actions */}
                                <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-xs">
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs font-bold text-slate-500">
                                      {lang === "ar"
                                        ? "الأسنان المحددة :"
                                        : lang === "en"
                                          ? "Selected teeth:"
                                          : "Dents sélectionnées :"}
                                    </span>
                                    {(newTreatment.toothNumber || []).length > 0 ? (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        {(newTreatment.toothNumber || []).map((t, idx) => (
                                          <span
                                            key={`summary-t-${t}-${idx}`}
                                            className="px-2.5 py-0.5 bg-rose-50 text-[#BA2343] border border-rose-200 rounded-lg text-xs font-black font-mono"
                                          >
                                            #{t}
                                          </span>
                                        ))}
                                      </div>
                                    ) : (
                                      <span className="text-xs font-medium text-slate-400 italic">
                                        {lang === "ar"
                                          ? "لم يتم تحديد أي سن بعد"
                                          : lang === "en"
                                            ? "No tooth selected"
                                            : "Aucune dent sélectionnée"}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setWorkspaceLeftPanel("acts")}
                                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
                                    >
                                      <span>
                                        {lang === "ar"
                                          ? "العلاج المنجز"
                                          : lang === "en"
                                            ? "Procedure"
                                            : "Acte réalisé"}
                                      </span>
                                      <ArrowRight size={14} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setWorkspaceLeftPanel("prices")}
                                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1.5 shadow-sm active:scale-95"
                                    >
                                      <span>
                                        {lang === "ar"
                                          ? "التعريفة"
                                          : lang === "en"
                                            ? "Prices"
                                            : "Tarifs"}
                                      </span>
                                      <ArrowRight size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            ) : (
                              <div className="flex gap-8 items-start w-full max-w-5xl px-4 py-4 overflow-y-auto no-scrollbar">
                                {/* Sidebar: Either Suggested Prices OR Motif Suggestions */}
                                <div className="flex flex-col gap-5 w-48 shrink-0 pt-2 border-r border-slate-100 pr-4">
                                  <div className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 px-3 flex items-center gap-2">
                                    <Sparkles
                                      size={14}
                                      className="text-amber-400"
                                    />
                                    {lang === "ar"
                                      ? "اقتراحات"
                                      : lang === "en"
                                        ? "SUGGESTED PRICES"
                                        : "TARIFS SUGGÉRÉS"}
                                  </div>

                                  {selectedSubAct ? (
                                    <div className="flex flex-col gap-5">
                                      {selectedSubAct.prices &&
                                        selectedSubAct.prices.map((p, pIdx) => {
                                          if (
                                            selectedSubAct.hiddenPrices?.[pIdx]
                                          )
                                            return null;
                                          return (
                                            <button
                                              key={pIdx}
                                              onClick={() => {
                                                const updatedTx = {
                                                  ...newTreatment,
                                                  price: p,
                                                  globalEstimatedPrice: p,
                                                };
                                                setNewTreatment(updatedTx);
                                                if (isNewSessionPage) {
                                                  handleAddTreatment(
                                                    null,
                                                    updatedTx,
                                                  );
                                                }
                                              }}
                                              className={`relative group p-6 min-h-[100px] rounded-[2.5rem] border-2 transition-all flex flex-col items-center justify-center gap-2 active:scale-95 ${
                                                newTreatment.price === p
                                                  ? "bg-amber-400 border-amber-400 text-white shadow-2xl scale-105 ring-4 ring-amber-400/20"
                                                  : "bg-white border-slate-100 text-slate-800 hover:border-amber-200 hover:shadow-xl hover:-translate-y-1"
                                              }`}
                                            >
                                              <span
                                                className={`text-[9px] font-black uppercase tracking-tighter ${newTreatment.price === p ? "text-white/70" : "text-slate-400"}`}
                                              >
                                                {pIdx === 0
                                                  ? lang === "ar"
                                                    ? "سعر 1"
                                                    : lang === "en"
                                                      ? "Price 1"
                                                      : "Prix 1"
                                                  : pIdx === 1
                                                    ? lang === "ar"
                                                      ? "سعر 2"
                                                      : lang === "en"
                                                        ? "Price 2"
                                                        : "Prix 2"
                                                    : lang === "ar"
                                                      ? "سعر 3"
                                                      : lang === "en"
                                                        ? "Price 3"
                                                        : "Prix 3"}
                                              </span>
                                              <div className="flex items-baseline gap-1">
                                                <span className="text-xl font-black">
                                                  {p}
                                                </span>
                                                <span className="text-[9px] font-bold opacity-60">
                                                  {currency}
                                                </span>
                                              </div>
                                              {newTreatment.price === p && (
                                                <div className="absolute -top-1 -right-1 w-6 h-6 bg-white text-amber-500 rounded-full flex items-center justify-center shadow-lg border-2 border-amber-400 animate-in zoom-in">
                                                  <Check
                                                    size={12}
                                                    strokeWidth={4}
                                                  />
                                                </div>
                                              )}
                                            </button>
                                          );
                                        })}
                                    </div>
                                  ) : (
                                    <div className="flex flex-col items-center justify-center py-12 text-center px-4 space-y-4">
                                      <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center">
                                        <Sparkles
                                          size={32}
                                          className="text-slate-200"
                                        />
                                      </div>
                                      <p className="text-[9px] font-black text-slate-400 uppercase leading-relaxed tracking-[0.1em]">
                                        {lang === "ar"
                                          ? "اختر علاجاً لرؤية الأسعار المقترحة"
                                          : lang === "en"
                                            ? "Choose a procedure to see suggested prices"
                                            : "Choisissez un acte pour voir les tarifs"}
                                      </p>
                                    </div>
                                  )}
                                </div>

                                <div className="flex-1 bg-white p-8 rounded-[3rem] border-2 border-slate-100 shadow-xl shadow-slate-200/50 space-y-6">
                                  <div className="space-y-6">
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between px-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                          {lang === "ar"
                                            ? "سعر العلاج الإجمالي"
                                            : lang === "en"
                                              ? "Total Treatment Price"
                                              : "Prix global de traitement"}
                                        </label>
                                        <div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-pulse" />
                                      </div>
                                      <input
                                        type="number"
                                        value={
                                          newTreatment.globalEstimatedPrice ||
                                          ""
                                        }
                                        onChange={(e) =>
                                          setNewTreatment((prev) => ({
                                            ...prev,
                                            globalEstimatedPrice: Number(
                                              e.target.value,
                                            ),
                                          }))
                                        }
                                        className="w-full text-3xl font-black text-slate-900 bg-slate-50 rounded-[2rem] py-4 px-8 border-2 border-transparent focus:border-blue-500 focus:bg-white outline-none transition-all text-center shadow-inner"
                                        onFocus={() =>
                                          setWorkspaceLeftPanel("prices")
                                        }
                                        placeholder="0"
                                      />
                                    </div>

                                    <div className="grid grid-cols-2 gap-6">
                                      <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-3">
                                          {lang === "ar"
                                            ? "المطلوب دفعها"
                                            : lang === "en"
                                              ? "Price to Pay"
                                              : "Prix à payer"}
                                        </label>
                                        <input
                                          type="number"
                                          value={newTreatment.price || ""}
                                          onChange={(e) =>
                                            setNewTreatment((prev) => ({
                                              ...prev,
                                              price: Number(e.target.value),
                                            }))
                                          }
                                          className="w-full text-2xl font-black text-slate-900 bg-slate-50 rounded-[2rem] py-4 px-8 border-2 border-transparent focus:border-amber-400 focus:bg-white outline-none transition-all text-center"
                                          onFocus={() =>
                                            setWorkspaceLeftPanel("prices")
                                          }
                                          placeholder="0"
                                        />
                                      </div>

                                      <div className="space-y-2">
                                        <div className="flex items-center justify-between px-3">
                                          <div className="flex items-center gap-2">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                                              {lang === "ar"
                                                ? "المدفوع"
                                                : lang === "en"
                                                  ? "Paid"
                                                  : "Payé"}
                                            </label>
                                            <div className="relative">
                                              <button
                                                onClick={() =>
                                                  setIsPaymentMethodOpen(
                                                    !isPaymentMethodOpen,
                                                  )
                                                }
                                                className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-100/80 hover:bg-slate-200/80 rounded-xl text-[9px] font-black text-slate-600 uppercase border border-slate-200 transition-all active:scale-95"
                                              >
                                                {currentPaymentMethod === "cash"
                                                  ? lang === "ar"
                                                    ? "نقدا"
                                                    : lang === "en"
                                                      ? "Cash"
                                                      : "Espèce"
                                                  : currentPaymentMethod ===
                                                      "check"
                                                    ? lang === "ar"
                                                      ? "شيك"
                                                      : lang === "en"
                                                        ? "Check"
                                                        : "Chèque"
                                                    : currentPaymentMethod ===
                                                        "card"
                                                      ? lang === "en"
                                                        ? "POS Card"
                                                        : "Tpe"
                                                      : lang === "ar"
                                                        ? "أخرى"
                                                        : lang === "en"
                                                          ? "Other"
                                                          : "Autre"}
                                                <ChevronDown
                                                  size={11}
                                                  className={`transition-transform duration-200 ${isPaymentMethodOpen ? "rotate-180" : ""}`}
                                                />
                                              </button>
                                              <AnimatePresence>
                                                {isPaymentMethodOpen && (
                                                  <React.Fragment key="payment-method-dropdown-fragment">
                                                    <div
                                                      className="fixed inset-0 z-[90]"
                                                      onClick={() =>
                                                        setIsPaymentMethodOpen(
                                                          false,
                                                        )
                                                      }
                                                    />
                                                    <motion.div
                                                      initial={{
                                                        opacity: 0,
                                                        y: 10,
                                                        scale: 0.95,
                                                      }}
                                                      animate={{
                                                        opacity: 1,
                                                        y: 0,
                                                        scale: 1,
                                                      }}
                                                      exit={{
                                                        opacity: 0,
                                                        y: 10,
                                                        scale: 0.95,
                                                      }}
                                                      className="absolute left-0 mt-2 w-36 bg-white rounded-2xl shadow-2xl border border-slate-100 z-[100] overflow-hidden py-1"
                                                    >
                                                      {(
                                                        [
                                                          {
                                                            id: "cash",
                                                            fr: "Espèce",
                                                            ar: "نقدا",
                                                            en: "Cash",
                                                          },
                                                          {
                                                            id: "check",
                                                            fr: "Chèque",
                                                            ar: "شيك",
                                                            en: "Check",
                                                          },
                                                          {
                                                            id: "card",
                                                            fr: "Tpe",
                                                            ar: "Tpe",
                                                            en: "POS Card",
                                                          },
                                                        ] as const
                                                      ).map((m, mIdx) => (
                                                        <button
                                                          key={`${m.id || "method"}-${mIdx}`}
                                                          onClick={() => {
                                                            setCurrentPaymentMethod(
                                                              m.id,
                                                            );
                                                            setIsPaymentMethodOpen(
                                                              false,
                                                            );
                                                          }}
                                                          className={`w-full px-4 py-2.5 text-left text-[10px] font-black flex items-center justify-between transition-colors ${currentPaymentMethod === m.id ? "bg-rose-50 text-[#BA2343]" : "text-slate-600 hover:bg-slate-50"}`}
                                                        >
                                                          {lang === "ar"
                                                            ? m.ar
                                                            : lang === "en"
                                                              ? m.en
                                                              : m.fr}
                                                          {currentPaymentMethod ===
                                                            m.id && (
                                                            <div className="w-1.5 h-1.5 rounded-full bg-[#BA2343]" />
                                                          )}
                                                        </button>
                                                      ))}
                                                    </motion.div>
                                                  </React.Fragment>
                                                )}
                                              </AnimatePresence>
                                            </div>
                                          </div>
                                          <button
                                            onClick={() =>
                                              setNewTreatment((prev) => ({
                                                ...prev,
                                                paid: prev.price || 0,
                                              }))
                                            }
                                            className={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border transition-all ${
                                              Number(newTreatment.paid) > 0 &&
                                              Number(newTreatment.paid) ===
                                                Number(newTreatment.price)
                                                ? "bg-emerald-500 text-white border-emerald-500 shadow-sm"
                                                : "text-emerald-500 bg-emerald-50 border-emerald-100 hover:bg-emerald-100 font-black"
                                            }`}
                                          >
                                            {lang === "ar"
                                              ? "تمت التسوية"
                                              : lang === "en"
                                                ? "Settled"
                                                : "Réglé"}
                                          </button>
                                        </div>
                                        <input
                                          type="number"
                                          value={newTreatment.paid || ""}
                                          onChange={(e) =>
                                            setNewTreatment((prev) => ({
                                              ...prev,
                                              paid: Number(e.target.value),
                                            }))
                                          }
                                          className="w-full text-2xl font-black text-emerald-600 bg-emerald-50 rounded-[2rem] py-4 px-8 border-2 border-transparent focus:border-emerald-500 focus:bg-white outline-none transition-all text-center"
                                          onFocus={() =>
                                            setWorkspaceLeftPanel("prices")
                                          }
                                          placeholder="0"
                                        />
                                      </div>
                                    </div>

                                    {promptWorkspacePerformingDoctor && (
                                      <PerformingDoctorSelector
                                        patientDoctor={currentPatient?.doctor}
                                        patientDoctorId={currentPatient?.doctorId}
                                        value={selectedWorkspacePerformingDoctor}
                                        onChange={(doc) => {
                                          setSelectedWorkspacePerformingDoctor(doc);
                                          setWorkspaceDoctorError("");
                                        }}
                                        lockedDoctorName={lockedDoctorName}
                                        role={role}
                                        error={workspaceDoctorError}
                                        compact
                                      />
                                    )}

                                    <button
                                      onClick={handleAddTreatment}
                                      disabled={
                                        isSubmittingTreatment ||
                                        !newTreatment.type
                                      }
                                      className={`group w-full py-6 rounded-[2.5rem] font-black text-sm uppercase tracking-[0.2em] flex items-center justify-center gap-3 transition-all active:scale-95 shadow-xl mt-4 ${isSubmittingTreatment || !newTreatment.type ? "bg-slate-100 text-slate-400 cursor-not-allowed border-2 border-slate-200 shadow-none" : "bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200 border-b-4 border-emerald-800"}`}
                                    >
                                      {isSubmittingTreatment ? (
                                        <Loader2
                                          size={24}
                                          className="animate-spin"
                                        />
                                      ) : (
                                        <>
                                          <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center group-hover:rotate-12 transition-transform">
                                            <Save size={18} />
                                          </div>
                                          {lang === "ar"
                                            ? "حفظ العلاج"
                                            : lang === "en"
                                              ? "Save"
                                              : "Enregistrer"}
                                        </>
                                      )}
                                    </button>
                                  </div>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* RIGHT SIDEBAR (Inputs) */}
                        <div className="w-full md:w-96 bg-slate-50 p-8 text-slate-800 flex flex-col shrink-0 order-1 md:order-2 h-auto max-h-screen md:max-h-full overflow-hidden border-b md:border-b-0 md:border-l border-slate-200 shadow-xl">
                          <div className="mb-10 flex items-center justify-between">
                            <div>
                              <h2 className="text-xl font-black uppercase tracking-wider leading-none text-slate-900 font-mono">
                                {isNewSessionPage
                                  ? lang === "ar"
                                    ? "حصة جديدة"
                                    : lang === "en"
                                      ? "New Session"
                                      : "Nouvelle séance"
                                  : lang === "ar"
                                    ? "علاج جديد"
                                    : lang === "en"
                                      ? "New Treatment"
                                      : "Nouveau traitement"}
                              </h2>
                              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1.5 block font-sans">
                                {lang === "ar"
                                  ? "لوحة القيادة"
                                  : lang === "en"
                                    ? "CONTROL PANEL"
                                    : "PANNEAU DE PILOTAGE"}
                              </span>
                            </div>
                            <button
                              onClick={() => {
                                setIsAddingTreatment(false);
                                setIsNewSessionPage(false);
                                setIsEditingGlobalTreatment(false);
                                setEditingTreatmentId(null);
                                setSelectedActCategory(null);
                                setSelectedSubAct(null);
                                setWorkspaceLeftPanel("actTypes");
                                setNewTreatment({
                                  type: "",
                                  price: 0,
                                  paid: 0,
                                  date: new Date().toISOString(),
                                  toothNumber: [],
                                  description: "",
                                  observation: "",
                                  acte_realise: "",
                                  globalEstimatedPrice: 0,
                                  cavityData: { locations: [], depth: "" },
                                });
                                setSelectedToothInWorkspace(null);
                              }}
                              className="flex w-10 h-10 items-center justify-center bg-slate-200/60 hover:bg-slate-200 text-slate-600 rounded-xl transition-all active:scale-95 border border-slate-300/30"
                            >
                              <X size={20} strokeWidth={2.5} />
                            </button>
                          </div>

                          <div className="flex-1 space-y-6 overflow-y-auto no-scrollbar pr-1">
                            {/* Type d'acte */}
                            <button
                              onClick={() =>
                                setWorkspaceLeftPanel(
                                  workspaceLeftPanel === "actTypes"
                                    ? "prices"
                                    : "actTypes",
                                )
                              }
                              className={`w-full ${isRtl ? "text-right" : "text-left"} p-5 rounded-[2rem] border-2 transition-all duration-300 group ${
                                workspaceLeftPanel === "actTypes"
                                  ? "bg-white border-[#BA2343] text-[#BA2343] shadow-lg shadow-rose-100"
                                  : "bg-white border-slate-100 hover:border-[#BA2343]/30 hover:bg-slate-50/50 text-slate-700 shadow-sm"
                              }`}
                            >
                              <label
                                className={`text-[9px] font-black uppercase tracking-[0.2em] block mb-2 transition-colors ${
                                  workspaceLeftPanel === "actTypes"
                                    ? "text-[#BA2343]/80"
                                    : "text-slate-400"
                                }`}
                              >
                                {lang === "ar"
                                  ? "نوع العلاج"
                                  : lang === "en"
                                    ? "Procedure Type"
                                    : "Type d'acte"}
                              </label>
                              <div className="flex items-center justify-between">
                                <span
                                  className={`text-xl font-black truncate pr-4 transition-colors ${
                                    workspaceLeftPanel === "actTypes"
                                      ? "text-slate-900"
                                      : "text-slate-800"
                                  }`}
                                >
                                  {newTreatment.type || "---"}
                                </span>
                                <Activity
                                  size={20}
                                  className={
                                    workspaceLeftPanel === "actTypes"
                                      ? "text-[#BA2343]"
                                      : "text-slate-400"
                                  }
                                />
                              </div>
                            </button>

                            {/* Acte réalisé */}
                            <div className="relative group" ref={acteRef}>
                              <div
                                onClick={() =>
                                  setWorkspaceLeftPanel(
                                    workspaceLeftPanel === "acts"
                                      ? "prices"
                                      : "acts",
                                  )
                                }
                                className={`w-full ${isRtl ? "text-right" : "text-left"} p-5 rounded-[2rem] border-2 transition-all duration-300 cursor-pointer ${
                                  workspaceLeftPanel === "acts"
                                    ? "bg-white border-[#BA2343] text-[#BA2343] shadow-lg shadow-rose-100"
                                    : "bg-white border-slate-100 hover:border-[#BA2343]/30 hover:bg-slate-50/50 text-slate-700 shadow-sm"
                                }`}
                              >
                                <label
                                  className={`text-[9px] font-black uppercase tracking-[0.2em] block mb-2 transition-colors ${
                                    workspaceLeftPanel === "acts"
                                      ? "text-[#BA2343]/80"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {lang === "ar"
                                    ? "العلاج المنجز"
                                    : lang === "en"
                                      ? "Procedure Performed"
                                      : "Acte réalisé"}
                                </label>
                                <div className="flex items-center gap-2">
                                  <input
                                    value={newTreatment.acte_realise || ""}
                                    onChange={(e) => {
                                      const val = e.target.value;
                                      setNewTreatment((prev) => ({
                                        ...prev,
                                        acte_realise: val,
                                      }));
                                      if (!val) setSelectedSubAct(null);
                                    }}
                                    onFocus={(e) => {
                                      e.stopPropagation();
                                      setWorkspaceLeftPanel("acts");
                                    }}
                                    onClick={(e) => e.stopPropagation()}
                                    className={`bg-transparent flex-1 outline-none text-xl font-black placeholder:text-slate-300 ${
                                      workspaceLeftPanel === "acts"
                                        ? "text-indigo-600"
                                        : "text-slate-800"
                                    }`}
                                    placeholder="..."
                                  />
                                  <ChevronDown
                                    size={20}
                                    className={`${workspaceLeftPanel === "acts" ? "text-[#BA2343] rotate-180" : "text-slate-400"} transition-transform duration-250`}
                                  />
                                </div>
                              </div>
                            </div>

                            {/* Numéro de la dent */}
                            <div
                              onClick={() =>
                                setWorkspaceLeftPanel(
                                  workspaceLeftPanel === "teeth"
                                    ? "prices"
                                    : "teeth",
                                )
                              }
                              className={`w-full ${isRtl ? "text-right" : "text-left"} p-5 rounded-[2rem] border-2 transition-all duration-300 cursor-pointer group ${
                                workspaceLeftPanel === "teeth"
                                  ? "bg-white border-[#BA2343] text-[#BA2343] shadow-lg shadow-rose-100"
                                  : "bg-white border-slate-100 hover:border-[#BA2343]/30 hover:bg-slate-50/50 text-slate-700 shadow-sm"
                              }`}
                            >
                              <div className="flex items-center justify-between mb-2">
                                <label
                                  className={`text-[9px] font-black uppercase tracking-[0.2em] block transition-colors font-sans ${
                                    workspaceLeftPanel === "teeth"
                                      ? "text-[#BA2343]/80"
                                      : "text-slate-400"
                                  }`}
                                >
                                  {lang === "ar"
                                    ? "رقم السن"
                                    : lang === "en"
                                      ? "Tooth Number"
                                      : "Numéro de la dent"}
                                </label>
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-lg border transition-all ${
                                      workspaceLeftPanel === "teeth"
                                        ? "bg-rose-50 text-[#BA2343] border-rose-200"
                                        : "bg-slate-100 text-slate-500 border-slate-200 group-hover:bg-rose-50 group-hover:text-[#BA2343] group-hover:border-rose-200"
                                    }`}
                                  >
                                    {lang === "ar"
                                      ? "أدونتوقرام"
                                      : lang === "en"
                                        ? "Odontogram"
                                        : "Odontogramme"}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setIsToothPickerOpen(true);
                                    }}
                                    className="p-1 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-[#BA2343] transition-colors"
                                    title={
                                      lang === "ar"
                                        ? "فتح في نافذة منبثقة"
                                        : lang === "en"
                                          ? "Open in modal window"
                                          : "Ouvrir en fenêtre modale"
                                    }
                                  >
                                    <Maximize size={13} />
                                  </button>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                  <div
                                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                      workspaceLeftPanel === "teeth"
                                        ? "bg-[#BA2343] text-white"
                                        : "bg-slate-100 text-slate-500 group-hover:bg-rose-50 group-hover:text-[#BA2343]"
                                    }`}
                                  >
                                    <LayoutGrid size={18} />
                                  </div>

                                  {newTreatment.toothNumber && newTreatment.toothNumber.length > 0 ? (
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {newTreatment.toothNumber.map((tooth, idx) => (
                                        <span
                                          key={`${tooth}-${idx}`}
                                          className="px-2.5 py-1 bg-rose-50 text-[#BA2343] border border-rose-200 rounded-xl text-base font-black font-mono shadow-xs"
                                        >
                                          #{tooth}
                                        </span>
                                      ))}
                                    </div>
                                  ) : (
                                    <span className="text-lg font-black text-slate-300 font-sans truncate">
                                      {lang === "ar"
                                        ? "اضغط لفتح أدونتوقرام الأسنان..."
                                        : lang === "en"
                                          ? "Choose a tooth (Odontogram)..."
                                          : "Choisir une dent (Odontogramme)..."}
                                    </span>
                                  )}
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                  {newTreatment.toothNumber && newTreatment.toothNumber.length > 0 && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setNewTreatment((prev) => ({
                                          ...prev,
                                          toothNumber: [],
                                        }));
                                      }}
                                      className="px-2.5 py-1 bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 text-[10px] font-bold rounded-lg border border-slate-200 transition-colors shrink-0 font-sans"
                                    >
                                      {lang === "ar"
                                        ? "مسح"
                                        : lang === "en"
                                          ? "Clear"
                                          : "Effacer"}
                                    </button>
                                  )}
                                  <ChevronDown
                                    size={20}
                                    className={`${
                                      workspaceLeftPanel === "teeth"
                                        ? "text-[#BA2343] rotate-180"
                                        : "text-slate-400 group-hover:text-[#BA2343]"
                                    } transition-transform duration-250`}
                                  />
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
                {/* END_TREATMENT_WORKSPACE */}

                <ToothNumberPicker
                  isOpen={isToothPickerOpen}
                  onClose={() => setIsToothPickerOpen(false)}
                  treatments={treatments}
                  selectedTeeth={newTreatment.toothNumber || []}
                  onToggle={(strT) => {
                    setNewTreatment((prev) => {
                      const current = prev.toothNumber || [];
                      const updated = current.includes(strT)
                        ? current.filter((t) => t !== strT)
                        : [...current, strT];
                      return { ...prev, toothNumber: updated };
                    });
                  }}
                  lang={lang}
                  mode={workspaceDentitionMode}
                  setMode={setWorkspaceDentitionMode}
                />

                {(!isAddingTreatment ||
                  (isAddingTreatment && !isNewSessionPage)) && (
                  <div className="flex-1 w-full max-w-full min-w-0 flex flex-col gap-4 overflow-x-clip">
                    {showConduiteTable && (
                      <div className="bg-white rounded-2xl sm:rounded-[2.5rem] border-2 border-slate-100 overflow-hidden min-h-[500px] flex flex-col relative">
                        <div className="p-6 border-b-2 border-slate-100 flex items-center justify-between bg-indigo-50/50">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center shadow-lg">
                              <ShieldAlert size={24} />
                            </div>
                            <div>
                              <h4 className="text-xl font-black text-slate-800 tracking-tight leading-none">
                                {lang === "ar"
                                  ? "إجراءات العناية والاحتياطات"
                                  : lang === "en"
                                    ? "Action Plan & Precautions"
                                    : "Conduite à tenir & Précautions"}
                              </h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                {lang === "ar"
                                  ? "تعليمات طبية هامة لهذا المريض"
                                  : lang === "en"
                                    ? "CRITICAL MEDICAL INSTRUCTIONS FOR THIS PATIENT"
                                    : "INSTRUCTIONS MÉDICALES CRITIQUES POUR CE PATIENT"}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setShowConduiteTable(false)}
                            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center bg-white border border-slate-200 text-slate-400 hover:text-rose-600 rounded-2xl transition-all shadow-sm active:scale-95 cursor-pointer hover:border-rose-200 hover:bg-rose-50"
                            title={
                              lang === "ar"
                                ? "إغلاق"
                                : lang === "en"
                                  ? "Close"
                                  : "Fermer"
                            }
                          >
                            <X size={20} strokeWidth={2.5} />
                          </button>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar space-y-4">
                          {/* Medications */}
                          {currentPatient.currentMedication && (
                            <div className="bg-amber-100 border-2 border-amber-300 rounded-3xl p-6 flex gap-6 relative overflow-hidden shadow-md">
                              <div className="md:w-1/4 shrink-0">
                                <div
                                  className="flex items-center gap-2 text-amber-800 font-black text-lg mb-1 tracking-tight"
                                  id="med-title"
                                >
                                  <Pill size={20} className="text-amber-700" />
                                  {lang === "ar"
                                    ? "الأدوية"
                                    : lang === "en"
                                      ? "Medications"
                                      : "Médicaments"}
                                </div>
                                <div className="text-[10px] font-black text-amber-600 uppercase tracking-widest">
                                  {lang === "ar"
                                    ? "العلاج الحالي"
                                    : lang === "en"
                                      ? "CURRENT MEDICATION"
                                      : "TRAITEMENT EN COURS"}
                                </div>
                              </div>
                              <div className="flex-1 bg-amber-50 rounded-[2rem] p-6 border border-amber-200 shadow-sm">
                                <p className="text-sm font-black text-amber-950 leading-relaxed">
                                  {currentPatient.currentMedication}
                                </p>
                              </div>
                            </div>
                          )}

                          {/* Diseases Alerts */}
                          {currentPatient.medicalAlerts &&
                            currentPatient.medicalAlerts.length > 0 && (
                              <div className="space-y-4">
                                {currentPatient.medicalAlerts.map(
                                  (alert, idx) => {
                                    if (!alert || typeof alert !== "string")
                                      return null;
                                    const normalizedAlert = alert
                                      .trim()
                                      .toLowerCase();
                                    const disease = (
                                      diseaseList && diseaseList.length > 0
                                        ? diseaseList
                                        : COMMON_DISEASES
                                    ).find(
                                      (d: any) =>
                                        d &&
                                        ((d.fr || "").toLowerCase().trim() ===
                                          normalizedAlert ||
                                          (d.ar || "").trim() ===
                                            alert.trim() ||
                                          (d.en || "").toLowerCase().trim() ===
                                            normalizedAlert),
                                    );
                                    const frConduite = (disease as any)
                                      ?.conduite;
                                    const arConduite = (disease as any)
                                      ?.conduiteAr;
                                    const enConduite = (disease as any)
                                      ?.conduiteEn;

                                    const frTitle =
                                      (disease as any)?.fr || alert;
                                    const arTitle = (disease as any)?.ar;
                                    const enTitle = (disease as any)?.en;

                                    return (
                                      <div
                                        key={idx}
                                        className="bg-rose-100 border border-rose-300 rounded-2xl p-1.5 relative overflow-hidden group shadow-sm"
                                      >
                                        {/* Left Column: Pathologies inside Alerte medicale */}
                                        <div className="w-full bg-rose-50 rounded-xl p-4 border border-rose-200 shadow-sm flex flex-col gap-2.5">
                                          <div className="text-sm font-black text-rose-700 uppercase tracking-wider flex items-center gap-2 border-b border-rose-200/60 pb-2">
                                            <ClipboardList
                                              size={14}
                                              className="text-rose-600"
                                            />
                                            {lang === "ar"
                                              ? (arTitle || frTitle)
                                              : lang === "en"
                                                ? (enTitle || frTitle)
                                                : frTitle}
                                          </div>

                                          {lang === "fr" ? (
                                            /* Clean single-language presentation for French */
                                            <div className="space-y-1 py-1">
                                              <p className="text-sm font-bold text-rose-950 leading-relaxed whitespace-pre-wrap">
                                                {frConduite || "Aucune instruction spécifique enregistrée pour cette pathologie."}
                                              </p>
                                            </div>
                                          ) : lang === "en" ? (
                                            /* Clean single-language presentation for English */
                                            <div className="space-y-1 py-1">
                                              <p className="text-sm font-bold text-rose-950 leading-relaxed whitespace-pre-wrap">
                                                {enConduite || frConduite || "No specific instructions recorded for this condition."}
                                              </p>
                                            </div>
                                          ) : (
                                            /* Multi-lang presentation for other modes */
                                            <>
                                              {/* Arabic Conduite */}
                                              {arConduite && (
                                                <div className="space-y-1 text-right">
                                                  <span className="text-[8px] font-extrabold text-rose-400 uppercase tracking-widest block font-mono">
                                                    الاحتياطات المتبعة (العربية)
                                                  </span>
                                                  <p className="text-sm font-bold text-rose-950 leading-relaxed font-sans">
                                                    {arConduite}
                                                  </p>
                                                </div>
                                              )}

                                              {/* French Conduite */}
                                              {frConduite && (
                                                <div className="space-y-1">
                                                  <span className="text-[8px] font-extrabold text-rose-400 uppercase tracking-widest block font-mono">
                                                    CONDUITE À TENIR (FRANÇAIS)
                                                  </span>
                                                  <p className="text-sm font-bold text-rose-950 leading-relaxed">
                                                    {frConduite}
                                                  </p>
                                                </div>
                                              )}

                                              {/* English Conduite */}
                                              {enConduite && (
                                                <div className="space-y-1">
                                                  <span className="text-[8px] font-extrabold text-rose-400 uppercase tracking-widest block font-mono">
                                                    DIRECTIONS & PRECAUTIONS
                                                    (ENGLISH)
                                                  </span>
                                                  <p className="text-sm font-bold text-rose-950 leading-relaxed">
                                                    {enConduite}
                                                  </p>
                                                </div>
                                              )}

                                              {!arConduite &&
                                                !frConduite &&
                                                !enConduite && (
                                                  <p className="text-sm font-black text-rose-950 leading-relaxed whitespace-pre-wrap">
                                                    {lang === "ar"
                                                      ? "لا توجد تعليمات خاصة مسجلة لهذا المرض."
                                                      : "Aucune instruction spécifique enregistrée pour cette pathologie."}
                                                  </p>
                                                )}
                                            </>
                                          )}
                                        </div>
                                      </div>
                                    );
                                  },
                                )}
                              </div>
                            )}

                          {(!currentPatient.medicalAlerts ||
                            currentPatient.medicalAlerts.length === 0) &&
                            !currentPatient.currentMedication && (
                              <div className="flex flex-col items-center justify-center py-20 text-slate-300 gap-4">
                                <CheckCircle2 size={64} strokeWidth={1} />
                                <p className="font-black text-lg uppercase tracking-widest">
                                  {lang === "ar"
                                    ? "لا توجد تنبيهات طبية"
                                    : lang === "en"
                                      ? "No medical alerts"
                                      : "Aucune alerte médicale"}
                                </p>
                              </div>
                            )}
                        </div>
                      </div>
                    )}

                    {showDiseasesTable && (
                      <div className="bg-white rounded-2xl sm:rounded-[2.5rem] border-2 border-slate-100 overflow-hidden min-h-[500px] flex flex-col relative">
                        <div className="p-4 border-b-2 border-slate-100 flex items-center justify-between bg-slate-50">
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-inner border border-rose-100">
                              <AlertTriangle size={24} />
                            </div>
                            <div>
                              <h4 className="text-xl font-black text-slate-800 tracking-tight leading-none">
                                {lang === "ar"
                                  ? "قائمة الأمراض والسوابق الطبية"
                                  : lang === "en"
                                    ? "Diseases & Medical History Catalog"
                                    : "Catalogue des Maladies & Antécédents"}
                              </h4>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">
                                {lang === "ar"
                                  ? "حدد الأمراض التي يعاني منها المريض لإدراجها في ملفه"
                                  : lang === "en"
                                    ? "Select the patient's medical conditions"
                                    : "Sélectionnez les antécédents du patient"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => onOpenSettings?.()}
                              className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-indigo-500 hover:bg-indigo-50 rounded-xl transition-all shadow-sm active:scale-95 group"
                              title={
                                lang === "ar"
                                  ? "إعدادات الأمراض"
                                  : lang === "en"
                                    ? "Disease Settings"
                                    : "Paramètres des maladies"
                              }
                            >
                              <SlidersHorizontal
                                size={20}
                                className="group-hover:rotate-12 transition-transform"
                              />
                            </button>
                            <button
                              onClick={() => setShowDiseasesTable(false)}
                              className="w-10 h-10 flex items-center justify-center bg-white border border-slate-200 text-slate-400 hover:text-rose-600 rounded-xl transition-all shadow-sm active:scale-95"
                            >
                              <X size={20} />
                            </button>
                          </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-6 md:p-8 custom-scrollbar">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                            {(diseaseList.length > 0
                              ? diseaseList
                              : COMMON_DISEASES
                            )
                              .filter((d: any) => !d.hidden)
                              .map((disease, idx) => {
                                const label = disease.fr;
                                const currentRaw = isEditingPatient
                                  ? (medicalAlertsInput !== undefined
                                      ? medicalAlertsInput
                                      : Array.isArray(editPatientData.medicalAlerts)
                                      ? editPatientData.medicalAlerts.join(", ")
                                      : (editPatientData.medicalAlerts || ""))
                                  : (sidebarMedicalAlerts || currentPatient.medicalAlerts?.join(", ") || "");

                                const segments = currentRaw
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter((s) => s.length > 0);
                                const isSelected = segments.some(
                                  (s) =>
                                    s.toLowerCase() === label.toLowerCase() ||
                                    (disease.ar && s.toLowerCase() === disease.ar.toLowerCase()),
                                );

                                return (
                                  <motion.button
                                    key={`${disease.id || "disease"}-${idx}`}
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{
                                      opacity: 1,
                                      y: 0,
                                      transition: { delay: idx * 0.01 },
                                    }}
                                    whileHover={{ scale: 1.02, y: -2 }}
                                    whileTap={{ scale: 0.98 }}
                                    type="button"
                                    onClick={() => {
                                      let next: string[] = [];
                                      if (isSelected) {
                                        next = segments.filter(
                                          (s) =>
                                            s.toLowerCase() !== label.toLowerCase() &&
                                            (!disease.ar || s.toLowerCase() !== disease.ar.toLowerCase()),
                                        );
                                      } else {
                                        next = [...segments, label];
                                      }
                                      const nextStr = next.join(", ");
                                      setSidebarMedicalAlerts(nextStr);
                                      if (setMedicalAlertsInput) {
                                        setMedicalAlertsInput(nextStr);
                                      }
                                      setEditPatientData((prev) => ({
                                        ...prev,
                                        medicalAlerts: next,
                                      }));
                                      if (!isEditingPatient) {
                                        const updatedPat = {
                                          ...currentPatient,
                                          medicalAlerts: next,
                                        };
                                        setLocalPatient(updatedPat as any);
                                        onUpdatePatient?.(updatedPat as any);
                                        try {
                                          storage.updatePatient(updatedPat);
                                        } catch (err) {
                                          console.error("Save error:", err);
                                        }
                                      }
                                    }}
                                    className={`relative flex items-center gap-4 p-5 rounded-2xl transition-all duration-300 border-2 text-[11px] font-black uppercase tracking-wider min-h-[90px] shadow-sm ${
                                      isSelected
                                        ? "bg-rose-600 text-white border-rose-700 ring-4 ring-rose-50"
                                        : "bg-white text-slate-600 border-slate-100 hover:border-rose-100 hover:shadow-md"
                                    }`}
                                  >
                                    <div
                                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${isSelected ? "bg-white/20" : "bg-rose-50 shadow-inner"}`}
                                    >
                                      <AlertTriangle
                                        size={20}
                                        className={
                                          isSelected
                                            ? "text-white"
                                            : "text-rose-500"
                                        }
                                      />
                                    </div>
                                    <div className={`flex flex-col leading-tight ${isRtl ? "items-end text-right" : "items-start text-left"}`}>
                                      <span className="font-black">
                                        {lang === "ar"
                                          ? disease.ar || disease.fr
                                          : lang === "en"
                                            ? disease.en || disease.fr
                                            : disease.fr}
                                      </span>
                                      {lang === "fr" && disease.ar && (
                                        <span className="text-[9px] opacity-60 mt-0.5">
                                          {disease.ar}
                                        </span>
                                      )}
                                    </div>
                                    {isSelected && (
                                      <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-white text-rose-600 flex items-center justify-center shadow-lg border-2 border-rose-600">
                                        <Check size={12} strokeWidth={4} />
                                      </div>
                                    )}
                                  </motion.button>
                                );
                              })}
                          </div>
                        </div>

                        <div className="p-6 border-t border-slate-100 bg-slate-50 flex justify-center sticky bottom-0">
                          <button
                            onClick={() => {
                              setShowDiseasesTable(false);
                              setShowConduiteTable(false);
                              if (!isEditingPatient) {
                                const segments = sidebarMedicalAlerts
                                  .split(",")
                                  .map((s) => s.trim())
                                  .filter((s) => s.length > 0);
                                const updatedPat = {
                                  ...currentPatient,
                                  medicalAlerts: segments,
                                };
                                setLocalPatient(updatedPat as any);
                                onUpdatePatient?.(updatedPat as any);
                                try {
                                  storage.updatePatient(updatedPat);
                                } catch (err) {
                                  console.error("Save error:", err);
                                }
                              }
                            }}
                            className="px-12 py-3 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl hover:bg-black transition-all flex items-center justify-center gap-3 active:scale-95 cursor-pointer"
                          >
                            <Check size={18} strokeWidth={3} />
                            {lang === "ar"
                              ? "تأكيد الخيارات"
                              : lang === "en"
                                ? "Confirm Selection"
                                : "Confirmer les choix"}
                          </button>
                        </div>
                      </div>
                    )}

                    {isEditingPatient && (
                      <PatientEditDossier
                        isEditingPatient={isEditingPatient}
                        lang={lang}
                        customization={customization}
                        editPatientData={editPatientData}
                        setEditPatientData={setEditPatientData}
                        handleUpdatePatient={handleUpdatePatient}
                        shouldHideQuickActions={shouldHideQuickActions}
                        role={role}
                        medicalAlertsInput={medicalAlertsInput}
                        setMedicalAlertsInput={setMedicalAlertsInput}
                        onCancel={() => setIsEditingPatient(false)}
                        showDiseasesTable={showDiseasesTable}
                        setShowDiseasesTable={setShowDiseasesTable}
                        setShowConduiteTable={setShowConduiteTable}
                        onDeletePatient={executeDeletePatient}
                        diseaseList={diseaseList}
                        treatments={treatments}
                      />
                    )}

                    {!showConduiteTable &&
                      !showDiseasesTable &&
                      (isAddingTreatment && !isNewSessionPage ? (
                        /* OUR NEW DUAL COLUMN INLINE TREATMENT ENTRY GRID */
                        <div
                          className="bg-white rounded-[2.5rem] border-2 border-slate-200/85 shadow-2xl overflow-hidden flex flex-col md:flex-row h-auto md:h-[600px] w-full"
                          style={{ contentVisibility: "auto" }}
                        >
                          {/* Right side (1/3 width on desktop): Type d'acte, stacked vertically */}
                          <div className={`w-full md:w-1/3 border-b-2 md:border-b-0 md:border-l border-slate-200 bg-slate-50 p-6 flex flex-col overflow-y-auto no-scrollbar gap-2 ${isRtl ? "text-right" : "text-left"}`}>
                            <h3 className="text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4">
                              {lang === "ar"
                                ? "نوع العلاج"
                                : lang === "en"
                                  ? "Procedure Type"
                                  : "Type d'acte"}
                            </h3>
                            <div className="flex flex-col gap-2.5">
                              {(dentalActs && dentalActs.length > 0
                                ? dentalActs
                                : COMMON_DENTAL_ACTS || []
                              )
                                .filter((cat: any) => !hasStripeForCat(cat.id))
                                .map((cat: any, catIdx: number) => {
                                  const isSelected =
                                    selectedActCategory === cat.id;
                                  return (
                                    <button
                                      key={`${cat.id || "cat"}-${catIdx}`}
                                      type="button"
                                      onClick={() => {
                                        setSelectedActCategory(cat.id);
                                        setNewTreatment((prev) => ({
                                          ...prev,
                                          type:
                                            getActName?.(cat, lang as any) ||
                                            cat.fr,
                                          acte_realise: prev.acte_realise,
                                        }));
                                      }}
                                      className={`w-full p-4 rounded-xl border transition-all flex items-center justify-between ${isRtl ? "text-right" : "text-left"} font-black text-xs active:scale-95 group ${
                                        isSelected
                                          ? genderPalette.actActiveBtn
                                          : genderPalette.actIdleBtn
                                      }`}
                                    >
                                      <div className="flex items-center gap-3">
                                        <div
                                          className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-all ${isSelected ? "bg-white/20" : genderPalette.actIdleIconBg}`}
                                        >
                                          <Activity
                                            size={16}
                                            className={
                                              isSelected
                                                ? "text-white"
                                                : genderPalette.actIdleIconText
                                            }
                                          />
                                        </div>
                                        <span>
                                          {getActName?.(cat, lang as any) ||
                                            cat.fr}
                                        </span>
                                      </div>
                                      <ChevronRight
                                        size={16}
                                        className={`transition-transform duration-300 ${isSelected ? "translate-x-1" : "opacity-40"}`}
                                      />
                                    </button>
                                  );
                                })}
                            </div>
                          </div>

                          {/* Left side (2/3 width on desktop): Actes réalisés */}
                          <div className="w-full md:w-2/3 bg-white p-6 flex flex-col justify-between overflow-hidden">
                            <div className="flex-1 flex flex-col min-h-0 min-w-0">
                              <h3 className={`text-[10px] font-black uppercase text-slate-400 tracking-widest mb-4 ${isRtl ? "text-right" : "text-left"}`}>
                                {lang === "ar"
                                  ? "العلاج المنجز"
                                  : lang === "en"
                                    ? "Procedure Performed"
                                    : "Acte réalisé"}
                              </h3>

                              {!selectedActCategory ? (
                                <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-400">
                                  <div className="w-16 h-16 rounded-full bg-slate-50 flex items-center justify-center mb-3">
                                    <Activity
                                      size={24}
                                      className="text-slate-300"
                                    />
                                  </div>
                                  <p className="text-xs font-bold font-sans">
                                    {lang === "ar"
                                      ? "الرجاء اختيار نوع العلاج أولاً"
                                      : lang === "en"
                                        ? "Select a procedure type to begin"
                                        : "Sélectionnez un type d'acte à droite pour commencer"}
                                  </p>
                                </div>
                              ) : (
                                <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 mb-4 grid grid-cols-1 sm:grid-cols-2 gap-3 min-h-0">
                                  {(selectedActCategory === "orthodontie"
                                    ? DENTAL_ACT_SUB_OPTIONS["orthodontie"]
                                        ?.fr || []
                                    : subOptions &&
                                        subOptions[
                                          selectedActCategory || "soin_dentaire"
                                        ]
                                      ? subOptions[
                                          selectedActCategory || "soin_dentaire"
                                        ].fr || []
                                      : DENTAL_ACT_SUB_OPTIONS[
                                          selectedActCategory || "soin_dentaire"
                                        ]?.fr || []
                                  )
                                    .filter((sub: any) => !sub.hidden && sub.label !== "Dent de sagesse")
                                    .map((sub: any, idx: number) => {
                                      const isSelected =
                                        newTreatment.acte_realise === sub.label;
                                      const isChirurgieCategory =
                                        selectedActCategory === "chirurgie";
                                      const isOrthodontieCategory =
                                        selectedActCategory === "orthodontie";

                                      let teethToShow: string[] = [];
                                      if (isChirurgieCategory || isOrthodontieCategory) {
                                        if (sub.label === "Dent de sagesse") {
                                          teethToShow = ["18", "28", "38", "48"];
                                        } else if (sub.label === "Extraction dent lactéale" || sub.label === "apperiel amovible" || sub.label === "Appareil amovible" || sub.label === "appareil amovible") {
                                          teethToShow = [
                                            "55", "54", "53", "52", "51",
                                            "61", "62", "63", "64", "65",
                                            "75", "74", "73", "72", "71",
                                            "81", "82", "83", "84", "85"
                                          ];
                                        } else {
                                          teethToShow = [
                                            "18", "17", "16", "15", "14", "13", "12", "11",
                                            "21", "22", "23", "24", "25", "26", "27", "28",
                                            "48", "47", "46", "45", "44", "43", "42", "41",
                                            "31", "32", "33", "34", "35", "36", "37", "38"
                                          ];
                                        }
                                      }

                                      if (isChirurgieCategory || isOrthodontieCategory) {
                                        return (
                                          <div
                                            key={idx}
                                            className={`rounded-3xl border-2 transition-all duration-300 flex flex-col overflow-hidden bg-white ${
                                              isSelected
                                                ? "border-indigo-600 shadow-xl"
                                                : "border-slate-100 hover:border-indigo-200 hover:shadow-md"
                                            }`}
                                          >
                                            {/* Header standard cliquable pour activer / désactiver l'acte */}
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setNewTreatment((prev) => {
                                                  const isCurrent = prev.acte_realise === sub.label;
                                                  return {
                                                    ...prev,
                                                    acte_realise: isCurrent ? "" : sub.label,
                                                    price: isCurrent ? 0 : (sub.price || prev.price || 0),
                                                    globalEstimatedPrice: isCurrent ? 0 : (sub.price || prev.globalEstimatedPrice || 0),
                                                    toothNumber: isCurrent ? [] : (prev.toothNumber || [])
                                                  };
                                                });
                                              }}
                                              className={`w-full p-4 flex items-center justify-between gap-3 text-right active:scale-[0.99] transition-all cursor-pointer ${
                                                isSelected ? "bg-indigo-600 text-white font-bold" : "bg-white text-slate-800"
                                              }`}
                                            >
                                              <div className="flex items-center gap-3">
                                                <div
                                                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                                                    isSelected ? "bg-white/20" : "bg-indigo-50"
                                                  }`}
                                                >
                                                  <CheckCircle
                                                    size={20}
                                                    className={isSelected ? "text-white" : "text-indigo-500"}
                                                  />
                                                </div>
                                                <span className="text-xs font-black truncate uppercase tracking-wider">
                                                  {getTranslatedActName?.(sub.label) || sub.label}
                                                </span>
                                              </div>
                                              {/* Badge indiquant le nombre de dents sélectionnées */}
                                              {isSelected && newTreatment.toothNumber && newTreatment.toothNumber.length > 0 && (
                                                <span className="bg-white text-indigo-700 text-[10px] font-black px-2.5 py-1 rounded-full shadow-sm">
                                                  {newTreatment.toothNumber.length}{" "}
                                                  {lang === "ar"
                                                    ? "أسنان"
                                                    : lang === "en"
                                                      ? newTreatment.toothNumber.length === 1
                                                        ? "tooth"
                                                        : "teeth"
                                                      : "dent(s)"}
                                                </span>
                                              )}
                                            </button>

                                            {/* Compartiment rétractable de sélection des dents */}
                                            <AnimatePresence initial={false}>
                                              {isSelected && false && !([
                                                "alvéolectomie",
                                                "alvelectomie",
                                                "exérèse de kyste",
                                                "exerese de kyste",
                                                "exérèse de fibrome",
                                                "exerese de fibrome",
                                                "frénulectomie",
                                                "frenulectomie",
                                                "frénectomie",
                                                "frenectomie",
                                                "gingivectomie",
                                                "régularisation osseuse",
                                                "regularisation osseuse",
                                                "résection apicale",
                                                "resection apicale",
                                                "suture"
                                              ].includes(sub.label.toLowerCase())) && (
                                                <motion.div
                                                  initial={{ height: 0, opacity: 0 }}
                                                  animate={{ height: "auto", opacity: 1 }}
                                                  exit={{ height: 0, opacity: 0 }}
                                                  transition={{ duration: 0.25, ease: "easeInOut" }}
                                                  className="border-t border-slate-105 bg-slate-50/70 p-4 flex flex-col gap-3 w-full"
                                                >
                                                  {/* Note d'information pour extraction simple */}
                                                  {sub.label === "Extraction simple" && (
                                                    <div className="bg-rose-50 text-rose-700 text-[10px] font-black px-4 py-2.5 rounded-2xl flex items-center justify-between border border-rose-200">
                                                      <span>
                                                        {lang === "ar"
                                                          ? "أضراس العقل: 18، 28، 38، 48"
                                                          : lang === "en"
                                                            ? "Wisdom teeth: 18, 28, 38, 48"
                                                            : "Dents de sagesse : 18, 28, 38, 48"}
                                                      </span>
                                                      <span className="text-[9px] bg-rose-600 text-white px-2 py-0.5 rounded-full font-bold uppercase">
                                                        {lang === "ar"
                                                          ? "العقل"
                                                          : lang === "en"
                                                            ? "Wisdom"
                                                            : "Sagesse"}
                                                      </span>
                                                    </div>
                                                  )}

                                                  {(() => {
                                                    const isNoTeethByDefaultAct = [
                                                      "alvéolectomie",
                                                      "exérèse de kyste",
                                                      "exérèse de fibrome",
                                                      "exerese de fibrome",
                                                      "frénulectomie",
                                                      "frenulectomie",
                                                      "frénectomie",
                                                      "frenectomie",
                                                      "gingivectomie",
                                                      "régularisation osseuse",
                                                      "regularisation osseuse",
                                                      "résection apicale",
                                                      "resection apicale",
                                                      "suture"
                                                    ].includes(sub.label.toLowerCase());

                                                    if (isNoTeethByDefaultAct && !forceShowSurgicalTeeth[sub.label]) {
                                                      return (
                                                        <div className="flex flex-col items-center justify-center p-3 text-center bg-white border border-slate-100 rounded-2xl shadow-xs">
                                                          <span className="text-xs text-slate-500 font-medium mb-2">
                                                            {lang === "ar"
                                                              ? "هذا الإجراء عام (بدون تحديد أسنان)"
                                                              : lang === "en"
                                                                ? "This procedure is applied generally (without specifying teeth)"
                                                                : "Cet acte est appliqué de manière générale (sans spécifier de dents)"}
                                                          </span>
                                                          <button
                                                            type="button"
                                                            onClick={(e) => {
                                                              e.stopPropagation();
                                                              setForceShowSurgicalTeeth((prevVal) => ({
                                                                ...prevVal,
                                                                [sub.label]: true
                                                              }));
                                                            }}
                                                            className="px-3.5 py-1.5 bg-[#EAF5F4] text-[#0C615A] hover:bg-[#0C615A] hover:text-white rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer border border-[#BDE0DD]/60 flex items-center gap-1.5 shadow-2xs"
                                                          >
                                                            <Plus size={14} />
                                                            <span>
                                                              {lang === "ar"
                                                                ? "ربط بأسنان محددة (اختياري)"
                                                                : lang === "en"
                                                                  ? "Link to specific teeth (Optional)"
                                                                  : "Associer à des dents (Optionnel)"}
                                                            </span>
                                                          </button>
                                                        </div>
                                                      );
                                                    }

                                                    return (
                                                      <div className={`flex flex-col gap-2.5 ${isRtl ? "text-right" : "text-left"} font-sans`} style={{ direction: isRtl ? "rtl" : "ltr" }}>
                                                        <div className="flex justify-between items-center mb-1">
                                                          <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                                                            {lang === "ar"
                                                              ? "اختر الأسنان :"
                                                              : lang === "en"
                                                                ? "Select teeth:"
                                                                : "Sélectionner les dents :"}
                                                          </span>
                                                          {isNoTeethByDefaultAct && (
                                                            <button
                                                              type="button"
                                                              onClick={(e) => {
                                                                e.stopPropagation();
                                                                setForceShowSurgicalTeeth((prevVal) => ({
                                                                  ...prevVal,
                                                                  [sub.label]: false
                                                                }));
                                                                setNewTreatment((prevVal) => ({
                                                                  ...prevVal,
                                                                  toothNumber: []
                                                                }));
                                                              }}
                                                              className="text-[10px] text-rose-600 hover:text-rose-800 font-bold transition-all cursor-pointer"
                                                            >
                                                              {lang === "ar"
                                                                ? "إلغاء تحديد الأسنان"
                                                                : lang === "en"
                                                                  ? "Unlink teeth"
                                                                  : "Désassocier les dents"}
                                                            </button>
                                                          )}
                                                        </div>

                                                        {/* Double Jaw Layout anatomique */}
                                                        <div className="space-y-4">
                                                          {/* Mâchoire Supérieure (Maxillaire) */}
                                                          {teethToShow.length > 4 ? (
                                                            <div className="space-y-1 bg-white/60 p-2 rounded-2xl border border-slate-100">
                                                              <span className="text-[9px] font-extrabold text-slate-400 block text-center uppercase tracking-widest">
                                                                {lang === "ar"
                                                                  ? "الفك العلوي"
                                                                  : lang === "en"
                                                                    ? "Maxilla (Upper)"
                                                                    : "Maxillaire (Haut)"}
                                                              </span>
                                                              <div className="flex flex-wrap gap-1 justify-center">
                                                                {teethToShow.slice(0, teethToShow.length / 2).map((tooth, tIdx) => {
                                                                  const isToothSelected = newTreatment.toothNumber?.includes(tooth);
                                                                  const isLacteal = ["55", "54", "53", "52", "51", "61", "62", "63", "64", "65", "75", "74", "73", "72", "71", "81", "82", "83", "84", "85"].includes(tooth);
                                                                  return (
                                                                    <button
                                                                      key={`top-t-${tooth}-${tIdx}`}
                                                                      type="button"
                                                                      onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setNewTreatment((prev) => {
                                                                          let currentTeeth = [...(prev.toothNumber || [])];
                                                                          if (currentTeeth.includes(tooth)) {
                                                                            currentTeeth = currentTeeth.filter((t) => t !== tooth);
                                                                          } else {
                                                                            currentTeeth.push(tooth);
                                                                          }
                                                                          return { ...prev, toothNumber: currentTeeth };
                                                                        });
                                                                      }}
                                                                      className={`w-7 h-7 flex items-center justify-center text-[10px] rounded-lg font-black border transition-all active:scale-95 cursor-pointer ${
                                                                        isToothSelected
                                                                          ? isLacteal
                                                                            ? "bg-orange-500 border-orange-500 text-white shadow shadow-orange-500/30"
                                                                            : "bg-rose-600 border-rose-600 text-white shadow shadow-rose-600/30"
                                                                          : "bg-white border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/20"
                                                                      }`}
                                                                    >
                                                                      {tooth}
                                                                    </button>
                                                                  );
                                                                })}
                                                              </div>
                                                            </div>
                                                          ) : null}

                                                      {/* Mâchoire Inférieure (Mandibulaire) */}
                                                      {teethToShow.length > 4 ? (
                                                        <div className="space-y-1 bg-white/60 p-2 rounded-2xl border border-slate-100">
                                                          <span className="text-[9px] font-extrabold text-slate-400 block text-center uppercase tracking-widest">
                                                            {lang === "ar"
                                                              ? "الفك السفلي"
                                                              : lang === "en"
                                                                ? "Mandible (Lower)"
                                                                : "Mandibulaire (Bas)"}
                                                          </span>
                                                          <div className="flex flex-wrap gap-1 justify-center">
                                                            {teethToShow.slice(teethToShow.length / 2).map((tooth, tIdx) => {
                                                              const isToothSelected = newTreatment.toothNumber?.includes(tooth);
                                                              const isLacteal = ["55", "54", "53", "52", "51", "61", "62", "63", "64", "65", "75", "74", "73", "72", "71", "81", "82", "83", "84", "85"].includes(tooth);
                                                              return (
                                                                <button
                                                                  key={`bot-t-${tooth}-${tIdx}`}
                                                                  type="button"
                                                                  onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setNewTreatment((prev) => {
                                                                      let currentTeeth = [...(prev.toothNumber || [])];
                                                                      if (currentTeeth.includes(tooth)) {
                                                                        currentTeeth = currentTeeth.filter((t) => t !== tooth);
                                                                      } else {
                                                                        currentTeeth.push(tooth);
                                                                      }
                                                                      return { ...prev, toothNumber: currentTeeth };
                                                                    });
                                                                  }}
                                                                  className={`w-7 h-7 flex items-center justify-center text-[10px] rounded-lg font-black border transition-all active:scale-95 cursor-pointer ${
                                                                    isToothSelected
                                                                      ? isLacteal
                                                                        ? "bg-orange-500 border-orange-500 text-white shadow shadow-orange-500/30"
                                                                        : "bg-rose-600 border-rose-600 text-white shadow shadow-rose-600/30"
                                                                      : "bg-white border-slate-200 text-slate-700 hover:border-indigo-400 hover:bg-indigo-50/20"
                                                                  }`}
                                                                >
                                                                  {tooth}
                                                                </button>
                                                              );
                                                            })}
                                                          </div>
                                                        </div>
                                                      ) : (
                                                        <div className="flex flex-wrap gap-1.5 justify-center bg-white/60 p-3 rounded-2xl border border-slate-100">
                                                          {teethToShow.map((tooth, tIdx) => {
                                                            const isToothSelected = newTreatment.toothNumber?.includes(tooth);
                                                            return (
                                                              <button
                                                                key={`flat-t-${tooth}-${tIdx}`}
                                                                type="button"
                                                                onClick={(e) => {
                                                                  e.stopPropagation();
                                                                  setNewTreatment((prev) => {
                                                                    let currentTeeth = [...(prev.toothNumber || [])];
                                                                    if (currentTeeth.includes(tooth)) {
                                                                      currentTeeth = currentTeeth.filter((t) => t !== tooth);
                                                                    } else {
                                                                      currentTeeth.push(tooth);
                                                                    }
                                                                    return { ...prev, toothNumber: currentTeeth };
                                                                  });
                                                                }}
                                                                className={`w-9 h-9 flex items-center justify-center text-[11px] rounded-lg font-black border transition-all active:scale-95 cursor-pointer ${
                                                                  isToothSelected
                                                                    ? "bg-rose-600 border-rose-600 text-white shadow shadow-rose-600/30"
                                                                    : "bg-white border-slate-200 text-slate-705 hover:border-indigo-400 hover:bg-indigo-50/20"
                                                                }`}
                                                              >
                                                                {tooth}
                                                              </button>
                                                            );
                                                          })}
                                                        </div>
                                                      )}
                                                    </div>
                                                   </div>
                                                  );
                                                 })()}
                                                </motion.div>
                                              )}
                                            </AnimatePresence>
                                          </div>
                                        );
                                      }

                                      return (
                                        <button
                                          key={idx}
                                          type="button"
                                          onClick={() => {
                                            if (
                                              sub.label.toLowerCase().includes("obturation") ||
                                              sub.label.toLowerCase().includes("composite")
                                            ) {
                                              setChirurgieModalCategory("Soin dentaire");
                                              setInitialToothForChirurgieModal((newTreatment.toothNumber || []).join(", "));
                                              setInitialActeForChirurgieModal(sub.label);
                                              setEditingTreatmentForChirurgieModal(null);
                                              setIsChirurgieAddFormOpen(true);
                                              return;
                                            }
                                            setNewTreatment((prev) => ({
                                              ...prev,
                                              acte_realise: sub.label,
                                              price:
                                                sub.price || prev.price || 0,
                                              globalEstimatedPrice:
                                                sub.price ||
                                                prev.globalEstimatedPrice ||
                                                0,
                                            }));
                                          }}
                                          className={`p-4 rounded-xl border-2 transition-all flex items-center gap-3 text-right group active:scale-95 ${
                                            isSelected
                                              ? "bg-indigo-600 border-indigo-600 text-white shadow-xl scale-[1.02]"
                                              : "bg-white border-slate-100 text-slate-800 hover:border-indigo-200 hover:bg-slate-50"
                                          }`}
                                        >
                                          <div
                                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${isSelected ? "bg-white/20" : "bg-indigo-50"}`}
                                          >
                                            <CheckCircle
                                              size={18}
                                              className={
                                                isSelected
                                                  ? "text-white"
                                                  : "text-indigo-500"
                                              }
                                            />
                                          </div>
                                          <span className="text-xs font-black truncate">
                                            {getTranslatedActName?.(
                                              sub.label,
                                            ) || sub.label}
                                          </span>
                                        </button>
                                      );
                                    })}
                                </div>
                              )}
                            </div>

                            {/* Pricing Form & Actions (Saves or Cancels) */}
                            <div className="border-t border-slate-100 pt-4 mt-auto">
                              {newTreatment.acte_realise && (
                                <div
                                  className={`bg-slate-50/50 p-4 rounded-2xl border border-slate-150 mb-4 flex flex-col sm:flex-row gap-4 items-center justify-between ${isRtl ? "text-right" : "text-left"}`}
                                  style={{ direction: isRtl ? "rtl" : "ltr" }}
                                >
                                  <div className="min-w-0 flex-1">
                                    <span className="text-[9.5px] font-black text-rose-500 uppercase tracking-widest block mb-1">
                                      {lang === "ar"
                                        ? "العلاج المختار"
                                        : lang === "en"
                                          ? "Selected Procedure"
                                          : "Acte sélectionné"}
                                    </span>
                                    <p className="text-sm font-black text-slate-850 truncate">
                                      {getTranslatedActName?.(
                                        newTreatment.acte_realise,
                                      ) || newTreatment.acte_realise}
                                    </p>
                                  </div>

                                  <div className="flex flex-row gap-4 items-center shrink-0 w-full sm:w-auto">
                                    {/* Price global */}
                                    <div className="space-y-1 w-24">
                                      <label className="text-[9px] font-black text-slate-400 block">
                                        {lang === "ar"
                                          ? "سعر العلاج"
                                          : lang === "en"
                                            ? "Price"
                                            : "Tarif"}
                                      </label>
                                      <input
                                        type="number"
                                        value={newTreatment.price || ""}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setNewTreatment((prev) => ({
                                            ...prev,
                                            price: val,
                                            globalEstimatedPrice: val,
                                          }));
                                        }}
                                        className="w-full bg-white border border-slate-200 font-bold text-xs text-center py-1.5 px-2 rounded-xl text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none"
                                        placeholder="0"
                                      />
                                    </div>

                                    {/* Paid / Versement */}
                                    <div className="space-y-1 w-24">
                                      <label className="text-[9px] font-black text-slate-400 block">
                                        {lang === "ar"
                                          ? "المدفوع"
                                          : lang === "en"
                                            ? "Paid"
                                            : "Versé"}
                                      </label>
                                      <input
                                        type="number"
                                        value={newTreatment.paid || ""}
                                        onChange={(e) => {
                                          const val = Number(e.target.value);
                                          setNewTreatment((prev) => ({
                                            ...prev,
                                            paid: val,
                                          }));
                                        }}
                                        className="w-full bg-white border border-slate-200 font-bold text-xs text-center py-1.5 px-2 rounded-xl text-slate-900 focus:ring-1 focus:ring-indigo-500 outline-none"
                                        placeholder="0"
                                      />
                                    </div>
                                  </div>
                                </div>
                              )}

                              {promptWorkspacePerformingDoctor && (
                                <PerformingDoctorSelector
                                  patientDoctor={currentPatient?.doctor}
                                  patientDoctorId={currentPatient?.doctorId}
                                  value={selectedWorkspacePerformingDoctor}
                                  onChange={(doc) => {
                                    setSelectedWorkspacePerformingDoctor(doc);
                                    setWorkspaceDoctorError("");
                                  }}
                                  lockedDoctorName={lockedDoctorName}
                                  role={role}
                                  error={workspaceDoctorError}
                                  compact
                                  className="mb-3"
                                />
                              )}

                              <div className="flex gap-3 justify-end flex-row-reverse">
                                <button
                                  onClick={() => handleAddTreatment()}
                                  disabled={
                                    isSubmittingTreatment ||
                                    !newTreatment.type ||
                                    !newTreatment.acte_realise
                                  }
                                  className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all active:scale-95 shadow-md ${
                                    isSubmittingTreatment ||
                                    !newTreatment.type ||
                                    !newTreatment.acte_realise
                                      ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                                      : genderPalette.actSaveBtn
                                  }`}
                                >
                                  {isSubmittingTreatment && (
                                    <Loader2
                                      size={14}
                                      className="animate-spin"
                                    />
                                  )}
                                  <span>
                                    {lang === "ar"
                                      ? "حفظ العلاج"
                                      : lang === "en"
                                        ? "Save"
                                        : "Enregistrer"}
                                  </span>
                                </button>

                                <button
                                  onClick={() => {
                                    setIsAddingTreatment(false);
                                    setNewTreatment({
                                      type: "",
                                      price: 0,
                                      paid: 0,
                                      date: new Date().toISOString(),
                                      toothNumber: [],
                                      description: "",
                                      observation: "",
                                      acte_realise: "",
                                      globalEstimatedPrice: 0,
                                      cavityData: { locations: [], depth: "" },
                                    });
                                  }}
                                  className="px-6 py-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl font-black text-xs uppercase tracking-wider transition-all"
                                >
                                  <span>
                                    {lang === "ar"
                                      ? "إلغاء"
                                      : lang === "en"
                                        ? "Cancel"
                                        : "Annuler"}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      ) : activeDossierTab === "appointments" ? (
                        <div
                          className={`bg-white rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border-2 border-slate-200`}
                          style={{ backgroundColor: '#ffffff' }}
                        >
                          <div className="bg-white rounded-2xl sm:rounded-[2.5rem] border-2 border-slate-100 overflow-hidden min-h-[700px] flex flex-col relative">
                            <div className="absolute top-6 left-6 z-10 flex items-center gap-3">
                              <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center shadow-inner border border-emerald-100">
                                <CalendarDays size={20} />
                              </div>
                              <div>
                                <h4 className="text-lg font-black text-slate-800 tracking-tight leading-none">
                                  {lang === "ar"
                                    ? "الأجندة الكاملة"
                                    : lang === "en"
                                      ? "Full Schedule"
                                      : "Agenda Complet"}
                                </h4>
                              </div>
                            </div>

                            <CalendarView
                              appointments={
                                lockedDoctorName
                                  ? (propAppointments || []).filter((app) => {
                                      const linkedPat = patients.find(
                                        (pt) => String(pt.id) === String(app.patientId)
                                      );
                                      return matchesDoctorFilter(
                                        app.doctor,
                                        lockedDoctorName,
                                        linkedPat?.doctor
                                      );
                                    })
                                  : propAppointments || []
                              }
                              patients={patients}
                              onAddAppointment={
                                onAddAppointment || (() => {})
                              }
                              onUpdateAppointment={
                                onUpdateAppointment || (() => {})
                              }
                              onDeleteAppointment={onDeleteAppointment}
                              onSelectPatient={onNavigateToPatient}
                              onClose={() =>
                                setActiveDossierTab("odontogram")
                              }
                              lang={(lang as any) || "fr"}
                              initialPatient={{
                                id: String(patient.id),
                                name: patient.full_name,
                              }}
                              calendarMode={
                                settings.interfaceConfig?.doctor
                                  ?.calendarMode || "mixed"
                              }
                              lockedDoctorName={lockedDoctorName}
                              showDoctorBadge={role === "doctor" && !lockedDoctorName}
                              initialReason={selectedAgendaTabReason}
                              explicitDoctorName={selectedAgendaTabDoctor}
                              doctorFilterPersistKey={lockedDoctorName ? null : (role === "doctor" ? "doctor_principal" : "nurse")}
                              defaultDoctorName={
                                selectedAgendaTabDoctor ||
                                (role === "doctor"
                                  ? lockedDoctorName ||
                                    performingDoctorInfo?.doctor ||
                                    registeredDoctors.find(
                                      (d) => d.visible !== false && d.isPrimary && !String(d.id).startsWith("sim-")
                                    )?.name ||
                                    registeredDoctors.find((d) => d.visible !== false && d.isPrimary)?.name ||
                                    publicDoctors.find((d) => d.isPrimary)?.name ||
                                    registeredDoctors.find((d) => d.visible !== false && !String(d.id).startsWith("sim-"))
                                      ?.name ||
                                    doctorOptions[0]?.name ||
                                    "Dr. Bencherki"
                                  : null)
                              }
                            />
                          </div>
                        </div>
                      ) : activeDossierTab === "prescriptions" ? (
                        <PatientPrescriptionsModal
                          inline
                          patient={patient}
                          prescriptions={patientPrescriptions}
                          onClose={() => setActiveDossierTab("odontogram")}
                          onAddOrdonnance={() => {
                            closeAllSections();
                            setIsPrescriptionMode(true);
                            setActiveDossierTab("odontogram");
                          }}
                          onDeletePrescription={handleDeletePrescription}
                          settings={settings}
                          lang={lang}
                        />
                      ) : activeDossierTab === "credit" ? (
                        <PatientCreditPanel
                          inline
                          creditItems={patientCreditSummary.items}
                          totalCredit={patientCreditSummary.totalCredit}
                          totalAmount={totalAmount}
                          totalPaid={totalPaid}
                          patientName={currentPatient.full_name}
                          patientDoctor={currentPatient.doctor}
                          patientDoctorId={currentPatient.doctorId}
                          isExternalModalOpen={isChirurgieAddFormOpen}
                          lang={lang}
                          onClose={() => setActiveDossierTab("odontogram")}
                          onAddCreditPayment={handleCreditVersement}
                          onEditTreatment={(t) => {
                            setChirurgieModalCategory("Soin dentaire");
                            setInitialToothForChirurgieModal("");
                            setInitialActeForChirurgieModal("");
                            setEditingTreatmentForChirurgieModal(t);
                            setIsChirurgieAddFormOpen(true);
                          }}
                        />
                      ) : (
                        <PatientOdontogramView
                          patient={currentPatient}
                          treatments={treatments}
                          lang={lang}
                          storage={storage}
                          onClose={onBack}
                          onUpdatePatient={(updated) => {
                            setLocalPatient(updated);
                            onUpdatePatient?.(updated);
                          }}
                          onAddActForTooth={(
                            tooth,
                            category = "Soin dentaire",
                            defaultAct = "",
                            options
                          ) => {
                            setChirurgieModalCategory(
                              category === "Chirurgie"
                                ? "Chirurgie"
                                : category === "Parodontologie"
                                ? "Parodontologie"
                                : category === "Autre acte général"
                                ? "Autre acte général"
                                : "Soin dentaire"
                            );
                            setInitialToothForChirurgieModal(tooth);
                            setInitialActeForChirurgieModal(
                              defaultAct ||
                                (category === "Parodontologie"
                                  ? "Détartrage et polissage"
                                  : "")
                            );
                            setTargetGroupIdForChirurgieModal(options?.groupId || "");
                            setForceNewGroupForChirurgieModal(Boolean(options?.forceNewGroup));
                            setEditingTreatmentForChirurgieModal(null);
                            setIsChirurgieAddFormOpen(true);
                          }}
                          onAddActsForMultipleTeeth={(teeth) => {
                            const cleaned = teeth.map((t) => String(t).trim()).filter(Boolean);
                            if (cleaned.length === 0) return;
                            if (cleaned.length === 1) {
                              setChirurgieModalCategory("Soin dentaire");
                              setInitialToothForChirurgieModal(cleaned[0]);
                              setInitialActeForChirurgieModal("");
                              setTargetGroupIdForChirurgieModal("");
                              setForceNewGroupForChirurgieModal(false);
                              setEditingTreatmentForChirurgieModal(null);
                              setIsChirurgieAddFormOpen(true);
                              return;
                            }
                            setIsChirurgieAddFormOpen(false);
                            setMultiToothAddList(cleaned);
                          }}
                          initialSelectedTooth={restoredOdontogramTooth}
                          initialSelectedToothSeq={restoredOdontogramToothSeq}
                          onAddOrdonnance={(tooth) => {
                            closeAllSections();
                            setOrdonnanceTargetTooth(tooth || null);
                            setRestoredOdontogramTooth(tooth || null);
                            setIsPrescriptionMode(true);
                            setActiveDossierTab("odontogram");
                          }}
                          onSelectOtherSpecialty={(specialty, subType) => {
                            setShowPrintOptions(false);
                            setIsWaitingConfirmOpen(false);
                            setIsEditingPatient(false);
                            setShowDiseasesTable(false);
                            setShowConduiteTable(false);
                            setIsAddingTreatment(false);
                            setIsPrescriptionMode(false);
                            setIsRadioMode(false);
                            setIsAnalyseMode(false);
                            setIsOrientationMode(false);
                            setIsCertificatMode(false);
                            setIsAbsenceMode(false);
                            setSelectedOdontogramTooth(null);
                            if (specialty === "Prothèse" && subType) {
                              setInitialProtheseTab(subType);
                              setInitialProtheseTabSeq((prev) => prev + 1);
                            } else {
                              setInitialProtheseTab(null);
                            }
                            const tabMap: Record<
                              "Prothèse" | "Esthétique" | "Parodontologie" | "Orthodontie" | "Autre acte général",
                              "prothese" | "esthetique" | "parodontologie" | "orthodontie" | "autreActeGeneral"
                            > = {
                              Prothèse: "prothese",
                              Esthétique: "esthetique",
                              Parodontologie: "parodontologie",
                              Orthodontie: "orthodontie",
                              "Autre acte général": "autreActeGeneral",
                            };
                            setActiveDossierTab(tabMap[specialty]);
                          }}
                          specialtyCounts={{
                            soinsDentaireEtExo: soinsDentaireEtExoTreatments.length,
                            prothese: protheseTreatments.length,
                            esthetique: esthetiqueTreatments.length,
                            parodontologie: parodontologieTreatments.length,
                            orthodontie: orthodontieTreatments.length,
                            autreActeGeneral: autreActeGeneralTreatments.length,
                            hasSavedOdfDossier,
                          }}
                          onUpdateTreatment={handleChirurgieUpdateTreatment}
                          onDeleteTreatment={handleChirurgieDeleteTreatment}
                          onSelectedToothChange={setSelectedOdontogramTooth}
                          showAllDetails={showAllDetails}
                          onShowAllDetailsChange={(nextVal) => {
                            setShowAllDetails(nextVal);
                            if (nextVal) {
                              setRestoredOdontogramTooth(null);
                            }
                          }}
                          isExternalModalOpen={isChirurgieAddFormOpen || multiToothAddList.length > 0}
                          isMobileOpen={isMobileOdontogramOpen}
                          onCloseMobile={() => setIsMobileOdontogramOpen(false)}
                          headerCenterSlot={renderOdontogramHeaderRightControls()}
                          lockedDoctorName={lockedDoctorName}
                          role={role}
                        />
                      ))}
                  </div>
                )}
              </>
            )}

            {/* Barre des spécialités intégrée dans le flux normal de la page sous l'odontogramme (Desktop uniquement) */}
            {shouldShowSpecialtyButtons && (
              <div
                dir="ltr"
                className="hidden md:block w-full select-none print:hidden"
              >
                <div className="w-full flex flex-wrap items-end justify-center gap-3">
                  {renderSpecialtyButtons("desktop")}
                </div>
              </div>
            )}

            {/* Summary Cards with Financial Logger - Removed as requested by user */}
          </>
        )}
      </div>

      {activeDossierTab === "orthodontie" && (
        <PatientOrthodontieFullView
          patient={currentPatient}
          treatments={orthodontieTreatments}
          allTreatments={treatments}
          storage={storage}
          lang={lang}
          appointments={propAppointments || []}
          onAddAppointment={onAddAppointment}
          isModalOpen={isChirurgieAddFormOpen}
          isHidden={isOverlayHidden}
          lockedDoctorName={lockedDoctorName}
          role={role}
          onClose={() => setActiveDossierTab("odontogram")}
          onMinimize={onMinimize}
          onSaveDossier={async (odfDossier, options?: { silent?: boolean }) => {
            if (!String(currentPatient.id).startsWith("sim-")) {
              const res = await fetch(`/api/patients/${currentPatient.id}/odf-dossier`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ odfDossier }),
              });
              if (!res.ok) {
                setSuccessToast?.({
                  show: true,
                  message:
                    lang === "ar"
                      ? "خطأ أثناء حفظ ملف تقويم الأسنان"
                      : lang === "en"
                        ? "Error saving orthodontic record"
                        : "Erreur lors de l'enregistrement du dossier ODF",
                  type: "error",
                });
                throw new Error(`HTTP ${res.status}`);
              }
            }
            const updatedPatient = { ...currentPatient, odfDossier };
            setLocalPatient(updatedPatient);
            onUpdatePatient?.(updatedPatient);
            if (!options?.silent) {
              setSuccessToast?.({
                show: true,
                message:
                  lang === "ar"
                    ? "تم حفظ ملف مريض تقويم الأسنان بنجاح"
                    : lang === "en"
                      ? "Orthodontic patient record saved successfully"
                      : "Dossier malade ODF enregistré avec succès",
                type: "success",
              });
            }
          }}
          onUpdateProfilePhoto={async (photoUrl) => {
            const nextPhotoUrl = photoUrl ? photoUrl : undefined;
            const nextPatient: Patient = {
              ...currentPatient,
              photo_url: nextPhotoUrl,
            };
            if (storage?.updatePatient && !String(currentPatient.id).startsWith("sim-")) {
              const saved = await storage.updatePatient(nextPatient);
              const merged: Patient = {
                ...nextPatient,
                ...saved,
                photo_url: nextPhotoUrl ? saved?.photo_url || nextPhotoUrl : undefined,
              };
              setLocalPatient(merged);
              onUpdatePatient?.(merged);
            } else {
              setLocalPatient(nextPatient);
              onUpdatePatient?.(nextPatient);
            }
            setSuccessToast?.({
              show: true,
              message: nextPhotoUrl
                ? "Photo de profil mise à jour avec succès"
                : "Photo de profil supprimée",
              type: "success",
            });
          }}
          onAddAct={() => {
            setChirurgieModalCategory("Orthodontie");
            setInitialToothForChirurgieModal("");
            setInitialActeForChirurgieModal("");
            setEditingTreatmentForChirurgieModal(null);
            setIsChirurgieAddFormOpen(true);
          }}
          onEditTreatment={(t) => {
            setChirurgieModalCategory("Orthodontie");
            setInitialToothForChirurgieModal("");
            setInitialActeForChirurgieModal("");
            setEditingTreatmentForChirurgieModal(t);
            setIsChirurgieAddFormOpen(true);
          }}
        />
      )}

      {(activeDossierTab === "parodontologie" ||
        activeDossierTab === "prothese" ||
        activeDossierTab === "esthetique" ||
        activeDossierTab === "autreActeGeneral") && (() => {
        const specialtyConfigMap = {
          parodontologie: {
            specialty: "Parodontologie" as const,
            treatments: parodontologieTreatments,
          },
          prothese: {
            specialty: "Prothèse" as const,
            treatments: protheseTreatments,
          },
          esthetique: {
            specialty: "Esthétique" as const,
            treatments: esthetiqueTreatments,
          },
          autreActeGeneral: {
            specialty: "Autre acte général" as const,
            treatments: autreActeGeneralTreatments,
          },
        };
        const currentSpecialty = specialtyConfigMap[activeDossierTab];
        return (
          <PatientSpecialtyPanel
            key={currentSpecialty.specialty}
            specialty={currentSpecialty.specialty}
            treatments={currentSpecialty.treatments}
            allTreatments={treatments}
            patient={currentPatient}
            storage={storage}
            onUpdatePatient={(updated) => {
              setLocalPatient(updated);
              onUpdatePatient?.(updated);
            }}
            patientName={currentPatient.full_name}
            isExternalModalOpen={isChirurgieAddFormOpen}
            initialProtheseTab={activeDossierTab === "prothese" ? initialProtheseTab : null}
            initialProtheseTabSeq={initialProtheseTabSeq}
            lang={lang}
            onClose={() => {
              setInitialProtheseTab(null);
              setActiveDossierTab("odontogram");
            }}
            onAddAct={(initialActe, initialTeeth, specialtySubType) => {
              setChirurgieModalCategory(currentSpecialty.specialty);
              setChirurgieModalSubType(specialtySubType || "");
              setInitialToothForChirurgieModal(initialTeeth || "");
              setInitialActeForChirurgieModal(initialActe || "");
              setEditingTreatmentForChirurgieModal(null);
              setIsChirurgieAddFormOpen(true);
            }}
            onEditTreatment={(t) => {
              setChirurgieModalCategory(currentSpecialty.specialty);
              setChirurgieModalSubType("");
              setInitialToothForChirurgieModal("");
              setInitialActeForChirurgieModal("");
              setEditingTreatmentForChirurgieModal(t);
              setIsChirurgieAddFormOpen(true);
            }}
          />
        );
      })()}

      <AddChirurgieModal
        isOpen={isChirurgieAddFormOpen}
        onClose={() => {
          setIsChirurgieAddFormOpen(false);
          setChirurgieModalSubType("");
          setInitialToothForChirurgieModal("");
          setInitialActeForChirurgieModal("");
          setTargetGroupIdForChirurgieModal("");
          setForceNewGroupForChirurgieModal(false);
          setEditingTreatmentForChirurgieModal(null);
        }}
        patient={currentPatient}
        treatments={treatments}
        initialTreatment={editingTreatmentForChirurgieModal}
        onAddTreatment={handleChirurgieAddTreatment}
        onUpdateTreatment={handleChirurgieUpdateTreatment}
        onDeleteTreatment={handleChirurgieDeleteTreatment}
        onUpdatePatient={(updated) => {
          setLocalPatient(updated);
          onUpdatePatient?.(updated);
        }}
        category={chirurgieModalCategory}
        specialtySubType={chirurgieModalSubType}
        initialToothNumber={initialToothForChirurgieModal}
        initialActe={initialActeForChirurgieModal}
        targetGroupId={targetGroupIdForChirurgieModal}
        forceNewGroup={forceNewGroupForChirurgieModal}
        lang={lang}
        lockedDoctorName={lockedDoctorName}
        role={role}
      />

      <MultiToothAddActOverlay
        isOpen={multiToothAddList.length > 0}
        teeth={multiToothAddList}
        onClose={() => setMultiToothAddList([])}
        patient={currentPatient}
        treatments={treatments}
        onAddTreatment={handleChirurgieAddTreatment}
        onUpdateTreatment={handleChirurgieUpdateTreatment}
        onDeleteTreatment={handleChirurgieDeleteTreatment}
        onUpdatePatient={(updated) => {
          setLocalPatient(updated);
          onUpdatePatient?.(updated);
        }}
        lang={lang}
        lockedDoctorName={lockedDoctorName}
        role={role}
      />

      <PaymentModal
        isOpen={!!addingPaymentToId}
        onClose={() => setAddingPaymentToId(null)}
        onConfirm={() =>
          addingPaymentToId && handleAddPayment(addingPaymentToId)
        }
        isSubmitting={isSubmittingPayment}
        amount={newPaymentAmount}
        setAmount={setNewPaymentAmount}
        method={currentPaymentMethod}
        setMethod={setCurrentPaymentMethod}
        lang={lang}
        walletBalance={patient.walletBalance || 0}
        patientId={patient.id}
        treatmentType={
          addingPaymentToId
            ? treatments.find((t) => t.id === addingPaymentToId)?.type || ""
            : ""
        }
        rest={
          addingPaymentToId
            ? (() => {
                const t = treatments.find((tx) => tx.id === addingPaymentToId);
                const gid = t?.groupId;
                if (gid) {
                  const groupItems = treatments.filter(
                    (tx) => (tx.groupId || tx.id) === gid,
                  );
                  return getTreatmentGroupStats(groupItems).rest;
                }
                return (t?.price || 0) - (t?.paid || 0);
              })()
            : 0
        }
      />

      {/* Edit Treatment Modal */}
      {editingTreatment && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
          <div className="bg-white rounded-[2rem] shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-100">
            <div className="p-6 border-b border-slate-50 flex justify-between items-center shrink-0 bg-slate-50/30">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-amber-500 text-white rounded-xl flex items-center justify-center shadow-lg shadow-amber-100">
                  <Pencil size={20} />
                </div>
                <h3 className="font-black uppercase tracking-widest text-sm text-slate-800">
                  {lang === "ar"
                    ? "تعديل العلاج"
                    : lang === "en"
                      ? "Edit Treatment"
                      : "Modifier le traitement"}
                </h3>
              </div>
              <button
                onClick={() => setEditingTreatment(null)}
                className="w-10 h-10 flex items-center justify-center hover:bg-rose-50 rounded-xl text-slate-400 hover:text-rose-500 transition-all border border-slate-200"
              >
                <X size={20} />
              </button>
            </div>
            <form
              onSubmit={handleUpdateTreatment}
              className="flex-1 flex flex-col min-h-0 overflow-hidden"
            >
              <div className="p-8 overflow-y-auto flex-1 custom-scrollbar">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Left Column: Clinical Details */}
                  <div className="space-y-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-widest text-blue-900 ml-2">
                        {lang === "ar"
                          ? "نوع العلاج"
                          : lang === "en"
                            ? "Procedure Type"
                            : "Type d'acte"}
                      </label>
                      <input
                        type="text"
                        className="w-full p-4 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 transition-all shadow-sm"
                        value={editingTreatment.type || ""}
                        onChange={(e) =>
                          setEditingTreatment({
                            ...editingTreatment,
                            type: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2 group relative">
                      <label className="text-[10px] font-black uppercase tracking-widest text-blue-900 ml-2">
                        {lang === "ar"
                          ? "رقم السن (مثال: 11، 12، 46)"
                          : lang === "en"
                            ? "Tooth Number (e.g. 11, 12, 46)"
                            : "Numéro de dent (ex: 11, 12, 46)"}
                      </label>
                      <div className="relative">
                        <input
                          type="text"
                          readOnly
                          onClick={() =>
                            setIsEditToothPickerOpen(!isEditToothPickerOpen)
                          }
                          className="w-full p-4 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 transition-all cursor-pointer pr-12 shadow-sm"
                          value={editingTreatment.toothNumber?.join(", ") || ""}
                          placeholder={
                            lang === "ar"
                              ? "اختر الأسنان..."
                              : lang === "en"
                                ? "Choose teeth..."
                                : "Choisir les dents..."
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setIsEditToothPickerOpen(!isEditToothPickerOpen)
                          }
                          className={`absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-xl flex items-center justify-center transition-all ${isEditToothPickerOpen ? "bg-blue-600 text-white" : "bg-blue-50 text-blue-600"}`}
                        >
                          <ChevronDown
                            size={18}
                            className={`transition-transform duration-300 ${isEditToothPickerOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                      </div>
                      <ToothNumberPicker
                        isOpen={isEditToothPickerOpen}
                        onClose={() => setIsEditToothPickerOpen(false)}
                        treatments={treatments}
                        selectedTeeth={editingTreatment.toothNumber || []}
                        onToggle={(s) => {
                          const current = editingTreatment.toothNumber || [];
                          setEditingTreatment({
                            ...editingTreatment,
                            toothNumber: current.includes(s) ? [] : [s],
                          });
                        }}
                        lang={lang}
                        mode={toothPickerMode}
                        setMode={setToothPickerMode}
                      />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-widest text-blue-900 ml-2">
                        {lang === "ar"
                          ? "الإجراء المنجز"
                          : lang === "en"
                            ? "Description / Procedure Performed"
                            : "Description / Acte réalisé"}
                      </label>
                      <textarea
                        className="w-full p-4 bg-white border-2 border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50/50 transition-all min-h-[120px] shadow-sm"
                        value={
                          editingTreatment.acte_realise ||
                          editingTreatment.description ||
                          ""
                        }
                        onChange={(e) =>
                          setEditingTreatment({
                            ...editingTreatment,
                            acte_realise: e.target.value,
                            description: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>

                  {/* Right Column: Financial & Notes */}
                  <div className="space-y-6">
                    <div className="space-y-4 bg-slate-50 p-6 rounded-3xl border border-slate-100">
                      <div className="space-y-2 group">
                        <label className="text-[10px] font-black uppercase tracking-widest text-emerald-900 ml-2">
                          {lang === "ar"
                            ? "ثمن الحصة"
                            : lang === "en"
                              ? "Session Price"
                              : "Prix de la séance"}{" "}
                          ({currency})
                        </label>
                        <input
                          type="number"
                          className="w-full p-4 bg-white border-2 border-emerald-200 rounded-2xl text-sm font-bold outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50/50 transition-all shadow-sm"
                          value={editingTreatment.price ?? ""}
                          onChange={(e) =>
                            setEditingTreatment({
                              ...editingTreatment,
                              price:
                                e.target.value === ""
                                  ? ("" as any)
                                  : Number(e.target.value),
                            })
                          }
                          required
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2 group">
                          <label className="text-[10px] font-black uppercase tracking-widest text-emerald-900 ml-2">
                            {lang === "ar"
                              ? "المبلغ المدفوع"
                              : lang === "en"
                                ? "Paid"
                                : "Payé"}{" "}
                            ({currency})
                          </label>
                          <input
                            type="number"
                            className="w-full p-4 bg-white border-2 border-emerald-200 rounded-2xl text-sm font-bold outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-50/50 transition-all shadow-sm font-mono"
                            value={editingTreatment.paid ?? ""}
                            onChange={(e) =>
                              setEditingTreatment({
                                ...editingTreatment,
                                paid:
                                  e.target.value === ""
                                    ? ("" as any)
                                    : Number(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div className="space-y-2 group">
                          <label className="text-[10px] font-black uppercase tracking-widest text-rose-900 ml-2">
                            {lang === "ar"
                              ? "المتبقي"
                              : lang === "en"
                                ? "Remaining"
                                : "Reste à payer"}{" "}
                            ({currency})
                          </label>
                          <div
                            className={`w-full p-4 h-[60px] rounded-2xl text-xl font-black flex items-center justify-center shadow-inner border-2 transition-all ${
                              editingTreatment.price - editingTreatment.paid > 0
                                ? "text-rose-600 bg-rose-50 border-rose-200 shadow-rose-100/50"
                                : "text-emerald-600 bg-emerald-50 border-emerald-200 shadow-emerald-100/50"
                            }`}
                          >
                            {editingTreatment.price - editingTreatment.paid} {currency}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              <div className="p-6 border-t border-slate-50 flex gap-3 shrink-0 bg-slate-50/30">
                <button
                  type="button"
                  onClick={() => setEditingTreatment(null)}
                  className="flex-1 py-3 bg-slate-100 text-slate-600 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-all ml-1"
                >
                  {lang === "ar" ? "إلغاء" : lang === "en" ? "Cancel" : "Annuler"}
                </button>
                <button
                  type="submit"
                  className="flex-[2] py-3 bg-blue-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-blue-100 hover:bg-blue-700 transition-all"
                >
                  {lang === "ar"
                    ? "تحديث"
                    : lang === "en"
                      ? "Update"
                      : "Mettre à jour"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {printingTreatment && (
        <ReceiptModal
          treatment={printingTreatment}
          patient={patient}
          onClose={() => setPrintingTreatment(null)}
          lang={lang as any}
          settings={settings}
          setSuccessToast={setSuccessToast}
        />
      )}

      {/* Modal Paramètres des Ordonnances & Documents */}
      <PrintableDocumentSettingsModal
        isOpen={showDocumentSettingsModal}
        onClose={() => setShowDocumentSettingsModal(false)}
        docState={docState}
        setSuccessToast={setSuccessToast}
      />

      <AnimatePresence>
        {isAddingPrescription && (
          <PrescriptionPad
            patient={patient}
            initialPrescription={selectedPrescriptionForPad}
            onClose={() => {
              setIsAddingPrescription(false);
              setSelectedPrescriptionForPad(null);
            }}
            onSave={handleSavePrescription}
            lang={lang as any}
            settings={settings}
            setSuccessToast={setSuccessToast}
          />
        )}
      </AnimatePresence>

      {/* Context Menu Overlay */}
      <FormCustomizationModal
        isOpen={isCustomizingForm}
        onClose={() => setIsCustomizingForm(false)}
        config={customization}
        onUpdate={setCustomization}
        lang={lang}
        t={(key: string) => {
          const transByLang: Record<string, Record<string, string>> = {
            fr: {
              "customization.nameFormat": "Format du nom",
              "customization.fullName": "Nom complet",
              "customization.splitName": "Prénom et Nom séparés",
              "customization.birthFormat": "Format de date de naissance",
              "customization.fullDate": "Date complète",
              "customization.yearOnly": "Année et âge uniquement",
              "customization.visibleFields": "Champs visibles",
              "customization.medicalAlerts": "Alertes médicales",
              "customization.medication": "Médicaments",
              "customization.visitReason": "Motif de visite",
              "customization.generalInfo": "Infos générales",
              "customization.genderOptions": "Options de genre",
              "customization.binary": "Homme/Femme",
              "customization.more": "Plus d'options",
              "common.save": "Confirmer",
            },
            ar: {
              "customization.nameFormat": "تنسيق الاسم",
              "customization.fullName": "الاسم الكامل",
              "customization.splitName": "الاسم واللقب منفصلان",
              "customization.birthFormat": "تنسيق تاريخ الميلاد",
              "customization.fullDate": "التاريخ الكامل",
              "customization.yearOnly": "السنة والعمر فقط",
              "customization.visibleFields": "الحقول المرئية",
              "customization.medicalAlerts": "التنبيهات الطبية",
              "customization.medication": "الأدوية",
              "customization.visitReason": "سبب الزيارة",
              "customization.generalInfo": "معلومات عامة",
              "customization.genderOptions": "خيارات الجنس",
              "customization.binary": "ذكر/أنثى",
              "customization.more": "المزيد من الخيارات",
              "common.save": "تأكيد",
            },
            en: {
              "customization.nameFormat": "Name Format",
              "customization.fullName": "Full Name",
              "customization.splitName": "Separate First & Last Name",
              "customization.birthFormat": "Birth Date Format",
              "customization.fullDate": "Full Date",
              "customization.yearOnly": "Year & Age Only",
              "customization.visibleFields": "Visible Fields",
              "customization.medicalAlerts": "Medical Alerts",
              "customization.medication": "Medications",
              "customization.visitReason": "Visit Reason",
              "customization.generalInfo": "General Info",
              "customization.genderOptions": "Gender Options",
              "customization.binary": "Male/Female",
              "customization.more": "More Options",
              "common.save": "Confirm",
            },
          };
          const dict = transByLang[lang] || transByLang.fr;
          return dict[key] || key;
        }}
      />

      {contextMenu && (
        <>
          <div
            className="fixed inset-0 z-[1000]"
            onClick={() => setContextMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setContextMenu(null);
            }}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="fixed z-[1001] bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 min-w-[180px] overflow-hidden"
            style={{
              top: Math.min(contextMenu.y || 0, window.innerHeight - 150),
              left: Math.min(contextMenu.x || 0, window.innerWidth - 200),
              right: undefined,
            }}
          >
            <div className="px-3 py-2 border-b border-slate-50 mb-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                {lang === "ar"
                  ? "خيارات الموعد"
                  : lang === "en"
                    ? "Appointment Options"
                    : "Options du RDV"}
              </p>
              <p className="text-xs font-black text-slate-700 truncate">
                {contextMenu.app.date} - {contextMenu.app.time}
              </p>
            </div>
            <button
              onClick={() => handleContextAction("move")}
              className="w-full h-11 flex items-center gap-3 px-3 hover:bg-blue-50 text-blue-600 rounded-xl transition-all font-bold text-sm text-start"
            >
              <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center">
                <ArrowRightLeft size={16} />
              </div>
              {lang === "ar"
                ? "نقل الموعد"
                : lang === "en"
                  ? "Reschedule"
                  : "Déplacer le RDV"}
            </button>
            <button
              onClick={() => handleContextAction("confirm")}
              className="w-full h-11 flex items-center gap-3 px-3 hover:bg-emerald-50 text-emerald-600 rounded-xl transition-all font-bold text-sm text-start"
            >
              <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                <CheckCircle2 size={16} />
              </div>
              {lang === "ar"
                ? "تأكيد"
                : lang === "en"
                  ? "Confirm"
                  : "Confirmer"}
            </button>
            <button
              onClick={() => handleContextAction("cancel")}
              className="w-full h-11 flex items-center gap-3 px-3 hover:bg-amber-50 text-amber-600 rounded-xl transition-all font-bold text-sm text-start"
            >
              <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center">
                <AlertCircle size={16} />
              </div>
              {lang === "ar"
                ? "إلغاء الموعد"
                : lang === "en"
                  ? "Cancel Appointment"
                  : "Annuler le RDV"}
            </button>
            <button
              onClick={() => handleContextAction("delete")}
              className="w-full h-11 flex items-center gap-3 px-3 hover:bg-rose-50 text-rose-600 rounded-xl transition-all font-bold text-sm text-start"
            >
              <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center">
                <Trash2 size={16} />
              </div>
              {lang === "ar"
                ? "حذف نهائي"
                : lang === "en"
                  ? "Delete Permanently"
                  : "Supprimer Définitivement"}
            </button>
          </motion.div>
        </>
      )}

      <AnimatePresence>
        {isPriceModalOpen && priceModalTreatment && (
          <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsPriceModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-6 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-black text-slate-800">
                  {lang === "ar"
                    ? (priceModalTreatment as any).isGlobalOnly
                      ? "تعديل الميزانية الإجمالية"
                      : (priceModalTreatment as any).isPaidOnly
                        ? "تعديل الدفعة"
                        : (priceModalTreatment as any).isTypeOnly
                          ? "تعديل فئة العلاج وسبب الاستشارة"
                          : (priceModalTreatment as any).isActeOnly
                            ? "تعديل العمل المنجز والملاحظات"
                            : "تعديل السعر"
                    : lang === "en"
                      ? (priceModalTreatment as any).isGlobalOnly
                        ? "Edit Total Budget"
                        : (priceModalTreatment as any).isPaidOnly
                          ? "Edit Payment"
                          : (priceModalTreatment as any).isTypeOnly
                            ? "Edit Category & Visit Reason"
                            : (priceModalTreatment as any).isActeOnly
                              ? "Edit Procedure & Notes"
                              : "Edit Price"
                      : (priceModalTreatment as any).isGlobalOnly
                        ? "Modifier le Budget Global"
                        : (priceModalTreatment as any).isPaidOnly
                          ? "Modifier le Versement"
                          : (priceModalTreatment as any).isTypeOnly
                            ? "Modifier la Catégorie et motif de consultation"
                            : (priceModalTreatment as any).isActeOnly
                              ? "Modifier l'Acte Réalisé et observation"
                              : "Modifier le prix"}
                </h3>
                <button
                  onClick={() => setIsPriceModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                {/* 1. Global Price */}
                {priceModalTreatment &&
                  (priceModalTreatment as any).isGlobalOnly && (
                    <div className="space-y-2 bg-blue-50/50 p-3 rounded-2xl border border-blue-100">
                      <label className="text-[10px] font-black text-blue-600 uppercase tracking-widest px-1">
                        {lang === "ar"
                          ? "المبلغ الإجمالي (الخطة)"
                          : lang === "en"
                            ? "Total Price (Plan)"
                            : "Prix Global (Plan)"}
                      </label>
                      <input
                        type="number"
                        className="w-full bg-white border-2 border-blue-200 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-black text-slate-800"
                        placeholder={`0 ${currency}`}
                        autoFocus
                        value={priceModalTreatment.globalEstimatedPrice ?? ""}
                        onChange={(e) =>
                          setPriceModalTreatment({
                            ...priceModalTreatment,
                            globalEstimatedPrice:
                              e.target.value === ""
                                ? ("" as any)
                                : Number(e.target.value),
                          })
                        }
                      />
                    </div>
                  )}

                {/* 2. Normal View (Price / Paid) */}
                {priceModalTreatment &&
                  !(priceModalTreatment as any).isGlobalOnly &&
                  !(priceModalTreatment as any).isPaidOnly &&
                  !(priceModalTreatment as any).isTypeOnly &&
                  !(priceModalTreatment as any).isActeOnly && (
                    <>
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "سبب الزيارة"
                            : lang === "en"
                              ? "Visit Reason"
                              : "Motif de visite"}
                        </label>
                        <textarea
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800 min-h-[80px] resize-none text-sm"
                          placeholder={
                            lang === "ar"
                              ? "اكتب السبب..."
                              : lang === "en"
                                ? "Enter reason..."
                                : "Saisir le motif..."
                          }
                          value={priceModalTreatment.motif || ""}
                          onChange={(e) =>
                            setPriceModalTreatment({
                              ...priceModalTreatment,
                              motif: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-2">
                          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                            {lang === "ar"
                              ? "السعر"
                              : lang === "en"
                                ? "Price"
                                : "Prix"}
                          </label>
                          <input
                            type="number"
                            className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-black"
                            value={priceModalTreatment.price ?? ""}
                            onChange={(e) =>
                              setPriceModalTreatment({
                                ...priceModalTreatment,
                                price:
                                  e.target.value === ""
                                    ? ("" as any)
                                    : Number(e.target.value),
                              })
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center justify-between px-1">
                            <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                              {lang === "ar"
                                ? "تم دفعه"
                                : lang === "en"
                                  ? "Paid"
                                  : "Payé"}
                            </label>
                            <button
                              onClick={() => {
                                const targetPrice = Number(
                                  priceModalTreatment.price || 0,
                                );
                                if (targetPrice > 0) {
                                  setPriceModalTreatment({
                                    ...priceModalTreatment,
                                    paid: targetPrice,
                                  });
                                }
                              }}
                              className="text-[8px] font-black text-emerald-500 uppercase tracking-widest hover:text-emerald-700 transition-colors"
                            >
                              {lang === "ar"
                                ? "تمت التسوية"
                                : lang === "en"
                                  ? "Settled"
                                  : "Réglé"}
                            </button>
                          </div>
                          <input
                            type="number"
                            className={`w-full ${priceModalLimit && Number(priceModalTreatment.paid || 0) > priceModalLimit.rest ? "bg-rose-50 border-rose-200 text-rose-700 focus:border-rose-500" : "bg-emerald-50 border-emerald-100 text-emerald-700 focus:border-emerald-500"} rounded-xl py-3 px-4 outline-none transition-all font-black`}
                            value={priceModalTreatment.paid ?? ""}
                            onChange={(e) => {
                              const val =
                                e.target.value === ""
                                  ? 0
                                  : Number(e.target.value);
                              setPriceModalTreatment({
                                ...priceModalTreatment,
                                paid: e.target.value === "" ? ("" as any) : val,
                              });
                            }}
                          />
                          {priceModalLimit &&
                            priceModalLimit.budget > 0 &&
                            Number(priceModalTreatment.paid || 0) >
                              priceModalLimit.rest && (
                              <p className="text-[9px] font-black text-rose-500 mt-1 px-1 leading-tight animate-pulse">
                                {lang === "ar"
                                  ? `يتجاوز الباقي (${priceModalLimit.rest.toLocaleString()} ${currency})`
                                  : lang === "en"
                                    ? `Exceeds remaining (${priceModalLimit.rest.toLocaleString()} ${currency})`
                                    : `Dépasse le reste (${priceModalLimit.rest.toLocaleString()} ${currency})`}
                              </p>
                            )}
                        </div>
                      </div>
                    </>
                  )}

                {/* 3. Category & Motif View */}
                {priceModalTreatment &&
                  (priceModalTreatment as any).isTypeOnly && (
                    <div className="space-y-4">
                      <div className="space-y-2 relative">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "الفئة"
                            : lang === "en"
                              ? "Category"
                              : "Catégorie"}
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsGeneralTypePickerOpen(true)}
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 flex items-center justify-between hover:bg-slate-100 transition-all font-bold text-slate-800"
                        >
                          <div className="flex items-center gap-2">
                            {priceModalTreatment.type && (
                              <div
                                className={`w-2 h-2 rounded-full ${(ACT_COLORS as any)[sortedDentalActs.find((a) => a.id === priceModalTreatment.type || a.fr === priceModalTreatment.type || a.ar === priceModalTreatment.type)?.id || ""]?.bg || "bg-slate-400"}`}
                              />
                            )}
                            <span>
                              {priceModalTreatment.type
                                ? (() => {
                                    const foundAct = sortedDentalActs.find(
                                      (a) =>
                                        a.id === priceModalTreatment.type ||
                                        a.fr === priceModalTreatment.type ||
                                        a.ar === priceModalTreatment.type,
                                    );
                                    return foundAct
                                      ? getActName(foundAct, lang as any)
                                      : priceModalTreatment.type;
                                  })()
                                : lang === "ar"
                                  ? "اختر النوع..."
                                  : lang === "en"
                                    ? "Choose type..."
                                    : "Choisir le type..."}
                            </span>
                          </div>
                          <ChevronDown
                            size={14}
                            className={`transition-transform ${isGeneralTypePickerOpen ? "rotate-180" : ""}`}
                          />
                        </button>
                        <AnimatePresence>
                          {isGeneralTypePickerOpen && (
                            <React.Fragment key="general-type-picker-fragment">
                              <div
                                className="fixed inset-0 z-[4000] bg-slate-900/40 backdrop-blur-md"
                                onClick={() =>
                                  setIsGeneralTypePickerOpen(false)
                                }
                              />
                              <div className="fixed inset-0 z-[4001] flex items-center justify-center p-4 pointer-events-none">
                                <motion.div
                                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                                  animate={{ opacity: 1, scale: 1, y: 0 }}
                                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                                  className="pointer-events-auto w-full max-w-6xl bg-white rounded-[3rem] shadow-2xl border-2 border-white p-6 overflow-y-auto max-h-[90vh] custom-scrollbar"
                                >
                                  <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
                                    <div>
                                      <h3 className="text-xl font-black text-slate-900">
                                        {lang === "ar"
                                          ? "اختيار فئة العلاج"
                                          : lang === "en"
                                            ? "Choose Category"
                                            : "Choisir la catégorie"}
                                      </h3>
                                      <p className="text-indigo-500 font-bold text-[10px] uppercase tracking-widest mt-1">
                                        {lang === "ar"
                                          ? "الخيارات المتاحة"
                                          : lang === "en"
                                            ? "AVAILABLE OPTIONS"
                                            : "OPTIONS DISPONIBLES"}
                                      </p>
                                    </div>
                                    <button
                                      onClick={() =>
                                        setIsGeneralTypePickerOpen(false)
                                      }
                                      className="w-10 h-10 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center hover:bg-rose-50 hover:text-rose-500 transition-all active:scale-90"
                                    >
                                      <X size={20} />
                                    </button>
                                  </div>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
                                    {sortedDentalActs.map((act, _i) => {
                                       const IconAct =
                                         (ACT_ICONS as any)[act.id] || Activity;
                                       const colors =
                                         (ACT_COLORS as any)[act.id] ||
                                         DEFAULT_COLORS;
                                       const isSelected =
                                         priceModalTreatment.type === act.id ||
                                         priceModalTreatment.type === act.fr;

                                       return (
                                         <button
                                           key={`sorted-dental-act-${act.id || _i}-${_i}`}
                                          type="button"
                                          onClick={() => {
                                            setPriceModalTreatment({
                                              ...priceModalTreatment,
                                              type: act.fr,
                                            });
                                            setIsGeneralTypePickerOpen(false);
                                          }}
                                          className={`group p-6 rounded-3xl border-2 flex flex-col items-center gap-4 transition-all hover:shadow-2xl hover:-translate-y-2 active:scale-95 ${isSelected ? "border-blue-500 bg-blue-50/50 shadow-lg" : `${colors.bg} ${colors.border} hover:bg-white`}`}
                                        >
                                          <div
                                            className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 transition-all shadow-inner ${colors.iconBg} ${colors.text} group-hover:scale-110 group-hover:rotate-6`}
                                          >
                                            <IconAct size={32} />
                                          </div>
                                          <div className="text-center">
                                            <div className="font-black text-xs uppercase tracking-tight text-slate-800">
                                              {getActName(act, lang as any)}
                                            </div>
                                            <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-1 opacity-60">
                                              {lang === "ar"
                                                ? "اضغط للاختيار"
                                                : lang === "en"
                                                  ? "Click to choose"
                                                  : "Cliquer pour choisir"}
                                            </p>
                                          </div>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </motion.div>
                              </div>
                            </React.Fragment>
                          )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "سبب الاستشارة"
                            : lang === "en"
                              ? "Reason"
                              : "Motif"}
                        </label>
                        <textarea
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800 min-h-[100px] resize-none text-sm"
                          value={priceModalTreatment.motif || ""}
                          placeholder={
                            lang === "ar"
                              ? "اكتب السبب..."
                              : lang === "en"
                                ? "Enter reason..."
                                : "Saisir le motif..."
                          }
                          onChange={(e) =>
                            setPriceModalTreatment({
                              ...priceModalTreatment,
                              motif: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  )}

                {/* 4. Acte & Observation View */}
                {priceModalTreatment &&
                  (priceModalTreatment as any).isActeOnly && (
                    <div className="space-y-4">
                      <div className="space-y-2 relative">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "العمل المنجز"
                            : lang === "en"
                              ? "Procedure Performed"
                              : "Acte réalisé"}
                        </label>
                        <input
                          type="text"
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-black text-slate-800"
                          value={priceModalTreatment.acte_realise || ""}
                          placeholder={
                            lang === "ar"
                              ? "وصف العمل..."
                              : lang === "en"
                                ? "Procedure description..."
                                : "Description de l'acte..."
                          }
                          onChange={(e) => {
                            setPriceModalTreatment({
                              ...priceModalTreatment,
                              acte_realise: e.target.value,
                            });
                            setShowPriceModalActSuggestions(true);
                          }}
                          onFocus={() => setShowPriceModalActSuggestions(true)}
                        />

                        <AnimatePresence>
                          {showPriceModalActSuggestions &&
                            (filteredPriceModalActSuggestions || []).length >
                              0 && (
                              <React.Fragment key="price-modal-act-suggestions-fragment">
                                <div
                                  className="fixed inset-0 z-[3100]"
                                  onClick={() =>
                                    setShowPriceModalActSuggestions(false)
                                  }
                                />
                                <motion.div
                                  initial={{ opacity: 0, y: -10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -5 }}
                                  className="absolute top-full left-0 right-0 z-[3200] mt-1 bg-white rounded-2xl shadow-xl border border-slate-100 overflow-hidden"
                                >
                                  {(filteredPriceModalActSuggestions || []).map(
                                    (suggestion, idx) => (
                                      <button
                                        key={idx}
                                        type="button"
                                        onClick={() => {
                                          setPriceModalTreatment({
                                            ...priceModalTreatment,
                                            acte_realise: suggestion.label,
                                            type: suggestion.categoryId, // Keep the ID for consistency
                                            // Close suggestions after selection
                                          });
                                          setShowPriceModalActSuggestions(
                                            false,
                                          );
                                        }}
                                        className="w-full p-3 text-left hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="font-bold text-sm text-slate-800 tracking-tight">
                                            {lang === "ar"
                                              ? suggestion.labelAr ||
                                                suggestion.label
                                              : lang === "en"
                                                ? suggestion.labelEn ||
                                                  suggestion.label
                                                : suggestion.label}
                                          </span>
                                          <span className="text-[10px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded-lg whitespace-nowrap">
                                            {suggestion.prices[0]} {currency}
                                          </span>
                                        </div>
                                        <div className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                                          {lang === "ar"
                                            ? suggestion.categoryLabelAr ||
                                              suggestion.categoryLabelFr
                                            : lang === "en"
                                              ? suggestion.categoryLabelEn ||
                                                suggestion.categoryLabelFr
                                              : suggestion.categoryLabelFr}
                                        </div>
                                      </button>
                                    ),
                                  )}
                                </motion.div>
                              </React.Fragment>
                            )}
                        </AnimatePresence>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                          {lang === "ar"
                            ? "الملاحظات"
                            : lang === "en"
                              ? "Notes"
                              : "Observation"}
                        </label>
                        <textarea
                          className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800 min-h-[100px] resize-none text-sm"
                          value={priceModalTreatment.observation || ""}
                          placeholder={
                            lang === "ar"
                              ? "اكتب الملاحظات..."
                              : lang === "en"
                                ? "Enter notes..."
                                : "Saisir les notes..."
                          }
                          onChange={(e) =>
                            setPriceModalTreatment({
                              ...priceModalTreatment,
                              observation: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  )}

                {/* 4. Paid Only View */}
                {priceModalTreatment &&
                  (priceModalTreatment as any).isPaidOnly && (
                    <div className="space-y-4">
                      <div className="space-y-2 bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100 text-center">
                        <div className="flex items-center justify-between px-1 mb-1">
                          <label className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">
                            {lang === "ar"
                              ? "السعر المدفوع"
                              : lang === "en"
                                ? "Amount Paid"
                                : "Prix payé"}
                          </label>
                          <button
                            onClick={() => {
                              const targetPrice = Number(
                                priceModalTreatment.price || 0,
                              );
                              if (targetPrice > 0) {
                                setPriceModalTreatment({
                                  ...priceModalTreatment,
                                  paid: targetPrice,
                                });
                              }
                            }}
                            className="text-[8px] font-black text-emerald-500 uppercase tracking-widest hover:text-emerald-700 transition-colors"
                          >
                            {lang === "ar"
                              ? "تمت التسوية"
                              : lang === "en"
                                ? "Settled"
                                : "Réglé"}
                          </button>
                        </div>
                        <input
                          type="number"
                          className={`w-full bg-white border-2 ${priceModalLimit && Number(priceModalTreatment.paid || 0) > priceModalLimit.rest ? "border-rose-200 text-rose-700 focus:border-rose-500" : "border-emerald-100 text-emerald-700 focus:border-emerald-500"} rounded-xl py-4 px-4 outline-none transition-all font-black text-3xl text-center shadow-inner`}
                          value={priceModalTreatment.paid ?? ""}
                          autoFocus
                          onChange={(e) =>
                            setPriceModalTreatment({
                              ...priceModalTreatment,
                              paid:
                                e.target.value === ""
                                  ? ("" as any)
                                  : Number(e.target.value),
                            })
                          }
                        />
                        {priceModalLimit &&
                          priceModalLimit.budget > 0 &&
                          Number(priceModalTreatment.paid || 0) >
                            priceModalLimit.rest && (
                            <p className="text-xs font-black text-rose-500 mt-2 animate-pulse">
                              {lang === "ar"
                                ? `يتجاوز الباقي (${priceModalLimit.rest.toLocaleString()} ${currency})`
                                : lang === "en"
                                  ? `Exceeds remaining (${priceModalLimit.rest.toLocaleString()} ${currency})`
                                  : `Dépasse le reste (${priceModalLimit.rest.toLocaleString()} ${currency})`}
                            </p>
                          )}
                      </div>
                    </div>
                  )}

                <div className="pt-4 flex flex-col gap-3">
                  <button
                    onClick={handleUpdatePrice}
                    className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all uppercase tracking-widest text-xs"
                  >
                    {lang === "ar"
                      ? "تأكيد التعديلات"
                      : lang === "en"
                        ? "Confirm Changes"
                        : "Confirmer"}
                  </button>
                  <button
                    onClick={() => setIsPriceModalOpen(false)}
                    className="w-full py-3 bg-slate-50 text-slate-400 font-bold rounded-2xl hover:bg-slate-100 transition-all text-xs uppercase tracking-widest"
                  >
                    {lang === "ar"
                      ? "إلغاء"
                      : lang === "en"
                        ? "Cancel"
                        : "Annuler"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isGeneralModalOpen && generalModalTreatment && (
          <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsGeneralModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-6 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-black text-slate-800">
                  {lang === "ar"
                    ? "تعديل التشخيص"
                    : lang === "en"
                      ? "Edit Diagnosis"
                      : "Modifier le diagnostic"}
                </h3>
                <button
                  onClick={() => setIsGeneralModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2 relative">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    {lang === "ar"
                      ? "نوع العلاج"
                      : lang === "en"
                        ? "Procedure Type"
                        : "Type d'acte"}
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsGeneralTypePickerOpen(true)}
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 flex items-center justify-between hover:bg-slate-100 transition-all font-bold text-slate-800"
                  >
                    <span>
                      {generalModalTreatment.type
                        ? (() => {
                            const foundAct = dentalActs.find(
                              (a) =>
                                a.id === generalModalTreatment.type ||
                                a.fr === generalModalTreatment.type ||
                                a.ar === generalModalTreatment.type,
                            );
                            return foundAct
                              ? getActName(foundAct, lang as any)
                              : generalModalTreatment.type;
                          })()
                        : lang === "ar"
                          ? "اختر النوع..."
                          : lang === "en"
                            ? "Choose type..."
                            : "Choisir le type..."}
                    </span>
                    <ChevronDown
                      size={18}
                      className={`transition-transform duration-300 ${isGeneralTypePickerOpen ? "rotate-180" : ""}`}
                    />
                  </button>

                  {/* General Type Picker Sub-Modal */}
                  <AnimatePresence>
                    {isGeneralTypePickerOpen && (
                      <div className="absolute inset-0 z-[3100] bg-white rounded-3xl p-4 flex flex-col">
                        <div className="flex items-center justify-between mb-4">
                          <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
                            {lang === "ar"
                              ? "اختر النوع"
                              : lang === "en"
                                ? "Choose Type"
                                : "Choisir le type"}
                          </span>
                          <button
                            onClick={() => setIsGeneralTypePickerOpen(false)}
                            className="p-1 hover:bg-slate-100 rounded-lg"
                          >
                            <X size={16} />
                          </button>
                        </div>
                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                          {dentalActs.map((act, actIdx) => (
                            <button
                              key={`general-act-${act.id || act.fr || actIdx}-${actIdx}`}
                              onClick={() => {
                                setGeneralModalTreatment({
                                  ...generalModalTreatment,
                                  type: act.id,
                                });
                                setIsGeneralTypePickerOpen(false);
                              }}
                              className={`w-full p-3 rounded-xl border-2 transition-all flex items-center gap-3 ${
                                generalModalTreatment.type === act.id
                                  ? "border-blue-500 bg-blue-50"
                                  : "border-slate-50 bg-slate-50 hover:border-slate-200"
                              }`}
                            >
                              <div
                                className={`w-3 h-3 rounded-full ${(act as any).color || "bg-blue-500"}`}
                              />
                              <span className="font-bold text-sm text-slate-800">
                                {getActName(act, lang as any)}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </AnimatePresence>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    {lang === "ar"
                      ? "السبب"
                      : lang === "en"
                        ? "Reason"
                        : "Motif"}
                  </label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800"
                    value={generalModalTreatment.motif || ""}
                    onChange={(e) =>
                      setGeneralModalTreatment({
                        ...generalModalTreatment,
                        motif: e.target.value,
                      })
                    }
                    placeholder={
                      lang === "ar"
                        ? "السبب الرئيسي..."
                        : lang === "en"
                          ? "Main reason..."
                          : "Motif principal..."
                    }
                  />
                </div>

                {paymentMode === "total_price" && (
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                      {lang === "ar"
                        ? "الميزانية الإجمالية"
                        : lang === "en"
                          ? "Total Budget"
                          : "Budget Global"}
                    </label>
                    <input
                      type="number"
                      className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-indigo-500 transition-all font-bold text-indigo-600"
                      value={generalModalTreatment.globalEstimatedPrice ?? ""}
                      onChange={(e) =>
                        setGeneralModalTreatment({
                          ...generalModalTreatment,
                          globalEstimatedPrice:
                            e.target.value === ""
                              ? ("" as any)
                              : Number(e.target.value),
                        })
                      }
                    />
                  </div>
                )}

                <div className="pt-4 flex flex-col gap-3">
                  <button
                    onClick={handleUpdateGeneral}
                    className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all uppercase tracking-widest text-xs"
                  >
                    {lang === "ar"
                      ? "تأكيد التعديلات"
                      : lang === "en"
                        ? "Confirm Changes"
                        : "Confirmer"}
                  </button>
                  <button
                    onClick={() => setIsGeneralModalOpen(false)}
                    className="w-full py-3 bg-slate-50 text-slate-400 font-bold rounded-2xl hover:bg-slate-100 transition-all text-xs uppercase tracking-widest"
                  >
                    {lang === "ar"
                      ? "إلغاء"
                      : lang === "en"
                        ? "Cancel"
                        : "Annuler"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isDateModalOpen && dateModalTreatment && (
          <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsDateModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden p-6 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-black text-slate-800">
                  {lang === "ar"
                    ? "تعديل التاريخ"
                    : lang === "en"
                      ? "Edit Date"
                      : "Modifier la date"}
                </h3>
                <button
                  onClick={() => setIsDateModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    {lang === "ar" ? "التاريخ" : "Date"}
                  </label>
                  <input
                    type="date"
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800"
                    value={dateModalTreatment.date}
                    onChange={(e) =>
                      setDateModalTreatment({
                        ...dateModalTreatment,
                        date: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="pt-4 flex flex-col gap-3">
                  <button
                    onClick={handleUpdateDate}
                    className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all uppercase tracking-widest text-xs"
                  >
                    {lang === "ar"
                      ? "تأكيد التعديلات"
                      : lang === "en"
                        ? "Confirm Changes"
                        : "Confirmer"}
                  </button>
                  <button
                    onClick={() => setIsDateModalOpen(false)}
                    className="w-full py-3 bg-slate-50 text-slate-400 font-bold rounded-2xl hover:bg-slate-100 transition-all text-xs uppercase tracking-widest"
                  >
                    {lang === "ar"
                      ? "إلغاء"
                      : lang === "en"
                        ? "Cancel"
                        : "Annuler"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isClinicalModalOpen && clinicalModalTreatment && (
          <div className="fixed inset-0 z-[3000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setIsClinicalModalOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden p-6 border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-black text-slate-800">
                  {lang === "ar"
                    ? "تعديل التفاصيل"
                    : lang === "en"
                      ? "Edit Details"
                      : "Modifier les détails"}
                </h3>
                <button
                  onClick={() => setIsClinicalModalOpen(false)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="space-y-4">
                <div className="space-y-2 relative">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                    {lang === "ar"
                      ? "العمل المنجز"
                      : lang === "en"
                        ? "Procedure Performed"
                        : "Acte Réalisé"}
                  </label>
                  <input
                    type="text"
                    className="w-full bg-slate-50 border-2 border-slate-100 rounded-xl py-3 px-4 outline-none focus:border-blue-500 transition-all font-bold text-slate-800"
                    value={clinicalModalTreatment.acte_realise || ""}
                    onChange={(e) => {
                      setClinicalModalTreatment({
                        ...clinicalModalTreatment,
                        acte_realise: e.target.value,
                      });
                      setShowClinicalActSuggestions(true);
                    }}
                    onFocus={() => setShowClinicalActSuggestions(true)}
                  />

                  {/* Suggestions for Clinical Modal */}
                  <AnimatePresence>
                    {showClinicalActSuggestions &&
                      filteredClinicalActSuggestions.length > 0 && (
                        <>
                          <div
                            className="fixed inset-0 z-[3010]"
                            onClick={() => setShowClinicalActSuggestions(false)}
                          />
                          <motion.div
                            initial={{ opacity: 0, y: -10 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -5 }}
                            className="absolute top-full left-0 right-0 z-[3020] mt-1 bg-white rounded-xl shadow-xl border border-slate-100 overflow-hidden max-h-[200px] overflow-y-auto"
                          >
                            {filteredClinicalActSuggestions.map(
                              (suggestion, idx) => (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => {
                                    setClinicalModalTreatment({
                                      ...clinicalModalTreatment,
                                      acte_realise: suggestion.label,
                                    });
                                    setShowClinicalActSuggestions(false);
                                  }}
                                  className="w-full p-3 flex flex-col items-start hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0 text-left"
                                >
                                  <span className="font-bold text-xs text-slate-900">
                                    {lang === "ar"
                                      ? suggestion.labelAr || suggestion.label
                                      : lang === "en"
                                        ? suggestion.labelEn ||
                                          suggestion.label
                                        : suggestion.label}
                                  </span>
                                  <span className="text-[9px] font-bold text-slate-400 uppercase tracking-tight">
                                    {lang === "ar"
                                      ? suggestion.categoryLabelAr ||
                                        suggestion.categoryLabelFr
                                      : lang === "en"
                                        ? suggestion.categoryLabelEn ||
                                          suggestion.categoryLabelFr
                                        : suggestion.categoryLabelFr}
                                  </span>
                                </button>
                              ),
                            )}
                          </motion.div>
                        </>
                      )}
                  </AnimatePresence>
                </div>

                <div className="pt-4 flex flex-col gap-3">
                  <button
                    onClick={handleUpdateClinical}
                    className="w-full py-4 bg-blue-600 text-white font-black rounded-2xl shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all uppercase tracking-widest text-xs"
                  >
                    {lang === "ar"
                      ? "تأكيد التعديلات"
                      : lang === "en"
                        ? "Confirm Changes"
                        : "Confirmer"}
                  </button>
                  <button
                    onClick={() => setIsClinicalModalOpen(false)}
                    className="w-full py-3 bg-slate-50 text-slate-400 font-bold rounded-2xl hover:bg-slate-100 transition-all text-xs uppercase tracking-widest"
                  >
                    {lang === "ar"
                      ? "إلغاء"
                      : lang === "en"
                        ? "Cancel"
                        : "Annuler"}
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen && !isDeleteConfirm}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() =>
          setConfirmDialog((prev) => ({ ...prev, isOpen: false }))
        }
        lang={lang}
        type={confirmDialog.type}
        isAlert={confirmDialog.isAlert}
        isAbsolute={true}
      />
      {/* Photo Lightbox Modal */}
      <DossierPhotoLightboxModal
        viewPhotoUrl={viewPhotoUrl}
        setViewPhotoUrl={setViewPhotoUrl}
        viewPhotoGallery={viewPhotoGallery}
        viewPhotoIndex={viewPhotoIndex}
        setViewPhotoIndex={setViewPhotoIndex}
      />

      {/* Photo Context Menu */}
      <AnimatePresence>
        {photoContextMenu && (
          <div
            className="fixed inset-0 z-[10000]"
            onClick={() => setPhotoContextMenu(null)}
            onContextMenu={(e) => {
              e.preventDefault();
              setPhotoContextMenu(null);
            }}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              style={{ top: photoContextMenu.y, left: photoContextMenu.x }}
              className="absolute w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-10"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => {
                  const gallery = storage.getPatientPhotos(patient.id) || [];
                  setViewPhotoGallery(gallery);
                  setViewPhotoIndex(
                    gallery.findIndex(
                      (p) => p.id === photoContextMenu.photo.id,
                    ),
                  );
                  setViewPhotoUrl(photoContextMenu.photo.url);
                  setPhotoContextMenu(null);
                }}
                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl text-slate-700 transition-colors"
              >
                <Eye size={18} />
                <span className="text-xs font-bold">
                  {lang === "ar"
                    ? "مشاهدة"
                    : lang === "en"
                      ? "View"
                      : "Voir"}
                </span>
              </button>

              <button
                onClick={() => {
                  setPhotoContextMenu(null);
                }}
                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl text-slate-700 transition-colors"
              >
                <Pencil size={18} />
                <span className="text-xs font-bold">
                  {lang === "ar"
                    ? "تعديل"
                    : lang === "en"
                      ? "Edit"
                      : "Modifier"}
                </span>
              </button>

              <button
                onClick={() => {
                  setSessionPhotoChoice({
                    treatmentId: photoContextMenu.treatmentId,
                    index: photoContextMenu.index,
                    isNew: photoContextMenu.treatmentId === "new",
                  });
                  setPhotoContextMenu(null);
                }}
                className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl text-slate-700 transition-colors"
              >
                <Plus size={18} />
                <span className="text-xs font-bold">
                  {lang === "ar"
                    ? "تغيير الصورة"
                    : lang === "en"
                      ? "Change Photo"
                      : "Changer photo"}
                </span>
              </button>

              <div className="h-px bg-slate-100 my-1 mx-2" />

              <button
                onClick={async () => {
                  const ctx = photoContextMenu;
                  setPhotoContextMenu(null);
                  showConfirm(
                    lang === "ar"
                      ? "حذف الصورة"
                      : lang === "en"
                        ? "Delete Photo"
                        : "Supprimer la photo",
                    lang === "ar"
                      ? "هل أنت متأكد من حذف هذه الصورة؟"
                      : lang === "en"
                        ? "Delete this photo?"
                        : "Supprimer cette photo?",
                    async () => {
                      if (ctx.treatmentId === "new") {
                        setSessionPhotos((prev) => ({
                          ...prev,
                          [`photo${ctx.index}`]: null,
                        }));
                      } else {
                        await storage.deletePhoto(ctx.photo.id);
                        setRefreshKey((prev) => prev + 1);
                      }
                    }
                  );
                }}
                className="w-full flex items-center gap-3 p-3 hover:bg-rose-50 rounded-xl text-rose-600 transition-colors"
              >
                <Trash2 size={18} />
                <span className="text-xs font-bold">
                  {lang === "ar"
                    ? "حذف"
                    : lang === "en"
                      ? "Delete"
                      : "Supprimer"}
                </span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <StatusDropdown
        isOpen={!!statusMenuTreatmentItems}
        onClose={() => {
          setStatusMenuTreatmentItems(null);
          setStatusMenuAnchor(null);
        }}
        onSelect={(status) => {
          if (statusMenuTreatmentItems) {
            handleToggleGroupFinish(statusMenuTreatmentItems, !status);
          }
        }}
        lang={lang}
        anchorRect={statusMenuAnchor}
      />

      {/* SESSION PHOTO SOURCE CHOICE MODAL */}
      <AnimatePresence>
        {sessionPhotoChoice && (
          <div className="fixed inset-0 z-[30000] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
              onClick={() => setSessionPhotoChoice(null)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-sm bg-white rounded-[2.5rem] shadow-2xl p-6 overflow-hidden border border-slate-100"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-black text-slate-800">
                  {lang === "ar"
                    ? "إضافة صورة"
                    : lang === "en"
                      ? "Add Photo"
                      : "Ajouter une photo"}
                </h3>
                <button
                  onClick={() => setSessionPhotoChoice(null)}
                  className="p-2 hover:bg-slate-100 rounded-xl transition-colors"
                >
                  <X size={20} className="text-slate-400" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4">
                <button
                  onClick={() => {
                    const { treatmentId, index, isNew } = sessionPhotoChoice;
                    if (isNew) {
                      handleCapturePhoto(index, "camera");
                      setLoadedPhotoIds((prev) =>
                        new Set(prev).add(`new-p${index}`),
                      );
                    } else {
                      handleCaptureSessionPhoto(treatmentId, index, "camera");
                    }
                    setSessionPhotoChoice(null);
                  }}
                  className="w-full flex items-center gap-4 p-5 bg-blue-600 hover:bg-blue-700 text-white rounded-3xl transition-all hover:scale-105 active:scale-95 shadow-lg shadow-blue-200 group"
                >
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                    <Camera size={24} />
                  </div>
                  <div className="flex flex-col items-start leading-tight">
                    <span className="font-black text-sm uppercase tracking-wide">
                      {lang === "ar"
                        ? "الكاميرا"
                        : lang === "en"
                          ? "Camera"
                          : "Appareil photo"}
                    </span>
                    <span className="text-[10px] opacity-80 font-bold">
                      {lang === "ar"
                        ? "التقاط صورة مباشرة"
                        : lang === "en"
                          ? "Take a live photo"
                          : "Prendre une photo directe"}
                    </span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    const { treatmentId, index, isNew } = sessionPhotoChoice;
                    if (isNew) {
                      handleCapturePhoto(index, "upload");
                      setLoadedPhotoIds((prev) =>
                        new Set(prev).add(`new-p${index}`),
                      );
                    } else {
                      handleCaptureSessionPhoto(treatmentId, index, "upload");
                    }
                    setSessionPhotoChoice(null);
                  }}
                  className="w-full flex items-center gap-4 p-5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-3xl transition-all hover:scale-105 active:scale-95 group"
                >
                  <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <Upload size={24} className="text-blue-600" />
                  </div>
                  <div className="flex flex-col items-start leading-tight">
                    <span className="font-black text-sm uppercase tracking-wide">
                      {lang === "ar"
                        ? "المعرض"
                        : lang === "en"
                          ? "Gallery"
                          : "Galerie"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-bold">
                      {lang === "ar"
                        ? "تحميل من الهاتف"
                        : lang === "en"
                          ? "Import from device"
                          : "Importer depuis l'appareil"}
                    </span>
                  </div>
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Context Menu for Presets */}
      <AnimatePresence>
        {presetContextMenu && (
          <React.Fragment key="preset-context-menu-fragment">
            <div
              className="fixed inset-0 z-[100]"
              onClick={() => setPresetContextMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setPresetContextMenu(null);
              }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -5 }}
              onContextMenu={(e) => e.preventDefault()}
              style={{ top: presetContextMenu.y, left: presetContextMenu.x }}
              className="fixed z-[101] w-48 bg-slate-900 border border-white/10 rounded-2xl shadow-2xl overflow-hidden backdrop-blur-xl"
            >
              <div
                className="p-2 space-y-1 text-start"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const currentType = presetContextMenu.type;
                    const currentId = presetContextMenu.presetId;
                    const targetPresets =
                      currentType === "referral"
                        ? referralPresets
                        : currentType === "absence"
                          ? absencePresets
                          : reportPresets;
                    const preset = targetPresets.find(
                      (p) => p.id === currentId,
                    );

                    if (preset) {
                      const newTitle = prompt(
                        lang === "ar"
                          ? "تعديل العنوان"
                          : lang === "en"
                            ? "Edit Title"
                            : "Modifier le titre",
                        preset.title,
                      );
                      if (newTitle !== null) {
                        const newContent = prompt(
                          lang === "ar"
                            ? "تعديل المحتوى"
                            : lang === "en"
                              ? "Edit Content"
                              : "Modifier le contenu",
                          preset.content,
                        );
                        if (newContent !== null) {
                          if (currentType === "referral") {
                            setReferralPresets((prev) =>
                              prev.map((p) =>
                                p.id === currentId
                                  ? {
                                      ...p,
                                      title: newTitle,
                                      content: newContent,
                                    }
                                  : p,
                              ),
                            );
                          } else if (currentType === "absence") {
                            setAbsencePresets((prev) =>
                              prev.map((p) =>
                                p.id === currentId
                                  ? {
                                      ...p,
                                      title: newTitle,
                                      content: newContent,
                                    }
                                  : p,
                              ),
                            );
                          } else {
                            setReportPresets((prev) =>
                              prev.map((p) =>
                                p.id === currentId
                                  ? {
                                      ...p,
                                      title: newTitle,
                                      content: newContent,
                                    }
                                  : p,
                              ),
                            );
                          }
                        }
                      }
                    }
                    setPresetContextMenu(null);
                  }}
                  className="w-full px-4 py-3 text-start text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10 bg-transparent transition-all flex items-center gap-3 active:bg-blue-600 rounded-xl"
                >
                  <Sparkles size={14} className="text-blue-400" />
                  {lang === "ar"
                    ? "تعديل"
                    : lang === "en"
                      ? "Edit"
                      : "Modifier"}
                </button>
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const currentType = presetContextMenu.type;
                    const currentId = presetContextMenu.presetId;
                    setPresetContextMenu(null);

                    showConfirm(
                      lang === "ar"
                        ? "حذف النموذج"
                        : lang === "en"
                          ? "Delete Template"
                          : "Supprimer le modèle",
                      lang === "ar"
                        ? "هل أنت متأكد من الحذف؟"
                        : lang === "en"
                          ? "Delete this template?"
                          : "Supprimer ce modèle ?",
                      () => {
                        if (currentType === "referral") {
                          setReferralPresets((prev) =>
                            prev.filter((p) => p.id !== currentId),
                          );
                        } else if (currentType === "absence") {
                          setAbsencePresets((prev) =>
                            prev.filter((p) => p.id !== currentId),
                          );
                        } else {
                          setReportPresets((prev) =>
                            prev.filter((p) => p.id !== currentId),
                          );
                        }
                      }
                    );
                  }}
                  className="w-full px-4 py-3 text-start text-[10px] font-black uppercase tracking-widest text-rose-400 hover:bg-rose-500/20 bg-transparent transition-all flex items-center gap-3 active:bg-rose-600 active:text-white rounded-xl"
                >
                  <Trash2 size={14} />
                  {lang === "ar"
                    ? "حذف"
                    : lang === "en"
                      ? "Delete"
                      : "Supprimer"}
                </button>
              </div>
            </motion.div>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Treatment Session Context Menu */}
      <AnimatePresence>
        {treatmentContextMenu && (
          <React.Fragment key="treatment-context-menu-fragment">
            <div
              className="fixed inset-0 z-[5000]"
              onClick={() => setTreatmentContextMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setTreatmentContextMenu(null);
              }}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: -5 }}
              style={{
                top: Math.min(treatmentContextMenu.y, window.innerHeight - 150),
                left: Math.min(treatmentContextMenu.x, window.innerWidth - 200),
              }}
              className="fixed z-[5001] w-48 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden"
            >
              <div
                className="p-2 space-y-1"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  onClick={() => {
                    setEditingTreatment(treatmentContextMenu.treatment);
                    setTreatmentContextMenu(null);
                  }}
                  className="w-full flex items-center gap-3 p-3 hover:bg-slate-50 rounded-xl text-slate-700 transition-colors"
                >
                  <Pencil size={18} className="text-blue-500" />
                  <span className="text-xs font-bold text-start">
                    {lang === "ar"
                      ? "تعديل"
                      : lang === "en"
                        ? "Edit"
                        : "Modifier"}
                  </span>
                </button>

                <button
                  onClick={async () => {
                    const t = treatmentContextMenu.treatment;
                    setTreatmentContextMenu(null);
                    showConfirm(
                      lang === "ar"
                        ? "حذف الحصة"
                        : lang === "en"
                          ? "Delete Session"
                          : "Supprimer la séance",
                      lang === "ar"
                        ? "هل أنت متأكد من حذف هذه الحصة؟"
                        : lang === "en"
                          ? "Delete this session?"
                          : "Supprimer cette séance ?",
                      async () => {
                        setTreatments((prev) =>
                          prev.filter((item) => item.id !== t.id)
                        );
                        setRecentSoinSessions((prev) =>
                          prev.filter((item) => item.id !== t.id)
                        );
                        await storage.deleteTreatment(t.id);
                        await deleteLinkedPrescriptionsForTreatments([t]);
                        window.dispatchEvent(
                          new CustomEvent("update-treatments"),
                        );
                      }
                    );
                  }}
                  className="w-full flex items-center gap-3 p-3 hover:bg-rose-50 rounded-xl text-rose-600 transition-colors"
                >
                  <Trash2 size={18} />
                  <span className="text-xs font-bold text-start">
                    {lang === "ar"
                      ? "حذف"
                      : lang === "en"
                        ? "Delete"
                        : "Supprimer"}
                  </span>
                </button>
              </div>
            </motion.div>
          </React.Fragment>
        )}
      </AnimatePresence>

      {/* Floating visual ghost representation for draggable layout */}
      {draggedGroup && dragPosition && (
        <div
          className="fixed pointer-events-none z-[9999] bg-white/95 text-slate-800 p-3 rounded-xl shadow-2xl border border-slate-200/80 flex items-center gap-3 font-sans max-w-xs animate-in zoom-in-95 duration-100"
          style={{
            left: dragPosition.x + 15,
            top: dragPosition.y + 15,
          }}
        >
          <div className="w-2.5 h-2.5 rounded-full bg-[#1e40af] animate-ping" />
          <div className="flex flex-col min-w-0">
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
              {lang === "ar"
                ? "سحب للحذف..."
                : lang === "en"
                  ? "Drag to delete..."
                  : "Glisser pour supprimer..."}
            </span>
            <span className="text-xs font-black truncate text-slate-700">
              {draggedGroup.groupKey.split("|")[0] === "Standard"
                ? lang === "ar"
                  ? "علاج الأسنان"
                  : lang === "en"
                    ? "Dental Care"
                    : "Soin dentaire"
                : draggedGroup.groupKey.split("|")[0]}
            </span>
          </div>
        </div>
      )}

      <CreditVersementModal
        isOpen={isCardCreditVersementOpen}
        onClose={() => setIsCardCreditVersementOpen(false)}
        creditItems={patientCreditSummary.items}
        totalCredit={patientCreditSummary.totalCredit}
        onAddCreditPayment={handleCreditVersement}
        lang={lang}
      />
      </div>

      {/* Menu déroulant : Autre spécialité (spécialités non encore affichées dans la barre) */}
      {isOtherSpecialtyOpen &&
        otherSpecialtyMenuPos &&
        typeof document !== "undefined" &&
        (() => {
          const availableSpecialties = [
            {
              key: "prothese" as const,
              label: "Prothèse et implant",
              isInBottomBar: protheseTreatments.length > 0,
              hoverClass: "hover:bg-blue-50/80 hover:text-blue-800",
            },
            {
              key: "esthetique" as const,
              label: "Esthétique",
              isInBottomBar: esthetiqueTreatments.length > 0,
              hoverClass: "hover:bg-amber-50/80 hover:text-amber-800",
            },
            {
              key: "parodontologie" as const,
              label: "Parodontologie",
              isInBottomBar: parodontologieTreatments.length > 0,
              hoverClass: "hover:bg-cyan-50/80 hover:text-cyan-800",
            },
            {
              key: "orthodontie" as const,
              label: "Orthodontie",
              isInBottomBar: orthodontieTreatments.length > 0 || hasSavedOdfDossier,
              hoverClass: "hover:bg-purple-50/80 hover:text-purple-800",
            },
            {
              key: "autreActeGeneral" as const,
              label: "Acte général",
              isInBottomBar: autreActeGeneralTreatments.length > 0,
              hoverClass: "hover:bg-teal-50/80 hover:text-teal-800",
            },
          ].filter((item) => !item.isInBottomBar);

          if (availableSpecialties.length === 0) return null;

          return createPortal(
            <div
              data-other-specialty-menu="true"
              data-control-button="true"
              dir="ltr"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: "fixed",
                top: `${otherSpecialtyMenuPos.top}px`,
                left: `${otherSpecialtyMenuPos.left}px`,
              }}
              className="z-[10050] w-56 rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/15 p-1.5 animate-in fade-in zoom-in-95 duration-100"
              role="menu"
            >
              {availableSpecialties.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  role="menuitem"
                  data-control-button="true"
                  onClick={() => {
                    setIsOtherSpecialtyOpen(false);
                    resetSpecialtyPanelsForButton();
                    setSelectedOdontogramTooth(null);
                    if (item.key === "prothese") {
                      setInitialProtheseTab("Prothèse totale");
                      setInitialProtheseTabSeq((prev) => prev + 1);
                    }
                    setActiveDossierTab(item.key);
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold text-slate-700 transition-colors cursor-pointer ${item.hoverClass}`}
                >
                  <span className="truncate">{item.label}</span>
                </button>
              ))}
            </div>,
            document.body
          );
        })()}
    </div>
  );
};

const _QuickActionBtn = ({
  icon,
  label,
  onClick,
  color,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  color: string;
}) => {
  const colors: Record<string, string> = {
    rose: "bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100",
    blue: "bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100",
    emerald:
      "bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-100",
    slate: "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100",
  };

  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className={`flex flex-col items-center justify-center p-4 rounded-3xl border-2 transition-all active:scale-95 gap-2 shadow-sm ${colors[color] || colors.slate}`}
    >
      <div className="p-2 bg-white rounded-xl shadow-sm">{icon}</div>
      <span className="text-[10px] font-black uppercase tracking-widest">
        {label}
      </span>
    </button>
  );
};

export default PatientDossier;
