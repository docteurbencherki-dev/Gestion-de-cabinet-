import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  ArrowUp,
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Edit2,
  Loader2,
  Plus,
  RotateCw,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  Trash2,
  X,
} from "lucide-react";
import {
  Appointment,
  ODFDossierData,
  ODFProchainRdvUnite,
  ODFSeanceCooperation,
  ODFSeanceHygiene,
  ODFSeanceRecord,
  Patient,
  PatientPhoto,
} from "../../types";
import type { OdfPatientMediaSectionProps } from "./OdfPatientMediaSection";
import ConfirmDialog from "../ui/ConfirmDialog";
import { useCurrency, useOdfTheme } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import {
  resolvePerformingDoctor,
  getOtherDoctorDisplayName,
  shouldPromptPerformingDoctor,
} from "../../logic";
import PerformingDoctorSelector, {
  SelectedPerformingDoctor,
} from "../PerformingDoctorSelector";

const GESTES_ORTHO_RAPIDES = [
  "Collage / Début",
  "Changement d'arc",
  "Activation / Ligature",
  "Élastiques intermaxillaires",
  "Recollage bracket",
  "Stripping (IPR)",
  "Chaînette élastomérique",
  "Ressort / Ouverture d'espace",
  "Minivis / Ancrage",
  "Détartrage / Prophylaxie",
  "Dépose / Fin & Contention",
] as const;

const ARCS_ORTHO_PRESETS = [
  "Aucun changement",
  "NiTi .012",
  "NiTi .014",
  "NiTi .016",
  "NiTi .018",
  "NiTi .016×.022",
  "NiTi .017×.025",
  "NiTi .019×.025",
  "Acier .016×.022",
  "Acier .017×.025",
  "Acier .019×.025",
  "TMA .017×.025",
  "Arc de contention",
] as const;

const INCIDENTS_PRESETS = [
  "Aucun incident",
  "Bracket décollé",
  "Fil blessant / sorti",
  "Bague descellée",
  "Ligature perdue",
  "Appareil abîmé",
] as const;

const PROCHAIN_RDV_PRESETS: { label: string; valeur: number; unite: ODFProchainRdvUnite }[] = [
  { label: "+15 jours", valeur: 15, unite: "Jours" },
  { label: "+21 jours", valeur: 21, unite: "Jours" },
  { label: "+30 jours", valeur: 30, unite: "Jours" },
  { label: "+45 jours", valeur: 45, unite: "Jours" },
  { label: "+60 jours", valeur: 60, unite: "Jours" },
  { label: "+90 jours", valeur: 90, unite: "Jours" },
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseIsoDate(iso?: string): Date | null {
  if (!iso) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso.trim());
  if (!match) return null;
  const y = Number(match[1]);
  const m = Number(match[2]);
  const d = Number(match[3]);
  const date = new Date(y, m - 1, d);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== y ||
    date.getMonth() !== m - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

function formatDateIso(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function diffDaysIso(actualIso?: string, plannedIso?: string): number | null {
  const actual = parseIsoDate(actualIso);
  const planned = parseIsoDate(plannedIso);
  if (!actual || !planned) return null;
  return Math.round((actual.getTime() - planned.getTime()) / 86400000);
}

function addIntervalToIso(
  baseIso: string,
  valeur: number,
  unite: ODFProchainRdvUnite
): string {
  const base = parseIsoDate(baseIso) || parseIsoDate(getTodayIso())!;
  const safeVal = Number.isFinite(valeur) && valeur > 0 ? Math.round(valeur) : 0;
  if (safeVal <= 0) return formatDateIso(base);

  const next = new Date(base.getFullYear(), base.getMonth(), base.getDate());
  if (unite === "Jours") {
    next.setDate(next.getDate() + safeVal);
  } else if (unite === "Semaines") {
    next.setDate(next.getDate() + safeVal * 7);
  } else {
    const targetDay = next.getDate();
    next.setDate(1);
    next.setMonth(next.getMonth() + safeVal);
    const lastDayOfMonth = new Date(next.getFullYear(), next.getMonth() + 1, 0).getDate();
    next.setDate(Math.min(targetDay, lastDayOfMonth));
  }
  return formatDateIso(next);
}

function formatDateFr(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateShortFr(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatWeekdayFr(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "";
  const day = d.toLocaleDateString("fr-FR", { weekday: "long" });
  return day.charAt(0).toUpperCase() + day.slice(1);
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function formatIntervalLabel(valeur?: number, unite?: ODFProchainRdvUnite): string {
  if (!valeur || valeur <= 0) return "";
  const u = unite || "Mois";
  if (u === "Jours") return `${valeur} ${valeur > 1 ? "jours" : "jour"}`;
  if (u === "Semaines") return `${valeur} ${valeur > 1 ? "semaines" : "semaine"}`;
  return `${valeur} mois`;
}

function getHygieneStyle(hygiene: ODFSeanceHygiene): {
  surface: string;
  text: string;
  dotColor: string;
  label: string;
  icon: React.ReactNode;
} {
  if (hygiene === "Bonne") {
    return {
      surface: "bg-emerald-50 border-emerald-300 text-emerald-900",
      text: "text-emerald-800",
      dotColor: "text-emerald-600",
      label: "Bonne",
      icon: <ShieldCheck size={14} className="text-emerald-600 shrink-0" />,
    };
  }
  if (hygiene === "Moyenne") {
    return {
      surface: "bg-amber-50 border-amber-300 text-amber-900",
      text: "text-amber-800",
      dotColor: "text-amber-600",
      label: "Moyenne",
      icon: <AlertTriangle size={14} className="text-amber-600 shrink-0" />,
    };
  }
  return {
    surface: "bg-rose-50 border-rose-300 text-rose-900",
    text: "text-rose-800",
    dotColor: "text-rose-600",
    label: "Insuffisante",
    icon: <ShieldAlert size={14} className="text-rose-600 shrink-0" />,
  };
}

function getDelaySummary(retardJours: number | null | undefined): {
  label: string;
  toneClass: string;
  isLate: boolean;
} {
  if (retardJours === null || retardJours === undefined) {
    return {
      label: "Aucun retard enregistré",
      toneClass: "bg-slate-100 border-slate-300 text-slate-700",
      isLate: false,
    };
  }
  if (retardJours > 7) {
    return {
      label: `+${retardJours} j de retard`,
      toneClass: "bg-rose-50 border-rose-300 text-rose-800",
      isLate: true,
    };
  }
  if (retardJours > 0) {
    return {
      label: `+${retardJours} ${retardJours > 1 ? "j" : "j"} de retard`,
      toneClass: "bg-amber-50 border-amber-300 text-amber-900",
      isLate: true,
    };
  }
  if (retardJours === 0) {
    return {
      label: "À l'heure (0 j)",
      toneClass: "bg-emerald-50 border-emerald-300 text-emerald-800",
      isLate: false,
    };
  }
  return {
    label: `En avance (${Math.abs(retardJours)} j)`,
    toneClass: "bg-sky-50 border-sky-300 text-sky-800",
    isLate: false,
  };
}

function getIsoDateKey(raw?: string): string {
  if (!raw) return "";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(raw.trim());
  if (match) return match[1];
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return "";
  return formatDateIso(parsed);
}

function isOdfPhotoRecord(photo?: PatientPhoto | null): boolean {
  if (!photo || !photo.url) return false;
  const tag = (photo.tag || "").trim();
  return /^odf\b/i.test(tag);
}

function formatElapsedSinceFr(rawDate?: string): string {
  const key = getIsoDateKey(rawDate);
  const d = parseIsoDate(key);
  if (!d) return "";
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.round((today.getTime() - d.getTime()) / 86400000);
  if (diffDays === 0) return "Aujourd'hui";
  if (diffDays === 1) return "Hier";
  if (diffDays < 0) return `Dans ${Math.abs(diffDays)} j`;
  if (diffDays < 30) return `Il y a ${diffDays} j`;
  const months = Math.floor(diffDays / 30);
  if (months < 12) return `Il y a ${months} mois`;
  const years = Math.floor(months / 12);
  return `Il y a ${years} ${years > 1 ? "ans" : "an"}`;
}

async function compressSessionImage(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1400;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function readFilesAsDataUrls(files: File[]): Promise<string[]> {
  const urls = await Promise.all(
    files.map(
      (file) =>
        new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = (ev) => resolve((ev.target?.result as string) || "");
          reader.onerror = () => resolve("");
          reader.readAsDataURL(file);
        })
    )
  );
  return urls.filter(Boolean);
}

interface SessionLightboxMedia {
  id: string;
  url: string;
  title: string;
  date: string;
  type: "photo" | "radiology";
  rotation: number;
  canPersistRotation: boolean;
}

export interface PatientOrthodontieSeancesViewProps {
  patient: Patient;
  dossierData: ODFDossierData;
  storage?: OdfPatientMediaSectionProps["storage"];
  onUpdateSeances: (nextSeances: ODFSeanceRecord[]) => void;
  appointments?: Appointment[];
  onAddAppointment?: (appointment: Appointment) => void;
  onModalOpenChange?: (open: boolean) => void;
  modalOnlyNewSession?: boolean;
  modalOnlySessionId?: string | null;
  onCloseModalOnly?: () => void;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
}

interface SessionFormState {
  id?: string;
  date: string;
  datePrevue: string;
  retardJoursManual: string;
  useAutoRetard: boolean;
  hygiene: ODFSeanceHygiene;
  hygieneNotes: string;
  actesRealises: string[];
  travailEffectue: string;
  filHaut: string;
  filBas: string;
  elastiques: string;
  dentsRecollees: string;
  incidents: string;
  cooperation: ODFSeanceCooperation;
  prochainRdvValeur: string;
  prochainRdvUnite: ODFProchainRdvUnite;
  prochainRdvDate: string;
  prochainRdvObjectif: string;
  montantVerse: string;
  observations: string;
  planifierDansAgenda: boolean;
  heureAgenda: string;
  selectedDoctor?: SelectedPerformingDoctor | null;
}

export const PatientOrthodontieSeancesView: React.FC<
  PatientOrthodontieSeancesViewProps
> = ({
  patient,
  dossierData,
  storage,
  onUpdateSeances,
  appointments = [],
  onAddAppointment,
  onModalOpenChange,
  modalOnlyNewSession = false,
  modalOnlySessionId = null,
  onCloseModalOnly,
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const activeLang =
    typeof document !== "undefined" && document.documentElement.dir === "rtl"
      ? "ar"
      : "fr";
  const currency = useCurrency(activeLang);
  const odfTheme = useOdfTheme();
  const { currentDoctor, currentUser, loginRole, registeredDoctors, publicDoctors } = useAuth();
  const promptPerformingDoctor = useMemo(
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
    ]
  );
  const patientId = patient?.id ? String(patient.id) : "";
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ODFSeanceRecord | null>(null);
  const [form, setForm] = useState<SessionFormState | null>(null);
  const [isActesDropdownOpen, setIsActesDropdownOpen] = useState(false);
  const [isDelaiDropdownOpen, setIsDelaiDropdownOpen] = useState(false);
  const [isIncidentDropdownOpen, setIsIncidentDropdownOpen] = useState(false);
  const [isActesFiltering, setIsActesFiltering] = useState(false);
  const [isDelaiFiltering, setIsDelaiFiltering] = useState(false);
  const [isIncidentFiltering, setIsIncidentFiltering] = useState(false);
  const actesDropdownRef = useRef<HTMLDivElement>(null);
  const delaiDropdownRef = useRef<HTMLDivElement>(null);
  const incidentDropdownRef = useRef<HTMLDivElement>(null);

  // Médias (Photos & Radiographies par séance)
  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (storage?.getPatientPhotos && patientId) {
      return storage.getPatientPhotos(patientId) || [];
    }
    return [];
  });
  const [uploadingMediaState, setUploadingMediaState] = useState<{
    sessionId: string;
    kind: "photo" | "radio";
  } | null>(null);
  const [rotations, setRotations] = useState<Record<string, number>>({});
  const [lightboxItem, setLightboxItem] = useState<SessionLightboxMedia | null>(null);
  const [lightboxGallery, setLightboxGallery] = useState<SessionLightboxMedia[]>([]);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxRotate, setLightboxRotate] = useState(0);
  const [lightboxNegative, setLightboxNegative] = useState(false);
  const [confirmPhotoDelete, setConfirmPhotoDelete] = useState<{
    id: string;
    label: string;
    isRadio: boolean;
  } | null>(null);

  const photoFileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingUploadRef = useRef<{
    sessionId: string;
    sessionNumero: number;
    kind: "photo" | "radio";
  } | null>(null);
  const touchStartXRef = useRef<number | null>(null);

  const hasOpenedModalOnlyRef = useRef(false);

  const closeSessionModal = useCallback(() => {
    setIsModalOpen(false);
    setForm(null);
    setEditingSessionId(null);
    if (modalOnlyNewSession) {
      onCloseModalOnly?.();
    }
  }, [modalOnlyNewSession, onCloseModalOnly]);

  useEffect(() => {
    onModalOpenChange?.(
      isModalOpen ||
        Boolean(deleteTarget) ||
        Boolean(confirmPhotoDelete) ||
        Boolean(lightboxItem)
    );
  }, [isModalOpen, deleteTarget, confirmPhotoDelete, lightboxItem, onModalOpenChange]);

  useEffect(() => {
    setLightboxItem(null);
    setLightboxGallery([]);
    setLightboxIndex(0);
    setLightboxRotate(0);
    setLightboxNegative(false);
    setConfirmPhotoDelete(null);
    setRotations({});

    if (!patientId) {
      setPatientPhotos([]);
      return;
    }

    let mounted = true;
    if (storage?.getPatientPhotos) {
      setPatientPhotos(storage.getPatientPhotos(patientId) || []);
    }

    if (String(patientId).startsWith("sim-")) {
      return () => {
        mounted = false;
      };
    }

    const loadPhotos = async () => {
      try {
        const res = await fetch(
          `/api/photos?patientId=${encodeURIComponent(patientId)}`
        );
        if (!res.ok) return;
        const data = await res.json();
        if (mounted && Array.isArray(data)) {
          const fromStorage = storage?.getPatientPhotos
            ? storage.getPatientPhotos(patientId) || []
            : [];
          const seen = new Set<string>();
          const merged = [...data, ...fromStorage].filter((p: PatientPhoto) => {
            if (!p || !p.id || seen.has(p.id)) return false;
            seen.add(p.id);
            return true;
          });
          setPatientPhotos(merged);
        }
      } catch (err) {
        console.warn("PatientOrthodontieSeancesView: fetch /api/photos failed", err);
      }
    };

    void loadPhotos();
    return () => {
      mounted = false;
    };
  }, [patientId, storage]);

  useEffect(() => {
    if (!isActesDropdownOpen && !isDelaiDropdownOpen && !isIncidentDropdownOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        isActesDropdownOpen &&
        actesDropdownRef.current &&
        !actesDropdownRef.current.contains(target)
      ) {
        setIsActesDropdownOpen(false);
      }
      if (
        isDelaiDropdownOpen &&
        delaiDropdownRef.current &&
        !delaiDropdownRef.current.contains(target)
      ) {
        setIsDelaiDropdownOpen(false);
      }
      if (
        isIncidentDropdownOpen &&
        incidentDropdownRef.current &&
        !incidentDropdownRef.current.contains(target)
      ) {
        setIsIncidentDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleMouseDown);
    return () => document.removeEventListener("mousedown", handleMouseDown);
  }, [isActesDropdownOpen, isDelaiDropdownOpen, isIncidentDropdownOpen]);

  useEffect(() => {
    if (!isModalOpen && !deleteTarget) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        if (deleteTarget) {
          setDeleteTarget(null);
        } else if (isActesDropdownOpen || isDelaiDropdownOpen || isIncidentDropdownOpen) {
          setIsActesDropdownOpen(false);
          setIsDelaiDropdownOpen(false);
          setIsIncidentDropdownOpen(false);
        } else if (isModalOpen) {
          closeSessionModal();
        }
      }
    };
    window.addEventListener("keydown", handleEsc, true);
    return () => window.removeEventListener("keydown", handleEsc, true);
  }, [isModalOpen, deleteTarget, isActesDropdownOpen, isDelaiDropdownOpen, isIncidentDropdownOpen, closeSessionModal]);

  const sortedSessions = useMemo(() => {
    const raw = Array.isArray(dossierData.seances) ? [...dossierData.seances] : [];
    raw.sort((a, b) => {
      const dateCmp = (a.date || "").localeCompare(b.date || "");
      if (dateCmp !== 0) return dateCmp;
      return (a.createdAt || "").localeCompare(b.createdAt || "");
    });
    return raw;
  }, [dossierData.seances]);

  const enrichedSessions = useMemo(() => {
    const isActiveWire = (val?: string): boolean => {
      if (!val) return false;
      const norm = normalizeSearchText(val);
      return norm.length > 0 && norm !== "aucun changement" && norm !== "aucun";
    };

    const getArchDurationDays = (
      startIndex: number,
      arch: "filHaut" | "filBas"
    ): number | null => {
      const current = sortedSessions[startIndex];
      if (!current || !isActiveWire(current[arch])) return null;
      for (let j = startIndex + 1; j < sortedSessions.length; j += 1) {
        const next = sortedSessions[j];
        if (isActiveWire(next[arch])) {
          const days = diffDaysIso(next.date, current.date);
          return typeof days === "number" && days >= 0 ? days : null;
        }
      }
      return null;
    };

    return sortedSessions.map((session, index) => {
      const prev = index > 0 ? sortedSessions[index - 1] : null;
      const plannedFromPrev = session.datePrevue || prev?.prochainRdvDate || "";
      const computedDelay =
        typeof session.retardJours === "number"
          ? session.retardJours
          : diffDaysIso(session.date, plannedFromPrev);
      const elapsedDays = prev ? diffDaysIso(session.date, prev.date) : null;
      return {
        ...session,
        displayNumero: index + 1,
        plannedFromPrev,
        computedDelay,
        elapsedDays,
        filHautDays: getArchDurationDays(index, "filHaut"),
        filBasDays: getArchDurationDays(index, "filBas"),
      };
    });
  }, [sortedSessions]);

  const displayedSessions = useMemo(
    () => [...enrichedSessions].reverse(),
    [enrichedSessions]
  );

  const openNewSessionModal = () => {
    const today = getTodayIso();
    const lastSession = sortedSessions.length > 0 ? sortedSessions[sortedSessions.length - 1] : null;
    const plannedDate = lastSession?.prochainRdvDate || "";

    setEditingSessionId(null);
    setFormError(null);
    setIsActesDropdownOpen(false);
    setIsDelaiDropdownOpen(false);
    setIsIncidentDropdownOpen(false);
    setIsActesFiltering(false);
    setIsDelaiFiltering(false);
    setIsIncidentFiltering(false);
    setForm({
      date: today,
      datePrevue: plannedDate,
      retardJoursManual: "",
      useAutoRetard: true,
      hygiene: lastSession?.hygiene || dossierData.examenEspaceEncombrement?.hygiene || "Bonne",
      hygieneNotes: "",
      actesRealises: [],
      travailEffectue: "",
      filHaut: "",
      filBas: "",
      elastiques: "",
      dentsRecollees: "",
      incidents: "Aucun incident",
      cooperation: "Excellente",
      prochainRdvValeur: "",
      prochainRdvUnite: "Jours",
      prochainRdvDate: "",
      prochainRdvObjectif: "",
      montantVerse: "",
      observations: "",
      planifierDansAgenda: false,
      heureAgenda: "10:00",
      selectedDoctor: null,
    });
    setIsModalOpen(true);
  };

  useEffect(() => {
    if (modalOnlyNewSession && !hasOpenedModalOnlyRef.current) {
      hasOpenedModalOnlyRef.current = true;
      if (modalOnlySessionId) {
        const targetIndex = sortedSessions.findIndex(
          (s) => s.id === modalOnlySessionId
        );
        if (targetIndex !== -1) {
          openEditSessionModal(sortedSessions[targetIndex], targetIndex);
          return;
        }
      }
      openNewSessionModal();
    }
  });

  const openEditSessionModal = (session: ODFSeanceRecord, indexInSorted: number) => {
    const prev = indexInSorted > 0 ? sortedSessions[indexInSorted - 1] : null;
    const plannedDate = session.datePrevue || prev?.prochainRdvDate || "";
    const autoDelay = diffDaysIso(session.date, plannedDate);
    const hasManualOverride =
      typeof session.retardJours === "number" &&
      (autoDelay === null || session.retardJours !== autoDelay);

    setEditingSessionId(session.id);
    setFormError(null);
    setIsActesDropdownOpen(false);
    setIsDelaiDropdownOpen(false);
    setIsIncidentDropdownOpen(false);
    setIsActesFiltering(false);
    setIsDelaiFiltering(false);
    setIsIncidentFiltering(false);
    setForm({
      id: session.id,
      date: session.date || getTodayIso(),
      datePrevue: plannedDate,
      retardJoursManual:
        typeof session.retardJours === "number" ? String(session.retardJours) : "",
      useAutoRetard: !hasManualOverride,
      hygiene: session.hygiene || "Bonne",
      hygieneNotes: session.hygieneNotes || "",
      actesRealises: Array.isArray(session.actesRealises) ? session.actesRealises : [],
      travailEffectue: session.travailEffectue || "",
      filHaut: session.filHaut || "",
      filBas: session.filBas || "",
      elastiques: session.elastiques || "",
      dentsRecollees: session.dentsRecollees || "",
      incidents: session.incidents || "Aucun incident",
      cooperation: session.cooperation || "Excellente",
      prochainRdvValeur: (() => {
        const diff =
          session.date && session.prochainRdvDate
            ? diffDaysIso(session.prochainRdvDate, session.date)
            : null;
        if (diff !== null && diff > 0) return String(diff);
        if (!session.prochainRdvValeur) return "";
        if (session.prochainRdvUnite === "Semaines") {
          return String(session.prochainRdvValeur * 7);
        }
        if (session.prochainRdvUnite === "Mois") {
          return String(session.prochainRdvValeur * 30);
        }
        return String(session.prochainRdvValeur);
      })(),
      prochainRdvUnite: "Jours",
      prochainRdvDate: session.prochainRdvDate || "",
      prochainRdvObjectif: session.prochainRdvObjectif || "",
      montantVerse:
        typeof session.montantVerse === "number" && session.montantVerse > 0
          ? String(session.montantVerse)
          : "",
      observations: session.observations || "",
      planifierDansAgenda: false,
      heureAgenda: "10:00",
      selectedDoctor: session.doctor
        ? {
            doctor: session.doctor,
            ...(session.doctorId ? { doctorId: session.doctorId } : {}),
          }
        : null,
    });
    setIsModalOpen(true);
  };

  const updateNextRdvFromInterval = (
    baseDate: string,
    valeurStr: string,
    unite: ODFProchainRdvUnite
  ) => {
    if (!form) return;
    const num = Number(valeurStr);
    const nextDate =
      Number.isFinite(num) && num > 0 ? addIntervalToIso(baseDate, num, unite) : "";
    if (nextDate && formError) {
      setFormError(null);
    }
    setForm({
      ...form,
      prochainRdvValeur: valeurStr,
      prochainRdvUnite: unite,
      prochainRdvDate: nextDate,
    });
  };

  const liveCalculatedDelay = useMemo(() => {
    if (!form) return null;
    if (!form.useAutoRetard) {
      const parsed = Number(form.retardJoursManual);
      return Number.isFinite(parsed) ? Math.round(parsed) : null;
    }
    return diffDaysIso(form.date, form.datePrevue);
  }, [form]);

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;

    if (promptPerformingDoctor && !form.selectedDoctor) {
      setFormError("Veuillez sélectionner le médecin ayant réalisé cette séance.");
      return;
    }

    if (!form.date) {
      setFormError("Veuillez renseigner la date de la séance.");
      return;
    }

    if (form.actesRealises.length === 0 && !form.travailEffectue.trim()) {
      setFormError("Veuillez sélectionner au moins un geste ou décrire le travail effectué.");
      return;
    }

    if (!form.prochainRdvDate) {
      setFormError("Veuillez choisir le délai ou la date du prochain rendez-vous.");
      return;
    }

    const nowIso = new Date().toISOString();
    const existing = editingSessionId
      ? sortedSessions.find((s) => s.id === editingSessionId)
      : null;

    const finalRetard =
      liveCalculatedDelay !== null ? liveCalculatedDelay : undefined;

    const parsedRdvVal = Number(form.prochainRdvValeur);
    const parsedMontant = Number(form.montantVerse);
    const performingDoc =
      promptPerformingDoctor && form.selectedDoctor
        ? form.selectedDoctor
        : existing
        ? null
        : resolvePerformingDoctor(
            currentDoctor,
            currentUser,
            loginRole,
            registeredDoctors
          );

    const record: ODFSeanceRecord = {
      id:
        existing?.id ||
        `odf-seance-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: form.date,
      datePrevue: form.datePrevue || undefined,
      retardJours: finalRetard,
      hygiene: form.hygiene,
      hygieneNotes: form.hygieneNotes.trim() || undefined,
      actesRealises: form.actesRealises,
      travailEffectue: form.travailEffectue.trim(),
      filHaut: form.filHaut.trim() || undefined,
      filBas: form.filBas.trim() || undefined,
      elastiques: form.elastiques.trim() || undefined,
      dentsRecollees: form.dentsRecollees.trim() || undefined,
      incidents:
        form.incidents.trim() && form.incidents.trim() !== "Aucun incident"
          ? form.incidents.trim()
          : undefined,
      cooperation: form.cooperation,
      prochainRdvValeur:
        Number.isFinite(parsedRdvVal) && parsedRdvVal > 0 ? parsedRdvVal : undefined,
      prochainRdvUnite:
        Number.isFinite(parsedRdvVal) && parsedRdvVal > 0
          ? form.prochainRdvUnite
          : undefined,
      prochainRdvDate: form.prochainRdvDate || undefined,
      prochainRdvObjectif: form.prochainRdvObjectif.trim() || undefined,
      montantVerse:
        Number.isFinite(parsedMontant) && parsedMontant > 0 ? parsedMontant : undefined,
      observations: form.observations.trim() || undefined,
      doctor:
        promptPerformingDoctor && form.selectedDoctor
          ? form.selectedDoctor.doctor
          : existing
          ? existing.doctor
          : performingDoc?.doctor,
      doctorId:
        promptPerformingDoctor && form.selectedDoctor
          ? form.selectedDoctor.doctorId
          : existing
          ? existing.doctorId
          : performingDoc?.doctorId,
      createdAt: existing?.createdAt || nowIso,
      updatedAt: nowIso,
    };

    const nextList = existing
      ? sortedSessions.map((s) => (s.id === existing.id ? record : s))
      : [...sortedSessions, record];

    nextList.sort((a, b) => {
      const dateCmp = (a.date || "").localeCompare(b.date || "");
      if (dateCmp !== 0) return dateCmp;
      return (a.createdAt || "").localeCompare(b.createdAt || "");
    });

    const numbered = nextList.map((item, idx) => ({
      ...item,
      numero: idx + 1,
    }));

    onUpdateSeances(numbered);

    if (form.planifierDansAgenda && form.prochainRdvDate && onAddAppointment) {
      const alreadyExistsOnDate = appointments.some(
        (a) =>
          String(a.patientId) === String(patient.id) &&
          a.date === form.prochainRdvDate &&
          a.status !== "cancelled"
      );
      if (!alreadyExistsOnDate) {
        onAddAppointment({
          id: `app-odf-${Date.now()}`,
          patientId: patient.id,
          patientName: patient.full_name,
          date: form.prochainRdvDate,
          time: form.heureAgenda || "10:00",
          duration: 30,
          reason: (form.observations.trim() || form.prochainRdvObjectif.trim())
            ? `Contrôle Orthodontie : ${form.observations.trim() || form.prochainRdvObjectif.trim()}`
            : "Contrôle Orthodontie (ODF)",
          doctor: patient.doctor || undefined,
          status: "scheduled",
        });
      }
    }

    closeSessionModal();
  };

  const confirmDeleteSession = () => {
    if (!deleteTarget) return;
    const remaining = sortedSessions
      .filter((s) => s.id !== deleteTarget.id)
      .map((item, idx) => ({ ...item, numero: idx + 1 }));
    onUpdateSeances(remaining);
    setDeleteTarget(null);
  };

  const lastSession =
    enrichedSessions.length > 0
      ? enrichedSessions[enrichedSessions.length - 1]
      : null;

  const agendaAlreadyHasDate = Boolean(
    form?.prochainRdvDate &&
      appointments.some(
        (a) =>
          String(a.patientId) === String(patient.id) &&
          a.date === form.prochainRdvDate &&
          a.status !== "cancelled"
      )
  );

  const getPhotoRotation = useCallback(
    (id?: string, defaultRot?: number) => {
      if (id && rotations[id] !== undefined) return rotations[id];
      return defaultRot || 0;
    },
    [rotations]
  );

  const closeLightbox = useCallback(() => {
    setLightboxItem(null);
    setLightboxGallery([]);
    setLightboxIndex(0);
    setLightboxRotate(0);
    setLightboxNegative(false);
  }, []);

  const openLightboxWithItem = useCallback(
    (item: SessionLightboxMedia, gallery: SessionLightboxMedia[]) => {
      const idx = gallery.findIndex((g) => g.id === item.id);
      setLightboxGallery(gallery);
      setLightboxIndex(idx >= 0 ? idx : 0);
      setLightboxItem(item);
      setLightboxRotate(getPhotoRotation(item.id, item.rotation));
      setLightboxNegative(false);
    },
    [getPhotoRotation]
  );

  const navigateLightbox = useCallback(
    (direction: "next" | "prev") => {
      if (lightboxGallery.length <= 1) return;
      const nextIdx =
        direction === "next"
          ? (lightboxIndex + 1) % lightboxGallery.length
          : (lightboxIndex - 1 + lightboxGallery.length) % lightboxGallery.length;
      const nextItem = lightboxGallery[nextIdx];
      setLightboxIndex(nextIdx);
      setLightboxItem(nextItem);
      setLightboxRotate(getPhotoRotation(nextItem.id, nextItem.rotation));
      setLightboxNegative(false);
    },
    [lightboxGallery, lightboxIndex, getPhotoRotation]
  );

  useEffect(() => {
    if (confirmPhotoDelete) {
      const handleEsc = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopImmediatePropagation();
          setConfirmPhotoDelete(null);
        }
      };
      window.addEventListener("keydown", handleEsc, true);
      return () => window.removeEventListener("keydown", handleEsc, true);
    }

    if (!lightboxItem) return;

    const handleLightboxKeys = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        closeLightbox();
      } else if (e.key === "ArrowRight" && lightboxGallery.length > 1) {
        e.preventDefault();
        navigateLightbox("next");
      } else if (e.key === "ArrowLeft" && lightboxGallery.length > 1) {
        e.preventDefault();
        navigateLightbox("prev");
      }
    };

    window.addEventListener("keydown", handleLightboxKeys, true);
    return () => window.removeEventListener("keydown", handleLightboxKeys, true);
  }, [confirmPhotoDelete, lightboxItem, lightboxGallery.length, closeLightbox, navigateLightbox]);

  const handleRotateLightboxImage = async () => {
    if (!lightboxItem) return;
    const nextRot = ((lightboxRotate + 90) % 360 + 360) % 360;
    setLightboxRotate(nextRot);
    setRotations((prev) => ({ ...prev, [lightboxItem.id]: nextRot }));

    if (lightboxItem.canPersistRotation && !String(patientId).startsWith("sim-")) {
      try {
        await fetch(
          `/api/photos/${encodeURIComponent(lightboxItem.id)}/rotation`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ rotation: nextRot }),
          }
        );
      } catch (err) {
        console.warn("PATCH rotation failed", err);
      }
    }
  };

  const pickImagesForChannel = async (
    channel: "photos" | "radios",
    title: string,
    fallbackRef: React.RefObject<HTMLInputElement | null>
  ): Promise<string[] | null> => {
    const electronAPI = (window as unknown as {
      electronAPI?: {
        pickMediaFiles?: (opts: {
          key: string;
          title: string;
          multiple: boolean;
        }) => Promise<{ error?: unknown; canceled?: boolean; dataUrls?: string[] }>;
      };
    }).electronAPI;
    if (electronAPI?.pickMediaFiles) {
      try {
        const res = await electronAPI.pickMediaFiles({
          key: channel,
          title,
          multiple: true,
        });
        if (!res?.error) {
          if (res?.canceled) return null;
          return Array.isArray(res?.dataUrls) ? res.dataUrls : [];
        }
      } catch (err) {
        console.warn("electronAPI.pickMediaFiles failed, falling back", err);
      }
    }

    const showOpenFilePicker = (window as unknown as {
      showOpenFilePicker?: (opts: unknown) => Promise<Array<{ getFile: () => Promise<File> }>>;
    }).showOpenFilePicker;
    if (typeof showOpenFilePicker === "function") {
      try {
        const handles = await showOpenFilePicker({
          id: channel === "photos" ? "saned-odf-session-photos" : "saned-odf-session-radios",
          startIn: "pictures",
          multiple: true,
          types: [
            {
              description: "Images",
              accept: {
                "image/*": [".png", ".jpg", ".jpeg", ".webp", ".bmp", ".gif", ".tif", ".tiff", ".heic", ".heif"],
              },
            },
          ],
        });
        const files: File[] = await Promise.all(handles.map((h) => h.getFile()));
        return await readFilesAsDataUrls(files);
      } catch (err: unknown) {
        if ((err as { name?: string })?.name === "AbortError") {
          return null;
        }
      }
    }

    fallbackRef.current?.click();
    return null;
  };

  const saveSessionMediaUrls = async (
    validUrls: string[],
    sessionId: string,
    sessionNumero: number,
    kind: "photo" | "radio"
  ) => {
    if (validUrls.length === 0 || !patientId) return;
    setUploadingMediaState({ sessionId, kind });
    try {
      const created: PatientPhoto[] = [];
      for (let i = 0; i < validUrls.length; i += 1) {
        const compressed = await compressSessionImage(validUrls[i]);
        const id = `${kind === "photo" ? "photo" : "radio"}-${Date.now()}-${i}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;

        const newItem: PatientPhoto = {
          id,
          patientId,
          treatmentKey: sessionId,
          type: kind === "photo" ? "general" : "xray",
          tag:
            kind === "photo"
              ? `ODF - Séance ${sessionNumero}`
              : `ODF - Radio Séance ${sessionNumero}`,
          date: new Date().toISOString(),
          url: compressed,
        };

        if (storage?.savePhoto) {
          try {
            await storage.savePhoto(newItem);
          } catch (err) {
            console.warn("storage.savePhoto failed", err);
          }
        }
        created.push(newItem);
      }

      if (!String(patientId).startsWith("sim-")) {
        try {
          await fetch("/api/photos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(created),
          });
        } catch (err) {
          console.warn("fetch /api/photos POST failed", err);
        }
      }

      setPatientPhotos((prev) => {
        const seen = new Set<string>();
        return [...created, ...prev].filter((p) => {
          if (!p || !p.id || seen.has(p.id)) return false;
          seen.add(p.id);
          return true;
        });
      });
    } catch (err) {
      console.error("Failed to upload session media", err);
    } finally {
      setUploadingMediaState(null);
    }
  };

  const handleConfirmDeleteMedia = async () => {
    if (!confirmPhotoDelete) return;
    const { id } = confirmPhotoDelete;
    try {
      if (storage?.deletePhoto) {
        await storage.deletePhoto(id);
      } else {
        await fetch(`/api/photos/${encodeURIComponent(id)}`, {
          method: "DELETE",
        });
      }
      setPatientPhotos((prev) => prev.filter((p) => p.id !== id));
      if (lightboxItem && lightboxItem.id === id) {
        const remaining = lightboxGallery.filter((item) => item.id !== id);
        if (remaining.length === 0) {
          closeLightbox();
        } else {
          const nextIdx = Math.min(Math.max(0, lightboxIndex), remaining.length - 1);
          const nextMedia = remaining[nextIdx];
          setLightboxGallery(remaining);
          setLightboxIndex(nextIdx);
          setLightboxItem(nextMedia);
          setLightboxRotate(getPhotoRotation(nextMedia?.id, nextMedia?.rotation));
          setLightboxNegative(false);
        }
      }
    } catch (err) {
      console.error("Failed to delete session media", err);
    } finally {
      setConfirmPhotoDelete(null);
    }
  };

  const getMediaForSession = useCallback(
    (session: ODFSeanceRecord) => {
      const sessionDateKey = getIsoDateKey(session.date);
      const matching = patientPhotos.filter((p) => {
        if (!p || !p.url) return false;
        if (p.treatmentKey) {
          return String(p.treatmentKey) === String(session.id);
        }
        return (
          Boolean(sessionDateKey) &&
          isOdfPhotoRecord(p) &&
          getIsoDateKey(p.date) === sessionDateKey
        );
      });

      const seenUrls = new Set<string>();
      const photos: PatientPhoto[] = [];
      const radios: PatientPhoto[] = [];

      for (const item of matching) {
        if (seenUrls.has(item.url)) continue;
        seenUrls.add(item.url);
        if (item.type === "xray") {
          radios.push(item);
        } else {
          photos.push(item);
        }
      }

      return { photos, radios };
    },
    [patientPhotos]
  );

  const totalVersement = useMemo(
    () =>
      enrichedSessions.reduce(
        (sum, s) => sum + (typeof s.montantVerse === "number" && s.montantVerse > 0 ? s.montantVerse : 0),
        0
      ),
    [enrichedSessions]
  );

  const sessionModalMarkup =
    isModalOpen && form ? (
      <div
        className="fixed inset-0 z-[260] bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-labelledby="odf-seance-modal-title"
      >
        <div className={`w-full max-w-[96vw] xl:max-w-[1400px] rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col`}>
          {/* En-tête modal */}
          <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
            <div className="min-w-0">
              <h3
                id="odf-seance-modal-title"
                className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
              >
                {editingSessionId
                  ? `Modifier la séance ${
                      sortedSessions.findIndex((s) => s.id === editingSessionId) + 1
                    }`
                  : `Nouvelle séance — Séance ${sortedSessions.length + 1}`}
              </h3>
              <p className={`text-[11px] font-semibold ${odfTheme.accentIcon} truncate`}>
                {patient.full_name}
              </p>
            </div>

            <button
              type="button"
              onClick={closeSessionModal}
              aria-label="Fermer la fenêtre"
              className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <X size={17} />
            </button>
          </div>

          <form
            onSubmit={handleSaveSession}
            style={{ backgroundColor: odfTheme.pageBgHex }}
            className={`flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 ${odfTheme.pageBgClass}`}
          >
            {formError && (
              <div className="rounded-xl bg-rose-50 border border-rose-300 px-3.5 py-2.5 text-xs font-bold text-rose-800 flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            {promptPerformingDoctor && (
              <PerformingDoctorSelector
                patientDoctor={patient?.doctor}
                patientDoctorId={patient?.doctorId}
                value={form.selectedDoctor || null}
                onChange={(doc) => {
                  setForm({ ...form, selectedDoctor: doc });
                  if (formError === "Veuillez sélectionner le médecin ayant réalisé cette séance.") {
                    setFormError(null);
                  }
                }}
                lockedDoctorName={lockedDoctorName}
                role={role}
                label="Médecin ayant réalisé la séance"
                compact
              />
            )}

            {/* Corps du formulaire divisé en 3 colonnes */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
              {/* COLONNE GAUCHE : Date, Hygiène, Incident */}
              <div className={`${odfTheme.softBg} rounded-2xl border ${odfTheme.subBorder} p-4 shadow-2xs space-y-3.5`}>
                {/* Date de la séance */}
                <div className="space-y-1">
                  <label
                    htmlFor="seance-date"
                    className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                  >
                    Date de la séance
                  </label>
                  <input
                    id="seance-date"
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => {
                      const nextDate = e.target.value;
                      const parsedVal = Number(form.prochainRdvValeur);
                      const nextPlanned =
                        Number.isFinite(parsedVal) && parsedVal > 0
                          ? addIntervalToIso(
                              nextDate,
                              parsedVal,
                              form.prochainRdvUnite
                            )
                          : form.prochainRdvDate;
                      setForm({
                        ...form,
                        date: nextDate,
                        prochainRdvDate: nextPlanned,
                      });
                    }}
                    className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800 outline-none ${odfTheme.focusBorder}`}
                  />
                </div>

                {/* Hygiène constatée */}
                <div className="space-y-2 pt-2.5 border-t border-slate-200/70">
                  <span className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                    Hygiène constatée à l&apos;examen
                  </span>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(["Bonne", "Moyenne", "Insuffisante"] as ODFSeanceHygiene[]).map(
                      (h) => {
                        const active = form.hygiene === h;
                        const style = getHygieneStyle(h);
                        return (
                          <button
                            key={h}
                            type="button"
                            onClick={() => setForm({ ...form, hygiene: h })}
                            className={`h-10 px-2 rounded-xl border text-[11px] font-black flex items-center justify-center gap-1 transition-all cursor-pointer ${
                              active
                                ? `${style.surface} ${odfTheme.ringActive} shadow-xs`
                                : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                            }`}
                          >
                            {style.icon}
                            <span className="truncate">{h}</span>
                          </button>
                        );
                      }
                    )}
                  </div>

                  <input
                    type="text"
                    value={form.hygieneNotes}
                    onChange={(e) =>
                      setForm({ ...form, hygieneNotes: e.target.value })
                    }
                    placeholder="Remarque sur l'hygiène..."
                    className={`w-full h-9 px-3 rounded-xl bg-slate-50/90 border border-slate-200 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                  />
                </div>

                {/* Incident / Casse constatée */}
                {(() => {
                  const normIncidentQuery = normalizeSearchText(
                    form.incidents
                  );
                  const filteredIncidents =
                    isIncidentFiltering && normIncidentQuery
                      ? INCIDENTS_PRESETS.filter((inc) =>
                          normalizeSearchText(inc).includes(normIncidentQuery)
                        )
                      : [...INCIDENTS_PRESETS];
                  const showIncidentMenu =
                    isIncidentDropdownOpen && filteredIncidents.length > 0;

                  return (
                    <div
                      ref={incidentDropdownRef}
                      className="space-y-1 relative"
                    >
                      <label
                        htmlFor="seance-incidents"
                        className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                      >
                        Incident / Casse constatée
                      </label>
                      <div className="relative">
                        <input
                          id="seance-incidents"
                          type="text"
                          value={form.incidents}
                          onFocus={() => {
                            setIsIncidentFiltering(false);
                            setIsIncidentDropdownOpen(true);
                          }}
                          onClick={() => {
                            setIsIncidentFiltering(false);
                            setIsIncidentDropdownOpen(true);
                          }}
                          onChange={(e) => {
                            setIsIncidentFiltering(true);
                            setIsIncidentDropdownOpen(true);
                            setForm({ ...form, incidents: e.target.value });
                          }}
                          placeholder="Aucun incident ou saisir librement..."
                          className={`w-full h-10 pl-3 pr-8 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800 outline-none ${odfTheme.focusBorder}`}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setIsIncidentFiltering(false);
                            setIsIncidentDropdownOpen((prev) => !prev);
                          }}
                          aria-label="Afficher les options d'incident"
                          className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                        >
                          <ChevronDown
                            size={14}
                            className={`transition-transform ${
                              showIncidentMenu ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      {showIncidentMenu && (
                        <div className={`absolute left-0 right-0 bottom-full mb-1.5 z-30 rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl p-2.5 space-y-2`}>
                          <div className="flex items-center justify-between gap-2 pb-1 border-b border-slate-100">
                            <span className="text-[10px] font-black uppercase tracking-wider text-slate-500">
                              Choisir un incident ou écrire
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsIncidentDropdownOpen(false)}
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 cursor-pointer"
                            >
                              Fermer
                            </button>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {filteredIncidents.map((inc) => {
                              const active =
                                form.incidents.trim().toLowerCase() ===
                                inc.toLowerCase();
                              return (
                                <button
                                  key={inc}
                                  type="button"
                                  onClick={() => {
                                    setForm({ ...form, incidents: inc });
                                    setIsIncidentFiltering(false);
                                    setIsIncidentDropdownOpen(false);
                                  }}
                                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-1.5 text-left transition-all cursor-pointer ${
                                    active
                                      ? `${odfTheme.solidBg} text-white border-transparent shadow-xs`
                                      : `bg-slate-50 ${odfTheme.accentText} border-slate-200 ${odfTheme.hoverSoftBg} ${odfTheme.hoverCardBorder}`
                                  }`}
                                >
                                  <span className="truncate">{inc}</span>
                                  {active && (
                                    <Check
                                      size={12}
                                      strokeWidth={3}
                                      className="shrink-0"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* COLONNE MILIEU : Ce qui a été fait durant la séance */}
              <div className="bg-[#f79494] rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3.5">
                <span className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                  Ce qui a été fait durant la séance
                </span>

                {(() => {
                  const textParts = form.travailEffectue.split(/[\n,]+/);
                  const rawQuery = textParts[textParts.length - 1] || "";
                  const normQuery = normalizeSearchText(rawQuery);
                  const filteredGestes =
                    isActesFiltering && normQuery
                      ? GESTES_ORTHO_RAPIDES.filter((g) =>
                          normalizeSearchText(g).includes(normQuery)
                        )
                      : [...GESTES_ORTHO_RAPIDES];
                  const showActesMenu =
                    isActesDropdownOpen && filteredGestes.length > 0;

                  return (
                    <div
                      ref={actesDropdownRef}
                      className="relative space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="seance-travail-effectue"
                          className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                        >
                          Détails des actes effectués
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setIsActesFiltering(false);
                            setIsActesDropdownOpen((prev) => !prev);
                          }}
                          className={`px-2 py-0.5 rounded-lg bg-slate-50 ${odfTheme.hoverSoftBg} border border-slate-300 text-[10.5px] font-bold ${odfTheme.accentText} flex items-center gap-1 cursor-pointer transition-colors shadow-2xs`}
                        >
                          <span>
                            Gestes rapides
                            {form.actesRealises.length > 0
                              ? ` (${form.actesRealises.length})`
                              : ""}
                          </span>
                          <ChevronDown
                            size={12}
                            className={`transition-transform ${
                              showActesMenu ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                      </div>

                      <textarea
                        id="seance-travail-effectue"
                        rows={4}
                        value={form.travailEffectue}
                        onFocus={() => {
                          setIsActesFiltering(false);
                          setIsActesDropdownOpen(true);
                        }}
                        onClick={() => {
                          setIsActesFiltering(false);
                          setIsActesDropdownOpen(true);
                        }}
                        onChange={(e) => {
                          const val = e.target.value;
                          const normVal = normalizeSearchText(val);
                          setIsActesFiltering(true);
                          setIsActesDropdownOpen(true);
                          setForm({
                            ...form,
                            travailEffectue: val,
                            actesRealises: form.actesRealises.filter((g) =>
                              normVal.includes(normalizeSearchText(g))
                            ),
                          });
                        }}
                        placeholder="Cliquer pour choisir des gestes ou décrire librement ce qui a été réalisé..."
                        className={`w-full rounded-xl bg-white px-3 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 border border-slate-300 outline-none ${odfTheme.focusBorder} resize-y`}
                      />

                      {showActesMenu && (
                        <div className={`absolute left-0 right-0 top-full mt-1.5 z-30 rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl p-3 space-y-2.5`}>
                          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-100">
                            <span className={`text-[10.5px] font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                              Gestes cliniques rapides
                            </span>
                            <button
                              type="button"
                              onClick={() => setIsActesDropdownOpen(false)}
                              className="px-2 py-0.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[10.5px] font-bold text-slate-700 cursor-pointer"
                            >
                              Fermer
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                            {filteredGestes.map((geste) => {
                              const normGeste = normalizeSearchText(geste);
                              const normCurrent = normalizeSearchText(
                                form.travailEffectue
                              );
                              const selected =
                                form.actesRealises.includes(geste) ||
                                normCurrent.includes(normGeste);
                              return (
                                <button
                                  key={geste}
                                  type="button"
                                  onClick={() => {
                                    let nextText = form.travailEffectue;
                                    let nextActes = [...form.actesRealises];

                                    if (selected) {
                                      nextActes = nextActes.filter(
                                        (g) => g !== geste
                                      );
                                      const parts = nextText
                                        .split(",")
                                        .map((part) => part.trim())
                                        .filter(
                                          (part) =>
                                            part.length > 0 &&
                                            normalizeSearchText(part) !==
                                              normGeste
                                        );
                                      nextText = parts.join(", ");
                                    } else {
                                      if (!nextActes.includes(geste)) {
                                        nextActes.push(geste);
                                      }
                                      if (
                                        isActesFiltering &&
                                        normQuery &&
                                        normGeste.includes(normQuery)
                                      ) {
                                        const idx =
                                          nextText.lastIndexOf(rawQuery);
                                        if (idx >= 0) {
                                          nextText = nextText
                                            .slice(0, idx)
                                            .replace(/[\s,]+$/, "");
                                        }
                                      } else {
                                        nextText = nextText.replace(
                                          /[\s,]+$/,
                                          ""
                                        );
                                      }
                                      nextText = nextText
                                        ? `${nextText}, ${geste}`
                                        : geste;
                                    }

                                    setIsActesFiltering(false);
                                    setForm({
                                      ...form,
                                      actesRealises: nextActes,
                                      travailEffectue: nextText,
                                    });
                                  }}
                                  className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center justify-between gap-2 text-left transition-all cursor-pointer ${
                                    selected
                                      ? `${odfTheme.solidBg} text-white border-transparent shadow-xs`
                                      : `bg-slate-50 ${odfTheme.accentText} border-slate-200 ${odfTheme.hoverSoftBg} ${odfTheme.hoverCardBorder}`
                                  }`}
                                >
                                  <span className="truncate">{geste}</span>
                                  {selected && (
                                    <Check
                                      size={12}
                                      strokeWidth={3}
                                      className="shrink-0"
                                    />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Arcs & détails techniques */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="seance-fil-haut"
                      className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                    >
                      Arc / Fil arcade sup.
                    </label>
                    <input
                      id="seance-fil-haut"
                      list="odf-arcs-presets"
                      value={form.filHaut}
                      onChange={(e) =>
                        setForm({ ...form, filHaut: e.target.value })
                      }
                      placeholder="NiTi .016, Acier..."
                      className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 outline-none ${odfTheme.focusBorder}`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="seance-fil-bas"
                      className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                    >
                      Arc / Fil arcade inf.
                    </label>
                    <input
                      id="seance-fil-bas"
                      list="odf-arcs-presets"
                      value={form.filBas}
                      onChange={(e) =>
                        setForm({ ...form, filBas: e.target.value })
                      }
                      placeholder="NiTi .014, Acier..."
                      className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-800 outline-none ${odfTheme.focusBorder}`}
                    />
                  </div>

                  <datalist id="odf-arcs-presets">
                    {ARCS_ORTHO_PRESETS.map((arc) => (
                      <option key={arc} value={arc} />
                    ))}
                  </datalist>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="seance-elastiques"
                      className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                    >
                      Élastiques (type, force)
                    </label>
                    <input
                      id="seance-elastiques"
                      type="text"
                      value={form.elastiques}
                      onChange={(e) =>
                        setForm({ ...form, elastiques: e.target.value })
                      }
                      placeholder="Ex : Classe II 3/16"
                      className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800 outline-none ${odfTheme.focusBorder}`}
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="seance-dents-recollees"
                      className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                    >
                      Brackets recollés (FDI)
                    </label>
                    <input
                      id="seance-dents-recollees"
                      type="text"
                      value={form.dentsRecollees}
                      onChange={(e) =>
                        setForm({ ...form, dentsRecollees: e.target.value })
                      }
                      placeholder="Ex : 13, 24, 36"
                      className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800 outline-none ${odfTheme.focusBorder}`}
                    />
                  </div>
                </div>
              </div>

              {/* COLONNE DROITE : Prochain rendez-vous, Observation, Prix */}
              <div className="bg-[#a2e6be] rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3.5">
                <span className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                  Prochain rendez-vous
                </span>

                <div className="grid grid-cols-1 xl:grid-cols-12 gap-2.5 items-end">
                  {(() => {
                    const delaiQuery = form.prochainRdvValeur.trim();
                    const filteredDelais =
                      isDelaiFiltering && delaiQuery
                        ? PROCHAIN_RDV_PRESETS.filter(
                            (preset) =>
                              String(preset.valeur).includes(delaiQuery) ||
                              normalizeSearchText(preset.label).includes(
                                normalizeSearchText(delaiQuery)
                              )
                          )
                        : [...PROCHAIN_RDV_PRESETS];
                    const showDelaiMenu =
                      isDelaiDropdownOpen && filteredDelais.length > 0;

                    return (
                      <div
                        ref={delaiDropdownRef}
                        className="xl:col-span-4 space-y-1 relative"
                      >
                        <label
                          htmlFor="seance-rdv-val"
                          className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                        >
                          Délai (jours) <span className="text-rose-700">*</span>
                        </label>
                        <div className="relative">
                          <input
                            id="seance-rdv-val"
                            type="number"
                            min={1}
                            value={form.prochainRdvValeur}
                            onFocus={() => {
                              setIsDelaiFiltering(false);
                              setIsDelaiDropdownOpen(true);
                            }}
                            onClick={() => {
                              setIsDelaiFiltering(false);
                              setIsDelaiDropdownOpen(true);
                            }}
                            onChange={(e) => {
                              setIsDelaiFiltering(true);
                              setIsDelaiDropdownOpen(true);
                              updateNextRdvFromInterval(
                                form.date,
                                e.target.value,
                                "Jours"
                              );
                            }}
                            placeholder="Choisir..."
                            className={`w-full h-10 pl-3 pr-7 rounded-xl bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800 placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 outline-none ${odfTheme.focusBorder}`}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setIsDelaiFiltering(false);
                              setIsDelaiDropdownOpen((prev) => !prev);
                            }}
                            aria-label="Afficher les délais rapides"
                            className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                          >
                            <ChevronDown
                              size={14}
                              className={`transition-transform ${
                                showDelaiMenu ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                        </div>

                        {showDelaiMenu && (
                          <div className={`absolute left-0 top-full mt-1.5 z-30 w-60 rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl p-2.5 space-y-1.5`}>
                            <div className="px-1 pb-1 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-500">
                              Choisir un délai (jours)
                            </div>
                            {filteredDelais.map((preset) => {
                              const active =
                                Number(form.prochainRdvValeur) ===
                                preset.valeur;
                              const previewIso = addIntervalToIso(
                                form.date,
                                preset.valeur,
                                "Jours"
                              );
                              const previewWeekday =
                                formatWeekdayFr(previewIso);
                              return (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => {
                                    updateNextRdvFromInterval(
                                      form.date,
                                      String(preset.valeur),
                                      "Jours"
                                    );
                                    setIsDelaiFiltering(false);
                                    setIsDelaiDropdownOpen(false);
                                  }}
                                  className={`w-full px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-all cursor-pointer ${
                                    active
                                      ? `${odfTheme.solidBg} text-white border-transparent shadow-xs`
                                      : `bg-slate-50 ${odfTheme.accentText} border-slate-200 ${odfTheme.hoverSoftBg} ${odfTheme.hoverCardBorder}`
                                  }`}
                                >
                                  <span className="font-black">
                                    {preset.label}
                                  </span>
                                  <span
                                    className={`text-[10.5px] font-bold tabular-nums ${
                                      active
                                        ? odfTheme.accentIcon
                                        : "text-slate-500"
                                    }`}
                                  >
                                    {previewWeekday
                                      ? `${previewWeekday.slice(0, 3)}. ${formatDateShortFr(previewIso)}`
                                      : formatDateShortFr(previewIso)}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}

                  <div className="xl:col-span-8 space-y-1">
                    <label
                      htmlFor="seance-rdv-date"
                      className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                    >
                      Date calculée du prochain RDV <span className="text-rose-700">*</span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="seance-rdv-date"
                        type="date"
                        required
                        value={form.prochainRdvDate}
                        onChange={(e) => {
                          const nextRdvDate = e.target.value;
                          const daysDiff = diffDaysIso(nextRdvDate, form.date);
                          if (nextRdvDate && formError) {
                            setFormError(null);
                          }
                          setForm({
                            ...form,
                            prochainRdvDate: nextRdvDate,
                            prochainRdvValeur:
                              daysDiff !== null && daysDiff > 0
                                ? String(daysDiff)
                                : !nextRdvDate
                                  ? ""
                                  : form.prochainRdvValeur,
                            prochainRdvUnite: "Jours",
                          });
                        }}
                        className={`flex-1 min-w-0 h-10 px-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800 outline-none ${odfTheme.focusBorder}`}
                      />
                      {formatWeekdayFr(form.prochainRdvDate) && (
                        <span className={`h-10 px-3 rounded-xl ${odfTheme.solidBg} text-white text-xs font-black tracking-wide flex items-center justify-center shrink-0 whitespace-nowrap shadow-xs`}>
                          {formatWeekdayFr(form.prochainRdvDate)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="seance-observations"
                    className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                  >
                    Note pour la prochaine séance
                  </label>
                  <input
                    id="seance-observations"
                    type="text"
                    value={form.observations}
                    onChange={(e) =>
                      setForm({ ...form, observations: e.target.value })
                    }
                    placeholder="Note pour la prochaine séance..."
                    className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800 outline-none ${odfTheme.focusBorder}`}
                  />
                </div>

                {onAddAppointment && form.prochainRdvDate && (
                  <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <label className={`flex items-center gap-2 text-xs font-bold ${odfTheme.accentText} cursor-pointer`}>
                      <input
                        type="checkbox"
                        checked={form.planifierDansAgenda}
                        disabled={agendaAlreadyHasDate}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            planifierDansAgenda: e.target.checked,
                          })
                        }
                        className="w-4 h-4 rounded border-slate-300"
                      />
                      <CalendarPlus size={14} className={`${odfTheme.accentHighlight} shrink-0`} />
                      <span>
                        {agendaAlreadyHasDate
                          ? "RDV déjà dans l'agenda à cette date"
                          : "Planifier aussi dans l'agenda"}
                      </span>
                    </label>

                    {form.planifierDansAgenda && !agendaAlreadyHasDate && (
                      <div className="flex items-center gap-2">
                        <label
                          htmlFor="seance-agenda-heure"
                          className="text-[11px] font-bold text-slate-600"
                        >
                          Heure :
                        </label>
                        <input
                          id="seance-agenda-heure"
                          type="time"
                          value={form.heureAgenda}
                          onChange={(e) =>
                            setForm({ ...form, heureAgenda: e.target.value })
                          }
                          className="h-8 px-2 rounded-lg bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* Prix / Versement reçu */}
                <div className="space-y-1 pt-2.5 border-t border-slate-100">
                  <label
                    htmlFor="seance-montant"
                    className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                  >
                    Versement reçu ({currency}, optionnel)
                  </label>
                  <input
                    id="seance-montant"
                    type="number"
                    min={0}
                    value={form.montantVerse}
                    onChange={(e) =>
                      setForm({ ...form, montantVerse: e.target.value })
                    }
                    placeholder="Ex : 5000"
                    className={`w-full h-10 px-3 rounded-xl bg-white border border-slate-300 text-xs font-bold font-mono tabular-nums text-slate-800 outline-none ${odfTheme.focusBorder}`}
                  />
                </div>
              </div>
            </div>

            {/* Actions du formulaire */}
            <div className="pt-3 border-t border-slate-200/80 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={closeSessionModal}
                className="h-10 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
              >
                Annuler
              </button>
              <button
                type="submit"
                className={`h-10 px-5 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-colors cursor-pointer shadow-sm`}
              >
                <Check size={15} strokeWidth={2.8} />
                <span>
                  {editingSessionId
                    ? "Enregistrer les modifications"
                    : "Enregistrer la séance"}
                </span>
              </button>
            </div>
          </form>
        </div>
      </div>
    ) : null;

  if (modalOnlyNewSession) {
    if (!sessionModalMarkup) return null;
    return typeof document !== "undefined"
      ? createPortal(sessionModalMarkup, document.body)
      : sessionModalMarkup;
  }

  return (
    <div className="w-full max-w-full pb-12">
      <input
        ref={photoFileInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          const files = e.target.files;
          const pending = pendingUploadRef.current;
          if (files && files.length > 0 && pending) {
            void readFilesAsDataUrls(Array.from(files)).then((urls) =>
              saveSessionMediaUrls(urls, pending.sessionId, pending.sessionNumero, "photo")
            );
          }
          e.target.value = "";
        }}
      />

      {/* Barre d'en-tête et résumé global des séances */}
      <div className="w-full max-w-[1440px] mx-auto mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className={`flex flex-wrap items-center gap-x-2.5 gap-y-1 ${odfTheme.accentText}`}>
          <h2 className="text-sm sm:text-base font-black uppercase tracking-wider">
            Suivi des séances d&apos;orthodontie
          </h2>
          <span aria-hidden="true" className="opacity-45">·</span>
          <span className="text-xs sm:text-sm font-semibold opacity-90 tabular-nums">
            {enrichedSessions.length}{" "}
            {enrichedSessions.length > 1 ? "séances enregistrées" : "séance enregistrée"}
          </span>
          {lastSession && (
            <>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="text-xs sm:text-sm font-medium opacity-80 tabular-nums">
                Dernière le {formatDateShortFr(lastSession.date)}
              </span>
            </>
          )}
          {totalVersement > 0 && (
            <>
              <span aria-hidden="true" className="opacity-45">·</span>
              <span className="text-xs sm:text-sm font-bold text-emerald-700 tabular-nums">
                Total versé : {totalVersement.toLocaleString("fr-FR")} {currency}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={openNewSessionModal}
          className={`h-9 sm:h-10 px-4 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider inline-flex items-center justify-center gap-1.5 shadow-md transition-all cursor-pointer active:scale-95 whitespace-nowrap shrink-0`}
        >
          <Plus size={15} strokeWidth={2.75} className="shrink-0" />
          <span>Nouvelle séance</span>
        </button>
      </div>

      {/* Liste verticale des séances avec séparateur horizontal et galerie média dessous */}
      {displayedSessions.length > 0 ? (
        <div className="w-full">
          {displayedSessions.map((session, index) => {
            const origIndex = sortedSessions.findIndex((s) => s.id === session.id);
            const delayInfo = getDelaySummary(session.computedDelay);
            const hygieneInfo = getHygieneStyle(session.hygiene);
            const { photos: sessionPhotos, radios: sessionRadios } = getMediaForSession(session);
            const totalSessionMedia = sessionPhotos.length + sessionRadios.length;
            const hasSessionMedia = totalSessionMedia > 0;
            const isUploadingPhoto =
              uploadingMediaState?.sessionId === session.id &&
              uploadingMediaState?.kind === "photo";

            const sessionGallery: SessionLightboxMedia[] = [
              ...sessionPhotos.map((p) => ({
                id: p.id,
                url: p.url,
                title:
                  p.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                  `Photo · Séance ${session.displayNumero}`,
                date: p.date,
                type: "photo" as const,
                rotation: getPhotoRotation(p.id, p.rotation),
                canPersistRotation: !String(p.id).startsWith("sim-"),
              })),
              ...sessionRadios.map((r) => ({
                id: r.id,
                url: r.url,
                title:
                  r.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                  `Radio · Séance ${session.displayNumero}`,
                date: r.date,
                type: "radiology" as const,
                rotation: getPhotoRotation(r.id, r.rotation),
                canPersistRotation: !String(r.id).startsWith("sim-"),
              })),
            ];

            const workDoneText =
              session.travailEffectue ||
              (session.actesRealises && session.actesRealises.length > 0
                ? session.actesRealises.join(" · ")
                : "Séance d'orthodontie");

            const extraActes =
              session.travailEffectue &&
              session.actesRealises &&
              session.actesRealises.length > 0
                ? session.actesRealises
                : [];

            const hasBiomechanics = Boolean(
              session.filHaut ||
                session.filBas ||
                session.elastiques ||
                session.dentsRecollees
            );

            const hasIncident = Boolean(
              session.incidents && session.incidents !== "Aucun incident"
            );

            const prevDisplayed = index > 0 ? displayedSessions[index - 1] : null;
            const intervalDaysAbove =
              prevDisplayed && typeof prevDisplayed.elapsedDays === "number"
                ? prevDisplayed.elapsedDays
                : null;

            return (
              <React.Fragment key={session.id}>
                {index > 0 && (
                  <div className="w-full max-w-[1440px] mx-auto my-4">
                    <div className="w-full md:w-[460px] lg:w-[500px] xl:w-[520px] flex flex-col items-center gap-1.5">
                      <ArrowUp size={15} strokeWidth={2.4} className={`${odfTheme.accentText} opacity-80`} />
                      {intervalDaysAbove !== null && (
                        <div className={`px-8 py-1.5 rounded-full bg-white border ${odfTheme.subBorder} shadow-xs text-xs font-bold ${odfTheme.accentText} tabular-nums`}>
                          Intervalle : {intervalDaysAbove} j
                        </div>
                      )}
                    </div>
                  </div>
                )}

                <section
                  aria-label={`Séance ${session.displayNumero}`}
                  className="w-full max-w-[1440px] mx-auto flex flex-col md:flex-row md:items-start gap-4 lg:gap-6"
                >
                  {/* Carte de la séance à gauche (format compact) */}
                  <div className={`w-full md:w-[460px] lg:w-[500px] xl:w-[520px] shrink-0 rounded-2xl border ${odfTheme.cardBorder} bg-white shadow-md overflow-hidden`}>
                    {/* En-tête de la carte */}
                    <div className={`px-4 py-2.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-2`}>
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-black uppercase tracking-wider text-white tabular-nums whitespace-nowrap">
                          Séance {session.displayNumero}
                        </span>
                        <span aria-hidden="true" className="text-white/40">
                          ·
                        </span>
                        <span className={`text-xs sm:text-[13px] font-semibold ${odfTheme.accentIcon} tabular-nums whitespace-nowrap truncate`}>
                          {formatDateFr(session.date)}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={isUploadingPhoto}
                          onClick={async () => {
                            pendingUploadRef.current = {
                              sessionId: session.id,
                              sessionNumero: session.displayNumero,
                              kind: "photo",
                            };
                            const urls = await pickImagesForChannel(
                              "photos",
                              `Importer des photos · Séance ${session.displayNumero}`,
                              photoFileInputRef
                            );
                            if (urls && urls.length > 0) {
                              await saveSessionMediaUrls(
                                urls,
                                session.id,
                                session.displayNumero,
                                "photo"
                              );
                            }
                          }}
                          className="h-8 px-2.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-300/35 text-emerald-100 text-xs font-bold transition-colors cursor-pointer disabled:opacity-60 inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                          title={`Ajouter des photos pour la séance ${session.displayNumero}`}
                        >
                          {isUploadingPhoto ? (
                            <Loader2 size={13} className="animate-spin shrink-0" />
                          ) : (
                            <Plus size={13} strokeWidth={2.5} className="shrink-0" />
                          )}
                          <span>
                            Photo{totalSessionMedia > 0 ? ` (${totalSessionMedia})` : ""}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openEditSessionModal(session, origIndex)}
                          className="h-8 w-8 rounded-lg bg-white/10 hover:bg-white/20 border border-white/20 text-white transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
                          title="Modifier cette séance"
                          aria-label="Modifier cette séance"
                        >
                          <Edit2 size={14} className="shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(session)}
                          className="h-8 w-8 rounded-lg bg-white/10 hover:bg-rose-600 border border-white/20 hover:border-rose-500 text-rose-200 hover:text-white transition-colors cursor-pointer inline-flex items-center justify-center shrink-0"
                          title="Supprimer cette séance"
                          aria-label="Supprimer cette séance"
                        >
                          <Trash2 size={14} className="shrink-0" />
                        </button>
                      </div>
                    </div>

                    {/* Bandeau Hygiène + Retard */}
                    <div
                      onClick={() => openEditSessionModal(session, origIndex)}
                      className={`px-4 py-2 border-b flex items-center justify-between gap-2 text-xs font-bold cursor-pointer select-none ${
                        session.hygiene === "Bonne"
                          ? "bg-[#e7f5ea] border-emerald-200/80 text-emerald-800"
                          : session.hygiene === "Moyenne"
                            ? "bg-amber-50 border-amber-200/80 text-amber-800"
                            : "bg-rose-50 border-rose-200/80 text-rose-800"
                      }`}
                    >
                      <div className="inline-flex items-center gap-1.5 min-w-0">
                        {hygieneInfo.icon}
                        <span>Hygiène : {hygieneInfo.label}</span>
                      </div>

                      {typeof session.computedDelay === "number" && (
                        <span
                          className={`tabular-nums whitespace-nowrap font-bold ${
                            session.computedDelay > 0
                              ? "text-rose-600"
                              : session.computedDelay === 0
                                ? "text-emerald-700"
                                : "text-sky-700"
                          }`}
                        >
                          {delayInfo.label}
                        </span>
                      )}
                    </div>

                    {/* Corps principal : Ce qui a été fait & Arcs */}
                    <div
                      onClick={() => openEditSessionModal(session, origIndex)}
                      className={`px-4 py-3.5 bg-white ${odfTheme.hoverSoftBg} transition-colors cursor-pointer select-none space-y-2.5`}
                      title="Cliquez pour modifier cette séance"
                    >
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-slate-500">
                          Ce qui a été fait
                        </div>
                        <div className="text-[14px] font-bold text-slate-900 leading-snug">
                          {workDoneText}
                        </div>
                        {extraActes.length > 0 && (
                          <div className="text-xs text-slate-500 leading-relaxed">
                            {extraActes.join(" · ")}
                          </div>
                        )}
                        {hasIncident && (
                          <div className="pt-0.5 text-xs font-bold text-rose-700 inline-flex items-center gap-1.5">
                            <AlertTriangle size={13} className="shrink-0" />
                            <span>Incident : {session.incidents}</span>
                          </div>
                        )}
                      </div>

                      <div className="pt-2.5 border-t border-slate-100">
                        {hasBiomechanics ? (
                          <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
                            {session.filHaut && (
                              <div className="inline-flex items-baseline gap-1">
                                <span className="text-slate-600 font-medium">Arc haut :</span>
                                <span className={`font-bold ${odfTheme.accentText} tabular-nums`}>
                                  {session.filHaut}
                                </span>
                                {typeof session.filHautDays === "number" && (
                                  <span className={`font-bold ${odfTheme.accentHighlight} tabular-nums`}>
                                    ({session.filHautDays} j)
                                  </span>
                                )}
                              </div>
                            )}
                            {session.filBas && (
                              <div className="inline-flex items-baseline gap-1">
                                <span className="text-slate-600 font-medium">Arc bas :</span>
                                <span className={`font-bold ${odfTheme.accentText} tabular-nums`}>
                                  {session.filBas}
                                </span>
                                {typeof session.filBasDays === "number" && (
                                  <span className={`font-bold ${odfTheme.accentHighlight} tabular-nums`}>
                                    ({session.filBasDays} j)
                                  </span>
                                )}
                              </div>
                            )}
                            {session.elastiques && (
                              <div className="inline-flex items-baseline gap-1">
                                <span className="text-slate-600 font-medium">Élastiques :</span>
                                <span className="font-bold text-slate-800">{session.elastiques}</span>
                              </div>
                            )}
                            {session.dentsRecollees && (
                              <div className="inline-flex items-baseline gap-1">
                                <span className="text-slate-600 font-medium">Recollages :</span>
                                <span className="font-mono font-bold text-slate-800 tabular-nums">
                                  {session.dentsRecollees}
                                </span>
                              </div>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Aucun changement d&apos;arc
                          </span>
                        )}
                      </div>

                      {(() => {
                        const otherDoc = getOtherDoctorDisplayName(
                          session.doctor,
                          session.doctorId,
                          currentDoctor,
                          currentUser,
                          loginRole,
                          registeredDoctors,
                          patient?.doctor,
                          patient?.doctorId
                        );
                        return otherDoc ? (
                          <div className="pt-1">
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                              <Stethoscope size={11} className="shrink-0" />
                              <span>Réalisé par {otherDoc}</span>
                            </span>
                          </div>
                        ) : null;
                      })()}
                    </div>

                    {/* Bande Coopération & Notes */}
                    {(session.cooperation || session.hygieneNotes || session.observations) && (
                      <div
                        onClick={() => openEditSessionModal(session, origIndex)}
                        className="px-4 py-2.5 bg-slate-50/90 border-t border-slate-100 text-xs text-slate-600 space-y-0.5 cursor-pointer select-none"
                      >
                        {session.cooperation && (
                          <div>
                            Coopération :{" "}
                            <strong className="text-slate-900">{session.cooperation}</strong>
                          </div>
                        )}
                        {session.hygieneNotes && (
                          <div className="text-[11.5px] text-slate-500">{session.hygieneNotes}</div>
                        )}
                        {session.observations && (
                          <div className="text-[11.5px] text-slate-500 italic">
                            {session.observations}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Pied de carte : Prochain RDV, Objectif & Versement */}
                    <div
                      onClick={() => openEditSessionModal(session, origIndex)}
                      className={`px-4 py-3 ${odfTheme.softBg} border-t ${odfTheme.subBorder} cursor-pointer select-none space-y-1`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className={`flex items-center gap-1.5 min-w-0 ${odfTheme.accentText}`}>
                          <Calendar size={14} className={`${odfTheme.accentHighlight} shrink-0`} />
                          <span className="font-medium truncate">
                            Prochain RDV :{" "}
                            {session.prochainRdvDate ? (
                              <>
                                <strong className="font-bold font-mono tabular-nums">
                                  {formatDateShortFr(session.prochainRdvDate)}
                                </strong>
                                {session.prochainRdvValeur && (
                                  <span className={`font-semibold ${odfTheme.accentHighlight}`}>
                                    {" "}
                                    (+{formatIntervalLabel(session.prochainRdvValeur, session.prochainRdvUnite)})
                                  </span>
                                )}
                              </>
                            ) : (
                              <span>—</span>
                            )}
                          </span>
                        </div>

                        {typeof session.montantVerse === "number" && session.montantVerse > 0 && (
                          <span className="font-mono font-extrabold text-[13px] text-emerald-700 tabular-nums whitespace-nowrap shrink-0">
                            {session.montantVerse.toLocaleString("fr-FR")} {currency}
                          </span>
                        )}
                      </div>

                      {session.prochainRdvObjectif && (
                        <div className={`text-xs font-semibold ${odfTheme.accentHighlight} leading-snug`}>
                          Objectif suivant : {session.prochainRdvObjectif}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Photos cliniques et radiographies à droite de la carte */}
                  {hasSessionMedia && (
                    <div data-section="session-media-card" className="flex-1 min-w-0">
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                        {sessionPhotos.map((photo, pIdx) => {
                          const photoRot = getPhotoRotation(photo.id, photo.rotation);
                          return (
                            <div
                              key={`${photo.id}-${pIdx}`}
                              className="group relative bg-slate-900 rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden hover:shadow-lg hover:border-emerald-400 transition-all aspect-[4/3] flex flex-col"
                            >
                              <div
                                onClick={() =>
                                  openLightboxWithItem(
                                    {
                                      id: photo.id,
                                      url: photo.url,
                                      title:
                                        photo.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                                        `Photo · Séance ${session.displayNumero}`,
                                      date: photo.date,
                                      type: "photo",
                                      rotation: photoRot,
                                      canPersistRotation: !String(photo.id).startsWith("sim-"),
                                    },
                                    sessionGallery
                                  )
                                }
                                className="relative w-full h-full bg-slate-100 overflow-hidden cursor-pointer flex items-center justify-center"
                              >
                                <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
                                  <img
                                    src={photo.url}
                                    alt={photo.tag || "Photo clinique"}
                                    referrerPolicy="no-referrer"
                                    style={
                                      photoRot !== 0
                                        ? {
                                            transform: `rotate(${photoRot}deg)${
                                              photoRot % 180 !== 0 ? " scale(1.35)" : ""
                                            }`,
                                          }
                                        : undefined
                                    }
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmPhotoDelete({
                                    id: photo.id,
                                    label:
                                      photo.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                                      `Photo de la séance ${session.displayNumero}`,
                                    isRadio: false,
                                  });
                                }}
                                className="absolute bottom-0 right-0 z-10 p-1.5 rounded-tl-lg bg-slate-950/75 hover:bg-rose-600 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150 cursor-pointer"
                                title="Supprimer la photo"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          );
                        })}

                        {sessionRadios.map((radio, rIdx) => {
                          const radioRot = getPhotoRotation(radio.id, radio.rotation);
                          return (
                            <div
                              key={`${radio.id}-${rIdx}`}
                              className="group relative bg-slate-950 rounded-xl border border-slate-800 shadow-2xs overflow-hidden hover:shadow-lg hover:border-sky-400 transition-all aspect-[4/3] flex flex-col"
                            >
                              <div
                                onClick={() =>
                                  openLightboxWithItem(
                                    {
                                      id: radio.id,
                                      url: radio.url,
                                      title:
                                        radio.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                                        `Radio · Séance ${session.displayNumero}`,
                                      date: radio.date,
                                      type: "radiology",
                                      rotation: radioRot,
                                      canPersistRotation: !String(radio.id).startsWith("sim-"),
                                    },
                                    sessionGallery
                                  )
                                }
                                className="relative w-full h-full bg-slate-950 overflow-hidden cursor-pointer flex items-center justify-center"
                              >
                                <div className="w-full h-full group-hover:scale-105 transition-transform duration-300">
                                  <img
                                    src={radio.url}
                                    alt={radio.tag || "Cliché radio"}
                                    referrerPolicy="no-referrer"
                                    style={
                                      radioRot !== 0
                                        ? {
                                            transform: `rotate(${radioRot}deg)${
                                              radioRot % 180 !== 0 ? " scale(1.35)" : ""
                                            }`,
                                          }
                                        : undefined
                                    }
                                    className="w-full h-full object-cover filter contrast-125"
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmPhotoDelete({
                                    id: radio.id,
                                    label:
                                      radio.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
                                      `Radio de la séance ${session.displayNumero}`,
                                    isRadio: true,
                                  });
                                }}
                                className="absolute bottom-0 right-0 z-10 p-1.5 rounded-tl-lg bg-slate-950/75 hover:bg-rose-600 text-rose-300 hover:text-white opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all duration-150 cursor-pointer"
                                title="Supprimer la radio"
                              >
                                <Trash2 size={11} />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>
              </React.Fragment>
            );
          })}
        </div>
      ) : (
        <div className={`w-full max-w-[1440px] mx-auto py-10 px-4 bg-white rounded-2xl border border-dashed ${odfTheme.cardBorder} text-center shadow-xs space-y-3`}>
          <p className="text-sm font-semibold text-slate-500">
            Aucune séance d&apos;orthodontie enregistrée pour ce patient.
          </p>
          <button
            type="button"
            onClick={openNewSessionModal}
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider shadow-sm transition-all cursor-pointer active:scale-95`}
          >
            <Plus size={15} strokeWidth={2.75} />
            <span>Nouvelle séance</span>
          </button>
        </div>
      )}

      {/* Modal d'ajout / édition d'une séance */}
      {sessionModalMarkup}

      {/* Dialogue de confirmation de suppression de séance */}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Supprimer la séance"
        message={
          deleteTarget
            ? `Voulez-vous vraiment supprimer la séance du ${formatDateFr(
                deleteTarget.date
              )} ? Cette action est définitive.`
            : ""
        }
        type="danger"
        lang="fr"
        onConfirm={confirmDeleteSession}
        onCancel={() => setDeleteTarget(null)}
      />

      {/* Lightbox Photos & Radiographies de séance */}
      {lightboxItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            data-lightbox="true"
            className="fixed inset-0 z-[99999] bg-black/65 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-150 cursor-pointer select-none"
            onClick={closeLightbox}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="w-full max-w-4xl bg-slate-950 rounded-2xl border border-white/15 shadow-2xl overflow-hidden flex flex-col cursor-default"
              onClick={(e) => e.stopPropagation()}
            >
              <div
                className="flex items-center justify-between gap-4 px-4 sm:px-5 py-3 text-white border-b border-white/10 shrink-0"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setLightboxNegative((prev) => !prev)}
                    className={`w-9 h-9 rounded-xl transition-colors cursor-pointer flex items-center justify-center border ${
                      lightboxNegative
                        ? "bg-amber-400 text-slate-900 border-amber-300 shadow-md"
                        : "bg-white/10 text-white border-white/20 hover:bg-white/20"
                    }`}
                    title="Mode négatif"
                    aria-label="Mode négatif"
                  >
                    <span className="text-base leading-none" aria-hidden="true">
                      🌓
                    </span>
                  </button>

                  <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />

                  <button
                    type="button"
                    onClick={() => void handleRotateLightboxImage()}
                    className="w-9 h-9 bg-white/10 hover:bg-white/20 text-white border border-white/20 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                    title="Pivoter de 90°"
                    aria-label="Pivoter de 90°"
                  >
                    <RotateCw size={16} />
                  </button>

                  {lightboxItem.id && (
                    <>
                      <span className="h-5 w-px bg-white/15 shrink-0" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmPhotoDelete({
                            id: lightboxItem.id,
                            label: lightboxItem.title,
                            isRadio: lightboxItem.type === "radiology",
                          })
                        }
                        className="w-9 h-9 bg-white/10 hover:bg-rose-600 text-rose-300 hover:text-white border border-white/20 hover:border-rose-500 rounded-xl transition-colors cursor-pointer flex items-center justify-center"
                        title={
                          lightboxItem.type === "radiology"
                            ? "Supprimer la radio"
                            : "Supprimer la photo"
                        }
                        aria-label={
                          lightboxItem.type === "radiology"
                            ? "Supprimer la radio"
                            : "Supprimer la photo"
                        }
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>

                <div className="flex-1 flex items-center justify-center min-w-0">
                  {lightboxItem.date && (() => {
                    const formattedDate = formatDateShortFr(getIsoDateKey(lightboxItem.date));
                    const elapsedLabel = formatElapsedSinceFr(lightboxItem.date);
                    return (
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-xs font-mono text-white/85 tabular-nums whitespace-nowrap">
                          {formattedDate}
                        </span>
                        {elapsedLabel && (
                          <>
                            <span className="h-4 w-px bg-white/40 shrink-0" aria-hidden="true" />
                            <span className="text-xs font-medium text-white/75 whitespace-nowrap">
                              {elapsedLabel}
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })()}
                </div>

                <div className="flex items-center shrink-0">
                  <button
                    type="button"
                    onClick={closeLightbox}
                    className="w-9 h-9 bg-rose-600 hover:bg-rose-700 text-white rounded-xl transition-colors cursor-pointer flex items-center justify-center shadow-md"
                    title="Fermer"
                    aria-label="Fermer"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>

              <div
                className="h-[400px] sm:h-[520px] max-h-[72vh] w-full flex items-center justify-center overflow-hidden relative cursor-pointer bg-slate-950"
                onClick={closeLightbox}
                onTouchStart={(e) => {
                  touchStartXRef.current = e.touches[0].clientX;
                }}
                onTouchEnd={(e) => {
                  if (touchStartXRef.current === null) return;
                  const diff = touchStartXRef.current - e.changedTouches[0].clientX;
                  if (Math.abs(diff) > 50) {
                    navigateLightbox(diff > 0 ? "next" : "prev");
                  }
                  touchStartXRef.current = null;
                }}
              >
                {lightboxGallery.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox("prev");
                    }}
                    className="absolute left-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
                    title="Photo précédente"
                  >
                    <ChevronLeft size={24} />
                  </button>
                )}

                <img
                  src={lightboxItem.url}
                  alt={lightboxItem.title}
                  referrerPolicy="no-referrer"
                  onClick={(e) => e.stopPropagation()}
                  style={{
                    transform: lightboxRotate !== 0 ? `rotate(${lightboxRotate}deg)` : undefined,
                    filter: lightboxNegative ? "invert(1) contrast(1.2)" : undefined,
                  }}
                  className={`${
                    lightboxRotate % 180 !== 0
                      ? "max-w-[380px] sm:max-w-[500px] max-h-[860px] w-auto h-auto object-contain"
                      : "w-full h-full object-cover"
                  } select-none cursor-default`}
                />

                {lightboxGallery.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      navigateLightbox("next");
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-30 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black/65 hover:bg-black/90 text-white flex items-center justify-center backdrop-blur-md border border-white/25 transition-colors shadow-xl cursor-pointer"
                    title="Photo suivante"
                  >
                    <ChevronRight size={24} />
                  </button>
                )}
              </div>

              {lightboxGallery.length > 1 && (
                <div
                  className="h-16 flex items-center justify-center gap-2 px-3 py-2 border-t border-white/10 bg-slate-900/70 overflow-x-auto max-w-full shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  {lightboxGallery.map((media, idx) => {
                    const isActive = idx === lightboxIndex;
                    const thumbRot = getPhotoRotation(media.id, media.rotation);
                    return (
                      <button
                        key={`thumb-${media.id}-${idx}`}
                        type="button"
                        onClick={() => {
                          setLightboxIndex(idx);
                          setLightboxItem(media);
                          setLightboxRotate(getPhotoRotation(media.id, media.rotation));
                          setLightboxNegative(false);
                        }}
                        className={`relative w-11 h-11 rounded-lg overflow-hidden transition-opacity duration-150 cursor-pointer shrink-0 border-2 ${
                          isActive
                            ? "ring-2 ring-emerald-400 border-white shadow-lg opacity-100"
                            : "border-white/30 opacity-50 hover:opacity-90"
                        }`}
                        title={`${idx + 1}/${lightboxGallery.length}`}
                      >
                        <img
                          src={media.url}
                          alt=""
                          referrerPolicy="no-referrer"
                          style={
                            thumbRot !== 0 ? { transform: `rotate(${thumbRot}deg)` } : undefined
                          }
                          className="w-full h-full object-cover"
                        />
                        {isActive && (
                          <div className="absolute inset-0 bg-emerald-500/20 pointer-events-none" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {/* Dialogue de confirmation de suppression photo/radio */}
      <ConfirmDialog
        isOpen={Boolean(confirmPhotoDelete)}
        title={
          confirmPhotoDelete?.isRadio
            ? "Supprimer cette radiographie ?"
            : "Supprimer cette photo ?"
        }
        message={
          confirmPhotoDelete
            ? `Voulez-vous vraiment supprimer « ${confirmPhotoDelete.label} » ? Cette action est définitive.`
            : ""
        }
        type="danger"
        lang="fr"
        onConfirm={() => void handleConfirmDeleteMedia()}
        onCancel={() => setConfirmPhotoDelete(null)}
      />
    </div>
  );
};

export default PatientOrthodontieSeancesView;
