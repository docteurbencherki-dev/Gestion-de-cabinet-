import React, { useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Check, Clock, Activity, CheckCircle2, FileText, MessageCircle, MessageSquare, Calendar, AlertCircle, X, Phone, Save, PhoneOutgoing, LayoutGrid, History, ChevronDown, ChevronLeft, ChevronRight, User, Sparkles, Users, UserMinus, Ban, UserCheck, Pencil, Wallet, Bell, Stethoscope, Rows3 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { Patient } from '../types';
import * as logic from '../logic';
import { getTranslation, Language } from '../lib/translations';
import { useTreatments } from '../context/TreatmentsContext';
import { useAppointments } from '../context/AppointmentsContext';
import { useAuth } from '../context/AuthContext';
import {
  useCurrency,
  APP_THEME_PALETTES,
  normalizeAppColorTheme,
  getConfiguredMotifOptions,
  getConfiguredMotifSpecialties,
  resolveMotifSpecialtyAndColor,
  getReadableContrastText,
  normalizeMotifText,
} from '../context/SettingsContext';
import standardMaleAvatar from '../assets/images/standard_male_avatar_1796294994217.jpg';
import standardFemaleAvatar from '../assets/images/standard_female_avatar_1796294993833.jpg';
import { resolveWaitingRoomAppointmentBadge } from '../lib/waitingRoomLayout';
import { CLINIC_CHARGES_UPDATED_EVENT, getDailyClinicCharge } from '../lib/clinicCharges';

export const getMotifRingColor = (reason?: string | null, settings?: any): string | null => {
  return resolveMotifSpecialtyAndColor(reason, settings).color;
};

const DOCTOR_COLOR_THEMES = logic.DOCTOR_COLOR_THEMES;
type DoctorColorTheme = logic.DoctorColorTheme;

interface WaitingTableColorOption {
  id: string;
  label: string;
  hex: string;
  bgClass: string;
  borderClass: string;
  outerBorderClass: string;
  ringColor: string;
}

const WAITING_TABLE_COLORS: WaitingTableColorOption[] = [
  {
    id: 'navy',
    label: 'Bleu marine',
    hex: '#1e3a5f',
    bgClass: 'bg-[#1e3a5f]',
    borderClass: 'border-[#0284c7]',
    outerBorderClass: 'border-[#9eb3c8]',
    ringColor: '#1e3a5f',
  },
  {
    id: 'ocean',
    label: 'Bleu océan',
    hex: '#0e7490',
    bgClass: 'bg-[#0e7490]',
    borderClass: 'border-cyan-400',
    outerBorderClass: 'border-[#93c5d4]',
    ringColor: '#0e7490',
  },
  {
    id: 'emerald',
    label: 'Vert émeraude',
    hex: '#0f766e',
    bgClass: 'bg-[#0f766e]',
    borderClass: 'border-emerald-400',
    outerBorderClass: 'border-[#95c9c2]',
    ringColor: '#0f766e',
  },
  {
    id: 'slate',
    label: 'Gris ardoise',
    hex: '#334155',
    bgClass: 'bg-[#334155]',
    borderClass: 'border-slate-400',
    outerBorderClass: 'border-slate-300',
    ringColor: '#334155',
  },
  {
    id: 'plum',
    label: 'Violet prune',
    hex: '#5b21b6',
    bgClass: 'bg-[#5b21b6]',
    borderClass: 'border-violet-400',
    outerBorderClass: 'border-[#c1b0e6]',
    ringColor: '#5b21b6',
  },
  {
    id: 'burgundy',
    label: 'Bordeaux',
    hex: '#881337',
    bgClass: 'bg-[#881337]',
    borderClass: 'border-rose-400',
    outerBorderClass: 'border-[#d6a6b5]',
    ringColor: '#881337',
  },
];

const WAITING_TABLE_COLOR_STORAGE_KEY = 'waiting_room_table_color';

const resolveWaitingTableColor = (colorId?: string | null): WaitingTableColorOption =>
  WAITING_TABLE_COLORS.find((c) => c.id === colorId) || WAITING_TABLE_COLORS[0];

export const PatientAvatar: React.FC<{ patient: Patient; className?: string; ringColor?: string | null }> = ({
  patient,
  className = "w-10 h-10",
  ringColor,
}) => {
  const innerSizeClass = ringColor ? "w-full h-full" : className;
  const g = String(patient.gender || '').toLowerCase();
  const isFemale = g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f' || g === 'أنثى';
  const avatarSrc = patient.photo_url || (isFemale ? standardFemaleAvatar : standardMaleAvatar);
  const inner = (
    <div className={`${innerSizeClass} rounded-full overflow-hidden border border-slate-100 shadow-inner shrink-0 flex items-center justify-center bg-white`}>
      <img
        src={avatarSrc}
        alt={patient.full_name}
        className={`w-full h-full object-cover select-none pointer-events-none ${patient.photo_url ? '' : 'scale-[1.12]'}`}
        referrerPolicy="no-referrer"
      />
    </div>
  );

  if (ringColor) {
    return (
      <div
        className={`${className} rounded-full shrink-0 flex items-center justify-center bg-white transition-all`}
        style={{
          border: `3px solid ${ringColor}`,
          padding: '1.5px',
        }}
      >
        {inner}
      </div>
    );
  }

  return inner;
};

interface WaitingRoomTableProps {
  patients: Patient[];
  lang: Language;
  t: any;
  onCall?: (id: string) => void;
  onSend?: (p: Patient) => void;
  onCheckIn?: (id: string, doctor?: string, reason?: string) => void;
  onAnesthesia?: (id: string) => void;
  onSelectPatient?: (p: Patient) => void;
  onUpdateNurseNote?: (id: string, note: string) => void;
  sendingId?: string | null;
  role: "doctor" | "nurse";
  currentTime: Date;
  isLargeDisplay?: boolean;
  onSendAll?: (type: 'whatsapp' | 'sms', patientId?: string) => void;
  todayAppointmentsCount?: number;
  tomorrowAppointmentsCount?: number;
  activeFilter?: 'waiting' | 'appointments' | 'tomorrow' | 'all';
  onFilterChange?: (filter: 'waiting' | 'appointments' | 'tomorrow' | 'all') => void;
  onOpenDisplaySettings?: () => void;
  highlightedId?: string | null;
  glowPatientId?: string | null;
  onRowClick?: (id: string) => void;
  onRowDoubleClick?: (p: Patient) => void;
  settings?: any;
  onUpdateSettings?: (settings: any) => void;
  onUpdatePatientPhone?: (id: string, phone: string) => void;
  onUpdatePatientReason?: (id: string, reason: string, options?: { appointmentId?: string; date?: string }) => void;
  onUpdateAppointmentStatus?: (id: string, status: 'confirmed' | 'postponed' | 'cancelled' | null, date?: string, appointmentId?: string) => void;
  onStatusUpdate?: (id: string, status: 'waiting' | 'called' | 'finished' | 'abandoned' | 'appointment_today', doctor?: string) => void;
  onCancelWaiting?: (id: string, abandoned?: boolean) => void;
  allPatients?: Patient[];
  selectedDoctor?: string | null;
  onSelectDoctor?: (doctorId: string | null) => void;
  lockedDoctorName?: string | null;
  onOpenCalendar?: () => void;
  onClose?: () => void;
}

const WaitingRoomTable: React.FC<WaitingRoomTableProps> = ({ 
  patients, 
  lang, 
  t: propT, 
  onCall, 
  onSend, 
  onCheckIn,
  onAnesthesia,
  onSelectPatient,
  onUpdateNurseNote,
  sendingId, 
  role,
  currentTime,
  isLargeDisplay = false,
  onSendAll,
  todayAppointmentsCount = 0,
  tomorrowAppointmentsCount = 0,
  activeFilter = 'waiting',
  onFilterChange,
  onOpenDisplaySettings,
  highlightedId = null,
  glowPatientId = null,
  onRowClick,
  onRowDoubleClick,
  settings,
  onUpdateSettings,
  onUpdatePatientPhone,
  onUpdatePatientReason,
  onUpdateAppointmentStatus,
  onStatusUpdate,
  onCancelWaiting,
  allPatients,
  selectedDoctor = null,
  onSelectDoctor,
  lockedDoctorName = null,
  onOpenCalendar,
  onClose
}) => {
  const appColorTheme = normalizeAppColorTheme(settings?.interfaceConfig?.doctor?.appColorTheme);
  const themePalette = APP_THEME_PALETTES[appColorTheme];
  const activeTableColor = resolveWaitingTableColor('emerald');
  const thBgClass = activeTableColor.bgClass;
  const thBorderClass = activeTableColor.borderClass;

  React.useEffect(() => {
    if (!glowPatientId) return;
    const timer = window.setTimeout(() => {
      const el = document.querySelector(`[data-glow-patient-row="${String(glowPatientId)}"]`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 120);
    return () => window.clearTimeout(timer);
  }, [glowPatientId, patients.length, activeFilter]);
  const { treatments = [] } = useTreatments();
  const { appointments = [] } = useAppointments();
  const { registeredDoctors, publicDoctors, currentDoctor, currentUser } = useAuth();
  const doctorOptions = useMemo(
    () => logic.getVisibleDoctorOptions(registeredDoctors, publicDoctors),
    [registeredDoctors, publicDoctors]
  );

  const getDoctorColorTheme = useCallback(
    (docName?: string | null, fallbackIdx = 0): DoctorColorTheme => {
      if (docName && doctorOptions.length > 0) {
        const idx = doctorOptions.findIndex((doc) => logic.matchesDoctorFilter(doc.name, docName));
        if (idx >= 0) {
          return DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
        }
      }
      return DOCTOR_COLOR_THEMES[fallbackIdx % DOCTOR_COLOR_THEMES.length];
    },
    [doctorOptions]
  );

  const getDoctorGroupKey = useCallback(
    (docName?: string | null): string => {
      const norm = logic.normalizeDoctorName(docName);
      if (!norm) return '__unassigned__';
      const matched = doctorOptions.find((doc) => logic.matchesDoctorFilter(doc.name, docName));
      return matched ? logic.normalizeDoctorName(matched.name) : norm;
    },
    [doctorOptions]
  );

  const getDoctorGroupOrder = useCallback(
    (docName?: string | null): number => {
      const norm = logic.normalizeDoctorName(docName);
      if (!norm) return Number.MAX_SAFE_INTEGER;
      const idx = doctorOptions.findIndex((doc) => logic.matchesDoctorFilter(doc.name, docName));
      return idx >= 0 ? idx : doctorOptions.length;
    },
    [doctorOptions]
  );

  const shouldGroupByDoctor = !selectedDoctor && doctorOptions.length > 1;

  const trans = getTranslation(lang);
  const ui = trans.sharedUi;
  const t = { ...propT, ...trans.waitingRoomTable };
  const currency = useCurrency(lang);


  const [activeNoteId, setActiveNoteId] = React.useState<string | null>(null);
  const [showReportMenu, setShowReportMenu] = React.useState(false);
  const [showPhoneSettings, setShowPhoneSettings] = React.useState(false);
  const [doctorPhoneInput, setDoctorPhoneInput] = React.useState(settings?.doctorReportPhone || "");
  const [phoneError, setPhoneError] = React.useState(false);
  const [editingPhoneId, setEditingPhoneId] = React.useState<string | null>(null);
  const [phoneModalPatient, setPhoneModalPatient] = React.useState<{ id: string; realId: string; name: string; phone?: string } | null>(null);
  const [tempPhone, setTempPhone] = React.useState("");
  const [anesthesiaPatientId, setAnesthesiaPatientId] = React.useState<string | null>(null);
  const [editingStatusId, setEditingStatusId] = React.useState<string | null>(null);
  const [patientToCancel, setPatientToCancel] = React.useState<string | null>(null);
  const [statusDropdownPatientId, setStatusDropdownPatientId] = React.useState<string | null>(null);
  const [appointmentDropdownPatientId, setAppointmentDropdownPatientId] = React.useState<string | null>(null);
  const [checkInDoctorPatientId, setCheckInDoctorPatientId] = React.useState<string | null>(null);
  const [checkInReason, setCheckInReason] = React.useState<string>("");
  const [isDocFilterMenuPinned, setIsDocFilterMenuPinned] = React.useState(false);
  const docFilterMenuRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (!isDocFilterMenuPinned) return;
    const handleDocClick = (e: MouseEvent) => {
      if (docFilterMenuRef.current && !docFilterMenuRef.current.contains(e.target as Node)) {
        setIsDocFilterMenuPinned(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsDocFilterMenuPinned(false);
    };
    document.addEventListener('mousedown', handleDocClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleDocClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isDocFilterMenuPinned]);

  React.useEffect(() => {
    if (doctorOptions.length <= 1 && isDocFilterMenuPinned) {
      setIsDocFilterMenuPinned(false);
    }
  }, [doctorOptions.length, isDocFilterMenuPinned]);

  const [reasonModalPatient, setReasonModalPatient] = React.useState<{
    patient: Patient;
    realId: string;
    name: string;
    initialReason: string;
  } | null>(null);
  const [tempReason, setTempReason] = React.useState("");
  const [isReasonOptionsOpen, setIsReasonOptionsOpen] = React.useState(true);
  const quickReasonOptions = useMemo(() => {
    const specialties = getConfiguredMotifSpecialties(settings);
    const specMap = new Map(specialties.map((s) => [s.id, s]));
    const options = getConfiguredMotifOptions(settings);
    return options.map((opt) => {
      const spec = specMap.get(opt.specialtyId);
      return {
        id: opt.id,
        label: opt.label,
        color: spec?.color || null,
        specialtyLabel: spec?.label || '',
      };
    });
  }, [settings]);

  const getPatientProchainRdvOptions = useCallback(
    (targetPatientId?: string | number | null) => {
      const pid = String(targetPatientId || "");
      if (!pid) return [];
      const seen = new Set<string>();
      return (treatments || [])
        .filter((tr) => {
          const trPid = String(tr.patientId || (tr as any).patient_id || "");
          return trPid === pid && typeof tr.prochainRdv === "string" && tr.prochainRdv.trim().length > 0;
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
    },
    [treatments]
  );
  const [historyDateStr, setHistoryDateStr] = React.useState<string | null>(null);
  const historyDateNavRef = React.useRef<HTMLDivElement | null>(null);
  const [isHistoryDateKbActive, setIsHistoryDateKbActive] = React.useState(false);
  const [motifModalData, setMotifModalData] = React.useState<{
    patientName: string;
    motif: string;
  } | null>(null);
  const tableScrollWrapperRef = React.useRef<HTMLDivElement | null>(null);
  const touchStartRef = React.useRef<{
    x: number;
    y: number;
    time: number;
    lockedAxis: 'x' | 'y' | null;
  } | null>(null);
  const swipeMovedRef = React.useRef(false);
  const [swipeDragX, setSwipeDragX] = React.useState(0);
  const [swipeAnim, setSwipeAnim] = React.useState<{ dir: -1 | 1; seq: number } | null>(null);

  const MOBILE_TAB_ORDER: Array<'waiting' | 'appointments' | 'tomorrow' | 'all'> = [
    'waiting',
    'appointments',
    'tomorrow',
    'all',
  ];

  const switchMobileTab = useCallback((delta: -1 | 1) => {
    const currentIdx = Math.max(0, MOBILE_TAB_ORDER.indexOf(activeFilter));
    const nextIdx = (currentIdx + delta + MOBILE_TAB_ORDER.length) % MOBILE_TAB_ORDER.length;
    const nextKey = MOBILE_TAB_ORDER[nextIdx];
    if (nextKey === 'all') {
      setHistoryDateStr(null);
    }
    setSwipeAnim(prev => ({ dir: delta, seq: (prev?.seq || 0) + 1 }));
    onFilterChange?.(nextKey);
  }, [activeFilter, onFilterChange]);

  React.useEffect(() => {
    if (!swipeAnim) return;
    const timer = setTimeout(() => setSwipeAnim(null), 230);
    return () => clearTimeout(timer);
  }, [swipeAnim]);

  const handleMobileTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    if (e.touches.length !== 1) {
      touchStartRef.current = null;
      return;
    }
    if (
      reasonModalPatient ||
      statusDropdownPatientId ||
      appointmentDropdownPatientId ||
      phoneModalPatient ||
      motifModalData ||
      showPhoneSettings ||
      anesthesiaPatientId ||
      patientToCancel
    ) {
      touchStartRef.current = null;
      return;
    }
    const target = e.target as HTMLElement | null;
    if (target && target.closest('input, textarea, select')) {
      touchStartRef.current = null;
      return;
    }
    swipeMovedRef.current = false;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
      time: Date.now(),
      lockedAxis: null,
    };
  };

  const handleMobileTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - touchStartRef.current.x;
    const dy = e.touches[0].clientY - touchStartRef.current.y;

    if (!touchStartRef.current.lockedAxis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dy) >= Math.abs(dx)) {
        touchStartRef.current.lockedAxis = 'y';
        return;
      }
      // If inside horizontally scrollable table ('all' tab) and not at scroll edge, allow native scroll
      const scroller = tableScrollWrapperRef.current;
      if (scroller && scroller.scrollWidth > scroller.clientWidth + 2) {
        const canScrollRight = scroller.scrollLeft + scroller.clientWidth < scroller.scrollWidth - 2;
        const canScrollLeft = scroller.scrollLeft > 2;
        if ((dx < 0 && canScrollRight) || (dx > 0 && canScrollLeft)) {
          touchStartRef.current.lockedAxis = 'y';
          return;
        }
      }
      touchStartRef.current.lockedAxis = 'x';
    }

    if (touchStartRef.current.lockedAxis === 'x') {
      swipeMovedRef.current = true;
      const clamped = Math.max(-64, Math.min(64, dx * 0.35));
      setSwipeDragX(clamped);
    }
  };

  const handleMobileTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    setSwipeDragX(0);
    if (!start) return;

    const endTouch = e.changedTouches[0];
    if (!endTouch) return;
    const dx = endTouch.clientX - start.x;
    const dy = endTouch.clientY - start.y;
    const elapsed = Math.max(1, Date.now() - start.time);
    const velocity = Math.abs(dx) / elapsed;

    const isHorizontalSwipe =
      start.lockedAxis === 'x' &&
      Math.abs(dx) > Math.abs(dy) * 1.15 &&
      (Math.abs(dx) >= 48 || (Math.abs(dx) >= 28 && velocity > 0.35));

    if (isHorizontalSwipe) {
      if (dx < 0) {
        switchMobileTab(1);
      } else {
        switchMobileTab(-1);
      }
    }

    setTimeout(() => {
      swipeMovedRef.current = false;
    }, 60);
  };

  const handleMobileTouchCancel = () => {
    touchStartRef.current = null;
    setSwipeDragX(0);
    swipeMovedRef.current = false;
  };

  const openReasonEditModal = (p: Patient, realId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (activeFilter === 'all') return;
    const currentReason = p.reason || "";
    setTempReason(currentReason);
    setIsReasonOptionsOpen(true);
    setReasonModalPatient({
      patient: p,
      realId,
      name: p.full_name,
      initialReason: currentReason,
    });
  };

  const closeReasonEditModal = () => {
    setReasonModalPatient(null);
    setTempReason("");
  };

  const saveReasonFromModal = async () => {
    if (!reasonModalPatient) return;
    const { patient: p, realId, initialReason } = reasonModalPatient;
    const cleanReason = tempReason.trim();
    const currentReason = initialReason.trim();
    closeReasonEditModal();
    if (cleanReason === currentReason) return;

    const appointmentId = String(p.id) !== String(realId) ? String(p.id) : undefined;
    const targetDate = p.appointment_date || (activeFilter === 'tomorrow' ? tomorrowStr : (activeFilter === 'appointments' ? todayStr : undefined));

    if (onUpdatePatientReason) {
      onUpdatePatientReason(String(realId), cleanReason, { appointmentId, date: targetDate });
    } else {
      try {
        await fetch(`/api/patients/${realId}/reason`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            reason: cleanReason,
            date: targetDate,
            appointment_id: appointmentId
          })
        });
      } catch (err) {
        console.error("Failed to update reason", err);
      }
    }
  };

  const isPhoneVisible = Boolean(settings?.interfaceConfig?.waitingRoom?.showPhone);
  const isCallVisible = Boolean(settings?.interfaceConfig?.waitingRoom?.showCall);
  const isCompactTableView = settings?.interfaceConfig?.waitingRoom?.viewMode === 'compact';

  const handleToggleCompactTableView = () => {
    const nextMode: 'table' | 'compact' = isCompactTableView ? 'table' : 'compact';
    const currentWaitingRoom = settings?.interfaceConfig?.waitingRoom || {};
    const updatedSettings = {
      ...settings,
      interfaceConfig: {
        ...(settings?.interfaceConfig || {}),
        waitingRoom: {
          ...currentWaitingRoom,
          viewMode: nextMode,
        },
      },
    };
    if (onUpdateSettings) {
      onUpdateSettings(updatedSettings);
    }
  };

  const handleTogglePhone = () => {
    const nextVal = !isPhoneVisible;
    const currentWaitingRoom = settings?.interfaceConfig?.waitingRoom || {};
    const updatedSettings = {
      ...settings,
      interfaceConfig: {
        ...(settings?.interfaceConfig || {}),
        waitingRoom: {
          ...currentWaitingRoom,
          showPhone: nextVal
        }
      }
    };
    if (onUpdateSettings) {
      onUpdateSettings(updatedSettings);
    }
  };

  const handleToggleCall = () => {
    const nextVal = !isCallVisible;
    const currentWaitingRoom = settings?.interfaceConfig?.waitingRoom || {};
    const updatedSettings = {
      ...settings,
      interfaceConfig: {
        ...(settings?.interfaceConfig || {}),
        waitingRoom: {
          ...currentWaitingRoom,
          showCall: nextVal
        }
      }
    };
    if (onUpdateSettings) {
      onUpdateSettings(updatedSettings);
    }
  };

  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => {
      setTick(t => t + 1);
    }, 15000);
    return () => clearInterval(timer);
  }, []);

  const handleUpdateSoins = async (
    patientId: string, 
    newState: 'in_treatment' | 'waiting' | 'anesthesia' | 'finished' | 'abandoned',
    e?: React.MouseEvent,
    patientObj?: any
  ) => {
    e?.stopPropagation();
    setStatusDropdownPatientId(null);
    const currentModalPatient = patientObj || patients.find(pt => String(pt.id) === String(patientId)) || (allPatients || []).find(pt => String(pt.id) === String(patientId));

    try {
      if (newState === 'abandoned') {
        if (onCancelWaiting) {
          onCancelWaiting(patientId, true);
        } else {
          const nowIso = new Date().toISOString();
          await fetch(`/api/patients/${patientId}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Sender-Role': role
            },
            body: JSON.stringify({
              status: 'abandoned',
              abandoned_date: todayStr,
              abandoned_at: nowIso,
              arrival_time: null,
              check_in_time: null,
              is_anesthetized: false,
              is_recalled: 0,
              anesthesia_time: null,
              nurse_note: null
            })
          });
          onStatusUpdate?.(patientId, 'abandoned');
        }
        return;
      }

      if (newState === 'anesthesia') {
        if (onAnesthesia) {
          onAnesthesia(patientId);
        } else {
          const nowIso = new Date().toISOString();
          await fetch(`/api/patients/${patientId}/anesthesia`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Sender-Role': role
            },
            body: JSON.stringify({ is_anesthetized: true, anesthesia_time: nowIso })
          });
          onStatusUpdate?.(patientId, 'waiting');
        }
      } else {
        const isFromCalledToWaiting = (currentModalPatient?.status === 'called' || currentModalPatient?.status === 'in_treatment') && newState === 'waiting';
        const finalIsRecalled = isFromCalledToWaiting ? 1 : (newState === 'finished' ? 0 : (currentModalPatient?.is_recalled ? 1 : 0));

        const statusVal = newState === 'in_treatment' ? 'called' : newState === 'finished' ? 'finished' : 'waiting';
        
        if (newState === 'in_treatment') {
          if (onCall) {
            onCall(patientId);
          } else {
            await fetch(`/api/patients/${patientId}/call`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'X-Sender-Role': role
              },
              body: JSON.stringify({
                full_name: currentModalPatient?.name,
                called_at: new Date().toISOString()
              })
            });
          }
        } else {
          await fetch(`/api/patients/${patientId}/status`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              'X-Sender-Role': role
            },
            body: JSON.stringify({
              status: statusVal,
              is_anesthetized: false,
              is_recalled: finalIsRecalled
            })
          });
        }

        onStatusUpdate?.(patientId, statusVal);
      }
    } catch (err) {
      console.error("Failed to update soins status:", err);
    }
  };
  const reportButtonRef = React.useRef<HTMLDivElement>(null);
  const [_reportMenuPos, setReportMenuPos] = React.useState({ top: 0, left: 0 });

  const tabsRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    const updateTabsH = () => {
      if (tabsRef.current) {
        const h = tabsRef.current.offsetHeight;
        if (h > 0) {
          document.documentElement.style.setProperty('--tabs-bar-height', `${h}px`);
        }
      }
    };
    updateTabsH();
    window.addEventListener('resize', updateTabsH);
    return () => window.removeEventListener('resize', updateTabsH);
  }, [activeFilter, lang]);

  const [statusMenuPos, setStatusMenuPos] = React.useState({ top: 0, left: 0 });
  const statusButtonRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  // Calculate persistent daily numbers based on arrival time today
  const _dailyNumbers = React.useMemo(() => {
    const today = new Date().toDateString();
    const todayPatients = (allPatients || patients)
      .filter(p => {
        if (!p.check_in_time) return false;
        try {
          const d = new Date(p.check_in_time);
          if (isNaN(d.getTime())) return false;
          return d.toDateString() === today;
        } catch (e) {
          return false;
        }
      })
      .sort((a, b) => (a.check_in_time || '').localeCompare(b.check_in_time || ''));
    
    const map: Record<string, number> = {};
    todayPatients.forEach((p, idx) => {
      map[p.id] = idx + 1;
    });
    return map;
  }, [allPatients, patients]);

  React.useEffect(() => {
    const updatePositions = () => {
      if (showReportMenu && reportButtonRef.current) {
        const rect = reportButtonRef.current.getBoundingClientRect();
        const menuWidth = 180;
        let left = rect.right - menuWidth;
        let top = (rect.bottom || 0) + 8;
        if (left < 10) left = 10;
        if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;
        if (isNaN(top) || isNaN(left)) return;
        setReportMenuPos({ top, left });
      }
      if (editingStatusId && statusButtonRefs.current[editingStatusId]) {
        const rect = statusButtonRefs.current[editingStatusId]!.getBoundingClientRect();
        const menuWidth = 128; // w-32
        let left = (rect.left || 0) + (rect.width || 0) / 2 - menuWidth / 2;
        let top = (rect.bottom || 0) + 8;
        if (left < 10) left = 10;
        if (left + menuWidth > window.innerWidth - 10) left = window.innerWidth - menuWidth - 10;
        if (isNaN(top) || isNaN(left)) return;
        setStatusMenuPos({ top, left });
      }
    };

    window.addEventListener('scroll', updatePositions, true);
    window.addEventListener('resize', updatePositions);
    updatePositions();

    return () => {
      window.removeEventListener('scroll', updatePositions, true);
      window.removeEventListener('resize', updatePositions);
    };
  }, [showReportMenu, editingStatusId, lang]);

  const todayStr = useMemo(() => {
    return logic.toLocalISO(currentTime || new Date());
  }, [currentTime]);

  const activeHistoryDateStr = useMemo(() => {
    return historyDateStr || todayStr;
  }, [historyDateStr, todayStr]);

  const isViewingHistoryToday = activeHistoryDateStr === todayStr;

  const shiftHistoryDate = useCallback((deltaDays: number) => {
    const baseStr = historyDateStr || todayStr;
    const parts = baseStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return;
    const [y, m, d] = parts;
    const dt = new Date(y, m - 1, d);
    dt.setDate(dt.getDate() + deltaDays);
    const nextStr = logic.toLocalISO(dt);
    if (!nextStr || nextStr > todayStr) return;
    setHistoryDateStr(nextStr === todayStr ? null : nextStr);
  }, [historyDateStr, todayStr]);

  React.useEffect(() => {
    if (activeFilter !== 'all' && isHistoryDateKbActive) {
      setIsHistoryDateKbActive(false);
    }
  }, [activeFilter, isHistoryDateKbActive]);

  React.useEffect(() => {
    if (!isHistoryDateKbActive || activeFilter !== 'all') return;

    const handleDocMouseDown = (e: MouseEvent) => {
      if (historyDateNavRef.current && !historyDateNavRef.current.contains(e.target as Node)) {
        setIsHistoryDateKbActive(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        shiftHistoryDate(-1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        shiftHistoryDate(1);
      } else if (e.key === 'Escape') {
        setIsHistoryDateKbActive(false);
        historyDateNavRef.current?.blur();
      }
    };

    document.addEventListener('mousedown', handleDocMouseDown, true);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleDocMouseDown, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [isHistoryDateKbActive, activeFilter, shiftHistoryDate]);

  const formatHistoryDateLabel = useCallback((dateStr: string): string => {
    if (!dateStr || dateStr === todayStr) return ui.today;
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
    const [y, m, d] = parts;
    const dt = new Date(y, m - 1, d);
    if (isNaN(dt.getTime())) return dateStr;
    const dayName = ui.weekdaysShort[dt.getDay()] || '';
    const currentYear = Number(todayStr.split('-')[0]);
    if (y !== currentYear) {
      return `${dayName} ${d} ${ui.monthsShort[m - 1] || ''} ${y}`;
    }
    return `${dayName} ${d} ${ui.months[m - 1] || ''}`;
  }, [todayStr, ui.today, ui.weekdaysShort, ui.months, ui.monthsShort]);

  const tomorrowStr = useMemo(() => {
    const d = new Date(currentTime || new Date());
    d.setDate(d.getDate() + 1);
    return logic.toLocalISO(d);
  }, [currentTime]);

  const isDateMatchingToday = useCallback((dateVal?: any): boolean => {
    return logic.matchesDate(dateVal, todayStr);
  }, [todayStr]);

  const isPatientOnDate = useCallback((p: any, targetDateStr: string): boolean => {
    if (!p) return false;
    const isTargetToday = targetDateStr === todayStr;
    if ((p as any)._simulationSection) {
      if (!isTargetToday) return false;
      return (p as any)._simulationSection === 'history' || p.status === 'finished' || p.status === 'abandoned' || logic.isPatientAbandonedOnDate(p, targetDateStr, todayStr);
    }
    const realId = String((p as any).patient_id || p.id);

    // 1. Waiting room / arrival on targetDateStr
    const isWaitingOrCalled = p.status === 'waiting' || p.status === 'called';
    const hasCheckInOnDate = p.check_in_time && logic.matchesDate(p.check_in_time, targetDateStr);
    const hasArrivalOnDate = p.arrival_time && (
      (p.check_in_time && logic.matchesDate(p.check_in_time, targetDateStr)) ||
      (p.registration_date && logic.matchesDate(p.registration_date, targetDateStr)) ||
      (!p.registration_date && p.created_at && logic.matchesDate(p.created_at, targetDateStr))
    );
    if (isWaitingOrCalled && (hasCheckInOnDate || hasArrivalOnDate)) return true;

    // 2. Explicit registration date
    if (p.registration_date) {
      if (logic.matchesDate(p.registration_date, targetDateStr)) return true;
    } else if (p.created_at && logic.matchesDate(p.created_at, targetDateStr)) {
      return true;
    }

    // 3. Appointment on targetDateStr
    if (logic.matchesDate(p.appointment_date, targetDateStr)) return true;
    if (appointments && appointments.some(a => String(a.patientId) === realId && logic.matchesDate(a.date, targetDateStr))) return true;

    // 4. Treatment or payment on targetDateStr
    if (treatments && treatments.some(t => 
      String(t.patientId || (t as any).patient_id) === realId && 
      logic.hasTreatmentActivityOnDate(t, targetDateStr)
    )) return true;

    // 5. Finished status on targetDateStr
    if ((p.status === 'finished' || (p as any).status === 'traité' || (p as any).status === 'traite') && (hasCheckInOnDate || hasArrivalOnDate)) return true;

    // 6. Abandoned from waiting room on targetDateStr
    if (logic.isPatientAbandonedOnDate(p, targetDateStr, todayStr)) return true;

    return false;
  }, [todayStr, appointments, treatments]);

  const isTodayPatient = useCallback((p: any): boolean => {
    return isPatientOnDate(p, todayStr);
  }, [isPatientOnDate, todayStr]);

  const getPatientStatusOnDate = (p: Patient, targetDateStr: string) => {
    const realId = String((p as any).patient_id || p.id);
    const isTargetToday = targetDateStr === todayStr;

    // 1. Traité (Finished or has treatments/payments on targetDateStr)
    const isFinished = isTargetToday && (p.status === 'finished' || (p as any).status === 'traité' || (p as any).status === 'traite');
    const patientDayTreatments = treatments.filter(t => 
      String(t.patientId || (t as any).patient_id) === realId && 
      logic.hasTreatmentActivityOnDate(t, targetDateStr)
    );

    // Unified date's financial summary backed by the same DB grouping & credit logic as PatientDossier
    const dayFinancial = logic.getPatientTodayFinancialSummary(realId, treatments, targetDateStr, p?.toothStates || (p as any)?.tooth_states ? p : patients);
    const effectivePaidDay = dayFinancial.paidToday;
    const remainingDay = dayFinancial.remainingToday;

    const clinicalDayTreatments = patientDayTreatments.filter(
      t => !logic.isVersementTreatment(t) && logic.isTreatmentOnDate(t, targetDateStr)
    );
    const isFreeDay =
      effectivePaidDay === 0 &&
      remainingDay === 0 &&
      clinicalDayTreatments.length > 0 &&
      clinicalDayTreatments.some(
        t => Boolean((t as any).isFree) && Number(t.price ?? 0) === 0
      ) &&
      clinicalDayTreatments.every(t => Number(t.price ?? 0) === 0);

    if (isFinished || patientDayTreatments.length > 0 || dayFinancial.hasActivity) {
      return {
        key: 'traite',
        label: lang === 'ar' ? 'تم العلاج' : (lang === 'en' ? 'TREATED' : 'TRAITÉ'),
        price: effectivePaidDay,
        remaining: remainingDay,
        isFree: isFreeDay,
        extraInfo: effectivePaidDay > 0 ? `${effectivePaidDay.toLocaleString('fr-FR')} ${currency}` : (isFreeDay ? (lang === 'ar' ? 'مجاني' : 'Gratuit') : null),
        extraInfoClass: 'px-2.5 py-1 text-xs font-black text-emerald-800 bg-emerald-100/90 border border-emerald-300 rounded-xl shadow-2xs whitespace-nowrap',
        badgeClass: 'bg-emerald-50 text-emerald-700 border border-emerald-400 font-black',
        icon: CheckCircle2
      };
    }

    // 2. En attente (in waiting room today)
    const isWaiting = isTargetToday && (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, targetDateStr);
    if (isWaiting) {
      return {
        key: 'waiting',
        label: lang === 'ar' ? 'في الانتظار' : (lang === 'en' ? 'Waiting' : 'En attente'),
        price: 0,
        remaining: 0,
        isFree: false,
        extraInfo: null,
        extraInfoClass: '',
        badgeClass: 'bg-amber-50 text-amber-800 border border-amber-300 font-black',
        icon: Clock
      };
    }

    // 2b. Abandonné (patient abandonné depuis la salle d'attente à cette date, sans RDV repris après)
    if (logic.isPatientEffectivelyAbandonedOnDate(p, targetDateStr, appointments, todayStr)) {
      const isRegisteredOnDate = p.registration_date
        ? logic.matchesDate(p.registration_date, targetDateStr)
        : Boolean(p.created_at && logic.matchesDate(p.created_at, targetDateStr));

      if (isRegisteredOnDate) {
        return {
          key: 'inscription_abandoned',
          label: lang === 'ar' ? 'تسجيل' : (lang === 'en' ? 'Registration' : 'Inscription'),
          price: 0,
          remaining: 0,
          isFree: false,
          extraInfo: null,
          extraInfoClass: '',
          badgeClass: 'bg-purple-50 text-purple-800 border border-purple-300 font-black',
          icon: UserCheck,
          secondaryLabel: 'Abandonné',
          secondaryBadgeClass: 'bg-rose-50 text-rose-700 border border-rose-300 font-black',
          secondaryIcon: UserMinus
        };
      }

      const hasApptOnDate = isTargetToday
        ? ((p.appointment_date && (p.appointment_date >= todayStr || logic.matchesDate(p.appointment_date, todayStr))) ||
           (appointments && appointments.some(a => String(a.patientId) === realId && (a.date >= todayStr || logic.matchesDate(a.date, todayStr)))))
        : ((p.appointment_date && logic.matchesDate(p.appointment_date, targetDateStr)) ||
           (appointments && appointments.some(a => String(a.patientId) === realId && logic.matchesDate(a.date, targetDateStr))));

      if (hasApptOnDate) {
        return {
          key: 'rdv_abandoned',
          label: lang === 'ar' ? 'موعد' : (lang === 'en' ? 'APPT' : 'RDV'),
          price: 0,
          remaining: 0,
          isFree: false,
          extraInfo: null,
          extraInfoClass: '',
          badgeClass: 'bg-blue-50 text-blue-800 border border-blue-300 font-black',
          icon: Calendar,
          secondaryLabel: 'Abandonné',
          secondaryBadgeClass: 'bg-rose-50 text-rose-700 border border-rose-300 font-black',
          secondaryIcon: UserMinus
        };
      }

      return {
        key: 'abandoned',
        label: 'Abandonné',
        price: 0,
        remaining: 0,
        isFree: false,
        extraInfo: null,
        extraInfoClass: '',
        badgeClass: 'bg-rose-50 text-rose-700 border border-rose-300 font-black',
        icon: UserMinus
      };
    }

    // 3. RDV (has appointment)
    const hasAppt = isTargetToday
      ? ((p.appointment_date && (p.appointment_date >= todayStr || logic.matchesDate(p.appointment_date, todayStr))) ||
         (appointments && appointments.some(a => String(a.patientId) === realId && (a.date >= todayStr || logic.matchesDate(a.date, todayStr)))))
      : ((p.appointment_date && logic.matchesDate(p.appointment_date, targetDateStr)) ||
         (appointments && appointments.some(a => String(a.patientId) === realId && logic.matchesDate(a.date, targetDateStr))));
    if (hasAppt) {
      const apptObj = appointments.find(a => String(a.patientId) === realId && logic.matchesDate(a.date, targetDateStr))
        || (isTargetToday ? appointments.find(a => String(a.patientId) === realId && a.date >= todayStr) : undefined)
        || appointments.filter(a => String(a.patientId) === realId).sort((a,b) => (b.date || '').localeCompare(a.date || ''))[0];
      
      const apptDateRaw = isTargetToday ? (p.appointment_date || apptObj?.date) : (apptObj?.date || p.appointment_date);
      const apptTime = p.appointment_time || apptObj?.time;

      let formattedDate = "";
      if (apptDateRaw) {
        if (/^\d{4}-\d{2}-\d{2}/.test(apptDateRaw)) {
          const parts = apptDateRaw.substring(0, 10).split('-');
          formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
        } else {
          try {
            const d = new Date(apptDateRaw);
            formattedDate = isNaN(d.getTime()) ? apptDateRaw : d.toLocaleDateString('fr-FR');
          } catch {
            formattedDate = apptDateRaw;
          }
        }
      }

      const rdvExtraText = formattedDate ? `${formattedDate}${apptTime ? ` (${apptTime})` : ''}` : (apptTime || null);

      return {
        key: 'rdv',
        label: lang === 'ar' ? 'موعد' : (lang === 'en' ? 'APPT' : 'RDV'),
        price: 0,
        remaining: 0,
        isFree: false,
        extraInfo: rdvExtraText,
        extraInfoClass: 'px-2.5 py-1 text-xs font-black text-blue-800 bg-blue-100/90 border border-blue-300 rounded-xl shadow-2xs whitespace-nowrap',
        badgeClass: 'bg-blue-50 text-blue-800 border border-blue-300 font-black',
        icon: Calendar
      };
    }

    // 4. Inscription (only registered, neither waiting, treated, nor rdv)
    return {
      key: 'inscription',
      label: lang === 'ar' ? 'تسجيل' : (lang === 'en' ? 'Registration' : 'Inscription'),
      price: 0,
      remaining: 0,
      isFree: false,
      extraInfo: null,
      extraInfoClass: '',
      badgeClass: 'bg-purple-50 text-purple-800 border border-purple-300 font-black',
      icon: UserCheck
    };
  };

  const getPatientTodayStatus = (p: Patient) => getPatientStatusOnDate(p, todayStr);

  const getPatientPerformedActOnDate = useCallback((p: Patient, targetDateStr: string): string => {
    const realId = String((p as any).patient_id || p.id);
    const isTargetToday = targetDateStr === todayStr;

    const formatTreatment = (t: any) => {
      let act = (t.acte_realise || t.description || t.motif || t.motifConsultation || t.type || '').trim();
      if (!act || act === '---') return '';
      // Retirer les parenthèses superflues autour des numéros de dent (ex: "Obturation composite (13)" -> "Obturation composite 13")
      act = act.replace(/\((\d+)\)/g, '$1').trim();

      const rawTeeth = Array.isArray(t.toothNumber) && t.toothNumber.length > 0 
        ? t.toothNumber.filter((n: any) => !act.includes(String(n))).join(', ')
        : (t.toothNumber && typeof t.toothNumber === 'string' && t.toothNumber.trim() && !act.includes(t.toothNumber.trim()) ? t.toothNumber.trim() : '');
      
      const teethFormatted = rawTeeth ? ` ${rawTeeth}` : '';
      return `${act}${teethFormatted}`.trim();
    };

    // 1. Filtrer les traitements enregistrés pour targetDateStr
    const patientExactDayTreatments = treatments.filter(t => 
      String(t.patientId || (t as any).patient_id) === realId && 
      logic.isTreatmentOnDate(t, targetDateStr)
    );

    if (patientExactDayTreatments.length > 0) {
      const acts = patientExactDayTreatments
        .map(formatTreatment)
        .filter(Boolean);
      if (acts.length > 0) {
        return Array.from(new Set(acts)).join(' • ');
      }
    }

    // 1b. Activité (ex. versement/paiement) enregistrée sur cette date pour un traitement existant
    const patientActivityTreatments = treatments.filter(t =>
      String(t.patientId || (t as any).patient_id) === realId &&
      logic.hasTreatmentActivityOnDate(t, targetDateStr)
    );
    if (patientActivityTreatments.length > 0) {
      const acts = patientActivityTreatments
        .map(formatTreatment)
        .filter(Boolean);
      if (acts.length > 0) {
        return Array.from(new Set(acts)).join(' • ');
      }
    }

    // 2. Traitement le plus récent si disponible (uniquement pour aujourd'hui)
    if (isTargetToday) {
      const allPatientTreatments = treatments.filter(t => 
        String(t.patientId || (t as any).patient_id) === realId
      );
      if (allPatientTreatments.length > 0) {
        const sorted = [...allPatientTreatments].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
        const formatted = formatTreatment(sorted[0]);
        if (formatted) return formatted;
      }
    }

    // 3. Fallback sur le motif de visite/consultation du patient
    if (p.reason && p.reason.trim() && p.reason.trim() !== '---') {
      return p.reason.trim();
    }

    return '---';
  }, [treatments, todayStr]);

  const todayPatientsCount = useMemo(() => {
    const map = new Map<string, Patient>();
    (allPatients || []).forEach(p => {
      if (p) map.set(String((p as any).patient_id || p.id), p);
    });
    (patients || []).forEach(p => {
      if (p) {
        const id = String((p as any).patient_id || p.id);
        if (!map.has(id)) map.set(id, p);
      }
    });
    const pool = Array.from(map.values());
    const seen = new Set<string>();
    return pool.filter(p => {
      if (selectedDoctor && !logic.matchesDoctorFilter(p.doctor, selectedDoctor)) return false;
      const realId = String((p as any).patient_id || p.id);
      if (seen.has(realId)) return false;
      if (isTodayPatient(p)) {
        seen.add(realId);
        return true;
      }
      return false;
    }).length;
  }, [allPatients, patients, isTodayPatient, selectedDoctor]);

  // Sort patients:
  // - In 'all' (Historique): patients of activeHistoryDateStr (newest registered/treated at top).
  // - In 'waiting' (Salle d'attente): Patients currently waiting/called (removes treated/finished).
  // - In other views: Queue sorting (FIFO for waiting room, time for appointments).
  const sortedPatients = useMemo(() => {
    const groupListByDoctor = (list: Patient[]) => {
      if (!shouldGroupByDoctor) return list;
      return [...list].sort((a, b) => {
        if (isLargeDisplay) {
          const sortOrderA = (a as any).sort_order || 99;
          const sortOrderB = (b as any).sort_order || 99;
          if (sortOrderA !== sortOrderB) return sortOrderA - sortOrderB;
        }
        const orderA = getDoctorGroupOrder(a.doctor);
        const orderB = getDoctorGroupOrder(b.doctor);
        if (orderA !== orderB) return orderA - orderB;
        if (orderA === doctorOptions.length) {
          const keyCmp = getDoctorGroupKey(a.doctor).localeCompare(getDoctorGroupKey(b.doctor));
          if (keyCmp !== 0) return keyCmp;
        }
        return 0;
      });
    };

    if (activeFilter === 'all') {
      const parseTimestampOnDate = (rawVal: any, targetDateStr: string): number | null => {
        if (!rawVal) return null;
        const s = String(rawVal).trim();
        if (!s || !logic.matchesDate(s, targetDateStr)) return null;
        // Skip date-only strings or synthetic server noon placeholders ("YYYY-MM-DD 12:00:00")
        // so they never override or beat real activity timestamps.
        if (
          /^\d{4}-\d{2}-\d{2}$/.test(s) ||
          /^\d{1,2}[\/\-]\d{1,2}[\/\-]\d{4}$/.test(s) ||
          /^\d{4}-\d{2}-\d{2}\s+12:00:00$/.test(s)
        ) {
          return null;
        }
        const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? s.replace(' ', 'T') : s;
        const ms = new Date(normalized).getTime();
        if (!isNaN(ms) && ms > 0) return ms;
        return null;
      };

      const parseEpochFromId = (rawId: any, targetDateStr: string): number | null => {
        if (!rawId) return null;
        const match = String(rawId).match(/(?:^|\D)(1[6-9]\d{11})(?:\D|$)/);
        if (!match) return null;
        const ms = Number(match[1]);
        if (isNaN(ms) || ms <= 0) return null;
        const d = new Date(ms);
        if (isNaN(d.getTime())) return null;
        const localIso = logic.toLocalISO(d);
        const utcIso = d.toISOString().slice(0, 10);
        if (localIso === targetDateStr || utcIso === targetDateStr) {
          return ms;
        }
        return null;
      };

      const parseAnyTimestamp = (rawVal: any): number | null => {
        if (!rawVal) return null;
        const s = String(rawVal).trim();
        if (!s) return null;
        const normalized = /^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}/.test(s) ? s.replace(' ', 'T') : s;
        const ms = new Date(normalized).getTime();
        if (!isNaN(ms) && ms > 0) return ms;
        return null;
      };

      const getLatestActivityScore = (p: any): { ts: number; hasExactTime: boolean; latestTxIdNum: number } => {
        const realId = String((p as any).patient_id || p.id);
        let maxExactTs = 0;
        let maxFallbackTs = 0;
        let latestTxIdNum = 0;

        const considerExact = (ms: number | null) => {
          if (ms && ms > maxExactTs) maxExactTs = ms;
        };
        const considerFallback = (ms: number | null) => {
          if (ms && ms > maxFallbackTs) maxFallbackTs = ms;
        };

        // 1. All treatments, payments, and sub-sessions with activity on activeHistoryDateStr
        const patientDayTreatments = (treatments || []).filter(t =>
          String(t.patientId || (t as any).patient_id) === realId &&
          logic.hasTreatmentActivityOnDate(t, activeHistoryDateStr)
        );
        for (const tx of patientDayTreatments) {
          const txAny = tx as any;
          considerExact(parseTimestampOnDate(txAny.updatedAt || txAny.updated_at, activeHistoryDateStr));
          considerExact(parseTimestampOnDate(tx.date, activeHistoryDateStr));
          considerExact(parseTimestampOnDate(txAny.created_at, activeHistoryDateStr));
          considerExact(parseEpochFromId(tx.id, activeHistoryDateStr));

          if (Array.isArray(txAny.payments)) {
            for (const pm of txAny.payments) {
              if (!pm) continue;
              considerExact(parseTimestampOnDate(pm.date, activeHistoryDateStr));
              considerExact(parseTimestampOnDate(pm.created_at, activeHistoryDateStr));
              considerExact(parseEpochFromId(pm.id, activeHistoryDateStr));
            }
          }
          if (Array.isArray(txAny.subSessions)) {
            for (const sub of txAny.subSessions) {
              if (!sub) continue;
              considerExact(parseTimestampOnDate(sub.date, activeHistoryDateStr));
              considerExact(parseTimestampOnDate(sub.created_at, activeHistoryDateStr));
              considerExact(parseEpochFromId(sub.id, activeHistoryDateStr));
            }
          }

          considerFallback(parseAnyTimestamp(txAny.updatedAt || txAny.updated_at));
          considerFallback(parseAnyTimestamp(tx.date));
          considerFallback(parseAnyTimestamp(txAny.created_at));
          const txNum = Number(String(tx.id).replace(/\D/g, ''));
          if (!isNaN(txNum) && txNum > latestTxIdNum) latestTxIdNum = txNum;
        }

        // 2. Patient lifecycle timestamps on activeHistoryDateStr
        considerExact(parseTimestampOnDate(p.check_in_time, activeHistoryDateStr));
        considerExact(parseTimestampOnDate(p.called_at, activeHistoryDateStr));
        considerExact(parseTimestampOnDate(p.abandoned_at, activeHistoryDateStr));
        considerExact(parseTimestampOnDate(p.registration_date, activeHistoryDateStr));
        considerExact(parseTimestampOnDate(p.created_at, activeHistoryDateStr));
        considerExact(parseEpochFromId(p.id, activeHistoryDateStr));

        if (p.arrival_time && /^\d{1,2}:\d{2}/.test(p.arrival_time)) {
          const [h, m] = String(p.arrival_time).split(':').map(Number);
          const combined = new Date(`${activeHistoryDateStr}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`).getTime();
          if (!isNaN(combined) && combined > 0) {
            considerExact(combined);
          }
        }

        considerFallback(parseAnyTimestamp(p.registration_date));
        considerFallback(parseAnyTimestamp(p.created_at));

        if (maxExactTs > 0) {
          return { ts: maxExactTs, hasExactTime: true, latestTxIdNum };
        }
        if (maxFallbackTs > 0) {
          return { ts: maxFallbackTs, hasExactTime: false, latestTxIdNum };
        }
        return { ts: Number(p.id) || 0, hasExactTime: false, latestTxIdNum };
      };

      const sortNewestFirst = (a: any, b: any) => {
        const scoreA = getLatestActivityScore(a);
        const scoreB = getLatestActivityScore(b);
        if (scoreA.hasExactTime !== scoreB.hasExactTime) {
          return scoreB.hasExactTime ? 1 : -1;
        }
        if (scoreB.ts !== scoreA.ts) {
          return scoreB.ts - scoreA.ts; // Descending: Last registered / treated at the top
        }
        if (scoreB.latestTxIdNum !== scoreA.latestTxIdNum) {
          return scoreB.latestTxIdNum - scoreA.latestTxIdNum;
        }
        return (Number(b.id) || 0) - (Number(a.id) || 0);
      };

      const map = new Map<string, Patient>();
      (allPatients || []).forEach(p => {
        if (p) map.set(String((p as any).patient_id || p.id), p);
      });
      (patients || []).forEach(p => {
        if (p) {
          const id = String((p as any).patient_id || p.id);
          if (!map.has(id)) map.set(id, p);
        }
      });
      const pool = Array.from(map.values());
      const dayGroup: (Patient & { _isTodayGroup?: boolean })[] = [];

      for (const p of pool) {
        if (selectedDoctor) {
          const pid = String((p as any).patient_id || p.id);
          const hasDayTxForDoctor = (treatments || []).some(
            (t) =>
              String(t.patientId || (t as any).patient_id) === pid &&
              logic.hasTreatmentActivityOnDate(t, activeHistoryDateStr) &&
              logic.matchesDoctorFilter((t as any).doctor, selectedDoctor)
          );
          if (!logic.matchesDoctorFilter(p.doctor, selectedDoctor) && !hasDayTxForDoctor) {
            continue;
          }
        }
        if (isPatientOnDate(p, activeHistoryDateStr)) {
          dayGroup.push({ ...p, _isTodayGroup: true });
        }
      }

      dayGroup.sort(sortNewestFirst);

      // Deduplicate by real patient ID
      const seen = new Set<string>();
      const deduplicatedDay = dayGroup.filter(p => {
        const id = String((p as any).patient_id || p.id);
        if (seen.has(id)) return false;
        seen.add(id);
        return true;
      });

      return groupListByDoctor(deduplicatedDay);
    }

    if (activeFilter === 'waiting') {
      const waitingOnly = patients.filter(p => 
        (p.status === 'waiting' || p.status === 'called') &&
        (p as any).status !== 'finished' &&
        (p as any).status !== 'traité' &&
        (p as any).status !== 'traite' &&
        logic.isPatientWaitingToday(p, todayStr) &&
        (!selectedDoctor || logic.matchesDoctorFilter(p.doctor, selectedDoctor))
      );
      waitingOnly.sort((a, b) => {
        return (a.check_in_time || a.created_at || '').localeCompare(b.check_in_time || b.created_at || '');
      });
      return groupListByDoctor(waitingOnly);
    }

    const baseSorted = [...patients].sort((a, b) => {
      if (isLargeDisplay) {
        const orderA = (a as any).sort_order || 99;
        const orderB = (b as any).sort_order || 99;
        if (orderA !== orderB) return orderA - orderB;
        
        // Within same sort order, sort by arrival time (Oldest First)
        return (a.check_in_time || a.created_at || '').localeCompare(b.check_in_time || b.created_at || '');
      }

      if (activeFilter === 'appointments') {
        const aRealId = String((a as any).patient_id || a.id);
        const bRealId = String((b as any).patient_id || b.id);
        const aTreatedToday = (treatments || []).some(t =>
          String(t.patientId || (t as any).patient_id) === aRealId &&
          !logic.isVersementTreatment(t) &&
          logic.isTreatmentOnDate(t, todayStr)
        );
        const bTreatedToday = (treatments || []).some(t =>
          String(t.patientId || (t as any).patient_id) === bRealId &&
          !logic.isVersementTreatment(t) &&
          logic.isTreatmentOnDate(t, todayStr)
        );
        const isAPending = !aTreatedToday && (a.status === 'appointment_today' || a.status === 'appointment_future');
        const isBPending = !bTreatedToday && (b.status === 'appointment_today' || b.status === 'appointment_future');
        
        if (isAPending && !isBPending) return -1;
        if (!isAPending && isBPending) return 1;
        
        // Both pending or both checked-in/treated, sort by appointment time
        return (a.appointment_time || '').localeCompare(b.appointment_time || '');
      }

      if (a.status === 'finished' && b.status !== 'finished') return 1;
      if (a.status !== 'finished' && b.status === 'finished') return -1;
      
      // Default: Sort by arrival time (Oldest First)
      return (a.check_in_time || a.created_at || '').localeCompare(b.check_in_time || b.created_at || '');
    });
    return groupListByDoctor(baseSorted);
  }, [patients, allPatients, activeFilter, isLargeDisplay, todayStr, activeHistoryDateStr, isPatientOnDate, appointments, treatments, selectedDoctor, shouldGroupByDoctor, doctorOptions, getDoctorGroupOrder, getDoctorGroupKey]);

  // Calcul du bilan financier du jour sélectionné pour l'onglet Historique (global + par médecin)
  const { todayFinancialSummary, doctorFinancialSummaries } = useMemo(() => {
    let totalRequested = 0;
    let totalPaid = 0;
    let totalRemaining = 0;

    const perDoctor = new Map<
      string,
      { totalRequested: number; totalPaid: number; totalRemaining: number; patientCount: number }
    >();

    const addToDoctorBucket = (
      docName: string | null | undefined,
      fin: { paidToday: number; remainingToday: number; dueToday: number }
    ) => {
      const key = getDoctorGroupKey(docName);
      const prev = perDoctor.get(key) || {
        totalRequested: 0,
        totalPaid: 0,
        totalRemaining: 0,
        patientCount: 0,
      };
      perDoctor.set(key, {
        totalRequested: prev.totalRequested + fin.dueToday,
        totalPaid: prev.totalPaid + fin.paidToday,
        totalRemaining: prev.totalRemaining + fin.remainingToday,
        patientCount: prev.patientCount + 1,
      });
    };

    const processedPatientIds = new Set<string>();
    const patientPool = allPatients && allPatients.length > 0 ? allPatients : patients;

    // 1. Calculer pour chaque patient du jour affiché dans la table
    (sortedPatients || []).forEach(p => {
      const realId = String((p as any).patient_id || p.id);
      if (processedPatientIds.has(realId)) return;
      processedPatientIds.add(realId);

      const fin = logic.getPatientTodayFinancialSummary(realId, treatments, activeHistoryDateStr, p?.toothStates || (p as any)?.tooth_states ? p : patientPool);
      totalPaid += fin.paidToday;
      totalRemaining += fin.remainingToday;
      totalRequested += fin.dueToday;
      addToDoctorBucket(p.doctor, fin);
    });

    // 2. Vérifier également tout soin ou versement daté de la journée sélectionnée qui ne serait pas lié aux patients déjà traités
    (treatments || []).forEach(t => {
      const realId = String(t.patientId || (t as any).patient_id || '');
      if (realId && !processedPatientIds.has(realId) && logic.hasTreatmentActivityOnDate(t, activeHistoryDateStr)) {
        const linkedPatient = patientPool.find(pat => String((pat as any).patient_id || pat.id) === realId);
        if (selectedDoctor) {
          if (!linkedPatient || !logic.matchesDoctorFilter(linkedPatient.doctor, selectedDoctor, (t as any).doctor)) {
            return;
          }
        }
        processedPatientIds.add(realId);
        const fin = logic.getPatientTodayFinancialSummary(realId, treatments, activeHistoryDateStr, patientPool);
        totalPaid += fin.paidToday;
        totalRemaining += fin.remainingToday;
        totalRequested += fin.dueToday;
        addToDoctorBucket(linkedPatient?.doctor || (t as any).doctor, fin);
      }
    });

    return {
      todayFinancialSummary: {
        totalRequested,
        totalPaid,
        totalRemaining,
        patientCount: sortedPatients ? sortedPatients.length : 0
      },
      doctorFinancialSummaries: perDoctor,
    };
  }, [sortedPatients, treatments, activeHistoryDateStr, selectedDoctor, allPatients, patients, getDoctorGroupKey]);

  const [clinicExpensesVersion, setClinicExpensesVersion] = React.useState(0);

  React.useEffect(() => {
    const bump = () => setClinicExpensesVersion((v) => v + 1);
    window.addEventListener('storage', bump);
    window.addEventListener('clinic-simulation-toggled', bump);
    window.addEventListener(CLINIC_CHARGES_UPDATED_EVENT, bump);
    return () => {
      window.removeEventListener('storage', bump);
      window.removeEventListener('clinic-simulation-toggled', bump);
      window.removeEventListener(CLINIC_CHARGES_UPDATED_EVENT, bump);
    };
  }, []);

  const dailyNetSummary = useMemo(() => {
    const yearMatch = /^(\d{4})/.exec(activeHistoryDateStr || '');
    const targetYear = yearMatch ? Number(yearMatch[1]) : new Date().getFullYear();

    // Calcul identique à FinancialCalendarView : consommables du jour
    let consumablesToday = 0;
    try {
      const savedCons = localStorage.getItem('clinic_consommables_v1');
      if (savedCons) {
        const parsedCons = JSON.parse(savedCons);
        if (Array.isArray(parsedCons)) {
          consumablesToday = parsedCons
            .filter((c: any) => c?.date && logic.matchesDate(c.date, activeHistoryDateStr))
            .reduce((sum: number, c: any) => sum + (Number(c.amount) || 0), 0);
        }
      }
    } catch {}

    // Calcul identique à Les charges et Statistiques
    const dailyCharges = getDailyClinicCharge(targetYear);
    const netToday = todayFinancialSummary.totalPaid - consumablesToday - dailyCharges;

    return {
      consumablesToday,
      dailyCharges,
      netToday,
    };
  }, [activeHistoryDateStr, todayFinancialSummary.totalPaid, clinicExpensesVersion]);

  const handleSendWaitingRoomReport = (type: 'whatsapp' | 'sms') => {
    const waitingPatients = patients.filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p) && (!selectedDoctor || logic.matchesDoctorFilter(p.doctor, selectedDoctor)));
    if (waitingPatients.length === 0) {
      return;
    }

    const doctorPhone = settings?.doctorReportPhone || doctorPhoneInput;
    if (!doctorPhone) {
      setShowPhoneSettings(true);
      return;
    }

    let message = `📊 Rapport Salle d'Attente - ${new Date().toLocaleDateString('fr-FR')}\n`;
    
    message += `👥 Total: ${waitingPatients.length}\n\n`;
    
    waitingPatients.forEach((p, index) => {
      const duration = logic.getWaitingDuration(p.check_in_time || p.created_at);
      message += `${index + 1}. ${p.full_name} (${duration})\n`;
      if (p.reason) message += `   📍 ${p.reason}\n`;
    });

    const phone = doctorPhone.startsWith('0') ? '213' + doctorPhone.substring(1) : doctorPhone;
    const link = type === 'whatsapp' 
      ? `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
      : `sms:${phone}?body=${encodeURIComponent(message)}`;
    
    window.open(link, '_blank');
    setShowReportMenu(false);
  };

  const getClockStyles = (startTime?: string) => {
    if (!startTime) return { bg: 'bg-amber-50', text: 'text-amber-600', clockBg: 'transparent', hands: 'currentColor' };
    const dateObj = new Date(startTime);
    if (isNaN(dateObj.getTime())) return { bg: 'bg-amber-50', text: 'text-amber-600', clockBg: 'transparent', hands: 'currentColor' };
    const start = dateObj.getTime();
    const now = currentTime.getTime();
    const diff = Math.floor((now - start) / 60000);

    if (diff >= 90) return { bg: 'bg-slate-900', text: 'text-white', clockBg: '#ffffff', hands: '#000000' };
    if (diff >= 60) return { bg: 'bg-red-600', text: 'text-white', clockBg: '#ffffff', hands: '#ef4444' };
    if (diff >= 30) return { bg: 'bg-yellow-400', text: 'text-slate-900', clockBg: '#000000', hands: '#facc15' };
    if (diff >= 15) return { bg: 'bg-slate-100', text: 'text-slate-500', clockBg: '#94a3b8', hands: '#000000' };
    return { bg: 'bg-amber-50', text: 'text-amber-600', clockBg: 'transparent', hands: 'currentColor' };
  };

  const getAppointmentWait = (p: Patient) => {
    if (!p.appointment_time) return null;
    const match = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(p.appointment_time));
    if (!match) return null;
    const appHours = Number(match[1]);
    const appMinutes = Number(match[2]);
    if (!Number.isFinite(appHours) || !Number.isFinite(appMinutes) || appHours > 23 || appMinutes > 59) {
      return null;
    }

    let appDate: Date;
    const rawApptDate = String(p.appointment_date || '').trim();
    const isoDateMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawApptDate);
    if (isoDateMatch) {
      appDate = new Date(
        Number(isoDateMatch[1]),
        Number(isoDateMatch[2]) - 1,
        Number(isoDateMatch[3]),
        appHours,
        appMinutes,
        0,
        0
      );
    } else {
      appDate = new Date(rawApptDate || new Date());
      if (Number.isNaN(appDate.getTime())) return null;
      appDate.setHours(appHours, appMinutes, 0, 0);
    }

    let arrivalRef: Date | null = null;
    if (p.check_in_time) {
      const checkIn = new Date(p.check_in_time);
      if (!Number.isNaN(checkIn.getTime())) arrivalRef = checkIn;
    }
    if (!arrivalRef && p.arrival_time) {
      const arrMatch = /^\s*(\d{1,2}):(\d{2})\s*$/.exec(String(p.arrival_time));
      if (arrMatch) {
        const ah = Number(arrMatch[1]);
        const am = Number(arrMatch[2]);
        if (Number.isFinite(ah) && Number.isFinite(am) && ah <= 23 && am <= 59) {
          arrivalRef = new Date(
            appDate.getFullYear(),
            appDate.getMonth(),
            appDate.getDate(),
            ah,
            am,
            0,
            0
          );
        }
      } else {
        const arrDate = new Date(p.arrival_time);
        if (!Number.isNaN(arrDate.getTime())) arrivalRef = arrDate;
      }
    }
    if (!arrivalRef && p.created_at) {
      const created = new Date(p.created_at);
      if (!Number.isNaN(created.getTime())) arrivalRef = created;
    }

    const referenceTime = arrivalRef || currentTime;
    const diffMs = referenceTime.getTime() - appDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (!Number.isFinite(diffMins) || diffMins <= 0) return null;
    
    const hours = Math.floor(diffMins / 60);
    const mins = diffMins % 60;
    
    const timeStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
    return `-${timeStr}`;
  };

  const CustomClock = ({ size, fill, stroke }: { size: number, fill: string, stroke: string }) => (
    <svg 
      width={size} 
      height={size} 
      viewBox="0 0 24 24" 
      fill="none" 
      stroke={stroke} 
      strokeWidth="2" 
      strokeLinecap="round" 
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" fill={fill} stroke={fill === 'transparent' ? stroke : fill} />
      <polyline points="12 6 12 12 16 14" stroke={stroke} />
    </svg>
  );

  const renderStatusCell = (p: Patient, realId: string, isMobile: boolean = false, isCompact: boolean = false) => {
    const isFinished = (p.status as string) === 'finished' || (p as any).status === 'traité' || (p as any).status === 'traite';
    const isCalled = !isFinished && ((p.status as string) === 'called' || (p.status as string) === 'in_treatment');
    const isRecalled = Boolean(p.is_recalled);
    const isRecall = !isFinished && !isCalled && Boolean(p.is_anesthetized || isRecalled);
    const isWaiting = !isFinished && !isCalled && !isRecall;
    const isEditing = statusDropdownPatientId === realId;

    // Dropdown menu showing options vertically ("منسدلين وحدة تحت وحدة")
    const renderDropdownMenu = () => {
      if (!isEditing) return null;
      return (
        <>
          {/* Backdrop to close dropdown when clicking outside */}
          <div 
            className="fixed inset-0 z-40 cursor-default" 
            onClick={(e) => {
              e.stopPropagation();
              setStatusDropdownPatientId(null);
            }} 
          />
          <div 
            className={`absolute ${
              lang === 'ar' 
                ? 'left-0 origin-top-left' 
                : 'right-0 origin-top-right'
            } top-full mt-2 w-48 sm:w-52 p-2 bg-white dark:bg-slate-800 rounded-2xl border-2 border-primary/40 shadow-2xl z-[60] flex flex-col gap-2 animate-in fade-in zoom-in-95 duration-100 ${
              isMobile ? 'scale-90' : ''
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100 dark:border-slate-700">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                {lang === 'ar' ? 'تغيير الحالة' : 'Statut patient'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStatusDropdownPatientId(null);
                }}
                className="p-1 text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-md transition-colors cursor-pointer"
                title="Fermer"
              >
                <X size={12} strokeWidth={2.5} />
              </button>
            </div>

            {/* Options: Traité & Patient abandonné */}
            {(isWaiting || isCalled || isRecall) && (
              <div className="flex flex-col gap-1.5 w-full">
                {/* 1. Traité */}
                <button
                  type="button"
                  onClick={(e) => {
                    handleUpdateSoins(realId, 'finished', e, p);
                    setStatusDropdownPatientId(null);
                  }}
                  className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 active:scale-95 text-slate-800 border border-slate-300 rounded-xl text-xs font-black uppercase flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <CheckCircle2 size={13} className="text-emerald-600 stroke-[2.5] shrink-0" />
                  <span>{lang === 'ar' ? 'تم العلاج' : (lang === 'en' ? 'Treated' : 'Traité')}</span>
                </button>

                {/* 2. Patient abandonné */}
                <button
                  type="button"
                  onClick={(e) => {
                    handleUpdateSoins(realId, 'abandoned', e, p);
                    setStatusDropdownPatientId(null);
                  }}
                  className="w-full py-2.5 px-3 bg-rose-50 hover:bg-rose-100 active:scale-95 text-rose-700 border border-rose-200 rounded-xl text-xs font-black uppercase flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer"
                >
                  <UserMinus size={13} className="text-rose-600 stroke-[2.5] shrink-0" />
                  <span>Patient abandonné</span>
                </button>
              </div>
            )}
          </div>
        </>
      );
    };

    // Render triggers with dropdown attached
    if (isFinished) {
      const stat = getPatientTodayStatus(p);
      return (
        <div className="relative inline-flex items-center gap-2">
          <span 
            className={`px-3 py-1.5 text-[11px] font-black rounded-xl uppercase whitespace-nowrap border inline-flex items-center gap-1.5 ${stat.badgeClass}`}
          >
            <CheckCircle2 size={13} className="shrink-0 stroke-[2.5]" />
            <span>{stat.label}</span>
          </span>
        </div>
      );
    }

    if (p.status === 'appointment_future') {
      return (
        <div className="flex flex-col text-[10px] font-bold text-emerald-600 whitespace-nowrap">
          <span>{p.appointment_time}</span>
          <span className="opacity-60">{p.appointment_date}</span>
        </div>
      );
    }

    if (isCalled) {
      return (
        <div className="relative inline-block">
          {role === 'nurse' ? (
            <span className={`${isCompact ? 'px-2 py-0.5 rounded-md text-[10px]' : 'px-3 py-1.5 rounded-xl text-[10px]'} bg-amber-50 text-amber-700 font-black uppercase whitespace-nowrap border border-amber-300 inline-flex items-center gap-1.5`}>
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>{lang === 'ar' ? 'قيد العلاج' : (lang === 'en' ? 'In treatment' : 'Au cours de soins')}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStatusDropdownPatientId(prev => prev === realId ? null : realId);
              }}
              className={`${isCompact ? 'px-2 py-0.5 rounded-md text-[10px]' : 'px-3 py-1.5 rounded-xl text-[10px] shadow-sm'} bg-amber-50 hover:bg-amber-100 active:scale-95 text-amber-700 font-black uppercase whitespace-nowrap transition-all border border-amber-300 inline-flex items-center gap-1.5 cursor-pointer ${
                isEditing ? 'ring-2 ring-blue-500' : ''
              }`}
              title={lang === 'ar' ? "قيد العلاج (انقر لتغيير الحالة)" : (lang === 'en' ? "In treatment (Click to change status)" : "Au cours de soins (Cliquer pour changer le statut)")}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              <span>{lang === 'ar' ? 'قيد العلاج' : (lang === 'en' ? 'In treatment' : 'Au cours de soins')}</span>
            </button>
          )}
          {renderDropdownMenu()}
        </div>
      );
    }

    if (isRecall) {
      const anesthesiaStartTime = (p as any).anesthesia_time;
      const anesthesiaDuration = anesthesiaStartTime ? logic.getWaitingDuration(anesthesiaStartTime) : '0m';
      return (
        <div className="relative inline-block">
          <div className="inline-flex items-center gap-2">
            {role === 'nurse' ? (
              <span className={`${isCompact ? 'px-2 py-0.5 rounded-md text-[10px]' : 'px-3 py-1.5 rounded-xl text-[10px]'} bg-purple-50 text-purple-700 font-black uppercase whitespace-nowrap border border-purple-200 inline-flex items-center gap-1.5`}>
                <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse shrink-0" />
                <span>{lang === 'ar' ? 'تحت التخدير' : (lang === 'en' ? 'Under anesthesia' : 'Sous anesthésie')}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStatusDropdownPatientId(prev => prev === realId ? null : realId);
                }}
                className={`${isCompact ? 'px-2 py-0.5 rounded-md text-[10px]' : 'px-3 py-1.5 rounded-xl text-[10px] shadow-sm'} bg-purple-50 hover:bg-purple-100 active:scale-95 text-purple-700 font-black uppercase whitespace-nowrap transition-all border border-purple-200 inline-flex items-center gap-1.5 cursor-pointer ${
                  isEditing ? 'ring-2 ring-blue-500' : ''
                }`}
                title={lang === 'ar' ? "تحت التخدير (انقر لتغيير الحالة)" : (lang === 'en' ? "Under anesthesia (Click to change status)" : "Sous anesthésie (Cliquer pour changer le statut)")}
              >
                <span className="w-1.5 h-1.5 rounded-full bg-purple-600 animate-pulse shrink-0" />
                <span>{lang === 'ar' ? 'تحت التخدير' : (lang === 'en' ? 'Under anesthesia' : 'Sous anesthésie')}</span>
              </button>
            )}
            <span className={`${isCompact ? 'text-[10.5px]' : 'text-[11px]'} font-mono font-bold text-purple-800`}>
              {anesthesiaDuration}
            </span>
          </div>
          {renderDropdownMenu()}
        </div>
      );
    }

    // Default: Waiting (Heure d'arrivée sur mobile à la place du sablier ⏳)
    return (
      <div className="relative inline-block" dir="ltr">
        {isMobile ? (
          (() => {
            const rawArrival = p.check_in_time || p.created_at;
            let arrivalTimeFormatted = p.arrival_time || p.appointment_time || '--:--';
            if (rawArrival) {
              try {
                const d = new Date(rawArrival);
                if (!isNaN(d.getTime())) {
                  arrivalTimeFormatted = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                }
              } catch (_) {}
            }
            return role === 'nurse' ? (
              <span className="flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md border font-stylish-time tabular-nums text-slate-700 bg-white/90 border-blue-200/90 shadow-2xs">
                <Clock size={11} className="text-blue-500" />
                <span>{arrivalTimeFormatted}</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setStatusDropdownPatientId(prev => prev === realId ? null : realId);
                }}
                className={`flex items-center gap-1.5 text-[11px] font-bold px-2 py-0.5 rounded-md border font-stylish-time tabular-nums text-slate-700 bg-white/90 hover:bg-blue-50 border-blue-200/90 shadow-2xs active:scale-95 transition-all cursor-pointer ${
                  isEditing ? 'ring-2 ring-blue-500 bg-blue-50' : ''
                }`}
                title={
                  lang === 'ar'
                    ? 'وقت الوصول (انقر لتغيير الحالة)'
                    : lang === 'en'
                    ? 'Arrival time (Click to change status)'
                    : "Heure d'arrivée (Cliquer pour changer le statut)"
                }
              >
                <Clock size={11} className="text-blue-500" />
                <span>{arrivalTimeFormatted}</span>
              </button>
            );
          })()
        ) : (
          role === 'nurse' ? (
            <span
              className={`${isCompact ? 'h-6 min-w-[28px] px-1.5 rounded-md text-[12px] leading-normal' : 'text-sm px-2.5 py-1 rounded-xl shadow-2xs'} select-none inline-flex items-center justify-center bg-amber-50 text-amber-700 border border-amber-200`}
              title={lang === 'ar' ? 'في الانتظار' : lang === 'en' ? 'Waiting' : 'En attente'}
            >
              ⏳
            </span>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setStatusDropdownPatientId(prev => prev === realId ? null : realId);
              }}
              className={`${isCompact ? 'h-6 min-w-[28px] px-1.5 rounded-md text-[12px] leading-normal' : 'text-sm px-2.5 py-1 rounded-xl shadow-2xs'} hover:scale-110 active:scale-95 transition-all cursor-pointer inline-flex items-center justify-center bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 ${
                isEditing ? 'ring-2 ring-blue-500 bg-amber-100' : ''
              }`}
              title={
                lang === 'ar'
                  ? 'في الانتظار (انقر لتغيير الحالة)'
                  : lang === 'en'
                  ? 'Waiting (Click to change status)'
                  : 'En attente (Cliquer pour changer le statut)'
              }
            >
              ⏳
            </button>
          )
        )}
        {renderDropdownMenu()}
      </div>
    );
  };

  const ConfirmedCheckIcon: React.FC<{ className?: string; size?: number }> = ({ className = "text-blue-600", size = 13 }) => (
    <Check size={size} strokeWidth={3.2} className={className} />
  );

  const formatDisplayPhone = (rawPhone?: string | null): string => {
    if (!rawPhone) return '';
    const trimmed = rawPhone.trim();
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length === 10 && digits.startsWith('0')) {
      return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
    }
    return trimmed;
  };

  const renderAppointmentStatusTrigger = (p: Patient, realId: string, isMobile: boolean = false) => {
    const rowKey = `${realId}_${p.appointment_date || activeFilter}_${p.id}`;
    const isEditing = appointmentDropdownPatientId === rowKey;
    const currentStatus = p.appointment_status;
    const appointmentDate = p.appointment_date || (activeFilter === 'tomorrow' ? tomorrowStr : todayStr);
    const appointmentId = String(p.id);

    let btnClass = "bg-amber-50 text-amber-600 border-amber-300 hover:bg-amber-100 hover:border-amber-400";
    let tooltipTitle =
      lang === 'ar'
        ? 'غير مؤكد (انقر للتغيير)'
        : lang === 'en'
        ? 'Not confirmed (Click to change)'
        : 'Non confirmé (Cliquer pour changer)';

    if (currentStatus === 'confirmed') {
      btnClass = "bg-blue-50 text-blue-600 border-blue-400 hover:bg-blue-100 hover:border-blue-500";
      tooltipTitle =
        lang === 'ar'
          ? 'مؤكد (انقر للتغيير)'
          : lang === 'en'
          ? 'Confirmed (Click to change)'
          : 'Confirmé (Cliquer pour changer)';
    } else if (currentStatus === 'cancelled') {
      btnClass = "bg-rose-50 text-rose-600 border-rose-400 hover:bg-rose-100 hover:border-rose-500";
      tooltipTitle =
        lang === 'ar'
          ? 'ملغى (انقر للتغيير)'
          : lang === 'en'
          ? 'Cancelled (Click to change)'
          : 'Annulé (Cliquer pour changer)';
    }

    return (
      <div className="relative inline-flex items-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setAppointmentDropdownPatientId(prev => prev === rowKey ? null : rowKey);
          }}
          className={`w-4 h-4 sm:w-[18px] sm:h-[18px] md:w-6.5 md:h-6.5 rounded-md md:rounded-lg border flex items-center justify-center transition-all duration-150 shadow-2xs active:scale-90 cursor-pointer shrink-0 ${btnClass} ${isEditing ? 'ring-2 ring-blue-500 shadow-sm' : ''}`}
          title={tooltipTitle}
        >
          {currentStatus === 'confirmed' ? (
            <ConfirmedCheckIcon className="w-2.5 h-2.5 md:w-[13px] md:h-[13px] text-blue-600" />
          ) : currentStatus === 'cancelled' ? (
            <X className="w-2.5 h-2.5 md:w-[13px] md:h-[13px] stroke-[3] text-rose-600" />
          ) : (
            <Clock className="w-2.5 h-2.5 md:w-[12px] md:h-[12px] stroke-[2.5] text-amber-600" />
          )}
        </button>

        {isEditing && (
          <>
            <div 
              className="fixed inset-0 z-40 cursor-default" 
              onClick={(e) => {
                e.stopPropagation();
                setAppointmentDropdownPatientId(null);
              }} 
            />
            <div 
              className={`absolute top-full mt-2 w-44 p-1.5 bg-white rounded-xl border border-slate-200 shadow-2xl z-[70] flex flex-col gap-1 animate-in fade-in zoom-in-95 duration-100 text-left ${
                isMobile ? 'right-0 origin-top-right' : 'left-0 origin-top-left md:left-1/2 md:-translate-x-1/2 md:origin-top'
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-2 py-1 border-b border-slate-100">
                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                  Statut du RDV
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setAppointmentDropdownPatientId(null);
                  }}
                  className="p-0.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded transition-colors cursor-pointer"
                  title="Fermer"
                >
                  <X size={11} strokeWidth={2.5} />
                </button>
              </div>

              {/* 1. Confirmer */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateAppointmentStatus?.(realId, 'confirmed', appointmentDate, appointmentId);
                  setAppointmentDropdownPatientId(null);
                }}
                className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-black uppercase flex items-center justify-between transition-all cursor-pointer ${
                  currentStatus === 'confirmed' 
                    ? 'bg-blue-600 text-white shadow-xs' 
                    : 'bg-blue-50/70 hover:bg-blue-100 text-blue-900 border border-blue-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <ConfirmedCheckIcon size={14} className={currentStatus === 'confirmed' ? 'text-white' : 'text-blue-600'} />
                  <span>Confirmé</span>
                </div>
                {currentStatus === 'confirmed' && (
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-white/20 rounded">Actuel</span>
                )}
              </button>

              {/* 2. Annuler */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateAppointmentStatus?.(realId, 'cancelled', appointmentDate, appointmentId);
                  setAppointmentDropdownPatientId(null);
                }}
                className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-black uppercase flex items-center justify-between transition-all cursor-pointer ${
                  currentStatus === 'cancelled' 
                    ? 'bg-rose-600 text-white shadow-xs' 
                    : 'bg-rose-50/70 hover:bg-rose-100 text-rose-900 border border-rose-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <X size={13} className={currentStatus === 'cancelled' ? 'text-white stroke-[3]' : 'text-rose-600 stroke-[3]'} />
                  <span>Annulé</span>
                </div>
                {currentStatus === 'cancelled' && (
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-white/20 rounded">Actuel</span>
                )}
              </button>

              {/* 3. Non confirmé */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdateAppointmentStatus?.(realId, null, appointmentDate, appointmentId);
                  setAppointmentDropdownPatientId(null);
                }}
                className={`w-full py-1.5 px-2.5 rounded-lg text-xs font-black uppercase flex items-center justify-between transition-all cursor-pointer ${
                  (!currentStatus || currentStatus === 'postponed') 
                    ? 'bg-amber-600 text-white shadow-xs' 
                    : 'bg-amber-50/70 hover:bg-amber-100 text-amber-900 border border-amber-200'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Clock size={13} className={(!currentStatus || currentStatus === 'postponed') ? 'text-white stroke-[2.5]' : 'text-amber-600 stroke-[2.5]'} />
                  <span>Non confirmé</span>
                </div>
                {(!currentStatus || currentStatus === 'postponed') && (
                  <span className="text-[9px] font-black uppercase px-1.5 py-0.5 bg-white/20 rounded">Actuel</span>
                )}
              </button>
            </div>
          </>
        )}
      </div>
    );
  };

  const renderAppointmentStatusCell = renderAppointmentStatusTrigger;

  const columnCount = useMemo(() => {
    let count = 1; // Patient name
    if (activeFilter === 'appointments' || activeFilter === 'tomorrow') {
      if (settings?.interfaceConfig?.waitingRoom?.showClock !== false) count++;
    } else {
      if (settings?.interfaceConfig?.waitingRoom?.showClock !== false) count++;
    }
    if (settings?.interfaceConfig?.waitingRoom?.showReason !== false) count++;
    
    if (activeFilter === 'appointments') {
      if (isPhoneVisible) count++;
      if (role !== 'doctor') count++;
      count++; // Status/Delay
    } else if (activeFilter === 'tomorrow') {
      if (isPhoneVisible) count++;
    } else if (activeFilter === 'all') {
      // Dans l'onglet Tout / Historique: Heure, Patient, Acte réalisé, Payé, Statut
      count += 2; // Acte réalisé + Statut
    } else {
      if (settings?.interfaceConfig?.waitingRoom?.showWaitDuration !== false) count++;
      if (settings?.interfaceConfig?.waitingRoom?.showStatus !== false) count++;
      if (!isLargeDisplay && role === "doctor" && isCallVisible) count++; // Action button (Appel for doctor)
    }
    return count;
  }, [settings, activeFilter, role, isLargeDisplay, isPhoneVisible, isCallVisible]);

  const _showSupps = settings?.interfaceConfig?.waitingRoom?.showSupplicationsWidget !== false;

  return (
    <div
      className="space-y-2.5 sm:space-y-3 mt-0 pt-0 w-full max-w-full relative"
      onTouchStart={handleMobileTouchStart}
      onTouchMove={handleMobileTouchMove}
      onTouchEnd={handleMobileTouchEnd}
      onTouchCancel={handleMobileTouchCancel}
    >
      {(statusDropdownPatientId || appointmentDropdownPatientId || checkInDoctorPatientId) && (
        <div 
          className="fixed inset-0 z-30 bg-transparent" 
          onClick={(e) => {
            e.stopPropagation();
            setStatusDropdownPatientId(null);
            setAppointmentDropdownPatientId(null);
            setCheckInDoctorPatientId(null);
          }} 
        />
      )}
          <div 
            ref={tabsRef}
            className="relative shrink-0 z-40 w-full px-0.5 py-0.5 transition-all"
          >
          <div className="flex items-start md:items-center gap-1.5 sm:gap-2.5 w-full">
            {/* Icône de filtre des médecins alignée à gauche de Historique */}
            {!isLargeDisplay && onSelectDoctor && (() => {
              const applyDoctorViewFilter = (docName: string | null) => {
                onSelectDoctor(docName);
                setIsDocFilterMenuPinned(false);
                if (
                  document.activeElement instanceof HTMLElement &&
                  docFilterMenuRef.current?.contains(document.activeElement)
                ) {
                  document.activeElement.blur();
                }
              };

              const canSwitchDoctorFilter = doctorOptions.length > 1;
              const selectedDocTheme = selectedDoctor ? getDoctorColorTheme(selectedDoctor) : null;
              const matchedSelectedDoc = selectedDoctor
                ? doctorOptions.find((doc) => logic.matchesDoctorFilter(doc.name, selectedDoctor))
                : null;
              const singleClinicDoctorName =
                doctorOptions.length === 1
                  ? doctorOptions[0].name
                  : (currentDoctor?.name?.trim() || currentUser?.trim() || settings?.clinicDoctorName?.trim() || 'admin');
              const doctorFilterLabel = selectedDoctor
                ? (matchedSelectedDoc?.name || selectedDoctor)
                : (doctorOptions.length > 1 || (role === 'nurse' && doctorOptions.length === 0)
                    ? 'Tous les médecins'
                    : singleClinicDoctorName);

              if (!canSwitchDoctorFilter) {
                const singleDocTheme = getDoctorColorTheme(doctorFilterLabel);
                return (
                  <div
                    dir="ltr"
                    title={`Médecin : ${doctorFilterLabel}`}
                    style={{ backgroundColor: singleDocTheme?.buttonBgHex || themePalette.waitingGearHex }}
                    className="relative shrink-0 z-[75] self-start md:self-center h-10 sm:h-11 px-2.5 sm:px-3.5 rounded-xl border border-transparent text-white flex items-center gap-2 shadow-xs max-w-[165px] sm:max-w-[230px] select-none"
                  >
                    <Stethoscope size={17} className="shrink-0" />
                    <span className="text-xs font-black truncate leading-none">
                      {doctorFilterLabel}
                    </span>
                  </div>
                );
              }

              return (
                <div
                  ref={docFilterMenuRef}
                  dir="ltr"
                  className="relative shrink-0 z-[75] self-start md:self-center"
                >
                  <button
                    type="button"
                    onClick={() => setIsDocFilterMenuPinned((prev) => !prev)}
                    title={
                      selectedDoctor
                        ? `Médecin affiché : ${doctorFilterLabel}`
                        : `Affichage : ${doctorFilterLabel}`
                    }
                    aria-label="Filtrer par médecin"
                    aria-expanded={isDocFilterMenuPinned}
                    style={selectedDoctor ? { backgroundColor: selectedDocTheme?.buttonBgHex || themePalette.waitingGearHex } : undefined}
                    className={`relative h-10 sm:h-11 px-2.5 sm:px-3.5 rounded-xl border flex items-center gap-2 transition-all duration-200 shadow-xs cursor-pointer active:scale-95 max-w-[165px] sm:max-w-[230px] ${
                      selectedDoctor
                        ? 'text-white border-transparent ring-2 ring-sky-300/70'
                        : 'bg-white/90 border-slate-300 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                    }`}
                  >
                    <Stethoscope size={17} className="shrink-0" />
                    <span className="text-xs font-black truncate leading-none">
                      {doctorFilterLabel}
                    </span>
                    <ChevronDown
                      size={13}
                      className={`shrink-0 opacity-80 transition-transform duration-150 ${isDocFilterMenuPinned ? 'rotate-180' : ''}`}
                    />
                    {selectedDoctor && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-white shadow-xs" />
                    )}
                  </button>

                  {/* Menu déroulant au clic */}
                  <div
                    style={{ backgroundColor: themePalette.historySummaryBgHex }}
                    className={`absolute left-0 top-full mt-2 w-[250px] sm:w-[275px] ${themePalette.historySummaryBgClass} backdrop-blur-xl border ${themePalette.tableHeadBorderClass} rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] p-3 ${themePalette.odontogramDetailText} ring-1 ring-white/80 transition-all duration-150 z-[90] ${
                      isDocFilterMenuPinned
                        ? 'opacity-100 pointer-events-auto translate-y-0 visible'
                        : 'opacity-0 pointer-events-none -translate-y-1.5 invisible'
                    }`}
                  >
                    <div className="px-1 pb-2 mb-2 border-b border-slate-300/60 text-[10px] font-black uppercase tracking-wider text-slate-600">
                      Affichage uniquement
                    </div>
                    {/* Option : Tout afficher */}
                    <button
                      type="button"
                      onClick={() => applyDoctorViewFilter(null)}
                      className={`w-full rounded-xl px-2.5 py-2 border transition-all mb-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                        !selectedDoctor
                          ? 'bg-white/95 border-slate-300 shadow-xs'
                          : 'bg-white/75 border-white/80 hover:bg-white/95'
                      }`}
                    >
                      <span className="text-xs font-black text-slate-900 flex items-center gap-2 truncate">
                        <Users size={14} className="text-slate-600 shrink-0" />
                        <span className="truncate">Tout afficher</span>
                      </span>
                      {!selectedDoctor && (
                        <Check size={13} className="text-slate-700 shrink-0 stroke-[3]" />
                      )}
                    </button>

                    {/* Liste des médecins enregistrés (en mode médecin : uniquement le médecin principal ; en mode infirmière : tous les médecins) */}
                    {(() => {
                      const principalDoctorName =
                        currentDoctor?.name?.trim() ||
                        currentUser?.trim() ||
                        doctorOptions.find((d) => d.isPrimary)?.name ||
                        doctorOptions[0]?.name ||
                        settings?.clinicDoctorName?.trim() ||
                        'admin';
                      const displayedDoctorMenuOptions =
                        role === 'doctor'
                          ? (() => {
                              const matched = doctorOptions.filter((doc) =>
                                logic.matchesDoctorFilter(doc.name, principalDoctorName)
                              );
                              if (matched.length > 0) return matched;
                              const primaryOpt =
                                doctorOptions.find((doc) => doc.isPrimary) || doctorOptions[0];
                              return primaryOpt
                                ? [primaryOpt]
                                : [{ id: 'principal-doctor', name: principalDoctorName, visible: true, isPrimary: true }];
                            })()
                          : doctorOptions;

                      return (
                        <div className="flex flex-col gap-2 max-h-[290px] overflow-y-auto pr-0.5 custom-scrollbar">
                          {displayedDoctorMenuOptions.length === 0 ? (
                            <div className="py-3 text-center text-[11px] font-bold text-slate-600">
                              Aucun médecin enregistré
                            </div>
                          ) : (
                            displayedDoctorMenuOptions.map((doc, idx) => {
                              const docTheme = getDoctorColorTheme(doc.name, idx);
                              const isSelectedDoc = logic.matchesDoctorFilter(selectedDoctor, doc.name);
                              return (
                                <button
                                  key={doc.id || doc.name}
                                  type="button"
                                  onClick={() => applyDoctorViewFilter(doc.name)}
                                  className={`w-full rounded-xl px-2.5 py-2 border transition-all flex items-center justify-between gap-2 text-left cursor-pointer ${
                                    isSelectedDoc ? docTheme.cardSelected : docTheme.cardIdle
                                  }`}
                                >
                                  <span className={`text-xs font-black flex items-center gap-2 truncate ${docTheme.titleText}`}>
                                    <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 shadow-xs ${docTheme.iconBg}`}>
                                      <Stethoscope size={12} className="shrink-0" />
                                    </span>
                                    <span className="truncate">{doc.name}</span>
                                  </span>
                                  {isSelectedDoc && (
                                    <Check size={14} className={`${docTheme.checkText} shrink-0 stroke-[3]`} />
                                  )}
                                </button>
                              );
                            })
                          )}
                        </div>
                      );
                    })()}
                  </div>
                </div>
              );
            })()}
          <div className="flex flex-wrap md:flex-nowrap items-center gap-1.5 sm:gap-3 md:overflow-x-auto no-scrollbar flex-1 min-w-0">
            {/* MOBILE CAROUSEL FILTER SWITCHER (< md) */}
            {(() => {
              const waitingCount = (allPatients || patients).filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr) && (!selectedDoctor || logic.matchesDoctorFilter(p.doctor, selectedDoctor))).length;
              const mobileTabs: Array<{
                key: 'waiting' | 'appointments' | 'tomorrow' | 'all';
                label: string;
                count: number;
                icon: React.ReactNode;
                activeBgClass: string;
                badgeClass: string;
              }> = [
                {
                  key: 'waiting',
                  label: t.waitingRoom || (lang === 'ar' ? 'قاعة الانتظار' : (lang === 'en' ? 'Waiting Room' : "Salle d'attente")),
                  count: waitingCount,
                  icon: <Clock size={14} className="text-white shrink-0" />,
                  activeBgClass: 'bg-blue-600 text-white',
                  badgeClass: 'bg-white/20 text-white',
                },
                {
                  key: 'appointments',
                  label: t.todayAppts || (lang === 'ar' ? 'مواعيد اليوم' : (lang === 'en' ? "Today's Appts" : "RDV Aujourd'hui")),
                  count: todayAppointmentsCount,
                  icon: <Calendar size={14} className="text-white shrink-0" />,
                  activeBgClass: 'bg-emerald-600 text-white',
                  badgeClass: 'bg-white/20 text-white',
                },
                {
                  key: 'tomorrow',
                  label: t.tomorrowAppts || (lang === 'ar' ? 'مواعيد الغد' : (lang === 'en' ? "Tomorrow's Appts" : 'RDV Demain')),
                  count: tomorrowAppointmentsCount,
                  icon: <Calendar size={14} className="text-white shrink-0" />,
                  activeBgClass: 'bg-purple-600 text-white',
                  badgeClass: 'bg-white/20 text-white',
                },
                {
                  key: 'all',
                  label: t.all || (lang === 'ar' ? 'السجل' : (lang === 'en' ? 'History' : "Historique d'aujourd'hui")),
                  count: todayPatientsCount,
                  icon: <History size={14} className="text-slate-950 shrink-0" />,
                  activeBgClass: 'bg-yellow-400 text-slate-950',
                  badgeClass: 'bg-slate-950/15 text-slate-950',
                },
              ];
              const currentIdx = Math.max(0, mobileTabs.findIndex(item => item.key === activeFilter));
              const currentTab = mobileTabs[currentIdx];

              return (
                <div className="flex md:hidden flex-col gap-1 flex-1 min-w-0">
                  <div
                    dir="ltr"
                    className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded-xl border border-slate-300/80 w-full min-w-0 touch-pan-y"
                  >
                    <button
                      type="button"
                      onClick={() => switchMobileTab(-1)}
                      aria-label="Onglet précédent"
                      className="w-8 h-9 shrink-0 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300/80 shadow-2xs flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronLeft size={16} className="stroke-[2.5]" />
                    </button>

                    <div className={`flex-1 min-w-0 h-9 px-2 flex items-center justify-center gap-1.5 rounded-lg shadow-xs font-black select-none transition-colors ${currentTab.activeBgClass}`}>
                      {currentTab.icon}
                      <span className="text-[11.5px] sm:text-xs truncate">{currentTab.label}</span>
                      <span className={`text-[11px] font-black px-1.5 py-0.5 rounded-md min-w-[20px] text-center leading-none shrink-0 ${currentTab.badgeClass}`}>
                        {currentTab.count}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => switchMobileTab(1)}
                      aria-label="Onglet suivant"
                      className="w-8 h-9 shrink-0 rounded-lg bg-white hover:bg-slate-50 text-slate-700 border border-slate-300/80 shadow-2xs flex items-center justify-center active:scale-95 transition-all cursor-pointer"
                    >
                      <ChevronRight size={16} className="stroke-[2.5]" />
                    </button>
                  </div>
                  <div dir="ltr" className="flex items-center justify-center gap-1.5 pt-0.5" aria-hidden="true">
                    {mobileTabs.map((tab, idx) => (
                      <button
                        key={tab.key}
                        type="button"
                        onClick={() => {
                          if (tab.key === 'all') setHistoryDateStr(null);
                          onFilterChange?.(tab.key);
                        }}
                        aria-label={tab.label}
                        className={`h-1.5 rounded-full transition-all duration-200 ${
                          idx === currentIdx
                            ? themePalette.waitingDotActive
                            : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* DESKTOP BARRE DE FILTRES UNIFIÉE & HARMONISÉE (md+) */}
            <div className="hidden md:flex items-center gap-1.5 bg-white/85 backdrop-blur-sm p-1 rounded-xl border border-slate-300 shadow-xs shrink-0">
            {/* 1. HISTORIQUE D'AUJOURD'HUI (Gauche sur desktop) */}
            <button 
              type="button"
              onClick={() => {
                setHistoryDateStr(null);
                onFilterChange?.('all');
              }}
              className={`h-9 px-3 sm:px-3.5 flex items-center gap-2 rounded-lg transition-all whitespace-nowrap cursor-pointer order-last md:order-first ${
                activeFilter === 'all' 
                  ? 'bg-yellow-400 text-slate-950 shadow-xs font-black' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80 font-bold'
              }`}
            >
              <History size={14} className={activeFilter === 'all' ? 'text-slate-950' : 'text-slate-500'} />
              <span className="text-xs">{t.all || (lang === 'ar' ? 'السجل' : (lang === 'en' ? 'History' : "Historique d'aujourd'hui"))}</span>
              <span className={`text-[11px] font-black px-1.5 py-0.5 rounded-md min-w-[20px] text-center leading-none ${
                activeFilter === 'all' ? 'bg-slate-950/15 text-slate-950' : 'bg-white text-slate-700 border border-slate-300/80 shadow-2xs'
              }`}>
                {todayPatientsCount}
              </span>
            </button>

            {/* 2. SALLE D'ATTENTE */}
            <button 
              type="button"
              onClick={() => onFilterChange?.('waiting')}
              className={`h-9 px-3 sm:px-3.5 flex items-center gap-2 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeFilter === 'waiting' 
                  ? themePalette.waitingTabActive
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80 font-bold'
              }`}
            >
              <Clock size={14} className={activeFilter === 'waiting' ? 'text-white' : 'text-slate-500'} />
              <span className="text-xs">{t.waitingRoom || (lang === 'ar' ? 'قاعة الانتظار' : (lang === 'en' ? 'Waiting Room' : "Salle d'attente"))}</span>
              <span className={`text-[11px] font-black px-1.5 py-0.5 rounded-md min-w-[20px] text-center leading-none ${
                activeFilter === 'waiting' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-300/80 shadow-2xs'
              }`}>
                {(allPatients || patients).filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr) && (!selectedDoctor || logic.matchesDoctorFilter(p.doctor, selectedDoctor))).length}
              </span>
            </button>

            {/* 3. RDV AUJOURD'HUI */}
            <button 
              type="button"
              onClick={() => onFilterChange?.('appointments')}
              className={`h-9 px-3 sm:px-3.5 flex items-center gap-2 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeFilter === 'appointments' 
                  ? 'bg-emerald-600 text-white shadow-xs font-black' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80 font-bold'
              }`}
            >
              <Calendar size={14} className={activeFilter === 'appointments' ? 'text-white' : 'text-slate-500'} />
              <span className="text-xs">{t.todayAppts || (lang === 'ar' ? 'مواعيد اليوم' : (lang === 'en' ? "Today's Appts" : "RDV Aujourd'hui"))}</span>
              <span className={`text-[11px] font-black px-1.5 py-0.5 rounded-md min-w-[20px] text-center leading-none ${
                activeFilter === 'appointments' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-300/80 shadow-2xs'
              }`}>
                {todayAppointmentsCount}
              </span>
            </button>

            {/* 4. RDV DEMAIN */}
            <button 
              type="button"
              onClick={() => onFilterChange?.('tomorrow')}
              className={`h-9 px-3 sm:px-3.5 flex items-center gap-2 rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeFilter === 'tomorrow' 
                  ? 'bg-purple-600 text-white shadow-xs font-black' 
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/80 font-bold'
              }`}
            >
              <Calendar size={14} className={activeFilter === 'tomorrow' ? 'text-white' : 'text-slate-500'} />
              <span className="text-xs">{t.tomorrowAppts || (lang === 'ar' ? 'مواعيد الغد' : (lang === 'en' ? "Tomorrow's Appts" : 'RDV Demain'))}</span>
              <span className={`text-[11px] font-black px-1.5 py-0.5 rounded-md min-w-[20px] text-center leading-none ${
                activeFilter === 'tomorrow' ? 'bg-white/20 text-white' : 'bg-white text-slate-700 border border-slate-300/80 shadow-2xs'
              }`}>
                {tomorrowAppointmentsCount}
              </span>
            </button>

          </div>

          {/* Action Icons (Settings & Report) */}
          <div className="flex items-center gap-1.5 sm:gap-2 ml-auto shrink-0">
            {role === 'doctor' && (activeFilter === 'all' || activeFilter === 'appointments' || activeFilter === 'tomorrow' || activeFilter === 'waiting') && (
              <div className="hidden md:flex items-center gap-1.5 shrink-0">
                {/* Bouton Tél : Uniquement dans RDV d'aujourd'hui et RDV de demain */}
                {(activeFilter === 'appointments' || activeFilter === 'tomorrow') && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleTogglePhone();
                    }}
                    className={`h-9 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl border text-xs font-bold transition-all shadow-xs cursor-pointer select-none active:scale-95 ${
                      isPhoneVisible 
                        ? themePalette.waitingPhoneActive
                        : 'bg-white border-slate-300 text-slate-600 hover:text-blue-600 hover:border-blue-300'
                    }`}
                    title={isPhoneVisible ? (t.hidePhoneTooltip || (lang === 'ar' ? 'إخفاء رقم الهاتف' : 'Masquer le numéro de téléphone')) : (t.showPhoneTooltip || (lang === 'ar' ? 'إظهار رقم الهاتف' : 'Afficher le numéro de téléphone'))}
                  >
                    <Phone size={13} className={isPhoneVisible ? "text-white" : "text-slate-500"} />
                    <span className="hidden sm:inline text-[11px] font-black uppercase tracking-tight">
                      {isPhoneVisible ? (t.phoneVisible || (lang === 'ar' ? 'الهاتف ظاهر' : 'Tél visible')) : (t.phoneHidden || (lang === 'ar' ? 'الهاتف مخفي' : 'Tél masqué'))}
                    </span>
                  </button>
                )}

                {/* Bouton Appel : Uniquement dans la Salle d'attente */}
                {activeFilter === 'waiting' && (
                  <button
                    id="waiting-room-call-toggle"
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleToggleCall();
                    }}
                    aria-pressed={isCallVisible}
                    aria-label={isCallVisible ? (t.hideCallTooltip || (lang === 'ar' ? 'إخفاء زر وعمود النداء' : 'Masquer le bouton et colonne Appel')) : (t.showCallTooltip || (lang === 'ar' ? 'إظهار زر وعمود النداء' : 'Afficher le bouton et colonne Appel'))}
                    className={`h-9 w-9 flex items-center justify-center rounded-xl border transition-all shadow-xs cursor-pointer select-none active:scale-95 shrink-0 ${
                      isCallVisible 
                        ? 'bg-amber-500 border-amber-500 text-white shadow-sm hover:bg-amber-600' 
                        : 'bg-white border-slate-300 text-slate-600 hover:text-amber-600 hover:border-amber-300'
                    }`}
                    title={isCallVisible ? (t.hideCallTooltip || (lang === 'ar' ? 'إخفاء زر وعمود النداء' : 'Masquer le bouton et colonne Appel')) : (t.showCallTooltip || (lang === 'ar' ? 'إظهار زر وعمود النداء' : 'Afficher le bouton et colonne Appel'))}
                  >
                    <Bell size={16} className={isCallVisible ? "text-white stroke-[2.2]" : "text-amber-500 stroke-[2.2]"} />
                  </button>
                )}
              </div>
            )}
            {role === 'nurse' && (
              <div className="relative" ref={reportButtonRef}>
                <button 
                  onClick={() => setShowReportMenu(!showReportMenu)}
                  className={`w-8 h-8 sm:w-10 sm:h-10 flex items-center justify-center rounded-xl sm:rounded-2xl bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-all shadow-sm`}
                >
                  <MessageCircle size={16} className="sm:w-5 sm:h-5" />
                </button>
                <AnimatePresence>
                  {showReportMenu && (
                    <>
                      <div className="fixed inset-0 z-[100]" onClick={() => setShowReportMenu(false)} />
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95, y: 10 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95, y: 10 }}
                        className="absolute right-0 top-full mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 z-[110]"
                      >
                         <button onClick={() => handleSendWaitingRoomReport('whatsapp')} className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-emerald-600 hover:bg-emerald-50 transition-all mb-1">
                          <span>WhatsApp</span>
                          <MessageSquare size={14} />
                        </button>
                        <button onClick={() => handleSendWaitingRoomReport('sms')} className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest text-blue-600 hover:bg-blue-50 transition-all mb-1">
                          <span>SMS</span>
                          <FileText size={14} />
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            )}
            {activeFilter === 'all' && (
              <div className="hidden md:flex items-center shrink-0">
                <div
                  ref={historyDateNavRef}
                  tabIndex={-1}
                  dir="ltr"
                  onFocus={() => setIsHistoryDateKbActive(true)}
                  className={`h-9 px-1 rounded-xl bg-white border shadow-xs inline-flex items-center gap-0.5 shrink-0 select-none outline-none transition-all ${
                    isHistoryDateKbActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-300'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setIsHistoryDateKbActive(true);
                      shiftHistoryDate(-1);
                    }}
                    title="Jour précédent (←)"
                    aria-label="Jour précédent"
                    className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 active:scale-95 transition-all shrink-0 cursor-pointer focus:outline-none"
                  >
                    <ChevronLeft size={15} className="stroke-[2.5]" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHistoryDateKbActive(true);
                      if (!isViewingHistoryToday) setHistoryDateStr(null);
                    }}
                    title={isViewingHistoryToday ? undefined : ui.waitingRoomKpi.returnToToday}
                    className={`w-[132px] sm:w-[164px] h-7 px-1.5 rounded-lg flex items-center justify-center gap-1.5 shrink-0 text-center transition-colors focus:outline-none ${
                      isViewingHistoryToday
                        ? 'text-slate-800 cursor-default'
                        : 'text-blue-700 bg-blue-50/80 hover:bg-blue-100 cursor-pointer'
                    }`}
                  >
                    <Calendar size={13} className={`shrink-0 ${isViewingHistoryToday ? 'text-blue-600' : 'text-blue-700'}`} />
                    <span className="text-xs sm:text-[13px] font-black tracking-tight whitespace-nowrap truncate">
                      {formatHistoryDateLabel(activeHistoryDateStr)}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsHistoryDateKbActive(true);
                      if (!isViewingHistoryToday) shiftHistoryDate(1);
                    }}
                    aria-disabled={isViewingHistoryToday}
                    title={isViewingHistoryToday ? undefined : `${ui.waitingRoomKpi.nextDay} (→)`}
                    aria-label={ui.waitingRoomKpi.nextDay}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all focus:outline-none ${
                      isViewingHistoryToday
                        ? 'text-slate-300 cursor-not-allowed opacity-50'
                        : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50 active:scale-95 cursor-pointer'
                    }`}
                  >
                    <ChevronRight size={15} className="stroke-[2.5]" />
                  </button>
                </div>
              </div>
            )}
            {/* Bouton bascule Tableau classique / compact aligné à l'extrême droite */}
            {role === 'doctor' && (activeFilter === 'all' || activeFilter === 'appointments' || activeFilter === 'tomorrow' || activeFilter === 'waiting') && (
              <button
                id="waiting-room-compact-toggle"
                data-testid="toggle-waiting-room-compact"
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleToggleCompactTableView();
                }}
                aria-pressed={isCompactTableView}
                aria-label={isCompactTableView ? 'Passer en tableau classique' : 'Passer en tableau compact'}
                title={isCompactTableView ? 'Passer en tableau classique' : 'Passer en tableau compact'}
                className={`hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all shadow-xs cursor-pointer select-none active:scale-95 ${
                  isCompactTableView
                    ? 'bg-cyan-700 border-cyan-700 text-white hover:bg-cyan-800 shadow-sm'
                    : 'bg-white border-slate-300 text-slate-600 hover:text-cyan-700 hover:border-cyan-300 hover:bg-cyan-50/60'
                }`}
              >
                <Rows3 size={16} className="stroke-[2.2]" />
              </button>
            )}
          </div>

          {activeFilter === 'all' && (
            <div className="flex md:hidden w-full justify-center pt-0.5">
              <div
                dir="ltr"
                className={`h-9 px-1 rounded-xl bg-white border shadow-xs inline-flex items-center gap-0.5 shrink-0 select-none outline-none transition-all ${
                  isHistoryDateKbActive ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-300'
                }`}
              >
                <button
                  type="button"
                  onClick={() => {
                    setIsHistoryDateKbActive(true);
                    shiftHistoryDate(-1);
                  }}
                  title="Jour précédent (←)"
                  aria-label="Jour précédent"
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 active:scale-95 transition-all shrink-0 cursor-pointer focus:outline-none"
                >
                  <ChevronLeft size={15} className="stroke-[2.5]" />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsHistoryDateKbActive(true);
                    if (!isViewingHistoryToday) setHistoryDateStr(null);
                  }}
                  title={isViewingHistoryToday ? undefined : ui.waitingRoomKpi.returnToToday}
                  className={`w-[148px] h-7 px-1.5 rounded-lg flex items-center justify-center gap-1.5 shrink-0 text-center transition-colors focus:outline-none ${
                    isViewingHistoryToday
                      ? 'text-slate-800 cursor-default'
                      : 'text-blue-700 bg-blue-50/80 hover:bg-blue-100 cursor-pointer'
                  }`}
                >
                  <Calendar size={13} className={`shrink-0 ${isViewingHistoryToday ? 'text-blue-600' : 'text-blue-700'}`} />
                  <span className="text-xs font-black tracking-tight whitespace-nowrap truncate">
                    {formatHistoryDateLabel(activeHistoryDateStr)}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsHistoryDateKbActive(true);
                    if (!isViewingHistoryToday) shiftHistoryDate(1);
                  }}
                  aria-disabled={isViewingHistoryToday}
                  title={isViewingHistoryToday ? undefined : `${ui.waitingRoomKpi.nextDay} (→)`}
                  aria-label={ui.waitingRoomKpi.nextDay}
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-all focus:outline-none ${
                    isViewingHistoryToday
                      ? 'text-slate-300 cursor-not-allowed opacity-50'
                      : 'text-slate-600 hover:text-blue-600 hover:bg-blue-50 active:scale-95 cursor-pointer'
                  }`}
                >
                  <ChevronRight size={15} className="stroke-[2.5]" />
                </button>
              </div>
            </div>
          )}
        </div>
        </div>
    </div>

      <div 
        className={`w-full max-w-full bg-white rounded-xl sm:rounded-2xl border ${
          isCompactTableView
            ? 'border-slate-200/90'
            : activeTableColor.outerBorderClass
        } shadow-sm transition-all duration-200 flex flex-col ${
          isCompactTableView && (statusDropdownPatientId || appointmentDropdownPatientId || checkInDoctorPatientId || activeNoteId)
            ? 'relative z-[50] overflow-visible'
            : 'overflow-hidden'
        }`}
      >
      {/* UNIFIED TABLE VIEW (Mobile & Desktop, Classic & Compact) */}
      <div
        ref={tableScrollWrapperRef}
        data-testid={isCompactTableView ? 'waiting-room-compact-table' : 'waiting-room-classic-table'}
        style={swipeDragX !== 0 ? { transform: `translateX(${swipeDragX}px)` } : undefined}
        className={`block w-full ${
          isCompactTableView && (statusDropdownPatientId || appointmentDropdownPatientId || checkInDoctorPatientId || activeNoteId)
            ? 'overflow-visible'
            : activeFilter !== 'all'
            ? 'overflow-x-hidden md:overflow-x-auto touch-pan-y'
            : 'overflow-x-auto'
        } ${isCompactTableView ? 'min-h-0' : 'min-h-[320px] md:min-h-[440px]'} bg-white ${swipeDragX !== 0 ? 'transition-none' : 'transition-colors duration-200'} pb-0 ${
          swipeAnim
            ? swipeAnim.dir === 1
              ? 'animate-mobile-swipe-next md:animate-none'
              : 'animate-mobile-swipe-prev md:animate-none'
            : ''
        }`}
      >
        <table className={`w-full border-collapse text-left ${isCompactTableView ? 'text-xs' : 'md:min-w-[980px]'} ${activeFilter !== 'all' && !isCompactTableView ? 'table-fixed md:table-auto' : ''}`}>
          <thead 
            className={`${thBgClass} text-white ${isCompactTableView ? 'text-[11px] font-extrabold tracking-wider shadow-sm' : 'text-[9.5px] sm:text-[10.5px] md:text-[11px] font-black tracking-tight md:tracking-wider shadow-md'} uppercase border-b-2 ${thBorderClass} sticky top-0 z-20`}
          >
            <tr className={`${isCompactTableView ? '' : 'h-9 sm:h-11 md:h-12 '}${thBgClass}`}>
              {(activeFilter === 'appointments' || activeFilter === 'tomorrow') ? (
                <>
                  {settings?.interfaceConfig?.waitingRoom?.showClock !== false && (
                    <th className={`${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-left w-[150px]' : 'w-[19%] sm:w-[17%] px-1 sm:px-2 md:px-4 py-2 md:py-3.5 font-black md:w-40 md:min-w-[120px] text-center tracking-tight text-[8.5px] sm:text-[10px] md:text-[11px]'} border-r border-white/15 text-white whitespace-nowrap`}>
                      <div className={`flex items-center ${isCompactTableView ? 'justify-start' : 'justify-center gap-1 md:gap-1.5'} min-w-0`}>
                        {!isCompactTableView && <Clock size={11} className="hidden md:block text-sky-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span className="truncate">{lang === 'ar' ? 'وقت الموعد' : (lang === 'en' ? 'APPT TIME' : 'HEURE RDV')}</span>
                      </div>
                    </th>
                  )}
                </>
              ) : (
                settings?.interfaceConfig?.waitingRoom?.showClock !== false && (
                  <th className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${thBgClass} ${isCompactTableView ? `px-3.5 py-2.5 font-extrabold tracking-wider ${activeFilter === 'all' ? 'w-[70px] text-center' : 'w-[150px] text-left'}` : `px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black ${activeFilter === 'all' ? 'md:w-32 md:min-w-[100px]' : 'md:w-40 md:min-w-[120px]'} text-center tracking-tight`} border-r border-white/15 text-white whitespace-nowrap`}>
                    <div className={`flex items-center ${isCompactTableView && activeFilter !== 'all' ? 'justify-start' : 'justify-center gap-1 md:gap-1.5'} whitespace-nowrap`}>
                      {activeFilter === 'all' ? (
                        <>
                          {!isCompactTableView && <span className="hidden md:inline text-sky-300 font-black text-[10px] md:text-xs">#</span>}
                          <span className="whitespace-nowrap">N°</span>
                        </>
                      ) : activeFilter === 'waiting' ? (
                        <>
                          {!isCompactTableView && <Calendar size={11} className="text-sky-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                          <span className="whitespace-nowrap">{lang === 'ar' ? 'الموعد' : lang === 'en' ? 'APPOINTMENT' : 'RENDEZ-VOUS'}</span>
                        </>
                      ) : (
                        <>
                          {!isCompactTableView && <Clock size={11} className="text-sky-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                          <span className="whitespace-nowrap">{isLargeDisplay ? t.time : t.time}</span>
                        </>
                      )}
                    </div>
                  </th>
                )
              )}

              {activeFilter !== 'appointments' && activeFilter !== 'tomorrow' && activeFilter !== 'all' && (
                <>
                  {settings?.interfaceConfig?.waitingRoom?.showWaitDuration !== false && (
                    <th className={`${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-left w-[120px]' : `${activeFilter === 'waiting' ? 'w-[19%] sm:w-[17%] px-1 sm:px-2 text-[9px] sm:text-[10.5px] md:text-[11px]' : 'px-1.5 sm:px-2.5'} md:px-3 py-2 md:py-3.5 font-black md:w-44 md:min-w-[130px] text-center tracking-tight`} border-r border-white/15 text-white whitespace-nowrap`}>
                      <div className={`flex items-center ${isCompactTableView ? 'justify-start' : 'justify-center gap-1 md:gap-1.5'} whitespace-nowrap`}>
                        {!isCompactTableView && <Clock size={11} className="hidden md:block text-amber-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span className="whitespace-nowrap">{lang === 'ar' ? 'مدة الانتظار' : (lang === 'en' ? 'WAITING TIME' : 'ATTENTE')}</span>
                      </div>
                    </th>
                  )}
                </>
              )}

              <th className={`${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider min-w-[200px]' : `${activeFilter === 'waiting' || activeFilter === 'appointments' || activeFilter === 'tomorrow' ? 'w-[32%] sm:w-[33%] px-1.5 sm:px-2.5' : 'px-2 sm:px-3'} md:px-4 py-2 md:py-3.5 font-black ${activeFilter === 'all' ? 'md:w-80 md:min-w-[220px]' : (activeFilter === 'appointments' || activeFilter === 'tomorrow') ? 'md:w-80 md:min-w-[220px]' : 'md:w-[32%] md:min-w-[220px]'} tracking-tight`} border-r border-white/15 ${lang === 'ar' ? 'text-right' : 'text-left'} text-white`}>
                <div className={`flex items-center ${isCompactTableView ? 'justify-start gap-2' : `${lang === 'ar' ? 'justify-start pr-1 md:pr-3' : 'justify-start pl-0.5 md:pl-3'} gap-1.5 md:gap-2`} min-w-0`}>
                  <div className={`${selectedDoctor ? 'hidden md:flex' : 'flex'} items-center gap-1 md:gap-1.5 shrink-0`}>
                    {!isCompactTableView && <User size={11} className="hidden md:block text-blue-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                    <span className="whitespace-nowrap">{t.patient}</span>
                  </div>
                  {selectedDoctor && (() => {
                    const headerDoctorTheme = getDoctorColorTheme(selectedDoctor);
                    const matchedDoc = doctorOptions.find((doc) => logic.matchesDoctorFilter(doc.name, selectedDoctor));
                    const displayDocName = matchedDoc?.name || selectedDoctor;
                    return (
                      <span className={`inline-flex items-center gap-1 ${isCompactTableView ? 'px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none shadow-2xs' : 'px-1.5 sm:px-2 py-0.5 rounded-lg text-[10px] sm:text-[11px] font-black leading-tight shadow-xs'} border normal-case tracking-normal max-w-full min-w-0 truncate ${headerDoctorTheme.badgeClass}`}>
                        <Stethoscope size={isCompactTableView ? 9 : 10} className={`${headerDoctorTheme.badgeIconClass} shrink-0`} />
                        <span className="truncate">{displayDocName}</span>
                      </span>
                    );
                  })()}
                </div>
              </th>

              {/* ACTE RÉALISÉ in Tout */}
              {activeFilter === 'all' && (
                <th className={`${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider' : 'px-2 sm:px-3 md:px-4 py-2 md:py-3.5 font-black md:w-auto md:min-w-[220px] tracking-tight'} border-r border-white/15 ${lang === 'ar' ? 'text-right' : 'text-left'} text-white`}>
                  <div className={`flex items-center ${isCompactTableView ? 'justify-start' : `${lang === 'ar' ? 'justify-start pr-1 md:pr-3' : 'justify-start pl-0.5 md:pl-3'} gap-1 md:gap-1.5`}`}>
                    {!isCompactTableView && <Activity size={11} className="hidden md:block text-purple-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                    <span>{ui.waitingRoomKpi.treatmentPerformed}</span>
                  </div>
                </th>
              )}

              {settings?.interfaceConfig?.waitingRoom?.showReason !== false && (
                <th className={`${thBgClass} ${isCompactTableView ? `px-3.5 py-2.5 font-extrabold tracking-wider border-r last:border-r-0 ${activeFilter === 'all' ? 'text-center w-[150px]' : lang === 'ar' ? 'text-right' : 'text-left'}` : `${activeFilter === 'waiting' || activeFilter === 'appointments' || activeFilter === 'tomorrow' ? 'w-[49%] sm:w-[50%] px-1.5 sm:px-2 border-r-0 md:border-r' : 'px-1.5 sm:px-2.5 border-r'} md:px-4 py-2 md:py-3.5 font-black ${activeFilter === 'all' ? 'md:w-44 md:min-w-[140px] text-center' : `md:w-[28%] md:min-w-[190px] ${lang === 'ar' ? 'text-right' : 'text-left'}`} tracking-tight`} border-white/15 text-white`}>
                  <div className={`flex items-center ${activeFilter === 'all' ? 'justify-center' : (isCompactTableView ? 'justify-start' : (lang === 'ar' ? 'justify-start pr-1 md:pr-3' : 'justify-start pl-0.5 md:pl-3'))} gap-1 md:gap-1.5 min-w-0`}>
                    {activeFilter === 'all' ? (
                      <>
                        {!isCompactTableView && <Wallet size={11} className="hidden md:block text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{lang === 'ar' ? 'المدفوع' : (lang === 'en' ? 'PAID' : 'PAYÉ')}</span>
                      </>
                    ) : (
                      <>
                        {!isCompactTableView && <FileText size={11} className="hidden md:block text-indigo-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span className={isCompactTableView ? 'truncate' : 'truncate text-[8.5px] sm:text-[10px] md:text-[11px]'}>{t.reason}</span>
                      </>
                    )}
                  </div>
                </th>
              )}

              {activeFilter === 'all' ? (
                <th className={`${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[150px]' : 'px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black text-center md:w-44 md:min-w-[130px] tracking-tight'} text-white whitespace-nowrap`}>
                  <div className="flex items-center justify-center gap-1 md:gap-1.5">
                    {!isCompactTableView && <CheckCircle2 size={11} className="hidden md:block text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                    <span>{lang === 'ar' ? 'الحالة' : (lang === 'en' ? 'STATUS' : 'STATUT')}</span>
                  </div>
                </th>
              ) : activeFilter === 'appointments' ? (
                <>
                  {isPhoneVisible && (
                    <th className={`hidden md:table-cell ${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[150px]' : 'px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black md:w-52 md:min-w-[140px] text-center tracking-tight'} border-r border-white/15 text-white whitespace-nowrap`}>
                      <div className="flex items-center justify-center gap-1 md:gap-1.5">
                        {!isCompactTableView && <Phone size={11} className="text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{t.phone}</span>
                      </div>
                    </th>
                  )}
                  {role !== 'doctor' && (
                    <th className={`hidden md:table-cell ${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[110px]' : 'px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black md:w-32 md:min-w-[100px] text-center tracking-tight'} border-r border-white/15 text-white whitespace-nowrap`}>
                      <div className="flex items-center justify-center gap-1 md:gap-1.5">
                        {!isCompactTableView && <UserCheck size={11} className="text-teal-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{t.present}</span>
                      </div>
                    </th>
                  )}
                  <th className={`hidden md:table-cell ${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[155px]' : 'px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black border-r border-white/15 md:w-44 md:min-w-[130px] text-center tracking-tight'} text-white whitespace-nowrap`}>
                    <div className="flex items-center justify-center gap-1 md:gap-1.5">
                      {!isCompactTableView && <CheckCircle2 size={11} className="text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                      <span>{t.appointmentStatus}</span>
                    </div>
                  </th>
                </>
              ) : activeFilter === 'tomorrow' ? (
                <>
                  {isPhoneVisible && (
                    <th className={`hidden md:table-cell ${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[155px]' : 'px-1.5 sm:px-2.5 md:px-4 py-2 md:py-3.5 font-black text-center tracking-tight md:w-52 md:min-w-[140px]'} text-white whitespace-nowrap`}>
                      <div className="flex items-center justify-center gap-1 md:gap-1.5">
                        {!isCompactTableView && <Phone size={11} className="text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{t.phone}</span>
                      </div>
                    </th>
                  )}
                </>
              ) : (
                <>
                  {!isLargeDisplay && role === "doctor" && isCallVisible && (
                    <th className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[110px]' : 'px-1.5 sm:px-2.5 md:px-3 py-2 md:py-3.5 font-black text-center md:w-36 md:min-w-[110px] tracking-tight'} border-r border-white/15 text-white whitespace-nowrap`}>
                      <div className="flex items-center justify-center gap-1 md:gap-1.5">
                        {!isCompactTableView && <Bell size={11} className="text-amber-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{lang === 'ar' ? 'نداء' : (lang === 'en' ? 'CALL' : 'APPEL')}</span>
                      </div>
                    </th>
                  )}
                  {settings?.interfaceConfig?.waitingRoom?.showStatus !== false && (
                    <th className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${thBgClass} ${isCompactTableView ? 'px-3.5 py-2.5 font-extrabold tracking-wider text-center w-[125px]' : 'px-1.5 sm:px-2.5 md:px-3 py-2 md:py-3.5 font-black text-center md:w-40 md:min-w-[130px] tracking-tight'} text-white whitespace-nowrap`}>
                      <div className="flex items-center justify-center gap-1 md:gap-1.5">
                        {!isCompactTableView && <CheckCircle2 size={11} className="text-emerald-300 shrink-0 md:w-[13px] md:h-[13px]" />}
                        <span>{lang === 'ar' ? 'الحالة' : (lang === 'en' ? 'STATUS' : 'STATUT')}</span>
                      </div>
                    </th>
                  )}
                </>
              )}
            </tr>
          </thead>
          <tbody className={`${isCompactTableView ? 'divide-y divide-slate-200/90' : 'divide-y divide-slate-300'} bg-white`}>
            {sortedPatients.length === 0 ? (
              <tr>
                <td colSpan={columnCount} className="px-2 sm:px-4 py-8 md:py-12 text-center select-none bg-slate-50/20">
                  <div className="w-full max-w-lg mx-auto flex flex-col items-center justify-center p-5 sm:p-8 md:p-12 bg-white rounded-2xl md:rounded-[2rem] border border-slate-200 shadow-sm my-3 md:my-6">
                    <div className="w-16 h-16 rounded-[1.5rem] bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400 mb-4 shadow-inner animate-pulse">
                      <Users size={28} className="text-slate-400" />
                    </div>
                    <h3 className="text-lg font-black text-slate-800 uppercase tracking-wide">
                      {activeFilter === 'appointments' ? (
                        lang === 'ar' ? 'لا توجد مواعيد اليوم' : (lang === 'en' ? 'No appointments today' : "Aucun rendez-vous aujourd'hui")
                      ) : activeFilter === 'tomorrow' ? (
                        lang === 'ar' ? 'لا توجد مواعيد غداً' : (lang === 'en' ? 'No appointments tomorrow' : 'Aucun rendez-vous demain')
                      ) : activeFilter === 'all' ? (
                        !isViewingHistoryToday ? "Aucun patient ce jour-là" : (lang === 'ar' ? 'لا يوجد مرضى اليوم' : (lang === 'en' ? 'No patients today' : "Aucun patient aujourd'hui"))
                      ) : (
                        lang === 'ar' ? 'قاعة الانتظار فارغة' : (lang === 'en' ? 'Waiting room is empty' : "Salle d'attente vide")
                      )}
                    </h3>
                    <p className="text-xs font-bold text-slate-400 mt-2 max-w-sm leading-relaxed">
                      {activeFilter === 'appointments' ? (
                        lang === 'ar' ? 'لا توجد مواعيد مسجلة لهذا اليوم.' : (lang === 'en' ? 'No appointments recorded for today.' : "Aucun rendez-vous n'est enregistré pour aujourd'hui.")
                      ) : activeFilter === 'tomorrow' ? (
                        lang === 'ar' ? 'لا توجد مواعيد مسجلة ليوم الغد.' : (lang === 'en' ? 'No appointments recorded for tomorrow.' : "Aucun rendez-vous n'est enregistré pour demain.")
                      ) : activeFilter === 'all' ? (
                        !isViewingHistoryToday ? "Aucun patient enregistré, vu ou traité à cette date." : (lang === 'ar' ? 'لا يوجد أي مريض مسجل أو في الانتظار أو معالج لهذا اليوم.' : (lang === 'en' ? 'No patient registered, waiting or treated for today.' : "Aucun patient enregistré, en attente ou traité pour aujourd'hui."))
                      ) : (
                        lang === 'ar' ? 'لا يوجد أي مرضى مسجلين في قاعة الانتظار حالياً.' : (lang === 'en' ? 'No patient currently registered in the waiting room.' : "Aucun patient n'est actuellement enregistré dans la salle d'attente.")
                      )}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              sortedPatients.map((p, index) => {
                const prevPatient = index > 0 ? sortedPatients[index - 1] : null;
                const nextPatient = index < sortedPatients.length - 1 ? sortedPatients[index + 1] : null;
                const prevSortOrder = prevPatient ? (prevPatient as any).sort_order : null;
                const nextSortOrder = nextPatient ? (nextPatient as any).sort_order : null;
                const currentSortOrder = (p as any).sort_order;
                const showHeader = (isLargeDisplay || activeFilter === 'all') && currentSortOrder !== prevSortOrder;
                const showDoctorDivider =
                  shouldGroupByDoctor &&
                  index > 0 &&
                  !showHeader &&
                  getDoctorGroupKey(p.doctor) !== getDoctorGroupKey(prevPatient?.doctor);
                const showPerDoctorHistorySummary =
                  activeFilter === 'all' &&
                  shouldGroupByDoctor &&
                  (!nextPatient ||
                    nextSortOrder !== currentSortOrder ||
                    getDoctorGroupKey(p.doctor) !== getDoctorGroupKey(nextPatient.doctor));

                const headerLabel = currentSortOrder === 1 
                  ? t.waitingRoom
                  : currentSortOrder === 2
                  ? t.todayAppts
                  : currentSortOrder === 3
                  ? t.tomorrowAppts
                  : null;

                const headerColor = currentSortOrder === 1 ? 'bg-blue-600' : currentSortOrder === 2 ? 'bg-emerald-500' : 'bg-purple-500';

                const isFinished = p.status === 'finished';
                const isCalled = p.status === 'called';
                const isWaiting = p.status === 'waiting';
                const isRecalled = Boolean(p.is_recalled);
                const isRecall = (Boolean(p.is_anesthetized) || isRecalled) && isWaiting;
                const anesthesiaStartTime = (p as any).anesthesia_time;
                const anesthesiaDuration = anesthesiaStartTime ? logic.getWaitingDuration(anesthesiaStartTime) : '0m';
                const g = String(p.gender || '').toLowerCase();
                const isFemale = g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f';
                const isSelected = highlightedId === p.id;
                const realId = (p as any).patient_id || p.id;
                const isGlowing = Boolean(
                  glowPatientId &&
                  (String(p.id) === String(glowPatientId) || String(realId) === String(glowPatientId))
                );
                const patientTodayClinicalTreatments = activeFilter === 'appointments'
                  ? (treatments || []).filter(t =>
                      String(t.patientId || (t as any).patient_id) === String(realId) &&
                      !logic.isVersementTreatment(t) &&
                      logic.isTreatmentOnDate(t, todayStr)
                    )
                  : [];
                const hasTreatmentToday = patientTodayClinicalTreatments.length > 0;
                const isTransferred = activeFilter === 'appointments' && (isWaiting || isCalled || isFinished || hasTreatmentToday);
                const strikeClass = isTransferred ? 'line-through decoration-slate-400 opacity-60' : '';

                let rowBg = isFemale ? "hover:bg-pink-50/40" : "hover:bg-blue-50/40";
                if (isFinished) rowBg = "bg-white hover:bg-slate-50";
                else if (isCalled) rowBg = isRecalled ? "bg-purple-50/60 hover:bg-purple-100/60 border-l-4 border-purple-500" : "bg-orange-50/60 hover:bg-orange-100/60 border-l-4 border-orange-500";
                else if (isWaiting) rowBg = isRecall ? "bg-purple-50/40 hover:bg-purple-100/40 border-l-4 border-purple-400" : (isFemale ? "bg-pink-50/40 hover:bg-pink-100/40" : "bg-blue-50/40 hover:bg-blue-100/40");

                const appDropdownKey = `${realId}_${p.appointment_date || activeFilter}_${p.id}`;

                    return (
                      <React.Fragment key={`patient-table-row-${p.id ?? 'p'}-${index}-${(p as any).sort_order ?? ''}`}>
                        {showHeader && headerLabel && (
                          <tr className={`${isCompactTableView ? 'bg-slate-50 border-y border-slate-200/90' : 'bg-slate-100 border-y-2 border-slate-400'}`}>
                            <td colSpan={columnCount} className={isCompactTableView ? 'px-3.5 py-1.5' : 'px-4 py-2.5 border-b border-blue-400'}>
                              <div className="flex items-center gap-2">
                                <div className={`${isCompactTableView ? 'w-2 h-2' : 'w-2.5 h-2.5'} rounded-full ${headerColor}`}></div>
                                <span className={`${isCompactTableView ? 'text-[10.5px] font-extrabold' : 'text-[11px] font-black'} text-slate-800 uppercase tracking-wider leading-none`}>
                                  {headerLabel}
                                </span>
                                <div className="flex-1 h-px bg-slate-200"></div>
                                <span className={`${isCompactTableView ? 'text-[10px] px-2 py-0' : 'text-[10px] px-2.5 py-0.5'} font-bold text-slate-600 bg-white rounded-full border border-slate-300`}>
                                  {sortedPatients.filter(sp => (sp as any).sort_order === currentSortOrder).length}
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}

                        {showDoctorDivider && (
                          <tr aria-hidden="true" className={isCompactTableView ? 'bg-slate-200/80 select-none pointer-events-none' : 'bg-slate-400 select-none pointer-events-none'}>
                            <td colSpan={columnCount} className={isCompactTableView ? 'p-0 h-[3px] bg-slate-300/80' : 'p-0 bg-slate-400 border-y border-slate-500/40'}>
                              {!isCompactTableView && <div className="h-[5px] w-full bg-slate-400" />}
                            </td>
                          </tr>
                        )}

                        <tr 
                          data-glow-patient-row={isGlowing ? String(glowPatientId) : undefined}
                          style={isCompactTableView || isGlowing ? undefined : { backgroundColor: '#ffffff' }}
                          onClick={isCompactTableView ? () => onSelectPatient?.(p) : undefined}
                          className={
                            isCompactTableView
                              ? `${
                                  isGlowing
                                    ? 'waiting-row-glow border-l-4 border-l-emerald-500'
                                    : isCalled
                                    ? isRecalled
                                      ? 'bg-purple-50/40 hover:bg-purple-50/70'
                                      : 'bg-orange-50/40 hover:bg-orange-50/70'
                                    : isRecall
                                    ? 'bg-purple-50/30 hover:bg-purple-50/60'
                                    : 'bg-white/95 hover:bg-sky-50/40'
                                } transition-colors cursor-pointer group ${strikeClass} ${(statusDropdownPatientId === realId || appointmentDropdownPatientId === appDropdownKey || checkInDoctorPatientId === realId || activeNoteId === p.id) ? 'relative z-50' : ''}`
                              : `h-11 sm:h-12 md:h-[58px] ${
                                  isGlowing
                                    ? 'waiting-row-glow border-l-4 border-l-emerald-500'
                                    : `${rowBg} bg-[#ffffff] [&>td]:bg-[#ffffff]`
                                } transition-colors group ${strikeClass} border-b border-blue-400 ${(statusDropdownPatientId === realId || appointmentDropdownPatientId === appDropdownKey || checkInDoctorPatientId === realId) ? 'relative z-50' : ''}`
                          }
                        >
                          {/* 1. HEURE DE RDV avec statut à droite */}
                          {(activeFilter === 'appointments' || activeFilter === 'tomorrow') ? (
                            settings?.interfaceConfig?.waitingRoom?.showClock !== false && (
                              <td className={`${isCompactTableView ? 'px-3.5 py-1.5 border-r border-slate-200/90 text-left align-middle' : 'px-1 sm:px-2 md:px-3 py-1.5 border-r border-slate-300 border-b border-blue-400 text-center'} relative ${(statusDropdownPatientId === realId || appointmentDropdownPatientId === appDropdownKey) ? 'z-50' : ''} ${strikeClass}`}>
                                <div className={`inline-flex items-center ${isCompactTableView ? 'justify-start gap-2' : 'justify-center gap-1 md:gap-2.5'} max-w-full`} dir="ltr">
                                  <span 
                                    className={`${isCompactTableView ? 'text-[12px] font-bold text-slate-800 leading-none tabular-nums' : 'text-[10px] sm:text-[11px] md:text-[16px] leading-snug md:leading-[50px] font-bold text-slate-900 font-stylish-time'} whitespace-nowrap ${strikeClass}`}
                                  >
                                    {appointments?.find(a => String(a.patientId) === String(realId) && a.status !== 'cancelled' && (activeFilter === 'tomorrow' ? a.date === tomorrowStr : a.date === todayStr))?.time || p.appointment_time || appointments?.find(a => String(a.patientId) === String(realId) && a.status !== 'cancelled')?.time || '--:--'}
                                  </span>
                                  {renderAppointmentStatusTrigger(p, realId, false)}
                                </div>
                              </td>
                            )
                          ) : (
                            settings?.interfaceConfig?.waitingRoom?.showClock !== false && (
                              <td className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${isCompactTableView ? `px-3.5 py-2 border-r border-slate-200/90 align-middle whitespace-nowrap ${activeFilter === 'all' ? 'text-center' : 'text-left'}` : 'px-1.5 sm:px-2 md:px-3 py-1.5 border-r border-slate-300 border-b border-blue-400 text-center'} relative ${(statusDropdownPatientId === realId || appointmentDropdownPatientId === appDropdownKey) ? 'z-50' : ''} ${strikeClass}`}>
                                {activeFilter === 'all' ? (() => {
                                  let rowNumber = sortedPatients.length - index;
                                  if (shouldGroupByDoctor) {
                                    const currentDocKey = getDoctorGroupKey(p.doctor);
                                    let countAfterInGroup = 0;
                                    for (let j = index + 1; j < sortedPatients.length; j++) {
                                      if (
                                        (sortedPatients[j] as any).sort_order === currentSortOrder &&
                                        getDoctorGroupKey(sortedPatients[j].doctor) === currentDocKey
                                      ) {
                                        countAfterInGroup++;
                                      } else {
                                        break;
                                      }
                                    }
                                    rowNumber = countAfterInGroup + 1;
                                  }
                                  return (
                                  <div className="inline-flex items-center justify-center">
                                    <span 
                                      className={`${isCompactTableView ? 'text-[11.5px] font-bold text-slate-700 leading-none tabular-nums' : 'text-[12.5px] sm:text-[14px] md:text-[16px] leading-snug md:leading-[50px] font-bold text-slate-900 font-stylish-time'} ${strikeClass}`}
                                    >
                                      {rowNumber}
                                    </span>
                                  </div>
                                  );
                                })() : activeFilter === 'waiting' ? (() => {
                                  const matchedTodayAppt = appointments?.find(
                                    (a) =>
                                      String(a.patientId) === String(realId) &&
                                      a.status !== 'cancelled' &&
                                      logic.matchesDate(a.date, todayStr)
                                  );
                                  const rdvInfo = resolveWaitingRoomAppointmentBadge({
                                    appointmentTime: p.appointment_time,
                                    appointmentDate: p.appointment_date,
                                    todayAppointmentTime: matchedTodayAppt?.time,
                                    hasTodayAppointment: Boolean(matchedTodayAppt),
                                    todayStr,
                                    matchesDate: logic.matchesDate,
                                    lang,
                                  });
                                  const badgeStyle =
                                    rdvInfo.variant === 'sans_rdv'
                                      ? 'bg-slate-100 text-slate-600 border-slate-200'
                                      : rdvInfo.variant === 'rdv_time'
                                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                                      : 'bg-teal-50 text-teal-700 border-teal-200';
                                  return (
                                    <div className={`inline-flex items-center ${isCompactTableView ? 'justify-start' : 'justify-center'}`}>
                                      <span
                                        data-testid="waiting-room-rdv-badge"
                                        data-rdv-variant={rdvInfo.variant}
                                        className={`inline-flex items-center gap-1 ${isCompactTableView ? 'px-2 py-0.5 rounded-md text-[11px] leading-none' : 'px-2.5 py-1 rounded-lg text-[11px] md:text-[12px]'} border font-bold whitespace-nowrap ${badgeStyle} ${strikeClass}`}
                                      >
                                        {rdvInfo.hasAppointment && (
                                          <Calendar size={isCompactTableView ? 11 : 12} className="shrink-0 opacity-80" />
                                        )}
                                        <span className="tabular-nums">{rdvInfo.label}</span>
                                      </span>
                                    </div>
                                  );
                                })() : isLargeDisplay ? (
                                  <div className="flex flex-col items-center gap-0.5">
                                    <div className={`font-bold text-slate-800 font-stylish-time ${strikeClass}`}>
                                      <span 
                                        className="text-[12.5px] sm:text-[14px] md:text-[16px] leading-snug md:leading-[50px]"
                                      >
                                        {p.appointment_time || (() => {
                                          const rawDate = p.check_in_time || p.created_at || Date.now();
                                          const d = new Date(rawDate);
                                          if (isNaN(d.getTime())) return '--:--';
                                          return d.toLocaleTimeString("fr-FR", { hour: '2-digit', minute: '2-digit' });
                                        })()}
                                      </span>
                                    </div>
                                    {(p as any).sort_order === 2 && (
                                      <span className="text-[7px] sm:text-[8px] font-black px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded uppercase tracking-tight">
                                        {t.today}
                                      </span>
                                    )}
                                    {(p as any).sort_order === 3 && (
                                      <span className="text-[7px] sm:text-[8px] font-black px-1.5 py-0.5 bg-purple-100 text-purple-700 rounded uppercase tracking-tight">
                                        {t.tomorrow}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="inline-flex items-center justify-center">
                                    <span 
                                      className={`text-[12.5px] sm:text-[14px] md:text-[16px] leading-snug md:leading-[50px] font-bold text-slate-800 font-stylish-time whitespace-nowrap ${strikeClass}`}
                                    >
                                      {p.appointment_time || (() => {
                                        const rawDate = p.check_in_time || p.created_at || Date.now();
                                        const d = new Date(rawDate);
                                        if (isNaN(d.getTime())) return '--:--';
                                        return d.toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' });
                                      })()}
                                    </span>
                                  </div>
                                )}
                              </td>
                            )
                          )}
                      
                      {/* 2. Attente */}
                      {activeFilter !== 'appointments' && activeFilter !== 'tomorrow' && activeFilter !== 'all' && (
                        <>
                          {settings?.interfaceConfig?.waitingRoom?.showWaitDuration !== false && (
                            <td className={`${isCompactTableView ? 'px-3.5 py-2 border-r border-slate-200/90 whitespace-nowrap align-middle text-left' : `${activeFilter === 'waiting' ? 'px-1 sm:px-2' : 'px-1.5 sm:px-2'} md:px-3 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400 text-center`} ${strikeClass}`}>
                              {!isFinished && !isRecall ? (() => {
                                const styles = getClockStyles(p.check_in_time || p.created_at);
                                const appWait = getAppointmentWait(p);
                                return (
                                  <div className={isCompactTableView ? 'inline-flex items-center gap-1' : 'flex flex-col items-center gap-1 md:gap-1.5'}>
                                    <div
                                      data-testid="waiting-room-wait-badge"
                                      className={`flex items-center justify-center gap-1 shrink-0 ${isCompactTableView ? 'w-[78px] h-[22px] text-[11px] leading-none px-1.5 rounded-md' : 'md:gap-1.5 w-[84px] h-[24px] text-[10px] md:text-[11px] px-1.5 rounded-lg'} font-bold ${styles.text} ${styles.bg} whitespace-nowrap tabular-nums`}
                                    >
                                      <CustomClock size={isCompactTableView ? 10 : 11} fill={styles.clockBg} stroke={styles.hands} />
                                      <span>{logic.getWaitingDuration(p.check_in_time || p.created_at)}</span>
                                    </div>
                                    {appWait && (
                                      <div dir="ltr" className={`flex items-center justify-center gap-1 shrink-0 ${isCompactTableView ? 'min-w-[78px] h-[22px] text-[10.5px] leading-none px-2 rounded-md' : 'md:gap-1.5 min-w-[84px] h-[24px] text-[10px] md:text-[11px] px-2.5 rounded-lg'} font-bold text-blue-600 bg-blue-50 whitespace-nowrap tabular-nums`}>
                                        <span>Retard</span>
                                        <span>{appWait}</span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })() : isCompactTableView ? (
                                <span className="text-[11px] text-slate-300">—</span>
                              ) : null}
                            </td>
                          )}
                        </>
                      )}

                      {/* 3. Patient */}
                      <td className={`${isCompactTableView ? 'px-3.5 py-2 border-r border-slate-200/90 align-middle whitespace-nowrap' : `${activeFilter !== 'all' ? 'px-1.5 sm:px-2.5' : 'px-2 sm:px-3'} md:px-4 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400`} ${lang === 'ar' ? 'text-right' : 'text-left'} ${strikeClass}`}>
                        <div className={`flex items-center justify-start min-w-0 ${isCompactTableView ? 'gap-2' : `${activeFilter !== 'all' ? 'gap-1.5 sm:gap-2 md:gap-3' : 'gap-2 md:gap-3'} ${lang === 'ar' ? 'md:pr-2' : 'md:pl-2'}`}`}>
                          {!isCompactTableView && (() => {
                            const motifRingColor = getMotifRingColor(p.reason, settings);
                            return (
                              <div className="hidden md:block shrink-0">
                                <PatientAvatar
                                  patient={p}
                                  ringColor={motifRingColor}
                                  className={motifRingColor ? "w-11 h-11 shrink-0" : "w-10 h-10 shrink-0"}
                                />
                              </div>
                            );
                          })()}
                          <div className={`${isCompactTableView ? 'flex items-center gap-2 flex-1 min-w-0' : `flex flex-col flex-1 min-w-0 items-start ${lang === 'ar' ? 'text-right' : 'text-left'}`}`}>
                            <div className={`flex items-center justify-start gap-1.5 min-w-0 ${isCompactTableView ? '' : `w-full ${activeFilter === 'all' ? 'flex-wrap' : ''}`}`}>
                              <div 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectPatient?.(p);
                                }}
                                dir={isCompactTableView ? 'auto' : (lang === 'ar' ? 'rtl' : 'ltr')}
                                className={
                                  isCompactTableView
                                    ? `text-[12px] font-bold text-slate-800 group-hover:text-blue-600 transition-colors leading-tight truncate cursor-pointer select-none ${strikeClass}`
                                    : `text-[12px] sm:text-[13.5px] md:text-[15px] font-black text-slate-950 hover:text-blue-600 transition-colors tracking-tight max-md:line-clamp-2 max-md:leading-tight max-md:break-words md:truncate ${activeFilter !== 'all' ? 'min-w-0 max-w-full md:max-w-none' : 'max-w-[140px] sm:max-w-[200px] md:max-w-none'} ${lang === 'ar' ? 'text-right' : 'text-left'} cursor-pointer select-none ${strikeClass}`
                                }
                              >
                                {p.full_name}
                              </div>
                              {role === 'doctor' && p.nurse_note && (
                                <div className="relative shrink-0">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveNoteId(activeNoteId === p.id ? null : p.id);
                                    }}
                                    className="focus:outline-none cursor-pointer flex items-center"
                                  >
                                    <AlertCircle size={isCompactTableView ? 12 : 13} className="text-blue-600 animate-pulse cursor-pointer" />
                                  </button>
                                  {activeNoteId === p.id && (
                                    <>
                                      <div 
                                        className="fixed inset-0 z-[90]" 
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveNoteId(null);
                                        }}
                                      ></div>
                                      <div className={`absolute bottom-full left-0 mb-2 w-48 p-3 bg-slate-800 text-white text-[11px] font-bold rounded-2xl shadow-2xl z-[100] animate-in fade-in zoom-in duration-200`}>
                                        <div className="relative">
                                          {p.nurse_note}
                                          <div className={`absolute top-full left-2 border-8 border-transparent border-t-slate-800`}></div>
                                        </div>
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>
                            {shouldGroupByDoctor && p.doctor && (() => {
                              const docBadgeTheme = getDoctorColorTheme(p.doctor);
                              return (
                                <span className={`inline-flex items-center gap-1 ${isCompactTableView ? 'px-1.5 py-0.5 text-[9.5px] shrink-0' : 'mt-0.5 px-1.5 py-0.5 text-[9.5px] max-w-full'} rounded-md border font-bold leading-none truncate ${docBadgeTheme.badgeClass}`}>
                                  <Stethoscope size={isCompactTableView ? 8 : 9} className={`${docBadgeTheme.badgeIconClass} shrink-0`} />
                                  <span className={isCompactTableView ? 'truncate max-w-[100px]' : 'truncate'}>{p.doctor}</span>
                                </span>
                              );
                            })()}
                          </div>
                        </div>
                      </td>


                      {/* ACTE RÉALISÉ (dans l'onglet Tout / Historique) */}
                      {activeFilter === 'all' && (
                        <td 
                          className={`${isCompactTableView ? 'px-3.5 py-2 border-r border-slate-200/90 align-middle' : `px-2 sm:px-3 md:px-4 py-2 md:py-3.5 border-r border-slate-300 ${lang === 'ar' ? 'text-right md:pr-6' : 'text-left md:pl-6'} border-b border-blue-400`} ${strikeClass}`}
                          style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}
                        >
                          {(() => {
                            const act = getPatientPerformedActOnDate(p, activeHistoryDateStr);
                            if (act && act !== '---') {
                              return (
                                <span 
                                  className={
                                    isCompactTableView
                                      ? `text-[11.5px] font-bold text-slate-700 leading-tight block truncate max-w-[360px]`
                                      : `text-[11px] sm:text-xs md:text-sm font-semibold text-slate-800 tracking-tight leading-snug block whitespace-normal break-words [overflow-wrap:anywhere] max-w-[180px] sm:max-w-[240px] md:max-w-none ${lang === 'ar' ? 'text-right' : 'text-left'}`
                                  }
                                  style={{ textAlign: lang === 'ar' ? 'right' : 'left' }}
                                  dir={isCompactTableView ? 'auto' : (lang === 'ar' ? 'rtl' : 'ltr')}
                                  title={act}
                                >
                                  {act}
                                </span>
                              );
                            }
                            return <span className={`${isCompactTableView ? 'text-[11.5px]' : 'text-xs'} text-slate-400 font-normal block ${lang === 'ar' ? 'text-right' : 'text-left'}`}>---</span>;
                          })()}
                        </td>
                      )}

                      {/* 4. Payé dans l'onglet Tout / Motif dans les autres onglets */}
                      {settings?.interfaceConfig?.waitingRoom?.showReason !== false && (() => {
                        return (
                          <td 
                            onClick={activeFilter !== 'all' ? (e) => {
                              if (typeof window !== 'undefined' && window.innerWidth < 768) {
                                if (swipeMovedRef.current) return;
                                const cleanReason = (p.reason || '').trim();
                                if (!cleanReason || cleanReason === '---') return;
                                const textEl = e.currentTarget.querySelector('[data-motif-text="true"]') as HTMLElement | null;
                                if (!textEl) return;
                                const isOverflowing =
                                  textEl.scrollHeight > textEl.clientHeight + 1 ||
                                  textEl.scrollWidth > textEl.clientWidth + 1;
                                if (!isOverflowing) return;
                                e.stopPropagation();
                                setMotifModalData({
                                  patientName: p.full_name,
                                  motif: cleanReason,
                                });
                                return;
                              }
                              e.stopPropagation();
                              openReasonEditModal(p, String(realId), e);
                            } : undefined}
                            onDoubleClick={activeFilter !== 'all' ? (e) => e.stopPropagation() : undefined}
                            title={activeFilter !== 'all' ? "Cliquer pour modifier le motif" : undefined}
                            className={
                              isCompactTableView
                                ? `px-3.5 py-2 border-r border-slate-200/90 last:border-r-0 align-middle ${activeFilter === 'all' ? 'text-center whitespace-nowrap' : 'cursor-pointer hover:bg-blue-50/60 transition-colors group/motif max-w-[340px]'} ${strikeClass}`
                                : `${activeFilter !== 'all' ? 'px-1.5 sm:px-2 border-r-0 md:border-r' : 'px-2 border-r'} md:px-3 py-2 md:py-3.5 border-slate-300 ${activeFilter === 'all' ? 'text-center' : `${lang === 'ar' ? 'text-right md:pr-6' : 'text-left md:pl-6'} md:cursor-pointer md:hover:bg-blue-50/70 transition-colors group/motif`} border-b border-blue-400 ${strikeClass}`
                            }
                            style={isCompactTableView ? undefined : { textAlign: activeFilter === 'all' ? 'center' : (lang === 'ar' ? 'right' : 'left') }}
                          >
                            {activeFilter === 'all' ? (() => {
                              const stat = getPatientStatusOnDate(p, activeHistoryDateStr);
                              const paidAmount = stat.price || 0;
                              const remainingAmount = stat.remaining || 0;
                              if (paidAmount > 0 || remainingAmount > 0) {
                                return (
                                  <div className={isCompactTableView ? 'inline-flex items-center justify-center gap-1' : 'inline-flex flex-col items-center justify-center gap-1'}>
                                    {paidAmount > 0 && (
                                      <span dir={lang === 'ar' ? 'rtl' : 'ltr'} className={`inline-block ${isCompactTableView ? 'px-2 py-0.5 text-[11px] leading-none rounded-md font-bold' : 'px-2.5 py-0.5 text-xs rounded-xl font-black shadow-2xs'} text-emerald-800 bg-emerald-50 border border-emerald-300 whitespace-nowrap`}>
                                        <span dir="ltr" className="inline-block">{paidAmount.toLocaleString('fr-FR')}</span> {currency}
                                      </span>
                                    )}
                                    {remainingAmount > 0 && (
                                      <span 
                                        dir={lang === 'ar' ? 'rtl' : 'ltr'}
                                        className={`inline-block ${isCompactTableView ? 'px-2 py-0.5 text-[10.5px] leading-none rounded-md font-bold' : 'px-2.5 py-0.5 text-[11px] rounded-xl font-black shadow-2xs'} text-rose-700 bg-rose-50 border border-rose-300 whitespace-nowrap`}
                                        title={lang === 'ar' ? 'المتبقي للدفع' : 'Reste à payer'}
                                      >
                                        {lang === 'ar' ? 'المتبقي :' : 'Reste :'} <span dir="ltr" className="inline-block">{remainingAmount.toLocaleString('fr-FR')}</span> {currency}
                                      </span>
                                    )}
                                  </div>
                                );
                              }
                              if (stat.isFree) {
                                return (
                                  <span className={`inline-block ${isCompactTableView ? 'px-2 py-0.5 text-[11px] leading-none rounded-md font-bold' : 'px-2.5 py-0.5 text-xs rounded-xl font-black shadow-2xs'} text-emerald-800 bg-emerald-50 border border-emerald-300 whitespace-nowrap`}>
                                    Gratuit
                                  </span>
                                );
                              }
                              return <span className="text-[11px] text-slate-400 font-normal">---</span>;
                            })() : (
                              <div 
                                title={p.reason ? `${p.reason} — Cliquer pour modifier` : 'Cliquer pour modifier le motif'} 
                                className={`${isCompactTableView ? 'text-[11.5px] font-bold text-slate-700 leading-tight' : 'text-[11px] font-semibold text-slate-700'} flex items-center gap-1.5 min-w-0 ${lang === 'ar' ? 'justify-end text-right' : 'justify-start text-left'} ${strikeClass}`}
                                dir={isCompactTableView ? 'auto' : (lang === 'ar' ? 'rtl' : 'ltr')}
                              >
                                {p.reason && (() => {
                                  const reasonColor = getMotifRingColor(p.reason, settings);
                                  return reasonColor ? (
                                    <span
                                      className={`${isCompactTableView ? 'w-2 h-2' : 'w-2.5 h-2.5'} rounded-full shrink-0 border border-black/15`}
                                      style={{ backgroundColor: reasonColor }}
                                    />
                                  ) : null;
                                })()}
                                <span
                                  data-motif-text="true"
                                  className="max-md:line-clamp-2 max-md:leading-tight max-md:break-words md:truncate min-w-0 flex-1"
                                >
                                  {p.reason || <span className="text-slate-400 font-normal">---</span>}
                                </span>
                                <Pencil size={isCompactTableView ? 10 : 11} className="hidden md:inline-block text-blue-500 opacity-0 group-hover/motif:opacity-100 transition-opacity shrink-0" />
                              </div>
                            )}
                          </td>
                        );
                      })()}

                      {activeFilter === 'appointments' ? (
                        <>
                          {isPhoneVisible && (
                            <td className={`hidden md:table-cell ${isCompactTableView ? 'px-3.5 py-2 border-r border-slate-200/90 align-middle' : 'px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400'} text-center whitespace-nowrap`}>
                              {p.phone ? (
                                <div className="flex items-center justify-center gap-1.5 group/phone">
                                  <span 
                                    style={{ color: '#073c88' }}
                                    className={`${isCompactTableView ? 'text-[11.5px]' : 'text-[11.5px] sm:text-[12.5px] md:text-[13px]'} font-bold text-[#073c88] font-stylish-phone select-all tabular-nums`}
                                  >
                                    {formatDisplayPhone(p.phone)}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPhoneModalPatient({
                                        id: p.id,
                                        realId: realId,
                                        name: p.full_name,
                                        phone: p.phone || ""
                                      });
                                      setTempPhone(p.phone || "");
                                    }}
                                    className={`${isCompactTableView ? 'p-0.5' : 'p-1'} text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer`}
                                    title="Modifier le numéro"
                                  >
                                    <Pencil size={isCompactTableView ? 10 : 11} />
                                  </button>
                                </div>
                              ) : (
                                <button 
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhoneModalPatient({
                                      id: p.id,
                                      realId: realId,
                                      name: p.full_name,
                                      phone: ""
                                    });
                                    setTempPhone("");
                                  }}
                                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  title="Enregistrer le numéro"
                                >
                                  <Phone size={10} />
                                  <span>Enregistrer le numéro</span>
                                </button>
                              )}
                            </td>
                          )}
                          {role !== 'doctor' && (
                            <td className={`hidden md:table-cell px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400 text-center relative ${checkInDoctorPatientId === realId ? 'z-50' : ''}`}>
                              {!isTransferred && (
                                <div className="relative inline-block">
                                  <button 
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (checkInDoctorPatientId === realId) {
                                        setCheckInDoctorPatientId(null);
                                      } else {
                                        setCheckInReason((p.reason || '').trim());
                                        setCheckInDoctorPatientId(realId);
                                      }
                                    }}
                                    className="flex items-center gap-1.5 md:gap-2 px-2 md:px-3 py-1 md:py-1.5 bg-emerald-500 text-white rounded-lg hover:bg-emerald-600 transition-all active:scale-95 text-[10px] font-bold shadow-sm mx-auto cursor-pointer"
                                  >
                                    <CheckCircle2 size={12} />
                                    <span>{t.present}</span>
                                  </button>

                                  {checkInDoctorPatientId === realId && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute right-0 top-full mt-1.5 w-64 p-2.5 bg-white rounded-2xl border-2 border-emerald-400/60 shadow-2xl z-[60] flex flex-col gap-2 text-left"
                                    >
                                      <div className="flex items-center justify-between px-1 pb-1 border-b border-slate-100">
                                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                                          <Stethoscope size={11} className="text-emerald-600" />
                                          <span>Orienter vers la salle d'attente</span>
                                        </span>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setCheckInDoctorPatientId(null);
                                          }}
                                          className="p-0.5 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                                        >
                                          <X size={12} />
                                        </button>
                                      </div>

                                      {/* Motif de consultation synchronisé */}
                                      <div className="space-y-1.5 pb-1.5 border-b border-slate-100">
                                        <div className="flex items-center justify-between px-0.5">
                                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400">
                                            Motif de consultation
                                          </span>
                                          {checkInReason && (
                                            <button
                                              type="button"
                                              onClick={() => setCheckInReason("")}
                                              className="text-[9px] font-bold text-rose-500 hover:text-rose-700 cursor-pointer"
                                            >
                                              Effacer
                                            </button>
                                          )}
                                        </div>
                                        <div className="grid grid-cols-2 gap-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-0.5">
                                          {getPatientProchainRdvOptions(realId).map((prOpt) => {
                                            const isSelected =
                                              normalizeMotifText(checkInReason) === normalizeMotifText(prOpt.reasonValue) ||
                                              normalizeMotifText(checkInReason) === normalizeMotifText(prOpt.rawText);
                                            return (
                                              <button
                                                key={`checkin-prochain-rdv-${prOpt.id}`}
                                                type="button"
                                                onClick={() =>
                                                  setCheckInReason((prev) =>
                                                    normalizeMotifText(prev) === normalizeMotifText(prOpt.reasonValue) ||
                                                    normalizeMotifText(prev) === normalizeMotifText(prOpt.rawText)
                                                      ? ""
                                                      : prOpt.reasonValue
                                                  )
                                                }
                                                className={`col-span-2 w-full min-w-0 flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                                                  isSelected
                                                    ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-xs'
                                                    : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
                                                }`}
                                                title={`Prochain RDV : ${prOpt.rawText}${prOpt.teethLabel ? ` (${prOpt.teethLabel})` : ''}`}
                                              >
                                                <span className="inline-flex items-center gap-1 min-w-0">
                                                  <Calendar size={11} className="shrink-0 text-amber-700" />
                                                  <span className="text-[8.5px] font-black uppercase px-1 py-0.5 rounded bg-amber-200/80 text-amber-900 shrink-0">
                                                    Prochain RDV
                                                  </span>
                                                  <span className="truncate">{prOpt.rawText}</span>
                                                </span>
                                                {prOpt.teethLabel && (
                                                  <span className="text-[8.5px] font-black px-1 py-0.5 rounded bg-white/80 text-amber-900 shrink-0">
                                                    {prOpt.teethLabel}
                                                  </span>
                                                )}
                                              </button>
                                            );
                                          })}
                                          {quickReasonOptions.map((opt) => {
                                            const isSelected = normalizeMotifText(checkInReason) === normalizeMotifText(opt.label);
                                            const chipColor = opt.color || '#64748b';
                                            return (
                                              <button
                                                key={opt.id}
                                                type="button"
                                                onClick={() => setCheckInReason(opt.label)}
                                                style={
                                                  isSelected
                                                    ? {
                                                        backgroundColor: chipColor,
                                                        borderColor: chipColor,
                                                        color: getReadableContrastText(chipColor),
                                                      }
                                                    : {
                                                        borderColor: `${chipColor}45`,
                                                      }
                                                }
                                                className={`w-full min-w-0 inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-[10px] font-bold border transition-all cursor-pointer ${
                                                  isSelected ? 'shadow-xs' : 'bg-slate-50 hover:bg-white text-slate-700'
                                                }`}
                                                title={opt.specialtyLabel ? `${opt.label} (${opt.specialtyLabel})` : opt.label}
                                              >
                                                <span
                                                  className="w-2 h-2 rounded-full shrink-0 border border-black/15"
                                                  style={{
                                                    backgroundColor: isSelected
                                                      ? getReadableContrastText(chipColor)
                                                      : chipColor,
                                                  }}
                                                />
                                                <span className="truncate">{opt.label}</span>
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>

                                      {!lockedDoctorName && doctorOptions.length > 0 ? (
                                        <div className="flex flex-col gap-1">
                                          <span className="text-[9px] font-black uppercase tracking-wider text-slate-400 px-0.5">
                                            Choisir le médecin
                                          </span>
                                          {doctorOptions.map((doc, idx) => {
                                            const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                                            const isAssigned = logic.matchesDoctorFilter(p.doctor, doc.name);
                                            return (
                                              <button
                                                key={doc.id || doc.name}
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  const finalReason = checkInReason.trim();
                                                  setCheckInDoctorPatientId(null);
                                                  onCheckIn?.(realId, doc.name, finalReason || undefined);
                                                }}
                                                className={`w-full px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 transition-all cursor-pointer border ${
                                                  isAssigned
                                                    ? docTheme.cardSelected
                                                    : docTheme.cardIdle
                                                }`}
                                              >
                                                <span className={`flex items-center gap-1.5 truncate ${docTheme.titleText}`}>
                                                  <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 ${docTheme.iconBg}`}>
                                                    <Stethoscope size={10} />
                                                  </span>
                                                  <span className="truncate">{doc.name}</span>
                                                </span>
                                                {isAssigned && (
                                                  <span className={`text-[9px] font-black uppercase shrink-0 ${docTheme.checkText}`}>
                                                    Assigné
                                                  </span>
                                                )}
                                              </button>
                                            );
                                          })}
                                        </div>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            const finalReason = checkInReason.trim();
                                            setCheckInDoctorPatientId(null);
                                            onCheckIn?.(realId, lockedDoctorName || undefined, finalReason || undefined);
                                          }}
                                          className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer transition-all"
                                        >
                                          <CheckCircle2 size={13} />
                                          <span>Envoyer en salle d&apos;attente</span>
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )}
                            </td>
                          )}
                          <td className={`hidden md:table-cell ${isCompactTableView ? 'px-3.5 py-2 align-middle' : 'px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400'} text-center ${strikeClass}`}>
                            <div className={`flex items-center justify-center ${isCompactTableView ? 'min-h-[20px]' : 'min-h-[28px]'}`}>
                            {(() => {
                              if (!p.appointment_time) return <span className="text-[10px] font-black text-slate-700">---</span>;
                              const [hStr, mStr] = p.appointment_time.split(':');
                              const appHours = parseInt(hStr);
                              const appMinutes = parseInt(mStr);
                              if (isNaN(appHours) || isNaN(appMinutes)) return <span className="text-[10px] font-black text-slate-700">---</span>;
                              
                              const appDateRaw = p.appointment_date || new Date();
                              const appDate = new Date(appDateRaw);
                              if (isNaN(appDate.getTime())) return <span className="text-[10px] font-black text-slate-700">---</span>;
                              appDate.setHours(appHours, appMinutes, 0, 0);

                              if (!hasTreatmentToday && p.status === 'abandoned' && !logic.hasAppointmentBookedAfterAbandonment(p, appointments, activeHistoryDateStr, todayStr)) {
                                return <span className="text-[10px] font-black text-rose-600 uppercase">Abandonné</span>;
                              }
                              if (!hasTreatmentToday && (p.status === 'appointment_today' || p.status === 'appointment_future')) {
                                const diffMs = currentTime.getTime() - appDate.getTime();
                                const diffMins = Math.floor(diffMs / 60000);
                                if (diffMins < 0) return <span className="text-[10px] font-black text-slate-700">{t.notArrivedYet}</span>;
                                if (diffMins === 0) return <span className="text-[10px] font-black text-slate-700">{t.appointmentTime}</span>;
                                const hours = Math.floor(diffMins / 60);
                                const mins = diffMins % 60;
                                return <span className="text-[10px] font-black text-red-600">{`${t.lateBy}${hours > 0 ? hours + 'h ' : ''}${mins}min`}</span>;
                              }

                              const hasTodayCheckIn = p.check_in_time && isDateMatchingToday(p.check_in_time);
                              const earliestTodayTx = [...patientTodayClinicalTreatments].sort((a, b) =>
                                ((a as any).created_at || a.date || '').localeCompare((b as any).created_at || b.date || '')
                              )[0];
                              const txTimestamp = (earliestTodayTx as any)?.created_at || earliestTodayTx?.date;
                              const checkInDateRaw = hasTodayCheckIn
                                ? p.check_in_time!
                                : (txTimestamp || p.check_in_time || p.created_at || Date.now());
                              const checkInDate = new Date(checkInDateRaw);
                              if (isNaN(checkInDate.getTime())) return <span className="text-[10px] font-black text-slate-700">---</span>;
                              const checkInHours = checkInDate.getHours();
                              if (appHours < 12 && checkInHours >= 12) return <span className="text-[10px] font-black text-red-600">{t.morningAppAfternoonArrival}</span>;

                              const diffMs = checkInDate.getTime() - appDate.getTime();
                              const diffMins = Math.floor(diffMs / 60000);
                              if (diffMins <= 0) return <span className="text-[10px] font-black text-slate-700">{t.onTime}</span>;
                              const hours = Math.floor(diffMins / 60);
                              const mins = diffMins % 60;
                              return <span className="text-[10px] font-black text-red-600">{`${t.lateByLabel || t.lateBy} ${hours > 0 ? hours + 'h ' : ''}${mins} min`}</span>;
                            })()}
                            </div>
                          </td>
                        </>
                      ) : activeFilter === 'tomorrow' ? (
                        <>
                          {isPhoneVisible && (
                            <td className={`hidden md:table-cell ${isCompactTableView ? 'px-3.5 py-2 align-middle' : 'px-2 md:px-4 py-2 md:py-3.5 border-b border-blue-400'} text-center whitespace-nowrap`}>
                              {p.phone ? (
                                <div className="flex items-center justify-center gap-1.5 group/phone">
                                  <span 
                                    style={{ color: '#073c88' }}
                                    className={`${isCompactTableView ? 'text-[11.5px]' : 'text-[11.5px] sm:text-[12.5px] md:text-[13px]'} font-bold text-[#073c88] font-stylish-phone select-all tabular-nums`}
                                  >
                                    {formatDisplayPhone(p.phone)}
                                  </span>
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setPhoneModalPatient({
                                        id: p.id,
                                        realId: realId,
                                        name: p.full_name,
                                        phone: p.phone || ""
                                      });
                                      setTempPhone(p.phone || "");
                                    }}
                                    className={`${isCompactTableView ? 'p-0.5' : 'p-1'} text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors cursor-pointer`}
                                    title="Modifier le numéro"
                                  >
                                    <Pencil size={isCompactTableView ? 10 : 11} />
                                  </button>
                                </div>
                              ) : (
                                <button 
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPhoneModalPatient({
                                      id: p.id,
                                      realId: realId,
                                      name: p.full_name,
                                      phone: ""
                                    });
                                    setTempPhone("");
                                  }}
                                  className="text-[10px] font-bold text-blue-600 hover:text-blue-800 hover:underline inline-flex items-center gap-1 cursor-pointer transition-colors"
                                  title="Enregistrer le numéro"
                                >
                                  <Phone size={10} />
                                  <span>Enregistrer le numéro</span>
                                </button>
                              )}
                            </td>
                          )}
                        </>
                      ) : activeFilter === 'all' ? (
                        <td className={`${isCompactTableView ? 'px-3.5 py-1.5 align-middle whitespace-nowrap' : 'px-2 md:px-3 py-2 md:py-3.5 border-b border-blue-400'} text-center`}>
                          {(() => {
                            const stat = getPatientStatusOnDate(p, activeHistoryDateStr);
                            const Icon = stat.icon;
                            const SecondaryIcon = (stat as any).secondaryIcon;
                            return (
                              <div className={isCompactTableView ? 'inline-flex items-center justify-center gap-1' : 'inline-flex flex-col items-stretch justify-center gap-1 w-[100px] sm:w-[120px] md:w-[128px]'}>
                                <span className={`${isCompactTableView ? 'px-2 py-0.5 rounded-md text-[10.5px] leading-none font-bold' : 'w-full px-2 py-1 md:py-1.5 rounded-xl text-[9.5px] sm:text-[10px] md:text-[11px] shadow-2xs'} inline-flex items-center justify-center gap-1 uppercase tracking-tight whitespace-nowrap ${stat.badgeClass}`}>
                                  <Icon size={isCompactTableView ? 10 : 12} className="shrink-0 stroke-[2.5]" />
                                  <span>{stat.label}</span>
                                </span>
                                {(stat as any).secondaryLabel && (
                                  <span className={`${isCompactTableView ? 'px-2 py-0.5 rounded-md text-[10.5px] leading-none font-bold' : 'w-full px-2 py-1 md:py-1.5 rounded-xl text-[9.5px] sm:text-[10px] md:text-[11px] shadow-2xs'} inline-flex items-center justify-center gap-1 uppercase tracking-tight whitespace-nowrap ${(stat as any).secondaryBadgeClass}`}>
                                    {SecondaryIcon && <SecondaryIcon size={isCompactTableView ? 10 : 12} className="shrink-0 stroke-[2.5]" />}
                                    <span>{(stat as any).secondaryLabel}</span>
                                  </span>
                                )}
                              </div>
                            );
                          })()}
                        </td>
                      ) : (
                        <>
                          {!isLargeDisplay && role === "doctor" && isCallVisible && (
                            <td className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${isCompactTableView ? 'px-3.5 py-1.5 border-r border-slate-200/90 align-middle' : 'px-1.5 sm:px-2 md:px-3 py-2 md:py-3.5 border-r border-slate-300 border-b border-blue-400'} text-center whitespace-nowrap`}>
                              {isFinished ? null : (
                                <button 
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onCall?.(realId);
                                  }}
                                  className={`inline-flex items-center justify-center gap-1 ${isCompactTableView ? 'px-2 py-0.5 rounded-md text-[11px] leading-none border' : 'md:gap-1.5 px-2 md:px-3 py-1 md:py-1.5 rounded-xl text-[10px] md:text-[11px]'} transition-all active:scale-95 font-bold cursor-pointer whitespace-nowrap ${
                                    isCalled 
                                      ? 'bg-orange-500 text-white hover:bg-orange-600 border border-orange-600 shadow-sm' 
                                      : isCompactTableView
                                      ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-300'
                                      : 'bg-slate-200 hover:bg-slate-300 text-slate-700 hover:text-slate-900 border border-slate-300 shadow-xs'
                                  }`}
                                >
                                  <PhoneOutgoing size={isCompactTableView ? 10 : 11} className={isCalled ? "text-white shrink-0" : "text-slate-600 shrink-0"} />
                                  <span>
                                    {isCalled 
                                      ? (t.called || 'Appelé') 
                                      : (t.call || 'Appeler')}
                                  </span>
                                </button>
                              )}
                            </td>
                          )}
                          {settings?.interfaceConfig?.waitingRoom?.showStatus !== false && (
                            <td
                              onClick={isCompactTableView ? (e) => e.stopPropagation() : undefined}
                              className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}${isCompactTableView ? 'px-3.5 py-1 align-middle whitespace-nowrap' : 'px-1.5 sm:px-2 md:px-3 py-2 md:py-3.5 border-b border-blue-400'} text-center relative ${statusDropdownPatientId === realId ? 'z-50' : ''}`}
                            >
                              <div className="relative inline-block">
                                {renderStatusCell(p, realId, false, isCompactTableView)}
                              </div>
                            </td>
                          )}
                        </>
                      )}
                    </tr>
                  </React.Fragment>
                );
              })
            )}

            {/* Lignes de grille esthétiques pour maintenir la hauteur et la prestance du tableau même avec peu de patients */}
            {(() => {
              if (isCompactTableView) return null;
              const targetRowCount = 8;
              if (sortedPatients.length <= 0 || sortedPatients.length >= targetRowCount) return null;
              return Array.from({ length: targetRowCount - sortedPatients.length }).map((_, emptyIdx) => (
                <tr 
                  key={`empty-grid-row-${emptyIdx}`} 
                  className="h-11 sm:h-12 md:h-[58px] border-b border-slate-200 last:border-b-0 bg-white hover:bg-slate-50/20 transition-colors select-none pointer-events-none"
                >
                  {settings?.interfaceConfig?.waitingRoom?.showClock !== false && (
                    <td className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : (activeFilter === 'appointments' || activeFilter === 'tomorrow') ? 'px-1 sm:px-2 ' : 'px-1.5 sm:px-2 '}md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-center text-transparent`}>
                      &nbsp;
                    </td>
                  )}

                  {activeFilter !== 'appointments' && activeFilter !== 'tomorrow' && activeFilter !== 'all' && (
                    settings?.interfaceConfig?.waitingRoom?.showWaitDuration !== false && (
                      <td className={`${activeFilter === 'waiting' ? 'px-1 sm:px-2' : 'px-1.5 sm:px-2'} md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-center text-transparent`}>
                        &nbsp;
                      </td>
                    )
                  )}

                  <td className={`${activeFilter !== 'all' ? 'px-1.5 sm:px-2' : 'px-2'} md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-left text-transparent`}>
                    &nbsp;
                  </td>


                  {/* ACTE RÉALISÉ in Tout */}
                  {activeFilter === 'all' && (
                    <td className="px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-left md:pl-6 text-transparent">
                      &nbsp;
                    </td>
                  )}

                  {settings?.interfaceConfig?.waitingRoom?.showReason !== false && (
                    <td className={`${activeFilter !== 'all' ? 'px-1.5 sm:px-2 border-r-0 md:border-r' : 'px-2 border-r'} md:px-4 py-2 md:py-3.5 border-slate-300 text-center text-transparent`}>
                      &nbsp;
                    </td>
                  )}

                  {activeFilter === 'all' ? (
                    <td className="px-2 md:px-3 py-2 md:py-3.5 text-center text-transparent">
                      &nbsp;
                    </td>
                  ) : activeFilter === 'appointments' ? (
                    <>
                      {isPhoneVisible && (
                        <td className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-center text-transparent">
                          &nbsp;
                        </td>
                      )}
                      {role !== 'doctor' && (
                        <td className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3.5 border-r border-slate-300 text-center text-transparent">
                          &nbsp;
                        </td>
                      )}
                      <td className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3.5 text-center text-transparent">
                        &nbsp;
                      </td>
                    </>
                  ) : activeFilter === 'tomorrow' ? (
                    <>
                      {isPhoneVisible && (
                        <td className="hidden md:table-cell px-2 md:px-4 py-2 md:py-3.5 text-center text-transparent">
                          &nbsp;
                        </td>
                      )}
                    </>
                  ) : (
                    <>
                      {!isLargeDisplay && role === "doctor" && isCallVisible && (
                        <td className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}px-2 md:px-4 py-2 md:py-3.5 text-center border-r border-slate-300 text-transparent`}>
                          &nbsp;
                        </td>
                      )}
                      {settings?.interfaceConfig?.waitingRoom?.showStatus !== false && (
                        <td className={`${activeFilter === 'waiting' ? 'hidden md:table-cell ' : ''}px-2 md:px-4 py-2 md:py-4 text-center text-transparent`}>
                          &nbsp;
                        </td>
                      )}
                    </>
                  )}
                </tr>
              ));
            })()}

          </tbody>
        </table>
      </div>
    </div>

    {activeFilter === 'all' && !isLargeDisplay && (
      <section
        aria-label={ui.waitingRoomKpi.ariaLabel}
        data-testid="daily-income-cards"
        className="w-full mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
      >
        {/* Total encaissé / Recette du jour (Émeraude) */}
        <div className="rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-3 bg-gradient-to-br from-[#dcfce7] via-[#ecfdf5] to-[#ccf5dc] border border-emerald-300/80 border-b-[4px] border-b-emerald-600 shadow-[0_12px_22px_-12px_rgba(5,150,105,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors hover:from-[#d1f8df] hover:to-[#bfefd2]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 leading-tight whitespace-nowrap truncate">
            {isViewingHistoryToday ? ui.waitingRoomKpi.dailyRevenue : ui.waitingRoomKpi.dayRevenue}
          </p>
          <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
            <span className="font-mono tabular-nums text-lg xl:text-[22px] font-black text-emerald-800 leading-none">
              {todayFinancialSummary.totalPaid.toLocaleString('fr-FR')}
            </span>
            <span className="text-[11px] font-extrabold text-emerald-600">
              {currency}
            </span>
          </div>
        </div>

        {/* Reste à payer */}
        <div
          className={`rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-3 border border-b-[4px] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors ${
            todayFinancialSummary.totalRemaining > 0
              ? 'bg-gradient-to-br from-[#ffe4e6] via-[#fff1f2] to-[#ffd8dc] border-rose-300/80 border-b-rose-600 shadow-[0_12px_22px_-12px_rgba(225,29,72,0.28)] hover:from-[#ffd9dd] hover:to-[#ffccd2]'
              : 'bg-gradient-to-br from-[#eef2f6] via-[#f8fafc] to-[#e2e8f0] border-slate-300/80 border-b-slate-500 shadow-[0_12px_22px_-12px_rgba(15,50,74,0.18)] hover:from-[#e6ebf1] hover:to-[#d9e2ec]'
          }`}
        >
          <p
            className={`text-[11px] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap truncate ${
              todayFinancialSummary.totalRemaining > 0 ? 'text-rose-800' : 'text-slate-600'
            }`}
          >
            {ui.waitingRoomKpi.remainingToPay}
          </p>
          <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
            <span
              className={`font-mono tabular-nums text-lg xl:text-[22px] font-black leading-none ${
                todayFinancialSummary.totalRemaining > 0 ? 'text-rose-800' : 'text-slate-700'
              }`}
            >
              {todayFinancialSummary.totalRemaining.toLocaleString('fr-FR')}
            </span>
            <span
              className={`text-[11px] font-extrabold ${
                todayFinancialSummary.totalRemaining > 0 ? 'text-rose-600' : 'text-slate-500'
              }`}
            >
              {currency}
            </span>
          </div>
        </div>

        {/* Total facturé / demandé (Cyan) */}
        <div className="rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-3 bg-gradient-to-br from-[#e0f4fa] via-[#edf9fc] to-[#d6eff7] border border-[#9bd6e6]/80 border-b-[4px] border-b-[#0e7490] shadow-[0_12px_22px_-12px_rgba(14,116,144,0.28),inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors hover:from-[#d7f0f8] hover:to-[#cceaf4]">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#0c566b] leading-tight whitespace-nowrap truncate">
            {ui.waitingRoomKpi.totalOfDay}
          </p>
          <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
            <span className="font-mono tabular-nums text-lg xl:text-[22px] font-black text-[#0b4254] leading-none">
              {todayFinancialSummary.totalRequested.toLocaleString('fr-FR')}
            </span>
            <span className="text-[11px] font-extrabold text-[#0e7490]">
              {currency}
            </span>
          </div>
        </div>

        {/* Net du jour */}
        <div
          className={`rounded-2xl px-4 py-3.5 xl:px-5 xl:py-4 flex items-center justify-between gap-3 border border-b-[4px] shadow-[inset_0_1px_0_rgba(255,255,255,0.95)] transition-colors ${
            dailyNetSummary.netToday < 0
              ? 'bg-gradient-to-br from-[#ffe4e6] via-[#fff1f2] to-[#ffd8dc] border-rose-300/80 border-b-rose-600 shadow-[0_12px_22px_-12px_rgba(225,29,72,0.28)] hover:from-[#ffd9dd] hover:to-[#ffccd2]'
              : 'bg-gradient-to-br from-[#e0e7ff] via-[#eef2ff] to-[#d4ddfc] border-indigo-300/80 border-b-indigo-600 shadow-[0_12px_22px_-12px_rgba(67,56,202,0.28)] hover:from-[#d6dffc] hover:to-[#c8d4fa]'
          }`}
          title={`${ui.statistics.revenue} : ${todayFinancialSummary.totalPaid.toLocaleString('fr-FR')} ${currency} • ${ui.statistics.consumables} : ${dailyNetSummary.consumablesToday.toLocaleString('fr-FR')} ${currency} • ${ui.statistics.charges} : ${dailyNetSummary.dailyCharges.toLocaleString('fr-FR')} ${currency}`}
        >
          <p
            className={`text-[11px] font-extrabold uppercase tracking-wider leading-tight whitespace-nowrap truncate ${
              dailyNetSummary.netToday < 0 ? 'text-rose-800' : 'text-indigo-800'
            }`}
          >
            {ui.waitingRoomKpi.net}
          </p>
          <div className="shrink-0 text-right flex items-baseline gap-1 whitespace-nowrap">
            <span
              className={`font-mono tabular-nums text-lg xl:text-[22px] font-black leading-none ${
                dailyNetSummary.netToday < 0
                  ? 'text-rose-800'
                  : dailyNetSummary.netToday > 0
                    ? 'text-indigo-800'
                    : 'text-slate-700'
              }`}
            >
              {dailyNetSummary.netToday.toLocaleString('fr-FR')}
            </span>
            <span
              className={`text-[11px] font-extrabold ${
                dailyNetSummary.netToday < 0 ? 'text-rose-600' : 'text-indigo-600'
              }`}
            >
              {currency}
            </span>
          </div>
        </div>
      </section>
    )}




      <AnimatePresence>
        {anesthesiaPatientId && (
          <div 
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/30"
            onClick={() => setAnesthesiaPatientId(null)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden border border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-purple-50 text-purple-600 rounded-3xl flex items-center justify-center mx-auto">
                  <Activity size={40} />
                </div>
                
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">
                    Anesthésie du Patient
                  </h3>
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">
                    Orienter le patient vers la salle d'attente
                  </p>
                </div>

                <div className="space-y-3">
                  <button 
                    onClick={() => {
                      onAnesthesia?.(anesthesiaPatientId);
                      setAnesthesiaPatientId(null);
                    }}
                    className="w-full py-4 bg-purple-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-purple-700 transition-all active:scale-95"
                  >
                    Vers la salle d'attente
                  </button>
                  <button onClick={() => setAnesthesiaPatientId(null)} className="w-full py-2 text-slate-400 font-black uppercase text-[10px] tracking-widest hover:text-slate-600 transition-all">
                    Annuler
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showPhoneSettings && (
          <div 
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/30"
            onClick={() => setShowPhoneSettings(false)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden border border-slate-100"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center mx-auto">
                  <Phone size={40} />
                </div>
                
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">
                    Numéro du Docteur
                  </h3>
                  <p className="text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">
                    Pour recevoir les rapports de la salle d'attente
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="relative">
                    <input 
                      type="tel"
                      value={doctorPhoneInput}
                      onChange={(e) => {
                        setDoctorPhoneInput(e.target.value);
                        setPhoneError(false);
                      }}
                      placeholder="06..."
                      className={`w-full px-6 py-4 rounded-2xl border-2 outline-none transition-all font-black text-center text-lg ${phoneError ? 'border-rose-300 bg-rose-50 text-rose-600' : 'border-slate-100 bg-slate-50 focus:border-blue-400 focus:bg-white'}`}
                      autoFocus
                    />
                    {phoneError && (
                      <p className="text-[10px] font-bold text-rose-500 mt-2 uppercase tracking-tight">
                        Veuillez entrer un numéro valide
                      </p>
                    )}
                  </div>

                  <div className="flex gap-3">
                    <button 
                      onClick={() => {
                        if (!doctorPhoneInput.trim()) {
                          setPhoneError(true);
                          return;
                        }
                        onUpdateSettings?.({ ...settings, doctorReportPhone: doctorPhoneInput });
                        setShowPhoneSettings(false);
                      }}
                      className="flex-1 py-4 bg-blue-600 text-white rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-blue-700 transition-all active:scale-95"
                    >
                      Enregistrer
                    </button>
                    <button 
                      onClick={() => setShowPhoneSettings(false)}
                      className="px-6 py-4 bg-slate-100 text-slate-400 rounded-2xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {patientToCancel && (
          <div 
            className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/30"
            onClick={() => setPatientToCancel(null)}
          >
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-sm shadow-2xl overflow-hidden border border-slate-200"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="text-center">
                <div className="w-16 h-16 bg-rose-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <X className="w-8 h-8 text-rose-600" />
                </div>
                <h3 className="text-xl font-bold text-slate-800 mb-2">
                  Confirmation d'annulation
                </h3>
                <p className="text-slate-600 mb-6 font-medium">
                  Voulez-vous supprimer le patient / annuler le traitement ?
                </p>
                <div className="flex flex-col gap-3">
                  <button
                    onClick={() => {
                      onCancelWaiting?.(patientToCancel);
                      setPatientToCancel(null);
                    }}
                    className="w-full py-4 bg-rose-600 text-white font-bold rounded-2xl shadow-lg shadow-rose-200 hover:bg-rose-700 active:scale-95 transition-all text-lg"
                  >
                    Oui, annuler
                  </button>
                  <button
                    onClick={() => setPatientToCancel(null)}
                    className="w-full py-3 bg-slate-100 text-slate-600 font-bold rounded-2xl hover:bg-slate-200 active:scale-95 transition-all"
                  >
                    Retour
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modal Popup pour afficher le Motif complet sur mobile (Portal) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {motifModalData && (
            <div
              className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150"
              onClick={() => setMotifModalData(null)}
            >
              <motion.div
                initial={{ scale: 0.94, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.94, opacity: 0, y: 12 }}
                transition={{ duration: 0.16 }}
                className="bg-white rounded-3xl p-5 sm:p-6 w-full max-w-sm shadow-2xl border border-slate-200 overflow-hidden relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-200 flex items-center justify-center shrink-0 shadow-inner">
                      <FileText size={20} className="text-indigo-600" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-base font-black text-slate-800 leading-tight">
                        Motif de consultation
                      </h3>
                      <p className="text-xs font-bold text-slate-500 mt-0.5 truncate">
                        Patient : <span className="text-blue-700 font-black">{motifModalData.patientName}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMotifModalData(null)}
                    aria-label="Fermer"
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div
                  dir="auto"
                  className="w-full p-4 rounded-2xl bg-slate-50 border border-slate-200 text-sm font-semibold text-slate-800 leading-relaxed whitespace-pre-wrap break-words selectable-text max-h-[55vh] overflow-y-auto"
                >
                  {motifModalData.motif}
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => setMotifModalData(null)}
                    className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider transition-all active:scale-95 shadow-sm cursor-pointer"
                  >
                    Fermer
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

      {/* Modal Popup pour Enregistrer / Modifier le Numéro de Téléphone (Portal) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {phoneModalPatient && (
            <div 
              className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
              onClick={() => {
                setPhoneModalPatient(null);
                setTempPhone("");
              }}
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 12 }}
                transition={{ duration: 0.16 }}
                className="bg-white rounded-3xl p-6 sm:p-7 w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden relative"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0 shadow-inner">
                      <Phone size={22} className="text-blue-600" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                        Enregistrer le numéro
                      </h3>
                      <p className="text-xs font-bold text-slate-500 mt-0.5 truncate max-w-[240px]">
                        Patient : <span className="text-blue-700 font-black">{phoneModalPatient.name}</span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setPhoneModalPatient(null);
                      setTempPhone("");
                    }}
                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X size={16} />
                  </button>
                </div>

                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (tempPhone.trim() && phoneModalPatient) {
                      const cleanPhone = tempPhone.trim();
                      const realId = phoneModalPatient.realId;
                      if (onUpdatePatientPhone) {
                        onUpdatePatientPhone(realId, cleanPhone);
                      } else {
                        try {
                          await fetch(`/api/patients/${realId}/phone`, {
                            method: "PATCH",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ phone: cleanPhone })
                          });
                        } catch (err) {
                          console.error("Failed to update phone", err);
                        }
                      }
                      setPhoneModalPatient(null);
                      setTempPhone("");
                    }
                  }}
                  className="space-y-5"
                >
                  <div>
                    <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider mb-2">
                      Numéro de téléphone
                    </label>
                    <div className="relative flex items-center">
                      <div className="absolute left-4 pointer-events-none text-slate-400">
                        <Phone size={18} />
                      </div>
                      <input 
                        type="tel"
                        value={tempPhone}
                        onChange={(e) => setTempPhone(e.target.value)}
                        placeholder="Ex: 0550 12 34 56 ou 06..."
                        className="w-full pl-12 pr-4 py-3.5 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none font-bold text-base text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all font-mono tracking-wide"
                        autoFocus
                      />
                    </div>
                    <p className="text-[11px] font-medium text-slate-400 mt-2">
                      Numéro de téléphone du patient pour le joindre en cas de besoin.
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <button 
                      type="button"
                      onClick={() => {
                        setPhoneModalPatient(null);
                        setTempPhone("");
                      }}
                      className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                    >
                      Annuler
                    </button>
                    <button 
                      type="submit"
                      disabled={!tempPhone.trim()}
                      className={`flex-1 py-3 px-4 rounded-xl text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        tempPhone.trim() 
                          ? 'bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20 active:scale-95' 
                          : 'bg-slate-300 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <Save size={15} />
                      <span>Enregistrer</span>
                    </button>
                  </div>
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}



      {/* Modal Popup pour Modifier le Motif de Consultation (Portal) */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {reasonModalPatient && (
            <div 
              className="fixed inset-0 z-[99999] flex items-start sm:items-center justify-center pt-10 sm:pt-4 p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200 overflow-y-auto"
              onClick={closeReasonEditModal}
            >
              <motion.div
                initial={{ scale: 0.95, opacity: 0, y: 12 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.95, opacity: 0, y: 12 }}
                transition={{ duration: 0.16 }}
                onClick={(e) => e.stopPropagation()}
                className="relative flex flex-col md:flex-row items-stretch md:items-start justify-center gap-3 w-full max-w-md md:max-w-none md:w-auto"
              >
                <div className="bg-white rounded-3xl p-6 sm:p-7 w-full md:w-[440px] shadow-2xl border border-slate-200 relative shrink-0">
                  <div className="flex items-start justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0 shadow-inner">
                        <FileText size={22} className="text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-base sm:text-lg font-black text-slate-800 leading-tight">
                          Modifier le motif
                        </h3>
                        <p className="text-xs font-bold text-slate-500 mt-0.5 truncate max-w-[240px]">
                          Patient : <span className="text-blue-700 font-black">{reasonModalPatient.name}</span>
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={closeReasonEditModal}
                      aria-label="Fermer"
                      className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveReasonFromModal();
                    }}
                    className="space-y-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <label className="block text-[11px] font-black uppercase text-slate-500 tracking-wider">
                          Motif de consultation
                        </label>
                        <button
                          type="button"
                          onClick={() => setIsReasonOptionsOpen((prev) => !prev)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                            isReasonOptionsOpen
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          <span>Liste des motifs</span>
                          <ChevronRight
                            size={13}
                            className={`transition-transform duration-150 ${
                              isReasonOptionsOpen ? 'rotate-90 md:rotate-180' : 'rotate-90 md:rotate-0'
                            }`}
                          />
                        </button>
                      </div>
                      <textarea
                        rows={3}
                        value={tempReason}
                        onChange={(e) => setTempReason(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            saveReasonFromModal();
                          } else if (e.key === 'Escape') {
                            e.preventDefault();
                            closeReasonEditModal();
                          }
                        }}
                        placeholder="Saisir le motif de consultation..."
                        dir="auto"
                        autoFocus
                        className="w-full px-4 py-3 bg-slate-50 border-2 border-slate-200 rounded-2xl outline-none font-semibold text-sm text-slate-800 focus:bg-white focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all resize-none"
                      />
                    </div>

                    <div className="flex items-center gap-3 pt-1">
                      <button 
                        type="button"
                        onClick={closeReasonEditModal}
                        className="flex-1 py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
                      >
                        Annuler
                      </button>
                      <button 
                        type="submit"
                        className="flex-1 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-black uppercase tracking-wider transition-all flex items-center justify-center gap-2 shadow-md shadow-blue-500/20 active:scale-95 cursor-pointer"
                      >
                        <Save size={15} />
                        <span>Enregistrer</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Panneau des options de motif déroulé à droite */}
                <AnimatePresence>
                  {isReasonOptionsOpen && (
                    <motion.div
                      initial={{ opacity: 0, x: -8, scale: 0.97 }}
                      animate={{ opacity: 1, x: 0, scale: 1 }}
                      exit={{ opacity: 0, x: -8, scale: 0.97 }}
                      transition={{ duration: 0.15 }}
                      className="bg-white rounded-3xl p-3.5 w-full md:w-64 shadow-2xl border border-slate-200 flex flex-col max-h-[340px] shrink-0"
                    >
                      <div className="px-2 pb-2.5 mb-2 border-b border-slate-100 flex items-center justify-between">
                        <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                          Choisir un motif
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-full">
                          {quickReasonOptions.length}
                        </span>
                      </div>

                      <div className="overflow-y-auto custom-scrollbar space-y-1.5 pr-0.5">
                        {getPatientProchainRdvOptions(reasonModalPatient.realId).map((prOpt) => {
                          const isSelected =
                            normalizeMotifText(tempReason) === normalizeMotifText(prOpt.reasonValue) ||
                            normalizeMotifText(tempReason) === normalizeMotifText(prOpt.rawText);
                          return (
                            <button
                              key={`reason-modal-prochain-rdv-${prOpt.id}`}
                              type="button"
                              onClick={() => setTempReason(prOpt.reasonValue)}
                              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                                isSelected
                                  ? 'bg-amber-400 border-amber-500 text-slate-950 shadow-xs'
                                  : 'bg-amber-50 hover:bg-amber-100 border-amber-300 text-amber-950'
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <Calendar size={13} className="shrink-0 text-amber-700" />
                                <div className="min-w-0">
                                  <span className="block truncate">{prOpt.rawText}</span>
                                  <span className="block text-[9px] font-black uppercase text-amber-800 truncate">
                                    Prochain RDV{prOpt.teethLabel ? ` • ${prOpt.teethLabel}` : ''}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                        {quickReasonOptions.map((opt) => {
                          const optionColor = opt.color || '#64748b';
                          const isSelected = normalizeMotifText(opt.label) === normalizeMotifText(tempReason);
                          const contrastText = getReadableContrastText(optionColor);

                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => setTempReason(opt.label)}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: optionColor,
                                      borderColor: optionColor,
                                      color: contrastText,
                                    }
                                  : {
                                      borderColor: `${optionColor}35`,
                                    }
                              }
                              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition-all text-left cursor-pointer border ${
                                isSelected
                                  ? 'shadow-xs'
                                  : 'text-slate-700 bg-slate-50/50 hover:bg-white'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span
                                  className="w-3 h-3 rounded-full shrink-0 border border-black/15"
                                  style={{
                                    backgroundColor: isSelected ? contrastText : optionColor,
                                  }}
                                />
                                <div className="min-w-0">
                                  <span className="block truncate">{opt.label}</span>
                                  {opt.specialtyLabel && (
                                    <span
                                      className="block text-[9px] font-bold truncate"
                                      style={{
                                        color: isSelected
                                          ? contrastText === '#ffffff'
                                            ? 'rgba(255,255,255,0.82)'
                                            : 'rgba(15,23,42,0.72)'
                                          : optionColor,
                                      }}
                                    >
                                      {opt.specialtyLabel}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {isSelected && <Check size={14} className="shrink-0 stroke-[2.6]" />}
                            </button>
                          );
                        })}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}

        </div>
  );
};

export default WaitingRoomTable;
