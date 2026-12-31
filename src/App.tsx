import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { 
  Users, 
  UserPlus, 
  LayoutDashboard, 
  Phone, 
  PhoneOutgoing,
  Smartphone,
  DollarSign, 
  Calendar, 
  CheckCircle,
  CheckCircle2, 
  AlertCircle,
  AlertTriangle,
  Info,
  Bell,
  Globe,
  Send,
  CreditCard,
  Loader2,
  Home,
  Menu,
  X,
  Copy,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  BellRing,
  FileText,
  History,
  User,
  Wand2,
  ArrowLeft,
  Volume2,
  VolumeX,
  MessageCircle,
  Cloud,
  Layers,
  Eraser,
  UserCheck,
  RefreshCw,
  Database,
  HardDrive,
  Clock,
  LayoutGrid,
  Pencil,
  Edit2,
  Plus,
  Check,
  Filter,
  Search,
  Settings,
  SlidersHorizontal,
  MapPin,
  Activity,
  Brain,
  Package,
  FlaskConical,
  GlassWater,
  Trash2,
  LogOut,
  Power,
  ArrowRight,
  Link,
  Stethoscope,
  Pill,
  Sparkles,
  ClipboardList,
  UserRound,
  MessageSquare,
  Save,
  Printer,
  ExternalLink,
  Tablet,
  Monitor,
  Link as _LinkIcon,
  UserCog,
  Building2,
  PhoneCall,
  QrCode,
  Wifi,
  PlusCircle,
  Layout,
  FileQuestion,
  FileCheck,
  Wallet,
  Receipt,
  UserMinus,
  FileEdit,
  Camera,
  Images,
  Upload,
  TrendingUp,
  TrendingDown,
  Terminal,
  Mic,
  MicOff,
  Play,
  Pause,
  SkipForward,
  SkipBack,
  BookOpen,
  Maximize,
  Minimize,
  Minus,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  Square,
  Eye,
  EyeOff,
  Lock,
  KeyRound,
  Radio,
  Smile,
  Rows3
} from "lucide-react";
import { printElement, previewPrintElement } from "./lib/printUtils";
import { motion, AnimatePresence } from "motion/react";
import { io, Socket } from "socket.io-client";
import { QRCodeSVG } from "qrcode.react";
import * as logic from "./logic";
import {
  isLegacyDefaultPrincipalName,
  reconcileClientDoctorCollections,
  resolveOrphanedPrincipalDoctorTarget,
} from "./lib/legacyPrincipalDoctorMigration";
import { getTranslation } from "./lib/translations";
import standardMaleAvatar from "./assets/images/standard_male_avatar_1796294994217.jpg";
import standardFemaleAvatar from "./assets/images/standard_female_avatar_1796294993833.jpg";
import dentalChairHero from "./assets/images/dental_chair_hero_clean.png";
import standingDentistHeroClean from "./assets/images/standing_dentist_hero_clean.png";
import nurseReceptionHeroClean from "./assets/images/nurse_reception_hero_clean.png";
import PatientDossier from "./components/PatientDossier";
import NurseDashboard from "./components/NurseDashboard";
import CalendarView from "./components/CalendarView";
import PatientRegistrationForm from "./components/PatientRegistrationForm";
import WaitingRoomTable, { PatientAvatar } from "./components/WaitingRoomTable";
import HomeDashboardView from "./components/HomeDashboardView";
import homeWaitingIcon from "./assets/images/home_waiting_icon_1798288294883.jpg";
import homeAgendaIcon from "./assets/images/home_agenda_icon_1798473351863.jpg";
import HomeBellIcon from "./components/ui/HomeBellIcon";
import { countRemindersTodayOnly, getLocalDateKey } from "./lib/reminderBellHelpers";
import QuranAudioWidget from "./components/QuranAudioWidget";
import AudioStudioPanel from "./components/AudioStudioPanel";
import { PersonInChairIcon } from "./components/dossier/DossierHelpers";
import TreatmentSettingsModal from "./components/TreatmentSettingsModal";
import { Patient as DossierPatient, Treatment, PatientPhoto, UserAccount, DoctorAccount, Appointment, ODFDossierData } from "./types";
import { COMMON_DISEASES, COMMON_DENTAL_ACTS, DENTAL_ACT_PROTOCOLS, DENTAL_ACT_SUB_OPTIONS, DEFAULT_QUICK_PRICES, SubAct } from './constants';
import ConfirmDialog from './components/ui/ConfirmDialog';

import DisplaySettingsModal from './components/DisplaySettingsModal';
import StorageStatsModal from './components/StorageStatsModal';
import SystemLogsModal from './components/SystemLogsModal';
import { buildWaitingSimulationOdfData } from './data/simulationOdfData';
import { buildSimulationDentalData } from './data/simulationDentalData';
import { resetSimulationPrescriptions } from './data/simulationPrescriptions';
import { getSimulationPatientPhotoUrl } from './data/simulationPortraits';
import GoogleSettingsModal from './components/GoogleSettingsModal';
import FirebaseSettingsModal from './components/FirebaseSettingsModal';
import ClinicSettingsModal from './components/ClinicSettingsModal';
import UnifiedSettingsModal from './components/UnifiedSettingsModal';
import ClinicChargesModal from './components/ClinicChargesModal';
import ConsommablesModal from './components/ConsommablesModal';
import RemindersModal, { ClinicReminder, ReminderAlertPopup, getReminderTimestamp } from './components/RemindersModal';
import PrintableDocumentSettingsModal from './components/dossier/PrintableDocumentSettingsModal';
import { PrintableDocumentsModule } from './components/PrintableDocumentsModule';
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, doc, onSnapshot } from 'firebase/firestore';
import DoctorVideoScreen from "./components/DoctorVideoScreen";
import FinancialCalendarView from "./components/FinancialCalendarView";
import { useAuth, SIMULATION_DOCTORS } from "./context/AuthContext";
import { usePatients } from "./context/PatientsContext";
import { useWaitingRoom } from "./context/WaitingRoomContext";
import { useAppointments } from "./context/AppointmentsContext";
import { useNurse } from "./context/NurseContext";
import { useTreatments } from "./context/TreatmentsContext";
import { usePrescriptions } from "./context/PrescriptionsContext";
import { useSettings, useCurrency, APP_THEME_PALETTES, normalizeAppColorTheme, AppColorTheme, getThemePrimaryHex } from "./context/SettingsContext";
import { useQuranAudio, RECITERS, RADIO_STATIONS } from "./context/QuranAudioContext";
import { QURAN_SURAHS } from "./lib/quranData";
import { useSanedDz } from "./context/SanedDzContext";
import { unlockGlobalAudio, playReminderAlarmSound } from "./lib/audio";
import { getApiBaseUrl } from "./lib/apiConfig";
import { IntercomChat, ChatTarget } from "./components/IntercomChat";
import ClassicDeskPhoneIcon from "./components/ui/ClassicDeskPhoneIcon";
import {
  PROTHESE_SUB_FILTER_OPTIONS,
  ProtheseSubFilter,
  countPatientsByProtheseSubFilter,
  hasPatientProtheseSubFilter,
  matchesProtheseSubFilter,
} from "./lib/protheseFilterHelper";
import { isStaticWebWithoutServer } from "./lib/staticWebFallback";

declare global {
  interface Window {
    google: any;
  }
}

/**
 * Compresses an image client-side to a maximum width maintaining aspect ratio and quality.
 * Converts to jpeg for best file footprint.
 */
const compressImage = (dataUrl: string, maxWidth = 1920, quality = 0.75): Promise<string> => {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = dataUrl;
    img.onload = () => {
      let width = img.width;
      let height = img.height;

      if (width > maxWidth) {
        height = Math.round((height * maxWidth) / width);
        width = maxWidth;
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
      const compressedDataUrl = canvas.toDataURL("image/jpeg", quality);
      resolve(compressedDataUrl);
    };
    img.onerror = (err) => {
      reject(err);
    };
  });
};

interface ClinicFinancialReportPanelProps {
  treatments: any[];
  customExpenses: any[];
  setCustomExpenses: React.Dispatch<React.SetStateAction<any[]>>;
  recetteQuery?: string;
}

const ClinicFinancialReportPanel: React.FC<ClinicFinancialReportPanelProps> = ({
  treatments,
  customExpenses,
  setCustomExpenses,
  recetteQuery = ""
}) => {
  const activeLang =
    typeof document !== "undefined" && document.documentElement.dir === "rtl"
      ? "ar"
      : "fr";
  const currency = useCurrency(activeLang);
  const [newLabel, setNewLabel] = useState("");
  const [newAmount, setNewAmount] = useState("");

  const totalPaid = treatments.reduce((sum, t) => sum + (t.paid || 0), 0);
  const totalPatientDebt = treatments.reduce((sum, t) => sum + Math.max(0, (t.price || 0) - (t.paid || 0)), 0);
  
  let totalLabCost = 0;
  treatments.forEach(t => {
    const fin = t.protheseTotaleData?.financial || t.bridgeData?.financial;
    if (fin) {
      totalLabCost += fin.labCost || 0;
    }
  });

  const totalOtherExpenses = customExpenses.reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
  const totalCharges = totalLabCost + totalOtherExpenses;
  const netIncome = totalPaid - totalCharges;

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newAmount) return;
    const expense = {
      id: String(Date.now()),
      label: newLabel.trim(),
      amount: Number(newAmount),
      date: new Date().toLocaleDateString('fr-FR')
    };
    setCustomExpenses(prev => [...prev, expense]);
    setNewLabel("");
    setNewAmount("");
  };

  const handleDeleteExpense = (id: string) => {
    setCustomExpenses(prev => prev.filter(item => item.id !== id));
  };

  // Percent profit margin
  const marginPercent = totalPaid > 0 ? Math.round((netIncome / totalPaid) * 100) : 100;

    const tokens = recetteQuery.trim().toLowerCase().split(/\s+/);
    let filterToday = false;
    let filterMonth: number | null = null;
    let filterOdf = false;

    if (recetteQuery) {
      for (const tok of tokens) {
        if (tok === 'j' || tok === 'today' || tok === "aujourd'hui" || tok === 'aujourdhui' || tok === 'اليوم') {
          filterToday = true;
        } else {
          const mMatch = tok.match(/^m(\d{1,2})$/);
          if (mMatch) {
            const m = parseInt(mMatch[1], 10);
            if (m >= 1 && m <= 12) {
              filterMonth = m;
            }
          } else if (['odf', 'ortho', 'orthodontie', 'تقويم'].includes(tok)) {
            filterOdf = true;
          }
        }
      }
    }

    return (
      <div className="space-y-6">
        {/* Visual Header / Welcome info */}
        <div className="bg-gradient-to-r from-emerald-800 to-teal-900 text-white rounded-2xl p-5 shadow-inner">
          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-200">Aperçu Comptable</p>
          <h3 className="text-xl font-bold tracking-tight">Rapport Financier de la Clinique</h3>
          {recetteQuery && (filterToday || filterMonth !== null || filterOdf) ? (
            <div className="flex flex-wrap items-center gap-1.5 mt-2 text-left">
              <span className="text-[10px] text-emerald-200 font-bold mr-1">Filtres actifs :</span>
              {filterToday && (
                <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-500/30 text-emerald-100 rounded-md border border-emerald-400/20 uppercase tracking-wider">
                  Aujourd'hui (j)
                </span>
              )}
              {filterMonth !== null && (
                <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-500/30 text-emerald-100 rounded-md border border-emerald-400/20 uppercase tracking-wider">
                  Mois {filterMonth} (m{filterMonth})
                </span>
              )}
              {filterOdf && (
                <span className="px-2 py-0.5 text-[9px] font-black bg-emerald-500/30 text-emerald-100 rounded-md border border-emerald-400/20 uppercase tracking-wider">
                  Orthodontie (ODF)
                </span>
              )}
            </div>
          ) : (
            <p className="text-[11px] text-emerald-100/80 mt-1">Calculé en temps réel à partir de tous les soins et règlements enregistrés.</p>
          )}
        </div>

      {/* Grid values */}
      <div className="grid grid-cols-2 gap-4">
        {/* Recettes */}
        <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-emerald-700">
            <span className="text-xs font-bold uppercase tracking-wide">Recettes Encaissées</span>
            <TrendingUp size={16} />
          </div>
          <div className="mt-2">
            <p className="text-lg font-black text-emerald-950 font-mono">{(totalPaid || 0).toLocaleString()} {currency}</p>
            <p className="text-[10px] text-emerald-600/80 mt-0.5">Total payé par les patients</p>
          </div>
        </div>

        {/* Charges */}
        <div className="bg-rose-50 rounded-2xl p-4 border border-rose-100 flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-bold uppercase tracking-wide">Charges Totales</span>
            <TrendingDown size={16} />
          </div>
          <div className="mt-2 text-left">
            <p className="text-lg font-black text-rose-950 font-mono">{(totalCharges || 0).toLocaleString()} {currency}</p>
            <p className="text-[10px] text-rose-600/80 mt-0.5">Labo ({(totalLabCost || 0).toLocaleString()} {currency}) + Administratives</p>
          </div>
        </div>

        {/* Bénéfice Net */}
        <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100 flex flex-col justify-between col-span-2">
          <div className="flex items-center justify-between text-blue-700">
            <span className="text-xs font-bold uppercase tracking-wide">Bénéfice Net Réel</span>
            <Activity size={16} />
          </div>
          <div className="mt-2 flex items-baseline justify-between flex-wrap gap-2 text-left">
            <div>
              <p className={`text-2xl font-black font-mono ${netIncome >= 0 ? "text-blue-950" : "text-rose-700"}`}>
                {(netIncome || 0).toLocaleString()} {currency}
              </p>
              <p className="text-[10px] text-blue-600/80 mt-0.5">Recettes nettes d'exploitation</p>
            </div>
            {totalPaid > 0 && (
              <span className={`px-2 py-0.5 text-xs font-black rounded-lg ${netIncome >= 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                Marge : {marginPercent}%
              </span>
            )}
          </div>

          {/* Mini progress bar visual */}
          {totalPaid > 0 && (
            <div className="w-full bg-blue-100 h-1.5 rounded-full overflow-hidden mt-3">
              <div 
                className="bg-emerald-600 h-full rounded-full transition-all duration-500" 
                style={{ width: `${Math.min(100, Math.max(0, marginPercent))}%` }}
              />
            </div>
          )}
        </div>

        {/* Patients Debt */}
        <div className="bg-amber-50 rounded-2xl p-4 border border-amber-100 flex flex-col justify-between col-span-2">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-bold uppercase tracking-wide">Dette Patients (Reste à encaisser)</span>
            <AlertTriangle size={16} />
          </div>
          <div className="mt-2">
            <p className="text-lg font-black text-amber-950 font-mono">{(totalPatientDebt || 0).toLocaleString()} {currency}</p>
            <p className="text-[10px] text-amber-600/80 mt-0.5">Montant cumulé restant dû par les patients</p>
          </div>
        </div>
      </div>

      {/* Other clinic administrative expenses manager */}
      <div className="border border-slate-200/60 rounded-3xl p-5 bg-white shadow-sm space-y-4">
        <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
          <CreditCard size={14} className="text-slate-500" />
          <span>Autres Charges Générales</span>
        </h4>

        {/* Expenses logger form */}
        <form onSubmit={handleAddExpense} className="flex gap-2">
          <input
            type="text"
            required
            placeholder="Ex : Loyer, Électricité, Salaires..."
            value={newLabel}
            onChange={e => setNewLabel(e.target.value)}
            className="flex-1 min-w-0 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-400 placeholder:text-slate-400 text-slate-800"
          />
          <input
            type="number"
            required
            placeholder={`Montant (${currency})`}
            value={newAmount}
            onChange={e => setNewAmount(e.target.value)}
            className="w-28 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl text-xs font-semibold focus:outline-none focus:border-slate-400 text-slate-800"
          />
          <button
            type="submit"
            className="px-3.5 py-1.5 bg-slate-800 hover:bg-black text-white text-xs font-black uppercase rounded-xl transition-colors cursor-pointer shrink-0"
          >
            Ajouter
          </button>
        </form>

        {/* Expenses List */}
        <div className="space-y-1.5 max-h-[150px] overflow-y-auto custom-scrollbar pr-1">
          {customExpenses.length === 0 ? (
            <p className="text-[10px] font-bold text-center text-slate-400 py-4 uppercase tracking-wider">
              Aucune autre charge enregistrée
            </p>
          ) : (
            customExpenses.map((exp, expIdx) => (
              <div 
                key={`${exp.id || "exp"}-${expIdx}`} 
                className="flex items-center justify-between p-2 bg-slate-50 rounded-xl hover:bg-slate-100/80 transition-colors border border-slate-100"
              >
                <div className="text-left">
                  <p className="text-xs font-bold text-slate-800 truncate max-w-[150px]">{exp.label}</p>
                  <p className="text-[9px] font-medium text-slate-400">{exp.date}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-mono font-black text-slate-800">
                    {Number(exp.amount).toLocaleString()} {currency}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDeleteExpense(exp.id)}
                    className="p-1 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors cursor-pointer animate-fade-in"
                    title="Supprimer cette charge"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Parses shorthand date triggers such as:
 * - j1 (and a space): day 1 of the current month and current year
 * - m8 (and a space): month 8 of the current year
 * - a2026 (and a space): year 2026
 */
const parseShortcutDate = (input: string): string | null => {
  const clean = input.replace(/^\s+/, "");
  const now = new Date();
  const currentMonthNum = now.getMonth() + 1; // 1 to 12
  const currentYearNum = now.getFullYear();

  // j (and a space) -> today (aujourd'hui)
  if (clean.toLowerCase() === "j " || /^j\s+$/i.test(clean)) {
    const day = now.getDate();
    return `${day}/${currentMonthNum}/${currentYearNum}`;
  }

  // j1 to j31
  const jMatch = clean.match(/^j(\d{1,2})\s+$/i);
  if (jMatch) {
    const day = parseInt(jMatch[1], 10);
    if (day >= 1 && day <= 31) {
      return `${day}/${currentMonthNum}/${currentYearNum}`;
    }
  }

  // m1 to m12
  const mMatch = clean.match(/^m(\d{1,2})\s+$/i);
  if (mMatch) {
    const month = parseInt(mMatch[1], 10);
    if (month >= 1 && month <= 12) {
      return `${month}/${currentYearNum}`;
    }
  }

  // a2000 to a2099 (or any 4-digit year)
  const aMatch = clean.match(/^a(\d{4})\s+$/i);
  if (aMatch) {
    const year = parseInt(aMatch[1], 10);
    if (year >= 1000 && year <= 9999) {
      return `${year} `; // with a space to trigger Pattern 3
    }
  }

  return null;
};

/**
 * Advanced matching for names, IDs, and phone numbers in any common configuration (local, international).
 * Also supports date-based filtering for patients worked on/scheduled on a design date, month, or year.
 */
const matchPatientWithQuery = (
  p: any, 
  query: string,
  treatmentsList?: any[],
  appointmentsList?: any[]
): boolean => {
  if (!query) return false;
  
  // Clean query for date analysis: preserve leading/trailing whitespaces but remove extreme edge cases
  const ltrimmedQuery = query.replace(/^\s+/, "");

  // Parse date values helper (safeguarding UTC timezone shift issues)
  const parseDateHelper = (dVal: any): { day: number; month: number; year: number } | null => {
    if (!dVal) return null;
    try {
      if (typeof dVal === 'number') {
        const d = new Date(dVal);
        if (!isNaN(d.getTime())) {
          return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
        }
        return null;
      }
      const s = String(dVal).trim();
      if (!s) return null;
      const m1 = s.match(/^(\d{4})[^\d](\d{2})[^\d](\d{2})/);
      if (m1) {
        return { year: parseInt(m1[1], 10), month: parseInt(m1[2], 10), day: parseInt(m1[3], 10) };
      }
      const m2 = s.match(/^(\d{1,2})[^\d](\d{1,2})[^\d](\d{4})/);
      if (m2) {
        return { day: parseInt(m2[1], 10), month: parseInt(m2[2], 10), year: parseInt(m2[3], 10) };
      }
      const d = new Date(dVal);
      if (!isNaN(d.getTime())) {
        if (s.includes('T') || s.endsWith('Z')) {
          return { day: d.getUTCDate(), month: d.getUTCMonth() + 1, year: d.getUTCFullYear() };
        }
        return { day: d.getDate(), month: d.getMonth() + 1, year: d.getFullYear() };
      }
    } catch (_) {}
    return null;
  };

  // Standard matching logic
  // 1. Detect if the search query represents an explicit date filter (DD/MM/YYYY or MM/YYYY)
  let dateQuery: { type: 'day' | 'month' | 'year'; day?: number; month?: number; year: number } | null = null;
  
  // Pattern 1: DD/MM/YYYY or DD-MM-YYYY
  const match1 = ltrimmedQuery.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})\s*$/);
  if (match1) {
    dateQuery = {
      type: 'day',
      day: parseInt(match1[1], 10),
      month: parseInt(match1[2], 10),
      year: parseInt(match1[3], 10) < 100 ? parseInt(match1[3], 10) + 2000 : parseInt(match1[3], 10)
    };
  } else {
    // Pattern 2: MM/YYYY or MM-YYYY
    const match2 = ltrimmedQuery.match(/^(\d{1,2})[\/\-](\d{2,4})\s*$/);
    if (match2) {
      dateQuery = {
        type: 'month',
        month: parseInt(match2[1], 10),
        year: parseInt(match2[2], 10) < 100 ? parseInt(match2[2], 10) + 2000 : parseInt(match2[2], 10)
      };
    }
  }

  if (dateQuery) {
    let finalTreatments = treatmentsList;
    if (!finalTreatments) {
      try {
        const saved = localStorage.getItem("treatments");
        if (saved) finalTreatments = JSON.parse(saved);
      } catch (_) {}
    }
    let finalAppointments = appointmentsList;
    if (!finalAppointments) {
      try {
        const saved = localStorage.getItem("appointments");
        if (saved) finalAppointments = JSON.parse(saved);
      } catch (_) {}
    }

    const candidateDates: any[] = [];
    
    // Direct patient fields
    if (p.created_at) candidateDates.push(p.created_at);
    if (p.registration_date) candidateDates.push(p.registration_date);
    if (p.appointment_date) candidateDates.push(p.appointment_date);
    
    // Patient nested appointments
    if (p.appointments && Array.isArray(p.appointments)) {
      p.appointments.forEach((a: any) => {
        if (a) {
          if (a.date) candidateDates.push(a.date);
          if (a.appointment_date) candidateDates.push(a.appointment_date);
        }
      });
    }

    const pIdStr = String(p.id);
    if (finalTreatments && Array.isArray(finalTreatments)) {
      finalTreatments.forEach((t: any) => {
        if (t && String(t.patientId) === pIdStr && t.date) {
          candidateDates.push(t.date);
        }
      });
    }

    if (finalAppointments && Array.isArray(finalAppointments)) {
      finalAppointments.forEach((a: any) => {
        if (a && String(a.patientId) === pIdStr) {
          if (a.date) candidateDates.push(a.date);
          if (a.appointment_date) candidateDates.push(a.appointment_date);
        }
      });
    }

    // Check if any date matches
    for (const dVal of candidateDates) {
      const parsed = parseDateHelper(dVal);
      if (parsed) {
        if (dateQuery.type === 'day') {
          if (parsed.day === dateQuery.day && parsed.month === dateQuery.month && parsed.year === dateQuery.year) {
            return true;
          }
        } else if (dateQuery.type === 'month') {
          if (parsed.month === dateQuery.month && parsed.year === dateQuery.year) {
            return true;
          }
        } else if (dateQuery.type === 'year') {
          if (parsed.year === dateQuery.year) {
            return true;
          }
        }
      }
    }
    
    return false;
  }

  // Fallback to standard textual searches (name, phone, id)
  const qStr = query.trim().toLowerCase();
  if (!qStr) return false;
  
  // 1. Name matches
  const fullNameLower = (p.full_name || '').toLowerCase();
  if (fullNameLower.includes(qStr)) return true;
  const qWords = qStr.split(/\s+/).filter(Boolean);
  if (qWords.length > 1 && qWords.every(w => fullNameLower.includes(w))) return true;
  
  // 2. ID matches
  if (p.id && p.id.toString().includes(qStr)) return true;
  
  // 3. Phone matching (handling Algerian prefix and space/dash removal)
  if (p.phone) {
    const cleanPhone = p.phone.replace(/\D/g, '');
    const cleanQuery = qStr.replace(/\D/g, '');
    
    if (cleanQuery) {
      if (cleanPhone.includes(cleanQuery)) return true;
      
      const normPhone = cleanPhone.startsWith('213') ? cleanPhone.substring(3) : (cleanPhone.startsWith('0') ? cleanPhone.substring(1) : cleanPhone);
      const normQuery = cleanQuery.startsWith('213') ? cleanQuery.substring(3) : (cleanQuery.startsWith('0') ? cleanQuery.substring(1) : cleanQuery);
      
      if (normPhone && normQuery && (normPhone.includes(normQuery) || normPhone.includes(cleanQuery) || cleanPhone.includes(normQuery))) {
        return true;
      }
    }
  }
  
  return false;
};

const SEARCH_AR_KEY_MAP: Record<string, string> = {
  Backquote: 'ذ',
  KeyQ: 'ض',
  KeyW: 'ص',
  KeyE: 'ث',
  KeyR: 'ق',
  KeyT: 'ف',
  KeyY: 'غ',
  KeyU: 'ع',
  KeyI: 'ه',
  KeyO: 'خ',
  KeyP: 'ح',
  BracketLeft: 'ج',
  BracketRight: 'د',
  Backslash: 'ذ',
  KeyA: 'ش',
  KeyS: 'س',
  KeyD: 'ي',
  KeyF: 'ب',
  KeyG: 'ل',
  KeyH: 'ا',
  KeyJ: 'ت',
  KeyK: 'ن',
  KeyL: 'م',
  Semicolon: 'ك',
  Quote: 'ط',
  KeyZ: 'ئ',
  KeyX: 'ء',
  KeyC: 'ؤ',
  KeyV: 'ر',
  KeyB: 'لا',
  KeyN: 'ى',
  KeyM: 'ة',
  Comma: 'و',
  Period: 'ز',
  Slash: 'ظ',
};

const SEARCH_AR_SHIFT_KEY_MAP: Record<string, string> = {
  KeyT: 'لإ',
  KeyY: 'إ',
  KeyG: 'لأ',
  KeyH: 'أ',
  KeyB: 'لآ',
  KeyN: 'آ',
};

const SEARCH_FR_AZERTY_KEY_MAP: Record<string, string> = {
  KeyQ: 'a',
  KeyW: 'z',
  KeyE: 'e',
  KeyR: 'r',
  KeyT: 't',
  KeyY: 'y',
  KeyU: 'u',
  KeyI: 'i',
  KeyO: 'o',
  KeyP: 'p',
  KeyA: 'q',
  KeyS: 's',
  KeyD: 'd',
  KeyF: 'f',
  KeyG: 'g',
  KeyH: 'h',
  KeyJ: 'j',
  KeyK: 'k',
  KeyL: 'l',
  Semicolon: 'm',
  Quote: 'ù',
  KeyZ: 'w',
  KeyX: 'x',
  KeyC: 'c',
  KeyV: 'v',
  KeyB: 'b',
  KeyN: 'n',
  KeyM: ',',
  Comma: ';',
  Period: ':',
  Slash: '!',
};

const SEARCH_FR_CHAR_TO_AR_MAP: Record<string, string> = {
  '²': 'ذ',
  '*': 'ذ',
  a: 'ض', A: 'ض', 'â': 'ض', 'ä': 'ض', 'Â': 'ض', 'Ä': 'ض',
  z: 'ص', Z: 'ص',
  e: 'ث', E: 'ث', 'ê': 'ث', 'ë': 'ث', 'Ê': 'ث', 'Ë': 'ث',
  r: 'ق', R: 'ق',
  t: 'ف', T: 'ف',
  y: 'غ', Y: 'غ', 'ŷ': 'غ', 'ÿ': 'غ',
  u: 'ع', U: 'ع', 'û': 'ع', 'ü': 'ع', 'Û': 'ع', 'Ü': 'ع',
  i: 'ه', I: 'ه', 'î': 'ه', 'ï': 'ه', 'Î': 'ه', 'Ï': 'ه',
  o: 'خ', O: 'خ', 'ô': 'خ', 'ö': 'خ', 'Ô': 'خ', 'Ö': 'خ',
  p: 'ح', P: 'ح',
  '$': 'د',
  q: 'ش', Q: 'ش',
  s: 'س', S: 'س',
  d: 'ي', D: 'ي',
  f: 'ب', F: 'ب',
  g: 'ل', G: 'ل',
  h: 'ا', H: 'ا',
  j: 'ت', J: 'ت',
  k: 'ن', K: 'ن',
  l: 'م', L: 'م',
  m: 'ك', M: 'ك',
  'ù': 'ط',
  w: 'ئ', W: 'ئ',
  x: 'ء', X: 'ء',
  c: 'ؤ', C: 'ؤ',
  v: 'ر', V: 'ر',
  b: 'لا', B: 'لا',
  n: 'ى', N: 'ى',
  ',': 'ة',
  ';': 'و',
  ':': 'ز',
  '!': 'ظ', '§': 'ظ',
};

const SEARCH_AR_CHAR_TO_FR_MAP: Record<string, string> = {
  'ض': 'a', 'ص': 'z', 'ث': 'e', 'ق': 'r', 'ف': 't', 'غ': 'y',
  'ع': 'u', 'ه': 'i', 'خ': 'o', 'ح': 'p', 'ج': '^', 'د': '$',
  'ش': 'q', 'س': 's', 'ي': 'd', 'ب': 'f', 'ل': 'g', 'ا': 'h',
  'ت': 'j', 'ن': 'k', 'م': 'l', 'ك': 'm', 'ط': 'ù', 'ذ': '*',
  'ئ': 'w', 'ء': 'x', 'ؤ': 'c', 'ر': 'v', 'ى': 'n', 'ة': ',',
  'و': ';', 'ز': ':', 'ظ': '!',
  'أ': 'H', 'إ': 'Y', 'آ': 'N',
};

// Types
interface Patient {
  id: string;
  full_name: string;
  phone: string;
  address?: string;
  age: number;
  gender?: any;
  reason?: string;
  history?: string;
  sent?: number;
  created_at?: string;
  registration_date?: string;
  status?: any;
  appointment_time?: string;
  appointment_date?: string;
  appointment_status?: any;
  arrival_time?: string;
  check_in_time?: string;
  generalHealth: string[];
  medicalAlerts?: string[];
  currentMedication?: string;
  information?: string;
  called_at?: string;
  is_anesthetized?: boolean;
  medical_alerts?: string;
  current_medication?: string;
  general_info?: string;
  doctor?: string;
  nurse_note?: string;
  walletBalance?: number;
  name?: string;
  icon?: string;
  firstName?: string;
  lastName?: string;
  birthDate?: string;
  photo_url?: string;
  referral_source?: string;
  general_health?: string[];
  appointments?: any[];
  toothStates?: Record<string, any>;
  tooth_states?: Record<string, any> | string;
  odfDossier?: ODFDossierData;
}

interface _Medicine {
  id: string;
  name: string;
  categoryId: string;
}

interface _MedicineCategory {
  id: string;
  nameAr: string;
  nameFr: string;
  emoji: string;
}

interface Stats {
  total_patients: number;
}


const _StatCard = ({ title, value, icon, color }: { title: string, value: string | number, icon: React.ReactNode, color: "blue" | "emerald" | "rose" | "amber" }) => {
  const colors = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    emerald: "bg-emerald-50 text-emerald-600 border-emerald-100",
    rose: "bg-rose-50 text-rose-600 border-rose-100",
    amber: "bg-amber-50 text-amber-600 border-amber-100"
  };

  return (
    <div className={`p-4 rounded-2xl border ${colors[color]} flex items-center gap-4 shadow-sm`}>
      <div className="p-3 bg-white rounded-xl shadow-sm">
        {React.cloneElement(icon as React.ReactElement<any>, { size: 20 })}
      </div>
      <div>
        <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{title}</p>
        <p className="text-xl font-black tracking-tight">{value}</p>
      </div>
    </div>
  );
};

const _NavIcon = ({ icon, label, active = false }: { icon: React.ReactNode; label: string; active?: boolean }) => (
  <button className={`flex flex-col items-center gap-1 px-4 py-2 rounded-2xl transition-all relative ${active ? "text-[#0D9488]" : "text-slate-400 hover:text-slate-600"}`}>
    {active && <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-8 h-0.5 bg-[#0D9488] rounded-full"></div>}
    {React.cloneElement(icon as React.ReactElement<any>, { size: 24, strokeWidth: active ? 2.5 : 2 })}
    <span className="text-[9px] font-black uppercase tracking-tighter">{label}</span>
  </button>
);





const _TransitionOverlay = ({ onComplete, lang }: { onComplete: () => void, lang: 'ar' | 'fr' | 'en' }) => {
  const [step, setStep] = useState(0);
  
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Bonjour';
    return 'Bonsoir';
  };

  const messages = [
    { text: 'Bienvenue', duration: 2000 },
    { text: getGreeting(), duration: 2000 },
    { text: 'Une journée pleine de santé', duration: 2000 },
    { text: 'Clinique Alyakeen', duration: 1500 },
  ];

  useEffect(() => {
    let timeout: any;
    if (step < messages.length) {
      timeout = setTimeout(() => {
        setStep(s => s + 1);
      }, messages[step].duration);
    } else {
      onComplete();
    }
    return () => clearTimeout(timeout);
  }, [step]);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[9999] bg-white flex items-center justify-center overflow-hidden"
    >
      {/* Animated Bubbles Background */}
      <div className="absolute inset-0 pointer-events-none">
        {[...Array(15)].map((_, i) => (
          <motion.div
            key={i}
            initial={{ 
              x: Math.random() * window.innerWidth, 
              y: window.innerHeight + 100,
              scale: Math.random() * 0.5 + 0.5,
              opacity: 0.1
            }}
            animate={{ 
              y: -200,
              x: (Math.random() - 0.5) * 200 + (Math.random() * window.innerWidth),
              opacity: [0.1, 0.3, 0.1],
              rotate: 360
            }}
            transition={{ 
              duration: Math.random() * 5 + 5, 
              repeat: Infinity,
              ease: "linear",
              delay: Math.random() * 5
            }}
            className="absolute w-32 h-32 rounded-full bg-blue-400/20 blur-xl"
          />
        ))}
      </div>

      <AnimatePresence mode="wait">
        {step < messages.length && (
          <motion.div
            key={step}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 1.2, y: -20 }}
            transition={{ duration: 0.5 }}
            className="relative z-10 text-center px-6"
          >
            <div className="bg-white/80 backdrop-blur-md p-10 rounded-[3rem] shadow-2xl border border-blue-50 max-w-lg mx-auto">
              <motion.div
                animate={{ 
                  y: [0, -10, 0],
                }}
                transition={{ 
                  duration: 3,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="text-4xl md:text-5xl font-black text-slate-800 leading-tight"
                dir="ltr"
              >
                {messages[step].text}
              </motion.div>
            </div>
            
            {/* Progress dots */}
            <div className="flex justify-center gap-2 mt-8">
              {messages.map((_, i) => (
                <div 
                  key={i}
                  className={`w-2 h-2 rounded-full transition-all duration-500 ${i === step ? 'w-8 bg-blue-600' : 'bg-blue-100'}`}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

const NurseWelcomePage = ({ onEnter, onBack, settings, lang, setLang }: { onEnter: () => void, onBack: () => void, settings: any, lang: 'ar' | 'fr' | 'en', setLang: any }) => {
  return (
    <div className="min-h-screen bg-medical-bg flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Grid Pattern */}
      <div className="absolute inset-0 z-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(#000 1px, transparent 1px)', backgroundSize: '30px 30px' }}></div>
      
      {/* Decorative background blur */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full blur-[120px] opacity-50 z-0" style={{ backgroundColor: `${settings.primaryColor}10` }}></div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="z-10 text-center w-full max-w-2xl bg-white/80 backdrop-blur-xl p-10 sm:p-16 rounded-[3rem] shadow-2xl border border-white/50 relative"
      >
        <button 
          onClick={onBack}
          className="absolute top-8 left-8 p-2 text-red-500 hover:text-red-600 transition-colors flex items-center gap-2 font-bold cursor-pointer"
        >
          <ArrowLeft size={20} className="stroke-red-500" />
          <span className="hidden sm:inline">
            {lang === 'ar' ? 'رجوع' : (lang === 'en' ? 'Back' : 'Retour')}
          </span>
        </button>

        <div className="flex justify-center mb-10">
          <motion.div 
            animate={{ 
              y: [0, -10, 0]
            }}
            transition={{ 
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut"
            }}
            className="relative"
          >
            <div className="absolute inset-0 bg-blue-400 blur-3xl opacity-20 animate-pulse"></div>
            <div 
              className="relative w-24 h-24 rounded-[28px] flex items-center justify-center shadow-2xl z-10"
              style={{ backgroundColor: settings.primaryColor, boxShadow: `0 20px 40px -10px ${settings.primaryColor}40` }}
            >
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Logo" className="w-14 h-14 object-contain brightness-0 invert" referrerPolicy="no-referrer" />
              ) : (
                <Activity size={48} className="text-white" />
              )}
            </div>
          </motion.div>
        </div>

        <h1 className={`font-black text-slate-900 mb-4 tracking-tight text-4xl sm:text-5xl`}>
          {lang === 'ar' ? "مرحباً بكم في واجهة الممرضة" : (lang === 'en' ? "Welcome to the Nurse Interface" : "Bienvenue sur l'interface Infirmière")}
        </h1>
        
        <p className="text-lg text-slate-500 mb-10 font-medium opacity-80">
          {lang === 'ar' ? "يرجى النقر على دخول للبدء والمتابعة" : (lang === 'en' ? "Please click enter to begin and start" : "Veuillez cliquer sur entrer pour commencer")}
        </p>

        <div className="flex flex-col gap-8 items-center">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onEnter}
            className="w-full max-w-xs py-5 bg-slate-900 text-white rounded-2xl font-black text-xl shadow-xl hover:shadow-2xl transition-all flex items-center justify-center gap-3 group cursor-pointer"
          >
            <span>{lang === 'ar' ? 'دخول' : (lang === 'en' ? 'Enter' : 'Entrer')}</span>
            <ArrowRight size={24} className="group-hover:translate-x-1 transition-transform" />
          </motion.button>
        </div>
      </motion.div>

      {/* Footer */}
      <div className="absolute bottom-8 text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">
        Saned DZ • Smart Medical Management
      </div>
    </div>
  );
};

const getDoctorInitials = (name: string): string => {
  const cleaned = name.replace(/^dr\.?\s*/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const LoginPage = ({ 
  role, 
  onLogin, 
  onDoctorLogin,
  onBack, 
  accounts,
  publicDoctors,
  isLoadingDoctors,
  onRefreshDoctors,
  primaryColor,
  lang
}: { 
  role: "doctor" | "nurse", 
  onLogin: (user: string) => void,
  onDoctorLogin?: (doctor: DoctorAccount, token: string) => void,
  onBack: () => void, 
  accounts: UserAccount[],
  publicDoctors?: DoctorAccount[],
  isLoadingDoctors?: boolean,
  onRefreshDoctors?: () => Promise<DoctorAccount[]>,
  primaryColor?: string,
  lang: 'ar' | 'fr' | 'en'
}) => {
  const accentColor = primaryColor || "#0e7490";
  const defaultName = role === "doctor" ? "admin" : "Inf. Fatima Zohra";
  const filteredAccounts = accounts.filter(acc => acc.role === role && acc.active);
  const displayAccounts = filteredAccounts.length > 0 
    ? filteredAccounts 
    : [{ id: 'default', name: defaultName, role, active: true, password: '' }];

  const visibleDoctors = publicDoctors || [];
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(visibleDoctors[0]?.id || null);
  const [hasPickedDoctor, setHasPickedDoctor] = useState<boolean>(visibleDoctors.length <= 1);
  const [manualMode, setManualMode] = useState(false);
  const [usernameInput, setUsernameInput] = useState<string>(visibleDoctors[0]?.username || "");
  const [passwordInput, setPasswordInput] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [selectedUser, setSelectedUser] = useState<string | null>(displayAccounts[0]?.id || 'default');
  const [error, setError] = useState("");

  useEffect(() => {
    if (role === "doctor" && onRefreshDoctors) {
      onRefreshDoctors();
    }
  }, [role, onRefreshDoctors]);

  useEffect(() => {
    if (role !== "doctor" || manualMode) return;
    if (visibleDoctors.length === 0) {
      setSelectedDoctorId(null);
      setHasPickedDoctor(false);
      return;
    }
    if (visibleDoctors.length === 1) {
      setSelectedDoctorId(visibleDoctors[0].id);
      setUsernameInput(visibleDoctors[0].username);
      setHasPickedDoctor(true);
      return;
    }
    const stillExists = visibleDoctors.find((d) => d.id === selectedDoctorId);
    if (!stillExists) {
      setSelectedDoctorId(visibleDoctors[0].id);
      setUsernameInput(visibleDoctors[0].username);
      setPasswordInput("");
      setError("");
      setHasPickedDoctor(false);
    }
  }, [role, visibleDoctors, selectedDoctorId, manualMode]);

  const selectedDoctor = visibleDoctors.find((d) => d.id === selectedDoctorId) || null;

  const handleSelectDoctorCard = (doc: DoctorAccount) => {
    setManualMode(false);
    setSelectedDoctorId(doc.id);
    setUsernameInput(doc.username);
    setPasswordInput("");
    setError("");
    setHasPickedDoctor(true);
  };

  const handleDoctorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const useManual = manualMode || visibleDoctors.length === 0;
    const cleanUsername = usernameInput.trim();

    if (useManual && !cleanUsername) {
      setError("Veuillez saisir votre nom d'utilisateur.");
      return;
    }
    if (!useManual && !selectedDoctor) {
      setError("Veuillez sélectionner un médecin.");
      return;
    }
    if (!useManual && selectedDoctor?.hasPassword && !passwordInput) {
      setError("Veuillez saisir le code secret / mot de passe.");
      return;
    }

    if (!useManual && selectedDoctor && String(selectedDoctor.id).startsWith("sim-")) {
      if (cleanUsername && cleanUsername.toLowerCase() !== selectedDoctor.username.toLowerCase()) {
        setError("Identifiant ou mot de passe incorrect.");
        return;
      }
      const simAccount: DoctorAccount = {
        ...selectedDoctor,
        username: cleanUsername || selectedDoctor.username,
      };
      if (onDoctorLogin) {
        onDoctorLogin(simAccount, "");
      } else {
        onLogin(simAccount.name);
      }
      return;
    }

    if (useManual) {
      const matchedSim = visibleDoctors.find(
        (d) => String(d.id).startsWith("sim-") && d.username.toLowerCase() === cleanUsername.toLowerCase()
      );
      if (matchedSim) {
        if (onDoctorLogin) {
          onDoctorLogin(matchedSim, "");
        } else {
          onLogin(matchedSim.name);
        }
        return;
      }
    }

    setIsSubmitting(true);
    try {
      const payload = useManual
        ? { username: cleanUsername, password: passwordInput }
        : { doctorId: selectedDoctor!.id, username: cleanUsername || selectedDoctor!.username, password: passwordInput };

      const res = await fetch("/api/doctors/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Identifiant ou mot de passe incorrect.");
        return;
      }
      if (data?.doctor && data?.token && onDoctorLogin) {
        onDoctorLogin(data.doctor, data.token);
      } else {
        onLogin(data?.doctor?.name || selectedDoctor?.name || defaultName);
      }
    } catch {
      setError("Impossible de joindre le serveur. Veuillez réessayer.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNurseLogin = () => {
    if (!selectedUser) {
      onLogin(displayAccounts[0]?.name || defaultName);
      return;
    }
    const account = displayAccounts.find(acc => acc.id === selectedUser);
    onLogin(account ? account.name : defaultName);
  };

  if (role === "doctor") {
    const useManual = manualMode || visibleDoctors.length === 0;
    const showDoctorPicker = !useManual && visibleDoctors.length > 1 && !hasPickedDoctor;
    return (
      <div
        className="min-h-screen bg-gradient-to-br from-[#eaf3f9] via-[#f6fbff] to-[#d9e8f2] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden"
        style={{ perspective: '1400px' }}
        dir="ltr"
      >
        {/* 3D Perspective Studio Floor Grid */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[190%] h-[58%] z-0 opacity-[0.42]"
          style={{
            transform: 'perspective(820px) rotateX(68deg)',
            transformOrigin: 'center bottom',
            backgroundImage:
              'linear-gradient(to right, rgba(14,116,144,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,116,144,0.16) 1px, transparent 1px)',
            backgroundSize: '54px 54px',
            maskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
            WebkitMaskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[-14%] right-[-10%] w-[46%] h-[46%] rounded-full blur-3xl opacity-50 z-0"
          style={{ background: `radial-gradient(circle, ${accentColor}26 0%, transparent 70%)` }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-[-14%] left-[-10%] w-[44%] h-[44%] rounded-full blur-3xl opacity-45 z-0"
          style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.2) 0%, transparent 70%)' }}
        />

        {/* Floating 3D Glossy Spheres */}
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -14, 0], x: [0, 6, 0] }}
          transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none hidden md:block absolute top-[18%] left-[7%] w-14 h-14 rounded-full z-0"
          style={{
            background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${accentColor}55 48%, ${accentColor} 100%)`,
            boxShadow: `0 22px 34px -8px ${accentColor}55, inset -6px -8px 14px rgba(10,36,54,0.28), inset 4px 4px 10px rgba(255,255,255,0.75)`,
          }}
        />
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, 14, 0], x: [0, -6, 0] }}
          transition={{ duration: 8.8, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none hidden md:block absolute bottom-[18%] right-[8%] w-20 h-20 rounded-full z-0"
          style={{
            background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #6ee7b7 44%, #059669 100%)',
            boxShadow: '0 24px 38px -8px rgba(5,150,105,0.42), inset -6px -8px 14px rgba(6,78,59,0.28), inset 4px 4px 10px rgba(255,255,255,0.78)',
          }}
        />
        <motion.div
          aria-hidden="true"
          animate={{ y: [0, -10, 0] }}
          transition={{ duration: 6.4, repeat: Infinity, ease: 'easeInOut' }}
          className="pointer-events-none hidden lg:block absolute top-[24%] right-[14%] w-10 h-10 rounded-full z-0"
          style={{
            background: 'radial-gradient(circle at 30% 28%, #ffffff 0%, #bae6fd 52%, #38bdf8 100%)',
            boxShadow: '0 14px 24px -6px rgba(14,165,233,0.42), inset -3px -4px 8px rgba(3,105,161,0.22)',
          }}
        />

        {/* Floating Top Corner Navigation */}
        <div className="absolute top-6 left-6 right-6 sm:top-8 sm:left-8 sm:right-8 z-20 flex items-center justify-start gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-b from-white to-[#edf4f9] border border-white border-b-[4px] border-b-[#c5d4e0] shadow-[0_10px_20px_-8px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] text-slate-700 hover:text-slate-950 transition-all hover:-translate-y-0.5 active:translate-y-0.5 font-bold text-sm cursor-pointer"
          >
            <ArrowLeft size={17} />
            <span>Retour</span>
          </button>
        </div>

        {/* Balanced Split Stage: Form/Doctor Picker on LEFT, Standing Doctor Character on RIGHT */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="z-10 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-6 flex flex-col lg:flex-row items-center lg:items-end justify-center gap-6 sm:gap-8 lg:gap-16 xl:gap-24"
        >
          {/* Left Side of Doctor: Doctor Picker (when > 1 doctor) OR Username & Password Form */}
          <div className="order-2 lg:order-1 w-full max-w-md lg:w-[430px] shrink-0 lg:self-center flex flex-col items-center lg:items-start text-center lg:text-left">
            {/* Glossy 3D Icon Cube + Heading */}
            <div className="flex items-center gap-4 mb-5">
              <div className="relative w-14 h-14 shrink-0">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[18px] translate-y-1"
                  style={{ background: 'linear-gradient(160deg, #0b4a5c 0%, #07303c 100%)' }}
                />
                <div
                  className="relative w-full h-full rounded-[18px] flex items-center justify-center text-white border border-white/40 overflow-hidden"
                  style={{
                    background: `linear-gradient(145deg, #2fb0cf 0%, ${accentColor} 58%, #0a4e61 100%)`,
                    boxShadow:
                      'inset 0 2px 2px rgba(255,255,255,0.55), inset 0 -4px 10px rgba(6,40,52,0.4), 0 12px 22px -8px rgba(14,116,144,0.48)',
                  }}
                >
                  <Stethoscope size={27} className="relative z-10 drop-shadow-[0_3px_5px_rgba(0,0,0,0.3)]" />
                </div>
              </div>
              <div className="text-left">
                <h2 className="text-3xl sm:text-4xl font-black text-[#0b1f33] tracking-tight leading-tight [text-shadow:0_2px_0_rgba(255,255,255,0.95),0_8px_18px_rgba(11,31,51,0.14)]">
                  Connexion <span style={{ color: accentColor }}>Médecin</span>
                </h2>
                <p className="text-xs sm:text-sm font-semibold text-slate-500 mt-0.5">
                  {showDoctorPicker
                    ? "Choisissez votre nom pour vous connecter."
                    : useManual
                      ? "Saisissez votre nom d'utilisateur et votre code secret."
                      : "Saisissez vos identifiants pour ouvrir votre espace."}
                </p>
              </div>
            </div>

            {showDoctorPicker ? (
              <div className="w-full" data-testid="doctor-picker-list">
                {isLoadingDoctors && visibleDoctors.length === 0 ? (
                  <div className="py-6 flex items-center justify-center lg:justify-start gap-2.5 text-sm font-bold text-slate-500">
                    <Loader2 size={18} className="animate-spin text-cyan-700" />
                    <span>Chargement des médecins...</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[340px] overflow-y-auto py-1 pr-1">
                    {visibleDoctors.map((doc) => {
                      const isSelected = selectedDoctorId === doc.id;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => handleSelectDoctorCard(doc)}
                          className={`group w-full px-4 py-3.5 rounded-2xl border transition-all duration-200 flex items-center gap-3 text-left cursor-pointer relative hover:-translate-y-0.5 active:translate-y-0.5 ${
                            isSelected
                              ? "bg-gradient-to-b from-white to-[#dff3f7] border-[#0e7490] border-b-[4px] border-b-[#0a4e61] shadow-[0_14px_24px_-10px_rgba(14,116,144,0.34),inset_0_1px_0_rgba(255,255,255,1)]"
                              : "bg-white/85 backdrop-blur-sm border-white border-b-[4px] border-b-[#c8d7e3] shadow-[0_10px_22px_-10px_rgba(15,42,60,0.18),inset_0_1px_0_rgba(255,255,255,0.95)] hover:bg-white hover:border-b-[#9acbd6]"
                          }`}
                        >
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 transition-all border border-b-[3px] ${
                              isSelected
                                ? "text-white border-white/35 border-b-black/25 shadow-[0_6px_12px_-4px_rgba(14,116,144,0.45)]"
                                : "bg-gradient-to-b from-slate-100 to-slate-200 text-slate-700 border-white border-b-slate-300"
                            }`}
                            style={isSelected ? { background: `linear-gradient(145deg, #22a3c2, ${accentColor})` } : undefined}
                          >
                            {getDoctorInitials(doc.name)}
                          </div>
                          <div className="min-w-0 flex-1 pr-4">
                            <div className="text-sm font-black text-slate-900 truncate">
                              {doc.name}
                            </div>
                            <div className="text-[11px] font-mono font-semibold text-slate-500 truncate">
                              @{doc.username}
                            </div>
                          </div>
                          {doc.hasPassword && (
                            <Lock
                              size={13}
                              className={`absolute top-3 right-3 ${isSelected ? "text-cyan-700" : "text-slate-400"}`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              <motion.form
                key={selectedDoctor?.id || 'manual'}
                initial={{ opacity: 0, x: -12 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.28, ease: "easeOut" }}
                onSubmit={handleDoctorSubmit}
                data-testid="doctor-login-form"
                className="w-full space-y-4 text-left"
              >
                {/* Selected Doctor Pill (with quick switch when multiple doctors exist) */}
                {!useManual && selectedDoctor && (
                  <div className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-white/80 backdrop-blur-sm border border-white border-b-[3px] border-b-[#c8d7e3] shadow-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-xs font-black text-white shrink-0 border border-white/30"
                        style={{ background: `linear-gradient(145deg, #22a3c2, ${accentColor})` }}
                      >
                        {getDoctorInitials(selectedDoctor.name)}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-black text-slate-900 truncate leading-tight">
                          {selectedDoctor.name}
                        </div>
                        <div className="text-[11px] font-mono font-semibold text-slate-500 truncate">
                          @{selectedDoctor.username}
                        </div>
                      </div>
                    </div>
                    {visibleDoctors.length > 1 && (
                      <button
                        type="button"
                        onClick={() => {
                          setError("");
                          setPasswordInput("");
                          setHasPickedDoctor(false);
                        }}
                        className="px-3 py-1.5 rounded-xl bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border border-cyan-200/80 text-xs font-extrabold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                      >
                        Changer de médecin
                      </button>
                    )}
                  </div>
                )}

                <div className="space-y-3.5">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="doctor-login-username"
                      className="text-[11px] font-black text-slate-600 uppercase tracking-[0.16em] block pl-1"
                    >
                      Nom d&apos;utilisateur
                    </label>
                    <div className="relative">
                      <User size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        id="doctor-login-username"
                        type="text"
                        value={usernameInput}
                        onChange={(e) => {
                          setUsernameInput(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder="Ex: admin"
                        autoComplete="username"
                        required
                        className="w-full py-3.5 pl-11 pr-4 bg-white/90 focus:bg-white border border-white border-b-[3px] border-b-[#c5d4e0] focus:border-cyan-600 rounded-2xl text-sm font-mono font-bold text-slate-800 outline-none transition-all shadow-[0_12px_24px_-12px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] focus:ring-4 focus:ring-cyan-500/15"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="doctor-login-password"
                      className="text-[11px] font-black text-slate-600 uppercase tracking-[0.16em] block pl-1"
                    >
                      Mot de passe / Code secret
                    </label>
                    <div className="relative">
                      <KeyRound size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                      <input
                        id="doctor-login-password"
                        type={showPassword ? "text" : "password"}
                        value={passwordInput}
                        onChange={(e) => {
                          setPasswordInput(e.target.value);
                          if (error) setError("");
                        }}
                        placeholder={
                          useManual || selectedDoctor?.hasPassword
                            ? "Saisissez votre code secret"
                            : "Aucun code secret requis"
                        }
                        autoComplete="current-password"
                        autoFocus={Boolean(selectedDoctor?.hasPassword)}
                        className="w-full py-3.5 pl-11 pr-12 bg-white/90 focus:bg-white border border-white border-b-[3px] border-b-[#c5d4e0] focus:border-cyan-600 rounded-2xl text-sm font-bold text-slate-800 outline-none transition-all shadow-[0_12px_24px_-12px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] focus:ring-4 focus:ring-cyan-500/15"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                        title={showPassword ? "Masquer" : "Afficher"}
                        aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {!useManual && selectedDoctor && !selectedDoctor.hasPassword && (
                    <p className="text-[11.5px] font-medium text-slate-500 leading-relaxed px-1">
                      Aucun code secret configuré pour ce compte. Vous pouvez en définir un dans <strong className="text-slate-700">Paramètres → Informations Clinique</strong>.
                    </p>
                  )}
                </div>

                {error && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-rose-50/95 border border-rose-200 border-b-[3px] border-b-rose-300 text-rose-700 text-xs font-bold shadow-sm"
                  >
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{error}</span>
                  </motion.div>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="group relative w-full py-4 rounded-2xl text-white font-black text-lg border border-white/30 border-b-[6px] border-b-[#073b4a] transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[4px] active:border-b-[2px] disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, #1ea3c2 0%, ${accentColor} 60%, #0b5a70 100%)`,
                    boxShadow:
                      '0 20px 34px -10px rgba(14,116,144,0.48), inset 0 2px 1px rgba(255,255,255,0.42)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-all duration-700 group-hover:left-[130%]"
                  />
                  {isSubmitting ? (
                    <>
                      <Loader2 size={19} className="animate-spin relative z-10" />
                      <span className="relative z-10">Connexion en cours...</span>
                    </>
                  ) : (
                    <span className="relative z-10 [text-shadow:0_2px_4px_rgba(4,40,52,0.4)]">Se connecter</span>
                  )}
                </button>
              </motion.form>
            )}
          </div>

          {/* Right Side: Standing 3D Doctor Character Hero */}
          <motion.div
            initial={{ opacity: 0, x: 24, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.55, ease: "easeOut" }}
            data-testid="doctor-login-hero"
            className="order-1 lg:order-2 flex items-end justify-center shrink-0 select-none pointer-events-none"
          >
            <img
              src={standingDentistHeroClean}
              alt="Médecin debout"
              draggable={false}
              referrerPolicy="no-referrer"
              className="h-[26vh] sm:h-[34vh] lg:h-[68vh] xl:h-[74vh] max-h-[620px] w-auto object-contain object-bottom drop-shadow-[0_24px_34px_rgba(14,116,144,0.22)]"
            />
          </motion.div>
        </motion.div>
      </div>
    );
  }

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-[#eaf3f9] via-[#f6fbff] to-[#d9f0e7] flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden"
      style={{ perspective: '1400px' }}
    >
      {/* 3D Perspective Studio Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[190%] h-[58%] z-0 opacity-[0.42]"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: 'center bottom',
          backgroundImage:
            'linear-gradient(to right, rgba(16,185,129,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,185,129,0.16) 1px, transparent 1px)',
          backgroundSize: '54px 54px',
          maskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[780px] h-[780px] rounded-full blur-[120px] opacity-40 z-0"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.28) 0%, transparent 70%)' }}
      />

      {/* Floating 3D Glossy Spheres */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], x: [0, 6, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden md:block absolute top-[20%] left-[12%] w-16 h-16 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #6ee7b7 46%, #059669 100%)',
          boxShadow: '0 22px 34px -8px rgba(5,150,105,0.45), inset -6px -8px 14px rgba(6,78,59,0.28), inset 4px 4px 10px rgba(255,255,255,0.78)',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 14, 0], x: [0, -6, 0] }}
        transition={{ duration: 8.6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden md:block absolute bottom-[20%] right-[12%] w-20 h-20 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #99d8e8 48%, #0e7490 100%)',
          boxShadow: '0 24px 38px -8px rgba(14,116,144,0.42), inset -6px -8px 14px rgba(10,36,54,0.28), inset 4px 4px 10px rgba(255,255,255,0.78)',
        }}
      />

      <motion.div
        initial={{ opacity: 0, y: 22, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
        className="z-10 w-full max-w-md bg-gradient-to-b from-white via-[#fcfeff] to-[#eef7f4] p-7 sm:p-9 rounded-[34px] border border-white border-b-[8px] border-b-[#b8d9cd] shadow-[0_32px_64px_-16px_rgba(6,78,59,0.24),0_12px_24px_-8px_rgba(16,185,129,0.16),inset_0_2px_0_rgba(255,255,255,1)]"
      >
        <button
          onClick={onBack}
          className="mb-6 flex items-center gap-2 px-3.5 py-2 rounded-xl bg-gradient-to-b from-white to-[#fff5f5] border border-white border-b-[3px] border-b-rose-200 shadow-[0_6px_12px_-4px_rgba(225,29,72,0.18),inset_0_1px_0_rgba(255,255,255,1)] text-red-500 hover:text-red-600 transition-all hover:-translate-y-0.5 active:translate-y-0.5 font-bold text-sm cursor-pointer"
        >
          <ArrowLeft size={18} className="stroke-red-500" />
          <span>{lang === 'ar' ? 'رجوع' : (lang === 'en' ? 'Back' : 'Retour')}</span>
        </button>

        <div className="text-center mb-8">
          <div className="relative w-20 h-20 mx-auto mb-5">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[24px] translate-y-2"
              style={{ background: 'linear-gradient(160deg, #047857 0%, #064e3b 100%)' }}
            />
            <div
              className="relative w-full h-full rounded-[24px] flex items-center justify-center text-white border border-white/40 overflow-hidden"
              style={{
                background: 'linear-gradient(145deg, #34d399 0%, #10b981 55%, #047857 100%)',
                boxShadow:
                  'inset 0 2px 2px rgba(255,255,255,0.55), inset 0 -5px 12px rgba(6,78,59,0.4), 0 14px 24px -8px rgba(16,185,129,0.5)',
              }}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-4 -left-4 w-24 h-12 rounded-full opacity-35"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 100%)',
                  transform: 'rotate(-16deg)',
                }}
              />
              <ClipboardList size={38} className="relative z-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.28)]" />
            </div>
          </div>
          <h2 className="text-3xl font-black text-[#0b1f33] tracking-tight [text-shadow:0_2px_0_rgba(255,255,255,0.95),0_6px_12px_rgba(11,31,51,0.14)]">
            {lang === 'ar' ? 'دخول الممرضة' : (lang === 'en' ? 'Nurse Login' : 'Connexion Infirmière')}
          </h2>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-7">
          {displayAccounts.map((acc, idx) => (
            <button
              key={`acc-${acc.id || idx}`}
              onClick={() => setSelectedUser(acc.id)}
              className={`p-4 rounded-2xl border transition-all duration-150 flex flex-col items-center gap-2 cursor-pointer hover:-translate-y-0.5 active:translate-y-0.5 ${
                selectedUser === acc.id
                  ? "border-emerald-500 border-b-[5px] border-b-emerald-700 bg-gradient-to-b from-emerald-50 to-emerald-100/80 text-emerald-800 shadow-[0_12px_20px_-8px_rgba(16,185,129,0.38),inset_0_1px_0_rgba(255,255,255,0.95)]"
                  : "border-white border-b-[5px] border-b-slate-200 bg-gradient-to-b from-white to-slate-50 text-slate-600 shadow-[0_8px_14px_-6px_rgba(15,42,60,0.14),inset_0_1px_0_rgba(255,255,255,1)] hover:border-b-emerald-200"
              }`}
            >
              <span className="text-3xl drop-shadow-sm">👩‍⚕️</span>
              <span className="font-extrabold">{acc.name}</span>
            </button>
          ))}
        </div>

        <div className="space-y-5">
          {error && (
            <motion.p
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-rose-600 text-sm font-bold text-center bg-rose-50 border border-rose-200 border-b-[3px] border-b-rose-300 rounded-xl py-2 px-3"
            >
              {error}
            </motion.p>
          )}

          <button
            onClick={handleNurseLogin}
            className="group relative w-full py-4 rounded-2xl text-white font-black text-xl border border-white/30 border-b-[6px] border-b-emerald-800 transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[4px] active:border-b-[2px] cursor-pointer overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #34d399 0%, #10b981 55%, #059669 100%)',
              boxShadow: '0 18px 28px -10px rgba(16,185,129,0.5), inset 0 2px 1px rgba(255,255,255,0.42)',
            }}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/30 to-transparent transition-all duration-700 group-hover:left-[130%]"
            />
            <span className="relative z-10 [text-shadow:0_2px_4px_rgba(6,78,59,0.4)]">
              {lang === 'ar' ? 'دخول' : (lang === 'en' ? 'Login' : 'Connexion')}
            </span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

const CameraBridge = ({ patientId, onSave, onBack }: { patientId: number | string, onSave: (photo: PatientPhoto) => void, onBack: () => void }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [captured, setCaptured] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [selectedTooth, setSelectedTooth] = useState<string>('');
  const [isFlashActive, setIsFlashActive] = useState(false);

  const startCamera = async (facing: 'environment' | 'user' = facingMode) => {
    try {
      setCameraError(null);
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
      const s = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: { ideal: facing }, width: { ideal: 1920 }, height: { ideal: 1080 } } 
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
    } catch (err: any) {
      console.warn("Camera stream access issue:", err);
      setCameraError("Impossible d'accéder au flux vidéo direct. Vous pouvez sélectionner une photo depuis votre appareil ci-dessous.");
    }
  };

  useEffect(() => {
    startCamera('environment');
    return () => {
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
      }
    };
  }, []);

  const toggleFacingMode = () => {
    const nextFacing = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextFacing);
    startCamera(nextFacing);
  };

  const triggerFlash = () => {
    setIsFlashActive(true);
    setTimeout(() => setIsFlashActive(false), 200);
  };

  const capture = () => {
    if (videoRef.current && canvasRef.current) {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      canvas.width = video.videoWidth || 1280;
      canvas.height = video.videoHeight || 720;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const url = canvas.toDataURL('image/jpeg', 0.85);
        triggerFlash();
        onSave({
          id: `img-mobile-${Date.now()}`,
          patientId: patientId.toString(),
          treatmentKey: selectedTooth || undefined,
          type: 'general',
          url,
          date: new Date().toISOString()
        });
        setCaptured(true);
        setTimeout(() => setCaptured(false), 2500);
      }
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        const url = reader.result as string;
        triggerFlash();
        onSave({
          id: `img-upload-${Date.now()}`,
          patientId: patientId.toString(),
          treatmentKey: selectedTooth || undefined,
          type: 'general',
          url,
          date: new Date().toISOString()
        });
        setCaptured(true);
        setTimeout(() => setCaptured(false), 2500);
      };
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950 flex flex-col items-center justify-center z-[10000] select-none">
      {/* Flash animation layer */}
      <AnimatePresence>
        {isFlashActive && (
          <motion.div 
            initial={{ opacity: 0.9 }} 
            animate={{ opacity: 0 }} 
            exit={{ opacity: 0 }} 
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-white z-50 pointer-events-none"
          />
        )}
      </AnimatePresence>

      {/* Video Viewfinder or Fallback View */}
      {!cameraError ? (
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="w-full h-full object-cover" 
        />
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center max-w-sm">
          <div className="w-16 h-16 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-4">
            <Camera size={32} />
          </div>
          <h3 className="text-white font-black text-base uppercase tracking-wider mb-2">Caméra Praticien</h3>
          <p className="text-slate-400 text-xs leading-relaxed mb-6">
            {cameraError}
          </p>
          <div className="flex flex-col gap-3 w-full">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-3.5 px-5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Upload size={16} />
              Choisir / Capturer une photo
            </button>
            <button
              onClick={() => startCamera(facingMode)}
              className="w-full py-3 px-5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs uppercase tracking-wider rounded-2xl flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <RefreshCw size={14} />
              Réessayer l'accès vidéo
            </button>
          </div>
        </div>
      )}

      <canvas ref={canvasRef} className="hidden" />
      <input 
        ref={fileInputRef} 
        type="file" 
        accept="image/*" 
        capture="environment" 
        onChange={handleFileUpload} 
        className="hidden" 
      />

      {/* Top Header Bar */}
      <div className="absolute top-4 left-4 right-4 flex justify-between items-center text-white z-40">
        <button 
          onClick={onBack} 
          className="p-3 bg-slate-900/80 hover:bg-slate-800 text-white backdrop-blur-md rounded-2xl border border-white/10 active:scale-95 transition-all shadow-lg"
          title="Fermer"
        >
          <X size={20} />
        </button>
        
        <div className="bg-slate-900/80 backdrop-blur-md px-4 py-2 rounded-full text-[11px] font-black uppercase tracking-widest text-slate-200 border border-white/10 flex items-center gap-2 shadow-lg">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Patient #{patientId}</span>
        </div>

        <button
          onClick={toggleFacingMode}
          className="p-3 bg-slate-900/80 hover:bg-slate-800 text-white backdrop-blur-md rounded-2xl border border-white/10 active:scale-95 transition-all shadow-lg"
          title="Changer de caméra"
        >
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Tooth Tag Selection Bar */}
      <div className="absolute top-20 left-4 right-4 flex items-center justify-center gap-1.5 overflow-x-auto no-scrollbar py-1 z-30">
        {["11", "12", "21", "22", "36", "46"].map((tooth) => (
          <button
            key={tooth}
            onClick={() => setSelectedTooth(selectedTooth === tooth ? '' : tooth)}
            className={`px-3 py-1 rounded-xl text-[10px] font-black font-mono transition-all backdrop-blur-md border ${
              selectedTooth === tooth 
                ? 'bg-blue-600 text-white border-blue-400 shadow-lg scale-105' 
                : 'bg-slate-900/60 text-slate-300 border-white/10 hover:bg-slate-800/80'
            }`}
          >
            #{tooth}
          </button>
        ))}
      </div>

      {/* Bottom Shutter Controls */}
      <div className="absolute bottom-8 left-0 right-0 flex flex-col items-center gap-4 z-40">
        <AnimatePresence>
          {captured && (
            <motion.div 
              initial={{ y: 20, opacity: 0, scale: 0.9 }} 
              animate={{ y: 0, opacity: 1, scale: 1 }} 
              exit={{ y: -20, opacity: 0 }}
              className="bg-emerald-500 text-white px-6 py-2.5 rounded-full font-black uppercase tracking-widest text-xs shadow-2xl flex items-center gap-2 border border-emerald-400"
            >
              <Check size={16} strokeWidth={3} />
              Photo Transmise en Direct !
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-center gap-6">
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-12 h-12 rounded-full bg-slate-900/80 border border-white/20 text-slate-300 hover:text-white flex items-center justify-center active:scale-95 transition-all backdrop-blur-md shadow-lg"
            title="Importer depuis la galerie"
          >
            <Upload size={18} />
          </button>

          <button 
            onClick={capture} 
            className="w-20 h-20 bg-white rounded-full border-4 border-blue-600 flex items-center justify-center active:scale-90 transition-all shadow-2xl relative group"
            title="Prendre la photo"
          >
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center group-hover:bg-blue-500 transition-colors">
               <Camera size={32} className="text-white" strokeWidth={2.5} />
            </div>
            <div className="absolute inset-0 rounded-full border-4 border-white animate-ping opacity-20 pointer-events-none" />
          </button>

          <button
            onClick={() => setSelectedTooth(selectedTooth ? '' : '11')}
            className={`w-12 h-12 rounded-full border flex items-center justify-center active:scale-95 transition-all backdrop-blur-md shadow-lg text-xs font-mono font-black ${
              selectedTooth 
                ? 'bg-blue-600 border-blue-400 text-white' 
                : 'bg-slate-900/80 border-white/20 text-slate-300'
            }`}
            title="Dent ciblée"
          >
            {selectedTooth ? `#${selectedTooth}` : 'Dent'}
          </button>
        </div>
      </div>
    </div>
  );
};

const LandingPage = ({ onLogin, settings, lang, setLang }: { onLogin: () => void, settings: any, lang: 'ar' | 'fr' | 'en', setLang: any }) => {
  const primaryColor = settings.primaryColor || '#0e7490';
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const [isScialitiqueOn, setIsScialitiqueOn] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const playScialitiqueClick = useCallback((turningOn: boolean) => {
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      let ctx = audioCtxRef.current;
      if (!ctx || ctx.state === 'closed') {
        ctx = new AudioCtx();
        audioCtxRef.current = ctx;
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(turningOn ? 1150 : 780, now);
      osc.frequency.exponentialRampToValueAtTime(turningOn ? 460 : 320, now + 0.045);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.16, now + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.06);
    } catch {
      // Audio unavailable
    }
  }, []);

  const toggleScialitique = useCallback(() => {
    setIsScialitiqueOn((prev) => {
      const next = !prev;
      playScialitiqueClick(next);
      return next;
    });
  }, [playScialitiqueClick]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
      audioCtxRef.current = null;
    };
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: py * -8, y: px * 10 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="min-h-screen bg-gradient-to-br from-[#eaf3f9] via-[#f6fbff] to-[#d9e8f2] flex flex-col items-center justify-between px-6 pt-20 pb-5 relative overflow-hidden"
      style={{ perspective: '1400px' }}
    >
      {/* 3D Perspective Studio Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[190%] h-[58%] z-0 opacity-[0.42]"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: 'center bottom',
          backgroundImage:
            'linear-gradient(to right, rgba(14,116,144,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,116,144,0.16) 1px, transparent 1px)',
          backgroundSize: '54px 54px',
          maskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
        }}
      />

      {/* Ambient Back Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-14%] right-[-10%] w-[46%] h-[46%] rounded-full blur-3xl opacity-55"
        style={{ background: `radial-gradient(circle, ${primaryColor}28 0%, transparent 70%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-16%] left-[-10%] w-[48%] h-[48%] rounded-full blur-3xl opacity-55"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, transparent 70%)' }}
      />

      {/* Floating 3D Glossy Spheres */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], x: [0, 6, 0] }}
        transition={{ duration: 7.5, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden lg:block absolute top-[14%] left-[44%] w-12 h-12 rounded-full z-0"
        style={{
          background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${primaryColor}55 48%, ${primaryColor} 100%)`,
          boxShadow: `0 22px 34px -8px ${primaryColor}55, inset -6px -8px 14px rgba(10,36,54,0.28), inset 4px 4px 10px rgba(255,255,255,0.75)`,
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 16, 0], x: [0, -8, 0] }}
        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden xl:block absolute bottom-[18%] right-[6%] w-16 h-16 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #6ee7b7 44%, #059669 100%)',
          boxShadow: '0 24px 38px -8px rgba(5,150,105,0.45), inset -6px -8px 14px rgba(6,78,59,0.28), inset 4px 4px 10px rgba(255,255,255,0.78)',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -10, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden lg:block absolute top-[20%] right-[10%] w-9 h-9 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 30% 28%, #ffffff 0%, #bae6fd 52%, #38bdf8 100%)',
          boxShadow: '0 14px 24px -6px rgba(14,165,233,0.42), inset -3px -4px 8px rgba(3,105,161,0.22)',
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 11, 0] }}
        transition={{ duration: 8.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden xl:block absolute bottom-[22%] left-[4%] w-10 h-10 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 30% 28%, #ffffff 0%, #e2e8f0 56%, #94a3b8 100%)',
          boxShadow: '0 14px 24px -6px rgba(15,23,42,0.22), inset -3px -4px 8px rgba(51,65,85,0.2)',
        }}
      />

      {/* Top Left 3D Brand Badge */}
      {settings.interfaceConfig?.patient?.showLogo && (
        <div className="absolute top-6 left-6 sm:top-7 sm:left-8 flex items-center gap-2.5 z-20 px-3 py-2 rounded-2xl bg-gradient-to-b from-white to-[#edf4f9] border border-white border-b-[4px] border-b-[#c5d4e0] shadow-[0_12px_22px_-10px_rgba(15,42,60,0.24),inset_0_1px_0_rgba(255,255,255,1)]">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center border border-white/40 border-b-[3px] border-b-black/25 shadow-[0_6px_12px_-4px_rgba(14,116,144,0.45),inset_0_1px_0_rgba(255,255,255,0.4)]"
            style={{ background: `linear-gradient(145deg, #229ab8, ${primaryColor})` }}
          >
            {settings.logoUrl ? (
              <img src={settings.logoUrl} alt="Logo" className="h-5 w-auto object-contain brightness-0 invert" referrerPolicy="no-referrer" />
            ) : (
              <Activity size={17} className="text-white drop-shadow-sm" />
            )}
          </div>
          <span className="font-black text-slate-900 tracking-tight text-sm sm:text-base [text-shadow:0_1px_0_rgba(255,255,255,0.9)]">
            Saned DZ
          </span>
        </div>
      )}

      {/* Top Right 3D Language Selector */}
      <div className="absolute top-6 right-6 sm:top-7 sm:right-8 z-20 flex gap-1.5 bg-gradient-to-b from-[#e9f1f7] to-white p-1.5 rounded-2xl border border-white border-b-[4px] border-b-[#c5d4e0] shadow-[0_14px_26px_-10px_rgba(15,42,60,0.24),inset_0_2px_4px_rgba(15,42,60,0.08)]">
        {(["ar", "fr", "en"] as const).map((l) => (
          <button
            key={l}
            onClick={() => setLang(l)}
            className={`px-3.5 py-1.5 text-[11px] font-black rounded-xl transition-all cursor-pointer ${
              lang === l
                ? "bg-gradient-to-b from-slate-700 to-slate-950 text-white border border-slate-600/60 border-b-[3px] border-b-black shadow-[0_6px_12px_-4px_rgba(15,23,42,0.5),inset_0_1px_0_rgba(255,255,255,0.2)]"
                : "text-slate-600 hover:text-slate-950 hover:bg-white/80"
            }`}
          >
            {l === "ar" ? "العربية" : l === "fr" ? "FR" : "EN"}
          </button>
        ))}
      </div>

      {/* Subtle Studio Dimming when Scialitique Light is ON so the surgical LED beam pops vividly */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 z-[2] transition-opacity duration-500 ${
          isScialitiqueOn ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          background: 'radial-gradient(circle at 31% 33%, rgba(255,252,235,0.06) 0%, rgba(15,35,52,0.22) 56%, rgba(8,22,36,0.34) 100%)',
        }}
      />

      {/* Balanced 2-Column Main Stage (seamless transparent illustration + 3D hero content) */}
      <div className="z-10 w-full max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-center gap-6 md:gap-8 lg:gap-12 xl:gap-16 my-auto">
        {/* Dental Chair (true transparent PNG — shares exact page background; click anywhere to toggle scialitique light) */}
        <motion.div
          role="button"
          tabIndex={0}
          aria-label="Allumer ou éteindre le scialitique"
          aria-pressed={isScialitiqueOn}
          initial={{ opacity: 0, x: -30, scale: 0.96 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
          onClick={toggleScialitique}
          onKeyDown={(e) => {
            if (e.key === ' ' || e.key === 'Enter') {
              e.preventDefault();
              toggleScialitique();
            }
          }}
          className="hidden md:flex items-end justify-center shrink-0 select-none relative cursor-pointer focus:outline-none active:scale-[0.99] transition-transform"
        >
          <div className="relative inline-block">
            <img
              src={dentalChairHero}
              alt="Fauteuil dentaire"
              draggable={false}
              referrerPolicy="no-referrer"
              className={`h-[52vh] lg:h-[68vh] xl:h-[75vh] max-h-[650px] w-auto object-contain transition-[filter] duration-200 ${
                isScialitiqueOn
                  ? 'brightness-[1.05] drop-shadow-[0_24px_34px_rgba(253,224,71,0.28)]'
                  : 'drop-shadow-[0_22px_28px_rgba(14,116,144,0.20)] hover:drop-shadow-[0_24px_34px_rgba(14,116,144,0.28)]'
              }`}
            />

            {/* Volumetric Scialitique LED Light Beam + Lens Flare */}
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute inset-0 overflow-visible transition-opacity duration-300 ${
                isScialitiqueOn ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {/* Outer soft conical surgical daylight beam */}
              <svg
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                className="absolute inset-0 w-full h-full overflow-visible"
                style={{ mixBlendMode: 'screen' }}
              >
                <defs>
                  <linearGradient id="scialitiqueOuterBeam" x1="57%" y1="18%" x2="62%" y2="78%">
                    <stop offset="0%" stopColor="#fffef5" stopOpacity="0.98" />
                    <stop offset="18%" stopColor="#fef9c3" stopOpacity="0.72" />
                    <stop offset="55%" stopColor="#fefce8" stopOpacity="0.34" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="scialitiqueCoreBeam" x1="57%" y1="18%" x2="66%" y2="66%">
                    <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
                    <stop offset="28%" stopColor="#fef9c3" stopOpacity="0.82" />
                    <stop offset="72%" stopColor="#ffffff" stopOpacity="0.22" />
                    <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
                  </linearGradient>
                  <filter id="scialitiqueSoftBlur" x="-40%" y="-20%" width="180%" height="160%">
                    <feGaussianBlur stdDeviation="2.4" />
                  </filter>
                  <filter id="scialitiqueCoreBlur" x="-30%" y="-20%" width="160%" height="150%">
                    <feGaussianBlur stdDeviation="1.1" />
                  </filter>
                </defs>
                {/* Wide atmospheric cone aimed toward headrest, backrest & seat */}
                <polygon
                  points="51,18.5 63,19.2 98,74 34,76"
                  fill="url(#scialitiqueOuterBeam)"
                  filter="url(#scialitiqueSoftBlur)"
                />
                {/* Intense focused central surgical beam */}
                <polygon
                  points="54,18.8 61,19.2 88,65 50,67"
                  fill="url(#scialitiqueCoreBeam)"
                  filter="url(#scialitiqueCoreBlur)"
                />
              </svg>

              {/* Soft focused light pool resting on the chair cushion / backrest */}
              <div
                className="absolute rounded-full blur-2xl"
                style={{
                  left: '44%',
                  top: '44%',
                  width: '48%',
                  height: '28%',
                  transform: 'rotate(-14deg)',
                  background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.78) 0%, rgba(254,249,195,0.45) 45%, rgba(255,255,255,0) 78%)',
                }}
              />

              {/* Bright glowing halo directly at the LED lens face */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full blur-md"
                style={{
                  left: '57.3%',
                  top: '19.2%',
                  width: '21%',
                  height: '11%',
                  transform: 'translate(-50%, -50%) rotate(10deg)',
                  background: 'radial-gradient(ellipse at center, rgba(255,255,255,1) 0%, rgba(254,249,195,0.92) 38%, rgba(253,224,71,0.35) 68%, rgba(255,255,255,0) 100%)',
                  boxShadow: '0 0 36px 12px rgba(255,252,220,0.85), 0 0 64px 20px rgba(253,224,71,0.35)',
                }}
              />

              {/* Individual crisp LED bulb cores */}
              <span
                className="absolute w-3.5 h-2.5 rounded-full bg-white -translate-x-1/2 -translate-y-1/2 shadow-[0_0_12px_4px_rgba(255,255,255,1),0_0_22px_8px_rgba(254,240,138,0.9)]"
                style={{ left: '54.2%', top: '19.2%' }}
              />
              <span
                className="absolute w-4 h-3 rounded-full bg-white -translate-x-1/2 -translate-y-1/2 shadow-[0_0_14px_5px_rgba(255,255,255,1),0_0_26px_9px_rgba(254,240,138,0.95)]"
                style={{ left: '57.6%', top: '18.9%' }}
              />
              <span
                className="absolute w-3.5 h-2.5 rounded-full bg-white -translate-x-1/2 -translate-y-1/2 shadow-[0_0_12px_4px_rgba(255,255,255,1),0_0_22px_8px_rgba(254,240,138,0.9)]"
                style={{ left: '61.2%', top: '19.5%' }}
              />
            </div>
          </div>
        </motion.div>

        {/* Main 3D Stage */}
        <motion.div
          initial={{ opacity: 0, y: 26, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          style={{
            transform: `perspective(1200px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
            transformStyle: 'preserve-3d',
            transition: 'transform 0.2s ease-out',
          }}
          className="z-10 text-center max-w-xl w-full flex flex-col items-center"
        >
        {/* Floating 3D Extruded Logo Cube + Breathing Floor Shadow */}
        <div className="flex flex-col items-center mb-5 sm:mb-6" style={{ transform: 'translateZ(50px)' }}>
          <motion.div
            animate={{
              y: [0, -12, 0],
              rotateY: [-10, 10, -10],
              rotateX: [6, -3, 6],
            }}
            transition={{
              duration: 7,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformStyle: 'preserve-3d' }}
            className="relative"
          >
            {/* Outer soft halo */}
            <div
              aria-hidden="true"
              className="absolute -inset-4 rounded-[44px] blur-2xl opacity-35"
              style={{ backgroundColor: primaryColor }}
            />

            {/* Back 3D extruded depth slab */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[34px]"
              style={{
                background: 'linear-gradient(160deg, #0b4a5c 0%, #07303c 100%)',
                transform: 'translate3d(0px, 12px, -18px)',
                boxShadow: '0 14px 28px -8px rgba(7,48,60,0.45)',
              }}
            />

            {/* Middle 3D depth rim */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[34px]"
              style={{
                background: 'linear-gradient(160deg, #0e6077 0%, #093f4f 100%)',
                transform: 'translate3d(0px, 6px, -9px)',
              }}
            />

            {/* Front glossy 3D face */}
            <div
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-[30px] flex items-center justify-center border border-white/40 overflow-hidden"
              style={{
                background: `linear-gradient(145deg, #2fb0cf 0%, ${primaryColor} 54%, #0a4e61 100%)`,
                boxShadow:
                  'inset 0 3px 2px rgba(255,255,255,0.55), inset 0 -6px 14px rgba(6,40,52,0.45), 0 18px 36px -10px rgba(14,116,144,0.48)',
              }}
            >
              {/* Glossy top curved reflection */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-6 -left-6 w-40 h-20 rounded-full opacity-35"
                style={{
                  background: 'linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0) 100%)',
                  transform: 'rotate(-16deg)',
                }}
              />
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt="Logo"
                  className="relative z-10 w-14 h-14 sm:w-16 sm:h-16 object-contain brightness-0 invert drop-shadow-[0_6px_8px_rgba(0,0,0,0.3)]"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <Activity
                  size={52}
                  strokeWidth={2.5}
                  className="relative z-10 text-white drop-shadow-[0_6px_8px_rgba(5,32,42,0.45)]"
                />
              )}
            </div>
          </motion.div>

          {/* Breathing Ground Shadow Oval under the 3D Logo */}
          <motion.div
            aria-hidden="true"
            animate={{ scale: [1, 0.82, 1], opacity: [0.32, 0.18, 0.32] }}
            transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
            className="mt-5 w-24 h-4 rounded-full blur-md"
            style={{ background: 'radial-gradient(ellipse at center, rgba(10,48,66,0.65) 0%, rgba(10,48,66,0) 72%)' }}
          />
        </div>

        {/* 3D Raised Status Pill */}
        <div
          style={{ transform: 'translateZ(24px)' }}
          className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-gradient-to-b from-white via-[#f9fcff] to-[#e9f2f8] border border-white border-b-[4px] border-b-[#c2d4e2] shadow-[0_12px_22px_-8px_rgba(15,42,60,0.22),inset_0_2px_0_rgba(255,255,255,1)] mb-4 sm:mb-5 select-none"
        >
          <span
            className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
            style={{
              background: 'radial-gradient(circle at 30% 30%, #86efac, #10b981 60%, #047857)',
              boxShadow: '0 0 8px rgba(16,185,129,0.7)',
            }}
          />
          <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-[0.22em] text-slate-600">
            {lang === 'ar' ? 'نظام التسيير الذكي للعيادة' : (lang === 'en' ? 'Smart Clinic Management System' : 'Système de Gestion Intelligent')}
          </span>
        </div>

        {/* 3D Extruded Hero Title: Saned DZ */}
        <h1
          style={{ transform: 'translateZ(42px)' }}
          className="text-5xl sm:text-6xl lg:text-7xl xl:text-8xl font-black tracking-tighter leading-none mb-4 select-none whitespace-nowrap"
        >
          <span
            className="inline-block text-[#0b1f33]"
            style={{
              textShadow:
                '0 1px 0 #1e3a52, 0 2px 0 #2b4a64, 0 3px 0 #395b77, 0 4px 0 #486b88, 0 5px 0 #587b99, 0 6px 0 #b8c9d8, 0 7px 0 #a3b6c7, 0 14px 22px rgba(11,31,51,0.32)',
            }}
          >
            Saned
          </span>{' '}
          <span
            className="inline-block"
            style={{
              color: primaryColor,
              textShadow:
                '0 1px 0 #0c627a, 0 2px 0 #0a5368, 0 3px 0 #084657, 0 4px 0 #063947, 0 5px 0 #042c37, 0 6px 0 rgba(14,116,144,0.35), 0 16px 26px rgba(14,116,144,0.38)',
            }}
          >
            DZ
          </span>
        </h1>

        {/* Subtitle & 3D Beveled Feature Chips */}
        <div className="mb-7 sm:mb-8 space-y-4" style={{ transform: 'translateZ(20px)' }}>
          <p className="text-xl sm:text-2xl md:text-3xl font-black text-slate-800 tracking-tight leading-tight [text-shadow:0_2px_0_rgba(255,255,255,0.9),0_6px_14px_rgba(15,42,60,0.12)]">
            {lang === 'ar' ? 'الدعم الفني والتقني لعيادتكم الطبية' : (lang === 'en' ? 'Technical support for your medical clinic' : 'Le support technique pour votre clinique')}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] md:text-xs font-extrabold uppercase tracking-[0.22em] text-slate-600">
            <span className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-white to-[#ebf3f8] border border-white border-b-[3px] border-b-[#c2d4e2] shadow-[0_8px_16px_-8px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 transition-transform cursor-default">
              {lang === 'ar' ? 'فعالية' : (lang === 'en' ? 'EFFICIENCY' : 'EFFICACITÉ')}
            </span>
            <span className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-white to-[#ebf3f8] border border-white border-b-[3px] border-b-[#c2d4e2] shadow-[0_8px_16px_-8px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 transition-transform cursor-default">
              {lang === 'ar' ? 'حداثة' : (lang === 'en' ? 'MODERNITY' : 'MODERNITÉ')}
            </span>
            <span className="px-4 py-1.5 rounded-xl bg-gradient-to-b from-white to-[#ebf3f8] border border-white border-b-[3px] border-b-[#c2d4e2] shadow-[0_8px_16px_-8px_rgba(15,42,60,0.22),inset_0_1px_0_rgba(255,255,255,1)] hover:-translate-y-0.5 transition-transform cursor-default">
              {lang === 'ar' ? 'أمان' : (lang === 'en' ? 'SECURITY' : 'SÉCURITÉ')}
            </span>
          </div>
        </div>

        {/* Tactile 3D Extruded CTA Button */}
        <div
          style={{ transform: 'translateZ(36px)' }}
          className="flex flex-col gap-6 items-center w-full max-w-sm mx-auto"
        >
          <button
            type="button"
            onClick={onLogin}
            className="group relative w-full px-10 py-4 text-white rounded-2xl font-extrabold text-xl border border-white/35 border-b-[7px] border-b-[#074c45] flex items-center justify-center gap-3 overflow-hidden cursor-pointer transition-all duration-150 hover:-translate-y-0.5 active:translate-y-[5px] active:border-b-[2px]"
            style={{
              background: `linear-gradient(135deg, #1ea3c2 0%, ${primaryColor} 38%, #0ea47a 82%, #10b981 100%)`,
              boxShadow:
                '0 20px 34px -10px rgba(14,116,144,0.48), 0 8px 16px -6px rgba(16,185,129,0.34), inset 0 2px 1px rgba(255,255,255,0.45)',
            }}
          >
            {/* Glossy shine sweep */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 -left-full w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-white/35 to-transparent transition-all duration-700 group-hover:left-[130%]"
            />
            <span className="relative z-10 [text-shadow:0_2px_4px_rgba(4,47,46,0.4)]">
              {lang === 'ar' ? 'الدخول إلى النظام' : (lang === 'en' ? 'Access system' : 'Accéder au système')}
            </span>
          </button>
        </div>
      </motion.div>
      </div>

      {/* Footer Info (in normal flex flow so it NEVER overlaps the CTA button) */}
      <footer className="relative z-10 mt-6 text-center shrink-0">
        <p className="text-slate-500/85 text-xs font-semibold uppercase tracking-widest [text-shadow:0_1px_0_rgba(255,255,255,0.9)]">
          © 2026 Saned DZ • Professional Medical Management
        </p>
      </footer>
    </div>
  );
};

const RoleSelectionPage = ({ onSelect, onBack, settings, lang }: { onSelect: (role: "doctor" | "nurse" | "patient") => void, onBack: () => void, settings: any, lang: 'ar' | 'fr' | 'en' }) => {
  const primaryColor = settings.primaryColor || '#0e7490';
  const roles = [
    {
      id: "doctor",
      title: lang === 'ar' ? "طبيب" : (lang === 'en' ? "Doctor" : "Médecin"),
      image: standingDentistHeroClean,
      alt: "Médecin debout",
      imageClass: "h-[46vh] sm:h-[54vh] lg:h-[64vh] xl:h-[70vh] max-h-[590px]",
      hoverShadow: "group-hover:drop-shadow-[0_26px_38px_rgba(14,116,144,0.34)]",
      pillClass: "from-[#1ea3c2] to-[#0e7490] border-b-[#084c5e] shadow-[0_14px_26px_-8px_rgba(14,116,144,0.48)]",
      enabled: settings.interfaceConfig?.doctor?.enabled !== false,
    },
    {
      id: "nurse",
      title: lang === 'ar' ? "ممرض(ة)" : (lang === 'en' ? "Nurse" : "Infirmier(e)"),
      image: nurseReceptionHeroClean,
      alt: "Infirmière au bureau d'accueil",
      imageClass: "h-[40vh] sm:h-[47vh] lg:h-[55vh] xl:h-[60vh] max-h-[510px]",
      hoverShadow: "group-hover:drop-shadow-[0_26px_38px_rgba(13,148,136,0.34)]",
      pillClass: "from-[#2dd4bf] via-[#10b981] to-[#0d9488] border-b-[#065f46] shadow-[0_14px_26px_-8px_rgba(13,148,136,0.45)]",
      enabled: settings.interfaceConfig?.nurse?.enabled !== false,
    },
  ].filter(r => r.enabled);

  return (
    <div
      className="min-h-screen bg-gradient-to-br from-[#eaf3f9] via-[#f6fbff] to-[#d9e8f2] flex flex-col items-center justify-end sm:justify-center px-4 sm:px-8 pt-20 pb-8 relative overflow-hidden"
      style={{ perspective: '1400px' }}
    >
      {/* 3D Perspective Studio Floor Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/2 -translate-x-1/2 w-[190%] h-[58%] z-0 opacity-[0.42]"
        style={{
          transform: 'perspective(820px) rotateX(68deg)',
          transformOrigin: 'center bottom',
          backgroundImage:
            'linear-gradient(to right, rgba(14,116,144,0.16) 1px, transparent 1px), linear-gradient(to bottom, rgba(14,116,144,0.16) 1px, transparent 1px)',
          backgroundSize: '54px 54px',
          maskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
          WebkitMaskImage: 'radial-gradient(ellipse 60% 78% at 50% 62%, black 20%, transparent 78%)',
        }}
      />

      {/* Ambient Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[-12%] left-[-10%] w-[44%] h-[44%] rounded-full blur-3xl opacity-50 z-0"
        style={{ background: `radial-gradient(circle, ${primaryColor}26 0%, transparent 70%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-12%] right-[-10%] w-[46%] h-[46%] rounded-full blur-3xl opacity-50 z-0"
        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.22) 0%, transparent 70%)' }}
      />

      {/* Floating 3D Glossy Spheres */}
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, -14, 0], x: [0, 5, 0] }}
        transition={{ duration: 7.2, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden md:block absolute top-[20%] left-[9%] w-16 h-16 rounded-full z-0"
        style={{
          background: `radial-gradient(circle at 32% 28%, #ffffff 0%, ${primaryColor}55 48%, ${primaryColor} 100%)`,
          boxShadow: `0 22px 34px -8px ${primaryColor}55, inset -6px -8px 14px rgba(10,36,54,0.28), inset 4px 4px 10px rgba(255,255,255,0.75)`,
        }}
      />
      <motion.div
        aria-hidden="true"
        animate={{ y: [0, 14, 0], x: [0, -7, 0] }}
        transition={{ duration: 8.6, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none hidden md:block absolute bottom-[18%] right-[9%] w-20 h-20 rounded-full z-0"
        style={{
          background: 'radial-gradient(circle at 32% 28%, #ffffff 0%, #6ee7b7 44%, #059669 100%)',
          boxShadow: '0 24px 38px -8px rgba(5,150,105,0.45), inset -6px -8px 14px rgba(6,78,59,0.28), inset 4px 4px 10px rgba(255,255,255,0.78)',
        }}
      />

      {/* Top Left 3D Back Button */}
      <button
        onClick={onBack}
        className="absolute top-6 left-6 sm:top-8 sm:left-8 z-20 flex items-center gap-2 px-4 py-2 rounded-2xl bg-gradient-to-b from-white to-[#fff4f4] border border-white border-b-[4px] border-b-rose-200 shadow-[0_12px_20px_-8px_rgba(225,29,72,0.22),inset_0_1px_0_rgba(255,255,255,1)] text-red-500 hover:text-red-600 transition-all hover:-translate-y-0.5 active:translate-y-0.5 font-bold text-sm cursor-pointer"
      >
        <ArrowLeft size={18} className="stroke-red-500" />
        <span className="hidden sm:inline">
          {lang === 'ar' ? 'رجوع' : (lang === 'en' ? 'Back' : 'Retour')}
        </span>
      </button>

      <div className={`z-10 w-full max-w-7xl mx-auto flex flex-col ${roles.length === 2 ? 'md:flex-row' : 'md:flex-row'} items-center md:items-end justify-center gap-12 md:gap-20 lg:gap-32 xl:gap-44 relative`}>
        {roles.map((role, idx) => (
          <motion.button
            key={role.id}
            type="button"
            initial={{ opacity: 0, y: 30, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ delay: idx * 0.12, duration: 0.65, ease: "easeOut" }}
            whileHover={{ y: -8, scale: 1.03 }}
            whileTap={{ y: 2, scale: 0.98 }}
            onClick={() => onSelect(role.id as any)}
            className="group relative flex flex-col items-center justify-end gap-5 focus:outline-none cursor-pointer bg-transparent border-0 p-0 select-none"
          >
            <img
              src={role.image}
              alt={role.alt}
              draggable={false}
              referrerPolicy="no-referrer"
              className={`${role.imageClass} w-auto object-contain object-bottom drop-shadow-[0_22px_28px_rgba(14,116,144,0.18)] ${role.hoverShadow} transition-[filter] duration-300`}
            />
            <span
              className={`px-9 py-3 rounded-2xl bg-gradient-to-b ${role.pillClass} text-white text-xl sm:text-2xl font-black tracking-tight border border-white/35 border-b-[5px] transition-all duration-200 group-hover:scale-105`}
            >
              {role.title}
            </span>
          </motion.button>
        ))}
      </div>
    </div>
  );
};





const PRESCRIPTION_SUGGESTIONS = {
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

const MedicalDocument = ({ 
  type, 
  patient, 
  initialData,
  lang, 
  onClose, 
  medicines, 
  setMedicines, 
  medicineCategories, 
  setMedicineCategories, 
  hiddenCategories, 
  setHiddenCategories, 
  previewMode, 
  template, 
  rows, 
  setRows, 
  suggestions, 
  setSuggestions, 
  onOpenTemplateSettings,
  absenceTemplate,
  setAbsenceTemplate,
  reportPresets,
  setReportPresets,
  referralPresets,
  setReferralPresets,
  stoppageTemplate,
  setStoppageTemplate,
  labsBank,
  setLabsBank,
  xrayBank,
  setXrayBank,
  setSuccessToast,
  showConfirm,
  usageCounts,
  incrementUsage
}: { 
  type: string, 
  patient: any | null, 
  initialData?: any,
  lang: "fr" | "en", 
  onClose: () => void,
  medicines: any[],
  setMedicines: (m: any[]) => void,
  medicineCategories: any[],
  setMedicineCategories: (c: any[]) => void,
  hiddenCategories: string[],
  setHiddenCategories: (h: string[]) => void,
  previewMode: 'desktop' | 'tablet' | 'mobile',
  template: any,
  rows: any[],
  setRows: (rows: any[]) => void,
  suggestions: any,
  setSuggestions: (s: any) => void,
  onOpenTemplateSettings?: () => void,
  absenceTemplate: string,
  setAbsenceTemplate: (t: string) => void,
  stoppageTemplate: string,
  setStoppageTemplate: (t: string) => void,
  reportPresets: {id: string, title: string, content: string}[],
  setReportPresets: (p: {id: string, title: string, content: string}[]) => void,
  referralPresets: {id: string, title: string, content: string}[],
  setReferralPresets: (p: {id: string, title: string, content: string}[]) => void,
  labsBank: string[],
  setLabsBank: (b: string[]) => void,
  xrayBank: string[],
  setXrayBank: (b: string[]) => void,
  setSuccessToast: (val: any) => void,
  showConfirm: (title: string, message: string, onConfirm: () => void, type?: 'danger' | 'warning' | 'info', isAlert?: boolean) => void,
  usageCounts: Record<string, number>,
  incrementUsage: (item: string) => void
}) => {
  const activePresets = type === 'referral' ? (referralPresets || []) : (reportPresets || []);
  const setActivePresets = type === 'referral' ? setReferralPresets : setReportPresets;

  const [reportText, setReportText] = useState("");
  const [absDays, setAbsDays] = useState("1");
  const [absStartDate, setAbsStartDate] = useState(logic.toLocalISO(new Date()));
  const [editingReportPreset, setEditingReportPreset] = useState<{id: string, title: string, content: string} | null>(null);
  const [isAddingReportPreset, setIsAddingReportPreset] = useState(false);
  const [newPresetTitle, setNewPresetTitle] = useState("");
  const [docListItems, setDocListItems] = useState<string[]>([]);
  const [docBankSearch, setDocBankSearch] = useState("");
  
  const bank = useMemo(() => {
    const rawBank = type === 'labs' ? (labsBank || []) : (xrayBank || []);
    return [...rawBank].sort((a, b) => (usageCounts[b] || 0) - (usageCounts[a] || 0));
  }, [type, labsBank, xrayBank, usageCounts]);

  const setBank = type === 'labs' ? setLabsBank : setXrayBank;
  const [customDocTitle, setCustomDocTitle] = useState("");
  const [isTitleMenuOpen, setIsTitleMenuOpen] = useState(false);
  const [leaveType, setLeaveType] = useState<'absence' | 'stoppage'>('absence');
  const [isAddItemModalOpen, setIsAddItemModalOpen] = useState(false);
  const [newItemText, setNewItemText] = useState("");
  const [presetContextMenu, setPresetContextMenu] = useState<{ x: number, y: number, preset?: any, medicine?: any } | null>(null);
  const [bankContextMenu, setBankContextMenu] = useState<{ x: number, y: number, item: string } | null>(null);
  const [editingBankItem, setEditingBankItem] = useState<{ original: string, current: string } | null>(null);
  const [isPreviewFullScreen, setIsPreviewFullScreen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState<number>(65);

  useEffect(() => {
    if (initialData) {
      if (initialData.title) setCustomDocTitle(initialData.title);
      if (initialData.content) setReportText(initialData.content);
      if (initialData.rows) setRows(initialData.rows);
    }
  }, [initialData, setRows]);

  const handlePrint = useCallback(() => {
    try {
      printElement('printable-document');
    } catch (err) {
      console.error("printElement failed, trying window.print:", err);
      if (typeof window !== 'undefined') {
        window.print();
      }
    }
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Listen for Ctrl+P or Cmd+P
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        e.stopPropagation();
        handlePrint();
      }
    };
    // Use capture to catch it before other listeners
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [handlePrint]);

  const processPlaceholders = (text: string) => {
    if (!text) return "";
    const isMan = patient?.gender === 'man';
    
    const docName = template.doctorNameFr;
    
    return text
      .replace(/{{doctor}}/g, docName)
      .replace(/Dr\.\s*Dr\./g, 'Dr.')
      .replace(/Dr\s+Dr/g, 'Dr')
      .replace(/{{patient}}/g, patient?.full_name || "..................")
      .replace(/{{days}}/g, absDays)
      .replace(/{{date}}/g, (() => {
        const d = new Date(absStartDate);
        return isNaN(d.getTime()) ? "" : d.toLocaleDateString();
      })())
      .replace(/{{title}}/g, (isMan ? 'Patient' : 'Patiente'))
      .replace(/{{prefix}}/g, (isMan ? 'Mr' : 'Mme'))
      .replace(/{{born}}/g, (isMan ? 'né' : 'née'))
      .replace(/{{he_she}}/g, (isMan ? 'Il' : 'Elle'))
      .replace(/{{concerned}}/g, (isMan ? 'concerné' : 'concernée'))
      .replace(/{{his_her}}/g, (isMan ? 'Son' : 'Sa'));
  };

  const formatAbsence = (templateStr: string) => {
    return processPlaceholders(templateStr);
  };
  const [activeCategory, setActiveCategory] = useState<string | null>(medicineCategories[0]?.id || null);
  const [selectorView, setSelectorView] = useState<'categories' | 'medicines' | null>(type === 'prescription2' ? null : (medicineCategories[0]?.id ? 'medicines' : 'categories'));
  const [medSearch, setMedSearch] = useState("");
  const [draftRow, setDraftRow] = useState({ medicine: '', dosage: '', form: '', quantity: '', instructions: '', duration: '' });
  const [activeField, setActiveField] = useState<'form' | 'dosage' | 'quantity' | 'instructions' | 'duration' | null>(null);
  const [isEditingSuggestions, setIsEditingSuggestions] = useState(false);
  const [isManagingMedicines, setIsManagingMedicines] = useState(false);
  const [managementTab, setManagementTab] = useState<'categories' | 'medicines'>('categories');
  const [newMedicineName, setNewMedicineName] = useState("");
  const [editingMedicineId, setEditingMedicineId] = useState<string | null>(null);
  const [_editingCategoryData, setEditingCategoryData] = useState<{id: string, fr: string, ar?: string, emoji: string} | null>(null);
  const [newCategoryData, setNewCategoryData] = useState({ fr: "", ar: "", emoji: "💊" });

  const _updateRow = (index: number, field: string, value: string) => {
    const newRows = [...rows];
    newRows[index] = { ...newRows[index], [field]: value };
    setRows(newRows);
  };

  const titles = useMemo(() => ({
    en: {
      prescription: 'Prescription', prescription2: 'Prescription', report: 'Medical Report', absence: 'Absence Justification', 
      stoppage: 'Work Stoppage', referral: 'Referral Letter', labs: 'Lab Request', 
      xray: 'X-Ray Request', invoice: 'Treatment Invoice'
    },
    fr: {
      prescription: 'Ordonnance', prescription2: 'Ordonnance', report: 'Rapport / Certificat Médical', absence: 'Justification d\'Absence', 
      stoppage: 'Arrêt de Travail', referral: 'Lettre d\'Orientation', labs: 'Demande d\'Analyses', 
      xray: 'Demande de Radio'
    }
  }), []);

  const currentTitle = useMemo(() => {
    const typesWithTitleOptions = ['absence', 'stoppage', 'report', 'referral', 'labs', 'xray'];
    if (typesWithTitleOptions.includes(type as string) && !customDocTitle) return "";
    return customDocTitle || (titles['fr'] as any)[type] || "";
  }, [customDocTitle, type, titles]);
  const date = new Date().toLocaleDateString('fr-FR');

  const renderPreviewContent = (customId = "printable-document") => {
    const isPrescriptionType = type === 'prescription' || type === 'prescription2';
    const paperWidthClass = isPrescriptionType ? 'w-[14.8cm]' : 'w-[21cm]';
    const paperHeightClass = isPrescriptionType ? 'min-h-[21cm]' : 'min-h-[29.7cm]';
    
    return (
    <div 
      id={customId}
      dir="ltr"
      className={`bg-white shadow-2xl flex flex-col font-sans text-black transition-all duration-300 origin-top relative ${
        previewMode === 'mobile' ? 'w-[375px] min-h-[667px] p-6 text-[10px]' : 
        previewMode === 'tablet' ? 'w-[768px] min-h-[1024px] p-8 text-[14px]' : 
        `${paperWidthClass} ${paperHeightClass} pt-10 px-10 pb-6`
      } my-4 mx-auto print:my-0 print:pt-10 print:px-10 print:pb-6 print:shadow-none overflow-visible`}
    >
      {/* Modern Dual-Language Clinic Header */}
      <div className={`flex flex-col border-b-2 border-black shrink-0 ${previewMode === 'mobile' ? 'pb-2 mb-4' : 'pb-6 mb-8'}`}>
        <div className="flex justify-between items-start w-full mb-2 gap-4 text-black">
          <div className="text-left flex-1 space-y-0.5">
            <h1 className={`${previewMode === 'mobile' ? 'text-xs' : 'text-xl'} font-black uppercase leading-tight text-black`}>{template.clinicNameFr}</h1>
            <p className={`${previewMode === 'mobile' ? 'text-[8px]' : 'text-[10px]'} font-bold text-slate-500 uppercase tracking-widest`}>{template.doctorNameFr}</p>
            <p className={`${previewMode === 'mobile' ? 'text-[7px]' : 'text-[9px]'} font-medium text-slate-400 uppercase tracking-widest`}>{template.specialtyFr}</p>
          </div>
          
          <div className="shrink-0 flex flex-col items-center">
            <div className={`${previewMode === 'mobile' ? 'w-10 h-10' : 'w-16 h-16'} bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg`}>
              <Stethoscope size={previewMode === 'mobile' ? 20 : 32} />
            </div>
          </div>
          
              <div className="text-right flex-1 space-y-0.5">
                <h1 className={`${previewMode === 'mobile' ? 'text-xs' : 'text-xl'} font-black uppercase leading-tight text-black`}>{template.clinicNameFr}</h1>
                <p className={`${previewMode === 'mobile' ? 'text-[8px]' : 'text-[10px]'} font-bold text-slate-500 uppercase tracking-widest`}>{template.doctorNameFr}</p>
                <p className={`${previewMode === 'mobile' ? 'text-[7px]' : 'text-[9px]'} font-medium text-slate-400 uppercase tracking-widest`}>{template.specialtyFr}</p>
              </div>
        </div>
      </div>

      {/* Document Title Section */}
      {currentTitle && (
        <div className="flex justify-center mb-8 shrink-0">
          <span className={`inline-block bg-black text-white rounded-full font-black uppercase tracking-[0.2em] ${previewMode === 'mobile' ? 'px-6 py-1.5 text-[10px]' : 'px-12 py-3 text-xl'}`}>
            {currentTitle}
          </span>
        </div>
      )}

      {/* Structured Patient info Section */}
      <div className="flex justify-between items-end mb-10 shrink-0">
        <div className="flex items-center gap-10">
          <div className="space-y-1">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Patient</p>
            <p className={`${previewMode === 'mobile' ? 'text-sm' : 'text-xl'} font-black text-black leading-none uppercase`}>
              {patient?.full_name || "...................................."}
            </p>
          </div>
          <div className="w-px h-10 bg-slate-200"></div>
          <div className="space-y-1">
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">Age</p>
            <p className={`${previewMode === 'mobile' ? 'text-xs' : 'text-base'} font-black text-slate-700 leading-none`}>
              {patient?.age ? `${patient.age} ans` : "---"}
            </p>
          </div>
        </div>
        
        <div className="text-right space-y-1">
          <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest leading-none">{lang === 'en' ? 'Date' : 'Date'}</p>
          <p className={`${previewMode === 'mobile' ? 'text-xs' : 'text-base'} font-black text-slate-900 leading-none`}>{date}</p>
        </div>
      </div>

      <div className="flex-1 relative min-h-0 text-black flex flex-col">
        <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
          <Stethoscope size={400} />
        </div>
        
        <div className="relative z-10 space-y-6 flex-1">
          {(type === 'prescription' || type === 'prescription2') ? (
            <div className="space-y-6">
              <div className="flex items-center gap-2 mb-4">
                <span className="text-5xl font-serif italic text-slate-100 transform -rotate-12 translate-y-1">Rp.</span>
                <div className="flex-1 h-[1px] bg-slate-100 mt-4"></div>
              </div>

              <div className="flex flex-col gap-y-8 w-full">
                {rows.map((row, idx) => row.medicine && (
                  <div key={idx} className="space-y-2 relative ps-0 group">
                    <div className="flex flex-col">
                      <div className="flex items-baseline gap-4">
                        <span className="text-xl font-bold text-black shrink-0">-</span>
                        <p className="font-black text-xl uppercase tracking-tight text-black flex items-baseline gap-2 flex-wrap">
                          <span className="break-words">{row.medicine}</span>
                          {row.dosage && <span className="text-xs text-slate-400 font-bold lowercase shrink-0">({row.dosage})</span>}
                        </p>
                        {row.quantity && (
                          <div className="text-sm font-black shrink-0 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded italic">
                            x{row.quantity}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col italic text-slate-500 mt-1 ps-6">
                        {row.instructions && <p className="text-sm font-bold leading-tight border-s border-slate-200 ps-2 whitespace-pre-wrap">{row.instructions}</p>}
                        {row.duration && <p className="text-sm font-medium leading-tight text-slate-400 ps-2">{row.duration}</p>}
                      </div>
                    </div>
                  </div>
                ))}

                {/* Live Preview Row (Draft) */}
                {(draftRow.medicine || draftRow.dosage || draftRow.form || draftRow.quantity || draftRow.instructions || draftRow.duration) && (
                  <div className="space-y-2 opacity-40 border-s-4 border-blue-500/20 ps-4 animate-pulse">
                    <div className="flex flex-col">
                      <div className="flex items-baseline gap-4">
                        <span className="text-xl font-bold text-blue-400 shrink-0">-</span>
                        <p className="font-black text-xl text-blue-900 uppercase tracking-tight">
                          {draftRow.medicine || "....."}
                          {draftRow.dosage && <span className="ms-2 text-xs text-blue-400 font-bold lowercase">({draftRow.dosage})</span>}
                        </p>
                        {draftRow.quantity && <div className="text-sm font-black italic">x{draftRow.quantity}</div>}
                      </div>
                      <div className="flex flex-col italic text-blue-800 space-y-1 mt-1 text-sm ps-6">
                        <p>{draftRow.instructions || "....."}</p>
                        <p className="text-blue-400">{draftRow.duration || "....."}</p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : type === 'absence' ? (
            <div className="space-y-4 text-lg text-black">
              <p className="whitespace-pre-wrap">{leaveType === 'absence' ? formatAbsence(absenceTemplate) : processPlaceholders(stoppageTemplate)}</p>
            </div>
          ) : (type === 'labs' || type === 'xray') ? (
             <div className="py-4 text-black">
               <div className={`gap-x-12 ${docListItems.filter(item => item.trim() !== "").length > 6 ? 'columns-2' : 'flex flex-col gap-3'}`}>
                 {docListItems.filter(item => item.trim() !== "").length > 0 ? (
                   docListItems.filter(item => item.trim() !== "").map((item, idx) => (
                     <div key={idx} className="text-lg font-black border-b border-slate-50 pb-2 mb-4 flex gap-4 items-baseline break-inside-avoid-column text-black">
                        <span className="text-slate-300 font-mono text-xs shrink-0">{idx + 1}.</span>
                        <span className="uppercase leading-tight">{processPlaceholders(item)}</span>
                     </div>
                   ))
                 ) : (
                    <div className="space-y-8 opacity-10 mt-10">
                      {[1,2,3,4,5].map(i => (
                        <div key={i} className="h-px bg-black w-full text-black"></div>
                      ))}
                    </div>
                 )}
               </div>
             </div>
          ) : (
            <div className="py-2 space-y-6 text-black flex-1 flex flex-col font-serif">
              <p className="text-lg leading-[1.8] whitespace-pre-wrap font-medium text-slate-800">
                {processPlaceholders(reportText) || "........................................................................................................................................................................................................................"}
              </p>

              {/* Show prescription rows in referral/orientation if present */}
              {type === 'referral' && rows.some(r => r.medicine) && (
                <div className="mt-8 pt-8 border-t border-dotted border-slate-200">
                  <div className="flex items-center gap-3 mb-6 shrink-0">
                    <div className="w-8 h-8 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-center text-slate-400">
                      <Pill size={16} />
                    </div>
                    <h4 className="font-black uppercase tracking-widest text-[10px] text-slate-400">Prescription suggérée</h4>
                  </div>
                  <div className="grid grid-cols-2 gap-x-8 gap-y-4">
                    {rows.map((row, idx) => row.medicine && (
                      <div key={idx} className="space-y-0.5">
                        <div className="flex items-baseline gap-2">
                           <div className="w-1 h-1 rounded-full bg-slate-300"></div>
                           <p className="font-black text-sm uppercase leading-tight text-black">{row.medicine} {row.dosage && <span className="text-[10px] text-slate-400">({row.dosage})</span>}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

      <div className="mt-auto shrink-0 pt-2 no-scrollbar">
        <div className="flex justify-between items-end mb-6 px-2">
          <div className="flex flex-col gap-1 max-w-[60%]">
             <div className="flex items-center gap-2 mb-1">
               <div className="w-1 h-1 rounded-full bg-black"></div>
               <p className="text-[10px] font-black text-black uppercase tracking-widest leading-none">{template.clinicNameFr}</p>
             </div>
             <p className="text-[9px] font-bold text-slate-400 leading-tight">
               {template.addressFr}
             </p>
          </div>
          
          <div className="flex flex-col items-center">
            <div className="w-40 h-20 border-2 border-slate-100 rounded-[2.5rem] border-dashed mb-2 flex flex-col items-center justify-center opacity-40">
               <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">Cachet du Docteur</span>
            </div>
            <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">Dr. {template.doctorNameFr}</p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 text-black">
          <div className="text-[10px] font-bold text-slate-300 leading-tight text-center flex items-center justify-center gap-10 uppercase tracking-[0.3em]">
            {template.phone && <span className="font-mono">{template.phone}</span>}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
};

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`fixed inset-0 z-[150] bg-slate-950/80 backdrop-blur-xl flex flex-col print:static print:inset-auto print:bg-white overflow-hidden md:p-4 shadow-2xl`}
    >
      {/* Universal Header (Professional Grey Theme) */}
      <div className="py-2 px-6 bg-slate-100 text-slate-800 shrink-0 flex items-center justify-between shadow-md z-20 no-print border-b border-slate-200">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border border-slate-200 shadow-sm transition-transform hover:scale-110">
            <Layout size={20} className="text-blue-600" />
          </div>
          <div>
            <h3 className="font-black uppercase tracking-[0.3em] text-[10px] text-slate-400 leading-none mb-1">
              {lang === 'en' ? 'Professional Editing System' : "Système d'Édition Pro"}
            </h3>
            <h4 className="font-black text-base uppercase tracking-wider flex items-center gap-2 text-slate-900">
              {currentTitle}
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            </h4>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => {
              if (onOpenTemplateSettings) onOpenTemplateSettings();
            }}
            className="group flex items-center justify-center w-10 h-9 bg-white hover:bg-slate-50 text-slate-600 rounded-xl transition-all active:scale-95 border border-slate-200 shadow-sm relative z-[200] pointer-events-auto"
            title={lang === 'en' ? 'Settings' : 'Réglages'}
          >
            <SlidersHorizontal size={18} className="transition-transform text-slate-400" />
          </button>
          
          <button
            type="button"
            onClick={() => {
              const next = !isPreviewFullScreen;
              setIsPreviewFullScreen(next);
              if (next) setPreviewZoom(100);
            }}
            className={`group flex items-center gap-2 px-4 h-9 rounded-xl transition-all active:scale-95 border font-black text-xs uppercase tracking-wider cursor-pointer ${
              isPreviewFullScreen 
                ? 'bg-amber-500 text-white border-amber-600 shadow-lg shadow-amber-500/20 hover:bg-amber-600' 
                : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200 shadow-sm'
            }`}
            title={isPreviewFullScreen ? "Quitter le plein écran" : "Afficher l'aperçu en plein écran (lignes et textes nets)"}
          >
            {isPreviewFullScreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            <span>{isPreviewFullScreen ? "Éditeur" : "Plein Écran"}</span>
          </button>

          <button 
            onClick={handlePrint} 
            className="group flex items-center gap-3 px-6 h-9 bg-blue-600 text-white rounded-xl transition-all active:scale-95 shadow-xl shadow-blue-500/20 hover:scale-105 cursor-pointer"
            title="Imprimer directement"
          >
            <Printer size={18} className="group-hover:rotate-12 transition-transform" />
            <span className="text-[11px] font-black uppercase tracking-widest">{lang === 'en' ? 'Print' : 'Imprimer'}</span>
          </button>
          
          <div className="w-px h-8 bg-slate-200 mx-2"></div>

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
                window.open(window.location.href, '_blank', features);
              }}
              className="p-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 rounded-xl transition-all active:scale-95 border border-amber-500/20"
              title={lang === 'en' ? 'New Window' : "Nouvelle Fenêtre (sans barre d'adresse)"}
            >
              <ExternalLink size={20} />
            </button>
          )}

          <button 
            onClick={onClose} 
            className="p-2.5 bg-slate-200 hover:bg-rose-500 hover:text-white text-slate-600 rounded-xl transition-all active:scale-95 border border-slate-300 group"
          >
            <X size={20} className="group-hover:scale-110 transition-transform" />
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden flex-row">
        {/* Left Side: Burgundy Theme Panels */}
        <div className={`transition-all duration-500 bg-[#BA2343] flex flex-col no-print h-full overflow-hidden relative shadow-2xl z-10 ${
          isPreviewFullScreen ? 'hidden' : (isManagingMedicines ? 'w-full md:w-8/12' : 'w-full md:w-7/12 lg:w-8/12')
        }`}>
          <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-48 -mt-48 blur-3xl opacity-50 pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full -ml-32 -mb-32 blur-3xl opacity-50 pointer-events-none"></div>
          
          <div className="flex-1 overflow-y-auto p-8 lg:p-10 space-y-10 custom-scrollbar relative z-10">
            {(type === 'prescription' || type === 'prescription2') ? (
            <div className="flex h-full min-h-[600px] gap-6" dir="ltr">
              {/* Column 1: Selection Controls (Far Left) */}
              <div className="w-[180px] shrink-0 flex flex-col gap-4 no-print">
                {/* Category Selector Box */}
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                    Catégorie
                  </label>
                  <div 
                    onClick={() => setSelectorView(selectorView === 'categories' ? null : 'categories')}
                    className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 group active:scale-95 ${
                      selectorView === 'categories' 
                        ? "bg-blue-600 border-blue-600 shadow-2xl shadow-blue-400/40 text-white -translate-y-2" 
                        : (type === 'prescription2' ? draftRow.medicine : activeCategory) 
                          ? "bg-blue-50 border-blue-200 text-blue-700 hover:shadow-lg hover:-translate-y-1" 
                          : "bg-white border-slate-100 text-slate-600 hover:border-blue-300"
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                      selectorView === 'categories' ? "bg-white/20 scale-110" : "bg-blue-100/50 group-hover:scale-110"
                    }`}>
                      <LayoutGrid size={20} className={selectorView === 'categories' ? "text-white" : "text-blue-600"} />
                    </div>
                    <span className="text-[11px] font-black uppercase text-center line-clamp-2">
                      {type === 'prescription2' && draftRow.medicine 
                        ? draftRow.medicine
                        : activeCategory 
                          ? (medicineCategories.find(c => c.id === activeCategory)?.fr || 'Categories')
                          : 'Catégorie'}
                    </span>
                  </div>
                </div>

                {/* Status Summary (Only for Prescription 2) */}
                {type === 'prescription2' && (
                  <div className="mt-2 space-y-3 p-2 rounded-[2rem] bg-slate-50/50 border-2 border-slate-200">
                    {[
                      { label: 'Médicament', value: draftRow.medicine, field: 'medicine', icon: <Pill size={14}/>, color: 'text-blue-600' },
                      { label: 'Dosage', value: draftRow.dosage, field: 'dosage', icon: <Volume2 size={14}/>, color: 'text-emerald-600' },
                      { label: 'Forme', value: draftRow.form, field: 'form', icon: <Activity size={14}/>, color: 'text-indigo-600' },
                      { label: 'Quantité', value: draftRow.quantity, field: 'quantity', icon: <Package size={14}/>, color: 'text-blue-600' },
                      { label: 'Posologie', value: draftRow.instructions, field: 'instructions', icon: <GlassWater size={14}/>, color: 'text-amber-600' },
                      { label: 'Durée', value: draftRow.duration, field: 'duration', icon: <Clock size={14}/>, color: 'text-rose-600' }
                    ].map((item, idx) => (
                      <div 
                        key={idx} 
                        onClick={() => {
                          if (item.field === 'medicine') {
                            setSelectorView(selectorView === 'medicines' ? null : 'medicines');
                          } else if (item.field) {
                            setActiveField(activeField === item.field ? null : item.field as any);
                          }
                        }}
                        className={`flex items-center gap-3 p-2 rounded-xl transition-all cursor-pointer group ${activeField === item.field || (item.field === 'medicine' && selectorView === 'medicines') ? 'bg-white shadow-md ring-1 ring-blue-100' : 'hover:bg-white/60'}`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${(activeField === item.field || (item.field === 'medicine' && selectorView === 'medicines')) ? 'bg-blue-600 text-white' : 'bg-white text-slate-400 group-hover:text-blue-500 shadow-sm'}`}>
                          {item.icon}
                        </div>
                        <div className="flex flex-col min-w-0">
                          <span className="text-[8px] font-black text-slate-400 uppercase tracking-tighter">{item.label}</span>
                          <span className={`text-[10px] font-black truncate leading-tight ${item.value ? item.color : 'text-slate-300'}`}>
                            {item.value || "---"}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Confirm & Add Button */}
                {type === 'prescription2' && (
                  <div className="mt-4">
                    <button 
                      disabled={!draftRow.medicine}
                      onClick={() => {
                        setRows([...rows, draftRow]);
                        setDraftRow({ medicine: '', dosage: '', form: '', quantity: '', instructions: '', duration: '' });
                        setActiveField(null);
                        setSelectorView('categories');
                      }}
                      className={`w-full py-6 rounded-3xl font-black text-xl uppercase tracking-[0.2em] shadow-xl transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2 ${
                        (draftRow.duration || (type !== 'prescription2' && draftRow.medicine))
                          ? "bg-emerald-600 text-white animate-bounce-slow ring-8 ring-emerald-100" 
                          : "bg-slate-900 text-white hover:bg-emerald-600"
                      }`}
                    >
                      <Check size={32} strokeWidth={4} />
                    </button>
                  </div>
                )}

                {type === 'prescription' && (
                  <>
                    {/* Medicine Selector Box */}
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                        Médicament
                      </label>
                      <div 
                        onClick={() => activeCategory && setSelectorView('medicines')}
                        className={`p-4 rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-2 group active:scale-95 ${
                          selectorView === 'medicines' 
                            ? "bg-indigo-600 border-indigo-600 shadow-2xl shadow-indigo-400/40 text-white -translate-y-2" 
                            : draftRow.medicine
                              ? "bg-indigo-50 border-indigo-200 text-indigo-700 hover:shadow-lg hover:-translate-y-1"
                              : "bg-white border-slate-100 text-slate-600 hover:border-indigo-300"
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                          selectorView === 'medicines' ? "bg-white/20 scale-110" : "bg-indigo-100/50 group-hover:scale-110"
                        }`}>
                          <Pill size={20} className={selectorView === 'medicines' ? "text-white" : "text-indigo-600"} />
                        </div>
                        <span className="text-[11px] font-black uppercase text-center line-clamp-2">
                          {draftRow.medicine || 'Médicament'}
                        </span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {(type === 'prescription' || (type === 'prescription2' && (selectorView !== null || activeField !== null))) && (
                <>
                  {/* Column 2: Selection Grid (Center) */}
                  <div className="w-[300px] shrink-0 flex flex-col gap-4 bg-white/80 p-4 rounded-3xl border border-slate-100 overflow-y-auto no-scrollbar no-print">
                    <AnimatePresence mode="wait">
                      {activeField && type === 'prescription2' ? (
                        <motion.div 
                          key={`field-${activeField}`}
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-4"
                        >
                    <div className="flex items-center gap-3 p-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <Sparkles size={16} />
                      </div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Suggestions</h4>
                    </div>
                    <div className="grid grid-cols-1 gap-2">
                      {(activeField === 'form' ? suggestions.forms : 
                        activeField === 'dosage' ? suggestions.dosages :
                        activeField === 'quantity' ? suggestions.quantities :
                        activeField === 'instructions' ? suggestions.instructions :
                        activeField === 'duration' ? suggestions.durations : []).map((s: any, sIdx: number) => (
                        <button
                          key={`sugg-${s.label}-${sIdx}`}
                          onClick={() => {
                            const newDraft = { ...draftRow, [activeField]: s.label };
                            setDraftRow(newDraft);
                            
                            if (type === 'prescription2' || type === 'labs' || type === 'xray') {
                              const fields: ("form" | "dosage" | "quantity" | "instructions" | "duration")[] = ["form", "dosage", "quantity", "instructions", "duration"];
                              const currentIndex = fields.indexOf(activeField as any);
                              if (currentIndex !== -1 && currentIndex < fields.length - 1) {
                                setActiveField(fields[currentIndex + 1]);
                              } else {
                                setActiveField(null);
                              }
                            } else {
                              setActiveField(null);
                            }
                          }}
                          className="p-4 bg-slate-50 hover:bg-blue-600 hover:text-white border-2 border-transparent hover:border-blue-400 rounded-2xl transition-all flex items-center justify-between group shadow-sm"
                        >
                          <div className="flex items-center gap-3">
                            {s.icon && <span className="text-lg">{s.icon}</span>}
                            <span className="text-xs font-black uppercase tracking-tight">{s.label}</span>
                          </div>
                          <CheckCircle2 size={14} className="opacity-0 group-hover:opacity-100" />
                        </button>
                      ))}
                    </div>
                        </motion.div>
                      ) : selectorView === 'categories' ? (
                        <motion.div 
                          key="categories"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-4"
                        >
                    <div className="flex items-center gap-3 p-2">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <LayoutGrid size={16} />
                      </div>
                      <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Choisir Catégorie</h4>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {medicineCategories.filter((c: any) => !hiddenCategories.includes(c.id)).map((cat: any, catIdx: number) => (
                        <button 
                          key={`${cat.id || "cat"}-${catIdx}`}
                          onClick={() => {
                            setActiveCategory(cat.id);
                            if (type === 'prescription2') {
                              setSelectorView('medicines');
                              setMedSearch("");
                            } else {
                              setSelectorView('medicines');
                              setMedSearch("");
                            }
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setPresetContextMenu({ x: e.clientX, y: e.clientY, medicine: { ...cat, isCategory: true } });
                          }}
                          className={`p-3 rounded-2xl flex flex-col items-center gap-2 transition-all border-2 group ${activeCategory === cat.id ? "bg-blue-600 border-blue-600 text-white shadow-xl -translate-y-1" : "bg-slate-50 border-transparent text-slate-600 hover:bg-white hover:border-blue-200"}`}
                        >
                          <span className={`text-xl transition-transform group-hover:scale-110 ${activeCategory === cat.id ? 'scale-110' : ''}`}>{cat.emoji}</span>
                          <span className="text-[9px] font-black uppercase text-center line-clamp-1 w-full">{cat.fr}</span>
                          {activeCategory === cat.id && <div className="absolute top-1 right-1 w-2 h-2 bg-white rounded-full" />}
                        </button>
                      ))}
                    </div>
                        </motion.div>
                      ) : (
                        <motion.div 
                          key="medicines"
                          initial={{ opacity: 0, x: 10 }}
                          animate={{ opacity: 1, x: 0 }}
                          exit={{ opacity: 0, x: -10 }}
                          className="space-y-4 flex flex-col h-full"
                        >
                    <div className="shrink-0 space-y-3">
                      <div className="flex items-center gap-3 p-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <Pill size={16} />
                        </div>
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Choisir Médicament</h4>
                      </div>
                      {/* Medicine Search Bar */}
                      <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                        <input 
                          type="text"
                          placeholder="Recherche..."
                          className="w-full pl-10 pr-4 py-2 bg-slate-50 border-2 border-transparent focus:border-indigo-400 rounded-xl outline-none text-xs font-black transition-all"
                          value={medSearch}
                          onChange={(e) => setMedSearch(e.target.value)}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2 overflow-y-auto no-scrollbar">
                      {medicines
                        .filter((m: any) => m.category === activeCategory)
                        .filter((m: any) => (m.name || '').toLowerCase().includes(medSearch.toLowerCase()))
                        .map((med: any, medIdx: number) => (
                        <button
                          key={`${med.id || "med"}-${medIdx}`}
                          onClick={() => {
                            const updatedRow = {...draftRow, medicine: med.name};
                            setDraftRow(updatedRow);
                            if (type === 'prescription2') {
                              setSelectorView(null);
                              setActiveField('form');
                            }
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setPresetContextMenu({ x: e.clientX, y: e.clientY, medicine: med });
                          }}
                          className={`p-3 rounded-2xl border-2 text-center transition-all relative group ${draftRow.medicine === med.name ? "bg-indigo-600 border-indigo-600 text-white shadow-xl -translate-y-1" : "bg-slate-50 border-transparent hover:bg-white hover:border-indigo-200 text-slate-700"}`}
                        >
                          <p className={`text-[10px] font-black leading-tight uppercase line-clamp-2 ${draftRow.medicine === med.name ? 'text-white' : ''}`}>{med.name}</p>
                          {draftRow.medicine === med.name && (
                            <div className="absolute -top-1 -right-1 bg-white text-indigo-600 rounded-full p-0.5 shadow-md">
                              <CheckCircle2 size={10} />
                            </div>
                          )}
                        </button>
                      ))}
                    </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
            </>
          )}

          {type === 'prescription' && (
            <>
              {/* Column 3: Configuration */}
              <div className="w-[350px] shrink-0 flex flex-col gap-6 bg-slate-50/50 p-6 rounded-[2.5rem] border border-slate-100 no-print overflow-y-auto no-scrollbar">
                <div className="flex flex-col gap-4 shrink-0">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                        Médicament
                      </label>
                      <div className="bg-white px-6 py-3 rounded-2xl text-sm font-black border-2 border-blue-100 text-blue-600 shadow-sm flex items-center justify-between">
                      <span className="truncate">{draftRow.medicine || "..."}</span>
                      {draftRow.medicine && <CheckCircle size={16} />}
                    </div>
                  </div>
                  
                  {/* Styled Fields as Selectors */}
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Dosage (ex: 500mg)</label>
                    <button 
                      onClick={() => setActiveField(activeField === 'dosage' ? null : 'dosage')}
                      className={`w-full flex items-center justify-between px-6 py-3 rounded-2xl text-sm font-black transition-all border-2 ${
                        activeField === 'dosage' ? 'bg-emerald-600 border-emerald-600 text-white shadow-lg' : 'bg-emerald-50 border-slate-200 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                         <Volume2 size={16}/>
                         <span>{draftRow.dosage || ""}</span>
                      </div>
                      <ChevronDown size={14} className={activeField === 'dosage' ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Forme (ex: Comp)</label>
                    <button 
                      onClick={() => setActiveField(activeField === 'form' ? null : 'form')}
                      className={`w-full flex items-center justify-between px-6 py-3 rounded-2xl text-sm font-black transition-all border-2 ${
                        activeField === 'form' ? 'bg-indigo-600 border-indigo-600 text-white shadow-lg' : 'bg-indigo-50 border-slate-200 text-indigo-700 hover:bg-indigo-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                         {PRESCRIPTION_SUGGESTIONS.forms.find(f => f.label === draftRow.form)?.icon || <Activity size={16}/>}
                         <span>{draftRow.form || ""}</span>
                      </div>
                      <ChevronDown size={14} className={activeField === 'form' ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Quantité (Nombre)</label>
                    <button 
                      onClick={() => setActiveField(activeField === 'quantity' ? null : 'quantity')}
                      className={`w-full flex items-center justify-between px-6 py-3 rounded-2xl text-sm font-black transition-all border-2 ${
                        activeField === 'quantity' ? 'bg-blue-600 border-blue-600 text-white shadow-lg' : 'bg-blue-50 border-slate-200 text-blue-700 hover:bg-blue-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                         <Package size={16}/>
                         <span>{draftRow.quantity || ""}</span>
                      </div>
                      <ChevronDown size={14} className={activeField === 'quantity' ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">
                       Doses journalières
                    </label>
                    <button 
                      onClick={() => setActiveField(activeField === 'instructions' ? null : 'instructions')}
                      className={`w-full flex items-center justify-between px-6 py-3 rounded-2xl text-sm font-black transition-all border-2 ${
                        activeField === 'instructions' ? 'bg-amber-600 border-amber-600 text-white shadow-lg' : 'bg-amber-50 border-slate-200 text-amber-700 hover:bg-amber-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                         <GlassWater size={16}/>
                         <span>{draftRow.instructions || ""}</span>
                      </div>
                      <ChevronDown size={14} className={activeField === 'instructions' ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Durée</label>
                    <button 
                      onClick={() => setActiveField(activeField === 'duration' ? null : 'duration')}
                      className={`w-full flex items-center justify-between px-6 py-3 rounded-2xl text-sm font-black transition-all border-2 ${
                        activeField === 'duration' ? 'bg-rose-600 border-rose-600 text-white shadow-lg' : 'bg-rose-50 border-slate-200 text-rose-700 hover:bg-rose-100'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                         <Clock size={16}/>
                         <span>{draftRow.duration || ""}</span>
                      </div>
                      <ChevronDown size={14} className={activeField === 'duration' ? 'rotate-180' : ''} />
                    </button>
                  </div>

                  <div className="pt-4">
                    <button 
                      disabled={!draftRow.medicine}
                      onClick={() => {
                        const isDuplicate = rows.some(r => r.medicine.toLowerCase().trim() === draftRow.medicine.toLowerCase().trim());
                        if (isDuplicate) {
                          alert(lang === 'en' ? 'This medicine is already in the prescription' : 'Ce médicament est déjà dans l\'ordonnance');
                          return;
                        }
                        setRows([...rows, draftRow]);
                        setDraftRow({ medicine: '', dosage: '', form: '', quantity: '', instructions: '', duration: '' });
                        setActiveField(null);
                      }}
                      className="w-full py-4 bg-slate-900 text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-emerald-600 transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-3"
                    >
                      <CheckCircle2 size={16} />
                      Confirmer & Ajouter
                    </button>
                  </div>

                  <div className="shrink-0 pt-4 border-t border-slate-100">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Ajoutés ({rows.length})</h4>
                    <div className="flex flex-wrap gap-2">
                      {rows.map((row, idx) => (
                        <div key={idx} className="shrink-0 group relative bg-blue-50 border border-blue-100 rounded-xl px-3 py-1.5 pr-8 flex flex-col shadow-sm">
                          <span className="text-[10px] font-black text-blue-700 truncate max-w-[100px]">{row.medicine}</span>
                          <button 
                            onClick={() => setRows(rows.filter((_, i) => i !== idx))}
                            className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 text-blue-300 hover:text-rose-500 transition-colors"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      ) : (type === 'report' || type === 'referral' || type === 'invoice' || type === 'labs' || type === 'xray' || type === 'absence' || type === 'stoppage') ? (
            <div className="w-full h-full flex flex-col md:flex-row gap-3 p-3 overflow-hidden">
              {/* Presets Sidebar - Show for all except prescription */}
              <div className="w-full md:w-64 shrink-0 flex flex-col gap-3 bg-slate-50/50 rounded-[2rem] p-4 border border-slate-100 no-scrollbar overflow-y-auto no-print">
                {(['absence', 'stoppage', 'xray', 'labs'].includes(type as string)) ? (
                  <div className="flex flex-col gap-4 h-full">
                    {/* Replicating the PatientDossier Sidebar Look */}
                    <div className="relative flex flex-col items-center text-center space-y-4 px-2 py-4 bg-[#BA2343] rounded-[2rem] text-white shadow-xl overflow-hidden min-h-[350px]">
                      <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl opacity-50"></div>
                      
                      {/* Photo/Initials */}
                      <div className="relative w-20 h-20 bg-white/20 backdrop-blur-md rounded-[2rem] flex items-center justify-center shrink-0 border border-white/30 transition-all duration-700 overflow-hidden">
                        {(() => {
                          const g = String(patient?.gender || '').toLowerCase();
                          const isFemalePatient =
                            g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f' || g === 'أنثى';
                          const avatarSrc =
                            patient?.photo_url || (isFemalePatient ? standardFemaleAvatar : standardMaleAvatar);
                          return (
                            <img
                              src={avatarSrc}
                              alt={patient?.full_name || "Patient"}
                              className={`w-full h-full object-cover ${patient?.photo_url ? "" : "scale-[1.12]"}`}
                              referrerPolicy="no-referrer"
                            />
                          );
                        })()}
                      </div>

                      <div className="space-y-4 w-full relative z-10">
                        <div className="space-y-2">
                          <h3 className="text-white text-xl font-black uppercase tracking-tight truncate px-2">
                            {patient?.full_name}
                          </h3>
                          <div className="flex flex-col items-center gap-2">
                            <div className="flex items-center justify-center gap-2">
                              <span className="px-3 py-1 bg-white/20 rounded-lg text-[10px] font-black uppercase tracking-widest border border-white/10">
                                #{patient?.id}
                              </span>
                              <span className="px-3 py-1 bg-white/20 rounded-lg text-[10px] font-black uppercase tracking-widest border border-white/10">
                                {patient?.gender === 'male' ? (lang === 'en' ? 'Male' : 'Homme') : (lang === 'en' ? 'Female' : 'Femme')}
                              </span>
                            </div>
                            {patient?.age && Number(patient.age) > 0 ? (
                              <span className="px-4 py-1.5 bg-white/20 rounded-xl text-[10px] font-black uppercase tracking-widest border border-white/10">
                                {patient.age} ans
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="space-y-3 pt-4 border-t border-white/10">
                          {patient?.phone && patient.phone !== "---" && patient.phone.trim() !== "" && (
                            <div className="flex items-center justify-center gap-2 text-white/80 font-bold text-sm">
                              <Phone size={16} className="shrink-0" />
                              <span>{patient.phone}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-2 text-white/80 font-bold text-sm">
                            <Clock size={16} className="shrink-0" />
                            <span>{patient?.lastVisit || "---"}</span>
                          </div>
                          {patient?.address && (
                            <div className="flex items-center justify-center gap-2 text-white/80 font-bold text-sm">
                              <MapPin size={16} className="shrink-0" />
                              <span className="truncate max-w-[200px] text-[11px]">{patient.address}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="mt-auto p-4 rounded-2xl bg-white border border-slate-100 text-[10px] font-bold text-slate-400 leading-relaxed italic text-center">
                      {lang === 'en' ? 'Editing this document does not require pre-defined templates.' : "L'édition de ce document ne nécessite pas de modèles prédéfinis."}
                    </div>
                  </div>
                ) : (
                  <>
                  <div className="flex items-center justify-between mb-1">
                    <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Templates / Modèles</h4>
                    <button 
                      onClick={() => setIsAddingReportPreset(true)}
                      className="p-1.5 bg-blue-600 text-white hover:bg-blue-700 rounded-lg transition-all shadow-md active:scale-95"
                      title={lang === 'en' ? 'Add new template' : 'Ajouter le texte actuel comme modèle'}
                    >
                      <Plus size={14} />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {activePresets.map((preset, presetIdx) => (
                      <div key={`${preset.id || "preset"}-${presetIdx}`} className="group relative">
                        <button 
                          onClick={() => {
                            // Only allow one model - replace content instead of appending
                            setReportText(preset.content);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            setPresetContextMenu({ x: e.clientX, y: e.clientY, preset });
                          }}
                          className="w-full p-3 bg-white hover:bg-blue-600 hover:text-white border-2 border-transparent hover:border-blue-400 rounded-xl transition-all flex flex-col items-start text-left shadow-sm group active:scale-95"
                        >
                          <span className="text-[10px] font-black uppercase tracking-tight mb-0.5">{preset.title}</span>
                          <span className="text-[9px] opacity-60 line-clamp-2 leading-relaxed">{preset.content}</span>
                        </button>
                        <div className="absolute top-1.5 right-1.5 flex gap-1 transition-all">
                          <button 
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => { e.stopPropagation(); setEditingReportPreset(preset); }}
                            className="p-1.5 bg-white shadow-xl text-amber-500 hover:text-white hover:bg-amber-500 rounded-lg border border-slate-100 transition-all active:scale-90"
                            title={lang === 'en' ? 'Edit' : 'Modifier'}
                          >
                            <Edit2 size={12} />
                          </button>
                          <button 
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => { e.stopPropagation(); setActivePresets(activePresets.filter(p => p.id !== preset.id)); }}
                            className="p-1.5 bg-white shadow-xl text-rose-500 hover:text-white hover:bg-rose-500 rounded-lg border border-slate-100 transition-all active:scale-90"
                            title={lang === 'en' ? 'Delete' : 'Supprimer'}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  </>
                )}
                </div>

              <div className="flex-1 flex flex-col gap-2 max-w-4xl">
                {!(type === 'labs' || type === 'xray') && (
                  <div className="flex items-center gap-2 mb-0.5 ml-2">
                    <div className="w-8 h-8 bg-blue-600 text-white rounded-lg flex items-center justify-center shadow-lg shadow-blue-500/20 shrink-0">
                      <Pencil size={18} />
                    </div>
                    <div>
                      <h4 className="font-black text-base text-slate-800 uppercase tracking-wider leading-none">
                        Contenu du rapport
                      </h4>
                      <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                        Rédigez le contenu du rapport
                      </p>
                    </div>
                  </div>
                )}

                {/* Document Type Header Titles Selection for ALL types except prescription */}
                {['report', 'absence', 'stoppage', 'referral', 'labs', 'xray', 'invoice'].includes(type as string) && (
                  <div className="relative mb-6 group no-print">
                    <div className="flex items-center justify-between mb-2 px-2">
                       <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <Sparkles size={12} className="text-blue-500" />
                         {lang === 'en' ? 'Choose document title' : 'Choisir le titre du document'}
                      </h5>
                    </div>

                    <div className="flex gap-2 relative">
                      <div className="relative flex-1">
                        <button 
                          onClick={() => setIsTitleMenuOpen(!isTitleMenuOpen)}
                          className="w-full p-5 bg-white border-2 border-slate-200 rounded-[2rem] focus:border-blue-500 outline-none transition-all font-black text-xl text-slate-800 shadow-xl shadow-slate-200/20 text-left flex justify-between items-center"
                        >
                          <span>{customDocTitle || (lang === 'en' ? 'Document title...' : 'Titre du document...')}</span>
                          <ChevronDown size={20} className={`transition-transform duration-300 ${isTitleMenuOpen ? 'rotate-180' : ''}`} />
                        </button>
                      </div>

                      <AnimatePresence>
                        {isTitleMenuOpen && (
                          <motion.div 
                            initial={{ opacity: 0, y: 10, scale: 0.95, rotateX: -15 }}
                            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
                            exit={{ opacity: 0, y: 10, scale: 0.95, rotateX: -15 }}
                            className="absolute left-0 right-0 top-full mt-3 z-[200] perspective-1000"
                          >
                            <div className="bg-white/80 backdrop-blur-xl border-2 border-white rounded-[2.5rem] p-3 shadow-[0_20px_50px_rgba(0,0,0,0.1)] flex flex-col gap-2 overflow-hidden ring-1 ring-black/5">
                              {(
                                type === 'labs' ? [
                                  { icon: Activity, color: 'emerald', bg: 'bg-emerald-50/50', border: 'border-emerald-100', text: 'text-emerald-700', hover: 'hover:bg-emerald-100/80', shadow: 'shadow-emerald-100/50', fr: 'Bilan Biologique' }
                                ] : type === 'xray' ? [
                                  { id: 'xray', icon: Activity, color: 'purple', bg: 'bg-purple-50/50', border: 'border-purple-100', text: 'text-purple-700', hover: 'hover:bg-purple-100/80', shadow: 'shadow-purple-100/50', fr: 'Demande de Radio' },
                                  { id: 'imagerie', icon: FileText, color: 'blue', bg: 'bg-blue-50/50', border: 'border-blue-100', text: 'text-blue-700', hover: 'hover:bg-blue-100/80', shadow: 'shadow-blue-100/50', fr: 'Imagerie Médicale' }
                                ] : type === 'referral' ? [
                                  { id: 'orientation', icon: Send, color: 'blue', bg: 'bg-blue-50/50', border: 'border-blue-100', text: 'text-blue-700', hover: 'hover:bg-blue-100/80', shadow: 'shadow-blue-100/50', fr: 'Lettre d\'Orientation' },
                                  { id: 'transfer', icon: FileCheck, color: 'purple', bg: 'bg-purple-50/50', border: 'border-purple-100', text: 'text-purple-700', hover: 'hover:bg-purple-100/80', shadow: 'shadow-purple-100/50', fr: 'Certificat de Transfert' }
                                ] : type === 'invoice' ? [
                                  { id: 'invoice', icon: DollarSign, color: 'emerald', bg: 'bg-emerald-50/50', border: 'border-emerald-100', text: 'text-emerald-700', hover: 'hover:bg-emerald-100/80', shadow: 'shadow-emerald-100/50', fr: 'Facture de Soins' },
                                  { id: 'honoraires', icon: ClipboardList, color: 'blue', bg: 'bg-blue-50/50', border: 'border-blue-100', text: 'text-blue-700', hover: 'hover:bg-blue-100/80', shadow: 'shadow-blue-100/50', fr: 'Note d\'Honoraires' }
                                ] : []
                              ).map((p, idx) => (
                                <motion.button
                                  key={`doc-type-${p.fr}-${idx}`}
                                  initial={{ x: -20, opacity: 0 }}
                                  animate={{ x: 0, opacity: 1 }}
                                  transition={{ delay: idx * 0.05 }}
                                  onClick={() => {
                                    setCustomDocTitle(p.fr);
                                    if ((type as string) === 'absence') setLeaveType(p.id as any);
                                    setIsTitleMenuOpen(false);
                                  }}
                                  className={`group w-full p-4 ${p.bg} ${p.border} border-2 rounded-[1.5rem] transition-all flex items-center justify-between shadow-sm hover:shadow-xl hover:${p.shadow} ${p.hover} hover:-translate-y-1 active:scale-[0.98] blur-none`}
                                >
                                  <div className="flex items-center gap-4">
                                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center bg-white shadow-sm text-${p.color}-600 group-hover:scale-110 group-hover:shadow-md transition-all`}>
                                      <p.icon size={24} />
                                    </div>
                                    <div className="text-left">
                                      <div className={`font-black text-sm uppercase tracking-wider ${p.text}`}>{p.fr}</div>
                                      <div className={`text-[9px] font-bold opacity-60 uppercase tracking-widest ${p.text}`}>
                                        Utiliser {p.fr}
                                      </div>
                                    </div>
                                  </div>
                                  <div className={`w-8 h-8 rounded-full flex items-center justify-center bg-white/50 ${p.text} group-hover:bg-white transition-colors`}>
                                    <ChevronRight size={16} className="opacity-40 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                                  </div>
                                </motion.button>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {isTitleMenuOpen && (
                      <div 
                        className="fixed inset-0 z-[190]" 
                        onClick={() => setIsTitleMenuOpen(false)}
                      />
                    )}
                  </div>
                )}

                <div className="relative flex-1 flex justify-center min-h-[400px]">
                  {(type === 'labs' || type === 'xray') ? (
                    <div className="w-full h-full flex flex-col gap-6 no-print overflow-hidden">
                      {/* Header with Search and Add Button */}
                      <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white rounded-[2.5rem] p-6 border-2 border-slate-100 shadow-sm shrink-0">
                        <div className="flex items-center gap-4">
                          <div className="w-14 h-14 bg-slate-900 text-white rounded-2xl flex items-center justify-center shadow-xl">
                            {type === 'labs' ? <FlaskConical size={28} /> : <Activity size={28} />}
                          </div>
                          <div>
                             <h3 className="font-black text-xs text-slate-400 uppercase tracking-[0.2em]">{type === 'labs' ? "Banque d'Analyses" : "Banque d'Examens"}</h3>
                             <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-none mt-1">Cliquez pour sélectionner les éléments</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 w-full md:w-auto">
                          <div className="relative flex-1 md:w-64">
                            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                            <input 
                              type="text"
                              placeholder="Rechercher..."
                              className="w-full pl-12 pr-4 py-4 bg-slate-50 border-2 border-transparent focus:border-blue-500 rounded-2xl outline-none text-xs font-black transition-all"
                              value={docBankSearch}
                              onChange={(e) => setDocBankSearch(e.target.value)}
                            />
                          </div>
                          
                          <button 
                             onClick={() => setIsAddItemModalOpen(true)}
                             className="flex items-center gap-3 px-6 py-4 bg-blue-600 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all active:scale-95 shrink-0"
                          >
                             <Plus size={20} />
                             Ajouter
                          </button>
                        </div>
                      </div>

                      {/* Main Grid Area */}
                      <div className="flex-1 overflow-y-auto no-scrollbar pb-10">
                        {bank.filter(item => item.toLowerCase().includes(docBankSearch.toLowerCase())).length > 0 ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                            {bank.filter(item => item.toLowerCase().includes(docBankSearch.toLowerCase())).map((item, idx) => {
                              const isSelected = docListItems.includes(item);
                              return (
                                <motion.div
                                  key={idx}
                                  initial={{ opacity: 0, y: 10 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  transition={{ delay: idx * 0.01 }}
                                  onClick={() => {
                                    if (isSelected) {
                                      setDocListItems(docListItems.filter(i => i !== item));
                                    } else {
                                      setDocListItems([...docListItems, item]);
                                      incrementUsage(item);
                                    }
                                  }}
                                  onContextMenu={(e) => {
                                    e.preventDefault();
                                    setBankContextMenu({ x: e.clientX, y: e.clientY, item });
                                  }}
                                  className={`group relative cursor-pointer py-1 px-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                                    isSelected 
                                      ? "bg-blue-600 border-blue-600 text-white shadow-xl shadow-blue-500/20 scale-[1.02]" 
                                      : "bg-white border-slate-100 hover:border-blue-200 hover:shadow-lg text-slate-700"
                                  }`}
                                >
                                  <div className="flex items-center justify-between w-full">
                                    <div className="flex items-center gap-3 min-w-0">
                                      <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isSelected ? 'bg-white/20' : 'bg-slate-50'}`}>
                                        {isSelected ? <Check size={16} strokeWidth={4} /> : <div className="w-1.5 h-1.5 rounded-full bg-slate-300" />}
                                      </div>
                                      <span className="font-black text-[10px] uppercase tracking-widest leading-tight truncate flex-1">{item}</span>
                                    </div>
                                  </div>
                                </motion.div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-slate-300 opacity-50 space-y-4">
                            <div className="w-32 h-32 rounded-full border-4 border-dashed border-slate-200 flex items-center justify-center animate-spin-slow">
                               <Package size={48} />
                            </div>
                            <p className="font-black text-sm uppercase tracking-[0.3em]">BANQUE VIDE</p>
                          </div>
                        )}
                      </div>
                      {/* Custom Item Modal */}
                      <AnimatePresence>
                        {isAddItemModalOpen && (
                          <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[1000] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md"
                            onClick={() => setIsAddItemModalOpen(false)}
                          >
                            <motion.div 
                              initial={{ scale: 0.9, opacity: 0, y: 20 }}
                              animate={{ scale: 1, opacity: 1, y: 0 }}
                              exit={{ scale: 0.9, opacity: 0, y: 20 }}
                              className="w-full max-w-md bg-white rounded-[2.5rem] p-8 shadow-2xl border border-slate-100"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center gap-4 mb-8">
                                <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg">
                                  <PlusCircle size={24} />
                                </div>
                                <div>
                                  <h4 className="font-black text-slate-800 uppercase tracking-widest">Ajouter à la bibliothèque</h4>
                                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Cet item sera ajouté à votre liste permanente</p>
                                </div>
                              </div>

                              <div className="space-y-6">
                                <div className="space-y-3">
                                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Désignation</label>
                                  <input 
                                    autoFocus
                                    type="text"
                                    className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-xs uppercase tracking-widest text-slate-700"
                                    placeholder={type === 'labs' ? "Nom de l'analyse..." : "Nom de l'examen..."}
                                    value={newItemText}
                                    onChange={(e) => setNewItemText(e.target.value)}
                                    onKeyDown={(e) => {
                                      if (e.key === 'Enter' && newItemText.trim()) {
                                        if (!bank.includes(newItemText.trim())) {
                                          setBank([...bank, newItemText.trim()]);
                                        }
                                        setNewItemText("");
                                        setIsAddItemModalOpen(false);
                                      }
                                    }}
                                  />
                                </div>

                                <div className="flex gap-3 pt-2">
                                  <button 
                                    onClick={() => setIsAddItemModalOpen(false)}
                                    className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200 transition-all"
                                  >
                                    Annuler
                                  </button>
                                  <button 
                                    disabled={!newItemText.trim()}
                                    onClick={() => {
                                      if (newItemText.trim()) {
                                        if (!bank.includes(newItemText.trim())) {
                                          setBank([...bank, newItemText.trim()]);
                                        }
                                        setNewItemText("");
                                        setIsAddItemModalOpen(false);
                                      }
                                    }}
                                    className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-blue-200 hover:bg-blue-700 transition-all disabled:opacity-50"
                                  >
                                    Enregistrer dans la banque
                                  </button>
                                </div>
                              </div>
                            </motion.div>
                          </motion.div>
                        )}
                      </AnimatePresence>

                      {bankContextMenu && (
                        <motion.div 
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="fixed z-[2000] bg-white/90 backdrop-blur-xl rounded-2xl shadow-2xl border border-white/20 p-2 min-w-[200px]"
                          style={{ left: bankContextMenu.x, top: bankContextMenu.y }}
                        >
                           <div className="flex flex-col gap-1">
                             {docListItems.includes(bankContextMenu.item) && (
                               <button 
                                 onClick={() => {
                                   setDocListItems(docListItems.filter(i => i !== bankContextMenu.item));
                                   setBankContextMenu(null);
                                 }}
                                 className="flex items-center gap-3 w-full p-3 hover:bg-rose-50 text-rose-600 rounded-xl transition-all"
                               >
                                 <X size={16} />
                                 <span className="text-[10px] font-black uppercase tracking-widest">Retirer du document</span>
                               </button>
                             )}
                             <button 
                               onClick={() => {
                                 setEditingBankItem({ original: bankContextMenu.item, current: bankContextMenu.item });
                                 setBankContextMenu(null);
                               }}
                               className="flex items-center gap-3 w-full p-3 hover:bg-slate-50 text-slate-700 rounded-xl transition-all"
                             >
                               <Edit2 size={16} className="text-blue-500" />
                               <span className="text-[10px] font-black uppercase tracking-widest">Modifier dans la banque</span>
                             </button>
                             <button 
                               onClick={() => {
                                 const title = 'Suppression définitive';
                                 const msg = 'Supprimer du banque ?';
                                 showConfirm(title, msg, () => {
                                   setBank(bank.filter(i => i !== bankContextMenu.item));
                                   setDocListItems(docListItems.filter(i => i !== bankContextMenu.item));
                                 });
                                 setBankContextMenu(null);
                               }}
                               className="flex items-center gap-3 w-full p-3 hover:bg-rose-50 text-rose-600 rounded-xl transition-all border-t border-slate-100"
                             >
                               <Trash2 size={16} />
                               <span className="text-[10px] font-black uppercase tracking-widest">Supprimer définitivement</span>
                             </button>
                           </div>
                        </motion.div>
                      )}
                      {bankContextMenu && (
                        <div className="fixed inset-0 z-[1999]" onClick={() => setBankContextMenu(null)} />
                      )}

                      {editingBankItem && (
                        <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="fixed inset-0 z-[2100] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md"
                          onClick={() => setEditingBankItem(null)}
                        >
                           <motion.div 
                             initial={{ scale: 0.9, opacity: 0, y: 20 }}
                             animate={{ scale: 1, opacity: 1, y: 0 }}
                             className="w-full max-w-md bg-white rounded-[2.5rem] p-8 shadow-2xl border border-slate-100"
                             onClick={(e) => e.stopPropagation()}
                           >
                              <h4 className="font-black text-slate-800 uppercase tracking-widest mb-6">Modifier l'option</h4>
                              <input 
                                autoFocus
                                type="text"
                                className="w-full p-5 bg-slate-50 border-2 border-slate-100 rounded-2xl focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-xs uppercase tracking-widest text-slate-700"
                                value={editingBankItem.current}
                                onChange={(e) => setEditingBankItem({...editingBankItem, current: e.target.value})}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' && editingBankItem.current.trim()) {
                                    const updatedBank = bank.map(i => i === editingBankItem.original ? editingBankItem.current.trim() : i);
                                    setBank(updatedBank);
                                    setDocListItems(docListItems.map(i => i === editingBankItem.original ? editingBankItem.current.trim() : i));
                                    setEditingBankItem(null);
                                  }
                                }}
                              />
                              <div className="flex gap-3 mt-8">
                                <button 
                                  onClick={() => setEditingBankItem(null)}
                                  className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest"
                                >
                                  Annuler
                                </button>
                                <button 
                                  onClick={() => {
                                    if (editingBankItem.current.trim()) {
                                      const updatedBank = bank.map(i => i === editingBankItem.original ? editingBankItem.current.trim() : i);
                                      setBank(updatedBank);
                                      setDocListItems(docListItems.map(i => i === editingBankItem.original ? editingBankItem.current.trim() : i));
                                      setEditingBankItem(null);
                                    }
                                  }}
                                  className="flex-[2] py-4 bg-blue-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg"
                                >
                                  Enregistrer
                                </button>
                              </div>
                           </motion.div>
                        </motion.div>
                      )}
                    </div>
                  ) : (type === 'absence' || type === 'stoppage') ? (
                    <div className="w-full max-w-2xl space-y-6 no-print">
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            setLeaveType('stoppage');
                            setCustomDocTitle('Arrêt de Travail');
                          }}
                          className={`py-4 px-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                            leaveType === 'stoppage'
                              ? 'bg-rose-600 text-white shadow-lg shadow-rose-200'
                              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                          }`}
                        >
                          Arrêt de travail
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLeaveType('absence');
                            setCustomDocTitle("Justification d'Absence");
                          }}
                          className={`py-4 px-4 rounded-2xl font-black text-xs uppercase tracking-wider transition-all cursor-pointer ${
                            leaveType === 'absence'
                              ? 'bg-amber-600 text-white shadow-lg shadow-amber-200'
                              : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                          }`}
                        >
                          Justification
                        </button>
                      </div>

                      <div className="p-8 md:p-12 bg-white rounded-[3.5rem] border-2 border-slate-200 shadow-2xl shadow-slate-200/80 space-y-8 relative overflow-hidden">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full -mr-16 -mt-16 opacity-50"></div>
                        {leaveType === 'stoppage' && (
                          <div className="space-y-4 relative z-10">
                            <label className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] ml-2 block">Nombre de jours</label>
                            <input 
                              type="number" 
                              className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-3xl text-blue-600 shadow-inner" 
                              value={absDays} 
                              onChange={(e) => setAbsDays(e.target.value)} 
                            />
                          </div>
                        )}
                        <div className="space-y-4 relative z-10">
                          <label className="text-xs font-black text-slate-400 uppercase tracking-[0.3em] ml-2 block">
                            {leaveType === 'stoppage' ? 'Date de début' : 'Date de présence'}
                          </label>
                          <input 
                            type="date" 
                            className="w-full p-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 focus:bg-white outline-none transition-all font-black text-xl shadow-inner text-slate-700" 
                            value={absStartDate} 
                            onChange={(e) => setAbsStartDate(e.target.value)} 
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <textarea 
                        maxLength={1800}
                        dir="ltr"
                        placeholder="Rédigez votre rapport ici..."
                        className="w-full h-full p-12 bg-white border-2 border-slate-100 rounded-[4rem] focus:ring-[15px] focus:ring-blue-500/5 focus:border-blue-500 shadow-2xl shadow-slate-200/40 outline-none transition-all font-black text-3xl text-slate-800 leading-[1.6] resize-none custom-scrollbar"
                        value={reportText}
                        onChange={(e) => setReportText(e.target.value)}
                      />
                  <div className="absolute bottom-6 right-10 flex items-center gap-3">
                    {reportText.length >= 1700 && (
                      <motion.div 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest ${reportText.length >= 1800 ? 'bg-rose-100 text-rose-600 animate-pulse' : 'bg-amber-100 text-amber-600'}`}
                      >
                        {reportText.length >= 1800 
                          ? 'Document plein - Arrêtez d\'écrire'
                          : 'Limite proche'}
                      </motion.div>
                    )}
                    <div className={`px-4 py-2 rounded-xl text-[10px] font-mono font-bold ${reportText.length >= 1800 ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-500'}`}>
                      {reportText.length} / 1800
                    </div>
                  </div>
                  </>
                )}
                </div>
              </div>
            </div>
          ) : (
             <div className="flex flex-col items-center justify-center p-20 text-center gap-8">
               <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center text-slate-300">
                 <Info size={48} />
               </div>
               <p className="text-sm font-black uppercase tracking-[0.3em] text-slate-400">Aucun contrôle spécifique pour ce type</p>
             </div>
          )}
        </div>
      </div>

      {/* Sidebar Pane (Right): Grey Theme Aperçu */}
      {((activeField && type !== 'prescription2') || isManagingMedicines || (type !== 'prescription')) && (
        <div className={`w-full md:w-4/12 flex flex-col bg-slate-100 no-print h-full overflow-hidden shadow-inner ${lang === 'en' ? 'border-l border-slate-200' : 'md:border-l-0 md:border-r border-slate-200'}`}>
          <div className="p-5 bg-slate-200/50 backdrop-blur-md border-b border-slate-200 flex justify-between items-center px-6 shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-blue-600 animate-pulse"></div>
              <span className="text-[11px] font-black uppercase tracking-[0.3em] text-slate-600">
                {isManagingMedicines 
                  ? (lang === 'en' ? 'Data Management' : 'Gestion des données')
                  : type !== 'prescription'
                    ? (lang === 'en' ? 'Document Preview' : 'Aperçu du document')
                    : (lang === 'en' ? 'Intelligent Assistant' : 'Assistant Intelligent')}
              </span>
            </div>
          </div>
          
          <div className="flex-1 relative overflow-hidden flex flex-col">
          
          {/* Document Preview Container with Fullscreen and Zoom Controls */}
          {!isManagingMedicines && (
            <div className={`flex-1 overflow-auto no-scrollbar p-3 sm:p-5 flex flex-col items-center transition-all ${
              isPreviewFullScreen ? 'bg-slate-900/95 fixed inset-0 z-[200] p-4 sm:p-8' : 'bg-slate-200/40'
            } ${activeField && type !== 'prescription2' && !isPreviewFullScreen ? 'hidden md:flex' : 'flex'}`}>

              {/* Interactive Toolbar for Preview: Zoom, Fullscreen, and Direct Print */}
              <div className="sticky top-0 z-30 mb-4 px-3 sm:px-4 py-2 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-slate-200/80 flex items-center gap-2 sm:gap-3 shrink-0">
                <div className="flex items-center gap-2 text-slate-800">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[11px] sm:text-xs font-black uppercase tracking-wider">
                    {isPreviewFullScreen ? "Mode Plein Écran (100% Fidèle)" : "Aperçu Impression"}
                  </span>
                </div>

                <div className="h-4 w-px bg-slate-200 mx-1"></div>

                {/* Zoom Controls */}
                <div className="flex items-center gap-1 bg-slate-100 rounded-xl p-0.5">
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(z => Math.max(35, z - 10))}
                    className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-all cursor-pointer"
                    title="Zoom arrière"
                  >
                    <ZoomOut size={14} />
                  </button>
                  <span className="text-[11px] font-black w-10 text-center text-slate-800">
                    {previewZoom}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(z => Math.min(150, z + 10))}
                    className="p-1.5 hover:bg-white rounded-lg text-slate-600 transition-all cursor-pointer"
                    title="Zoom avant"
                  >
                    <ZoomIn size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewZoom(100)}
                    className={`px-2 py-1 text-[10px] font-black rounded-lg transition-all cursor-pointer ${
                      previewZoom === 100 ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-500 hover:text-slate-900 hover:bg-white'
                    }`}
                    title="Taille réelle (100%)"
                  >
                    100%
                  </button>
                </div>

                <div className="h-4 w-px bg-slate-200 mx-1"></div>

                {/* Fullscreen Toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !isPreviewFullScreen;
                    setIsPreviewFullScreen(next);
                    if (next) setPreviewZoom(100);
                  }}
                  className={`px-3 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm cursor-pointer ${
                    isPreviewFullScreen 
                      ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-amber-500/20' 
                      : 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20'
                  }`}
                  title={isPreviewFullScreen ? "Quitter le plein écran" : "Afficher en plein écran pour une netteté maximale"}
                >
                  {isPreviewFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
                  <span>{isPreviewFullScreen ? "Réduire" : "Plein Écran"}</span>
                </button>

                {/* Direct Print Button */}
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-3.5 py-1.5 rounded-xl font-black text-xs uppercase tracking-wider bg-slate-900 hover:bg-black text-white flex items-center gap-1.5 transition-all shadow-sm cursor-pointer"
                  title="Imprimer maintenant"
                >
                  <Printer size={14} />
                  <span>Imprimer</span>
                </button>
              </div>

              {/* Rendered Preview Container with Smooth Scale */}
              <div 
                className="origin-top transform-gpu shadow-2xl my-2 mx-auto ring-1 ring-slate-200 rounded-lg transition-transform duration-150"
                style={{ transform: `scale(${previewZoom / 100})`, transformOrigin: 'top center' }}
              >
                {renderPreviewContent("printable-document")}
              </div>
            </div>
          )}

          {/* Suggestions Layer (Floating over Preview) */}
          <AnimatePresence>
            {activeField && type !== 'prescription2' && (
              <motion.div 
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                onDoubleClick={() => setActiveField(null)}
                className="absolute inset-0 z-[100] bg-white/98 backdrop-blur-2xl p-8 flex flex-col shadow-2xl overflow-y-auto no-scrollbar cursor-pointer"
                title="Double-clic pour fermer"
              >
                <div onClick={(e) => e.stopPropagation()} className="cursor-default flex flex-col flex-1 h-full">
                  <div className="flex items-center justify-between mb-8 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg">
                      <Sparkles size={24} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-1">Suggestions Intel</h4>
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                        <span className="text-[10px] font-bold text-blue-600 uppercase tracking-[0.2em]">{activeField}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => setIsEditingSuggestions(!isEditingSuggestions)}
                      className={`p-3 rounded-2xl transition-all active:scale-95 group ${isEditingSuggestions ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
                      title="Adjust Suggestions"
                    >
                      <Settings size={20} className={isEditingSuggestions ? 'animate-spin-slow' : ''} />
                    </button>
                    <button 
                      onClick={() => setActiveField(null)}
                      className="p-3 bg-blue-600 text-white hover:bg-blue-700 rounded-2xl transition-all active:scale-95 shadow-lg shadow-blue-200"
                      title="Confirm"
                    >
                      <Check size={20} />
                    </button>
                    <button 
                      onClick={() => setActiveField(null)}
                      className="p-3 bg-slate-100 hover:bg-rose-50 hover:text-rose-500 rounded-2xl transition-all active:scale-95 group"
                      title="Close"
                    >
                      <X size={20} className="group-hover:rotate-90 transition-transform" />
                    </button>
                  </div>
                </div>

                {isEditingSuggestions ? (
                  <div className="space-y-6 flex-1 overflow-auto p-2">
                    <div className="p-6 bg-amber-50 border border-amber-100 rounded-[2.5rem] space-y-4">
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center">
                          <Settings size={16} />
                        </div>
                        <h5 className="font-black text-xs uppercase tracking-widest text-amber-700">Modifier les suggestions</h5>
                      </div>
                      <p className="text-[10px] font-bold text-amber-600/80 uppercase leading-relaxed">
                        Modifiez les valeurs des suggestions ci-dessous. Séparez-les par une virgule ou une nouvelle ligne.
                      </p>
                      
                      <textarea 
                        className="w-full h-64 p-6 bg-white border border-amber-200 rounded-[1.5rem] outline-none focus:ring-4 focus:ring-amber-500/10 font-mono text-sm leading-loose custom-scrollbar"
                        value={activeField === 'form' ? suggestions.forms.map((f:any) => f.label).join('\n') :
                               activeField === 'dosage' ? suggestions.dosages.map((d:any) => d.label).join('\n') :
                               activeField === 'quantity' ? (suggestions.quantities || []).map((q:any) => q.label).join('\n') :
                               activeField === 'instructions' ? suggestions.instructions.map((i:any) => i.label).join('\n') :
                               suggestions.durations.map((d:any) => d.label).join('\n')}
                        onChange={(e) => {
                          const lines = e.target.value.split(/[\n,]/).map(l => l.trim()).filter(l => l !== '');
                          const newSuggestions = { ...suggestions };
                          if (activeField === 'form') {
                            newSuggestions.forms = lines.map(l => ({ label: l, icon: '📦', ar: l, unitType: (l || '').toLowerCase().includes('syrup') || (l || '').toLowerCase().includes('drop') ? 'volume' : 'mass' }));
                          } else if (activeField === 'dosage') {
                            newSuggestions.dosages = lines.map(l => ({ label: l, ar: l, type: (l || '').toLowerCase().includes('ml') ? 'volume' : 'mass' }));
                          } else if (activeField === 'quantity') {
                            newSuggestions.quantities = lines.map(l => ({ label: l, ar: l }));
                          } else if (activeField === 'instructions') {
                            newSuggestions.instructions = lines.map(l => ({ label: l, ar: l, icon: '📝' }));
                          } else {
                            newSuggestions.durations = lines.map(l => ({ label: l, ar: l }));
                          }
                          setSuggestions(newSuggestions);
                        }}
                      />
                      <button 
                         onClick={() => setIsEditingSuggestions(false)}
                         className="w-full py-4 bg-amber-500 text-white rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-amber-200 hover:bg-amber-600 transition-all active:scale-95"
                      >
                         Enregistrer
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Manual Search/Entry Field */}
                    <div className="mb-8 shrink-0">
                      <div className="relative group">
                        <div className="absolute left-6 top-6 text-slate-300 group-focus-within:text-blue-500 transition-colors">
                          <Pencil size={20} />
                        </div>
                        {activeField === 'instructions' ? (
                          <textarea
                             autoFocus
                             placeholder="Saisir les instructions..."
                             className="w-full pl-16 pr-6 py-5 bg-slate-50 border-2 border-slate-200 focus:border-blue-500 rounded-3xl outline-none transition-all font-black text-xl leading-relaxed min-h-[150px] custom-scrollbar"
                             value={draftRow.instructions || ''}
                             onChange={(e) => setDraftRow({...draftRow, instructions: e.target.value})}
                          />
                        ) : (
                          <input 
                            autoFocus
                            type="text"
                            placeholder="Saisir manuellement..."
                            className="w-full pl-16 pr-6 py-5 bg-slate-50 border-2 border-slate-200 focus:border-blue-500 rounded-3xl outline-none transition-all font-black text-lg"
                            value={draftRow[activeField as keyof typeof draftRow] || ''}
                            onChange={(e) => setDraftRow({...draftRow, [activeField as string]: e.target.value})}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') setActiveField(null);
                            }}
                          />
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      {activeField === 'form' && suggestions.forms.map((s:any, sIdx: number) => (
                        <button key={`form-${s.label}-${sIdx}`} onClick={() => { setDraftRow({...draftRow, form: s.label}); setActiveField(null); }} className="p-6 bg-slate-50 hover:bg-indigo-600 hover:text-white border-2 border-slate-200 hover:border-indigo-400 rounded-[2rem] transition-all flex flex-col items-center gap-3 group shadow-sm hover:shadow-xl hover:-translate-y-1">
                          <span className="text-4xl group-hover:scale-125 transition-transform">{s.icon}</span>
                          <span className="text-[11px] font-black uppercase">{s.label}</span>
                        </button>
                      ))}
                      {activeField === 'dosage' && suggestions.dosages.filter((d:any) => {
                        if (!draftRow.form) return true;
                        const selectedForm = suggestions.forms.find((f:any) => f.label === draftRow.form);
                        if (!selectedForm || !selectedForm.unitType) return true;
                        return d.type === selectedForm.unitType;
                      }).map((s:any, sIdx: number) => (
                        <button key={`dosage-${s.label}-${sIdx}`} onClick={() => { setDraftRow({...draftRow, dosage: s.label}); setActiveField(null); }} className="p-6 bg-slate-50 hover:bg-emerald-600 hover:text-white border-2 border-slate-200 hover:border-emerald-400 rounded-[2rem] transition-all flex flex-col items-center gap-2 group shadow-sm hover:shadow-xl hover:-translate-y-1">
                          <span className="text-lg font-black">{s.label}</span>
                          <span className="text-[10px] font-bold opacity-60 uppercase">{s.ar}</span>
                        </button>
                      ))}
                      {activeField === 'quantity' && (suggestions.quantities || []).map((s:any, sIdx: number) => (
                        <button key={`qty-${s.label}-${sIdx}`} onClick={() => { setDraftRow({...draftRow, quantity: s.label}); setActiveField(null); }} className="p-6 bg-slate-50 hover:bg-blue-600 hover:text-white border-2 border-slate-200 hover:border-blue-400 rounded-[2rem] transition-all flex flex-col items-center gap-2 group shadow-sm hover:shadow-xl hover:-translate-y-1">
                          <span className="text-lg font-black">{s.label}</span>
                          <span className="text-[10px] font-bold opacity-60 uppercase">{s.ar}</span>
                        </button>
                      ))}
                      {activeField === 'instructions' && suggestions.instructions.map((s:any, sIdx: number) => (
                        <button key={`inst-${s.label}-${sIdx}`} onClick={() => { setDraftRow({...draftRow, instructions: s.label}); setActiveField(null); }} className="p-6 bg-slate-50 hover:bg-amber-500 hover:text-white border-2 border-slate-200 hover:border-amber-300 rounded-[2rem] transition-all flex flex-col items-center gap-3 group shadow-sm hover:shadow-xl hover:-translate-y-1">
                          <span className="text-3xl">{s.icon}</span>
                          <span className="text-[11px] font-black uppercase truncate w-full text-center">{s.label}</span>
                        </button>
                      ))}
                      {activeField === 'duration' && suggestions.durations.map((s:any, sIdx: number) => (
                        <button key={`dur-${s.label}-${sIdx}`} onClick={() => { setDraftRow({...draftRow, duration: s.label}); setActiveField(null); }} className="p-6 bg-slate-50 hover:bg-rose-600 hover:text-white border-2 border-slate-200 hover:border-rose-400 rounded-[2rem] transition-all flex flex-col items-center gap-2 group shadow-sm hover:shadow-xl hover:-translate-y-1">
                          <span className="text-lg font-black">{s.label}</span>
                          <span className="text-[10px] font-bold opacity-60 uppercase">{s.ar}</span>
                        </button>
                      ))}
                    </div>

                    <div className="mt-12 p-6 bg-blue-50/50 rounded-3xl border border-blue-100/50 flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Info size={20} />
                      </div>
                      <p className="text-[10px] font-bold text-blue-700 uppercase tracking-widest leading-relaxed">
                        Sélectionnez une suggestion pour remplir le champ automatiquement.
                      </p>
                    </div>
                  </>
                )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Medicines/Categories Management Layer */}
          <AnimatePresence>
            {isManagingMedicines && (
              <motion.div 
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="absolute inset-0 z-[110] bg-white p-8 flex flex-col shadow-2xl overflow-y-auto no-scrollbar"
              >
                <div className="flex items-center justify-between mb-8 shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-slate-900 text-white flex items-center justify-center shadow-lg">
                      <Settings size={24} />
                    </div>
                    <div>
                      <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest mb-1">{lang === 'en' ? 'Manage Medications' : 'Gestion Médicaments'}</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Edit categories and medication list' : 'Modifier les catégories et médicaments'}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsManagingMedicines(false)}
                    className="p-3 bg-slate-100 hover:bg-rose-50 hover:text-rose-500 rounded-2xl transition-all active:scale-95 group"
                  >
                    <X size={24} className="group-hover:rotate-90 transition-transform" />
                  </button>
                </div>

                <div className="flex bg-slate-100 p-1.5 rounded-2xl gap-1 mb-8 shrink-0">
                  <button 
                    onClick={() => setManagementTab('categories')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${managementTab === 'categories' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {lang === 'en' ? 'Categories' : 'Catégories'}
                  </button>
                  <button 
                    onClick={() => setManagementTab('medicines')}
                    className={`flex-1 py-3 rounded-xl text-xs font-black uppercase tracking-widest transition-all ${managementTab === 'medicines' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    {lang === 'en' ? 'Medicines' : 'Médicaments'}
                  </button>
                </div>

                <div className="flex-1 space-y-6">
                  {managementTab === 'categories' ? (
                    <div className="space-y-6">
                      <div className="p-6 bg-blue-50 border border-blue-100 rounded-3xl space-y-4">
                        <h5 className="font-black text-xs uppercase tracking-widest text-blue-800">
                          Ajouter une catégorie
                        </h5>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <input 
                              placeholder='Nom'
                              className="bg-white px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-bold"
                              value={newCategoryData.ar}
                              onChange={(e) => setNewCategoryData({...newCategoryData, ar: e.target.value})}
                            />
                            <input 
                              placeholder='Nom Français'
                              className="bg-white px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 text-sm font-bold"
                              value={newCategoryData.fr}
                              onChange={(e) => setNewCategoryData({...newCategoryData, fr: e.target.value})}
                            />
                            <div className="flex gap-2">
                               <input 
                                placeholder="Emoji (💊)"
                                className="w-20 bg-white px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:ring-2 focus:ring-blue-500/20 text-center text-lg"
                                value={newCategoryData.emoji}
                                onChange={(e) => setNewCategoryData({...newCategoryData, emoji: e.target.value})}
                              />
                            <button 
                              onClick={() => {
                                if (newCategoryData.ar && newCategoryData.fr) {
                                  setMedicineCategories([...medicineCategories, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, ...newCategoryData }]);
                                  setNewCategoryData({ ar: "", fr: "", emoji: "💊" });
                                }
                              }}
                              className="flex-1 bg-blue-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-200"
                            >
                              {lang === 'en' ? 'Add' : 'Ajouter'}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-3">
                        {medicineCategories.map((cat: any, catIdx: number) => (
                          <div key={`${cat.id || "cat"}-${catIdx}`} className="p-4 bg-slate-50 border border-slate-100 rounded-2xl flex items-center justify-between group hover:bg-white hover:shadow-xl hover:-translate-y-0.5 transition-all">
                            <div className="flex items-center gap-4">
                              <span className="text-3xl grayscale group-hover:grayscale-0 transition-all">{cat.emoji}</span>
                              <div>
                                <h6 className="font-black text-slate-800 text-sm">{lang === 'en' ? cat.ar : cat.fr}</h6>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{lang === 'en' ? cat.fr : cat.ar}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={() => {
                                  if (hiddenCategories.includes(cat.id)) {
                                    setHiddenCategories(hiddenCategories.filter(id => id !== cat.id));
                                  } else {
                                    setHiddenCategories([...hiddenCategories, cat.id]);
                                  }
                                }}
                                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${hiddenCategories.includes(cat.id) ? 'bg-amber-100 text-amber-600' : 'bg-emerald-100 text-emerald-600'}`}
                              >
                                {hiddenCategories.includes(cat.id) ? (lang === 'en' ? 'Hidden' : 'Masqué') : (lang === 'en' ? 'Visible' : 'Visible')}
                              </button>
                              <button 
                                onClick={() => {
                                  const title = lang === 'en' ? 'Delete Category' : 'Supprimer la catégorie';
                                  const msg = lang === 'en' ? 'Are you sure you want to delete this category?' : 'Supprimer cette catégorie ?';
                                  showConfirm(title, msg, () => {
                                    setMedicineCategories(medicineCategories.filter((c: any) => c.id !== cat.id));
                                    setMedicines(medicines.filter((m: any) => m.category !== cat.id));
                                  });
                                }}
                                className="p-2 text-slate-300 hover:text-rose-500 transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="p-6 bg-emerald-50 border border-emerald-100 rounded-3xl space-y-4">
                        <h5 className="font-black text-xs uppercase tracking-widest text-emerald-800">{lang === 'en' ? 'Add new medicine' : 'Ajouter un médicament'}</h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <select 
                            className="bg-white px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold"
                            value={activeCategory || ''}
                            onChange={(e) => setActiveCategory(e.target.value)}
                          >
                            {medicineCategories.map((c: any, cIdx: number) => (
                              <option key={`${c.id || "cat"}-${cIdx}`} value={c.id}>{lang === 'en' ? c.ar : c.fr}</option>
                            ))}
                          </select>
                          <div className="flex gap-2">
                            <input 
                              placeholder={lang === 'en' ? 'Medicine name...' : 'Nom du médicament...'}
                              className="flex-1 bg-white px-4 py-3 rounded-xl border-2 border-slate-200 outline-none focus:ring-2 focus:ring-emerald-500/20 text-sm font-bold"
                              value={newMedicineName}
                              onChange={(e) => setNewMedicineName(e.target.value)}
                            />
                            <button 
                              onClick={() => {
                                if (newMedicineName && activeCategory) {
                                  setMedicines([...medicines, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: newMedicineName, category: activeCategory }]);
                                  setNewMedicineName("");
                                }
                              }}
                              className="px-6 bg-emerald-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-200"
                            >
                              {lang === 'en' ? 'Add' : 'Ajouter'}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-8">
                        {medicineCategories.map((cat: any, catIdx: number) => (
                          <div key={`${cat.id || "cat"}-${catIdx}`} className="space-y-4">
                             <div className="flex items-center gap-3 px-2">
                                <span className="text-xl">{cat.emoji}</span>
                                <h6 className="font-black text-[11px] uppercase tracking-[0.2em] text-slate-400">{lang === 'en' ? cat.ar : cat.fr}</h6>
                             </div>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                {medicines.filter((m: any) => m.category === cat.id).map((med: any, medIdx: number) => (
                                  <div key={`${med.id || "med"}-${medIdx}`} className="p-3 bg-white border border-slate-100 rounded-xl flex items-center justify-between group hover:border-blue-200 hover:shadow-md transition-all">
                                    {editingMedicineId === med.id ? (
                                      <input 
                                        autoFocus
                                        className="flex-1 bg-transparent border-none outline-none text-xs font-bold"
                                        value={med.name}
                                        onChange={(e) => {
                                          setMedicines(medicines.map(m => m.id === med.id ? { ...m, name: e.target.value } : m));
                                        }}
                                        onBlur={() => setEditingMedicineId(null)}
                                        onKeyDown={(e) => e.key === 'Enter' && setEditingMedicineId(null)}
                                      />
                                    ) : (
                                      <span className="text-xs font-bold text-slate-700">{med.name}</span>
                                    )}
                                    <div className="flex items-center gap-1">
                                      <button 
                                        onClick={() => setEditingMedicineId(med.id)}
                                        className="p-1.5 text-slate-300 hover:text-blue-600 transition-colors"
                                      >
                                        <Pencil size={12} />
                                      </button>
                                      <button 
                                        onClick={() => setMedicines(medicines.filter(m => m.id !== med.id))}
                                        className="p-1.5 text-slate-300 hover:text-rose-500 transition-colors"
                                      >
                                        <Trash2 size={12} />
                                      </button>
                                    </div>
                                  </div>
                                ))}
                             </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-8 shrink-0">
                  <button 
                    onClick={() => setIsManagingMedicines(false)}
                    className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] hover:bg-slate-800 transition-all active:scale-[0.98] shadow-2xl"
                  >
                    Fermer la gestion
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    )}

      {/* Absence/Stoppage Template Modal - Removed */}
      <AnimatePresence>
      </AnimatePresence>

      {/* Report Preset Modal */}
      <AnimatePresence>
        {(isAddingReportPreset || editingReportPreset) && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm no-print" dir="ltr">
            <motion.div 
               initial={{ opacity: 0, scale: 0.9, y: 20 }}
               animate={{ opacity: 1, scale: 1, y: 0 }}
               exit={{ opacity: 0, scale: 0.9, y: 20 }}
               className="bg-white rounded-[3rem] shadow-2xl w-full max-w-xl overflow-hidden flex flex-col"
            >
               <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                      {isAddingReportPreset ? <Plus size={20} /> : <Edit2 size={20} />}
                    </div>
                    <h4 className="text-xl font-black text-slate-800 uppercase tracking-tight">
                      {isAddingReportPreset ? (lang === 'en' ? 'Add new template' : 'Ajouter un modèle') : (lang === 'en' ? 'Edit template' : 'Modifier le modèle')}
                    </h4>
                  </div>
                  <button 
                    onClick={() => { setIsAddingReportPreset(false); setEditingReportPreset(null); }}
                    className="p-2 hover:bg-slate-200 text-slate-400 rounded-full transition-all"
                  >
                    <X size={20} />
                  </button>
               </div>
               <div className="p-8 space-y-6">
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2 block">{lang === 'en' ? 'Template title' : 'Titre du modèle'}</label>
                    <input 
                      type="text"
                      className="w-full p-5 bg-slate-50 border border-slate-200 rounded-2xl font-black outline-none focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-500/10 transition-all"
                      value={editingReportPreset ? editingReportPreset.title : newPresetTitle}
                      onChange={(e) => editingReportPreset ? setEditingReportPreset({...editingReportPreset, title: e.target.value}) : setNewPresetTitle(e.target.value)}
                      placeholder={lang === 'en' ? 'Ex: General Exam Report' : 'Ex: Rapport examen global'}
                    />
                  </div>
                  <div className="space-y-3">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-2 block">{lang === 'en' ? 'Template content' : 'Contenu du modèle'}</label>
                    <textarea 
                      className="w-full h-48 p-6 bg-slate-50 border border-slate-200 rounded-[2rem] outline-none focus:ring-4 focus:ring-blue-500/10 focus:bg-white focus:border-blue-500 font-medium text-lg leading-relaxed shadow-inner transition-all no-scrollbar"
                      value={editingReportPreset ? editingReportPreset.content : reportText}
                      onChange={(e) => editingReportPreset ? setEditingReportPreset({...editingReportPreset, content: e.target.value}) : setReportText(e.target.value)}
                      placeholder={lang === 'en' ? 'Write content here...' : 'Rédigez le contenu ici...'}
                    />
                  </div>
                  <button 
                    onClick={() => {
                      if (isAddingReportPreset) {
                        const isDuplicate = activePresets.some(p => p.title.toLowerCase().trim() === newPresetTitle.toLowerCase().trim() || p.content.trim() === reportText.trim());
                        if (isDuplicate) {
                          alert(lang === 'en' ? 'This template already exists' : 'Ce modèle existe déjà');
                          return;
                        }
                        setActivePresets([...activePresets, { id: Date.now().toString(), title: newPresetTitle, content: reportText }]);
                        setIsAddingReportPreset(false);
                        setNewPresetTitle("");
                      } else if (editingReportPreset) {
                        setActivePresets(activePresets.map(p => p.id === editingReportPreset.id ? editingReportPreset : p));
                        setEditingReportPreset(null);
                      }
                    }}
                    className="w-full py-5 bg-slate-900 text-white rounded-[2rem] font-black text-xs uppercase tracking-[0.3em] shadow-xl hover:bg-slate-800 transition-all active:scale-[0.98]"
                  >
                     {lang === 'en' ? 'Save template' : 'Enregistrer le modèle'}
                  </button>
               </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Hidden Doc for Printing */}
      <div className="hidden print:block print-only">
        {renderPreviewContent("printable-document-clone")}
      </div>

      {/* Preset/Medicine Context Menu */}
      {presetContextMenu && (
        <>
          <div 
            className="fixed inset-0 z-[400]" 
            onClick={() => setPresetContextMenu(null)}
            onContextMenu={(e) => { e.preventDefault(); setPresetContextMenu(null); }}
          />
          <div 
            className="fixed z-[401] bg-white rounded-2xl shadow-2xl border border-slate-100 p-2 min-w-[180px] animate-in fade-in zoom-in duration-200"
            style={{ top: presetContextMenu.y, left: presetContextMenu.x }}
          >
            {presetContextMenu.preset && (
              <>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setEditingReportPreset(presetContextMenu.preset);
                    setPresetContextMenu(null);
                  }}
                  className="w-full h-10 flex items-center gap-3 px-4 hover:bg-amber-50 text-amber-600 rounded-xl transition-colors font-bold text-xs"
                >
                  <Edit2 size={14} />
                  {lang === 'en' ? 'Edit template' : 'Modifier le modèle'}
                </button>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setActivePresets(activePresets.filter(p => p.id !== presetContextMenu.preset.id));
                    setPresetContextMenu(null);
                  }}
                  className="w-full h-10 flex items-center gap-3 px-4 hover:bg-rose-50 text-rose-600 rounded-xl transition-colors font-bold text-xs mt-1"
                >
                  <Trash2 size={14} />
                  {lang === 'en' ? 'Delete template' : 'Supprimer le modèle'}
                </button>
              </>
            )}
            {presetContextMenu.medicine && (
              <>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (presetContextMenu.medicine.isCategory) {
                      setEditingCategoryData({ ...presetContextMenu.medicine });
                      setIsManagingMedicines(true);
                      setManagementTab('categories');
                    } else {
                      setEditingMedicineId(presetContextMenu.medicine.id);
                      setNewMedicineName(presetContextMenu.medicine.name);
                      setIsManagingMedicines(true);
                      setManagementTab('medicines');
                    }
                    setPresetContextMenu(null);
                  }}
                  className="w-full h-10 flex items-center gap-3 px-4 hover:bg-blue-50 text-blue-600 rounded-xl transition-colors font-bold text-xs"
                >
                  <Edit2 size={14} />
                  {presetContextMenu.medicine.isCategory 
                    ? (lang === 'en' ? 'Edit Category' : 'Modifier la catégorie')
                    : (lang === 'en' ? 'Edit Medicine' : 'Modifier le médicament')
                  }
                </button>
                <button 
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (presetContextMenu.medicine.isCategory) {
                      setMedicineCategories(medicineCategories.filter(c => c.id !== presetContextMenu.medicine.id));
                    } else {
                      setMedicines(medicines.filter((m: any) => m.id !== presetContextMenu.medicine.id));
                    }
                    setPresetContextMenu(null);
                  }}
                  className="w-full h-10 flex items-center gap-3 px-4 hover:bg-rose-50 text-rose-600 rounded-xl transition-colors font-bold text-xs mt-1"
                >
                  <Trash2 size={14} />
                  {presetContextMenu.medicine.isCategory 
                    ? (lang === 'en' ? 'Delete Category' : 'Supprimer la catégorie')
                    : (lang === 'en' ? 'Delete Medicine' : 'Supprimer le médicament')
                  }
                </button>
              </>
            )}
          </div>
        </>
      )}
    </div>
  </motion.div>
);
};

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function App() {
  const {
    nurseEntered,
    setNurseEntered,
    showLanding,
    setShowLanding,
    showRoleSelection,
    setShowRoleSelection,
    showLogin,
    setShowLogin,
    loginRole,
    setLoginRole,
    isLoggedIn,
    setIsLoggedIn,
    currentUser,
    setCurrentUser,
    currentDoctor,
    setCurrentDoctor,
    setDoctorSessionToken,
    publicDoctors,
    registeredDoctors,
    isLoadingPublicDoctors,
    refreshPublicDoctors,
    logoutDoctor,
    accounts,
    setAccounts,
  } = useAuth();

  const { status: sanedStatus, callerRole: _sanedCallerRole, callNurse: _sanedCallNurse, callDoctor: _sanedCallDoctor, acceptCall: sanedAcceptCall, endCall: sanedEndCall, isIncoming: sanedIsIncoming, registerViewRole, callTarget: sanedCallTarget } = useSanedDz();

  const [isIntercomMenuOpen, setIsIntercomMenuOpen] = useState(false);
  const [activeIntercomChat, setActiveIntercomChat] = useState<ChatTarget | null>(null);

  const mainHeaderRef = useRef<HTMLElement | null>(null);

  const lastZeroTimeRef = useRef<number>(0);
  const isMenuOpenRef = useRef<boolean>(false);
  const intercomTargetsRef = useRef<Array<{ id: ChatTarget; label: string; roleType: "nurse" | "doctor" }>>([]);

  useEffect(() => {
    isMenuOpenRef.current = isIntercomMenuOpen;
  }, [isIntercomMenuOpen]);

  useEffect(() => {
    const handleIntercomShortcuts = (e: KeyboardEvent) => {
      // Ignore shortcut if user is typing in inputs or editable elements
      const activeEl = document.activeElement;
      if (activeEl) {
        const tagName = activeEl.tagName.toLowerCase();
        if (
          tagName === "input" ||
          tagName === "textarea" ||
          activeEl.hasAttribute("contenteditable") ||
          (activeEl as HTMLElement).isContentEditable
        ) {
          return;
        }
      }

      const isZero = e.key === "0" || e.code === "Numpad0";
      const isOne = e.key === "1" || e.code === "Numpad1";
      const isTwo = e.key === "2" || e.code === "Numpad2";
      const isThree = e.key === "3" || e.code === "Numpad3";

      if (isZero) {
        e.preventDefault();
        lastZeroTimeRef.current = Date.now();
        if (intercomTargetsRef.current.length === 1) {
          setIsIntercomMenuOpen(false);
          setActiveIntercomChat(intercomTargetsRef.current[0].id);
        } else {
          setIsIntercomMenuOpen(true);
        }
        return;
      }

      if (isOne || isTwo || isThree) {
        const now = Date.now();
        const isInSequence = (now - lastZeroTimeRef.current) < 2000;

        if (isMenuOpenRef.current || isInSequence) {
          e.preventDefault();
          if (isOne) {
            setActiveIntercomChat("infirmiere");
          } else if (isTwo || isThree) {
            setActiveIntercomChat("medecin1");
          }
          setIsIntercomMenuOpen(false);
          lastZeroTimeRef.current = 0; // reset
        }
      }
    };

    window.addEventListener("keydown", handleIntercomShortcuts);
    return () => {
      window.removeEventListener("keydown", handleIntercomShortcuts);
    };
  }, []);

  useEffect(() => {
    if (sanedStatus !== "idle") {
      setIsIntercomMenuOpen(false);
    }
  }, [sanedStatus]);

  const {
    patients,
    setPatients,
    selectedPatient,
    setSelectedPatient,
    searchQuery,
    setSearchQuery,
    nurseSearchQuery,
    setNurseSearchQuery,
    categorySearchQuery,
    setCategorySearchQuery,
    isAiSearchMode,
    setIsAiSearchMode,
    isAiSearching,
    setIsAiSearching,
    aiSearchResults,
    setAiSearchResults,
    isAllPatientsView,
    setIsAllPatientsView,
    allPatientsFilter,
    setAllPatientsFilter,
    obsSearchQuery,
    setObsSearchQuery,
    activeCategoryView,
    setActiveCategoryView,
    lastCategoryView,
    setLastCategoryView,
  } = usePatients();

  const {
    doctorActiveFilter,
    setDoctorActiveFilter,
    doctorSelectedDoctor,
    setDoctorSelectedDoctor,
    doctorCustomMessages,
    setDoctorCustomMessages,
    doctorSelectedForTomorrow,
    setDoctorSelectedForTomorrow,
    doctorMessageSettingsId,
    setDoctorMessageSettingsId,
    doctorIsGlobalSettingsOpen,
    setDoctorIsGlobalSettingsOpen,
    doctorHighlightedId,
    setDoctorHighlightedId,
    doctorDashboardTab,
    setDoctorDashboardTab,
    doctorActionAlert,
    setDoctorActionAlert,
    doctorNotifications,
    setDoctorNotifications,
  } = useWaitingRoom();

  const {
    appointments,
    setAppointments,
    isCalendarOpen,
    setIsCalendarOpen,
    calendarOrigin,
    setCalendarOrigin,
    shouldOpenAppointments,
    setShouldOpenAppointments,
    autoOpenCalendarAdd,
    setAutoOpenCalendarAdd,
    calendarInitialDate,
    setCalendarInitialDate,
    highlightedAppointmentId,
    setHighlightedAppointmentId,
    isMovingAppointment,
    setIsMovingAppointment,
    isEditingAppointment,
    setIsEditingAppointment,
    calendarTargetDoctor,
    setCalendarTargetDoctor,
    calendarTargetReason,
    setCalendarTargetReason,
  } = useAppointments();

  const {
    activeNurseExpander,
    setActiveNurseExpander,
    nurseCallAlert,
    setNurseCallAlert,
    isCallModalOpen,
    setIsCallModalOpen,
    callMessage,
    setCallMessage,
    isSendingCall,
    setIsSendingCall,
    callError,
    setCallError,
    nurseTasks,
    setNurseTasks,
    nurseTaskPaid,
    setNurseTaskPaid,
    taskNotifications,
    setTaskNotifications,
    isTasksOpen,
    setIsTasksOpen,
  } = useNurse();

  const {
    treatments,
    setTreatments,
    treatmentTypes,
    setTreatmentTypes,
    paymentMode,
    setPaymentMode,
    isTreatmentSettingsOpen,
    setIsTreatmentSettingsOpen,
    fetchTreatments,
    getPatientTreatments,
    updateTreatment,
    saveTreatment,
    deleteTreatment,
    deleteTreatmentBulk,
    laboratories,
    fetchLaboratories,
    saveLaboratory,
    deleteLaboratory
  } = useTreatments();

  const {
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
  } = usePrescriptions();

  const {
    receptionSettings,
    setReceptionSettings,
    customIP,
    setCustomIP,
    tempIP,
    setTempIP,
    modemPassword,
    setModemPassword,
    lastSyncTime,
    setLastSyncTime,
    isReceptionSettingsOpen,
    setIsReceptionSettingsOpen,
    isDataSettingsOpen,
    setIsDataSettingsOpen,
    isPatientFileSettingsOpen,
    setIsPatientFileSettingsOpen,
    syncStatus,
    setSyncStatus,
    isSyncingManual,
    setIsSyncingManual,
    syncError,
    setSyncError
  } = useSettings();

  const { 
    isPlaying: isQuranPlaying, 
    setIsPlaying: setIsQuranPlaying,
    handlePlayPause: handleQuranPlayPause, 
    handleNext: handleQuranNext, 
    handleBack: handleQuranBack,
    currentTrack: _quranTrack,
    currentTrackIndex: quranTrackIndex,
    setCurrentTrackIndex: setQuranTrackIndex,
    currentReciter: _quranReciter,
    setCurrentReciter: setQuranReciter,
    volume: quranVolume,
    handleVolumeChange: handleQuranVolumeChange,
    audioSourceMode,
    setAudioSourceMode,
    selectedStation,
    selectRadioStation,
    isRadioPlaying,
    isRadioLoading,
    handleRadioPlayPause,
    handleRadioNext,
    handleRadioBack,
    radioVolume,
    handleRadioVolumeChange
  } = useQuranAudio();
  const isAnyAudioPlaying = isQuranPlaying || isRadioPlaying;

  const [lang, setLang] = useState<"fr" | "ar" | "en">((() => {
    const saved = localStorage.getItem("lang");
    if (saved === "ar" || saved === "fr" || saved === "en") {
      return saved as "fr" | "ar" | "en";
    }
    return "fr";
  }) as any);

  const currency = useCurrency(lang);

  useEffect(() => {
    localStorage.setItem("lang", lang);
  }, [lang]);

  // Proactively unlock Web Audio & HTML5 Audio across mobile PWA, Capacitor, and browser
  useEffect(() => {
    const handleUserInteraction = () => {
      unlockGlobalAudio();
    };

    window.addEventListener('pointerdown', handleUserInteraction, { passive: true });
    window.addEventListener('touchstart', handleUserInteraction, { passive: true });
    window.addEventListener('click', handleUserInteraction, { passive: true });
    window.addEventListener('keydown', handleUserInteraction, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', handleUserInteraction);
      window.removeEventListener('touchstart', handleUserInteraction);
      window.removeEventListener('click', handleUserInteraction);
      window.removeEventListener('keydown', handleUserInteraction);
    };
  }, []);



  const [isRolledUp, _setIsRolledUp] = useState(false);
  const [isSpecialDisplayMode, setIsSpecialDisplayMode] = useState(false);
  const [isDossierWorkspaceActive, setIsDossierWorkspaceActive] = useState(false);
  const [isOdontogramOpen, setIsOdontogramOpen] = useState(true);
  const [_specialDisplayTool, _setSpecialDisplayTool] = useState<any>(null);
  const [filterCategory, _setFilterCategory] = useState<'all' | 'waiting' | 'called' | 'finished'>('all');
  const t = useMemo(() => getTranslation(lang).app, [lang]);
  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);

  useEffect(() => {
    if (selectedPatient) {
      setIsOdontogramOpen(true);
    }
  }, [selectedPatient?.id]);

  // Fullscreen state & logic (covers Windows taskbar in Electron or Browser F11)
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => {
    if (typeof document !== "undefined") {
      return Boolean(document.fullscreenElement);
    }
    return false;
  });

  useEffect(() => {
    // Synchronisation de l'état initial du plein écran sur PC / Electron
    if (window.electronAPI?.isFullscreen) {
      window.electronAPI.isFullscreen().then((fs) => {
        setIsFullscreen(Boolean(fs));
      }).catch(() => {});
    }

    // Listen to electron fullscreen change
    let cleanupElectron: (() => void) | undefined;
    if (window.electronAPI?.onFullscreenChange) {
      cleanupElectron = window.electronAPI.onFullscreenChange((fs) => {
        setIsFullscreen(Boolean(fs));
      });
    }

    // Listen to standard browser fullscreen change
    const handleBrowserFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleBrowserFsChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleBrowserFsChange);
      if (cleanupElectron) cleanupElectron();
    };
  }, []);

  const handleMinimizeWindow = useCallback(async () => {
    // 1. Electron desktop app : abaisse/réduit directement la fenêtre dans la barre des tâches
    if (window.electronAPI?.minimizeWindow) {
      try {
        await window.electronAPI.minimizeWindow();
        return;
      } catch (err) {
        console.error("Electron minimizeWindow error:", err);
      }
    }

    // 2. Fallback Web : si le navigateur est en plein écran, quitter le plein écran
    if (typeof document !== "undefined" && document.fullscreenElement) {
      try {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
          setIsFullscreen(false);
        }
      } catch (err) {
        console.error("Exit fullscreen error:", err);
      }
    }
  }, []);

  const handleToggleFullscreen = useCallback(async () => {
    if (window.electronAPI?.toggleFullscreen) {
      try {
        const nextState = await window.electronAPI.toggleFullscreen();
        setIsFullscreen(Boolean(nextState));
        return;
      } catch (err) {
        console.error("Electron toggleFullscreen error:", err);
      }
    }

    // Web fallback (F11 / requestFullscreen)
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
          setIsFullscreen(false);
        }
      }
    } catch (err) {
      console.error("Fullscreen API error:", err);
    }
  }, []);

  // System Storage Stats State
  const [isLanSocketConnected, setIsLanSocketConnected] = useState<boolean>(false);
  const [isStorageModalOpen, setIsStorageModalOpen] = useState(false);
  const [isSystemLogsModalOpen, setIsSystemLogsModalOpen] = useState(false);
  const [isGoogleSettingsOpen, setIsGoogleSettingsOpen] = useState(false);
  const [isFirebaseSettingsOpen, setIsFirebaseSettingsOpen] = useState(false);
  const [_callerIdEnabled, _setCallerIdEnabled] = useState<boolean>(() => {
    return localStorage.getItem('callerIdAlertsEnabled') !== 'false';
  });
  const [activeIncomingCall, setActiveIncomingCall] = useState<{
    phone: string;
    callerName?: string;
    patientId?: string;
  } | null>(null);

  // Reset workspace state when patient changes or is closed
  useEffect(() => {
    if (!selectedPatient) {
      setIsDossierWorkspaceActive(false);
    }
  }, [selectedPatient]);

  const [isFetchingStorage, setIsFetchingStorage] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{
    disk: { total: number; free: number; used: number };
    database: { size: number; dataSize?: number; photosInDbSize?: number; fileName?: string };
    photos: { size: number; count: number };
  } | null>(null);

  const fetchStorageInfo = async () => {
    setIsFetchingStorage(true);
    try {
      const res = await fetch("/api/storage-info");
      if (res.ok) {
        const data = await res.json();
        setStorageInfo(data);
      }
    } catch (err) {
      console.error("Failed to fetch storage info:", err);
    } finally {
      setIsFetchingStorage(false);
    }
  };

  const [confirmDialog, setConfirmDialog] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    type: 'danger' | 'warning' | 'info';
    isAlert?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
    type: 'danger',
    isAlert: false
  });

  const showConfirm = (title: string, message: string, onConfirm: () => void, type: 'danger' | 'warning' | 'info' = 'danger', isAlert = false) => {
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

  const _showAlert = (title: string, message: string, type: 'danger' | 'warning' | 'info' = 'info') => {
    showConfirm(title, message, () => {}, type, true);
  };

  const handleCloseApp = useCallback(() => {
    showConfirm(
      "Quitter l'application",
      "Voulez-vous vraiment fermer le programme ?",
      async () => {
        if (window.electronAPI?.closeWindow) {
          try {
            await window.electronAPI.closeWindow();
            return;
          } catch (err) {
            console.error("Electron closeWindow error:", err);
          }
        }
        try {
          window.close();
        } catch (err) {
          console.error("Window close error:", err);
        }
      },
      'danger'
    );
  }, []);

  const [currentlyPlayingTaskId, setCurrentlyPlayingTaskId] = useState<number | null>(null);
  const audioPlaybackRef = useRef<HTMLAudioElement | null>(null);

  const playAudioItem = (id: number, audioBase64: string) => {
    if (currentlyPlayingTaskId === id) {
      if (audioPlaybackRef.current) {
        audioPlaybackRef.current.pause();
      }
      setCurrentlyPlayingTaskId(null);
    } else {
      if (audioPlaybackRef.current) {
        audioPlaybackRef.current.pause();
      }
      const audio = new Audio(audioBase64);
      audioPlaybackRef.current = audio;
      audio.onended = () => {
        setCurrentlyPlayingTaskId(null);
      };
      audio.play().then(() => {
        setCurrentlyPlayingTaskId(id);
      }).catch(err => {
        console.error("Audio task playback error:", err);
      });
    }
  };

  const [view, setView] = useState<"nurse" | "doctor" | "patient" | "patient-portal" | "settings" | "waiting-room" | "camera-bridge">("doctor");
  const intercomTargets = useMemo<Array<{ id: ChatTarget; label: string; roleType: "nurse" | "doctor" }>>(() => {
    const targets: Array<{ id: ChatTarget; label: string; roleType: "nurse" | "doctor" }> = [];
    if (view !== "nurse") {
      targets.push({ id: "infirmiere", label: "Infirmière", roleType: "nurse" });
    }
    if (view === "nurse") {
      targets.push({ id: "medecin1", label: "Docteur", roleType: "doctor" });
    }
    return targets;
  }, [view]);

  useEffect(() => {
    intercomTargetsRef.current = intercomTargets;
  }, [intercomTargets]);
  const [nurseActiveFilter, setNurseActiveFilter] = useState<'waiting' | 'appointments' | 'tomorrow' | 'all'>(() => {
    try {
      const saved = localStorage.getItem('last_active_waiting_room_filter');
      if (saved === 'waiting' || saved === 'appointments' || saved === 'tomorrow' || saved === 'all') {
        return saved;
      }
    } catch (e) {}
    return 'waiting';
  });

  const handleNurseActiveFilterChange = (f: 'waiting' | 'appointments' | 'tomorrow' | 'all') => {
    setNurseActiveFilter(f);
    try {
      localStorage.setItem('last_active_waiting_room_filter', f);
    } catch (e) {}
  };
  const [isQuickBubbleOpen, setIsQuickBubbleOpen] = useState(false);
  const [isDossierPinned, setIsDossierPinned] = useState(true);
  const [isQuranMenuOpen, setIsQuranMenuOpen] = useState(false);
  const [audioMenuPanelTab, setAudioMenuPanelTab] = useState<'quran' | 'radio' | null>(null);
  const [audioMenuPlacement, setAudioMenuPlacement] = useState<'header' | 'bottom' | 'home'>('header');
  const [showSurahFlyout, setShowSurahFlyout] = useState(false);
  const [showReciterFlyout, setShowReciterFlyout] = useState(false);
  const [surahFlyoutSearch, setSurahFlyoutSearch] = useState("");
  const [showRadioStationFlyout, setShowRadioStationFlyout] = useState(false);

  useEffect(() => {
    if (!isQuranMenuOpen) {
      setShowSurahFlyout(false);
      setShowReciterFlyout(false);
      setSurahFlyoutSearch("");
      setShowRadioStationFlyout(false);
      return;
    }

    const handlePointerDownOutside = (event: PointerEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (target && target.closest('[data-audio-control-root]')) {
        return;
      }
      setIsQuranMenuOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsQuranMenuOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDownOutside, true);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDownOutside, true);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isQuranMenuOpen]);

  useEffect(() => {
    const updateHeaderH = () => {
      if (mainHeaderRef.current) {
        const rectH = mainHeaderRef.current.getBoundingClientRect().height;
        const h = Math.ceil(rectH || mainHeaderRef.current.offsetHeight);
        if (h > 0) {
          document.documentElement.style.setProperty('--app-header-height', `${h}px`);
          document.documentElement.style.setProperty('--table-margin-top', '14px');
        }
      }
    };
    updateHeaderH();
    window.addEventListener('resize', updateHeaderH);

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mainHeaderRef.current) {
      ro = new ResizeObserver(updateHeaderH);
      ro.observe(mainHeaderRef.current);
    }

    return () => {
      window.removeEventListener('resize', updateHeaderH);
      if (ro) ro.disconnect();
    };
  }, [view, isRolledUp, selectedPatient]);

  // Header bar is always visible
  useEffect(() => {
    try {
      localStorage.removeItem("show_header_bar");
    } catch {}
  }, []);
  const [isDoctorRecetteFilter, setIsDoctorRecetteFilter] = useState(false);
  const [isNurseRecetteFilter, setIsNurseRecetteFilter] = useState(false);
  const isRecetteActive = view === 'doctor' ? isDoctorRecetteFilter : isNurseRecetteFilter;

  useEffect(() => {
    if (view === "doctor" || view === "nurse") {
      registerViewRole(view);
    }
  }, [view, registerViewRole]);

  const [customExpenses, setCustomExpenses] = useState<{id: string, label: string, amount: number, date: string}[]>(() => {
    try {
      const saved = localStorage.getItem("clinic_custom_expenses_v1");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem("clinic_custom_expenses_v1", JSON.stringify(customExpenses));
  }, [customExpenses]);

  const [isDoctorDetteFilter, setIsDoctorDetteFilter] = useState(false);
  const [isNurseDetteFilter, setIsNurseDetteFilter] = useState(false);
  const isDetteActive = view === 'doctor' ? isDoctorDetteFilter : isNurseDetteFilter;
  const [isDoctorMaladieFilter, setIsDoctorMaladieFilter] = useState(false);
  const [isNurseMaladieFilter, setIsNurseMaladieFilter] = useState(false);
  const isMaladieActive = view === 'doctor' ? isDoctorMaladieFilter : isNurseMaladieFilter;
  const [isDoctorOdfFilter, setIsDoctorOdfFilter] = useState(false);
  const [isNurseOdfFilter, setIsNurseOdfFilter] = useState(false);
  const isOdfActive = view === 'doctor' ? isDoctorOdfFilter : isNurseOdfFilter;
  const [isDoctorProtheseFilter, setIsDoctorProtheseFilter] = useState(false);
  const [isNurseProtheseFilter, setIsNurseProtheseFilter] = useState(false);
  const isProtheseActive = view === 'doctor' ? isDoctorProtheseFilter : isNurseProtheseFilter;
  const [isDoctorInfoFilter, setIsDoctorInfoFilter] = useState(false);
  const [isNurseInfoFilter, setIsNurseInfoFilter] = useState(false);
  const isInfoActive = view === 'doctor' ? isDoctorInfoFilter : isNurseInfoFilter;
  const [isDoctorAppoFilter, setIsDoctorAppoFilter] = useState(false);
  const [isNurseAppoFilter, setIsNurseAppoFilter] = useState(false);
  const isAppoActive = view === 'doctor' ? isDoctorAppoFilter : isNurseAppoFilter;
  const [isDoctorIncompleteFilter, setIsDoctorIncompleteFilter] = useState(false);
  const [isNurseIncompleteFilter, setIsNurseIncompleteFilter] = useState(false);
  const isIncompleteActive = view === 'doctor' ? isDoctorIncompleteFilter : isNurseIncompleteFilter;
  const [isDoctorLaboFilter, setIsDoctorLaboFilter] = useState(false);
  const [isNurseLaboFilter, setIsNurseLaboFilter] = useState(false);
  const isLaboActive = view === 'doctor' ? isDoctorLaboFilter : isNurseLaboFilter;
  const [isDoctorDateFilter, setIsDoctorDateFilter] = useState(false);
  const [isNurseDateFilter, setIsNurseDateFilter] = useState(false);
  const [doctorDateQueryVal, setDoctorDateQueryVal] = useState("");
  const [nurseDateQueryVal, setNurseDateQueryVal] = useState("");
  const isDateActive = view === 'doctor' ? isDoctorDateFilter : isNurseDateFilter;
  const activeDateValue = view === 'doctor' ? doctorDateQueryVal : nurseDateQueryVal;

  const activeChipsCount = [
    isRecetteActive,
    isDateActive,
    isLaboActive,
    isMaladieActive,
    isOdfActive,
    isProtheseActive,
    isDetteActive,
    isInfoActive,
    isAppoActive,
    isIncompleteActive
  ].filter(Boolean).length;
  const [isAddLabOpen, setIsAddLabOpen] = useState(false);
  const [activeLabDossier, setActiveLabDossier] = useState<any | null>(null);
  const [editingLab, setEditingLab] = useState<any | null>(null);
  const [showVideoScreen, setShowVideoScreen] = useState(false);
  const [isAccueilActive, setIsAccueilActive] = useState(false);
  const [isHomeDashboardOpen, setIsHomeDashboardOpen] = useState(true);

  // Calcul du montant total encaissé (recette totale entrée dans la clinique)
  const totalClinicRevenue = useMemo(() => {
    let total = 0;
    (treatments || []).forEach((t: any) => {
      let hasExplicitSubPayments = false;

      // 1. Enregistrements de paiements explicites
      if (t.payments && Array.isArray(t.payments) && t.payments.length > 0) {
        t.payments.forEach((pm: any) => {
          if (!pm) return;
          total += Number(pm.amount || pm.paid) || 0;
          hasExplicitSubPayments = true;
        });
      }

      // 2. Sous-sessions de soins
      if (t.subSessions && Array.isArray(t.subSessions) && t.subSessions.length > 0) {
        t.subSessions.forEach((sub: any) => {
          if (!sub) return;
          total += Number(sub.paid) || 0;
          hasExplicitSubPayments = true;
        });
      }

      // 3. Échéances / versements Parodontologie
      if (t.parodontologieData?.financial?.installments && Array.isArray(t.parodontologieData.financial.installments)) {
        t.parodontologieData.financial.installments.forEach((inst: any) => {
          if (!inst) return;
          total += Number(inst.amount) || 0;
          hasExplicitSubPayments = true;
        });
      }

      // 4. Échéances / versements Prothèse Totale
      if (t.protheseTotaleData?.financial?.installments && Array.isArray(t.protheseTotaleData.financial.installments)) {
        t.protheseTotaleData.financial.installments.forEach((inst: any) => {
          if (!inst) return;
          total += Number(inst.amount) || 0;
          hasExplicitSubPayments = true;
        });
      }

      // 5. Soins standards ou versements directs
      if (!hasExplicitSubPayments) {
        const isVersement = logic.isVersementTreatment(t);
        if (isVersement) {
          total += Number(t.paid) || Number(t.price) || 0;
        } else {
          total += Number(t.paid) || 0;
        }
      }
    });
    return total;
  }, [treatments]);

  useEffect(() => {
    // Listen to changes from children components (like WaitingRoomTable)
    const handleSetVideo = (e: Event) => {
      const active = Boolean((e as CustomEvent).detail);
      setTimeout(() => {
        setShowVideoScreen(prev => {
          if (prev === active) return prev;
          return active;
        });
        if (active) {
          setIsSpecialDisplayMode(false);
        }
      }, 0);
    };
    window.addEventListener('set-video-screen', handleSetVideo);
    return () => {
      window.removeEventListener('set-video-screen', handleSetVideo);
    };
  }, []);

  useEffect(() => {
    // Keep child components in sync with App state (e.g. when closed via DoctorVideoScreen)
    const timer = setTimeout(() => {
      window.dispatchEvent(new CustomEvent('set-video-screen', { detail: showVideoScreen }));
    }, 0);
    return () => clearTimeout(timer);
  }, [showVideoScreen]);

  const currentQueryVal = view === 'doctor' ? searchQuery : nurseSearchQuery;
  const [previousView, setPreviousView] = useState<"nurse" | "doctor" | "patient" | "patient-portal" | "settings" | "waiting-room" | "camera-bridge">("nurse");
  const [_doctorType, setDoctorType] = useState<"head" | "on-call">("head");
  
  // Custom Treatment suggestion data
  const [customDiseases, setCustomDiseases] = useState(() => {
    try {
      const saved = localStorage.getItem("customDiseases");
      let currentDiseases = saved ? JSON.parse(saved) : COMMON_DISEASES;
      
      // Recovery & Merge logic: ensure all default diseases are present and have latest conduite info
      const currentMap = new Map(currentDiseases.filter((d: any) => d && d.id).map((d: any) => [d.id, d]));
      
      COMMON_DISEASES.forEach(defaultDisease => {
        if (!currentMap.has(defaultDisease.id)) {
          currentDiseases.push(defaultDisease);
        } else {
          const existing = currentMap.get(defaultDisease.id) as any;
          if (existing) {
            if (!existing.en && defaultDisease.en) {
              existing.en = defaultDisease.en;
            }
            if (!existing.conduiteEn && defaultDisease.conduiteEn) {
              existing.conduiteEn = defaultDisease.conduiteEn;
            }
            if (!existing.conduite && defaultDisease.conduite) {
              existing.conduite = defaultDisease.conduite;
            }
            if (!existing.conduiteAr && defaultDisease.conduiteAr) {
              existing.conduiteAr = defaultDisease.conduiteAr;
            }
          }
        }
      });
      
      return currentDiseases;
    } catch (e) {
      console.error("Failed to parse customDiseases from localStorage", e);
      return COMMON_DISEASES;
    }
  });

  const [customDentalActs, setCustomDentalActs] = useState(() => {
    try {
      const saved = localStorage.getItem("customDentalActs");
      let currentActs = saved ? JSON.parse(saved) : COMMON_DENTAL_ACTS;
      
      // Recovery logic: ensure all default acts from constants are present
      const currentIds = new Set(currentActs.map((a: any) => a.id));
      const missingActs = COMMON_DENTAL_ACTS.filter(a => !currentIds.has(a.id));
      
      if (missingActs.length > 0) {
        currentActs = [...currentActs, ...missingActs];
      }

      // Merge translations if missing
      const actsMap = new Map(currentActs.map((a: any) => [a.id, a]));
      COMMON_DENTAL_ACTS.forEach(dAct => {
        const existing = actsMap.get(dAct.id) as any;
        if (existing) {
          if (!existing.en && dAct.en) existing.en = dAct.en;
          if (!existing.ar && dAct.ar) existing.ar = dAct.ar;
          if (!existing.fr && dAct.fr) existing.fr = dAct.fr;
        }
      });
      
      return currentActs;
    } catch (e) {
      console.error("Failed to parse customDentalActs from localStorage", e);
      return COMMON_DENTAL_ACTS;
    }
  });

  const [customProtocols, setCustomProtocols] = useState(() => {
    try {
      const saved = localStorage.getItem("customProtocols");
      return saved ? JSON.parse(saved) : DENTAL_ACT_PROTOCOLS;
    } catch (e) {
      console.error("Failed to parse customProtocols from localStorage", e);
      return DENTAL_ACT_PROTOCOLS;
    }
  });

  const [customQuickPrices, setCustomQuickPrices] = useState<number[]>(() => {
    try {
      const saved = localStorage.getItem("customQuickPrices");
      return saved ? JSON.parse(saved) : DEFAULT_QUICK_PRICES;
    } catch (e) {
      console.error("Failed to parse customQuickPrices from localStorage", e);
      return DEFAULT_QUICK_PRICES;
    }
  });

  const [customSubOptions, setCustomSubOptions] = useState<Record<string, { fr: SubAct[] }>>(() => {
    const saved = localStorage.getItem("customSubOptions");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return {};
      }
    }
    return JSON.parse(JSON.stringify(DENTAL_ACT_SUB_OPTIONS || {}));
  });

  // isTreatmentSettingsOpen handled by useTreatments

  useEffect(() => {
    localStorage.setItem("customDiseases", JSON.stringify(customDiseases));
  }, [customDiseases]);

  useEffect(() => {
    localStorage.setItem("customDentalActs", JSON.stringify(customDentalActs));
  }, [customDentalActs]);

  useEffect(() => {
    localStorage.setItem("customProtocols", JSON.stringify(customProtocols));
  }, [customProtocols]);

  useEffect(() => {
    localStorage.setItem("customQuickPrices", JSON.stringify(customQuickPrices));
  }, [customQuickPrices]);

  useEffect(() => {
    localStorage.setItem("customSubOptions", JSON.stringify(customSubOptions));
  }, [customSubOptions]);

  const [_isInterfaceSettingsOpen, _setIsInterfaceSettingsOpen] = useState(false);
  const [_isDashboardStatsOpen, _setIsDashboardStatsOpen] = useState(false);


  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isPowerMenuOpen, setIsPowerMenuOpen] = useState(false);

  useEffect(() => {
    if (!isPowerMenuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsPowerMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPowerMenuOpen]);
  const [isPrincipalSession, setIsPrincipalSession] = useState(false);
  const userMenuRef = useRef<HTMLDivElement | null>(null);
  const userMenuHoverCloseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userMenuOpenedByHoverAtRef = useRef<number>(0);

  const clearUserMenuHoverTimer = useCallback(() => {
    if (userMenuHoverCloseTimerRef.current) {
      clearTimeout(userMenuHoverCloseTimerRef.current);
      userMenuHoverCloseTimerRef.current = null;
    }
  }, []);

  const openUserMenuOnHover = useCallback(() => {
    clearUserMenuHoverTimer();
    setIsUserMenuOpen((prev) => {
      if (!prev) {
        userMenuOpenedByHoverAtRef.current = Date.now();
      }
      return true;
    });
  }, [clearUserMenuHoverTimer]);

  const scheduleCloseUserMenuOnLeave = useCallback(() => {
    clearUserMenuHoverTimer();
    userMenuHoverCloseTimerRef.current = setTimeout(() => {
      setIsUserMenuOpen(false);
      userMenuHoverCloseTimerRef.current = null;
    }, 220);
  }, [clearUserMenuHoverTimer]);

  useEffect(() => {
    return () => {
      clearUserMenuHoverTimer();
    };
  }, [clearUserMenuHoverTimer]);

  useEffect(() => {
    if (!isUserMenuOpen) {
      return;
    }
    const handleOutsideClick = (e: MouseEvent | TouchEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        clearUserMenuHoverTimer();
        setIsUserMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        clearUserMenuHoverTimer();
        setIsUserMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("touchstart", handleOutsideClick);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("touchstart", handleOutsideClick);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isUserMenuOpen, clearUserMenuHoverTimer]);

  const isPrimaryDoctorProfile = useMemo(() => {
    if (currentDoctor) return Boolean(currentDoctor.isPrimary);
    if (currentUser) {
      const matched =
        registeredDoctors.find((d) => logic.matchesDoctorFilter(d.name, currentUser)) ||
        publicDoctors.find((d) => logic.matchesDoctorFilter(d.name, currentUser));
      if (matched) return Boolean(matched.isPrimary);
    }
    return false;
  }, [currentDoctor, currentUser, registeredDoctors, publicDoctors]);

  const hasExplicitDoctorIdentity = Boolean(currentDoctor || currentUser);
  const isPrincipalDoctorSession =
    view === 'doctor'
      ? (!hasExplicitDoctorIdentity || isPrincipalSession || isPrimaryDoctorProfile)
      : false;

  const restrictedDoctorName =
    view === 'doctor' && hasExplicitDoctorIdentity && !isPrincipalDoctorSession
      ? (currentDoctor?.name || currentUser || null)
      : null;

  const visibleDoctorOptionsList = useMemo(
    () => logic.getVisibleDoctorOptions(registeredDoctors, publicDoctors),
    [registeredDoctors, publicDoctors]
  );

  const hasMultipleDoctorsInClinic =
    visibleDoctorOptionsList.length > 1 || registeredDoctors.length > 1;

  const defaultPrincipalDoctorName = useMemo(() => {
    if (view !== 'doctor') return null;
    if (currentDoctor?.name) return currentDoctor.name;
    if (currentUser && (isPrincipalSession || isPrimaryDoctorProfile)) {
      const matched =
        registeredDoctors.find((d) => d.visible !== false && logic.matchesDoctorFilter(d.name, currentUser)) ||
        publicDoctors.find((d) => logic.matchesDoctorFilter(d.name, currentUser));
      return matched?.name || currentUser;
    }
    return (
      registeredDoctors.find((d) => d.visible !== false && d.isPrimary && !String(d.id).startsWith('sim-'))?.name ||
      registeredDoctors.find((d) => d.visible !== false && d.isPrimary)?.name ||
      publicDoctors.find((d) => d.isPrimary)?.name ||
      registeredDoctors.find((d) => d.visible !== false && !String(d.id).startsWith('sim-'))?.name ||
      publicDoctors[0]?.name ||
      receptionSettings?.clinicDoctorName?.trim() ||
      'admin'
    );
  }, [view, currentDoctor, currentUser, isPrincipalSession, isPrimaryDoctorProfile, registeredDoctors, publicDoctors, receptionSettings?.clinicDoctorName]);

  const hasUserChangedDoctorFilterRef = useRef(false);
  const [isAllPatientsDoctorMenuOpen, setIsAllPatientsDoctorMenuOpen] = useState(false);
  const allPatientsDoctorMenuRef = useRef<HTMLDivElement | null>(null);
  const [isAllPatientsCompactView, setIsAllPatientsCompactView] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('all_patients_table_compact');
      if (saved === 'false') return false;
      if (saved === 'true') return true;
    } catch {}
    return true;
  });
  const handleToggleAllPatientsCompactView = () => {
    setIsAllPatientsCompactView((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('all_patients_table_compact', String(next));
      } catch {}
      return next;
    });
  };

  useEffect(() => {
    if (!isAllPatientsDoctorMenuOpen) return;
    const handlePointerDown = (e: MouseEvent | TouchEvent) => {
      if (allPatientsDoctorMenuRef.current && !allPatientsDoctorMenuRef.current.contains(e.target as Node)) {
        setIsAllPatientsDoctorMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAllPatientsDoctorMenuOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('touchstart', handlePointerDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('touchstart', handlePointerDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [isAllPatientsDoctorMenuOpen]);

  const handleDoctorViewFilterChange = useCallback(
    (docName: string | null) => {
      hasUserChangedDoctorFilterRef.current = true;
      setDoctorSelectedDoctor(docName);
    },
    [setDoctorSelectedDoctor]
  );

  useEffect(() => {
    if (view !== 'doctor') {
      hasUserChangedDoctorFilterRef.current = false;
      return;
    }
    if (!isPrincipalDoctorSession) return;
    if (hasUserChangedDoctorFilterRef.current) return;
    if (hasMultipleDoctorsInClinic && defaultPrincipalDoctorName) {
      if (!logic.matchesDoctorFilter(doctorSelectedDoctor, defaultPrincipalDoctorName)) {
        setDoctorSelectedDoctor(defaultPrincipalDoctorName);
      }
    } else if (!hasMultipleDoctorsInClinic && doctorSelectedDoctor !== null) {
      setDoctorSelectedDoctor(null);
    }
  }, [
    view,
    isPrincipalDoctorSession,
    hasMultipleDoctorsInClinic,
    defaultPrincipalDoctorName,
    doctorSelectedDoctor,
    setDoctorSelectedDoctor,
  ]);

  const effectiveDoctorSelectedDoctor = restrictedDoctorName || doctorSelectedDoctor;

  useEffect(() => {
    if (!doctorSelectedDoctor) return;
    const isHidden = registeredDoctors.some(
      (d) => d?.visible === false && logic.matchesDoctorFilter(d.name, doctorSelectedDoctor)
    );
    if (isHidden) {
      hasUserChangedDoctorFilterRef.current = false;
      setDoctorSelectedDoctor(
        view === 'doctor' && isPrincipalDoctorSession && hasMultipleDoctorsInClinic
          ? defaultPrincipalDoctorName
          : null
      );
    }
  }, [
    doctorSelectedDoctor,
    registeredDoctors,
    setDoctorSelectedDoctor,
    view,
    isPrincipalDoctorSession,
    hasMultipleDoctorsInClinic,
    defaultPrincipalDoctorName,
  ]);

  const [portalPatientId, setPortalPatientId] = useState<number | null>(null);




  const [_showIPSettings, _setShowIPSettings] = useState(false);

  
  const [photos, setPhotos] = useState<PatientPhoto[]>([]);

  const fetchPhotos = useCallback(async (retries = 3) => {
    try {
      // Use a timestamp to prevent 304 caching while debugging if needed, 
      // but let's first just improve the error catching.
      const res = await fetch("/api/photos");
      if (res.ok) {
        const data = await res.json();
        const apiList = Array.isArray(data) ? data : [];
        setPhotos(prev => {
          const isSim = localStorage.getItem('clinic_simulation_active') === 'true' && localStorage.getItem('clinic_simulator_deleted') !== 'true';
          const simItems = isSim ? prev.filter(p => String(p.id).startsWith('sim-') || String(p.patientId).startsWith('sim-')) : [];
          const serverIds = new Set(apiList.map((p: any) => String(p.id)));
          return [...apiList, ...simItems.filter(p => !serverIds.has(String(p.id)))];
        });
      } else {
        const errorText = await res.text().catch(() => "N/A");
        console.error(`Failed to fetch photos. Status: ${res.status}, Body: ${errorText}`);
      }
    } catch (e: any) {
      if (retries > 0 && (e.message === 'Failed to fetch' || e.name === 'TypeError')) {
        console.warn(`Photos fetch failed, retrying (${retries} left)...`, e.message);
        await new Promise(resolve => setTimeout(resolve, 2000));
        return fetchPhotos(retries - 1);
      }
      console.error("Failed to fetch photos after retries", e);
    }
  }, []);

  useEffect(() => {
    fetchPhotos();
  }, [fetchPhotos]);



  // Removed localStorage for photos

  const storage = useMemo(() => ({
    getPatientTreatments: (patientId: string) => getPatientTreatments(patientId),
    updateTreatment: async (updated: Treatment, retryCount = 1) => updateTreatment(updated, retryCount),
    saveTreatment: async (treatment: Treatment, retryCount = 1) => saveTreatment(treatment, view, retryCount),
    deleteTreatment: async (treatmentId: string) => deleteTreatment(treatmentId),
    deleteTreatmentBulk: async (treatmentIds: string[]) => deleteTreatmentBulk(treatmentIds),
    getPatientPhotos: (patientId: string) => photos.filter(p => String(p.patientId) === String(patientId)),
    savePhoto: async (photo: PatientPhoto) => {
      try {
        let finalUrl = photo.url;
        let originalSize = 0;
        let finalSize = 0;

        if (photo.url && photo.url.startsWith("data:image")) {
          originalSize = Math.round(photo.url.length * 0.75);
          try {
            finalUrl = await compressImage(photo.url);
            finalSize = Math.round(finalUrl.length * 0.75);
          } catch (err) {
            console.error("Compression failed, saving original", err);
            finalSize = originalSize;
          }
        }

        const photoToSave = { ...photo, url: finalUrl };

        // Optimistically update local photos state for immediate visual response
        setPhotos(prev => {
          const filtered = prev.filter(p => p.id !== photo.id);
          return [photoToSave, ...filtered];
        });

        // Instant toast notification for true Zero Freeze response
        setSuccessToast({
          show: true,
          message: "Enregistré localement avec succès ! (تم الحفظ محلياً بنجاح)",
          type: "success"
        });
        setTimeout(() => setSuccessToast(prev => prev.message.includes("الحفظ") ? { show: false, message: "" } : prev), 4000);

        if (String(photoToSave.patientId).startsWith("sim-") || String(photoToSave.id).startsWith("sim-")) {
          return;
        }

        await fetch("/api/photos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(photoToSave)
        });
      } catch (e) {
        console.error("Failed to save photo", e);
      }
    },
    deletePhoto: async (photoId: string) => {
      setPhotos(prev => prev.filter(p => p.id !== photoId));
      if (String(photoId).startsWith("sim-")) return;
      try {
        await fetch(`/api/photos/${photoId}`, { method: "DELETE" });
      } catch (e) {
        console.error("Failed to delete photo", e);
      }
    },
    searchPatients: async (query: string, retryCount = 1) => {
      try {
        const url = `/api/patients/search?q=${encodeURIComponent(query.trim())}`;
        const res = await fetch(url);
        if (!res.ok) {
          let details = "";
          try {
            const errData = await res.json();
            details = errData.details || errData.error || "";
          } catch (e) {
            details = await res.text().catch(() => "Unknown error");
          }
          throw new Error(`Search failed (${res.status}): ${details}`);
        }
        const data = await res.json();
        return data;
      } catch (e: any) {
        if (retryCount > 0 && (e.message === 'Failed to fetch' || e.name === 'TypeError')) {
          console.warn(`[Storage] Search patients network error, retrying (${retryCount} left)...`, e.message);
          await new Promise(r => setTimeout(r, 1000));
          return storage.searchPatients(query, retryCount - 1);
        }
        console.error("Storage searchPatients error details:", {
          message: e.message,
          stack: e.stack,
          query: query,
          timestamp: new Date().toISOString()
        });
        throw e;
      }
    },
    logActivity: async (activity: { patient_id?: string | number, patient_name?: string, action: string, details: string }) => {
      try {
        await fetch('/api/daily-log', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(activity)
        });
      } catch (e) {
        console.error("Failed to log activity:", e);
      }
    },
    getPatient: async (patientId: string): Promise<Patient | null> => {
      try {
        const res = await fetch(`/api/patients/${patientId}`);
        if (!res.ok) return null;
        return (await res.json()) as Patient;
      } catch (err) {
        console.error("Storage getPatient error:", err);
        return null;
      }
    },
    updatePatient: async (updated: Patient, retryCount = 2): Promise<Patient> => {
      try {
        const res = await fetch(`/api/patients/${updated.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(updated)
        });
        
        if (!res.ok) {
          let details = "";
          try {
            const errData = await res.json();
            details = errData.details || errData.error || "";
          } catch (e) {
            details = await res.text().catch(() => "Unknown error");
          }
          throw new Error(`Failed to update patient (${res.status}): ${details}`);
        }
        
        const data = await res.json();

        // Log activity
        storage.logActivity({
          patient_id: data.id,
          patient_name: data.full_name,
          action: 'UPDATE_PATIENT',
          details: `Informations du patient mises à jour`
        });

        setPatients(prev => prev.map(p => p.id === data.id ? data : p));
        return data;
      } catch (err: any) {
        if (retryCount > 0 && (err.message === 'Failed to fetch' || err.name === 'TypeError')) {
          console.warn(`[Storage] Network error in updatePatient for ${updated.id}, retrying (${retryCount} left)...`, err);
          await new Promise(resolve => setTimeout(resolve, 1000));
          return storage.updatePatient(updated, retryCount - 1);
        }
        console.error(`[Storage] updatePatient failed for ${updated.id}:`, err);
        throw err;
      }
    }
  }), [treatments, photos, patients]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [_isOnline, setIsOnline] = useState<boolean>(false);
  const [loading, setLoading] = useState(false);
  const [_isDailyRegisterOpen, _setIsDailyRegisterOpen] = useState(false);
  const [_isMessageDoctorOpen, _setIsMessageDoctorOpen] = useState(false);
  const [isAccountSettingsOpen, setIsAccountSettingsOpen] = useState(false);
  const [isMedicineSettingsOpen, setIsMedicineSettingsOpen] = useState(false);
  const [_isMessageSettingsOpen, _setIsMessageSettingsOpen] = useState(false);
  const [isDisplaySettingsOpen, setIsDisplaySettingsOpen] = useState(false);
  const [isClinicSettingsOpen, setIsClinicSettingsOpen] = useState(false);
  const [isUnifiedSettingsOpen, setIsUnifiedSettingsOpen] = useState(false);
  const [isChargesModalOpen, setIsChargesModalOpen] = useState(false);
  const handleCloseChargesModal = useCallback(() => {
    setIsChargesModalOpen(false);
  }, []);
  const [isConsommablesModalOpen, setIsConsommablesModalOpen] = useState(false);
  const [isRemindersModalOpen, setIsRemindersModalOpen] = useState(false);
  const [clinicReminders, setClinicReminders] = useState<ClinicReminder[]>(() => {
    try {
      const saved = localStorage.getItem('clinic_reminders_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {}
    return [];
  });
  const [activeRingingReminder, setActiveRingingReminder] = useState<ClinicReminder | null>(null);
  const [ringingQueue, setRingingQueue] = useState<ClinicReminder[]>([]);
  const [isReminderMuted, setIsReminderMuted] = useState(false);

  const saveClinicReminders = useCallback((nextReminders: ClinicReminder[]) => {
    setClinicReminders(nextReminders);
    try {
      localStorage.setItem('clinic_reminders_v1', JSON.stringify(nextReminders));
    } catch {}
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ clinicReminders: nextReminders })
    }).catch(e => console.error("Failed to persist clinicReminders", e));
  }, []);

  // Vérification périodique des rappels programmés
  useEffect(() => {
    if (!isLoggedIn) return;
    const checkDueReminders = () => {
      const now = Date.now();
      const activeIds = new Set<string>();
      if (activeRingingReminder) activeIds.add(activeRingingReminder.id);
      ringingQueue.forEach(q => activeIds.add(q.id));

      const due = clinicReminders.filter(r => {
        if (r.status !== 'pending' || activeIds.has(r.id)) return false;
        return getReminderTimestamp(r) <= now;
      });

      if (due.length > 0) {
        setIsReminderMuted(false);
        if (!activeRingingReminder) {
          setActiveRingingReminder(due[0]);
          if (due.length > 1) {
            setRingingQueue(prev => [...prev, ...due.slice(1)]);
          }
        } else {
          setRingingQueue(prev => [...prev, ...due]);
        }
      }
    };

    checkDueReminders();
    const timer = setInterval(checkDueReminders, 1000);
    return () => clearInterval(timer);
  }, [isLoggedIn, clinicReminders, activeRingingReminder, ringingQueue]);

  // Sonnerie continue tant que la fenêtre de rappel est ouverte
  useEffect(() => {
    if (!activeRingingReminder || isReminderMuted) return;
    playReminderAlarmSound();
    const ringTimer = setInterval(() => {
      playReminderAlarmSound();
    }, 2000);
    return () => clearInterval(ringTimer);
  }, [activeRingingReminder, isReminderMuted]);

  const handleDismissRingingReminder = useCallback(() => {
    if (!activeRingingReminder) return;
    const dismissedId = activeRingingReminder.id;
    const existsInList = clinicReminders.some(r => r.id === dismissedId);
    if (existsInList) {
      saveClinicReminders(
        clinicReminders.map(r =>
          r.id === dismissedId
            ? { ...r, status: 'done' as const, snoozedUntil: undefined }
            : r
        )
      );
    }
    if (ringingQueue.length > 0) {
      const [nextItem, ...rest] = ringingQueue;
      setActiveRingingReminder(nextItem);
      setRingingQueue(rest);
      setIsReminderMuted(false);
    } else {
      setActiveRingingReminder(null);
      setIsReminderMuted(false);
    }
  }, [activeRingingReminder, clinicReminders, ringingQueue, saveClinicReminders]);

  const handleSnoozeRingingReminder = useCallback((minutes: number) => {
    if (!activeRingingReminder) return;
    const snoozedId = activeRingingReminder.id;
    const nextTrigger = Date.now() + minutes * 60 * 1000;
    const existsInList = clinicReminders.some(r => r.id === snoozedId);
    if (existsInList) {
      saveClinicReminders(
        clinicReminders.map(r =>
          r.id === snoozedId
            ? { ...r, status: 'pending' as const, snoozedUntil: nextTrigger }
            : r
        )
      );
    }
    if (ringingQueue.length > 0) {
      const [nextItem, ...rest] = ringingQueue;
      setActiveRingingReminder(nextItem);
      setRingingQueue(rest);
      setIsReminderMuted(false);
    } else {
      setActiveRingingReminder(null);
      setIsReminderMuted(false);
    }
  }, [activeRingingReminder, clinicReminders, ringingQueue, saveClinicReminders]);

  const [isExpensesHubOpen, setIsExpensesHubOpen] = useState(false);
  const [expensesModalInitialTab, setExpensesModalInitialTab] = useState<'charges' | 'consommables'>('consommables');
  
  // États du menu d'impression situé dans la barre supérieure à gauche d'Agenda
  const [isPrintMenuOpen, setIsPrintMenuOpen] = useState(false);
  const [hoveredPrintSubmenu, setHoveredPrintSubmenu] = useState<"orientation" | "certificat" | null>(null);
  const [showDocumentSettingsModal, setShowDocumentSettingsModal] = useState(false);
  const [blankDocModal, setBlankDocModal] = useState<{
    isOpen: boolean;
    type: 'prescription' | 'orientation' | 'certificat' | 'absence' | 'radio' | null;
    preset?: any;
    absenceType?: 'arret' | 'justification';
    absenceTitle?: string;
  }>({ isOpen: false, type: null });

  const getStoredReferralPresets = useCallback(() => {
    try {
      const saved = localStorage.getItem("referralPresets");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "ref3", title: "Avis Cardiologique", content: "Cher confrère, je sollicite votre avis spécialisé pour la prise en charge bucco-dentaire de ce patient..." },
      { id: "ref4", title: "Avis Gynécologue", content: "Cher confrère, je sollicite votre avis spécialisé concernant la prise en charge bucco-dentaire de cette patiente enceinte..." },
      { id: "ref5", title: "Avis Endocrinologue", content: "Cher Confrère,\n\nJe reçois ce jour M./Mme [Nom du Patient] présentant un diabète..." },
      { id: "ref1", title: "Extraction Chirurgicale", content: "Je vous adresse ce patient pour une prise en charge chirurgicale..." },
      { id: "ref2", title: "Orientation Orthodontique", content: "Je vous adresse ce patient pour un bilan orthodontique approfondi..." },
      { id: "ref6", title: "Traitement Endodontique", content: "Je vous adresse ce patient pour une prise en charge endodontique spécialisée..." }
    ];
  }, []);

  const getStoredReportPresets = useCallback(() => {
    try {
      const saved = localStorage.getItem("reportPresets");
      if (saved) return JSON.parse(saved);
    } catch {}
    return [
      { id: "report-1", title: "Rapport Médical", content: "RAPPORT MÉDICAL\n\nJe soussigné, Docteur [docteur]..." },
      { id: "cert-1", title: "Certificat Médical", content: "CERTIFICAT MÉDICAL\n\nJe soussigné, Docteur [docteur]..." },
      { id: "cr-1", title: "Compte Rendu", content: "COMPTE RENDU CLINIQUE\n\nPatient : [Nom du Patient]..." }
    ];
  }, []);

  const handleTopBarPrintAction = (action: string, preset?: any, absenceType?: string, absenceTitle?: string) => {
    setIsPrintMenuOpen(false);
    setHoveredPrintSubmenu(null);
    if (action === "settings") {
      setShowDocumentSettingsModal(true);
      return;
    }
    if (selectedPatient) {
      window.dispatchEvent(new CustomEvent("dossier-trigger-print", {
        detail: { action, preset, absenceType, absenceTitle }
      }));
    } else {
      setShowNoPatientAlert(true);
    }
  };

  // Met à jour la hauteur du bandeau bleu lorsque les charges, consommables, statistiques, paramètres, patients ou agenda s'ouvrent ou se redimensionnent
  useEffect(() => {
    const updateHeaderHeight = () => {
      if (mainHeaderRef.current) {
        const h = mainHeaderRef.current.offsetHeight;
        if (h > 0) {
          document.documentElement.style.setProperty('--app-header-height', `${h}px`);
        }
      }
    };
    updateHeaderHeight();
    const el = mainHeaderRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(updateHeaderHeight);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isChargesModalOpen, isConsommablesModalOpen, isRemindersModalOpen, isAccueilActive, isCalendarOpen, isUnifiedSettingsOpen, isAllPatientsView]);
  const [isSimulatorDeleted, setIsSimulatorDeleted] = useState<boolean>(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("resetSimulator") === "1") {
        localStorage.removeItem("clinic_simulator_deleted");
        params.delete("resetSimulator");
        const nextSearch = params.toString();
        const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
        return false;
      }
    } catch (e) {}
    return localStorage.getItem("clinic_simulator_deleted") === "true";
  });
  const [isSimulationActive, setIsSimulationActive] = useState<boolean>(() => {
    if (localStorage.getItem("clinic_simulator_deleted") === "true") return false;
    const stored = localStorage.getItem("clinic_simulation_active");
    if (stored === null) {
      localStorage.setItem("clinic_simulation_active", "true");
      return true;
    }
    return stored === "true";
  });
  const [unifiedSettingsInitialTab, setUnifiedSettingsInitialTab] = useState<'clinic' | 'simulation' | 'display' | 'pathologies' | 'google' | 'firebase' | 'lansync' | 'lansync_pc' | 'lansync_mobile' | 'storage' | 'logs'>('clinic');

  const [usageCounts, setUsageCounts] = useState<Record<string, number>>(() => {
    try {
      const saved = localStorage.getItem("usageCounts");
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      console.error("Failed to parse usageCounts from localStorage", e);
      return {};
    }
  });

  useEffect(() => {
    localStorage.setItem("usageCounts", JSON.stringify(usageCounts));
  }, [usageCounts]);

  const incrementUsage = (item: string) => {
    setUsageCounts(prev => ({
      ...prev,
      [item]: (prev[item] || 0) + 1
    }));
  };

  const treatmentUsage = useMemo(() => {
    const counts: Record<string, number> = {};
    if (treatments) {
      treatments.forEach(t => {
        if (t.type) counts[t.type] = (counts[t.type] || 0) + 1;
        if (t.acte_realise) {
          t.acte_realise.split(',').forEach(s => {
            const trimmed = s.trim();
            if (trimmed) counts[trimmed] = (counts[trimmed] || 0) + 1;
          });
        }
      });
    }
    return counts;
  }, [treatments]);

  const allUsageCounts = useMemo(() => {
    const combined = { ...usageCounts };
    Object.entries(treatmentUsage).forEach(([k, v]) => {
      combined[k] = (combined[k] || 0) + v;
    });
    return combined;
  }, [treatmentUsage, usageCounts]);


  // isPrescriptionSettingsOpen handled by usePrescriptions
  // isReceptionSettingsOpen, isDataSettingsOpen, isPatientFileSettingsOpen, and receptionSettings handled by useSettings

  const [_isCleaning, _setIsCleaning] = useState(false);


  const [_isPreviewMenuOpen, _setIsPreviewMenuOpen] = useState(false);
  const [previewMode, _setPreviewMode] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');
  const [selectedCategory, setSelectedCategory] = useState('painkiller');
  const [activePrintDoc, setActivePrintDoc] = useState<{ type: string, patient: Patient | null, initialData?: any } | null>(null);
  const [showNoPatientAlert, setShowNoPatientAlert] = useState(false);


  const [suggestions, setSuggestions] = useState<Partial<Patient>[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [isDoctorExpanderOpen, setIsDoctorExpanderOpen] = useState(false);
  const [isQuranViewOpen, setIsQuranViewOpen] = useState(false);
  const [waitingRoomGlowPatientId, setWaitingRoomGlowPatientId] = useState<string | null>(null);
  const waitingRoomGlowTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (waitingRoomGlowTimerRef.current) {
        clearTimeout(waitingRoomGlowTimerRef.current);
      }
    };
  }, []);

  const prevQuranNavRef = useRef({
    selectedPatientId: null as string | null,
    isCalendarOpen: false,
    isAccueilActive: false,
    isChargesModalOpen: false,
    isConsommablesModalOpen: false,
    isAllPatientsView: false,
    activeCategoryView: null as string | null,
  });

  useEffect(() => {
    const handleOpenQuran = () => {
      setIsQuranViewOpen(true);
      setIsConsommablesModalOpen(false);
      setIsRemindersModalOpen(false);
      setIsChargesModalOpen(false);
      setIsAccueilActive(false);
      setIsHomeDashboardOpen(false);
      setIsCalendarOpen(false);
      setIsPrintMenuOpen(false);
      setIsAllPatientsView(false);
      setActiveCategoryView(null);
      setIsQuranMenuOpen(false);
      setActiveNurseExpander(null);
      setIsDoctorExpanderOpen(false);
    };
    const handleCloseQuran = () => {
      setIsQuranViewOpen(false);
    };
    const handleToggleQuran = () => {
      setIsQuranViewOpen((prev) => !prev);
    };
    window.addEventListener("open-quran-modal", handleOpenQuran);
    window.addEventListener("close-quran-modal", handleCloseQuran);
    window.addEventListener("toggle-quran-modal", handleToggleQuran);
    return () => {
      window.removeEventListener("open-quran-modal", handleOpenQuran);
      window.removeEventListener("close-quran-modal", handleCloseQuran);
      window.removeEventListener("toggle-quran-modal", handleToggleQuran);
    };
  }, []);

  const isPatientDossierVisible =
    Boolean(selectedPatient) &&
    !isQuranViewOpen &&
    !isChargesModalOpen &&
    !isConsommablesModalOpen &&
    !isRemindersModalOpen &&
    !isAccueilActive &&
    !isUnifiedSettingsOpen &&
    !isCalendarOpen &&
    !isAllPatientsView;

  useEffect(() => {
    if (!isPatientDossierVisible) {
      setIsPrintMenuOpen(false);
      setHoveredPrintSubmenu(null);
    }
  }, [isPatientDossierVisible]);

  // Close full Quran/Radio panel only when actively navigating to another patient or view (without closing an already-open dossier)
  useEffect(() => {
    const curr = {
      selectedPatientId: selectedPatient?.id ? String(selectedPatient.id) : null,
      isCalendarOpen,
      isAccueilActive,
      isChargesModalOpen,
      isConsommablesModalOpen,
      isAllPatientsView,
      activeCategoryView,
    };
    const prev = prevQuranNavRef.current;
    prevQuranNavRef.current = curr;

    const navigatedToNewPatient =
      curr.selectedPatientId !== null && curr.selectedPatientId !== prev.selectedPatientId;
    const openedCalendar = curr.isCalendarOpen && !prev.isCalendarOpen;
    const openedAccueil = curr.isAccueilActive && !prev.isAccueilActive;
    const openedCharges = curr.isChargesModalOpen && !prev.isChargesModalOpen;
    const openedConsommables = curr.isConsommablesModalOpen && !prev.isConsommablesModalOpen;
    const openedAllPatients = curr.isAllPatientsView && !prev.isAllPatientsView;
    const openedCategory =
      curr.activeCategoryView !== null && curr.activeCategoryView !== prev.activeCategoryView;

    if (
      navigatedToNewPatient ||
      openedCalendar ||
      openedAccueil ||
      openedCharges ||
      openedConsommables ||
      openedAllPatients ||
      openedCategory
    ) {
      setIsQuranViewOpen(false);
    }
  }, [
    selectedPatient,
    isCalendarOpen,
    isAccueilActive,
    isChargesModalOpen,
    isConsommablesModalOpen,
    isAllPatientsView,
    activeCategoryView
  ]);

  // Disable page scrolling while new patient registration card is open
  useEffect(() => {
    if (isDoctorExpanderOpen || activeNurseExpander === 'registration') {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [isDoctorExpanderOpen, activeNurseExpander]);

  const pendingTasksCount = nurseTasks.filter(t => t.status !== 'completed').length;

  // Form State
  const getInitialFormData = (name = "") => {
    const trimmed = (name || "").trim();
    const parts = trimmed ? trimmed.split(/\s+/) : [];
    const lastName = parts[0] || "";
    const firstName = parts.slice(1).join(" ") || "";
    return {
      id: null as string | null,
      status: null as string | null,
      full_name: trimmed,
      firstName: firstName,
      lastName: lastName,
      full_birth_date: "" as string | undefined,
      age_input: "", // Can be year or age
      gender: "", // Must be chosen by doctor or nurse
      reason: "",
      phone: "",
      address: "",
      medical_alerts: "",
      current_medication: "",
      general_info: "",
      registration_date: getLocalDateString(),
      orientation: null as 'waiting' | 'dossier' | 'appointment' | null,
      appointment_date: getLocalDateString(),
      appointment_time: ""
    };
  };

  const [formData, setFormData] = useState(getInitialFormData());

  const [lastSavedPatient, setLastSavedPatient] = useState<Patient | null>(null);

  const fetchPatientData = useCallback(async (patientId: string | number, isFromCategory = false, isPreview = false) => {
    if (!patientId || patientId === 'temp') return;
    
    if (!isFromCategory) {
      setLastCategoryView(null);
      setReturnToAllPatients(false);
    }

    let p = patients.find(p => String(p.id) === String(patientId));
    if (!p) {
      try {
        const fetched = await storage.getPatient(String(patientId));
        if (fetched) p = fetched as Patient;
      } catch (e) {
        console.error("Error fetching patient:", e);
      }
    }

    if (p) {
      setSelectedPatient(p as DossierPatient);
      if (!isPreview) {
        setIsDossierPinned(true);
      } else {
        setIsDossierPinned(false);
      }
    } else {
      console.error("Patient not found with ID:", patientId);
    }
  }, [patients, storage, setSelectedPatient, setLastCategoryView]);

  const doesPatientBelongToDoctor = useCallback(
    (p: Patient, doctorName: string) => {
      if (logic.matchesDoctorFilter(p.doctor, doctorName)) return true;
      const realId = String((p as any).patient_id || p.id);
      if (
        treatments.some(
          (t) =>
            String(t.patientId || (t as any).patient_id) === realId &&
            logic.matchesDoctorFilter(t.doctor, doctorName)
        )
      ) {
        return true;
      }
      if (
        appointments.some(
          (a) =>
            String(a.patientId) === realId &&
            logic.matchesDoctorFilter(a.doctor, doctorName)
        )
      ) {
        return true;
      }
      return false;
    },
    [treatments, appointments]
  );

  const doctorScopedPatients = useMemo(() => {
    if (!restrictedDoctorName) return patients;
    return patients.filter((p) => doesPatientBelongToDoctor(p, restrictedDoctorName));
  }, [patients, restrictedDoctorName, doesPatientBelongToDoctor]);

  const doctorScopedPatientIds = useMemo(() => {
    const set = new Set<string>();
    doctorScopedPatients.forEach((p) => {
      set.add(String((p as any).patient_id || p.id));
      set.add(String(p.id));
    });
    return set;
  }, [doctorScopedPatients]);

  const doctorScopedAppointments = useMemo(() => {
    if (!restrictedDoctorName) return appointments;
    const patientDoctorById = new Map<string, string>();
    patients.forEach((p) => {
      if (p?.id && p?.doctor) {
        patientDoctorById.set(String(p.id), p.doctor);
      }
    });
    return appointments.filter((a) => {
      const fallbackPatientDoc = a.patientId ? patientDoctorById.get(String(a.patientId)) : undefined;
      return logic.matchesDoctorFilter(a.doctor, restrictedDoctorName, fallbackPatientDoc);
    });
  }, [appointments, patients, restrictedDoctorName]);

  const doctorScopedTreatments = useMemo(() => {
    if (!restrictedDoctorName) return treatments;
    return treatments.filter((t) => {
      if (t.doctor) {
        return logic.matchesDoctorFilter(t.doctor, restrictedDoctorName);
      }
      const pid = String(t.patientId || (t as any).patient_id || '');
      return Boolean(pid && doctorScopedPatientIds.has(pid));
    });
  }, [treatments, restrictedDoctorName, doctorScopedPatientIds]);

  const activeDoctorDirectoryFilterName = useMemo(() => {
    if (view !== 'doctor') return null;
    if (restrictedDoctorName) return restrictedDoctorName;
    if (hasMultipleDoctorsInClinic) return effectiveDoctorSelectedDoctor;
    return null;
  }, [view, restrictedDoctorName, hasMultipleDoctorsInClinic, effectiveDoctorSelectedDoctor]);

  const activeDoctorFilteredPatients = useMemo(() => {
    if (!activeDoctorDirectoryFilterName) return patients;
    if (restrictedDoctorName && activeDoctorDirectoryFilterName === restrictedDoctorName) {
      return doctorScopedPatients;
    }
    return patients.filter((p) => doesPatientBelongToDoctor(p, activeDoctorDirectoryFilterName));
  }, [patients, doctorScopedPatients, restrictedDoctorName, activeDoctorDirectoryFilterName, doesPatientBelongToDoctor]);

  const activeDoctorFilteredPatientIds = useMemo(() => {
    const set = new Set<string>();
    activeDoctorFilteredPatients.forEach((p) => {
      set.add(String((p as any).patient_id || p.id));
      set.add(String(p.id));
    });
    return set;
  }, [activeDoctorFilteredPatients]);

  const activeDoctorFilteredAppointments = useMemo(() => {
    if (!activeDoctorDirectoryFilterName) return appointments;
    if (restrictedDoctorName && activeDoctorDirectoryFilterName === restrictedDoctorName) {
      return doctorScopedAppointments;
    }
    const patientDoctorById = new Map<string, string>();
    patients.forEach((p) => {
      if (p?.id && p?.doctor) {
        patientDoctorById.set(String(p.id), p.doctor);
      }
    });
    return appointments.filter((a) => {
      const fallbackPatientDoc = a.patientId ? patientDoctorById.get(String(a.patientId)) : undefined;
      return logic.matchesDoctorFilter(a.doctor, activeDoctorDirectoryFilterName, fallbackPatientDoc);
    });
  }, [appointments, doctorScopedAppointments, patients, restrictedDoctorName, activeDoctorDirectoryFilterName]);

  const activeDoctorFilteredTreatments = useMemo(() => {
    if (!activeDoctorDirectoryFilterName) return treatments;
    if (restrictedDoctorName && activeDoctorDirectoryFilterName === restrictedDoctorName) {
      return doctorScopedTreatments;
    }
    return treatments.filter((t) => {
      if (t.doctor) {
        return logic.matchesDoctorFilter(t.doctor, activeDoctorDirectoryFilterName);
      }
      const pid = String(t.patientId || (t as any).patient_id || '');
      return Boolean(pid && activeDoctorFilteredPatientIds.has(pid));
    });
  }, [treatments, doctorScopedTreatments, restrictedDoctorName, activeDoctorDirectoryFilterName, activeDoctorFilteredPatientIds]);

  const aiMatchedPatients = useMemo(() => {
    if (!aiSearchResults.length) return [];
    const pool = view === 'doctor' && activeDoctorDirectoryFilterName ? activeDoctorFilteredPatients : patients;
    return aiSearchResults.map(id => pool.find(p => String(p.id) === String(id))).filter(Boolean);
  }, [patients, activeDoctorFilteredPatients, view, activeDoctorDirectoryFilterName, aiSearchResults]);
  const [appointmentPeriod, setAppointmentPeriod] = useState<'today' | 'tomorrow' | 'week' | 'month' | 'year' | 'custom_month'>('today');
  const [customMonth, setCustomMonth] = useState(new Date().toISOString().substring(0, 7)); // YYYY-MM
  const [odfPeriod, setOdfPeriod] = useState<'all' | 'today' | 'tomorrow' | 'week' | 'month' | 'year' | 'custom_month' | 'retard'>('all');
  const [odfCustomMonth, setOdfCustomMonth] = useState(new Date().toISOString().substring(0, 7)); // YYYY-MM
  const [protheseSubFilter, setProtheseSubFilter] = useState<ProtheseSubFilter>('all');
  const [returnToAllPatients, setReturnToAllPatients] = useState(false);
  
  useEffect(() => {
    const handleGlobalEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const target = e.target as HTMLElement;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
          return;
        }
        
        if (selectedPatient) {
          setSelectedPatient(null);
          setFormData(getInitialFormData());
          setShouldOpenAppointments(false);
          if (returnToAllPatients) {
            setIsAllPatientsView(true);
            setReturnToAllPatients(false);
          } else if (lastCategoryView) {
            setActiveCategoryView(lastCategoryView);
            setLastCategoryView(null);
          }
        } else if (isAllPatientsView) {
          setIsAllPatientsView(false);
          setCategorySearchQuery("");
          setAllPatientsFilter('all');
        }
      }
    };
    window.addEventListener("keydown", handleGlobalEsc);
    return () => window.removeEventListener("keydown", handleGlobalEsc);
  }, [selectedPatient, returnToAllPatients, lastCategoryView, isAllPatientsView, setSelectedPatient, setShouldOpenAppointments, setReturnToAllPatients, setActiveCategoryView, setLastCategoryView, setIsAllPatientsView, setCategorySearchQuery, setAllPatientsFilter]);
  const [_isCategoryMenuOpen, _setIsCategoryMenuOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [_tempActiveFilters, _setTempActiveFilters] = useState<string[]>([]);
  const [_isFilterAdvanced, _setIsFilterAdvanced] = useState(false);
  const [showNurseHeaderSuggestions, setShowNurseHeaderSuggestions] = useState(false);
  const [showDoctorHeaderSuggestions, setShowDoctorHeaderSuggestions] = useState(false);

  const handleAiSearch = async () => {
    const query = view === 'doctor' ? searchQuery : nurseSearchQuery;
    if (!query.trim()) return;
    
    setIsAiSearching(true);
    try {
      const res = await fetch('/api/ai/patient-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, lang })
      });
      
      if (!res.ok) {
        // If server returns an error, try to parse it
        const errorText = await res.text();
        try {
          const errorData = JSON.parse(errorText);
          throw new Error(errorData.details || errorData.error || 'Server error');
        } catch (e) {
          throw new Error(`Server returned ${res.status}: ${errorText.substring(0, 100)}`);
        }
      }
      
      const data = await res.json();
      if (data.matches) {
        setAiSearchResults(data.matches);
        if (data.matches.length === 0) {
          setSuccessToast({ show: true, message: lang === 'en' ? 'No matches found' : 'Aucun résultat trouvé' });
        }
      }
    } catch (e: any) {
      console.error("AI Search detailed error:", e);
      // More descriptive message for timeout/network failure
      const isNetworkError = e.message === 'Failed to fetch' || e.name === 'TypeError';
      setSuccessToast({ 
        show: true, 
        message: isNetworkError
          ? (lang === 'en' ? 'Network error or server timeout. Please try a simpler search.' : 'Erreur réseau ou délai d\'attente dépassé. Veuillez essayer une recherche plus simple.')
          : e.message || (lang === 'en' ? 'AI is busy. Please try again soon.' : 'L\'IA est occupée. Veuillez réessayer bientôt.')
      });
    } finally {
      setIsAiSearching(false);
    }
  };

  const filteredDoctorHeaderPatients = useMemo(() => {
    const sourcePatients = activeDoctorDirectoryFilterName ? activeDoctorFilteredPatients : patients;
    const sourceTreatments = activeDoctorDirectoryFilterName ? activeDoctorFilteredTreatments : treatments;
    const sourceAppointments = activeDoctorDirectoryFilterName ? activeDoctorFilteredAppointments : appointments;

    if (isAiSearchMode && aiSearchResults.length > 0) {
      return sourcePatients.filter(p => aiSearchResults.map(String).includes(String(p.id)));
    }

    const q = searchQuery.trim();
    if (!q) {
      return [];
    }

    return sourcePatients.filter(p => matchPatientWithQuery(p, q, sourceTreatments, sourceAppointments)).slice(0, 15);
  }, [patients, activeDoctorFilteredPatients, activeDoctorDirectoryFilterName, searchQuery, isAiSearchMode, aiSearchResults, treatments, activeDoctorFilteredTreatments, appointments, activeDoctorFilteredAppointments]);

  const filteredNurseHeaderPatients = useMemo(() => {
    if (isAiSearchMode && aiSearchResults.length > 0) {
      return patients.filter(p => aiSearchResults.map(String).includes(String(p.id)));
    }

    const q = nurseSearchQuery.trim();
    if (!q) {
      return [];
    }

    return patients.filter(p => matchPatientWithQuery(p, q, treatments, appointments)).slice(0, 15);
  }, [patients, nurseSearchQuery, isAiSearchMode, aiSearchResults, treatments, appointments]);
  const [showModal, setShowModal] = useState(false);
  const [modalStep, setModalStep] = useState<'options' | 'today_time' | 'future_calendar' | 'appointment_status_alert'>('options');
  const [tempAppointmentData, setTempAppointmentData] = useState<{status?: string, time?: string, date?: string}>({});
  const [currentCalendarDate, setCurrentCalendarDate] = useState(new Date());
  const [calendarView, setCalendarView] = useState<'week' | 'month'>('week');
  const [_error, setError] = useState<string | null>(null);

  // Real-time Alert State
  const [tickerAlerts, setTickerAlerts] = useState<Patient[]>([]);
  const [_successToast, setSuccessToast] = useState<{show: boolean, message: string, type?: string}>({show: false, message: ""});
  const [nurseWelcomeNotice, setNurseWelcomeNotice] = useState<{
    nurseName: string;
    key: number;
  } | null>(null);

  const dismissNurseWelcomeNotice = useCallback(() => {
    setNurseWelcomeNotice(null);
  }, []);

  const triggerNurseWelcomeNotice = useCallback((nurseName: string) => {
    const cleanName = (nurseName || "").trim() || "Infirmière";
    setNurseWelcomeNotice({
      nurseName: cleanName,
      key: Date.now(),
    });
  }, []);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [_showPatientSendSuccess, setShowPatientSendSuccess] = useState(false);
  const [_waitingFilter, _setWaitingFilter] = useState<'all' | 'appointments'>('all');
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isSearchInputFocused, setIsSearchInputFocused] = useState(false);
  const [searchInputLang, setSearchInputLang] = useState<'ar' | 'fr'>(() => {
    try {
      const saved = localStorage.getItem('saned_search_input_lang');
      return saved === 'ar' ? 'ar' : 'fr';
    } catch {
      return 'fr';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('saned_search_input_lang', searchInputLang);
    } catch {}
  }, [searchInputLang]);

  const lastKnownSearchValRef = useRef<string>("");
  const isPastingSearchRef = useRef<boolean>(false);
  const lastBracketLeftHandledAtRef = useRef<number>(0);

  const [appointmentAlert, setAppointmentAlert] = useState<{
    time: string;
    diff: number;
    isLate: boolean;
  } | null>(null);

  const [currentDateState, setCurrentDateState] = useState(() => ({
    todayStr: getLocalDateString(),
    tomorrowStr: getLocalDateString(new Date(Date.now() + 86400000))
  }));
  const { todayStr, tomorrowStr } = currentDateState;

  const topbarWaitingPatientsList = useMemo(() => {
    return patients.filter(
      (p) =>
        (p.status === 'waiting' || p.status === 'called') &&
        logic.isPatientWaitingToday(p, todayStr) &&
        (view !== 'doctor' || !effectiveDoctorSelectedDoctor || logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor))
    );
  }, [patients, todayStr, view, effectiveDoctorSelectedDoctor]);
  const topbarWaitingPatientsCount = topbarWaitingPatientsList.length;

  const todayAppointmentsCount = useMemo(() => {
    const seenPatientIds = new Set<string>();
    patients.forEach(p => {
      if (p.appointment_date === todayStr &&
          logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)) {
        seenPatientIds.add(String(p.id));
      }
    });
    appointments.forEach(a => {
      if (a.date === todayStr) {
        const linked = patients.find(pat => String(pat.id) === String(a.patientId));
        if (logic.matchesDoctorFilter(a.doctor, effectiveDoctorSelectedDoctor, linked?.doctor)) {
          seenPatientIds.add(String(a.patientId || a.id));
        }
      }
    });
    return seenPatientIds.size;
  }, [patients, appointments, todayStr, effectiveDoctorSelectedDoctor]);

  const tomorrowAppointmentsCount = useMemo(() => {
    const seenPatientIds = new Set<string>();
    patients.forEach(p => {
      if (p.status === 'appointment_future' && p.appointment_date === tomorrowStr &&
          logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)) {
        seenPatientIds.add(String(p.id));
      }
    });
    appointments.forEach(a => {
      if (a.date === tomorrowStr) {
        const linked = patients.find(pat => String(pat.id) === String(a.patientId));
        if (logic.matchesDoctorFilter(a.doctor, effectiveDoctorSelectedDoctor, linked?.doctor)) {
          seenPatientIds.add(String(a.patientId || a.id));
        }
      }
    });
    return seenPatientIds.size;
  }, [patients, appointments, tomorrowStr, effectiveDoctorSelectedDoctor]);

  const _waitingRoomPatients = useMemo(() => {
    const waiting = patients
      .filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr))
      .map(p => ({ ...p, sort_order: 1 }));
    
    const todayApps = patients
      .filter(p => 
        p.appointment_date === todayStr && 
        p.status !== 'waiting' && p.status !== 'called' && p.status !== 'finished'
      )
      .map(p => ({ ...p, sort_order: 2 }));
    
    const tomorrowApps = patients
      .filter(p => 
        p.status === 'appointment_future' && p.appointment_date === tomorrowStr
      )
      .map(p => ({ ...p, sort_order: 3 }));

    // Add local appointments if they are not already in patients
    const localToday = appointments
      .filter(a => a.date === todayStr)
      .filter(a => !patients.some(p => String(p.id) === String(a.patientId) && (p.status === 'waiting' || p.status === 'called' || p.status === 'finished') && logic.isPatientWaitingToday(p, todayStr)))
      .map(a => ({
        id: a.id,
        patient_id: a.patientId,
        full_name: a.patientName,
        status: 'appointment_today',
        appointment_time: a.time,
        appointment_date: a.date,
        reason: a.reason,
        history: '',
        sent: 0,
        generalHealth: [],
        phone: patients.find(p => String(p.id) === String(a.patientId))?.phone || '',
        age: patients.find(p => String(p.id) === String(a.patientId))?.age || 0,
        gender: patients.find(p => String(p.id) === String(a.patientId))?.gender || 'man',
        created_at: new Date().toISOString(),
        sort_order: 2
      } as Patient));

    const localTomorrow = appointments
      .filter(a => a.date === tomorrowStr)
      .map(a => ({
        id: a.id,
        patient_id: a.patientId,
        full_name: a.patientName,
        status: 'appointment_future',
        appointment_time: a.time,
        appointment_date: a.date,
        reason: a.reason,
        history: '',
        sent: 0,
        generalHealth: [],
        phone: patients.find(p => String(p.id) === String(a.patientId))?.phone || '',
        age: patients.find(p => String(p.id) === String(a.patientId))?.age || 0,
        gender: patients.find(p => String(p.id) === String(a.patientId))?.gender || 'man',
        created_at: new Date().toISOString(),
        sort_order: 3
      } as Patient));

    return [...waiting, ...localToday, ...todayApps, ...localTomorrow, ...tomorrowApps]
      .sort((a, b) => (a as any).sort_order - (b as any).sort_order);
  }, [patients, appointments, todayStr, tomorrowStr]);

  const doctorFilteredPatientsForTable = useMemo(() => {
    let baseList: Patient[] = [];
    if (doctorActiveFilter === 'appointments') {
      const dbApps = patients.filter(p => 
        p.appointment_date === todayStr &&
        logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)
      );
      const localApps = appointments
        .filter(a => {
          if (a.date !== todayStr) return false;
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return logic.matchesDoctorFilter(a.doctor, effectiveDoctorSelectedDoctor, p?.doctor);
        })
        .map(a => {
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return {
            ...p,
            id: a.id,
            patient_id: a.patientId,
            full_name: a.patientName,
            phone: p?.phone || '',
            age: p?.age || 0,
            gender: p?.gender,
            reason: a.reason,
            appointment_time: a.time,
            appointment_date: a.date,
            appointment_status: (a.status === 'confirmed' ? 'confirmed' : a.status === 'cancelled' ? 'cancelled' : undefined) || (p?.appointment_date === todayStr ? p?.appointment_status : undefined),
            status: (p?.status === 'waiting' || p?.status === 'called' || p?.status === 'finished' || (p?.status === 'abandoned' && !logic.hasAppointmentBookedAfterAbandonment(p, appointments, todayStr))) ? p.status : 'appointment_today',
            doctor: a.doctor || p?.doctor,
            created_at: p?.created_at || new Date().toISOString()
          } as Patient;
        });
      const merged = [...localApps, ...dbApps];
      const seenIds = new Set();
      baseList = merged.filter(p => {
        const id = (p as any).patient_id || p.id;
        if (!id || seenIds.has(String(id))) return false;
        seenIds.add(String(id));
        return true;
      });
    } else if (doctorActiveFilter === 'tomorrow') {
      const dbTomorrow = patients.filter(p => 
        p.status === 'appointment_future' && p.appointment_date === tomorrowStr &&
        logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)
      );
      const localTomorrow = appointments
        .filter(a => {
          if (a.date !== tomorrowStr) return false;
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return logic.matchesDoctorFilter(a.doctor, effectiveDoctorSelectedDoctor, p?.doctor);
        })
        .map(a => {
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return {
            ...p,
            id: a.id,
            patient_id: a.patientId,
            full_name: a.patientName,
            phone: p?.phone || '',
            age: p?.age || 0,
            gender: p?.gender,
            reason: a.reason,
            appointment_time: a.time,
            appointment_date: a.date,
            appointment_status: (a.status === 'confirmed' ? 'confirmed' : a.status === 'cancelled' ? 'cancelled' : undefined) || (p?.appointment_date === tomorrowStr ? p?.appointment_status : undefined),
            status: 'appointment_future',
            doctor: a.doctor || p?.doctor,
            created_at: p?.created_at || new Date().toISOString()
          } as Patient;
        });
      const merged = [...localTomorrow, ...dbTomorrow];
      const seenIds = new Set();
      baseList = merged.filter(p => {
        const id = (p as any).patient_id || p.id;
        if (!id || seenIds.has(String(id))) return false;
        seenIds.add(String(id));
        return true;
      });
    } else {
      baseList = patients
        .filter(p => 
          (p.status === 'waiting' || p.status === 'called') &&
          logic.isPatientWaitingToday(p, todayStr) &&
          logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)
        )
        .map(p => {
          const liveTodayAppt = appointments.find(
            a => String(a.patientId) === String(p.id) && a.status !== 'cancelled' && logic.matchesDate(a.date, todayStr)
          );
          if (!liveTodayAppt) return p;
          return {
            ...p,
            appointment_date: liveTodayAppt.date,
            appointment_time: liveTodayAppt.time,
            appointment_status: liveTodayAppt.status || p.appointment_status,
            ...(liveTodayAppt.reason ? { reason: liveTodayAppt.reason } : {}),
          };
        });

      if (doctorActiveFilter === 'all') {
         // Show only patients of TODAY for this doctor
         baseList = patients.filter(p => {
           const realId = String((p as any).patient_id || p.id);
           if (effectiveDoctorSelectedDoctor) {
             const hasDayTxForDoc = treatments.some(
               (t) =>
                 String(t.patientId || (t as any).patient_id) === realId &&
                 logic.hasTreatmentActivityOnDate(t, todayStr) &&
                 logic.matchesDoctorFilter((t as any).doctor, effectiveDoctorSelectedDoctor)
             );
             if (!logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor) && !hasDayTxForDoc) {
               return false;
             }
           }
           if ((p as any)._simulationSection) {
             return (p as any)._simulationSection === 'history' || p.status === 'finished' || p.status === 'abandoned' || logic.isPatientAbandonedOnDate(p, todayStr, todayStr);
           }
           return (
             logic.isPatientWaitingToday(p, todayStr) ||
             logic.isPatientAbandonedOnDate(p, todayStr, todayStr) ||
             (p.created_at && logic.toLocalISO(new Date(p.created_at)) === todayStr) ||
             p.appointment_date === todayStr ||
             appointments.some(a => String(a.patientId) === realId && a.date === todayStr) ||
             treatments.some(t => String(t.patientId) === realId && (logic.isTreatmentOnDate(t, todayStr) || (t.payments && t.payments.some((pm: any) => logic.matchesDate(pm.date || pm.created_at, todayStr)))))
           );
         }).map(p => {
           const liveTodayAppt = appointments.find(
             a => String(a.patientId) === String((p as any).patient_id || p.id) && a.status !== 'cancelled' && logic.matchesDate(a.date, todayStr)
           );
           if (!liveTodayAppt) return p;
           return {
             ...p,
             appointment_date: liveTodayAppt.date,
             appointment_time: liveTodayAppt.time,
             appointment_status: liveTodayAppt.status || p.appointment_status,
             ...(liveTodayAppt.reason ? { reason: liveTodayAppt.reason } : {}),
           };
         });
      }
    }

    // Apply Active Filters categories
    if (activeFilters.length > 0) {
      baseList = baseList.filter(p => {
        return activeFilters.every(filterId => {
          if (filterId === 'debtors') {
            return logic.calculatePatientDebt(treatments, String(p.id), (p as any)?.toothStates || (p as any)?.tooth_states ? p : patients) > 0;
          }
          if (filterId === 'today') {
            return p.appointment_date === todayStr || appointments.some(a => String(a.patientId) === String(p.id) && a.date === todayStr);
          }
          if (filterId === 'chronic') {
            const hasAlerts = (p.medicalAlerts && p.medicalAlerts.length > 0) || 
                             (p.generalHealth && p.generalHealth.length > 0) ||
                             ((p as any).medical_alerts && (p as any).medical_alerts.length > 0);
            return hasAlerts;
          }
          if (filterId === 'incomplete') {
            // Appointment not completed/finished and no clinical treatment performed today
            const realId = String((p as any).patient_id || p.id);
            const hasTreatedToday = treatments.some(t => String(t.patientId || (t as any).patient_id) === realId && !logic.isVersementTreatment(t) && logic.isTreatmentOnDate(t, todayStr));
            return p.status !== 'finished' && !hasTreatedToday && (p.appointment_date === todayStr || appointments.some(a => String(a.patientId) === String(p.id) && a.date === todayStr));
          }
          return true;
        });
      });
    }

    if (isDoctorDateFilter) {
      const suffix = searchQuery.trim();
      const datePatients = baseList.filter(p => matchPatientWithQuery(p, doctorDateQueryVal, treatments, appointments));
      if (!suffix) {
        return datePatients;
      }
      return datePatients.filter(p => matchPatientWithQuery(p, suffix, treatments, appointments));
    }

    if (searchQuery.trim().length > 0) {
      return baseList.filter(p => matchPatientWithQuery(p, searchQuery, treatments, appointments));
    }
    return baseList;
  }, [patients, appointments, doctorActiveFilter, effectiveDoctorSelectedDoctor, todayStr, tomorrowStr, searchQuery, activeFilters, treatments, isDoctorDateFilter, doctorDateQueryVal]);

  const quickBubblePatients = useMemo(() => {
    let baseList: Patient[] = [];
    if (view === 'doctor') {
      baseList = doctorFilteredPatientsForTable;
    } else if (view === 'nurse') {
      if (nurseActiveFilter === 'appointments') {
        const dbApps = patients.filter(p => p.appointment_date === todayStr);
        const localApps = appointments
          .filter(a => a.date === todayStr)
          .map(a => {
            const p = patients.find(pat => String(pat.id) === String(a.patientId));
            return {
              ...p,
              id: a.id,
              patient_id: a.patientId,
              full_name: a.patientName,
              phone: p?.phone || '',
              age: p?.age || 0,
              gender: p?.gender || 'man',
              reason: a.reason,
              appointment_time: a.time,
              appointment_date: a.date,
              status: (p?.status === 'waiting' || p?.status === 'called' || p?.status === 'finished' || (p?.status === 'abandoned' && !logic.hasAppointmentBookedAfterAbandonment(p, appointments, todayStr))) ? p.status : 'appointment_today',
              created_at: p?.created_at || new Date().toISOString()
            } as Patient;
          });
        const merged = [...localApps, ...dbApps];
        const seenIds = new Set();
        baseList = merged.filter(p => {
          const pid = (p as any).patient_id || p.id;
          if (seenIds.has(String(pid))) return false;
          seenIds.add(String(pid));
          return true;
        });
      } else if (nurseActiveFilter === 'tomorrow') {
        const dbTomorrow = patients.filter(p => p.status === 'appointment_future' && p.appointment_date === tomorrowStr);
        const localTomorrow = appointments
          .filter(a => a.date === tomorrowStr)
          .map(a => {
            const p = patients.find(pat => String(pat.id) === String(a.patientId));
            return {
              ...p,
              id: a.id,
              patient_id: a.patientId,
              full_name: a.patientName,
              phone: p?.phone || '',
              age: p?.age || 0,
              gender: p?.gender || 'man',
              reason: a.reason,
              appointment_time: a.time,
              appointment_date: a.date,
              status: 'appointment_future',
              created_at: p?.created_at || new Date().toISOString()
            } as Patient;
          });
        const merged = [...localTomorrow, ...dbTomorrow];
        const seenIds = new Set();
        baseList = merged.filter(p => {
          const pid = (p as any).patient_id || p.id;
          if (seenIds.has(String(pid))) return false;
          seenIds.add(String(pid));
          return true;
        });
      } else {
        baseList = patients.filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr));
      }
    }

    const activeFilter = view === 'doctor' ? doctorActiveFilter : nurseActiveFilter;
    return [...baseList].sort((a, b) => {
      if (activeFilter === 'appointments') {
        const aRealId = String((a as any).patient_id || a.id);
        const bRealId = String((b as any).patient_id || b.id);
        const aTreatedToday = treatments.some(t => String(t.patientId || (t as any).patient_id) === aRealId && !logic.isVersementTreatment(t) && logic.isTreatmentOnDate(t, todayStr));
        const bTreatedToday = treatments.some(t => String(t.patientId || (t as any).patient_id) === bRealId && !logic.isVersementTreatment(t) && logic.isTreatmentOnDate(t, todayStr));
        const isAPending = !aTreatedToday && (a.status === 'appointment_today' || a.status === 'appointment_future');
        const isBPending = !bTreatedToday && (b.status === 'appointment_today' || b.status === 'appointment_future');
        if (isAPending && !isBPending) return -1;
        if (!isAPending && isBPending) return 1;
        return (a.appointment_time || '').localeCompare(b.appointment_time || '');
      }
      if (a.status === 'finished' && b.status !== 'finished') return 1;
      if (a.status !== 'finished' && b.status === 'finished') return -1;
      return (a.check_in_time || a.created_at || '').localeCompare(b.check_in_time || b.created_at || '');
    });
  }, [view, doctorFilteredPatientsForTable, nurseActiveFilter, patients, appointments, treatments, todayStr, tomorrowStr, doctorActiveFilter]);

  const allPatientsFiltered = useMemo(() => {
    const isDocFilteredView = view === 'doctor' && Boolean(activeDoctorDirectoryFilterName);
    const sourcePatients = isDocFilteredView ? activeDoctorFilteredPatients : patients;
    const sourceTreatments = isDocFilteredView ? activeDoctorFilteredTreatments : treatments;
    const sourceAppointments = isDocFilteredView ? activeDoctorFilteredAppointments : appointments;

    let filtered = [...sourcePatients];

    // Filter by category
    if (filterCategory !== 'all') {
      filtered = filtered.filter(p => p.status === filterCategory);
    }

    if (allPatientsFilter === 'debtors') {
      filtered = filtered.filter(p => {
        return logic.calculatePatientDebt(sourceTreatments, String(p.id), p) > 0;
      });
    } else if (allPatientsFilter === 'incomplete') {
      filtered = filtered.filter(p => logic.hasPatientIncompleteTreatments(p, sourceTreatments));
    } else if (allPatientsFilter === 'appointments') {
      const now = new Date();
      const todayISO = now.toISOString().split('T')[0];
      
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowISO = tomorrow.toISOString().split('T')[0];

      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      startOfWeek.setHours(0,0,0,0);
      const endOfWeek = new Date(startOfWeek);
      endOfWeek.setDate(startOfWeek.getDate() + 6);
      endOfWeek.setHours(23,59,59,999);

      filtered = filtered.filter(p => {
        const pAppts = (p.appointments || []).filter((a: any) => a && a.date);
        
        // Also check if p.appointment_date matches (legacy support)
        const matchesLegacy = p.appointment_date === todayISO || p.status === 'appointment_today';
        if (appointmentPeriod === 'today' && matchesLegacy) return true;

        if (pAppts.length === 0) return matchesLegacy && appointmentPeriod === 'today';

        return pAppts.some((a: any) => {
          const apptDate = a.date.split('T')[0];
          if (appointmentPeriod === 'today') return apptDate === todayISO;
          if (appointmentPeriod === 'tomorrow') return apptDate === tomorrowISO;
          
          const d = new Date(a.date);
          if (appointmentPeriod === 'week') {
            return d >= startOfWeek && d <= endOfWeek;
          }
          if (appointmentPeriod === 'month') {
            return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
          }
          if (appointmentPeriod === 'custom_month') {
            const [y, m] = customMonth.split('-').map(Number);
            return d.getMonth() === (m - 1) && d.getFullYear() === y;
          }
          if (appointmentPeriod === 'year') {
            return d.getFullYear() === now.getFullYear();
          }
          return false;
        });
      });
    } else if (allPatientsFilter === 'diseases') {
      // User specifically wants "General Info" (yellow box) i.e. p.information or p.general_info
      filtered = filtered.filter(p => {
        const info = (p.information || p.general_info || "").toString().trim();
        return info.length > 0 && !['---', 'néant', 'none', '-', 'لا يوجد'].includes(info.toLowerCase());
      });
    } else if (allPatientsFilter === 'phone') {
      filtered = filtered.filter(p => p.phone && p.phone.trim().length > 0);
    } else if (allPatientsFilter === 'obs') {
       // Filter patients who have at least one treatment with a valid observation
       filtered = filtered.filter(p => {
         const pTreatments = sourceTreatments.filter(t => String(t.patientId) === String(p.id));
         const hasAnyNote = pTreatments.some(t => {
           const note = (t.observation || t.note || t.observations || "").toString().trim();
           return note.length > 0 && !['---', 'néant', 'none', '-', 'لا يوجد'].includes(note.toLowerCase());
         });
         
         if (!hasAnyNote) return false;

         // If there is a specific keyword search for treatment notes
         if (obsSearchQuery.trim()) {
           const q = obsSearchQuery.toLowerCase();
           return pTreatments.some(t => {
             const note = (t.observation || t.note || t.observations || "").toString().toLowerCase();
             return note.includes(q);
           });
         }
         return true;
       });
    } else if (allPatientsFilter === 'odf') {
      filtered = filtered.filter(p => logic.hasPatientOdf(p, sourceTreatments));
      if (odfPeriod !== 'all') {
        const now = new Date();
        const todayISO = logic.toLocalISO(now);
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        const tomorrowISO = logic.toLocalISO(tomorrow);

        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        const startOfWeekISO = logic.toLocalISO(startOfWeek);
        const endOfWeek = new Date(startOfWeek);
        endOfWeek.setDate(startOfWeek.getDate() + 6);
        const endOfWeekISO = logic.toLocalISO(endOfWeek);

        const currentMonthPrefix = todayISO.slice(0, 7);
        const currentYearPrefix = todayISO.slice(0, 4);

        filtered = filtered.filter(p => {
          const info = logic.getPatientOdfRdvInfo(p, sourceAppointments, todayISO);
          if (odfPeriod === 'retard') {
            return info.retardDays > 0;
          }
          if (info.allDates.length === 0) return false;
          return info.allDates.some((d) => {
            if (odfPeriod === 'today') return d === todayISO;
            if (odfPeriod === 'tomorrow') return d === tomorrowISO;
            if (odfPeriod === 'week') return d >= startOfWeekISO && d <= endOfWeekISO;
            if (odfPeriod === 'month') return d.startsWith(currentMonthPrefix);
            if (odfPeriod === 'custom_month') return odfCustomMonth ? d.startsWith(odfCustomMonth) : false;
            if (odfPeriod === 'year') return d.startsWith(currentYearPrefix);
            return false;
          });
        });

        if (odfPeriod === 'retard') {
          filtered.sort((a, b) => {
            const ra = logic.getPatientOdfRdvInfo(a, sourceAppointments, todayISO).retardDays;
            const rb = logic.getPatientOdfRdvInfo(b, sourceAppointments, todayISO).retardDays;
            return rb - ra;
          });
        }
      }
    } else if (allPatientsFilter === 'prothese') {
      filtered = filtered.filter((p) =>
        hasPatientProtheseSubFilter(p, sourceTreatments, protheseSubFilter)
      );
    }

    // Search query logic
    if (categorySearchQuery.trim()) {
      const q = categorySearchQuery.toLowerCase();
      // IF filtering by 'diseases' (General info), search specifically in information field
      if (allPatientsFilter === 'diseases') {
        filtered = filtered.filter(p => {
          const infoStr = (p.information || p.general_info || "").toLowerCase();
          return infoStr.includes(q);
        });
      } else if (allPatientsFilter === 'obs') {
        // In 'obs' mode, the main search field can also search within treatment notes
        filtered = filtered.filter(p => {
          const pTreatments = sourceTreatments.filter(t => String(t.patientId) === String(p.id));
          return pTreatments.some(t => {
            const note = (t.observation || t.note || t.observations || "").toString().toLowerCase();
            return note.includes(q);
          });
        });
      } else {
        // Standard search for other modes using unified matchPatientWithQuery
        filtered = filtered.filter(p => matchPatientWithQuery(p, categorySearchQuery, sourceTreatments, sourceAppointments));
      }
    }

    // Coordinate with general search input (searchQuery / nurseSearchQuery) so they work together!
    const headerSearch = view === 'doctor' ? searchQuery : nurseSearchQuery;
    if (headerSearch.trim()) {
      filtered = filtered.filter(p => matchPatientWithQuery(p, headerSearch, sourceTreatments, sourceAppointments));
    }

    return filtered;
  }, [patients, activeDoctorFilteredPatients, treatments, activeDoctorFilteredTreatments, appointments, activeDoctorFilteredAppointments, activeDoctorDirectoryFilterName, allPatientsFilter, filterCategory, categorySearchQuery, obsSearchQuery, todayStr, searchQuery, nurseSearchQuery, view, appointmentPeriod, customMonth, odfPeriod, odfCustomMonth, protheseSubFilter]);

  const odfRetardCount = useMemo(() => {
    const isDocFilteredView = view === 'doctor' && Boolean(activeDoctorDirectoryFilterName);
    const sourcePatients = isDocFilteredView ? activeDoctorFilteredPatients : patients;
    const sourceTreatments = isDocFilteredView ? activeDoctorFilteredTreatments : treatments;
    const sourceAppointments = isDocFilteredView ? activeDoctorFilteredAppointments : appointments;
    return sourcePatients.filter(
      (p) =>
        logic.hasPatientOdf(p, sourceTreatments) &&
        logic.getPatientOdfRdvInfo(p, sourceAppointments, todayStr).retardDays > 0
    ).length;
  }, [view, activeDoctorDirectoryFilterName, activeDoctorFilteredPatients, patients, activeDoctorFilteredTreatments, treatments, activeDoctorFilteredAppointments, appointments, todayStr]);

  const protheseSubFilterCounts = useMemo(() => {
    const isDocFilteredView = view === 'doctor' && Boolean(activeDoctorDirectoryFilterName);
    const sourcePatients = isDocFilteredView ? activeDoctorFilteredPatients : patients;
    const sourceTreatments = isDocFilteredView ? activeDoctorFilteredTreatments : treatments;
    return countPatientsByProtheseSubFilter(sourcePatients, sourceTreatments);
  }, [view, activeDoctorDirectoryFilterName, activeDoctorFilteredPatients, patients, activeDoctorFilteredTreatments, treatments]);

  const categoryFilteredPatients = useMemo(() => {
    if (!activeCategoryView) return [];
    const isDocFilteredView = view === 'doctor' && Boolean(activeDoctorDirectoryFilterName);
    const sourcePatients = isDocFilteredView ? activeDoctorFilteredPatients : patients;
    const sourceTreatments = isDocFilteredView ? activeDoctorFilteredTreatments : treatments;
    const sourceAppointments = isDocFilteredView ? activeDoctorFilteredAppointments : appointments;
    
    let filtered = [];
    if (activeCategoryView === 'debtors') {
      filtered = sourcePatients.filter(p => {
        return logic.calculatePatientDebt(sourceTreatments, String(p.id), p) > 0;
      });
    } else if (activeCategoryView === 'appointments') {
      filtered = sourcePatients.filter(p => 
        p.appointment_date === todayStr || 
        p.status === 'appointment_today' || 
        p.status === 'appointment_future'
      );
    } else if (activeCategoryView === 'incomplete') {
      filtered = sourcePatients.filter(p => {
        const ptTreatments = sourceTreatments.filter(t => String(t.patientId || (t as any).patient_id) === String(p.id));
        const hasDebt = logic.getPatientCreditSummary(ptTreatments, undefined, p).totalCredit > 0;
        return hasDebt || logic.hasPatientIncompleteTreatments(p, ptTreatments);
      });
    } else if (activeCategoryView === 'date') {
      const activeDateVal = view === 'doctor' ? doctorDateQueryVal : nurseDateQueryVal;
      filtered = sourcePatients.filter(p => matchPatientWithQuery(p, activeDateVal, sourceTreatments, sourceAppointments));
    }

    if (categorySearchQuery.trim()) {
      filtered = filtered.filter(p => matchPatientWithQuery(p, categorySearchQuery, sourceTreatments, sourceAppointments));
    }
    
    // Coordinate with general search input (searchQuery / nurseSearchQuery) so they work together!
    const headerSearch = view === 'doctor' ? searchQuery : nurseSearchQuery;
    if (headerSearch.trim()) {
      filtered = filtered.filter(p => matchPatientWithQuery(p, headerSearch, sourceTreatments, sourceAppointments));
    }
    
    return filtered;
  }, [activeCategoryView, patients, activeDoctorFilteredPatients, treatments, activeDoctorFilteredTreatments, appointments, activeDoctorFilteredAppointments, activeDoctorDirectoryFilterName, todayStr, categorySearchQuery, view, doctorDateQueryVal, nurseDateQueryVal, searchQuery, nurseSearchQuery]);

  const handleDoctorSendAll = (type: 'whatsapp' | 'sms') => {
    const waitingPatients = patients.filter(p => (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr) && (!effectiveDoctorSelectedDoctor || logic.matchesDoctorFilter(p.doctor, effectiveDoctorSelectedDoctor)));
    if (waitingPatients.length === 0) return;
    
    const ids = waitingPatients.map(p => p.id);
    handleSendBatchToDoctor(ids, type);
  };

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 60000); // Update every minute
    return () => clearInterval(timer);
  }, []);
  const socketRef = useRef<Socket | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const nurseAudioRef = useRef<HTMLAudioElement | null>(null);
  const patientCallAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastPatientCallVoiceTimeRef = useRef<number>(0);
  const currentUtteranceRef = useRef<any>(null);

  const playAlertSound = (type: 'new-patient' | 'nurse-call' = 'new-patient') => {
    if (receptionSettings?.audioSettings?.enableSystemAlerts === false) {
      return;
    }
    const apiBase = getApiBaseUrl().replace(/\/+$/, '');
    const SOUND_URLS = {
      chime: `${apiBase}/sounds/chime.mp3`,
      bell: "https://assets.mixkit.co/active_storage/sfx/2211/2211-preview.mp3",
      digital: "https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3",
      success: "https://assets.mixkit.co/active_storage/sfx/2019/2019-preview.mp3"
    };

    const soundKey = type === 'new-patient' 
      ? (receptionSettings.newPatientSound || 'chime') 
      : (receptionSettings.nurseCallSound || 'bell');
    
    const soundUrl = SOUND_URLS[soundKey as keyof typeof SOUND_URLS] || SOUND_URLS.chime;

    if (type === 'new-patient') {
      if (!audioRef.current || audioRef.current.src !== soundUrl) {
        audioRef.current = new Audio(soundUrl);
      }
      audioRef.current.play().catch(e => {
        if (e.name === "NotAllowedError") {
          console.warn("Autoplay blocked: user hasn't interacted with document yet.");
        } else {
          console.warn("Audio play failed:", e);
        }
      });
      
      // Play twice for new patient
      setTimeout(() => {
        if (audioRef.current) {
          audioRef.current.currentTime = 0;
          audioRef.current.play().catch(e => {
            if (e.name === "NotAllowedError") {
              console.warn("Autoplay blocked: user hasn't interacted with document yet.");
            } else {
              console.warn("Audio play failed:", e);
            }
          });
        }
      }, 1500);
    } else {
      if (!nurseAudioRef.current || nurseAudioRef.current.src !== soundUrl) {
        nurseAudioRef.current = new Audio(soundUrl);
      }
      nurseAudioRef.current.play().catch(e => {
        if (e.name === "NotAllowedError") {
          console.warn("Autoplay blocked: user hasn't interacted with document yet.");
        } else {
          console.warn("Audio play failed:", e);
        }
      });
    }
  };

  const playPatientCallVoice = (patName?: string) => {
    // Debounce calls within 2.5 seconds to prevent duplicate announcement across doctor-action and patient-called events
    const now = Date.now();
    if (now - lastPatientCallVoiceTimeRef.current < 2500) {
      return;
    }
    lastPatientCallVoiceTimeRef.current = now;

    if (receptionSettings?.audioSettings?.enablePatientCall === false) {
      return;
    }

    const cleanName = patName ? patName.trim() : "";
    const speakText = cleanName 
      ? `يرجى إدخال المريض ${cleanName}` 
      : "يرجى إدخال المريض التالي";

    // Vibrate mobile device if supported
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate([200, 100, 200]);
      } catch (_) {}
    }

    // Stop previous call voice if active
    if (patientCallAudioRef.current) {
      try {
        patientCallAudioRef.current.pause();
        patientCallAudioRef.current.currentTime = 0;
      } catch (_) {}
    }

    const apiBase = getApiBaseUrl().replace(/\/+$/, '');
    const ttsUrl = `${apiBase}/api/tts?text=${encodeURIComponent(speakText)}&lang=ar`;
    const fallbackUrl = `${apiBase}${cleanName ? "/sounds/patient-call-generic.mp3" : "/sounds/patient-call-next.mp3"}`;

    // Fallback 1: Local pre-bundled MP3 audio (guaranteed offline, 0ms latency, works on all mobile apps)
    const playLocalFallbackAudio = () => {
      try {
        const fallbackAudio = new Audio(fallbackUrl);
        patientCallAudioRef.current = fallbackAudio;
        const p = fallbackAudio.play();
        if (p !== undefined) {
          p.catch((err) => {
            console.warn("Local fallback audio play failed:", err);
            trySpeechSynthesisFallback();
          });
        }
      } catch (err) {
        console.warn("Error initializing local fallback audio:", err);
        trySpeechSynthesisFallback();
      }
    };

    // Fallback 2: Browser SpeechSynthesis API (with Android Chrome / iOS un-pause fixes)
    const trySpeechSynthesisFallback = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(speakText);
          utterance.lang = "ar-SA";
          utterance.rate = 0.85;
          currentUtteranceRef.current = utterance; // Prevent garbage collection bug in Chromium

          const speakNow = () => {
            const voices = window.speechSynthesis.getVoices();
            const arabicVoice = voices.find(v => v.lang.startsWith("ar") || v.lang.includes("SA") || v.lang.includes("AE"));
            if (arabicVoice) {
              utterance.voice = arabicVoice;
            }
            window.speechSynthesis.speak(utterance);
          };

          if (window.speechSynthesis.getVoices().length > 0) {
            speakNow();
          } else {
            let hasSpoken = false;
            window.speechSynthesis.onvoiceschanged = () => {
              if (!hasSpoken) {
                hasSpoken = true;
                speakNow();
                window.speechSynthesis.onvoiceschanged = null;
              }
            };
            setTimeout(() => {
              if (!hasSpoken) {
                hasSpoken = true;
                speakNow();
              }
            }, 250);
          }
        } catch (synthErr) {
          console.warn("SpeechSynthesis fallback failed:", synthErr);
          playAlertSound('nurse-call');
        }
      } else {
        playAlertSound('nurse-call');
      }
    };

    // Primary: High quality audio stream from /api/tts
    try {
      const primaryAudio = new Audio(ttsUrl);
      patientCallAudioRef.current = primaryAudio;
      const playPromise = primaryAudio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Primary TTS audio stream failed, falling back to local sound:", err);
          playLocalFallbackAudio();
        });
      }
    } catch (err) {
      console.warn("Primary TTS initialization failed, falling back to local sound:", err);
      playLocalFallbackAudio();
    }
  };

  // Emergency Intercom State
  const [emergencyMessage, setEmergencyMessage] = useState("");
  const [_showEmergencySuccess, setShowEmergencySuccess] = useState(false);
  const [activeEmergency, setActiveEmergency] = useState<string | null>(null);
  const [isEmergencyExpanded, setIsEmergencyExpanded] = useState(false);

  const _allTreatments = useMemo(() => {
    return treatments;
  }, [treatments]);
  const emergencyAudioRef = useRef<HTMLAudioElement | null>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    // Scheduled Sync (11:00 AM and 3:00 PM)
    const checkSchedule = () => {
      const now = new Date();
      const hours = now.getHours();
      const minutes = now.getMinutes();
      
      // 11:00 AM or 3:00 PM (15:00)
      if ((hours === 11 && minutes === 0) || (hours === 15 && minutes === 0)) {
        syncToGoogleDrive();
      }
    };
    const scheduleInterval = setInterval(checkSchedule, 60000);

    const isSimCurrentlyActive =
      localStorage.getItem("clinic_simulation_active") === "true" &&
      localStorage.getItem("clinic_simulator_deleted") !== "true";
    if (!isSimCurrentlyActive) {
      setPatients(prev => prev.filter(p => !String(p.id).startsWith("sim-")));
      setAppointments(prev => prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")));
      setTreatments(prev => prev.filter(t => !String(t.id).startsWith("sim-") && !String(t.patientId).startsWith("sim-")));
      fetch('/api/simulation/cleanup', { method: 'POST' })
        .catch(() => {})
        .finally(() => {
          fetchData();
        });
    } else {
      fetchData();
    }
    fetchSettings();
    checkConnectivity();
    const interval = setInterval(checkConnectivity, 10000);

    // Socket.io Setup (Supports standard host origin or custom LAN PC IP)
    if (isStaticWebWithoutServer()) {
      return () => {
        clearInterval(interval);
        clearInterval(scheduleInterval);
      };
    }

    const lanServerTarget = (typeof window !== "undefined" ? localStorage.getItem('saned_lan_server_url') : null) || window.location.origin;
    socketRef.current = io(lanServerTarget);

    socketRef.current.on("connect", () => {
      setIsLanSocketConnected(true);
    });

    socketRef.current.on("disconnect", () => {
      setIsLanSocketConnected(false);
    });

    socketRef.current.on("connect_error", () => {
      setIsLanSocketConnected(false);
    });
    
    socketRef.current.on("lan:sync-broadcast", () => {
      fetchData();
    });

    // Écouter le changement de serveur dynamique (ex: appairage manuel ou scan QR)
    const handleServerChanged = (e: any) => {
      const newTarget = e.detail?.url || ((typeof window !== "undefined" ? localStorage.getItem('saned_lan_server_url') : null) || window.location.origin);
      try {
        if (socketRef.current) {
          socketRef.current.disconnect();
        }
        socketRef.current = io(newTarget);
        socketRef.current.on("connect", () => {
          setIsLanSocketConnected(true);
        });
        socketRef.current.on("disconnect", () => {
          setIsLanSocketConnected(false);
        });
        socketRef.current.on("connect_error", () => {
          setIsLanSocketConnected(false);
        });
        socketRef.current.on("lan:sync-broadcast", () => {
          fetchData();
        });
        fetchData();
        fetchSettings();
      } catch (err) {
        console.error("Erreur reconnexion socket LAN:", err);
      }
    };
    window.addEventListener('saned:server-changed', handleServerChanged);

    socketRef.current.on("new-patient", (patient: Patient & { senderRole?: string }) => {
      if (view === "doctor" && patient.senderRole !== "doctor") {
        // Alerte uniquement lors du transfert en salle d'attente
        if (patient.status === 'waiting') {
          const isTickerEnabled = receptionSettings.tickerEnabled === "true" || receptionSettings.tickerEnabled === true;
          if (isTickerEnabled) {
            setTickerAlerts(prev => [...prev, patient]);
          }
          playAlertSound('new-patient');
        }
      }
      if (patient && patient.id) {
        setPatients(prev => {
          const index = prev.findIndex(p => String(p.id) === String(patient.id));
          if (index >= 0) {
            const next = [...prev];
            next[index] = { ...next[index], ...patient };
            return next;
          }
          return [patient, ...prev];
        });
      }
      fetchData(10, true); // Refresh list for everyone forcefully
    });

    socketRef.current.on("patient-called", (patient: any & { senderRole?: string, actionType?: string }) => {
      fetchData(10, true); // Ensure data is fresh
      if (view === "nurse" && patient.senderRole !== "nurse") {
        if (typeof patient === 'object' && patient !== null) {
          if (patient.actionType === "call" || patient.actionType === "recall" || patient.status === "called") {
            playPatientCallVoice(patient.full_name);
          } else {
            playAlertSound('nurse-call');
          }
        }
      }
    });

    socketRef.current.on("patient-updated", (updated: any) => {
      let parsedToothStates = updated.toothStates || {};
      if (!updated.toothStates && updated.tooth_states) {
        try {
          parsedToothStates = typeof updated.tooth_states === 'string' ? JSON.parse(updated.tooth_states) : updated.tooth_states;
        } catch {
          parsedToothStates = {};
        }
      }
      const mapped = {
        ...updated,
        walletBalance: updated.wallet_balance || 0,
        medicalAlerts: updated.medical_alerts ? (typeof updated.medical_alerts === 'string' ? JSON.parse(updated.medical_alerts) : updated.medical_alerts) : [],
        generalHealth: updated.general_health ? (typeof updated.general_health === 'string' ? JSON.parse(updated.general_health) : updated.general_health) : [],
        toothStates: parsedToothStates,
        abandonedDates: logic.getPatientAbandonedDates(updated),
        currentMedication: updated.current_medication || "",
        information: updated.information || "",
        address: updated.address || ""
      };
      
      const pidKey = String(mapped.id);
      const localToothEntry = lastLocalToothStatesUpdateRef.current[pidKey];
      const finalToothStates =
        localToothEntry && Date.now() - localToothEntry.ts < 1500
          ? localToothEntry.toothStates
          : parsedToothStates;
      const mappedWithSafeToothStates = { ...mapped, toothStates: finalToothStates };

      setPatients(prev => {
        const index = prev.findIndex(p => String(p.id) === pidKey);
        if (index >= 0) {
          const next = [...prev];
          next[index] = { ...next[index], ...mappedWithSafeToothStates };
          return next;
        }
        return [mappedWithSafeToothStates, ...prev];
      });
      setSelectedPatient(prev => (prev && String(prev.id) === pidKey) ? { ...prev, ...mappedWithSafeToothStates } : prev);
    });

    socketRef.current.on("waiting-room-cleared", () => {
      fetchData();
    });

    socketRef.current.on("doctor-action", (data: { patient: Patient, action: string, senderRole?: string }) => {
      fetchData(); // Ensure data is fresh
      if (view === "nurse" && data.senderRole !== "nurse") {
        setDoctorActionAlert(data);
        // Auto-hide after 15 seconds for better visibility
        setTimeout(() => setDoctorActionAlert(null), 15000);

        if (data.action === "call" || data.action === "recall") {
          playPatientCallVoice(data.patient?.full_name);
        } else {
          // For other actions (anesthesia, etc.): play alert sound as usual
          playAlertSound('nurse-call');
        }
      }
    });

    socketRef.current.on("doctors-updated", () => {
      refreshPublicDoctors();
      fetchData(3, true);
    });

    socketRef.current.on("settings-updated", (newSettings: any) => {
      if (!newSettings || typeof newSettings !== "object") return;
      let parsedInterfaceConfig = newSettings.interfaceConfig;
      if (typeof parsedInterfaceConfig === "string") {
        try {
          parsedInterfaceConfig = JSON.parse(parsedInterfaceConfig);
        } catch {
          parsedInterfaceConfig = undefined;
        }
      }
      let parsedAudioSettings = newSettings.audioSettings;
      if (typeof parsedAudioSettings === "string") {
        try {
          parsedAudioSettings = JSON.parse(parsedAudioSettings);
        } catch {
          parsedAudioSettings = undefined;
        }
      }
      if (newSettings.clinicReminders !== undefined) {
        let parsedReminders = newSettings.clinicReminders;
        if (typeof parsedReminders === "string") {
          try {
            parsedReminders = JSON.parse(parsedReminders);
          } catch {
            parsedReminders = undefined;
          }
        }
        if (Array.isArray(parsedReminders)) {
          setClinicReminders(parsedReminders);
          try {
            localStorage.setItem('clinic_reminders_v1', JSON.stringify(parsedReminders));
          } catch {}
        }
      }
      setReceptionSettings(prev => ({
        ...prev,
        ...newSettings,
        audioSettings: {
          enablePatientCall: true,
          enableDebtAlert: true,
          enableDiseaseAlert: true,
          enableSystemAlerts: true,
          ...(prev.audioSettings || {}),
          ...(parsedAudioSettings || {}),
        },
        interfaceConfig: {
          ...prev.interfaceConfig,
          ...(parsedInterfaceConfig || {}),
          nurse: { ...(prev.interfaceConfig?.nurse || {}), ...(parsedInterfaceConfig?.nurse || {}) },
          doctor: { ...(prev.interfaceConfig?.doctor || {}), ...(parsedInterfaceConfig?.doctor || {}) },
          patient: { ...(prev.interfaceConfig?.patient || {}), ...(parsedInterfaceConfig?.patient || {}) },
          waitingRoom: {
            ...(prev.interfaceConfig?.waitingRoom || {}),
            ...(parsedInterfaceConfig?.waitingRoom || {}),
            motifRingColors: {
              ...(prev.interfaceConfig?.waitingRoom?.motifRingColors || {}),
              ...(parsedInterfaceConfig?.waitingRoom?.motifRingColors || {}),
            },
            ...(Array.isArray(parsedInterfaceConfig?.waitingRoom?.motifSpecialties)
              ? { motifSpecialties: parsedInterfaceConfig.waitingRoom.motifSpecialties }
              : {}),
            ...(Array.isArray(parsedInterfaceConfig?.waitingRoom?.motifOptions)
              ? { motifOptions: parsedInterfaceConfig.waitingRoom.motifOptions }
              : {}),
          },
        },
      }));
      if (parsedInterfaceConfig?.waitingRoom?.quickCategoryActs) {
        try {
          localStorage.setItem(
            "customQuickCategoryActs_v1",
            JSON.stringify(parsedInterfaceConfig.waitingRoom.quickCategoryActs)
          );
          window.dispatchEvent(new Event("quick-acts-updated"));
        } catch (_) {}
      }
      if (parsedInterfaceConfig?.waitingRoom?.quickMotifs) {
        try {
          localStorage.setItem(
            "customQuickMotifs_v1",
            JSON.stringify(parsedInterfaceConfig.waitingRoom.quickMotifs)
          );
          window.dispatchEvent(new Event("quick-acts-updated"));
        } catch (_) {}
      }
    });

    socketRef.current.on("emergency-alert", (data: { message: string }) => {
      if (view === "doctor") {
        setActiveEmergency(data.message);
        setIsEmergencyExpanded(false);
        playEmergencyAlarm();
        
        // Auto-dismiss emergency alert after 10 seconds
        setTimeout(() => {
          setActiveEmergency(null);
        }, 10000);
      }
    });

    socketRef.current.on("appointment-added", () => {
      fetchData();
    });

    socketRef.current.on("appointment-updated", () => {
      fetchData();
    });

    socketRef.current.on("appointment-deleted", () => {
      fetchData();
    });

    socketRef.current.on("treatments-updated", () => {
      fetchData();
    });

    socketRef.current.on("photos-updated", () => {
      fetchPhotos();
    });

    socketRef.current.on("prescriptions-updated", (data: any) => {
      window.dispatchEvent(new CustomEvent("saned:prescriptions-updated", { detail: data }));
    });

    socketRef.current.on("new-task", (task: any) => {
      setNurseTasks(prev => {
        if (prev.find(t => t.id === task.id)) return prev;
        return [task, ...prev];
      });
      if (view === 'nurse') {
        playAlertSound('nurse-call');
        setTaskNotifications(prev => {
          if (prev.find(n => n.id === task.id)) return prev;
          return [...prev, task];
        });
      }
    });

    socketRef.current.on("task-updated", (updatedTask: any) => {
      setNurseTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t).filter(t => t.status === 'pending' || (new Date(t.created_at).toDateString() === new Date().toDateString())));
      if (view === 'nurse') {
        if (updatedTask.status === 'completed' || updatedTask.is_acknowledged === 1) {
          setTaskNotifications(prev => prev.filter(n => n.id !== updatedTask.id));
        } else {
          setTaskNotifications(prev => prev.map(n => n.id === updatedTask.id ? updatedTask : n));
        }
      }
    });

    socketRef.current.on("doctor-notification", (notification: any) => {
      if (view === 'doctor') {
        setDoctorNotifications(prev => {
          if (prev.find(n => n.id === notification.id)) return prev;
          return [notification, ...prev];
        });
        playAlertSound('new-patient');
        // Auto-hide after 10 seconds
        setTimeout(() => {
          setDoctorNotifications(prev => prev.filter(n => n.id !== notification.id));
        }, 10000);
      }
    });

    return () => {
      clearInterval(interval);
      clearInterval(scheduleInterval);
      window.removeEventListener('saned:server-changed', handleServerChanged);
      socketRef.current?.disconnect();
    };
  }, [view]);

  useEffect(() => {
    const handleDoctorDataSync = (e: Event) => {
      const detail = (e as CustomEvent)?.detail;
      if (detail?.doctor?.isPrimary && detail?.doctor?.name) {
        const nextDocName = String(detail.doctor.name).trim();
        if (nextDocName) {
          setReceptionSettings((prev) => {
            if ((prev.clinicDoctorName || '').trim() === nextDocName) return prev;
            const next = { ...prev, clinicDoctorName: nextDocName };
            try {
              localStorage.setItem('receptionSettings', JSON.stringify(next));
            } catch {}
            return next;
          });
        }
      }
      fetchData(3, true);
    };
    window.addEventListener('clinic-doctors-data-sync', handleDoctorDataSync);
    return () => {
      window.removeEventListener('clinic-doctors-data-sync', handleDoctorDataSync);
    };
  }, []);

  useEffect(() => {
    const realDoctors = registeredDoctors.filter((d) => d && !String(d.id).startsWith('sim-'));
    if (realDoctors.length === 0) return;

    const result = reconcileClientDoctorCollections({
      doctors: realDoctors,
      patients,
      treatments,
      appointments,
    });

    if (result.changed) {
      setPatients(result.patients);
      setTreatments(result.treatments);
      setAppointments(result.appointments);
    }

    const orphanTarget = resolveOrphanedPrincipalDoctorTarget(realDoctors);
    if (orphanTarget) {
      if (
        selectedPatient &&
        !String(selectedPatient.id).startsWith('sim-') &&
        isLegacyDefaultPrincipalName(selectedPatient.doctor) &&
        (selectedPatient.doctor || '').trim() !== orphanTarget.name
      ) {
        setSelectedPatient((prev) =>
          prev &&
          !String(prev.id).startsWith('sim-') &&
          isLegacyDefaultPrincipalName(prev.doctor)
            ? { ...prev, doctor: orphanTarget.name }
            : prev
        );
      }

      if (
        receptionSettings.clinicDoctorName &&
        isLegacyDefaultPrincipalName(receptionSettings.clinicDoctorName) &&
        receptionSettings.clinicDoctorName.trim() !== orphanTarget.name
      ) {
        setReceptionSettings((prev) => {
          const next = { ...prev, clinicDoctorName: orphanTarget.name };
          try {
            localStorage.setItem('receptionSettings', JSON.stringify(next));
          } catch {}
          return next;
        });
      }

      if (doctorSelectedDoctor && isLegacyDefaultPrincipalName(doctorSelectedDoctor)) {
        setDoctorSelectedDoctor(hasMultipleDoctorsInClinic ? orphanTarget.name : null);
      }
    }
  }, [
    registeredDoctors,
    patients,
    treatments,
    appointments,
    selectedPatient,
    doctorSelectedDoctor,
    hasMultipleDoctorsInClinic,
    receptionSettings.clinicDoctorName,
    setPatients,
    setTreatments,
    setAppointments,
    setSelectedPatient,
    setReceptionSettings,
    setDoctorSelectedDoctor,
  ]);

  // Firebase Live Caller ID Saphir Cloud Subscription
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const setupFirebaseListener = () => {
      if (unsubscribe) {
        unsubscribe();
        unsubscribe = null;
      }

      const isFirebaseCallerIdEnabled = localStorage.getItem('firebase_caller_id_enabled') === 'true';
      if (!isFirebaseCallerIdEnabled) return;

      const savedConfig = localStorage.getItem('firebase_web_config');
      if (!savedConfig) return;

      try {
        const config = JSON.parse(savedConfig);
        if (!config.apiKey || !config.projectId) return;

        const app = getApps().length === 0 ? initializeApp(config) : getApp();
        const db = getFirestore(app);

        const docRef = doc(db, 'live_calls', 'current_call');
        
        unsubscribe = onSnapshot(docRef, (docSnap) => {
          if (docSnap.exists()) {
            const data = docSnap.data();
            if (data && data.phone && data.status === 'Ringing') {
              console.log("Firebase Ringing Caller Intercepted:", data.phone);
              
              const isCallerIdSettingOn = localStorage.getItem('callerIdAlertsEnabled') !== 'false';
              if (!isCallerIdSettingOn) return;

              const cleanPhone = data.phone.replace(/\D/g, '');
              let callerName: string | undefined = undefined;
              let patientId: string | undefined = undefined;

              const matchedPatient = patients.find(p => {
                if (!p.phone) return false;
                const pClean = p.phone.replace(/\D/g, '');
                return pClean.endsWith(cleanPhone.slice(-8)) || cleanPhone.endsWith(pClean.slice(-8));
              });

              if (matchedPatient) {
                callerName = matchedPatient.full_name;
                patientId = String(matchedPatient.id);
                console.log("Firebase CallerMatched Patient:", matchedPatient.full_name);
              }

              setActiveIncomingCall({
                phone: data.phone,
                callerName,
                patientId
              });

              if (nurseAudioRef.current) {
                nurseAudioRef.current.currentTime = 0;
                nurseAudioRef.current.play().catch(() => {});
              }
            } else {
              setActiveIncomingCall(null);
            }
          } else {
            setActiveIncomingCall(null);
          }
        }, (error) => {
          console.error("Firebase Firestore subscription error:", error);
        });

      } catch (err) {
        console.error("Failed to initialize client-side Firebase listener:", err);
      }
    };

    setupFirebaseListener();

    window.addEventListener('firebase-config-updated', setupFirebaseListener);

    return () => {
      if (unsubscribe) unsubscribe();
      window.removeEventListener('firebase-config-updated', setupFirebaseListener);
    };
  }, [patients]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const pId = params.get('patientId');
    const viewParam = params.get('view');
    if (viewParam === 'patient-portal' && pId) {
      setPortalPatientId(parseInt(pId));
      setView('patient-portal');
      setShowLanding(false);
    }
    if (viewParam === 'camera-bridge' && pId) {
      setPortalPatientId(parseInt(pId));
      setView('camera-bridge');
      setShowLanding(false);
    }
  }, []);

  // Sync on first doctor login
  useEffect(() => {
    if (view === "doctor" && !localStorage.getItem("initialSyncDone")) {
      syncToGoogleDrive();
      localStorage.setItem("initialSyncDone", "true");
    }
  }, [view]);

  const syncToGoogleDrive = async (isManual = false) => {
    setIsSyncingManual(isManual);
    setSyncStatus("syncing");
    setSyncError(null);

    try {
      let res: Response | null = null;
      let lastErr: any = null;
      
      // Retry up to 3 times with progressive backoff for temporary gateway / connection issues
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          res = await fetch("/api/sync", { method: "POST" });
          if (res && res.status >= 502 && res.status <= 504) {
            await new Promise(r => setTimeout(r, 1000 * attempt));
            continue;
          }
          break;
        } catch (e: any) {
          lastErr = e;
          if (attempt === 3) throw e;
          await new Promise(r => setTimeout(r, 1000 * attempt));
        }
      }

      if (!res) {
        throw lastErr || new Error("Sync connection failed");
      }

      const data = await res.json().catch(() => ({ error: "Sync connection error" }));
      
      if (!res.ok) {
        if (data.code === 'CONFIG_MISSING') {
          setSyncError(lang === 'en' ? "Sync not enabled: Please set up a Google account in Settings." : "Synchronisation non configurée : Veuillez configurer le compte Google dans les paramètres.");
          setSyncStatus("error");
          return;
        }
        throw new Error(data.error || "Sync failed");
      }

      setSyncStatus("success");
      const now = new Date().toLocaleString(lang === "ar" ? "ar-DZ" : "fr-FR");
      setLastSyncTime(now);
      localStorage.setItem("lastSyncTime", now);
      setTimeout(() => setSyncStatus("idle"), 5000);
    } catch (err: any) {
      console.warn("Sync warning (handled gracefully):", err.message || err);
      setSyncStatus("error");
      setSyncError(err.message || "Sync failed");
      if (isManual) {
        setError(t.syncError + ": " + (err.message || "Sync connection error"));
      }
    }
  };

  const syncPatientToGoogle = async (patientToSync: any) => {
    try {
      const settingsStr = localStorage.getItem('google_sync_settings');
      if (!settingsStr) return;
      const settings = JSON.parse(settingsStr);
      if (!settings.syncEnabled) return;
      
      // Check token validation and expiration
      if (!settings.accessToken || (settings.tokenExpiry && Date.now() > settings.tokenExpiry)) {
        console.log("Token Google non présent ou expiré. Synchronisation des contacts ignorée.");
        return;
      }
      
      const mappingsStr = localStorage.getItem('google_contact_mappings') || '{}';
      const mappings = JSON.parse(mappingsStr);
      
      const headers = {
        'Authorization': `Bearer ${settings.accessToken}`,
        'Content-Type': 'application/json'
      };
      
      const resourceName = mappings[patientToSync.id];
      const apiKeySuffix = settings.apiKey ? `&key=${settings.apiKey}` : '';
      
      if (resourceName) {
        try {
          const getRes = await fetch(
            `https://people.googleapis.com/v1/${resourceName}?personFields=names,phoneNumbers,metadata${apiKeySuffix}`,
            { headers }
          );
          if (getRes.ok) {
            const currentContact = await getRes.json();
            const etag = currentContact.etag;
            
            const updateRes = await fetch(
              `https://people.googleapis.com/v1/${resourceName}:updateContact?updatePersonFields=names,phoneNumbers${apiKeySuffix}`,
              {
                method: 'PATCH',
                headers,
                body: JSON.stringify({
                  etag,
                  names: [{ givenName: patientToSync.full_name }],
                  phoneNumbers: [{ value: patientToSync.phone || '', type: 'mobile' }]
                })
              }
            );
            if (updateRes.ok) {
              console.log(`Successfully updated contact for patient ${patientToSync.full_name}`);
              return;
            }
          }
        } catch (e) {
          console.error("Error updating contact, trying to recreate", e);
        }
      }
      
      // Create new contact
      const createRes = await fetch(
        `https://people.googleapis.com/v1/people:createContact?key=${settings.apiKey || ''}`,
        {
          method: 'POST',
          headers,
          body: JSON.stringify({
            names: [{ givenName: patientToSync.full_name }],
            phoneNumbers: [{ value: patientToSync.phone || '', type: 'mobile' }]
          })
        }
      );
      if (createRes.ok) {
        const createdContact = await createRes.json();
        const newResourceName = createdContact.resourceName;
        if (newResourceName) {
          mappings[patientToSync.id] = newResourceName;
          localStorage.setItem('google_contact_mappings', JSON.stringify(mappings));
          console.log(`Successfully synced patient ${patientToSync.full_name} to Google Contacts`);
        }
      }
    } catch (err) {
      console.error("Error synchronizing contact to Google Contacts:", err);
    }
  };

  useEffect(() => {
    if (view === 'nurse' || view === 'doctor') {
      fetchNurseTasks();
    }
  }, [view]);

  const fetchNurseTasks = async (retries = 3) => {
    if (view !== 'nurse' && view !== 'doctor') return;
    try {
      const res = await fetch(`/api/nurse-tasks`);
      if (res.ok) {
        const data = await res.json();
        const pendingAndToday = data.filter((t: any) => {
          if (!t.created_at) return t.status === 'pending';
          const d = new Date(t.created_at);
          if (isNaN(d.getTime())) return t.status === 'pending';
          return t.status === 'pending' || (d.toDateString() === new Date().toDateString());
        });

        setNurseTasks(pendingAndToday.sort((a: any, b: any) => {
          const da = new Date(a.created_at);
          const db = new Date(b.created_at);
          const ta = isNaN(da.getTime()) ? 0 : da.getTime();
          const tb = isNaN(db.getTime()) ? 0 : db.getTime();
          return tb - ta;
        }));

        // Set active notifications for unacknowledged pending tasks
        if (view === 'nurse') {
          setTaskNotifications(prev => {
            const unacknowledged = data.filter((t: any) => t.status === 'pending' && (!t.is_acknowledged || t.is_acknowledged === 0));
            // Keep existing ones that are still unacknowledged, add new ones
            const existingIds = new Set(prev.map(n => n.id));
            const newNotifications = [...prev];
            unacknowledged.forEach((t: any) => {
              if (!existingIds.has(t.id)) {
                newNotifications.push(t);
              }
            });
            return newNotifications.filter(n => unacknowledged.some((t: any) => t.id === n.id));
          });
        }
      } else if (retries > 0) {
        setTimeout(() => fetchNurseTasks(retries - 1), 5000);
      }
    } catch (e: any) {
      if (retries > 0) {
        setTimeout(() => fetchNurseTasks(retries - 1), 5000);
      }
    }
  };

  const handleSendCall = async () => {
    if (!selectedPatient) return;
    if (!selectedPatient.phone) {
      setCallError(lang === 'en' ? 'The patient does not have a phone number in their file' : 'Le patient n\'a pas de numéro de téléphone');
      return;
    }

    setIsSendingCall(true);
    setCallError(null);
    try {
      const res = await fetch("/api/calls", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: selectedPatient.id,
          patient_name: selectedPatient.full_name,
          phone_number: selectedPatient.phone,
          message: callMessage
        })
      });

      if (res.ok) {
        setIsCallModalOpen(false);
        setCallMessage("");
      }
    } catch (e) {
      console.error("Failed to send call:", e);
    } finally {
      setIsSendingCall(false);
    }
  };

  const handleCompleteTask = async (id: number, paid?: number) => {
    try {
      const res = await fetch(`/api/nurse-tasks/${id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: 'completed', paid })
      });
      if (res.ok) {
        const { task } = await res.json();
        setNurseTasks(prev => prev.map(t => t.id === id ? task : t));
        setTaskNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (e) {
      console.error("Failed to complete task:", e);
    }
  };

  const handleAcknowledgeTask = async (id: number) => {
    try {
      const res = await fetch(`/api/nurse-tasks/${id}/acknowledge`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" }
      });
      if (res.ok) {
        setTaskNotifications(prev => prev.filter(n => n.id !== id));
      }
    } catch (e) {
      console.error("Failed to acknowledge task:", e);
    }
  };

  const _recordDailyLog = async (patientId: number | null, patientName: string, action: string, details: string) => {
    try {
      await fetch("/api/daily-log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          patient_name: patientName,
          action,
          details
        })
      });
    } catch (e) {
      console.error("Failed to record daily log:", e);
    }
  };

  // Auto-dismiss ticker alerts
  useEffect(() => {
    if (tickerAlerts.length > 0) {
      const duration = parseInt(receptionSettings.tickerDuration || "10") * 1000;
      const timer = setTimeout(() => {
        setTickerAlerts([]);
      }, duration);
      return () => clearTimeout(timer);
    }
  }, [tickerAlerts, receptionSettings.tickerDuration]);

  const playEmergencyAlarm = () => {
    if (!emergencyAudioRef.current) {
      // Using a continuous siren/alarm sound
      emergencyAudioRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/951/951-preview.mp3");
      emergencyAudioRef.current.loop = true;
    }
    emergencyAudioRef.current.play().catch(e => {
      if (e.name === "NotAllowedError") {
        console.warn("Autoplay blocked: user hasn't interacted with document yet.");
      } else {
        console.warn("Audio play failed:", e);
      }
    });
  };

  const stopEmergencyAlarm = () => {
    if (emergencyAudioRef.current) {
      emergencyAudioRef.current.pause();
      emergencyAudioRef.current.currentTime = 0;
    }
    setActiveEmergency(null);
  };

  const sendEmergencyCall = () => {
    if (!emergencyMessage.trim()) return;
    socketRef.current?.emit("emergency-call", { message: emergencyMessage });
    setEmergencyMessage("");
    setShowEmergencySuccess(true);
    setTimeout(() => {
      setShowEmergencySuccess(false);
    }, 10000);
  };

  const checkConnectivity = async () => {
    try {
      const res = await fetch(`/api/check-internet`);
      if (res.ok) {
        const data = await res.json();
        setIsOnline(data.online);
      } else {
        setIsOnline(false);
      }
    } catch {
      setIsOnline(false);
    }
  };

  const handleAddAppointment = async (app: Appointment) => {
    // Prevent multiple appointments for same patient on same day
    if (app.patientId) {
      const hasExistingOnDay = appointments.some(a => 
        String(a.patientId) === String(app.patientId) && 
        a.date === app.date && 
        a.status !== 'cancelled'
      );
      if (hasExistingOnDay) {
        alert(lang === 'ar' ? 'هذا المريض لديه موعد بالفعل في هذا اليوم' : 'Ce patient a déjà un rendez-vous ce jour-là');
        return;
      }
    }

    // Add locally immediately for responsiveness
    const nowIso = new Date().toISOString();
    const optimisticApp: Appointment = { ...app, created_at: app.created_at || nowIso };
    setAppointments(prev => [...prev, optimisticApp]);

    // If the patient was abandoned from today's waiting room and is now booked an RDV,
    // immediately clear today's abandoned flag and transition status to appointment_today/future
    if (app.patientId && app.status !== 'cancelled') {
      const todayLocal = logic.toLocalISO(new Date());
      const apptDateNorm = typeof app.date === 'string' ? app.date.trim().substring(0, 10) : '';
      const transitionPatient = (p: Patient): Patient => {
        if (String(p.id) !== String(app.patientId)) return p;
        const pAny = p as any;
        const isAbandonedToday = logic.isPatientAbandonedOnDate(p, todayLocal, todayLocal);
        if (pAny.status !== 'abandoned' && !isAbandonedToday) return p;
        const nextAbandonedDates = logic.getPatientAbandonedDates(p).filter(d => d !== todayLocal);
        const nextAbandonedAt = pAny.abandoned_at && logic.matchesDate(pAny.abandoned_at, todayLocal) ? undefined : pAny.abandoned_at;
        const nextStatus = pAny.status === 'abandoned'
          ? (apptDateNorm && apptDateNorm > todayLocal ? 'appointment_future' : 'appointment_today')
          : p.status;
        return {
          ...p,
          status: nextStatus as any,
          abandonedDates: nextAbandonedDates,
          abandoned_dates: nextAbandonedDates,
          abandoned_at: nextAbandonedAt,
          ...(pAny.status === 'abandoned' && apptDateNorm ? { appointment_date: apptDateNorm, appointment_time: app.time || p.appointment_time } : {})
        } as Patient;
      };
      setPatients(prev => prev.map(transitionPatient));
      setSelectedPatient(prev => (prev ? transitionPatient(prev) : prev));
    }
    if (String(app.id).startsWith('sim-') || String(app.patientId).startsWith('sim-')) {
      setSuccessToast({
        show: true,
        message: lang === 'en' ? 'Appointment added successfully' : 'Rendez-vous ajouté avec succès',
        type: 'success'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }
    
    try {
      const res = await fetch(`/api/appointments`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-Sender-Role": view 
        },
        body: JSON.stringify(app)
      });
      if (res.ok) {
        // Still fetch to ensure server sync and get real IDs etc
        fetchData();
        // Just fetch patient data, don't close calendar
        if (app.patientId) {
          if (calendarOrigin === 'dashboard') {
            setSelectedPatient(null);
          } else {
            fetchPatientData(app.patientId);
          }
        } else if (calendarOrigin === 'dashboard') {
          setSelectedPatient(null);
        }
        
        setSuccessToast({ 
          show: true, 
          message: lang === 'en' ? 'Appointment added successfully' : 'Rendez-vous ajouté avec succès',
          type: 'success'
        });

        // Log activity
        storage.logActivity({
          patient_id: app.patientId,
          patient_name: app.patientName,
          action: 'ADD_APPOINTMENT',
          details: `Rendez-vous le ${app.date} à ${app.time}`
        });

        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      } else {
        // Rollback on failure
        setAppointments(prev => prev.filter(a => a.id !== app.id));
        throw new Error("Failed to save to server");
      }
    } catch (error) {
      console.error("Failed to add appointment:", error);
      // Rollback on failure
      setAppointments(prev => prev.filter(a => a.id !== app.id));
      alert(lang === 'en' ? 'Failed to add appointment. Please check your connection.' : 'Échec de l\'ajout du RDV. Veuillez vérifier la connexion.');
    }
  };

  const handleUpdateAppointment = async (app: Appointment) => {
    // Prevent multiple appointments for same patient on same day
    if (app.patientId) {
      const hasExistingOnDay = appointments.some(a => 
        String(a.id) !== String(app.id) &&
        String(a.patientId) === String(app.patientId) && 
        a.date === app.date && 
        a.status !== 'cancelled'
      );
      if (hasExistingOnDay) {
        alert(lang === 'ar' ? 'هذا المريض لديه موعد بالفعل في هذا اليوم' : 'Ce patient a déjà un rendez-vous ce jour-là');
        return;
      }
    }

    // Mise à jour optimiste immédiate pour que le rendez-vous ne saute ni ne revienne en arrière
    const previousAppointments = appointments;
    const updatedAppointments = appointments.map(a => String(a.id) === String(app.id) ? { ...a, ...app } : a);
    setAppointments(updatedAppointments);
    if (app.patientId) {
      const patientActiveApps = updatedAppointments
        .filter(a => String(a.patientId) === String(app.patientId) && a.status !== 'cancelled')
        .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
      const nextApp =
        patientActiveApps.find(a => (a.date || '').slice(0, 10) >= todayStr) ||
        patientActiveApps[patientActiveApps.length - 1] ||
        null;
      setPatients(prev => prev.map(p => {
        if (String(p.id) !== String(app.patientId)) return p;
        if (!nextApp) {
          return {
            ...p,
            status: (p.status === 'appointment_today' || p.status === 'appointment_future') ? null : p.status,
            appointment_date: null,
            appointment_time: null,
            appointment_status: null,
          };
        }
        const nextDateNorm = String(nextApp.date || '').slice(0, 10);
        const nextStatus = nextDateNorm === todayStr ? 'appointment_today' : 'appointment_future';
        const nextApptStatus: Patient['appointment_status'] =
          nextApp.status === 'confirmed' || nextApp.status === 'cancelled'
            ? nextApp.status
            : p.appointment_status;
        return {
          ...p,
          appointment_date: nextApp.date,
          appointment_time: nextApp.time,
          appointment_status: nextApptStatus,
          status: (p.status === 'appointment_today' || p.status === 'appointment_future') ? nextStatus : p.status,
        };
      }));
    }
    if (String(app.id).startsWith('sim-') || String(app.patientId).startsWith('sim-')) {
      setIsMovingAppointment(false);
      setHighlightedAppointmentId(null);
      setSuccessToast({
        show: true,
        message: lang === 'en' ? 'Appointment updated successfully' : 'Rendez-vous mis à jour avec succès',
        type: 'success'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }

    try {
      const res = await fetch(`/api/appointments/${app.id}`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          "X-Sender-Role": view
        },
        body: JSON.stringify(app)
      });
      if (res.ok) {
        await fetchData();

        // Log activity
        storage.logActivity({
          patient_id: app.patientId,
          patient_name: app.patientName,
          action: 'UPDATE_APPOINTMENT',
          details: `Rendez-vous modifié au ${app.date} à ${app.time}`
        });

        // Just fetch patient data, don't close calendar
        if (app.patientId) {
          fetchPatientData(app.patientId);
        }
        
        // Reset move state
        setIsMovingAppointment(false);
        setHighlightedAppointmentId(null);
        
        setSuccessToast({ 
          show: true, 
          message: lang === 'en' ? 'Appointment updated successfully' : 'Rendez-vous mis à jour avec succès',
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      } else {
        const err = await res.json();
        console.error("[App] Failed to update appointment:", err);
        setAppointments(previousAppointments);
      }
    } catch (error) {
      console.error("[App] Failed to update appointment:", error);
      setAppointments(previousAppointments);
    }
  };

   const handleDeleteAppointment = async (id: string) => {
     if (!id) return;

     // Optimistic update
     const appToDelete = appointments.find(a => String(a.id) === String(id));
     setAppointments(prev => prev.filter(a => String(a.id) !== String(id)));

     if (appToDelete?.patientId) {
       const remaining = appointments
         .filter(a => String(a.patientId) === String(appToDelete.patientId) && String(a.id) !== String(id) && a.status !== 'cancelled')
         .sort((a, b) => (a.date || '').localeCompare(b.date || '') || (a.time || '').localeCompare(b.time || ''));
       const nextApp =
         remaining.find(a => (a.date || '').slice(0, 10) >= todayStr) ||
         remaining[remaining.length - 1] ||
         null;
       setPatients(prev => prev.map(p => {
         if (String(p.id) !== String(appToDelete.patientId)) return p;
         if (!nextApp) {
           return {
             ...p,
             status: (p.status === 'appointment_today' || p.status === 'appointment_future') ? null : p.status,
             appointment_date: null,
             appointment_time: null,
             appointment_status: null
           };
         }
         const nextDateNorm = String(nextApp.date || '').slice(0, 10);
         const nextStatus = nextDateNorm === todayStr ? 'appointment_today' : 'appointment_future';
         const nextApptStatus: Patient['appointment_status'] =
           nextApp.status === 'confirmed' || nextApp.status === 'cancelled'
             ? nextApp.status
             : null;
         return {
           ...p,
           status: (p.status === 'appointment_today' || p.status === 'appointment_future') ? nextStatus : p.status,
           appointment_date: nextApp.date,
           appointment_time: nextApp.time,
           appointment_status: nextApptStatus,
         };
       }));
     }

     if (String(id).startsWith('appointment-') || String(id).startsWith('sim-') || (appToDelete && String(appToDelete.patientId).startsWith('sim-'))) {
       return;
     }

     try {
       const res = await fetch(`/api/appointments/${id}`, {
         method: "DELETE",
         headers: { "X-Sender-Role": view }
       });
       if (res.ok) {
         fetchData();
       } else {
         const err = await res.json();
         console.error("[App] Failed to delete appointment:", err);
         // Rollback if failed
         if (appToDelete) {
           setAppointments(prev => [...prev, appToDelete]);
         }
         alert(lang === 'en' ? 'Failed to delete appointment' : 'Échec de la suppression du rendez-vous');
       }
     } catch (error) {
       console.error("[App] Failed to delete appointment:", error);
       if (appToDelete) {
         setAppointments(prev => [...prev, appToDelete]);
       }
     }
   };

  const isFetchingRef = useRef(false);
  const lastFetchTimeRef = useRef(0);
  const lastLocalToothStatesUpdateRef = useRef<
    Record<string, { toothStates: Record<string, any>; ts: number }>
  >({});

  const fetchData = async (retries = 10, force = false) => {
    const NOW = Date.now();
    // Debounce: ignore calls within 1 second of each other unless it's a retry or force
    if (!force && (isFetchingRef.current || (NOW - lastFetchTimeRef.current < 1000 && retries === 10))) {
      return;
    }
    
    isFetchingRef.current = true;
    lastFetchTimeRef.current = NOW;
    
    // Quick server check
    fetch('/api/health').catch(e => console.warn("Health check missed:", e.message));

    // Helper for fetch with timeout and silent retry
    const fetchWithTimeout = async (url: string, options: any = {}, timeout = 60000, maxRetries = 5, delay = 2000) => {
      let lastError: any = null;
      for (let attempt = 1; attempt <= maxRetries; attempt++) {
        const controller = new AbortController();
        const id = setTimeout(() => controller.abort(), timeout);
        
        try {
          const response = await fetch(url, {
            ...options,
            signal: controller.signal
          });
          clearTimeout(id);
          
          // Retry on gateway errors (e.g. 502, 503, 504)
          if (response.status >= 502 && response.status <= 504 && attempt < maxRetries) {
            console.warn(`[DEBUG] Gateway error ${response.status} for ${url} on attempt ${attempt}. Retrying...`);
            await new Promise(resolve => setTimeout(resolve, delay * attempt));
            continue;
          }
          
          return response;
        } catch (e: any) {
          clearTimeout(id);
          lastError = e;
          
          // Silent retry for connection failures
          if (attempt < maxRetries) {
            console.warn(`[DEBUG] Connection failure for ${url} on attempt ${attempt}. Retrying in ${delay * attempt}ms...`);
            await new Promise(resolve => setTimeout(resolve, delay * attempt));
            continue;
          }
          
          if (e.name === 'AbortError') {
            console.warn(`[DEBUG] Fetch timeout for ${url} after ${timeout}ms`);
            throw new Error(`Fetch timeout for ${url}`);
          }
          
          if (e.message === 'Failed to fetch' || e.name === 'TypeError') {
            const isOnline = window.navigator.onLine;
            console.warn(`[DEBUG] Connection info (Failed to fetch) for ${url}. Online: ${isOnline}. Protocol: ${window.location.protocol}, Host: ${window.location.host}, Origin: ${window.location.origin}`);
            
            if (!isOnline) {
               setSuccessToast({ show: true, message: lang === 'en' ? 'No internet connection' : 'Pas de connexion Internet', type: 'error' });
            }
          }
        }
      }
      throw lastError || new Error(`Failed to fetch ${url} after ${maxRetries} attempts`);
    };

    try {
      let hasCriticalError = false;
      // 1. Fetch patients (CRITICAL)
      let patientsData = [];
      try {
        // Increase timeout for patients fetch specifically as it might be heavy
        const patientsRes = await fetchWithTimeout(`/api/patients?t=${NOW}`, {}, 90000);
        if (patientsRes.ok) {
          const rawPatientsData = await patientsRes.json();
          patientsData = Array.from(
            new Map((Array.isArray(rawPatientsData) ? rawPatientsData : []).map((p: any) => [String(p.id), p])).values()
          );
          const mergedPatientsData = patientsData.map((p: any) => {
            const localEntry = lastLocalToothStatesUpdateRef.current[String(p.id)];
            if (localEntry && localEntry.ts >= NOW - 2500) {
              return { ...p, toothStates: localEntry.toothStates };
            }
            return p;
          });
          setPatients(prev => {
            const isSim = localStorage.getItem('clinic_simulation_active') === 'true' && localStorage.getItem('clinic_simulator_deleted') !== 'true';
            const simItems = isSim ? prev.filter(p => String(p.id).startsWith('sim-')) : [];
            const serverIds = new Set(mergedPatientsData.map((p: any) => String(p.id)));
            return [...mergedPatientsData, ...simItems.filter(p => !serverIds.has(String(p.id)))];
          });
          
          setSelectedPatient(prev => {
            if (!prev) return null;
            if (String(prev.id).startsWith('sim-')) return prev;
            const updated = mergedPatientsData.find((p: Patient) => String(p.id) === String(prev.id));
            return updated || prev;
          });
        } else {
          const errorText = await patientsRes.text().catch(() => "N/A");
          console.warn(`Failed to fetch patients. Status: ${patientsRes.status}, Body: ${errorText}`);
          hasCriticalError = true;
        }
      } catch (e: any) {
        console.warn(`Network error fetching patients:`, e.message || e);
        hasCriticalError = true;
      }

      // 2. Fetch appointments
      try {
        const appointmentsRes = await fetchWithTimeout(`/api/appointments?t=${NOW}`);
        if (appointmentsRes.ok) {
          const appointmentsData = await appointmentsRes.json();
          const uniqueAppointments = Array.from(new Map(appointmentsData.map((a: any) => [String(a.id), a])).values()) as Appointment[];
          setAppointments(prev => {
            const isSim = localStorage.getItem('clinic_simulation_active') === 'true' && localStorage.getItem('clinic_simulator_deleted') !== 'true';
            const simItems = isSim ? prev.filter(a => String(a.id).startsWith('sim-')) : [];
            const serverIds = new Set(uniqueAppointments.map(a => String(a.id)));
            return [...uniqueAppointments, ...simItems.filter(a => !serverIds.has(String(a.id)))];
          });
        }
      } catch (e: any) {
        console.warn("Non-critical error fetching appointments:", e.message);
      }

      // 3. Fetch treatments
      try {
        await fetchTreatments(NOW);
      } catch (e: any) {
        console.warn("Non-critical error fetching treatments:", e.message);
      }

      // 3b. Fetch laboratories
      try {
        await fetchLaboratories(NOW);
      } catch (e: any) {
        console.warn("Non-critical error fetching laboratories:", e.message);
      }

      // 4. Fetch stats
      try {
        const statsRes = await fetchWithTimeout(`/api/stats?t=${NOW}`);
        if (statsRes.ok) {
          const statsData = await statsRes.json();
          setStats(statsData);
        }
      } catch (e: any) {
        console.warn("Non-critical error fetching stats:", e.message);
      }

      // 5. Fetch nurse tasks
      fetchNurseTasks();

      // UI Feedback
      if (hasCriticalError) {
        if (retries > 0) {
          setTimeout(() => {
            isFetchingRef.current = false;
            fetchData(retries - 1);
          }, 3000);
        } else {
          setError(lang === 'en' ? "Failed to load data - check server connection" : "Échec du chargement des données - Vérifiez votre connexion au serveur");
        }
      } else {
        setError(null);
      }
    } catch (err: any) {
      console.error("fetchData overall error:", err);
      if (retries > 0) {
        setTimeout(() => {
          isFetchingRef.current = false;
          fetchData(retries - 1);
        }, 3000);
      }
    } finally {
      isFetchingRef.current = false;
    }
  };

  useEffect(() => {
    let lastDate = getLocalDateString();
    let hasClearedAt2359 = false;

    const interval = setInterval(() => {
      const now = new Date();
      const newToday = getLocalDateString(now);
      const hours = now.getHours();
      const minutes = now.getMinutes();

      // At 23:59: Automatically clear the waiting room for the new day
      if (hours === 23 && minutes === 59 && !hasClearedAt2359) {
        hasClearedAt2359 = true;
        fetch('/api/waiting-room/clear-daily', { method: 'POST' }).catch(() => {});
        fetchData();
      }

      if (hours !== 23 || minutes !== 59) {
        hasClearedAt2359 = false;
      }

      // If midnight passed and date changed
      if (newToday !== lastDate) {
        lastDate = newToday;
        setCurrentDateState({
          todayStr: newToday,
          tomorrowStr: getLocalDateString(new Date(now.getTime() + 86400000))
        });
        fetchData();
      }
    }, 15000);

    return () => clearInterval(interval);
  }, []);

  // Separate settings fetch to avoid overwriting local changes during data refreshes
  const fetchSettings = async (retries = 5) => {
    try {
      const settingsRes = await fetch(`/api/settings`);
      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData && typeof settingsData === 'object' && Object.keys(settingsData).length > 0) {
          // Parse interfaceConfig if it's a string
          let parsedInterfaceConfig = settingsData.interfaceConfig;
          if (typeof parsedInterfaceConfig === 'string') {
            try {
              parsedInterfaceConfig = JSON.parse(parsedInterfaceConfig);
            } catch (e) {
              parsedInterfaceConfig = {};
            }
          }

          let parsedAudioSettings = settingsData.audioSettings;
          if (typeof parsedAudioSettings === 'string') {
            try {
              parsedAudioSettings = JSON.parse(parsedAudioSettings);
            } catch (e) {
              parsedAudioSettings = undefined;
            }
          }

          if (settingsData.clinicReminders !== undefined) {
            let parsedReminders = settingsData.clinicReminders;
            if (typeof parsedReminders === 'string') {
              try {
                parsedReminders = JSON.parse(parsedReminders);
              } catch {
                parsedReminders = undefined;
              }
            }
            if (Array.isArray(parsedReminders)) {
              setClinicReminders(parsedReminders);
              try {
                localStorage.setItem('clinic_reminders_v1', JSON.stringify(parsedReminders));
              } catch {}
            }
          }

          setReceptionSettings(prev => {
            const hasExplicitServerTheme = Boolean(parsedInterfaceConfig?.doctor?.appColorTheme);
            const resolvedPrimaryColor =
              !hasExplicitServerTheme && settingsData.primaryColor === '#3b82f6'
                ? prev.primaryColor
                : (settingsData.primaryColor ?? prev.primaryColor);
            return {
              ...prev,
              ...settingsData,
              primaryColor: resolvedPrimaryColor,
              audioSettings: {
                enablePatientCall: true,
                enableDebtAlert: true,
                enableDiseaseAlert: true,
                enableSystemAlerts: true,
                ...(prev.audioSettings || {}),
                ...(parsedAudioSettings || {}),
              },
              interfaceConfig: {
                ...prev.interfaceConfig,
                ...(parsedInterfaceConfig || {}),
                nurse: { ...(prev.interfaceConfig?.nurse || {}), ...(parsedInterfaceConfig?.nurse || {}) },
                doctor: { ...(prev.interfaceConfig?.doctor || {}), ...(parsedInterfaceConfig?.doctor || {}) },
                patient: { ...(prev.interfaceConfig?.patient || {}), ...(parsedInterfaceConfig?.patient || {}) },
                waitingRoom: {
                  ...(prev.interfaceConfig?.waitingRoom || {}),
                  ...(parsedInterfaceConfig?.waitingRoom || {}),
                  motifRingColors: {
                    ...(prev.interfaceConfig?.waitingRoom?.motifRingColors || {}),
                    ...(parsedInterfaceConfig?.waitingRoom?.motifRingColors || {}),
                  },
                  ...(Array.isArray(parsedInterfaceConfig?.waitingRoom?.motifSpecialties)
                    ? { motifSpecialties: parsedInterfaceConfig.waitingRoom.motifSpecialties }
                    : {}),
                  ...(Array.isArray(parsedInterfaceConfig?.waitingRoom?.motifOptions)
                    ? { motifOptions: parsedInterfaceConfig.waitingRoom.motifOptions }
                    : {}),
                }
              }
            };
          });

          if (parsedInterfaceConfig?.waitingRoom?.quickCategoryActs) {
            try {
              localStorage.setItem(
                "customQuickCategoryActs_v1",
                JSON.stringify(parsedInterfaceConfig.waitingRoom.quickCategoryActs)
              );
              window.dispatchEvent(new Event("quick-acts-updated"));
            } catch (_) {}
          }
          if (parsedInterfaceConfig?.waitingRoom?.quickMotifs) {
            try {
              localStorage.setItem(
                "customQuickMotifs_v1",
                JSON.stringify(parsedInterfaceConfig.waitingRoom.quickMotifs)
              );
              window.dispatchEvent(new Event("quick-acts-updated"));
            } catch (_) {}
          }

          if (settingsData.paymentMode) {
            setPaymentMode(settingsData.paymentMode as any);
          }

          if (settingsData.simulatorInstallEpoch !== undefined && settingsData.simulatorInstallEpoch !== null) {
            const serverEpoch = String(settingsData.simulatorInstallEpoch);
            const localEpoch = localStorage.getItem("clinic_sim_install_epoch");
            if (localEpoch !== serverEpoch) {
              localStorage.setItem("clinic_sim_install_epoch", serverEpoch);
              if (settingsData.simulatorDeleted === false || settingsData.simulatorDeleted === "false") {
                localStorage.removeItem("clinic_simulator_deleted");
                setIsSimulatorDeleted(false);
              }
            }
          }
        }
      } else if (retries > 0) {
        setTimeout(() => fetchSettings(retries - 1), 3000);
      }
    } catch (e) {
      if (retries > 0) {
        setTimeout(() => fetchSettings(retries - 1), 3000);
      }
    }
  };

  const _saveReceptionSettings = async () => {
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(receptionSettings)
      });
      if (!res.ok) throw new Error("Failed to save settings");
      setIsReceptionSettingsOpen(false);
      setSuccessToast({ show: true, message: lang === 'en' ? "Settings saved" : "Paramètres enregistrés" });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    } catch (err) {
      console.error("Failed to save settings", err);
      setError("Échec de l'enregistrement");
    }
  };

  const handleUpdatePatientPhone = async (id: string, phone: string) => {
    if (String(id).startsWith('sim-')) {
      setPatients(prev => prev.map(p => String(p.id) === String(id) ? { ...p, phone } : p));
      setSuccessToast({ show: true, message: "Numéro de téléphone mis à jour" });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }
    try {
      const res = await fetch(`/api/patients/${id}/phone`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone })
      });
      if (res.ok) {
        setPatients(prev => prev.map(p => String(p.id) === String(id) ? { ...p, phone } : p));
        setSuccessToast({ show: true, message: lang === 'en' ? "Phone number updated" : "Numéro de téléphone mis à jour" });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (error) {
      console.error("Failed to update phone:", error);
    }
  };

  const handleUpdatePatientReason = async (
    id: string,
    reason: string,
    options?: { appointmentId?: string; date?: string }
  ) => {
    const cleanReason = reason.trim();
    const targetDate = options?.date;
    const appointmentId = options?.appointmentId;

    setAppointments(prev => prev.map(a => {
      const matchById = appointmentId && String(a.id) === String(appointmentId);
      const matchByPatientAndDate = String(a.patientId) === String(id) && targetDate && a.date === targetDate;
      if (matchById || matchByPatientAndDate) {
        return { ...a, reason: cleanReason };
      }
      return a;
    }));

    setPatients(prev => prev.map(p => {
      if (String(p.id) === String(id) || String((p as any).patient_id) === String(id)) {
        if (!targetDate || targetDate === todayStr || p.appointment_date === targetDate) {
          return { ...p, reason: cleanReason };
        }
      }
      return p;
    }));

    setSelectedPatient(prev => {
      if (prev && String(prev.id) === String(id)) {
        if (!targetDate || targetDate === todayStr || prev.appointment_date === targetDate) {
          return { ...prev, reason: cleanReason };
        }
      }
      return prev;
    });

    if (String(id).startsWith('sim-') || (appointmentId && String(appointmentId).startsWith('sim-'))) {
      setSuccessToast({ show: true, message: "Motif de consultation mis à jour", type: 'success' });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }

    try {
      const res = await fetch(`/api/patients/${id}/reason`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: cleanReason,
          date: targetDate,
          appointment_id: appointmentId
        })
      });
      if (res.ok) {
        setSuccessToast({ show: true, message: "Motif de consultation mis à jour", type: 'success' });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (error) {
      console.error("Failed to update reason:", error);
    }
  };

  const handleUpdateAppointmentStatus = async (
    id: string, 
    status: 'confirmed' | 'postponed' | 'cancelled' | null,
    date?: string,
    appointmentId?: string
  ) => {
    try {
      const targetDate = date || (doctorActiveFilter === 'tomorrow' ? tomorrowStr : todayStr);

      // 1. Optimistic update for appointments array
      setAppointments(prev => prev.map(a => {
        const matchById = appointmentId && String(a.id) === String(appointmentId);
        const matchByPatientAndDate = String(a.patientId) === String(id) && (!targetDate || a.date === targetDate);
        if (matchById || matchByPatientAndDate) {
          return { ...a, status: status === 'cancelled' ? 'cancelled' : (status === 'confirmed' ? 'confirmed' : 'scheduled') };
        }
        return a;
      }));

      // 2. Optimistic update for patients array:
      // Only update if targetDate matches patient's appointment_date or targetDate is today
      setPatients(prev => prev.map(p => {
        if (String(p.id) === String(id) || String((p as any).patient_id) === String(id)) {
          if (p.appointment_date) {
            if (p.appointment_date === targetDate) {
              return { ...p, appointment_status: status || undefined };
            }
            return p;
          }
          if (targetDate === todayStr) {
            return { ...p, appointment_status: status || undefined };
          }
        }
        return p;
      }));

      if (String(id).startsWith('sim-') || (appointmentId && String(appointmentId).startsWith('sim-'))) {
        setSuccessToast({ 
          show: true, 
          message: status === 'confirmed' 
            ? "Rendez-vous confirmé" 
            : status === 'cancelled' 
            ? "Rendez-vous annulé" 
            : "Statut réinitialisé (Non confirmé)",
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
        return;
      }

      const res = await fetch(`/api/patients/${id}/appointment-status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          appointment_status: status,
          date: targetDate,
          appointment_id: appointmentId
        })
      });
      if (res.ok) {
        setSuccessToast({ 
          show: true, 
          message: status === 'confirmed' 
            ? "Rendez-vous confirmé" 
            : status === 'cancelled' 
            ? "Rendez-vous annulé" 
            : "Statut réinitialisé (Non confirmé)",
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (error) {
      console.error('Failed to update appointment status', error);
    }
  };

  const registrationSearchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleNameChange = async (name: string) => {
    setFormData(prev => ({ ...prev, full_name: name }));
    setAppointmentAlert(null);
    
    if (registrationSearchTimeoutRef.current) {
      clearTimeout(registrationSearchTimeoutRef.current);
    }

    if (name.length > 1) {
      registrationSearchTimeoutRef.current = setTimeout(async () => {
        try {
          const data = await storage.searchPatients(name);
          setSuggestions(data || []);
          setShowSuggestions(!!data && data.length > 0);
        } catch (error) {
          console.error("Search failed in handleNameChange:", error);
          setSuggestions([]);
          setShowSuggestions(false);
        }
      }, 300);
    } else {
      setSuggestions([]);
      setShowSuggestions(false);
    }
  };

  const _nurseSearchResults = nurseSearchQuery.length > 1 
    ? filteredNurseHeaderPatients 
    : [];

  const selectPatient = (patient: any) => {
    // Parse medical alerts if it's a JSON string from DB
    let alerts = "";
    const rawAlerts = patient.medicalAlerts || patient.medical_alerts;
    if (rawAlerts) {
      if (Array.isArray(rawAlerts)) {
        alerts = rawAlerts.join(', ');
      } else if (typeof rawAlerts === 'string') {
        try {
          const parsed = JSON.parse(rawAlerts);
          alerts = Array.isArray(parsed) ? parsed.join(', ') : rawAlerts;
        } catch (e) {
          alerts = rawAlerts;
        }
      }
    }

    const rawName = (patient.full_name || "").trim();
    const nameParts = rawName.split(/\s+/);
    const lastName = nameParts[0] || "";
    const firstName = nameParts.slice(1).join(" ") || "";

    setFormData({
      ...formData,
      id: patient.id || null,
      status: patient.status || null,
      full_name: rawName,
      firstName: patient.firstName || firstName,
      lastName: patient.lastName || lastName,
      age_input: String(patient.age || patient.age_input || ""),
      gender: patient.gender || "man",
      phone: patient.phone || "",
      address: patient.address || "",
      medical_alerts: alerts,
      current_medication: patient.currentMedication || patient.current_medication || "",
      general_info: patient.information || patient.general_info || "",
      orientation: null,
      reason: "" // Keep reason empty as per requirement
    });
    setSuggestions([]);
    setShowSuggestions(false);
    setSearchQuery(""); // Clear search query after selection
    setSelectedPatient(null);
    
    if (view === "nurse") {
      if (activeNurseExpander !== "calendar") {
        setActiveNurseExpander("registration");
      }
    }

    // Focus on reason field and open keyboard
    setTimeout(() => {
      reasonRef.current?.focus();
    }, 100);

    // Calculate appointment alert if it's today
    if (patient.status === 'appointment_today' && patient.appointment_time) {
      const timeParts = patient.appointment_time.split(':');
      if (timeParts.length === 2) {
        const h = parseInt(timeParts[0]);
        const m = parseInt(timeParts[1]);
        if (!isNaN(h) && !isNaN(m)) {
          const now = new Date();
          const appt = new Date();
          appt.setHours(h, m, 0, 0);
          
          const diffMs = appt.getTime() - now.getTime();
          const diffMin = Math.round(diffMs / 60000);
          
          setAppointmentAlert({
            time: patient.appointment_time,
            diff: Math.abs(diffMin),
            isLate: diffMin < 0
          });
        }
      }
    }
  };

  const calculateAge = (input: string) => {
    const val = parseInt(input);
    if (!val) return 0;
    const currentYear = new Date().getFullYear();
    // If input is a year (e.g., 1995)
    if (val > 1900 && val <= currentYear) {
      return currentYear - val;
    }
    // Otherwise treat as age
    return val;
  };

  const handleSendToDoctor = async (patient: Patient) => {
    setSendingId(patient.id);
    try {
      // Generate WhatsApp link and open
      const link = generateWhatsAppLink(patient);
      window.open(link, '_blank');

      const res = await fetch(`/api/patients/${patient.id}/sent`, { 
        method: "PATCH",
        headers: { 'X-Sender-Role': view }
      });
      if (!res.ok) throw new Error("Failed to update");
      
      setSuccessToast({ show: true, message: t.successSent });
      setShowPatientSendSuccess(true);
      
      // Optimistic update
      setPatients(prev => prev.map(p => p.id === patient.id ? { ...p, sent: 1 } : p));
      
      // Refresh from server too
      fetchData();
      
      // Reset sending state after 1 second
      setTimeout(() => {
        setSendingId(null);
      }, 1000);

      // Hide success block after 10 seconds
      setTimeout(() => {
        setShowPatientSendSuccess(false);
        setSuccessToast(prev => ({ ...prev, show: false }));
      }, 10000);
    } catch (error) {
      console.error("Failed to send to doctor", error);
      setError(t.errorFetch || "Failed to send");
      setSendingId(null);
    }
  };

  const handlePatientCheckIn = (id: string, doctor?: string, reason?: string) => {
    finalizeStatus('waiting', undefined, undefined, undefined, undefined, id, doctor, reason);
  };

  const finalizeStatus = async (status: string, time?: string, date?: string, arrival_time?: string, check_in_time?: string, patientId?: string, doctor?: string, reason?: string) => {
    const id = patientId || lastSavedPatient?.id;
    if (!id) return;
    
    // Check if patient is already in the waiting room or has an appointment today
    const existingPatient = patients.find(p => String(p.id) === String(id));
    const isAlreadyWaitingToday = Boolean(
      existingPatient &&
      (existingPatient.status === 'waiting' || existingPatient.status === 'called') &&
      logic.isPatientWaitingToday(existingPatient, todayStr)
    );
    const isDoctorReassignment = Boolean(
      doctor && existingPatient && !logic.matchesDoctorFilter(existingPatient.doctor, doctor)
    );
    const cleanReasonOverride = reason !== undefined ? reason.trim() : undefined;
    const isReasonChange = Boolean(
      cleanReasonOverride !== undefined &&
      existingPatient &&
      (existingPatient.reason || '').trim() !== cleanReasonOverride
    );

    if (status === 'waiting') {
      if (isAlreadyWaitingToday && !isDoctorReassignment && !isReasonChange) {
        setSuccessToast({ 
          show: true, 
          message: lang === 'en' ? 'Patient is already in the waiting room' : 'Le patient est déjà dans la salle d\'attente',
          type: 'warning'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
        return;
      }
    } else if (status === 'appointment_today') {
      if (existingPatient && (existingPatient.status === 'appointment_today' || existingPatient.status === 'waiting' || existingPatient.status === 'called')) {
        setSuccessToast({ 
          show: true, 
          message: lang === 'en' ? 'Patient is already in today\'s list' : 'Le patient est déjà dans la liste d\'aujourd\'hui',
          type: 'warning'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
        return;
      }
    }
    
    // Auto-set arrival times when entering waiting room if not provided (preserve existing timestamps on doctor reassignment)
    let finalArrivalTime = arrival_time ?? (isAlreadyWaitingToday ? existingPatient?.arrival_time : undefined);
    let finalCheckInTime = check_in_time ?? (isAlreadyWaitingToday ? existingPatient?.check_in_time : undefined);
    if (status === 'waiting' && (!finalArrivalTime || !finalCheckInTime)) {
      const now = new Date();
      finalArrivalTime = now.toLocaleTimeString(lang === 'en' ? 'en-US' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
      finalCheckInTime = now.toISOString();
    }

    // Default date to today for appointment_today if not provided
    const finalDate = (status === 'appointment_today' && !date) 
      ? getLocalDateString() 
      : date;

    const effectiveStatus = (isAlreadyWaitingToday && isDoctorReassignment && existingPatient?.status)
      ? existingPatient.status
      : status;
    const isTransitionToRecall = existingPatient?.status === 'called' && effectiveStatus === 'waiting';
    const finalIsRecalled = isTransitionToRecall ? true : (existingPatient?.is_recalled ? true : undefined);

    const updateStatusWithRetry = async (retries = 3): Promise<boolean> => {
      if (String(id).startsWith('sim-')) {
        return true;
      }
      try {
        const res = await fetch(`/api/patients/${id}/status`, {
          method: 'PATCH',
          headers: { 
            'Content-Type': 'application/json',
            'X-Sender-Role': view
          },
          body: JSON.stringify({
            status: effectiveStatus,
            time,
            date: finalDate,
            arrival_time: finalArrivalTime,
            check_in_time: finalCheckInTime,
            is_recalled: finalIsRecalled,
            ...((effectiveStatus === 'waiting' || effectiveStatus === 'finished') ? { clear_abandoned_date: todayStr } : {}),
            ...(doctor !== undefined ? { doctor } : {}),
            ...(cleanReasonOverride !== undefined ? { reason: cleanReasonOverride } : {})
          })
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          throw new Error(err.error || `Server returned ${res.status}`);
        }
        return true;
      } catch (error: any) {
        if (retries > 0) {
          await new Promise(r => setTimeout(r, 1000));
          return updateStatusWithRetry(retries - 1);
        }
        throw error;
      }
    };

    try {
      await updateStatusWithRetry();
      
      const shouldClearAbandonedToday = effectiveStatus === 'waiting' || effectiveStatus === 'finished';

      // Optimistic update for selectedPatient if it matches
      setSelectedPatient(prev => {
        if (prev && String(prev.id) === String(id)) {
          const nextAbandonedDates = shouldClearAbandonedToday
            ? logic.getPatientAbandonedDates(prev).filter((d) => d !== todayStr)
            : prev.abandonedDates;
          const nextAbandonedAt = shouldClearAbandonedToday && prev.abandoned_at && String(prev.abandoned_at).startsWith(todayStr)
            ? undefined
            : prev.abandoned_at;
          return {
            ...prev,
            status: effectiveStatus as any,
            arrival_time: finalArrivalTime,
            check_in_time: finalCheckInTime,
            is_recalled: finalIsRecalled ?? prev.is_recalled,
            ...(shouldClearAbandonedToday ? { abandonedDates: nextAbandonedDates, abandoned_dates: nextAbandonedDates, abandoned_at: nextAbandonedAt } : {}),
            ...(doctor !== undefined ? { doctor: doctor || undefined } : {}),
            ...(cleanReasonOverride !== undefined ? { reason: cleanReasonOverride } : {})
          };
        }
        return prev;
      });

      // Optimistic update for patients array
      setPatients(prev => prev.map(p => {
        if (String(p.id) === String(id)) {
          const nextAbandonedDates = shouldClearAbandonedToday
            ? logic.getPatientAbandonedDates(p).filter((d) => d !== todayStr)
            : p.abandonedDates;
          const nextAbandonedAt = shouldClearAbandonedToday && p.abandoned_at && String(p.abandoned_at).startsWith(todayStr)
            ? undefined
            : p.abandoned_at;
          return {
            ...p,
            status: effectiveStatus as any,
            arrival_time: finalArrivalTime || p.arrival_time,
            check_in_time: finalCheckInTime || p.check_in_time,
            appointment_time: time || p.appointment_time,
            appointment_date: finalDate || p.appointment_date,
            is_recalled: finalIsRecalled !== undefined ? finalIsRecalled : p.is_recalled,
            ...(shouldClearAbandonedToday ? { abandonedDates: nextAbandonedDates, abandoned_dates: nextAbandonedDates, abandoned_at: nextAbandonedAt } : {}),
            ...(doctor !== undefined ? { doctor: doctor || undefined } : {}),
            ...(cleanReasonOverride !== undefined ? { reason: cleanReasonOverride } : {})
          };
        }
        return p;
      }));
      
      if (status === 'waiting' && appointmentAlert) {
        setModalStep('appointment_status_alert');
      } else {
        setShowModal(false);
        setLastSavedPatient(null);
        setActiveNurseExpander(null);
        setIsDoctorExpanderOpen(false);
        setAppointmentAlert(null);
        setFormData(getInitialFormData());
        fetchData(10, true);
      }
    } catch (error) {
      console.error("Failed to update status", error);
    }
  };

  const handleSave = async (
    e: React.FormEvent | null,
    targetStep?: 'today_time' | 'future_calendar' | 'waiting' | 'dossier',
    overrides?: { medical_alerts?: string; current_medication?: string }
  ) => {
    if (e) e.preventDefault();
    const fullName = (formData.full_name || `${formData.lastName || ''} ${formData.firstName || ''}`).trim();
    if (!fullName) {
      setSuccessToast({ 
        show: true, 
        message: lang === 'en' ? 'Please enter first and last name first' : 'Veuillez d\'abord saisir le nom et le prénom',
        type: 'error'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }

    if (!formData.gender) {
      setSuccessToast({ 
        show: true, 
        message: lang === 'en' ? 'Please choose the patient gender (Male or Female)' : 'Veuillez choisir le sexe du patient (Homme ou Femme)',
        type: 'error'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }

    const effectiveStep = targetStep || formData.orientation || null;
    if (!effectiveStep) {
      setSuccessToast({ 
        show: true, 
        message: "Veuillez choisir une orientation : Salle d'attente ou Ouvrir le dossier",
        type: 'error'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      return;
    }

    setLoading(true);
    try {
      const finalAge = calculateAge(formData.age_input);
      
      // If patient already has an ID, update that record
      const isUpdate = !!formData.id;

      // Duplicate name check for new patients
      if (!isUpdate) {
        const exactMatch = patients.find(p => p.full_name?.toLowerCase().trim() === fullName.toLowerCase());
        if (exactMatch) {
          setSuccessToast({ 
            show: true, 
            message: lang === 'en' ? 'This patient already exists in the database' : 'Ce patient existe déjà dans la base de données',
            type: 'warning'
          });
          setLoading(false);
          // Suggest using the existing one
          setSuggestions([exactMatch]);
          setShowSuggestions(true);
          return;
        }
      }
      
      const nowTime = new Date().toLocaleTimeString(lang === 'en' ? 'en-US' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
      const nowIso = new Date().toISOString();
      const directStatus = effectiveStep === 'waiting' ? 'waiting' : (effectiveStep === 'today_time' ? 'appointment_today' : (effectiveStep === 'future_calendar' ? 'appointment_future' : undefined));
      const directArrivalTime = effectiveStep === 'waiting' ? nowTime : undefined;
      const directCheckInTime = effectiveStep === 'waiting' ? nowIso : undefined;

      const existingPatientForSave = isUpdate
        ? patients.find((p) => String(p.id) === String(formData.id))
        : undefined;
      const loggedInDoctorForSave =
        restrictedDoctorName ||
        currentDoctor?.name ||
        defaultPrincipalDoctorName ||
        'admin';
      const chosenDoctor =
        (formData as any).doctor ||
        (isUpdate ? existingPatientForSave?.doctor : undefined) ||
        (view === 'doctor' ? loggedInDoctorForSave : undefined);

      const res = await fetch(isUpdate ? `/api/patients/${formData.id}` : "/api/patients", {
        method: isUpdate ? "PUT" : "POST",
        headers: { 
          "Content-Type": "application/json",
          "X-Sender-Role": view
        },
        body: JSON.stringify({
          full_name: fullName,
          age: finalAge,
          gender: formData.gender,
          reason: formData.reason,
          phone: formData.phone,
          address: formData.address,
          registration_date: formData.registration_date,
          status: directStatus,
          arrival_time: directArrivalTime,
          check_in_time: directCheckInTime,
          doctor: chosenDoctor,
          medicalAlerts: (() => {
            const rawAlerts = overrides?.medical_alerts !== undefined ? overrides.medical_alerts : formData.medical_alerts;
            if (typeof rawAlerts === 'string' && rawAlerts) {
              return rawAlerts.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '');
            }
            return Array.isArray(rawAlerts) ? rawAlerts : [];
          })(),
          currentMedication: overrides?.current_medication !== undefined ? overrides.current_medication : formData.current_medication,
          information: formData.general_info
        })
      });

      if (res.ok) {
        let saved;
        try {
          const text = await res.text();
          if (!text) throw new Error("Empty response from server");
          saved = JSON.parse(text);
          
          // Auto sync to Google Contacts if enabled by current doctor
          const settingsStr = localStorage.getItem('google_sync_settings');
          if (settingsStr) {
            try {
              const settings = JSON.parse(settingsStr);
              if (settings.syncEnabled && settings.autoSync && saved) {
                syncPatientToGoogle(saved);
              }
            } catch (err) {
              console.error("Auto-sync error parsing settings:", err);
            }
          }
        } catch (e) {
          console.error("Response Parse Error:", e);
          throw new Error(lang === 'en' ? "Invalid response from server" : "Invalid response from server");
        }
        
        const targetAppDate = formData.appointment_date || getLocalDateString();
        const targetAppTime = formData.appointment_time || '09:00';

        const effectiveCreatedAt = formData.registration_date 
          ? (formData.registration_date.includes('T') ? formData.registration_date : `${formData.registration_date}T12:00:00.000Z`)
          : (saved.created_at || nowIso);

        // Optimistically add/update saved patient into patients list so they are instantly visible
        const savedWithStatus: Patient = {
          ...saved,
          doctor: saved.doctor || chosenDoctor,
          registration_date: formData.registration_date || saved.registration_date,
          status: (effectiveStep === 'waiting' ? 'waiting' : (saved.status || null)) as any,
          arrival_time: effectiveStep === 'waiting' ? (directArrivalTime || saved.arrival_time || nowTime) : saved.arrival_time,
          check_in_time: effectiveStep === 'waiting' ? (directCheckInTime || saved.check_in_time || nowIso) : saved.check_in_time,
          created_at: effectiveCreatedAt,
        };

        setPatients(prev => {
          const index = prev.findIndex(p => String(p.id) === String(savedWithStatus.id));
          if (index >= 0) {
            const next = [...prev];
            next[index] = { ...next[index], ...savedWithStatus };
            return next;
          }
          return [savedWithStatus, ...prev];
        });

        // Reset form data ALWAYS so subsequent registrations are 100% empty!
        setFormData(getInitialFormData());

        if (effectiveStep === 'dossier') {
          setSelectedPatient(saved);
          setShowModal(false);
          setLastSavedPatient(null);
          setActiveNurseExpander(null);
          setIsDoctorExpanderOpen(false);
          setAppointmentAlert(null);
          fetchData(10, true);
        } else if (effectiveStep === 'waiting') {
          // Special case: direct to waiting room - finalizeStatus will handle timestamps
          await finalizeStatus('waiting', undefined, undefined, directArrivalTime, directCheckInTime, saved.id);
          setShowModal(false);
          setLastSavedPatient(null);
          setActiveNurseExpander(null);
          setIsDoctorExpanderOpen(false);
          const isViewingDifferentDoctorFilter = Boolean(
            view === 'doctor' &&
              doctorSelectedDoctor &&
              chosenDoctor &&
              !logic.matchesDoctorFilter(chosenDoctor, doctorSelectedDoctor)
          );
          setSuccessToast({
            show: true,
            message: isViewingDifferentDoctorFilter
              ? `Patient enregistré et orienté vers la salle d'attente (${chosenDoctor})`
              : "Patient enregistré et orienté vers la salle d'attente",
            type: 'success'
          });
          setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
          fetchData(10, true);
        } else if (!effectiveStep) {
          setShowModal(false);
          setLastSavedPatient(null);
          setActiveNurseExpander(null);
          setIsDoctorExpanderOpen(false);
          setAppointmentAlert(null);
          const isViewingDifferentDoctorFilter = Boolean(
            view === 'doctor' &&
              doctorSelectedDoctor &&
              chosenDoctor &&
              !logic.matchesDoctorFilter(chosenDoctor, doctorSelectedDoctor)
          );
          setSuccessToast({
            show: true,
            message: isViewingDifferentDoctorFilter
              ? `Patient enregistré avec succès (${chosenDoctor})`
              : 'Patient enregistré avec succès',
            type: 'success'
          });
          setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
          fetchData(10, true);
        } else if (effectiveStep === 'future_calendar') {
          if (targetAppDate) {
            const isToday = targetAppDate === getLocalDateString();
            await finalizeStatus(
              isToday ? 'appointment_today' : 'appointment_future',
              targetAppTime,
              targetAppDate,
              undefined,
              undefined,
              saved.id,
              chosenDoctor
            );
            try {
              await fetch('/api/appointments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'X-Sender-Role': view },
                body: JSON.stringify({
                  patientId: String(saved.id),
                  patientName: saved.full_name,
                  phone: saved.phone || '',
                  date: targetAppDate,
                  time: targetAppTime,
                  reason: saved.reason || 'Consultation',
                  doctor: chosenDoctor,
                  status: 'scheduled'
                })
              });
            } catch (err) {
              console.error('Failed to create appointment in API:', err);
            }
            setShowModal(false);
            setLastSavedPatient(null);
            setActiveNurseExpander(null);
            setIsDoctorExpanderOpen(false);
            const isViewingDifferentDoctorFilter = Boolean(
              view === 'doctor' &&
                doctorSelectedDoctor &&
                chosenDoctor &&
                !logic.matchesDoctorFilter(chosenDoctor, doctorSelectedDoctor)
            );
            setSuccessToast({
              show: true,
              message: isViewingDifferentDoctorFilter
                ? `Patient enregistré et rendez-vous planifié (${chosenDoctor})`
                : 'Patient enregistré et rendez-vous planifié avec succès',
              type: 'success'
            });
            setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
          } else {
            setLastSavedPatient(saved);
            setActiveNurseExpander(null);
            setModalStep('future_calendar');
            setShowModal(true);
          }
        } else {
          setLastSavedPatient(saved);
          setActiveNurseExpander(null);
          setModalStep(effectiveStep as any);
          setShowModal(true);
        }

        await fetchData();
      } else {
        const errorData = await res.json().catch(() => ({ error: "Unknown error" }));
        console.error('API Error Response', errorData);
        setSuccessToast({ 
          show: true, 
          message: `Échec de l'enregistrement: ${errorData.error || 'Erreur inconnue'}`,
          type: 'error'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (error: any) {
      console.error("Failed to save", error);
      setSuccessToast({ 
        show: true, 
        message: `Échec de l'enregistrement: ${error.message || 'Unknown error'}`,
        type: 'error'
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 5000);
    } finally {
      setLoading(false);
    }
  };

  const handleCallPatient = async (patientId: string) => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient) return;

    if (String(patientId).startsWith('sim-')) {
      const nowIso = new Date().toISOString();
      setPatients(prev => prev.map(p => String(p.id) === String(patientId) ? ({ ...p, status: 'called', is_anesthetized: false, called_at: nowIso } as Patient) : p));
      playPatientCallVoice(patient.full_name);
      return;
    }

    try {
      const res = await fetch(`/api/patients/${patientId}/call`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'X-Sender-Role': view
        },
        body: JSON.stringify({
          full_name: patient.full_name,
          called_at: new Date().toISOString()
        })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error("Failed to call patient", err);
    }
  };

  const handleAnesthesia = async (patientId: string) => {
    try {
      const nowIso = new Date().toISOString();
      // Optimistic update : affiche immédiatement 'Sous anesthésie' avec compteur à 0m
      setPatients(prev => prev.map(p => 
        String(p.id) === String(patientId) 
          ? ({ ...p, is_anesthetized: true, is_recalled: 1, status: 'waiting', anesthesia_time: nowIso } as Patient)
          : p
      ));

      if (String(patientId).startsWith('sim-')) {
        setSuccessToast({ 
          show: true, 
          message: 'Patient dirigé vers la salle d\'attente avec succès',
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
        return;
      }

      const res = await fetch(`/api/patients/${patientId}/anesthesia`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'X-Sender-Role': view
        },
        body: JSON.stringify({ is_anesthetized: true, anesthesia_time: nowIso })
      });
      
      if (res.ok) {
        await fetchData();
        setSuccessToast({ 
          show: true, 
          message: lang === 'en' ? 'Patient successfully directed to waiting room' : 'Patient dirigé vers la salle d\'attente avec succès',
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      }
    } catch (error) {
      console.error("Failed to update anesthesia", error);
    }
  };

  const handleCancelWaiting = async (patientId: string, abandoned: boolean = true) => {
    try {
      const patientObj = patients.find(p => String(p.id) === String(patientId));
      const hasTodayApp = patientObj?.appointment_date === todayStr || appointments.some(a => String(a.patientId) === String(patientId) && a.date === todayStr);
      const targetStatus = abandoned ? 'abandoned' : (hasTodayApp ? 'appointment_today' : null);
      const nowIso = new Date().toISOString();
      const nextAbandonedDates = abandoned
        ? Array.from(new Set([...logic.getPatientAbandonedDates(patientObj), todayStr]))
        : undefined;

      // Optimistic update
      setPatients(prev => {
        const next = prev.map(p => 
          String(p.id) === String(patientId) 
            ? ({
                ...p,
                status: targetStatus,
                arrival_time: undefined,
                check_in_time: undefined,
                is_anesthetized: false,
                is_recalled: 0,
                anesthesia_time: undefined,
                nurse_note: undefined,
                ...(abandoned ? { abandoned_at: nowIso, abandonedDates: nextAbandonedDates, abandoned_dates: nextAbandonedDates } : {})
              } as Patient)
            : p
        );
        return next;
      });
      setSelectedPatient(prev => {
        if (prev && String(prev.id) === String(patientId)) {
          const selAbandonedDates = abandoned
            ? Array.from(new Set([...logic.getPatientAbandonedDates(prev), todayStr]))
            : undefined;
          return {
            ...prev,
            status: targetStatus as any,
            arrival_time: undefined,
            check_in_time: undefined,
            is_anesthetized: false,
            is_recalled: 0,
            anesthesia_time: undefined,
            nurse_note: undefined,
            ...(abandoned ? { abandoned_at: nowIso, abandonedDates: selAbandonedDates, abandoned_dates: selAbandonedDates } : {})
          };
        }
        return prev;
      });

      const toastMsg = abandoned
        ? 'Patient marqué comme abandonné et retiré de la salle d\'attente'
        : 'Traitement annulé et sortie de salle d\'attente';

      if (String(patientId).startsWith('sim-')) {
        setSuccessToast({ 
          show: true, 
          message: toastMsg,
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
        return;
      }

      const res = await fetch(`/api/patients/${patientId}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'X-Sender-Role': view
        },
        body: JSON.stringify({
          status: targetStatus,
          arrival_time: null,
          check_in_time: null,
          is_anesthetized: false,
          is_recalled: 0,
          anesthesia_time: null,
          nurse_note: null,
          ...(abandoned ? { abandoned_date: todayStr, abandoned_at: nowIso } : {})
        })
      });
      
      if (res.ok) {
        await fetchData();
        setSuccessToast({ 
          show: true, 
          message: toastMsg,
          type: 'success'
        });
        setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
      } else {
        console.error('Server update failed for', patientId);
        await fetchData();
      }
    } catch (error) {
      console.error("Failed to cancel waiting", error);
      await fetchData();
    }
  };

  const buildSimulationData = useCallback(() => {
    const now = new Date();
    const ownerDoctorName =
      registeredDoctors.find((d) => d.isPrimary && !String(d.id).startsWith("sim-"))?.name ||
      registeredDoctors.find((d) => !String(d.id).startsWith("sim-"))?.name ||
      currentDoctor?.name ||
      receptionSettings?.clinicDoctorName?.trim() ||
      "admin";
    const simDoc1Name = SIMULATION_DOCTORS[0]?.name || "Dr. Amrani";
    const simDoc2Name = SIMULATION_DOCTORS[1]?.name || "Dr. Mansouri";
    const getSimPatientDoctor = (idx: number) =>
      idx < 3 ? ownerDoctorName : idx < 5 ? simDoc1Name : simDoc2Name;

    const makeTodayIso = (minsAgo: number) => {
      const d = new Date(now.getTime() - minsAgo * 60000);
      if (logic.toLocalISO(d) !== todayStr) {
        return `${todayStr}T09:00:00.000Z`;
      }
      return d.toISOString();
    };
    const makePastDateStr = (monthsAgo: number, dayOfMonth: number) => {
      const d = new Date(now.getFullYear(), now.getMonth() - monthsAgo, Math.min(dayOfMonth, 28), 12, 0, 0);
      return logic.toLocalISO(d);
    };

    // 1. 7 patients en Salle d'attente (3 pour le médecin propriétaire, 2 pour Dr. Amrani, 2 pour Dr. Mansouri)
    const waitingSpecs = [
      { id: "sim-wait-1", full_name: "Amine Boudiaf", age: 19, gender: "man", phone: "0550 12 34 56", reason: "Suivi multi-attaches, soins dentaires & extraction 14", arrival_time: "08:30", minsAgo: 55, diseases: [] },
      { id: "sim-wait-2", full_name: "Karim Haddad", age: 56, gender: "man", phone: "0770 34 56 78", reason: "Suivi ODF, soins dentaires & extraction 48", arrival_time: "08:45", minsAgo: 45, diseases: ["Diabète"] },
      { id: "sim-wait-3", full_name: "Meriem Khelifi", age: 41, gender: "woman", phone: "0552 45 67 89", reason: "Suivi ODF, bridge 14-16 & extraction 18", arrival_time: "09:00", minsAgo: 35, diseases: [] },
      { id: "sim-wait-4", full_name: "Nadia Brahimi", age: 45, gender: "woman", phone: "0771 67 89 01", reason: "Suivi ODF, parodontologie & extraction 38", arrival_time: "09:15", minsAgo: 25, diseases: ["Asthme"] },
      { id: "sim-wait-5", full_name: "Walid Touati", age: 48, gender: "man", phone: "0554 78 90 12", reason: "Suivi ODF, implants 16 & 46, extraction 28", arrival_time: "09:30", minsAgo: 15, diseases: [] },
      { id: "sim-wait-6", full_name: "Prothèse Totale", age: 62, gender: "woman", phone: "0661 23 45 67", reason: "Prothèse totale haut + bas", arrival_time: "09:45", minsAgo: 10, diseases: ["Hypertension artérielle (HTA)"] },
      { id: "sim-wait-7", full_name: "Prothèse Partielle", age: 54, gender: "man", phone: "0662 56 78 90", reason: "Prothèse partielle bas (stellite)", arrival_time: "10:00", minsAgo: 5, diseases: [] },
    ];

    const simDoctorByPatientId: Record<string, string> = {};
    waitingSpecs.forEach((s, idx) => {
      simDoctorByPatientId[s.id] = getSimPatientDoctor(idx);
    });

    const waitingOdf = buildWaitingSimulationOdfData(makePastDateStr, ownerDoctorName);
    const dentalSim = buildSimulationDentalData(makePastDateStr, todayStr, ownerDoctorName);

    const stampSimOdfDossierDoctor = (
      dossier: ODFDossierData | undefined,
      docName: string
    ): ODFDossierData | undefined => {
      if (!dossier) return dossier;
      return {
        ...dossier,
        seances: Array.isArray(dossier.seances)
          ? dossier.seances.map((seance) => ({
              ...seance,
              doctor: seance.doctor || docName,
            }))
          : dossier.seances,
        collagesBrackets: Array.isArray(dossier.collagesBrackets)
          ? dossier.collagesBrackets.map((collage) => ({
              ...collage,
              doctor: collage.doctor || docName,
            }))
          : dossier.collagesBrackets,
        versements: Array.isArray(dossier.versements)
          ? dossier.versements.map((vers) => ({
              ...vers,
              doctor: vers.doctor || docName,
            }))
          : dossier.versements,
      };
    };

    const simWaitingPatients: Patient[] = waitingSpecs.map((s, idx) => {
      const checkIn = makeTodayIso(s.minsAgo);
      const simDoc = getSimPatientDoctor(idx);
      return {
        id: s.id,
        full_name: s.full_name,
        age: s.age,
        gender: s.gender as any,
        phone: s.phone,
        reason: s.reason,
        history: s.diseases.join(", "),
        medicalAlerts: s.diseases,
        generalHealth: s.diseases,
        sent: 1,
        status: "waiting",
        arrival_time: s.arrival_time,
        check_in_time: checkIn,
        created_at: checkIn,
        doctor: simDoc,
        photo_url: getSimulationPatientPhotoUrl(s.gender, s.age),
        toothStates: dentalSim.toothStatesByPatientId[s.id] || {},
        odfDossier: stampSimOdfDossierDoctor(
          waitingOdf.odfDossiersByPatientId[s.id],
          simDoc
        ),
      } as any;
    });

    // 2. Mêmes 7 patients en RDV d'aujourd'hui
    const todayTimes = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00"];
    const simTodayAppointments: Appointment[] = waitingSpecs.map((s, idx) => ({
      id: `sim-app-today-${idx + 1}`,
      patientId: s.id,
      patientName: s.full_name,
      phone: s.phone,
      date: todayStr,
      time: todayTimes[idx] || s.arrival_time,
      reason: s.reason,
      doctor: getSimPatientDoctor(idx),
      status: idx % 2 === 0 ? "confirmed" : "scheduled"
    }));

    // 3. Mêmes 7 patients en RDV de demain
    const tomorrowSlots = [
      { time: "09:00", reason: "Activation arc & changement élastiques ODF", status: "confirmed" as const },
      { time: "09:30", reason: "Contrôle nivellement ODF & soin 26", status: "scheduled" as const },
      { time: "10:00", reason: "Scellement définitif bridge 14-16 & suivi ODF", status: "confirmed" as const },
      { time: "10:30", reason: "Contrôle contention & suivi ODF", status: "confirmed" as const },
      { time: "11:00", reason: "Contrôle ostéo-intégration implants 16 & 46, suivi ODF", status: "scheduled" as const },
      { time: "13:30", reason: "Contrôle occlusion prothèse totale haut + bas", status: "confirmed" as const },
      { time: "14:30", reason: "Contrôle rétention prothèse partielle bas", status: "scheduled" as const },
    ];
    const simTomorrowAppointments: Appointment[] = waitingSpecs.map((s, idx) => ({
      id: `sim-app-tmrw-${idx + 1}`,
      patientId: s.id,
      patientName: s.full_name,
      phone: s.phone,
      date: tomorrowStr,
      time: tomorrowSlots[idx]?.time || "09:00",
      reason: tomorrowSlots[idx]?.reason || s.reason,
      doctor: getSimPatientDoctor(idx),
      status: tomorrowSlots[idx]?.status || "scheduled"
    }));

    return {
      patients: [
        ...simWaitingPatients
      ],
      appointments: [
        ...simTodayAppointments,
        ...simTomorrowAppointments
      ],
      treatments: [
        ...waitingOdf.treatments,
        ...dentalSim.treatments
      ].map(t => ({
        ...t,
        doctor: simDoctorByPatientId[String(t.patientId)] || (t as any).doctor || ownerDoctorName
      } as Treatment)),
      photos: [
        ...waitingOdf.photos,
        ...dentalSim.photos
      ]
    };
  }, [todayStr, tomorrowStr, registeredDoctors, currentDoctor]);

  const handleToggleSimulation = useCallback(() => {
    if (isSimulationActive) {
      localStorage.setItem("clinic_simulation_active", "false");
      setIsSimulationActive(false);
      resetSimulationPrescriptions();
      window.dispatchEvent(new CustomEvent("clinic-simulation-toggled"));
      if (doctorSelectedDoctor && SIMULATION_DOCTORS.some(sd => logic.matchesDoctorFilter(sd.name, doctorSelectedDoctor))) {
        hasUserChangedDoctorFilterRef.current = false;
        setDoctorSelectedDoctor(null);
      }
      setPatients(prev => prev.filter(p => !String(p.id).startsWith("sim-")));
      setAppointments(prev => prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")));
      setTreatments(prev => prev.filter(t => !String(t.id).startsWith("sim-") && !String(t.patientId).startsWith("sim-")));
      setPhotos(prev => prev.filter(p => !String(p.id).startsWith("sim-") && !String(p.patientId).startsWith("sim-")));
      setSelectedPatient(prev => (prev && String(prev.id).startsWith("sim-")) ? null : prev);
      fetch('/api/simulation/cleanup', { method: 'POST' }).catch(() => {});
      setSuccessToast({
        show: true,
        message: "Simulation annulée",
        type: "info"
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    } else {
      localStorage.setItem("clinic_simulation_active", "true");
      setIsSimulationActive(true);
      window.dispatchEvent(new CustomEvent("clinic-simulation-toggled"));
      hasUserChangedDoctorFilterRef.current = false;
      if (view === 'doctor' && isPrincipalDoctorSession) {
        setDoctorSelectedDoctor(
          defaultPrincipalDoctorName ||
          currentDoctor?.name ||
          receptionSettings?.clinicDoctorName?.trim() ||
          'admin'
        );
      }
      const simData = buildSimulationData();
      setPatients(prev => [...prev.filter(p => !String(p.id).startsWith("sim-")), ...simData.patients]);
      setAppointments(prev => [...prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")), ...simData.appointments]);
      setTreatments(prev => [...prev.filter(t => !String(t.id).startsWith("sim-") && !String(t.patientId).startsWith("sim-")), ...simData.treatments]);
      setPhotos(prev => [...prev.filter(p => !String(p.id).startsWith("sim-") && !String(p.patientId).startsWith("sim-")), ...simData.photos]);
      setSuccessToast({
        show: true,
        message: "Mode simulation activé",
        type: "success"
      });
      setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
    }
  }, [isSimulationActive, buildSimulationData, doctorSelectedDoctor, setDoctorSelectedDoctor, setPatients, setAppointments, setTreatments, setPhotos, setSelectedPatient, view, isPrincipalDoctorSession, defaultPrincipalDoctorName, currentDoctor]);

  const handleDeleteSimulatorPermanently = useCallback(() => {
    localStorage.setItem("clinic_simulation_active", "false");
    localStorage.setItem("clinic_simulator_deleted", "true");
    setIsSimulationActive(false);
    setIsSimulatorDeleted(true);
    resetSimulationPrescriptions();
    window.dispatchEvent(new CustomEvent("clinic-simulation-toggled"));
    if (doctorSelectedDoctor && SIMULATION_DOCTORS.some(sd => logic.matchesDoctorFilter(sd.name, doctorSelectedDoctor))) {
      hasUserChangedDoctorFilterRef.current = false;
      setDoctorSelectedDoctor(null);
    }
    setPatients(prev => prev.filter(p => !String(p.id).startsWith("sim-")));
    setAppointments(prev => prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")));
    setTreatments(prev => prev.filter(t => !String(t.id).startsWith("sim-") && !String(t.patientId).startsWith("sim-")));
    setPhotos(prev => prev.filter(p => !String(p.id).startsWith("sim-") && !String(p.patientId).startsWith("sim-")));
    setSelectedPatient(prev => (prev && String(prev.id).startsWith("sim-")) ? null : prev);
    fetch('/api/simulation/cleanup', { method: 'POST' }).catch(() => {});
    fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ simulatorDeleted: 'true' })
    }).catch(() => {});
    setSuccessToast({
      show: true,
      message: "Le simulateur et toutes ses données d'essai ont été supprimés définitivement",
      type: "info"
    });
    setTimeout(() => setSuccessToast({ show: false, message: "" }), 3500);
  }, [doctorSelectedDoctor, setDoctorSelectedDoctor, setPatients, setAppointments, setTreatments, setPhotos, setSelectedPatient]);

  useEffect(() => {
    if (!isSimulatorDeleted && isSimulationActive) {
      const SIM_SCHEMA_VERSION = "2026-12-11-v13";
      const simData = buildSimulationData();
      const needsSchemaRefresh = localStorage.getItem("clinic_sim_schema_version") !== SIM_SCHEMA_VERSION;
      if (needsSchemaRefresh) {
        localStorage.setItem("clinic_sim_schema_version", SIM_SCHEMA_VERSION);
        setPatients(prev => [...prev.filter(p => !String(p.id).startsWith("sim-")), ...simData.patients]);
        setAppointments(prev => [...prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")), ...simData.appointments]);
        setTreatments(prev => [...prev.filter(t => !String(t.id).startsWith("sim-") && !String(t.patientId).startsWith("sim-")), ...simData.treatments]);
        setPhotos(prev => [...prev.filter(p => !String(p.id).startsWith("sim-") && !String(p.patientId).startsWith("sim-")), ...simData.photos]);
        setSelectedPatient(prev => {
          if (!prev || !String(prev.id).startsWith("sim-")) return prev;
          return simData.patients.find(sp => String(sp.id) === String(prev.id)) || prev;
        });
        return;
      }

      const simPatientsById = new Map(simData.patients.map(sp => [String(sp.id), sp]));
      const needsSimPatients = !patients.some(p => String(p.id).startsWith("sim-"));
      const resolvedRealOwner =
        registeredDoctors.find((d) => d.isPrimary && !String(d.id).startsWith("sim-"))?.name ||
        registeredDoctors.find((d) => !String(d.id).startsWith("sim-"))?.name ||
        currentDoctor?.name;
      const needsOwnerDoctorSync = Boolean(
        resolvedRealOwner &&
        !isLegacyDefaultPrincipalName(resolvedRealOwner) &&
        patients.some(
          p =>
            (p.id === "sim-wait-1" || p.id === "sim-wait-2" || p.id === "sim-wait-3") &&
            isLegacyDefaultPrincipalName(p.doctor)
        )
      );
      const legacySimNames = new Set([
        "Malade orthodontie",
        "Malade prothese totale",
        "Malade prothese total haut",
        "Malade brige",
        "Malade soin et extraction",
        "Malade parodontologie",
        "Malade implant",
      ]);
      const needsLegacyNameUpgrade = patients.some(
        p => String(p.id).startsWith("sim-wait-") && legacySimNames.has(String(p.full_name || "").trim())
      );
      const needsWaitingOdfUpgrade = patients.some(
        p => String(p.id).startsWith("sim-wait-") && !p.odfDossier && simPatientsById.get(String(p.id))?.odfDossier
      );
      const needsDentalToothStatesUpgrade = patients.some(p => {
        if (!String(p.id).startsWith("sim-")) return false;
        const simMatch = simPatientsById.get(String(p.id));
        const hasStates = p.toothStates && Object.keys(p.toothStates).length > 0;
        return !hasStates && Boolean(simMatch?.toothStates && Object.keys(simMatch.toothStates).length > 0);
      });
      const needsPhotoUpgrade = patients.some(p => {
        if (!String(p.id).startsWith("sim-")) return false;
        const simMatch = simPatientsById.get(String(p.id));
        return !p.photo_url && Boolean(simMatch?.photo_url);
      });

      if (needsSimPatients) {
        setPatients(prev => [...prev.filter(p => !String(p.id).startsWith("sim-")), ...simData.patients]);
      } else if (needsOwnerDoctorSync || needsLegacyNameUpgrade || needsWaitingOdfUpgrade || needsDentalToothStatesUpgrade || needsPhotoUpgrade) {
        setPatients(prev =>
          prev.map(p => {
            if (!String(p.id).startsWith("sim-")) return p;
            const simMatch = simPatientsById.get(String(p.id));
            if (!simMatch) return p;
            let next = p;
            if (needsOwnerDoctorSync && (p.id === "sim-wait-1" || p.id === "sim-wait-2" || p.id === "sim-wait-3") && (p.doctor === "Dr. Bencherki" || p.doctor === "admin") && resolvedRealOwner) {
              next = { ...next, doctor: resolvedRealOwner };
            }
            if (legacySimNames.has(String(next.full_name || "").trim())) {
              next = { ...next, full_name: simMatch.full_name };
            }
            if (String(p.id).startsWith("sim-wait-") && !p.odfDossier && simMatch.odfDossier) {
              next = { ...next, odfDossier: simMatch.odfDossier };
            }
            const hasStates = next.toothStates && Object.keys(next.toothStates).length > 0;
            if (!hasStates && simMatch.toothStates && Object.keys(simMatch.toothStates).length > 0) {
              next = { ...next, toothStates: simMatch.toothStates };
            }
            if (!next.photo_url && simMatch.photo_url) {
              next = { ...next, photo_url: simMatch.photo_url };
            }
            return next;
          })
        );
        setSelectedPatient(prev => {
          if (!prev || !String(prev.id).startsWith("sim-")) return prev;
          const simMatch = simPatientsById.get(String(prev.id));
          if (!simMatch) return prev;
          let next = prev;
          if (needsOwnerDoctorSync && (prev.id === "sim-wait-1" || prev.id === "sim-wait-2" || prev.id === "sim-wait-3") && (prev.doctor === "Dr. Bencherki" || prev.doctor === "admin") && resolvedRealOwner) {
            next = { ...next, doctor: resolvedRealOwner };
          }
          if (legacySimNames.has(String(next.full_name || "").trim())) {
            next = { ...next, full_name: simMatch.full_name };
          }
          if (String(prev.id).startsWith("sim-wait-") && !prev.odfDossier && simMatch.odfDossier) {
            next = { ...next, odfDossier: simMatch.odfDossier };
          }
          const hasStates = next.toothStates && Object.keys(next.toothStates).length > 0;
          if (!hasStates && simMatch.toothStates && Object.keys(simMatch.toothStates).length > 0) {
            next = { ...next, toothStates: simMatch.toothStates };
          }
          if (!next.photo_url && simMatch.photo_url) {
            next = { ...next, photo_url: simMatch.photo_url };
          }
          return next;
        });
      }

      setAppointments(prev => {
        if (!prev.some(a => String(a.id).startsWith("sim-"))) {
          return [...prev.filter(a => !String(a.id).startsWith("sim-") && !String(a.patientId).startsWith("sim-")), ...simData.appointments];
        }
        const hasLegacyApptName = prev.some(
          a => String(a.patientId).startsWith("sim-wait-") && legacySimNames.has(String(a.patientName || "").trim())
        );
        const hasOwnerDoctorSync = Boolean(
          needsOwnerDoctorSync &&
          resolvedRealOwner &&
          prev.some(
            a =>
              (a.patientId === "sim-wait-1" || a.patientId === "sim-wait-2" || a.patientId === "sim-wait-3") &&
              (a.doctor === "Dr. Bencherki" || a.doctor === "admin")
          )
        );
        if (hasLegacyApptName || hasOwnerDoctorSync) {
          return prev.map(a => {
            const simMatch = simPatientsById.get(String(a.patientId));
            let next = a;
            if (simMatch && legacySimNames.has(String(next.patientName || "").trim())) {
              next = { ...next, patientName: simMatch.full_name };
            }
            if (
              hasOwnerDoctorSync &&
              resolvedRealOwner &&
              (next.patientId === "sim-wait-1" || next.patientId === "sim-wait-2" || next.patientId === "sim-wait-3") &&
              (next.doctor === "Dr. Bencherki" || next.doctor === "admin")
            ) {
              next = { ...next, doctor: resolvedRealOwner };
            }
            return next;
          });
        }
        return prev;
      });
      setTreatments(prev => {
        const hasOdfSim = prev.some(t => String(t.id).startsWith("sim-trt-odf-"));
        const hasDentalSim = prev.some(t => String(t.id).startsWith("sim-trt-dental-"));
        if (!hasOdfSim || !hasDentalSim) {
          const existingIds = new Set(prev.map(t => String(t.id)));
          const missingSim = simData.treatments.filter(t => !existingIds.has(String(t.id)));
          if (missingSim.length > 0) {
            return [...prev, ...missingSim];
          }
        }
        return prev;
      });
      setPhotos(prev => {
        const hasOdfPhotos = prev.some(p => String(p.id).startsWith("sim-photo-w"));
        const hasDentalPhotos = prev.some(p => String(p.id).startsWith("sim-photo-dental-"));
        if (!hasOdfPhotos || !hasDentalPhotos) {
          const existingIds = new Set(prev.map(p => String(p.id)));
          const missingPhotos = simData.photos.filter(p => !existingIds.has(String(p.id)));
          if (missingPhotos.length > 0) {
            return [...prev, ...missingPhotos];
          }
        }
        return prev;
      });
    }
  }, [isSimulatorDeleted, isSimulationActive, patients, buildSimulationData, registeredDoctors, currentDoctor, setPatients, setSelectedPatient, setAppointments, setTreatments, setPhotos]);

  const handleUpdateNurseNote = async (patientId: string, note: string) => {
    // Optimistic update
    setPatients(prev => prev.map(p => p.id === patientId ? { ...p, nurse_note: note } : p));
    
    try {
      await fetch(`/api/patients/${patientId}/note`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'X-Sender-Role': view
        },
        body: JSON.stringify({ nurse_note: note })
      });
      // No need to fetchData here as we did optimistic update and socket will sync others
    } catch (err) {
      console.error("Failed to update note", err);
    }
  };

  const generateWhatsAppLink = (patient: Patient) => {
    const genderLabel = patient.gender === "man" ? "Homme 👨" : "Femme 👩";
    let statusText = "";
    if (patient.status === 'waiting') statusText = "Salle d'attente ⏳";
    else if (patient.status === 'appointment_today') statusText = `RDV Aujourd'hui (${patient.appointment_time}) 📅`;
    else if (patient.status === 'appointment_future') statusText = `RDV Futur (${patient.appointment_date} ${patient.appointment_time || ""}) 🗓️`;

    const message = `👤 Patient: ${patient.full_name}
🎂 Âge: ${patient.age} ans
🚻 Sexe: ${genderLabel}
📍 Orientation: ${statusText}
📝 Motif de visite: ${patient.reason || "Non spécifié"}
🏥 Antécédents: ${patient.history || "Néant"}
📅 Date: ${(() => {
  const d = new Date(patient.created_at);
  return isNaN(d.getTime()) ? "" : d.toLocaleString("fr-DZ");
})()}`;
    
    return `https://wa.me/213654803806?text=${encodeURIComponent(message)}`;
  };

  const handleSendBatchToDoctor = async (patientIds: string[], type: 'whatsapp' | 'sms') => {
    const selectedPatients = patients.filter(p => patientIds.includes(p.id));
    if (selectedPatients.length === 0) return;

    if (type === 'whatsapp' || type === 'sms') {
      let combinedMessage = `📋 Liste des patients transférés :\n\n`;
      selectedPatients.forEach((p, index) => {
        const genderLabel = p.gender === "man" ? "Homme" : "Femme";
        combinedMessage += `${index + 1}. ${p.full_name} (${p.age} ans - ${genderLabel})\n`;
        combinedMessage += `   📝 Motif: ${p.reason || "Non spécifié"}\n\n`;
      });
      combinedMessage += `📅 Date: ${new Date().toLocaleString("fr-DZ")}`;
      
      const rawPhone = (receptionSettings as any).doctorReportPhone || "213654803806";
      const formattedPhone = rawPhone.startsWith('0') ? '213' + rawPhone.substring(1) : rawPhone;

      if (type === 'whatsapp') {
        const link = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(combinedMessage)}`;
        window.open(link, '_blank');
      } else {
        const link = `sms:${formattedPhone}?body=${encodeURIComponent(combinedMessage)}`;
        window.open(link, '_blank');
      }
    }

    // Update status for all selected patients
    try {
      await Promise.all(selectedPatients.map(p => 
        fetch(`/api/patients/${p.id}/sent`, { 
          method: "PATCH",
          headers: { 'X-Sender-Role': view }
        })
      ));
      
      setPatients(prev => prev.map(p => patientIds.includes(p.id) ? { ...p, sent: 1 } : p));
      fetchData();
      setSuccessToast({ show: true, message: t.successSent });
    } catch (error) {
      console.error("Failed to update batch status", error);
    }
  };

  const _getPatientColor = (p: Patient) => {
    const createdAt = new Date(p.created_at);
    const today = new Date();
    
    if (isNaN(createdAt.getTime())) {
      return "bg-amber-50 text-amber-700 border-amber-100";
    }

    const isToday = createdAt.toDateString() === today.toDateString();

    // Registered a day or more ago -> Red
    if (!isToday) {
      return "bg-rose-50 text-rose-700 border-rose-100";
    }

    // Registered today with specific time -> Blue
    const isSpecificTime = p.appointment_time && 
      !['صباحاً', 'مساءاً', 'صباحا', 'مساءا', 'Matin', 'Après-midi', 'Soir', 'يوم كامل', 'Journée'].includes(p.appointment_time) &&
      p.appointment_time.includes(':');

    if (p.status === 'appointment_today' && isSpecificTime) {
      return "bg-blue-50 text-blue-700 border-blue-100";
    }

    // Direct to waiting room OR Today Morning/Evening -> Yellow
    return "bg-amber-50 text-amber-700 border-amber-100";
  };

  const _getWaitingDuration = (checkInTime?: string) => {
    if (!checkInTime) return "";
    const start = new Date(checkInTime);
    if (isNaN(start.getTime())) return "";
    const diff = Math.floor((currentTime.getTime() - start.getTime()) / 60000); // in minutes
    
    if (diff < 1) return 'Maintenant';
    if (diff < 60) return `${diff} min`;
    
    const hours = Math.floor(diff / 60);
    const mins = diff % 60;
    return `${hours}س ${mins}د`;
  };

  const formatDuration = (mins: number) => {
    if (mins < 60) return `${mins} ${t.minutes}`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (lang === 'en') {
      return `${h} ${t.hours} ${m > 0 ? `and ${m} ${t.minutes}` : ''}`;
    }
    return `${h} ${t.hours} ${m > 0 ? `et ${m} ${t.minutes}` : ''}`;
  };

  const _callPatient = (patientId: any) => {
    if (socketRef.current) {
      socketRef.current.emit("call-patient", patientId);
    } else if (!isStaticWebWithoutServer()) {
      const socket = io();
      socket.emit("call-patient", patientId);
      socket.disconnect();
    }
  };

  const handleDirectLogin = (target: { view: string, role?: string, user?: string }) => {
    hasUserChangedDoctorFilterRef.current = false;
    if (target.view === "nurse") {
      setDoctorSelectedDoctor(null);
      setCurrentUser("Infirmière");
    } else {
      const resolvedUser = target.user || defaultPrincipalDoctorName || "admin";
      setCurrentUser(resolvedUser);
      setDoctorSelectedDoctor(hasMultipleDoctorsInClinic ? resolvedUser : null);
    }
    if (target.role) setLoginRole(target.role as any);
    setView(target.view as any);
    setShowLanding(false); 
    setShowLogin(false);
    setIsLoggedIn(true);
    setIsHomeDashboardOpen(true);
    if (target.view === "doctor") setDoctorType("head");
    if (target.view === "nurse") setNurseEntered(true);
  };

  /* Patient portal block removed */

  if (showLanding) {
    return (
      <LandingPage 
        onLogin={() => { 
          setShowLanding(false);
          setShowRoleSelection(true);
        }} 
        lang={lang} 
        setLang={setLang} 
        settings={receptionSettings} 
      />
    );
  }

  if (showRoleSelection) {
    return (
      <RoleSelectionPage 
        onSelect={(role) => { 
          if (role === "nurse") {
            const firstNurse = accounts.find(acc => acc.role === 'nurse' && acc.active);
            const nurseName = firstNurse?.name || "Inf. Fatima Zohra";
            handleDirectLogin({
              view: "nurse",
              role: "nurse",
              user: nurseName,
            });
            triggerNurseWelcomeNotice(nurseName);
            setShowRoleSelection(false);
          } else if (role === "doctor") {
            refreshPublicDoctors();
            setLoginRole("doctor");
            setShowRoleSelection(false);
            setShowLogin(true);
          }
        }} 
        onBack={() => {
          setShowRoleSelection(false);
          setShowLanding(true);
        }}
        lang={lang} 
        settings={receptionSettings}
      />
    );
  }

  if (showLogin && loginRole) {
    return (
      <LoginPage 
        role={loginRole} 
        lang={lang}
        accounts={accounts}
        publicDoctors={publicDoctors}
        isLoadingDoctors={isLoadingPublicDoctors}
        onRefreshDoctors={refreshPublicDoctors}
        primaryColor={receptionSettings.primaryColor}
        onBack={() => {
          setShowLogin(false);
          setShowRoleSelection(true);
        }}
        onDoctorLogin={(doctor, token) => {
          setDoctorSessionToken(token || null);
          setCurrentDoctor(doctor);
          setIsPrincipalSession(Boolean(doctor.isPrimary));
          handleDirectLogin({ view: "doctor", role: "doctor", user: doctor.name });
        }}
        onLogin={(user) => {
          const matchedDoc =
            registeredDoctors.find((d) => logic.matchesDoctorFilter(d.name, user)) ||
            publicDoctors.find((d) => logic.matchesDoctorFilter(d.name, user));
          setIsPrincipalSession(matchedDoc ? Boolean(matchedDoc.isPrimary) : true);
          handleDirectLogin({ view: loginRole, role: loginRole, user });
        }}
      />
    );
  }

  if (!isLoggedIn) {
    return null; // Should not happen with the above logic
  }

  const handleNurseAddPatientFromSearch = () => {
    setSelectedPatient(null);
    setFormData(getInitialFormData(nurseSearchQuery));
    setActiveNurseExpander("registration");
    setIsCalendarOpen(false);
    setIsAllPatientsView(false);
    setIsChargesModalOpen(false);
    setIsConsommablesModalOpen(false);
    setIsRemindersModalOpen(false);
    setIsAccueilActive(false);
    setIsHomeDashboardOpen(false);
    setNurseSearchQuery("");
    setShowNurseHeaderSuggestions(false);
    
    // Scroll to the registration area
    setTimeout(() => {
      const el = document.querySelector('[data-nurse-registration]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleAddPatientFromSearch = () => {
    setSelectedPatient(null);
    setFormData(getInitialFormData(searchQuery));
    setIsDoctorExpanderOpen(true);
    setIsCalendarOpen(false);
    setIsAllPatientsView(false);
    setIsChargesModalOpen(false);
    setIsConsommablesModalOpen(false);
    setIsRemindersModalOpen(false);
    setIsAccueilActive(false);
    setIsHomeDashboardOpen(false);
    setSearchQuery("");
    setShowDoctorHeaderSuggestions(false);
    
    // Scroll to the expander
    setTimeout(() => {
      const expander = document.querySelector('[data-doctor-expander]');
      if (expander) {
        expander.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const triggerOpenWaitingRoomWithGlow = (pid: string | number, targetDoctor?: string | null) => {
    const pidStr = String(pid);
    if (waitingRoomGlowTimerRef.current) {
      clearTimeout(waitingRoomGlowTimerRef.current);
    }
    setWaitingRoomGlowPatientId(pidStr);
    setDoctorHighlightedId(pidStr);

    // Ensure the waiting room list tab is active so the patient is immediately visible
    setDoctorActiveFilter('waiting');
    setNurseActiveFilter('waiting');
    try {
      localStorage.setItem('last_active_waiting_room_filter', 'waiting');
    } catch (e) {}

    // If the active doctor filter would hide the oriented patient, switch to their doctor
    if (
      !restrictedDoctorName &&
      targetDoctor &&
      effectiveDoctorSelectedDoctor &&
      !logic.matchesDoctorFilter(targetDoctor, effectiveDoctorSelectedDoctor)
    ) {
      handleDoctorViewFilterChange(targetDoctor);
    }

    // Close dossier and overlays to open the waiting room directly
    setIsPrintMenuOpen(false);
    setHoveredPrintSubmenu(null);
    setIsQuranMenuOpen(false);
    setIsIntercomMenuOpen(false);
    setIsUserMenuOpen(false);
    setIsPowerMenuOpen(false);
    setIsDoctorExpanderOpen(false);
    setActiveNurseExpander(null);
    setSelectedPatient(null);
    setIsQuranViewOpen(false);
    setIsAllPatientsView(false);
    setIsCalendarOpen(false);
    setIsAccueilActive(false);
    setIsChargesModalOpen(false);
    setIsConsommablesModalOpen(false);
    setIsRemindersModalOpen(false);
    setIsUnifiedSettingsOpen(false);
    setIsHomeDashboardOpen(false);
    setShouldOpenAppointments(false);
    setReturnToAllPatients(false);
    setDoctorDashboardTab('main');

    waitingRoomGlowTimerRef.current = setTimeout(() => {
      setWaitingRoomGlowPatientId((prev) => (prev === pidStr ? null : prev));
    }, 5500);
  };

  const appColorTheme = normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme);
  const appTheme = APP_THEME_PALETTES[appColorTheme];
  const isCustomHeaderTheme = Boolean(!isRolledUp && appColorTheme !== 'blue');

  const renderQuranControl = (placement: 'header' | 'bottom' | 'home') => {
    const showQuranBtn = receptionSettings?.interfaceConfig?.doctor?.showQuranButton !== false;
    const showRadioBtn = receptionSettings?.interfaceConfig?.doctor?.showRadioButton !== false;
    if (!showQuranBtn && !showRadioBtn) return null;

    const isBottom = placement === 'bottom';
    const isHome = placement === 'home';
    const isQuranTabOpen = isQuranMenuOpen && audioMenuPanelTab === 'quran' && audioMenuPlacement === placement;
    const isRadioTabOpen = isQuranMenuOpen && audioMenuPanelTab === 'radio' && audioMenuPlacement === placement;

    const handleToggleAudioTab = (tab: 'quran' | 'radio') => {
      setIsIntercomMenuOpen(false);
      setIsPrintMenuOpen(false);
      setIsUserMenuOpen(false);
      if (isQuranViewOpen && audioSourceMode === tab) {
        window.dispatchEvent(new CustomEvent("close-quran-modal"));
        return;
      }
      if (view === "doctor") {
        setIsDoctorExpanderOpen(false);
      } else {
        setActiveNurseExpander(null);
      }
      if (isQuranMenuOpen && audioMenuPanelTab === tab && audioMenuPlacement === placement) {
        setIsQuranMenuOpen(false);
        setShowRadioStationFlyout(false);
        setShowSurahFlyout(false);
        setShowReciterFlyout(false);
      } else {
        setAudioMenuPlacement(placement);
        setAudioSourceMode(tab);
        setAudioMenuPanelTab(tab);
        setIsQuranMenuOpen(true);
        setShowRadioStationFlyout(tab === 'radio');
        setShowSurahFlyout(tab === 'quran');
        setShowReciterFlyout(tab === 'quran');
      }
    };

    const closeAudioMenu = () => {
      setIsQuranMenuOpen(false);
      setShowRadioStationFlyout(false);
      setShowSurahFlyout(false);
      setShowReciterFlyout(false);
    };

    return (
      <div
        data-audio-control-root
        className={
          isHome
            ? "relative flex flex-row items-stretch gap-3 sm:gap-3.5"
            : "relative flex items-center gap-2 sm:gap-2.5"
        }
      >
        {/* Bouton Coran indépendant */}
        {showQuranBtn && (
        <button
          type="button"
          onClick={() => handleToggleAudioTab('quran')}
          data-audio-btn="quran"
          data-audio-playing={isQuranPlaying ? 'true' : 'false'}
          className={
            isHome
              ? `relative w-[88px] sm:w-[96px] h-full min-h-[94px] rounded-2xl px-2.5 py-2.5 flex flex-col items-center justify-center gap-1.5 border transition-all active:translate-y-0.5 hover:-translate-y-0.5 duration-200 cursor-pointer group ${
                  isQuranViewOpen && audioSourceMode === 'quran'
                    ? "bg-gradient-to-b from-rose-500 to-rose-700 border-white/40 border-b-[5px] border-b-rose-900 text-white shadow-[0_14px_24px_-8px_rgba(225,29,72,0.48)]"
                    : isQuranTabOpen
                      ? "bg-gradient-to-b from-white via-[#ecfdf5] to-[#d1fae5] border-emerald-300 border-b-[5px] border-b-emerald-400 text-emerald-900 shadow-[0_14px_24px_-10px_rgba(5,150,105,0.34),0_4px_10px_-3px_rgba(15,50,74,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
                      : "bg-gradient-to-b from-white via-[#f2fdf8] to-[#dbf7eb] hover:to-[#cbf2e1] border-white border-b-[5px] border-b-[#6ee7b7] text-emerald-800 shadow-[0_14px_24px_-10px_rgba(5,150,105,0.28),0_4px_10px_-3px_rgba(15,50,74,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
                }`
              : `relative w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl shadow-lg flex items-center justify-center border transition-all active:scale-95 duration-200 cursor-pointer group ${
                  isQuranViewOpen && audioSourceMode === 'quran'
                    ? "bg-rose-500 hover:bg-rose-600 border-white/30 text-white"
                    : isQuranTabOpen
                      ? "bg-gradient-to-br from-emerald-500 to-emerald-700 ring-2 ring-emerald-300 border-white/40 text-white"
                      : "bg-gradient-to-br from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 border-white/25 text-white"
                }`
          }
          title={isQuranPlaying ? `${ui.audio.quran} (${ui.audio.playing})` : ui.audio.quran}
          aria-label={isQuranPlaying ? `${ui.audio.quran} — ${ui.audio.playing}` : ui.audio.quran}
        >
          {isHome ? (
            <>
              <span className="relative z-10 inline-flex items-center justify-center">
                {isQuranPlaying && !(isQuranViewOpen && audioSourceMode === 'quran') && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[16px] bg-emerald-400/50 blur-sm animate-audio-glow-aura"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border-2 border-emerald-500/85 animate-audio-radiate-ring"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border-2 border-emerald-400/75 animate-audio-radiate-ring"
                      style={{ animationDelay: '0.7s' }}
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border border-teal-400/70 animate-audio-radiate-ring"
                      style={{ animationDelay: '1.4s' }}
                      aria-hidden="true"
                    />
                  </>
                )}
                <span
                  className={`relative z-10 w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
                    isQuranViewOpen && audioSourceMode === 'quran'
                      ? "bg-white/20 text-white ring-1 ring-white/30"
                      : `bg-gradient-to-br from-emerald-500 to-teal-700 text-white shadow-[0_8px_16px_-6px_rgba(5,150,105,0.55),inset_0_1px_0_rgba(255,255,255,0.35)] ${
                          isQuranPlaying ? "animate-audio-icon-breathe shadow-[0_0_20px_rgba(16,185,129,0.55),inset_0_1px_0_rgba(255,255,255,0.45)]" : ""
                        }`
                  }`}
                >
                  {isQuranViewOpen && audioSourceMode === 'quran' ? (
                    <X size={22} className="shrink-0" />
                  ) : (
                    <BookOpen size={22} className="shrink-0" />
                  )}
                </span>
              </span>
              <span className="relative z-10 text-[11px] font-extrabold tracking-tight leading-none whitespace-nowrap">
                {isQuranViewOpen && audioSourceMode === 'quran' ? ui.audio.close : ui.audio.quran}
              </span>
            </>
          ) : (
            <>
              {isQuranPlaying && !(isQuranViewOpen && audioSourceMode === 'quran') && (
                <>
                  <span
                    className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl border-2 border-emerald-300/90 animate-audio-radiate-ring-compact"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl border border-emerald-200/80 animate-audio-radiate-ring-compact"
                    style={{ animationDelay: '0.95s' }}
                    aria-hidden="true"
                  />
                </>
              )}
              {isQuranViewOpen && audioSourceMode === 'quran' ? (
                <X size={20} className="text-white shrink-0 group-hover:scale-110 transition-transform" />
              ) : (
                <BookOpen
                  size={19}
                  className={`relative z-10 shrink-0 group-hover:scale-110 transition-transform ${
                    isQuranPlaying ? "animate-audio-icon-breathe drop-shadow-[0_0_6px_rgba(167,243,208,0.95)]" : ""
                  }`}
                />
              )}
            </>
          )}
        </button>
        )}

        {/* Bouton Radio indépendant */}
        {showRadioBtn && (
        <button
          type="button"
          onClick={() => handleToggleAudioTab('radio')}
          data-audio-btn="radio"
          data-audio-playing={isRadioPlaying ? 'true' : 'false'}
          className={
            isHome
              ? `relative w-[88px] sm:w-[96px] h-full min-h-[94px] rounded-2xl px-2.5 py-2.5 flex flex-col items-center justify-center gap-1.5 border transition-all active:translate-y-0.5 hover:-translate-y-0.5 duration-200 cursor-pointer group ${
                  isQuranViewOpen && audioSourceMode === 'radio'
                    ? "bg-gradient-to-b from-rose-500 to-rose-700 border-white/40 border-b-[5px] border-b-rose-900 text-white shadow-[0_14px_24px_-8px_rgba(225,29,72,0.48)]"
                    : isRadioTabOpen
                      ? "bg-gradient-to-b from-white via-[#fff1f2] to-[#ffe4e6] border-rose-300 border-b-[5px] border-b-rose-400 text-rose-900 shadow-[0_14px_24px_-10px_rgba(225,29,72,0.34),0_4px_10px_-3px_rgba(15,50,74,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
                      : "bg-gradient-to-b from-white via-[#fff5f7] to-[#ffe4e9] hover:to-[#ffd4dc] border-white border-b-[5px] border-b-[#fda4af] text-rose-800 shadow-[0_14px_24px_-10px_rgba(225,29,72,0.26),0_4px_10px_-3px_rgba(15,50,74,0.12),inset_0_1px_0_rgba(255,255,255,1)]"
                }`
              : `relative w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl shadow-lg flex items-center justify-center border transition-all active:scale-95 duration-200 cursor-pointer group ${
                  isQuranViewOpen && audioSourceMode === 'radio'
                    ? "bg-rose-500 hover:bg-rose-600 border-white/30 text-white"
                    : isRadioTabOpen
                      ? "bg-gradient-to-br from-rose-500 to-red-700 ring-2 ring-rose-300 border-white/40 text-white"
                      : "bg-gradient-to-br from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 border-white/25 text-white"
                }`
          }
          title={isRadioPlaying ? `${ui.audio.radio} (${ui.audio.playing})` : ui.audio.radio}
          aria-label={isRadioPlaying ? `${ui.audio.radio} — ${ui.audio.playing}` : ui.audio.radio}
        >
          {isHome ? (
            <>
              <span className="relative z-10 inline-flex items-center justify-center">
                {isRadioPlaying && !(isQuranViewOpen && audioSourceMode === 'radio') && (
                  <>
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[16px] bg-rose-400/50 blur-sm animate-audio-glow-aura"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border-2 border-rose-500/85 animate-audio-radiate-ring"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border-2 border-rose-400/75 animate-audio-radiate-ring"
                      style={{ animationDelay: '0.7s' }}
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute inset-0 rounded-[15px] border border-red-400/70 animate-audio-radiate-ring"
                      style={{ animationDelay: '1.4s' }}
                      aria-hidden="true"
                    />
                  </>
                )}
                <span
                  className={`relative z-10 w-11 h-11 rounded-xl flex items-center justify-center transition-transform duration-200 group-hover:scale-105 ${
                    isQuranViewOpen && audioSourceMode === 'radio'
                      ? "bg-white/20 text-white ring-1 ring-white/30"
                      : `bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_8px_16px_-6px_rgba(225,29,72,0.5),inset_0_1px_0_rgba(255,255,255,0.35)] ${
                          isRadioPlaying ? "animate-audio-icon-breathe shadow-[0_0_20px_rgba(244,63,94,0.55),inset_0_1px_0_rgba(255,255,255,0.45)]" : ""
                        }`
                  }`}
                >
                  {isQuranViewOpen && audioSourceMode === 'radio' ? (
                    <X size={22} className="shrink-0" />
                  ) : (
                    <Radio size={22} className="shrink-0" />
                  )}
                </span>
              </span>
              <span className="relative z-10 text-[11px] font-extrabold tracking-tight leading-none whitespace-nowrap">
                {isQuranViewOpen && audioSourceMode === 'radio' ? ui.audio.close : ui.audio.radio}
              </span>
            </>
          ) : (
            <>
              {isRadioPlaying && !(isQuranViewOpen && audioSourceMode === 'radio') && (
                <>
                  <span
                    className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl border-2 border-rose-300/90 animate-audio-radiate-ring-compact"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute inset-0 rounded-xl sm:rounded-2xl border border-rose-200/80 animate-audio-radiate-ring-compact"
                    style={{ animationDelay: '0.95s' }}
                    aria-hidden="true"
                  />
                </>
              )}
              {isQuranViewOpen && audioSourceMode === 'radio' ? (
                <X size={20} className="text-white shrink-0 group-hover:scale-110 transition-transform" />
              ) : (
                <Radio
                  size={19}
                  className={`relative z-10 shrink-0 group-hover:scale-110 transition-transform ${
                    isRadioPlaying ? "animate-audio-icon-breathe drop-shadow-[0_0_6px_rgba(254,205,211,0.95)]" : ""
                  }`}
                />
              )}
            </>
          )}
        </button>
        )}

        <AnimatePresence>
          {isQuranMenuOpen && audioMenuPanelTab && audioMenuPlacement === placement && (
            <AudioStudioPanel
              activeTab={audioMenuPanelTab}
              onTabChange={(nextTab) => {
                setAudioSourceMode(nextTab);
                setAudioMenuPanelTab(nextTab);
              }}
              onClose={closeAudioMenu}
              placement={placement}
              lang={lang}
            />
          )}
        </AnimatePresence>
      </div>
    );
  };

  const renderIntercomControl = (placement: 'header' | 'mobile') => {
    const isHeader = placement === 'header';
    return (
      <div className="relative flex items-center">
        <button
          type="button"
          onClick={() => {
            if (sanedStatus === "idle") {
              setIsQuranMenuOpen(false);
              setIsPrintMenuOpen(false);
              setIsUserMenuOpen(false);
              if (intercomTargets.length === 1) {
                setIsIntercomMenuOpen(false);
                setActiveIntercomChat(prev => prev ? null : intercomTargets[0].id);
              } else if (intercomTargets.length > 1) {
                setIsIntercomMenuOpen(!isIntercomMenuOpen);
              }
            } else {
              sanedEndCall();
            }
          }}
          className={`${
            isHeader
              ? sanedStatus === "idle"
                ? "w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl"
                : "h-8 sm:h-10 md:h-11 px-3.5 gap-2 rounded-xl sm:rounded-2xl"
              : sanedStatus === "idle"
              ? "w-12 h-12 rounded-2xl"
              : "h-12 px-4 gap-2 rounded-2xl"
          } flex items-center justify-center shadow-lg border transition-all active:scale-95 duration-200 cursor-pointer whitespace-nowrap ${
            sanedStatus === "calling"
              ? `${isHeader ? "" : "px-3.5 gap-2 "}bg-rose-500 border-rose-400 text-white animate-pulse`
              : sanedStatus === "connected"
              ? `${isHeader ? "" : "px-3.5 gap-2 "}bg-emerald-500 border-emerald-400 text-white`
              : activeIntercomChat
              ? appTheme.intercomActiveGrad
              : appTheme.intercomGrad
          }`}
          title={
            sanedStatus === "calling"
              ? "Appel en cours • Cliquer pour raccrocher"
              : sanedStatus === "connected"
              ? "Interphone Connecté • Raccrocher"
              : "Ouvrir l'interphone"
          }
          aria-label="Interphone"
        >
          {sanedStatus === "calling" ? (
            <PhoneCall size={17} className="animate-bounce text-white shrink-0" />
          ) : sanedStatus === "connected" ? (
            <UserCheck size={17} className="text-white shrink-0" />
          ) : (
            <ClassicDeskPhoneIcon size={21} className="text-white shrink-0" />
          )}
          {sanedStatus !== "idle" && (
            <span className="text-xs font-black uppercase tracking-wider">
              {sanedStatus === "calling" ? "Appel..." : "Connecté"}
            </span>
          )}
        </button>

        <AnimatePresence>
          {isIntercomMenuOpen && intercomTargets.length > 1 && (
            <>
              <div
                className="fixed inset-0 z-[120] cursor-default"
                onClick={() => setIsIntercomMenuOpen(false)}
              />

              <motion.div
                initial={{ opacity: 0, scale: 0.85, y: isHeader ? -8 : 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.85, y: isHeader ? -8 : 8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={`absolute ${
                  isHeader ? "top-14 left-0 flex flex-col items-start" : "bottom-14 right-0 flex flex-col-reverse items-end"
                } z-[130] gap-3 p-2 pointer-events-auto`}
              >
                {intercomTargets.map((target) => (
                  <motion.div
                    key={target.id}
                    initial={{ opacity: 0, x: isHeader ? -15 : 15 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.03 }}
                    onClick={() => {
                      setActiveIntercomChat(target.id);
                      setIsIntercomMenuOpen(false);
                    }}
                    className={`flex ${isHeader ? "flex-row-reverse" : "flex-row"} items-center gap-2 group/bubble cursor-pointer whitespace-nowrap`}
                  >
                    <span className={`bg-slate-900/95 text-[10px] font-black px-2.5 py-1 rounded-full border shadow-2xl tracking-wide uppercase transition-colors duration-200 ${
                      target.roleType === "nurse"
                        ? "text-[#67e8f9] border-cyan-500/30 group-hover/bubble:border-cyan-400 group-hover/bubble:text-cyan-200"
                        : "text-[#93c5fd] border-blue-500/30 group-hover/bubble:border-blue-400 group-hover/bubble:text-blue-200"
                    }`}>
                      {target.label}
                    </span>
                    <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center hover:scale-110 active:scale-90 transition-all border border-white/20 relative ${
                      target.roleType === "nurse"
                        ? "bg-gradient-to-tr from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 shadow-[0_4px_20px_rgba(6,182,212,0.4)] hover:shadow-[0_4px_25px_rgba(6,182,212,0.6)]"
                        : "bg-gradient-to-tr from-blue-500 to-indigo-600 hover:from-blue-400 hover:to-indigo-500 shadow-[0_4px_20px_rgba(59,130,246,0.4)] hover:shadow-[0_4px_25px_rgba(59,130,246,0.6)]"
                    }`}>
                      {target.roleType === "nurse" ? (
                        <Users size={18} className="drop-shadow-md z-10" />
                      ) : (
                        <Stethoscope size={18} className="drop-shadow-md z-10" />
                      )}
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-500 border border-slate-900 rounded-full" />
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>
    );
  };

  const isOnHomeDashboard =
    isHomeDashboardOpen &&
    !isDoctorExpanderOpen &&
    !activeNurseExpander &&
    !selectedPatient &&
    !isQuranViewOpen &&
    !isAllPatientsView &&
    !isCalendarOpen &&
    !isAccueilActive &&
    !isChargesModalOpen &&
    !isConsommablesModalOpen &&
    !isRemindersModalOpen &&
    !isUnifiedSettingsOpen &&
    view !== 'camera-bridge';

  const isOnWaitingRoom =
    !isHomeDashboardOpen &&
    !isDoctorExpanderOpen &&
    !activeNurseExpander &&
    !selectedPatient &&
    !isQuranViewOpen &&
    !isAllPatientsView &&
    !isCalendarOpen &&
    !isAccueilActive &&
    !isChargesModalOpen &&
    !isConsommablesModalOpen &&
    !isRemindersModalOpen &&
    !isUnifiedSettingsOpen &&
    view !== 'camera-bridge';

  const isOnNewPatient =
    !isHomeDashboardOpen &&
    !selectedPatient &&
    !isQuranViewOpen &&
    !isAllPatientsView &&
    !isCalendarOpen &&
    !isAccueilActive &&
    !isChargesModalOpen &&
    !isConsommablesModalOpen &&
    !isRemindersModalOpen &&
    !isUnifiedSettingsOpen &&
    (view === 'nurse' ? activeNurseExpander === 'registration' : isDoctorExpanderOpen);

  const topbarTodayRemindersCount = (() => {
    const key = getLocalDateKey(currentTime);
    const [y, m, d] = key.split('-').map(Number);
    return countRemindersTodayOnly(clinicReminders, new Date(y, m - 1, d, 12, 0, 0));
  })();
  const isTopbarBellRinging = topbarTodayRemindersCount > 0;

  const isOverlayBelowHeaderOpen =
    isChargesModalOpen ||
    isConsommablesModalOpen ||
    isRemindersModalOpen ||
    isAccueilActive ||
    isUnifiedSettingsOpen ||
    isCalendarOpen ||
    isAllPatientsView ||
    isUserMenuOpen;

  return (
    <div 
      className={`${isRolledUp ? 'h-[48px] overflow-hidden' : 'min-h-screen'} bg-slate-50 font-sans text-slate-900 select-none transition-all duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] w-full max-w-full overflow-x-clip [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden`} 
      dir={lang === "ar" ? "rtl" : "ltr"}
      style={{ 
        backgroundColor: isRolledUp ? appTheme.rolledBgHex : appTheme.pageOuterHex,
        background: isRolledUp ? appTheme.rolledBgHex : appTheme.pageOuterHex,
        height: isRolledUp ? '48px' : 'auto',
        minHeight: isRolledUp ? '48px' : '100vh'
      }}
    >
      {/* Header */}
      <header 
        ref={mainHeaderRef}
        dir="ltr" 
        className={`${isOverlayBelowHeaderOpen ? 'fixed top-0 left-0 right-0' : 'sticky top-0'} z-[100] ${
          isCustomHeaderTheme || isRolledUp || view === 'nurse' || view === 'doctor'
            ? appTheme.headerWrapperBg
            : 'bg-white border-b-slate-200'
        } border-b shadow-sm transition-colors duration-300 w-full block print:hidden`}
        style={{
          position: isOverlayBelowHeaderOpen ? 'fixed' : 'sticky',
          top: 0,
          left: isOverlayBelowHeaderOpen ? 0 : undefined,
          right: isOverlayBelowHeaderOpen ? 0 : undefined,
          zIndex: 100
        }}
      >
          <div className={`w-full pl-2 sm:pl-2 md:pl-1 pr-2 sm:pr-2 md:pr-1 py-1.5 transition-colors duration-300 ${appTheme.headerBg}`}>
            <div className="flex items-center justify-between gap-1.5 sm:gap-2.5 md:gap-6 w-full">
              {/* LEFT SIDE: Déconnexion, Interphone, Impression */}
              <div className="order-1 flex items-center gap-1.5 sm:gap-2.5 md:gap-2.5 shrink-0">

              {/* Bouton Accueil en haut à gauche (à la place de l'interphone) */}
              {!isRolledUp && isLoggedIn && (view === "doctor" || view === "nurse") && (
                <div className="hidden md:flex items-center gap-1 sm:gap-2 md:gap-3 shrink-0 pl-1">
                  <button
                    type="button"
                    id="topbar-btn-accueil"
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      setHoveredPrintSubmenu(null);
                      setIsQuranMenuOpen(false);
                      setIsIntercomMenuOpen(false);
                      setIsUserMenuOpen(false);
                      setIsPowerMenuOpen(false);
                      setIsDoctorExpanderOpen(false);
                      setActiveNurseExpander(null);
                      setSelectedPatient(null);
                      setIsQuranViewOpen(false);
                      setIsAllPatientsView(false);
                      setIsCalendarOpen(false);
                      setIsAccueilActive(false);
                      setIsChargesModalOpen(false);
                      setIsConsommablesModalOpen(false);
                      setIsRemindersModalOpen(false);
                      setIsUnifiedSettingsOpen(false);
                      setIsHomeDashboardOpen(true);
                    }}
                    title="Accueil"
                    aria-label="Accueil"
                    aria-current={isOnHomeDashboard ? "page" : undefined}
                    className={`flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl shadow-lg border ${
                      isOnHomeDashboard
                        ? appTheme.intercomActiveGrad
                        : appTheme.intercomGrad
                    }`}
                  >
                    <Home size={18} strokeWidth={2.4} className="sm:w-5 sm:h-5 text-white drop-shadow-sm transition-transform group-hover:scale-110" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    id="topbar-btn-waiting-room"
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      setHoveredPrintSubmenu(null);
                      setIsQuranMenuOpen(false);
                      setIsIntercomMenuOpen(false);
                      setIsUserMenuOpen(false);
                      setIsPowerMenuOpen(false);
                      setIsDoctorExpanderOpen(false);
                      setActiveNurseExpander(null);
                      setSelectedPatient(null);
                      setIsQuranViewOpen(false);
                      setIsAllPatientsView(false);
                      setIsCalendarOpen(false);
                      setIsAccueilActive(false);
                      setIsChargesModalOpen(false);
                      setIsConsommablesModalOpen(false);
                      setIsRemindersModalOpen(false);
                      setIsUnifiedSettingsOpen(false);
                      setIsHomeDashboardOpen(false);
                    }}
                    title="Salle d'attente"
                    aria-label="Salle d'attente"
                    aria-current={isOnWaitingRoom ? "page" : undefined}
                    className={`flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl bg-white overflow-hidden shadow-lg border border-white ${
                      isOnWaitingRoom
                        ? "ring-2 ring-cyan-300 shadow-cyan-500/30"
                        : "ring-1 ring-white/40 hover:ring-cyan-200/90"
                    }`}
                  >
                    <img
                      src={homeWaitingIcon}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.12] group-hover:scale-[1.2] transition-transform duration-300"
                    />
                  </button>
                  <button
                    type="button"
                    id="topbar-btn-agenda"
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      setHoveredPrintSubmenu(null);
                      setIsQuranMenuOpen(false);
                      window.dispatchEvent(new CustomEvent("close-quran-modal"));
                      setIsIntercomMenuOpen(false);
                      setIsUserMenuOpen(false);
                      setIsPowerMenuOpen(false);
                      setIsDoctorExpanderOpen(false);
                      setActiveNurseExpander(null);
                      setSelectedPatient(null);
                      setIsQuranViewOpen(false);
                      setIsAllPatientsView(false);
                      setIsAccueilActive(false);
                      setIsChargesModalOpen(false);
                      setIsConsommablesModalOpen(false);
                      setIsRemindersModalOpen(false);
                      setIsUnifiedSettingsOpen(false);
                      setIsHomeDashboardOpen(false);
                      setAutoOpenCalendarAdd(false);
                      setCalendarTargetDoctor(null);
                      setCalendarTargetReason(null);
                      setIsCalendarOpen(true);
                    }}
                    title="Agenda"
                    aria-label="Agenda"
                    aria-current={isCalendarOpen ? "page" : undefined}
                    className={`flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl bg-white overflow-hidden shadow-lg border border-white ${
                      isCalendarOpen
                        ? "ring-2 ring-cyan-300 shadow-cyan-500/30"
                        : "ring-1 ring-white/40 hover:ring-cyan-200/90"
                    }`}
                  >
                    <img
                      src={homeAgendaIcon}
                      alt=""
                      aria-hidden="true"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover scale-[1.06] group-hover:scale-[1.14] transition-transform duration-300"
                    />
                  </button>
                  <button
                    type="button"
                    id="topbar-btn-new-patient"
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      setHoveredPrintSubmenu(null);
                      setIsQuranMenuOpen(false);
                      window.dispatchEvent(new CustomEvent("close-quran-modal"));
                      setIsIntercomMenuOpen(false);
                      setIsUserMenuOpen(false);
                      setIsPowerMenuOpen(false);
                      setSelectedPatient(null);
                      setFormData(getInitialFormData());
                      setIsQuranViewOpen(false);
                      setIsCalendarOpen(false);
                      setIsAllPatientsView(false);
                      setIsChargesModalOpen(false);
                      setIsConsommablesModalOpen(false);
                      setIsRemindersModalOpen(false);
                      setIsUnifiedSettingsOpen(false);
                      setIsAccueilActive(false);
                      setIsHomeDashboardOpen(false);
                      if (view === 'nurse') {
                        setActiveNurseExpander("registration");
                        setTimeout(() => {
                          const el = document.querySelector('[data-nurse-registration]');
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                        }, 100);
                      } else {
                        setDoctorDashboardTab('main');
                        setIsDoctorExpanderOpen(true);
                      }
                    }}
                    title="Nouveau patient"
                    aria-label="Nouveau patient"
                    aria-current={isOnNewPatient ? "page" : undefined}
                    className={`flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#11809e] to-[#0c6680] hover:from-[#138cae] hover:to-[#0f7490] text-white shadow-lg border border-[#2ca0be]/50 ${
                      isOnNewPatient
                        ? "ring-2 ring-cyan-200 shadow-cyan-400/40"
                        : "ring-1 ring-white/25 hover:ring-cyan-200/80"
                    }`}
                  >
                    <UserPlus
                      size={20}
                      strokeWidth={2.3}
                      className="sm:w-[22px] sm:h-[22px] text-white drop-shadow-sm transition-transform duration-300 group-hover:scale-110"
                      aria-hidden="true"
                    />
                  </button>
                  <button
                    type="button"
                    id="topbar-btn-reminders"
                    data-bell-ringing={isTopbarBellRinging ? "true" : "false"}
                    data-today-reminders-count={topbarTodayRemindersCount}
                    onClick={() => {
                      setIsPrintMenuOpen(false);
                      setHoveredPrintSubmenu(null);
                      setIsQuranMenuOpen(false);
                      window.dispatchEvent(new CustomEvent("close-quran-modal"));
                      setIsIntercomMenuOpen(false);
                      setIsUserMenuOpen(false);
                      setIsPowerMenuOpen(false);
                      setIsDoctorExpanderOpen(false);
                      setActiveNurseExpander(null);
                      setSelectedPatient(null);
                      setIsQuranViewOpen(false);
                      setIsAllPatientsView(false);
                      setIsCalendarOpen(false);
                      setIsAccueilActive(false);
                      setIsChargesModalOpen(false);
                      setIsConsommablesModalOpen(false);
                      setIsUnifiedSettingsOpen(false);
                      setIsHomeDashboardOpen(false);
                      setIsRemindersModalOpen(true);
                    }}
                    title={`Rappels du jour (${topbarTodayRemindersCount})`}
                    aria-label={`Rappels du jour (${topbarTodayRemindersCount})`}
                    aria-current={isRemindersModalOpen ? "page" : undefined}
                    className={`relative flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-b from-[#faf8ff] via-[#f4efff] to-[#ebe2ff] shadow-lg border border-white ${
                      isRemindersModalOpen
                        ? "ring-2 ring-violet-400 shadow-violet-500/35"
                        : isTopbarBellRinging
                        ? "ring-2 ring-violet-300/90"
                        : "ring-1 ring-white/40 hover:ring-violet-200/90"
                    }`}
                  >
                    <span className="w-full h-full flex items-center justify-center overflow-hidden rounded-xl sm:rounded-2xl p-0.5">
                      <HomeBellIcon
                        isRinging={isTopbarBellRinging}
                        className="w-full h-full overflow-visible transition-transform duration-300 group-hover:scale-[1.08]"
                      />
                    </span>
                    <span
                      data-testid="topbar-reminders-badge"
                      className={`absolute -top-1.5 -right-1.5 z-10 min-w-[19px] h-[19px] px-1 rounded-full text-[10px] font-extrabold font-mono tabular-nums leading-none flex items-center justify-center text-white ring-2 ring-white shadow-md ${
                        topbarTodayRemindersCount > 0
                          ? "bg-gradient-to-b from-rose-500 to-rose-600 shadow-rose-500/45"
                          : "bg-slate-500 shadow-slate-700/30"
                      }`}
                    >
                      {topbarTodayRemindersCount}
                    </span>
                  </button>
                </div>
              )}

            </div>

            {/* RIGHT SIDE: Action Icons & QR/Language (masqué sur mobile, accessible via le menu trois traits) */}
            {!isRolledUp && (
            <div className="hidden md:flex order-2 md:order-3 items-center justify-end gap-1.5 sm:gap-2 md:gap-3 shrink-0">
              {/* Language Selector Disabled */}
              {!isLoggedIn && (
                <div className="flex items-center gap-1 bg-slate-50 p-1 rounded-xl border border-slate-200">
                  <span className="px-3 py-1 rounded-lg text-[10px] font-black bg-white text-medical-blue shadow-md">
                    FR
                  </span>
                </div>
              )}

              {/* Logged in Actions */}
              {isLoggedIn && (
                <div className="flex items-center gap-1.5 sm:gap-2 md:gap-3">
                  {/* Dynamic Action Buttons */}
                  {view === "nurse" && (
                    <div className="flex items-center gap-1 sm:gap-2 md:gap-3">
                      {/* Missions */}
                      <button 
                        onClick={() => setIsTasksOpen(!isTasksOpen)}
                        className={`flex flex-col items-center justify-center gap-0.5 sm:gap-1 transition-all active:scale-95 relative ${isTasksOpen ? "opacity-100 scale-105" : "opacity-90 hover:opacity-100 hover:scale-105"}`}
                      >
                        <div className={`w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center relative shadow-lg border border-white/30 overflow-hidden ${isTasksOpen ? "bg-rose-500" : "bg-gradient-to-br from-emerald-400 to-emerald-600"}`}>
                          {isTasksOpen ? <X size={16} className="sm:w-5 sm:h-5 text-white" /> : <ClipboardList size={16} className="sm:w-5 sm:h-5 text-white drop-shadow-md z-10" />}
                          {!isTasksOpen && pendingTasksCount > 0 && (
                            <div className="absolute -top-1 -right-1 w-4 h-4 sm:w-5 sm:h-5 bg-rose-500 text-white text-[9px] sm:text-[10px] font-black rounded-full flex items-center justify-center border-2 border-white animate-pulse">
                              {pendingTasksCount}
                            </div>
                          )}
                        </div>
                        <span className="hidden sm:block text-[9px] font-black text-white/70 uppercase tracking-tighter drop-shadow-sm group-hover:text-white">
                          {isTasksOpen 
                            ? (lang === 'ar' ? 'إغلاق' : (lang === 'en' ? 'Close' : 'Fermer'))
                            : (lang === 'ar' ? 'المهام' : (lang === 'en' ? 'Tasks' : 'Missions'))}
                        </span>
                      </button>

                      {/* Séparateur vertical */}
                      <div className="h-6 sm:h-7 md:h-8 w-[1px] bg-white/25 rounded-full shrink-0 self-center" aria-hidden="true" />

                      <AnimatePresence>
                        {receptionSettings.interfaceConfig?.nurse?.showRegistration !== false && (
                          <>
                            <button 
                              onClick={() => {
                                const next = activeNurseExpander === "registration" ? null : "registration";
                                setActiveNurseExpander(next);
                                if (next) {
                                  window.dispatchEvent(new CustomEvent("close-quran-modal"));
                                }
                                setSelectedPatient(null); 
                                setIsCalendarOpen(false); 
                                setIsAccueilActive(false);
                                setIsHomeDashboardOpen(false);
                                setFormData(getInitialFormData());
                              }}
                              className={`flex flex-col items-center justify-center gap-0.5 sm:gap-1 transition-all active:scale-95 relative ${activeNurseExpander === "registration" ? "opacity-100 scale-105" : "opacity-90 hover:opacity-100 hover:scale-105"}`}
                            >
                              <div className={`w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl flex items-center justify-center shadow-lg border border-white/30 overflow-hidden ${activeNurseExpander === "registration" ? "bg-rose-500" : appTheme.nurseAddGrad}`}>
                                {activeNurseExpander === "registration" ? <X size={16} className="sm:w-5 sm:h-5 text-white" /> : <UserPlus size={16} className="sm:w-5 sm:h-5 text-white drop-shadow-md" />}
                              </div>
                              <span className="hidden sm:block text-[9px] font-black text-white/70 uppercase tracking-tighter drop-shadow-sm">
                                {activeNurseExpander === 'registration' 
                                  ? (lang === 'ar' ? 'إغلاق' : (lang === 'en' ? 'Close' : 'Fermer')) 
                                  : (lang === 'ar' ? 'إضافة' : (lang === 'en' ? 'Add' : 'Ajouter'))}
                              </span>
                            </button>
                            {/* Séparateur vertical */}
                            <div className="h-6 sm:h-7 md:h-8 w-[1px] bg-white/25 rounded-full shrink-0 self-center" aria-hidden="true" />
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  )}

                  {(view === "doctor" || view === "nurse") && (
                    <div className="flex items-center gap-1 sm:gap-2 md:gap-2.5 pr-1">
                      {!isSpecialDisplayMode && renderQuranControl('header')}
                      {/* Bouton rouge Déconnexion / Quitter le programme à gauche du bouton Réduire */}
                      <div className="relative">
                        <button
                          type="button"
                          id="topbar-btn-power"
                          onClick={() => {
                            setIsPrintMenuOpen(false);
                            setHoveredPrintSubmenu(null);
                            setIsQuranMenuOpen(false);
                            setIsIntercomMenuOpen(false);
                            setIsUserMenuOpen(false);
                            setIsPowerMenuOpen((prev) => !prev);
                          }}
                          aria-haspopup="menu"
                          aria-expanded={isPowerMenuOpen}
                          className="flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-b from-[#ff5f57] via-[#e53935] to-[#b71c1c] hover:from-[#ff7069] hover:via-[#ef4444] hover:to-[#c62828] border border-white/60 border-b-[3px] border-b-[#7f1d1d] shadow-[0_6px_14px_-4px_rgba(185,28,28,0.6),inset_0_1px_0_rgba(255,255,255,0.35)] text-white"
                          title={ui.powerMenu.tooltip}
                          aria-label={ui.powerMenu.tooltip}
                        >
                          <Power size={18} strokeWidth={2.75} className="sm:w-5 sm:h-5 text-white drop-shadow-sm transition-transform group-hover:scale-110" aria-hidden="true" />
                        </button>

                        <AnimatePresence>
                          {isPowerMenuOpen && isLoggedIn && (
                            <>
                              <div
                                className="fixed inset-0 z-[120] cursor-default"
                                onClick={() => setIsPowerMenuOpen(false)}
                              />
                              <motion.div
                                role="menu"
                                aria-label={ui.powerMenu.tooltip}
                                initial={{ opacity: 0, y: -8, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -8, scale: 0.95 }}
                                transition={{ duration: 0.16, ease: "easeOut" }}
                                className="absolute top-[calc(100%+10px)] right-0 z-[140] w-60 rounded-2xl bg-white border border-slate-200 border-b-[4px] border-b-slate-300/90 shadow-[0_20px_40px_-12px_rgba(15,23,42,0.28)] p-2 flex flex-col gap-2"
                              >
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={async () => {
                                    setIsPowerMenuOpen(false);
                                    setIsUserMenuOpen(false);
                                    hasUserChangedDoctorFilterRef.current = false;
                                    setIsPrincipalSession(false);
                                    setDoctorSelectedDoctor(null);
                                    await logoutDoctor();
                                    setShowLogin(false);
                                    setShowRoleSelection(false);
                                    setShowLanding(true);
                                  }}
                                  className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-b from-[#178baa] to-[#0c6680] hover:from-[#1a9aba] hover:to-[#0f7490] text-white font-extrabold text-sm border border-white/25 border-b-[3px] border-b-[#084557] shadow-sm flex items-center gap-2.5 transition-all active:translate-y-0.5 cursor-pointer"
                                >
                                  <LogOut size={17} className="shrink-0" aria-hidden="true" />
                                  <span className="whitespace-nowrap">{ui.powerMenu.logout}</span>
                                </button>

                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={async () => {
                                    setIsPowerMenuOpen(false);
                                    if (window.electronAPI?.closeWindow) {
                                      try {
                                        await window.electronAPI.closeWindow();
                                        return;
                                      } catch (err) {
                                        console.error("Electron closeWindow error:", err);
                                      }
                                    }
                                    try {
                                      window.close();
                                    } catch (err) {
                                      console.error("Window close error:", err);
                                    }
                                  }}
                                  className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-b from-[#f43f5e] to-[#be123c] hover:from-[#fb7185] hover:to-[#e11d48] text-white font-extrabold text-sm border border-white/25 border-b-[3px] border-b-[#881337] shadow-sm flex items-center gap-2.5 transition-all active:translate-y-0.5 cursor-pointer"
                                >
                                  <Power size={17} className="shrink-0" aria-hidden="true" />
                                  <span className="whitespace-nowrap">{ui.powerMenu.quit}</span>
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>

                      {/* Bouton Réduire : Ligne __ */}
                      <button 
                        type="button"
                        onClick={handleMinimizeWindow}
                        className={`hidden md:flex items-center justify-center transition-all active:scale-95 group cursor-pointer w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-xl sm:rounded-2xl relative overflow-hidden shadow-lg border border-white/25 bg-gradient-to-br ${appTheme.winCtrlGrad}`}
                        title={lang === 'ar' ? "تصغير البرنامج (إلى شريط المهام)" : (lang === 'en' ? "Minimize program" : "Réduire le programme (vers la barre des tâches)")}
                      >
                        <Minus size={16} strokeWidth={3.5} className="sm:w-5 sm:h-5 md:w-[22px] md:h-[22px] text-white drop-shadow-md z-10 group-hover:scale-110 transition-transform" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {isRolledUp && (
              <div className="flex-1 flex items-center justify-center">
                <motion.button 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => {
                    socketRef.current?.emit("emergency-call", { message: (lang === 'en' ? 'Patient is requesting nurse' : 'Le patient demande un appel') });
                    setSuccessToast({ show: true, message: (lang === 'en' ? 'Request sent' : 'Demande envoyée') });
                    setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
                  }}
                  className="bg-white/20 hover:bg-white/30 text-white px-12 py-4 rounded-3xl flex items-center gap-6 font-black text-2xl sm:text-4xl transition-all animate-pulse shadow-2xl border-4 border-white/30"
                >
                  <PhoneCall size={48} className="text-amber-400" />
                  <span className="tracking-[0.1em]">{lang === 'en' ? 'Request Call' : 'Demander un appel'}</span>
                </motion.button>
              </div>
            )}

            {/* SEARCH BAR: Pleine largeur à côté du bouton menu sur mobile, au centre sur PC */}
            {!isRolledUp && (view === "doctor" || view === "nurse") && (
              <div className="order-2 flex-1 min-w-0 md:me-3 lg:me-6 pt-0 pb-0 border-t-0 mt-0">
                <div className="w-full max-w-4xl md:max-w-none mx-auto px-1 sm:px-2 md:px-0">

                <div className="flex flex-col flex-1 gap-2 min-w-0">
                  <div className="flex items-center group relative w-full">
                    <div className={`absolute inset-0 bg-gradient-r ${isAiSearchMode ? 'from-indigo-400 to-purple-400 opacity-20' : 'from-blue-400 to-emerald-400 opacity-0'} rounded-2xl blur-md group-focus-within:opacity-30 transition-opacity duration-300 pointer-events-none`}></div>
                    <div className="absolute inset-y-0 left-2.5 sm:left-4 flex items-center pointer-events-none text-white/40 group-focus-within:text-white transition-colors z-10">
                      {isAiSearching ? (
                        <Brain size={15} className="sm:w-[18px] sm:h-[18px] animate-pulse text-indigo-400" />
                      ) : isAiSearchMode ? (
                        <Sparkles size={15} className="sm:w-[18px] sm:h-[18px] animate-pulse" />
                      ) : (
                        <Search size={15} className="sm:w-[18px] sm:h-[18px] group-focus-within:rotate-12 transition-transform" />
                      )}
                    </div>
                    <input 
                      id="main-search-input"
                      type="text"
                      name="patient_quick_search_no_autofill"
                      autoComplete="new-password"
                      autoCorrect="off"
                      autoCapitalize="off"
                      spellCheck={false}
                      aria-autocomplete="none"
                      data-lpignore="true"
                      data-form-type="other"
                      role="searchbox"
                      dir={currentQueryVal.length > 0 ? (searchInputLang === 'ar' ? 'rtl' : 'ltr') : (lang === 'ar' ? 'rtl' : 'ltr')}
                      lang={searchInputLang}
                      value={currentQueryVal}
                      onPaste={() => {
                        isPastingSearchRef.current = true;
                        setTimeout(() => {
                          isPastingSearchRef.current = false;
                        }, 50);
                      }}
                      onBeforeInput={(e: any) => {
                        if (isPastingSearchRef.current) return;
                        const data: string | null = e.data ?? e.nativeEvent?.data ?? null;
                        if (!data) return;
                        if (searchInputLang === 'ar') {
                          if ((data === '^' || data === '¨') && Date.now() - lastBracketLeftHandledAtRef.current < 2000) {
                            e.preventDefault();
                            return;
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Escape') {
                          lastKnownSearchValRef.current = "";
                          if (view === 'doctor') {
                            setSearchQuery("");
                            setShowDoctorHeaderSuggestions(false);
                          } else {
                            setNurseSearchQuery("");
                            setShowNurseHeaderSuggestions(false);
                          }
                          setAiSearchResults([]);
                          (e.target as HTMLInputElement).blur();
                          return;
                        }

                        if (e.key === 'Enter') {
                          if (isAiSearchMode) {
                            handleAiSearch();
                          } else {
                            const results = view === 'doctor' ? filteredDoctorHeaderPatients : filteredNurseHeaderPatients;
                            if (results.length > 0) {
                              const firstPatient = results[0];
                              lastKnownSearchValRef.current = "";
                              if (view === 'doctor') {
                                if (isCalendarOpen) {
                                  fetchPatientData(firstPatient.id);
                                  setIsCalendarOpen(false);
                                } else {
                                  fetchPatientData(firstPatient.id);
                                }
                                setIsAccueilActive(false);
                                setSearchQuery("");
                                setShowDoctorHeaderSuggestions(false);
                              } else {
                                if (receptionSettings.interfaceConfig?.nurse?.canOpenDossier) {
                                  setSelectedPatient(firstPatient as DossierPatient);
                                  if (isCalendarOpen) {
                                    setIsCalendarOpen(false);
                                  }
                                  setIsAccueilActive(false);
                                }
                                setNurseSearchQuery("");
                                setShowNurseHeaderSuggestions(false);
                              }
                            }
                          }
                          return;
                        }

                        if (!e.ctrlKey && !e.metaKey && !e.altKey) {
                          const inputEl = e.currentTarget;
                          const insertConverted = (text: string) => {
                            e.preventDefault();
                            const baseVal = inputEl.value;
                            const start = inputEl.selectionStart ?? baseVal.length;
                            const end = inputEl.selectionEnd ?? baseVal.length;
                            const nextVal = baseVal.slice(0, start) + text + baseVal.slice(end);
                            const nextCursor = start + text.length;
                            inputEl.value = nextVal;
                            try {
                              inputEl.setSelectionRange(nextCursor, nextCursor);
                            } catch {}
                            lastKnownSearchValRef.current = nextVal;
                            if (view === 'doctor') {
                              setSearchQuery(nextVal);
                              setShowDoctorHeaderSuggestions(true);
                            } else {
                              setNurseSearchQuery(nextVal);
                              setShowNurseHeaderSuggestions(true);
                            }
                            if (!nextVal.trim()) {
                              setAiSearchResults([]);
                            }
                            requestAnimationFrame(() => {
                              if (document.activeElement === inputEl) {
                                try {
                                  inputEl.setSelectionRange(nextCursor, nextCursor);
                                } catch {}
                              }
                            });
                          };

                          if (searchInputLang === 'ar') {
                            if (e.code === 'Space') {
                              insertConverted(' ');
                              return;
                            }
                            if (e.code === 'BracketLeft' && !e.shiftKey) {
                              lastBracketLeftHandledAtRef.current = Date.now();
                            }
                            if (!/[\u0600-\u06FF]/.test(e.key)) {
                              const arChar = e.shiftKey
                                ? SEARCH_AR_SHIFT_KEY_MAP[e.code]
                                : SEARCH_AR_KEY_MAP[e.code];
                              if (arChar) {
                                insertConverted(arChar);
                              }
                            }
                          } else if (searchInputLang === 'fr') {
                            if (/[\u0600-\u06FF]/.test(e.key)) {
                              const frChar = SEARCH_FR_AZERTY_KEY_MAP[e.code];
                              if (frChar) {
                                const isUpper = e.shiftKey || e.getModifierState?.('CapsLock');
                                insertConverted(isUpper && /^[a-z]$/.test(frChar) ? frChar.toUpperCase() : frChar);
                              }
                            }
                          }
                        }
                      }}
                      onChange={(e) => {
                        const inputEl = e.currentTarget;
                        let val = e.target.value;

                        if (!isPastingSearchRef.current) {
                          const prev = lastKnownSearchValRef.current;
                          let p = 0;
                          while (p < prev.length && p < val.length && prev[p] === val[p]) p++;
                          let s = 0;
                          while (
                            s < prev.length - p &&
                            s < val.length - p &&
                            prev[prev.length - 1 - s] === val[val.length - 1 - s]
                          ) {
                            s++;
                          }
                          const inserted = val.slice(p, val.length - s);

                          if (inserted.length > 0) {
                            let convertedInserted = inserted;
                            if (searchInputLang === 'ar') {
                              const recentDeadBracket = Date.now() - lastBracketLeftHandledAtRef.current < 2500;
                              convertedInserted = Array.from(inserted)
                                .map((ch) => {
                                  if (ch === '^' || ch === '¨') {
                                    return recentDeadBracket ? '' : 'ج';
                                  }
                                  return SEARCH_FR_CHAR_TO_AR_MAP[ch] ?? ch;
                                })
                                .join('');
                            } else if (searchInputLang === 'fr') {
                              convertedInserted = convertedInserted.replace(/لا/g, 'b');
                              convertedInserted = Array.from(convertedInserted)
                                .map((ch) => SEARCH_AR_CHAR_TO_FR_MAP[ch] ?? ch)
                                .join('');
                            }

                            if (convertedInserted !== inserted) {
                              val = val.slice(0, p) + convertedInserted + val.slice(val.length - s);
                              const nextCursor = p + convertedInserted.length;
                              inputEl.value = val;
                              try {
                                inputEl.setSelectionRange(nextCursor, nextCursor);
                              } catch {}
                            }
                          }
                        }

                        lastKnownSearchValRef.current = val;
                        if (view === 'doctor') {
                           setSearchQuery(val);
                           setShowDoctorHeaderSuggestions(true);
                        } else {
                           setNurseSearchQuery(val);
                           setShowNurseHeaderSuggestions(true);
                        }
                        if (!val.trim()) {
                          setAiSearchResults([]);
                        }
                      }}
                      onFocus={() => {
                        lastKnownSearchValRef.current = currentQueryVal;
                        if (view === 'doctor') setShowDoctorHeaderSuggestions(true);
                        else setShowNurseHeaderSuggestions(true);
                        setIsSearchInputFocused(true);
                      }}
                      onBlur={() => {
                        setTimeout(() => {
                          if (view === 'doctor') {
                            setShowDoctorHeaderSuggestions(false);
                            setSearchQuery("");
                          } else {
                            setShowNurseHeaderSuggestions(false);
                            setNurseSearchQuery("");
                          }
                          setAiSearchResults([]);
                          setIsSearchInputFocused(false);
                        }, 250);
                      }}
                      placeholder={lang === 'ar' ? 'بحث سريع عن مريض...' : (lang === 'en' ? 'Quick patient search...' : "Recherche rapide de patient...")}
                      className={`w-full h-11 ${
                        isAiSearchMode 
                          ? 'bg-indigo-950/20 border-indigo-500/40 ring-4 ring-indigo-500/10' 
                          : appTheme.searchInputClass
                      } border rounded-xl sm:rounded-2xl text-[12px] sm:text-[14px] md:text-[15px] font-extrabold outline-none transition-all shadow-lg pr-14 sm:pr-16 pl-9 sm:pl-11 ${
                        lang === 'ar' ? 'text-right' : 'text-left'
                      }`}
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        const nextLang: 'ar' | 'fr' = searchInputLang === 'ar' ? 'fr' : 'ar';
                        setSearchInputLang(nextLang);
                        const inputEl = document.getElementById('main-search-input') as HTMLInputElement | null;
                        inputEl?.focus();
                      }}
                      title={lang === 'ar' ? "تغيير لغة كتابة البحث (FR / AR)" : (lang === 'en' ? "Switch search input language (FR / AR)" : "Changer la langue de saisie de la recherche (FR / AR)")}
                      className={`absolute top-1/2 -translate-y-1/2 right-2 sm:right-2.5 z-10 px-2 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border transition-all cursor-pointer active:scale-95 ${
                        searchInputLang === 'ar'
                          ? 'bg-emerald-500/20 border-emerald-300/40 text-emerald-100 hover:bg-emerald-500/35'
                          : 'bg-white/10 border-white/20 text-white/80 hover:bg-white/20 hover:text-white'
                      }`}
                    >
                      {searchInputLang.toUpperCase()}
                    </button>
                    
                    {/* Suggestions Dropdown (Desktop) */}
                    <AnimatePresence>
                      {((view === 'doctor' && showDoctorHeaderSuggestions && searchQuery.trim().length >= 1) || (view === 'nurse' && showNurseHeaderSuggestions && nurseSearchQuery.trim().length >= 1)) && (
                        <motion.div
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: 10 }}
                          dir={lang === 'ar' ? 'rtl' : 'ltr'}
                          className="absolute top-full mt-3 left-0 right-0 bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden z-[120] ring-4 ring-black/5"
                        >
                          <div className="p-4 bg-slate-50/80 backdrop-blur-md border-b border-slate-100 flex items-center justify-between">
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                              {isAiSearchMode && aiSearchResults.length > 0 && <Brain size={12} className="text-indigo-500 animate-pulse" />}
                              {isAiSearchMode && aiSearchResults.length > 0 
                                ? (lang === 'ar' ? 'نتائج مطابقة الذكاء الاصطناعي' : (lang === 'en' ? 'AI Semantic Matches' : 'Matches Sémantiques IA'))
                                : (lang === 'ar' ? 'نتائج البحث' : (lang === 'en' ? 'Search Results' : 'Résultats de recherche'))
                              }
                            </span>
                          </div>
                          <div className="max-h-[420px] overflow-y-auto custom-scrollbar">
                            {(view === 'doctor' ? filteredDoctorHeaderPatients : filteredNurseHeaderPatients).map((p, idx) => (
                              <div
                                key={`header-p-${p.id || 'p'}-${idx}`}
                                onClick={() => {
                                  setIsChargesModalOpen(false);
                                  setIsConsommablesModalOpen(false);
                                  setIsRemindersModalOpen(false);
                                  setIsUnifiedSettingsOpen(false);
                                  setIsAllPatientsView(false);
                                  setIsAccueilActive(false);
                                  if (view === 'doctor') {
                                    if (isCalendarOpen) { fetchPatientData(p.id); setIsCalendarOpen(false); }
                                    else fetchPatientData(p.id);
                                    setSearchQuery("");
                                    setShowDoctorHeaderSuggestions(false);
                                  } else {
                                    if (receptionSettings.interfaceConfig?.nurse?.canOpenDossier) {
                                      setSelectedPatient(p as DossierPatient);
                                      if (isCalendarOpen) { setIsCalendarOpen(false); }
                                    }
                                    setNurseSearchQuery("");
                                    setShowNurseHeaderSuggestions(false);
                                  }
                                }}
                                className={`w-full px-5 py-4 flex items-center justify-between ${['woman', 'femme', 'female', 'أنثى'].includes(String(p.gender || '').toLowerCase()) ? 'hover:bg-pink-50/50' : 'hover:bg-blue-50/50'} transition-all border-b border-slate-50 last:border-0 group cursor-pointer`}
                              >
                                <div className="flex items-center gap-4">
                                  <div className={`w-11 h-11 rounded-full shrink-0 overflow-hidden shadow-sm ring-2 ${['woman', 'femme', 'female', 'أنثى'].includes(String(p.gender || '').toLowerCase()) ? 'ring-pink-200 group-hover:ring-pink-500' : 'ring-blue-200 group-hover:ring-blue-500'} transition-all`}>
                                    <PatientAvatar patient={p} className="w-full h-full" />
                                  </div>
                                  <div className={lang === 'ar' ? 'text-right' : 'text-left'}>
                                    <p className={`text-sm font-black text-slate-800 ${['woman', 'femme', 'female', 'أنثى'].includes(String(p.gender || '').toLowerCase()) ? 'group-hover:text-pink-600' : 'group-hover:text-blue-700'} transition-colors uppercase flex flex-wrap items-center gap-2`}>
                                      <span>{p.full_name}</span>
                                      {p.phone && (
                                        <span className="px-1.5 py-0.5 text-[10px] font-bold text-slate-500 bg-slate-100 rounded border border-slate-200/60 font-mono tracking-wider">
                                          {p.phone}
                                        </span>
                                      )}
                                    </p>
                                    <p className="text-[11px] font-bold text-slate-400">
                                      {p.age} {t.years} • {p.gender === 'man' ? t.man : t.woman}
                                    </p>
                                  </div>
                                </div>
                                <div className={`${lang === 'ar' ? 'text-left items-start' : 'text-right items-end'} flex flex-col gap-1 font-mono`}>
                                  <span className={`text-[10px] font-black ${['woman', 'femme', 'female', 'أنثى'].includes(String(p.gender || '').toLowerCase()) ? 'text-pink-600 bg-pink-50 border-pink-100' : 'text-blue-600 bg-blue-50 border-blue-100'} px-2.5 py-1 rounded-lg border shadow-sm font-mono`}>ID: {p.id}</span>
                                  {(() => {
                                    const ptTreatments = treatments.filter(tr => String(tr.patientId) === String(p.id));
                                    const debtAmount = logic.getPatientCreditSummary(ptTreatments, undefined, p).totalCredit;
                                    if (debtAmount > 0) {
                                      return (
                                        <span className="text-[10px] font-black text-rose-600 bg-rose-50 px-2.5 py-1 rounded-lg border border-rose-100 shadow-sm flex items-center gap-1">
                                          <DollarSign size={10} className="stroke-[3]" />
                                          <span dir={lang === 'ar' ? 'rtl' : 'ltr'}><span dir="ltr">{debtAmount.toLocaleString()}</span> {currency}</span>
                                        </span>
                                      );
                                    }
                                    return null;
                                  })()}
                                  {p.phone && (
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        let clean = p.phone!.replace(/\D/g, "");
                                        if (clean.startsWith("0")) {
                                          clean = "213" + clean.substring(1);
                                        } else if (!clean.startsWith("213") && (clean.startsWith("5") || clean.startsWith("6") || clean.startsWith("7"))) {
                                          clean = "213" + clean;
                                        }
                                        window.open(`https://wa.me/${clean}`, "_blank");
                                      }}
                                      className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 text-emerald-600 rounded-lg hover:bg-emerald-500 hover:text-white transition-all text-[9px] font-black uppercase tracking-tighter cursor-pointer border border-emerald-100 shadow-sm"
                                    >
                                      <MessageCircle size={10} />
                                      <span>WhatsApp</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>

                          <button
                            type="button"
                            onMouseDown={(e) => e.preventDefault()}
                            onClick={view === 'doctor' ? handleAddPatientFromSearch : handleNurseAddPatientFromSearch}
                            className="w-full px-4 sm:px-5 py-3.5 flex items-center justify-between gap-4 bg-gradient-to-r from-emerald-50 via-teal-50/60 to-white hover:from-emerald-100/80 hover:via-emerald-50 hover:to-emerald-50/40 transition-all group border-t-2 border-emerald-200/80 cursor-pointer active:scale-[0.995]"
                          >
                            <div className="flex items-center gap-3.5 min-w-0">
                              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/20 group-hover:scale-105 transition-transform shrink-0">
                                <UserPlus size={20} strokeWidth={2.4} />
                              </div>
                              <div className={`min-w-0 ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-black text-slate-900 group-hover:text-emerald-800 transition-colors">
                                    {lang === 'ar' ? 'إضافة مريض :' : (lang === 'en' ? 'Add patient:' : 'Ajouter un patient :')}
                                  </span>
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-lg bg-emerald-600/10 text-emerald-800 border border-emerald-300/70 font-black text-[13px] tracking-tight max-w-[220px] truncate">
                                    {view === 'doctor' ? searchQuery : nurseSearchQuery}
                                  </span>
                                </div>
                                <p className="text-[11px] font-semibold text-emerald-700/80 mt-0.5">
                                  {lang === 'ar' ? 'مريض جديد؟ انقر للتسجيل السريع' : (lang === 'en' ? 'New patient? Click to register' : 'Nouveau patient ? Cliquez pour créer le dossier')}
                                </p>
                              </div>
                            </div>

                            <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 group-hover:bg-emerald-700 text-white text-xs font-black uppercase tracking-wider shadow-sm shadow-emerald-600/25 transition-all shrink-0">
                              <span>{lang === 'ar' ? 'إنشاء ملف' : (lang === 'en' ? 'Create' : 'Créer fiche')}</span>
                              <ArrowRight size={14} className={`${lang === 'ar' ? 'rotate-180 group-hover:-translate-x-0.5' : 'group-hover:translate-x-0.5'} transition-transform`} />
                            </span>
                          </button>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

              {/* Active Filter Tags */}
              <AnimatePresence>
                {activeFilters.length > 0 && !isSpecialDisplayMode && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="flex flex-wrap gap-2 overflow-hidden px-1 mb-2"
                  >
                    {activeFilters.map(filterId => {
                      const labels: Record<string, any> = {
                        debtors: { en: 'Debtors', fr: 'Débiteurs' },
                        today: { en: 'Today\'s RDV', fr: 'RDV Aujourd\'hui' },
                        chronic: { en: 'Chronic Diseases', fr: 'Chronique' },
                        incomplete: { en: 'Incomplete RDV', fr: 'RDV Incomplets' }
                      };
                      const label = labels[filterId];
                      return (
                        <motion.div
                          key={filterId}
                          initial={{ scale: 0.8 }}
                          animate={{ scale: 1 }}
                          className="bg-white/10 backdrop-blur-md border border-white/20 px-3 py-1.5 rounded-xl flex items-center gap-2 group transition-all hover:bg-white/20"
                        >
                          <span className="text-[10px] font-black text-white uppercase tracking-widest whitespace-nowrap">
                            {lang === 'en' ? label?.en : label?.fr}
                          </span>
                          <button 
                            onClick={() => setActiveFilters(prev => prev.filter(id => id !== filterId))}
                            className="w-4 h-4 rounded-full flex items-center justify-center text-white/40 hover:bg-rose-500 hover:text-white transition-all cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        </motion.div>
                      );
                    })}
                    {activeFilters.length > 0 && (
                      <button 
                        onClick={() => setActiveFilters([])}
                        className="text-[9px] font-black text-white/60 uppercase tracking-widest hover:text-white transition-all underline underline-offset-4 px-2 cursor-pointer"
                      >
                        Tout effacer
                      </button>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

          </div>
              </div>
            )}
            </div>
          </div>
        </header>

      {isOverlayBelowHeaderOpen && (
        <div style={{ height: 'var(--app-header-height, 74px)' }} aria-hidden="true" className="print:hidden" />
      )}

      {/* Main App Content with Roll-up Animation */}
      <AnimatePresence>
        {!isRolledUp && !isSpecialDisplayMode && (
          <motion.div
            key="main-app-content"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ 
              type: "spring",
              stiffness: 260,
              damping: 25,
              opacity: { duration: 0.2 }
            }}
            className="origin-top"
          >
            {/* All Patients List View Overlay */}
            <AnimatePresence>
              {isAllPatientsView && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] ${appTheme.pageBgClass} z-[90] overflow-y-auto pb-20`}
            style={{ backgroundColor: appTheme.pageBgHex }}
          >
            <div className="max-w-7xl mx-auto px-4 py-8">
              {/* Single-row toolbar: Close button + Doctor selector to the left of the Filter Bar */}
              <div className="mb-5 flex flex-wrap lg:flex-nowrap items-center justify-start gap-2.5" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                <button
                  onClick={() => {
                    setIsAllPatientsView(false);
                    setCategorySearchQuery("");
                    setAllPatientsFilter('all');
                  }}
                  aria-label="Fermer"
                  className="w-11 h-11 rounded-2xl bg-white shadow-[0_8px_30px_rgb(0,0,0,0.06)] flex items-center justify-center text-slate-600 hover:text-medical-blue hover:scale-105 active:scale-95 transition-all border border-slate-200 cursor-pointer shrink-0"
                >
                  <X size={20} />
                </button>

                {view === 'doctor' && !restrictedDoctorName && visibleDoctorOptionsList.length > 1 && (() => {
                  const activeAllPatientsDoc = effectiveDoctorSelectedDoctor;
                  const selectedDocThemeIdx = activeAllPatientsDoc
                    ? visibleDoctorOptionsList.findIndex((doc) =>
                        logic.matchesDoctorFilter(doc.name, activeAllPatientsDoc)
                      )
                    : -1;
                  const matchedAllPatientsDoc = selectedDocThemeIdx >= 0
                    ? visibleDoctorOptionsList[selectedDocThemeIdx]
                    : null;
                  const allPatientsDocLabel = activeAllPatientsDoc
                    ? (matchedAllPatientsDoc?.name || activeAllPatientsDoc)
                    : 'Tous les médecins';
                  const selectedDocTheme =
                    selectedDocThemeIdx >= 0
                      ? logic.DOCTOR_COLOR_THEMES[selectedDocThemeIdx % logic.DOCTOR_COLOR_THEMES.length]
                      : activeAllPatientsDoc
                        ? logic.DOCTOR_COLOR_THEMES[0]
                        : null;

                  return (
                    <div ref={allPatientsDoctorMenuRef} className="relative shrink-0 z-[75]">
                      <button
                        type="button"
                        onClick={() => setIsAllPatientsDoctorMenuOpen((prev) => !prev)}
                        title={
                          activeAllPatientsDoc
                            ? `Médecin affiché : ${allPatientsDocLabel}`
                            : `Affichage : ${allPatientsDocLabel}`
                        }
                        aria-label="Filtrer par médecin"
                        aria-expanded={isAllPatientsDoctorMenuOpen}
                        style={selectedDocTheme ? { backgroundColor: selectedDocTheme.buttonBgHex } : undefined}
                        className={`relative h-11 px-3.5 rounded-2xl border-2 flex items-center gap-2 transition-all duration-200 shadow-sm cursor-pointer active:scale-95 max-w-[180px] ${
                          activeAllPatientsDoc
                            ? 'text-white border-transparent ring-2 ring-sky-300/70'
                            : 'bg-white border-slate-400 text-slate-800 hover:bg-slate-900 hover:text-white hover:border-slate-900'
                        }`}
                      >
                        <Stethoscope size={16} className="shrink-0" />
                        <span className="text-xs font-black truncate leading-none">
                          {allPatientsDocLabel}
                        </span>
                        <ChevronDown
                          size={14}
                          className={`shrink-0 opacity-80 transition-transform duration-150 ${isAllPatientsDoctorMenuOpen ? 'rotate-180' : ''}`}
                        />
                        {activeAllPatientsDoc && (
                          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-emerald-400 border-2 border-white shadow-xs" />
                        )}
                      </button>

                      {isAllPatientsDoctorMenuOpen && (
                        <div
                          style={{ backgroundColor: appTheme.historySummaryBgHex }}
                          className={`absolute ${lang === 'ar' ? 'right-0' : 'left-0'} top-full mt-2 w-[250px] sm:w-[275px] ${appTheme.historySummaryBgClass} backdrop-blur-xl border ${appTheme.tableHeadBorderClass} rounded-2xl shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] p-3 ${appTheme.odontogramDetailText} ring-1 ring-white/80 z-[95]`}
                        >
                          <div className="px-1 pb-2 mb-2 border-b border-slate-300/60 text-[10px] font-black uppercase tracking-wider text-slate-600">
                            Affichage uniquement
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              handleDoctorViewFilterChange(null);
                              setIsAllPatientsDoctorMenuOpen(false);
                            }}
                            className={`w-full rounded-xl px-2.5 py-2 border transition-all mb-2 flex items-center justify-between gap-2 text-left cursor-pointer ${
                              !activeAllPatientsDoc
                                ? 'bg-white/95 border-slate-300 shadow-xs'
                                : 'bg-white/75 border-white/80 hover:bg-white/95'
                            }`}
                          >
                            <span className="text-xs font-black text-slate-900 flex items-center gap-2 truncate">
                              <Users size={14} className="text-slate-600 shrink-0" />
                              <span className="truncate">Tout afficher</span>
                            </span>
                            {!activeAllPatientsDoc && (
                              <Check size={13} className="text-slate-700 shrink-0 stroke-[3]" />
                            )}
                          </button>

                          {(() => {
                            const principalAllPatientsOptions = visibleDoctorOptionsList.filter((doc) =>
                              logic.matchesDoctorFilter(doc.name, defaultPrincipalDoctorName)
                            );
                            const dropdownDoctorsForAllPatients =
                              principalAllPatientsOptions.length > 0
                                ? principalAllPatientsOptions
                                : visibleDoctorOptionsList.slice(0, 1);

                            return (
                              <div className="flex flex-col gap-2 max-h-[290px] overflow-y-auto pr-0.5 custom-scrollbar">
                                {dropdownDoctorsForAllPatients.map((doc) => {
                                  const themeIdx = visibleDoctorOptionsList.findIndex((d) =>
                                    logic.matchesDoctorFilter(d.name, doc.name)
                                  );
                                  const docTheme =
                                    logic.DOCTOR_COLOR_THEMES[(themeIdx >= 0 ? themeIdx : 0) % logic.DOCTOR_COLOR_THEMES.length];
                                  const isSelectedDoc = logic.matchesDoctorFilter(activeAllPatientsDoc, doc.name);
                                  return (
                                    <button
                                      key={doc.id || doc.name}
                                      type="button"
                                      onClick={() => {
                                        handleDoctorViewFilterChange(doc.name);
                                        setIsAllPatientsDoctorMenuOpen(false);
                                      }}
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
                                })}
                              </div>
                            );
                          })()}
                        </div>
                      )}
                    </div>
                  );
                })()}

                {/* Icon-based Filter Bar (always visible) */}
                <div
                  className={`${appTheme.filterBarBgClass} backdrop-blur-md rounded-[28px] p-1.5 border border-slate-200 shadow-lg flex flex-wrap lg:flex-nowrap items-center justify-center gap-1.5 min-w-0`}
                  style={{ backgroundColor: appTheme.filterBarBgHex }}
                >
                  {[
                    { id: 'all', icon: Users, en: 'All', fr: 'Tous', ar: 'الكل', color: 'blue' },
                    { id: 'debtors', icon: Wallet, en: 'Debtors', fr: 'Dettes', ar: 'الديون', color: 'rose' },
                    { id: 'incomplete', icon: UserMinus, en: 'Incomplete Care', fr: 'Soins incomplets', ar: 'علاجات غير مكتملة', color: 'amber' },
                    { id: 'diseases', icon: ClipboardList, en: 'Info', fr: 'Infos Gen.', ar: 'معلومات عامة', color: 'yellow' },
                    { id: 'phone', icon: Phone, en: 'Phones', fr: 'Tél', ar: 'الهواتف', color: 'emerald' },
                    { id: 'obs', icon: FileEdit, en: 'Notes', fr: 'Notes', ar: 'ملاحظات', color: 'purple' },
                    { id: 'appointments', icon: Calendar, en: 'Appointments', fr: 'RDV', ar: 'المواعيد', color: 'indigo' },
                    { id: 'odf', icon: Smile, label: ui.allPatients.odf, color: 'violet' },
                    { id: 'prothese', icon: Layers, label: ui.allPatients.prothese, color: 'cyan' },
                  ].map((f: any) => {
                    const isActive = allPatientsFilter === f.id;
                    const Icon = f.icon;
                    return (
                      <button
                        key={f.id}
                        onClick={() => {
                          const nextFilter =
                            allPatientsFilter === f.id && f.id !== 'all'
                              ? 'all'
                              : f.id;
                          setAllPatientsFilter(nextFilter);
                          if (nextFilter !== 'obs') setObsSearchQuery("");
                          if (nextFilter === 'odf' && allPatientsFilter !== 'odf') {
                            setOdfPeriod('all');
                          }
                          if (nextFilter === 'prothese' && allPatientsFilter !== 'prothese') {
                            setProtheseSubFilter('all');
                          }
                        }}
                        className={`flex items-center gap-2 px-3.5 py-2.5 rounded-2xl transition-all relative overflow-hidden group cursor-pointer border whitespace-nowrap ${isActive ? 'bg-medical-blue text-white border-medical-blue shadow-lg scale-105' : 'bg-white text-slate-700 border-slate-200/80 hover:border-medical-blue/30 hover:text-medical-blue hover:shadow-md'}`}
                      >
                        <Icon size={16} className={isActive ? 'text-white' : 'group-hover:scale-110 transition-transform'} />
                        <span className="text-[10px] font-black uppercase tracking-wider">
                          {f.label ? f.label : (lang === 'ar' ? f.ar : (lang === 'en' ? f.en : f.fr))}
                        </span>
                        {isActive && (
                          <motion.div layoutId="filter-active" className="absolute inset-0 bg-medical-blue -z-10" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Bouton bascule Tableau classique / compact aligné à l'extrême droite */}
                <button
                  id="all-patients-compact-toggle"
                  data-testid="toggle-all-patients-compact"
                  type="button"
                  onClick={handleToggleAllPatientsCompactView}
                  aria-pressed={isAllPatientsCompactView}
                  aria-label={isAllPatientsCompactView ? 'Passer en tableau classique' : 'Passer en tableau compact'}
                  title={isAllPatientsCompactView ? 'Passer en tableau classique' : 'Passer en tableau compact'}
                  className={`ms-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition-all shadow-xs cursor-pointer select-none active:scale-95 ${
                    isAllPatientsCompactView
                      ? 'bg-cyan-700 border-cyan-700 text-white hover:bg-cyan-800 shadow-sm'
                      : 'bg-white border-slate-300 text-slate-600 hover:text-cyan-700 hover:border-cyan-300 hover:bg-cyan-50/60'
                  }`}
                >
                  <Rows3 size={18} className="stroke-[2.2]" />
                </button>
              </div>

              {/* Appointment Period Sub-menu */}
              <AnimatePresence>
                {allPatientsFilter === 'appointments' && (
                  <motion.div
                    initial={{ y: -10, opacity: 0, height: 0 }}
                    animate={{ y: 0, opacity: 1, height: 'auto' }}
                    exit={{ y: -10, opacity: 0, height: 0 }}
                    className="mb-6 flex justify-center"
                  >
                    <div className="bg-white/40 backdrop-blur-sm p-1 rounded-2xl flex items-center gap-1 border border-white/50 shadow-sm">
                      {[
                        { id: 'today', en: 'Today', fr: 'Aujourd\'hui', ar: 'اليوم' },
                        { id: 'tomorrow', en: 'Tomorrow', fr: 'Demain', ar: 'غداً' },
                        { id: 'week', en: 'This Week', fr: 'Cette Semaine', ar: 'هذا الأسبوع' },
                        { id: 'month', en: 'This Month', fr: 'Ce Mois', ar: 'هذا الشهر' },
                        { id: 'custom_month', en: 'Specific Month', fr: 'Mois spécifique', ar: 'شهر محدد' },
                        { id: 'year', en: 'Full Year', fr: 'Toute l\'année', ar: 'كامل السنة' },
                      ].map((p: any) => (
                        <button
                          key={p.id}
                          onClick={() => setAppointmentPeriod(p.id)}
                          className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer ${appointmentPeriod === p.id ? 'bg-indigo-500 text-white shadow-md shadow-indigo-100' : 'text-slate-500 hover:bg-white/60'}`}
                        >
                          {lang === 'ar' ? p.ar : (lang === 'en' ? p.en : p.fr)}
                        </button>
                      ))}
                      
                      {appointmentPeriod === 'custom_month' && (
                        <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} className="flex items-center gap-2 ps-2 border-s border-slate-200 ms-1">
                          <input 
                            type="month" 
                            value={customMonth}
                            onChange={(e) => setCustomMonth(e.target.value)}
                            className="bg-white/80 border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-bold outline-none focus:border-indigo-300"
                          />
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sous-menu ODF (Mêmes périodes que RDV + Retard RDV) */}
              <AnimatePresence>
                {allPatientsFilter === 'odf' && (
                  <motion.div
                    initial={{ y: -10, opacity: 0, height: 0 }}
                    animate={{ y: 0, opacity: 1, height: 'auto' }}
                    exit={{ y: -10, opacity: 0, height: 0 }}
                    className="mb-6 flex justify-center"
                  >
                    <div className="bg-white/40 backdrop-blur-sm p-1 rounded-2xl flex flex-wrap items-center justify-center gap-1 border border-white/50 shadow-sm">
                      {[
                        { id: 'all', label: ui.allPatients.filterAll },
                        { id: 'today', label: ui.allPatients.filterToday },
                        { id: 'tomorrow', label: ui.allPatients.filterTomorrow },
                        { id: 'week', label: ui.allPatients.filterWeek },
                        { id: 'month', label: ui.allPatients.filterMonth },
                        { id: 'custom_month', label: ui.allPatients.filterCustomMonth },
                        { id: 'year', label: ui.allPatients.filterYear },
                        { id: 'retard', label: ui.allPatients.filterLateAppt, isRetard: true },
                      ].map((p) => {
                        const isSelected = odfPeriod === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setOdfPeriod(p.id as any)}
                            className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all cursor-pointer flex items-center gap-1.5 ${
                              p.isRetard
                                ? isSelected
                                  ? 'bg-rose-600 text-white shadow-md shadow-rose-200'
                                  : 'text-rose-600 hover:bg-rose-50/90'
                                : isSelected
                                  ? 'bg-indigo-500 text-white shadow-md shadow-indigo-100'
                                  : 'text-slate-500 hover:bg-white/60'
                            }`}
                          >
                            <span>{p.label}</span>
                            {p.isRetard && odfRetardCount > 0 && (
                              <span
                                className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ${
                                  isSelected
                                    ? 'bg-white text-rose-600'
                                    : 'bg-rose-100 text-rose-700'
                                }`}
                              >
                                {odfRetardCount}
                              </span>
                            )}
                          </button>
                        );
                      })}

                      {odfPeriod === 'custom_month' && (
                        <motion.div initial={{ width: 0, opacity: 0 }} animate={{ width: 'auto', opacity: 1 }} className="flex items-center gap-2 ps-2 border-s border-slate-200 ms-1">
                          <input
                            type="month"
                            value={odfCustomMonth}
                            onChange={(e) => setOdfCustomMonth(e.target.value)}
                            className="bg-white/80 border border-slate-200 rounded-lg px-2 py-1 text-[10px] font-bold outline-none focus:border-indigo-300"
                          />
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Sous-menu Prothèse (Prothèse totale, Prothèse partielle, Bridge, Implants) */}
              <AnimatePresence>
                {allPatientsFilter === 'prothese' && (
                  <motion.div
                    initial={{ y: -6, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -6, opacity: 0 }}
                    transition={{ duration: 0.15 }}
                    className="mb-5 flex justify-center"
                  >
                    <div
                      data-prothese-subfilter-bar="true"
                      className="bg-white/90 backdrop-blur-sm p-1.5 rounded-2xl flex flex-wrap items-center justify-center gap-1.5 border border-slate-200/90 shadow-sm"
                    >
                      {PROTHESE_SUB_FILTER_OPTIONS.map((opt) => {
                        const isSelected = protheseSubFilter === opt.id;
                        const count = protheseSubFilterCounts[opt.id];
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setProtheseSubFilter(opt.id)}
                            className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-2 border ${
                              isSelected
                                ? 'bg-medical-blue text-white border-medical-blue shadow-sm'
                                : 'bg-slate-50/90 text-slate-700 border-slate-200/80 hover:bg-white hover:border-medical-blue/40 hover:text-medical-blue'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none tabular-nums ${
                                isSelected
                                  ? 'bg-white text-medical-blue'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {count}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Patient Table Card */}
              <div className="bg-white rounded-xl sm:rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
                <div className="overflow-x-auto flex-1">
                    <table
                      data-testid={isAllPatientsCompactView ? 'all-patients-compact-table' : 'all-patients-classic-table'}
                      className={`w-full border-collapse ${isAllPatientsCompactView ? 'text-xs' : 'text-sm'}`}
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                    >
                      <thead className={`${appTheme.tableHeadBgClass} ${appTheme.tableHeadBorderClass} text-white ${isAllPatientsCompactView ? 'text-[11px] font-extrabold shadow-sm' : 'text-[11.5px] font-black shadow-md'} uppercase tracking-wider border-b-2 sticky top-0 z-20`}>
                        <tr className={`${isAllPatientsCompactView ? '' : 'h-12 '}${appTheme.tableHeadBgClass}`}>
                          <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                            {lang === 'ar' ? 'الاسم واللقب' : (lang === 'en' ? 'First & Last Name' : 'Nom & Prénom')}
                          </th>
                          <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                            {lang === 'ar' ? 'العمر' : (lang === 'en' ? 'Age' : 'Âge')}
                          </th>
                          <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                            {lang === 'ar' ? 'الهاتف' : (lang === 'en' ? 'Phone' : 'Tél')}
                          </th>
                          {allPatientsFilter === 'debtors' && (
                            <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                              {lang === 'ar' ? 'الديون' : (lang === 'en' ? 'Debts' : 'Dettes')}
                            </th>
                          )}
                          {allPatientsFilter === 'diseases' && (
                            <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                              {lang === 'ar' ? 'معلومات عامة' : (lang === 'en' ? 'General Information' : 'Informations Générales')}
                            </th>
                          )}
                          {(allPatientsFilter === 'all' || allPatientsFilter === 'debtors' || allPatientsFilter === 'odf' || allPatientsFilter === 'prothese') && (
                            <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                              {lang === 'ar' ? 'آخر زيارة' : (lang === 'en' ? 'Last Visit' : 'Dernière visite')}
                            </th>
                          )}
                          {allPatientsFilter === 'odf' && (
                            <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                              {ui.allPatients.nextAppointment}
                            </th>
                          )}
                          <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 last:border-e-0 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                            {ui.allPatients.performedAct}
                          </th>
                          {allPatientsFilter === 'debtors' && (
                            <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 last:border-e-0 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                              {lang === 'ar' ? 'معلومات عامة' : (lang === 'en' ? 'General Information' : 'Informations Générales')}
                            </th>
                          )}
                          {allPatientsFilter === 'incomplete' && (
                             <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 last:border-e-0 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                               {lang === 'ar' ? 'آخر زيارة' : (lang === 'en' ? 'Last Visit' : 'Dernière visite')}
                             </th>
                          )}
                          {allPatientsFilter === 'obs' && (
                             <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 last:border-e-0 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                               {lang === 'ar' ? 'ملاحظات' : (lang === 'en' ? 'Observations' : 'Observations')}
                             </th>
                          )}
                          {allPatientsFilter === 'incomplete' && (
                             <th className={`${appTheme.tableHeadBgClass} ${isAllPatientsCompactView ? 'px-3.5 py-2.5 font-extrabold' : 'px-4 py-3.5 font-black'} border-e border-white/15 last:border-e-0 text-white tracking-wider whitespace-nowrap ${lang === 'ar' ? 'text-right' : 'text-left'}`}>
                               {lang === 'ar' ? 'المتبقي' : (lang === 'en' ? 'Rest' : 'Reste')}
                             </th>
                          )}
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isAllPatientsCompactView ? 'divide-slate-200/90' : 'divide-blue-300/70'} bg-white`}>
                        {allPatientsFiltered.length === 0 ? (
                           <tr>
                              <td colSpan={
                                 4 + 
                                 ((allPatientsFilter === 'all' || allPatientsFilter === 'prothese') ? 1 : 0) +
                                 (allPatientsFilter === 'odf' ? 2 : 0) +
                                 (allPatientsFilter === 'diseases' ? 1 : 0) +
                                 (allPatientsFilter === 'obs' ? 1 : 0) + 
                                 (allPatientsFilter === 'incomplete' ? 2 : 0) + 
                                 (allPatientsFilter === 'debtors' ? 3 : 0)
                              } className="p-32 text-center bg-white">
                                 <div className="flex flex-col items-center justify-center">
                                    <div className="w-24 h-24 rounded-[32px] bg-slate-50 flex items-center justify-center text-slate-200 mb-6">
                                       <Users size={48} />
                                    </div>
                                    <p className="text-lg font-black text-slate-300 tracking-tight">
                                       {lang === 'en' ? 'No matching patients found' : 'Aucun patient trouvé'}
                                    </p>
                                 </div>
                              </td>
                           </tr>
                        ) : (
                          allPatientsFiltered.map((patient, pIdx) => {
                            const pTreatments = treatments.filter(t => String(t.patientId) === String(patient.id));
                            const creditSummary = logic.getPatientCreditSummary(pTreatments, undefined, patient);
                            const rem = creditSummary.totalCredit;
                            const totalGlobalRest = creditSummary.totalCredit;
                            
                            // Check for chronic diseases
                            let healthIssues = [];
                            try {
                                healthIssues = typeof patient.general_health === 'string' ? JSON.parse(patient.general_health) : (patient.general_health || []);
                            } catch(e) {}

                            // General Info / Yellow Box
                            const genInfo = (patient.information || patient.general_info || "").toString().trim();

                            // Get latest treatment note if filter is active
                            const pTreatmentsOrdered = [...pTreatments].sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
                            
                            // Find the matching treatment if search is active
                            let relevantTreatmentNote = null;
                            if (allPatientsFilter === 'obs') {
                               if (categorySearchQuery.trim() || obsSearchQuery.trim()) {
                                  const q = (categorySearchQuery || obsSearchQuery).toLowerCase();
                                  const matchingT = pTreatmentsOrdered.find(t => (t.observation || t.note || t.observations || "").toString().toLowerCase().includes(q));
                                  relevantTreatmentNote = matchingT ? (matchingT.observation || matchingT.note || matchingT.observations) : null;
                               }
                               if (!relevantTreatmentNote) {
                                  const latestT = pTreatmentsOrdered.find(t => (t.observation || t.note || t.observations || "").trim().length > 0);
                                  relevantTreatmentNote = latestT ? (latestT.observation || latestT.note || latestT.observations) : null;
                               }
                            }
                            const displayTreatmentNote = relevantTreatmentNote;
                            
                            // Get last visit date and calculate relative time
                            const lastVisit = pTreatmentsOrdered.length > 0 ? pTreatmentsOrdered[0].date : null;
                            const getRelativeTime = (date: string) => {
                              const now = new Date();
                              const visitDate = new Date(date);
                              const diffTime = Math.abs(now.getTime() - visitDate.getTime());
                              const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                              
                              if (diffDays < 30) {
                                if (lang === 'ar') return `منذ ${diffDays} يوم`;
                                if (lang === 'fr') return `Il y a ${diffDays} jours`;
                                return `Since ${diffDays} days`;
                              } else if (diffDays < 365) {
                                const months = Math.floor(diffDays / 30);
                                if (lang === 'ar') return `منذ ${months} شهر`;
                                if (lang === 'fr') return `Il y a ${months} mois`;
                                return `Since ${months} months`;
                              } else {
                                const years = Math.floor(diffDays / 365);
                                if (lang === 'ar') return `منذ ${years} سنة`;
                                if (lang === 'fr') return `Il y a ${years} ans`;
                                return `Since ${years} years`;
                              }
                            };
                            const lastVisitRelative = lastVisit ? getRelativeTime(lastVisit) : null;
                            const sortedClinicalTreatments = [...pTreatments]
                              .filter((t: any) => !logic.isVersementTreatment(t))
                              .sort((a: any, b: any) => {
                                const ta = new Date(a.date || a.created_at || 0).getTime() || 0;
                                const tb = new Date(b.date || b.created_at || 0).getTime() || 0;
                                if (tb !== ta) return tb - ta;
                                const ca = new Date(a.created_at || 0).getTime() || 0;
                                const cb = new Date(b.created_at || 0).getTime() || 0;
                                return cb - ca;
                              });
                            const latestClinicalTreatment =
                              (allPatientsFilter === 'odf'
                                ? sortedClinicalTreatments.find((t: any) => logic.isOdfClinicalTreatment(t))
                                : allPatientsFilter === 'prothese'
                                  ? sortedClinicalTreatments.find((t: any) =>
                                      matchesProtheseSubFilter(t, protheseSubFilter)
                                    ) ||
                                    sortedClinicalTreatments.find((t: any) =>
                                      logic.isProtheseClinicalTreatment(t)
                                    )
                                  : undefined) || sortedClinicalTreatments[0];

                            const latestActLabel = (() => {
                              if (!latestClinicalTreatment) {
                                return allPatientsFilter === 'odf' && logic.hasPatientOdfDossierData(patient)
                                  ? 'Dossier ODF'
                                  : '';
                              }
                              let rawAct = '';
                              if (
                                Array.isArray((latestClinicalTreatment as any).subSessions) &&
                                (latestClinicalTreatment as any).subSessions.length > 0
                              ) {
                                const subs = [...(latestClinicalTreatment as any).subSessions].sort((sa: any, sb: any) => {
                                  const dsa = new Date(sa?.date || sa?.created_at || 0).getTime() || 0;
                                  const dsb = new Date(sb?.date || sb?.created_at || 0).getTime() || 0;
                                  return dsb - dsa;
                                });
                                const subWithAct = subs.find((s: any) => String(s?.act || '').trim());
                                if (subWithAct) rawAct = String(subWithAct.act).trim();
                              }
                              if (!rawAct) {
                                rawAct = String(
                                  latestClinicalTreatment.acte_realise ||
                                  latestClinicalTreatment.description ||
                                  latestClinicalTreatment.motif ||
                                  latestClinicalTreatment.type ||
                                  ''
                                ).trim();
                              }
                              if (!rawAct || rawAct === '---') {
                                return allPatientsFilter === 'odf' && logic.hasPatientOdfDossierData(patient)
                                  ? 'Dossier ODF'
                                  : '';
                              }
                              rawAct = rawAct.replace(/\((\d+)\)/g, '$1').trim();
                              const toothKeys = logic.normalizeToothKeys(latestClinicalTreatment).filter(
                                (n) => !rawAct.includes(n)
                              );
                              const rawTeeth = toothKeys.join(', ');
                              return rawTeeth ? `${rawAct} ${rawTeeth}`.trim() : rawAct;
                            })();

                            const gLower = String(patient.gender || '').toLowerCase().trim();
                            const isFemaleRow = gLower.includes('woman') || gLower.includes('femme') || gLower.includes('female') || gLower.includes('أنثى') || gLower === 'f';

                            return (
                              <motion.tr 
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: Math.min(pIdx * 0.02, 0.4) }}
                                key={`all-patient-row-${patient.id ?? 'p'}-${pIdx}`} 
                                onClick={() => {
                                  setReturnToAllPatients(true);
                                  fetchPatientData(patient.id, true);
                                  setIsAllPatientsView(false);
                                  setLastCategoryView(null);
                                }}
                                className="group bg-white/95 hover:bg-sky-50/40 transition-colors cursor-pointer"
                              >
                                <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                  <span className={isAllPatientsCompactView ? 'text-[12px] font-bold text-slate-800 leading-tight' : 'text-[14.5px] font-black text-slate-950 tracking-tight leading-snug'}>
                                    {patient.full_name}
                                  </span>
                                </td>
                                <td className={`${isAllPatientsCompactView ? 'px-3 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                   <div className="flex flex-wrap items-center gap-1.5">
                                      <span className={`${isAllPatientsCompactView ? 'text-[11.5px]' : 'text-[13px]'} font-bold text-slate-700 flex items-center gap-1.5 leading-tight`}>
                                        <span className={`${isAllPatientsCompactView ? 'w-1.5 h-1.5' : 'w-2 h-2'} rounded-full shrink-0 ${isFemaleRow ? 'bg-pink-400' : 'bg-blue-400'}`} />
                                        {patient.age} {lang === 'ar' ? 'سنة' : (lang === 'en' ? 'years' : 'ans')}
                                      </span>
                                      {healthIssues.length > 0 && (
                                         <div className="flex flex-wrap gap-1">
                                            {healthIssues.slice(0, 3).map((h: string, idx: number) => (
                                               <span key={idx} className={`${isAllPatientsCompactView ? 'text-[8.5px] px-1.5 py-0.5 rounded' : 'text-[10px] px-2 py-0.5 rounded-md'} font-bold bg-rose-50 text-rose-500 border border-rose-100/80 leading-none`}>
                                                  {h}
                                               </span>
                                            ))}
                                         </div>
                                      )}
                                   </div>
                                </td>
                                <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                   <span dir="ltr" className={`inline-block font-bold tabular-nums ${isAllPatientsCompactView ? 'text-[11.5px] font-mono text-slate-700' : 'text-[13px] font-stylish-phone text-[#073c88]'}`}>{patient.phone || '---'}</span>
                                </td>
                                 {allPatientsFilter === 'debtors' && (
                                   <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                      <div className="flex items-center gap-1.5">
                                         <div className={`${isAllPatientsCompactView ? 'text-[11px] px-2 py-0.5 rounded-md' : 'text-[12.5px] px-3 py-1 rounded-xl shadow-2xs'} font-black inline-flex max-w-fit font-mono tabular-nums ${rem > 0 ? 'bg-rose-50 text-rose-600 border border-rose-100' : 'bg-emerald-50 text-emerald-600 border border-emerald-100'}`}>
                                            {rem > 0 ? (
                                              <span dir={lang === 'ar' ? 'rtl' : 'ltr'}><span dir="ltr">-{rem.toLocaleString()}</span> {currency}</span>
                                            ) : (lang === 'ar' ? 'خالص' : 'Payé')}
                                         </div>
                                         {rem > 0 && (() => {
                                            const isIncompleteTrt = logic.hasPatientIncompleteTreatments(patient, pTreatments);
                                            return (
                                              <div className={`${isAllPatientsCompactView ? 'text-[8.5px] px-1.5 py-0.5 rounded' : 'text-[10px] px-2 py-0.5 rounded-md'} font-bold uppercase tracking-tight w-fit leading-none ${!isIncompleteTrt ? 'bg-emerald-100 text-emerald-700 border border-emerald-200' : 'bg-amber-100 text-amber-700 border border-amber-200'}`}>
                                                 {!isIncompleteTrt
                                                   ? (lang === 'ar' ? 'علاج مكتمل' : 'Trt Terminé')
                                                   : (lang === 'ar' ? 'علاج غير مكتمل' : 'Trt. Non Terminé')}
                                              </div>
                                            );
                                         })()}
                                      </div>
                                   </td>
                                 )}
                                 {allPatientsFilter === 'diseases' && (
                                   <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e`}>
                                      {genInfo && view !== "nurse" ? (
                                        <p
                                          dir="auto"
                                          className={`${isAllPatientsCompactView ? 'text-[11.5px] font-bold leading-tight' : 'text-[13.5px] font-semibold leading-snug'} text-slate-700 break-words`}
                                        >
                                          {genInfo}
                                        </p>
                                      ) : (
                                        <p
                                          dir="auto"
                                          className={`${isAllPatientsCompactView ? 'text-[11px] leading-tight' : 'text-[12.5px] leading-snug'} font-medium text-slate-400 break-words group-hover:text-slate-500 transition-colors`}
                                        >
                                          {patient.nurse_note || '---'}
                                        </p>
                                      )}
                                   </td>
                                 )}
                                 {(allPatientsFilter === 'all' || allPatientsFilter === 'debtors' || allPatientsFilter === 'odf' || allPatientsFilter === 'prothese') && (
                                   <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                     <div className={`inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 border border-slate-200/80 w-fit ${isAllPatientsCompactView ? 'px-2 py-0.5 rounded-md' : 'px-3 py-1.5 rounded-xl shadow-2xs'}`}>
                                       <Calendar size={isAllPatientsCompactView ? 11 : 13} className="shrink-0 text-medical-blue" />
                                       <span className={`${isAllPatientsCompactView ? 'text-[11px]' : 'text-[12.5px]'} font-bold text-slate-700 leading-tight`}>
                                         {lastVisitRelative || (lang === 'ar' ? 'لا توجد' : (lang === 'en' ? 'No visit' : 'Aucune'))}
                                       </span>
                                     </div>
                                   </td>
                                 )}
                                 {allPatientsFilter === 'odf' && (() => {
                                   const odfAppointmentsSource =
                                     view === 'doctor' && Boolean(activeDoctorDirectoryFilterName)
                                       ? activeDoctorFilteredAppointments
                                       : appointments;
                                   const odfRdvInfo = logic.getPatientOdfRdvInfo(patient, odfAppointmentsSource, todayStr);
                                   const formattedDate = odfRdvInfo.nextRdvDate
                                     ? odfRdvInfo.nextRdvDate.split('-').reverse().join('/')
                                     : null;
                                   return (
                                     <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e whitespace-nowrap`}>
                                       {odfRdvInfo.retardDays > 0 ? (
                                         <div className="flex flex-wrap items-center gap-1.5">
                                           <span className={`inline-flex items-center gap-1 bg-rose-50 border border-rose-200 text-rose-700 font-bold leading-tight ${isAllPatientsCompactView ? 'px-2 py-0.5 rounded-md text-[11px]' : 'px-3 py-1.5 rounded-xl text-[12.5px] shadow-2xs'}`}>
                                             {lang === 'ar' ? `تأخر : ${odfRdvInfo.retardDays} يوم` : lang === 'en' ? `Late: ${odfRdvInfo.retardDays}d` : `Retard : ${odfRdvInfo.retardDays} j`}
                                           </span>
                                           {formattedDate && (
                                             <span className={`${isAllPatientsCompactView ? 'text-[11px]' : 'text-[12.5px]'} font-bold text-slate-500 tabular-nums`}>
                                               ({formattedDate})
                                             </span>
                                           )}
                                         </div>
                                       ) : formattedDate ? (
                                         <span
                                           className={`inline-flex items-center gap-1 border font-bold tabular-nums leading-tight ${isAllPatientsCompactView ? 'px-2 py-0.5 rounded-md text-[11px]' : 'px-3 py-1.5 rounded-xl text-[12.5px] shadow-2xs'} ${
                                             odfRdvInfo.nextRdvDate === todayStr
                                               ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                                               : 'bg-slate-50 border-slate-200 text-slate-700'
                                           }`}
                                         >
                                           <Calendar size={isAllPatientsCompactView ? 11 : 13} className="shrink-0" />
                                           {odfRdvInfo.nextRdvDate === todayStr ? ui.today : formattedDate}
                                         </span>
                                       ) : (
                                         <span className={`${isAllPatientsCompactView ? 'text-[11.5px]' : 'text-[13px]'} font-medium text-slate-400`}>---</span>
                                       )}
                                     </td>
                                   );
                                 })()}
                                 <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e last:border-e-0`}>
                                    {latestActLabel ? (
                                      <p
                                        dir="auto"
                                        className={isAllPatientsCompactView ? 'text-[11.5px] font-bold text-slate-700 leading-tight break-words' : 'text-[13.5px] font-semibold text-slate-800 leading-snug break-words'}
                                      >
                                        {latestActLabel}
                                      </p>
                                    ) : (
                                      <span className={`${isAllPatientsCompactView ? 'text-[11.5px]' : 'text-[13px]'} font-medium text-slate-400`}>---</span>
                                    )}
                                 </td>
                                 {allPatientsFilter === 'debtors' && (
                                   <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e last:border-e-0`}>
                                      {genInfo && view !== "nurse" ? (
                                        <p
                                          dir="auto"
                                          className={`${isAllPatientsCompactView ? 'text-[11.5px] font-bold leading-tight' : 'text-[13.5px] font-semibold leading-snug'} text-slate-700 break-words`}
                                        >
                                          {genInfo}
                                        </p>
                                      ) : (
                                        <p
                                          dir="auto"
                                          className={`${isAllPatientsCompactView ? 'text-[11px] leading-tight' : 'text-[12.5px] leading-snug'} font-medium text-slate-400 break-words group-hover:text-slate-500 transition-colors`}
                                        >
                                          {patient.nurse_note || '---'}
                                        </p>
                                      )}
                                   </td>
                                 )}
                                 {allPatientsFilter === 'incomplete' && (
                                   <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e last:border-e-0 whitespace-nowrap`}>
                                     <div className={`inline-flex items-center gap-1.5 text-slate-600 bg-slate-50 border border-slate-200/80 w-fit ${isAllPatientsCompactView ? 'px-2 py-0.5 rounded-md' : 'px-3 py-1.5 rounded-xl shadow-2xs'}`}>
                                       <Calendar size={isAllPatientsCompactView ? 11 : 13} className="shrink-0 text-medical-blue" />
                                       <span className={`${isAllPatientsCompactView ? 'text-[11px]' : 'text-[12.5px]'} font-bold text-slate-700 leading-tight`}>
                                         {lastVisitRelative || (lang === 'ar' ? 'لا توجد' : (lang === 'en' ? 'No visit' : 'Aucune'))}
                                       </span>
                                     </div>
                                   </td>
                                )}
                                
                                {allPatientsFilter === 'obs' && (
                                  <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e last:border-e-0`}>
                                     {displayTreatmentNote ? (
                                        <div className={`bg-medical-blue/5 border border-medical-blue/10 ${isAllPatientsCompactView ? 'rounded-md px-2 py-0.5 max-w-[240px]' : 'rounded-xl px-3 py-1.5 max-w-[300px]'}`}>
                                          <p className={`${isAllPatientsCompactView ? 'text-[11px] line-clamp-1 leading-tight' : 'text-[12.5px] line-clamp-2 leading-snug'} font-bold text-slate-700`}>
                                            {displayTreatmentNote}
                                          </p>
                                        </div>
                                     ) : (
                                        <span className={`${isAllPatientsCompactView ? 'text-[11px]' : 'text-[12.5px]'} text-slate-300 italic`}>---</span>
                                     )}
                                  </td>
                                )}
                                
                                {allPatientsFilter === 'incomplete' && (
                                  <td className={`${isAllPatientsCompactView ? 'px-3.5 py-2 border-slate-200/90' : 'px-4 py-3.5 border-slate-300'} border-e last:border-e-0 whitespace-nowrap`}>
                                    <div className={`inline-flex items-center gap-1.5 bg-indigo-50 border border-indigo-100 w-fit ${isAllPatientsCompactView ? 'px-2 py-0.5 rounded-md' : 'px-3 py-1.5 rounded-xl shadow-2xs'}`}>
                                      <Wallet size={isAllPatientsCompactView ? 11 : 13} className="text-indigo-500" />
                                      <span className={`${isAllPatientsCompactView ? 'text-[11px]' : 'text-[12.5px]'} font-bold text-indigo-700 font-mono tabular-nums leading-tight`}>
                                        <span dir={lang === 'ar' ? 'rtl' : 'ltr'}><span dir="ltr">{Math.max(0, totalGlobalRest).toLocaleString()}</span> {currency}</span>
                                      </span>
                                    </div>
                                  </td>
                                )}
                              </motion.tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>


      <AnimatePresence>
        {activeCategoryView && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="fixed inset-0 top-0 bg-slate-50 z-[90] overflow-y-auto pb-20"
          >
            <div className="max-w-7xl mx-auto px-4 py-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4 mb-8">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => {
                        setActiveCategoryView(null);
                        setCategorySearchQuery("");
                    }}
                    className="w-12 h-12 rounded-2xl bg-white shadow-md flex items-center justify-center text-slate-400 hover:text-medical-blue hover:scale-110 transition-all border border-slate-100"
                  >
                    <X size={24} />
                  </button>
                  <div className="flex flex-col">
                    <h2 className="text-2xl font-black text-slate-800 flex items-center gap-2">
                       {activeCategoryView === 'appointments' ? (lang === 'en' ? 'Appointments' : 'Rendez-vous') :
                        activeCategoryView === 'debtors' ? (lang === 'en' ? 'Debtor Patients' : 'Patients Débiteurs') :
                        activeCategoryView === 'incomplete' ? (lang === 'en' ? 'Incomplete Treatments' : 'Traitements Incomplets') :
                        (lang === 'en' ? `Patients on: ${view === 'doctor' ? doctorDateQueryVal : nurseDateQueryVal}` : `Patients du : ${view === 'doctor' ? doctorDateQueryVal : nurseDateQueryVal}`)}
                       <span className="ml-2 px-3 py-1 bg-medical-blue/10 text-medical-blue rounded-full text-sm font-bold">
                         {categoryFilteredPatients.length}
                       </span>
                    </h2>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                       {lang === 'en' ? 'Patient list in this category' : 'Liste complète des patients dans cette catégorie'}
                    </p>
                  </div>
                </div>

                <div className="flex-1 max-w-md w-full relative">
                  <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    name="category_search_no_autofill"
                    autoComplete="new-password"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    role="searchbox"
                    placeholder={lang === 'en' ? 'Search for patient...' : 'Rechercher un patient...'}
                    value={categorySearchQuery}
                    onChange={(e) => setCategorySearchQuery(e.target.value)}
                    className="w-full pl-11 pr-4 py-3 bg-white border border-slate-200 rounded-2xl text-sm font-bold outline-none focus:border-medical-blue focus:ring-4 focus:ring-medical-blue/10 transition-all shadow-sm"
                  />
                </div>

                <div className="flex items-center gap-2">
                   <button 
                     onClick={() => {
                       const text = categoryFilteredPatients.map(p => `${p.full_name} (${p.phone || 'Pas de tel'})`).join('\n');
                       navigator.clipboard.writeText(text);
                       setSuccessToast({ show: true, message: lang === 'en' ? 'Copied successfully' : 'Copié avec succès', type: 'success' });
                     }}
                     className="px-4 py-3 bg-white border border-slate-200 rounded-2xl text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-slate-50 shadow-sm transition-all flex items-center gap-2"
                   >
                     <Copy size={14} /> {lang === 'en' ? 'Copy' : 'Copier'}
                   </button>
                   <button 
                     onClick={() => {
                        setActiveCategoryView(null);
                        setCategorySearchQuery("");
                     }}
                     className="px-4 py-3 bg-red-600 hover:bg-red-500 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-red-200 hover:scale-105 active:scale-95 transition-all"
                   >
                     {lang === 'en' ? 'Back' : 'Retour'}
                   </button>
                </div>
              </div>

              {categoryFilteredPatients.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                  <div className="w-20 h-20 bg-slate-200 rounded-full flex items-center justify-center mb-4 text-slate-400">
                    <User size={32} />
                  </div>
                  <h3 className="text-lg font-black text-slate-800">{lang === 'en' ? 'No results' : 'Aucun résultat'}</h3>
                  <p className="text-sm font-bold text-slate-400">{lang === 'en' ? 'Try another search term' : 'Essayez un autre mot clé.'}</p>
                </div>
              ) : (
                <div className="bg-white rounded-[32px] border border-slate-100 shadow-xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-100">
                          <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Patient' : 'Patient'}</th>
                          <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Phone' : 'Téléphone'}</th>
                          
                          {activeCategoryView === 'appointments' && (
                            <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Date/Time' : 'Date / Heure'}</th>
                          )}
                          
                          {activeCategoryView === 'debtors' && (
                            <>
                              <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Total Due' : 'Total Dû'}</th>
                              <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Paid' : 'Payé'}</th>
                              <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Remaining' : 'Restant'}</th>
                            </>
                          )}
                          
                          {activeCategoryView === 'incomplete' && (
                            <>
                              <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Treatment' : 'Traitement'}</th>
                              <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Status' : 'Status'}</th>
                            </>
                          )}

                          {activeCategoryView === 'date' && (
                            <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Matched Date' : 'Date d\'activité'}</th>
                          )}
                          
                          <th className="p-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">{lang === 'en' ? 'Action' : 'Actions'}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {categoryFilteredPatients.map((patient, idx) => {
                          const patientTreatments = treatments.filter(t => String(t.patientId) === String(patient.id));
                          
                          // Calculate unified Debt Data
                          const creditSummary = logic.getPatientCreditSummary(patientTreatments, undefined, patient);
                          const totalDue = creditSummary.totalPrice;
                          const totalPaid = creditSummary.totalPaid;
                          const totalRemaining = creditSummary.totalCredit;

                          const lastTreatment = patientTreatments[patientTreatments.length - 1];

                          return (
                            <tr 
                              key={`category-patient-row-${patient.id ?? 'p'}-${idx}`}
                              className="border-b border-slate-50 hover:bg-slate-50/50 transition-colors cursor-pointer group"
                              onClick={() => {
                                fetchPatientData(patient.id, true);
                                setLastCategoryView(activeCategoryView);
                                setActiveCategoryView(null);
                                setCategorySearchQuery("");
                              }}
                            >
                              <td className="p-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-xs group-hover:scale-110 transition-transform">
                                    {patient.icon || '👤'}
                                  </div>
                                  <div className="flex flex-col">
                                    <span className="text-xs font-black text-slate-800 line-clamp-1 group-hover:text-medical-blue transition-colors">
                                      {patient.full_name}
                                    </span>
                                    <span className="text-[9px] font-bold text-slate-400">ID: {patient.id}</span>
                                  </div>
                                </div>
                              </td>
                              <td className="p-3">
                                <span className="text-[10px] font-bold text-slate-600">{patient.phone || '---'}</span>
                              </td>

                              {activeCategoryView === 'appointments' && (
                                <td className="p-3">
                                  <div className="flex flex-col">
                                    <span className="text-[10px] font-bold text-slate-800">{patient.appointment_date || '---'}</span>
                                    <span className="text-[9px] font-medium text-emerald-600">{patient.appointment_time || ''}</span>
                                  </div>
                                </td>
                              )}

                              {activeCategoryView === 'debtors' && (
                                <>
                                  <td className="p-3">
                                    <span dir={lang === 'ar' ? 'rtl' : 'ltr'} className="text-[10px] font-bold text-slate-800 inline-block"><span dir="ltr">{totalDue.toLocaleString()}</span> {currency}</span>
                                  </td>
                                  <td className="p-3">
                                    <span dir={lang === 'ar' ? 'rtl' : 'ltr'} className="text-[10px] font-bold text-emerald-600 inline-block"><span dir="ltr">{totalPaid.toLocaleString()}</span> {currency}</span>
                                  </td>
                                  <td className="p-3">
                                    <span dir={lang === 'ar' ? 'rtl' : 'ltr'} className="text-[10px] font-black text-rose-600 inline-block"><span dir="ltr">{totalRemaining.toLocaleString()}</span> {currency}</span>
                                  </td>
                                </>
                              )}

                              {activeCategoryView === 'incomplete' && (() => {
                                const isIncompleteTrt = logic.hasPatientIncompleteTreatments(patient, patientTreatments);
                                return (
                                  <>
                                    <td className="p-3">
                                      <span className="text-[10px] font-bold text-slate-800">{lastTreatment?.type || '---'}</span>
                                    </td>
                                    <td className="p-3">
                                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-tighter ${
                                        !isIncompleteTrt ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                                      }`}>
                                        {!isIncompleteTrt ? (lang === 'en' ? 'Finished' : 'Fini') : (lang === 'en' ? 'Pending' : 'Trt. Non Terminé')}
                                      </span>
                                    </td>
                                  </>
                                );
                              })()}

                              {activeCategoryView === 'date' && (
                                <td className="p-3">
                                  <span className="text-[10px] font-bold text-slate-800">{view === 'doctor' ? doctorDateQueryVal : nurseDateQueryVal}</span>
                                </td>
                              )}

                              <td className="p-3 text-center">
                                <div className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-blue-50 text-blue-600 group-hover:bg-medical-blue group-hover:text-white transition-all shadow-sm">
                                  <ChevronRight size={14} className="" />
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global Overlays */}
      <AnimatePresence>
        {activePrintDoc && (
          <MedicalDocument 
            type={activePrintDoc.type} 
            patient={activePrintDoc.patient} 
            initialData={activePrintDoc.initialData}
            lang={lang as any} 
            onClose={() => setActivePrintDoc(null)}
            medicines={medicines}
            setMedicines={setMedicines}
            medicineCategories={medicineCategories}
            setMedicineCategories={setMedicineCategories}
            hiddenCategories={hiddenCategories}
            setHiddenCategories={setHiddenCategories}
            previewMode={previewMode}
            template={prescriptionTemplate}
            rows={prescriptionRows}
            setRows={setPrescriptionRows}
            suggestions={customPrescriptionSuggestions}
            setSuggestions={setCustomPrescriptionSuggestions}
            onOpenTemplateSettings={() => setIsPrescriptionSettingsOpen(true)}
            absenceTemplate={absenceTemplate}
            setAbsenceTemplate={setAbsenceTemplate}
            stoppageTemplate={stoppageTemplate}
            setStoppageTemplate={setStoppageTemplate}
            reportPresets={reportPresets}
            setReportPresets={setReportPresets}
            referralPresets={referralPresets}
            setReferralPresets={setReferralPresets}
            labsBank={labsBank}
            setLabsBank={setLabsBank}
            xrayBank={xrayBank}
            setXrayBank={setXrayBank}
            setSuccessToast={setSuccessToast}
            showConfirm={showConfirm}
            usageCounts={allUsageCounts}
            incrementUsage={incrementUsage}
          />
        )}
      </AnimatePresence>

      <TreatmentSettingsModal 
        isOpen={isTreatmentSettingsOpen}
        onClose={() => setIsTreatmentSettingsOpen(false)}
        lang={lang}
        diseases={customDiseases}
        setDiseases={setCustomDiseases}
        acts={customDentalActs}
        setActs={setCustomDentalActs}
        protocols={customProtocols}
        setProtocols={setCustomProtocols}
        quickPrices={customQuickPrices}
        setQuickPrices={setCustomQuickPrices}
        subOptions={customSubOptions}
        setSubOptions={setCustomSubOptions}
      />

      {/* Prescription Template Modal - NEW Full Screen Redesign */}
      <AnimatePresence>
        {isPrescriptionSettingsOpen && (
          <div className="fixed inset-0 z-[10000] bg-white flex flex-col md:flex-row overflow-hidden" dir="ltr">
            {/* Left Column: Settings Panel */}
            <div className="flex-1 overflow-y-auto bg-white flex flex-col h-full border-r border-slate-100">
              {/* Header */}
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 sticky top-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-5">
                  <div className="w-14 h-14 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-xl shadow-blue-100">
                    <Settings size={28} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">
                      {lang === 'en' ? 'Prescription & Report Settings' : 'Réglages Ordonnance & Rapports'}
                    </h2>
                    <p className="text-[10px] text-slate-400 font-bold uppercase tracking-[0.2em]">
                      {lang === 'en' ? 'Customize your clinic information on printed documents' : 'Personnalisez les informations de votre clinique sur les documents'}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsPrescriptionSettingsOpen(false)}
                  className="w-12 h-12 flex items-center justify-center bg-white text-slate-400 hover:text-rose-600 transition-all rounded-2xl border border-slate-100 shadow-sm hover:shadow-md active:scale-95"
                >
                  <X size={24} />
                </button>
              </div>

              {/* Form Content */}
              <div className="p-10 space-y-12 max-w-4xl mx-auto w-full">
                {/* Section Info - Simplified */}
                <div className="bg-blue-50/50 rounded-[2.5rem] p-8 border border-blue-100 shadow-sm flex items-center gap-6">
                  <div className="w-16 h-16 bg-white rounded-[1.5rem] flex items-center justify-center text-blue-600 shadow-inner">
                    <FileText size={32} />
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-black text-blue-900 uppercase tracking-widest mb-1">Configuration des Documents</h4>
                    <p className="text-xs text-blue-600 font-medium leading-relaxed">
                      Personnalisez les informations de votre clinique qui apparaîtront sur vos ordonnances et rapports médicaux.
                    </p>
                  </div>
                </div>

                {/* Fields Grid */}
                <div className="grid grid-cols-1 gap-12">
                  {/* French Side */}
                  <div className="space-y-8" dir="ltr">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] flex items-center gap-3">
                      <div className="w-6 h-6 bg-slate-100 rounded-lg flex items-center justify-center text-slate-400">
                        FR
                      </div>
                      INFORMATIONS EN FRANÇAIS
                    </h3>
                    
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">NOM DE LA CLINIQUE</label>
                        <input 
                          type="text"
                          value={prescriptionTemplate.clinicNameFr}
                          onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, clinicNameFr: e.target.value})}
                          placeholder="CLINIQUE DENTAIRE..."
                          className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">NOM DU DOCTEUR</label>
                        <input 
                          type="text"
                          value={prescriptionTemplate.doctorNameFr}
                          onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, doctorNameFr: e.target.value})}
                          placeholder="DR. BEN..."
                          className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">SPÉCIALITÉ</label>
                        <input 
                          type="text"
                          value={prescriptionTemplate.specialtyFr}
                          onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, specialtyFr: e.target.value})}
                          placeholder="CHIRURGIEN DENTISTE..."
                          className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm"
                        />
                      </div>

                      <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">ADRESSE EN FRANÇAIS</label>
                        <textarea 
                          value={prescriptionTemplate.addressFr}
                          onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, addressFr: e.target.value})}
                          placeholder="Cité Administrative - Ain Defla..."
                          className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 focus:bg-white outline-none transition-all shadow-sm min-h-[100px] resize-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Shared Contact info */}
                <div className="space-y-8 bg-slate-50 rounded-[3rem] p-10 border border-slate-100">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 bg-white rounded-2xl flex items-center justify-center text-blue-600 shadow-sm">
                      <Phone size={24} />
                    </div>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-[0.3em]">Coordonnées de communication</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-2">Numéro de Téléphone</label>
                      <input 
                        type="text"
                        value={prescriptionTemplate.phone}
                        onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, phone: e.target.value})}
                        className="w-full p-4 bg-white border-2 border-slate-100 rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 outline-none transition-all shadow-sm"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center px-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Footer Text</label>
                        <span className={`text-[9px] font-black ${(prescriptionTemplate.footerFr?.length || 0) >= 110 ? 'text-rose-500' : 'text-blue-500'}`}>
                          {(prescriptionTemplate.footerFr?.length || 0)} / 120
                        </span>
                      </div>
                      <input 
                        type="text" 
                        maxLength={120}
                        value={prescriptionTemplate.footerFr}
                        onChange={(e) => setPrescriptionTemplate({...prescriptionTemplate, footerFr: e.target.value})}
                        className="w-full p-4 bg-white border-2 border-slate-100 rounded-[1.5rem] font-bold text-slate-800 focus:border-blue-500 outline-none transition-all shadow-sm"
                        placeholder="Footer text..."
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Actions */}
              <div className="p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-between sticky bottom-0 z-10 backdrop-blur-md">
                <div className="flex items-center gap-3 text-emerald-600">
                  <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center">
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-widest leading-none">Live changes enabled</span>
                </div>
                <button 
                  onClick={() => setIsPrescriptionSettingsOpen(false)}
                  className="px-12 py-5 bg-blue-600 text-white rounded-[2rem] font-black text-sm uppercase tracking-[0.2em] hover:bg-blue-700 transition-all shadow-[0_10px_30px_rgba(37,99,235,0.2)] hover:-translate-y-1 active:translate-y-0"
                >
                  {lang === "en" ? "Save & Close" : "Enregistrer et fermer"}
                </button>
              </div>
            </div>

            {/* Right Column: Live Preview Panel */}
            <div className={`w-full md:w-[600px] bg-slate-100 h-full flex flex-col items-center justify-center p-12 relative overflow-hidden shrink-0`}>
              {/* Background Decorative Blur */}
              <div className="absolute top-1/4 -right-20 w-96 h-96 bg-blue-400/10 rounded-full blur-[100px]" />
              <div className="absolute bottom-1/4 -left-20 w-96 h-96 bg-purple-400/10 rounded-full blur-[100px]" />

              <div className="relative z-10 w-full flex flex-col items-center gap-8">
                <div className="text-center space-y-2" style={{ backgroundColor: '#234124' }}>
                  <div className="inline-flex items-center gap-3 px-4 py-1.5 bg-blue-600 text-white rounded-full shadow-lg shadow-blue-200">
                    <Sparkles size={14} className="animate-pulse" />
                    <span className="text-[9px] font-black uppercase tracking-[0.2em]">
                      {lang === 'en' ? 'Live Preview' : 'Aperçu en temps réel'}
                    </span>
                  </div>
                  <h5 className="text-[11px] font-bold text-slate-400 uppercase tracking-[0.2em]">
                    {lang === 'en' ? 'A5 Format (Prescription Template)' : 'Format A5 (Ordonnance Type)'}
                  </h5>
                </div>

                {/* Scaled Preview Holder */}
                <div className="relative group perspective-1000">
                  <div className="transition-all duration-700 transform hover:rotate-y-2 hover:rotate-x-2 group-hover:scale-[1.02]" style={{ backgroundColor: '#070b07' }}>
                    <div className="scale-[0.4] lg:scale-[0.5] origin-top shadow-[0_40px_80px_rgba(0,0,0,0.12)] rounded-[0.5rem] bg-white overflow-hidden pointer-events-none select-none">
                      {/* The Actual Prescription Rendering - Swapped to Portrait */}
                      <div 
                        className="bg-white flex flex-col font-sans text-black relative w-[14.8cm] h-[21cm] pt-12 px-10 pb-6 shadow-none border-none" 
                        dir="ltr"
                      >
                        {/* Clinic Header */}
                        <div className="text-center space-y-2 border-b-2 border-black pb-6 shrink-0 transition-all duration-300">
                          <h1 className="text-3xl font-black uppercase tracking-tight leading-none text-black">
                             {lang === 'en' ? prescriptionTemplate.clinicNameAr : prescriptionTemplate.clinicNameFr}
                          </h1>
                          <div className="flex flex-col items-center gap-1.5" style={{ backgroundColor: '#023b05', borderWidth: '4px', borderRadius: '13px' }}>
                            <p className="text-[12px] font-bold text-black uppercase tracking-[0.1em]">
                              {lang === 'en' ? (prescriptionTemplate.addressAr || '---') : (prescriptionTemplate.addressFr || '---')}
                            </p>
                            <div className="flex items-center gap-6 text-[11px] font-black text-black font-mono">
                              <span>{prescriptionTemplate.phone || '00 00 00 00 00'}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex-1 flex flex-col min-h-0 py-8">
                          {/* Patient Info Skeleton */}
                          <div className="flex justify-between items-start shrink-0 font-bold text-black border-b border-slate-100 pb-6 mb-8">
                            <div className="space-y-1">
                              <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">Patient</p>
                              <div className="w-64 h-6 bg-slate-50 rounded-md" />
                            </div>
                            <div className="text-right space-y-1">
                              <p className="text-[9px] font-black text-slate-300 uppercase tracking-[0.2em]">Date</p>
                              <p className="text-[12px] font-black">{new Date().toLocaleDateString(lang === 'en' ? 'en-US' : 'fr-FR')}</p>
                            </div>
                          </div>

                          {/* Medications Placeholder List */}
                          <div className="flex-1 relative text-black">
                            <div className="absolute inset-0 flex items-center justify-center opacity-[0.03] pointer-events-none">
                                <Pill size={240} />
                            </div>
                            
                            <div className="relative z-10 flex flex-col h-full">
                              <div className="flex items-center gap-4 mb-10 shrink-0">
                                <p className="text-6xl font-serif italic text-slate-200 transform -rotate-12 translate-y-2">Rp.</p>
                                <div className="flex-1 h-[2px] bg-slate-50"></div>
                              </div>
                              
                              <div className="space-y-10">
                                {[1, 2, 3, 4, 5].map((i) => (
                                  <div key={i} className="space-y-3 relative ps-8 before:absolute before:start-0 before:top-2 before:w-2 before:h-2 before:bg-slate-100 before:rounded-full">
                                    <div className="w-full h-4 bg-slate-50 rounded-lg" />
                                    <div className="w-3/4 h-3 bg-slate-50/50 rounded-md" />
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Footer / Signature Area */}
                        <div className="mt-auto shrink-0 pt-4">
                          <div className="flex justify-end pr-10 mb-12">
                            <div className="text-center">
                              <p className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-800 mb-1">
                                {lang === 'en' ? prescriptionTemplate.doctorNameAr : prescriptionTemplate.doctorNameFr}
                              </p>
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest italic">
                                {lang === 'en' ? prescriptionTemplate.specialtyAr : prescriptionTemplate.specialtyFr}
                              </p>
                              <div className="w-40 h-24 mt-4 border border-slate-50 rounded-2xl flex items-center justify-center">
                                <span className="text-[10px] text-slate-100 font-black uppercase tracking-widest">Cachet & Signature</span>
                              </div>
                            </div>
                          </div>
                          
                          <div className="pt-5 border-t-2 border-black text-black">
                            <div className="text-[11px] font-black text-slate-900 leading-tight text-center flex flex-wrap justify-center gap-x-8">
                              {prescriptionTemplate.phone && <span className="font-mono text-blue-600">{prescriptionTemplate.phone}</span>}
                              <span className="uppercase tracking-wide">{prescriptionTemplate.footerAr}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  {/* Floating badge for instructions */}
                  <div className="absolute -bottom-10 left-1/2 -translate-x-1/2 w-max px-6 py-3 bg-white/80 backdrop-blur-md border border-white rounded-[2rem] shadow-xl text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-3">
                    <Info size={14} className="text-blue-500" />
                    Vérifiez le cadrage et l'en-tête
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>






      {/* Medicine Management Modal */}
      <AnimatePresence>
        {isMedicineSettingsOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600">
                    <Plus size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-black text-slate-800 leading-tight">
                      {lang === "en" ? "Medicine & Category Management" : "Gestion des médicaments et catégories"}
                    </h2>
                    <p className="text-xs text-slate-500 font-medium">
                      {lang === "en" ? "Add and modify medicine categories and entries" : "Ajouter et modifier les catégories et médicaments"}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsMedicineSettingsOpen(false)}
                  className="p-2 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-all"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-hidden flex">
                {/* Categories Sidebar */}
                <div className="w-72 bg-slate-50 border-r border-slate-100 p-4 flex flex-col gap-4 overflow-hidden">
                  <div className="flex items-center justify-between px-2">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      {lang === "en" ? "Categories" : "Catégories"}
                    </h3>
                    <button 
                      onClick={() => setIsAddingCategory(true)}
                      className="p-1.5 bg-emerald-100 text-emerald-600 rounded-lg hover:bg-emerald-200 transition-colors"
                      title={lang === "en" ? "Add category" : "Ajouter catégorie"}
                    >
                      <Plus size={14} />
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                    {medicineCategories.map((cat, catIdx) => (
                      <div key={`${cat.id || "cat"}-${catIdx}`} className="group relative">
                        <button
                          onClick={() => setSelectedCategory(cat.id)}
                          className={`w-full p-3 rounded-xl flex items-center gap-3 transition-all ${selectedCategory === cat.id ? "bg-emerald-600 text-white shadow-md" : "hover:bg-white text-slate-600"}`}
                        >
                          <span className="text-xl">{cat.emoji}</span>
                          <span className="text-sm font-bold flex-1 text-left">{lang === "en" ? cat.ar : cat.fr}</span>
                        </button>
                        <div className="absolute left-2 top-1/2 -translate-y-1/2 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button 
                            onClick={() => {
                              setEditingCategory(cat);
                              setNewCategory({ ar: cat.ar, fr: cat.fr, emoji: cat.emoji });
                              setIsAddingCategory(true);
                            }}
                            className="p-1.5 bg-blue-100 text-blue-600 rounded-lg hover:bg-blue-200"
                          >
                            <Settings size={12} />
                          </button>
                          <button 
                            onClick={() => {
                              const title = lang === 'en' ? 'Delete Category' : 'Supprimer la catégorie';
                              const msg = lang === "en" ? "Are you sure you want to delete this category? All related medicines will be deleted." : "Supprimer cette catégorie ? Tous ses médicaments seront supprimés.";
                              showConfirm(title, msg, () => {
                                setMedicineCategories(prev => prev.filter(c => c.id !== cat.id));
                                setMedicines(prev => prev.filter(m => m.category !== cat.id));
                                if (selectedCategory === cat.id) setSelectedCategory(medicineCategories[0]?.id || "");
                              });
                            }}
                            className="p-1.5 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Medicine List Area */}
                <div className="flex-1 p-6 flex flex-col gap-6 overflow-hidden">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-black text-slate-800">
                        {medicineCategories.find(c => c.id === selectedCategory)?.[lang === "en" ? "ar" : "fr"] || (lang === "en" ? "Choose a category" : "Choisir une catégorie")}
                      </h3>
                      <p className="text-sm text-slate-500 font-medium">
                        {medicines.filter(m => m.category === selectedCategory).length} {lang === "en" ? "medicines in this category" : "médicaments dans cette catégorie"}
                      </p>
                    </div>
                    <button 
                      onClick={() => {
                        setEditingMedicine(null);
                        setNewMedicineName("");
                        setIsAddingMedicineModalOpen(true);
                      }}
                      className="px-6 py-3 bg-emerald-600 text-white rounded-2xl font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all flex items-center gap-2 active:scale-95"
                    >
                      <Plus size={20} />
                      <span>{lang === "en" ? "Add Medicine" : "Ajouter un médicament"}</span>
                    </button>
                  </div>

                  <div className="flex-1 overflow-y-auto pr-2">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {medicines.filter(m => m.category === selectedCategory).map((med, medIdx) => (
                        <div key={`${med.id || "med"}-${medIdx}`} className="p-5 bg-white border border-slate-100 rounded-2xl flex items-center justify-between group hover:border-emerald-200 hover:shadow-md transition-all">
                          <div className="flex flex-col">
                            <span className="font-black text-slate-800 text-lg">{med.name}</span>
                            <span className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                              {medicineCategories.find(c => c.id === med.category)?.[lang === "en" ? "ar" : "fr"]}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => {
                                setEditingMedicine(med);
                                setNewMedicineName(med.name);
                                setIsAddingMedicineModalOpen(true);
                              }}
                              className="p-2.5 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-colors"
                              title={lang === "en" ? "Edit" : "Modifier"}
                            >
                              <Pencil size={16} />
                            </button>
                            <button 
                              onClick={() => {
                                const title = lang === 'en' ? 'Delete Medicine' : 'Supprimer le médicament';
                                const msg = lang === "en" ? "Delete this medicine?" : "Supprimer ce médicament ?";
                                showConfirm(title, msg, () => {
                                  setMedicines(medicines.filter(m => m.id !== med.id));
                                });
                              }}
                              className="p-2.5 bg-red-50 text-red-600 rounded-xl hover:bg-red-100 transition-colors"
                              title={lang === "en" ? "Delete" : "Supprimer"}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                      {medicines.filter(m => m.category === selectedCategory).length === 0 && (
                        <div className="col-span-full py-20 text-center space-y-4 bg-slate-50 rounded-[32px] border-2 border-dashed border-slate-200">
                          <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-slate-300 mx-auto shadow-sm">
                            <Plus size={32} />
                          </div>
                          <p className="text-slate-400 font-bold">
                            {lang === "en" ? "No medicines in this category currently" : "Aucun médicament dans cette catégorie"}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
                <button 
                  onClick={() => setIsMedicineSettingsOpen(false)}
                  className="px-8 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-black hover:bg-slate-100 transition-all shadow-sm"
                >
                  {lang === "en" ? "Close" : "Fermer"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit Category Modal */}
      <AnimatePresence>
        {isAddingCategory && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100"
            >
              <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xl font-black text-slate-800">
                  {editingCategory 
                    ? (lang === "en" ? "Edit Category" : "Modifier la catégorie")
                    : (lang === "en" ? "Add New Category" : "Nouvelle catégorie")
                  }
                </h3>
                <button 
                  onClick={() => {
                    setIsAddingCategory(false);
                    setEditingCategory(null);
                    setNewCategory({ ar: "", fr: "", emoji: "💊" });
                  }} 
                  className="p-2 text-slate-400 hover:text-slate-600"
                >
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">
                    Nom (Français)
                  </label>
                  <input 
                    type="text"
                    value={newCategory.ar}
                    onChange={(e) => setNewCategory({...newCategory, ar: e.target.value})}
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">
                    {lang === "en" ? "Category Name (French)" : "Nom (Français)"}
                  </label>
                  <input 
                    type="text"
                    value={newCategory.fr}
                    onChange={(e) => setNewCategory({...newCategory, fr: e.target.value})}
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">
                    {lang === "en" ? "Icon (Emoji)" : "Icône (Emoji)"}
                  </label>
                  <input 
                    type="text"
                    value={newCategory.emoji}
                    onChange={(e) => setNewCategory({...newCategory, emoji: e.target.value})}
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold text-2xl text-center focus:border-emerald-500 focus:bg-white outline-none transition-all"
                  />
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => {
                    if (newCategory.ar && newCategory.fr) {
                      if (editingCategory) {
                        setMedicineCategories(prev => prev.map(c => c.id === editingCategory.id ? { ...newCategory, id: c.id } : c));
                      } else {
                        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
                        setMedicineCategories([...medicineCategories, { ...newCategory, id }]);
                        setSelectedCategory(id);
                      }
                      setNewCategory({ ar: "", fr: "", emoji: "💊" });
                      setEditingCategory(null);
                      setIsAddingCategory(false);
                    }
                  }}
                  className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all"
                >
                  {lang === "en" ? "Save Category" : "Enregistrer"}
                </button>
                <button 
                  onClick={() => {
                    setIsAddingCategory(false);
                    setEditingCategory(null);
                    setNewCategory({ ar: "", fr: "", emoji: "💊" });
                  }}
                  className="flex-1 py-4 bg-slate-200 text-slate-600 rounded-2xl font-black hover:bg-slate-300 transition-all"
                >
                  {lang === "en" ? "Cancel" : "Annuler"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add/Edit Medicine Modal */}
      <AnimatePresence>
        {isAddingMedicineModalOpen && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100"
            >
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <h3 className="text-xl font-black text-slate-800">
                  {editingMedicine ? (lang === "en" ? "Edit Medicine" : "Modifier médicament") : (lang === "en" ? "Add New Medicine" : "Nouveau médicament")}
                </h3>
                <button onClick={() => setIsAddingMedicineModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>
              <div className="p-6 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">
                    {lang === "en" ? "Medicine Name" : "Nom du médicament"}
                  </label>
                  <input 
                    type="text"
                    value={newMedicineName}
                    onChange={(e) => setNewMedicineName(e.target.value)}
                    className="w-full p-4 bg-slate-50 border-2 border-transparent rounded-2xl font-bold focus:border-emerald-500 focus:bg-white outline-none transition-all"
                    placeholder="Ex: Paracetamol 500mg"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">
                    {lang === "en" ? "Choose Category" : "Choisir la catégorie"}
                  </label>
                  <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto pr-1">
                    {medicineCategories.map((cat, catIdx) => (
                      <button
                        key={`${cat.id || "cat"}-${catIdx}`}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`p-3 rounded-xl flex items-center gap-2 border-2 transition-all ${selectedCategory === cat.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 hover:border-slate-200 text-slate-600"}`}
                      >
                        <span>{cat.emoji}</span>
                        <span className="text-xs font-bold truncate">{lang === "en" ? cat.ar : cat.fr}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="p-6 bg-slate-50 flex gap-3">
                <button 
                  onClick={() => {
                    if (newMedicineName.trim()) {
                      if (editingMedicine) {
                        setMedicines(prev => prev.map(m => m.id === editingMedicine.id ? { ...m, name: newMedicineName, category: selectedCategory } : m));
                      } else {
                        setMedicines([...medicines, { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, name: newMedicineName, category: selectedCategory }]);
                      }
                      setIsAddingMedicineModalOpen(false);
                      setNewMedicineName("");
                      setEditingMedicine(null);
                    }
                  }}
                  className="flex-1 py-4 bg-emerald-600 text-white rounded-2xl font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all"
                >
                  {lang === "en" ? "Save" : "Enregistrer"}
                </button>
                <button 
                  onClick={() => setIsAddingMedicineModalOpen(false)}
                  className="flex-1 py-4 bg-slate-200 text-slate-600 rounded-2xl font-black hover:bg-slate-300 transition-all"
                >
                  {lang === "en" ? "Cancel" : "Annuler"}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal - REMOVED and replaced by page view */}

      {/* Device Preview Wrapper */}
      <div className={`flex justify-center ${previewMode !== 'desktop' ? 'py-10 bg-slate-200 min-h-[calc(100vh-var(--app-header-height,74px))]' : 'min-h-[calc(100vh-var(--app-header-height,74px))] bg-slate-50'}`}>
        <div 
          className={`bg-slate-50 relative flex flex-col flex-1
            ${previewMode === 'mobile' ? 'w-[375px] h-[667px] rounded-[3rem] border-[8px] border-slate-800 shadow-2xl' : 
              previewMode === 'tablet' ? 'w-[768px] h-[1024px] rounded-[2rem] border-[8px] border-slate-800 shadow-2xl' : 
              'w-full min-h-[calc(100vh-var(--app-header-height,74px))]'}`}
        >
          {previewMode !== 'desktop' && (
            <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-32 h-6 ${appTheme.mobileNotchBg} rounded-b-2xl z-50`}></div>
          )}
          <div 
            className={`${previewMode !== 'desktop' ? `h-full overflow-y-auto no-scrollbar p-0 ${appTheme.pageBgClass}` : `min-h-[calc(100vh-var(--app-header-height,74px))] ${appTheme.pageBgClass} flex-1 flex flex-col`}`}
            style={{ backgroundColor: appTheme.pageBgHex }}
          >
            <div className="contents">
              {isCalendarOpen ? (
              <div 
                className="fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] bg-white w-full flex flex-col overflow-hidden m-0 p-0 select-none animate-in fade-in duration-150 print:top-0 print:h-auto print:static"
              >
                <CalendarView 
                  appointments={restrictedDoctorName ? doctorScopedAppointments : appointments}
                  patients={restrictedDoctorName ? doctorScopedPatients : patients}
                  onAddAppointment={handleAddAppointment}
                  onUpdateAppointment={handleUpdateAppointment}
                  onDeleteAppointment={handleDeleteAppointment}
                  calendarMode={receptionSettings.interfaceConfig?.doctor?.calendarMode || 'mixed'}
                  onSelectPatient={(id) => { 
                    fetchPatientData(id); 
                  }}
                  onClose={() => {
                    setIsCalendarOpen(false);
                    setCalendarTargetDoctor(null);
                    setCalendarTargetReason(null);
                    setHighlightedAppointmentId(null);
                    setCalendarInitialDate(null);
                    setIsMovingAppointment(false);
                    setIsEditingAppointment(false);
                    setAutoOpenCalendarAdd(false);
                    
                    if (calendarOrigin === 'dashboard') {
                      setSelectedPatient(null);
                      setShouldOpenAppointments(false);
                    } else if (calendarOrigin === 'dossier') {
                      // Open dossier appointments when closing calendar if a patient is selected
                      if (selectedPatient) {
                        setShouldOpenAppointments(true);
                      }
                    }
                    setCalendarOrigin(null);
                  }}
                  onMinimize={handleMinimizeWindow}
                  lang={lang}
                  initialPatient={selectedPatient ? { id: String(selectedPatient.id), name: selectedPatient.full_name } : undefined}
                  autoAdd={autoOpenCalendarAdd}
                  initialDate={calendarInitialDate}
                  initialReason={calendarTargetReason}
                  highlightedEventId={highlightedAppointmentId}
                  initialMovingAppId={isMovingAppointment ? highlightedAppointmentId : null}
                  initialEditingAppId={isEditingAppointment ? highlightedAppointmentId : null}
                  lockedDoctorName={restrictedDoctorName}
                  showDoctorBadge={isPrincipalDoctorSession}
                  explicitDoctorName={calendarTargetDoctor}
                  doctorFilterPersistKey={restrictedDoctorName ? null : (view === 'doctor' ? 'doctor_principal' : 'nurse')}
                  defaultDoctorName={
                    restrictedDoctorName ||
                    calendarTargetDoctor ||
                    (view === 'doctor'
                      ? (
                          currentDoctor?.name ||
                          registeredDoctors.find((d) => d.visible !== false && d.isPrimary && !String(d.id).startsWith('sim-'))?.name ||
                          registeredDoctors.find((d) => d.visible !== false && d.isPrimary)?.name ||
                          publicDoctors.find((d) => d.isPrimary)?.name ||
                          registeredDoctors.find((d) => d.visible !== false && !String(d.id).startsWith('sim-'))?.name ||
                          publicDoctors[0]?.name ||
                          receptionSettings?.clinicDoctorName?.trim() ||
                          'admin'
                        )
                      : null)
                  }
                />
              </div>
            ) : (
              <main className={`${selectedPatient && !isQuranViewOpen ? 'max-w-full w-full px-0 py-0 overflow-x-clip min-w-0 flex-1 flex flex-col' : (previewMode === 'desktop' ? `w-full max-w-7xl mx-auto px-2 sm:px-4 ${isQuranViewOpen ? 'pt-0 pb-2 sm:pb-4' : isHomeDashboardOpen ? 'pt-2 pb-1' : 'pt-3.5 pb-2 sm:pb-4'}` : `${isQuranViewOpen ? 'pt-0' : 'pt-3.5'} p-2 sm:p-4`)}`}>
                {isQuranViewOpen && (
                  <div className="w-full pt-3 sm:pt-4 mb-6 animate-fade-in" data-quran-inline-view>
                    <AnimatePresence mode="wait">
                      <motion.div
                        initial={{ opacity: 0, y: -12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        transition={{ duration: 0.18 }}
                        className="w-full rounded-2xl sm:rounded-3xl overflow-hidden shadow-none border border-blue-500/30"
                      >
                        <QuranAudioWidget
                          lang={lang}
                          settings={receptionSettings}
                          forceOpen={true}
                          onClose={() => setIsQuranViewOpen(false)}
                        />
                      </motion.div>
                    </AnimatePresence>
                  </div>
                )}
                <div className={isQuranViewOpen ? "hidden" : "contents"}>
                {selectedPatient ? (
                  <PatientDossier 
            key={selectedPatient.id}
            isSpecialDisplayMode={isSpecialDisplayMode}
            isOverlayHidden={isQuranViewOpen || isChargesModalOpen || isConsommablesModalOpen || isRemindersModalOpen || isAccueilActive}
            onToggleSpecialDisplayMode={() => setIsSpecialDisplayMode(!isSpecialDisplayMode)}
            onWorkspaceActiveChange={(active) => setIsDossierWorkspaceActive(active)}
            isOdontogramOpen={isOdontogramOpen}
            onToggleOdontogram={() => setIsOdontogramOpen((prev) => !prev)}
            onCloseOdontogram={() => setIsOdontogramOpen(false)}
            patient={selectedPatient as DossierPatient} 
            patients={restrictedDoctorName ? doctorScopedPatients : patients}
            lockedDoctorName={restrictedDoctorName}
            onBack={() => {
              setSelectedPatient(null);
              setIsOdontogramOpen(false);
              setFormData(getInitialFormData());
              setIsDossierPinned(true);
              setShouldOpenAppointments(false);
              if (returnToAllPatients) {
                setIsAllPatientsView(true);
                setReturnToAllPatients(false);
              } else if (lastCategoryView) {
                setActiveCategoryView(lastCategoryView);
                setLastCategoryView(null);
              }
            }} 
            onUpdatePatient={(updated) => {
              if (updated?.toothStates && typeof updated.toothStates === "object") {
                lastLocalToothStatesUpdateRef.current[String(updated.id)] = {
                  toothStates: updated.toothStates,
                  ts: Date.now(),
                };
              }
              setPatients(prev => prev.map(p => String(p.id) === String(updated.id) ? { ...p, ...updated } : p));
              setSelectedPatient(updated);
            }}
            role={view === 'doctor' ? 'doctor' : 'nurse'}
            readOnly={view === 'nurse' && receptionSettings.interfaceConfig?.nurse?.canEditDossier === false}
            storage={storage}
            lang={lang}
            t={t}
            settings={receptionSettings}
            treatmentTypes={treatmentTypes}
            dentalActs={customDentalActs.filter(act => !act.hidden)}
            protocols={customProtocols}
            diseaseList={customDiseases}
            quickPrices={customQuickPrices}
            subOptions={customSubOptions}
            paymentMode={paymentMode}
            usageCounts={allUsageCounts}
            onOpenSettings={() => setIsTreatmentSettingsOpen(true)}
            initialShowAppointments={shouldOpenAppointments}
            setSuccessToast={setSuccessToast}
            onAnesthesia={handleAnesthesia}
            onStatusUpdate={async (status, doctor, reason) => {
              const p = selectedPatient;
              if (p) {
                const isAlreadyWaiting = (p.status === 'waiting' || p.status === 'called') && logic.isPatientWaitingToday(p, todayStr);
                const isDoctorChange = Boolean(doctor && !logic.matchesDoctorFilter(p.doctor, doctor));
                const isReasonChange = Boolean(reason !== undefined && (p.reason || '').trim() !== reason.trim());
                if (status === 'waiting' && isAlreadyWaiting && !isDoctorChange && !isReasonChange) {
                  setSuccessToast({ 
                    show: true, 
                    message: lang === 'en' ? 'Patient is already in the waiting room' : 'Le patient est déjà dans la salle d\'attente',
                    type: 'warning'
                  });
                  setTimeout(() => setSuccessToast({ show: false, message: "" }), 3000);
                  return;
                }

                // Trigger the background update
                finalizeStatus(status, undefined, undefined, undefined, undefined, p.id, doctor, reason);
                
                if (status === 'waiting') {
                  fetchData();
                  triggerOpenWaitingRoomWithGlow(p.id, doctor);
                }
              }
            }}
            onSendToWaitingRoom={async (pid, doctor, reason) => {
              await finalizeStatus("waiting", undefined, undefined, undefined, undefined, pid, doctor, reason);
              triggerOpenWaitingRoomWithGlow(pid, doctor);
            }}
            onRemoveFromWaitingRoom={(pid) => handleCancelWaiting(pid, true)}
            appointments={restrictedDoctorName ? doctorScopedAppointments : appointments}
            onScheduleAppointment={() => {
              setLastSavedPatient(selectedPatient);
              setModalStep('today_time');
              setShowModal(true);
            }}
            onAddAppointment={handleAddAppointment}
            onOpenCalendar={(app, isMoving = true, isEditing = false, autoAdd = true, doctorName = null, reason = null) => {
              setLastSavedPatient(selectedPatient);
              setShouldOpenAppointments(false);
              setIsMovingAppointment(!!isMoving && !isEditing);
              setIsEditingAppointment(!!isEditing);
              const explicitDoc = (doctorName || app?.doctor || "").trim();
              const explicitReason = (reason || "").trim();
              setCalendarTargetDoctor(explicitDoc || null);
              setCalendarTargetReason(explicitReason || null);
              if (app) {
                setCalendarInitialDate(app.date);
                setHighlightedAppointmentId(app.id);
                setAutoOpenCalendarAdd(false);
              } else {
                setCalendarInitialDate(null);
                setHighlightedAppointmentId(null);
                setAutoOpenCalendarAdd(autoAdd);
              }
              setCalendarOrigin('dossier');
              setIsCalendarOpen(true);
            }}
            onUpdateAppointment={handleUpdateAppointment}
            onDeleteAppointment={handleDeleteAppointment}
            onDeletePatient={(deletedId) => {
              setPatients(prev => prev.filter(p => String(p.id) !== String(deletedId)));
              setSelectedPatient(null);
              fetchData(10, true);
            }}
            onNavigateToPatient={(id) => {
              const p = patients.find(p => String(p.id) === String(id));
              if (p) setSelectedPatient(p);
            }}
            onPrintDocument={(type, data) => {
              setActivePrintDoc({ type, patient: selectedPatient, initialData: data });
            }}
            onMinimize={handleMinimizeWindow}
          />
        ) : isAccueilActive ? (
          /* ================= CALENDRIER DES RECETTES PLEIN ÉCRAN DIRECT EDGE-TO-EDGE ================= */
          <FinancialCalendarView 
            treatments={restrictedDoctorName ? doctorScopedTreatments : treatments}
            patients={restrictedDoctorName ? doctorScopedPatients : patients}
            appointments={restrictedDoctorName ? doctorScopedAppointments : appointments}
            initialViewMode="month"
            doctorOptions={visibleDoctorOptionsList.map((d) => d.name).filter(Boolean)}
            defaultDoctorName={restrictedDoctorName || currentDoctor?.name || defaultPrincipalDoctorName || receptionSettings?.clinicDoctorName || 'admin'}
            isDoctorRestricted={Boolean(restrictedDoctorName)}
            lang={lang}
            onClose={() => setIsAccueilActive(false)}
            onMinimize={handleMinimizeWindow}
            onSelectPatient={(pid) => {
              fetchPatientData(pid);
              setIsAccueilActive(false);
            }}
          />
        ) : view === "camera-bridge" ? (
          <CameraBridge 
            patientId={portalPatientId!} 
            onSave={storage.savePhoto} 
            onBack={() => setView('nurse')} 
          />
        ) : isHomeDashboardOpen && !isDoctorExpanderOpen && !activeNurseExpander ? (
          <HomeDashboardView
            clinicName={
              receptionSettings?.clinicNameFr?.trim() ||
              prescriptionTemplate?.clinicNameFr?.trim() ||
              "Cabinet Dentaire & Médical El Yakine"
            }
            doctorName={
              view === 'nurse'
                ? (defaultPrincipalDoctorName || receptionSettings?.clinicDoctorName?.trim() || prescriptionTemplate?.doctorNameFr?.trim() || 'Docteur')
                : (restrictedDoctorName || currentDoctor?.name || defaultPrincipalDoctorName || receptionSettings?.clinicDoctorName?.trim() || prescriptionTemplate?.doctorNameFr?.trim() || 'Docteur')
            }
            role={view === 'nurse' ? 'nurse' : 'doctor'}
            patients={restrictedDoctorName ? doctorScopedPatients : patients}
            appointments={
              restrictedDoctorName
                ? (appointments || []).filter((a) =>
                    a && logic.matchesDoctorFilter(a.doctor, restrictedDoctorName)
                  )
                : appointments
            }
            waitingCount={(restrictedDoctorName ? doctorScopedPatients : patients).filter((p) => p && (p.status === 'waiting' || p.status === 'called')).length}
            pendingRemindersCount={clinicReminders.filter(r => r.status === 'pending').length}
            reminders={clinicReminders}
            lang={lang}
            onAddPatient={() => {
              setSelectedPatient(null);
              setFormData(getInitialFormData());
              setIsCalendarOpen(false);
              setIsAllPatientsView(false);
              setIsChargesModalOpen(false);
              setIsConsommablesModalOpen(false);
              setIsRemindersModalOpen(false);
              setIsUnifiedSettingsOpen(false);
              setIsAccueilActive(false);
              setIsHomeDashboardOpen(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setIsUserMenuOpen(false);
              if (view === 'nurse') {
                setActiveNurseExpander("registration");
                setTimeout(() => {
                  const el = document.querySelector('[data-nurse-registration]');
                  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }, 100);
              } else {
                setDoctorDashboardTab('main');
                setIsDoctorExpanderOpen(true);
              }
            }}
            onOpenWaitingRoom={() => {
              setIsHomeDashboardOpen(false);
              setIsDoctorExpanderOpen(false);
              setActiveNurseExpander(null);
            }}
            onOpenAllPatients={() => {
              setCategorySearchQuery("");
              setAllPatientsFilter("all");
              setIsAllPatientsView(true);
            }}
            onOpenAgenda={() => {
              setAutoOpenCalendarAdd(false);
              setCalendarTargetDoctor(null);
              setCalendarTargetReason(null);
              setIsCalendarOpen(true);
            }}
            onOpenStats={() => {
              setSelectedPatient(null);
              setIsCalendarOpen(false);
              setIsChargesModalOpen(false);
              setIsConsommablesModalOpen(false);
              setIsRemindersModalOpen(false);
              setIsUnifiedSettingsOpen(false);
              setIsAllPatientsView(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setIsAccueilActive(true);
              setIsUserMenuOpen(false);
            }}
            onOpenReminders={() => {
              setIsRemindersModalOpen(true);
              setIsChargesModalOpen(false);
              setIsConsommablesModalOpen(false);
              setIsUnifiedSettingsOpen(false);
              setIsAccueilActive(false);
              setIsCalendarOpen(false);
              setIsAllPatientsView(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setIsUserMenuOpen(false);
            }}
            onOpenCharges={() => {
              setExpensesModalInitialTab('charges');
              setIsChargesModalOpen(true);
              setIsConsommablesModalOpen(false);
              setIsRemindersModalOpen(false);
              setIsUnifiedSettingsOpen(false);
              setIsAccueilActive(false);
              setIsCalendarOpen(false);
              setIsAllPatientsView(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setIsUserMenuOpen(false);
            }}
            onOpenConsommables={() => {
              setIsConsommablesModalOpen(true);
              setIsChargesModalOpen(false);
              setIsRemindersModalOpen(false);
              setIsUnifiedSettingsOpen(false);
              setIsAccueilActive(false);
              setIsCalendarOpen(false);
              setIsAllPatientsView(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setIsUserMenuOpen(false);
            }}
            onOpenSettings={() => {
              setIsChargesModalOpen(false);
              setIsConsommablesModalOpen(false);
              setIsRemindersModalOpen(false);
              setIsAccueilActive(false);
              setIsCalendarOpen(false);
              setIsAllPatientsView(false);
              setIsQuranViewOpen(false);
              setIsQuranMenuOpen(false);
              window.dispatchEvent(new CustomEvent("close-quran-modal"));
              setUnifiedSettingsInitialTab('clinic');
              setIsUnifiedSettingsOpen(true);
              setIsUserMenuOpen(false);
            }}
            onOpenIntercom={() => {
              if (sanedStatus === "idle") {
                setIsQuranMenuOpen(false);
                setIsPrintMenuOpen(false);
                setIsUserMenuOpen(false);
                if (intercomTargets.length === 1) {
                  setIsIntercomMenuOpen(false);
                  setActiveIntercomChat(prev => prev ? null : intercomTargets[0].id);
                } else if (intercomTargets.length > 1) {
                  setIsIntercomMenuOpen(prev => !prev);
                }
              } else {
                sanedEndCall();
              }
            }}
            isIntercomCalling={sanedStatus === "calling"}
            isIntercomConnected={sanedStatus === "connected"}
          />
        ) : view === "nurse" ? (
          <div className="flex flex-col flex-1 min-h-[calc(100vh-140px)]">
             {/* AI Search Matches Section for Nurse */}
             {isAiSearchMode && aiMatchedPatients.length > 0 && (
              <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 mt-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg ring-4 ring-indigo-50">
                      <Brain size={20} />
                    </div>
                    <div>
                      <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">
                        {lang === 'ar' ? 'نتائج البحث الذكية' : (lang === 'en' ? 'AI Semantic Matches' : 'Matches Sémantiques IA')}
                      </h2>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                        {lang === 'ar' ? `تم العثور على ${aiMatchedPatients.length} نتائج` : (lang === 'en' ? `Found ${aiMatchedPatients.length} relevant patients` : `${aiMatchedPatients.length} patients correspondants trouvés`)}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setAiSearchResults([])}
                    className="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                  >
                    <X size={12} />
                    {lang === 'ar' ? 'مسح' : (lang === 'en' ? 'Clear Results' : 'Effacer')}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {aiMatchedPatients.map((p: any, idx: number) => (
                    <motion.div 
                      key={`ai-main-match-nurse-${p.id || 'p'}-${idx}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => fetchPatientData(p.id)}
                      className="group bg-indigo-50/30 p-4 rounded-[2rem] border-2 border-indigo-100/50 shadow-sm hover:shadow-xl hover:shadow-indigo-100 hover:border-indigo-300 transition-all cursor-pointer relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-white/40 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-150 duration-500" />
                      <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-sm font-black shadow-lg group-hover:rotate-6 transition-transform">
                          {p.full_name?.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-black text-slate-800 truncate uppercase text-[11px] group-hover:text-indigo-600 transition-colors">{p.full_name}</h3>
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                            ID: {p.id} • {p.age} {t.years}
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                          <ChevronRight size={18} />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                <div className="h-px bg-slate-100 w-full my-8" />
              </div>
            )}
            
            <NurseDashboard 
              receptionSettings={receptionSettings}
              activeFilter={nurseActiveFilter}
              onActiveFilterChange={handleNurseActiveFilterChange}
              selectedDoctor={doctorSelectedDoctor}
              onSelectDoctor={setDoctorSelectedDoctor}
              glowPatientId={waitingRoomGlowPatientId}
              stats={stats}
              t={t}
              lang={lang}
              activeNurseExpander={activeNurseExpander}
              setActiveNurseExpander={setActiveNurseExpander}
              formData={formData}
              setFormData={setFormData}
              handleSave={handleSave}
              handleNameChange={handleNameChange}
              calculateAge={calculateAge}
              suggestions={suggestions}
              showSuggestions={showSuggestions}
              setShowSuggestions={setShowSuggestions}
              selectPatient={selectPatient}
              loading={loading}
              reasonRef={reasonRef}
              appointments={appointments}
              onAddAppointment={handleAddAppointment}
              onUpdateAppointment={handleUpdateAppointment}
              onDeleteAppointment={handleDeleteAppointment}
              patients={patients}
              selectedPatient={selectedPatient}
              lastSavedPatient={lastSavedPatient}
              emergencyMessage={emergencyMessage}
              setEmergencyMessage={setEmergencyMessage}
              sendEmergencyCall={sendEmergencyCall}
              nurseSearchQuery={nurseSearchQuery}
              setNurseSearchQuery={setNurseSearchQuery}
              handleSendToDoctor={handleSendToDoctor}
              handlePatientCheckIn={handlePatientCheckIn}
              handleAnesthesia={handleAnesthesia}
              handleCallPatient={handleCallPatient}
              handleSendBatchToDoctor={handleSendBatchToDoctor}
              setSelectedPatient={(p) => { 
                  setSelectedPatient(p as DossierPatient);
                  setLastCategoryView(null);
              }}
              fetchPatientData={fetchPatientData}
              onUpdateNurseNote={handleUpdateNurseNote}
              onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
              onCancelWaiting={handleCancelWaiting}
              onUpdatePatientPhone={handleUpdatePatientPhone}
              onUpdatePatientReason={handleUpdatePatientReason}
              sendingId={sendingId?.toString()}
              currentTime={currentTime}
              setSuccessToast={setSuccessToast}
              onUpdateSettings={setReceptionSettings}
              onOpenCalendar={() => {
                setCalendarTargetDoctor(null);
                setCalendarTargetReason(null);
                setIsMovingAppointment(false);
                setHighlightedAppointmentId(null);
                setCalendarInitialDate(null);
                setCalendarOrigin('dashboard');
                setIsCalendarOpen(true);
              }}
              onOpenDisplaySettings={() => {
                setIsDisplaySettingsOpen(true);
              }}
              customDiseases={customDiseases}
              customActs={customDentalActs}
              customProtocols={customProtocols}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {showVideoScreen ? (
              <div className="max-w-7xl mx-auto w-full px-4 py-4">
                <DoctorVideoScreen 
                  lang={lang} 
                  onClose={() => setShowVideoScreen(false)} 
                />
              </div>
            ) : (
              <>
                {/* Doctor Add Patient Expander */}
                {doctorDashboardTab === 'main' && isDoctorExpanderOpen && (
              <div className="order-2 w-full mt-6 sm:mt-8 mb-8" data-doctor-expander>
                <AnimatePresence>
                  <motion.div
                    initial={{ height: 0, opacity: 0, y: -20 }}
                    animate={{ height: "auto", opacity: 1, y: 0 }}
                    exit={{ height: 0, opacity: 0, y: -20 }}
                    transition={{ type: "spring", damping: 25, stiffness: 200 }}
                    className="bg-white rounded-2xl border border-slate-200 shadow-lg overflow-hidden w-full max-h-[88vh] sm:max-h-[85vh] flex flex-col"
                  >
                    <div className="px-5 py-3.5 bg-emerald-600 text-white flex items-center justify-between shrink-0 sticky top-0 z-20 border-b border-emerald-700/30" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-white/15 rounded-xl border border-white/20 flex items-center justify-center">
                          <UserPlus size={19} strokeWidth={2.25} />
                        </div>
                        <div>
                          <h3 className="text-[15px] font-bold uppercase tracking-wide leading-none">{t.registerPatient}</h3>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button 
                          type="button"
                          aria-label="Fermer le formulaire"
                          onClick={() => {
                            setIsDoctorExpanderOpen(false);
                            setFormData(getInitialFormData());
                            setIsHomeDashboardOpen(true);
                          }} 
                          className="w-9 h-9 flex items-center justify-center bg-white/10 hover:bg-rose-500 border border-white/20 hover:border-rose-500 text-white rounded-lg transition-colors group shrink-0 cursor-pointer"
                        >
                          <X size={19} strokeWidth={2.25} className="group-hover:rotate-90 transition-transform duration-200" />
                        </button>
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto overflow-x-auto custom-scrollbar p-0">
                      {/* Unified Appointment Alert for Doctor */}
                      {appointmentAlert && (
                        <div className="px-4 sm:px-6 pt-4">
                          <div 
                            onClick={() => setAppointmentAlert(null)}
                            className={`p-4 rounded-2xl border-2 cursor-pointer transition-all shadow-md ${appointmentAlert.isLate ? 'bg-rose-50 border-rose-200 text-rose-700' : 'bg-blue-50 border-blue-200 text-blue-700'}`}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${appointmentAlert.isLate ? 'bg-rose-100' : 'bg-blue-100'}`}>
                                  <Clock size={20} />
                                </div>
                                <div>
                                  <h4 className="font-black text-xs uppercase tracking-tight">{t.appointmentAlert}</h4>
                                  <p className="text-[11px] font-bold opacity-80">{t.appointmentTimeIs} <span className="font-black">{appointmentAlert.time}</span></p>
                                </div>
                              </div>
                              <div className="text-right">
                                <p className="text-[9px] font-black uppercase tracking-widest opacity-60">{appointmentAlert.isLate ? t.lateBy : t.remainingTime}</p>
                                <p className="text-lg font-black leading-none">{formatDuration(appointmentAlert.diff)}</p>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      <PatientRegistrationForm 
                        formData={formData}
                        setFormData={setFormData}
                        handleSave={handleSave}
                        handleNameChange={handleNameChange}
                        calculateAge={calculateAge}
                        suggestions={suggestions}
                        showSuggestions={showSuggestions}
                        setShowSuggestions={setShowSuggestions}
                        selectPatient={selectPatient}
                        loading={loading}
                        reasonRef={reasonRef}
                        settings={receptionSettings}
                        t={t}
                        lang={lang}
                        customDiseases={customDiseases}
                        onOpenCalendar={() => {
                          setCalendarTargetDoctor(null);
                          setCalendarTargetReason(null);
                          setIsMovingAppointment(false);
                          setHighlightedAppointmentId(null);
                          setCalendarInitialDate(null);
                          setCalendarOrigin('dashboard');
                          setIsCalendarOpen(true);
                          setIsDoctorExpanderOpen(false);
                        }}
                        role="doctor"
                      />
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>
            )}

            {/* AI Search Matches Section */}
            {isAiSearchMode && aiMatchedPatients.length > 0 && (
              <div className="max-w-6xl mx-auto w-full px-4 sm:px-6 mt-6">
                <div className="mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-lg ring-4 ring-indigo-50">
                      <Brain size={20} />
                    </div>
                    <div>
                      <h2 className="text-sm font-black text-slate-800 uppercase tracking-widest leading-none">
                        {lang === 'ar' ? 'نتائج البحث الذكية' : (lang === 'en' ? 'AI Semantic Matches' : 'Matches Sémantiques IA')}
                      </h2>
                      <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-wider">
                        {lang === 'ar' ? `تم العثور على ${aiMatchedPatients.length} نتائج` : (lang === 'en' ? `Found ${aiMatchedPatients.length} relevant patients` : `${aiMatchedPatients.length} patients correspondants trouvés`)}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setAiSearchResults([])}
                    className="text-[10px] font-black text-slate-400 hover:text-rose-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                  >
                    <X size={12} />
                    {lang === 'ar' ? 'مسح' : (lang === 'en' ? 'Clear Results' : 'Effacer')}
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {aiMatchedPatients.map((p: any, idx: number) => (
                    <motion.div 
                      key={`ai-main-match-${p.id || 'p'}-${idx}`}
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      onClick={() => fetchPatientData(p.id)}
                      className="group bg-indigo-50/30 p-4 rounded-[2rem] border-2 border-indigo-100/50 shadow-sm hover:shadow-xl hover:shadow-indigo-100 hover:border-indigo-300 transition-all cursor-pointer relative overflow-hidden"
                    >
                      <div className="absolute top-0 right-0 w-24 h-24 bg-white/40 rounded-full -mr-12 -mt-12 transition-transform group-hover:scale-150 duration-500" />
                      <div className="flex items-center gap-4 relative z-10">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center text-sm font-black shadow-lg group-hover:rotate-6 transition-transform">
                          {p.full_name?.charAt(0)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-black text-slate-800 truncate uppercase text-[11px] group-hover:text-indigo-600 transition-colors">{p.full_name}</h3>
                          <p className="text-[10px] font-bold text-slate-400 mt-0.5">
                            ID: {p.id} • {p.age} {t.years}
                          </p>
                        </div>
                        <div className="w-8 h-8 rounded-xl bg-white flex items-center justify-center text-slate-400 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                          <ChevronRight size={18} />
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
                <div className="h-px bg-slate-100 w-full my-8" />
              </div>
            )}

            {/* Waiting Room Section for Doctor - Unified */}
            <div className={`order-3 ${(doctorDashboardTab !== 'main' || isDoctorExpanderOpen) ? 'hidden' : ''}`}>
              <WaitingRoomTable 
                patients={doctorFilteredPatientsForTable}
                allPatients={restrictedDoctorName ? doctorScopedPatients : patients}
                lang={lang}
                t={t}
                onCall={handleCallPatient}
                onAnesthesia={handleAnesthesia}
                onStatusUpdate={(id, status, doctor) => finalizeStatus(status, undefined, undefined, undefined, undefined, id, doctor)}
                onSelectPatient={(p) => {
                  const realId = (p as any).patient_id || p.id;
                  fetchPatientData(realId);
                }}
                role="doctor"
                currentTime={currentTime}
                onSendAll={handleDoctorSendAll}
                todayAppointmentsCount={todayAppointmentsCount}
                tomorrowAppointmentsCount={tomorrowAppointmentsCount}
                activeFilter={doctorActiveFilter}
                onFilterChange={(f) => {
                  setDoctorActiveFilter(f);
                  setNurseActiveFilter(f);
                  try {
                    localStorage.setItem('last_active_waiting_room_filter', f);
                  } catch (e) {}
                }}
                selectedDoctor={effectiveDoctorSelectedDoctor}
                onSelectDoctor={restrictedDoctorName ? undefined : handleDoctorViewFilterChange}
                lockedDoctorName={restrictedDoctorName}
                highlightedId={doctorHighlightedId || (selectedPatient?.id ? String(selectedPatient.id) : null)}
                glowPatientId={waitingRoomGlowPatientId}
                onRowClick={(id) => setDoctorHighlightedId(id)}
                onRowDoubleClick={(p) => {
                  const realId = (p as any).patient_id || p.id;
                  fetchPatientData(realId);
                }}
                settings={receptionSettings}
                onUpdateSettings={(newSettings) => {
                  setReceptionSettings(newSettings);
                  try {
                    localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
                  } catch (e) {
                    console.error("Failed to save receptionSettings", e);
                  }
                  fetch('/api/settings', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newSettings)
                  }).catch(e => console.error("Failed to persist receptionSettings", e));
                }}
                onUpdatePatientPhone={handleUpdatePatientPhone}
                onUpdatePatientReason={handleUpdatePatientReason}
                onUpdateAppointmentStatus={handleUpdateAppointmentStatus}
                onCancelWaiting={handleCancelWaiting}
                onOpenDisplaySettings={() => {
                  setIsDisplaySettingsOpen(true);
                }}
                onOpenCalendar={() => {
                  setCalendarTargetDoctor(null);
                  setCalendarTargetReason(null);
                  setIsMovingAppointment(false);
                  setHighlightedAppointmentId(null);
                  setCalendarInitialDate(null);
                  setCalendarOrigin('dashboard');
                  setIsCalendarOpen(true);
                }}
                onClose={() => {
                  setSelectedPatient(null);
                  setIsDoctorExpanderOpen(false);
                  setIsHomeDashboardOpen(true);
                }}
              />
            </div>

              </>
            )}
          </div>
        )}
                </div>
      </main>
            )}
          </div>
          </div>
        </div>
      </div>
          </motion.div>
        )}
      </AnimatePresence>
              {/* Global Modal System */}
            <AnimatePresence>
              {showModal && lastSavedPatient && (
                <div 
                  className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-sm"
                  onClick={() => setShowModal(false)}
                >
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9, y: 20 }}
                    className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {modalStep === 'today_time' && (
                      <div className="p-8 space-y-6">
                        <div className="text-center space-y-2">
                          <h3 className="text-2xl font-black text-slate-800">{lang === 'en' ? 'Set appointment time for today' : 'Définir l\'heure du RDV aujourd\'hui'}</h3>
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                          <button 
                            onClick={() => {
                              finalizeStatus('appointment_today', 'Morning');
                            }}
                            className="p-6 bg-slate-50 hover:bg-blue-50 rounded-3xl border-2 border-slate-100 font-black text-xl text-slate-700"
                          >
                            {lang === 'en' ? 'Morning' : 'Matin'}
                          </button>
                          <button 
                            onClick={() => {
                              finalizeStatus('appointment_today', 'Afternoon');
                            }}
                            className="p-6 bg-slate-50 hover:bg-blue-50 rounded-3xl border-2 border-slate-100 font-black text-xl text-slate-700"
                          >
                            {lang === 'en' ? 'Afternoon' : 'Après-midi'}
                          </button>
                          <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-400 uppercase tracking-widest">{lang === 'en' ? 'Set a specific time' : 'Définir une heure précise'}</label>
                            <div className="flex gap-2">
                              <input 
                                type="time" 
                                className="flex-1 p-4 rounded-2xl border-2 border-slate-100 font-bold text-xl outline-none focus:border-medical-blue"
                                onChange={(e) => setTempAppointmentData({ status: 'appointment_today', time: e.target.value })}
                              />
                              <button 
                                onClick={() => finalizeStatus('appointment_today', tempAppointmentData.time)}
                                className="bg-medical-blue text-white px-6 rounded-2xl font-black"
                              >
                                {lang === 'en' ? 'Confirm' : 'Confirmer'}
                              </button>
                            </div>
                          </div>
                        </div>
                        <button onClick={() => setModalStep('options')} className="w-full text-red-500 hover:text-red-600 font-bold text-sm">{lang === 'en' ? 'Back' : 'Retour'}</button>
                      </div>
                    )}

                    {modalStep === 'future_calendar' && (
                      <div className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="text-xl font-black text-slate-800">{lang === 'en' ? 'Choose appointment date' : 'Choisir la date du RDV'}</h3>
                          <div className="flex gap-1 bg-slate-100 p-1 rounded-xl">
                            <button 
                              onClick={() => setCalendarView('week')}
                              className={`px-3 py-1 rounded-lg text-[10px] font-bold ${calendarView === 'week' ? 'bg-white shadow-sm text-medical-blue' : 'text-slate-500'}`}
                            >
                              {lang === 'en' ? 'Week' : 'Semaine'}
                            </button>
                            <button 
                              onClick={() => setCalendarView('month')}
                              className={`px-3 py-1 rounded-lg text-[10px] font-bold ${calendarView === 'month' ? 'bg-white shadow-sm text-medical-blue' : 'text-slate-500'}`}
                            >
                              {lang === 'en' ? 'Month' : 'Mois'}
                            </button>
                          </div>
                        </div>

                        <div className="bg-slate-50 rounded-3xl p-4">
                          <div className="flex items-center justify-between mb-4">
                            <button onClick={() => {
                              const d = new Date(currentCalendarDate);
                              calendarView === 'week' ? d.setDate(d.getDate() - 7) : d.setMonth(d.getMonth() - 1);
                              setCurrentCalendarDate(d);
                            }} className="p-2 hover:bg-white rounded-xl transition-colors"><ChevronLeft size={16} /></button>
                            <span className="font-black text-medical-blue">
                              {currentCalendarDate && !isNaN(currentCalendarDate.getTime()) ? currentCalendarDate.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }) : ""}
                            </span>
                            <button onClick={() => {
                              const d = new Date(currentCalendarDate);
                              calendarView === 'week' ? d.setDate(d.getDate() + 7) : d.setMonth(d.getMonth() + 1);
                              setCurrentCalendarDate(d);
                            }} className="p-2 hover:bg-white rounded-xl transition-colors"><ChevronRight size={16} /></button>
                          </div>

                          <div className={`grid ${calendarView === 'month' ? 'grid-cols-7' : 'grid-cols-7'} gap-1`}>
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, idx) => (
                              <div key={`${d}-${idx}`} className="text-center text-[10px] font-black text-slate-300 py-2">{d}</div>
                            ))}
                            {(() => {
                              const days = [];
                              const start = new Date(currentCalendarDate);
                              if (calendarView === 'week') {
                                start.setDate(start.getDate() - start.getDay());
                              } else {
                                start.setDate(1);
                                start.setDate(start.getDate() - start.getDay());
                              }
                              
                              const limit = calendarView === 'week' ? 7 : 35;
                              for (let i = 0; i < limit; i++) {
                                const d = new Date(start);
                                d.setDate(d.getDate() + i);
                                const isToday = d.toDateString() === new Date().toDateString();
                                const isSelected = tempAppointmentData.date === getLocalDateString(d);
                                
                                days.push(
                                  <button
                                    key={i}
                                    onClick={() => setTempAppointmentData({ ...tempAppointmentData, status: 'appointment_future', date: getLocalDateString(d) })}
                                    className={`aspect-square rounded-xl flex items-center justify-center text-sm font-bold transition-all ${
                                      isSelected ? 'bg-medical-blue text-white shadow-lg scale-110' : 
                                      isToday ? 'bg-blue-100 text-medical-blue' : 'hover:bg-white text-slate-600'
                                    }`}
                                  >
                                    {d.getDate()}
                                  </button>
                                );
                              }
                              return days;
                            })()}
                          </div>
                        </div>

                        {tempAppointmentData.date && (
                          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                            <div className="flex gap-2">
                              <input 
                                type="time" 
                                className="flex-1 p-4 rounded-2xl border-2 border-slate-100 font-bold text-xl outline-none focus:border-medical-blue"
                                onChange={(e) => setTempAppointmentData({ ...tempAppointmentData, time: e.target.value })}
                              />
                              <button 
                                onClick={() => finalizeStatus('appointment_future', tempAppointmentData.time, tempAppointmentData.date)}
                                className="bg-medical-blue text-white px-8 rounded-2xl font-black"
                              >
                                {lang === 'en' ? 'Confirm' : 'Confirmer'}
                              </button>
                            </div>
                          </motion.div>
                        )}
                        <button onClick={() => setModalStep('options')} className="w-full text-red-500 hover:text-red-700 font-bold text-sm pt-2">{lang === 'en' ? 'Back' : 'Retour'}</button>
                      </div>
                    )}

                    {modalStep === 'appointment_status_alert' && appointmentAlert && (
                      <div className="p-8 space-y-8 text-center">
                        <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto shadow-xl border-4 ${appointmentAlert.isLate ? 'bg-rose-50 text-rose-600 border-rose-100' : 'bg-blue-50 text-blue-600 border-blue-100'}`}>
                          <Clock size={48} />
                        </div>
                        <div className="space-y-4">
                          <h3 className="text-3xl font-black text-slate-800">{t.appointmentAlert}</h3>
                          <div className="bg-slate-50 p-6 rounded-3xl space-y-2">
                            <p className="text-slate-500 font-bold">{t.appointmentTimeIs} <span className="text-slate-800">{appointmentAlert.time}</span></p>
                            {appointmentAlert.isLate ? (
                              <p className="text-rose-600 font-black">{t.lateBy} {appointmentAlert.diff} {t.minutes}</p>
                            ) : (
                              <p className="text-blue-600 font-black">{t.earlyBy} {appointmentAlert.diff} {t.minutes}</p>
                            )}
                          </div>
                        </div>
                        <button 
                          onClick={() => setModalStep('options')}
                          className="w-full py-4 bg-slate-100 text-slate-600 rounded-2xl font-black uppercase tracking-widest hover:bg-slate-200 transition-all"
                        >
                          {lang === 'en' ? 'OK' : 'D\'accord'}
                        </button>
                      </div>
                    )}
                </motion.div>
              </div>
            )}
      </AnimatePresence>

      {/* NEWS TICKER FOR DOCTOR */}
      <AnimatePresence>
        {(view === "doctor" || view === "nurse") && !isSpecialDisplayMode && tickerAlerts.length > 0 && (receptionSettings.tickerEnabled === "true" || receptionSettings.tickerEnabled === true) && (
          <motion.div 
            initial={{ y: 100 }}
            animate={{ y: 0 }}
            exit={{ y: 100 }}
            className="fixed bottom-0 left-0 right-0 z-[1000] text-white h-14 flex items-center overflow-hidden shadow-[0_-4px_20px_rgba(0,0,0,0.15)] border-t border-white/10"
            style={{ backgroundColor: receptionSettings.primaryColor }}
          >
            <div className="flex items-center px-4 h-full z-10 shadow-lg shrink-0" style={{ backgroundColor: `${receptionSettings.primaryColor}dd`, filter: 'brightness(0.8)' }}>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                <span className="text-[11px] font-black uppercase tracking-widest whitespace-nowrap">
                  {lang === "ar" ? "آخر تنبيه" : "DERNIER APPEL"}
                </span>
              </div>
            </div>
            
            <div className="flex-1 flex items-center px-4 gap-4 overflow-hidden">
              {(() => {
                const latest = tickerAlerts[tickerAlerts.length - 1];
                return (
                  <div className="flex items-center gap-3 animate-in fade-in duration-500">
                    <span className="text-blue-200 font-bold text-[10px] shrink-0">
                      {(() => {
                        const d = new Date(latest.created_at);
                        if (isNaN(d.getTime())) return '';
                        return d.toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
                      })()}
                    </span>
                    <span className="text-base font-black uppercase tracking-tight truncate">
                      {latest.full_name}
                    </span>
                    <span className="px-2 py-0.5 bg-white/20 rounded text-[9px] font-black uppercase truncate shrink-0">
                      {latest.reason || "---"}
                    </span>
                  </div>
                );
              })()}
            </div>

            <div className="px-3 border-l border-white/10 h-full flex items-center bg-blue-900/30 shrink-0">
              <div className="flex flex-col items-center leading-none">
                <span className="text-[8px] font-black uppercase tracking-widest text-blue-300 mb-0.5">
                  {lang === "ar" ? "الانتظار" : "ATTENTE"}
                </span>
                <span className="text-lg font-black text-white">
                  {patients.filter(p => p.status === 'waiting' && logic.isPatientWaitingToday(p, todayStr)).length}
                </span>
              </div>
            </div>

            <button 
              onClick={() => setTickerAlerts(prev => prev.slice(0, -1))}
              className="px-4 h-full bg-emerald-600 hover:bg-emerald-700 transition-colors flex items-center gap-2 group shrink-0 shadow-[inset_4px_0_10px_rgba(0,0,0,0.1)]"
            >
              <CheckCircle size={18} className="group-hover:scale-110 transition-transform" />
              <span className="text-[10px] font-black uppercase tracking-widest">
                {lang === "ar" ? "تم" : "OK"}
              </span>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* DOCTOR ACTION NOTIFICATION BAR */}
      <AnimatePresence>
        {view === "nurse" && doctorActionAlert && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-[3000] w-[95%] max-w-[500px]"
          >
            <div className="bg-white rounded-3xl shadow-[0_10px_40px_rgba(0,0,0,0.2)] border-2 border-medical-blue p-4 flex items-center gap-4 overflow-hidden relative">
              <div className="absolute top-0 left-0 w-full h-1 bg-medical-blue/10">
                <motion.div 
                  initial={{ width: "100%" }}
                  animate={{ width: "0%" }}
                  transition={{ duration: 10, ease: "linear" }}
                  className="h-full bg-medical-blue"
                />
              </div>
              
              <div className={`w-12 h-12 ${doctorActionAlert.action === 'paid_at_doctor' ? 'bg-emerald-50 text-emerald-600' : doctorActionAlert.action === 'anesthesia' ? 'bg-purple-50 text-purple-600' : 'bg-blue-50 text-medical-blue'} rounded-2xl flex items-center justify-center shrink-0`}>
                {doctorActionAlert.action === 'anesthesia' ? (
                  <Activity size={24} className="animate-pulse" />
                ) : doctorActionAlert.action === 'paid_at_doctor' ? (
                  <CheckCircle size={24} className="animate-bounce" />
                ) : (
                  <BellRing size={24} className="animate-bounce" />
                )}
              </div>
              
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className={`text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                    doctorActionAlert.action === 'anesthesia' ? 'bg-purple-100 text-purple-600' : 
                    doctorActionAlert.action === 'paid_at_doctor' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-medical-blue'
                  }`}>
                    {doctorActionAlert.action === 'anesthesia' ? 'Anesthésie' : 
                     doctorActionAlert.action === 'recall' ? 'Rappel' :
                     doctorActionAlert.action === 'paid_at_doctor' ? (lang === 'ar' ? 'تم الدفع عند الطبيب' : 'Réglé chez le médecin') :
                     'Appel'}
                  </span>
                </div>
                <h4 className="text-sm font-black text-slate-800 truncate">
                  {doctorActionAlert.patient.full_name}
                </h4>
                {doctorActionAlert.action === 'paid_at_doctor' && (
                  <p className="text-xs font-bold text-emerald-600 mt-0.5">
                    {lang === 'ar' ? 'المريض خلص عند الطبيب' : 'Le patient a payé chez le médecin.'}
                  </p>
                )}
              </div>

              <button 
                onClick={() => setDoctorActionAlert(null)}
                className="p-3 bg-slate-100 text-slate-500 rounded-2xl hover:bg-slate-200 transition-colors"
              >
                <CheckCircle2 size={20} />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* MESSAGE D'ACCUEIL LORS DE LA CONNEXION À L'ESPACE INFIRMIÈRE */}
      <AnimatePresence>
        {view === "nurse" && nurseWelcomeNotice && (
          <motion.div
            key={nurseWelcomeNotice.key}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            dir="ltr"
            role="dialog"
            aria-modal="true"
            aria-labelledby="nurse-welcome-title"
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-[0_24px_60px_-15px_rgba(15,23,42,0.35)] p-6 sm:p-7 text-center"
            >
              <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-600 flex items-center justify-center text-white shadow-sm">
                <ClipboardList size={28} />
              </div>

              <h3
                id="nurse-welcome-title"
                className="text-xl font-bold text-slate-900 tracking-tight leading-snug"
              >
                Bienvenue, {nurseWelcomeNotice.nurseName}
              </h3>

              <div className="mt-3 rounded-2xl bg-slate-50 border border-slate-200 px-4 py-3.5 text-left flex items-start gap-2.5">
                <ClipboardList size={18} className="shrink-0 mt-0.5 text-slate-600" />
                <p className="text-xs sm:text-[13px] font-medium text-slate-700 leading-relaxed">
                  Rappel : toutes les inscriptions, rendez-vous et suivis saisis durant cette session seront enregistrés au nom de{" "}
                  <strong className="font-bold text-slate-900">{nurseWelcomeNotice.nurseName}</strong>.
                </p>
              </div>

              <button
                type="button"
                autoFocus
                onClick={dismissNurseWelcomeNotice}
                className="mt-5 w-full min-h-[44px] py-3 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold transition-colors active:scale-[0.99] cursor-pointer whitespace-nowrap flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-emerald-700"
              >
                <CheckCircle2 size={18} />
                <span>Compris</span>
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NURSE CALL QUEUE POPUP - REMOVED AS PER USER REQUEST, NOW GOES TO TASKS */}


      {/* DOCTOR CALL MODAL */}
      <AnimatePresence>
        {isCallModalOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
          >
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden"
            >
              <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-emerald-50/50">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center text-2xl shadow-inner">
                    <PhoneCall size={24} />
                  </div>
                  <div>
                    <h2 className="text-2xl font-black text-slate-800">
                      {lang === 'en' ? 'Request Nurse Call' : 'Demander un appel'}
                    </h2>
                    <p className="text-sm text-slate-500 font-bold">
                      {selectedPatient?.full_name}
                    </p>
                  </div>
                </div>
                <button 
                  onClick={() => setIsCallModalOpen(false)}
                  className="p-3 hover:bg-white rounded-2xl text-slate-400 hover:text-slate-600 transition-all"
                >
                  <X size={24} />
                </button>
              </div>

              <div className="p-8 space-y-6">
                {callError && (
                  <div className="p-4 bg-rose-50 border-2 border-rose-100 rounded-2xl text-rose-600 font-bold text-sm flex items-center gap-3">
                    <AlertTriangle size={20} />
                    {callError}
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                    Message pour l'infirmière
                  </label>
                  <textarea 
                    value={callMessage}
                    onChange={(e) => setCallMessage(e.target.value)}
                    placeholder="Écrire le message ici..."
                    className="w-full p-6 rounded-3xl border-2 border-slate-100 focus:border-emerald-500 outline-none font-bold text-lg h-40 transition-all resize-none"
                  />
                </div>

                <button 
                  onClick={handleSendCall}
                  disabled={isSendingCall}
                  className="w-full py-6 bg-emerald-500 text-white rounded-3xl font-black text-xl shadow-xl shadow-emerald-100 hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-4 disabled:opacity-50"
                >
                  {isSendingCall ? (
                    <Loader2 size={24} className="animate-spin" />
                  ) : (
                    <>
                      <Send size={24} />
                      <span>Envoyer à l'infirmière</span>
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* EMERGENCY INTERCOM ALERT */}
      <AnimatePresence>
        {activeEmergency && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ 
              y: 0, 
              opacity: 1,
              height: isEmergencyExpanded ? "100vh" : "80px"
            }}
            exit={{ y: 100, opacity: 0 }}
            className={`fixed bottom-0 left-0 right-0 z-[1000] transition-all duration-500 overflow-hidden ${
              isEmergencyExpanded 
                ? "bg-rose-600/95 backdrop-blur-2xl flex items-center justify-center p-4" 
                : "bg-rose-600 shadow-[0_-10px_40px_rgba(225,29,72,0.4)] cursor-pointer"
            }`}
            onClick={() => !isEmergencyExpanded && setIsEmergencyExpanded(true)}
          >
            {!isEmergencyExpanded ? (
              <div className="flex items-center justify-between px-6 h-full max-w-7xl mx-auto w-full">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white/20 text-white rounded-xl flex items-center justify-center">
                    <AlertTriangle size={20} className="animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-white font-bold text-base tracking-tight">
                      {lang === "ar" ? "نداء عاجل من الممرضة" : "Appel d'urgence de l'infirmière"}
                    </h3>
                    <p className="text-rose-100 text-[10px] font-medium opacity-80 uppercase tracking-widest">
                      {lang === "ar" ? "اضغط لعرض التفاصيل" : "Cliquez pour voir les détails"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                   <div className="flex items-center gap-1.5 bg-white/10 px-3 py-1 rounded-full border border-white/20">
                     <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                     <span className="text-white text-[10px] font-black uppercase tracking-widest leading-none">Live</span>
                   </div>
                   <ChevronUp className="text-white/60" size={20} />
                </div>
              </div>
            ) : (
              <div className="max-w-xl w-full p-6 md:p-8">
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="bg-white rounded-3xl shadow-[0_32px_64px_rgba(225,29,72,0.15)] border border-slate-200 overflow-hidden ring-4 ring-rose-500 ring-offset-4"
                >
                  <div className="bg-rose-600 p-6 flex items-center justify-between">
                    <div className="flex items-center gap-4 text-white">
                      <div className="w-12 h-12 bg-white/20 rounded-xl flex items-center justify-center border border-white/20">
                        <AlertTriangle size={24} className="animate-pulse" />
                      </div>
                      <div>
                        <h2 className="text-[10px] font-black uppercase tracking-[0.3em] opacity-80 mb-0.5">
                          Critical Alert System
                        </h2>
                        <p className="text-xl font-black tracking-tighter uppercase leading-none">
                          {t.emergencyTitle.replace('⚠️ ', '')}
                        </p>
                      </div>
                    </div>
                    <div className="flex -space-x-2">
                       {[1,2,3].map(i => (
                         <div key={i} className="w-8 h-8 rounded-full bg-white/10 border-2 border-rose-600 animate-pulse" style={{ animationDelay: `${i*0.2}s` }} />
                       ))}
                    </div>
                  </div>

                  <div className="p-8 text-center space-y-8">
                    <div className="space-y-4">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">Incoming Critical Message</p>
                      </div>
                      <div className="relative inline-block px-10 py-8 bg-slate-50 border border-slate-100 rounded-3xl group">
                        <p className="text-3xl md:text-4xl font-black text-slate-900 leading-tight italic tracking-tighter">
                          "{activeEmergency}"
                        </p>
                        <div className="absolute -top-3 -left-3 w-10 h-10 bg-white border-2 border-rose-500 flex items-center justify-center rounded-2xl text-rose-500 shadow-xl group-hover:scale-110 transition-transform">
                          <Volume2 size={20} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsEmergencyExpanded(false);
                        }}
                        className="flex-1 py-4 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-600 rounded-2xl text-[10px] uppercase tracking-widest font-black transition-all active:scale-95 border border-slate-100"
                      >
                        {lang === "ar" ? "تصغير" : "Minimize"}
                      </button>
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          stopEmergencyAlarm();
                        }}
                        className="flex-[2] py-4 bg-slate-900 hover:bg-slate-800 text-white rounded-2xl text-base font-black shadow-xl shadow-slate-200 transition-all active:scale-95 flex items-center justify-center gap-3"
                      >
                        <CheckCircle2 size={24} />
                        <span className="uppercase tracking-widest text-xs">{t.gotIt}</span>
                      </button>
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>


      {/* NURSE TASKS MODAL */}
      <AnimatePresence>
        {isTasksOpen && (
          <div className="fixed inset-0 z-[5000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-3xl max-h-[85vh] overflow-hidden flex flex-col border-4 border-emerald-500"
            >
              <div className="p-6 bg-emerald-500 text-white flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ClipboardList size={24} />
                  <h2 className="text-xl font-black uppercase tracking-widest">Liste des Missions</h2>
                </div>
                <button onClick={() => setIsTasksOpen(false)} className="p-2 hover:bg-white/20 rounded-xl transition-all">
                  <X size={24} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto flex-1 space-y-4">
                {view === 'doctor' && (
                  <div className="bg-slate-50 p-4 rounded-3xl border-2 border-slate-100 flex gap-3">
                    <input 
                      type="text"
                      placeholder="Ajouter une mission..."
                      className="flex-1 bg-white border-2 border-slate-100 rounded-2xl px-4 py-2 text-sm font-bold focus:border-emerald-500 outline-none"
                      onKeyDown={async (e) => {
                        if (e.key === 'Enter') {
                          const val = (e.target as HTMLInputElement).value;
                          if (!val.trim()) return;
                          
                          const taskData = {
                            task_text: val,
                            task_type: selectedPatient ? 'patient_related' : 'general',
                            patient_id: selectedPatient?.id || null,
                            patient_name: selectedPatient?.full_name || null,
                            patient_phone: selectedPatient?.phone || null
                          };

                          try {
                            const res = await fetch("/api/nurse-tasks", {
                              method: "POST",
                              headers: { "Content-Type": "application/json" },
                              body: JSON.stringify(taskData)
                            });
                            if (res.ok) {
                              (e.target as HTMLInputElement).value = "";
                            }
                          } catch (err) {
                            console.error("Failed to add task", err);
                          }
                        }
                      }}
                    />
                    <div className="flex items-center gap-2 px-3 py-1 bg-emerald-50 text-emerald-600 rounded-xl text-[10px] font-black uppercase">
                      {selectedPatient ? 'Liée au patient' : 'Mission générale'}
                    </div>
                  </div>
                )}

                {nurseTasks.length === 0 ? (
                  <div className="text-center py-20 text-slate-300 font-black uppercase tracking-widest">
                    Aucune mission pour le moment
                  </div>
                ) : (
                  <div className={`space-y-3 ${lang === 'ar' ? 'text-right' : 'text-left'}`} dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                    {/* Header for the list */}
                    <div className="grid grid-cols-12 gap-4 px-6 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                      <div className="col-span-3">{lang === 'ar' ? 'المريض' : 'Patient'}</div>
                      <div className="col-span-6">{lang === 'ar' ? 'المهمة / الرسالة' : 'Mission / Message'}</div>
                      <div className="col-span-3 text-center">{lang === 'ar' ? 'الحالة' : 'Statut'}</div>
                    </div>

                    {nurseTasks.map((task, idx) => (
                      <motion.div 
                        key={`nurse-task-${task.id || idx}-${idx}`}
                        layout
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={`bg-white border-2 ${task.task_type === 'payment' ? 'border-amber-200 bg-amber-50/10' : 'border-slate-100'} rounded-3xl p-4 shadow-sm hover:shadow-md transition-all grid grid-cols-12 items-center gap-4`}
                      >
                        <div className="col-span-3 min-w-0">
                          <p className="text-sm font-black text-medical-blue truncate">
                            {task.patient_name || 'Générale'}
                          </p>
                          <p className="text-[9px] font-bold text-slate-300">
                            {(() => {
                              const d = new Date(task.created_at);
                              if (isNaN(d.getTime())) return '';
                              return d.toLocaleTimeString(lang === 'ar' ? 'ar-DZ' : 'fr-FR', { hour: '2-digit', minute: '2-digit' });
                            })()}
                          </p>
                        </div>

                        <div className="col-span-4">
                          <p className="text-sm font-bold text-slate-700">
                            {task.task_text}
                          </p>
                          {task.audio && (
                            <div className="mt-1.5 flex">
                              <button
                                onClick={() => playAudioItem(task.id, task.audio)}
                                className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-black rounded-lg border border-amber-200 transition-all select-none active:scale-95 cursor-pointer"
                              >
                                {currentlyPlayingTaskId === task.id ? (
                                  <>
                                    <Pause size={12} className="animate-pulse" />
                                    Pause
                                  </>
                                ) : (
                                  <>
                                    <Play size={12} className="fill-current" />
                                    Écouter
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                          {task.task_type === 'payment' && (
                            <div className="mt-1 flex items-center gap-2">
                              <span className="text-[10px] bg-amber-100 text-amber-700 font-black px-2 py-0.5 rounded-lg border border-amber-200">
                                {`Total: ${task.price} ${currency}`}
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="col-span-5 flex justify-end gap-2">
                          {task.task_type === 'payment' && task.status === 'pending' && view === 'nurse' && (
                            <div className="flex items-center gap-2">
                              <input 
                                type="number"
                                className="w-24 px-3 py-2 bg-white border-2 border-amber-100 rounded-xl text-xs font-black focus:border-amber-500 outline-none"
                                value={nurseTaskPaid[task.id] !== undefined ? nurseTaskPaid[task.id] : task.price}
                                onChange={(e) => setNurseTaskPaid({ ...nurseTaskPaid, [task.id]: e.target.value })}
                                placeholder="Montant..."
                              />
                              <button 
                                onClick={() => handleCompleteTask(task.id, Number(nurseTaskPaid[task.id] !== undefined ? nurseTaskPaid[task.id] : task.price))}
                                className="px-4 py-2 bg-medical-blue text-white rounded-xl text-xs font-black hover:bg-blue-700 transition-all shadow-lg flex items-center gap-2"
                              >
                                Approuver
                              </button>
                            </div>
                          )}

                          {task.status !== 'completed' && task.task_type !== 'payment' && task.patient_phone && (
                            <button 
                              onClick={() => {
                                const phone = task.patient_phone.startsWith('0') ? '213' + task.patient_phone.substring(1) : task.patient_phone;
                                window.open(`tel:${phone}`, '_self');
                              }}
                              className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center hover:bg-blue-100 transition-colors"
                              title="Appeler"
                            >
                              <PhoneOutgoing size={18} />
                            </button>
                          )}
                          
                          {view === 'nurse' && task.task_type !== 'payment' && (
                            task.status === 'completed' ? (
                              <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1 rounded-lg uppercase">
                                Terminée
                              </span>
                            ) : (
                              <button 
                                onClick={() => handleCompleteTask(task.id)}
                                className="px-4 py-2 bg-emerald-500 text-white rounded-xl text-xs font-black hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100 flex items-center gap-2"
                              >
                                <CheckCircle2 size={16} />
                                <span>Mission terminée</span>
                              </button>
                            )
                          )}

                          {task.status === 'completed' && task.task_type === 'payment' && (
                            <div className="flex flex-col items-end">
                              <span className="text-[10px] font-black text-emerald-500 bg-emerald-50 px-3 py-1 rounded-lg uppercase">
                                {lang === 'en' ? 'Paid' : 'Payé'}
                              </span>
                              <span className="text-[9px] font-bold text-slate-400 mt-1">
                                {task.paid} {currency}
                              </span>
                            </div>
                          )}

                          {view === 'doctor' && task.task_type !== 'payment' && (
                            <span className={`text-[10px] font-black px-3 py-1 rounded-lg uppercase ${
                              task.status === 'completed' ? 'text-emerald-500 bg-emerald-50' : 'text-amber-500 bg-amber-50'
                            }`}>
                              {task.status === 'completed' ? (lang === 'en' ? 'Done' : 'Terminée') : (lang === 'en' ? 'Pending' : 'En attente')}
                            </span>
                          )}
                        </div>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      {/* DOCTOR NOTIFICATIONS */}
      <div className="fixed top-24 right-6 z-[2000] flex flex-col gap-3 pointer-events-none">
        <AnimatePresence>
          {doctorNotifications.map((notif, idx) => (
            <motion.div
              key={`doctor-notif-${notif.id || idx}-${idx}`}
              initial={{ x: 100, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 100, opacity: 0 }}
              className="pointer-events-auto bg-white rounded-2xl shadow-2xl border-2 border-emerald-500 p-4 flex items-center gap-4 min-w-[300px]"
            >
              <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <p className="text-xs font-black text-slate-800">{notif.message}</p>
                <p className="text-[10px] font-bold text-slate-400">
                  {notif.status === 'completed' ? (lang === 'en' ? 'Called/Done' : 'Appelé') :
                   notif.status === 'no_answer' ? (lang === 'en' ? 'No Answer' : 'Pas de réponse') :
                   (lang === 'en' ? 'Offline' : 'Téléphone éteint')}
                </p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>





      {/* PERSISTENT TASK ALERTS FOR NURSE */}
      {view === 'nurse' && taskNotifications.length > 0 && (
        <div className="fixed bottom-24 right-4 z-[9999] flex flex-col gap-3 max-w-sm w-full pointer-events-none">
          <AnimatePresence>
            {taskNotifications.map((task, idx) => (
              <motion.div
                key={`task-notif-${task.id || idx}-${idx}`}
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                className="pointer-events-auto bg-white rounded-[2rem] shadow-2xl border-4 border-emerald-500 overflow-hidden ring-4 ring-emerald-50"
              >
                <div className="bg-emerald-500 p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3 text-white">
                    <div className="w-8 h-8 bg-white/20 rounded-lg flex items-center justify-center">
                      <Bell size={18} className="animate-bounce" />
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-widest leading-none">
                      {lang === 'en' ? 'New Doctor Request' : 'Nouvelle demande'}
                    </span>
                  </div>
                  <button 
                    onClick={() => handleAcknowledgeTask(task.id)}
                    className="p-1 hover:bg-white/20 rounded-lg text-white transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>
                <div className="p-6 space-y-4">
                  <div className="flex items-start gap-4">
                    <div className={`w-12 h-12 rounded-2xl ${task.task_type === 'payment' ? 'bg-amber-100 text-amber-600' : 'bg-emerald-50 text-emerald-600'} flex items-center justify-center shrink-0 border border-current opacity-80`}>
                      {task.task_type === 'payment' ? <CreditCard size={24} /> : <User size={24} />}
                    </div>
                    <div className="space-y-1">
                      <p className="text-lg font-black text-slate-800 leading-tight">
                        {task.patient_name}
                      </p>
                      <p className="text-sm font-bold text-slate-500 italic">
                        "{task.task_text}"
                      </p>
                      {task.audio && (
                        <div className="pt-2">
                          <button
                            onClick={() => playAudioItem(task.id, task.audio)}
                            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-black rounded-xl border border-emerald-200 transition-all select-none active:scale-95 cursor-pointer"
                          >
                            {currentlyPlayingTaskId === task.id ? (
                              <>
                                <Pause size={14} className="animate-pulse" />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play size={14} className="fill-current" />
                                Écouter message vocal
                              </>
                            )}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {task.task_type === 'payment' ? (
                    <div className="space-y-4">
                      <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-xs font-bold text-amber-800 uppercase tracking-widest">{lang === 'en' ? 'Amount Due' : 'À payer'}</span>
                          <span className="text-lg font-black text-amber-900">{task.price} {currency}</span>
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Montant payé</label>
                          <input 
                            type="number"
                            className="w-full px-4 py-3 bg-white border-2 border-amber-200 rounded-xl text-lg font-black focus:border-amber-500 outline-none text-center"
                            value={nurseTaskPaid[task.id] !== undefined ? nurseTaskPaid[task.id] : task.price}
                            onChange={(e) => setNurseTaskPaid({ ...nurseTaskPaid, [task.id]: e.target.value })}
                          />
                        </div>
                      </div>
                      <button
                        onClick={() => handleCompleteTask(task.id, Number(nurseTaskPaid[task.id] !== undefined ? nurseTaskPaid[task.id] : task.price))}
                        className="w-full py-5 bg-medical-blue text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-blue-700 transition-all shadow-xl shadow-blue-100 flex items-center justify-center gap-3 active:scale-95"
                      >
                        <CheckCircle2 size={24} />
                        {lang === 'en' ? 'Confirm Payment' : 'Confirmer Paiement'}
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => handleAcknowledgeTask(task.id)}
                      className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-100 flex items-center justify-center gap-2 group active:scale-95"
                    >
                      <CheckCircle2 size={18} />
                      {lang === 'en' ? 'Received' : 'Reçu'}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}
      {/* CLINIC IP REMOVED */}

      <DisplaySettingsModal 
        isOpen={isDisplaySettingsOpen}
        onClose={() => {
          setIsDisplaySettingsOpen(false);
        }}
        lang={lang}
        t={t}
        settings={receptionSettings}
        onSave={(newSettings) => {
          setReceptionSettings(newSettings);
          localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
          fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings)
          }).catch(e => console.error("Failed to persist receptionSettings", e));
        }}
      />

      <StorageStatsModal
        isOpen={isStorageModalOpen}
        onClose={() => setIsStorageModalOpen(false)}
        storageInfo={storageInfo}
        isFetching={isFetchingStorage}
        onRefresh={fetchStorageInfo}
      />

      <SystemLogsModal
        isOpen={isSystemLogsModalOpen}
        onClose={() => setIsSystemLogsModalOpen(false)}
      />

      {!isRolledUp &&
        isLoggedIn &&
        (view === "doctor" || view === "nurse") &&
        !isSpecialDisplayMode &&
        !activeIntercomChat &&
        (!isOnHomeDashboard || isIntercomMenuOpen) && (
          <div
            dir="ltr"
            data-testid="floating-intercom-button"
            className="fixed bottom-5 right-5 z-[95] print:hidden"
          >
            {renderIntercomControl('mobile')}
          </div>
        )}

      <IntercomChat
        currentRole={view === "nurse" ? "nurse" : "doctor"}
        activeChat={activeIntercomChat}
        onCloseChat={() => setActiveIntercomChat(null)}
        onOpenChat={(target) => setActiveIntercomChat(target)}
        lang={lang}
      />

      <GoogleSettingsModal
        isOpen={isGoogleSettingsOpen}
        onClose={() => setIsGoogleSettingsOpen(false)}
        patients={patients}
        onShowToast={setSuccessToast}
      />

      <FirebaseSettingsModal
        isOpen={isFirebaseSettingsOpen}
        onClose={() => setIsFirebaseSettingsOpen(false)}
        onShowToast={(toast) => {
          setSuccessToast({ show: toast.show, message: toast.message });
        }}
      />

      <ClinicSettingsModal
        isOpen={isClinicSettingsOpen}
        onClose={() => setIsClinicSettingsOpen(false)}
        lang={lang}
        settings={receptionSettings}
        onSave={(newSettings) => {
          setReceptionSettings(newSettings);
          localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
          fetch('/api/settings', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newSettings)
          })
            .then((r) => (r.ok ? r.json() : null))
            .then((data) => {
              if (data?.doctorRenamed) {
                refreshPublicDoctors();
                fetchData(3, true);
              }
            })
            .catch(e => console.error("Failed to persist receptionSettings", e));
          setSuccessToast({
            show: true,
            message: lang === 'ar' ? 'تم حفظ إعدادات العيادة بنجاح' : 'Paramètres de la clinique enregistrés avec succès'
          });
          setTimeout(() => setSuccessToast({ show: false, message: '' }), 3000);
        }}
      />

      <UnifiedSettingsModal
        isOpen={isUnifiedSettingsOpen}
        onClose={() => setIsUnifiedSettingsOpen(false)}
        initialTab={unifiedSettingsInitialTab}
        lang={lang}
        patients={restrictedDoctorName ? doctorScopedPatients : patients}
        getTreatments={(id) => (restrictedDoctorName ? doctorScopedTreatments : treatments).filter(t => String(t.patientId) === String(id))}
        onNavigateToPatient={(id) => {
          fetchPatientData(id, true);
          setView("doctor");
        }}
        receptionSettings={receptionSettings}
        setReceptionSettings={setReceptionSettings}
        storageInfo={storageInfo}
        isFetchingStorage={isFetchingStorage}
        fetchStorageInfo={fetchStorageInfo}
        customDiseases={customDiseases}
        setCustomDiseases={setCustomDiseases}
        customDentalActs={customDentalActs}
        setCustomDentalActs={setCustomDentalActs}
        customProtocols={customProtocols}
        setCustomProtocols={setCustomProtocols}
        customQuickPrices={customQuickPrices}
        setCustomQuickPrices={setCustomQuickPrices}
        customSubOptions={customSubOptions}
        setCustomSubOptions={setCustomSubOptions}
        isSimulationActive={isSimulationActive}
        isSimulatorDeleted={isSimulatorDeleted}
        onToggleSimulation={handleToggleSimulation}
        onDeleteSimulatorPermanently={handleDeleteSimulatorPermanently}
        onShowToast={(toast) => {
          setSuccessToast({ show: toast.show, message: toast.message });
          setTimeout(() => setSuccessToast({ show: false, message: '' }), 3000);
        }}
      />

      {/* Modal des Charges du cabinet */}
      <ClinicChargesModal
        isOpen={isChargesModalOpen}
        initialTab={expensesModalInitialTab}
        hideTabs={expensesModalInitialTab === 'charges'}
        onClose={handleCloseChargesModal}
        onMinimize={handleMinimizeWindow}
        onShowToast={(toast) => {
          setSuccessToast({ show: toast.show, message: toast.message });
          setTimeout(() => setSuccessToast({ show: false, message: '' }), 3000);
        }}
        onExpenseAdded={(exp) => {
          setCustomExpenses(prev => [...prev, exp]);
        }}
        lang={lang}
        isSimulationActive={isSimulationActive}
      />

      {/* Modal Consommables du cabinet */}
      <ConsommablesModal
        isOpen={isConsommablesModalOpen}
        onClose={() => setIsConsommablesModalOpen(false)}
        onMinimize={handleMinimizeWindow}
        onShowToast={(toast) => {
          setSuccessToast({ show: toast.show, message: toast.message });
          setTimeout(() => setSuccessToast({ show: false, message: '' }), 3000);
        }}
        onExpenseAdded={(exp) => {
          setCustomExpenses(prev => [...prev, exp]);
        }}
        lang={lang}
      />

      {/* Page Rappels & Alertes */}
      <RemindersModal
        isOpen={isRemindersModalOpen}
        onClose={() => setIsRemindersModalOpen(false)}
        reminders={clinicReminders}
        onSaveReminders={saveClinicReminders}
        appTheme={appTheme}
        lang={lang}
        onTestAlert={(reminder) => {
          setIsReminderMuted(false);
          setActiveRingingReminder(reminder);
        }}
      />

      {/* Fenêtre contextuelle d'alerte sonore de rappel */}
      <ReminderAlertPopup
        reminder={activeRingingReminder}
        queueCount={ringingQueue.length}
        isMuted={isReminderMuted}
        onToggleMute={() => setIsReminderMuted(prev => !prev)}
        onDismiss={handleDismissRingingReminder}
        onSnooze={handleSnoozeRingingReminder}
        lang={lang}
      />

      {/* Modal Paramètres Documents & Impression */}
      <PrintableDocumentSettingsModal
        isOpen={showDocumentSettingsModal}
        onClose={() => setShowDocumentSettingsModal(false)}
      />

      {/* Modal Document Vierge depuis la barre supérieure (lorsqu'aucun patient n'est sélectionné) */}
      {blankDocModal.isOpen && (
        <div className="fixed inset-0 z-[150] bg-slate-900/80 backdrop-blur-md flex items-center justify-center p-1 sm:p-3">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[96vh] max-h-[96vh] overflow-hidden flex flex-col border border-slate-100 animate-in fade-in zoom-in-95 duration-200">
            <div className={`p-4 bg-gradient-to-r ${appTheme.modalHeaderGrad} text-white flex items-center justify-between shadow-md`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center border border-white/20">
                  <Printer size={20} className="text-white" />
                </div>
                <div>
                  <h3 className="text-base font-black">
                    {blankDocModal.type === 'prescription' && "Ordonnance Médicale"}
                    {blankDocModal.type === 'radio' && "Demande d'Examen Radiologique"}
                    {blankDocModal.type === 'orientation' && (blankDocModal.preset?.title || "Lettre d'Orientation")}
                    {blankDocModal.type === 'certificat' && (blankDocModal.preset?.title || "Certificat Médical")}
                    {blankDocModal.type === 'absence' && (blankDocModal.absenceTitle || "Arrêt de Travail")}
                  </h3>
                  <p className={`text-[11px] font-bold ${appTheme.modalSubText}`}>Impression & Rédaction de document</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setBlankDocModal({ isOpen: false, type: null })}
                className="w-9 h-9 rounded-xl bg-white/10 hover:bg-rose-500 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 bg-slate-50">
              <PrintableDocumentsModule
                patient={{ id: 'vierge', full_name: 'Patient', age: 0, gender: 'man' } as DossierPatient}
                isPrescriptionMode={blankDocModal.type === 'prescription'}
                isOrientationMode={blankDocModal.type === 'orientation'}
                isCertificatMode={blankDocModal.type === 'certificat'}
                isAbsenceMode={blankDocModal.type === 'absence'}
                isRadioMode={blankDocModal.type === 'radio'}
                isAnalyseMode={false}
                onClose={() => setBlankDocModal({ isOpen: false, type: null })}
                setSuccessToast={setSuccessToast}
                onOpenDocSettings={() => setShowDocumentSettingsModal(true)}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal Hub Dépenses du cabinet (déclenché depuis la barre latérale) */}
      <AnimatePresence>
        {isExpensesHubOpen && (
          <div 
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-in fade-in duration-200"
            onClick={() => setIsExpensesHubOpen(false)}
          >
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              transition={{ duration: 0.2 }}
              className="bg-white rounded-[2rem] shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden relative"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-6 py-5 bg-gradient-to-r from-slate-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center text-amber-300 border border-white/15">
                    <Wallet size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-black tracking-tight text-white">
                      Dépenses du cabinet
                    </h3>
                    <p className="text-[11px] font-bold text-slate-300">
                      Gestion des charges fixes et consommables dentaires
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsExpensesHubOpen(false)}
                  className="w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Content / Choix */}
              <div className="p-6 space-y-4">
                {/* 1. Les charges du cabinet */}
                <div 
                  onClick={() => {
                    setIsExpensesHubOpen(false);
                    setIsChargesModalOpen(true);
                  }}
                  className="p-5 rounded-2xl border-2 border-slate-100 hover:border-emerald-400 bg-slate-50/60 hover:bg-emerald-50/50 transition-all cursor-pointer group flex items-start gap-4 shadow-xs hover:shadow-md"
                >
                  <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-emerald-500/25 group-hover:scale-105 transition-transform">
                    <Wallet size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-900 group-hover:text-emerald-950">
                        Les charges du cabinet
                      </h4>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-md">
                        Fixes
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1 leading-relaxed">
                      Loyer, salaires du personnel, électricité, eau, impôts annuels et cotisations d&apos;assurance.
                    </p>
                  </div>
                </div>

                {/* 2. Consommables */}
                <div 
                  onClick={() => {
                    setIsExpensesHubOpen(false);
                    setIsConsommablesModalOpen(true);
                  }}
                  className="p-5 rounded-2xl border-2 border-slate-100 hover:border-teal-400 bg-slate-50/60 hover:bg-teal-50/50 transition-all cursor-pointer group flex items-start gap-4 shadow-xs hover:shadow-md"
                >
                  <div className="w-12 h-12 rounded-2xl bg-teal-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-600/25 group-hover:scale-105 transition-transform">
                    <Package size={24} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-900 group-hover:text-teal-950">
                        Consommables dentaires
                      </h4>
                      <span className="text-[10px] font-black uppercase px-2 py-0.5 bg-teal-100 text-teal-800 rounded-md">
                        Achats & Stocks
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-500 mt-1 leading-relaxed">
                      Achats de produits dentaires, anesthésiques, composites, gants, fournitures médicales et suivi des dépôts.
                    </p>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => setIsExpensesHubOpen(false)}
                  className="px-5 py-2.5 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-black uppercase tracking-wider transition-colors cursor-pointer"
                >
                  Fermer
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FLOATING CALLER ID LIVE PANEL */}
      <AnimatePresence>
        {activeIncomingCall && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-6 right-6 z-[999] bg-slate-900 text-white rounded-[2.5rem] p-6 shadow-2xl shadow-blue-500/10 border border-slate-800 w-full max-w-sm flex flex-col gap-4 overflow-hidden"
          >
            {/* Dynamic visual badge pulsing */}
            <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/10 rounded-full blur-2xl -mr-16 -mt-16 animate-pulse pointer-events-none" />
            
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-sky-500 text-white rounded-2xl flex items-center justify-center shadow-lg relative shrink-0">
                <div className="absolute inset-0 bg-sky-500 rounded-2xl animate-ping opacity-35" />
                <Phone className="relative" size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-black uppercase tracking-widest text-[#38bdf8] bg-sky-500/25 px-2.5 py-1 rounded-full border border-sky-500/20">
                  📞 Appel Entrant Détecté
                </span>
                <h3 className="text-xl font-black mt-2 truncate text-white leading-tight">
                  {activeIncomingCall.callerName || "Numéro Inconnu"}
                </h3>
                <p className="text-xs font-mono text-slate-400 font-bold mt-1">
                  {activeIncomingCall.phone}
                </p>
              </div>
            </div>

            <div className="h-px bg-slate-800 w-full" />

            <div className="text-xs space-y-2 text-slate-300">
              <p className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-500" />
                <span>Source :</span>
                <strong className="text-white">
                  {activeIncomingCall.patientId 
                    ? "Patient existant dans la Clinique 🏥" 
                    : activeIncomingCall.callerName 
                      ? "Synchronisé de Google Contacts 👤" 
                      : "Non répertorié ❓"}
                </strong>
              </p>
            </div>

            <div className="flex gap-2 mt-2">
              {activeIncomingCall.patientId ? (
                <button
                  onClick={() => {
                    const matchedPatient = patients.find(p => String(p.id) === String(activeIncomingCall.patientId));
                    if (matchedPatient) {
                      if (selectedPatient) setSelectedPatient(null);
                      setTimeout(() => {
                        setSelectedPatient(matchedPatient as any);
                      }, 100);
                    }
                    setActiveIncomingCall(null);
                  }}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 text-white px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <FileText size={14} />
                  <span>Dossier Médical</span>
                </button>
              ) : (
                <button
                  onClick={() => {
                    const updatedForm = {
                      ...formData,
                      full_name: activeIncomingCall.callerName || "",
                      phone: activeIncomingCall.phone
                    };
                    setFormData(updatedForm);
                    
                    if (view === "doctor") {
                      setIsDoctorExpanderOpen(true);
                    } else if (view === "nurse") {
                      setActiveNurseExpander("registration");
                    }
                    
                    setActiveIncomingCall(null);
                    setSuccessToast({
                      show: true,
                      message: "Formulaire d'inscription pré-rempli !",
                      type: "success"
                    });
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shadow-md hover:shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                >
                  <UserPlus size={14} />
                  <span>Créer Fiche</span>
                </button>
              )}
              
              <button
                onClick={() => setActiveIncomingCall(null)}
                className="bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-4 py-3 rounded-2xl text-xs font-black uppercase tracking-wider shrink-0 transition-all border border-slate-700"
              >
                Ignorer
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ADD / EDIT LABORATORY DIALOG */}
      <AnimatePresence>
        {(isAddLabOpen || editingLab) && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100 flex flex-col max-h-[90vh]"
            >
              {/* Header */}
              <div className="p-6 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <div className="text-left">
                  <h3 className="text-lg font-black text-slate-800 uppercase tracking-tight">
                    {editingLab ? "Modifier le laboratoire" : "Enregistrer un laboratoire"}
                  </h3>
                  <p className="text-xs text-slate-400 font-bold uppercase tracking-wider mt-0.5">
                    {editingLab ? "Mettre à jour les coordonnées du laboratoire" : "Créer un nouveau profil de laboratoire"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsAddLabOpen(false);
                    setEditingLab(null);
                  }}
                  className="w-10 h-10 rounded-2xl bg-white hover:bg-slate-100 text-slate-400 hover:text-slate-800 transition-all shadow-sm border border-slate-100 flex items-center justify-center cursor-pointer font-sans"
                >
                  <X size={18} className="stroke-[2.5]" />
                </button>
              </div>

              {/* Form Content */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const address = formData.get('address') as string;
                  const phone = formData.get('phone') as string;
                  const whatsapp = formData.get('whatsapp') as string;

                  if (!name || !name.trim()) return;

                  const payload = {
                    id: editingLab?.id,
                    name: name.trim(),
                    address: (address || "").trim(),
                    phone: (phone || "").trim(),
                    whatsapp: (whatsapp || "").trim()
                  };

                  const success = await saveLaboratory(payload);
                  if (success) {
                    setIsAddLabOpen(false);
                    setEditingLab(null);
                    if (activeLabDossier && activeLabDossier.id === editingLab?.id) {
                      setActiveLabDossier(payload);
                    }
                  } else {
                    alert("Une erreur s'est produite lors de la sauvegarde du laboratoire.");
                  }
                }}
                className="p-8 space-y-6 overflow-y-auto"
              >
                <div className="space-y-2 text-left">
                  <label className="text-[10px] font-black text-cyan-800 uppercase tracking-[0.2em] ml-1">
                    Nom du laboratoire *
                  </label>
                  <input
                    name="name"
                    type="text"
                    required
                    defaultValue={editingLab?.name || ""}
                    placeholder="Ex: Laboratoire Dentaire Horizon"
                    className="w-full p-4 rounded-xl border border-slate-200 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 outline-none font-bold text-slate-800 text-sm transition-all bg-white"
                  />
                </div>

                <div className="space-y-2 text-left">
                  <label className="text-[10px] font-black text-cyan-800 uppercase tracking-[0.2em] ml-1">
                    Adresse
                  </label>
                  <input
                    name="address"
                    type="text"
                    defaultValue={editingLab?.address || ""}
                    placeholder="Ex: Rue Didouche Mourad, Alger"
                    className="w-full p-4 rounded-xl border border-slate-200 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 outline-none font-bold text-slate-800 text-sm transition-all bg-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2 text-left bg-white">
                    <label className="text-[10px] font-black text-cyan-800 uppercase tracking-[0.2em] ml-1">
                      Téléphone
                    </label>
                    <input
                      name="phone"
                      type="text"
                      defaultValue={editingLab?.phone || ""}
                      placeholder="Ex: 0550123456"
                      className="w-full p-4 rounded-xl border border-slate-200 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 outline-none font-bold text-slate-800 text-sm transition-all bg-white"
                    />
                  </div>

                  <div className="space-y-2 text-left bg-white">
                    <label className="text-[10px] font-black text-cyan-800 uppercase tracking-[0.2em] ml-1">
                      WhatsApp
                    </label>
                    <input
                      name="whatsapp"
                      type="text"
                      defaultValue={editingLab?.whatsapp || ""}
                      placeholder="Ex: 0550123456"
                      className="w-full p-4 rounded-xl border border-slate-200 focus:border-cyan-500 focus:ring-4 focus:ring-cyan-100 outline-none font-bold text-slate-800 text-sm transition-all bg-white"
                    />
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-end gap-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAddLabOpen(false);
                      setEditingLab(null);
                    }}
                    className="px-5 py-3 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-500 text-xs font-black transition-all cursor-pointer font-sans"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-cyan-600 hover:bg-cyan-700 text-white rounded-xl text-xs font-black shadow-md transition-all active:scale-[0.98] cursor-pointer font-sans"
                  >
                    Sauvegarder
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* LABORATORY DOSSIER MODAL */}
      <AnimatePresence>
        {activeLabDossier && (() => {
          const associatedTreatments = treatments.filter(t => {
            if (t.protheseTotaleData?.financial?.labName?.toLowerCase() === activeLabDossier.name.toLowerCase()) return true;
            if (t.bridgeData?.financial?.labName?.toLowerCase() === activeLabDossier.name.toLowerCase()) return true;
            return false;
          });

          let totalCostForLab = 0;
          let totalPaidToLab = 0;

          associatedTreatments.forEach(t => {
            const fin = t.protheseTotaleData?.financial || t.bridgeData?.financial;
            if (fin) {
              const cost = fin.labCost || 0;
              const isPaid = fin.isLabPaid;
              totalCostForLab += cost;
              if (isPaid) {
                totalPaidToLab += cost;
              } else {
                totalPaidToLab += fin.labPaidAmount || 0;
              }
            }
          });

          const remainingDue = totalCostForLab - totalPaidToLab;

          return (
            <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-md z-[190] flex items-center justify-center p-4">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-[3rem] shadow-2xl w-full max-w-4xl overflow-hidden border border-slate-100 flex flex-col h-[85vh]"
              >
                {/* Header */}
                <div className="p-8 bg-gradient-to-br from-cyan-900 to-slate-900 text-white relative text-left">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-black uppercase tracking-widest border border-cyan-500/30 mb-3">
                        📂 Dossier de Laboratoire
                      </div>
                      <h2 className="text-3xl font-black uppercase tracking-tight">{activeLabDossier.name}</h2>
                      {activeLabDossier.address && (
                        <p className="text-slate-300 text-sm font-semibold mt-1 flex items-center gap-1">
                          <span>📍 {activeLabDossier.address}</span>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setEditingLab(activeLabDossier)}
                        className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer border border-white/10 shadow font-sans"
                      >
                        Modifier
                      </button>
                      <button
                        onClick={async () => {
                          if (confirm(`Êtes-vous sûr de vouloir supprimer le laboratoire "${activeLabDossier.name}" ?`)) {
                            const success = await deleteLaboratory(activeLabDossier.id);
                            if (success) {
                              setActiveLabDossier(null);
                            }
                          }
                        }}
                        className="px-4 py-2 bg-rose-500/10 hover:bg-rose-500 text-rose-300 hover:text-white rounded-2xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer border border-rose-500/20 shadow font-sans"
                      >
                        Supprimer
                      </button>
                      <button
                        onClick={() => setActiveLabDossier(null)}
                        className="w-11 h-11 rounded-full bg-white/10 hover:bg-white/20 text-white transition-all flex items-center justify-center cursor-pointer border border-white/10 font-sans"
                      >
                        <X size={20} className="stroke-[2.5]" />
                      </button>
                    </div>
                  </div>

                  {/* Summary row */}
                  <div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
                    <div className="bg-white/5 p-4 rounded-2xl border border-white/5 backdrop-blur-sm text-left">
                      <span className="text-[10px] text-slate-300 uppercase tracking-widest font-bold">Total facturé</span>
                      <p className="text-xl font-black text-white mt-1">{totalCostForLab.toLocaleString()} {currency}</p>
                    </div>
                    <div className="bg-emerald-500/10 p-4 rounded-2xl border border-emerald-500/10 backdrop-blur-sm text-left">
                      <span className="text-[10px] text-emerald-300 uppercase tracking-widest font-bold">Montant réglé</span>
                      <p className="text-xl font-black text-emerald-400 mt-1">{totalPaidToLab.toLocaleString()} {currency}</p>
                    </div>
                    <div className="bg-rose-500/10 p-4 rounded-2xl border border-rose-500/10 backdrop-blur-sm text-left">
                      <span className="text-[10px] text-rose-300 uppercase tracking-widest font-bold">Reste à payer</span>
                      <p className="text-xl font-black text-rose-500 mt-1">{remainingDue.toLocaleString()} {currency}</p>
                    </div>
                  </div>
                </div>

                {/* Sub features / Quick Contact row */}
                <div className="px-8 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                  <div className="flex items-center gap-6">
                    {activeLabDossier.phone && (
                      <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                        <span>📞 Téléphone:</span> 
                        <a href={`tel:${activeLabDossier.phone}`} className="text-cyan-700 font-extrabold hover:underline">
                          {activeLabDossier.phone}
                        </a>
                      </div>
                    )}
                    {activeLabDossier.whatsapp && (
                      <div className="text-xs font-semibold text-slate-500 flex items-center gap-2">
                        <span>WhatsApp:</span> 
                        <button
                          onClick={() => {
                            let clean = activeLabDossier.whatsapp!.replace(/\D/g, "");
                            if (clean.startsWith("0")) {
                              clean = "213" + clean.substring(1);
                            } else if (!clean.startsWith("213") && (clean.startsWith("5") || clean.startsWith("6") || clean.startsWith("7"))) {
                              clean = "213" + clean;
                            }
                            window.open(`https://wa.me/${clean}`, "_blank");
                          }}
                          className="text-emerald-600 font-extrabold hover:underline inline-flex items-center gap-1 cursor-pointer"
                        >
                          {activeLabDossier.whatsapp}
                        </button>
                      </div>
                    )}
                  </div>
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] font-sans">
                    Total: {associatedTreatments.length} travaux enregistrés
                  </span>
                </div>

                {/* Patient / Prosthesis Table */}
                <div className="flex-1 overflow-y-auto p-8">
                  {associatedTreatments.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-slate-400">
                      <AlertTriangle size={32} className="text-slate-300 mb-2 animate-bounce" />
                      <p className="text-sm font-bold">Aucun travaux de prothèse associés à ce laboratoire pour le moment</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div className="grid grid-cols-12 gap-2 text-[10px] font-black text-slate-400 uppercase tracking-wider px-4">
                        <div className="col-span-3 text-left">Patient</div>
                        <div className="col-span-3 text-left">Travail</div>
                        <div className="col-span-2 text-right">Coût Labo</div>
                        <div className="col-span-2 text-center">Statut Labo</div>
                        <div className="col-span-2 text-right">Reste dû</div>
                      </div>

                      <div className="divide-y divide-slate-100 border border-slate-100 rounded-3xl overflow-hidden bg-white shadow-sm">
                        {associatedTreatments.map((t, idx) => {
                          const patient = patients.find(p => String(p.id) === String(t.patientId));
                          const ptName = patient ? patient.full_name : `Patient ID: ${t.patientId}`;
                          const isPT = !!t.protheseTotaleData;
                          const fin = isPT ? t.protheseTotaleData!.financial : t.bridgeData!.financial;
                          const cost = fin?.labCost || 0;
                          const isPaid = !!fin?.isLabPaid;

                          return (
                            <div key={`lab-tr-${t.id || idx}`} className="grid grid-cols-12 gap-2 items-center px-4 py-4 hover:bg-slate-50/50 transition-colors">
                              <div className="col-span-3 text-left">
                                <p className="font-extrabold text-slate-800 text-sm uppercase">{ptName}</p>
                                <p className="text-[10px] text-slate-400 font-mono mt-0.5">Patient ID: {t.patientId}</p>
                              </div>
                              <div className="col-span-3 text-left">
                                <p className="font-bold text-slate-700 text-xs">{t.type}</p>
                                <p className="text-[9px] text-indigo-500 font-extrabold uppercase mt-0.5 tracking-wider font-sans">
                                  {isPT ? "Prothèse totale" : "Pont / Bridge"}
                                </p>
                              </div>
                              <div className="col-span-2 text-right font-mono font-black text-slate-800">
                                {cost.toLocaleString()} {currency}
                              </div>
                              <div className="col-span-2 text-center">
                                <button
                                  onClick={async () => {
                                    const nextPaidState = !isPaid;
                                    const updatedRecord = { ...t };
                                    if (isPT) {
                                      updatedRecord.protheseTotaleData = {
                                        ...t.protheseTotaleData!,
                                        financial: {
                                          ...t.protheseTotaleData!.financial,
                                          isLabPaid: nextPaidState,
                                          labPaidAmount: nextPaidState ? cost : 0
                                        }
                                      };
                                    } else {
                                      updatedRecord.bridgeData = {
                                        ...t.bridgeData!,
                                        financial: {
                                          ...t.bridgeData!.financial,
                                          isLabPaid: nextPaidState,
                                          labPaidAmount: nextPaidState ? cost : 0
                                        }
                                      };
                                    }
                                    await updateTreatment(updatedRecord);
                                  }}
                                  className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all inline-flex items-center gap-1.5 cursor-pointer font-sans ${
                                    isPaid
                                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                                      : "bg-rose-100 text-rose-700 border-rose-200"
                                  }`}
                                >
                                  {isPaid ? "Payé" : "Non payé"}
                                </button>
                              </div>
                              <div className="col-span-2 text-right font-mono font-black text-xs text-slate-800">
                                {isPaid ? `0 ${currency}` : `${cost.toLocaleString()} ${currency}`}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          );
        })()}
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

      {/* ==================== SANED DZ: INTERCOM LOCAL DEV SYSTEM ==================== */}
      <AnimatePresence>
        {/* Incoming call modal warning for receiver */}
        {sanedStatus === "calling" && sanedIsIncoming && (
          <div className="fixed inset-0 bg-slate-950/75 backdrop-blur-md z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.9, opacity: 0, y: 30 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 30 }}
              className="bg-slate-900 border-2 border-rose-500 rounded-[2.5rem] shadow-2xl w-full max-w-sm overflow-hidden flex flex-col p-8 text-center text-white relative"
            >
              <div className="absolute top-0 right-0 w-32 h-32 bg-rose-500/10 rounded-full blur-2xl -mr-16 -mt-16 animate-pulse" />
              
              {/* Visual pulsing wave indicator */}
              <div className="mx-auto w-20 h-20 bg-rose-500/20 rounded-full flex items-center justify-center relative mb-6">
                <div className="absolute inset-0 bg-rose-500/40 rounded-full animate-ping pointer-events-none" />
                <div className="absolute inset-2 bg-rose-500/60 rounded-full animate-pulse pointer-events-none" />
                <PhoneCall size={30} className="text-white relative z-10 animate-bounce" />
              </div>

              <span className="text-[10px] font-black uppercase tracking-widest text-rose-400 bg-rose-500/25 px-4 py-1.5 rounded-full border border-rose-500/30 self-center">
                📢 APPEL DETECTÉ • SANED DZ
              </span>

              <h3 className="text-xl font-black mt-4 leading-snug">
                {view === "nurse"
                  ? "Le Docteur vous appelle"
                  : "L'Assistante (Infirmière) vous appelle"}
              </h3>
              
              <p className="text-xs text-slate-400 font-medium px-4 mt-2">
                {view === "nurse"
                  ? "Le Docteur demande votre présence ou communication en salle de traitement."
                  : "L'Assistante demande votre communication ou signale un besoin au cabinet."}
              </p>

              <div className="h-px bg-slate-800 w-full my-6" />

              {/* Action buttons with real-time feedback */}
              <div className="flex flex-col gap-3 w-full">
                <button
                  onClick={sanedAcceptCall}
                  className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-black py-4 px-6 rounded-2xl text-xs uppercase tracking-wider shadow-lg hover:shadow-emerald-500/20 active:scale-95 transition-all flex items-center justify-center gap-3 cursor-pointer"
                >
                  <Check size={18} strokeWidth={3} />
                  <span>Accepter l&apos;appel</span>
                </button>
                
                <button
                  onClick={sanedEndCall}
                  className="w-full bg-slate-800 hover:bg-slate-700 text-slate-300 font-black py-3 px-6 rounded-2xl text-xs uppercase tracking-wider hover:text-white active:scale-95 transition-all flex items-center justify-center gap-2 border border-slate-700 cursor-pointer"
                >
                  <X size={16} />
                  <span>Décliner / Fermer</span>
                </button>
              </div>

              {/* Developer annotation note for Electron / Socket.io */}
              <div className="mt-5 text-[9px] font-mono font-bold text-slate-500 uppercase tracking-widest text-center border-t border-slate-800/50 pt-3">
                🔌 Socket.io / Local Network Active
              </div>
            </motion.div>
          </div>
        )}

        {/* Outgoing calling overlay panel for caller */}
        {sanedStatus === "calling" && !sanedIsIncoming && (
          <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-indigo-500/30 rounded-[2.5rem] p-8 w-full max-w-sm shadow-2xl text-white text-center flex flex-col items-center"
            >
              <div className="w-16 h-16 rounded-full bg-indigo-500/20 flex items-center justify-center relative mb-4">
                <span className="absolute inset-0 bg-indigo-500/10 rounded-full animate-ping" />
                <PhoneCall size={26} className="text-indigo-400 animate-pulse" />
              </div>
              
              <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-300 px-3 py-1 rounded-full border border-indigo-500/20">
                Intercom Active
              </span>
              
              <h4 className="text-lg font-black mt-3">
                {view === "nurse"
                  ? "Réseau Local : Appel du Docteur"
                  : "Réseau Local : Appel de l'Infirmière"}
              </h4>
              <p className="text-xs text-slate-400 font-medium px-2 mt-1 leading-relaxed">
                {view === "nurse"
                  ? "En attente de réponse du Docteur... Le signal sonore est actif."
                  : "En attente de réponse de l'assistante... Le signal sonore est actif."}
              </p>

              <div className="h-px bg-slate-800 w-full my-4" />

              <button
                onClick={sanedEndCall}
                className="w-full bg-rose-500 hover:bg-rose-600 active:scale-95 text-white py-3.5 px-6 rounded-2xl text-xs font-black uppercase tracking-wider transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
              >
                <X size={14} />
                <span>Annuler l&apos;appel</span>
              </button>
            </motion.div>
          </div>
        )}

        {/* MULTI-ROOM: Connected Notification Overlay to alert that both are in-call */}
        {sanedStatus === "connected" && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.9 }}
            className="fixed top-24 left-1/2 -translate-x-1/2 z-[9999] bg-emerald-500/95 backdrop-blur-md text-white font-sans text-xs font-black uppercase tracking-widest px-6 py-3 rounded-full shadow-2xl flex items-center gap-3 border border-emerald-400/30"
          >
            <span className="w-2 h-2 rounded-full bg-white animate-ping" />
            <span>
              🟢 Liaison active ({view === "nurse" ? "Docteur" : "Infirmière"})
            </span>
            <button
              onClick={sanedEndCall}
              className="bg-white/20 hover:bg-white/35 p-1 rounded-full transition-colors font-sans cursor-pointer text-[10px] ml-2 px-2.5 py-1"
            >
              Terminer
            </button>
          </motion.div>
        )}

        {/* Alerte : Dossier patient requis pour impression */}
        {showNoPatientAlert && (
          <div 
            className="fixed inset-0 z-[10000] flex items-center justify-center p-4 bg-slate-950/55 backdrop-blur-md animate-in fade-in duration-150"
            onClick={() => setShowNoPatientAlert(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 12 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-[2rem] shadow-[0_20px_60px_rgba(15,23,42,0.22)] border-2 border-slate-200 max-w-md w-full p-6 text-center relative overflow-hidden"
              dir={lang === "ar" ? "rtl" : "ltr"}
            >
              {/* Ligne d'accentuation en haut */}
              <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-amber-500 via-rose-500 to-blue-600" />
              
              {/* Bouton de fermeture X */}
              <button
                type="button"
                onClick={() => setShowNoPatientAlert(false)}
                className={`absolute top-4 ${lang === "ar" ? "left-4" : "right-4"} w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-colors cursor-pointer`}
                title={lang === "ar" ? "إغلاق" : "Fermer"}
              >
                <X size={16} />
              </button>

              {/* Icône Imprimante & Alerte */}
              <div className="w-16 h-16 rounded-2xl bg-amber-50 border-2 border-amber-200 text-amber-600 flex items-center justify-center mx-auto mb-4 shadow-sm">
                <Printer size={30} className="stroke-[2.2]" />
              </div>

              {/* Titre */}
              <h3 className="text-lg font-black text-slate-900 tracking-tight mb-2">
                {lang === "ar" ? "ملف المريض مطلوب للطباعة" : "Dossier patient requis pour impression"}
              </h3>

              {/* Message explicatif */}
              <p className="text-xs text-slate-600 font-medium leading-relaxed px-2 mb-6">
                {lang === "ar"
                  ? "يجب عليك أولاً فتح ملف المريض لتتمكن من طباعة وثائقه (الوصفات الطبية، طلبات الأشعة، رسائل التوجيه، الشهادات، الإجازات المرضية...)."
                  : "Vous devez d'abord ouvrir le dossier d'un patient pour pouvoir imprimer ses documents (ordonnances, demandes de radio, lettres d'orientation, certificats, arrêts de travail...)."}
              </p>

              {/* Bouton d'action */}
              <button
                type="button"
                onClick={() => setShowNoPatientAlert(false)}
                className="w-full py-3.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer flex items-center justify-center gap-2"
              >
                <CheckCircle2 size={16} />
                <span>{lang === "ar" ? "حسناً، فهمت" : "J'ai compris"}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
