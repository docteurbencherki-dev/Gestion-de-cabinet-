import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Settings,
  Stethoscope,
  Users,
} from 'lucide-react';
import type { Appointment, Patient } from '../types';
import ClassicDeskPhoneIcon from './ui/ClassicDeskPhoneIcon';
import HomeStatsIcon from './ui/HomeStatsIcon';
import { type ReminderLike } from '../lib/reminderBellHelpers';
import {
  formatHomeAgendaSummaryFr,
  getHomeAgendaSummary,
} from '../lib/homeAgendaSummary';
import { getTranslation, type Language } from '../lib/translations';
import ClinicBlocNoteCard from './home/ClinicBlocNoteCard';
import homeChargesIcon from '../assets/images/home_charges_clean.png';
import homeConsumablesIcon from '../assets/images/home_consumables_clean.png';
import homeWaitingIcon from '../assets/images/home_waiting_icon_1798288294883.jpg';
import homeAgendaIcon from '../assets/images/home_agenda_icon_1798473351863.jpg';

interface HomeDashboardViewProps {
  clinicName: string;
  doctorName: string;
  role: 'doctor' | 'nurse';
  patients: Patient[];
  appointments?: Appointment[];
  waitingCount?: number;
  pendingRemindersCount?: number;
  reminders?: ReminderLike[];
  onOpenWaitingRoom?: () => void;
  onOpenAllPatients: () => void;
  onOpenAgenda?: () => void;
  onOpenStats?: () => void;
  onOpenReminders?: () => void;
  onOpenCharges?: () => void;
  onOpenConsommables?: () => void;
  onOpenSettings?: () => void;
  onOpenIntercom?: () => void;
  isIntercomCalling?: boolean;
  isIntercomConnected?: boolean;
  onAddPatient?: () => void;
  audioControlsSlot?: React.ReactNode;
  isAudioControlsVisible?: boolean;
  lang?: Language;
}

function formatDoctorDisplay(rawName: string): string {
  const trimmed = String(rawName || '').trim();
  if (!trimmed) return 'Dr. —';
  if (/^(dr\.?|docteur|pr\.?|د\.|admin$)/i.test(trimmed)) return trimmed;
  return `Dr. ${trimmed}`;
}

function formatCount(value: number): string {
  return value.toLocaleString('fr-FR');
}

const HomeDashboardView: React.FC<HomeDashboardViewProps> = ({
  clinicName,
  doctorName,
  role,
  patients,
  appointments,
  waitingCount = 0,
  onOpenWaitingRoom,
  onOpenAllPatients,
  onOpenAgenda,
  onOpenStats,
  onOpenCharges,
  onOpenConsommables,
  onOpenSettings,
  onOpenIntercom,
  isIntercomCalling = false,
  isIntercomConnected = false,
  audioControlsSlot,
  lang = 'fr',
}) => {
  const [now, setNow] = useState<Date>(() => new Date());
  const t = useMemo(() => getTranslation(lang), [lang]);
  const ui = t.sharedUi;
  const isRtl = lang === 'ar';

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const totalPatients = useMemo(() => {
    return (Array.isArray(patients) ? patients : []).filter(Boolean).length;
  }, [patients]);

  const agendaSummary = useMemo(
    () => getHomeAgendaSummary(appointments, now),
    [appointments, now]
  );

  const agendaSummaryText = useMemo(
    () => formatHomeAgendaSummaryFr(agendaSummary),
    [agendaSummary]
  );

  const waitingSummaryText = useMemo(() => {
    if (waitingCount <= 0) return 'Aucun patient en attente';
    return `${formatCount(waitingCount)} ${
      waitingCount === 1 ? 'patient en attente' : 'patients en attente'
    }`;
  }, [waitingCount]);

  const hoursMinutes = useMemo(() => {
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    return `${hh}:${mm}`;
  }, [now]);

  const seconds = useMemo(() => String(now.getSeconds()).padStart(2, '0'), [now]);

  const formattedDate = useMemo(() => {
    const weekday = ui.weekdays[now.getDay()] || '';
    const month = ui.months[now.getMonth()] || '';
    const str = `${weekday} ${now.getDate()} ${month} ${now.getFullYear()}`;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }, [now, ui.weekdays, ui.months]);

  const displayDoctor = formatDoctorDisplay(doctorName);
  const displayClinic =
    String(clinicName || '').trim() || 'Cabinet Dentaire & Médical El Yakine';

  return (
    <>
      <section
        dir={isRtl ? 'rtl' : 'ltr'}
        aria-label={ui.home.appSubtitle}
        className="w-full max-w-7xl mx-auto min-h-[calc(100vh-var(--app-header-height,74px)-28px)] px-4 sm:px-6 pt-6 sm:pt-8 pb-6 sm:pb-8 flex flex-col justify-between gap-7 sm:gap-9"
      >
      {/* En-tête : titre clinique à gauche, Date et heure à droite */}
      <div className="relative z-30 flex flex-col md:flex-row md:items-center md:justify-between gap-4 sm:gap-6 px-1 sm:px-2 shrink-0">
        {/* Nom du programme, clinique et nom du médecin */}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-[#0e7490] mb-1">
            {ui.home.appSubtitle}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl lg:text-[36px] font-extrabold tracking-tight text-[#163649] leading-tight [text-wrap:balance]">
            {displayClinic}
          </h1>

          <div className="mt-1.5 sm:mt-2 flex items-center gap-2 text-[#1f4b63]">
            <Stethoscope size={17} className="text-[#0e7490] shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.1em] text-slate-500">
              {role === 'nurse' ? ui.home.principalPractitioner : ui.home.attendingDoctor} :
            </span>
            <span className="text-sm sm:text-base lg:text-lg font-extrabold text-[#163649] leading-tight truncate">
              {displayDoctor}
            </span>
          </div>
        </div>

        {/* Zone droite : icônes audio + Nombre de patients + Date et heure */}
        <div className="flex items-stretch gap-3 sm:gap-3.5 shrink-0 justify-end">
          {audioControlsSlot && (
            <div
              data-home-audio-zone
              className="relative flex items-stretch shrink-0"
            >
              {audioControlsSlot}
            </div>
          )}

          {/* Nombre total de patients à gauche de l'horloge (texte direct sans cadre) */}
          <button
            type="button"
            dir="ltr"
            data-testid="home-total-patients-button"
            onClick={onOpenAllPatients}
            title={ui.home.viewAllPatients}
            aria-label={`${formatCount(totalPatients)} ${totalPatients === 1 ? 'patient' : 'patients'}`}
            className="group self-center shrink-0 inline-flex items-baseline justify-center gap-3 px-4 py-2 bg-transparent border-0 shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40 rounded-2xl transition-all hover:opacity-90"
          >
            <span
              data-testid="home-total-patients-count"
              className="font-mono tabular-nums font-extrabold text-5xl sm:text-6xl text-[#123044] group-hover:text-[#0e7490] tracking-tight leading-none transition-colors [text-shadow:0_2px_0_rgba(255,255,255,0.85),0_6px_14px_rgba(15,42,60,0.14)]"
            >
              {formatCount(totalPatients)}
            </span>
            <span className="text-xl sm:text-2xl font-extrabold text-[#0e7490] group-hover:text-[#0c5d73] leading-none transition-colors">
              {totalPatients === 1 ? 'patient' : 'patients'}
            </span>
          </button>

          {/* Horloge et date en temps réel (affichage fixe, non cliquable) */}
          <div
            aria-label={`${formattedDate}, ${hoursMinutes}`}
            className="shrink-0 min-w-[235px] sm:min-w-[268px] rounded-2xl bg-gradient-to-br from-[#1f4a62] via-[#0e7490] to-[#13556a] text-white border border-[#2c88a3]/50 border-b-[5px] border-b-[#0d3345] shadow-[0_16px_28px_-10px_rgba(14,50,69,0.42),0_5px_10px_-3px_rgba(14,50,69,0.22),inset_0_1px_0_rgba(255,255,255,0.25)] px-5 py-2.5 sm:px-6 sm:py-3 flex flex-col items-center justify-center text-center select-none"
          >
            <div
              aria-live="off"
              dir="ltr"
              className="font-mono tabular-nums font-extrabold tracking-tight leading-none flex items-baseline justify-center gap-1"
            >
              <span className="text-3xl sm:text-4xl lg:text-[42px] text-white [text-shadow:0_2px_0_rgba(10,40,56,0.45)]">
                {hoursMinutes}
              </span>
              <span className="text-lg sm:text-xl text-cyan-200/90 font-semibold">
                :{seconds}
              </span>
            </div>
            <div className="w-full h-px bg-white/20 my-1.5" aria-hidden="true" />
            <p className="text-xs sm:text-[13px] font-semibold text-cyan-50 flex items-center justify-center gap-1.5 whitespace-nowrap">
              <Calendar size={13} className="text-cyan-200/90 shrink-0" aria-hidden="true" />
              <span>{formattedDate}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Grille centrale : Ligne 1 (Grande Salle d'attente + Agenda + Statistiques) & Ligne 2 (5 raccourcis équilibrés) */}
      <div className="flex flex-col gap-5 sm:gap-6 my-auto shrink-0">
        {/* Ligne 1 : grande carte Salle d'attente à gauche, puis Agenda, puis Statistiques à droite */}
        <div
          data-testid="home-primary-row"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 items-stretch"
        >
          {onOpenWaitingRoom && (
            <button
              type="button"
              data-testid="home-waiting-room-card"
              onClick={onOpenWaitingRoom}
              title="Salle d'attente"
              aria-label={`Salle d'attente : ${waitingSummaryText}`}
              className="group relative sm:col-span-2 lg:col-span-2 min-w-0 rounded-3xl bg-gradient-to-br from-white via-[#f2fbfd] to-[#dff3f7] hover:to-[#cdebf2] text-slate-900 border border-white border-b-[5px] border-b-[#5ec6d8] px-6 sm:px-8 py-5 sm:py-6 min-h-[188px] sm:min-h-[208px] flex flex-col sm:flex-row items-center justify-between gap-5 sm:gap-6 text-center sm:text-left transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_18px_32px_-12px_rgba(14,116,144,0.28),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/50"
            >
              <div className="flex flex-col sm:flex-row items-center gap-4 sm:gap-6 min-w-0 flex-1">
                <div className="w-[96px] h-[96px] sm:w-[118px] sm:h-[118px] rounded-[24px] overflow-hidden shadow-[0_12px_24px_-8px_rgba(14,116,144,0.34)] border-2 border-white bg-white shrink-0">
                  <img
                    src={homeWaitingIcon}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover scale-[1.08] group-hover:scale-[1.15] transition-transform duration-300"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0e4a5f] group-hover:text-[#0b3949] leading-tight">
                    Salle d'attente
                  </h2>
                  <p className="mt-1 text-sm font-semibold text-[#0e7490]/85 leading-snug">
                    File d'attente &amp; accueil
                  </p>
                  <p className="mt-2.5 text-xs sm:text-[13px] font-bold text-[#0e4a5f] tabular-nums leading-snug flex items-center justify-center sm:justify-start gap-1.5">
                    <Users size={14} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                    <span className="truncate">{waitingSummaryText}</span>
                  </p>
                </div>
              </div>

              <div
                aria-hidden="true"
                className="hidden sm:flex w-11 h-11 rounded-2xl bg-white/85 group-hover:bg-[#0e7490] text-[#0e7490] group-hover:text-white border border-cyan-100 shadow-sm items-center justify-center shrink-0 transition-all duration-200 group-hover:translate-x-0.5"
              >
                <ArrowRight size={20} strokeWidth={2.4} />
              </div>
            </button>
          )}

          {onOpenAgenda && (
            <button
              type="button"
              data-testid="home-agenda-card"
              onClick={onOpenAgenda}
              title={agendaSummaryText}
              aria-label={`Agenda : ${agendaSummaryText}`}
              className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#f3f8ff] to-[#dceaff] hover:to-[#cfe1fd] text-slate-900 border border-white border-b-[5px] border-b-[#93c5fd] px-4 py-5 min-h-[188px] sm:min-h-[208px] flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(37,99,235,0.28),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/50"
            >
              {agendaSummary.todayCount > 0 && (
                <span className="absolute top-3.5 right-3.5 inline-flex items-center justify-center min-w-[26px] h-[26px] px-2 rounded-full bg-blue-600 text-white text-xs font-black font-mono tabular-nums shadow-sm">
                  {agendaSummary.todayCount}
                </span>
              )}
              <div className="w-[78px] h-[78px] sm:w-[86px] sm:h-[86px] rounded-2xl overflow-hidden shadow-[0_8px_18px_-6px_rgba(37,99,235,0.3)] border border-white bg-white shrink-0">
                <img
                  src={homeAgendaIcon}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover scale-[1.08] group-hover:scale-[1.16] transition-transform duration-300"
                />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="text-[15px] sm:text-base font-extrabold leading-tight text-blue-900 group-hover:text-blue-950 inline-flex items-center justify-center gap-1.5">
                  <span className="truncate">Agenda</span>
                  <ArrowRight
                    size={15}
                    className="shrink-0 text-blue-600/65 group-hover:text-blue-700 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}

          {onOpenStats && (
            <button
              type="button"
              data-testid="home-stats-card"
              onClick={onOpenStats}
              title={ui.home.statsTitle}
              aria-label={`${ui.home.statistics} : ${ui.home.statsTitle}`}
              className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#f4fcf9] to-[#e2f7f0] hover:to-[#cff1e5] text-slate-900 border border-white border-b-[5px] border-b-[#6ee7b7] px-4 py-5 min-h-[188px] sm:min-h-[208px] flex flex-col items-center justify-center text-center gap-3 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(5,150,105,0.26),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#059669]/50"
            >
              <div className="w-[88px] h-[80px] sm:w-[98px] sm:h-[88px] flex items-center justify-center shrink-0">
                <HomeStatsIcon className="w-full h-full overflow-visible transition-transform duration-300 group-hover:scale-[1.06]" />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="text-[15px] sm:text-base font-extrabold leading-tight text-[#059669] group-hover:text-[#047857] inline-flex items-center justify-center gap-1.5">
                  <span className="truncate">{ui.home.statistics}</span>
                  <ArrowRight
                    size={15}
                    className="shrink-0 text-[#059669]/65 group-hover:text-[#047857] group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}
        </div>

        {/* Ligne 2 : 5 raccourcis équilibrés */}
        <div
          data-testid="home-secondary-row"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5 items-stretch"
        >
          {onOpenConsommables && (
            <button
              type="button"
              onClick={onOpenConsommables}
              className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#f8fdff] to-[#e6fafe] hover:to-[#d3f6fc] text-slate-900 border border-white border-b-[5px] border-b-[#67e8f9] px-4 py-4 min-h-[146px] sm:min-h-[158px] flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(8,145,178,0.26),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/70"
            >
              <div className="w-[74px] h-[68px] sm:w-[82px] sm:h-[74px] flex items-center justify-center shrink-0">
                <img
                  src={homeConsumablesIcon}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain scale-[1.06] group-hover:scale-[1.14] transition-transform duration-300"
                />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="text-[15px] font-extrabold leading-tight text-slate-900 inline-flex items-center justify-center gap-1.5">
                  <span className="truncate">{ui.home.consumables}</span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-slate-400 group-hover:text-[#0e7490] group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}

          {onOpenCharges && (
            <button
              type="button"
              onClick={onOpenCharges}
              className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#fffef8] to-[#fef6dd] hover:to-[#fceec4] text-slate-900 border border-white border-b-[5px] border-b-[#fcd34d] px-4 py-4 min-h-[146px] sm:min-h-[158px] flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(217,119,6,0.26),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/70"
            >
              <div className="w-[74px] h-[68px] sm:w-[82px] sm:h-[74px] flex items-center justify-center shrink-0">
                <img
                  src={homeChargesIcon}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain scale-[1.06] group-hover:scale-[1.14] transition-transform duration-300"
                />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="text-[15px] font-extrabold leading-tight text-slate-900 inline-flex items-center justify-center gap-1.5">
                  <span className="truncate">{ui.home.charges}</span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-slate-400 group-hover:text-amber-700 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}

          <div className="flex min-w-0 h-full">
            <ClinicBlocNoteCard variant="tile" />
          </div>

          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              title={ui.home.settings}
              aria-label={ui.home.settings}
              className="group relative flex-1 min-w-0 rounded-3xl bg-gradient-to-b from-white via-[#f8fafc] to-[#e9eef4] hover:to-[#dde5ee] text-slate-800 border border-white border-b-[5px] border-b-[#94a3b8] px-4 py-4 min-h-[146px] sm:min-h-[158px] flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 shadow-[0_16px_28px_-12px_rgba(51,65,85,0.28),inset_0_1px_0_rgba(255,255,255,1)] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400/70"
            >
              <div className="w-[74px] h-[68px] sm:w-[82px] sm:h-[74px] flex items-center justify-center shrink-0">
                <Settings
                  size={54}
                  strokeWidth={1.7}
                  className="text-slate-600 group-hover:text-slate-800 transition-transform duration-500 group-hover:rotate-45 drop-shadow-[0_6px_10px_rgba(51,65,85,0.22)]"
                  aria-hidden="true"
                />
              </div>
              <div className="min-w-0 max-w-full">
                <p className="text-[15px] font-extrabold leading-tight text-slate-700 group-hover:text-slate-900 inline-flex items-center justify-center gap-1.5">
                  <span className="truncate">{ui.home.settings}</span>
                  <ArrowRight
                    size={14}
                    className="shrink-0 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 transition-all"
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}

          {onOpenIntercom && (
            <button
              type="button"
              onClick={onOpenIntercom}
              data-testid="home-intercom-button"
              title={
                isIntercomCalling
                  ? ui.home.intercomCalling
                  : isIntercomConnected
                  ? ui.home.intercomConnected
                  : ui.home.openIntercom
              }
              aria-label={ui.home.intercom}
              className={`group relative flex-1 min-w-0 rounded-3xl border px-4 py-4 min-h-[146px] sm:min-h-[158px] flex flex-col items-center justify-center text-center gap-2.5 transition-all duration-200 hover:-translate-y-1 active:translate-y-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/50 ${
                isIntercomCalling
                  ? 'bg-gradient-to-b from-rose-500 to-rose-600 border-rose-400 border-b-[5px] border-b-rose-800 text-white shadow-[0_16px_28px_-10px_rgba(225,29,72,0.45)] animate-pulse'
                  : isIntercomConnected
                  ? 'bg-gradient-to-b from-emerald-500 to-emerald-600 border-emerald-400 border-b-[5px] border-b-emerald-800 text-white shadow-[0_16px_28px_-10px_rgba(5,150,105,0.45)]'
                  : 'bg-gradient-to-b from-white via-[#f5fbfe] to-[#e4f2f8] hover:to-[#d5eaf4] border-white border-b-[5px] border-b-[#93c8dc] text-[#0e7490] shadow-[0_16px_28px_-12px_rgba(14,116,144,0.28),inset_0_1px_0_rgba(255,255,255,1)]'
              }`}
            >
              <div className="w-[74px] h-[68px] sm:w-[82px] sm:h-[74px] flex items-center justify-center shrink-0">
                <ClassicDeskPhoneIcon
                  size={56}
                  className={`shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    isIntercomCalling ? 'animate-bounce' : ''
                  }`}
                />
              </div>
              <div className="min-w-0 max-w-full">
                <p
                  className={`text-[15px] font-extrabold leading-tight inline-flex items-center justify-center gap-1.5 ${
                    isIntercomCalling || isIntercomConnected
                      ? 'text-white'
                      : 'text-[#0e7490] group-hover:text-[#0c5d73]'
                  }`}
                >
                  <span className="truncate">{ui.home.intercom}</span>
                  <ArrowRight
                    size={14}
                    className={`shrink-0 transition-all group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5 ${
                      isIntercomCalling || isIntercomConnected
                        ? 'text-white/80'
                        : 'text-[#0e7490]/60 group-hover:text-[#0e7490]'
                    }`}
                    aria-hidden="true"
                  />
                </p>
              </div>
            </button>
          )}
        </div>
      </div>
      </section>
    </>
  );
};

export default HomeDashboardView;
