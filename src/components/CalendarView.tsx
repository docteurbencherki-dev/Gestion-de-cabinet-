import React, { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';
import listPlugin from '@fullcalendar/list';
import frLocale from '@fullcalendar/core/locales/fr';
import arLocale from '@fullcalendar/core/locales/ar';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown,
  ChevronUp,
  
  Clock, 
  Plus, 
  User, 
  Users,
  Search,
  X,
  LayoutGrid,
  LayoutList,
  
  
  Settings,
  ArrowLeft,
  ArrowRightLeft,
  Trash2,
  Edit2,
  CheckCircle2,
  Stethoscope,
  Scissors,
  Sparkles,
  Syringe,
  Smile,
  Layers,
  Activity,
  AlertCircle,
  
  GripHorizontal,
  Sun,
  Moon,
  FolderOpen
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { Appointment, Patient } from '../types';
import { useSettings, APP_THEME_PALETTES, normalizeAppColorTheme, getOdfThemePalette, getConfiguredMotifOptions, getConfiguredMotifSpecialties, resolveMotifSpecialtyAndColor, getReadableContrastText, normalizeMotifText } from '../context/SettingsContext';
import { softenAgendaColor } from '../lib/agendaColorHelpers';
import {
  getAgendaDayTemporalState,
  getAgendaWeekColumnBgClass,
  getAgendaWeekHeaderBgClass,
} from '../lib/agendaDayTemporal';
import { useAuth } from '../context/AuthContext';
import { DOCTOR_COLOR_THEMES, getVisibleDoctorOptions, matchesDoctorFilter, normalizeDoctorName, toLocalISO } from '../logic';
import ConfirmDialog from './ui/ConfirmDialog';
import { getTranslation, Language } from '../lib/translations';
import { useTreatments } from '../context/TreatmentsContext';
import {
  REQUIRED_DOCTOR_ERROR,
  canShowAppointmentDoctorBadge,
  resolveModalDoctorState,
  resolveValidatedAppointmentDoctor,
  selectRequiredDoctor,
} from '../lib/appointmentDoctorHelper';
import {
  areCalendarDaysEqual,
  buildWeekDaysForDate,
  buildWeekDaysFromStart,
  isScindeOverlayView,
  shouldApplyDatesSet,
} from '../lib/calendarViewSync';
import {
  getDefaultFallbackTime,
  normalizeWorkingHoursChange,
  parseSavedWorkingHours,
} from '../lib/workingHoursTime';
import {
  readPersistedAgendaDoctorFilter,
  resolveAgendaDoctorSelection,
  writePersistedAgendaDoctorFilter,
} from '../lib/agendaDoctorFilterPersistence';
import { WorkingHoursTimePicker } from './WorkingHoursTimePicker';

const viewLabels: Record<string, string> = {
  timeGridWeek: 'Semaine',
  dayGridMonth: 'Mois',
  timeGridDay: 'Jour',
  listWeek: 'Planning'
};

const CALENDAR_PLUGINS = [dayGridPlugin, timeGridPlugin, interactionPlugin, listPlugin];
const CALENDAR_LOCALES = [frLocale, arLocale];
const CALENDAR_VIEWS = {
  timeGridDay: {
    dayHeaders: false,
    expandRows: false,
    titleFormat: { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' } as const,
  },
  timeGridWeek: {
    expandRows: false,
    titleFormat: { month: 'short', day: 'numeric', year: 'numeric' } as const,
  },
  dayGridMonth: {
    expandRows: true,
    titleFormat: { month: 'long', year: 'numeric' } as const,
  },
};
const CALENDAR_SLOT_LABEL_FORMAT = {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
} as const;

const getDaysOfWeekList = (firstDay: number) => {
  const labels = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
  const ordered = [];
  for (let i = 0; i < 7; i++) {
    const dayIndex = (firstDay + i) % 7;
    ordered.push({
      index: dayIndex,
      label: labels[dayIndex]
    });
  }
  return ordered;
};

const getFrenchDayAbbreviation = (date: Date): string => {
  const day = date.getDay(); // 0-6
  const labels = ['Dim.', 'Lun.', 'Mar.', 'Mer.', 'Jeu.', 'Ven.', 'Sam.'];
  return labels[day];
};

const WaffleIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" className="text-[#5f6368]">
    <circle cx="6" cy="6" r="2" />
    <circle cx="12" cy="6" r="2" />
    <circle cx="18" cy="6" r="2" />
    <circle cx="6" cy="12" r="2" />
    <circle cx="12" cy="12" r="2" />
    <circle cx="18" cy="12" r="2" />
    <circle cx="6" cy="18" r="2" />
    <circle cx="12" cy="18" r="2" />
    <circle cx="18" cy="18" r="2" />
  </svg>
);

interface CalendarViewProps {
  appointments: Appointment[];
  patients: Patient[];
  onAddAppointment: (appointment: Appointment) => void;
  onUpdateAppointment: (appointment: Appointment) => void;
  onDeleteAppointment?: (id: string) => void;
  onSelectPatient?: (patientId: string) => void;
  onClose: () => void;
  onMinimize?: () => void;
  lang: 'en' | 'fr' | 'ar';
  initialPatient?: { id: string; name: string };
  autoAdd?: boolean;
  initialDate?: string | null;
  highlightedEventId?: string | null;
  initialMovingAppId?: string | null;
  initialEditingAppId?: string | null;
  calendarMode?: 'classic' | 'flexible_full' | 'mixed';
  defaultDoctorName?: string | null;
  explicitDoctorName?: string | null;
  doctorFilterPersistKey?: string | null;
  lockedDoctorName?: string | null;
  showDoctorBadge?: boolean;
  initialReason?: string | null;
}

const CalendarView: React.FC<CalendarViewProps> = ({ 
  appointments: externalAppointments, 
  patients, 
  onAddAppointment, 
  onUpdateAppointment, 
  onDeleteAppointment, 
  onSelectPatient,
  onClose, 
  lang, 
  initialPatient,
  autoAdd = false,
  initialDate,
  highlightedEventId,
  initialMovingAppId,
  initialEditingAppId,
  calendarMode = 'mixed',
  defaultDoctorName,
  explicitDoctorName = null,
  doctorFilterPersistKey,
  lockedDoctorName = null,
  showDoctorBadge,
  initialReason = null
}) => {
  const { receptionSettings } = useSettings();
  const { registeredDoctors, publicDoctors, currentDoctor, currentUser, loginRole } = useAuth();
  const appColorTheme = normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme);
  const themePalette = APP_THEME_PALETTES[appColorTheme];
  const odfTheme = getOdfThemePalette(appColorTheme);
  const [appointments, setAppointments] = useState<Appointment[]>(externalAppointments);

  const doctorOptions = useMemo(
    () => getVisibleDoctorOptions(registeredDoctors, publicDoctors),
    [registeredDoctors, publicDoctors]
  );

  const effectiveLockedDoctor = useMemo(() => {
    const clean = (lockedDoctorName || '').trim();
    if (!clean) return null;
    const matched = doctorOptions.find((doc) => matchesDoctorFilter(doc.name, clean));
    return matched ? matched.name : clean;
  }, [lockedDoctorName, doctorOptions]);

  const canShowDoctorBadge = useMemo(
    () =>
      canShowAppointmentDoctorBadge({
        showDoctorBadge,
        effectiveLockedDoctor,
        loginRole,
        currentDoctor,
        currentUser,
        registeredDoctors,
        publicDoctors,
      }),
    [showDoctorBadge, effectiveLockedDoctor, loginRole, currentDoctor, currentUser, registeredDoctors, publicDoctors]
  );

  const resolvedDefaultAgendaDoctor = useMemo(() => {
    if (effectiveLockedDoctor) return effectiveLockedDoctor;
    const candidate = defaultDoctorName === undefined ? currentDoctor?.name || null : defaultDoctorName;
    if (!candidate) return null;
    const matched = doctorOptions.find((doc) => matchesDoctorFilter(doc.name, candidate));
    return matched ? matched.name : candidate;
  }, [effectiveLockedDoctor, defaultDoctorName, currentDoctor?.name, doctorOptions]);

  const effectivePersistKey = useMemo(() => {
    if (effectiveLockedDoctor) return null;
    if (doctorFilterPersistKey !== undefined) return doctorFilterPersistKey;
    return loginRole === 'nurse' ? 'nurse' : 'doctor_principal';
  }, [effectiveLockedDoctor, doctorFilterPersistKey, loginRole]);

  const [selectedAgendaDoctor, setSelectedAgendaDoctor] = useState<string | null>(() => {
    const persisted = readPersistedAgendaDoctorFilter(
      typeof window !== 'undefined' ? window.localStorage : null,
      effectivePersistKey
    );
    return resolveAgendaDoctorSelection({
      effectiveLockedDoctor,
      explicitDoctorName,
      persisted,
      defaultDoctor: resolvedDefaultAgendaDoctor,
      doctorOptions,
    });
  });
  const activeAgendaDoctor = effectiveLockedDoctor || selectedAgendaDoctor;
  const hasUserChangedAgendaDoctorRef = useRef(false);
  const prevDefaultDoctorRef = useRef(defaultDoctorName);
  const prevExplicitDoctorRef = useRef(explicitDoctorName);
  const [isAgendaDoctorMenuOpen, setIsAgendaDoctorMenuOpen] = useState(false);
  const agendaDoctorMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (effectiveLockedDoctor) {
      setIsAgendaDoctorMenuOpen(false);
      setSelectedAgendaDoctor(effectiveLockedDoctor);
      return;
    }
    if (prevExplicitDoctorRef.current !== explicitDoctorName) {
      prevExplicitDoctorRef.current = explicitDoctorName;
      hasUserChangedAgendaDoctorRef.current = false;
    }
    if (prevDefaultDoctorRef.current !== defaultDoctorName) {
      prevDefaultDoctorRef.current = defaultDoctorName;
      hasUserChangedAgendaDoctorRef.current = false;
    }
    if (!hasUserChangedAgendaDoctorRef.current) {
      const persisted = readPersistedAgendaDoctorFilter(
        typeof window !== 'undefined' ? window.localStorage : null,
        effectivePersistKey
      );
      setSelectedAgendaDoctor(
        resolveAgendaDoctorSelection({
          effectiveLockedDoctor,
          explicitDoctorName,
          persisted,
          defaultDoctor: resolvedDefaultAgendaDoctor,
          doctorOptions,
        })
      );
    }
  }, [effectiveLockedDoctor, explicitDoctorName, defaultDoctorName, resolvedDefaultAgendaDoctor, effectivePersistKey, doctorOptions]);

  useEffect(() => {
    if (effectiveLockedDoctor || !selectedAgendaDoctor) return;
    const isHidden = registeredDoctors.some(
      (d) => d?.visible === false && matchesDoctorFilter(d.name, selectedAgendaDoctor)
    );
    if (isHidden) {
      hasUserChangedAgendaDoctorRef.current = false;
      setSelectedAgendaDoctor(resolvedDefaultAgendaDoctor);
      writePersistedAgendaDoctorFilter(
        typeof window !== 'undefined' ? window.localStorage : null,
        effectivePersistKey,
        resolvedDefaultAgendaDoctor
      );
    }
  }, [effectiveLockedDoctor, selectedAgendaDoctor, registeredDoctors, resolvedDefaultAgendaDoctor, effectivePersistKey]);

  useEffect(() => {
    if (!isAgendaDoctorMenuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (agendaDoctorMenuRef.current && !agendaDoctorMenuRef.current.contains(e.target as Node)) {
        setIsAgendaDoctorMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsAgendaDoctorMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAgendaDoctorMenuOpen]);

  const patientDoctorMap = useMemo(() => {
    const map = new Map<string, string>();
    (patients || []).forEach((p) => {
      if (p?.id && p?.doctor) {
        map.set(String(p.id), p.doctor);
      }
    });
    return map;
  }, [patients]);

  const visibleAppointments = useMemo(() => {
    if (!activeAgendaDoctor) return appointments;
    return appointments.filter((app) => {
      const fallbackPatientDoctor = app.patientId ? patientDoctorMap.get(String(app.patientId)) : undefined;
      return matchesDoctorFilter(app.doctor, activeAgendaDoctor, fallbackPatientDoctor);
    });
  }, [appointments, activeAgendaDoctor, patientDoctorMap]);

  const getDefaultDoctorForModal = useCallback(
    (patientId?: string | null) => {
      if (effectiveLockedDoctor) return effectiveLockedDoctor;
      if (activeAgendaDoctor) return activeAgendaDoctor;
      if (!hasUserChangedAgendaDoctorRef.current && resolvedDefaultAgendaDoctor) {
        return resolvedDefaultAgendaDoctor;
      }
      if (patientId) {
        const pDoc = patientDoctorMap.get(String(patientId));
        if (pDoc) return pDoc;
      }
      if (doctorOptions.length === 1) return doctorOptions[0].name;
      return undefined;
    },
    [effectiveLockedDoctor, activeAgendaDoctor, resolvedDefaultAgendaDoctor, patientDoctorMap, doctorOptions]
  );

  const getDefaultDoctorForModalRef = useRef(getDefaultDoctorForModal);
  useEffect(() => {
    getDefaultDoctorForModalRef.current = getDefaultDoctorForModal;
  }, [getDefaultDoctorForModal]);

  useEffect(() => {
    setAppointments(externalAppointments);
  }, [externalAppointments]);

  const calendarRef = useRef<FullCalendar>(null);
  const calendarContainerRef = useRef<HTMLDivElement>(null);
  const dragControls = useDragControls();
  const _miniCalendarRef = useRef<FullCalendar>(null);
  
  const trans = getTranslation(lang as Language);
  const t = trans.calendar;
  const dateLocale = lang === 'ar' ? 'ar-DZ' : (lang === 'en' ? 'en-US' : 'fr-FR');
  const fcLocale = lang === 'ar' ? 'ar' : (lang === 'en' ? 'en' : 'fr');
  
  const [currentView, setCurrentView] = useState(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('calendar_current_view') : null;
    return saved || 'timeGridWeek';
  });
  const initialViewRef = useRef(currentView);
  const initialDateRef = useRef(initialDate || toLocalISO(new Date()));
  const datesSetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const updateSizeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expectedViewRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (datesSetTimerRef.current) {
        clearTimeout(datesSetTimerRef.current);
        datesSetTimerRef.current = null;
      }
      if (updateSizeTimerRef.current) {
        clearTimeout(updateSizeTimerRef.current);
        updateSizeTimerRef.current = null;
      }
    };
  }, []);

  const [gridLayoutTick, setGridLayoutTick] = useState(0);

  useEffect(() => {
    if (!calendarContainerRef.current) return;
    let prevW = calendarContainerRef.current.clientWidth;
    let prevH = calendarContainerRef.current.clientHeight;

    let resizeRafId: number | null = null;

    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        // Ne déclencher updateSize que lors d'un vrai changement géométrique (rotation paysage/portrait ou redimensionnement fenêtre)
        // Évite de réinitialiser le défilement (scroll) à 08:00 lors d'un swipe ou scroll
        if (Math.abs(width - prevW) > 10 || Math.abs(height - prevH) > 10) {
          prevW = width;
          prevH = height;
          if (resizeRafId !== null) {
            cancelAnimationFrame(resizeRafId);
          }
          resizeRafId = requestAnimationFrame(() => {
            resizeRafId = null;
            const scroller = calendarContainerRef.current?.querySelector<HTMLElement>('.fc-scroller-liquid-absolute, .fc-scroller');
            const savedScrollTop = scroller?.scrollTop;
            calendarRef.current?.getApi().updateSize();
            if (savedScrollTop !== undefined && scroller) {
              requestAnimationFrame(() => {
                scroller.scrollTop = savedScrollTop;
              });
            }
            setGridLayoutTick((t) => t + 1);
          });
        }
      }
    });
    observer.observe(calendarContainerRef.current);
    return () => {
      if (resizeRafId !== null) {
        cancelAnimationFrame(resizeRafId);
      }
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    initialViewRef.current = currentView;
    if (typeof window !== 'undefined') {
      localStorage.setItem('calendar_current_view', currentView);
    }
  }, [currentView]);

  // Défilement automatique et naturel à la molette de la souris sur toute la grille du calendrier
  useEffect(() => {
    const handleGlobalWheel = (e: WheelEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const calendarWrapper = target.closest('.main-calendar-wrapper');
      if (!calendarWrapper) return;

      const bodyScroller = calendarWrapper.querySelector<HTMLElement>(
        '.fc-timegrid-body'
      )?.closest<HTMLElement>('.fc-scroller');

      if (!bodyScroller || bodyScroller.scrollHeight <= bodyScroller.clientHeight) return;

      // Si le curseur est déjà dans la grille défilable, laisser le navigateur défiler naturellement avec accélération matérielle
      if (bodyScroller.contains(target)) {
        return;
      }

      // Si le curseur survole l'axe horaire à gauche ou les marges, relayer le défilement vers la grille
      bodyScroller.scrollBy({ top: e.deltaY, behavior: 'auto' });
      e.preventDefault();
    };

    window.addEventListener('wheel', handleGlobalWheel, { passive: false });
    return () => window.removeEventListener('wheel', handleGlobalWheel);
  }, []);

  const [searchQuery, setSearchQuery] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [wasTimePreSelected, setWasTimePreSelected] = useState(false);
  const [preSelectedPeriod, setPreSelectedPeriod] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarTitle, setCalendarTitle] = useState('');
  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type?: 'danger' | 'warning' | 'info';
    isAlert?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  });

  const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'danger', isAlert: boolean = false) => {
    setConfirmDialog({
      isOpen: true,
      title,
      message,
      onConfirm: () => {
        onConfirm();
        setConfirmDialog(prev => ({ ...prev, isOpen: false }));
      },
      type,
      isAlert
    });
  };
  const [weekDays, setWeekDays] = useState<Date[]>([]);
  const [firstDayOfWeek, setFirstDayOfWeek] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('calendar_first_day');
      if (saved && !isNaN(Number(saved))) return Number(saved);
    }
    return 6; // Default Saturday
  });

  const [holidays, setHolidays] = useState<Record<number, 'full' | 'half' | 'none'>>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem('calendar_holidays');
        if (saved) return JSON.parse(saved);
      } catch {
        // ignore
      }
    }
    return { 5: 'full' }; // Friday
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('calendar_first_day', String(firstDayOfWeek));
      localStorage.setItem('calendar_holidays', JSON.stringify(holidays));
    }
  }, [firstDayOfWeek, holidays]);
  const [startHour, setStartHour] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return parseSavedWorkingHours(
        localStorage.getItem('calendar_start_hour'),
        localStorage.getItem('calendar_end_hour'),
      ).startHour;
    }
    return 8;
  });
  const [endHour, setEndHour] = useState<number>(() => {
    if (typeof window !== 'undefined') {
      return parseSavedWorkingHours(
        localStorage.getItem('calendar_start_hour'),
        localStorage.getItem('calendar_end_hour'),
      ).endHour;
    }
    return 22;
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('calendar_start_hour', String(startHour));
      localStorage.setItem('calendar_end_hour', String(endHour));
    }
  }, [startHour, endHour]);

  const computedStartHour = useMemo(() => {
    let minH = Math.min(startHour, 8);
    for (const app of appointments) {
      if (app.time && typeof app.time === 'string' && app.time.includes(':')) {
        const [h] = app.time.split(':').map(Number);
        if (!isNaN(h) && h < minH) {
          minH = Math.max(0, h);
        }
      }
    }
    return minH;
  }, [startHour, appointments]);

  const computedEndHour = useMemo(() => {
    // Toujours garantir au moins 23:00 pour que tous les créneaux d'après-midi et de soirée (17h-22h) soient toujours rendus et défilables
    let maxH = Math.max(endHour, 23);
    for (const app of appointments) {
      if (app.time && typeof app.time === 'string' && app.time.includes(':')) {
        const [h] = app.time.split(':').map(Number);
        if (!isNaN(h) && h >= maxH) {
          maxH = Math.min(24, h + 1);
        }
      }
    }
    return Math.min(24, Math.max(maxH, startHour + 4));
  }, [endHour, startHour, appointments]);

  const [slotDuration, setSlotDuration] = useState<'00:15:00' | '00:30:00' | '01:00:00'>(() => {
    if (typeof window !== 'undefined') {
      const initialized30 = localStorage.getItem('calendar_slot_duration_default_30_v1');
      if (!initialized30) {
        localStorage.setItem('calendar_slot_duration_default_30_v1', 'true');
        localStorage.setItem('calendar_slot_duration', '00:30:00');
        return '00:30:00';
      }
      const saved = localStorage.getItem('calendar_slot_duration');
      if (saved === '00:15:00' || saved === '00:30:00' || saved === '01:00:00') {
        return saved;
      }
    }
    return '00:30:00';
  });

  const slotDurationMinutes = useMemo(() => {
    if (slotDuration === '00:15:00') return 15;
    if (slotDuration === '01:00:00') return 60;
    return 30;
  }, [slotDuration]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('calendar_slot_duration', slotDuration);
    }
  }, [slotDuration]);
  const [eventOverlap, _setEventOverlap] = useState(true);
  const [_scrollMode, _setScrollMode] = useState<'scroll' | 'full'>('scroll');
  const [_mobileView, setMobileView] = useState<'month' | 'day'>('month');
  const lastClickRef = useRef<{ date: string; time: number } | null>(null);
  const monthLastClickRef = useRef<{ dateStr: string; timestamp: number } | null>(null);
  const _lastEventClickRef = useRef<{ id: string; time: number } | null>(null);
  const _clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const miniCalendarTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [movingApp, setMovingApp] = useState<Appointment | null>(null);
  const [showMoveOptions, setShowMoveOptions] = useState<Appointment | null>(null);
  const [localCalendarMode, setLocalCalendarMode] = useState<'classic' | 'flexible_full' | 'mixed'>(calendarMode || 'mixed');

  useEffect(() => {
    if (calendarMode) {
      setLocalCalendarMode(calendarMode);
    }
  }, [calendarMode]);

  const [modeScindeEnabled, setModeScindeEnabled] = useState<boolean>(() => {
    try {
      const initializedScinde = localStorage.getItem('calendar_mode_scinde_default_on_v1');
      if (!initializedScinde) {
        localStorage.setItem('calendar_mode_scinde_default_on_v1', 'true');
        localStorage.setItem('calendar_mode_scinde', 'true');
        return true;
      }
      const saved = localStorage.getItem('calendar_mode_scinde');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const [showWaitlist, setShowWaitlist] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('calendar_mode_scinde');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  const handleToggleModeScinde = (enabled: boolean) => {
    setModeScindeEnabled(enabled);
    setShowWaitlist(enabled);
    try {
      localStorage.setItem('calendar_mode_scinde', String(enabled));
    } catch {
      // ignore
    }
    setTimeout(() => {
      calendarRef.current?.getApi().updateSize();
    }, 100);
  };
  const [showViewDropdown, setShowViewDropdown] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isScrolledDown, setIsScrolledDown] = useState(false);

  const scrollToTime = useCallback((hour: number) => {
    const scroller = document.querySelector<HTMLElement>(
      '.classic-scheduler .fc-scrollgrid-section-body .fc-scroller, .classic-scheduler .fc-timegrid-body'
    )?.closest<HTMLElement>('.fc-scroller');
    if (scroller) {
      const slotEl = document.querySelector<HTMLElement>(`.fc-timegrid-slot[data-time="${String(hour).padStart(2, '0')}:00:00"]`);
      if (slotEl) {
        const scrollerRect = scroller.getBoundingClientRect();
        const slotRect = slotEl.getBoundingClientRect();
        const targetScrollTop = scroller.scrollTop + (slotRect.top - scrollerRect.top);
        scroller.scrollTo({ top: targetScrollTop, behavior: 'smooth' });
      } else {
        const hourOffset = Math.max(0, hour - computedStartHour);
        const pxPerHour = slotDurationMinutes === 15 ? 112 : (slotDurationMinutes === 60 ? 48 : 64);
        scroller.scrollTo({ top: hourOffset * pxPerHour, behavior: 'smooth' });
      }
    }
  }, [computedStartHour, slotDurationMinutes]);

  const scrollByStep = useCallback((amount: number) => {
    const scroller = document.querySelector<HTMLElement>(
      '.classic-scheduler .fc-scrollgrid-section-body .fc-scroller, .classic-scheduler .fc-timegrid-body'
    )?.closest<HTMLElement>('.fc-scroller');
    if (scroller) {
      scroller.scrollBy({ top: amount, behavior: 'smooth' });
    }
  }, []);

  useEffect(() => {
    const scroller = document.querySelector<HTMLElement>(
      '.classic-scheduler .fc-timegrid-body'
    )?.closest<HTMLElement>('.fc-scroller');
    if (!scroller) return;

    const onScroll = () => {
      setIsScrolledDown(scroller.scrollTop > 160);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, [currentView]);

  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 1000);
  };

  const [editingAppId, setEditingAppId] = useState<string | null>(null);
  const modalDoctorState = useMemo(
    () =>
      resolveModalDoctorState({
        effectiveLockedDoctor,
        activeAgendaDoctor: null,
        doctorOptions,
        editingAppId,
      }),
    [effectiveLockedDoctor, doctorOptions, editingAppId]
  );
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [hoveredSlot, setHoveredSlot] = useState<{ date: string; time: string } | null>(null);
  const [newApp, setNewApp] = useState<Partial<Appointment>>(() => {
    const now = new Date();
    const localDate = now.getFullYear() + '-' + 
                      String(now.getMonth() + 1).padStart(2, '0') + '-' + 
                      String(now.getDate()).padStart(2, '0');
    return {
      date: localDate,
      time: '',
      duration: undefined,
      doctor: undefined,
      reason: initialReason || '',
      diseases: '',
      status: 'scheduled',
      patientId: initialPatient?.id,
      patientName: initialPatient?.name
    };
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('calendar_view_mode', localCalendarMode);
    }
  }, [localCalendarMode]);

  const showWaitlistRef = useRef(showWaitlist);
  useEffect(() => {
    showWaitlistRef.current = showWaitlist;
  }, [showWaitlist]);

  const updateAxisHeader = useCallback(() => {
    const headerAxisCells = document.querySelectorAll<HTMLElement>('.classic-scheduler .fc-col-header th.fc-timegrid-axis');
    headerAxisCells.forEach((cell) => {
      let frame = cell.querySelector<HTMLElement>('.fc-timegrid-axis-frame');
      const target = frame || cell;
      target.innerHTML = '';
      cell.onclick = null;
      cell.style.cursor = 'default';
      cell.style.backgroundColor = '#ffffff';
    });
  }, []);

  useEffect(() => {
    updateAxisHeader();
    const t1 = setTimeout(updateAxisHeader, 50);
    const t2 = setTimeout(updateAxisHeader, 200);
    const t3 = setTimeout(updateAxisHeader, 500);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
    };
  }, [currentView, selectedDate, updateAxisHeader]);

  useEffect(() => {
    if (!isAdding) {
      setWasTimePreSelected(false);
      setPreSelectedPeriod(null);
      setLastManualTime('');
      setShowMotifChoices(false);
      setShowDurationChoices(false);
      setShowUnspecifiedChoices(false);
      setShowDoctorChoices(false);
      setIsTimePickerOpen(false);
      setModalError(null);
      setSelectedSlot(null);
      // Reset newApp state to ensure next add is a clean slate
      if (!editingAppId) {
        setNewApp({
          date: '',
          time: '',
          reason: initialReason || '',
          duration: undefined,
          doctor: undefined,
          diseases: '',
          status: 'scheduled',
          patientId: initialPatient?.id,
          patientName: initialPatient?.name
        });
      }
    }
  }, [isAdding, initialPatient, editingAppId, initialReason]);

  const [confirmMove, setConfirmMove] = useState<{ app: Appointment; date: string; time: string } | null>(null);
  const [confirmAdd, setConfirmAdd] = useState<{ app: Partial<Appointment> } | null>(null);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; app: Appointment } | null>(null);
  const [slotContextMenu, setSlotContextMenu] = useState<{ x: number; y: number; date: string; time?: string } | null>(null);
  const [longPressedSlot, setLongPressedSlot] = useState<{ date: string; time: string; el?: HTMLElement; iso: string } | null>(null);
  const [showMotifChoices, setShowMotifChoices] = useState(false);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [showDurationChoices, setShowDurationChoices] = useState(false);
  const [showUnspecifiedChoices, setShowUnspecifiedChoices] = useState(false);
  const [showDoctorChoices, setShowDoctorChoices] = useState(false);
  const [_lastManualTime, setLastManualTime] = useState<string>('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [patientSearchText, setPatientSearchText] = useState('');
  const [isPatientDropdownOpen, setIsPatientDropdownOpen] = useState(false);
  const patientComboRef = useRef<HTMLDivElement>(null);
  const { treatments } = useTreatments();
  const [selectedProchainRdvIds, setSelectedProchainRdvIds] = useState<string[]>([]);
  const lastAutoAppliedProchainKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isAdding) {
      setPatientSearchText('');
      setIsPatientDropdownOpen(false);
    } else if (newApp.patientName) {
      setPatientSearchText(newApp.patientName);
    }
  }, [isAdding, editingAppId]);

  useEffect(() => {
    if (!isPatientDropdownOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (patientComboRef.current && !patientComboRef.current.contains(e.target as Node)) {
        setIsPatientDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [isPatientDropdownOpen]);

  const filteredModalPatients = useMemo(() => {
    const q = patientSearchText.trim().toLowerCase();
    if (!q) return patients;
    if (newApp.patientId && newApp.patientName && patientSearchText.trim() === newApp.patientName.trim()) {
      return patients;
    }
    return patients.filter((p) => {
      const nameMatch = (p.full_name || '').toLowerCase().includes(q);
      const phoneMatch = (p.phone || '').toLowerCase().includes(q);
      return nameMatch || phoneMatch;
    });
  }, [patients, patientSearchText, newApp.patientId, newApp.patientName]);

  const activeModalPatientId = newApp.patientId || initialPatient?.id;

  const patientProchainRdvItems = useMemo(() => {
    if (!activeModalPatientId) return [];
    const seenIds = new Set<string>();
    return treatments
      .filter((tr) => {
        if (
          String(tr.patientId) !== String(activeModalPatientId) ||
          typeof tr.prochainRdv !== 'string' ||
          tr.prochainRdv.trim().length === 0
        ) {
          return false;
        }
        const idKey = String(tr.id || '');
        if (idKey && seenIds.has(idKey)) return false;
        if (idKey) seenIds.add(idKey);
        return true;
      })
      .sort((a, b) => {
        const da = a.date ? new Date(a.date).getTime() : 0;
        const db = b.date ? new Date(b.date).getTime() : 0;
        return db - da;
      })
      .map((tr) => ({
        id: String(tr.id),
        rawText: (tr.prochainRdv || '').trim(),
        teethLabel:
          tr.toothNumber && tr.toothNumber.length > 0
            ? `Dent ${tr.toothNumber.join(', ')}`
            : (tr.acte_realise || tr.type || ''),
      }));
  }, [treatments, activeModalPatientId]);

  useEffect(() => {
    if (!isAdding || editingAppId) {
      setSelectedProchainRdvIds([]);
      lastAutoAppliedProchainKeyRef.current = null;
      return;
    }
    if (!activeModalPatientId) {
      setSelectedProchainRdvIds([]);
      lastAutoAppliedProchainKeyRef.current = null;
      return;
    }

    const applyKey = `${activeModalPatientId}:${patientProchainRdvItems.map((i) => i.id).join(',')}`;
    if (lastAutoAppliedProchainKeyRef.current === applyKey) return;
    lastAutoAppliedProchainKeyRef.current = applyKey;

    if (patientProchainRdvItems.length === 1) {
      const onlyItem = patientProchainRdvItems[0];
      setSelectedProchainRdvIds([onlyItem.id]);
      setNewApp((prev) =>
        prev.reason && prev.reason.trim().length > 0
          ? prev
          : { ...prev, reason: onlyItem.rawText }
      );
    } else {
      setSelectedProchainRdvIds([]);
    }
  }, [isAdding, editingAppId, activeModalPatientId, patientProchainRdvItems]);

  const toggleProchainRdvItem = useCallback(
    (itemId: string) => {
      setSelectedProchainRdvIds((prevIds) => {
        const nextIds = prevIds.includes(itemId)
          ? prevIds.filter((id) => id !== itemId)
          : [...prevIds, itemId];
        const combinedReason = patientProchainRdvItems
          .filter((item) => nextIds.includes(item.id))
          .map((item) => item.rawText)
          .join(' + ');
        setNewApp((prevApp) => ({ ...prevApp, reason: combinedReason }));
        return nextIds;
      });
    },
    [patientProchainRdvItems]
  );

  const toggleAllProchainRdvItems = useCallback(() => {
    const allSelected =
      patientProchainRdvItems.length > 0 &&
      selectedProchainRdvIds.length === patientProchainRdvItems.length;
    if (allSelected) {
      setSelectedProchainRdvIds([]);
      setNewApp((prevApp) => ({ ...prevApp, reason: '' }));
    } else {
      const allIds = patientProchainRdvItems.map((item) => item.id);
      const combinedReason = patientProchainRdvItems.map((item) => item.rawText).join(' + ');
      setSelectedProchainRdvIds(allIds);
      setNewApp((prevApp) => ({ ...prevApp, reason: combinedReason }));
    }
  }, [patientProchainRdvItems, selectedProchainRdvIds.length]);
  
  const configuredSpecialties = useMemo(
    () => getConfiguredMotifSpecialties(receptionSettings),
    [receptionSettings]
  );

  const motifs = useMemo(() => {
    const specMap = new Map(configuredSpecialties.map((s) => [s.id, s]));
    const options = getConfiguredMotifOptions(receptionSettings);
    return options.map((opt) => {
      const spec = specMap.get(opt.specialtyId) || configuredSpecialties[0];
      return {
        id: opt.id,
        label: opt.label,
        specialtyLabel: spec?.label || '',
        color: spec?.color || '#3b82f6',
      };
    });
  }, [receptionSettings, configuredSpecialties]);

  const selectedReasonSpecialty = useMemo(
    () => resolveMotifSpecialtyAndColor(newApp.reason, receptionSettings),
    [newApp.reason, receptionSettings]
  );

  const timeOptions = useMemo(() => [
    { id: 'full', fr: 'Journée', ar: 'يوم', en: 'Full Day' },
    { id: 'morning', fr: 'Matin', ar: 'صباحا', en: 'Morning' },
    { id: 'evening', fr: 'Soir', ar: 'مساءا', en: 'Evening' }
  ], []);

  const isUnspecified = (t: string | undefined) => {
    if (!t) return false;
    return timeOptions.some(opt => opt.fr === t || opt.ar === t || opt.en === t);
  };

  const getUnspecifiedLabel = (t: string | undefined) => {
    const opt = timeOptions.find(o => o.fr === t || o.ar === t || o.en === t);
    if (!opt) return t || '';
    if (lang === 'ar') return opt.ar;
    if (lang === 'en') return opt.en;
    return opt.fr;
  };

  const getScindeTimeBadge = (rawTime?: string, fallbackPeriod: string = 'Journée'): string => {
    const trimmed = (rawTime || '').trim();
    const numericMatch = /^(\d{1,2}):(\d{2})/.exec(trimmed);
    if (numericMatch) {
      return `${numericMatch[1].padStart(2, '0')}:${numericMatch[2]}`;
    }
    const lower = trimmed.toLowerCase();
    if (lower === 'matin' || lower === 'morning' || lower === 'صباحا') {
      return getUnspecifiedLabel('Matin');
    }
    if (lower === 'soir' || lower === 'evening' || lower === 'مساءا') {
      return getUnspecifiedLabel('Soir');
    }
    if (lower === 'journée' || lower === 'journee' || lower === 'jour' || lower === 'full day' || lower === 'يوم') {
      return getUnspecifiedLabel('Journée');
    }
    return trimmed ? getUnspecifiedLabel(trimmed) : getUnspecifiedLabel(fallbackPeriod);
  };
  
  const getMotifUI = (idx: number) => {
    const configs = [
      { icon: Stethoscope, color: 'blue', bg: 'bg-blue-50', text: 'text-blue-600' },
      { icon: Scissors, color: 'rose', bg: 'bg-rose-50', text: 'text-rose-600' },
      { icon: Sparkles, color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-600' },
      { icon: Syringe, color: 'amber', bg: 'bg-amber-50', text: 'text-amber-600' },
      { icon: Smile, color: 'purple', bg: 'bg-purple-50', text: 'text-purple-600' },
      { icon: Layers, color: 'indigo', bg: 'bg-indigo-50', text: 'text-indigo-600' },
      { icon: Activity, color: 'cyan', bg: 'bg-cyan-50', text: 'text-cyan-600' },
      { icon: AlertCircle, color: 'red', bg: 'bg-red-50', text: 'text-red-600' },
      { icon: CheckCircle2, color: 'teal', bg: 'bg-teal-50', text: 'text-teal-600' },
    ];
    return configs[idx % configs.length];
  };

  const handleContextAction = (action: 'open_dossier' | 'cancel' | 'move' | 'confirm' | 'delete' | 'edit', providedApp?: Appointment) => {
    const app = providedApp || contextMenu?.app;
    if (!app) return;
    const app_id = app.id || (app as any).id;
    
    console.log(`[CalendarView] Handling action ${action} for appointment:`, app_id);
    
    // Close menu first
    setContextMenu(null);

    // Small delay to ensure state updates and modal cleanup
    setTimeout(() => {
      if (action === 'open_dossier') {
        if (onSelectPatient && app.patientId) {
          onSelectPatient(app.patientId);
        }
        return;
      }
      if (action === 'cancel') {
        const title = t.cancelApp;
        const confirmMsg = t.cancelAppConfirm.replace('{name}', app.patientName || (app as any).full_name || '');
        
        showConfirm(title, confirmMsg, () => {
          const updated = { ...app, id: app_id, status: 'cancelled' as const };
          setAppointments(prev => prev.map(a => String(a.id) === String(app_id) ? updated : a));
          onUpdateAppointment(updated);
        });
      } else if (action === 'delete') {
        const title = t.deleteApp;
        const patientName = app.patientName || (app as any).full_name || '';
        const confirmMsg = t.deleteAppConfirm.replace('{name}', patientName);
        
        showConfirm(title, confirmMsg, () => {
          if (onDeleteAppointment && app_id) {
            setAppointments(prev => prev.filter(a => String(a.id) !== String(app_id)));
            onDeleteAppointment(String(app_id));
          }
        });
      } else if (action === 'move') {
        setMovingApp(app);
      } else if (action === 'confirm') {
        const updated = { ...app, id: app_id, status: 'confirmed' as const };
        setAppointments(prev => prev.map(a => String(a.id) === String(app_id) ? updated : a));
        onUpdateAppointment(updated);
      } else if (action === 'edit') {
        const resolvedApp = appointments.find(a => String(a.id) === String(app_id)) || app;
        setEditingAppId(app_id);
        const isPeriod = resolvedApp.time === 'Journée' || resolvedApp.time === 'Jour' || isUnspecified(resolvedApp.time);
        const parsedDuration = Number(resolvedApp.duration);
        const effectiveDuration =
          !isPeriod
            ? (Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : 30)
            : (Number.isFinite(parsedDuration) && parsedDuration > 0 ? parsedDuration : undefined);
        setNewApp({
          ...resolvedApp,
          id: app_id,
          patientId: resolvedApp.patientId,
          patientName: resolvedApp.patientName,
          date: resolvedApp.date,
          time: resolvedApp.time || '',
          reason: resolvedApp.reason || '',
          duration: effectiveDuration,
          doctor: resolvedApp.doctor
        });
        if (isPeriod) {
          setWasTimePreSelected(true);
          setPreSelectedPeriod(resolvedApp.time || null);
          setLastManualTime('');
        } else {
          setWasTimePreSelected(false);
          setPreSelectedPeriod(null);
          setLastManualTime(resolvedApp.time || '');
        }
        setIsAdding(true);
      }
    }, 50);
  };

  const movingAppRef = useRef(movingApp);
  const langRef = useRef(lang);
  const initialPatientRef = useRef(initialPatient);

  useEffect(() => { movingAppRef.current = movingApp; }, [movingApp]);
  useEffect(() => { langRef.current = lang; }, [lang]);
  useEffect(() => { initialPatientRef.current = initialPatient; }, [initialPatient]);

  useEffect(() => {
    if (highlightedEventId) {
      const app = appointments.find(a => String(a.id) === String(highlightedEventId));
      if (app && app.time && calendarRef.current) {
        // FullCalendar gotoDate goes to the day
        setTimeout(() => {
          calendarRef.current?.getApi().gotoDate(app.date);
        }, 0);
        
        // Try to handle scrolling to time
        // The scrollTime prop is usually what controls initial scroll, 
        // but we can try to set it dynamically if the API allows or use a timeout
        setTimeout(() => {
          const api = calendarRef.current?.getApi();
          if (api) {
            // scrollToTime is a method in some versions/plugins
            // For standard FullCalendar, we might need to use scrollTime option or just rely on CSS highlight
            // But let's try to find the event element and scroll into view if possible
            const eventEl = document.querySelector(`.fc-event[data-id="${highlightedEventId}"], .fc-event.is-highlighted`);
            if (eventEl) {
              eventEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
          }
        }, 100);
      }
    }
  }, [highlightedEventId, appointments]);

  useEffect(() => {
    if (initialMovingAppId) {
      const app = appointments.find(a => String(a.id) === String(initialMovingAppId));
      if (app) {
        setMovingApp(app);
      }
    } else {
      setMovingApp(null);
    }
  }, [initialMovingAppId, appointments]);

  useEffect(() => {
    if (initialEditingAppId) {
      const app = appointments.find(a => String(a.id) === String(initialEditingAppId));
      if (app) {
        handleContextAction('edit', app);
      }
    }
  }, [initialEditingAppId, appointments]);

  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const getDayNameFromStr = (dateStr: string | undefined) => {
    if (!dateStr || dateStr === 'undefined' || dateStr === 'null' || dateStr === '') return '';
    try {
      // Prevent numeric strings from being treated as timestamps
      if (typeof dateStr === 'string' && !isNaN(Number(dateStr)) && !dateStr.includes('-')) return ''; 
      
      const cleanDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
      const parts = cleanDate.split('-');
      if (parts.length !== 3) return '';
      const [y, m, d] = parts.map(Number);
      
      if (isNaN(y) || isNaN(m) || isNaN(d) || y < 1980) return '';
      
      const dateObj = new Date(y, m - 1, d);
      if (isNaN(dateObj.getTime())) return '';
      const locale = lang === 'ar' ? 'ar-DZ' : (lang === 'en' ? 'en-US' : 'fr-FR');
      return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(dateObj);
    } catch (e) {
      return '';
    }
  };

  const formatDateWithDashes = (dateStr: string | undefined) => {
    if (!dateStr || dateStr === 'undefined' || dateStr === 'null' || dateStr === '') return '';
    try {
      // Prevent numeric strings from being treated as timestamps
      if (typeof dateStr === 'string' && !isNaN(Number(dateStr)) && !dateStr.includes('-')) return dateStr || '';

      const cleanDate = dateStr.includes('T') ? dateStr.split('T')[0] : dateStr;
      const parts = cleanDate.split('-');
      if (parts.length !== 3) return dateStr;
      const [y, m, dNum] = parts.map(Number);
      
      if (isNaN(y) || isNaN(m) || isNaN(dNum) || y < 1980) return dateStr;
      
      const dateObj = new Date(y, m - 1, dNum);
      if (isNaN(dateObj.getTime())) return dateStr;
      const locale = lang === 'ar' ? 'ar-DZ' : (lang === 'en' ? 'en-US' : 'fr-FR');
      const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long' }).format(dateObj);
      return `${dNum} ${monthLabel} ${y}`;
    } catch (e) {
      return dateStr;
    }
  };

  const getCurrentLocalTime = () => {
    const now = new Date();
    return String(now.getHours()).padStart(2, '0') + ':' + 
           String(now.getMinutes()).padStart(2, '0');
  };

  const _getCurrentLocalDate = () => {
    const now = new Date();
    return now.getFullYear() + '-' + 
           String(now.getMonth() + 1).padStart(2, '0') + '-' + 
           String(now.getDate()).padStart(2, '0');
  };

  const handleSlotContextMenu = (info: any) => {
    // In Month view, attach native dblclick listener to cell element for instant responsive double-click
    if (info.view?.type?.includes('dayGridMonth') && !info.el._hasMonthDblClick) {
      info.el._hasMonthDblClick = true;
      info.el.addEventListener('dblclick', (e: MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        const d = info.date;
        if (d && !isNaN(d.getTime())) {
          const clickedDate = new Date(d);
          clickedDate.setHours(12, 0, 0, 0);
          setSelectedDate(clickedDate);
          handleViewChange('timeGridDay', clickedDate);
        }
      });
    }

    if (info.el._hasContextMenu) return;
    info.el._hasContextMenu = true;

    info.el.addEventListener('contextmenu', (e: MouseEvent) => {
      // If we are clicking on an event descendant, let the event context menu handle it
      if ((e.target as HTMLElement).closest('.fc-event')) return;

      const currentMovingApp = movingAppRef.current;
      if (currentMovingApp) {
        e.preventDefault();
        e.stopPropagation();
        
        // Extract date and time from info securely
        const d = info.date;
        if (!d || isNaN(d.getTime())) return;

        const dateStr = toLocalISO(d);
        
        let timeStr = getCurrentLocalTime();
        if (info.view.type.includes('timeGrid')) {
          timeStr = d.getHours().toString().padStart(2, '0') + ':' + 
                    d.getMinutes().toString().padStart(2, '0');
        }

        setTimeout(() => {
          setConfirmMove({
            app: currentMovingApp,
            date: dateStr,
            time: timeStr
          });
        }, 0);
      }
    });
  };
  
  const handleEventContextMenu = (info: any) => {
    if (info.el._hasContextMenu) return;
    info.el._hasContextMenu = true;

    info.el.addEventListener('contextmenu', (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    });
  };

  const [durations, _setDurations] = useState<number[]>(() => {
    const saved = localStorage.getItem('calendarDurations');
    return saved ? JSON.parse(saved) : [30, 45, 60, 90, 120];
  });

  useEffect(() => {
    localStorage.setItem('calendarDurations', JSON.stringify(durations));
  }, [durations]);

  const highlightedSlotRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if ((!slotContextMenu && !confirmMove) && highlightedSlotRef.current) {
      highlightedSlotRef.current.classList.remove('slot-context-active');
      highlightedSlotRef.current = null;
    }
  }, [slotContextMenu, confirmMove]);

  const [moveTargetSlot, setMoveTargetSlot] = useState<string | null>(null);
  
  useEffect(() => {
    if (!slotContextMenu && !confirmMove) {
      setMoveTargetSlot(null);
    }
  }, [slotContextMenu, confirmMove]);

  const getEventContentMarkup = (arg: any) => {
    const app = arg.event.extendedProps as Appointment & { motifColor?: string | null; motifTextColor?: string };
    const isConfirmed = app.status === 'confirmed';
    const isCompleted = app.status === 'completed';
    const isCancelled = app.status === 'cancelled';
    const motifColor = !isCancelled
      ? (app.motifColor ?? resolveMotifSpecialtyAndColor(app.reason, receptionSettings).color)
      : null;
    const softMotif = softenAgendaColor(motifColor);
    const duration = app.duration || 30;
    const isMonthView = arg.view?.type === 'dayGridMonth';
    const isListView = arg.view?.type?.startsWith('list');
    const isLongSlot = duration >= 45;
    
    // In Month view: individual event bars are omitted in favor of the day appointment counter
    if (isMonthView) {
      return null;
    }

    if (isListView) {
      return (
        <div
          style={
            !isCancelled && softMotif
              ? {
                  backgroundColor: softMotif.bg,
                  color: softMotif.text,
                  borderLeft: `4px solid ${softMotif.accent}`,
                }
              : undefined
          }
          className={`flex items-center justify-between w-full px-3 py-1.5 rounded-lg ${
            isCancelled
              ? 'bg-rose-50 text-rose-700 line-through opacity-60'
              : softMotif
              ? ''
              : (isConfirmed || isCompleted)
              ? 'bg-emerald-50 text-emerald-900'
              : 'bg-sky-50 text-sky-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-xs font-black uppercase tracking-tight truncate">
              {app.patientName || 'Sans Nom'}
            </span>
            {app.reason && (
              <span className="text-[11px] font-semibold opacity-75 truncate">
                — {app.reason}
              </span>
            )}
          </div>
          {(isConfirmed || isCompleted) && (
            <CheckCircle2
              size={14}
              className="text-emerald-600 shrink-0 ml-2"
              strokeWidth={2.5}
            />
          )}
        </div>
      );
    }

    if (!isLongSlot) {
      // 30-min slot: One clean horizontal bar with ONLY first & last name
      return (
        <div
          style={
            softMotif
              ? {
                  backgroundColor: softMotif.bg,
                  borderLeft: `4px solid ${softMotif.accent}`,
                  color: softMotif.text,
                }
              : undefined
          }
          className={`flex items-center justify-between w-full h-full px-2.5 transition-all select-none overflow-hidden ${isCancelled ? 'opacity-40 grayscale line-through' : ''}`}
        >
          <span className={`text-[12px] font-bold uppercase tracking-tight truncate leading-none flex-1 min-w-0 ${softMotif ? '' : 'text-white'}`}>
            {app.patientName || 'Sans Nom'}
          </span>
          {(isConfirmed || isCompleted) && (
            <div className="shrink-0 ml-1.5">
              <CheckCircle2
                size={14}
                className={softMotif ? 'text-emerald-600 shrink-0' : 'text-white shrink-0'}
                strokeWidth={2.5}
              />
            </div>
          )}
        </div>
      );
    }

    // 45+ min slot: Direct in cell with ONLY first & last name on top row
    return (
      <div
        style={
          softMotif
            ? {
                backgroundColor: softMotif.bg,
                borderLeft: `4px solid ${softMotif.accent}`,
                color: softMotif.text,
              }
            : undefined
        }
        className={`flex flex-col justify-center w-full h-full px-2.5 py-1 transition-all select-none overflow-hidden ${isCancelled ? 'opacity-40 grayscale line-through' : ''}`}
      >
        <div className="flex items-center justify-between gap-1 min-w-0">
          <span className={`text-[12px] font-bold uppercase tracking-tight truncate leading-tight flex-1 ${softMotif ? '' : 'text-white'}`}>
            {app.patientName || 'Sans Nom'}
          </span>
          {(isConfirmed || isCompleted) && (
            <CheckCircle2
              size={14}
              className={softMotif ? 'text-emerald-600 shrink-0' : 'text-white shrink-0'}
              strokeWidth={2.5}
            />
          )}
        </div>
        {app.reason && (
          <div
            style={softMotif ? { color: softMotif.subText } : undefined}
            className={`mt-0.5 text-[10px] font-medium truncate leading-none ${softMotif ? '' : 'text-white/80'}`}
          >
            {app.reason}
          </div>
        )}
      </div>
    );
  };

  useEffect(() => {
    if (initialPatient) {
      setTimeout(() => {
        console.log("CalendarView: initialPatient set to", initialPatient);
        setNewApp(prev => ({
          ...prev,
          patientId: initialPatient.id,
          patientName: initialPatient.name,
          reason: initialReason || '',
          duration: undefined,
          doctor: getDefaultDoctorForModalRef.current(initialPatient.id)
        }));
        
        if (autoAdd) {
          setIsAdding(true);
          setShowMotifChoices(false);
          setShowDurationChoices(false);
          setShowDoctorChoices(false);
        }
      }, 0);
    }
  }, [initialPatient?.id, initialPatient?.name, autoAdd, initialReason]);

  useEffect(() => {
    if (initialDate && calendarRef.current) {
      setTimeout(() => {
        calendarRef.current?.getApi().gotoDate(initialDate);
      }, 0);
    }
  }, [initialDate]);

  useEffect(() => {
    if (!currentView.includes('dayGrid')) return;
    const rafId = requestAnimationFrame(() => {
      calendarRef.current?.getApi().updateSize();
    });
    return () => cancelAnimationFrame(rafId);
  }, [activeAgendaDoctor, currentView]);

  // Map appointments to FullCalendar events
  const events = useMemo(() => {
    // Group flexible appointments by date and bucket for sequential time assignment
    const flexGroups: Record<string, { morning: Appointment[], evening: Appointment[], full: Appointment[] }> = {};
    
    visibleAppointments.forEach(app => {
      const date = app.date;
      if (!flexGroups[date]) flexGroups[date] = { morning: [], evening: [], full: [] };
      
      const isF = !app.time || app.time === 'Journée' || app.time === 'Jour' || isUnspecified(app.time);
      
      if (isF) flexGroups[date].full.push(app);
    });

    const base: any[] = visibleAppointments.map((app, idx) => {
      const isCancelled = app.status === 'cancelled';
      const motifColor = !isCancelled
        ? resolveMotifSpecialtyAndColor(app.reason, receptionSettings).color
        : null;
      const softMotif = softenAgendaColor(motifColor);
      const motifTextColor = softMotif ? softMotif.text : '#1e293b';

      let colorClass = motifColor ? '' : 'border-teal'; // Default blue strip when no motif color
      if (!motifColor) {
        if (app.status === 'confirmed') colorClass = 'border-green';
        if (app.status === 'completed') colorClass = 'border-emerald';
      }
      if (isCancelled) colorClass = 'border-bordeaux';
      
      // Handle custom time labels for calendar positioning
      let surrogateTime = app.time;
      const isF = !app.time || app.time === 'Journée' || app.time === 'Jour' || isUnspecified(app.time);

      if (isF) {
        // If we are in Day View with waitlist, we might want to hide these from the timed grid
        // But FullCalendar will still handle them as allDay: true if they have no time.
        const groupIdx = flexGroups[app.date]?.full?.findIndex(a => a.id === app.id) ?? 0;
        const startH = startHour;
        const bucketSize = 25;
        const safeIdx = Math.max(0, groupIdx);
        const hour = startH + Math.floor((safeIdx * bucketSize) / 60);
        const min = (safeIdx * bucketSize) % 60;
        surrogateTime = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      }

      const start = `${app.date}T${surrogateTime}`;
      let end = start;
      
      // Highlight if it belongs to the selected patient
      const isHighlighted = initialPatient && String(app.patientId) === String(initialPatient.id);
      const isTargeted = highlightedEventId && String(app.id) === String(highlightedEventId);
      const isMoving = movingApp && String(app.id) === String(movingApp.id);

      if (!isF && app.duration) {
        const dateParts = (app.date || '').split('-');
        const timeParts = (surrogateTime || '').split(':');
        const [y, m, d] = dateParts.map(Number);
        const [h, min] = timeParts.map(Number);
        
        if (!isNaN(y) && !isNaN(m) && !isNaN(d) && !isNaN(h) && !isNaN(min)) {
          const startDate = new Date(y, m - 1, d, h, min);
          const endDate = new Date(startDate.getTime() + app.duration * 60000);
          
          if (!isNaN(endDate.getTime())) {
            const ey = endDate.getFullYear();
            const em = String(endDate.getMonth() + 1).padStart(2, '0');
            const ed = String(endDate.getDate()).padStart(2, '0');
            const eh = String(endDate.getHours()).padStart(2, '0');
            const emin = String(endDate.getMinutes()).padStart(2, '0');
            
            end = `${ey}-${em}-${ed}T${eh}:${emin}`;
          }
        }
      } else {
        // Standard duration for flex items to looks stacked
        const [h, m] = (surrogateTime || '08:00').split(':').map(Number);
        const safeH = isNaN(h) ? 8 : h;
        const safeM = isNaN(m) ? 0 : m;
        const endDate = new Date(2000, 0, 1, safeH, safeM + (isF ? 24 : 30));
        end = `${app.date}T${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
      }

      const isMonthView = currentView.startsWith('dayGrid') || currentView === 'dayGridMonth';

      return {
        id: app.id || `appointment-${app.date}-${app.time}-${idx}`,
        title: app.patientName,
        start: (isF && isMonthView) ? app.date : start,
        end: (isF && isMonthView) ? app.date : end,
        allDay: Boolean(isF && isMonthView),
        ...(softMotif ? { backgroundColor: softMotif.bg, borderColor: softMotif.border, textColor: softMotif.text } : {}),
        className: `classic-event ${colorClass} ${isHighlighted ? 'ring-4 ring-blue-500 ring-offset-1 z-50' : ''} ${isMoving ? 'opacity-50 border-dashed scale-95 origin-center' : ''} ${isTargeted ? 'targeted-appointment' : ''} ${isF ? 'is-full-flex' : ''}`,
        extendedProps: { ...app, isTargeted, isMoving, isFlex: isF, motifColor, motifTextColor },
        display: (isF && currentView === 'timeGridDay' && showWaitlist) ? 'none' : 'auto' // Hide from calendar if showing in waitlist
      };
    });

    // Add Preview Event if confirming a move or addition
    if (confirmMove && confirmMove.app) {
      const app = confirmMove.app;
      let surrogateP = confirmMove.time;
      const isF = !surrogateP || surrogateP === 'Journée' || surrogateP === 'Jour' || isUnspecified(surrogateP);

      if (isF) surrogateP = '12:00';

      const previewStart = `${confirmMove.date}T${surrogateP}`;
      let previewEnd = previewStart;
      
      if (app.duration) {
        const dateParts = (confirmMove.date || '').split('-');
        const timeParts = (surrogateP || '').split(':');
        const [y, m, d] = dateParts.map(Number);
        const [h, min] = timeParts.map(Number);

        if (!isNaN(y) && !isNaN(m) && !isNaN(d) && !isNaN(h) && !isNaN(min)) {
          const startDate = new Date(y, m - 1, d, h, min);
          const endDate = new Date(startDate.getTime() + app.duration * 60000);
          
          if (!isNaN(endDate.getTime())) {
            previewEnd = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}T${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
          }
        }
      }

      base.push({
        id: 'preview-move',
        title: `${app.patientName} (Aperçu)`,
        start: previewStart,
        end: previewEnd,
        className: 'classic-event border-green bg-emerald-500/20 shadow-lg ring-2 ring-emerald-500 ring-offset-1 z-[100] move-preview-pulse',
        extendedProps: { ...app, isPreview: true }
      });
    } else if (confirmAdd && confirmAdd.app) {
      const app = confirmAdd.app;
      let surrogateP = app.time || '';
      const isF = !surrogateP || surrogateP === 'Journée' || surrogateP === 'Jour' || isUnspecified(surrogateP);

      if (isF) surrogateP = '12:00';

      const previewStart = `${app.date}T${surrogateP}`;
      let previewEnd = previewStart;
      
      if (app.duration) {
        const dateParts = (app.date || '').split('-');
        const timeParts = (surrogateP || '').split(':');
        const [y, m, d] = dateParts.map(Number);
        const [h, min] = timeParts.map(Number);

        if (!isNaN(y) && !isNaN(m) && !isNaN(d) && !isNaN(h) && !isNaN(min)) {
          const startDate = new Date(y, m - 1, d, h, min);
          const endDate = new Date(startDate.getTime() + app.duration * 60000);
          
          if (!isNaN(endDate.getTime())) {
            previewEnd = `${endDate.getFullYear()}-${String(endDate.getMonth() + 1).padStart(2, '0')}-${String(endDate.getDate()).padStart(2, '0')}T${String(endDate.getHours()).padStart(2, '0')}:${String(endDate.getMinutes()).padStart(2, '0')}`;
          }
        }
      }

      base.push({
        id: 'preview-add',
        title: `${app.patientName || 'Nouveau patient'} (Aperçu)`,
        start: previewStart,
        end: previewEnd,
        className: 'classic-event border-teal bg-blue-500/20 shadow-lg ring-2 ring-blue-500 ring-offset-1 z-[100] move-preview-pulse',
        extendedProps: { ...app, isPreview: true }
      });
    }

    // Add Precise Selection Highlight (Background Event)
    if (moveTargetSlot) {
      base.push({
        id: 'move-target-highlight',
        start: moveTargetSlot,
        display: 'background',
        backgroundColor: 'rgba(16, 185, 129, 0.4)',
        className: 'move-target-bg-highlight'
      });
    }

    // Add Long Press Highlight
    if (longPressedSlot && longPressedSlot.iso) {
      base.push({
        id: 'long-press-highlight',
        start: longPressedSlot.iso,
        display: 'background',
        backgroundColor: 'rgba(16, 185, 129, 0.6)',
        className: 'long-press-bg-highlight pulse-emerald'
      });
    }

    if (isAdding && newApp.date && newApp.time && !confirmAdd) {
      let surrogateP = newApp.time;
      const isF = !surrogateP || surrogateP === 'Journée' || surrogateP === 'Jour' || isUnspecified(surrogateP);

      if (isF) surrogateP = '12:00';

      base.push({
        id: 'is-adding-highlight',
        start: `${newApp.date}T${surrogateP}`,
        display: 'background',
        backgroundColor: 'rgba(16, 185, 129, 0.4)',
        className: 'adding-bg-highlight pulse-emerald'
      });
    }

    return base;
  }, [visibleAppointments, initialPatient, highlightedEventId, movingApp, confirmMove, confirmAdd, lang, moveTargetSlot, longPressedSlot, isAdding, newApp.date, newApp.time, currentView, showWaitlist, startHour, receptionSettings]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if user is typing in an input or textarea
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement).tagName)) return;
      if (isAdding || isSettingsOpen) return;

      const calendarApi = calendarRef.current?.getApi();
      if (!calendarApi) return;

      if (e.key === 'ArrowLeft') {
        calendarApi.prev();
      } else if (e.key === 'ArrowRight') {
        calendarApi.next();
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown' || e.key === 'PageUp' || e.key === 'PageDown') {
        // Scroll the time grid
        const scrollEl = document.querySelector<HTMLElement>(
          '.classic-scheduler .fc-scrollgrid-section-body .fc-scroller, .classic-scheduler .fc-timegrid-body'
        )?.closest<HTMLElement>('.fc-scroller');
        if (scrollEl) {
          const step = (e.key === 'PageUp' || e.key === 'PageDown') ? 300 : 120;
          const amount = (e.key === 'ArrowUp' || e.key === 'PageUp') ? -step : step;
          scrollEl.scrollBy({ top: amount, behavior: 'smooth' });
          e.preventDefault(); // Prevent page scroll
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lang, isAdding, isSettingsOpen]);

  const checkExistingAppointment = (date: string) => {
    if (!initialPatient?.id) return true;
    
    const existing = appointments.filter(app => 
      app.patientId === initialPatient.id && 
      app.date === date && 
      app.status !== 'cancelled'
    );
    
    if (existing.length > 0) {
      const title = t.existingAppWarning;
      const message = t.patientAlreadyHasApp.replace('{name}', initialPatient.name).replace('{time}', existing[0].time || '');
      
      showConfirm(title, message, () => {}, 'warning', true);
      return false;
    }
    return true;
  };

  const handleOpenNewAppointment = () => {
    const now = new Date();
    const localDate = now.getFullYear() + '-' + 
                      String(now.getMonth() + 1).padStart(2, '0') + '-' + 
                      String(now.getDate()).padStart(2, '0');
    
    const targetDate = selectedSlot ? (selectedSlot.includes('T') ? selectedSlot.split('T')[0] : selectedSlot) : localDate;
    
    if (!checkExistingAppointment(targetDate)) return;

    const localTime = String(now.getHours()).padStart(2, '0') + ':' + 
                      String(now.getMinutes()).padStart(2, '0');

    if (selectedSlot) {
      const [datePart, timePart] = selectedSlot.includes('T') 
        ? selectedSlot.split('T') 
        : [selectedSlot, localTime];
        
      setNewApp({
        date: datePart,
        time: timePart.substring(0, 5),
        reason: initialReason || '',
        duration: slotDurationMinutes >= 30 ? slotDurationMinutes : 30,
        doctor: getDefaultDoctorForModal(initialPatient?.id),
        patientId: initialPatient?.id,
        patientName: initialPatient?.name,
        status: 'scheduled',
        diseases: ''
      });
    } else {
      setNewApp({
        date: localDate,
        time: localTime,
        reason: initialReason || '',
        duration: slotDurationMinutes >= 30 ? slotDurationMinutes : 30,
        doctor: getDefaultDoctorForModal(initialPatient?.id),
        patientId: initialPatient?.id,
        patientName: initialPatient?.name,
        status: 'scheduled',
        diseases: ''
      });
    }
    setIsAdding(true);
    setShowMotifChoices(false);
    setShowDurationChoices(false);
    setShowDoctorChoices(false);
  };

  const handleViewChange = (view: string, date?: Date) => {
    const targetDate = date || selectedDate;
    if (view === currentView && (!date || toLocalISO(date) === toLocalISO(selectedDate))) {
      return;
    }

    if (datesSetTimerRef.current) {
      clearTimeout(datesSetTimerRef.current);
      datesSetTimerRef.current = null;
    }
    if (updateSizeTimerRef.current) {
      clearTimeout(updateSizeTimerRef.current);
      updateSizeTimerRef.current = null;
    }
    expectedViewRef.current = view;

    if (date) {
      setSelectedDate(prev => (toLocalISO(prev) !== toLocalISO(date) ? date : prev));
    }
    if (view === 'timeGridWeek') {
      const nextWeek = buildWeekDaysForDate(targetDate, firstDayOfWeek);
      setWeekDays(prev => (areCalendarDaysEqual(prev, nextWeek) ? prev : nextWeek));
    }
    if (view !== 'timeGridDay') {
      setShowWaitlist(false);
    } else {
      setShowWaitlist(modeScindeEnabled);
    }
    setCurrentView(view);

    const api = calendarRef.current?.getApi();
    if (api) {
      api.changeView(view, targetDate);
      const liveTitle = api.view?.title;
      if (liveTitle) {
        setCalendarTitle(prev => (prev !== liveTitle ? liveTitle : prev));
      }
      if (!isScindeOverlayView(view, modeScindeEnabled)) {
        updateSizeTimerRef.current = setTimeout(() => {
          updateSizeTimerRef.current = null;
          calendarRef.current?.getApi().updateSize();
        }, 0);
      }
    }
  };

  const handleQuickBook = (date: string, timeLabel: string) => {
    if (!checkExistingAppointment(date)) return;

    const unspec = isUnspecified(timeLabel);
    setNewApp({
      date,
      time: unspec ? timeLabel : timeLabel,
      reason: initialReason || '',
      duration: unspec ? undefined : (slotDurationMinutes >= 30 ? slotDurationMinutes : 30),
      doctor: getDefaultDoctorForModal(initialPatient?.id),
      patientId: initialPatient?.id,
      patientName: initialPatient?.name,
      status: 'scheduled',
      diseases: ''
    });
    setPreSelectedPeriod(unspec ? timeLabel : null);
    setLastManualTime(unspec ? '' : timeLabel);
    setWasTimePreSelected(true);
    setIsAdding(true);
    setShowMotifChoices(false);
    setShowDurationChoices(false);
    setShowDoctorChoices(false);
    setShowUnspecifiedChoices(unspec);
  };

  const handleMonthCellClick = (dateInput: Date | string) => {
    const targetDate = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
    if (isNaN(targetDate.getTime())) return;
    const dateStr = toLocalISO(targetDate);
    const now = Date.now();

    const clickedDate = new Date(targetDate);
    clickedDate.setHours(12, 0, 0, 0);
    setSelectedDate(clickedDate);

    const last = monthLastClickRef.current;
    // Require two consecutive clicks on the same day within 50ms to 500ms
    const isDoubleClick = last && 
      last.dateStr === dateStr && 
      (now - last.timestamp) >= 50 && 
      (now - last.timestamp) <= 500;

    if (isDoubleClick) {
      monthLastClickRef.current = null;
      handleViewChange('timeGridDay', clickedDate);
    } else {
      monthLastClickRef.current = { dateStr, timestamp: now };
    }
  };

  const openAddModalForSlot = useCallback((datePart: string, timeFull: string) => {
    const timePart = timeFull ? timeFull.substring(0, 5) : '09:00';
    setHoveredSlot(null);
    if (!checkExistingAppointment(datePart)) return;

    setNewApp({
      date: datePart,
      time: timePart,
      reason: initialReason || '',
      duration: slotDurationMinutes >= 30 ? slotDurationMinutes : 30,
      doctor: getDefaultDoctorForModal(initialPatient?.id),
      patientId: initialPatient?.id,
      patientName: initialPatient?.name,
      status: 'scheduled',
      diseases: ''
    });

    setPreSelectedPeriod(null);
    setLastManualTime(timePart);
    setWasTimePreSelected(true);
    setIsAdding(true);
  }, [slotDurationMinutes, initialPatient, appointments, getDefaultDoctorForModal, initialReason]);

  const handleDateClick = (arg: any) => {
    const clickDate = arg.dateStr;
    const viewType = arg.view?.type || currentView;

    // Vue Mois : Le double-clic ouvre le jour en vue journalière, un clic simple sélectionne
    if (viewType === 'dayGridMonth' || viewType.includes('dayGridMonth')) {
      handleMonthCellClick(arg.date);
      return;
    }

    const d = arg.date;
    const datePart = (d && !isNaN(d.getTime()))
      ? toLocalISO(d)
      : (clickDate.includes('T') ? clickDate.split('T')[0] : clickDate);
    const timePart = (d && !isNaN(d.getTime()))
      ? `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
      : (clickDate.includes('T') ? clickDate.split('T')[1].substring(0, 5) : '09:00');
    const normalizedSlot = `${datePart}T${timePart}:00`;

    setSelectedSlot(normalizedSlot);
    if (d && !isNaN(d.getTime())) {
      const clickedDay = new Date(d);
      clickedDay.setHours(12, 0, 0, 0);
      setSelectedDate(clickedDay);
    }

    // If moving an appointment, prioritize the move action
    if (movingApp) {
      setMoveTargetSlot(arg.dateStr);

      setConfirmMove({
        app: movingApp,
        date: datePart,
        time: timePart
      });
      return;
    }

    // Single click opens the appointment booking modal directly
    openAddModalForSlot(datePart, timePart);
  };

  const isScindeWeekView = modeScindeEnabled && currentView === 'timeGridWeek';
  const isScindeDayView = modeScindeEnabled && currentView === 'timeGridDay';

  const handleCalendarMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (isScindeWeekView || isScindeDayView || (currentView !== 'timeGridWeek' && currentView !== 'timeGridDay')) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }
    if (isAdding || isSettingsOpen || contextMenu || slotContextMenu) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }

    const target = e.target as HTMLElement | null;
    if (!target) return;

    if (target.closest('.fc-event, .fc-timegrid-event, .no-print, button')) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }

    const container = calendarContainerRef.current;
    if (!container) return;
    const bodyEl = container.querySelector<HTMLElement>('.fc-timegrid-body');
    if (!bodyEl) return;

    const cols = bodyEl.querySelectorAll<HTMLElement>('td.fc-timegrid-col[data-date]');
    let matchedCol: HTMLElement | null = null;
    for (let i = 0; i < cols.length; i++) {
      const r = cols[i].getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right) {
        matchedCol = cols[i];
        break;
      }
    }
    if (!matchedCol) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }

    const slots = bodyEl.querySelectorAll<HTMLElement>('td.fc-timegrid-slot-lane[data-time]');
    let matchedSlot: HTMLElement | null = null;
    for (let i = 0; i < slots.length; i++) {
      const r = slots[i].getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) {
        matchedSlot = slots[i];
        break;
      }
    }
    if (!matchedSlot) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }

    const date = matchedCol.getAttribute('data-date');
    const time = matchedSlot.getAttribute('data-time');
    if (!date || !time) {
      if (hoveredSlot) setHoveredSlot(null);
      return;
    }

    if (!hoveredSlot || hoveredSlot.date !== date || hoveredSlot.time !== time) {
      setHoveredSlot({ date, time });
    }
  }, [currentView, isAdding, isSettingsOpen, contextMenu, slotContextMenu, hoveredSlot]);

  const handleCalendarMouseLeave = useCallback(() => {
    setHoveredSlot(null);
  }, []);

  useEffect(() => {
    const container = calendarContainerRef.current;
    if (!container) return;

    if (isScindeWeekView || isScindeDayView || (currentView !== 'timeGridWeek' && currentView !== 'timeGridDay')) {
      const existing = container.querySelector('[data-slot-overlay-layer="true"]');
      if (existing) existing.remove();
      return;
    }

    const bodyEl = container.querySelector<HTMLElement>('.fc-timegrid-body');
    if (!bodyEl) return;

    let layer = bodyEl.querySelector<HTMLElement>('[data-slot-overlay-layer="true"]');
    if (!layer) {
      layer = document.createElement('div');
      layer.setAttribute('data-slot-overlay-layer', 'true');
      layer.style.position = 'absolute';
      layer.style.inset = '0';
      layer.style.pointerEvents = 'none';
      layer.style.zIndex = '3';
      bodyEl.appendChild(layer);
    }

    layer.innerHTML = '';

    const bodyRect = bodyEl.getBoundingClientRect();
    if (bodyRect.width === 0 || bodyRect.height === 0) return;

    if (!hoveredSlot || isAdding) return;

    const colEl = bodyEl.querySelector<HTMLElement>(`td.fc-timegrid-col[data-date="${hoveredSlot.date}"]`);
    const normalizedTime = hoveredSlot.time.length === 5 ? `${hoveredSlot.time}:00` : hoveredSlot.time;
    const slotEl = bodyEl.querySelector<HTMLElement>(`td.fc-timegrid-slot-lane[data-time="${normalizedTime}"]`);
    if (!colEl || !slotEl) return;

    const colRect = colEl.getBoundingClientRect();
    const slotRect = slotEl.getBoundingClientRect();
    const rect = {
      left: colRect.left - bodyRect.left,
      top: slotRect.top - bodyRect.top,
      width: colRect.width,
      height: slotRect.height
    };

    const hoverBox = document.createElement('div');
    hoverBox.style.position = 'absolute';
    hoverBox.style.left = `${rect.left + 1}px`;
    hoverBox.style.top = `${rect.top + 1}px`;
    hoverBox.style.width = `${Math.max(0, rect.width - 2)}px`;
    hoverBox.style.height = `${Math.max(0, rect.height - 2)}px`;
    hoverBox.style.borderRadius = '5px';
    const isMoveMode = Boolean(movingApp);
    hoverBox.style.border = isMoveMode ? '1.5px dashed #10b981' : '1px solid rgba(26, 115, 232, 0.35)';
    hoverBox.style.backgroundColor = isMoveMode ? 'rgba(16, 185, 129, 0.10)' : 'rgba(26, 115, 232, 0.06)';
    hoverBox.style.display = 'flex';
    hoverBox.style.alignItems = 'center';
    hoverBox.style.justifyContent = 'center';
    hoverBox.style.pointerEvents = 'none';
    hoverBox.style.boxSizing = 'border-box';

    const badgeSize = rect.height >= 40 ? 24 : 20;
    const plusBadge = document.createElement('span');
    plusBadge.style.width = `${badgeSize}px`;
    plusBadge.style.height = `${badgeSize}px`;
    plusBadge.style.borderRadius = '9999px';
    plusBadge.style.backgroundColor = isMoveMode ? 'rgba(236, 253, 245, 0.95)' : 'rgba(255, 255, 255, 0.95)';
    plusBadge.style.border = isMoveMode ? '1.5px solid #10b981' : '1.5px solid rgba(26, 115, 232, 0.45)';
    plusBadge.style.color = isMoveMode ? '#059669' : '#1a73e8';
    plusBadge.style.display = 'flex';
    plusBadge.style.alignItems = 'center';
    plusBadge.style.justifyContent = 'center';
    plusBadge.style.boxShadow = '0 1px 3px rgba(0, 0, 0, 0.08)';
    plusBadge.innerHTML = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="M12 5v14"/></svg>`;

    hoverBox.appendChild(plusBadge);
    layer.appendChild(hoverBox);
  }, [hoveredSlot, isAdding, isScindeWeekView, isScindeDayView, currentView, slotDuration, movingApp, appointments, calendarTitle, showWaitlist, gridLayoutTick]);

  const renderSlotLabelContent = (arg: any) => {
    const hours = String(arg.date.getHours()).padStart(2, '0');
    const minutes = String(arg.date.getMinutes()).padStart(2, '0');
    const formattedTime = `${hours}:${minutes}`;
    const isHour = minutes === '00';

    return (
      <div 
        role="button"
        tabIndex={0}
        title={`Réserver à ${formattedTime}`}
        className="cursor-pointer select-none px-2 py-0.5 text-right w-[58px] transition-colors hover:bg-blue-50/70 block"
        onClick={() => {
          const dateStr = toLocalISO(selectedDate);
          handleQuickBook(dateStr, formattedTime);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            const dateStr = toLocalISO(selectedDate);
            handleQuickBook(dateStr, formattedTime);
          }
        }}
      >
        <span 
          style={isHour ? { color: '#010911', fontWeight: 'bold' } : undefined}
          className={`inline-block whitespace-nowrap leading-none tracking-tight transition-transform group-hover:scale-105 ${
            isHour 
              ? 'font-bold text-[#010911] text-[11px]' 
              : 'font-normal text-[#9aa0a6] text-[10px]'
          }`}
        >
          {formattedTime}
        </span>
      </div>
    );
  };

  const renderDayHeaderContent = (arg: any) => {
    const temporalState = getAgendaDayTemporalState(arg.date);
    const isToday = temporalState === 'today';
    const isPast = temporalState === 'past';
    
    if (arg.view.type === 'dayGridMonth' || arg.view.type.includes('dayGridMonth')) {
      const rawLong = arg.date.toLocaleDateString(dateLocale, { weekday: 'long' });
      const fullDay = rawLong.charAt(0).toUpperCase() + rawLong.slice(1);
      return (
        <div className="py-2.5 px-1 flex items-center justify-center">
          <span className={`text-[12px] sm:text-[13px] font-bold tracking-normal ${
            isToday ? 'text-[#1a73e8]' : 'text-slate-700'
          }`}>
            {fullDay}
          </span>
        </div>
      );
    }

    if (arg.view.type === 'timeGridDay') {
      return null;
    }

    const rawShort = arg.date.toLocaleDateString(dateLocale, { weekday: 'short' });
    const weekdayShort = lang === 'ar' ? rawShort : (rawShort.toUpperCase().endsWith('.') ? rawShort.toUpperCase() : rawShort.toUpperCase() + '.');
    const dayNumber = arg.date.getDate();
    return (
      <div
        dir="ltr"
        className={`relative flex flex-row items-center justify-center gap-1.5 sm:gap-2 py-2 sm:py-2.5 px-1 select-none min-h-[48px] sm:min-h-[52px] w-full cursor-default pointer-events-none ${
          isPast ? 'bg-slate-200/80' : isToday ? 'bg-blue-50/80 border-b-2 border-b-[#1a73e8]' : ''
        }`}
      >
        <span className={`text-[11px] sm:text-[12px] font-medium tracking-normal leading-none whitespace-nowrap transition-colors cursor-default select-none pointer-events-none ${
          isToday ? 'text-[#1a73e8] font-semibold' : isPast ? 'text-slate-400' : 'text-[#70757a]'
        }`}>
          {weekdayShort}
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleViewChange('timeGridDay', arg.date);
          }}
          className={`pointer-events-auto shrink-0 flex items-center justify-center rounded-full text-[15px] sm:text-[18px] transition-colors duration-150 leading-none cursor-pointer focus:outline-none ${
            isToday 
              ? 'bg-[#1a73e8] text-white hover:bg-[#1557b0] w-8 h-8 sm:w-9 sm:h-9 font-medium shadow-sm' 
              : isPast
              ? 'text-slate-400 line-through decoration-slate-400/90 decoration-[1.5px] hover:bg-slate-300/60 w-8 h-8 sm:w-9 sm:h-9 font-normal'
              : 'text-[#3c4043] hover:bg-[#f1f3f4] active:bg-[#e8eaed] w-8 h-8 sm:w-9 sm:h-9 font-normal'
          }`}
          title={lang === 'ar' ? `عرض ${weekdayShort} ${dayNumber}` : (lang === 'en' ? `Show ${weekdayShort} ${dayNumber}` : `Afficher le ${weekdayShort} ${dayNumber}`)}
        >
          {dayNumber}
        </button>
        {isPast && (
          <span className="absolute bottom-0.5 inset-x-0 text-center text-[9px] font-bold uppercase tracking-wider text-slate-500/80 leading-none pointer-events-none">
            Passé
          </span>
        )}
      </div>
    );
  };

  const renderDayCellContent = (arg: any) => {
    if (arg.view.type.includes('dayGridMonth')) {
      const dateStr = (arg.date && !isNaN(arg.date.getTime())) ? toLocalISO(arg.date) : '';
      const temporalState = getAgendaDayTemporalState(arg.date);
      const isPast = temporalState === 'past';
      const dayApps = visibleAppointments.filter(app => app.date === dateStr && app.status !== 'cancelled');
      const count = dayApps.length;
      const isToday = arg.isToday || temporalState === 'today';
      const isOther = arg.isOther;
      const isSelected = selectedDate && dateStr === toLocalISO(selectedDate);
      const rawText = arg.dayNumberText || '';
      const dayNumber = rawText.replace(/[^0-9]/g, '');

      return (
        <div
          dir="ltr"
          data-temporal={temporalState}
          className={`w-full flex flex-col items-stretch justify-start select-none pointer-events-none pt-0 pb-1 px-0.5 relative ${
            isOther ? (isPast ? 'opacity-75' : 'opacity-40') : ''
          }`}
          title={
            isPast
              ? `Jour passé — Double-clic pour ouvrir le ${dayNumber}`
              : `Double-clic pour ouvrir le ${dayNumber}`
          }
        >
          {/* Signe + au survol ou bouton + quand le jour est sélectionné */}
          {isSelected ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleQuickBook(dateStr, 'Journée');
              }}
              className={`pointer-events-auto absolute top-0.5 right-0.5 w-6 h-6 rounded-full text-white flex items-center justify-center shadow-sm hover:scale-110 transition-all cursor-pointer ${
                isPast
                  ? 'bg-slate-500 hover:bg-slate-600'
                  : 'bg-[#1a73e8] hover:bg-[#1557b0]'
              }`}
              title={
                isPast
                  ? 'Ajouter un RDV (jour passé)'
                  : lang === 'ar'
                  ? 'إضافة موعد'
                  : lang === 'en'
                  ? 'Add appointment'
                  : 'Ajouter un RDV'
              }
            >
              <Plus size={13} strokeWidth={3} />
            </button>
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleQuickBook(dateStr, 'Journée');
              }}
              className={`month-day-hover-plus pointer-events-auto absolute top-0.5 right-0.5 w-6 h-6 rounded-full border flex items-center justify-center shadow-2xs opacity-0 transition-all duration-150 cursor-pointer ${
                isPast
                  ? 'bg-white/90 border-slate-300 text-slate-500 hover:bg-slate-600 hover:text-white hover:border-slate-600'
                  : 'bg-white/95 border-blue-300 text-[#1a73e8] hover:bg-[#1a73e8] hover:text-white hover:border-[#1a73e8]'
              }`}
              title={
                isPast
                  ? 'Ajouter un RDV (jour passé)'
                  : lang === 'ar'
                  ? 'إضافة موعد'
                  : lang === 'en'
                  ? 'Add appointment'
                  : 'Ajouter un RDV'
              }
            >
              <Plus size={12} strokeWidth={3} />
            </button>
          )}

          {/* Numéro du jour en haut à gauche dans la boîte */}
          <div className="flex items-center justify-start gap-1.5 w-full pr-7">
            <span className={`inline-flex items-center justify-center text-[13px] sm:text-[14px] rounded-full transition-all duration-150 ${
              isToday 
                ? 'w-7 h-7 sm:w-8 sm:h-8 bg-[#1a73e8] text-white font-bold shadow-md' 
                : isSelected
                ? isPast
                  ? 'w-7 h-7 sm:w-8 sm:h-8 bg-slate-200 text-slate-600 font-bold border border-slate-400 line-through decoration-slate-500/80'
                  : 'w-7 h-7 sm:w-8 sm:h-8 bg-blue-100 text-[#1a73e8] font-bold border border-blue-300'
                : isPast
                ? 'min-w-[22px] h-6 sm:h-7 px-1 text-slate-500/85 font-medium line-through decoration-slate-400 decoration-[1.5px]'
                : 'min-w-[22px] h-6 sm:h-7 px-1 text-slate-700 font-semibold'
            }`}>
              {dayNumber}
            </span>
            {isPast && (
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-500/80 leading-none">
                Passé
              </span>
            )}
          </div>

          {/* Nombre de rendez-vous */}
          {count > 0 && (
            <div className="mt-1.5 w-full flex items-center justify-center px-1">
              <span
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] sm:text-[12px] font-bold tracking-tight shadow-2xs ${
                  isPast
                    ? 'bg-slate-200/85 text-slate-600 border-slate-300/90'
                    : 'bg-blue-50 text-[#1a73e8] border-blue-200'
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                    isPast ? 'bg-slate-400' : 'bg-[#1a73e8]'
                  }`}
                />
                <span className="truncate">{count} {count > 1 ? 'rendez-vous' : 'rendez-vous'}</span>
              </span>
            </div>
          )}
        </div>
      );
    }
    return arg.dayNumberText;
  };

  const handleEventDrop = (info: any) => {
    const { event } = info;
    const app = event.extendedProps as Appointment;
    
    // Safety check: if we have a synthetic ID, look at the event object's ID or skip
    const appUpdateId = app.id || event.id;
    if (!appUpdateId || String(appUpdateId).startsWith('appointment-')) {
      console.warn("Attempted to drop event with no real database ID:", appUpdateId);
      info.revert();
      return;
    }

    let datePart = '';
    let timePart = '';
    if (event.start) {
      const d = event.start;
      datePart = toLocalISO(d);
      timePart = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
    } else if (event.startStr) {
      const [dp, tp] = event.startStr.includes('T') ? event.startStr.split('T') : [event.startStr, ''];
      datePart = dp;
      timePart = tp ? tp.substring(0, 5) : '';
    }

    // Préserver l'heure si déplacé dans la vue mois (qui n'a pas d'heure précise)
    if (info.view?.type?.includes('dayGrid') && (timePart === '00:00' || !timePart)) {
      if (app.time && app.time !== 'Journée' && !isUnspecified(app.time)) {
        timePart = app.time;
      }
    }

    const finalTime = (timePart || app.time || getCurrentLocalTime()).substring(0, 5);

    // Check for duplicate on target day
    const isDuplicateOnDay = appointments.some(a => 
      String(a.id) !== String(appUpdateId) &&
      String(a.patientId) === String(app.patientId) &&
      a.date === datePart &&
      a.status !== 'cancelled'
    );
    if (isDuplicateOnDay) {
      showConfirm('Rendez-vous existant', 'Le patient a déjà un rendez-vous ce jour-là.', () => {}, 'warning', true);
      info.revert();
      return;
    }

    const updatedAppointment: Appointment = {
      ...app,
      id: appUpdateId,
      date: datePart,
      time: finalTime
    };

    // Mise à jour immédiate du calendrier local pour que le rendez-vous reste fixé à sa nouvelle place sans sursaut ni retour en arrière
    setAppointments(prev => prev.map(a => String(a.id) === String(appUpdateId) ? updatedAppointment : a));

    // Propagation au parent
    onUpdateAppointment(updatedAppointment);
  };

  const handleEventResize = (info: any) => {
    const { event } = info;
    const app = event.extendedProps as Appointment;
    const appUpdateId = app.id || event.id;
    if (!appUpdateId || String(appUpdateId).startsWith('appointment-')) {
      info.revert();
      return;
    }
    
    const start = event.start;
    const end = event.end;
    
    if (start && end) {
      const durationMin = Math.round((end.getTime() - start.getTime()) / 60000);
      const updatedAppointment: Appointment = {
        ...app,
        id: appUpdateId,
        duration: durationMin
      };

      setAppointments(prev => prev.map(a => String(a.id) === String(appUpdateId) ? updatedAppointment : a));
      onUpdateAppointment(updatedAppointment);
    }
  };

  const _handleMiniDateClick = (arg: any) => {
    const now = Date.now();
    const clickDate = arg.dateStr;
    
    // Clear any pending single-click timeout
    if (miniCalendarTimeoutRef.current) {
      clearTimeout(miniCalendarTimeoutRef.current);
      miniCalendarTimeoutRef.current = null;
    }

    const isDoubleClick = lastClickRef.current && 
                          lastClickRef.current.date === clickDate && 
                          (now - lastClickRef.current.time) < 300;

    if (isDoubleClick) {
      lastClickRef.current = null;
      // Do nothing on double click
      return;
    }

    // Update last click info immediately
    lastClickRef.current = { date: clickDate, time: now };

    miniCalendarTimeoutRef.current = setTimeout(() => {
      // Create a clean date set to noon to avoid midnight/timezone shifts
      const cleanDate = new Date(arg.date);
      if (isNaN(cleanDate.getTime())) return;
      cleanDate.setHours(12, 0, 0, 0);
      
      if (datesSetTimerRef.current) {
        clearTimeout(datesSetTimerRef.current);
        datesSetTimerRef.current = null;
      }
      expectedViewRef.current = 'timeGridDay';
      setSelectedDate(cleanDate);
      setCurrentView('timeGridDay');

      const api = calendarRef.current?.getApi();
      if (api) {
        api.changeView('timeGridDay', cleanDate);
        const liveTitle = api.view?.title;
        if (liveTitle) {
          setCalendarTitle(prev => (prev !== liveTitle ? liveTitle : prev));
        }
      }
      
      if (window.innerWidth < 768) {
        setMobileView('day');
      }

      setMoveTargetSlot(null);
      setContextMenu(null);
      setSlotContextMenu(null);

      miniCalendarTimeoutRef.current = null;
    }, 250);
  };

  const syncFromCalendarApi = (api: ReturnType<FullCalendar['getApi']> | undefined) => {
    if (!api) return;
    const liveTitle = api.view?.title;
    if (liveTitle) {
      setCalendarTitle(prev => (prev !== liveTitle ? liveTitle : prev));
    }
    if (api.view?.type === 'timeGridWeek' && api.view.activeStart) {
      const nextWeek = buildWeekDaysFromStart(new Date(api.view.activeStart));
      setWeekDays(prev => (areCalendarDaysEqual(prev, nextWeek) ? prev : nextWeek));
    } else if (api.view?.type === 'timeGridDay' && api.view.activeStart) {
      const nextDate = new Date(api.view.activeStart);
      setSelectedDate(prev => (toLocalISO(prev) !== toLocalISO(nextDate) ? nextDate : prev));
    }
  };

  const goToToday = () => {
    if (datesSetTimerRef.current) {
      clearTimeout(datesSetTimerRef.current);
      datesSetTimerRef.current = null;
    }
    const today = new Date();
    setSelectedDate(today);
    if (currentView === 'timeGridWeek') {
      const nextWeek = buildWeekDaysForDate(today, firstDayOfWeek);
      setWeekDays(prev => (areCalendarDaysEqual(prev, nextWeek) ? prev : nextWeek));
    }
    const api = calendarRef.current?.getApi();
    if (api) {
      api.today();
      syncFromCalendarApi(api);
    }
  };

  const handlePrev = () => {
    if (datesSetTimerRef.current) {
      clearTimeout(datesSetTimerRef.current);
      datesSetTimerRef.current = null;
    }
    const api = calendarRef.current?.getApi();
    if (api) {
      api.prev();
      syncFromCalendarApi(api);
    }
  };

  const handleNext = () => {
    if (datesSetTimerRef.current) {
      clearTimeout(datesSetTimerRef.current);
      datesSetTimerRef.current = null;
    }
    const api = calendarRef.current?.getApi();
    if (api) {
      api.next();
      syncFromCalendarApi(api);
    }
  };

  const handleDatesSet = useCallback((arg: any) => {
    const eventViewType: string = arg.view?.type || '';
    const eventStart = new Date(arg.start);
    const eventEnd = new Date(arg.end);
    const eventCurrentStart = arg.view?.currentStart ? new Date(arg.view.currentStart) : new Date(arg.start);
    const triggerApi = calendarRef.current?.getApi();

    if (!shouldApplyDatesSet({
      eventViewType,
      expectedView: expectedViewRef.current,
      liveViewType: triggerApi?.view?.type ?? null,
    })) {
      return;
    }

    if (datesSetTimerRef.current) {
      clearTimeout(datesSetTimerRef.current);
    }

    datesSetTimerRef.current = setTimeout(() => {
      datesSetTimerRef.current = null;
      const liveApi = calendarRef.current?.getApi();
      if (!shouldApplyDatesSet({
        eventViewType,
        expectedView: expectedViewRef.current,
        liveViewType: liveApi?.view?.type ?? null,
      })) {
        return;
      }
      expectedViewRef.current = null;

      const nextTitle = liveApi?.view?.title ?? arg.view?.title ?? '';
      if (nextTitle) {
        setCalendarTitle(prev => (prev !== nextTitle ? nextTitle : prev));
      }
      setCurrentView(prev => (prev !== eventViewType ? eventViewType : prev));
      if (eventViewType === 'timeGridDay') {
        setSelectedDate(prev => (toLocalISO(prev) !== toLocalISO(eventStart) ? eventStart : prev));
      } else if (eventViewType === 'timeGridWeek') {
        const days = buildWeekDaysFromStart(eventStart);
        setWeekDays(prev => (areCalendarDaysEqual(prev, days) ? prev : days));
        setSelectedDate(prev => (prev < eventStart || prev >= eventEnd ? eventStart : prev));
      } else if (eventViewType === 'dayGridMonth') {
        setSelectedDate(prev => {
          if (prev.getFullYear() !== eventCurrentStart.getFullYear() || prev.getMonth() !== eventCurrentStart.getMonth()) {
            return new Date(eventCurrentStart);
          }
          return prev;
        });
      }
      updateAxisHeader();
    }, 0);
  }, [updateAxisHeader]);

  const filteredCalendarEvents = useMemo(() => {
    const query = searchQuery.toLowerCase();
    return (events as any)
      .filter((e: any) => (e.title || '').toLowerCase().includes(query))
      .map((event: any) => ({
        ...event,
        classNames: [...(event.classNames || []), 'event-classic'],
      }));
  }, [events, searchQuery]);

  const handleDayHeaderDidMount = useCallback(() => {
    updateAxisHeader();
  }, [updateAxisHeader]);

  const handleFullCalendarEventClick = useCallback((info: any) => {
    info.jsEvent?.preventDefault?.();
    info.jsEvent?.stopPropagation?.();
    if (movingAppRef.current) return;
    const app = info.event.extendedProps as Appointment;
    const rect = info.el?.getBoundingClientRect?.();
    const x = info.jsEvent?.clientX ?? rect?.left ?? 0;
    const y = info.jsEvent?.clientY ?? rect?.bottom ?? 0;
    setTimeout(() => {
      setContextMenu({
        x,
        y,
        app: { ...app, id: app.id || info.event.id }
      });
    }, 0);
  }, []);

  useEffect(() => {
    if (selectedDate && !isNaN(selectedDate.getTime())) {
      initialDateRef.current = toLocalISO(selectedDate);
    }
  }, [selectedDate]);

  const scindeWeekDays = useMemo(() => {
    if (weekDays.length === 7) return weekDays;
    return buildWeekDaysForDate(selectedDate || new Date(), firstDayOfWeek);
  }, [weekDays, selectedDate, firstDayOfWeek]);

  const getScindeDayAppointments = useCallback((dateStr: string) => {
    const query = searchQuery.trim().toLowerCase();
    const parseTimedMinutes = (timeStr?: string): number | null => {
      if (!timeStr) return null;
      const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
      if (!match) return null;
      return Number(match[1]) * 60 + Number(match[2]);
    };
    const getFlexRank = (timeStr?: string): number => {
      if (!timeStr) return 3;
      const lower = timeStr.trim().toLowerCase();
      if (lower === 'matin' || lower === 'morning' || lower === 'صباحا') return 0;
      if (lower === 'soir' || lower === 'evening' || lower === 'مساءا') return 1;
      return 2;
    };

    return visibleAppointments
      .map((app, index) => ({ app, index }))
      .filter(({ app }) => {
        if (app.date !== dateStr) return false;
        if (!query) return true;
        return (app.patientName || '').toLowerCase().includes(query);
      })
      .sort((a, b) => {
        const tA = parseTimedMinutes(a.app.time);
        const tB = parseTimedMinutes(b.app.time);
        if (tA !== null && tB !== null) {
          return tA !== tB ? tA - tB : a.index - b.index;
        }
        if (tA !== null && tB === null) return -1;
        if (tA === null && tB !== null) return 1;
        const rA = getFlexRank(a.app.time);
        const rB = getFlexRank(b.app.time);
        return rA !== rB ? rA - rB : a.index - b.index;
      })
      .map(({ app }) => app);
  }, [visibleAppointments, searchQuery]);

  const scindeDayGroups = useMemo(() => {
    const dateStr = toLocalISO(selectedDate);
    const query = searchQuery.trim().toLowerCase();
    const parseTimedMinutes = (timeStr?: string): number | null => {
      if (!timeStr) return null;
      const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
      if (!match) return null;
      return Number(match[1]) * 60 + Number(match[2]);
    };

    const morning: { app: Appointment; index: number; mins: number | null }[] = [];
    const evening: { app: Appointment; index: number; mins: number | null }[] = [];
    const fullDay: { app: Appointment; index: number; mins: number | null }[] = [];

    visibleAppointments.forEach((app, index) => {
      if (app.date !== dateStr) return;
      if (query && !(app.patientName || '').toLowerCase().includes(query)) return;

      const rawTime = (app.time || '').trim();
      const lower = rawTime.toLowerCase();
      const mins = parseTimedMinutes(rawTime);

      if (lower === 'matin' || lower === 'morning' || lower === 'صباحا' || (mins !== null && mins < 12 * 60)) {
        morning.push({ app, index, mins });
      } else if (lower === 'soir' || lower === 'evening' || lower === 'مساءا' || (mins !== null && mins >= 12 * 60)) {
        evening.push({ app, index, mins });
      } else {
        fullDay.push({ app, index, mins });
      }
    });

    const sortBucket = (items: { app: Appointment; index: number; mins: number | null }[]) =>
      items
        .sort((a, b) => {
          if (a.mins !== null && b.mins !== null) {
            return a.mins !== b.mins ? a.mins - b.mins : a.index - b.index;
          }
          if (a.mins !== null && b.mins === null) return -1;
          if (a.mins === null && b.mins !== null) return 1;
          return a.index - b.index;
        })
        .map(({ app }) => app);

    return {
      dateStr,
      morning: sortBucket(morning),
      evening: sortBucket(evening),
      fullDay: sortBucket(fullDay),
    };
  }, [visibleAppointments, selectedDate, searchQuery]);

  return (
    <div className={`w-full h-full ${themePalette.pageBgClass} overflow-hidden flex flex-col font-sans`} style={{ backgroundColor: themePalette.pageBgHex }}>
      {/* GOOGLE STYLE HEADER */}
      <header className="h-14 sm:h-16 bg-[#d6c7c7] border-b border-[#dadce0] flex items-center justify-between px-3 sm:px-4 shrink-0 z-[50] select-none">
        {/* Left Section: Retour + Aujourd'hui + View switcher (Jour / Semaine / Mois) */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          {/* Bouton Retour (placé à gauche de Aujourd'hui) */}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 flex items-center justify-center rounded-lg border border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f8f9fa] active:bg-[#e8eaed] transition-colors cursor-pointer shadow-xs shrink-0"
            title="Retour"
            aria-label="Retour"
          >
            <ArrowLeft size={18} />
          </button>

          {/* Bouton Aujourd'hui (placé à gauche) */}
          <button
            type="button"
            onClick={goToToday}
            className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg border border-[#dadce0] bg-white text-[#3c4043] hover:bg-[#f8f9fa] active:bg-[#e8eaed] text-[12px] sm:text-[13px] font-medium transition-colors cursor-pointer shadow-xs shrink-0"
            title={lang === 'ar' ? 'اليوم' : (lang === 'en' ? 'Today' : "Aujourd'hui")}
          >
            {lang === 'ar' ? 'اليوم' : (lang === 'en' ? 'Today' : "Aujourd'hui")}
          </button>

          {/* Ligne verticale séparatrice entre Aujourd'hui et Jour/Semaine/Mois */}
          <div className="h-6 w-px bg-slate-400/40 mx-0.5 sm:mx-1" />

          {/* HORIZONTAL VIEW SELECTOR (Jour / Semaine / Mois) */}
          <div className="flex items-center bg-[#f1f3f4] p-1 rounded-full border border-[#dadce0]">
            {[
              { id: 'timeGridDay', label: t.day || (lang === 'ar' ? 'يوم' : (lang === 'en' ? 'Day' : 'Jour')) },
              { id: 'timeGridWeek', label: t.week || (lang === 'ar' ? 'أسبوع' : (lang === 'en' ? 'Week' : 'Semaine')) },
              { id: 'dayGridMonth', label: t.month || (lang === 'ar' ? 'شهر' : (lang === 'en' ? 'Month' : 'Mois')) }
            ].map((v) => {
              const isActive = currentView === v.id;
              return (
                <button
                  key={v.id}
                  onClick={() => handleViewChange(v.id)}
                  className={`px-3 sm:px-4 py-1 sm:py-1.5 rounded-full text-[13px] sm:text-[14px] font-medium transition-all cursor-pointer whitespace-nowrap select-none ${
                    isActive
                      ? 'bg-white text-[#1a73e8] font-bold shadow-sm'
                      : 'text-[#5f6368] hover:text-[#202124] hover:bg-white/60'
                  }`}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Section: Date Navigation (< Date >) + Settings Button */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex items-center shrink-0">
            {/* Left Arrow (Précédent) */}
            <button 
              type="button"
              onClick={handlePrev}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-[#dadce0] bg-white text-[#5f6368] hover:bg-[#f8f9fa] active:bg-[#f1f3f4] transition-colors cursor-pointer shrink-0 shadow-xs"
              title={lang === 'ar' ? 'السابق' : (lang === 'en' ? 'Previous' : 'Précédent')}
              aria-label={lang === 'ar' ? 'السابق' : (lang === 'en' ? 'Previous' : 'Précédent')}
            >
              {lang === 'ar' ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
            </button>

            {/* Calendar Title (Date range / Month) */}
            <h2 className="w-[180px] sm:w-[230px] md:w-[260px] text-center text-[15px] sm:text-[17px] lg:text-[19px] font-semibold text-[#3c4043] mx-1 sm:mx-2 select-none capitalize truncate shrink-0">
              {calendarTitle}
            </h2>

            {/* Right Arrow (Suivant) */}
            <button 
              type="button"
              onClick={handleNext}
              className="w-8 h-8 flex items-center justify-center rounded-full border border-[#dadce0] bg-white text-[#5f6368] hover:bg-[#f8f9fa] active:bg-[#f1f3f4] transition-colors cursor-pointer shrink-0 shadow-xs"
              title={lang === 'ar' ? 'التالي' : (lang === 'en' ? 'Next' : 'Suivant')}
              aria-label={lang === 'ar' ? 'التالي' : (lang === 'en' ? 'Next' : 'Suivant')}
            >
              {lang === 'ar' ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden min-h-0" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
        {/* MAIN CALENDAR AREA */}
        <main className="flex-1 flex flex-col overflow-hidden relative bg-white min-h-0">

          <AnimatePresence mode="wait">
            {movingApp && (
              <motion.div 
                key="moving-app-banner"
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="px-6 py-3 bg-amber-50 border-b border-amber-100 flex items-center justify-between no-print overflow-hidden shrink-0"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shadow-sm">
                    <ArrowRightLeft size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-amber-800 uppercase tracking-tight leading-none mb-1">
                      {lang === 'ar' ? 'وضع نقل الموعد مفعل' : (lang === 'en' ? 'Move Mode Active' : 'Mode Transfert Actif')}
                    </h4>
                    <p className="text-[10px] font-bold text-amber-600/80 uppercase">
                      {lang === 'ar' ? `اختر موعداً جديداً لـ: ${movingApp.patientName}` : (lang === 'en' ? `Choose a new slot for: ${movingApp.patientName}` : `Choisissez un nouveau créneau pour: ${movingApp.patientName}`)}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setMovingApp(null)}
                  className="px-4 py-2 bg-white text-amber-600 rounded-xl text-[10px] font-black uppercase tracking-widest border border-amber-200 hover:bg-amber-100 transition-all shadow-sm active:scale-95"
                >
                  {lang === 'ar' ? 'إلغاء' : (lang === 'en' ? 'Cancel' : 'Annuler')}
                </button>
              </motion.div>
            )}
          </AnimatePresence>

          <div className={`flex-1 overflow-hidden main-calendar-wrapper classic-scheduler slot-duration-${slotDurationMinutes} flex relative h-full min-h-0`}>
            {/* Main Area Wrapper - Day View (Conditional Split) */}
            <div 
              className={`h-full relative min-w-0 flex-shrink ${
                currentView === 'timeGridDay' && showWaitlist && !isScindeDayView
                  ? 'basis-[65%] 2xl:basis-[70%] transition-all duration-300 ease-in-out' 
                  : 'basis-full flex-grow'
              }`}
            >
              <div
                ref={calendarContainerRef}
                onMouseMove={handleCalendarMouseMove}
                onMouseLeave={handleCalendarMouseLeave}
                className="h-full w-full relative"
              >
                {isScindeWeekView && (
                  <div className="absolute inset-0 z-10 flex flex-col bg-white overflow-hidden select-none">
                    {/* En-têtes des 7 jours */}
                    <div className="grid grid-cols-7 border-b border-[#dadce0] bg-white shrink-0">
                      {scindeWeekDays.map((dayDate, idx) => {
                        const dateStr = toLocalISO(dayDate);
                        const temporalState = getAgendaDayTemporalState(dayDate);
                        const isToday = temporalState === 'today';
                        const isPast = temporalState === 'past';
                        const rawShort = dayDate.toLocaleDateString(dateLocale, { weekday: 'short' });
                        const weekdayShort = lang === 'ar'
                          ? rawShort
                          : (rawShort.toUpperCase().endsWith('.') ? rawShort.toUpperCase() : rawShort.toUpperCase() + '.');
                        const dayNumber = dayDate.getDate();

                        return (
                          <div
                            key={`scinde-hdr-${dateStr}`}
                            data-testid={`scinde-week-hdr-${dateStr}`}
                            data-temporal={temporalState}
                            dir="ltr"
                            className={`relative flex flex-row items-center justify-center gap-1.5 sm:gap-2 pt-2 pb-3 sm:pt-2 sm:pb-3.5 px-7 sm:px-8 border-r border-[#1f51b5] last:border-r-0 group ${getAgendaWeekHeaderBgClass(temporalState)}${idx === 5 ? ' rounded-[1px]' : ''}`}
                          >
                            <span
                              data-testid="scinde-week-hdr-day"
                              className={`text-[11px] sm:text-[12px] font-medium tracking-normal leading-none whitespace-nowrap ${
                                isToday
                                  ? 'text-[#1a73e8] font-semibold'
                                  : isPast
                                  ? 'text-slate-400'
                                  : 'text-[#70757a]'
                              }`}
                            >
                              {weekdayShort}
                            </span>
                            <button
                              type="button"
                              data-testid="scinde-week-hdr-num"
                              onClick={() => handleViewChange('timeGridDay', dayDate)}
                              className={`shrink-0 flex items-center justify-center rounded-full text-[15px] sm:text-[18px] transition-colors duration-150 leading-none cursor-pointer focus:outline-none ${
                                isToday
                                  ? 'bg-[#1a73e8] text-white hover:bg-[#1557b0] w-8 h-8 sm:w-9 sm:h-9 font-medium shadow-sm'
                                  : isPast
                                  ? 'text-slate-400 line-through decoration-slate-400/90 decoration-[1.5px] hover:bg-slate-300/60 w-8 h-8 sm:w-9 sm:h-9 font-normal'
                                  : 'text-[#3c4043] hover:bg-[#f1f3f4] active:bg-[#e8eaed] w-8 h-8 sm:w-9 sm:h-9 font-normal'
                              }`}
                              title={isPast ? `Jour passé — ${weekdayShort} ${dayNumber}` : `Afficher le ${weekdayShort} ${dayNumber}`}
                            >
                              {dayNumber}
                            </button>
                            {isPast && (
                              <span
                                data-testid="scinde-week-hdr-past-label"
                                className="absolute bottom-1 inset-x-0 text-center text-[9px] font-bold uppercase tracking-wider text-slate-500/85 leading-none pointer-events-none"
                              >
                                Passé
                              </span>
                            )}
                            <button
                              type="button"
                              data-testid={`scinde-week-hdr-add-${dateStr}`}
                              aria-label={isPast ? `Ajouter un RDV (jour passé) le ${weekdayShort} ${dayNumber}` : `Ajouter un RDV le ${weekdayShort} ${dayNumber}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                if (movingApp) {
                                  const targetTime = movingApp.time && !isUnspecified(movingApp.time) ? movingApp.time : 'Journée';
                                  setConfirmMove({ app: movingApp, date: dateStr, time: targetTime });
                                } else {
                                  handleQuickBook(dateStr, 'Journée');
                                }
                              }}
                              className={`absolute top-1/2 -translate-y-1/2 right-1.5 sm:right-2 w-6 h-6 rounded-full border flex items-center justify-center transition-all shadow-2xs cursor-pointer ${
                                isPast
                                  ? 'bg-white/90 border-slate-300 text-slate-500 hover:bg-slate-600 hover:text-white hover:border-slate-600'
                                  : 'bg-white border-slate-200 text-[#1a73e8] hover:bg-[#1a73e8] hover:text-white hover:border-[#1a73e8]'
                              }`}
                              title={isPast ? 'Ajouter un RDV (jour passé)' : 'Ajouter un RDV'}
                            >
                              <Plus size={13} strokeWidth={3} />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* 7 colonnes sans lignes horizontales horaires : patients empilés par ordre */}
                    <div className="grid grid-cols-7 flex-1 min-h-0 overflow-hidden">
                      {scindeWeekDays.map((dayDate) => {
                        const dateStr = toLocalISO(dayDate);
                        const temporalState = getAgendaDayTemporalState(dayDate);
                        const isPast = temporalState === 'past';
                        const dayApps = getScindeDayAppointments(dateStr);
                        const dayHoliday = holidays[dayDate.getDay()];

                        return (
                          <div
                            key={`scinde-col-${dateStr}`}
                            data-testid={`scinde-week-col-${dateStr}`}
                            data-temporal={temporalState}
                            onClick={() => {
                              if (movingApp) {
                                const targetTime = movingApp.time && !isUnspecified(movingApp.time) ? movingApp.time : 'Journée';
                                setConfirmMove({ app: movingApp, date: dateStr, time: targetTime });
                              } else {
                                handleQuickBook(dateStr, 'Journée');
                              }
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              setSlotContextMenu({ x: e.clientX, y: e.clientY, date: dateStr });
                            }}
                            className={`h-full min-h-0 border-r border-[#1f51b5] last:border-r-0 overflow-y-auto overflow-x-hidden custom-scrollbar py-1.5 px-0 flex flex-col gap-1.5 transition-colors cursor-pointer group/col ${getAgendaWeekColumnBgClass(
                              temporalState,
                              dayHoliday,
                              Boolean(movingApp)
                            )}`}
                          >
                            {dayApps.map((app, idx) => {
                              const isConfirmed = app.status === 'confirmed';
                              const isCompleted = app.status === 'completed';
                              const isCancelled = app.status === 'cancelled';
                              const motifColor = !isCancelled
                                ? resolveMotifSpecialtyAndColor(app.reason, receptionSettings).color
                                : null;
                              const softMotif = softenAgendaColor(motifColor);
                              const isHighlighted = initialPatient && String(app.patientId) === String(initialPatient.id);
                              const isTargeted = highlightedEventId && String(app.id) === String(highlightedEventId);
                              const isMoving = movingApp && String(app.id) === String(movingApp.id);
                              const periodBadge = getScindeTimeBadge(app.time, 'Journée');
                              const doctorName = canShowDoctorBadge ? (app.doctor || '').trim() : '';

                              return (
                                <div
                                  key={`scinde-app-${app.id || idx}-${idx}`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (movingApp) {
                                      const targetTime = movingApp.time && !isUnspecified(movingApp.time) ? movingApp.time : 'Journée';
                                      setConfirmMove({ app: movingApp, date: dateStr, time: targetTime });
                                      return;
                                    }
                                    setContextMenu({
                                      x: e.clientX,
                                      y: e.clientY,
                                      app
                                    });
                                  }}
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                  }}
                                  style={
                                    !isCancelled && softMotif
                                      ? {
                                          backgroundColor: softMotif.bg,
                                          color: softMotif.text,
                                          borderTopColor: softMotif.border,
                                          borderRightColor: softMotif.border,
                                          borderBottomColor: softMotif.border,
                                          borderLeftColor: softMotif.accent,
                                        }
                                      : undefined
                                  }
                                  dir="ltr"
                                  className={`relative overflow-hidden w-full pl-2.5 pr-2 pt-0 pb-1.5 rounded-md border border-l-[4px] transition-all shadow-2xs hover:brightness-[0.97] cursor-pointer select-none shrink-0 ${
                                    isPast
                                      ? 'opacity-55 saturate-[0.45] hover:opacity-100 hover:saturate-100'
                                      : ''
                                  } ${
                                    isCancelled
                                      ? 'bg-rose-50 text-rose-800 border-rose-200 border-l-rose-400 opacity-70 line-through'
                                      : softMotif
                                      ? ''
                                      : (isConfirmed || isCompleted)
                                      ? 'bg-emerald-50 text-emerald-950 border-emerald-200 border-l-emerald-500'
                                      : 'bg-sky-50 text-sky-950 border-sky-200 border-l-sky-500'
                                  } ${isHighlighted ? 'ring-2 ring-inset ring-blue-500 z-10' : ''} ${
                                    isMoving ? 'opacity-50 border-dashed scale-95' : ''
                                  } ${isTargeted ? 'ring-2 ring-inset ring-amber-400' : ''}`}
                                >
                                  <div className="flex items-center justify-between gap-1.5 min-w-0 min-h-[20px]">
                                    <div className="flex items-center gap-1.5 min-w-0 flex-1">
                                      <span
                                        data-testid="scinde-week-app-name"
                                        className="text-[11px] font-bold uppercase tracking-tight truncate leading-tight"
                                      >
                                        {app.patientName || 'Sans Nom'}
                                      </span>
                                    </div>
                                    {((isConfirmed || isCompleted) || periodBadge) && (
                                      <div className="flex items-center gap-1 shrink-0">
                                        {(isConfirmed || isCompleted) && (
                                          <CheckCircle2
                                            size={14}
                                            className="text-emerald-600 shrink-0"
                                            strokeWidth={2.4}
                                          />
                                        )}
                                        {periodBadge && (
                                          <span
                                            data-testid="scinde-week-app-time"
                                            style={
                                              !isCancelled && softMotif
                                                ? {
                                                    backgroundColor: softMotif.badgeBg,
                                                    color: softMotif.text,
                                                    borderColor: softMotif.border,
                                                  }
                                                : undefined
                                            }
                                            className="self-start -mr-2 shrink-0 inline-flex items-center justify-center h-[20px] px-1.5 rounded-bl-md text-[9px] font-black leading-none whitespace-nowrap tabular-nums border-l border-b border-slate-900/10 bg-slate-900/[0.06] text-slate-800"
                                          >
                                            {periodBadge}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                  <div
                                    data-testid="scinde-week-app-reason"
                                    aria-hidden={!app.reason?.trim()}
                                    style={!isCancelled && softMotif ? { color: softMotif.subText } : undefined}
                                    className="mt-1 text-[10px] font-medium truncate leading-tight text-slate-600"
                                  >
                                    {app.reason?.trim() ? app.reason : '\u00A0'}
                                  </div>
                                  {doctorName && (
                                    <div className="mt-1.5 flex items-end justify-start gap-2 min-w-0">
                                      <span
                                        data-testid="scinde-week-app-doctor"
                                        style={
                                          !isCancelled && softMotif
                                            ? {
                                                backgroundColor: softMotif.badgeBg,
                                                color: softMotif.text,
                                                borderColor: softMotif.border,
                                              }
                                            : undefined
                                        }
                                        className="self-end -ml-2.5 -mb-1.5 inline-flex items-center h-[16px] pl-2 pr-2 rounded-tr-md text-[9px] font-bold leading-none min-w-0 border-r border-t border-slate-900/10 bg-slate-900/[0.06] text-slate-700"
                                        title={doctorName}
                                      >
                                        <span className="truncate">{doctorName}</span>
                                      </span>
                                    </div>
                                  )}
                                </div>
                              );
                            })}

                            {movingApp && (
                              <div className="flex-1 min-h-[40px] flex items-center justify-center opacity-0 group-hover/col:opacity-100 transition-opacity pointer-events-none">
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border shadow-2xs bg-emerald-50 text-emerald-700 border-emerald-300">
                                  <Plus size={12} strokeWidth={3} />
                                  <span>Déplacer ici</span>
                                </span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {isScindeDayView && (
                  <div className="absolute inset-0 z-10 flex flex-col bg-white overflow-hidden select-none">
                    <div className="grid grid-cols-3 flex-1 min-h-0 overflow-hidden">
                      {[
                        {
                          id: 'morning',
                          title: 'Matin',
                          period: 'Matin',
                          items: scindeDayGroups.morning,
                          icon: Sun,
                          badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
                          addBtnClass: 'bg-amber-50 text-amber-600 border-amber-200 hover:bg-amber-500 hover:text-white hover:border-amber-500',
                          headerBgClass: 'bg-amber-50/40',
                        },
                        {
                          id: 'evening',
                          title: 'Soir',
                          period: 'Soir',
                          items: scindeDayGroups.evening,
                          icon: Moon,
                          badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                          addBtnClass: 'bg-indigo-50 text-indigo-600 border-indigo-200 hover:bg-indigo-600 hover:text-white hover:border-indigo-600',
                          headerBgClass: 'bg-indigo-50/40',
                        },
                        {
                          id: 'full',
                          title: 'Journée',
                          period: 'Journée',
                          items: scindeDayGroups.fullDay,
                          icon: LayoutGrid,
                          badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                          addBtnClass: 'bg-emerald-50 text-emerald-600 border-emerald-200 hover:bg-emerald-600 hover:text-white hover:border-emerald-600',
                          headerBgClass: 'bg-emerald-50/40',
                        },
                      ].map((col) => {
                        const ColIcon = col.icon;
                        const dateStr = scindeDayGroups.dateStr;

                        return (
                          <div
                            key={`scinde-day-col-${col.id}`}
                            className="flex flex-col h-full min-h-0 border-r border-[#dadce0] last:border-r-0 bg-white overflow-hidden"
                          >
                            {/* En-tête de section (Matin / Soir / Journée) */}
                            <div
                              data-testid={`scinde-day-header-${col.id}`}
                              className={`px-4 py-3 border-b border-[#dadce0] ${col.headerBgClass} flex items-center justify-between gap-2 shrink-0`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <h3 className="text-sm font-black text-slate-800 uppercase tracking-wide truncate">
                                  {col.title}
                                </h3>
                                <span className={`text-[10px] font-black px-2 py-0.5 rounded-full border shrink-0 ${col.badgeClass}`}>
                                  {col.items.length} {col.items.length > 1 ? 'patients' : 'patient'}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => {
                                  if (movingApp) {
                                    setConfirmMove({ app: movingApp, date: dateStr, time: col.period });
                                  } else {
                                    handleQuickBook(dateStr, col.period);
                                  }
                                }}
                                className={`w-8 h-8 rounded-xl border flex items-center justify-center transition-all shadow-2xs active:scale-95 cursor-pointer shrink-0 ${col.addBtnClass}`}
                                title={`Ajouter un RDV (${col.title})`}
                              >
                                <Plus size={16} strokeWidth={3} />
                              </button>
                            </div>

                            {/* Liste verticale des patients sans lignes horaires */}
                            <div
                              onClick={() => {
                                if (movingApp) {
                                  setConfirmMove({ app: movingApp, date: dateStr, time: col.period });
                                } else {
                                  handleQuickBook(dateStr, col.period);
                                }
                              }}
                              onContextMenu={(e) => {
                                e.preventDefault();
                                setSlotContextMenu({ x: e.clientX, y: e.clientY, date: dateStr, time: col.period });
                              }}
                              className={`flex-1 min-h-0 overflow-y-auto overflow-x-hidden custom-scrollbar py-2 px-0 flex flex-col gap-2 transition-colors cursor-pointer group/daycol ${
                                movingApp ? 'hover:bg-emerald-50/70' : 'hover:bg-slate-50/60'
                              }`}
                            >
                              {col.items.map((app, idx) => {
                                const isConfirmed = app.status === 'confirmed';
                                const isCompleted = app.status === 'completed';
                                const isCancelled = app.status === 'cancelled';
                                const motifColor = !isCancelled
                                  ? resolveMotifSpecialtyAndColor(app.reason, receptionSettings).color
                                  : null;
                                const softMotif = softenAgendaColor(motifColor);
                                const isHighlighted = initialPatient && String(app.patientId) === String(initialPatient.id);
                                const isTargeted = highlightedEventId && String(app.id) === String(highlightedEventId);
                                const isMoving = movingApp && String(app.id) === String(movingApp.id);
                                const timeBadge = getScindeTimeBadge(app.time, col.period);
                                const doctorName = canShowDoctorBadge ? (app.doctor || '').trim() : '';

                                return (
                                  <div
                                    key={`scinde-day-app-${col.id}-${app.id || idx}-${idx}`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (movingApp) {
                                        setConfirmMove({ app: movingApp, date: dateStr, time: col.period });
                                        return;
                                      }
                                      setContextMenu({
                                        x: e.clientX,
                                        y: e.clientY,
                                        app
                                      });
                                    }}
                                    onContextMenu={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                    }}
                                    style={
                                      !isCancelled && softMotif
                                        ? {
                                            backgroundColor: softMotif.bg,
                                            color: softMotif.text,
                                            borderTopColor: softMotif.border,
                                            borderRightColor: softMotif.border,
                                            borderBottomColor: softMotif.border,
                                            borderLeftColor: softMotif.accent,
                                          }
                                        : undefined
                                    }
                                    dir="ltr"
                                    className={`group/card relative overflow-hidden w-full pl-3 pr-3 pt-0 pb-1.5 rounded-md border border-l-[4px] transition-all shadow-xs hover:brightness-[0.97] cursor-pointer select-none shrink-0 ${
                                      isCancelled
                                        ? 'bg-rose-50 text-rose-800 border-rose-200 border-l-rose-400 opacity-70 line-through'
                                        : softMotif
                                        ? ''
                                        : (isConfirmed || isCompleted)
                                        ? 'bg-emerald-50 text-emerald-950 border-emerald-200 border-l-emerald-500'
                                        : 'bg-sky-50 text-sky-950 border-sky-200 border-l-sky-500'
                                    } ${isHighlighted ? 'ring-2 ring-inset ring-blue-500 z-10' : ''} ${
                                      isMoving ? 'opacity-50 border-dashed scale-95' : ''
                                    } ${isTargeted ? 'ring-2 ring-inset ring-amber-400' : ''}`}
                                  >
                                    <div className="flex items-center justify-between gap-2 min-w-0 min-h-[24px]">
                                      <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span
                                          data-testid="scinde-day-app-name"
                                          className="text-[13px] font-bold uppercase tracking-tight truncate leading-tight"
                                        >
                                          {app.patientName || 'Sans Nom'}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 shrink-0">
                                        <div className="hidden group-hover/card:flex items-center gap-0.5">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleContextAction('edit', app);
                                            }}
                                            className="p-1 rounded-md transition-colors cursor-pointer bg-slate-900/10 hover:bg-slate-900/20 text-slate-800"
                                            title="Modifier"
                                          >
                                            <Edit2 size={12} />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleContextAction('delete', app);
                                            }}
                                            className="p-1 rounded-md hover:bg-rose-500 hover:text-white transition-colors cursor-pointer bg-slate-900/10 text-slate-800"
                                            title="Supprimer"
                                          >
                                            <Trash2 size={12} />
                                          </button>
                                        </div>
                                        {(isConfirmed || isCompleted) && (
                                          <CheckCircle2
                                            size={15}
                                            className="text-emerald-600 shrink-0"
                                            strokeWidth={2.4}
                                          />
                                        )}
                                        {timeBadge && (
                                          <span
                                            data-testid="scinde-day-app-time"
                                            style={
                                              !isCancelled && softMotif
                                                ? {
                                                    backgroundColor: softMotif.badgeBg,
                                                    color: softMotif.text,
                                                    borderColor: softMotif.border,
                                                  }
                                                : undefined
                                            }
                                            className="self-start -mr-3 shrink-0 inline-flex items-center justify-center h-[24px] px-2 rounded-bl-lg text-[10px] font-black leading-none whitespace-nowrap tabular-nums border-l border-b border-slate-900/10 bg-slate-900/[0.06] text-slate-800"
                                          >
                                            {timeBadge}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <div
                                      data-testid="scinde-day-app-reason"
                                      aria-hidden={!app.reason?.trim()}
                                      style={!isCancelled && softMotif ? { color: softMotif.subText } : undefined}
                                      className="mt-1 text-[11px] font-medium truncate leading-tight text-slate-600"
                                    >
                                      {app.reason?.trim() ? app.reason : '\u00A0'}
                                    </div>
                                    {doctorName && (
                                      <div className="mt-1.5 flex items-end justify-start gap-2 min-w-0">
                                        <span
                                          data-testid="scinde-day-app-doctor"
                                          style={
                                            !isCancelled && softMotif
                                              ? {
                                                  backgroundColor: softMotif.badgeBg,
                                                  color: softMotif.text,
                                                  borderColor: softMotif.border,
                                                }
                                              : undefined
                                          }
                                          className="self-end -ml-3 -mb-1.5 inline-flex items-center h-[20px] pl-2.5 pr-2.5 rounded-tr-lg text-[10px] font-bold leading-none min-w-0 border-r border-t border-slate-900/10 bg-slate-900/[0.06] text-slate-700"
                                          title={doctorName}
                                        >
                                          <span className="truncate">{doctorName}</span>
                                        </span>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}

                              {col.items.length === 0 && (
                                <div className="flex-1 flex flex-col items-center justify-center py-12 px-3 text-center gap-2 text-slate-400 pointer-events-none">
                                  <div className="w-11 h-11 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-300">
                                    <ColIcon size={22} />
                                  </div>
                                  <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                    Aucun rendez-vous
                                  </p>
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border bg-white text-[#1a73e8] border-blue-200 opacity-0 group-hover/daycol:opacity-100 transition-opacity shadow-2xs">
                                    <Plus size={12} strokeWidth={3} />
                                    <span>{movingApp ? 'Déplacer ici' : 'Ajouter'}</span>
                                  </span>
                                </div>
                              )}

                              {col.items.length > 0 && (
                                <div className="flex-1 min-h-[48px] flex items-center justify-center opacity-0 group-hover/daycol:opacity-100 transition-opacity pointer-events-none">
                                  <span className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold border shadow-2xs ${
                                    movingApp
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                                      : 'bg-white/95 text-[#1a73e8] border-blue-200'
                                  }`}>
                                    <Plus size={12} strokeWidth={3} />
                                    <span>{movingApp ? 'Déplacer ici' : 'Ajouter un RDV'}</span>
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className={isScindeWeekView || isScindeDayView ? 'opacity-0 pointer-events-none absolute inset-0 -z-10' : 'h-full w-full'}>
                <FullCalendar
                  key={`main-calendar-${slotDuration}-${computedStartHour}-${computedEndHour}`}
                  ref={calendarRef}
                  plugins={CALENDAR_PLUGINS}
                  initialView={initialViewRef.current}
                  initialDate={initialDateRef.current}
                    headerToolbar={false} // We use our custom header
                    dayHeaders={true} // We use our custom day header in the blue bar
                    dayHeaderContent={renderDayHeaderContent}
                    views={CALENDAR_VIEWS}
                    events={filteredCalendarEvents}
                    editable={true}
                    dragRevertDuration={0}
                    selectable={false}
                    selectMirror={true}
                    unselectAuto={true}
                    dayMaxEvents={true}
                    weekends={true}
                    eventDidMount={handleEventContextMenu}
                    dayCellDidMount={handleSlotContextMenu}
                    slotLaneDidMount={handleSlotContextMenu}
                    slotMinTime={`${String(computedStartHour).padStart(2, '0')}:00:00`}
                    slotMaxTime={`${String(computedEndHour).padStart(2, '0')}:00:00`}
                    slotDuration={slotDuration}
                    snapDuration={slotDuration}
                    slotLabelInterval="01:00:00"
                    scrollTime="08:00:00"
                    scrollTimeReset={false}
                    slotLabelFormat={CALENDAR_SLOT_LABEL_FORMAT}
                    slotEventOverlap={false}
                    nowIndicator={true}
                    allDaySlot={false}
                    height="100%"
                    expandRows={false}
                    stickyHeaderDates={true}
              fixedWeekCount={false}
              direction={lang === 'ar' ? 'rtl' : 'ltr'}
              locales={CALENDAR_LOCALES}
              locale={fcLocale}
              firstDay={firstDayOfWeek}
              datesSet={handleDatesSet}
              dayCellClassNames={(arg) => {
                const day = arg.date.getDay();
                let classes = [];
                if (holidays[day] === 'full') classes.push('holiday-full');
                if (holidays[day] === 'half') classes.push('holiday-half');
                if (currentView === 'dayGridMonth' || currentView.includes('dayGridMonth')) {
                  const dateStr = (arg.date && !isNaN(arg.date.getTime())) ? toLocalISO(arg.date) : '';
                  const temporalState = getAgendaDayTemporalState(arg.date);
                  if (temporalState === 'past') {
                    classes.push('is-past-month-day');
                  } else if (temporalState === 'today') {
                    classes.push('is-today-month-day');
                  }
                  if (selectedDate && dateStr === toLocalISO(selectedDate)) {
                    classes.push('is-selected-month-day');
                  }
                }
                return classes.join(' ');
              }}
              slotLaneClassNames={(arg) => {
                const hour = arg.date.getHours();
                const min = arg.date.getMinutes();
                let classes = [hour === 12 && min === 0 ? 'midday-separator' : ''];
                
                if ((min + slotDurationMinutes) % 60 === 0) {
                  classes.push('slot-hour-end');
                }
                
                return classes.filter(Boolean).join(' ');
              }}
              longPressDelay={500}
              selectOverlap={false}
              dateClick={handleDateClick}
              dayCellContent={renderDayCellContent}
              dayHeaderDidMount={handleDayHeaderDidMount}
              eventDrop={handleEventDrop}
              eventResize={handleEventResize}
              eventContent={getEventContentMarkup}
              slotLabelContent={renderSlotLabelContent}
              eventClick={handleFullCalendarEventClick}
                  themeSystem="standard"
                />
                </div>

                {/* Contrôles d'accès rapide et défilement des heures */}
                {currentView !== 'dayGridMonth' && !isScindeWeekView && !isScindeDayView && (
                  <div className="absolute bottom-3 right-5 z-20 flex items-center gap-1 bg-white/95 backdrop-blur-md px-2 py-1.5 rounded-2xl shadow-lg border border-slate-200 select-none no-print">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest pl-1 pr-1.5 border-r border-slate-200">
                      {lang === 'ar' ? 'الساعات' : 'Heures'}
                    </span>
                    <button
                      type="button"
                      onClick={() => scrollToTime(8)}
                      className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Aller à 08:00"
                    >
                      08:00
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToTime(12)}
                      className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Aller à 12:00"
                    >
                      12:00
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToTime(15)}
                      className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Aller à 15:00"
                    >
                      15:00
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollToTime(18)}
                      className="px-2 py-1 text-[11px] font-bold text-slate-700 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Aller à 18:00"
                    >
                      18:00
                    </button>
                    <div className="w-px h-4 bg-slate-200 mx-0.5" />
                    <button
                      type="button"
                      onClick={() => scrollByStep(-200)}
                      className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Remonter"
                      aria-label="Remonter"
                    >
                      <ChevronUp size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => scrollByStep(200)}
                      className="w-7 h-7 flex items-center justify-center text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all cursor-pointer"
                      title="Descendre"
                      aria-label="Descendre"
                    >
                      <ChevronDown size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>

                {/* WAITLIST COLUMN - DESKTOP SPLIT VIEW */}
                <AnimatePresence>
                  {currentView === 'timeGridDay' && showWaitlist && !isScindeDayView && (
                    <motion.div 
                      key="desktop-waitlist"
                      initial={{ x: 300, opacity: 0 }}
                      animate={{ x: 0, opacity: 1 }}
                      exit={{ x: 300, opacity: 0 }}
                      className="basis-[35%] 2xl:basis-[30%] border-l border-slate-200 bg-slate-50 flex flex-col h-full overflow-hidden no-print"
                    >
                      <div className="p-6 border-b border-slate-200 bg-white shrink-0">
                        <div className="flex items-center justify-between mb-2">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg shadow-indigo-100 transition-transform hover:scale-110">
                                <LayoutList size={22} />
                              </div>
                              <div>
                                <h3 className="font-black text-slate-800 text-sm uppercase tracking-wider">
                                  {lang === 'ar' ? 'قائمة الانتظار' : (lang === 'en' ? 'Waitlist' : 'Liste d\'attente')}
                                </h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">
                                  {visibleAppointments.filter(app => app.date === toLocalISO(selectedDate) && (!app.time || isUnspecified(app.time) || app.time === 'يوم' || app.time === 'Journée' || app.time === 'Jour')).length} {lang === 'ar' ? 'مرضى' : (lang === 'en' ? 'Patients' : 'Patients')}
                                </p>
                              </div>
                           </div>
                           <button 
                             onClick={() => handleQuickBook(toLocalISO(selectedDate), 'Journée')}
                             className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 hover:bg-indigo-600 hover:text-white transition-all flex items-center justify-center active:scale-95 shadow-sm border border-indigo-100"
                           >
                             <Plus size={20} strokeWidth={3} />
                           </button>
                        </div>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar">
                        <AnimatePresence>
                          {visibleAppointments
                            .filter(app => app.date === toLocalISO(selectedDate))
                            .filter(app => !app.time || isUnspecified(app.time) || app.time === 'يوم' || app.time === 'Journée' || app.time === 'Jour')
                            .map((app, idx) => {
                               const isConfirmed = app.status === 'confirmed';
                               const isCompleted = app.status === 'completed';
                               const isHighlighted = initialPatient && String(app.patientId) === String(initialPatient.id);
                               
                               return (
                                 <motion.div
                                   key={`waitlist-app-${app.id || 'a'}-${idx}`}
                                   initial={{ opacity: 0, x: 20 }}
                                   animate={{ opacity: 1, x: 0 }}
                                   exit={{ opacity: 0, scale: 0.95 }}
                                   layout
                                   className={`group relative p-4 rounded-2xl border-2 transition-all cursor-pointer ${
                                     isHighlighted 
                                       ? 'bg-indigo-50 border-indigo-200 ring-4 ring-indigo-500/10' 
                                       : isConfirmed || isCompleted
                                       ? 'bg-white border-emerald-100 shadow-sm'
                                       : 'bg-white border-white shadow-sm hover:shadow-xl hover:border-indigo-100 hover:-translate-y-1'
                                   }`}
                                   onClick={() => {
                                     if (onSelectPatient && app.patientId) onSelectPatient(app.patientId);
                                   }}
                                 >
                                   <div className="flex items-center gap-4">
                                     <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 font-bold text-xs transition-colors ${
                                        isCompleted ? 'bg-emerald-100 text-emerald-600' : 
                                        isConfirmed ? 'bg-blue-100 text-blue-600' : 
                                        'bg-slate-100 text-slate-500'
                                     }`}>
                                       {idx + 1}
                                     </div>
                                     <div className="min-w-0 flex-1">
                                       <div className="flex items-center justify-between gap-2 mb-1">
                                         <h4 className="font-black text-slate-800 text-sm truncate uppercase tracking-tight">
                                           {app.patientName}
                                         </h4>
                                         {isConfirmed && <CheckCircle2 size={12} className="text-emerald-500 shrink-0" />}
                                       </div>
                                       <div className="flex items-center gap-2">
                                         <span className="text-[10px] font-bold text-slate-400 truncate uppercase">
                                           {app.reason || t.noReason}
                                         </span>
                                       </div>
                                     </div>
                                   </div>
                                   
                                   <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                      <button 
                                        className="p-1.5 hover:bg-indigo-50 rounded-lg text-slate-400 hover:text-indigo-600 transition-colors"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleContextAction('edit', app);
                                        }}
                                      >
                                        <Edit2 size={14} />
                                      </button>
                                      <button 
                                        className="p-1.5 hover:bg-rose-50 rounded-lg text-slate-400 hover:text-rose-600 transition-colors"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleContextAction('delete', app);
                                        }}
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                   </div>
                                 </motion.div>
                               );
                            })}
                        </AnimatePresence>
                          
                        {visibleAppointments.filter(app => app.date === toLocalISO(selectedDate) && (!app.time || isUnspecified(app.time) || app.time === 'يوم' || app.time === 'Journée' || app.time === 'Jour')).length === 0 && (
                          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 opacity-40">
                             <div className="w-16 h-16 rounded-3xl bg-slate-200 flex items-center justify-center text-slate-400">
                               <LayoutList size={30} />
                             </div>
                             <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">
                                Liste Vide
                             </p>
                          </div>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
          </div>
        </main>



      </div>

      {/* Barre inférieure de l'Agenda : Paramètres + Sélecteur unique du médecin affiché */}
      <footer
        dir="ltr"
        className="relative min-h-10 sm:min-h-11 bg-[#ede8e8] border-t border-[#dadce0] px-3 sm:px-4 pr-16 py-1.5 shrink-0 z-[40] select-none flex items-center gap-2 overflow-visible"
      >
        <button
          type="button"
          onClick={() => setIsSettingsOpen(true)}
          className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center rounded-full bg-white hover:bg-blue-50 active:bg-blue-100 text-[#5f6368] hover:text-[#1a73e8] transition-all cursor-pointer shrink-0 shadow-xs border border-[#dadce0] hover:border-blue-300 active:scale-95 group"
          title={lang === 'ar' ? 'إعدادات الأجندة' : (lang === 'en' ? 'Agenda settings' : "Paramètres de l'agenda")}
          aria-label={lang === 'ar' ? 'إعدادات الأجندة' : (lang === 'en' ? 'Agenda settings' : "Paramètres de l'agenda")}
        >
          <Settings size={16} className="stroke-[2.2] transition-transform group-hover:rotate-45 duration-200" />
        </button>

        {(doctorOptions.length > 0 || effectiveLockedDoctor) && (() => {
          const activeIdx = activeAgendaDoctor
            ? doctorOptions.findIndex((d) => matchesDoctorFilter(activeAgendaDoctor, d.name))
            : -1;
          const activeDoc = activeIdx >= 0 ? doctorOptions[activeIdx] : null;
          const activeTheme = activeIdx >= 0 ? DOCTOR_COLOR_THEMES[activeIdx % DOCTOR_COLOR_THEMES.length] : null;
          const activeLabel =
            activeDoc?.name ||
            activeAgendaDoctor ||
            (doctorOptions.length === 1 ? doctorOptions[0].name : 'Tous');

          if (effectiveLockedDoctor || doctorOptions.length <= 1) {
            const singleTheme =
              activeTheme ||
              (doctorOptions.length === 1 ? DOCTOR_COLOR_THEMES[0] : null);
            return (
              <div className="relative flex items-center">
                <div
                  className={`h-7 sm:h-8 px-2.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 shrink-0 shadow-sm ${
                    singleTheme
                      ? `${singleTheme.cardSelected} ${singleTheme.titleText}`
                      : 'bg-white text-slate-800 border-white/90'
                  }`}
                >
                  <span className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${singleTheme ? singleTheme.iconBg : 'bg-blue-100 text-blue-700'}`}>
                    <Stethoscope size={11} className="shrink-0" />
                  </span>
                  <span className="truncate max-w-[180px]">{activeLabel}</span>
                </div>
              </div>
            );
          }

          return (
            <div ref={agendaDoctorMenuRef} className="relative flex items-center">
              <button
                type="button"
                onClick={() => setIsAgendaDoctorMenuOpen((prev) => !prev)}
                title="Filtrer l'affichage par médecin"
                aria-expanded={isAgendaDoctorMenuOpen}
                aria-haspopup="listbox"
                className={`h-7 sm:h-8 px-2.5 sm:px-3 rounded-xl border text-[11px] sm:text-xs font-black flex items-center gap-1.5 shrink-0 transition-all cursor-pointer active:scale-95 shadow-sm ${
                  activeAgendaDoctor
                    ? activeTheme
                      ? `${activeTheme.cardSelected} ${activeTheme.titleText}`
                      : 'bg-white text-slate-800 border-white/90'
                    : 'bg-slate-900 text-white border-slate-900'
                }`}
              >
                {activeAgendaDoctor ? (
                  <span className={`w-5 h-5 rounded-lg flex items-center justify-center shrink-0 ${activeTheme ? activeTheme.iconBg : 'bg-blue-100 text-blue-700'}`}>
                    <Stethoscope size={11} className="shrink-0" />
                  </span>
                ) : (
                  <Users size={13} className="shrink-0" />
                )}
                <span className="truncate max-w-[180px]">{activeLabel}</span>
                <ChevronUp
                  size={13}
                  className={`shrink-0 transition-transform duration-150 ${isAgendaDoctorMenuOpen ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {isAgendaDoctorMenuOpen && (
                  <motion.div
                    role="listbox"
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.14 }}
                    className="absolute left-0 bottom-full mb-2 min-w-[215px] max-w-[270px] bg-white rounded-2xl border border-slate-200 shadow-2xl p-1.5 z-[120] flex flex-col gap-1"
                  >
                    <div className="px-2 py-1 text-[10px] font-black uppercase tracking-wider text-slate-500 border-b border-slate-100 mb-0.5">
                      Affichage uniquement
                    </div>
                    <button
                      type="button"
                      role="option"
                      aria-selected={!selectedAgendaDoctor}
                      onClick={() => {
                        hasUserChangedAgendaDoctorRef.current = true;
                        setSelectedAgendaDoctor(null);
                        writePersistedAgendaDoctorFilter(
                          typeof window !== 'undefined' ? window.localStorage : null,
                          effectivePersistKey,
                          null
                        );
                        setIsAgendaDoctorMenuOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl text-xs font-black flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        !selectedAgendaDoctor
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${!selectedAgendaDoctor ? 'bg-white/15 text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <Users size={13} />
                        </span>
                        <span className="truncate">Tous</span>
                      </span>
                      {!selectedAgendaDoctor && <CheckCircle2 size={14} className="shrink-0" />}
                    </button>

                    {doctorOptions.map((doc, idx) => {
                      const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                      const isSelected = Boolean(
                        selectedAgendaDoctor && matchesDoctorFilter(selectedAgendaDoctor, doc.name)
                      );
                      return (
                        <button
                          key={doc.id || doc.name}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => {
                            hasUserChangedAgendaDoctorRef.current = true;
                            setSelectedAgendaDoctor(doc.name);
                            writePersistedAgendaDoctorFilter(
                              typeof window !== 'undefined' ? window.localStorage : null,
                              effectivePersistKey,
                              doc.name
                            );
                            setIsAgendaDoctorMenuOpen(false);
                          }}
                          className={`w-full px-2.5 py-2 rounded-xl text-xs font-black flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? `${docTheme.cardSelected} ${docTheme.titleText}`
                              : 'text-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${docTheme.iconBg}`}>
                              <Stethoscope size={12} />
                            </span>
                            <span className="truncate">{doc.name}</span>
                          </span>
                          {isSelected && <CheckCircle2 size={14} className="shrink-0" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })()}
      </footer>



        {/* Settings Modal */}
        <AnimatePresence>
          {isSettingsOpen && (
            <div
              key="settings-modal-overlay"
              onClick={() => setIsSettingsOpen(false)}
              className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] bg-slate-900/45 backdrop-blur-[2px] z-[300] flex items-center justify-center sm:justify-start p-4 sm:pl-20"
            >
              <motion.div 
                initial={{ opacity: 0, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94 }}
                onClick={(e) => e.stopPropagation()}
                className="bg-white rounded-[2rem] w-full max-w-md max-h-full flex flex-col p-6 md:p-7 space-y-5 shadow-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between shrink-0">
                  <h3 className="text-xl font-sans font-bold text-slate-800">{t.settings}</h3>
                  <button
                    type="button"
                    onClick={() => setIsSettingsOpen(false)}
                    className="w-8 h-8 rounded-full hover:bg-slate-100 flex items-center justify-center text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-5 flex-1 min-h-0 overflow-y-auto pr-2 custom-scrollbar">
                  {/* Mode Scindé (Vue fractionnée avec liste d'attente) */}
                  <div className="space-y-3 p-4 bg-slate-50 rounded-2xl border border-slate-200/80">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-2">
                        <LayoutList size={16} className="text-[#1a73e8]" />
                        <span>Mode Scindé</span>
                      </label>
                      <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                        modeScindeEnabled 
                          ? 'text-indigo-700 bg-indigo-50 border-indigo-200' 
                          : 'text-slate-500 bg-slate-100 border-slate-200'
                      }`}>
                        {modeScindeEnabled ? 'Activé' : 'Désactivé'}
                      </span>
                    </div>
                    <p className="text-[11px] font-medium text-slate-500 leading-snug">
                      Affiche les créneaux Matin, Soir et Journée en vue journalière et une vue hebdomadaire en colonnes sans lignes horaires.
                    </p>
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleToggleModeScinde(true)}
                        className={`py-2.5 px-3 rounded-xl border text-center transition-all font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                          modeScindeEnabled
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Activé
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleModeScinde(false)}
                        className={`py-2.5 px-3 rounded-xl border text-center transition-all font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                          !modeScindeEnabled
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        Désactivé
                      </button>
                    </div>
                  </div>

                  {/* Division des créneaux horaires */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-700 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock size={14} className="text-[#1a73e8]" />
                        {lang === 'ar' ? 'تقسيم الخانات الزمنية' : (lang === 'en' ? 'Slot duration' : 'Division des créneaux')}
                      </label>
                      <span className="text-[11px] font-bold text-[#1a73e8] bg-blue-50 px-2.5 py-0.5 rounded-full border border-blue-100">
                        {slotDuration === '00:15:00' 
                          ? (lang === 'ar' ? '15 دقيقة (4 بالساعة)' : (lang === 'en' ? '15 min (4 per hour)' : '15 min (4 par heure)'))
                          : slotDuration === '00:30:00' 
                          ? (lang === 'ar' ? '30 دقيقة (2 بالساعة)' : (lang === 'en' ? '30 min (2 per hour)' : '30 min (2 par heure)'))
                          : (lang === 'ar' ? 'ساعة كاملة' : (lang === 'en' ? '1 hour (full)' : '1 heure (non divisée)'))}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setSlotDuration('00:15:00')}
                        className={`py-3 px-2 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          slotDuration === '00:15:00'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black">15 min</span>
                        <span className={`text-[10px] font-medium leading-tight ${
                          slotDuration === '00:15:00' ? 'text-blue-100' : 'text-slate-400'
                        }`}>
                          {lang === 'ar' ? '4 فترات / س' : (lang === 'en' ? '4 slots / h' : '4 créneaux / h')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSlotDuration('00:30:00')}
                        className={`py-3 px-2 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          slotDuration === '00:30:00'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black">30 min</span>
                        <span className={`text-[10px] font-medium leading-tight ${
                          slotDuration === '00:30:00' ? 'text-blue-100' : 'text-slate-400'
                        }`}>
                          {lang === 'ar' ? 'فترتان / س' : (lang === 'en' ? '2 slots / h' : '2 créneaux / h')}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSlotDuration('01:00:00')}
                        className={`py-3 px-2 rounded-2xl border text-center transition-all flex flex-col items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                          slotDuration === '01:00:00'
                            ? 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-500/20'
                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100 hover:border-slate-300'
                        }`}
                      >
                        <span className="text-xs font-black">{lang === 'ar' ? '1 ساعة' : (lang === 'en' ? '1 hour' : '1 heure')}</span>
                        <span className={`text-[10px] font-medium leading-tight ${
                          slotDuration === '01:00:00' ? 'text-blue-100' : 'text-slate-400'
                        }`}>
                          {lang === 'ar' ? 'غير مقسمة' : (lang === 'en' ? 'Full hour' : 'Non divisée')}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* First Day of Week */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.firstDay}</label>
                    <div className="flex gap-2">
                      {[6, 0].map((day) => (
                        <button
                          key={day}
                          onClick={() => setFirstDayOfWeek(day)}
                          className={`flex-1 py-3 rounded-xl text-xs font-bold transition-all border ${
                            firstDayOfWeek === day 
                              ? 'bg-blue-600 text-white border-blue-600' 
                              : 'bg-slate-50 text-slate-500 border-slate-100 hover:bg-slate-100'
                          }`}
                        >
                          {day === 6 ? t.saturday : t.sunday}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Start & End Hour */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <label htmlFor="agenda-start-hour" className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.startHour}</label>
                      <select 
                        id="agenda-start-hour"
                        value={startHour}
                        onChange={(e) => {
                          const next = normalizeWorkingHoursChange(Number(e.target.value), endHour, 'start');
                          setStartHour(next.startHour);
                          setEndHour(next.endHour);
                        }}
                        className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-700 outline-none focus:border-[#0d9488]"
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 5).map(h => (
                          <option key={h} value={h}>{h}:00</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-3">
                      <label htmlFor="agenda-end-hour" className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.endHour}</label>
                      <select 
                        id="agenda-end-hour"
                        value={endHour}
                        onChange={(e) => {
                          const next = normalizeWorkingHoursChange(startHour, Number(e.target.value), 'end');
                          setStartHour(next.startHour);
                          setEndHour(next.endHour);
                        }}
                        className="w-full p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs font-bold text-slate-700 outline-none focus:border-[#0d9488]"
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 13).map(h => (
                          <option key={h} value={h}>{h}:00</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Holidays Configuration */}
                  <div className="space-y-3">
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{t.holidays}</label>
                    <div className="space-y-2 max-h-48 overflow-y-auto pr-2">
                      {(lang === 'ar' 
                        ? ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
                        : lang === 'en'
                        ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
                        : ['Dimanche', 'Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi']
                      ).map((dayName, index) => {
                        // Map Arabic names to indices (0=Sun, 1=Mon, ..., 6=Sat)
                        const dayIndex = (index + 0) % 7; 
                        return (
                          <div key={dayIndex} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                            <span className="text-xs font-bold text-slate-700">{dayName}</span>
                            <div className="flex gap-1">
                              {(['none', 'half', 'full'] as const).map((type) => (
                                <button
                                  key={type}
                                  onClick={() => setHolidays(prev => ({ ...prev, [dayIndex]: type }))}
                                  className={`px-3 py-1.5 rounded-lg text-[10px] font-bold transition-all border ${
                                    (holidays[dayIndex] || 'none') === type
                                      ? 'bg-[#d4af37] text-white border-[#d4af37]'
                                      : 'bg-white text-slate-400 border-slate-100 hover:bg-slate-50'
                                  }`}
                                >
                                  {type === 'none' ? t.none : type === 'half' ? t.halfDay : t.fullDay}
                                </button>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={() => {
                    setIsSettingsOpen(false);
                  }}
                  className="w-full py-3.5 bg-[#0d9488] text-white rounded-2xl font-bold text-sm tracking-wide shadow-xl shadow-teal/20 hover:bg-[#0f766e] transition-all shrink-0 cursor-pointer"
                >
                  {t.save}
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Add Appointment Modal */}
        <AnimatePresence>
          {isAdding && (
            <div key="add-appointment-modal" className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[500] flex items-start justify-center p-2 sm:p-3 pointer-events-none">
              <motion.div 
                drag
                dragControls={dragControls}
                dragListener={false}
                dragMomentum={false}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="pointer-events-auto relative w-full max-w-[460px]"
              >
                <div
                  style={{ backgroundColor: themePalette.pageBgHex }}
                  className={`${themePalette.pageBgClass} border-2 ${odfTheme.cardBorder} rounded-[1.75rem] w-full shadow-[0_24px_60px_rgba(0,0,0,0.22)] overflow-hidden flex flex-col max-h-[calc(100vh-var(--app-header-height,74px)-1rem)]`}
                >
                  {/* Colored Draggable Modal Header */}
                  <div
                    onPointerDown={(e) => {
                      setIsTimePickerOpen(false);
                      dragControls.start(e);
                    }}
                    style={{ touchAction: 'none' }}
                    className={`relative ${odfTheme.cardHeaderBg} text-white px-5 pt-4 pb-3 border-b ${odfTheme.headerDividerBorder} cursor-grab active:cursor-grabbing shrink-0 select-none`}
                  >
                    <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-10 h-1 rounded-full bg-white/35 pointer-events-none" />
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-left rtl:text-right min-w-0">
                        <h3 className="text-lg sm:text-xl font-black text-white uppercase tracking-wide [word-spacing:0.22em] truncate">
                          {editingAppId ? (lang === 'ar' ? 'تعديل الموعد' : (lang === 'en' ? 'Edit Appointment' : 'Modifier RDV')) : t.add}
                        </h3>
                      </div>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => setIsAdding(false)}
                        className="w-8 h-8 flex items-center justify-center bg-white/15 hover:bg-rose-500 text-white rounded-xl transition-all group shrink-0 cursor-pointer"
                      >
                        <X size={18} className="group-hover:rotate-90 transition-transform duration-300" />
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 overflow-y-auto custom-scrollbar px-5 py-3 space-y-2.5">
                    {!initialPatient && (
                      <div className="space-y-1 relative" ref={patientComboRef}>
                        <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>{t.patient}</label>
                        <div className="relative">
                          <Search size={16} className={`absolute left-3.5 top-1/2 -translate-y-1/2 ${odfTheme.accentHighlight} opacity-80 pointer-events-none`} />
                          <input
                            type="text"
                            placeholder={t.selectPatient}
                            value={patientSearchText}
                            onFocus={() => setIsPatientDropdownOpen(true)}
                            onChange={(e) => {
                              const val = e.target.value;
                              setPatientSearchText(val);
                              setIsPatientDropdownOpen(true);
                              if (newApp.patientId) {
                                setNewApp({ ...newApp, patientId: undefined, patientName: undefined, reason: '' });
                              }
                            }}
                            onKeyDown={(e) => {
                              if (e.key === 'Escape') {
                                setIsPatientDropdownOpen(false);
                              } else if (e.key === 'Enter' && isPatientDropdownOpen && filteredModalPatients.length > 0) {
                                e.preventDefault();
                                const first = filteredModalPatients[0];
                                setNewApp((prev) => ({
                                  ...prev,
                                  patientId: String(first.id),
                                  patientName: first.full_name,
                                  reason: '',
                                  doctor: prev.doctor || getDefaultDoctorForModal(String(first.id)),
                                }));
                                setPatientSearchText(first.full_name);
                                setIsPatientDropdownOpen(false);
                              }
                            }}
                            className={`w-full pl-10 pr-16 py-2.5 bg-white/95 rounded-xl border font-bold text-sm text-slate-800 outline-none transition-all ${
                              isPatientDropdownOpen || newApp.patientId
                                ? `${odfTheme.cardBorder} bg-white ${odfTheme.ringActive}`
                                : `${odfTheme.subBorder} ${odfTheme.hoverCardBorder}`
                            }`}
                          />
                          <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                            {(patientSearchText || newApp.patientId) && (
                              <button
                                type="button"
                                onClick={() => {
                                  setPatientSearchText('');
                                  setNewApp({ ...newApp, patientId: undefined, patientName: undefined, reason: '' });
                                  setIsPatientDropdownOpen(true);
                                }}
                                className="w-7 h-7 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                                title={lang === 'ar' ? 'مسح' : (lang === 'en' ? 'Clear' : 'Effacer')}
                              >
                                <X size={14} />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setIsPatientDropdownOpen((prev) => !prev)}
                              className={`w-7 h-7 rounded-lg text-slate-500 ${odfTheme.hoverSoftBg} flex items-center justify-center transition-colors cursor-pointer`}
                              title={t.selectPatient}
                            >
                              <ChevronDown size={16} className={`transition-transform duration-200 ${isPatientDropdownOpen ? 'rotate-180' : ''}`} />
                            </button>
                          </div>
                        </div>

                        {isPatientDropdownOpen && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
                            <div className="max-h-56 overflow-y-auto custom-scrollbar divide-y divide-slate-100">
                              {filteredModalPatients.length > 0 ? (
                                filteredModalPatients.map((p, idx) => {
                                  const isSelected = String(newApp.patientId || '') === String(p.id);
                                  return (
                                    <button
                                      key={`patient-option-${p.id || idx}-${idx}`}
                                      type="button"
                                      onClick={() => {
                                        setNewApp((prev) => ({
                                          ...prev,
                                          patientId: String(p.id),
                                          patientName: p.full_name,
                                          reason: '',
                                          doctor: prev.doctor || getDefaultDoctorForModal(String(p.id)),
                                        }));
                                        setPatientSearchText(p.full_name);
                                        setIsPatientDropdownOpen(false);
                                      }}
                                      className={`w-full px-4 py-2.5 text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isSelected
                                          ? `${odfTheme.softBg} ${odfTheme.accentText}`
                                          : 'hover:bg-slate-50 text-slate-700'
                                      }`}
                                    >
                                      <span className="text-sm font-bold truncate">{p.full_name}</span>
                                      <div className="flex items-center gap-2 shrink-0">
                                        {p.phone && (
                                          <span className="text-[11px] font-semibold text-slate-400">
                                            {p.phone}
                                          </span>
                                        )}
                                        {isSelected && <CheckCircle2 size={15} className={odfTheme.accentHighlight} />}
                                      </div>
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="px-4 py-4 text-center text-xs font-bold text-slate-400">
                                  {lang === 'ar' ? 'لم يتم العثور على أي مريض' : (lang === 'en' ? 'No patient found' : 'Aucun patient trouvé')}
                                </div>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {initialPatient && (
                      <div className={`p-2.5 bg-white/85 border ${odfTheme.cardBorder} rounded-xl flex items-center gap-2.5 shadow-2xs`}>
                        <div className={`w-8 h-8 ${themePalette.headerBg} text-white rounded-lg flex items-center justify-center shadow-sm shrink-0`}>
                          <User size={16} />
                        </div>
                        <p className="text-sm font-black text-slate-800 truncate">{initialPatient.name}</p>
                      </div>
                    )}

                    {modalDoctorState.isLocked && modalDoctorState.fixedDoctorName ? (
                      <div className="space-y-1.5">
                        <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>
                          Médecin
                        </label>
                        <div className="flex flex-wrap gap-1.5" dir="ltr">
                          {(() => {
                            const lockedIdx = doctorOptions.findIndex((doc) =>
                              matchesDoctorFilter(doc.name, modalDoctorState.fixedDoctorName)
                            );
                            const docTheme =
                              DOCTOR_COLOR_THEMES[(lockedIdx >= 0 ? lockedIdx : 0) % DOCTOR_COLOR_THEMES.length];
                            return (
                              <div
                                data-testid="modal-selected-doctor"
                                className={`py-1.5 px-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 select-none ${docTheme.cardSelected} ${docTheme.titleText}`}
                              >
                                <span className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${docTheme.iconBg}`}>
                                  <Stethoscope size={11} className="shrink-0" />
                                </span>
                                <span className="truncate">{modalDoctorState.fixedDoctorName}</span>
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    ) : (
                      doctorOptions.length > 0 && (
                        <div className="space-y-1.5">
                          <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>
                            Médecin<span className="text-rose-500 ml-0.5">*</span>
                          </label>
                          <div className="flex flex-wrap gap-1.5" dir="ltr" role="radiogroup" aria-label="Médecin" aria-required="true">
                            {doctorOptions.map((doc, idx) => {
                              const docTheme = DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
                              const isSelected = Boolean(
                                newApp.doctor && matchesDoctorFilter(newApp.doctor, doc.name)
                              );
                              return (
                                <button
                                  key={doc.id || doc.name}
                                  type="button"
                                  role="radio"
                                  aria-checked={isSelected}
                                  onClick={() => {
                                    setNewApp((prev) => ({
                                      ...prev,
                                      doctor: selectRequiredDoctor(prev.doctor, doc.name),
                                    }));
                                    setModalError((prev) => (prev === REQUIRED_DOCTOR_ERROR ? null : prev));
                                  }}
                                  className={`py-1.5 px-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition-all ${
                                    isSelected
                                      ? `${docTheme.cardSelected} ${docTheme.titleText} cursor-default`
                                      : `bg-white/95 text-slate-700 ${odfTheme.subBorder} ${odfTheme.hoverCardBorder} ${odfTheme.hoverSoftBg} cursor-pointer active:scale-95`
                                  }`}
                                >
                                  <span className={`w-5 h-5 rounded-md flex items-center justify-center shrink-0 ${docTheme.iconBg}`}>
                                    <Stethoscope size={11} className="shrink-0" />
                                  </span>
                                  <span className="truncate">{doc.name}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      )
                    )}

                    {(localCalendarMode === 'classic' || localCalendarMode === 'mixed') && (() => {
                      const isDurationDisabled = isUnspecified(newApp.time);
                      const parsedDur = Number(newApp.duration);
                      const activeDuration =
                        !isDurationDisabled
                          ? (Number.isFinite(parsedDur) && parsedDur > 0 ? parsedDur : (editingAppId ? 30 : undefined))
                          : undefined;
                      const formatDurationLabel = (mins: number) => {
                        if (mins < 60) return `${mins} min`;
                        const h = Math.floor(mins / 60);
                        const m = mins % 60;
                        return m === 0 ? (mins === 60 ? '60 min' : `${h}h`) : `${h}h ${m}min`;
                      };
                      const baseDurationOptions = [
                        { value: 30, label: '30 min' },
                        { value: 45, label: '45 min' },
                        { value: 60, label: '60 min' },
                        { value: 75, label: '1h 15min' },
                        { value: 90, label: '1h 30min' }
                      ];
                      const durationOptions =
                        activeDuration && !baseDurationOptions.some((opt) => opt.value === activeDuration)
                          ? [...baseDurationOptions, { value: activeDuration, label: formatDurationLabel(activeDuration) }].sort((a, b) => a.value - b.value)
                          : baseDurationOptions;
                      const activeDurationLabel = activeDuration ? formatDurationLabel(activeDuration) : null;

                      return (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>
                            {t.treatmentDuration}
                          </label>
                          {isDurationDisabled ? (
                            <span className={`text-[10px] font-bold ${odfTheme.accentText} opacity-65`}>
                              {t.timeNotSelected}
                            </span>
                          ) : activeDurationLabel ? (
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-md border ${odfTheme.softBg} ${odfTheme.accentText} ${odfTheme.subBorder}`} dir="ltr">
                              {activeDurationLabel}
                            </span>
                          ) : null}
                        </div>
                        <div className={`grid ${durationOptions.length === 6 ? 'grid-cols-6' : 'grid-cols-5'} gap-1.5`} dir="ltr">
                          {durationOptions.map((opt) => {
                            const isSelected = !isDurationDisabled && activeDuration === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                disabled={isDurationDisabled}
                                onClick={() => {
                                  setNewApp({ ...newApp, duration: opt.value });
                                  setShowDurationChoices(false);
                                }}
                                className={`py-2 px-1 rounded-xl border font-bold text-[11px] whitespace-nowrap transition-all flex items-center justify-center ${
                                  isDurationDisabled
                                    ? 'bg-white/50 text-slate-400 border-slate-200/60 opacity-50 cursor-not-allowed'
                                    : isSelected
                                    ? `${odfTheme.solidBtnClass} ${odfTheme.cardBorder} shadow-md scale-[1.02] cursor-pointer`
                                    : `bg-white/95 text-slate-700 ${odfTheme.subBorder} ${odfTheme.hoverSoftBg} ${odfTheme.hoverCardBorder} cursor-pointer active:scale-95`
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                      );
                    })()}

                    <div className="grid grid-cols-[1.45fr_0.85fr] gap-2.5">
                      <div className="space-y-1">
                        <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>{t.date}</label>
                        <div className={`w-full px-3 py-2.5 bg-white/95 rounded-xl border ${odfTheme.subBorder} ${odfTheme.focusWithinInput} flex items-center gap-2`}>
                          {getDayNameFromStr(newApp.date) && (
                            <span className={`text-xs font-black ${odfTheme.accentHighlight} capitalize shrink-0`}>
                              {getDayNameFromStr(newApp.date)}
                            </span>
                          )}
                          <input 
                            type="date"
                            value={newApp.date || ''}
                            onChange={(e) => setNewApp({ ...newApp, date: e.target.value })}
                            className="w-full min-w-0 bg-transparent font-bold outline-none text-sm text-slate-800"
                          />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>{t.time}</label>
                        <WorkingHoursTimePicker
                          value={newApp.time && !isUnspecified(newApp.time) ? newApp.time : ''}
                          startHour={startHour}
                          endHour={endHour}
                          isOpen={isTimePickerOpen}
                          onOpenChange={setIsTimePickerOpen}
                          theme={odfTheme}
                          ariaLabel="Heure"
                          onChange={(val) => {
                            setPreSelectedPeriod(null);
                            setNewApp(prev => ({
                              ...prev,
                              time: val,
                              duration: Number(prev.duration) > 0 ? Number(prev.duration) : (slotDurationMinutes >= 30 ? slotDurationMinutes : 30)
                            }));
                            setLastManualTime(val);
                          }}
                        />
                      </div>
                    </div>

                    {(wasTimePreSelected || Boolean(editingAppId)) && (localCalendarMode !== 'classic' || modeScindeEnabled) && (
                      <div className="space-y-1">
                        <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>
                          Période
                        </label>
                        
                        <div className="grid grid-cols-3 gap-2">
                          {[
                            { id: 'morning', labelAr: 'صباحا', labelFr: 'Matin', icon: Sun, color: 'amber' },
                            { id: 'evening', labelAr: 'مساءا', labelFr: 'Soir', icon: Moon, color: 'indigo' },
                            { id: 'full', labelAr: 'يوم', labelFr: 'Journée', icon: Activity, color: 'emerald' }
                          ].map((item) => {
                            const val = item.labelFr;
                            const isSelected = preSelectedPeriod === val || newApp.time === val;
                            const Icon = item.icon;
                            
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setIsTimePickerOpen(false);
                                  if (isSelected) {
                                    setPreSelectedPeriod(null);
                                    setNewApp(prev => ({ ...prev, time: _lastManualTime || '' }));
                                  } else {
                                    if (newApp.time && !isUnspecified(newApp.time)) {
                                      setLastManualTime(newApp.time);
                                    }
                                    setPreSelectedPeriod(val);
                                    setNewApp(prev => ({ ...prev, time: val }));
                                  }
                                }}
                                className={`flex flex-row items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border-2 transition-all active:scale-95 cursor-pointer ${
                                  isSelected 
                                  ? (item.color === 'amber' ? 'bg-amber-100 border-amber-300 text-amber-700 shadow-sm' 
                                    : item.color === 'indigo' ? 'bg-indigo-100 border-indigo-300 text-indigo-700 shadow-sm'
                                    : `${odfTheme.softBg} ${odfTheme.cardBorder} ${odfTheme.accentText} shadow-sm`)
                                  : `bg-white/95 ${odfTheme.subBorder} text-slate-600 ${odfTheme.hoverCardBorder}`
                                }`}
                              >
                                <Icon size={15} className={isSelected ? (item.color === 'amber' ? 'text-amber-500' : item.color === 'indigo' ? 'text-indigo-500' : odfTheme.accentHighlight) : 'text-slate-400'} />
                                <span className="text-[11px] font-black uppercase tracking-tight">
                                  {item.id === 'morning' ? t.morning : item.id === 'evening' ? t.evening : t.fullDaySlot}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                      {(localCalendarMode === 'flexible_full' && !wasTimePreSelected && !editingAppId) ? (
                        <div className="space-y-1">
                          <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>
                            {t.choosePeriod}
                          </label>
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { id: 'morning', labelFr: 'Matin', icon: Sun, color: 'amber' },
                              { id: 'evening', labelFr: 'Soir', icon: Moon, color: 'indigo' },
                              { id: 'full', labelFr: 'Journée', icon: LayoutGrid, color: 'emerald' }
                            ].map((item) => {
                              const val = item.labelFr;
                              const isSelected = newApp.time === val;
                              const Icon = item.icon;
                              
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    setIsTimePickerOpen(false);
                                    if (isSelected) {
                                      setPreSelectedPeriod(null);
                                      setNewApp(prev => ({ ...prev, time: _lastManualTime || '' }));
                                    } else {
                                      if (newApp.time && !isUnspecified(newApp.time)) {
                                        setLastManualTime(newApp.time);
                                      }
                                      setNewApp(prev => ({ ...prev, time: val }));
                                    }
                                  }}
                                  className={`flex flex-row items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl border-2 transition-all active:scale-95 cursor-pointer ${
                                    isSelected 
                                    ? (item.color === 'amber' ? 'bg-amber-100 border-amber-300 text-amber-700 shadow-sm' 
                                      : item.color === 'indigo' ? 'bg-indigo-100 border-indigo-300 text-indigo-700 shadow-sm'
                                      : `${odfTheme.softBg} ${odfTheme.cardBorder} ${odfTheme.accentText} shadow-sm`)
                                    : `bg-white/95 ${odfTheme.subBorder} text-slate-600 ${odfTheme.hoverCardBorder}`
                                  }`}
                                >
                                  <Icon size={15} className={isSelected ? (item.color === 'amber' ? 'text-amber-500' : item.color === 'indigo' ? 'text-indigo-500' : odfTheme.accentHighlight) : 'text-slate-400'} />
                                  <span className="text-[11px] font-black uppercase tracking-tight">
                                    {item.id === 'morning' ? t.morning : item.id === 'evening' ? t.evening : t.fullDaySlot}
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ) : null}

                    {!editingAppId && patientProchainRdvItems.length >= 2 && (
                      <div className={`p-3 rounded-2xl ${odfTheme.softBg} border ${odfTheme.subBorder} space-y-2`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[10px] font-black uppercase tracking-wider ${odfTheme.accentText}`}>
                            {t.prochainRdvPlanned.replace('{count}', String(patientProchainRdvItems.length))}
                          </span>
                          <button
                            type="button"
                            onClick={toggleAllProchainRdvItems}
                            className={`text-[10px] font-black uppercase tracking-wider ${odfTheme.accentText} bg-white border ${odfTheme.subBorder} ${odfTheme.hoverCardBorder} px-2.5 py-1 rounded-lg transition-all cursor-pointer active:scale-95`}
                          >
                            {selectedProchainRdvIds.length === patientProchainRdvItems.length
                              ? t.deselectAll
                              : t.selectAll}
                          </button>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {patientProchainRdvItems.map((item, itemIdx) => {
                            const isChecked = selectedProchainRdvIds.includes(item.id);
                            return (
                              <button
                                key={`${item.id || "rdv"}-${itemIdx}`}
                                type="button"
                                onClick={() => toggleProchainRdvItem(item.id)}
                                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer active:scale-[0.99] ${
                                  isChecked
                                    ? `${odfTheme.solidBtnClass} ${odfTheme.cardBorder} shadow-xs`
                                    : `bg-white ${odfTheme.subBorder} text-slate-700 ${odfTheme.hoverCardBorder}`
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-4 h-4 rounded-md flex items-center justify-center border shrink-0 transition-colors ${
                                      isChecked
                                        ? `bg-white ${odfTheme.accentHighlight} border-white`
                                        : 'bg-slate-50 border-slate-300'
                                    }`}
                                  >
                                    {isChecked && <CheckCircle2 size={12} strokeWidth={3} />}
                                  </span>
                                  <span className="text-xs font-bold truncate">
                                    {item.rawText}
                                  </span>
                                </div>
                                {item.teethLabel && (
                                  <span
                                    className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md shrink-0 ${
                                      isChecked
                                        ? 'bg-white/20 text-white'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    {item.teethLabel}
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <label className={`text-[10px] font-black ${odfTheme.accentText} opacity-80 uppercase tracking-widest`}>{t.reason}</label>
                          {selectedReasonSpecialty.specialty && selectedReasonSpecialty.color && (
                            <span
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider shrink-0"
                              style={{
                                backgroundColor: selectedReasonSpecialty.color,
                                color: getReadableContrastText(selectedReasonSpecialty.color),
                              }}
                            >
                              {selectedReasonSpecialty.specialty.label}
                            </span>
                          )}
                        </div>
                        {!editingAppId && patientProchainRdvItems.length === 1 && (
                          <span className={`text-[10px] font-black ${odfTheme.accentText} ${odfTheme.softBg} border ${odfTheme.subBorder} px-2 py-0.5 rounded-md`}>
                            {t.prochainRdv}{patientProchainRdvItems[0].teethLabel ? ` • ${patientProchainRdvItems[0].teethLabel}` : ''}
                          </span>
                        )}
                      </div>
                      <div className="relative group">
                        <input 
                          placeholder={t.motifPlaceholder}
                          value={newApp.reason || ''}
                          onChange={(e) => setNewApp({ ...newApp, reason: e.target.value })}
                          style={
                            selectedReasonSpecialty.color
                              ? { borderColor: selectedReasonSpecialty.color }
                              : undefined
                          }
                          className={`w-full py-2.5 px-3.5 pr-12 bg-white/95 rounded-xl border-2 ${odfTheme.subBorder} font-bold outline-none ${odfTheme.focusBorder} text-sm text-slate-800 transition-colors`}
                        />
                        <div className={`absolute top-1/2 -translate-y-1/2 right-1.5`}>
                          <button
                            type="button"
                            onClick={() => {
                              const next = !showMotifChoices;
                              setShowMotifChoices(next);
                              if (next) {
                                setShowDurationChoices(false);
                                setShowUnspecifiedChoices(false);
                                setShowDoctorChoices(false);
                              }
                            }}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all shadow-sm active:scale-95 border cursor-pointer ${
                              showMotifChoices
                                ? `${odfTheme.solidBtnClass} ${odfTheme.cardBorder}`
                                : `${odfTheme.softBg} ${odfTheme.accentText} ${odfTheme.subBorder} ${odfTheme.hoverSoftBg}`
                            }`}
                          >
                            <ChevronDown size={18} strokeWidth={3} className={`transition-transform duration-300 ${showMotifChoices ? 'rotate-180' : ''}`} />
                          </button>
                        </div>
                      </div>
                    </div>

                    {modalError && (
                      <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-600 rounded-xl text-xs font-bold flex items-center gap-2">
                        <AlertCircle size={15} className="shrink-0" />
                        <span>{modalError}</span>
                      </div>
                    )}
                  </div>

                  <div className={`px-5 py-3 border-t ${odfTheme.subBorder} bg-white/60 backdrop-blur-xs flex gap-3 shrink-0`}>
                    <button 
                      type="button"
                      onClick={() => {
                        setIsAdding(false);
                        setEditingAppId(null);
                        setModalError(null);
                      }}
                      className={`flex-1 py-2.5 bg-white/95 text-slate-700 border ${odfTheme.subBorder} rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-white transition-all cursor-pointer active:scale-95`}
                    >
                      {t.cancel}
                    </button>
                    <button 
                      onClick={() => {
                        let finalTime = newApp.time;
                        let eventType = 'classic';

                        if (!finalTime) {
                          finalTime = getDefaultFallbackTime(startHour, endHour);
                        }

                        const effectivePatientId = newApp.patientId || initialPatient?.id;
                        const effectivePatientName = newApp.patientName || initialPatient?.name;

                        if (!effectivePatientId) {
                          setModalError(t.selectPatientError);
                          return;
                        }

                        const targetDate = newApp.date || toLocalISO(selectedDate || new Date());
                        if (!targetDate) {
                          setModalError(t.selectDateError);
                          return;
                        }

                        const isDuplicate = appointments.some(a => 
                          (!editingAppId || String(a.id) !== String(editingAppId)) &&
                          String(a.patientId) === String(effectivePatientId) && 
                          a.date === targetDate &&
                          a.status !== 'cancelled'
                        );
                        if (isDuplicate) {
                          setModalError(t.duplicateRdvError);
                          return;
                        }

                        const { doctor: resolvedSaveDoctor, error: doctorValidationError } = resolveValidatedAppointmentDoctor({
                          fixedDoctorName: modalDoctorState.fixedDoctorName,
                          selectedDoctor: newApp.doctor,
                          doctorOptions,
                        });
                        if (doctorValidationError) {
                          setModalError(doctorValidationError);
                          return;
                        }

                        setModalError(null);

                        const parsedSaveDuration = Number(newApp.duration);
                        const resolvedSaveDuration = Number.isFinite(parsedSaveDuration) && parsedSaveDuration > 0
                          ? parsedSaveDuration
                          : (isUnspecified(finalTime) ? undefined : (slotDurationMinutes >= 30 ? slotDurationMinutes : 30));

                        if (editingAppId) {
                          const updatedApp: Appointment = {
                            ...newApp,
                            id: editingAppId,
                            patientId: String(effectivePatientId),
                            patientName: effectivePatientName || 'Patient',
                            date: targetDate,
                            time: finalTime,
                            duration: resolvedSaveDuration,
                            doctor: resolvedSaveDoctor as any,
                            reason: newApp.reason || '',
                            status: newApp.status || 'scheduled',
                            extendedProps: {
                              ...(newApp as any).extendedProps,
                              type: eventType,
                              time: finalTime
                            }
                          } as Appointment;
                          setAppointments(prev => prev.map(a => String(a.id) === String(editingAppId) ? updatedApp : a));
                          onUpdateAppointment(updatedApp);
                          setEditingAppId(null);
                        } else {
                          const newId = (typeof crypto !== 'undefined' && crypto.randomUUID) 
                            ? crypto.randomUUID() 
                            : `app-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
                          const newAppointment: Appointment = { 
                            ...newApp, 
                            id: newId,
                            patientId: String(effectivePatientId),
                            patientName: effectivePatientName || 'Patient',
                            date: targetDate,
                            time: finalTime, 
                            duration: resolvedSaveDuration,
                            doctor: resolvedSaveDoctor || undefined,
                            reason: newApp.reason || '',
                            status: 'scheduled',
                            extendedProps: {
                              ...(newApp as any).extendedProps,
                              type: eventType,
                              time: finalTime
                            }
                          } as Appointment;
                          setAppointments(prev => [...prev, newAppointment]);
                          onAddAppointment(newAppointment);
                        }
                        setIsAdding(false);
                        setSelectedSlot(null);
                        // Réinitialiser newApp pour le prochain ajout
                        setNewApp({
                          date: '',
                          time: '',
                          reason: '',
                          duration: undefined,
                          doctor: undefined,
                          diseases: '',
                          status: 'scheduled',
                          patientId: initialPatient?.id,
                          patientName: initialPatient?.name
                        });
                      }}
                      className={`flex-1 py-2.5 ${odfTheme.solidBtnClass} rounded-xl font-black uppercase text-[10px] tracking-widest shadow-xl transition-all active:scale-95 cursor-pointer`}
                    >
                      {t.save}
                    </button>
                  </div>
                </div>







                {/* Side Motif Selection - On the RIGHT */}
                <AnimatePresence>
                  {showMotifChoices && (
                    <motion.div 
                      key="motif-selection-side"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className={`absolute top-0 left-full ml-4 w-[380px] max-w-[calc(100vw-2rem)] max-h-[calc(100vh-var(--app-header-height,74px)-2rem)] overflow-y-auto custom-scrollbar ${themePalette.pageBgClass} backdrop-blur-md border-2 ${odfTheme.cardBorder} rounded-[2rem] p-3.5 shadow-[0_24px_60px_rgba(0,0,0,0.18)] flex flex-col gap-3 pointer-events-auto`}
                      style={{ zIndex: 100, backgroundColor: themePalette.pageBgHex }}
                    >
                      {/* Drag handle for side panel too */}
                      <div 
                        onPointerDown={(e) => dragControls.start(e)}
                        style={{ touchAction: 'none' }}
                        className={`${themePalette.headerBg} text-white px-4 py-3 rounded-2xl shadow-md flex items-center justify-between gap-3 cursor-grab active:cursor-grabbing border border-white/15`}
                      >
                        <div className="flex items-center gap-2.5">
                          <GripHorizontal size={18} className="opacity-70" />
                          <span className="text-xs font-black uppercase tracking-widest">Motif du RDV</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowMotifChoices(false)}
                          className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X size={15} />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2.5">
                        {motifs.map((m, idx) => {
                          const ui = getMotifUI(idx);
                          const Icon = ui.icon;
                          const isSelected = normalizeMotifText(newApp.reason) === normalizeMotifText(m.label);
                          const contrastText = getReadableContrastText(m.color);
                          return (
                            <motion.button 
                              key={`motif-side-${m.id}-${idx}`}
                              type="button"
                              initial={{ opacity: 0, scale: 0.94 }}
                              animate={{ opacity: 1, scale: 1, transition: { delay: idx * 0.015 } }}
                              whileHover={{ scale: 1.02 }}
                              whileTap={{ scale: 0.97 }}
                              onClick={() => {
                                setNewApp({ ...newApp, reason: m.label });
                                setShowMotifChoices(false);
                              }}
                              style={
                                isSelected
                                  ? {
                                      backgroundColor: m.color,
                                      borderColor: m.color,
                                      color: contrastText,
                                    }
                                  : {
                                      borderColor: `${m.color}45`,
                                    }
                              }
                              className={`flex items-center gap-2.5 px-3 py-2.5 rounded-2xl transition-all duration-200 border-2 cursor-pointer text-left ${
                                isSelected 
                                  ? 'shadow-md z-10' 
                                  : 'bg-white/95 text-slate-800 hover:bg-white shadow-sm'
                              }`}
                            >
                              <div
                                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border"
                                style={
                                  isSelected
                                    ? {
                                        backgroundColor: contrastText === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(15,23,42,0.12)',
                                        borderColor: contrastText === '#ffffff' ? 'rgba(255,255,255,0.35)' : 'rgba(15,23,42,0.2)',
                                        color: contrastText,
                                      }
                                    : {
                                        backgroundColor: `${m.color}18`,
                                        borderColor: `${m.color}40`,
                                        color: m.color,
                                      }
                                }
                              >
                                <Icon size={16} />
                              </div>
                              <div className="min-w-0 flex-1">
                                <span className="block text-[11px] font-black uppercase tracking-tight leading-tight break-words">
                                  {m.label}
                                </span>
                                {m.specialtyLabel && (
                                  <span
                                    className="block text-[9px] font-bold truncate mt-0.5"
                                    style={{
                                      color: isSelected
                                        ? contrastText === '#ffffff'
                                          ? 'rgba(255,255,255,0.85)'
                                          : 'rgba(15,23,42,0.75)'
                                        : m.color,
                                    }}
                                  >
                                    {m.specialtyLabel}
                                  </span>
                                )}
                              </div>
                              {isSelected && (
                                <div
                                  className="ms-auto w-5 h-5 rounded-full flex items-center justify-center shrink-0 border"
                                  style={{
                                    backgroundColor: contrastText === '#ffffff' ? 'rgba(255,255,255,0.25)' : 'rgba(15,23,42,0.15)',
                                    borderColor: contrastText === '#ffffff' ? 'rgba(255,255,255,0.4)' : 'rgba(15,23,42,0.25)',
                                    color: contrastText,
                                  }}
                                >
                                  <CheckCircle2 size={11} />
                                </div>
                              )}
                            </motion.button>
                          );
                        })}
                      </div>
                      <motion.button
                        type="button"
                        whileHover={{ scale: 1.01 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => setShowMotifChoices(false)}
                        className={`h-11 bg-white/90 ${odfTheme.accentText} rounded-2xl flex items-center justify-center shadow-sm border ${odfTheme.subBorder} hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 transition-all font-black cursor-pointer`}
                      >
                        <X size={16} className="me-1.5" />
                        <span className="text-[10px] uppercase tracking-widest">
                          Masquer
                        </span>
                      </motion.button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Move Options Modal */}
        <AnimatePresence>
          {showMoveOptions && (
            <div key="move-options-modal-overlay" className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[400] flex items-start justify-center p-4 pt-4 pointer-events-none">
              <motion.div 
                drag
                dragMomentum={false}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                style={{ touchAction: 'none' }}
                className="bg-white/95 backdrop-blur-sm border-2 border-blue-500/20 rounded-[2rem] w-full max-w-sm p-8 space-y-6 shadow-2xl text-center pointer-events-auto h-fit cursor-grab active:cursor-grabbing"
              >
                <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <CalendarIcon className="text-blue-600" size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-800">
                  {showMoveOptions.patientName}
                </h3>
                <p className="text-slate-500 font-medium">
                  Que voulez-vous faire avec ce rendez-vous?
                </p>
                <div className="grid grid-cols-1 gap-3">
                  <button 
                    onClick={() => {
                      const app = showMoveOptions;
                      const updated = { ...app, status: 'confirmed' as const };
                      setAppointments(prev => prev.map(a => String(a.id) === String(app.id) ? updated : a));
                      onUpdateAppointment(updated);
                      setShowMoveOptions(null);
                    }}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg"
                  >
                    {lang === 'ar' ? 'تأكيد الموعد' : (lang === 'en' ? 'Confirm Appointment' : 'Confirmer le rendez-vous')}
                  </button>
                  <button 
                    onClick={() => {
                      setMovingApp(showMoveOptions);
                      setShowMoveOptions(null);
                    }}
                    className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all"
                  >
                    {lang === 'ar' ? 'نقل الموعد' : (lang === 'en' ? 'Move Appointment' : 'Déplacer le rdv')}
                  </button>
                  <button 
                    onClick={() => {
                      const patientName = showMoveOptions.patientName || '';
                      const title = lang === 'ar' ? 'إلغاء الموعد' : (lang === 'en' ? 'Cancel Appointment' : 'Supprimer le RDV');
                      const confirmMsg = lang === 'ar' ? `هل أنت متأكد من رغبتك في إلغاء موعد ${patientName}؟` : (lang === 'en' ? `Are you sure you want to cancel the appointment for ${patientName}?` : `Êtes-vous sûr de vouloir supprimer le rendez-vous de ${patientName} ?`);
                      
                      showConfirm(title, confirmMsg, () => {
                        if (onDeleteAppointment) {
                          const id = showMoveOptions.id;
                          setTimeout(() => onDeleteAppointment(id), 0);
                        }
                        setShowMoveOptions(null);
                      });
                    }}
                    className="w-full py-4 bg-rose-50 text-rose-600 rounded-xl font-bold hover:bg-rose-100 transition-all"
                  >
                    {lang === 'ar' ? 'إلغاء الموعد' : (lang === 'en' ? 'Cancel Appointment' : 'Annuler le rendez-vous')}
                  </button>
                  <button 
                    onClick={() => setShowMoveOptions(null)}
                    className="w-full py-4 bg-slate-50 text-slate-500 rounded-xl font-bold hover:bg-slate-100 transition-all"
                  >
                    {lang === 'ar' ? 'رجوع' : (lang === 'en' ? 'Back' : 'Retour')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Confirm Move Modal */}
        <AnimatePresence>
          {confirmMove && (
            <div key="confirm-move-modal-overlay" className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[500] flex items-start justify-center p-2 sm:p-4 pt-2 sm:pt-4 pointer-events-none">
              <motion.div 
                drag
                dragMomentum={false}
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                style={{ touchAction: 'none' }}
                className="bg-white/95 backdrop-blur-sm border-2 border-emerald-500/20 rounded-[2.5rem] w-full max-w-xs p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.15)] text-center pointer-events-auto h-fit cursor-grab active:cursor-grabbing"
              >
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ArrowRightLeft className="text-emerald-600" size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-800">
                  {lang === 'ar' ? 'تأكيد نقل الموعد' : (lang === 'en' ? 'Confirm Move' : 'Valider le déplacement')}
                </h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  {lang === 'ar'
                    ? `هل أنت متأكد من نقل موعد ${confirmMove.app.patientName}؟`
                    : (lang === 'en'
                      ? `Are you sure you want to move the appointment for ${confirmMove.app.patientName}?`
                      : `Êtes-vous sûr de déplacer le rdv de ${confirmMove.app.patientName} ?`)}
                </p>
                <div className="text-sm font-bold text-blue-600 bg-blue-50 py-3 px-6 rounded-2xl inline-block w-full">
                  <div className="flex flex-col gap-0.5">
                    <span className="uppercase tracking-[0.2em] text-[11px] font-black opacity-40">
                      {getDayNameFromStr(confirmMove.date)}
                    </span>
                    <div className="text-lg font-black flex items-center justify-center gap-2">
                      <bdi>{formatDateWithDashes(confirmMove.date)}</bdi>
                      {confirmMove.time && (
                        <>
                          <span className="opacity-40 font-normal">•</span>
                          <bdi dir="ltr">{confirmMove.time}</bdi>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => {
                      const moveData = { ...confirmMove };
                      const updatedAppointment: Appointment = {
                        ...moveData.app,
                        date: moveData.date,
                        time: moveData.time
                      };
                      setAppointments(prev => prev.map(a => String(a.id) === String(moveData.app.id) ? updatedAppointment : a));
                      onUpdateAppointment(updatedAppointment);
                      setConfirmMove(null);
                      setMovingApp(null);
                    }}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 cursor-pointer"
                  >
                    {lang === 'ar' ? 'نعم، نقل' : (lang === 'en' ? 'Yes, move' : 'Oui, déplacer')}
                  </button>
                  <button 
                    onClick={() => setConfirmMove(null)}
                    className="w-full py-4 bg-slate-50 text-slate-500 rounded-xl font-bold hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    {lang === 'ar' ? 'لا، إلغاء' : (lang === 'en' ? 'No, cancel' : 'Non, annuler')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Modals */}
        <AnimatePresence>
          {confirmAdd && (
            <div className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[500] flex items-center justify-start p-4 sm:pl-8 pointer-events-none">
              <motion.div 
                initial={{ opacity: 0, x: -100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="bg-white/95 backdrop-blur-sm border-2 border-blue-500/20 rounded-[2.5rem] w-full max-w-xs p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.15)] text-center pointer-events-auto h-fit"
              >
                <div className="w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="text-blue-600" size={32} />
                </div>
                <h3 className="text-xl font-black text-slate-800">
                  {lang === 'ar' ? 'تأكيد الموعد' : (lang === 'en' ? 'Confirm Appointment' : 'Valider le rendez-vous')}
                </h3>
                <p className="text-slate-500 font-medium leading-relaxed">
                  {lang === 'ar'
                    ? `تأكيد الموعد للمريض ${confirmAdd.app.patientName}؟`
                    : (lang === 'en'
                      ? `Confirm appointment for ${confirmAdd.app.patientName}?`
                      : `Confirmer le rdv pour ${confirmAdd.app.patientName} ?`)}
                </p>
                <div className="text-sm font-bold text-blue-600 bg-blue-50 py-3 px-6 rounded-2xl inline-block w-full">
                  <div className="flex flex-col gap-0.5">
                    <span className="uppercase tracking-[0.2em] text-[11px] font-black opacity-40">
                      {getDayNameFromStr(confirmAdd.app.date)}
                    </span>
                    <div className="text-lg font-black flex items-center justify-center gap-2">
                      <bdi>{formatDateWithDashes(confirmAdd.app.date)}</bdi>
                      {confirmAdd.app.time && (
                        <>
                          <span className="opacity-40 font-normal">•</span>
                          <bdi dir="ltr">{confirmAdd.app.time}</bdi>
                        </>
                      )}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => {
                      const addData = { ...confirmAdd };
                      
                      // Prevent duplicate for same day
                      const isDuplicate = appointments.some(a => 
                        String(a.patientId) === String(addData.app.patientId) && 
                        a.date === addData.app.date &&
                        a.status !== 'cancelled'
                      );
                      if (isDuplicate) {
                        showConfirm(
                          lang === 'ar' ? 'موعد موجود بالفعل' : (lang === 'en' ? 'Existing Appointment' : 'Rendez-vous existant'),
                          lang === 'ar' ? 'المريض لديه موعد محجوز في هذا اليوم بالفعل.' : (lang === 'en' ? 'Patient already has an appointment on this day.' : 'Le patient a déjà un rendez-vous ce jour-là.'),
                          () => {},
                          'warning',
                          true
                        );
                        setConfirmAdd(null);
                        return;
                      }

                      setTimeout(() => {
                        onAddAppointment({
                          id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                          patientId: addData.app.patientId!,
                          patientName: addData.app.patientName!,
                          date: addData.app.date!,
                          time: addData.app.time!,
                          duration: addData.app.duration,
                          doctor: addData.app.doctor || getDefaultDoctorForModal(addData.app.patientId),
                          reason: addData.app.reason || '',
                          diseases: addData.app.diseases || '',
                          status: 'scheduled'
                        });
                        setConfirmAdd(null);
                      }, 0);
                    }}
                    className="w-full py-4 bg-blue-600 text-white rounded-xl font-bold hover:bg-blue-700 transition-all shadow-lg shadow-blue-100 cursor-pointer"
                  >
                    {lang === 'ar' ? 'نعم، إضافة' : (lang === 'en' ? 'Yes, add' : 'Oui, ajouter')}
                  </button>
                  <button 
                    onClick={() => {
                        setConfirmAdd(null);
                        setIsAdding(true);
                        setShowMotifChoices(false);
                        setShowDurationChoices(false);
                        setShowDoctorChoices(false);
                    }}
                    className="w-full py-4 bg-slate-50 text-slate-500 rounded-xl font-bold hover:bg-slate-100 transition-all cursor-pointer"
                  >
                    {lang === 'ar' ? 'لا، إلغاء' : (lang === 'en' ? 'No, cancel' : 'Non, annuler')}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Long Press Add Appointment Prompt */}
        <AnimatePresence>
          {longPressedSlot && (
            <div key="long-press-slot-modal-overlay" className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[500] flex items-center justify-start p-4 sm:pl-8 pointer-events-none">
              <motion.div 
                initial={{ opacity: 0, x: -100 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -100 }}
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                className="bg-white/95 backdrop-blur-sm border-2 border-emerald-500/20 rounded-[2.5rem] w-full max-w-xs p-8 space-y-6 shadow-[0_20px_50px_rgba(0,0,0,0.15)] text-center pointer-events-auto h-fit"
              >
                <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="text-emerald-600" size={32} />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">
                    {lang === 'ar' ? 'إضافة هذا الموعد؟' : (lang === 'en' ? 'Add this appointment?' : 'Ajouter ce RDV ?')}
                  </h3>
                  <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                    {lang === 'ar' ? 'الوقت المحدد:' : (lang === 'en' ? 'Selected slot:' : 'Créneau sélectionné :')}
                  </p>
                </div>
                
                <div className="text-sm font-bold text-emerald-600 bg-emerald-50 py-3 px-6 rounded-2xl inline-block w-full">
                  <div className="flex flex-col gap-0.5">
                    <span className="uppercase tracking-[0.1em] text-[10px] font-black opacity-60">
                      {getDayNameFromStr(longPressedSlot.date)}
                    </span>
                    <div className="text-lg font-black flex items-center justify-center gap-2">
                      <bdi>{formatDateWithDashes(longPressedSlot.date)}</bdi>
                      {longPressedSlot.time && (
                        <>
                          <span className="opacity-40 font-normal">•</span>
                          <bdi dir="ltr">{longPressedSlot.time}</bdi>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button 
                    onClick={() => {
                      const slotData = { ...longPressedSlot };
                      
                      const p = initialPatientRef.current;
                      if (p && p.id && p.name) {
                        // Prevent duplicate for same day
                        const isDuplicate = appointments.some(a => 
                          String(a.patientId) === String(p.id) && 
                          a.date === slotData.date &&
                          a.status !== 'cancelled'
                        );
                        if (isDuplicate) {
                          showConfirm(
                            lang === 'ar' ? 'موعد موجود بالفعل' : (lang === 'en' ? 'Existing Appointment' : 'Rendez-vous existant'),
                            lang === 'ar' ? 'المريض لديه موعد محجوز في هذا اليوم بالفعل.' : (lang === 'en' ? 'Patient already has an appointment on this day.' : 'Le patient a déjà un rendez-vous ce jour-là.'),
                            () => {},
                            'warning',
                            true
                          );
                          setLongPressedSlot(null);
                          return;
                        }

                        setLongPressedSlot(null);
                        setTimeout(() => {
                          onAddAppointment({
                            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
                            patientId: p.id,
                            patientName: p.name,
                            date: slotData.date,
                            time: slotData.time,
                            duration: undefined,
                            doctor: getDefaultDoctorForModal(p.id),
                            reason: initialReason || '',
                            diseases: '',
                            status: 'scheduled'
                          });
                        }, 0);
                      } else {
                        setTimeout(() => {
                          setNewApp({
                            date: slotData.date,
                            time: slotData.time,
                            patientId: undefined,
                            patientName: undefined,
                            duration: undefined,
                            doctor: getDefaultDoctorForModal(),
                            reason: initialReason || '',
                            status: 'scheduled',
                            diseases: ''
                          });
                          setIsAdding(true);
                          setShowMotifChoices(false);
                          setShowDurationChoices(false);
                          setShowDoctorChoices(false);
                        }, 0);
                      }
                    }}
                    className="w-full py-4 bg-emerald-600 text-white rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                  >
                    Confirmer
                  </button>
                  <button 
                    onClick={() => {
                      setLongPressedSlot(null);
                      if (calendarRef.current) calendarRef.current.getApi().unselect();
                    }}
                    className="w-full py-4 bg-slate-50 text-slate-500 rounded-xl font-bold hover:bg-slate-100 transition-all"
                  >
                    Annuler
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <style>{`
          .fc-highlight {
            background-color: #22c55e !important;
            opacity: 0.4 !important;
            border: 2px solid #16a34a !important;
            z-index: 5 !important;
          }

          .main-calendar-wrapper .fc-timegrid-slot,
          .main-calendar-wrapper .fc-daygrid-day {
            -webkit-touch-callout: none !important;
            -webkit-user-select: none !important;
            user-select: none !important;
          }

          /* Global Classic Styles */
          .classic-scheduler .fc {
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
            --fc-border-color: #dadce0;
            --fc-today-bg-color: transparent;
          }

          .main-calendar-wrapper {
            touch-action: pan-y;
          }

          .classic-scheduler .fc-timegrid-slot-lane {
            min-height: 32px !important;
            border-bottom: 1px solid #dadce0 !important;
          }

          .classic-scheduler .fc-timegrid-slot-lane.fc-timegrid-slot-minor {
            border-bottom-style: dotted !important;
            border-bottom-color: #e8eaed !important;
          }

          /* Google Calendar Header: Pure white background, zero margin, and seamless borders */
          .classic-scheduler .fc-col-header {
            background-color: #ffffff !important;
          }

          /* Masquer l'en-tête de jour et l'axe en vue journalière pour éviter le doublon de date et la case mode scindé */
          .classic-scheduler .fc-timeGridDay-view .fc-col-header,
          .classic-scheduler .fc-timeGridDay-view .fc-scrollgrid-section-header {
            display: none !important;
          }

          .classic-scheduler .fc-col-header-cell {
            background-color: #ffffff !important;
            border-color: #dadce0 !important;
            border-bottom: 1px solid #dadce0 !important;
            vertical-align: top !important;
            padding: 0 !important;
            cursor: default !important;
          }

          .classic-scheduler .fc-col-header-cell-cushion {
            display: block !important;
            width: 100% !important;
            padding: 0 !important;
            text-decoration: none !important;
            cursor: default !important;
          }

          .classic-scheduler .fc-col-header th.fc-timegrid-axis {
            background-color: #ffffff !important;
            border-color: #dadce0 !important;
            border-bottom: 1px solid #dadce0 !important;
            vertical-align: middle !important;
            padding: 0 !important;
            text-align: center !important;
            position: relative !important;
          }

          .classic-scheduler .fc-col-header th.fc-timegrid-axis .fc-timegrid-axis-frame {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            height: 100% !important;
            min-height: 58px !important;
            padding: 4px !important;
          }

          .classic-scheduler .fc-timegrid-axis {
            background-color: #ffffff !important;
            border-color: #dadce0 !important;
          }

          /* Monthly Grid Adjustments */
          .main-calendar-wrapper td.fc-daygrid-day {
            vertical-align: top !important;
          }

          .classic-scheduler .fc-daygrid-day-frame,
          .main-calendar-wrapper .fc-daygrid-day-frame {
            min-height: 100px !important;
            height: 100% !important;
            position: relative !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: flex-start !important;
            padding: 3px 4px !important;
            box-sizing: border-box !important;
          }
          .classic-scheduler .fc-daygrid-body {
            width: 100% !important;
          }

          /* Main Calendar Month View: clean top-left aligned cell container */
          .main-calendar-wrapper .fc-daygrid-day-top {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: flex-start !important;
            width: 100% !important;
            padding: 0 !important;
            margin: 0 !important;
          }

          .main-calendar-wrapper .fc-daygrid-day-number {
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            justify-content: flex-start !important;
            width: 100% !important;
            height: auto !important;
            border-radius: 0 !important;
            padding: 0 !important;
            margin: 0 !important;
            text-decoration: none !important;
            background: transparent !important;
            box-shadow: none !important;
          }

          .classic-scheduler .fc-daygrid-day {
            background-color: #ffffff !important;
          }
          .classic-scheduler .fc-daygrid-day.fc-day-other {
            background-color: #fcfcfc !important;
          }
          /* Mixed Mode Split View Styling */
          .mode-mixed .fc-timegrid-cols table {
            background-image: linear-gradient(to right, transparent 50%, rgba(226, 232, 240, 0.8) 50%, rgba(226, 232, 240, 0.8) 50.5%, transparent 50.5%) !important;
            background-size: 100% 100%;
          }
          
          .mode-mixed .fc-timegrid-col-events {
            margin: 0 !important;
          }

          /* We will use event classNames to position them */
          .event-classic {
            width: 48% !important;
            left: 1% !important;
            border-left: 4px solid #3b82f6 !important;
          }
          .event-flexible {
            width: 48% !important;
            left: 51% !important;
            border-left: 4px solid #f59e0b !important;
          }

          /* Mini Calendar Day Numbers: circular badge style */
          .classic-mini .fc-daygrid-day-number,
          .compact-mini .fc-daygrid-day-number {
            font-size: 12px !important;
            font-weight: 500 !important;
            color: #3c4043 !important;
            width: 28px !important;
            height: 28px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            border-radius: 50% !important;
            transition: all 0.2s !important;
            z-index: 2 !important;
            padding: 0 !important;
            margin: 2px auto !important;
            text-decoration: none !important;
          }

          .classic-mini .fc-day-today .fc-daygrid-day-number,
          .compact-mini .fc-day-today .fc-daygrid-day-number {
            background-color: #1a73e8 !important;
            color: white !important;
            box-shadow: 0 1px 3px rgba(26, 115, 232, 0.4) !important;
          }

          .classic-mini .fc-daygrid-day:hover .fc-daygrid-day-number,
          .compact-mini .fc-daygrid-day:hover .fc-daygrid-day-number {
            background: #f1f3f4;
            color: #202124;
          }

          .classic-mini .fc-day-today:hover .fc-daygrid-day-number,
          .compact-mini .fc-day-today:hover .fc-daygrid-day-number {
            background-color: #1557b0 !important;
            color: white !important;
          }

          .classic-mini .fc-day-other .fc-daygrid-day-number,
          .compact-mini .fc-day-other .fc-daygrid-day-number {
            color: #70757a !important;
            opacity: 0.6;
          }

          /* Friday Highlighting */
          .fc-day-fri {
            background-color: rgba(239, 68, 68, 0.03) !important;
          }
          .fc-day-fri .fc-col-header-cell-cushion {
            color: #ef4444 !important;
          }
          .fc-day-fri .fc-daygrid-day-number {
            color: #ef4444 !important;
            background: transparent !important;
          }

          /* Event Base Reset */
          .classic-event {
            box-shadow: none !important;
          }

          /* Mini Calendar Classic */
          .classic-mini .fc {
            font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
          }

          .classic-mini .fc-toolbar-title {
            font-size: 16px !important;
            font-family: ui-sans-serif, system-ui, sans-serif !important;
            font-weight: 700 !important;
            color: #1e40af !important;
          }

          .classic-mini .fc-button {
            background: transparent !important;
            border: none !important;
            color: #94a3b8 !important;
            padding: 0 !important;
          }

          .classic-mini .fc-daygrid-day-number {
            font-size: 11px !important;
            font-family: ui-sans-serif, system-ui, sans-serif !important;
            color: #475569 !important;
            width: 22px;
            height: 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 1px auto !important;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
          }

          .classic-mini.compact-mini .fc-daygrid-day-frame {
            min-height: 28px;
            height: 28px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 0;
          }

          .classic-mini.compact-mini .fc-daygrid-day-top {
            display: flex !important;
            justify-content: center !important;
            width: 100% !important;
          }

          .classic-mini.compact-mini .fc-scrollgrid-sync-table {
            height: auto !important;
          }

          .mobile-full-mini .fc-daygrid-day-frame {
            min-height: 50px !important;
            height: auto !important;
            padding: 8px !important;
          }
          
          .mobile-full-mini .fc-daygrid-day-number {
            width: 32px !important;
            height: 32px !important;
            font-size: 14px !important;
          }

          .mobile-full-mini .fc-toolbar-title {
            font-size: 20px !important;
          }

          .mobile-full-mini .fc-col-header-cell-cushion {
            font-size: 14px !important;
            font-weight: 800 !important;
          }

          .classic-mini .fc-day-fri .fc-col-header-cell-cushion::after {
            content: 'VENDREDI';
            display: block;
            color: #1e40af;
            font-size: 10px;
            font-weight: 900;
          }
          
          .classic-mini .fc-day-fri .fc-col-header-cell-cushion {
            color: #1e40af !important;
          }

          .classic-mini .fc-daygrid-day.is-selected .fc-daygrid-day-number {
            border: 1px solid #1e40af;
            border-radius: 50%;
            color: #1e40af !important;
          }

          /* Appointment Dots in Mini Calendar */
          .classic-mini .fc-daygrid-day.has-appointment::after {
            content: '';
            display: block;
            width: 3px;
            height: 3px;
            background: #94a3b8;
            border-radius: 50%;
            margin: 0 auto;
          }

          .classic-mini .fc-col-header-cell-cushion {
            font-size: 11px;
            color: #94a3b8;
            text-decoration: none !important;
          }

          /* Google Calendar Redline Now Indicator */
          .fc .fc-now-indicator {
            border-color: #ea4335 !important;
          }
          .fc .fc-now-indicator-line {
            border-color: #ea4335 !important;
            border-top-width: 2px !important;
            z-index: 10 !important;
          }
          .fc .fc-now-indicator-arrow {
            width: 10px !important;
            height: 10px !important;
            border-radius: 50% !important;
            background-color: #ea4335 !important;
            border: none !important;
            margin-top: -5px !important;
            margin-left: -5px !important;
            z-index: 11 !important;
          }

          /* Direct In-Slot Appointment Styling (No nested boxes, no margins, fills cell cleanly) */
          .classic-scheduler .fc-timegrid-col-events,
          .fc-timegrid-col-events {
            margin: 0 !important;
            padding: 0 !important;
            z-index: 4 !important;
          }
          .classic-scheduler .fc-timegrid-slot-lane {
            cursor: pointer !important;
          }
          .classic-scheduler .fc-timegrid-event-harness,
          .fc-timegrid-event-harness {
            left: 0 !important;
            right: 0 !important;
            margin: 0 !important;
            padding: 0 !important;
            width: 100% !important;
          }
          .classic-scheduler .fc-timegrid-event-harness > .fc-timegrid-event,
          .classic-scheduler .fc-timegrid-event,
          .fc-timegrid-event {
            position: absolute !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            width: 100% !important;
            height: 100% !important;
            margin: 0 !important;
            inset: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            padding: 0 !important;
            overflow: hidden !important;
            cursor: pointer !important;
            transition: filter 0.15s ease-out !important;
          }
          .classic-scheduler .fc-timegrid-event .fc-event-main,
          .fc-timegrid-event .fc-event-main {
            padding: 0 !important;
            height: 100% !important;
            width: 100% !important;
            display: flex !important;
            align-items: center !important;
          }
          .classic-event {
            margin: 0 !important;
            padding: 0 !important;
            border: none !important;
            border-radius: 0 !important;
            box-shadow: none !important;
            width: 100% !important;
          }
          .classic-event:hover {
            filter: brightness(0.92);
          }

          /* Direct Colors Filling the Slot with a distinctive clean left edge */
          .border-teal, .classic-event.border-teal {
            background-color: #1a73e8 !important;
            border-left: 4px solid #1557b0 !important;
            color: #ffffff !important;
          }
          .border-emerald, .classic-event.border-emerald {
            background-color: #1e8e3e !important;
            border-left: 4px solid #137333 !important;
            color: #ffffff !important;
          }
          .border-green, .classic-event.border-green {
            background-color: #1e8e3e !important;
            border-left: 4px solid #137333 !important;
            color: #ffffff !important;
          }
          .border-bordeaux, .classic-event.border-bordeaux {
            background-color: #d93025 !important;
            border-left: 4px solid #b31412 !important;
            color: #ffffff !important;
          }
          
          /* Full Calendar Grid Cleanup matching Google Calendar */
          .fc-theme-standard .fc-scrollgrid { border: 1px solid #dadce0 !important; border-top: none !important; border-bottom: none !important; }
          .fc-theme-standard td, .fc-theme-standard th { border-color: #dadce0 !important; }
          
          /* Google Calendar Time Axis & Time Slots Responsive to Configured Duration */
          /* Default (30 min) */
          .classic-scheduler .fc-timegrid-slot-lane,
          .classic-scheduler td.fc-timegrid-slot-lane {
            height: 32px !important;
            min-height: 32px !important;
            border-bottom: 1px dotted #e8eaed !important;
          }
          .classic-scheduler td.fc-timegrid-slot-label {
            height: 32px !important;
            min-height: 32px !important;
            border-right: 1px solid #dadce0 !important;
            background-color: #ffffff !important;
            padding: 0 !important;
            font-size: 11px !important;
            color: #010911 !important;
            font-weight: bold !important;
            border-bottom: none !important;
          }

          /* 15 min: 4 slots per hour */
          .slot-duration-15 .classic-scheduler .fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-15 .fc-timegrid-slot-lane,
          .slot-duration-15 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-15 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane,
          .slot-duration-15 .fc-theme-standard .fc-timegrid-slots tr:not(.fc-timegrid-slot-minor) td.fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-15 .fc-theme-standard .fc-timegrid-slots tr:not(.fc-timegrid-slot-minor) td.fc-timegrid-slot-lane {
            height: 28px !important;
            min-height: 28px !important;
            border-bottom: 1px dotted #e8eaed !important;
          }
          .slot-duration-15 .classic-scheduler td.fc-timegrid-slot-label,
          .classic-scheduler.slot-duration-15 td.fc-timegrid-slot-label {
            height: 28px !important;
            min-height: 28px !important;
            border-bottom: none !important;
          }

          /* 30 min: 2 slots per hour */
          .slot-duration-30 .classic-scheduler .fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-30 .fc-timegrid-slot-lane,
          .slot-duration-30 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-30 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane,
          .slot-duration-30 .fc-theme-standard .fc-timegrid-slots tr:not(.fc-timegrid-slot-minor) td.fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-30 .fc-theme-standard .fc-timegrid-slots tr:not(.fc-timegrid-slot-minor) td.fc-timegrid-slot-lane {
            height: 32px !important;
            min-height: 32px !important;
            border-bottom: 1px dotted #e8eaed !important;
          }
          .slot-duration-30 .classic-scheduler td.fc-timegrid-slot-label,
          .classic-scheduler.slot-duration-30 td.fc-timegrid-slot-label {
            height: 32px !important;
            min-height: 32px !important;
            border-bottom: none !important;
          }

          /* 60 min: 1 complete slot per hour */
          .slot-duration-60 .classic-scheduler .fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-60 .fc-timegrid-slot-lane,
          .slot-duration-60 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane,
          .classic-scheduler.slot-duration-60 .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane {
            height: 48px !important;
            min-height: 48px !important;
            border-bottom: 1px solid #dadce0 !important;
          }
          .slot-duration-60 .classic-scheduler td.fc-timegrid-slot-label,
          .classic-scheduler.slot-duration-60 td.fc-timegrid-slot-label {
            height: 48px !important;
            min-height: 48px !important;
            border-bottom: 1px solid #dadce0 !important;
          }

          /* Solid hour separators - Only the final slot of the hour has a solid line */
          .classic-scheduler .fc-timegrid-slot-lane.slot-hour-end,
          .classic-scheduler .fc-timegrid-slots td.fc-timegrid-slot-lane.slot-hour-end,
          .fc-theme-standard .fc-timegrid-slots tr td.fc-timegrid-slot-lane.slot-hour-end {
            border-bottom: 1px solid #dadce0 !important;
          }

          .classic-scheduler td.fc-timegrid-slot-label.slot-hour-end {
            border-bottom: 1px solid #dadce0 !important;
          }

          /* Center time label vertically in the full undivided 1-hour block */
          .classic-scheduler td.fc-timegrid-slot-label:not(.fc-timegrid-slot-minor) .fc-timegrid-slot-label-frame {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            position: relative !important;
            z-index: 2 !important;
            overflow: visible !important;
          }

          .classic-scheduler .fc-timegrid-slot-label-cushion {
            display: inline-block !important;
            white-space: nowrap !important;
            padding: 0 4px !important;
            color: #010911 !important;
            font-weight: bold !important;
            font-size: 11px !important;
          }

          .classic-scheduler .fc-col-header th.fc-timegrid-axis {
            border-bottom: 1px solid #dadce0 !important;
            border-right: 1px solid #dadce0 !important;
            background-color: #ffffff !important;
            padding: 0 !important;
          }
          .fc .fc-col-header-cell-cushion { color: #70757a !important; font-size: 11px !important; font-weight: 500 !important; text-transform: uppercase; padding: 0 !important; text-decoration: none !important; }
          
          /* All day slot style */
          .fc-timegrid-all-day { background: white !important; border-bottom: 1px solid #dadce0 !important; }
          .fc-day-today { background-color: transparent !important; }
          
          /* Mini Calendar Refinement */
          .mini-calendar-gstyle .fc-toolbar-title { font-size: 14px !important; font-weight: 500 !important; color: #3c4043 !important; }
          .mini-calendar-gstyle .fc-col-header-cell-cushion { font-size: 10px !important; }
          .mini-calendar-gstyle .fc-daygrid-day-number { width: 24px !important; height: 24px !important; font-size: 12px !important; border-radius: 50% !important; display: flex !important; align-items: center; justify-content: center; margin: 2px auto !important; }
          .mini-calendar-gstyle .fc-day-today .fc-daygrid-day-number { background-color: #1a73e8 !important; color: white !important; }
          
          .fc .fc-highlight { background: rgba(26, 115, 232, 0.1) !important; }

          /* selected element precise highlight */
          .move-target-bg-highlight {
            border: 2px solid #10b981 !important;
            border-radius: 4px;
            z-index: 10;
          }

          @keyframes movePreviewPulse {
            0% { opacity: 1; transform: scale(1); }
            50% { opacity: 0.7; transform: scale(0.98); }
            100% { opacity: 1; transform: scale(1); }
          }

          .move-preview-pulse {
            animation: movePreviewPulse 2s infinite ease-in-out;
          }

          /* Google Calendar style slim scrollbar & smooth scrolling */
          .classic-scheduler .fc-scrollgrid-section-header .fc-scroller {
            overflow: hidden !important;
          }
          .classic-scheduler .fc-scrollgrid-section-body .fc-scroller,
          .classic-scheduler .fc-scroller-liquid-absolute {
            overflow-y: auto !important;
            overflow-x: hidden !important;
            -webkit-overflow-scrolling: touch !important;
            touch-action: pan-y !important;
            overscroll-behavior-y: auto !important;
            scrollbar-width: thin !important;
            scrollbar-color: #cbd5e1 transparent !important;
          }
          .classic-scheduler .fc-timegrid-body,
          .classic-scheduler .fc-timegrid-slots,
          .classic-scheduler .fc-timegrid-slot-lane,
          .classic-scheduler .fc-timegrid-cols,
          .classic-scheduler .fc-scrollgrid-sync-table {
            touch-action: pan-y !important;
          }
          .classic-scheduler .fc-scrollgrid-section-body .fc-scroller::-webkit-scrollbar,
          .classic-scheduler .fc-scroller-liquid-absolute::-webkit-scrollbar,
          .classic-scheduler .fc-scroller::-webkit-scrollbar {
            display: block !important;
            width: 7px !important;
            background: transparent !important;
          }
          .classic-scheduler .fc-scrollgrid-section-body .fc-scroller::-webkit-scrollbar-thumb,
          .classic-scheduler .fc-scroller-liquid-absolute::-webkit-scrollbar-thumb,
          .classic-scheduler .fc-scroller::-webkit-scrollbar-thumb {
            display: block !important;
            background-color: #cbd5e1 !important;
            border-radius: 9999px !important;
          }
          .classic-scheduler .fc-scrollgrid-section-body .fc-scroller::-webkit-scrollbar-thumb:hover,
          .classic-scheduler .fc-scroller-liquid-absolute::-webkit-scrollbar-thumb:hover,
          .classic-scheduler .fc-scroller::-webkit-scrollbar-thumb:hover {
            background-color: #94a3b8 !important;
          }
          
          .classic-scheduler .fc-theme-standard td, 
          .classic-scheduler .fc-theme-standard th {
            border-color: #dadce0 !important;
          }
          .fc .fc-highlight {
            background: rgba(59, 130, 246, 0.1) !important;
            border: 2px solid #3b82f6 !important;
            box-shadow: 0 0 10px rgba(59, 130, 246, 0.2);
            z-index: 5;
          }

          .fc-timegrid-slot.is-selected-slot {
            background: rgba(59, 130, 246, 0.05) !important;
            border: 1px solid #3b82f6 !important;
          }
        `}</style>
      {/* Context Menu Overlay */}
      <AnimatePresence>
        {contextMenu && (
          <div key="context-menu-wrapper" className="contents">
            <div 
              key="context-menu-overlay"
              className="fixed inset-0 z-[1000]" 
              onClick={() => setContextMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setContextMenu(null);
              }}
            />
            <motion.div
              key="context-menu-modal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              className="fixed z-[1001] bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 min-w-[220px] overflow-hidden"
              style={{ 
                top: Math.max(16, Math.min(contextMenu.y || 0, window.innerHeight - 360)), 
                left: Math.max(16, Math.min(contextMenu.x || 0, window.innerWidth - 240)),
                right: undefined
              }}
            >
              <div key="context-menu-header" className="px-3 py-2 border-b border-slate-50 mb-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                  {lang === 'ar' ? 'خيارات الموعد' : (lang === 'en' ? 'Appointment Options' : 'Options du RDV')}
                </p>
                <p className="text-xs font-black text-slate-700 truncate">
                  {contextMenu.app.patientName}
                </p>
              </div>
              {onSelectPatient && contextMenu.app.patientId && (
                <>
                  <button
                    key="action-open-dossier"
                    type="button"
                    onClick={() => handleContextAction('open_dossier')}
                    className="w-full h-11 flex items-center gap-3 px-3 hover:bg-teal-50 text-teal-700 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-lg bg-teal-100 flex items-center justify-center shrink-0">
                      <FolderOpen size={16} />
                    </div>
                    <span>Ouvrir le dossier</span>
                  </button>
                  <div className="my-1 border-t border-slate-100" />
                </>
              )}
              <button
                key="action-edit"
                onClick={() => handleContextAction('edit')}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-indigo-50 text-indigo-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center shrink-0">
                  <Edit2 size={16} />
                </div>
                <span>{lang === 'ar' ? 'تعديل' : (lang === 'en' ? 'Edit' : 'Modifier')}</span>
              </button>
              <button
                key="action-move"
                onClick={() => handleContextAction('move')}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-blue-50 text-blue-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                  <ArrowRightLeft size={16} />
                </div>
                <span>{lang === 'ar' ? 'نقل الموعد' : (lang === 'en' ? 'Move' : 'Déplacer')}</span>
              </button>
              <button
                key="action-confirm"
                onClick={() => handleContextAction('confirm')}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-emerald-50 text-emerald-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center shrink-0">
                  <CheckCircle2 size={16} />
                </div>
                <span>{lang === 'ar' ? 'تأكيد' : (lang === 'en' ? 'Confirm' : 'Confirmer')}</span>
              </button>
              <button
                key="action-cancel"
                onClick={() => handleContextAction('cancel')}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-amber-50 text-amber-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center shrink-0">
                  <AlertCircle size={16} />
                </div>
                <span>{lang === 'ar' ? 'إلغاء الموعد' : (lang === 'en' ? 'Cancel Appointment' : 'Annuler le RDV')}</span>
              </button>
              <button
                key="action-delete"
                onClick={() => handleContextAction('delete')}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-rose-50 text-rose-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                  <Trash2 size={16} />
                </div>
                <span>{lang === 'ar' ? 'حذف نهائياً' : (lang === 'en' ? 'Delete Permanently' : 'Supprimer Définitivement')}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Current Slot Context Menu */}
      <AnimatePresence>
        {slotContextMenu && (
          <div key="slot-context-menu-wrapper" className="contents">
            <div 
              key="slot-context-overlay"
              className="fixed inset-0 z-[1000]" 
              onClick={() => setSlotContextMenu(null)}
              onContextMenu={(e) => {
                e.preventDefault();
                setSlotContextMenu(null);
              }}
            />
            <motion.div
              key="slot-context-modal"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              dir={lang === 'ar' ? 'rtl' : 'ltr'}
              className="fixed z-[1001] bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 min-w-[200px] overflow-hidden"
              style={{ 
                top: Math.min(slotContextMenu.y || 0, window.innerHeight - 150), 
                left: Math.max(16, Math.min(slotContextMenu.x || 0, window.innerWidth - 220)),
                right: undefined
              }}
            >
              <div key="slot-context-header" className="px-3 py-2 border-b border-slate-50 mb-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">
                  {lang === 'ar' ? 'خيارات' : (lang === 'en' ? 'Options' : 'Options')}
                </p>
                <p className="text-xs font-black text-slate-700 truncate">
                  {formatDateWithDashes(slotContextMenu.date)} {slotContextMenu.time && `- ${slotContextMenu.time}`}
                </p>
              </div>
              <button
                key="action-add-appt"
                onClick={() => {
                  setNewApp({
                    date: slotContextMenu.date,
                    time: slotContextMenu.time || '',
                    reason: '',
                    duration: undefined,
                    doctor: getDefaultDoctorForModal(initialPatient?.id),
                    patientId: initialPatient?.id,
                    patientName: initialPatient?.name,
                    status: 'scheduled',
                    diseases: ''
                  });
                  setIsAdding(true);
                  setShowMotifChoices(true);
                  setShowDurationChoices(true);
                  setSlotContextMenu(null);
                }}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-blue-50 text-blue-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-blue-100 flex items-center justify-center shrink-0">
                  <Plus size={16} />
                </div>
                <span>{lang === 'ar' ? 'إضافة موعد' : (lang === 'en' ? 'Add Appointment' : 'Ajouter un RDV')}</span>
              </button>
              <button
                key="action-cancel-slot"
                onClick={() => {
                  setSlotContextMenu(null);
                }}
                className="w-full h-11 flex items-center gap-3 px-3 hover:bg-rose-50 text-rose-600 rounded-xl transition-all font-bold text-sm text-start cursor-pointer"
              >
                <div className="w-8 h-8 rounded-lg bg-rose-100 flex items-center justify-center shrink-0">
                  <X size={16} />
                </div>
                <span>{lang === 'ar' ? 'إلغاء' : (lang === 'en' ? 'Cancel' : 'Annuler')}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        title={confirmDialog.title}
        message={confirmDialog.message}
        onConfirm={confirmDialog.onConfirm}
        onCancel={() => setConfirmDialog(prev => ({ ...prev, isOpen: false }))}
        lang={lang}
        type={confirmDialog.type}
        isAlert={confirmDialog.isAlert}
      />
    </div>
  );
};

export default CalendarView;
