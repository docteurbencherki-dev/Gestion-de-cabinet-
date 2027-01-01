import React, { useState, useMemo, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  ChevronDown,
  Calendar as CalendarIcon, 
  DollarSign, 
  Users, 
  UserPlus,
  X, 
  Eye, 
  Clock, 
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  Receipt,
  FileText,
  Package,
  Lock,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
  Stethoscope,
  Check,
  Wallet,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { Treatment, Patient, Appointment } from '../types';
import { useCurrency, useSettings, APP_THEME_PALETTES, normalizeAppColorTheme } from '../context/SettingsContext';
import {
  matchesDoctorFilter,
  DOCTOR_COLOR_THEMES,
  normalizeDoctorName,
  getPatientTodayFinancialSummary,
  hasTreatmentActivityOnDate,
} from '../logic';
import {
  CLINIC_CHARGES_UPDATED_EVENT,
  getAnnualClinicCharges,
  getDailyClinicCharge,
  getMonthlyClinicCharges,
} from '../lib/clinicCharges';
import { getTranslation } from '../lib/translations';
import {
  computeYearlyVisibleNetTotal,
  shouldShowMonthlyNetAmount,
} from '../lib/statsNetVisibility';

export type DisplayMetric = 'revenue' | 'total_patients' | 'new_patients' | 'consumables';
export type MetricFilterMode = 'recette' | 'malades' | 'nouveaux';

interface FinancialCalendarViewProps {
  treatments: Treatment[];
  patients: Patient[];
  appointments: Appointment[];
  initialViewMode?: 'years' | 'year' | 'month';
  doctorOptions?: string[];
  defaultDoctorName?: string | null;
  isDoctorRestricted?: boolean;
  onClose?: () => void;
  onMinimize?: () => void;
  onSelectPatient?: (patientId: string) => void;
  lang?: 'fr' | 'ar' | 'en';
}

// Helper pour formater les prix avec .00 en petits caractères
const renderPriceWithCents = (amount: number, suffix: string = '', hideCentsOnMobile: boolean = false) => {
  const isNegative = amount < 0;
  const absFormatted = Math.abs(amount).toLocaleString('fr-FR');
  const isArabic = Boolean(suffix && /[\u0600-\u06FF]/.test(suffix));
  if (isArabic) {
    return (
      <span dir="rtl" className="inline-flex items-baseline gap-1">
        <span dir="ltr" className="inline-flex items-baseline gap-0.5">
          {isNegative ? '-' : ''}{absFormatted}
          <span className={`text-[0.68em] font-bold opacity-80 select-none ${hideCentsOnMobile ? 'hidden sm:inline' : ''}`}>.00</span>
        </span>
        {suffix ? <span>{suffix}</span> : null}
      </span>
    );
  }
  return (
    <span dir="ltr" className="inline-flex items-baseline gap-0.5">
      {isNegative ? '-' : ''}{absFormatted}
      <span className={`text-[0.68em] font-bold opacity-80 select-none ${hideCentsOnMobile ? 'hidden sm:inline' : ''}`}>.00</span>
      {suffix ? <span className="ml-1">{suffix}</span> : null}
    </span>
  );
};


interface PaymentItem {
  id: string;
  patientId: string;
  patientName: string;
  amount: number;
  dateStr: string; // YYYY-MM-DD
  time?: string;
  type: string;
  details?: string;
}

const MONTH_NAMES_MAP: Record<string, string[]> = {
  fr: [
    'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'
  ],
  ar: [
    'جانفي', 'فيفري', 'مارس', 'أفريل', 'ماي', 'جوان',
    'جويلية', 'أوت', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ],
  en: [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ]
};

const WEEK_DAYS_MAP: Record<string, string[]> = {
  fr: ['Samedi', 'Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi'],
  ar: ['السبت', 'الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'],
  en: ['Saturday', 'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday']
};

// Options de métrique pour le sélecteur déroulant unique
const METRIC_OPTIONS: Array<{
  id: DisplayMetric;
  label: string;
  activeBg: string;
  activeRing: string;
}> = [
  {
    id: 'revenue',
    label: 'Prix',
    activeBg: 'bg-emerald-600 text-white shadow-emerald-600/40',
    activeRing: 'ring-emerald-400/40'
  },
  {
    id: 'total_patients',
    label: 'Nombre total des malades',
    activeBg: 'bg-blue-600 text-white shadow-blue-600/40',
    activeRing: 'ring-blue-400/40'
  },
  {
    id: 'new_patients',
    label: 'Nouveaux patients inscrits',
    activeBg: 'bg-purple-600 text-white shadow-purple-600/40',
    activeRing: 'ring-purple-400/40'
  },
  {
    id: 'consumables',
    label: 'Consommables',
    activeBg: 'bg-teal-600 text-white shadow-teal-600/40',
    activeRing: 'ring-teal-400/40'
  }
];

// Helper to normalize any date string or Date into YYYY-MM-DD
const normalizeDateStr = (rawDate: any): string | null => {
  if (!rawDate) return null;
  if (typeof rawDate === 'string') {
    const trimmed = rawDate.trim();
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      return trimmed.substring(0, 10);
    }
    const d = new Date(trimmed);
    if (!isNaN(d.getTime())) {
      const y = d.getFullYear();
      const m = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      return `${y}-${m}-${day}`;
    }
  } else if (rawDate instanceof Date && !isNaN(rawDate.getTime())) {
    const y = rawDate.getFullYear();
    const m = String(rawDate.getMonth() + 1).padStart(2, '0');
    const day = String(rawDate.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
  return null;
};

// Helper pour déterminer la date d'inscription d'un patient
const getPatientRegistrationDate = (p: Patient): string | null => {
  return normalizeDateStr(
    p.registration_date || 
    p.created_at || 
    (p as any).date_inscription || 
    (p as any).date
  );
};

export const FinancialCalendarView: React.FC<FinancialCalendarViewProps> = ({
  treatments: rawTreatments,
  patients: rawPatients,
  appointments: rawAppointments,
  initialViewMode = 'month',
  doctorOptions,
  defaultDoctorName,
  isDoctorRestricted = false,
  onClose,
  onMinimize,
  onSelectPatient,
  lang = 'fr'
}) => {
  const currency = useCurrency(lang);
  const { receptionSettings } = useSettings();
  const appTheme = APP_THEME_PALETTES[normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme)];
  const [isSimActive, setIsSimActive] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem('clinic_simulation_active') === 'true' &&
        localStorage.getItem('clinic_simulator_deleted') !== 'true'
      );
    } catch {
      return false;
    }
  });
  const [bilanDateStr, setBilanDateStr] = useState<string | null>(null);

  useEffect(() => {
    const syncSimFlag = () => {
      try {
        setIsSimActive(
          localStorage.getItem('clinic_simulation_active') === 'true' &&
          localStorage.getItem('clinic_simulator_deleted') !== 'true'
        );
      } catch {
        setIsSimActive(false);
      }
    };
    window.addEventListener('clinic-simulation-toggled', syncSimFlag);
    window.addEventListener('storage', syncSimFlag);
    return () => {
      window.removeEventListener('clinic-simulation-toggled', syncSimFlag);
      window.removeEventListener('storage', syncSimFlag);
    };
  }, []);

  const resolvedDoctorOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    const pushUnique = (raw?: string | null) => {
      const name = (raw || '').trim();
      if (!name) return;
      const norm = normalizeDoctorName(name);
      if (!norm || seen.has(norm)) return;
      seen.add(norm);
      list.push(name);
    };

    if (isDoctorRestricted) {
      pushUnique(defaultDoctorName);
      return list;
    }

    (doctorOptions || []).forEach(pushUnique);
    if (list.length === 0) {
      pushUnique(defaultDoctorName);
      pushUnique(receptionSettings?.clinicDoctorName);
    }
    return list;
  }, [doctorOptions, defaultDoctorName, isDoctorRestricted, receptionSettings?.clinicDoctorName]);

  const canSwitchDoctor = !isDoctorRestricted && resolvedDoctorOptions.length > 1;
  const fallbackDoctorLabel =
    (defaultDoctorName || '').trim() ||
    resolvedDoctorOptions[0] ||
    (receptionSettings?.clinicDoctorName || '').trim() ||
    'admin';

  const defaultSelectedDoctor = useMemo(() => {
    if (!canSwitchDoctor) return null;
    const adminOption = resolvedDoctorOptions.find((doc) => matchesDoctorFilter(doc, 'admin'));
    if (adminOption) return adminOption;
    if (defaultDoctorName) {
      const matched = resolvedDoctorOptions.find((doc) =>
        matchesDoctorFilter(doc, defaultDoctorName)
      );
      if (matched) return matched;
    }
    return resolvedDoctorOptions[0] || null;
  }, [canSwitchDoctor, resolvedDoctorOptions, defaultDoctorName]);

  const hasInitializedDoctorRef = useRef(canSwitchDoctor);
  const [selectedDoctorName, setSelectedDoctorName] = useState<string | null>(() => defaultSelectedDoctor);
  const [openDoctorMenuBar, setOpenDoctorMenuBar] = useState<'days' | 'months' | 'years' | null>(null);
  const [doctorMenuCoords, setDoctorMenuCoords] = useState<{ top?: number; bottom?: number; left: number } | null>(null);
  const doctorButtonRefs = useRef<Record<'days' | 'months' | 'years', HTMLButtonElement | null>>({
    days: null,
    months: null,
    years: null,
  });

  useEffect(() => {
    if (!canSwitchDoctor) {
      if (selectedDoctorName !== null) setSelectedDoctorName(null);
      if (openDoctorMenuBar !== null) setOpenDoctorMenuBar(null);
      return;
    }
    if (!hasInitializedDoctorRef.current) {
      hasInitializedDoctorRef.current = true;
      if (selectedDoctorName === null && defaultSelectedDoctor) {
        setSelectedDoctorName(defaultSelectedDoctor);
      }
      return;
    }
    if (
      selectedDoctorName &&
      !resolvedDoctorOptions.some((doc) => matchesDoctorFilter(doc, selectedDoctorName))
    ) {
      setSelectedDoctorName(defaultSelectedDoctor);
    }
  }, [canSwitchDoctor, resolvedDoctorOptions, selectedDoctorName, openDoctorMenuBar, defaultSelectedDoctor]);

  const updateDoctorMenuCoords = (barKey: 'days' | 'months' | 'years') => {
    const btn = doctorButtonRefs.current[barKey];
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 240;
    const centeredLeft = rect.left + rect.width / 2 - menuWidth / 2;
    const clampedLeft = Math.max(12, Math.min(centeredLeft, window.innerWidth - menuWidth - 12));
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUpward = spaceBelow < 240 && rect.top > spaceBelow;
    setDoctorMenuCoords(
      openUpward
        ? { bottom: Math.max(12, window.innerHeight - rect.top + 8), left: clampedLeft }
        : { top: Math.max(12, rect.bottom + 8), left: clampedLeft }
    );
  };

  const basePatients = useMemo(() => {
    if (isSimActive) return rawPatients || [];
    return (rawPatients || []).filter(p => !String(p.id).startsWith('sim-'));
  }, [rawPatients, isSimActive]);

  const baseTreatments = useMemo(() => {
    if (isSimActive) return rawTreatments || [];
    return (rawTreatments || []).filter(
      t => !String(t.id).startsWith('sim-') && !String(t.patientId).startsWith('sim-')
    );
  }, [rawTreatments, isSimActive]);

  const baseAppointments = useMemo(() => {
    if (isSimActive) return rawAppointments || [];
    return (rawAppointments || []).filter(
      a => !String(a.id).startsWith('sim-') && !String(a.patientId).startsWith('sim-')
    );
  }, [rawAppointments, isSimActive]);

  const activeDoctorFilter = canSwitchDoctor ? selectedDoctorName : null;

  const patients = useMemo(() => {
    if (!activeDoctorFilter) return basePatients;
    return basePatients.filter((p) => {
      if (matchesDoctorFilter(p.doctor, activeDoctorFilter)) return true;
      const realId = String((p as any).patient_id || p.id);
      if (
        baseTreatments.some(
          (t) =>
            String(t.patientId || (t as any).patient_id) === realId &&
            matchesDoctorFilter(t.doctor, activeDoctorFilter)
        )
      ) {
        return true;
      }
      if (
        baseAppointments.some(
          (a) =>
            String(a.patientId) === realId &&
            matchesDoctorFilter(a.doctor, activeDoctorFilter)
        )
      ) {
        return true;
      }
      return false;
    });
  }, [basePatients, baseTreatments, baseAppointments, activeDoctorFilter]);

  const filteredPatientIds = useMemo(() => {
    const set = new Set<string>();
    patients.forEach((p) => {
      set.add(String((p as any).patient_id || p.id));
      set.add(String(p.id));
    });
    return set;
  }, [patients]);

  const treatments = useMemo(() => {
    if (!activeDoctorFilter) return baseTreatments;
    return baseTreatments.filter((t) => {
      if (t.doctor) {
        return matchesDoctorFilter(t.doctor, activeDoctorFilter);
      }
      const pid = String(t.patientId || (t as any).patient_id || '');
      return Boolean(pid && filteredPatientIds.has(pid));
    });
  }, [baseTreatments, activeDoctorFilter, filteredPatientIds]);

  const appointments = useMemo(() => {
    if (!activeDoctorFilter) return baseAppointments;
    const patientDoctorById = new Map<string, string>();
    basePatients.forEach((p) => {
      if (p?.id && p?.doctor) {
        patientDoctorById.set(String(p.id), p.doctor);
      }
    });
    return baseAppointments.filter((a) => {
      const fallbackPatientDoc = a.patientId ? patientDoctorById.get(String(a.patientId)) : undefined;
      return matchesDoctorFilter(a.doctor, activeDoctorFilter, fallbackPatientDoc);
    });
  }, [baseAppointments, basePatients, activeDoctorFilter]);

  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);
  const monthNames = ui.months;
  const weekDays = WEEK_DAYS_MAP[lang] || WEEK_DAYS_MAP.fr;
  const isRtl = lang === 'ar';
  const now = new Date();
  const [currentYear, setCurrentYear] = useState<number>(now.getFullYear());
  const [currentMonth, setCurrentMonth] = useState<number>(now.getMonth()); // 0-11
  const [showDailyView, setShowDailyView] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'years' | 'year' | 'month'>(initialViewMode);
  const [yearsStart, setYearsStart] = useState<number>(now.getFullYear());
  const [selectedDayDetails, setSelectedDayDetails] = useState<string | null>(null); // YYYY-MM-DD
  const [displayMetric, setDisplayMetric] = useState<DisplayMetric>('revenue');
  const [metricFilterMode, setMetricFilterMode] = useState<MetricFilterMode>('recette');
  const [isMetricDropdownOpen, setIsMetricDropdownOpen] = useState<boolean>(false);
  const metricDropdownRef = useRef<HTMLDivElement>(null);
  const dropdownTimeoutRef = useRef<any>(null);
  const lastMonthClickRef = useRef<{ monthIndex: number; timestamp: number } | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const daySectionRef = useRef<HTMLDivElement>(null);
  const monthSectionRef = useRef<HTMLDivElement>(null);
  const yearSectionRef = useRef<HTMLDivElement>(null);
  const programmaticScrollUntilRef = useRef<number>(0);

  useEffect(() => {
    if (!openDoctorMenuBar) return;
    updateDoctorMenuCoords(openDoctorMenuBar);

    const handleClose = () => setOpenDoctorMenuBar(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    const scroller = scrollContainerRef.current;

    window.addEventListener('resize', handleClose);
    window.addEventListener('keydown', handleKeyDown);
    if (scroller) scroller.addEventListener('scroll', handleClose, { passive: true });
    return () => {
      window.removeEventListener('resize', handleClose);
      window.removeEventListener('keydown', handleKeyDown);
      if (scroller) scroller.removeEventListener('scroll', handleClose);
    };
  }, [openDoctorMenuBar]);

  const [isYearMenuOpen, setIsYearMenuOpen] = useState<boolean>(false);
  const [yearMenuCoords, setYearMenuCoords] = useState<{ top: number; left: number } | null>(null);
  const yearButtonRef = useRef<HTMLButtonElement | null>(null);

  const updateYearMenuCoords = () => {
    const btn = yearButtonRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = 176;
    const preferredLeft = isRtl ? rect.right - menuWidth : rect.left;
    const left = Math.max(8, Math.min(preferredLeft, window.innerWidth - menuWidth - 8));
    setYearMenuCoords({ top: rect.bottom + 6, left });
  };

  useEffect(() => {
    if (!isYearMenuOpen) return;
    updateYearMenuCoords();

    const handleClose = () => setIsYearMenuOpen(false);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    const scroller = scrollContainerRef.current;

    window.addEventListener('resize', handleClose);
    window.addEventListener('keydown', handleKeyDown);
    if (scroller) scroller.addEventListener('scroll', handleClose, { passive: true });
    return () => {
      window.removeEventListener('resize', handleClose);
      window.removeEventListener('keydown', handleKeyDown);
      if (scroller) scroller.removeEventListener('scroll', handleClose);
    };
  }, [isYearMenuOpen]);

  // Consommables enregistrés
  const [consommables, setConsommables] = useState<any[]>(() => {
    try {
      const saved = localStorage.getItem('clinic_consommables_v1');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [chargesVersion, setChargesVersion] = useState(0);

  useEffect(() => {
    const handleStorageChange = () => {
      try {
        const saved = localStorage.getItem('clinic_consommables_v1');
        if (saved) setConsommables(JSON.parse(saved));
      } catch {}
      setChargesVersion((v) => v + 1);
    };
    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('clinic-simulation-toggled', handleStorageChange);
    window.addEventListener(CLINIC_CHARGES_UPDATED_EVENT, handleStorageChange);
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('clinic-simulation-toggled', handleStorageChange);
      window.removeEventListener(CLINIC_CHARGES_UPDATED_EVENT, handleStorageChange);
    };
  }, []);

  // Empêcher le défilement de l'arrière-plan
  useEffect(() => {
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, []);

  const handleMouseEnterDropdown = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
      dropdownTimeoutRef.current = null;
    }
    setIsMetricDropdownOpen(true);
  };

  const handleMouseLeaveDropdown = () => {
    if (dropdownTimeoutRef.current) {
      clearTimeout(dropdownTimeoutRef.current);
    }
    dropdownTimeoutRef.current = setTimeout(() => {
      setIsMetricDropdownOpen(false);
    }, 200);
  };

  // Fermer le menu déroulant lors d'un clic à l'extérieur
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (metricDropdownRef.current && !metricDropdownRef.current.contains(event.target as Node)) {
        setIsMetricDropdownOpen(false);
      }
    };
    if (isMetricDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (dropdownTimeoutRef.current) {
        clearTimeout(dropdownTimeoutRef.current);
      }
    };
  }, [isMetricDropdownOpen]);

  const currentMetricOption = useMemo(() => {
    return METRIC_OPTIONS.find(m => m.id === displayMetric) || METRIC_OPTIONS[0];
  }, [displayMetric]);

  const scrollToSection = (target: 'years' | 'year' | 'month', instant = false) => {
    setViewMode(target);
    const container = scrollContainerRef.current;
    const targetEl =
      target === 'month'
        ? daySectionRef.current
        : target === 'year'
          ? monthSectionRef.current
          : yearSectionRef.current;
    if (!container || !targetEl) return;
    if (!instant) {
      programmaticScrollUntilRef.current = Date.now() + 700;
    }
    const targetTop =
      targetEl.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop;
    container.scrollTo({
      top: Math.max(0, targetTop),
      behavior: instant ? 'auto' : 'smooth',
    });
  };

  useEffect(() => {
    if (initialViewMode === 'years') {
      const id = requestAnimationFrame(() => {
        scrollToSection(initialViewMode, true);
      });
      return () => cancelAnimationFrame(id);
    }
  }, [initialViewMode]);

  const handleContainerScroll = () => {
    if (Date.now() < programmaticScrollUntilRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const triggerY = containerRect.top + containerRect.height * 0.35;
    const dayTop = showDailyView ? (daySectionRef.current?.getBoundingClientRect().top ?? Infinity) : Infinity;
    if (showDailyView && dayTop <= triggerY) {
      setViewMode((prev) => (prev === 'month' ? prev : 'month'));
    } else {
      setViewMode((prev) => (prev === 'year' ? prev : 'year'));
    }
  };

  const handleMonthCardClick = (_monthIndex: number) => {
    lastMonthClickRef.current = null;
  };

  const handleMonthCardDoubleClick = (_monthIndex: number) => {
    lastMonthClickRef.current = null;
  };

  useEffect(() => {
    if (!showDailyView) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !selectedDayDetails && !openDoctorMenuBar) {
        setShowDailyView(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [showDailyView, selectedDayDetails, openDoctorMenuBar]);

  // Quick lookup for patient name
  const patientMap = useMemo(() => {
    const map = new Map<string, Patient>();
    (patients || []).forEach(p => {
      map.set(String(p.id), p);
    });
    return map;
  }, [patients]);

  // Aggregate all individual payment items
  const paymentRecords = useMemo<PaymentItem[]>(() => {
    const list: PaymentItem[] = [];

    (treatments || []).forEach((t: any) => {
      const pat = patientMap.get(String(t.patientId));
      const patientName = pat?.full_name || pat?.name || `Patient #${t.patientId}`;
      let hasExplicitSubPayments = false;

      // 1. Explicit payments array
      if (t.payments && Array.isArray(t.payments) && t.payments.length > 0) {
        t.payments.forEach((pm: any, idx: number) => {
          if (!pm) return;
          const amt = Number(pm.amount || pm.paid) || 0;
          if (amt > 0) {
            const dateStr = normalizeDateStr(pm.date || pm.created_at || t.date || t.created_at);
            if (dateStr) {
              list.push({
                id: `${t.id}-pm-${idx}`,
                patientId: String(t.patientId),
                patientName,
                amount: amt,
                dateStr,
                time: pm.time || (pm.created_at ? pm.created_at.substring(11, 16) : undefined),
                type: pm.method ? `Versement (${pm.method})` : 'Versement',
                details: pm.notes || t.acte_realise || t.type
              });
              hasExplicitSubPayments = true;
            }
          }
        });
      }

      // 2. SubSessions
      if (t.subSessions && Array.isArray(t.subSessions) && t.subSessions.length > 0) {
        t.subSessions.forEach((sub: any, idx: number) => {
          if (!sub) return;
          const amt = Number(sub.paid) || 0;
          if (amt > 0) {
            const dateStr = normalizeDateStr(sub.date || sub.created_at || t.date || t.created_at);
            if (dateStr) {
              list.push({
                id: `${t.id}-sub-${idx}`,
                patientId: String(t.patientId),
                patientName,
                amount: amt,
                dateStr,
                time: sub.time,
                type: 'Séance de soin',
                details: sub.act || sub.observation || t.acte_realise || t.type
              });
              hasExplicitSubPayments = true;
            }
          }
        });
      }

      // 3. Parodontologie installments
      if (t.parodontologieData?.financial?.installments && Array.isArray(t.parodontologieData.financial.installments)) {
        t.parodontologieData.financial.installments.forEach((inst: any, idx: number) => {
          if (!inst) return;
          const amt = Number(inst.amount) || 0;
          if (amt > 0) {
            const dateStr = normalizeDateStr(inst.date || t.date || t.created_at);
            if (dateStr) {
              list.push({
                id: `${t.id}-paro-${idx}`,
                patientId: String(t.patientId),
                patientName,
                amount: amt,
                dateStr,
                type: 'Versement Parodontologie',
                details: inst.note || 'Échéance Parodontie'
              });
              hasExplicitSubPayments = true;
            }
          }
        });
      }

      // 4. Prothèse Totale installments
      if (t.protheseTotaleData?.financial?.installments && Array.isArray(t.protheseTotaleData.financial.installments)) {
        t.protheseTotaleData.financial.installments.forEach((inst: any, idx: number) => {
          if (!inst) return;
          const amt = Number(inst.amount) || 0;
          if (amt > 0) {
            const dateStr = normalizeDateStr(inst.date || t.date || t.created_at);
            if (dateStr) {
              list.push({
                id: `${t.id}-proth-${idx}`,
                patientId: String(t.patientId),
                patientName,
                amount: amt,
                dateStr,
                type: 'Versement Prothèse Totale',
                details: inst.note || 'Échéance Prothèse'
              });
              hasExplicitSubPayments = true;
            }
          }
        });
      }

      // 5. Standard or direct treatments / versements
      if (!hasExplicitSubPayments) {
        const isVersement = Boolean(
          t.isVersement || 
          t.type === "Versement" || 
          t.type === "Versement Global" || 
          t.type === "تسديد" || 
          t.type === "تسديد شامل" || 
          t.acte_realise === "Versement effectué" || 
          t.acte_realise === "وصل دفع (فارسمو)"
        );
        const amt = isVersement ? (Number(t.paid) || Number(t.price) || 0) : (Number(t.paid) || 0);
        if (amt > 0) {
          const dateStr = normalizeDateStr(t.date || t.created_at);
          if (dateStr) {
            list.push({
              id: `${t.id}-direct`,
              patientId: String(t.patientId),
              patientName,
              amount: amt,
              dateStr,
              type: isVersement ? 'Versement' : (t.type || 'Soin dentaire'),
              details: t.acte_realise || t.observation || t.description
            });
          }
        }
      }
    });

    return list;
  }, [treatments, patientMap]);

  // Map of date -> total revenue & payments
  const dailyFinancialData = useMemo(() => {
    const dataMap = new Map<string, { 
      revenue: number; 
      payments: PaymentItem[]; 
      patientIds: Set<string>;
      newPatientIds: Set<string>;
      consumablesTotal: number;
      consumablesList: any[];
    }>();

    // Map payments
    paymentRecords.forEach(p => {
      let entry = dataMap.get(p.dateStr);
      if (!entry) {
        entry = { revenue: 0, payments: [], patientIds: new Set<string>(), newPatientIds: new Set<string>(), consumablesTotal: 0, consumablesList: [] };
        dataMap.set(p.dateStr, entry);
      }
      entry.revenue += p.amount;
      entry.payments.push(p);
      if (p.patientId) entry.patientIds.add(p.patientId);
    });

    // Also factor in appointments and patient registrations for patient count per day
    (patients || []).forEach(pat => {
      const regDate = getPatientRegistrationDate(pat);
      if (regDate) {
        let entry = dataMap.get(regDate);
        if (!entry) {
          entry = { revenue: 0, payments: [], patientIds: new Set<string>(), newPatientIds: new Set<string>(), consumablesTotal: 0, consumablesList: [] };
          dataMap.set(regDate, entry);
        }
        entry.patientIds.add(String(pat.id));
        entry.newPatientIds.add(String(pat.id));
      }
    });

    (appointments || []).forEach(app => {
      const appDate = normalizeDateStr(app.date);
      if (appDate) {
        let entry = dataMap.get(appDate);
        if (!entry) {
          entry = { revenue: 0, payments: [], patientIds: new Set<string>(), newPatientIds: new Set<string>(), consumablesTotal: 0, consumablesList: [] };
          dataMap.set(appDate, entry);
        }
        if (app.patientId) entry.patientIds.add(String(app.patientId));
      }
    });

    // Factor in consumables purchases per day
    (consommables || []).forEach((c: any) => {
      const cDate = normalizeDateStr(c.date);
      if (cDate) {
        let entry = dataMap.get(cDate);
        if (!entry) {
          entry = { revenue: 0, payments: [], patientIds: new Set<string>(), newPatientIds: new Set<string>(), consumablesTotal: 0, consumablesList: [] };
          dataMap.set(cDate, entry);
        }
        entry.consumablesTotal += (Number(c.amount) || 0);
        entry.consumablesList.push(c);
      }
    });

    return dataMap;
  }, [paymentRecords, patients, appointments, consommables]);

  // Navigation de date pour le Bilan du jour
  const realTodayKey = normalizeDateStr(new Date()) || '';
  const activeBilanDateKey = bilanDateStr || realTodayKey;
  const isViewingBilanToday = activeBilanDateKey === realTodayKey;

  const shiftBilanDate = (deltaDays: number) => {
    const parts = activeBilanDateKey.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return;
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    dt.setDate(dt.getDate() + deltaDays);
    const nextKey = normalizeDateStr(dt);
    if (!nextKey || nextKey > realTodayKey) return;
    setBilanDateStr(nextKey === realTodayKey ? null : nextKey);
  };

  const formatBilanNavLabel = (dateStr: string): string => {
    if (!dateStr || dateStr === realTodayKey) return "Aujourd'hui";
    const parts = dateStr.split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return dateStr;
    const [y, m, d] = parts;
    const dt = new Date(y, m - 1, d);
    if (isNaN(dt.getTime())) return dateStr;
    const weekdays = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
    const monthsShort = [
      'jan', 'fév', 'mar', 'avr', 'mai', 'juin',
      'juil', 'août', 'sep', 'oct', 'nov', 'déc'
    ];
    const currentYearNum = Number(realTodayKey.split('-')[0]);
    const yearSuffix = y !== currentYearNum ? ` ${y}` : '';
    return `${weekdays[dt.getDay()]} ${d} ${monthsShort[m - 1]}${yearSuffix}`;
  };

  // Bilan du jour : patients traités, recette totale encaissée et reste à payer pour la date sélectionnée
  const todaySummary = useMemo(() => {
    const parts = activeBilanDateKey.split('-').map(Number);
    const targetDate = parts.length === 3 && !parts.some(isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
    const treatedIds = new Set<string>();

    (treatments || []).forEach((t: any) => {
      if (!t) return;
      const pid = String(t.patientId || t.patient_id || '').trim();
      if (!pid) return;
      if (hasTreatmentActivityOnDate(t, activeBilanDateKey)) {
        treatedIds.add(pid);
      }
    });

    paymentRecords.forEach((pm) => {
      if (pm.dateStr === activeBilanDateKey && pm.patientId) {
        treatedIds.add(String(pm.patientId));
      }
    });

    let totalPaid = 0;
    let totalDue = 0;
    let totalRemaining = 0;

    treatedIds.forEach((pid) => {
      const fin = getPatientTodayFinancialSummary(pid, treatments, activeBilanDateKey, patients);
      totalPaid += fin.paidToday;
      totalDue += fin.dueToday;
      totalRemaining += fin.remainingToday;
    });

    const formattedLabel = targetDate.toLocaleDateString('fr-FR', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const targetYear = targetDate.getFullYear();
    const dailyCharges = getDailyClinicCharge(targetYear);
    const consumablesToday = dailyFinancialData.get(activeBilanDateKey)?.consumablesTotal || 0;
    const netToday = totalPaid - consumablesToday - dailyCharges;

    return {
      dateLabel: formattedLabel.charAt(0).toUpperCase() + formattedLabel.slice(1),
      treatedCount: treatedIds.size,
      totalPaid,
      totalDue,
      totalRemaining,
      consumablesToday,
      dailyCharges,
      netToday,
    };
  }, [treatments, paymentRecords, patients, activeBilanDateKey, dailyFinancialData, chargesVersion]);

  // Données annuelles pour la vue des années (affiche uniquement les années avec des patients enregistrés / activité réelle)
  const allYearsData = useMemo(() => {
    const currentYearNum = now.getFullYear();
    const candidateYears = new Set<number>();

    // 1. Années où des patients ont été enregistrés
    (patients || []).forEach(p => {
      const regDate = getPatientRegistrationDate(p);
      if (regDate) {
        const y = parseInt(regDate.split('-')[0], 10);
        if (!isNaN(y) && y >= 2000 && y <= currentYearNum) {
          candidateYears.add(y);
        }
      }
    });

    // 2. Années avec des transactions de paiement / soins
    paymentRecords.forEach(pm => {
      if (pm.dateStr) {
        const y = parseInt(pm.dateStr.split('-')[0], 10);
        if (!isNaN(y) && y >= 2000 && y <= currentYearNum) {
          candidateYears.add(y);
        }
      }
    });

    // 3. Années avec des rendez-vous
    (appointments || []).forEach(app => {
      const appDate = normalizeDateStr(app.date);
      if (appDate) {
        const y = parseInt(appDate.split('-')[0], 10);
        if (!isNaN(y) && y >= 2000 && y <= currentYearNum) {
          candidateYears.add(y);
        }
      }
    });

    // S'assurer que l'année en cours est toujours présente
    candidateYears.add(currentYearNum);

    // Tri par ordre chronologique décroissant (l'année la plus récente en premier)
    const sortedYears = Array.from(candidateYears).sort((a, b) => b - a);

    const yearsList = sortedYears.map((yr) => {
      const yearPrefix = `${yr}-`;

      let revenue = 0;
      const patientIds = new Set<string>();
      const newPatientIds = new Set<string>();

      paymentRecords.forEach(pm => {
        if (pm.dateStr.startsWith(yearPrefix)) {
          revenue += pm.amount;
          if (pm.patientId) patientIds.add(pm.patientId);
        }
      });

      (patients || []).forEach(p => {
        const regDate = getPatientRegistrationDate(p);
        if (regDate && regDate.startsWith(yearPrefix)) {
          patientIds.add(String(p.id));
          newPatientIds.add(String(p.id));
        }
      });

      (appointments || []).forEach(app => {
        const appDate = normalizeDateStr(app.date);
        if (appDate && appDate.startsWith(yearPrefix)) {
          if (app.patientId) patientIds.add(String(app.patientId));
        }
      });

      let consumablesTotal = 0;
      (consommables || []).forEach((c: any) => {
        const cDate = normalizeDateStr(c.date);
        if (cDate && cDate.startsWith(yearPrefix)) {
          consumablesTotal += (Number(c.amount) || 0);
        }
      });

      const chargesTotal = getAnnualClinicCharges(yr);
      const netAmount = revenue - consumablesTotal - chargesTotal;

      return {
        year: yr,
        revenue,
        patientCount: patientIds.size,
        newPatientsCount: newPatientIds.size,
        consumablesTotal,
        chargesTotal,
        netAmount
      };
    }).filter(y => {
      // Conserver uniquement les années qui ont des patients enregistrés, du revenu, ou l'année en cours
      return y.patientCount > 0 || y.revenue > 0 || y.year === currentYearNum;
    });

    const maxYearRevenue = Math.max(...yearsList.map(y => y.revenue), 1);
    const maxYearPatients = Math.max(...yearsList.map(y => y.patientCount), 1);
    const maxYearNewPatients = Math.max(...yearsList.map(y => y.newPatientsCount), 1);
    const totalAllYearsRevenue = yearsList.reduce((s, y) => s + y.revenue, 0);
    const totalAllYearsPatients = yearsList.reduce((s, y) => s + y.patientCount, 0);
    const totalAllYearsNewPatients = yearsList.reduce((s, y) => s + y.newPatientsCount, 0);
    const totalAllYearsConsumables = yearsList.reduce((s, y) => s + y.consumablesTotal, 0);

    return {
      years: yearsList,
      maxYearRevenue,
      maxYearPatients,
      maxYearNewPatients,
      totalAllYearsRevenue,
      totalAllYearsPatients,
      totalAllYearsNewPatients,
      totalAllYearsConsumables
    };
  }, [paymentRecords, patients, appointments, consommables]);

  const thisCalendarYear = now.getFullYear();
  const dropdownYears = useMemo(() => {
    const yearsSet = new Set<number>();
    allYearsData.years.forEach((item) => yearsSet.add(item.year));
    for (let y = thisCalendarYear; y >= thisCalendarYear - 6; y--) {
      yearsSet.add(y);
    }
    yearsSet.add(currentYear);
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [allYearsData.years, currentYear, thisCalendarYear]);

  // Monthly stats for the currently selected year (12 months)
  const yearlyMonthsData = useMemo(() => {
    const yearPrefix = `${currentYear}-`;
    const monthlyCharges = getMonthlyClinicCharges(currentYear);
    const months = Array.from({ length: 12 }, (_, idx) => {
      const monthStr = String(idx + 1).padStart(2, '0');
      const prefix = `${yearPrefix}${monthStr}`;
      
      let revenue = 0;
      const patientIds = new Set<string>();
      const newPatientIds = new Set<string>();
      let transactionsCount = 0;

      paymentRecords.forEach(pm => {
        if (pm.dateStr.startsWith(prefix)) {
          revenue += pm.amount;
          transactionsCount += 1;
          if (pm.patientId) patientIds.add(pm.patientId);
        }
      });

      // Add registrations / appointments
      (patients || []).forEach(p => {
        const regDate = getPatientRegistrationDate(p);
        if (regDate && regDate.startsWith(prefix)) {
          patientIds.add(String(p.id));
          newPatientIds.add(String(p.id));
        }
      });

      (appointments || []).forEach(app => {
        const appDate = normalizeDateStr(app.date);
        if (appDate && appDate.startsWith(prefix)) {
          if (app.patientId) patientIds.add(String(app.patientId));
        }
      });

      // Factor in monthly consumables
      let consumablesTotal = 0;
      (consommables || []).forEach((c: any) => {
        const cDate = normalizeDateStr(c.date);
        if (cDate && cDate.startsWith(prefix)) {
          consumablesTotal += (Number(c.amount) || 0);
        }
      });

      const chargesTotal = monthlyCharges[idx] || 0;

      return {
        monthIndex: idx,
        name: monthNames[idx],
        revenue,
        patientCount: patientIds.size,
        newPatientsCount: newPatientIds.size,
        consumablesTotal,
        chargesTotal,
        transactionsCount
      };
    });

    const totalYearRevenue = months.reduce((sum, m) => sum + m.revenue, 0);
    const totalYearPatients = months.reduce((sum, m) => sum + m.patientCount, 0);
    const totalYearNewPatients = months.reduce((sum, m) => sum + m.newPatientsCount, 0);
    const totalYearConsumables = months.reduce((sum, m) => sum + m.consumablesTotal, 0);
    const totalYearCharges = months.reduce((sum, m) => sum + m.chargesTotal, 0);
    const maxMonthRevenue = Math.max(...months.map(m => m.revenue), 1);
    const maxMonthPatients = Math.max(...months.map(m => m.patientCount), 1);
    const maxMonthNewPatients = Math.max(...months.map(m => m.newPatientsCount), 1);
    const maxMonthConsumables = Math.max(...months.map(m => m.consumablesTotal), 1);

    return {
      months,
      totalYearRevenue,
      totalYearPatients,
      totalYearNewPatients,
      totalYearConsumables,
      totalYearCharges,
      maxMonthRevenue,
      maxMonthPatients,
      maxMonthNewPatients,
      maxMonthConsumables
    };
  }, [currentYear, paymentRecords, patients, appointments, consommables, chargesVersion]);

  // Current month stats & days grid
  const monthCalendarData = useMemo(() => {
    const year = currentYear;
    const month = currentMonth;
    const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;

    // Calculate total revenue & consumables for this month
    let monthRevenue = 0;
    let monthConsumablesTotal = 0;
    const monthPatientIds = new Set<string>();
    const monthNewPatientIds = new Set<string>();

    dailyFinancialData.forEach((val, dateStr) => {
      if (dateStr.startsWith(monthPrefix)) {
        monthRevenue += val.revenue;
        monthConsumablesTotal += (val.consumablesTotal || 0);
        val.patientIds.forEach(id => monthPatientIds.add(id));
        val.newPatientIds.forEach(id => monthNewPatientIds.add(id));
      }
    });

    // Calendar grid generation
    // First day of month: 0=Sun, 1=Mon, ..., 6=Sat
    const firstDayObj = new Date(year, month, 1);
    const lastDayObj = new Date(year, month + 1, 0);
    const daysInMonth = lastDayObj.getDate();

    // Semaine débutant le Samedi (6=Sam -> offset 0, 0=Dim -> offset 1, ..., 5=Ven -> offset 6)
    const rawFirstDayOfWeek = firstDayObj.getDay(); // 0 is Sun, 6 is Sat
    const startOffset = (rawFirstDayOfWeek + 1) % 7; // Saturday = 0, Sunday = 1, ..., Friday = 6

    // Previous month filler days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    const cells: Array<{
      dayNum: number;
      dateStr: string;
      isCurrentMonth: boolean;
      revenue: number;
      patientCount: number;
      newPatientsCount: number;
      consumablesTotal: number;
      consumablesList: any[];
      isToday: boolean;
    }> = [];

    const todayStr = normalizeDateStr(new Date());

    // Preceding filler
    for (let i = startOffset - 1; i >= 0; i--) {
      const dNum = prevMonthLastDay - i;
      const prevMonth = month === 0 ? 11 : month - 1;
      const prevYear = month === 0 ? year - 1 : year;
      const dStr = `${prevYear}-${String(prevMonth + 1).padStart(2, '0')}-${String(dNum).padStart(2, '0')}`;
      const entry = dailyFinancialData.get(dStr);
      cells.push({
        dayNum: dNum,
        dateStr: dStr,
        isCurrentMonth: false,
        revenue: entry?.revenue || 0,
        patientCount: entry?.patientIds.size || 0,
        newPatientsCount: entry?.newPatientIds.size || 0,
        consumablesTotal: entry?.consumablesTotal || 0,
        consumablesList: entry?.consumablesList || [],
        isToday: dStr === todayStr
      });
    }

    // Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const entry = dailyFinancialData.get(dStr);
      cells.push({
        dayNum: day,
        dateStr: dStr,
        isCurrentMonth: true,
        revenue: entry?.revenue || 0,
        patientCount: entry?.patientIds.size || 0,
        newPatientsCount: entry?.newPatientIds.size || 0,
        consumablesTotal: entry?.consumablesTotal || 0,
        consumablesList: entry?.consumablesList || [],
        isToday: dStr === todayStr
      });
    }

    // Trailing filler to reach full grid of 35 or 42 cells
    const remaining = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const nextMonth = month === 11 ? 0 : month + 1;
      const nextYear = month === 11 ? year + 1 : year;
      const dStr = `${nextYear}-${String(nextMonth + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const entry = dailyFinancialData.get(dStr);
      cells.push({
        dayNum: i,
        dateStr: dStr,
        isCurrentMonth: false,
        revenue: entry?.revenue || 0,
        patientCount: entry?.patientIds.size || 0,
        newPatientsCount: entry?.newPatientIds.size || 0,
        consumablesTotal: entry?.consumablesTotal || 0,
        consumablesList: entry?.consumablesList || [],
        isToday: dStr === todayStr
      });
    }

    return {
      monthRevenue,
      monthConsumablesTotal,
      monthPatientCount: monthPatientIds.size,
      monthNewPatientsCount: monthNewPatientIds.size,
      cells
    };
  }, [currentYear, currentMonth, dailyFinancialData]);

  // Données du graphique mensuel
  const monthlyChartData = useMemo(() => {
    return yearlyMonthsData.months.map((m) => {
      const value =
        metricFilterMode === 'recette'
          ? m.revenue
          : metricFilterMode === 'malades'
            ? m.patientCount
            : m.newPatientsCount;
      const monthName = ui.months[m.monthIndex] || MONTH_NAMES_MAP.fr[m.monthIndex];
      return {
        monthIndex: m.monthIndex,
        label: ui.monthsShort[m.monthIndex] || monthName,
        fullLabel: `${monthName} ${currentYear}`,
        revenue: m.revenue,
        consumables: m.consumablesTotal,
        net: m.revenue - m.consumablesTotal,
        patients: m.patientCount,
        newPatients: m.newPatientsCount,
        value
      };
    });
  }, [yearlyMonthsData, currentYear, metricFilterMode, ui.months, ui.monthsShort]);

  // Selected day transactions modal data
  const dayDetails = useMemo(() => {
    if (!selectedDayDetails) return null;
    const entry = dailyFinancialData.get(selectedDayDetails);
    
    // Also find patients associated with this date
    const dayPatients = (patients || []).filter(p => {
      const reg = getPatientRegistrationDate(p);
      return reg === selectedDayDetails;
    });

    const dayAppointments = (appointments || []).filter(a => {
      return normalizeDateStr(a.date) === selectedDayDetails;
    });

    // Format human readable date in French
    const dateParts = selectedDayDetails.split('-').map(Number);
    const dObj = new Date(dateParts[0], dateParts[1] - 1, dateParts[2]);
    const weekday = dObj.toLocaleDateString('fr-FR', { weekday: 'long' });
    const formattedDate = `${weekday.charAt(0).toUpperCase() + weekday.slice(1)} ${dateParts[2]} ${monthNames[dateParts[1] - 1]} ${dateParts[0]}`;

    return {
      dateStr: selectedDayDetails,
      formattedDate,
      revenue: entry?.revenue || 0,
      payments: entry?.payments || [],
      patientCount: entry?.patientIds.size || 0,
      newPatientsCount: entry?.newPatientIds.size || dayPatients.length || 0,
      consumablesTotal: entry?.consumablesTotal || 0,
      consumablesList: entry?.consumablesList || [],
      dayPatients,
      dayAppointments
    };
  }, [selectedDayDetails, dailyFinancialData, patients, appointments]);

  const daysTableScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!showDailyView) return;
    const scroller = daysTableScrollRef.current;
    if (!scroller) return;
    const realNow = new Date();
    if (currentYear === realNow.getFullYear() && currentMonth === realNow.getMonth()) {
      const todayEl = scroller.querySelector<HTMLElement>('[data-today-col="true"]');
      if (todayEl) {
        const targetLeft = Math.max(0, todayEl.offsetLeft - scroller.clientWidth / 2 + todayEl.offsetWidth / 2);
        scroller.scrollTo({ left: targetLeft, behavior: 'auto' });
      }
    } else {
      scroller.scrollLeft = 0;
    }
  }, [currentMonth, currentYear, showDailyView]);

  const formatCompactAmount = (val: number) =>
    Number(val || 0).toLocaleString('fr-FR', { maximumFractionDigits: 2 });

  const monthDaysList = useMemo(() => {
    const weekdayShortFr = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return monthCalendarData.cells
      .filter((c) => c.isCurrentMonth)
      .map((c) => {
        const dow = new Date(currentYear, currentMonth, c.dayNum).getDay();
        return {
          ...c,
          weekdayShort: weekdayShortFr[dow],
          isFriday: dow === 5,
        };
      });
  }, [monthCalendarData.cells, currentYear, currentMonth]);

  const goToPrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear((y) => y - 1);
    } else {
      setCurrentMonth((m) => m - 1);
    }
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear((y) => y + 1);
    } else {
      setCurrentMonth((m) => m + 1);
    }
  };

  const activeDoctorThemeIdx = activeDoctorFilter
    ? resolvedDoctorOptions.findIndex((doc) => matchesDoctorFilter(doc, activeDoctorFilter))
    : -1;
  const activeDoctorTheme =
    activeDoctorThemeIdx >= 0
      ? DOCTOR_COLOR_THEMES[activeDoctorThemeIdx % DOCTOR_COLOR_THEMES.length]
      : null;

  const renderDoctorBarControl = (barKey: 'days' | 'months' | 'years') => {
    const isLightBar = barKey === 'months';
    const displayLabel = canSwitchDoctor
      ? activeDoctorFilter || 'Tous les médecins'
      : fallbackDoctorLabel;

    if (!canSwitchDoctor) {
      return (
        <div
          className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-xl border text-xs font-bold whitespace-nowrap max-w-[260px] ${
            isLightBar
              ? 'bg-white/90 border-slate-300/80 text-slate-700 shadow-xs'
              : 'bg-white/15 border-white/25 text-white'
          }`}
          title={`Médecin : ${displayLabel}`}
        >
          <Stethoscope
            size={14}
            className={isLightBar ? 'text-[#0e7490] shrink-0' : 'text-white/90 shrink-0'}
          />
          <span className="truncate">{displayLabel}</span>
        </div>
      );
    }

    const isOpen = openDoctorMenuBar === barKey;
    return (
      <button
        ref={(el) => {
          doctorButtonRefs.current[barKey] = el;
        }}
        type="button"
        onClick={() => {
          setIsYearMenuOpen(false);
          if (isOpen) {
            setOpenDoctorMenuBar(null);
          } else {
            updateDoctorMenuCoords(barKey);
            setOpenDoctorMenuBar(barKey);
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label="Changer de médecin"
        title="Changer de médecin"
        className="inline-flex items-center gap-2 h-8 px-2.5 rounded-xl bg-white/95 hover:bg-white text-slate-800 border border-slate-300/80 shadow-xs text-xs font-bold transition-colors cursor-pointer whitespace-nowrap max-w-[260px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40"
      >
        <span className="w-5 h-5 rounded-md flex items-center justify-center shrink-0 bg-[#e6f4f7] text-[#0e7490]">
          {activeDoctorFilter ? <Stethoscope size={12} /> : <Users size={12} />}
        </span>
        <span className="truncate">{displayLabel}</span>
        <ChevronDown
          size={14}
          className={`text-slate-500 shrink-0 transition-transform duration-150 ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
    );
  };

  return (
    <div 
      className={`fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] w-full flex flex-col ${appTheme.pageBgClass} overflow-hidden m-0 p-0 select-none animate-in fade-in duration-150 print:top-0 print:h-auto print:static transition-colors duration-300`} 
      dir={isRtl ? 'rtl' : 'ltr'}
    >
      {/* ================= CONTENU : 2 TABLEAUX UNIFIÉS (JOURS / MOIS) ================= */}
      <div className={`flex-1 flex flex-col overflow-hidden min-h-0 min-w-0 ${appTheme.pageBgClass} relative transition-colors duration-300`} dir={isRtl ? 'rtl' : 'ltr'}>
        <div
          ref={scrollContainerRef}
          onScroll={handleContainerScroll}
          className={`flex-1 overflow-y-auto overscroll-contain custom-scrollbar min-w-0 m-0 p-0 ${appTheme.pageBgClass} flex flex-col relative transition-colors duration-300`}
        >
          {/* ================= 1. TABLEAU DES MOIS (12 MOIS DE L'ANNÉE SÉLECTIONNÉE) ================= */}
          <section
            ref={monthSectionRef}
            data-financial-section="months"
            className={`w-full shrink-0 flex flex-col ${appTheme.pageBgClass} transition-colors duration-300`}
          >
            <div className={`px-3 sm:px-5 py-2.5 bg-[#dde7f0] border-b ${appTheme.tableHeadBorderClass} flex flex-wrap items-center justify-between gap-2 shrink-0`} dir={isRtl ? 'rtl' : 'ltr'}>
              <div className="flex items-center gap-2.5 text-xs sm:text-sm font-black uppercase tracking-wider text-white">
                <button
                  ref={yearButtonRef}
                  type="button"
                  onClick={() => {
                    setOpenDoctorMenuBar(null);
                    if (isYearMenuOpen) {
                      setIsYearMenuOpen(false);
                    } else {
                      updateYearMenuCoords();
                      setIsYearMenuOpen(true);
                    }
                  }}
                  aria-haspopup="listbox"
                  aria-expanded={isYearMenuOpen}
                  aria-label={ui.chooseYear}
                  title={ui.chooseYear}
                  className="inline-flex items-center gap-2 h-8 px-3 rounded-xl bg-white/95 hover:bg-white text-[#0f172b] border border-slate-300/80 shadow-xs text-xs sm:text-[13px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40"
                >
                  <CalendarIcon size={15} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                  <span className="font-stylish-numbers">{ui.year} {currentYear}</span>
                  <ChevronDown
                    size={14}
                    className={`text-slate-500 shrink-0 transition-transform duration-150 ${isYearMenuOpen ? 'rotate-180' : ''}`}
                    aria-hidden="true"
                  />
                </button>
              </div>
              <div className="flex items-center gap-2.5 flex-wrap">
                {renderDoctorBarControl('months')}
              </div>
            </div>

            <div className="w-full p-2.5 sm:p-4 pb-6">
              {(() => {
                const { total: totalYearNet, hasAnyActiveMonth: hasAnyNetMonth } =
                  computeYearlyVisibleNetTotal(yearlyMonthsData.months);

                const rows: Array<{
                  key: string;
                  label: string;
                  icon?: React.ReactNode;
                  totalText: string;
                  totalClass: string;
                  rowClass?: string;
                  labelClass?: string;
                  cellClass?: string;
                  currentMonthCellClass?: string;
                  totalCellClass?: string;
                  renderValue: (m: typeof yearlyMonthsData.months[number], netAmount: number) => React.ReactNode;
                  getCellTitle?: (m: typeof yearlyMonthsData.months[number], netAmount: number) => string;
                }> = [
                  {
                    key: 'patients',
                    label: ui.statistics.patientsCount,
                    icon: <Users size={14} className="text-blue-600 shrink-0" />,
                    totalText: String(yearlyMonthsData.totalYearPatients),
                    totalClass: yearlyMonthsData.totalYearPatients > 0 ? 'text-blue-700' : 'text-slate-400',
                    renderValue: (m) => (
                      <span className={m.patientCount > 0 ? 'text-blue-600 font-bold' : 'text-slate-300 font-medium'}>
                        {m.patientCount}
                      </span>
                    ),
                    getCellTitle: (m) => `${m.name} : ${m.patientCount} ${m.patientCount > 1 ? ui.statistics.patientPlural : ui.statistics.patientSingular}`,
                  },
                  {
                    key: 'newPatients',
                    label: ui.statistics.newPatients,
                    icon: <UserPlus size={14} className="text-purple-600 shrink-0" />,
                    totalText: String(yearlyMonthsData.totalYearNewPatients),
                    totalClass: yearlyMonthsData.totalYearNewPatients > 0 ? 'text-purple-700' : 'text-slate-400',
                    renderValue: (m) => (
                      <span className={m.newPatientsCount > 0 ? 'text-purple-600 font-bold' : 'text-slate-300 font-medium'}>
                        {m.newPatientsCount}
                      </span>
                    ),
                    getCellTitle: (m) => `${m.name} : ${m.newPatientsCount} ${m.newPatientsCount > 1 ? ui.statistics.newPlural : ui.statistics.newSingular}`,
                  },
                  {
                    key: 'consumables',
                    label: `${ui.statistics.consumables} (${currency})`,
                    icon: <Package size={14} className="text-amber-600 shrink-0" />,
                    totalText: formatCompactAmount(yearlyMonthsData.totalYearConsumables),
                    totalClass: yearlyMonthsData.totalYearConsumables > 0 ? 'text-amber-700' : 'text-slate-400',
                    renderValue: (m) => (
                      <span className={m.consumablesTotal > 0 ? 'text-amber-600 font-bold' : 'text-slate-300 font-medium'}>
                        {formatCompactAmount(m.consumablesTotal)}
                      </span>
                    ),
                    getCellTitle: (m) => `${m.name} — ${ui.statistics.consumables} : ${formatCompactAmount(m.consumablesTotal)} ${currency}`,
                  },
                  {
                    key: 'charges',
                    label: `${ui.statistics.charges} (${currency})`,
                    icon: <Wallet size={14} className="text-rose-600 shrink-0" />,
                    totalText: formatCompactAmount(yearlyMonthsData.totalYearCharges),
                    totalClass: yearlyMonthsData.totalYearCharges > 0 ? 'text-[#958d90]' : 'text-slate-400',
                    renderValue: (m) => (
                      <span className={m.chargesTotal > 0 ? 'text-[#958d90] font-bold' : 'text-slate-300 font-medium'}>
                        {formatCompactAmount(m.chargesTotal)}
                      </span>
                    ),
                    getCellTitle: (m) => `${m.name} — ${ui.statistics.charges} : ${formatCompactAmount(m.chargesTotal)} ${currency}`,
                  },
                  {
                    key: 'revenue',
                    label: `${ui.statistics.revenue} (${currency})`,
                    totalText: formatCompactAmount(yearlyMonthsData.totalYearRevenue),
                    totalClass: yearlyMonthsData.totalYearRevenue > 0 ? 'text-emerald-900 font-black' : 'text-emerald-800/65 font-bold',
                    rowClass: 'bg-emerald-50/95 hover:bg-emerald-100/80',
                    labelClass: `${isRtl ? 'bg-gradient-to-l shadow-[inset_-4px_0_0_#059669,-6px_0_12px_-6px_rgba(15,42,60,0.12)]' : 'bg-gradient-to-r shadow-[inset_4px_0_0_#059669,6px_0_12px_-6px_rgba(15,42,60,0.12)]'} from-emerald-100 to-emerald-50 font-extrabold text-emerald-950 border-t-2 border-t-emerald-400/90 border-b border-b-emerald-200`,
                    cellClass: 'border-t-2 border-t-emerald-400/90 border-e-emerald-200/90',
                    currentMonthCellClass: 'bg-emerald-100/85',
                    totalCellClass: 'bg-gradient-to-b from-emerald-100 to-emerald-200/80 border-t-2 border-t-emerald-400/90',
                    renderValue: (m) => (
                      <span className={m.revenue > 0 ? 'text-emerald-800 font-extrabold' : 'text-emerald-700/55 font-semibold'}>
                        {formatCompactAmount(m.revenue)}
                      </span>
                    ),
                    getCellTitle: (m) => `${m.name} : ${formatCompactAmount(m.revenue)} ${currency}`,
                  },
                  {
                    key: 'net',
                    label: `${ui.statistics.netAmount} (${currency})`,
                    totalText: hasAnyNetMonth ? formatCompactAmount(totalYearNet) : '—',
                    totalClass: !hasAnyNetMonth
                      ? 'text-indigo-700/45 font-bold'
                      : totalYearNet > 0
                      ? 'text-indigo-950 font-black'
                      : totalYearNet < 0
                      ? 'text-rose-700 font-black'
                      : 'text-indigo-800/65 font-bold',
                    rowClass: 'bg-indigo-50/95 hover:bg-indigo-100/80',
                    labelClass: `${isRtl ? 'bg-gradient-to-l shadow-[inset_-4px_0_0_#4338ca,-6px_0_12px_-6px_rgba(15,42,60,0.12)]' : 'bg-gradient-to-r shadow-[inset_4px_0_0_#4338ca,6px_0_12px_-6px_rgba(15,42,60,0.12)]'} from-indigo-100 to-indigo-50 font-black text-indigo-950 border-t-2 border-t-indigo-400/90`,
                    cellClass: 'border-t-2 border-t-indigo-400/90 border-e-indigo-200/90',
                    currentMonthCellClass: 'bg-indigo-100/90',
                    totalCellClass: 'bg-gradient-to-b from-indigo-100 to-indigo-200/85 border-t-2 border-t-indigo-400/90',
                    renderValue: (m, netAmount) => {
                      if (!shouldShowMonthlyNetAmount(m)) {
                        return (
                          <span className="text-indigo-300 font-semibold select-none" aria-label="—">
                            —
                          </span>
                        );
                      }
                      return (
                        <span
                          className={
                            netAmount > 0
                              ? 'text-indigo-800 font-black'
                              : netAmount < 0
                              ? 'text-rose-700 font-black'
                              : 'text-indigo-700/55 font-semibold'
                          }
                        >
                          {formatCompactAmount(netAmount)}
                        </span>
                      );
                    },
                    getCellTitle: (m, netAmount) =>
                      !shouldShowMonthlyNetAmount(m)
                        ? `${m.name} — ${ui.statistics.netAmount} : —`
                        : m.consumablesTotal > 0 || m.chargesTotal > 0
                        ? `${m.name} — ${ui.statistics.netAmount} : ${formatCompactAmount(netAmount)} ${currency} (${ui.statistics.consumables} : ${formatCompactAmount(m.consumablesTotal)} ${currency} • ${ui.statistics.charges} : ${formatCompactAmount(m.chargesTotal)} ${currency})`
                        : `${m.name} — ${ui.statistics.netAmount} : ${formatCompactAmount(netAmount)} ${currency}`,
                  },
                ];

                return (
                  <div className="w-full rounded-3xl bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border border-white border-b-[6px] border-b-[#c5d4e0] shadow-[0_22px_38px_-14px_rgba(15,50,74,0.26),0_8px_16px_-6px_rgba(15,50,74,0.14),inset_0_2px_0_rgba(255,255,255,0.98)] overflow-hidden transition-transform duration-300 ease-out">
                    <div className="w-full overflow-x-auto table-scroll-container">
                      <table className="w-full border-collapse text-xs min-w-[1160px]" dir={isRtl ? 'rtl' : 'ltr'}>
                        <thead>
                          <tr className="bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] border-b-2 border-slate-300">
                            <th
                              scope="col"
                              className={`sticky z-10 bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] px-3.5 py-3.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-b-2 border-slate-300 whitespace-nowrap min-w-[168px] ${
                                isRtl
                                  ? 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                  : 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                              }`}
                            >
                              {ui.indicator}
                            </th>
                            {yearlyMonthsData.months.map((m) => {
                              const isCurrentCalendarMonth = m.monthIndex === now.getMonth() && currentYear === now.getFullYear();
                              const isSelectedMonth = showDailyView && m.monthIndex === currentMonth;
                              return (
                                <th
                                  key={m.monthIndex}
                                  scope="col"
                                  className={`px-2 py-2.5 ${isRtl ? 'text-left' : 'text-right'} text-[11.5px] whitespace-nowrap transition-all select-none border-e border-b-2 border-slate-300 ${
                                    isCurrentCalendarMonth
                                      ? 'bg-gradient-to-b from-[#e1f4fa] to-[#cceaf4] text-[#0e4a5f] font-extrabold shadow-[inset_0_-2.5px_0_#0e7490]'
                                      : isSelectedMonth
                                      ? 'bg-gradient-to-b from-sky-100 to-sky-200/80 text-sky-900 font-extrabold shadow-[inset_0_-2px_0_#0284c7]'
                                      : 'text-slate-700 font-bold'
                                  }`}
                                >
                                  <div className="flex flex-col items-end leading-tight">
                                    <span className="inline-flex items-center justify-end gap-1.5">
                                      {isCurrentCalendarMonth && (
                                        <span
                                          className="w-1.5 h-1.5 rounded-full bg-[#0e7490] shrink-0"
                                          aria-hidden="true"
                                        />
                                      )}
                                      <span>{m.name}</span>
                                    </span>
                                    {isCurrentCalendarMonth && (
                                      <span className="text-[8.5px] font-bold uppercase tracking-wider text-[#0e7490]/90 mt-0.5">
                                        {ui.currentMonthBadge}
                                      </span>
                                    )}
                                  </div>
                                </th>
                              );
                            })}
                            <th
                              scope="col"
                              className={`sticky z-10 px-3 py-3.5 text-[11px] font-black uppercase tracking-wider text-slate-700 bg-gradient-to-b from-[#eef4f8] to-[#dfe9f1] border-b-2 border-slate-300 whitespace-nowrap min-w-[104px] ${
                                isRtl
                                  ? 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.14)]'
                                  : 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.14)]'
                              }`}
                            >
                              {ui.total} {currentYear}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-300">
                          {rows.map((row, rowIdx) => {
                            const isLastRow = rowIdx === rows.length - 1;
                            const isHighlightedRow = row.key === 'revenue' || row.key === 'net';
                            const rowBottomBorder = isLastRow ? '' : 'border-b border-slate-300';
                            return (
                            <tr
                              key={row.key}
                              data-testid={`stats-row-${row.key}`}
                              className={`${row.rowClass || 'bg-white/90 hover:bg-sky-50/45'} transition-colors`}
                            >
                              <th
                                scope="row"
                                className={`sticky z-10 px-3.5 ${isHighlightedRow ? 'py-4' : 'py-3.5'} border-slate-300 whitespace-nowrap ${rowBottomBorder} ${
                                  isRtl
                                    ? 'right-0 text-right border-l-2'
                                    : 'left-0 text-left border-r-2'
                                } ${
                                  row.labelClass ||
                                  `${isRtl ? 'bg-gradient-to-l shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.1)]' : 'bg-gradient-to-r shadow-[6px_0_12px_-6px_rgba(15,42,60,0.1)]'} from-white to-[#f6f9fc] font-bold text-slate-700`
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  {row.icon && row.icon}
                                  <span>{row.label}</span>
                                </div>
                              </th>
                              {yearlyMonthsData.months.map((m) => {
                                const isCurrentCalendarMonth = m.monthIndex === now.getMonth() && currentYear === now.getFullYear();
                                const isSelectedMonth = showDailyView && m.monthIndex === currentMonth;
                                const netAmount = m.revenue - m.consumablesTotal - m.chargesTotal;
                                return (
                                  <td
                                    key={m.monthIndex}
                                    title={row.getCellTitle?.(m, netAmount)}
                                    dir="ltr"
                                    className={`px-2 ${isHighlightedRow ? 'py-4' : 'py-3.5'} ${isRtl ? 'text-left' : 'text-right'} font-mono tabular-nums whitespace-nowrap transition-colors border-e border-slate-300 ${rowBottomBorder} ${row.cellClass || ''} ${
                                      isCurrentCalendarMonth
                                        ? row.currentMonthCellClass || `${isSelectedMonth ? 'bg-cyan-100/70' : isLastRow ? 'bg-cyan-100/50' : 'bg-cyan-50/55'}`
                                        : isSelectedMonth
                                        ? 'bg-sky-50/75'
                                        : ''
                                    }`}
                                  >
                                    {row.renderValue(m, netAmount)}
                                  </td>
                                );
                              })}
                              <td
                                dir="ltr"
                                className={`sticky z-10 px-3 ${isHighlightedRow ? 'py-4' : 'py-3.5'} font-mono tabular-nums font-black whitespace-nowrap border-slate-300 ${rowBottomBorder} ${
                                  row.totalCellClass || 'bg-gradient-to-b from-[#f1f6fa] to-[#e4edf4]'
                                } ${
                                  isRtl
                                    ? 'left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                    : 'right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]'
                                } ${row.totalClass}`}
                              >
                                {row.totalText}
                              </td>
                            </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
            </div>
          </section>


        </div>


      {/* ================= MODAL DÉTAILS DE LA JOURNÉE SÉLECTIONNÉE ================= */}
      {selectedDayDetails && dayDetails && (
        <div 
          className="fixed inset-0 z-[120] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          onClick={() => setSelectedDayDetails(null)}
        >
          <div 
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            {/* En-tête modal */}
            <div className={`p-5 sm:p-6 ${appTheme.settingsHeaderBg} text-white flex items-center justify-between transition-colors duration-300`}>
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest px-2.5 py-0.5 rounded-full bg-white/20 text-white border border-white/25">
                  {ui.statistics.dayDetails}
                </span>
                <h4 className="text-lg sm:text-xl font-black text-white mt-1">
                  {dayDetails.formattedDate}
                </h4>
              </div>

              <button
                type="button"
                onClick={() => setSelectedDayDetails(null)}
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Résumé de la journée en 4 cartes */}
            <div className={`grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 sm:p-5 ${appTheme.pageBgClass} border-b ${appTheme.tableHeadBorderClass}`}>
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                  {ui.statistics.totalCollected}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-xl sm:text-2xl font-black text-emerald-600">
                    {renderPriceWithCents(dayDetails.revenue)}
                  </span>
                  <span className="text-xs sm:text-sm font-black text-emerald-700">{currency}</span>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                  {ui.statistics.totalPatients}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-xl sm:text-2xl font-black text-blue-600">
                    {dayDetails.patientCount}
                  </span>
                  <span className="text-xs font-bold text-blue-700 uppercase">
                    {dayDetails.patientCount > 1 ? ui.statistics.patientPlural : ui.statistics.patientSingular}
                  </span>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                  {ui.statistics.newRegistered}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-xl sm:text-2xl font-black text-purple-600">
                    {dayDetails.newPatientsCount}
                  </span>
                  <span className="text-xs font-bold text-purple-700 uppercase">
                    {dayDetails.newPatientsCount > 1 ? ui.statistics.newPlural : ui.statistics.newSingular}
                  </span>
                </div>
              </div>

              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200 shadow-2xs">
                <span className="text-[11px] font-bold text-slate-400 block mb-1 uppercase tracking-wider">
                  {ui.statistics.consumables}
                </span>
                <div className="flex items-baseline gap-1.5 font-mono">
                  <span className="text-xl sm:text-2xl font-black text-teal-600">
                    {renderPriceWithCents(dayDetails.consumablesTotal)}
                  </span>
                  <span className="text-xs sm:text-sm font-black text-teal-700">{currency}</span>
                </div>
              </div>
            </div>

            {/* Liste des versements de ce jour */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              <div>
                <h5 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                  <Receipt size={14} className="text-emerald-600" />
                  <span>{`${ui.statistics.payments} (${dayDetails.payments.length})`}</span>
                </h5>

                {dayDetails.payments.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs font-medium bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                    {ui.statistics.noPayments}
                  </div>
                ) : (
                  <div className="space-y-2">
                    {dayDetails.payments.map((pm, pmIdx) => (
                      <div 
                        key={`day-payment-${pm.id || 'pm'}-${pmIdx}`}
                        className="bg-white p-3.5 rounded-2xl border border-slate-200 hover:border-emerald-300 transition-all flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center font-black shrink-0 border border-emerald-100">
                            <DollarSign size={18} />
                          </div>
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => {
                                if (onSelectPatient && pm.patientId) {
                                  onSelectPatient(pm.patientId);
                                  setSelectedDayDetails(null);
                                  if (onClose) onClose();
                                }
                              }}
                              className="text-sm font-black text-slate-900 hover:text-blue-600 truncate block text-left transition-colors cursor-pointer"
                            >
                              {pm.patientName}
                            </button>
                            <span className="text-xs text-slate-500 font-medium block truncate">
                              {pm.type} {pm.details ? `• ${pm.details}` : ''}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-base font-black text-emerald-600 font-mono block">
                            +{renderPriceWithCents(pm.amount, currency)}
                          </span>
                          {pm.time && (
                            <span className="text-[10px] text-slate-400 font-bold flex items-center justify-end gap-1">
                              <Clock size={10} />
                              <span>{pm.time}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Patients enregistrés ou avec rendez-vous ce jour-là */}
              {(dayDetails.dayPatients.length > 0 || dayDetails.dayAppointments.length > 0) && (
                <div className="pt-3 border-t border-slate-100">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <Users size={14} className="text-blue-600" />
                    <span>{ui.statistics.dossiersAndAppts}</span>
                  </h5>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {dayDetails.dayPatients.map((p, pIdx) => (
                      <div
                        key={`day-patient-${p.id || 'p'}-${pIdx}`}
                        onClick={() => {
                          if (onSelectPatient) {
                            onSelectPatient(p.id);
                            setSelectedDayDetails(null);
                            if (onClose) onClose();
                          }
                        }}
                        className="p-3 bg-slate-50 hover:bg-blue-50/60 rounded-xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            {p.full_name}
                          </span>
                          <span className="text-[10px] text-blue-600 font-bold">
                            {ui.statistics.newDossierCreated}
                          </span>
                        </div>
                        <Eye size={14} className="text-slate-400" />
                      </div>
                    ))}

                    {dayDetails.dayAppointments.map((a, aIdx) => (
                      <div
                        key={`day-appointment-${a.id || 'a'}-${aIdx}`}
                        onClick={() => {
                          if (onSelectPatient && a.patientId) {
                            onSelectPatient(a.patientId);
                            setSelectedDayDetails(null);
                            if (onClose) onClose();
                          }
                        }}
                        className="p-3 bg-slate-50 hover:bg-blue-50/60 rounded-xl border border-slate-200 hover:border-blue-300 transition-all cursor-pointer flex items-center justify-between"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            {a.patientName}
                          </span>
                          <span className="text-[10px] text-indigo-600 font-bold flex items-center gap-1">
                            <Clock size={10} />
                            <span>{`${ui.statistics.apptAt} ${a.time}`}</span>
                          </span>
                        </div>
                        <Eye size={14} className="text-slate-400" />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Consommables achetés ce jour-là */}
              {dayDetails.consumablesList && dayDetails.consumablesList.length > 0 && (
                <div className="pt-3 border-t border-slate-100">
                  <h5 className="text-xs font-black uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-1.5">
                    <Package size={14} className="text-teal-600" />
                    <span>{`${ui.statistics.consumablesPurchased} (${dayDetails.consumablesList.length})`}</span>
                  </h5>

                  <div className="space-y-2">
                    {dayDetails.consumablesList.map((item: any, cIdx: number) => (
                      <div
                        key={`day-consumable-${item.id || cIdx}`}
                        className="p-3 bg-teal-50/40 rounded-xl border border-teal-200/80 flex items-center justify-between gap-3 shadow-2xs"
                      >
                        <div>
                          <span className="text-xs font-bold text-slate-900 block">
                            {item.label}
                          </span>
                          <span className="text-[10px] text-slate-500 font-medium">
                            {item.quantity ? `${ui.statistics.quantity}: ${item.quantity}` : ''} {item.supplier ? `• ${ui.statistics.supplier}: ${item.supplier}` : ''}
                          </span>
                        </div>
                        <span className="text-xs sm:text-sm font-black text-teal-700 font-mono">
                          {renderPriceWithCents(Number(item.amount) || 0, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Pied du modal */}
            <div className={`p-4 ${appTheme.settingsPanelBgClass} border-t ${appTheme.tableHeadBorderClass} flex justify-end`}>
              <button
                type="button"
                onClick={() => setSelectedDayDetails(null)}
                className={`px-5 py-2.5 rounded-xl font-bold text-xs uppercase tracking-wider transition-all cursor-pointer border ${appTheme.settingsSaveBtn}`}
              >
                {ui.close}
              </button>
            </div>

          </div>
        </div>
      )}

      {isYearMenuOpen && yearMenuCoords && createPortal(
        <>
          <div
            className="fixed inset-0 z-[99998]"
            onClick={() => setIsYearMenuOpen(false)}
          />
          <div
            role="listbox"
            aria-label={ui.chooseYear}
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              position: 'fixed',
              top: yearMenuCoords.top,
              left: yearMenuCoords.left,
              width: 176,
            }}
            className="z-[99999] bg-white rounded-2xl border border-slate-200 shadow-2xl p-2"
          >
            <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
              {ui.chooseYear}
            </div>
            <div className="max-h-[260px] overflow-y-auto space-y-1">
              {dropdownYears.map((yr) => {
                const isSelected = yr === currentYear;
                const isCurrentYr = yr === thisCalendarYear;
                return (
                  <button
                    key={yr}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setCurrentYear(yr);
                      setIsYearMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 text-[#0e7490] ring-1 ring-sky-200'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-mono font-black text-[13px]">{yr}</span>
                      {isCurrentYr && (
                        <span className="text-[10px] font-bold text-[#0e7490] bg-[#e6f4f7] px-1.5 py-0.5 rounded-md">
                          {ui.currentMonthBadge}
                        </span>
                      )}
                    </span>
                    {isSelected && <Check size={14} className="text-[#0e7490] shrink-0 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>,
        document.body
      )}

      {canSwitchDoctor && openDoctorMenuBar && doctorMenuCoords && createPortal(
        <>
          <div
            className="fixed inset-0 z-[99998]"
            onClick={() => setOpenDoctorMenuBar(null)}
          />
          <div
            role="listbox"
            aria-label="Sélectionner un médecin"
            dir={isRtl ? 'rtl' : 'ltr'}
            style={{
              position: 'fixed',
              ...(doctorMenuCoords.bottom !== undefined
                ? { bottom: doctorMenuCoords.bottom }
                : { top: doctorMenuCoords.top }),
              left: doctorMenuCoords.left,
              width: 240,
            }}
            className="z-[99999] bg-white rounded-2xl border border-slate-200 shadow-2xl p-2"
          >
            <div className="px-2.5 py-1.5 mb-1 border-b border-slate-100 text-[10px] font-black uppercase tracking-wider text-slate-400">
              Sélectionner un médecin
            </div>
            <button
              type="button"
              role="option"
              aria-selected={!activeDoctorFilter}
              onClick={() => {
                setSelectedDoctorName(null);
                setOpenDoctorMenuBar(null);
              }}
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                !activeDoctorFilter
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <span className="w-6 h-6 rounded-lg bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                  <Users size={13} />
                </span>
                <span className="truncate">Tous les médecins</span>
              </span>
              {!activeDoctorFilter && <Check size={14} className="text-slate-700 shrink-0 stroke-[3]" />}
            </button>

            <div className="my-1.5 h-px bg-slate-100" />

            <div className="max-h-[260px] overflow-y-auto space-y-1">
              {resolvedDoctorOptions.map((docName, idx) => {
                const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                const isSelected = Boolean(activeDoctorFilter && matchesDoctorFilter(docName, activeDoctorFilter));
                return (
                  <button
                    key={docName}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      setSelectedDoctorName(docName);
                      setOpenDoctorMenuBar(null);
                    }}
                    className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50 text-slate-900 ring-1 ring-sky-200'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <span
                        style={{ backgroundColor: docTheme.buttonBgHex }}
                        className="w-6 h-6 rounded-lg text-white flex items-center justify-center shrink-0"
                      >
                        <Stethoscope size={12} />
                      </span>
                      <span className="truncate">{docName}</span>
                    </span>
                    {isSelected && <Check size={14} className="text-sky-700 shrink-0 stroke-[3]" />}
                  </button>
                );
              })}
            </div>
          </div>
        </>,
        document.body
      )}
      </div>
    </div>
  );
};

export default FinancialCalendarView;
