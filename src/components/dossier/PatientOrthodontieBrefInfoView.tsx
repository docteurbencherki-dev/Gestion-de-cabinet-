import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  Banknote,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Contrast,
  History,
  Images,
  Pencil,
  Plus,
  RotateCcw,
  RotateCw,
  Stethoscope,
  Trash2,
  Upload,
  User,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import {
  ODFAntecedentOrthodontique,
  ODFBilanCliniqueRow,
  ODFCollageBracketRecord,
  ODFDossierData,
  ODFExamenEtatDentaire,
  ODFRepriseTraitement,
  ODFSeanceRecord,
  ODFVersementRecord,
  Patient,
  PatientPhoto,
  Treatment,
} from "../../types";
import type { OdfPatientMediaSectionProps } from "./OdfPatientMediaSection";
import OdfExamenEtatDentaireSection from "./OdfExamenEtatDentaireSection";
import { AnatomicalToothSvg } from "./AnatomicalToothSvg";
import ConfirmDialog from "../ui/ConfirmDialog";
import { useCurrency, useOdfTheme } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { resolvePerformingDoctor, getOtherDoctorDisplayName } from "../../logic";
import {
  DEFAULT_ANTECEDENT_ODF,
  DEFAULT_REPRISE_TRAITEMENT,
  hasAntecedentDetails,
  hasRepriseDetails,
} from "./PatientOrthodontieDossierMalade";

const DEFAULT_BILAN_CLINIQUE_ROWS: ODFBilanCliniqueRow[] = [
  { id: "bilan-1", titre: "Overjet / Overbite", description: "" },
  { id: "bilan-2", titre: "Profil & Face", description: "" },
  { id: "bilan-3", titre: "Encombrement", description: "" },
  { id: "bilan-4", titre: "Malocclusions", description: "" },
  { id: "bilan-5", titre: "Hygiène actuelle", description: "" },
];

function normalizeBilanCliniqueRows(
  saved?: ODFBilanCliniqueRow[]
): ODFBilanCliniqueRow[] {
  return DEFAULT_BILAN_CLINIQUE_ROWS.map((fallback, idx) => {
    const existing = Array.isArray(saved) ? saved[idx] : undefined;
    if (!existing) {
      return { ...fallback };
    }
    return {
      id: existing.id || fallback.id,
      titre: typeof existing.titre === "string" ? existing.titre : fallback.titre,
      description:
        typeof existing.description === "string" ? existing.description : "",
    };
  });
}

const COLLAGE_ADULT_TEETH = {
  upperRight: ["18", "17", "16", "15", "14", "13", "12", "11"],
  upperLeft: ["21", "22", "23", "24", "25", "26", "27", "28"],
  lowerRight: ["48", "47", "46", "45", "44", "43", "42", "41"],
  lowerLeft: ["31", "32", "33", "34", "35", "36", "37", "38"],
};

async function compressProfilePhoto(file: File): Promise<string> {
  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () =>
      resolve(typeof reader.result === "string" ? reader.result : "");
    reader.onerror = () => reject(new Error("Impossible de lire le fichier"));
    reader.readAsDataURL(file);
  });
  if (!rawUrl) {
    throw new Error("Fichier image invalide");
  }
  return new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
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
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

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

function diffDaysIso(laterIso?: string, earlierIso?: string): number | null {
  const later = parseIsoDate(laterIso);
  const earlier = parseIsoDate(earlierIso);
  if (!later || !earlier) return null;
  return Math.round((later.getTime() - earlier.getTime()) / 86400000);
}

function addDaysIso(baseIso: string, days: number): string {
  const base = parseIsoDate(baseIso);
  if (!base || !Number.isFinite(days)) return "";
  const next = new Date(
    base.getFullYear(),
    base.getMonth(),
    base.getDate() + Math.trunc(days)
  );
  const y = next.getFullYear();
  const m = String(next.getMonth() + 1).padStart(2, "0");
  const d = String(next.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatElapsedMonthsAndDays(startIso?: string, endIso?: string): string {
  const start = parseIsoDate(startIso);
  const end = parseIsoDate(endIso);
  if (!start || !end) return "—";
  if (end.getTime() < start.getTime()) return "Démarre prochainement";

  let months =
    (end.getFullYear() - start.getFullYear()) * 12 +
    (end.getMonth() - start.getMonth());
  let anchor = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  if (anchor.getTime() > end.getTime()) {
    months -= 1;
    anchor = new Date(start.getFullYear(), start.getMonth() + months, start.getDate());
  }
  const days = Math.max(
    0,
    Math.round((end.getTime() - anchor.getTime()) / 86400000)
  );

  if (months <= 0) {
    return `${days} ${days > 1 ? "jours" : "jour"}`;
  }
  if (months >= 12) {
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    const parts = [`${years} ${years > 1 ? "ans" : "an"}`];
    if (remMonths > 0) parts.push(`${remMonths} mois`);
    if (days > 0) parts.push(`${days} j`);
    return parts.join(" ");
  }
  return days > 0 ? `${months} mois ${days} j` : `${months} mois`;
}

function formatDateFr(iso?: string): string {
  const d = parseIsoDate(iso);
  if (!d) return "—";
  return d.toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatShortArcade(arcade?: string): string {
  const trimmed = (arcade || "").trim();
  if (!trimmed || trimmed === "Non précisée") return "";
  if (trimmed === "Supérieure") return "Arcade sup";
  if (trimmed === "Inférieure") return "Arcade inf";
  if (trimmed === "Les deux") return "Arcades sup & inf";
  return trimmed;
}

export interface PatientOrthodontieBrefInfoViewProps {
  patient: Patient;
  dossierData: ODFDossierData;
  treatments?: Treatment[];
  allTreatments?: Treatment[];
  storage?: OdfPatientMediaSectionProps["storage"];
  lang?: string;
  onUpdateExamenEtatDentaire?: (next: ODFExamenEtatDentaire) => void;
  onUpdateProfilePhoto?: (photoUrl: string) => Promise<void> | void;
  onProfilePhotoModalOpenChange?: (open: boolean) => void;
  onUpdateDossier?: (next: ODFDossierData) => void;
  onNavigateTab: (tab: "dossier" | "photos") => void;
  onOpenAddSessionModal?: () => void;
  onOpenEditSessionModal?: (sessionId: string) => void;
}

interface DiagnosticPlanFormState {
  bilanRows: ODFBilanCliniqueRow[];
  planText: string;
}

export const PatientOrthodontieBrefInfoView: React.FC<
  PatientOrthodontieBrefInfoViewProps
> = ({
  patient,
  dossierData,
  treatments = [],
  allTreatments,
  storage,
  lang = "fr",
  onUpdateExamenEtatDentaire,
  onUpdateProfilePhoto,
  onProfilePhotoModalOpenChange,
  onUpdateDossier,
  onNavigateTab,
  onOpenAddSessionModal,
  onOpenEditSessionModal,
}) => {
  const currency = useCurrency(lang);
  const odfTheme = useOdfTheme();
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();
  const patientId = patient?.id ? String(patient.id) : "";
  const [patientPhotos, setPatientPhotos] = useState<PatientPhoto[]>(() => {
    if (storage?.getPatientPhotos && patientId) {
      return storage.getPatientPhotos(patientId) || [];
    }
    return [];
  });
  const [isProfilePhotoModalOpen, setIsProfilePhotoModalOpen] = useState(false);
  const [isSavingProfilePhoto, setIsSavingProfilePhoto] = useState(false);
  const [profilePhotoError, setProfilePhotoError] = useState<string | null>(null);
  const profileFileInputRef = useRef<HTMLInputElement | null>(null);
  const odfPhotoInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingOdfPhoto, setIsUploadingOdfPhoto] = useState(false);
  const [lightboxPhotoId, setLightboxPhotoId] = useState<string | null>(null);
  const [lightboxZoom, setLightboxZoom] = useState(1);
  const [lightboxRotation, setLightboxRotation] = useState(0);
  const [lightboxNegative, setLightboxNegative] = useState(false);
  const [isDiagnosticModalOpen, setIsDiagnosticModalOpen] = useState(false);
  const [diagnosticForm, setDiagnosticForm] = useState<DiagnosticPlanFormState | null>(null);
  const [isProchainRdvModalOpen, setIsProchainRdvModalOpen] = useState(false);
  const [prochainRdvDateDraft, setProchainRdvDateDraft] = useState("");
  const [prochainRdvDaysDraft, setProchainRdvDaysDraft] = useState("");
  const [prochainRdvObsDraft, setProchainRdvObsDraft] = useState("");
  const [isAvancementModalOpen, setIsAvancementModalOpen] = useState(false);
  const [avancementUniteDraft, setAvancementUniteDraft] = useState<"Mois" | "Séances">("Mois");
  const [avancementMoisDraft, setAvancementMoisDraft] = useState("");
  const [avancementSeancesDraft, setAvancementSeancesDraft] = useState("");
  const [avancementFormError, setAvancementFormError] = useState<string | null>(null);
  const [isCollageBracketModalOpen, setIsCollageBracketModalOpen] = useState(false);
  const [editingCollageId, setEditingCollageId] = useState<string | null>(null);
  const [collageDateDraft, setCollageDateDraft] = useState(() => getTodayIso());
  const [collageTeethDraft, setCollageTeethDraft] = useState<string[]>([]);
  const [collageIsGratuit, setCollageIsGratuit] = useState<boolean | null>(null);
  const [collageMontantDraft, setCollageMontantDraft] = useState("");
  const [collageNoteDraft, setCollageNoteDraft] = useState("");
  const [collageFormError, setCollageFormError] = useState<string | null>(null);
  const [isVersementModalOpen, setIsVersementModalOpen] = useState(false);
  const [editingVersementId, setEditingVersementId] = useState<string | null>(null);
  const [versementDateDraft, setVersementDateDraft] = useState(() => getTodayIso());
  const [versementMontantDraft, setVersementMontantDraft] = useState("");
  const [versementNoteDraft, setVersementNoteDraft] = useState("");
  const [versementFormError, setVersementFormError] = useState<string | null>(null);
  const [timelineFilter, setTimelineFilter] = useState<
    "tous" | "seances" | "collage_bracket" | "versement"
  >("tous");
  const timelineBodyRef = useRef<HTMLDivElement | null>(null);
  const [timelineTousHeight, setTimelineTousHeight] = useState<number>(0);
  const lastTimelineTapRef = useRef<{ key: string; time: number } | null>(null);
  const touchDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const [collageDeleteTarget, setCollageDeleteTarget] =
    useState<ODFCollageBracketRecord | null>(null);
  const [versementDeleteTarget, setVersementDeleteTarget] =
    useState<ODFVersementRecord | null>(null);
  const [confirmRemoveProfilePhoto, setConfirmRemoveProfilePhoto] =
    useState(false);

  const handleTimelineRowDoubleClick = (
    e: React.MouseEvent,
    onEdit?: () => void
  ) => {
    if (!onEdit) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, select")) return;
    onEdit();
  };

  const handleTimelineRowTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) {
      touchDownPosRef.current = null;
      return;
    }
    touchDownPosRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleTimelineRowTouchEnd = (
    e: React.TouchEvent,
    rowKey: string,
    onEdit?: () => void
  ) => {
    if (!onEdit) {
      touchDownPosRef.current = null;
      return;
    }
    const start = touchDownPosRef.current;
    touchDownPosRef.current = null;
    if (start && e.changedTouches.length > 0) {
      const dx = Math.abs(e.changedTouches[0].clientX - start.x);
      const dy = Math.abs(e.changedTouches[0].clientY - start.y);
      if (dx > 12 || dy > 12) return;
    }
    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, input, textarea, select")) return;
    const now = Date.now();
    const last = lastTimelineTapRef.current;
    if (last && last.key === rowKey && now - last.time < 340) {
      lastTimelineTapRef.current = null;
      e.preventDefault();
      onEdit();
    } else {
      lastTimelineTapRef.current = { key: rowKey, time: now };
    }
  };

  useEffect(() => {
    onProfilePhotoModalOpenChange?.(
      Boolean(
        isProfilePhotoModalOpen ||
          lightboxPhotoId ||
          isDiagnosticModalOpen ||
          isProchainRdvModalOpen ||
          isAvancementModalOpen ||
          isCollageBracketModalOpen ||
          isVersementModalOpen ||
          collageDeleteTarget ||
          versementDeleteTarget ||
          confirmRemoveProfilePhoto
      )
    );
  }, [
    isProfilePhotoModalOpen,
    lightboxPhotoId,
    isDiagnosticModalOpen,
    isProchainRdvModalOpen,
    isAvancementModalOpen,
    isCollageBracketModalOpen,
    isVersementModalOpen,
    collageDeleteTarget,
    versementDeleteTarget,
    confirmRemoveProfilePhoto,
    onProfilePhotoModalOpenChange,
  ]);

  useEffect(() => {
    setIsProfilePhotoModalOpen(false);
    setProfilePhotoError(null);
    setLightboxPhotoId(null);
    setLightboxZoom(1);
    setLightboxRotation(0);
    setLightboxNegative(false);
    setIsDiagnosticModalOpen(false);
    setDiagnosticForm(null);
    setIsProchainRdvModalOpen(false);
    setProchainRdvDateDraft("");
    setProchainRdvDaysDraft("");
    setProchainRdvObsDraft("");
    setIsAvancementModalOpen(false);
    setAvancementUniteDraft("Mois");
    setAvancementMoisDraft("");
    setAvancementSeancesDraft("");
    setAvancementFormError(null);
    setIsCollageBracketModalOpen(false);
    setEditingCollageId(null);
    setCollageTeethDraft([]);
    setCollageFormError(null);
    setIsVersementModalOpen(false);
    setEditingVersementId(null);
    setVersementMontantDraft("");
    setVersementNoteDraft("");
    setVersementFormError(null);
    setTimelineFilter("tous");
    setTimelineTousHeight(0);
    setCollageDeleteTarget(null);
    setVersementDeleteTarget(null);
    setConfirmRemoveProfilePhoto(false);
  }, [patientId]);

  useEffect(() => {
    if (
      !isProfilePhotoModalOpen &&
      !isDiagnosticModalOpen &&
      !isProchainRdvModalOpen &&
      !isAvancementModalOpen &&
      !isCollageBracketModalOpen &&
      !isVersementModalOpen &&
      !collageDeleteTarget &&
      !versementDeleteTarget &&
      !confirmRemoveProfilePhoto
    )
      return;
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (confirmRemoveProfilePhoto) {
          e.stopPropagation();
          setConfirmRemoveProfilePhoto(false);
        } else if (versementDeleteTarget) {
          e.stopPropagation();
          setVersementDeleteTarget(null);
        } else if (collageDeleteTarget) {
          e.stopPropagation();
          setCollageDeleteTarget(null);
        } else if (isVersementModalOpen) {
          e.stopPropagation();
          setIsVersementModalOpen(false);
        } else if (isCollageBracketModalOpen) {
          e.stopPropagation();
          setIsCollageBracketModalOpen(false);
        } else if (isAvancementModalOpen) {
          e.stopPropagation();
          setIsAvancementModalOpen(false);
        } else if (isProchainRdvModalOpen) {
          e.stopPropagation();
          setIsProchainRdvModalOpen(false);
        } else if (isDiagnosticModalOpen) {
          e.stopPropagation();
          setIsDiagnosticModalOpen(false);
          setDiagnosticForm(null);
        } else if (isProfilePhotoModalOpen && !isSavingProfilePhoto) {
          e.stopPropagation();
          setIsProfilePhotoModalOpen(false);
        }
      }
    };
    window.addEventListener("keydown", handleEscape, true);
    return () => window.removeEventListener("keydown", handleEscape, true);
  }, [
    isProfilePhotoModalOpen,
    isSavingProfilePhoto,
    isDiagnosticModalOpen,
    isProchainRdvModalOpen,
    isAvancementModalOpen,
    isCollageBracketModalOpen,
    isVersementModalOpen,
    collageDeleteTarget,
    versementDeleteTarget,
    confirmRemoveProfilePhoto,
  ]);

  useEffect(() => {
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
      } catch {
        // Fallback already provided via storage.getPatientPhotos
      }
    };
    void loadPhotos();
    return () => {
      mounted = false;
    };
  }, [patientId, storage]);

  const isOdfPhotoRecord = (photo?: PatientPhoto | null): boolean => {
    if (!photo || !photo.url) return false;
    const tag = (photo.tag || "").trim();
    return /^odf\b/i.test(tag);
  };

  const handleProfilePhotoFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !onUpdateProfilePhoto) return;
    setIsSavingProfilePhoto(true);
    setProfilePhotoError(null);
    try {
      const compressed = await compressProfilePhoto(file);
      await onUpdateProfilePhoto(compressed);
      setIsProfilePhotoModalOpen(false);
    } catch {
      setProfilePhotoError("Impossible d'enregistrer la photo de profil.");
    } finally {
      setIsSavingProfilePhoto(false);
    }
  };

  const handleSelectOdfPhotoAsProfile = async (photoUrl: string) => {
    if (!onUpdateProfilePhoto || !photoUrl) return;
    setIsSavingProfilePhoto(true);
    setProfilePhotoError(null);
    try {
      await onUpdateProfilePhoto(photoUrl);
      setIsProfilePhotoModalOpen(false);
    } catch {
      setProfilePhotoError("Impossible d'enregistrer la photo de profil.");
    } finally {
      setIsSavingProfilePhoto(false);
    }
  };

  const handleRemoveProfilePhoto = async () => {
    if (!onUpdateProfilePhoto) return;
    setIsSavingProfilePhoto(true);
    setProfilePhotoError(null);
    try {
      await onUpdateProfilePhoto("");
      setIsProfilePhotoModalOpen(false);
    } catch {
      setProfilePhotoError("Impossible de supprimer la photo de profil.");
    } finally {
      setIsSavingProfilePhoto(false);
    }
  };

  const handleUploadOdfPhotos = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !patientId) return;
    setIsUploadingOdfPhoto(true);
    try {
      const created: PatientPhoto[] = [];
      for (let i = 0; i < files.length; i += 1) {
        const compressed = await compressProfilePhoto(files[i]);
        const id = `photo-${Date.now()}-${i}-${Math.random()
          .toString(36)
          .slice(2, 8)}`;
        const newItem: PatientPhoto = {
          id,
          patientId,
          type: "general",
          tag: "ODF - Photo clinique",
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

      if (!String(patientId).startsWith("sim-") && created.length > 0) {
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

      if (created.length > 0) {
        setPatientPhotos((prev) => {
          const seen = new Set<string>();
          return [...created, ...prev].filter((p) => {
            if (!p || !p.id || seen.has(p.id)) return false;
            seen.add(p.id);
            return true;
          });
        });
      }
    } catch (err) {
      console.error("Impossible d'ajouter la photo d'orthodontie", err);
    } finally {
      setIsUploadingOdfPhoto(false);
      e.target.value = "";
    }
  };

  const sortedSessions = useMemo<ODFSeanceRecord[]>(() => {
    const raw = Array.isArray(dossierData.seances) ? [...dossierData.seances] : [];
    raw.sort((a, b) => {
      const dateCmp = (a.date || "").localeCompare(b.date || "");
      if (dateCmp !== 0) return dateCmp;
      return (a.createdAt || "").localeCompare(b.createdAt || "");
    });
    return raw;
  }, [dossierData.seances]);

  const odfChronologicalPhotos = useMemo(() => {
    const sessionDateById = new Map<string, string>();
    for (const s of sortedSessions) {
      if (s.id && s.date) {
        sessionDateById.set(String(s.id), s.date);
      }
    }

    const items = patientPhotos
      .filter((p) => isOdfPhotoRecord(p))
      .map((p, index) => {
        const linkedSessionDate =
          p.treatmentKey && sessionDateById.has(String(p.treatmentKey))
            ? sessionDateById.get(String(p.treatmentKey)) || ""
            : "";
        const rawSortDate = linkedSessionDate || p.date || "";
        const parsedSort = parseIsoDate(rawSortDate)?.getTime();
        const sortTime =
          typeof parsedSort === "number"
            ? parsedSort
            : rawSortDate
              ? new Date(rawSortDate).getTime()
              : 0;
        const uploadTime = p.date ? new Date(p.date).getTime() : 0;
        const cleanedLabel =
          p.tag?.replace(/^ODF\s*-\s*/i, "").trim() ||
          (p.type === "xray" ? "Radiographie" : "Photo clinique");

        return {
          id: p.id,
          url: p.url,
          label: cleanedLabel,
          date: linkedSessionDate || p.date || "",
          isRadio: p.type === "xray",
          rotation: p.rotation || 0,
          sortTime: Number.isFinite(sortTime) ? sortTime : 0,
          uploadTime: Number.isFinite(uploadTime) ? uploadTime : 0,
          index,
        };
      });

    items.sort((a, b) => {
      if (b.sortTime !== a.sortTime) return b.sortTime - a.sortTime;
      if (b.uploadTime !== a.uploadTime) return b.uploadTime - a.uploadTime;
      return a.index - b.index;
    });

    const seenUrls = new Set<string>();
    return items.filter((item) => {
      if (seenUrls.has(item.url)) return false;
      seenUrls.add(item.url);
      return true;
    });
  }, [patientPhotos, sortedSessions]);

  const lightboxIndex = useMemo(() => {
    if (!lightboxPhotoId) return -1;
    return odfChronologicalPhotos.findIndex((item) => item.id === lightboxPhotoId);
  }, [odfChronologicalPhotos, lightboxPhotoId]);

  const lightboxItem =
    lightboxIndex >= 0 ? odfChronologicalPhotos[lightboxIndex] : null;

  useEffect(() => {
    if (!lightboxPhotoId) return;
    const handleLightboxKeys = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setLightboxPhotoId(null);
        setLightboxZoom(1);
        setLightboxNegative(false);
      } else if (e.key === "ArrowRight" && odfChronologicalPhotos.length > 1) {
        e.preventDefault();
        const nextIdx = (lightboxIndex + 1) % odfChronologicalPhotos.length;
        const next = odfChronologicalPhotos[nextIdx];
        setLightboxPhotoId(next.id);
        setLightboxRotation(next.rotation || 0);
        setLightboxZoom(1);
        setLightboxNegative(false);
      } else if (e.key === "ArrowLeft" && odfChronologicalPhotos.length > 1) {
        e.preventDefault();
        const prevIdx =
          (lightboxIndex - 1 + odfChronologicalPhotos.length) %
          odfChronologicalPhotos.length;
        const prev = odfChronologicalPhotos[prevIdx];
        setLightboxPhotoId(prev.id);
        setLightboxRotation(prev.rotation || 0);
        setLightboxZoom(1);
        setLightboxNegative(false);
      }
    };
    window.addEventListener("keydown", handleLightboxKeys, true);
    return () => window.removeEventListener("keydown", handleLightboxKeys, true);
  }, [lightboxPhotoId, lightboxIndex, odfChronologicalPhotos]);

  const todayIso = getTodayIso();

  const collagesBrackets = useMemo<ODFCollageBracketRecord[]>(() => {
    return Array.isArray(dossierData.collagesBrackets)
      ? [...dossierData.collagesBrackets]
      : [];
  }, [dossierData.collagesBrackets]);

  const versementsList = useMemo<ODFVersementRecord[]>(() => {
    return Array.isArray(dossierData.versements)
      ? [...dossierData.versements]
      : [];
  }, [dossierData.versements]);

  useLayoutEffect(() => {
    const hasExtras = collagesBrackets.length > 0 || versementsList.length > 0;
    const activeFilter = hasExtras ? timelineFilter : "tous";
    if (activeFilter !== "tous") return;
    const el = timelineBodyRef.current;
    if (!el) return;

    const measure = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      if (h > 0) {
        setTimelineTousHeight((prev) => (prev === h ? prev : h));
      }
    };

    measure();
    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(measure);
      observer.observe(el);
      return () => observer.disconnect();
    }
  }, [timelineFilter, sortedSessions.length, collagesBrackets.length, versementsList.length]);

  // 1. Règlement financier
  const financialStats = useMemo(() => {
    const planPrixRaw = Number(
      String(dossierData.planDeTraitement?.prixTotal || "").replace(/\s+/g, "")
    );
    const txTotalPrice = treatments.reduce(
      (sum, t) => sum + (t.isVersement ? 0 : Number(t.price || 0)),
      0
    );
    const totalConvenu =
      Number.isFinite(planPrixRaw) && planPrixRaw > 0 ? planPrixRaw : txTotalPrice;

    const paidFromSessions = sortedSessions.reduce(
      (sum, s) => sum + (Number(s.montantVerse) > 0 ? Number(s.montantVerse) : 0),
      0
    );
    const paidFromVersements = versementsList.reduce(
      (sum, v) => sum + (Number(v.montant) > 0 ? Number(v.montant) : 0),
      0
    );
    const paidFromTreatments = treatments.reduce((sum, t) => {
      if (String(t.id || "").startsWith("sim-trt-odf-") && paidFromSessions > 0) {
        return sum;
      }
      return sum + (Number(t.paid) > 0 ? Number(t.paid) : 0);
    }, 0);
    const totalPaye = paidFromSessions + paidFromVersements + paidFromTreatments;
    const resteAPayer = Math.max(0, totalConvenu - totalPaye);
    const percentPaye =
      totalConvenu > 0
        ? Math.min(100, Math.round((totalPaye / totalConvenu) * 100))
        : 0;

    return {
      totalConvenu,
      totalPaye,
      resteAPayer,
      percentPaye,
    };
  }, [dossierData.planDeTraitement?.prixTotal, sortedSessions, versementsList, treatments]);

  // 2. Progression des séances + 3. Date début (1ère séance) + 4. Durée d'usure du fil
  const clinicalTimelineStats = useMemo(() => {
    const totalSessions = sortedSessions.length;
    const firstSession = totalSessions > 0 ? sortedSessions[0] : null;
    const lastSession = totalSessions > 0 ? sortedSessions[totalSessions - 1] : null;

    const startDate = firstSession?.date || "";
    const elapsedText = startDate
      ? formatElapsedMonthsAndDays(startDate, todayIso)
      : "Non débuté";

    const dureeValeurNum = Number(
      String(dossierData.planDeTraitement?.dureeValeur || "").replace(/\s+/g, "")
    );
    const dureeUnite = dossierData.planDeTraitement?.dureeUnite || "Mois";
    const hasPlannedDuration =
      Number.isFinite(dureeValeurNum) && dureeValeurNum > 0;

    let sessionProgressPercent = 0;
    let remainingText = "";
    let ratioText = `${totalSessions} ${
      totalSessions > 1 ? "séances réalisées" : "séance réalisée"
    }`;

    if (hasPlannedDuration && dureeUnite === "Séances") {
      sessionProgressPercent = Math.min(
        100,
        Math.round((totalSessions / dureeValeurNum) * 100)
      );
      const rest = Math.max(0, dureeValeurNum - totalSessions);
      ratioText = `Reste ${rest} ${rest > 1 ? "séances" : "séance"}`;
      remainingText = `${totalSessions} / ${dureeValeurNum} ${
        dureeValeurNum > 1 ? "séances" : "séance"
      }`;
    } else if (hasPlannedDuration && dureeUnite === "Mois") {
      const elapsedDays = startDate ? Math.max(0, diffDaysIso(todayIso, startDate) || 0) : 0;
      const plannedDays = dureeValeurNum * 30.4375;
      sessionProgressPercent =
        startDate && plannedDays > 0
          ? Math.min(100, Math.round((elapsedDays / plannedDays) * 100))
          : 0;
      if (!startDate) {
        ratioText = `Reste ${dureeValeurNum} mois`;
      } else {
        const remainingDays = Math.max(0, Math.round(plannedDays - elapsedDays));
        if (remainingDays <= 0) {
          ratioText = "Reste 0 mois";
        } else {
          const remainingMonths = Math.round(remainingDays / 30.4375);
          ratioText =
            remainingMonths > 0
              ? `Reste ${remainingMonths} mois`
              : `Reste ${remainingDays} j`;
        }
      }
      remainingText = `${dureeValeurNum} mois`;
    }

    // Dernier fil posé indépendamment par arcade (Haut / Bas)
    const computeArchWireState = (field: "filHaut" | "filBas") => {
      let wire = "";
      let normalizedWire = "";
      let placedDate = "";

      for (const s of sortedSessions) {
        const raw = (s[field] || "").trim();
        if (!raw || raw.toLowerCase() === "aucun changement") continue;
        const norm = raw.toLowerCase().replace(/×/g, "x").replace(/\s+/g, " ");
        if (!wire || norm !== normalizedWire) {
          wire = raw;
          normalizedWire = norm;
          placedDate = s.date || "";
        }
      }

      const days = placedDate ? diffDaysIso(todayIso, placedDate) : null;
      return {
        wire,
        placedDate,
        days,
      };
    };

    const wireHaut = computeArchWireState("filHaut");
    const wireBas = computeArchWireState("filBas");

    return {
      totalSessions,
      firstSession,
      lastSession,
      startDate,
      elapsedText,
      sessionProgressPercent,
      ratioText,
      remainingText,
      hasPlannedDuration,
      wireHaut,
      wireBas,
    };
  }, [dossierData.planDeTraitement, sortedSessions, todayIso]);

  const medicalAlerts = [
    ...(patient.generalHealth || []),
    ...(patient.medicalAlerts || []),
  ].filter(Boolean);

  const nextRdvDate =
    dossierData.prochainRdv !== undefined
      ? dossierData.prochainRdv.date || ""
      : clinicalTimelineStats.lastSession?.prochainRdvDate || "";
  const nextRdvObservations =
    dossierData.prochainRdv !== undefined
      ? dossierData.prochainRdv.observations?.trim() || ""
      : clinicalTimelineStats.lastSession?.observations?.trim() || "";
  const daysToNextRdv = nextRdvDate ? diffDaysIso(nextRdvDate, todayIso) : null;

  const sessionRetards = useMemo(() => {
    return sortedSessions.map((s, index) => {
      const prev = index > 0 ? sortedSessions[index - 1] : null;
      const plannedFromPrev = s.datePrevue || prev?.prochainRdvDate || "";
      const delayDays =
        typeof s.retardJours === "number"
          ? s.retardJours
          : diffDaysIso(s.date, plannedFromPrev);
      return {
        id: s.id || `seance-${index}`,
        numero: index + 1,
        date: s.date,
        delayDays,
      };
    });
  }, [sortedSessions]);

  const bilanCliniqueRows = useMemo(
    () => normalizeBilanCliniqueRows(dossierData.bilanCliniqueInitial),
    [dossierData.bilanCliniqueInitial]
  );

  const visibleBilanCliniqueRows = useMemo(
    () =>
      bilanCliniqueRows.filter(
        (row) => row.description.trim().length > 0
      ),
    [bilanCliniqueRows]
  );

  const openDiagnosticModal = () => {
    setDiagnosticForm({
      bilanRows: normalizeBilanCliniqueRows(dossierData.bilanCliniqueInitial),
      planText: dossierData.planDeTraitement?.planText || "",
    });
    setIsDiagnosticModalOpen(true);
  };

  const handleSaveDiagnosticModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!diagnosticForm || !onUpdateDossier) return;
    onUpdateDossier({
      ...dossierData,
      bilanCliniqueInitial: diagnosticForm.bilanRows.map((row, idx) => ({
        id: row.id || `bilan-${idx + 1}`,
        titre: row.titre.trim(),
        description: row.description.trim(),
      })),
      planDeTraitement: {
        ...(dossierData.planDeTraitement || {
          planText: "",
          dureeValeur: "",
          dureeUnite: "Mois" as const,
        }),
        planText: diagnosticForm.planText,
      },
    });
    setIsDiagnosticModalOpen(false);
    setDiagnosticForm(null);
  };

  const openProchainRdvModal = () => {
    const initialDate = nextRdvDate || "";
    setProchainRdvDateDraft(initialDate);
    const diff = initialDate ? diffDaysIso(initialDate, todayIso) : null;
    setProchainRdvDaysDraft(diff !== null ? String(diff) : "");
    setProchainRdvObsDraft(nextRdvObservations || "");
    setIsProchainRdvModalOpen(true);
  };

  const handleSaveProchainRdvModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDossier) return;

    const nextDate = prochainRdvDateDraft.trim();
    const trimmedObs = prochainRdvObsDraft.trim();
    const targetSession = clinicalTimelineStats.lastSession;

    if (targetSession) {
      const daysDiff =
        nextDate && targetSession.date
          ? diffDaysIso(nextDate, targetSession.date)
          : null;
      const currentSeances = Array.isArray(dossierData.seances)
        ? dossierData.seances
        : [];
      const updatedSeances = currentSeances.map((s) =>
        s === targetSession || (Boolean(targetSession.id) && s.id === targetSession.id)
          ? {
              ...s,
              prochainRdvDate: nextDate || undefined,
              prochainRdvValeur:
                nextDate && daysDiff !== null && daysDiff > 0
                  ? daysDiff
                  : nextDate
                    ? s.prochainRdvValeur
                    : undefined,
              prochainRdvUnite: nextDate ? ("Jours" as const) : undefined,
              observations: trimmedObs || undefined,
              updatedAt: new Date().toISOString(),
            }
          : s
      );
      onUpdateDossier({
        ...dossierData,
        seances: updatedSeances,
        prochainRdv: {
          date: nextDate,
          observations: trimmedObs,
        },
      });
    } else {
      onUpdateDossier({
        ...dossierData,
        prochainRdv: {
          date: nextDate,
          observations: trimmedObs,
        },
      });
    }

    setIsProchainRdvModalOpen(false);
  };

  const openAvancementModal = () => {
    const rawPlan = dossierData.planDeTraitement;
    const dureeUnite: "Mois" | "Séances" =
      rawPlan?.dureeUnite === "Séances" ? "Séances" : "Mois";
    const legacyVal = rawPlan?.dureeValeur || "";
    const moisVal =
      rawPlan?.dureeMois !== undefined
        ? rawPlan.dureeMois
        : dureeUnite === "Mois"
          ? legacyVal
          : "";
    const seancesVal =
      rawPlan?.dureeSeances !== undefined
        ? rawPlan.dureeSeances
        : dureeUnite === "Séances"
          ? legacyVal
          : "";
    setAvancementUniteDraft(dureeUnite);
    setAvancementMoisDraft(moisVal);
    setAvancementSeancesDraft(seancesVal);
    setAvancementFormError(null);
    setIsAvancementModalOpen(true);
  };

  const handleSaveAvancementModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDossier) return;

    const cleanMois = avancementMoisDraft.trim();
    const cleanSeances = avancementSeancesDraft.trim();
    const activeRaw =
      avancementUniteDraft === "Séances" ? cleanSeances : cleanMois;
    const parsedVal = Number(activeRaw.replace(/\s+/g, ""));

    if (!activeRaw || !Number.isFinite(parsedVal) || parsedVal <= 0) {
      setAvancementFormError(
        avancementUniteDraft === "Séances"
          ? "Veuillez saisir un nombre de séances valide (supérieur à 0)."
          : "Veuillez saisir une durée en mois valide (supérieure à 0)."
      );
      return;
    }

    const normalizedActive = String(Math.round(parsedVal));
    const nextMois =
      avancementUniteDraft === "Mois" ? normalizedActive : cleanMois;
    const nextSeances =
      avancementUniteDraft === "Séances" ? normalizedActive : cleanSeances;

    onUpdateDossier({
      ...dossierData,
      planDeTraitement: {
        ...(dossierData.planDeTraitement || {
          planText: "",
          dureeValeur: "",
          dureeUnite: "Mois" as const,
        }),
        dureeUnite: avancementUniteDraft,
        dureeMois: nextMois,
        dureeSeances: nextSeances,
        dureeValeur:
          avancementUniteDraft === "Séances" ? nextSeances : nextMois,
      },
    });

    setIsAvancementModalOpen(false);
  };

  const openCollageBracketModal = (existing?: ODFCollageBracketRecord) => {
    setCollageFormError(null);
    if (existing) {
      setEditingCollageId(existing.id);
      setCollageDateDraft(existing.date || todayIso);
      const dents = Array.isArray(existing.dents) ? [...existing.dents] : [];
      setCollageTeethDraft(dents);
      const isFree = existing.isGratuit || !existing.montant || Number(existing.montant) <= 0;
      setCollageIsGratuit(isFree);
      setCollageMontantDraft(
        !isFree && existing.montant ? String(existing.montant) : ""
      );
      setCollageNoteDraft(existing.note || "");
    } else {
      setEditingCollageId(null);
      setCollageDateDraft(todayIso);
      setCollageTeethDraft([]);
      setCollageIsGratuit(null);
      setCollageMontantDraft("");
      setCollageNoteDraft("");
    }
    setIsCollageBracketModalOpen(true);
  };

  const toggleCollageTooth = (toothNum: string) => {
    setCollageFormError(null);
    setCollageTeethDraft((prev) =>
      prev.includes(toothNum)
        ? prev.filter((t) => t !== toothNum)
        : [...prev, toothNum].sort((a, b) => Number(a) - Number(b))
    );
  };

  const handleSaveCollageBracketModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDossier) return;

    if (collageTeethDraft.length === 0) {
      setCollageFormError("Veuillez sélectionner au moins une dent.");
      return;
    }

    if (collageIsGratuit === null) {
      setCollageFormError(
        `Veuillez obligatoirement choisir le tarif : Gratuit (0 ${currency}) ou Payant (Montant).`
      );
      return;
    }

    const parsedMontant = Number(String(collageMontantDraft).replace(/\s+/g, ""));
    if (collageIsGratuit === false && (!Number.isFinite(parsedMontant) || parsedMontant <= 0)) {
      setCollageFormError(`Veuillez saisir un montant valide en ${currency}.`);
      return;
    }

    const isFreeFinal = collageIsGratuit === true;
    const cleanDate = collageDateDraft.trim() || todayIso;
    const cleanNote = collageNoteDraft.trim();
    const currentList = Array.isArray(dossierData.collagesBrackets)
      ? dossierData.collagesBrackets
      : [];

    if (editingCollageId) {
      const updatedList = currentList.map((item) =>
        item.id === editingCollageId
          ? {
              ...item,
              date: cleanDate,
              dents: [...collageTeethDraft],
              isGratuit: isFreeFinal,
              montant: isFreeFinal ? 0 : parsedMontant,
              note: cleanNote || undefined,
            }
          : item
      );
      onUpdateDossier({
        ...dossierData,
        collagesBrackets: updatedList,
      });
    } else {
      const performingDoc = resolvePerformingDoctor(
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors
      );
      const newRecord: ODFCollageBracketRecord = {
        id: `collage-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: cleanDate,
        dents: [...collageTeethDraft],
        isGratuit: isFreeFinal,
        montant: isFreeFinal ? 0 : parsedMontant,
        note: cleanNote || undefined,
        doctor: performingDoc?.doctor,
        doctorId: performingDoc?.doctorId,
        createdAt: new Date().toISOString(),
      };
      onUpdateDossier({
        ...dossierData,
        collagesBrackets: [...currentList, newRecord],
      });
    }

    setIsCollageBracketModalOpen(false);
    setEditingCollageId(null);
  };

  const handleDeleteCollageBracket = (id: string) => {
    if (!onUpdateDossier) return;
    const currentList = Array.isArray(dossierData.collagesBrackets)
      ? dossierData.collagesBrackets
      : [];
    onUpdateDossier({
      ...dossierData,
      collagesBrackets: currentList.filter((item) => item.id !== id),
    });
  };

  const openVersementModal = (existing?: ODFVersementRecord) => {
    setVersementFormError(null);
    if (existing) {
      setEditingVersementId(existing.id);
      setVersementDateDraft(existing.date || todayIso);
      setVersementMontantDraft(
        existing.montant && Number(existing.montant) > 0
          ? String(existing.montant)
          : ""
      );
      setVersementNoteDraft(existing.note || "");
    } else {
      setEditingVersementId(null);
      setVersementDateDraft(todayIso);
      setVersementMontantDraft("");
      setVersementNoteDraft("");
    }
    setIsVersementModalOpen(true);
  };

  const handleSaveVersementModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onUpdateDossier) return;

    const parsedMontant = Number(String(versementMontantDraft).replace(/\s+/g, ""));
    if (!Number.isFinite(parsedMontant) || parsedMontant <= 0) {
      setVersementFormError(`Veuillez saisir un montant de versement valide (supérieur à 0 ${currency}).`);
      return;
    }

    const cleanDate = versementDateDraft.trim() || todayIso;
    const cleanNote = versementNoteDraft.trim();
    const currentList = Array.isArray(dossierData.versements)
      ? dossierData.versements
      : [];

    if (editingVersementId) {
      const updatedList = currentList.map((item) =>
        item.id === editingVersementId
          ? {
              ...item,
              date: cleanDate,
              montant: parsedMontant,
              note: cleanNote || undefined,
            }
          : item
      );
      onUpdateDossier({
        ...dossierData,
        versements: updatedList,
      });
    } else {
      const performingDoc = resolvePerformingDoctor(
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors
      );
      const newRecord: ODFVersementRecord = {
        id: `versement-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date: cleanDate,
        montant: parsedMontant,
        note: cleanNote || undefined,
        doctor: performingDoc?.doctor,
        doctorId: performingDoc?.doctorId,
        createdAt: new Date().toISOString(),
      };
      onUpdateDossier({
        ...dossierData,
        versements: [...currentList, newRecord],
      });
    }

    setIsVersementModalOpen(false);
    setEditingVersementId(null);
  };

  const handleDeleteVersement = (id: string) => {
    if (!onUpdateDossier) return;
    const currentList = Array.isArray(dossierData.versements)
      ? dossierData.versements
      : [];
    onUpdateDossier({
      ...dossierData,
      versements: currentList.filter((item) => item.id !== id),
    });
  };

  const antecedentData: ODFAntecedentOrthodontique = {
    ...DEFAULT_ANTECEDENT_ODF,
    ...(dossierData.antecedentOrthodontique || {}),
  };
  const repriseData: ODFRepriseTraitement = {
    ...DEFAULT_REPRISE_TRAITEMENT,
    ...(dossierData.repriseTraitement || {}),
  };

  const showAntecedentCard =
    (antecedentData.hasAntecedent || "").trim().toLowerCase() === "oui" ||
    hasAntecedentDetails(antecedentData);
  const showRepriseCard =
    (repriseData.isReprise || "").trim().toLowerCase() === "oui" ||
    hasRepriseDetails(repriseData);

  const antecedentApplianceLabel =
    antecedentData.typeAppareil === "Autre" &&
    antecedentData.typeAppareilAutre?.trim()
      ? antecedentData.typeAppareilAutre.trim()
      : antecedentData.typeAppareil?.trim() &&
          antecedentData.typeAppareil.trim() !== "Aucun"
        ? antecedentData.typeAppareil.trim()
        : "";

  const repriseApplianceLabel =
    repriseData.typeAppareil === "Autre" &&
    repriseData.typeAppareilAutre?.trim()
      ? repriseData.typeAppareilAutre.trim()
      : repriseData.typeAppareil?.trim() &&
          repriseData.typeAppareil.trim() !== "Aucun"
        ? repriseData.typeAppareil.trim()
        : "";

  return (
    <div className="space-y-4">
      <div className="xl:min-h-[calc(100dvh-92px)] flex flex-col gap-4">
      {/* 5 cartes de synthèse en haut : Prochain RDV + Règlement + Avancement + Durée + Arcs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-[225px_1fr_1fr_1fr_1fr] gap-3.5 items-stretch shrink-0">
        {/* 0. Prochain RDV (Reste / Retard) */}
        <section
          onClick={onUpdateDossier ? openProchainRdvModal : undefined}
          title={onUpdateDossier ? "Modifier le prochain RDV" : undefined}
          className={`rounded-2xl border-[5px] p-4 shadow-md flex flex-col justify-between space-y-3 transition-all ${
            onUpdateDossier ? "cursor-pointer hover:brightness-[0.98]" : ""
          } ${
            daysToNextRdv !== null && daysToNextRdv < 0
              ? "bg-[#ffd6d6] border-rose-300"
              : daysToNextRdv === 0
                ? "bg-amber-100 border-amber-300"
                : daysToNextRdv !== null && daysToNextRdv > 0
                  ? "bg-[#d9f7e6] border-emerald-300"
                  : `bg-white ${odfTheme.cardBorder}`
          }`}
        >
          <div className="space-y-1">
            {daysToNextRdv !== null ? (
              <div
                className={`text-2xl font-black tabular-nums leading-tight ${
                  daysToNextRdv < 0
                    ? "text-rose-800"
                    : daysToNextRdv === 0
                      ? "text-amber-900"
                      : "text-emerald-900"
                }`}
              >
                {daysToNextRdv < 0
                  ? `Retard ${Math.abs(daysToNextRdv)} ${
                      Math.abs(daysToNextRdv) > 1 ? "jours" : "jour"
                    }`
                  : daysToNextRdv === 0
                    ? "Aujourd'hui"
                    : `Reste ${daysToNextRdv} ${
                        daysToNextRdv > 1 ? "jours" : "jour"
                      }`}
              </div>
            ) : (
              <div className="text-sm font-bold text-slate-500">
                Non programmé
              </div>
            )}
          </div>

          <div className="pt-2 border-t border-slate-900/10 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-600 uppercase">
              Prochain RDV :
            </span>
            <span className={`font-mono font-black ${odfTheme.accentText} tabular-nums`}>
              {nextRdvDate ? formatDateFr(nextRdvDate) : "—"}
            </span>
          </div>
        </section>

        {/* 1. Règlement financier */}
        <section className="rounded-2xl bg-[#9ee494] border-0 p-4 shadow-md flex flex-col justify-between space-y-3">
          <div className="space-y-1">
            {financialStats.totalConvenu > 0 ? (
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-black ${odfTheme.accentText} tabular-nums`}>
                  {financialStats.percentPaye}%
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  payé
                </span>
              </div>
            ) : (
              <div className="text-sm font-bold text-slate-500">
                Prix non défini
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all"
                style={{ width: `${financialStats.percentPaye}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
              <span className={odfTheme.accentText}>
                {financialStats.totalPaye.toLocaleString("fr-FR")} {currency}
              </span>
              {financialStats.totalConvenu > 0 ? (
                <span className="text-slate-500">
                  sur {financialStats.totalConvenu.toLocaleString("fr-FR")} {currency}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigateTab("dossier")}
                  className={`${odfTheme.accentHighlight} hover:underline cursor-pointer`}
                >
                  Définir le prix
                </button>
              )}
            </div>

            {financialStats.totalConvenu > 0 && (
              <div className="text-[11px] font-semibold text-[#e90d0d] tabular-nums">
                Reste à payer :{" "}
                <strong className="text-[#e80909]">
                  {financialStats.resteAPayer.toLocaleString("fr-FR")} {currency}
                </strong>
              </div>
            )}
          </div>
        </section>

        {/* 2. Progression des séances */}
        <section
          onClick={onUpdateDossier ? openAvancementModal : undefined}
          title={
            onUpdateDossier
              ? "Modifier le nombre de séances ou de mois"
              : undefined
          }
          className={`rounded-2xl bg-[#b8c2fc] border-0 p-4 shadow-md flex flex-col justify-between space-y-3 transition-all ${
            onUpdateDossier ? "cursor-pointer hover:brightness-[0.98]" : ""
          }`}
        >
          <div>
            {clinicalTimelineStats.hasPlannedDuration ? (
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-black ${odfTheme.accentText} tabular-nums`}>
                  {clinicalTimelineStats.sessionProgressPercent}%
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  avancement
                </span>
              </div>
            ) : (
              <div className="flex items-baseline gap-2">
                <span className={`text-2xl font-black ${odfTheme.accentText} tabular-nums`}>
                  {clinicalTimelineStats.totalSessions}
                </span>
                <span className="text-xs font-bold text-slate-500 uppercase">
                  {clinicalTimelineStats.totalSessions > 1 ? "séances" : "séance"}
                </span>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-indigo-600 transition-all"
                style={{
                  width: `${
                    clinicalTimelineStats.hasPlannedDuration
                      ? clinicalTimelineStats.sessionProgressPercent
                      : clinicalTimelineStats.totalSessions > 0
                      ? 100
                      : 0
                  }%`,
                }}
              />
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
              <span className="text-[#e6481f]">
                {clinicalTimelineStats.ratioText}
              </span>
              {clinicalTimelineStats.remainingText ? (
                <span className="text-slate-500">
                  {clinicalTimelineStats.remainingText}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (onUpdateDossier) {
                      openAvancementModal();
                    } else {
                      onNavigateTab("dossier");
                    }
                  }}
                  className={`${odfTheme.accentHighlight} hover:underline cursor-pointer`}
                >
                  Définir durée
                </button>
              )}
            </div>
          </div>
        </section>

        {/* 3. Durée actuelle d'évolution (à partir de la 1ère séance) */}
        <section className={`rounded-2xl ${odfTheme.softBg} border ${odfTheme.cardBorder} p-4 shadow-md flex flex-col justify-between space-y-3`}>
          <div className={`text-2xl font-black ${odfTheme.accentText} tabular-nums leading-tight`}>
            {clinicalTimelineStats.elapsedText}
          </div>

          <div className="pt-2 border-t border-slate-900/10 flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-600 uppercase">
              Débuté le (1ère séance) :
            </span>
            <span className={`font-mono font-black ${odfTheme.accentText} tabular-nums`}>
              {clinicalTimelineStats.startDate
                ? formatDateFr(clinicalTimelineStats.startDate)
                : "En attente"}
            </span>
          </div>
        </section>

        {/* 4. Durée d'usure du fil actuel (Haut & Bas indépendants) */}
        {clinicalTimelineStats.wireHaut.wire ||
        clinicalTimelineStats.wireBas.wire ? (
          <div className="flex flex-col justify-between gap-2.5">
            {[
              {
                key: "haut",
                label: "Haut",
                data: clinicalTimelineStats.wireHaut,
              },
              {
                key: "bas",
                label: "Bas",
                data: clinicalTimelineStats.wireBas,
              },
            ].map(({ key, label, data }) => (
              <section
                key={key}
                className={`flex-1 rounded-2xl bg-white border ${odfTheme.cardBorder} px-3.5 py-2.5 shadow-md flex items-center justify-between gap-2`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`px-1.5 py-0.5 rounded ${odfTheme.solidBg} text-white text-[9px] font-black uppercase tracking-wider shrink-0`}>
                      {label}
                    </span>
                    <span className={`text-xs font-bold ${odfTheme.accentText} truncate`}>
                      {data.wire || "Aucun arc"}
                    </span>
                  </div>
                  <div className="text-[10.5px] font-semibold text-slate-500 tabular-nums mt-0.5">
                    {data.placedDate
                      ? `Posé le : ${formatDateFr(data.placedDate)}`
                      : "Non posé"}
                  </div>
                </div>

                <div className="shrink-0 text-right tabular-nums">
                  {data.wire && data.days !== null ? (
                    data.days > 0 ? (
                      <div className="text-sm sm:text-[15px] font-black text-teal-800 whitespace-nowrap">
                        {data.days} {data.days > 1 ? "jours" : "jour"}
                      </div>
                    ) : data.days === 0 ? (
                      <div className="text-xs font-black text-teal-800 whitespace-nowrap">
                        Aujourd&apos;hui
                      </div>
                    ) : (
                      <div className={`text-xs font-black ${odfTheme.accentHighlight} whitespace-nowrap`}>
                        Dans {Math.abs(data.days)} j
                      </div>
                    )
                  ) : (
                    <span className="text-xs font-bold text-slate-400">
                      —
                    </span>
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} p-4 shadow-md flex flex-col justify-between space-y-3`}>
            <div className="text-sm font-bold text-slate-400">
              Aucun arc posé
            </div>
            <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-400 font-medium">
              Renseigner les arcs dans Séance
            </div>
          </section>
        )}
      </div>

      {/* Corps principal : Colonne gauche (Motif, Diagnostic, Plan, Note) + Colonne droite (Photo Patient) */}
      <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Colonne gauche : Synthèse clinique */}
        <div className="xl:col-span-8 space-y-4 flex flex-col">
          {/* Diagnostic & Plan de traitement */}
          <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden flex-1 flex flex-col`}>
            <div className={`px-4 sm:px-5 py-3 ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2 shrink-0`}>
              <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white">
                Diagnostic et plan de traitement
              </h3>

              {onUpdateDossier && (
                <button
                  type="button"
                  onClick={openDiagnosticModal}
                  title="Modifier le diagnostic et le plan de traitement"
                  aria-label="Modifier le diagnostic et le plan de traitement"
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Pencil size={13} className={odfTheme.accentIcon} />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 flex-1">
              {/* Bilan clinique initial (saisie manuelle, sans remplissage automatique) */}
              <div className="p-4 sm:p-5 space-y-3">
                <div className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}>
                  Bilan clinique initial
                </div>

                {visibleBilanCliniqueRows.length > 0 ? (
                  <dl className="space-y-2 text-xs">
                    {visibleBilanCliniqueRows.map((row) => {
                      const titleText = row.titre.trim();
                      const descText = row.description.trim();
                      return (
                        <div
                          key={row.id}
                          className="flex items-start justify-between gap-3"
                        >
                          {titleText ? (
                            <dt className="font-semibold text-slate-500 shrink-0">
                              {titleText}
                            </dt>
                          ) : (
                            <span />
                          )}
                          <dd className={`font-bold ${odfTheme.accentText} text-right`}>
                            {descText}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                ) : (
                  <p className="text-xs italic text-slate-400">
                    Aucune information renseignée.
                  </p>
                )}
              </div>

              {/* Plan de traitement */}
              <div className="p-4 sm:p-5 space-y-2">
                <div className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}>
                  Plan de traitement & Notes cliniques
                </div>

                {dossierData.planDeTraitement?.planText?.trim() ? (
                  <p className="text-xs font-medium text-slate-800 whitespace-pre-line leading-relaxed">
                    {dossierData.planDeTraitement.planText}
                  </p>
                ) : (
                  <p className="text-xs italic text-slate-400">
                    Aucun plan de traitement saisi dans le dossier initial.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Note pour prochain RDV */}
          <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden shrink-0`}>
            <div className={`px-4 sm:px-5 py-2.5 ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2`}>
              <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white">
                Note pour prochain RDV
              </h3>

              {onUpdateDossier && (
                <button
                  type="button"
                  onClick={openProchainRdvModal}
                  title="Modifier la note pour le prochain RDV"
                  aria-label="Modifier la note pour le prochain RDV"
                  className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <Pencil size={13} className={odfTheme.accentIcon} />
                </button>
              )}
            </div>
            <div className="bg-white px-4 sm:px-5 py-3.5">
              {nextRdvObservations ? (
                <p className="text-xs sm:text-[13px] font-medium text-slate-800 whitespace-pre-line leading-relaxed">
                  {nextRdvObservations}
                </p>
              ) : (
                <p className="text-xs italic text-slate-400">
                  Aucune note pour le prochain rendez-vous.
                </p>
              )}
            </div>
          </section>
        </div>

        {/* Colonne droite : Photo Patient & Infos médicales */}
        <aside className="xl:col-span-4 flex flex-col">
          <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden flex-1 flex flex-col`}>
            <div className={`${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-stretch divide-x divide-white/25`}>
              <div className="px-3.5 py-2.5 min-w-0 flex-1 flex items-center justify-between gap-2">
                <span className="text-xs sm:text-[13px] font-black text-white truncate">
                  {patient.full_name}
                </span>
                <span className={`text-[11px] font-bold ${odfTheme.accentIcon} tabular-nums whitespace-nowrap shrink-0`}>
                  {patient.age ? `${patient.age} ans` : "Âge non précisé"}
                </span>
              </div>

              <div className="px-3 py-2.5 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setProfilePhotoError(null);
                    setIsProfilePhotoModalOpen(true);
                  }}
                  className="h-7 w-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  title={
                    patient.photo_url
                      ? "Modifier la photo de profil"
                      : "Ajouter une photo de profil"
                  }
                  aria-label={
                    patient.photo_url
                      ? "Modifier la photo de profil"
                      : "Ajouter une photo de profil"
                  }
                >
                  <Camera size={14} className={`shrink-0 ${odfTheme.accentIcon}`} />
                </button>
              </div>
            </div>

            {/* Cadre Photo */}
            <div className="relative flex-1 min-h-[260px] xl:min-h-0 bg-slate-900 overflow-hidden">
              {patient.photo_url ? (
                <img
                  src={patient.photo_url}
                  alt={`Photo de profil de ${patient.full_name}`}
                  referrerPolicy="no-referrer"
                  className="xl:absolute xl:inset-0 w-full h-full object-cover"
                />
              ) : (
                <div className={`xl:absolute xl:inset-0 w-full h-full min-h-[260px] xl:min-h-0 bg-gradient-to-br ${odfTheme.emptyPhotoGrad} flex flex-col items-center justify-center ${odfTheme.accentIcon} p-6 text-center gap-2`}>
                  <User size={52} strokeWidth={1.5} />
                  <span className="text-xs font-bold uppercase tracking-wider">
                    Aucune photo de profil
                  </span>
                </div>
              )}

              {/* Scrim contrasté avec libellé photo et téléphone */}
              {(patient.photo_url || patient.phone) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-4 pt-8 pb-3 text-white flex items-end justify-between gap-2">
                  <div className={`text-[11px] font-semibold ${odfTheme.accentIcon} truncate`}>
                    {patient.photo_url ? "Photo de profil" : ""}
                  </div>
                  {patient.phone && (
                    <div className="text-xs font-mono font-bold text-white/90 tabular-nums shrink-0">
                      {patient.phone}
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="p-3.5 bg-slate-50 border-t border-slate-200/80 space-y-1 text-xs text-slate-700">
              {medicalAlerts.length > 0 && (
                <div className="text-rose-800 font-bold flex items-start gap-1.5">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                  <span>
                    Antécédents / Alertes : {medicalAlerts.join(" · ")}
                  </span>
                </div>
              )}
              {patient.currentMedication && (
                <div>
                  <strong className={odfTheme.accentText}>Traitement :</strong>{" "}
                  {patient.currentMedication}
                </div>
              )}
              {patient.address && (
                <div>
                  <strong className={odfTheme.accentText}>Adresse :</strong>{" "}
                  {patient.address}
                </div>
              )}
              {(patient.information || patient.nurse_note) && (
                <div>
                  <strong className={odfTheme.accentText}>Notes :</strong>{" "}
                  {patient.information || patient.nurse_note}
                </div>
              )}
              {!patient.currentMedication &&
                !patient.address &&
                !patient.information &&
                !patient.nurse_note &&
                medicalAlerts.length === 0 && (
                  <div className="text-slate-500 italic">
                    Aucune alerte médicale ni note complémentaire.
                  </div>
                )}
            </div>
          </section>
        </aside>
      </div>
      </div>

      {/* Antécédent orthodontique & Reprise de traitement (affichés si renseignés) */}
      {(showAntecedentCard || showRepriseCard) && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-8 space-y-4">
          {showAntecedentCard && (
            <section className={`w-full rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden flex flex-col`}>
              <div className="px-4 sm:px-5 py-3 bg-[#ab2107] border-b border-red-900/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  <History size={15} className="text-red-100 shrink-0" />
                  <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                    Antécédent orthodontique
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
                  Oui
                </span>
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 text-xs">
                <div className="p-4 sm:p-5 space-y-1.5 flex flex-col justify-center">
                  {antecedentApplianceLabel && (
                    <div className={`text-xs sm:text-[13px] font-black ${odfTheme.accentText} tracking-tight`}>
                      {antecedentApplianceLabel}
                    </div>
                  )}
                  {formatShortArcade(antecedentData.arcade) && (
                    <div className="font-semibold text-slate-700">
                      {formatShortArcade(antecedentData.arcade)}
                    </div>
                  )}
                  {antecedentData.anneeTraitement?.trim() && (
                    <div className={`font-mono font-bold ${odfTheme.accentText} tabular-nums`}>
                      {antecedentData.anneeTraitement.trim()}
                    </div>
                  )}
                  {antecedentData.actesRealises?.trim() && (
                    <div className="pt-0.5 font-semibold text-slate-600">
                      {antecedentData.actesRealises.trim()}
                    </div>
                  )}
                </div>

                <div className="flex flex-col divide-y divide-slate-200/80">
                  <div className="p-4 sm:p-5 flex items-center">
                    <div className="w-full flex items-start justify-between gap-4">
                      <span className="font-semibold text-slate-500 shrink-0">
                        Extractions antérieures
                      </span>
                      <span
                        className={
                          (antecedentData.extractionsEffectuees?.trim() &&
                            antecedentData.extractionsEffectuees
                              .trim()
                              .toLowerCase() !== "non") ||
                          antecedentData.dentsExtraites?.trim()
                            ? "font-bold text-rose-700 text-right"
                            : "font-bold text-slate-500 text-right"
                        }
                      >
                        {antecedentData.dentsExtraites?.trim()
                          ? `Dents : ${antecedentData.dentsExtraites.trim()}`
                          : antecedentData.extractionsEffectuees?.trim() || "Non"}
                      </span>
                    </div>
                  </div>

                  {antecedentData.observations?.trim() && (
                    <div className="p-4 sm:p-5 space-y-1">
                      <div className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}>
                        Observations
                      </div>
                      <p className="font-medium text-slate-700 whitespace-pre-line leading-relaxed">
                        {antecedentData.observations.trim()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}

          {showRepriseCard && (
            <section className={`w-full rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden flex flex-col`}>
              <div className="px-4 sm:px-5 py-3 bg-[#ab2107] border-b border-red-900/20 flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 min-w-0">
                  <RotateCcw size={15} className="text-red-100 shrink-0" />
                  <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                    Reprise de traitement
                  </h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider shrink-0">
                  Oui
                </span>
              </div>

              <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200/80 text-xs">
                <div className="p-4 sm:p-5 space-y-1.5 flex flex-col justify-center">
                  {(repriseApplianceLabel ||
                    (repriseData.appareilDejaPose?.trim() &&
                      repriseData.appareilDejaPose.trim().toLowerCase() !==
                        "non")) && (
                    <div className={`text-xs sm:text-[13px] font-black ${odfTheme.accentText} tracking-tight`}>
                      {repriseApplianceLabel || "Appareil déjà posé"}
                    </div>
                  )}
                  {formatShortArcade(repriseData.arcade) && (
                    <div className="font-semibold text-slate-700">
                      {formatShortArcade(repriseData.arcade)}
                    </div>
                  )}
                  {repriseData.anneeDebut?.trim() && (
                    <div className={`font-mono font-bold ${odfTheme.accentText} tabular-nums`}>
                      {repriseData.anneeDebut.trim()}
                    </div>
                  )}
                </div>

                <div className="flex flex-col divide-y divide-slate-200/80">
                  <div className="p-4 sm:p-5 flex items-center">
                    <div className="w-full flex items-start justify-between gap-4">
                      <span className="font-semibold text-slate-500 shrink-0">
                        Extractions antérieures
                      </span>
                      <span
                        className={
                          (repriseData.extractionsEffectuees?.trim() &&
                            repriseData.extractionsEffectuees
                              .trim()
                              .toLowerCase() !== "non") ||
                          repriseData.dentsExtraites?.trim()
                            ? "font-bold text-rose-700 text-right"
                            : "font-bold text-slate-500 text-right"
                        }
                      >
                        {repriseData.dentsExtraites?.trim()
                          ? `Dents : ${repriseData.dentsExtraites.trim()}`
                          : repriseData.extractionsEffectuees?.trim() || "Non"}
                      </span>
                    </div>
                  </div>

                  {repriseData.observations?.trim() && (
                    <div className="p-4 sm:p-5 space-y-1">
                      <div className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}>
                        Observations
                      </div>
                      <p className="font-medium text-slate-700 whitespace-pre-line leading-relaxed">
                        {repriseData.observations.trim()}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </section>
          )}
          </div>
        </div>
      )}

      {/* Ligne horizontale de séparation entre le contenu supérieur et les séances */}
      <div className="py-2">
        <div
          className={`relative left-1/2 -translate-x-1/2 w-screen h-[2px] ${odfTheme.dividerClass} shadow-xs`}
          aria-hidden="true"
        />
      </div>

      {/* Historique complet des séances (uniquement le travail effectué en séance) */}
      <section className={`rounded-2xl bg-transparent sm:bg-white border-0 sm:border ${odfTheme.cardBorder} shadow-none sm:shadow-md overflow-visible sm:overflow-hidden`}>
        <div className={`px-4 ${onUpdateDossier ? "sm:pl-5 sm:pr-0" : "sm:px-5"} py-3 ${odfTheme.cardHeaderBg} rounded-2xl sm:rounded-none border ${odfTheme.cardBorder} sm:border-0 sm:border-b ${odfTheme.headerDividerBorder} shadow-md sm:shadow-none flex items-center justify-between gap-2 flex-wrap`}>
          <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
            <CalendarDays size={16} className={`${odfTheme.accentIcon} shrink-0`} />
            {collagesBrackets.length > 0 || versementsList.length > 0 ? (
              <div
                role="tablist"
                aria-label="Filtrer les séances, brackets et versements"
                className="flex items-center gap-2 flex-wrap"
              >
                {[
                  {
                    key: "tous" as const,
                    label: "Tous",
                    count:
                      sortedSessions.length +
                      collagesBrackets.length +
                      versementsList.length,
                  },
                  {
                    key: "seances" as const,
                    label: "Séance",
                    count: sortedSessions.length,
                  },
                  ...(collagesBrackets.length > 0
                    ? [
                        {
                          key: "collage_bracket" as const,
                          label: "Bracket",
                          count: collagesBrackets.length,
                        },
                      ]
                    : []),
                  ...(versementsList.length > 0
                    ? [
                        {
                          key: "versement" as const,
                          label: "Versement",
                          count: versementsList.length,
                        },
                      ]
                    : []),
                ].map((tab) => {
                  const active = timelineFilter === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTimelineFilter(tab.key)}
                      className={`h-7 px-2.5 sm:px-3 rounded-lg border text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        active
                          ? `bg-white ${odfTheme.accentText} border-white shadow-xs`
                          : "bg-white/10 text-white/85 border-white/20 hover:text-white hover:bg-white/20"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold tabular-nums leading-none ${
                          active
                            ? `${odfTheme.softBg} ${odfTheme.accentText}`
                            : `bg-white/15 ${odfTheme.accentIcon}`
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <>
                <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
                  Toutes les séances
                </h3>
              </>
            )}
          </div>

          <div className="w-full sm:w-auto flex items-center gap-2 sm:gap-0 flex-wrap">
            <button
              type="button"
              onClick={() => onOpenAddSessionModal?.()}
              className={`flex-1 sm:flex-none h-7 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                onUpdateDossier ? "sm:mr-4" : ""
              }`}
              title="Nouvelle séance"
            >
              <Plus size={13} className={`shrink-0 ${odfTheme.accentIcon}`} />
              <span>Nouvelle séance</span>
            </button>

            {onUpdateDossier && (
              <div className="flex-1 sm:flex-none sm:w-44 sm:px-3 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => openCollageBracketModal()}
                  className="w-full sm:w-auto h-7 px-2.5 rounded-lg bg-amber-500/90 hover:bg-amber-500 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  title="Enregistrer un collage de bracket"
                >
                  <Plus size={13} className="shrink-0 text-white" />
                  <span>Collage bracket</span>
                </button>
              </div>
            )}

            {onUpdateDossier && (
              <div className="flex-1 sm:flex-none sm:w-32 sm:px-3 flex items-center justify-center shrink-0">
                <button
                  type="button"
                  onClick={() => openVersementModal()}
                  className="w-full sm:w-auto h-7 px-2.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
                  title="Enregistrer un versement"
                >
                  <Plus size={13} className="shrink-0 text-white" />
                  <span>Versement</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {(() => {
          const activeTimelineFilter =
            collagesBrackets.length > 0 || versementsList.length > 0
              ? timelineFilter
              : "tous";

          const timelineItems = [
            ...sortedSessions.map((session, idx) => ({
              kind: "seance" as const,
              sortDate: session.date || "",
              sortCreated: session.createdAt || "",
              session,
              numero: idx + 1,
              delayDays: sessionRetards[idx]?.delayDays ?? null,
            })),
            ...collagesBrackets.map((collage) => ({
              kind: "collage_bracket" as const,
              sortDate: collage.date || "",
              sortCreated: collage.createdAt || "",
              collage,
            })),
            ...versementsList.map((versement) => ({
              kind: "versement" as const,
              sortDate: versement.date || "",
              sortCreated: versement.createdAt || "",
              versement,
            })),
          ];

          timelineItems.sort((a, b) => {
            const dateCmp = a.sortDate.localeCompare(b.sortDate);
            if (dateCmp !== 0) return dateCmp;
            const createdCmp = a.sortCreated.localeCompare(b.sortCreated);
            if (createdCmp !== 0) return createdCmp;
            if (a.kind === b.kind) return 0;
            return a.kind === "seance" ? -1 : 1;
          });

          const visibleItems = timelineItems
            .reverse()
            .filter((entry) => {
              if (activeTimelineFilter === "seances") {
                return entry.kind === "seance";
              }
              if (activeTimelineFilter === "collage_bracket") {
                return entry.kind === "collage_bracket";
              }
              if (activeTimelineFilter === "versement") {
                return entry.kind === "versement";
              }
              return true;
            });

          return (
            <div
              ref={timelineBodyRef}
              style={
                activeTimelineFilter !== "tous" && timelineTousHeight > 0
                  ? { minHeight: `${timelineTousHeight}px` }
                  : undefined
              }
              className="bg-transparent sm:bg-white pt-3 sm:pt-0"
            >
              {visibleItems.length === 0 ? (
                <div className={`p-4 sm:p-5 rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md sm:rounded-none sm:border-0 sm:shadow-none text-xs text-slate-400 italic`}>
                  {activeTimelineFilter === "collage_bracket"
                    ? "Aucun collage bracket enregistré pour le moment."
                    : activeTimelineFilter === "versement"
                      ? "Aucun versement enregistré pour le moment."
                      : activeTimelineFilter === "seances" ||
                          (collagesBrackets.length === 0 &&
                            versementsList.length === 0)
                        ? "Aucune séance enregistrée pour le moment."
                        : "Aucune séance, collage bracket ni versement enregistré pour le moment."}
                </div>
              ) : (
                <div
                  className={`flex flex-col gap-3 sm:block sm:gap-0 sm:divide-y sm:divide-slate-900/15 ${
                    activeTimelineFilter !== "tous"
                      ? "sm:border-b sm:border-slate-900/15"
                      : ""
                  }`}
                >
                  {visibleItems.map((entry, itemIdx) => {
                if (entry.kind === "versement") {
                  const { versement } = entry;
                  const versementRowBg = "bg-[#d6f5e3]";
                  const canEditVersement = Boolean(onUpdateDossier);

                  return (
                    <div
                      key={versement.id}
                      onDoubleClick={(e) =>
                        handleTimelineRowDoubleClick(
                          e,
                          canEditVersement
                            ? () => openVersementModal(versement)
                            : undefined
                        )
                      }
                      onTouchStart={handleTimelineRowTouchStart}
                      onTouchEnd={(e) =>
                        handleTimelineRowTouchEnd(
                          e,
                          `versement-${versement.id}`,
                          canEditVersement
                            ? () => openVersementModal(versement)
                            : undefined
                        )
                      }
                      title={
                        canEditVersement
                          ? "Double-cliquer pour modifier ce versement"
                          : undefined
                      }
                      className={`${versementRowBg} ${canEditVersement ? "cursor-pointer" : ""} rounded-2xl sm:rounded-none border-2 border-white/80 sm:border-0 shadow-md sm:shadow-none overflow-hidden flex flex-col sm:flex-row sm:items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15`}
                    >
                      {/* 1. Badge Versement & Date */}
                      <div className={`${versementRowBg} sm:w-32 shrink-0 px-3.5 sm:px-1 py-3 flex sm:flex-col items-center justify-between sm:justify-center gap-1`}>
                        <span className="px-2 py-0.5 rounded-lg bg-emerald-700 text-white text-[9.5px] font-black uppercase tracking-wider whitespace-nowrap">
                          Versement
                        </span>
                        <span className={`text-xs font-mono font-bold ${odfTheme.accentText} tabular-nums whitespace-nowrap`}>
                          {formatDateFr(versement.date)}
                        </span>
                      </div>

                      {/* 2. Retard */}
                      <div className={`${versementRowBg} sm:w-28 shrink-0 px-3.5 sm:px-4 py-3 flex items-center justify-start`}>
                        <span className="text-xs font-bold text-slate-600">—</span>
                      </div>

                      {/* 3. Détails du versement */}
                      <div className={`${versementRowBg} flex-1 min-w-0 px-3.5 sm:px-4 py-3 flex flex-col justify-center space-y-1`}>
                        <div className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                          Versement enregistré
                        </div>
                        {versement.note?.trim() && (
                          <div className="text-[11.5px] font-medium text-slate-700 leading-relaxed">
                            {versement.note.trim()}
                          </div>
                        )}
                        {(() => {
                          const otherDoc = getOtherDoctorDisplayName(
                            versement.doctor,
                            versement.doctorId,
                            currentDoctor,
                            currentUser,
                            loginRole,
                            registeredDoctors,
                            patient?.doctor,
                            patient?.doctorId
                          );
                          return otherDoc ? (
                            <div className="pt-0.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-800 bg-white/80 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                                <Stethoscope size={11} className="shrink-0" />
                                <span>Réalisé par {otherDoc}</span>
                              </span>
                            </div>
                          ) : null;
                        })()}
                      </div>

                      {/* 4. Actions (Modifier / Supprimer) */}
                      <div className={`${versementRowBg} sm:w-44 shrink-0 px-3.5 sm:px-4 py-3 flex items-center sm:justify-center gap-1.5`}>
                        {onUpdateDossier ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openVersementModal(versement)}
                              title="Modifier ce versement"
                              aria-label="Modifier ce versement"
                              className={`w-7 h-7 rounded-lg bg-white/75 hover:bg-white border border-slate-900/15 ${odfTheme.accentText} flex items-center justify-center transition-colors cursor-pointer`}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setVersementDeleteTarget(versement)}
                              title="Supprimer ce versement"
                              aria-label="Supprimer ce versement"
                              className="w-7 h-7 rounded-lg bg-white/75 hover:bg-rose-50 border border-slate-900/15 text-rose-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-slate-500">—</span>
                        )}
                      </div>

                      {/* 5. Montant */}
                      <div className={`${versementRowBg} sm:w-32 shrink-0 px-3.5 sm:px-4 py-3 flex items-center sm:justify-end`}>
                        <span className="inline-flex items-center px-3 py-1 rounded-xl bg-white border border-emerald-300 text-emerald-700 text-xs sm:text-[13px] font-black font-mono tabular-nums shadow-2xs whitespace-nowrap">
                          {Number(versement.montant).toLocaleString("fr-FR")} {currency}
                        </span>
                      </div>
                    </div>
                  );
                }

                if (entry.kind === "collage_bracket") {
                  const { collage } = entry;
                  const isFree =
                    collage.isGratuit ||
                    !collage.montant ||
                    Number(collage.montant) <= 0;

                  const collageRowBg = "bg-[#f9b4b4]";

                  const canEditCollage = Boolean(onUpdateDossier);

                  return (
                    <div
                      key={collage.id}
                      onDoubleClick={(e) =>
                        handleTimelineRowDoubleClick(
                          e,
                          canEditCollage
                            ? () => openCollageBracketModal(collage)
                            : undefined
                        )
                      }
                      onTouchStart={handleTimelineRowTouchStart}
                      onTouchEnd={(e) =>
                        handleTimelineRowTouchEnd(
                          e,
                          `collage-${collage.id}`,
                          canEditCollage
                            ? () => openCollageBracketModal(collage)
                            : undefined
                        )
                      }
                      title={
                        canEditCollage
                          ? "Double-cliquer pour modifier ce collage bracket"
                          : undefined
                      }
                      className={`${collageRowBg} ${canEditCollage ? "cursor-pointer" : ""} rounded-2xl sm:rounded-none border-2 border-white/80 sm:border-0 shadow-md sm:shadow-none overflow-hidden flex flex-col sm:flex-row sm:items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15`}
                    >
                      {/* 1. Collage bracket (sans mention Séance) & Date */}
                      <div className={`${collageRowBg} sm:w-32 shrink-0 px-3.5 sm:px-1 py-3 flex sm:flex-col items-center justify-between sm:justify-center gap-1`}>
                        <span className="px-1.5 py-0.5 rounded-lg bg-amber-700 text-white text-[9.5px] font-black uppercase tracking-normal whitespace-nowrap">
                          Collage bracket
                        </span>
                        <span className={`text-xs font-mono font-bold ${odfTheme.accentText} tabular-nums whitespace-nowrap`}>
                          {formatDateFr(collage.date)}
                        </span>
                      </div>

                      {/* 2. Retard */}
                      <div className={`${collageRowBg} sm:w-28 shrink-0 px-3.5 sm:px-4 py-3 flex items-center justify-start`}>
                        <span className="text-xs font-bold text-slate-600">—</span>
                      </div>

                      {/* 3. Dents sélectionnées & détails */}
                      <div className={`${collageRowBg} flex-1 min-w-0 px-3.5 sm:px-4 py-3 flex flex-col justify-center space-y-1.5`}>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                            Collage bracket
                          </span>

                          {Array.isArray(collage.dents) && collage.dents.length > 0 && (
                            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
                              {collage.dents.map((tooth) => (
                                <span
                                  key={tooth}
                                  className={`px-1.5 py-0.5 rounded-md bg-white/85 border border-slate-900/15 font-mono font-black ${odfTheme.accentText} text-[11px] tabular-nums`}
                                >
                                  {tooth}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>

                        {collage.note?.trim() && (
                          <div className="text-[11.5px] font-medium text-slate-700 leading-relaxed">
                            {collage.note.trim()}
                          </div>
                        )}
                        {(() => {
                          const otherDoc = getOtherDoctorDisplayName(
                            collage.doctor,
                            collage.doctorId,
                            currentDoctor,
                            currentUser,
                            loginRole,
                            registeredDoctors,
                            patient?.doctor,
                            patient?.doctorId
                          );
                          return otherDoc ? (
                            <div className="pt-0.5">
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-800 bg-white/80 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                                <Stethoscope size={11} className="shrink-0" />
                                <span>Réalisé par {otherDoc}</span>
                              </span>
                            </div>
                          ) : null;
                        })()}
                      </div>

                      {/* 4. Actions (Modifier / Supprimer) */}
                      <div className={`${collageRowBg} sm:w-44 shrink-0 px-3.5 sm:px-4 py-3 flex items-center sm:justify-center gap-1.5`}>
                        {onUpdateDossier ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openCollageBracketModal(collage)}
                              title="Modifier ce collage bracket"
                              aria-label="Modifier ce collage bracket"
                              className={`w-7 h-7 rounded-lg bg-white/75 hover:bg-white border border-slate-900/15 ${odfTheme.accentText} flex items-center justify-center transition-colors cursor-pointer`}
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setCollageDeleteTarget(collage)}
                              title="Supprimer ce collage bracket"
                              aria-label="Supprimer ce collage bracket"
                              className="w-7 h-7 rounded-lg bg-white/75 hover:bg-rose-50 border border-slate-900/15 text-rose-700 flex items-center justify-center transition-colors cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-slate-500">—</span>
                        )}
                      </div>

                      {/* 5. Prix (Gratuit ou Montant DA) */}
                      <div className={`${collageRowBg} sm:w-32 shrink-0 px-3.5 sm:px-4 py-3 flex items-center sm:justify-end`}>
                        {isFree ? (
                          <span className={`inline-flex items-center px-3 py-1 rounded-xl ${odfTheme.softBg} border ${odfTheme.subBorder} ${odfTheme.accentText} text-xs font-black whitespace-nowrap shadow-2xs`}>
                            Gratuit
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs sm:text-[13px] font-black font-mono tabular-nums shadow-2xs whitespace-nowrap">
                            {Number(collage.montant).toLocaleString("fr-FR")} {currency}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                }

                const { session, numero, delayDays } = entry;
                const workDoneText =
                  session.travailEffectue?.trim() ||
                  (session.actesRealises && session.actesRealises.length > 0
                    ? session.actesRealises.join(" · ")
                    : "Séance d'orthodontie");

                const extraActes =
                  session.travailEffectue?.trim() &&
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

                const seanceOrderIdx = visibleItems
                  .slice(0, itemIdx)
                  .filter((item) => item.kind === "seance").length;
                const primaryColBg =
                  seanceOrderIdx % 2 === 0 ? odfTheme.softBg : odfTheme.altRowBg;
                const secondaryColBg = "bg-[#fffdfd]";

                const canEditSession = Boolean(
                  onOpenEditSessionModal && session.id
                );

                return (
                  <div
                    key={session.id || `bref-seance-${numero}`}
                    onDoubleClick={(e) =>
                      handleTimelineRowDoubleClick(
                        e,
                        canEditSession
                          ? () => onOpenEditSessionModal?.(session.id)
                          : undefined
                      )
                    }
                    onTouchStart={handleTimelineRowTouchStart}
                    onTouchEnd={(e) =>
                      handleTimelineRowTouchEnd(
                        e,
                        `seance-${session.id || numero}`,
                        canEditSession
                          ? () => onOpenEditSessionModal?.(session.id)
                          : undefined
                      )
                    }
                    title={
                      canEditSession
                        ? `Double-cliquer pour modifier la séance ${String(numero).padStart(2, "0")}`
                        : undefined
                    }
                    className={`odd:bg-[#a9e18e] even:bg-[#92e669] ${canEditSession ? "cursor-pointer" : ""} rounded-2xl sm:rounded-none border-2 border-white/80 sm:border-0 shadow-md sm:shadow-none overflow-hidden flex flex-col sm:flex-row sm:items-stretch divide-y sm:divide-y-0 sm:divide-x divide-slate-900/15`}
                  >
                    {/* 1. Séance & Date */}
                    <div className={`${primaryColBg} border sm:w-32 shrink-0 px-3.5 sm:px-4 py-3 flex sm:flex-col items-center sm:items-start justify-between sm:justify-center gap-1`}>
                      <span className={`px-2 py-0.5 rounded-lg ${odfTheme.solidBg} text-white text-[11px] font-black uppercase tracking-wider tabular-nums whitespace-nowrap`}>
                        Séance {String(numero).padStart(2, "0")}
                      </span>
                      <span className={`text-xs font-mono font-bold ${odfTheme.accentText} tabular-nums whitespace-nowrap pl-0.5`}>
                        {formatDateFr(session.date)}
                      </span>
                    </div>

                    {/* 2. Retard */}
                    <div className={`${secondaryColBg} border sm:w-28 shrink-0 px-3.5 sm:px-4 py-3 flex items-center justify-start`}>
                      {typeof delayDays === "number" ? (
                        <span
                          className={`text-xs font-black tabular-nums whitespace-nowrap ${
                            delayDays > 0
                              ? "text-[#f21508]"
                              : delayDays === 0
                                ? "text-emerald-900"
                                : odfTheme.accentText
                          }`}
                        >
                          {delayDays > 0
                            ? `+${delayDays} j retard`
                            : delayDays === 0
                              ? "À l'heure"
                              : `-${Math.abs(delayDays)} j`}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-slate-500">—</span>
                      )}
                    </div>

                    {/* 3. Détails de la séance */}
                    <div className={`${primaryColBg} border flex-1 min-w-0 px-3.5 sm:px-4 py-3 flex flex-col justify-center space-y-1`}>
                      <div className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug">
                        {workDoneText}
                      </div>

                      {extraActes.length > 0 && (
                        <div className="text-[11.5px] font-medium text-slate-500 leading-relaxed">
                          {extraActes.join(" · ")}
                        </div>
                      )}

                      {hasBiomechanics && (
                        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 pt-0.5 text-[11.5px]">
                          {session.filHaut && (
                            <span>
                              <span className="font-semibold text-slate-500">Arc haut :</span>{" "}
                              <strong className={odfTheme.accentText}>{session.filHaut}</strong>
                            </span>
                          )}
                          {session.filBas && (
                            <span>
                              <span className="font-semibold text-slate-500">Arc bas :</span>{" "}
                              <strong className={odfTheme.accentText}>{session.filBas}</strong>
                            </span>
                          )}
                          {session.elastiques && (
                            <span>
                              <span className="font-semibold text-slate-500">Élastiques :</span>{" "}
                              <strong className="text-slate-800">{session.elastiques}</strong>
                            </span>
                          )}
                          {session.dentsRecollees && (
                            <span>
                              <span className="font-semibold text-slate-500">Recollages :</span>{" "}
                              <strong className="font-mono text-slate-800 tabular-nums">
                                {session.dentsRecollees}
                              </strong>
                            </span>
                          )}
                        </div>
                      )}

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
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-800 bg-white/80 border border-indigo-200/80 px-2 py-0.5 rounded-md">
                              <Stethoscope size={11} className="shrink-0" />
                              <span>Réalisé par {otherDoc}</span>
                            </span>
                          </div>
                        ) : null;
                      })()}
                    </div>

                    {/* 4. Hygiène */}
                    <div className={`${secondaryColBg} border sm:w-44 shrink-0 px-3.5 sm:px-3 py-3 flex items-center sm:justify-center`}>
                      {session.hygiene ? (
                        <span
                          title={`Hygiène : ${session.hygiene}`}
                          className={`inline-flex items-center justify-center w-[146px] px-2 py-1 rounded-xl border text-[11px] font-black whitespace-nowrap shadow-2xs ${
                            session.hygiene === "Bonne"
                              ? "bg-[#67f2b1] border-emerald-300 text-emerald-800"
                              : session.hygiene === "Moyenne"
                                ? "bg-[#f8da6b] border-amber-300 text-amber-900"
                                : "bg-[#ff8e94] border-rose-300 text-rose-800"
                          }`}
                        >
                          <span>
                            {session.hygiene === "Bonne"
                              ? "Bonne hygiène"
                              : session.hygiene === "Moyenne"
                                ? "Moyenne hygiène"
                                : "Insuffisante hygiène"}
                          </span>
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-slate-500">—</span>
                      )}
                    </div>

                    {/* 5. Prix */}
                    <div className={`${primaryColBg} border border-[#a4aabb] text-[#a4aabb] sm:w-32 shrink-0 px-3.5 sm:px-4 py-3 flex items-center sm:justify-end`}>
                      {Number(session.montantVerse) > 0 ? (
                        <span className="inline-flex items-center px-3 py-1 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-xs sm:text-[13px] font-black font-mono tabular-nums shadow-2xs whitespace-nowrap">
                          {Number(session.montantVerse).toLocaleString("fr-FR")} {currency}
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-xl bg-slate-100 border border-slate-200/70 text-slate-400 text-[11px] font-bold font-mono tabular-nums whitespace-nowrap">
                          0 {currency}
                        </span>
                      )}
                    </div>
                  </div>
                );
                  })}
                </div>
              )}
            </div>
          );
        })()}
      </section>

      {/* Ligne horizontale de séparation entre les séances et l'odontogramme */}
      <div className="py-2">
        <div
          className={`relative left-1/2 -translate-x-1/2 w-screen h-[2px] ${odfTheme.dividerClass} shadow-xs`}
          aria-hidden="true"
        />
      </div>

      {/* Odontogramme complet (État dentaire) */}
      <OdfExamenEtatDentaireSection
        lang={lang}
        patient={patient}
        allTreatments={allTreatments ?? treatments}
        value={dossierData.examenEtatDentaire}
        defaultOpen={true}
        startCollapsed={false}
        sectionBorderClassName={`border-2 ${odfTheme.cardBorder}`}
        headerBgClassName={odfTheme.cardHeaderBg}
        headerBorderClassName={`border ${odfTheme.headerDividerBorder}`}
        titleOverride="État dentaire"
        onChange={(next) => onUpdateExamenEtatDentaire?.(next)}
      />

      {/* Ligne horizontale de séparation de bout en bout */}
      <div className="py-2">
        <div
          className={`relative left-1/2 -translate-x-1/2 w-screen h-[2px] ${odfTheme.dividerClass} shadow-xs`}
          aria-hidden="true"
        />
      </div>

      {/* Toutes les photos d'orthodontie (3 par ligne, de la plus récente en haut aux plus anciennes en bas) */}
      <section className={`rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-md overflow-hidden`}>
        <div className={`px-4 sm:px-5 py-3 ${odfTheme.cardHeaderBg} border-b ${odfTheme.headerDividerBorder} flex items-center justify-between gap-2`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <Images size={16} className={`${odfTheme.accentIcon} shrink-0`} />
            <h3 className="text-xs sm:text-[13px] font-black uppercase tracking-wider text-white truncate">
              Photos d&apos;orthodontie
            </h3>
            {odfChronologicalPhotos.length > 0 && (
              <span className={`px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 text-[11px] font-bold ${odfTheme.accentIcon} tabular-nums shrink-0`}>
                {odfChronologicalPhotos.length}
              </span>
            )}
          </div>

          <button
            type="button"
            disabled={isUploadingOdfPhoto}
            onClick={() => odfPhotoInputRef.current?.click()}
            className="h-7 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            title="Ajouter une photo d'orthodontie"
          >
            <Plus size={13} className={`shrink-0 ${odfTheme.accentIcon}`} />
            <span>{isUploadingOdfPhoto ? "Ajout..." : "Ajouter photo"}</span>
          </button>
        </div>

        {odfChronologicalPhotos.length > 0 ? (
          <div className="p-3 sm:p-5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            {odfChronologicalPhotos.map((photo) => (
              <button
                key={photo.id}
                type="button"
                onClick={() => {
                  setLightboxPhotoId(photo.id);
                  setLightboxRotation(photo.rotation || 0);
                  setLightboxZoom(1);
                  setLightboxNegative(false);
                }}
                className={`group rounded-xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:shadow-md ${odfTheme.hoverCardBorder} transition-all text-left flex flex-col cursor-pointer`}
              >
                <div className="relative aspect-[4/3] w-full bg-slate-900 overflow-hidden">
                  <img
                    src={photo.url}
                    alt={photo.label}
                    referrerPolicy="no-referrer"
                    style={{
                      transform: `rotate(${photo.rotation || 0}deg)`,
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {photo.isRadio && (
                    <span className={`absolute top-2 left-2 px-1.5 py-0.5 rounded bg-black/65 ${odfTheme.accentIcon} text-[9.5px] font-black uppercase tracking-wider`}>
                      Radio
                    </span>
                  )}
                </div>

                <div className="px-2.5 sm:px-3 py-2 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-2 min-w-0">
                  <span className={`text-[11px] sm:text-xs font-bold ${odfTheme.accentText} truncate`}>
                    {photo.label}
                  </span>
                  {photo.date && (
                    <span className="text-[10px] sm:text-[11px] font-mono font-semibold text-slate-500 tabular-nums shrink-0">
                      {formatDateFr(photo.date)}
                    </span>
                  )}
                </div>
              </button>
            ))}
          </div>
        ) : (
          <div className="p-4 sm:p-5 text-xs text-slate-400 italic">
            Aucune photo d&apos;orthodontie enregistrée pour le moment.
          </div>
        )}
      </section>

      <input
        ref={profileFileInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleProfilePhotoFileSelected}
      />

      <input
        ref={odfPhotoInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={handleUploadOdfPhotos}
      />

      {isProfilePhotoModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10070] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
            onClick={() => {
              if (!isSavingProfilePhoto) setIsProfilePhotoModalOpen(false);
            }}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-profile-photo-modal-title"
              className={`w-full max-w-lg max-h-[90vh] flex flex-col rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Camera size={17} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3
                    id="odf-profile-photo-modal-title"
                    className="text-sm font-black uppercase tracking-wider truncate"
                  >
                    Photo de profil
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={isSavingProfilePhoto}
                  onClick={() => setIsProfilePhotoModalOpen(false)}
                  aria-label="Fermer"
                  className="w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                >
                  <X size={15} />
                </button>
              </div>

              <div className="p-5 space-y-4 overflow-y-auto">
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-[1.75rem] border border-slate-200 bg-slate-100 overflow-hidden flex items-center justify-center shrink-0 shadow-xs">
                    {patient.photo_url ? (
                      <img
                        src={patient.photo_url}
                        alt={patient.full_name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <User size={34} className="text-slate-400" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className={`text-sm font-black ${odfTheme.accentText} truncate`}>
                      {patient.full_name}
                    </p>
                    <p className="text-xs font-semibold text-slate-700 leading-relaxed">
                      {patient.photo_url
                        ? "Importez une photo depuis votre appareil ou sélectionnez une photo d'orthodontie ci-dessous."
                        : "Importez une photo depuis votre appareil ou choisissez parmi les photos d'orthodontie du dossier."}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[11px] font-black uppercase tracking-wider ${odfTheme.accentText} flex items-center gap-1.5`}>
                      <Images size={13} className={odfTheme.accentHighlight} />
                      <span>Photos d&apos;orthodontie disponibles</span>
                    </span>
                    <span className="text-[10px] font-bold text-slate-500 tabular-nums">
                      {odfChronologicalPhotos.length}
                    </span>
                  </div>

                  {odfChronologicalPhotos.length > 0 ? (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-2">
                      {odfChronologicalPhotos.map((photo) => {
                        const isSelected = patient.photo_url === photo.url;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            disabled={isSavingProfilePhoto || !onUpdateProfilePhoto}
                            onClick={() => void handleSelectOdfPhotoAsProfile(photo.url)}
                            title={`Définir comme photo de profil : ${photo.label}`}
                            className={`group relative aspect-square rounded-lg overflow-hidden border-2 transition-all cursor-pointer disabled:opacity-50 ${
                              isSelected
                                ? `${odfTheme.cardBorder} ${odfTheme.ringActive}`
                                : `border-slate-200 ${odfTheme.hoverCardBorder}`
                            }`}
                          >
                            <img
                              src={photo.url}
                              alt={photo.label}
                              referrerPolicy="no-referrer"
                              style={{
                                transform: photo.rotation
                                  ? `rotate(${photo.rotation}deg)`
                                  : undefined,
                              }}
                              className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                            />
                            {isSelected && (
                              <span className={`absolute top-1.5 right-1.5 w-5 h-5 rounded-full ${odfTheme.solidBg} text-white flex items-center justify-center shadow-sm`}>
                                <Check size={11} strokeWidth={3} />
                              </span>
                            )}
                            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-1.5 py-1 text-left">
                              <div className="text-[9px] font-bold text-white truncate">
                                {photo.label}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-3 py-3 text-center text-xs italic text-slate-400">
                      Aucune photo d&apos;orthodontie disponible dans le dossier.
                    </div>
                  )}
                </div>

                {profilePhotoError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
                    {profilePhotoError}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2 flex-wrap">
                  {patient.photo_url && (
                    <button
                      type="button"
                      disabled={isSavingProfilePhoto}
                      onClick={() => setConfirmRemoveProfilePhoto(true)}
                      className="h-9 px-3 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 mr-auto"
                    >
                      <Trash2 size={13} />
                      <span>Supprimer</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isSavingProfilePhoto}
                    onClick={() => setIsProfilePhotoModalOpen(false)}
                    className="h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    Annuler
                  </button>

                  <button
                    type="button"
                    disabled={isSavingProfilePhoto}
                    onClick={() => profileFileInputRef.current?.click()}
                    className={`h-9 px-4 rounded-xl ${odfTheme.solidBtnClass} text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-50`}
                  >
                    <Upload size={13} />
                    <span>
                      {isSavingProfilePhoto
                        ? "Enregistrement..."
                        : "Depuis l'appareil"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      {lightboxItem &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10080] bg-slate-950/90 backdrop-blur-xs flex flex-col"
            onClick={() => setLightboxPhotoId(null)}
          >
            <div
              className={`px-4 sm:px-6 py-3 ${odfTheme.headerBg} border-b border-white/15 text-white flex items-center justify-between gap-3`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-w-0">
                <div className="text-xs sm:text-sm font-black truncate">
                  {lightboxItem.label}
                </div>
                <div className={`text-[11px] font-mono ${odfTheme.accentIcon} tabular-nums`}>
                  {lightboxItem.date ? formatDateFr(lightboxItem.date) : "—"}
                  {odfChronologicalPhotos.length > 1 &&
                    ` · ${lightboxIndex + 1} / ${odfChronologicalPhotos.length}`}
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.max(0.5, z - 0.25))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  title="Zoom arrière"
                  aria-label="Zoom arrière"
                >
                  <ZoomOut size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxZoom((z) => Math.min(3, z + 0.25))}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  title="Zoom avant"
                  aria-label="Zoom avant"
                >
                  <ZoomIn size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxRotation((r) => (r - 90 + 360) % 360)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  title="Pivoter à gauche"
                  aria-label="Pivoter à gauche"
                >
                  <RotateCcw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxRotation((r) => (r + 90) % 360)}
                  className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                  title="Pivoter à droite"
                  aria-label="Pivoter à droite"
                >
                  <RotateCw size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxNegative((n) => !n)}
                  className={`w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer ${
                    lightboxNegative
                      ? odfTheme.solidBtnClass
                      : "bg-white/10 hover:bg-white/20 text-white"
                  }`}
                  title="Mode négatif"
                  aria-label="Mode négatif"
                >
                  <Contrast size={15} />
                </button>
                <button
                  type="button"
                  onClick={() => setLightboxPhotoId(null)}
                  className="w-8 h-8 rounded-lg bg-rose-600 hover:bg-rose-500 text-white flex items-center justify-center cursor-pointer ml-1"
                  title="Fermer"
                  aria-label="Fermer"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            <div
              className="relative flex-1 min-h-0 flex items-center justify-center p-4 overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {odfChronologicalPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const prevIdx =
                      (lightboxIndex - 1 + odfChronologicalPhotos.length) %
                      odfChronologicalPhotos.length;
                    const prev = odfChronologicalPhotos[prevIdx];
                    setLightboxPhotoId(prev.id);
                    setLightboxRotation(prev.rotation || 0);
                    setLightboxZoom(1);
                    setLightboxNegative(false);
                  }}
                  aria-label="Photo précédente"
                  className="absolute left-3 sm:left-5 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft size={20} />
                </button>
              )}

              <img
                src={lightboxItem.url}
                alt={lightboxItem.label}
                referrerPolicy="no-referrer"
                style={{
                  transform: `scale(${lightboxZoom}) rotate(${lightboxRotation}deg)`,
                  filter: lightboxNegative ? "invert(1)" : undefined,
                }}
                className="max-w-full max-h-full object-contain transition-transform duration-150 select-none"
              />

              {odfChronologicalPhotos.length > 1 && (
                <button
                  type="button"
                  onClick={() => {
                    const nextIdx =
                      (lightboxIndex + 1) % odfChronologicalPhotos.length;
                    const next = odfChronologicalPhotos[nextIdx];
                    setLightboxPhotoId(next.id);
                    setLightboxRotation(next.rotation || 0);
                    setLightboxZoom(1);
                    setLightboxNegative(false);
                  }}
                  aria-label="Photo suivante"
                  className="absolute right-3 sm:right-5 z-10 w-10 h-10 rounded-full bg-black/60 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight size={20} />
                </button>
              )}
            </div>
          </div>,
          document.body
        )}

      {isDiagnosticModalOpen &&
        diagnosticForm &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => {
              setIsDiagnosticModalOpen(false);
              setDiagnosticForm(null);
            }}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-diagnostic-modal-title"
              className={`w-full max-w-4xl rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Pencil size={16} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3
                    id="odf-diagnostic-modal-title"
                    className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                  >
                    Modifier — Diagnostic et plan de traitement
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsDiagnosticModalOpen(false);
                    setDiagnosticForm(null);
                  }}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={handleSaveDiagnosticModal}
                className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-100"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                  {/* Colonne gauche : Bilan clinique initial (5 lignes personnalisables) */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between gap-2">
                      <div className={`text-xs font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}>
                        Bilan clinique initial
                      </div>
                      <span className="text-[10.5px] font-semibold text-slate-400">
                        Affiché uniquement si renseigné
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {diagnosticForm.bilanRows.map((row, idx) => (
                        <div
                          key={row.id || `bilan-edit-${idx}`}
                          className="rounded-xl border border-slate-200 bg-slate-50/75 p-2.5 space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                              Ligne {idx + 1}
                            </span>
                            {row.description.trim().length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  setDiagnosticForm({
                                    ...diagnosticForm,
                                    bilanRows: diagnosticForm.bilanRows.map(
                                      (item, i) =>
                                        i === idx
                                          ? { ...item, description: "" }
                                          : item
                                    ),
                                  })
                                }
                                className="text-[10.5px] font-bold text-rose-600 hover:text-rose-700 cursor-pointer"
                              >
                                Effacer
                              </button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                            <div className="sm:col-span-5">
                              <input
                                type="text"
                                aria-label={`Titre ligne ${idx + 1}`}
                                value={row.titre}
                                onChange={(e) =>
                                  setDiagnosticForm({
                                    ...diagnosticForm,
                                    bilanRows: diagnosticForm.bilanRows.map(
                                      (item, i) =>
                                        i === idx
                                          ? { ...item, titre: e.target.value }
                                          : item
                                    ),
                                  })
                                }
                                placeholder="Titre..."
                                className={`w-full h-9 px-2.5 rounded-xl bg-white border border-slate-300 text-xs font-bold ${odfTheme.accentText} placeholder:text-slate-400 outline-none ${odfTheme.focusBorder}`}
                              />
                            </div>

                            <div className="sm:col-span-7">
                              <input
                                type="text"
                                aria-label={`Description ligne ${idx + 1}`}
                                value={row.description}
                                onChange={(e) =>
                                  setDiagnosticForm({
                                    ...diagnosticForm,
                                    bilanRows: diagnosticForm.bilanRows.map(
                                      (item, i) =>
                                        i === idx
                                          ? {
                                              ...item,
                                              description: e.target.value,
                                            }
                                          : item
                                    ),
                                  })
                                }
                                placeholder="Description (laisser vide pour masquer)..."
                                className={`w-full h-9 px-2.5 rounded-xl bg-white border border-slate-300 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none ${odfTheme.focusBorder}`}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Colonne droite : Plan de traitement & notes cliniques */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col space-y-2.5 shadow-2xs">
                    <label
                      htmlFor="diag-plan-text"
                      className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentHighlight}`}
                    >
                      Plan de traitement &amp; Notes cliniques
                    </label>
                    <textarea
                      id="diag-plan-text"
                      value={diagnosticForm.planText}
                      onChange={(e) =>
                        setDiagnosticForm({
                          ...diagnosticForm,
                          planText: e.target.value,
                        })
                      }
                      placeholder="Saisir le plan de traitement et les notes cliniques..."
                      className={`flex-1 min-h-[260px] w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2.5 text-xs font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white ${odfTheme.focusBorder} resize-y leading-relaxed`}
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDiagnosticModalOpen(false);
                      setDiagnosticForm(null);
                    }}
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
          </div>,
          document.body
        )}

      {isProchainRdvModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => setIsProchainRdvModalOpen(false)}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-prochain-rdv-modal-title"
              className={`w-full max-w-xl rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto flex flex-col`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Pencil size={16} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3
                    id="odf-prochain-rdv-modal-title"
                    className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                  >
                    Modifier — Prochain RDV
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsProchainRdvModalOpen(false)}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={handleSaveProchainRdvModal}
                className="p-4 sm:p-5 space-y-4 bg-slate-50"
              >
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className="sm:col-span-4 space-y-1.5">
                    <label
                      htmlFor="odf-prochain-rdv-days"
                      className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}
                    >
                      Délai (jours)
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="odf-prochain-rdv-days"
                        type="number"
                        step={1}
                        value={prochainRdvDaysDraft}
                        onChange={(e) => {
                          const raw = e.target.value;
                          setProchainRdvDaysDraft(raw);
                          if (raw.trim() === "") {
                            setProchainRdvDateDraft("");
                            return;
                          }
                          const parsed = Number(raw);
                          if (Number.isFinite(parsed)) {
                            setProchainRdvDateDraft(addDaysIso(todayIso, parsed));
                          }
                        }}
                        placeholder="Ex : 12"
                        className={`w-full h-10 pl-3 pr-14 rounded-xl bg-white border border-slate-300 text-xs sm:text-[13px] font-black font-mono tabular-nums ${odfTheme.accentText} placeholder:font-sans placeholder:font-medium placeholder:text-slate-400 outline-none ${odfTheme.focusBorder}`}
                      />
                      <span className="absolute right-3 text-[11px] font-bold text-slate-400 pointer-events-none">
                        jours
                      </span>
                    </div>
                  </div>

                  <div className="sm:col-span-8 space-y-1.5">
                    <label
                      htmlFor="odf-prochain-rdv-date"
                      className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}
                    >
                      Date du prochain RDV
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        id="odf-prochain-rdv-date"
                        type="date"
                        value={prochainRdvDateDraft}
                        onChange={(e) => {
                          const nextVal = e.target.value;
                          setProchainRdvDateDraft(nextVal);
                          if (!nextVal) {
                            setProchainRdvDaysDraft("");
                          } else {
                            const diff = diffDaysIso(nextVal, todayIso);
                            setProchainRdvDaysDraft(
                              diff !== null ? String(diff) : ""
                            );
                          }
                        }}
                        className={`flex-1 min-w-0 h-10 rounded-xl bg-white border border-slate-300 px-3 text-xs sm:text-[13px] font-bold font-mono tabular-nums text-slate-800 outline-none ${odfTheme.focusBorder}`}
                      />
                      {prochainRdvDateDraft && (
                        <button
                          type="button"
                          onClick={() => {
                            setProchainRdvDateDraft("");
                            setProchainRdvDaysDraft("");
                          }}
                          className="h-10 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-300 text-slate-600 text-xs font-bold transition-colors cursor-pointer shrink-0"
                        >
                          Effacer
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className={`rounded-2xl bg-white border ${odfTheme.subBorder} p-3.5 shadow-2xs space-y-2`}>
                  <label
                    htmlFor="odf-prochain-rdv-obs"
                    className={`flex items-center gap-2 text-xs sm:text-[13px] font-black uppercase tracking-wider ${odfTheme.accentText}`}
                  >
                    <span className={`inline-block w-2 h-2 rounded-full ${odfTheme.solidBg} shrink-0`} />
                    <span>Note pour le prochain RDV</span>
                  </label>
                  <textarea
                    id="odf-prochain-rdv-obs"
                    rows={4}
                    value={prochainRdvObsDraft}
                    onChange={(e) => setProchainRdvObsDraft(e.target.value)}
                    placeholder="Saisir une note claire pour le prochain rendez-vous..."
                    className={`w-full rounded-xl bg-slate-50 border border-slate-300 px-3 py-2.5 text-xs sm:text-[13px] font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white ${odfTheme.focusBorder} resize-y leading-relaxed`}
                  />
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsProchainRdvModalOpen(false)}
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
          </div>,
          document.body
        )}

      {isAvancementModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => setIsAvancementModalOpen(false)}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-avancement-modal-title"
              className={`w-full max-w-lg rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto flex flex-col`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Pencil size={16} className={`${odfTheme.accentIcon} shrink-0`} />
                  <h3
                    id="odf-avancement-modal-title"
                    className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                  >
                    Modifier — Avancement du traitement
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAvancementModalOpen(false)}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={handleSaveAvancementModal}
                className="p-4 sm:p-5 space-y-4 bg-slate-50"
              >
                <div className="space-y-1.5">
                  <span className={`block text-xs font-bold ${odfTheme.accentText}`}>
                    Mode de calcul de l&apos;avancement
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 border border-slate-300/70">
                    {(["Mois", "Séances"] as const).map((unit) => {
                      const active = avancementUniteDraft === unit;
                      return (
                        <button
                          key={unit}
                          type="button"
                          onClick={() => {
                            setAvancementUniteDraft(unit);
                            setAvancementFormError(null);
                          }}
                          className={`h-9 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                            active
                              ? `${odfTheme.solidBg} text-white shadow-xs`
                              : "text-slate-600 hover:text-slate-900"
                          }`}
                        >
                          {unit === "Mois" ? "Mois" : "Séances"}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="odf-avancement-valeur"
                    className={`block text-xs font-bold ${odfTheme.accentText}`}
                  >
                    {avancementUniteDraft === "Séances"
                      ? "Nombre de séances prévu"
                      : "Nombre de mois prévu"}
                  </label>
                  <div className="relative flex items-center">
                    <input
                      id="odf-avancement-valeur"
                      type="number"
                      min={1}
                      step={1}
                      autoFocus
                      value={
                        avancementUniteDraft === "Séances"
                          ? avancementSeancesDraft
                          : avancementMoisDraft
                      }
                      onChange={(e) => {
                        const val = e.target.value;
                        if (avancementUniteDraft === "Séances") {
                          setAvancementSeancesDraft(val);
                        } else {
                          setAvancementMoisDraft(val);
                        }
                        setAvancementFormError(null);
                      }}
                      placeholder={
                        avancementUniteDraft === "Séances"
                          ? "Ex : 18"
                          : "Ex : 24"
                      }
                      className={`w-full h-11 pl-3.5 pr-24 rounded-xl bg-white border border-slate-300 text-sm font-black font-mono tabular-nums ${odfTheme.accentText} placeholder:font-sans placeholder:text-xs placeholder:font-medium placeholder:text-slate-400 outline-none ${odfTheme.focusBorder}`}
                    />
                    <span className="absolute right-3.5 text-xs font-black uppercase tracking-wider text-slate-400 pointer-events-none">
                      {avancementUniteDraft}
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-white border border-slate-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-500">
                    Séances réalisées actuellement :
                  </span>
                  <span className={`font-black ${odfTheme.accentText} tabular-nums`}>
                    {clinicalTimelineStats.totalSessions}{" "}
                    {clinicalTimelineStats.totalSessions > 1
                      ? "séances"
                      : "séance"}
                  </span>
                </div>

                {avancementFormError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                    {avancementFormError}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsAvancementModalOpen(false)}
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
          </div>,
          document.body
        )}

      {isCollageBracketModalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => setIsCollageBracketModalOpen(false)}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-collage-bracket-modal-title"
              className={`w-full max-w-4xl rounded-2xl bg-white border ${odfTheme.cardBorder} shadow-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Plus size={16} className="text-amber-300 shrink-0" />
                  <h3
                    id="odf-collage-bracket-modal-title"
                    className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                  >
                    {editingCollageId ? "Modifier — Collage bracket" : "Collage bracket"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCollageBracketModalOpen(false)}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={handleSaveCollageBracketModal}
                className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50"
              >
                {/* Sélection des dents */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className={`text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                      Sélectionner les dents ({collageTeethDraft.length})
                    </div>

                    {collageTeethDraft.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setCollageTeethDraft([])}
                        className="h-7 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        Tout effacer
                      </button>
                    )}
                  </div>

                  {(() => {
                    const teethSet = COLLAGE_ADULT_TEETH;
                    const colsClass = "grid-cols-8";

                    const renderSelectableTooth = (toothNum: string) => {
                      const isSelected = collageTeethDraft.includes(toothNum);
                      const quadrant = Math.floor(Number(toothNum) / 10);
                      const isUpper = quadrant === 1 || quadrant === 2;

                      return (
                        <button
                          key={toothNum}
                          type="button"
                          onClick={() => toggleCollageTooth(toothNum)}
                          className={`group flex flex-col items-center justify-center p-1 sm:p-1.5 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? `${odfTheme.solidBg} border-transparent text-white shadow-sm ${odfTheme.ringActive}`
                              : `bg-slate-50/80 border-slate-200 text-slate-700 ${odfTheme.hoverSoftBg} ${odfTheme.hoverCardBorder}`
                          }`}
                        >
                          {isUpper ? (
                            <>
                              <span
                                className={`text-[10px] font-mono font-black tabular-nums leading-none mb-0.5 ${
                                  isSelected ? "text-amber-300" : "text-slate-600"
                                }`}
                              >
                                {toothNum}
                              </span>
                              <AnatomicalToothSvg
                                toothNum={toothNum}
                                isSelected={isSelected}
                                className="w-6 h-8 sm:w-7 sm:h-9"
                              />
                            </>
                          ) : (
                            <>
                              <AnatomicalToothSvg
                                toothNum={toothNum}
                                isSelected={isSelected}
                                className="w-6 h-8 sm:w-7 sm:h-9"
                              />
                              <span
                                className={`text-[10px] font-mono font-black tabular-nums leading-none mt-0.5 ${
                                  isSelected ? "text-amber-300" : "text-slate-600"
                                }`}
                              >
                                {toothNum}
                              </span>
                            </>
                          )}
                        </button>
                      );
                    };

                    return (
                      <div className="space-y-3 overflow-x-auto pb-1">
                        {/* Arcade Supérieure */}
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 min-w-[540px]">
                          <div className={`grid ${colsClass} gap-1`}>
                            {teethSet.upperRight.map(renderSelectableTooth)}
                          </div>
                          <div className="hidden sm:block w-[2px] h-12 bg-slate-200 rounded-full" />
                          <div className={`grid ${colsClass} gap-1`}>
                            {teethSet.upperLeft.map(renderSelectableTooth)}
                          </div>
                        </div>

                        <div className="h-[1px] bg-slate-200 min-w-[540px]" />

                        {/* Arcade Inférieure */}
                        <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2 min-w-[540px]">
                          <div className={`grid ${colsClass} gap-1`}>
                            {teethSet.lowerRight.map(renderSelectableTooth)}
                          </div>
                          <div className="hidden sm:block w-[2px] h-12 bg-slate-200 rounded-full" />
                          <div className={`grid ${colsClass} gap-1`}>
                            {teethSet.lowerLeft.map(renderSelectableTooth)}
                          </div>
                        </div>
                      </div>
                    );
                  })()}

                  {collageTeethDraft.length > 0 && (
                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-1.5 text-xs">
                      <span className="font-bold text-slate-600">
                        Dents sélectionnées :
                      </span>
                      {collageTeethDraft.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => toggleCollageTooth(t)}
                          title="Retirer cette dent"
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg ${odfTheme.softBg} hover:bg-rose-100 ${odfTheme.accentText} hover:text-rose-800 border ${odfTheme.cardBorder} font-mono font-black text-[11px] transition-colors cursor-pointer`}
                        >
                          <span>{t}</span>
                          <X size={10} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Date & Tarification */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                  <div className="md:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 shadow-2xs">
                    <label
                      htmlFor="collage-date"
                      className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}
                    >
                      Date
                    </label>
                    <input
                      id="collage-date"
                      type="date"
                      value={collageDateDraft}
                      onChange={(e) => setCollageDateDraft(e.target.value)}
                      className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-bold font-mono tabular-nums text-slate-800 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                    />
                  </div>

                  <div className="md:col-span-8 bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-2xs">
                    <div className={`text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                      Tarif / Paiement <span className="text-rose-700">*</span>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCollageIsGratuit(true);
                          setCollageFormError(null);
                        }}
                        className={`h-10 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                          collageIsGratuit === true
                            ? `${odfTheme.solidBg} text-white border-transparent shadow-xs`
                            : `bg-slate-50 text-slate-700 border-slate-200 ${odfTheme.hoverSoftBg}`
                        }`}
                      >
                        Gratuit (0 {currency})
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setCollageIsGratuit(false);
                          setCollageFormError(null);
                        }}
                        className={`h-10 px-3 rounded-xl border text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${
                          collageIsGratuit === false
                            ? "bg-emerald-600 text-white border-emerald-600 shadow-xs"
                            : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50"
                        }`}
                      >
                        Payant (Montant)
                      </button>
                    </div>

                    {collageIsGratuit === false && (
                      <div className="space-y-1">
                        <label
                          htmlFor="collage-montant"
                          className={`block text-[11px] font-bold ${odfTheme.accentText}`}
                        >
                          Montant ({currency}) <span className="text-rose-700">*</span>
                        </label>
                        <input
                          id="collage-montant"
                          type="number"
                          min={1}
                          step="any"
                          autoFocus
                          value={collageMontantDraft}
                          onChange={(e) => {
                            setCollageMontantDraft(e.target.value);
                            setCollageFormError(null);
                          }}
                          placeholder="Ex : 2000"
                          className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-bold font-mono tabular-nums text-slate-800 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Note optionnelle */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 shadow-2xs">
                  <label
                    htmlFor="collage-note"
                    className={`block text-xs font-bold ${odfTheme.accentText}`}
                  >
                    Note (optionnelle)
                  </label>
                  <input
                    id="collage-note"
                    type="text"
                    value={collageNoteDraft}
                    onChange={(e) => setCollageNoteDraft(e.target.value)}
                    placeholder="Ex : Bracket décollé, remplacement..."
                    className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                  />
                </div>

                {collageFormError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                    {collageFormError}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsCollageBracketModalOpen(false)}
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
          </div>,
          document.body
        )}

      {typeof document !== "undefined" &&
        isVersementModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[10075] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 overflow-y-auto"
            onClick={() => setIsVersementModalOpen(false)}
          >
            <div
              dir="ltr"
              role="dialog"
              aria-modal="true"
              aria-labelledby="odf-versement-modal-title"
              className="w-full max-w-md rounded-2xl bg-white border border-emerald-300/80 shadow-2xl overflow-hidden my-auto flex flex-col"
              onClick={(e) => e.stopPropagation()}
            >
              <div className={`px-5 py-3.5 ${odfTheme.cardHeaderBg} text-white flex items-center justify-between gap-3 shrink-0`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <Banknote size={17} className="text-emerald-400 shrink-0" />
                  <h3
                    id="odf-versement-modal-title"
                    className="text-sm sm:text-base font-black uppercase tracking-wider truncate"
                  >
                    {editingVersementId ? "Modifier — Versement" : "Nouveau versement"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsVersementModalOpen(false)}
                  aria-label="Fermer"
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X size={16} />
                </button>
              </div>

              <form
                onSubmit={handleSaveVersementModal}
                className="p-4 sm:p-5 space-y-4 bg-slate-50"
              >
                {financialStats.totalConvenu > 0 && (
                  <div className="bg-emerald-50/90 border border-emerald-200 rounded-2xl p-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700">
                        Reste à payer
                      </div>
                      <div className="text-sm font-black font-mono text-emerald-950 tabular-nums">
                        {financialStats.resteAPayer.toLocaleString("fr-FR")} {currency}
                      </div>
                    </div>
                    {financialStats.resteAPayer > 0 && !editingVersementId && (
                      <button
                        type="button"
                        onClick={() => {
                          setVersementMontantDraft(String(financialStats.resteAPayer));
                          setVersementFormError(null);
                        }}
                        className="h-7 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-black uppercase tracking-wider transition-colors cursor-pointer shrink-0"
                      >
                        Solder le reste
                      </button>
                    )}
                  </div>
                )}

                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 shadow-2xs">
                  <label
                    htmlFor="odf-versement-date"
                    className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}
                  >
                    Date
                  </label>
                  <input
                    id="odf-versement-date"
                    type="date"
                    value={versementDateDraft}
                    onChange={(e) => setVersementDateDraft(e.target.value)}
                    className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-bold font-mono tabular-nums text-slate-800 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                  />
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 shadow-2xs">
                  <label
                    htmlFor="odf-versement-montant"
                    className={`block text-xs font-black uppercase tracking-wider ${odfTheme.accentText}`}
                  >
                    Montant ({currency}) <span className="text-rose-700">*</span>
                  </label>
                  <input
                    id="odf-versement-montant"
                    type="number"
                    min={1}
                    step="any"
                    autoFocus
                    value={versementMontantDraft}
                    onChange={(e) => {
                      setVersementMontantDraft(e.target.value);
                      setVersementFormError(null);
                    }}
                    placeholder="Ex : 10000"
                    className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-bold font-mono tabular-nums text-slate-800 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                  />
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1.5 shadow-2xs">
                  <label
                    htmlFor="odf-versement-note"
                    className={`block text-xs font-bold ${odfTheme.accentText}`}
                  >
                    Note (optionnelle)
                  </label>
                  <input
                    id="odf-versement-note"
                    type="text"
                    value={versementNoteDraft}
                    onChange={(e) => setVersementNoteDraft(e.target.value)}
                    placeholder="Ex : Versement mensuel, espèces..."
                    className={`w-full h-10 rounded-xl bg-slate-50 border border-slate-300 px-3 text-xs sm:text-[13px] font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white ${odfTheme.focusBorder}`}
                  />
                </div>

                {versementFormError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700">
                    {versementFormError}
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsVersementModalOpen(false)}
                    className="h-9 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="h-9 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                  >
                    <Check size={14} strokeWidth={2.8} />
                    <span>Enregistrer</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {typeof document !== "undefined" &&
        createPortal(
          <div
            dir="ltr"
            className={`fixed inset-0 z-[10080] ${
              collageDeleteTarget || versementDeleteTarget || confirmRemoveProfilePhoto
                ? ""
                : "pointer-events-none"
            }`}
          >
            <ConfirmDialog
              isOpen={Boolean(collageDeleteTarget)}
              title="Supprimer le collage bracket"
              message={
                collageDeleteTarget
                  ? `Voulez-vous vraiment supprimer ce collage bracket du ${formatDateFr(
                      collageDeleteTarget.date
                    )}${
                      collageDeleteTarget.dents?.length
                        ? ` (${collageDeleteTarget.dents.join(", ")})`
                        : ""
                    } ? Cette action est définitive.`
                  : ""
              }
              type="danger"
              lang="fr"
              onConfirm={() => {
                if (collageDeleteTarget) {
                  handleDeleteCollageBracket(collageDeleteTarget.id);
                }
                setCollageDeleteTarget(null);
              }}
              onCancel={() => setCollageDeleteTarget(null)}
            />

            <ConfirmDialog
              isOpen={Boolean(versementDeleteTarget)}
              title="Supprimer le versement"
              message={
                versementDeleteTarget
                  ? `Voulez-vous vraiment supprimer ce versement de ${Number(
                      versementDeleteTarget.montant
                    ).toLocaleString("fr-FR")} {currency} du ${formatDateFr(
                      versementDeleteTarget.date
                    )} ? Cette action est définitive.`
                  : ""
              }
              type="danger"
              lang="fr"
              onConfirm={() => {
                if (versementDeleteTarget) {
                  handleDeleteVersement(versementDeleteTarget.id);
                }
                setVersementDeleteTarget(null);
              }}
              onCancel={() => setVersementDeleteTarget(null)}
            />

            <ConfirmDialog
              isOpen={confirmRemoveProfilePhoto}
              title="Supprimer la photo de profil"
              message="Voulez-vous vraiment supprimer la photo de profil de ce patient ?"
              type="danger"
              lang="fr"
              onConfirm={() => {
                setConfirmRemoveProfilePhoto(false);
                void handleRemoveProfilePhoto();
              }}
              onCancel={() => setConfirmRemoveProfilePhoto(false)}
            />
          </div>,
          document.body
        )}
    </div>
  );
};

export default PatientOrthodontieBrefInfoView;
