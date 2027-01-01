import React, { useState, useMemo, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  BellRing,
  Calendar,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  Volume2,
  VolumeX,
  Pencil,
  AlarmClock,
  Check,
  X,
  ChevronDown,
} from "lucide-react";
import { AppThemePalette } from "../context/SettingsContext";
import { unlockGlobalAudio } from "../lib/audio";
import { getTranslation, type Language, type TranslationSchema } from "../lib/translations";
import {
  MAX_REMINDER_OFFSET_DAYS,
  diffDaysFromToday,
  getReminderOffsetPreviewFr,
  parseReminderDaysInput,
} from "../lib/reminderDateOffset";

export interface ClinicReminder {
  id: string;
  title: string;
  notes?: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  status: "pending" | "done";
  snoozedUntil?: number;
  createdAt: string;
}

const getTodayLocalDateStr = (): string => {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const getDefaultFutureTimeStr = (addMinutes = 15): string => {
  const d = new Date(Date.now() + addMinutes * 60 * 1000);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${hh}:${mm}`;
};

export const getReminderTimestamp = (reminder: ClinicReminder): number => {
  if (reminder.snoozedUntil && Number.isFinite(reminder.snoozedUntil)) {
    return reminder.snoozedUntil;
  }
  const [y, m, d] = (reminder.date || "").split("-").map(Number);
  const [hh, mm] = (reminder.time || "09:00").split(":").map(Number);
  if (!y || !m || !d) return Number.MAX_SAFE_INTEGER;
  return new Date(y, m - 1, d, isNaN(hh) ? 9 : hh, isNaN(mm) ? 0 : mm, 0, 0).getTime();
};

type SharedUiDict = TranslationSchema["sharedUi"];

const formatReminderDateLabel = (dateStr: string, ui: SharedUiDict): string => {
  if (!dateStr) return "";
  const today = getTodayLocalDateStr();
  const tomorrowDate = new Date();
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = `${tomorrowDate.getFullYear()}-${String(tomorrowDate.getMonth() + 1).padStart(2, "0")}-${String(tomorrowDate.getDate()).padStart(2, "0")}`;

  if (dateStr === today) return ui.today;
  if (dateStr === tomorrow) return ui.tomorrow;

  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const parsed = new Date(y, m - 1, d);
  const wk = ui.weekdaysShort[parsed.getDay()] || "";
  const mo = ui.monthsShort[m - 1] || String(m).padStart(2, "0");
  return `${wk} ${String(d).padStart(2, "0")} ${mo} ${y}`;
};

const formatRemainingLabel = (
  reminder: ClinicReminder,
  nowMs: number,
  rt: SharedUiDict["reminders"]
): { text: string; tone: "urgent" | "soon" | "normal" | "done" } => {
  if (reminder.status === "done") {
    return { text: rt.done, tone: "done" };
  }
  const targetMs = getReminderTimestamp(reminder);
  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return { text: rt.done, tone: "done" };
  }
  const totalMins = Math.ceil(diffMs / 60000);
  if (totalMins < 60) {
    return { text: `${rt.inPrefix} ${totalMins} ${rt.minuteShort}`, tone: totalMins <= 15 ? "soon" : "normal" };
  }
  const totalHours = Math.floor(totalMins / 60);
  const remMins = totalMins % 60;
  if (totalHours < 24) {
    return {
      text:
        remMins > 0
          ? `${rt.inPrefix} ${totalHours} ${rt.hourShort} ${String(remMins).padStart(2, "0")}`
          : `${rt.inPrefix} ${totalHours} ${rt.hourShort}`,
      tone: "normal",
    };
  }
  const days = Math.floor(totalHours / 24);
  return {
    text: `${rt.inPrefix} ${days} ${days > 1 ? rt.dayPlural : rt.daySingular}`,
    tone: "normal",
  };
};

interface RemindersModalProps {
  isOpen: boolean;
  onClose: () => void;
  reminders: ClinicReminder[];
  onSaveReminders: (nextReminders: ClinicReminder[]) => void;
  appTheme: AppThemePalette;
  onTestAlert?: (reminder: ClinicReminder) => void;
  lang?: Language;
}

export const RemindersModal: React.FC<RemindersModalProps> = ({
  isOpen,
  onClose,
  reminders,
  onSaveReminders,
  appTheme,
  onTestAlert,
  lang = "fr",
}) => {
  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);
  const rt = ui.reminders;
  const isRtl = lang === "ar";
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [date, setDate] = useState(() => getTodayLocalDateStr());
  const [dateMode, setDateMode] = useState<"exact" | "days">("exact");
  const [daysInput, setDaysInput] = useState("");
  const daysInputRef = useRef<HTMLInputElement>(null);
  const [time, setTime] = useState(() => getDefaultFutureTimeStr(15));
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedYear, setSelectedYear] = useState<number>(() => new Date().getFullYear());
  const [selectedMonthIndex, setSelectedMonthIndex] = useState<number>(() => new Date().getMonth());
  const [isYearDropdownOpen, setIsYearDropdownOpen] = useState(false);
  const yearDropdownRef = useRef<HTMLDivElement>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [reminderToDelete, setReminderToDelete] = useState<ClinicReminder | null>(null);
  const [isFormModalOpen, setIsFormModalOpen] = useState(false);

  const parsedDays = useMemo(() => parseReminderDaysInput(daysInput), [daysInput]);
  const offsetPreview = useMemo(
    () => (parsedDays !== null ? getReminderOffsetPreviewFr(parsedDays) : null),
    [parsedDays]
  );

  const availableYears = useMemo(() => {
    const thisYear = new Date().getFullYear();
    const yearsSet = new Set<number>([thisYear]);
    reminders.forEach((r) => {
      if (r.date) {
        const yr = parseInt(r.date.substring(0, 4), 10);
        if (!isNaN(yr) && yr >= 2000 && yr <= thisYear + 5) {
          yearsSet.add(yr);
        }
      }
    });
    yearsSet.add(selectedYear);
    return Array.from(yearsSet).sort((a, b) => b - a);
  }, [reminders, selectedYear]);

  useEffect(() => {
    if (!isYearDropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (yearDropdownRef.current && !yearDropdownRef.current.contains(e.target as Node)) {
        setIsYearDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isYearDropdownOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const now = new Date();
    setSelectedYear(now.getFullYear());
    setSelectedMonthIndex(now.getMonth());
    setIsYearDropdownOpen(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const interval = setInterval(() => setNowMs(Date.now()), 15000);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isYearDropdownOpen) {
          setIsYearDropdownOpen(false);
        } else if (reminderToDelete) {
          setReminderToDelete(null);
        } else if (isFormModalOpen) {
          setIsFormModalOpen(false);
          setEditingId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearInterval(interval);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose, reminderToDelete, isFormModalOpen, isYearDropdownOpen]);

  const yearSummary = useMemo(() => {
    const yearPrefix = `${selectedYear}-`;
    const list = reminders.filter((r) => (r.date || "").startsWith(yearPrefix));
    let pending = 0;
    let done = 0;
    for (const r of list) {
      const statusInfo = formatRemainingLabel(r, nowMs, rt);
      if (r.status === "done" || statusInfo.tone === "done") done += 1;
      else pending += 1;
    }
    return { total: list.length, pending, done };
  }, [reminders, selectedYear, nowMs, rt]);

  const monthsSummary = useMemo(() => {
    const yearPrefix = `${selectedYear}-`;
    const buckets = Array.from({ length: 12 }, (_, mIdx) => {
      const mStr = String(mIdx + 1).padStart(2, "0");
      const monthName = ui.months[mIdx] || mStr;
      return {
        monthIndex: mIdx,
        monthKey: `${selectedYear}-${mStr}`,
        monthName,
        monthLabel: `${monthName} ${selectedYear}`,
        items: [] as ClinicReminder[],
        pendingCount: 0,
        doneCount: 0,
      };
    });

    for (const r of reminders) {
      if (!(r.date || "").startsWith(yearPrefix)) continue;
      const monthKey = r.date.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
      const mIdx = parseInt(monthKey.slice(5, 7), 10) - 1;
      if (mIdx < 0 || mIdx >= 12) continue;
      const bucket = buckets[mIdx];
      bucket.items.push(r);
      const statusInfo = formatRemainingLabel(r, nowMs, rt);
      if (r.status === "done" || statusInfo.tone === "done") bucket.doneCount += 1;
      else bucket.pendingCount += 1;
    }

    for (const bucket of buckets) {
      bucket.items.sort((a, b) => {
        if (a.status !== b.status) return a.status === "pending" ? -1 : 1;
        const tsA = getReminderTimestamp(a);
        const tsB = getReminderTimestamp(b);
        return a.status === "pending" ? tsA - tsB : tsB - tsA;
      });
    }
    return buckets;
  }, [reminders, selectedYear, nowMs, ui.months, rt]);

  const activeMonth = monthsSummary[selectedMonthIndex] || monthsSummary[0];

  if (!isOpen) return null;

  const resetForm = (targetMonthKey?: string) => {
    setTitle("");
    setNotes("");
    const today = getTodayLocalDateStr();
    if (targetMonthKey && !today.startsWith(targetMonthKey)) {
      setDate(`${targetMonthKey}-01`);
    } else if (!targetMonthKey && !today.startsWith(`${selectedYear}-`)) {
      setDate(`${selectedYear}-01-01`);
    } else {
      setDate(today);
    }
    setTime(getDefaultFutureTimeStr(15));
    setDateMode("exact");
    setDaysInput("");
    setEditingId(null);
  };

  const handleSelectExactMode = () => {
    if (offsetPreview) {
      setDate(offsetPreview.dateKey);
    }
    setDateMode("exact");
  };

  const handleSelectDaysMode = () => {
    const diff = diffDaysFromToday(date);
    if (diff !== null && diff > 0) {
      setDaysInput(String(diff));
    } else if (diff === 0 && daysInput.trim() === "") {
      setDaysInput("");
    }
    setDateMode("days");
    window.setTimeout(() => {
      daysInputRef.current?.focus();
    }, 20);
  };

  const handleDaysInputChange = (raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    setDaysInput(cleaned);
    const parsed = parseReminderDaysInput(cleaned);
    if (parsed !== null) {
      const preview = getReminderOffsetPreviewFr(parsed);
      setDate(preview.dateKey);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    unlockGlobalAudio();
    const cleanTitle = title.trim();
    const effectiveDate = dateMode === "days" ? offsetPreview?.dateKey || "" : date;
    if (!cleanTitle || !time) return;
    if (dateMode === "days" && !effectiveDate) {
      daysInputRef.current?.focus();
      return;
    }
    if (!effectiveDate) return;

    if (editingId) {
      const next = reminders.map((r) =>
        r.id === editingId
          ? {
              ...r,
              title: cleanTitle,
              notes: notes.trim() || undefined,
              date: effectiveDate,
              time,
              status: "pending" as const,
              snoozedUntil: undefined,
            }
          : r
      );
      onSaveReminders(next);
    } else {
      const newReminder: ClinicReminder = {
        id: `rem-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: cleanTitle,
        notes: notes.trim() || undefined,
        date: effectiveDate,
        time,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      onSaveReminders([newReminder, ...reminders]);
    }
    const savedMonthKey = effectiveDate.slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(savedMonthKey)) {
      const yr = parseInt(savedMonthKey.slice(0, 4), 10);
      const mo = parseInt(savedMonthKey.slice(5, 7), 10) - 1;
      if (!isNaN(yr)) setSelectedYear(yr);
      if (!isNaN(mo) && mo >= 0 && mo < 12) setSelectedMonthIndex(mo);
    }
    resetForm();
    setIsFormModalOpen(false);
  };

  const handleEdit = (r: ClinicReminder) => {
    setEditingId(r.id);
    setTitle(r.title);
    setNotes(r.notes || "");
    setDate(r.date);
    setDateMode("exact");
    setDaysInput("");
    setTime(r.time);
    setIsFormModalOpen(true);
  };

  const handleDelete = (id: string) => {
    const next = reminders.filter((r) => r.id !== id);
    onSaveReminders(next);
    if (editingId === id) {
      resetForm();
      setIsFormModalOpen(false);
    }
  };

  const confirmDeleteReminder = () => {
    if (!reminderToDelete) return;
    handleDelete(reminderToDelete.id);
    setReminderToDelete(null);
  };

  return (
    <div
      className={`fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] w-full flex flex-col ${appTheme.pageBgClass} overflow-hidden m-0 p-0 select-none animate-in fade-in duration-150 transition-colors duration-300`}
      dir={isRtl ? "rtl" : "ltr"}
    >
      {/* Contenu principal calqué sur la page Charges */}
      <div className={`flex-1 overflow-y-auto overscroll-contain w-full ${appTheme.pageBgClass} custom-scrollbar transition-colors duration-300`}>
        <div className="w-full px-3 sm:px-5 lg:px-6 pt-6 sm:pt-8 lg:pt-10 pb-24 space-y-4">
          {/* ============================================================ */}
          {/* 1. TABLEAU MENSUEL DES RAPPELS — 12 MOIS                     */}
          {/* ============================================================ */}
          <section aria-label="Tableau mensuel des rappels" className="w-full space-y-3">
            {/* Mise en page en deux colonnes : Année + 12 mois alignés en haut avec le tableau */}
            <div
              className="grid grid-cols-1 lg:grid-cols-[290px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)] gap-x-4 gap-y-3 items-stretch"
              dir="ltr"
            >
              {/* Colonne gauche : Sélecteur d'année + Grille des 12 mois (2 colonnes x 6 lignes) */}
              <div className="relative self-start flex flex-col gap-3 w-full">
                {/* Sélecteur d'année pleine largeur au-dessus des mois */}
                <div ref={yearDropdownRef} className="relative w-full">
                  <button
                    type="button"
                    onClick={() => setIsYearDropdownOpen((prev) => !prev)}
                    aria-haspopup="listbox"
                    aria-expanded={isYearDropdownOpen}
                    title={ui.chooseYear}
                    aria-label={ui.chooseYear}
                    className="w-full inline-flex items-center justify-center gap-2 h-9 px-3 rounded-xl bg-white/95 hover:bg-white text-[#0f172b] border border-slate-300/80 shadow-xs text-xs sm:text-[13px] font-black uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/40"
                  >
                    <Calendar size={15} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                    <span className="font-stylish-numbers">{ui.year} {selectedYear}</span>
                    <ChevronDown
                      size={14}
                      className={`text-slate-500 shrink-0 transition-transform duration-150 ${isYearDropdownOpen ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </button>

                  {isYearDropdownOpen && (
                    <div
                      role="listbox"
                      aria-label={ui.chooseYear}
                      className="absolute top-full mt-2 left-0 right-0 z-50 bg-white rounded-xl shadow-xl border border-[#D5E0EB] py-1.5 max-h-64 overflow-y-auto normal-case tracking-normal"
                    >
                      <div className="px-3.5 py-1.5 text-[11px] font-semibold text-slate-400 border-b border-slate-100">
                        {ui.chooseYear}
                      </div>
                      {availableYears.map((yr) => {
                        const isSelected = yr === selectedYear;
                        return (
                          <button
                            key={yr}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            onClick={() => {
                              setSelectedYear(yr);
                              setIsYearDropdownOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                              isSelected
                                ? `${appTheme.historySummaryBgClass} ${appTheme.odontogramDetailText} font-bold`
                                : "text-slate-700 hover:bg-slate-50"
                            }`}
                          >
                            <span className="font-mono tabular-nums">{ui.year} {yr}</span>
                            {isSelected && <Check size={14} className={`${appTheme.odontogramDetailPlus} stroke-[2.5]`} />}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div
                  role="tablist"
                  aria-label="Mois de l'année"
                  className="grid grid-cols-2 gap-2.5"
                >
                {monthsSummary.map((month) => {
                  const isSelected = month.monthIndex === activeMonth.monthIndex;
                  const totalCount = month.items.length;
                  const hasPending = month.pendingCount > 0;
                  const hasDoneOnly = !hasPending && month.doneCount > 0;

                  const badgeClass = isSelected
                    ? hasPending
                      ? "bg-amber-300 text-slate-900"
                      : hasDoneOnly
                        ? "bg-emerald-300 text-slate-900"
                        : "bg-white/20 text-white"
                    : hasPending
                      ? "bg-amber-300 text-slate-900"
                      : hasDoneOnly
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200/80 text-slate-500";

                  const subText =
                    totalCount === 0
                      ? "Aucun rappel"
                      : hasPending
                        ? `${month.pendingCount} en attente`
                        : `${month.doneCount} ${month.doneCount > 1 ? "terminés" : "terminé"}`;

                  return (
                    <button
                      key={month.monthKey}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setSelectedMonthIndex(month.monthIndex)}
                      className={`group flex flex-col justify-between gap-1.5 rounded-[14px] px-3 py-2.5 text-left transition-all cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0e7490]/50 ${
                        isSelected
                          ? "bg-gradient-to-b from-[#138aa8] to-[#0b6279] border border-[#095367] text-white shadow-[0_12px_22px_-10px_rgba(11,98,121,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]"
                          : "bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border border-white border-b-[3px] border-b-[#c5d4e0] text-[#0f172b] hover:border-b-[#0e7490]/50 hover:from-white hover:to-[#e6f2f6] shadow-[0_10px_18px_-10px_rgba(15,50,74,0.2),inset_0_1px_0_rgba(255,255,255,0.95)]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5 w-full">
                        <span className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider truncate">
                          {month.monthName}
                        </span>
                        <span
                          className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-md text-[10px] font-black font-mono tabular-nums leading-none shrink-0 ${badgeClass}`}
                        >
                          {totalCount}
                        </span>
                      </div>
                      <span
                        className={`text-[10px] font-semibold truncate ${
                          isSelected
                            ? hasPending
                              ? "text-amber-200"
                              : "text-cyan-100/90"
                            : hasPending
                              ? "text-amber-700"
                              : hasDoneOnly
                                ? "text-emerald-700"
                                : "text-slate-400"
                        }`}
                      >
                        {subText}
                      </span>
                    </button>
                  );
                })}
                </div>

                {yearSummary.total > 0 && (
                  <p className="text-center text-xs font-semibold text-slate-600 normal-case tracking-normal whitespace-nowrap font-mono tabular-nums lg:absolute lg:top-full lg:left-0 lg:right-0 lg:mt-3">
                    <span className="font-bold text-[#0e4a5f]">
                      {yearSummary.total} {yearSummary.total > 1 ? rt.reminderPlural : rt.reminderSingular}
                    </span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                    <span className={yearSummary.pending > 0 ? "text-amber-700 font-bold" : "text-slate-500"}>
                      {yearSummary.pending} {rt.pending}
                    </span>
                    <span className="mx-1.5 text-slate-300" aria-hidden="true">·</span>
                    <span className="text-emerald-700 font-bold">
                      {yearSummary.done} {yearSummary.done > 1 ? rt.donePlural : rt.doneSingular}
                    </span>
                  </p>
                )}
              </div>

              {/* Colonne droite : Tableau des rappels du mois sélectionné */}
              <section
                aria-label={`${rt.reminderPlural} — ${activeMonth.monthLabel}`}
                dir={isRtl ? "rtl" : "ltr"}
                className="w-full h-full min-w-0 flex flex-col rounded-[15px] bg-gradient-to-b from-white via-[#fcfdff] to-[#eff5f9] border-none shadow-[0_22px_38px_-14px_rgba(15,50,74,0.26),0_8px_16px_-6px_rgba(15,50,74,0.14),inset_0_2px_0_rgba(255,255,255,0.98)] overflow-hidden"
              >
                {/* Bandeau titre du mois */}
                <div className="shrink-0 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-2 border-b bg-gradient-to-b from-[#e6eff5] to-[#d9e6f0] border-[#c2d4e3] text-[#0f2940] shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                  <div className="flex items-center gap-2">
                    <Calendar
                      size={14}
                      className="shrink-0 text-[#0e7490]"
                      aria-hidden="true"
                    />
                    <h2 className="text-[11px] sm:text-xs font-extrabold uppercase tracking-wider leading-none">
                      {activeMonth.monthLabel}
                    </h2>
                    <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-black font-mono tabular-nums leading-none bg-amber-300/90 text-slate-900 border border-amber-400/60">
                      {activeMonth.items.length} {activeMonth.items.length > 1 ? rt.reminderPlural : rt.reminderSingular}
                    </span>
                  </div>
                </div>

                {activeMonth.items.length === 0 ? (
                  <div className="flex-1 px-6 py-14 text-center flex flex-col items-center justify-center">
                    <div className={`w-14 h-14 rounded-2xl ${appTheme.settingsBadge} flex items-center justify-center mb-3 border`}>
                      <AlarmClock size={26} />
                    </div>
                    <p className="text-sm font-black text-slate-700">
                      Aucun rappel pour {activeMonth.monthLabel}
                    </p>
                    <p className="text-xs font-medium text-slate-400 mt-1 max-w-sm">
                      Ajoutez un rappel pour ce mois afin d&apos;être alerté à l&apos;heure souhaitée.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Vue mobile empilée (sans débordement horizontal) */}
                    <ul className="md:hidden divide-y divide-slate-200/90 border-b border-slate-200/90" role="list">
                      {activeMonth.items.map((item) => {
                        const statusInfo = formatRemainingLabel(item, nowMs, rt);
                        const isDone = item.status === "done" || statusInfo.tone === "done";
                        const statusToneClass =
                          statusInfo.tone === "urgent"
                            ? "text-rose-700"
                            : statusInfo.tone === "soon"
                              ? "text-amber-700"
                              : statusInfo.tone === "done"
                                ? "text-emerald-700"
                                : "text-[#0e7490]";
                        const displayTime = item.snoozedUntil
                          ? new Date(item.snoozedUntil).toLocaleTimeString("fr-FR", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : item.time;

                        return (
                          <li
                            key={item.id}
                            className={`p-4 space-y-2 ${isDone ? "bg-slate-50/75" : "bg-white"}`}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-2 font-mono tabular-nums text-slate-700 font-bold">
                                <span className="inline-flex items-center gap-1.5">
                                  <Calendar size={12} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                                  <span>{formatReminderDateLabel(item.date, ui)}</span>
                                </span>
                                <span className="text-slate-300" aria-hidden="true">·</span>
                                <span className="inline-flex items-center text-[#0e4a5f] font-extrabold">
                                  <span>{displayTime}</span>
                                </span>
                              </div>
                              <span className={`text-[11px] font-extrabold ${statusToneClass}`}>
                                {item.snoozedUntil ? `${rt.snoozed} · ${statusInfo.text}` : statusInfo.text}
                              </span>
                            </div>

                            <div className="space-y-1 text-start">
                              <p
                                dir="auto"
                                className={`text-sm font-bold leading-snug break-words ${isDone ? "line-through text-slate-500" : "text-slate-900"}`}
                              >
                                {item.title}
                              </p>
                              {item.notes && (
                                <p dir="auto" className="text-xs font-medium text-slate-600 leading-relaxed whitespace-pre-wrap break-words">
                                  {item.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center justify-end gap-1.5 pt-1">
                              <button
                                type="button"
                                onClick={() => handleEdit(item)}
                                title={ui.edit}
                                aria-label={`${ui.edit} « ${item.title} »`}
                                className="px-2.5 h-7 rounded-md bg-white hover:bg-slate-50 text-slate-700 border border-slate-300/80 inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Pencil size={12} />
                                <span>{ui.edit}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setReminderToDelete(item)}
                                title={ui.delete}
                                aria-label={`${ui.delete} « ${item.title} »`}
                                className="px-2.5 h-7 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 inline-flex items-center gap-1 text-xs font-bold transition-colors cursor-pointer"
                              >
                                <Trash2 size={12} />
                                <span>{ui.delete}</span>
                              </button>
                            </div>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Vue bureau/tablette : Date et heure fusionnées dans une seule colonne */}
                    <div className="hidden md:block flex-1 w-full overflow-x-auto table-scroll-container">
                      <table className="w-full border-collapse text-xs min-w-[640px]" dir={isRtl ? "rtl" : "ltr"}>
                        <thead>
                          <tr className="bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] border-b-2 border-slate-300/90 shadow-[inset_0_-1px_0_rgba(255,255,255,0.9)]">
                            <th
                              scope="col"
                              className={`sticky z-10 bg-gradient-to-b from-[#f8fbfd] to-[#ebf2f7] px-3 py-2.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-slate-300 whitespace-nowrap w-[190px] ${
                                isRtl
                                  ? "right-0 text-right border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]"
                                  : "left-0 text-left border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]"
                              }`}
                            >
                              Date &amp; heure
                            </th>
                            <th
                              scope="col"
                              className="px-3 py-2.5 text-start text-[11px] font-extrabold uppercase tracking-wider text-slate-600 border-e border-slate-300/80"
                            >
                              {rt.colTitle}
                            </th>
                            <th
                              scope="col"
                              className="px-3 py-2.5 text-center text-[11px] font-extrabold uppercase tracking-wider text-slate-600 whitespace-nowrap w-[145px]"
                            >
                              {rt.colStatus}
                            </th>
                            <th
                              scope="col"
                              className={`sticky z-10 px-3 py-2.5 text-center text-[11px] font-black uppercase tracking-wider text-slate-700 bg-gradient-to-b from-[#eef4f8] to-[#dfe9f1] border-slate-300 whitespace-nowrap w-[96px] ${
                                isRtl
                                  ? "left-0 border-r-2 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.14)]"
                                  : "right-0 border-l-2 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.14)]"
                              }`}
                            >
                              {rt.colActions}
                            </th>
                          </tr>
                        </thead>

                        <tbody>
                          {activeMonth.items.map((item) => {
                            const statusInfo = formatRemainingLabel(item, nowMs, rt);
                            const isDone = item.status === "done" || statusInfo.tone === "done";
                            const statusColorClass =
                              statusInfo.tone === "urgent"
                                ? "text-rose-700 bg-rose-50"
                                : statusInfo.tone === "soon"
                                  ? "text-amber-800 bg-amber-50"
                                  : statusInfo.tone === "done"
                                    ? "text-emerald-700 bg-emerald-50/90"
                                    : "text-[#0e7490] bg-cyan-50/80";
                            const displayTime = item.snoozedUntil
                              ? new Date(item.snoozedUntil).toLocaleTimeString("fr-FR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })
                              : item.time;

                            return (
                              <tr
                                key={item.id}
                                className={`transition-colors shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
                                  isDone
                                    ? "bg-slate-50/60 hover:bg-slate-100/60"
                                    : "bg-white/95 hover:bg-sky-50/40"
                                }`}
                              >
                                <th
                                  scope="row"
                                  className={`sticky z-10 px-3 py-2.5 border-b border-slate-200/90 whitespace-nowrap ${
                                    isRtl
                                      ? "right-0 text-right border-l-2 border-l-slate-300 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-l"
                                      : "left-0 text-left border-r-2 border-r-slate-300 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.1)] bg-gradient-to-r"
                                  } from-white to-[#f6f9fc] font-bold text-slate-700`}
                                >
                                  <div className="flex flex-col gap-0.5 tabular-nums">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700">
                                      <Calendar size={12} className="text-[#0e7490] shrink-0" aria-hidden="true" />
                                      <span>{formatReminderDateLabel(item.date, ui)}</span>
                                    </span>
                                    <span className="inline-flex items-center ps-[18px] font-mono text-[11px] font-extrabold text-[#0e4a5f]">
                                      <span>{displayTime}</span>
                                    </span>
                                  </div>
                                </th>

                                <td className="px-3 py-2.5 align-middle border-b border-slate-200/90 border-e border-e-black/10">
                                  <div className="min-w-0 space-y-0.5 text-start">
                                    <p
                                      dir="auto"
                                      className={`text-xs sm:text-[13px] font-bold leading-snug break-words ${
                                        isDone ? "line-through text-slate-500" : "text-slate-800"
                                      }`}
                                    >
                                      {item.title}
                                    </p>
                                    {item.notes && (
                                      <p
                                        dir="auto"
                                        className="text-xs font-medium text-slate-500 leading-relaxed whitespace-pre-wrap break-words"
                                      >
                                        {item.notes}
                                      </p>
                                    )}
                                  </div>
                                </td>

                                <td className="px-3 py-2.5 text-center align-middle whitespace-nowrap border-b border-slate-200/90">
                                  <span
                                    className={`inline-flex items-center justify-center px-2.5 py-0.5 rounded-md text-[11px] font-bold select-none ${statusColorClass}`}
                                  >
                                    {item.snoozedUntil ? `${rt.snoozed} · ${statusInfo.text}` : statusInfo.text}
                                  </span>
                                </td>

                                <td className={`sticky z-10 px-3 py-2.5 text-center whitespace-nowrap border-b border-slate-200/90 bg-gradient-to-b from-[#f1f6fa] to-[#e4edf4] ${
                                  isRtl
                                    ? "left-0 border-r-2 border-r-slate-300 shadow-[6px_0_12px_-6px_rgba(15,42,60,0.12)]"
                                    : "right-0 border-l-2 border-l-slate-300 shadow-[-6px_0_12px_-6px_rgba(15,42,60,0.12)]"
                                }`}>
                                  <div className="inline-flex items-center justify-center gap-1">
                                    <button
                                      type="button"
                                      onClick={() => handleEdit(item)}
                                      title={ui.edit}
                                      aria-label={`${ui.edit} « ${item.title} »`}
                                      className="w-6 h-6 rounded-md bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 border border-slate-300/80 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Pencil size={12} />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setReminderToDelete(item)}
                                      title={ui.delete}
                                      aria-label={`${ui.delete} « ${item.title} »`}
                                      className="w-6 h-6 rounded-md bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200/80 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2 size={12} />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

              </section>
            </div>
          </section>
        </div>
      </div>

      {/* Bouton Nouveau rappel fixé en bas à gauche */}
      <button
        type="button"
        onClick={() => {
          resetForm(activeMonth.monthKey);
          setIsFormModalOpen(true);
        }}
        className={`absolute bottom-4 left-3 sm:left-5 lg:left-6 z-20 w-[calc(100%-5.5rem)] sm:w-[290px] xl:w-[320px] inline-flex h-[60px] items-center justify-center gap-1.5 px-4 rounded-xl active:scale-95 font-bold text-xs transition-all cursor-pointer border shadow-md whitespace-nowrap ${appTheme.settingsSaveBtn}`}
      >
        <Plus size={14} className="stroke-[2.5]" />
        <span>{rt.newReminder}</span>
      </button>

      {isFormModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div
            className="fixed inset-0 -z-10"
            onClick={() => {
              setIsFormModalOpen(false);
              resetForm();
            }}
          />
          <form
            onSubmit={handleSubmit}
            className={`w-full max-w-[490px] bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150 ${isRtl ? "text-right" : "text-left"}`}
            dir={isRtl ? "rtl" : "ltr"}
          >
            <div className={`px-6 py-4 ${appTheme.odontogramDetailHeaderBg} border-b ${appTheme.tableHeadBorderClass} flex items-center justify-between gap-3`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className={`w-9 h-9 rounded-xl ${appTheme.settingsIconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}>
                  {editingId ? <Pencil size={17} /> : <Plus size={18} className="stroke-[2.5]" />}
                </div>
                <h2 className={`text-base font-black ${appTheme.odontogramDetailText} truncate`}>
                  {editingId ? rt.editReminder : rt.newReminder}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setIsFormModalOpen(false);
                  resetForm();
                }}
                className="w-8 h-8 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-white/80 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                title={ui.close}
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <label className={`block text-xs font-black uppercase tracking-wider ${appTheme.odontogramDetailText} opacity-85`}>
                  {rt.fieldTitle} <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={rt.fieldTitlePlaceholder}
                  className={`w-full px-3.5 py-2.5 rounded-2xl bg-white border ${appTheme.tableHeadBorderClass} focus:ring-4 focus:ring-black/5 outline-none text-sm font-bold text-slate-900 transition-all shadow-2xs`}
                />
              </div>

              <div className="space-y-3">
                <div
                  role="tablist"
                  aria-label="Mode de programmation"
                  className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80"
                >
                  <button
                    type="button"
                    role="tab"
                    data-testid="reminder-mode-exact"
                    aria-selected={dateMode === "exact"}
                    onClick={handleSelectExactMode}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      dateMode === "exact"
                        ? "bg-white text-[#0e4a5f] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Date exacte
                  </button>
                  <button
                    type="button"
                    role="tab"
                    data-testid="reminder-mode-days"
                    aria-selected={dateMode === "days"}
                    onClick={handleSelectDaysMode}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                      dateMode === "days"
                        ? "bg-white text-[#0e4a5f] shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    Dans X jours
                  </button>
                </div>

                <div
                  className={`grid grid-cols-1 gap-3 items-start ${
                    dateMode === "days"
                      ? "sm:grid-cols-[minmax(0,1fr)_136px]"
                      : "sm:grid-cols-2"
                  }`}
                >
                  {dateMode === "exact" ? (
                    <div className="space-y-1.5">
                      <label className={`block text-xs font-black uppercase tracking-wider ${appTheme.odontogramDetailText} opacity-85`}>
                        {rt.fieldDate} <span className="text-rose-600">*</span>
                      </label>
                      <div className="relative">
                        <Calendar size={15} className={`absolute ${isRtl ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 ${appTheme.odontogramDetailPlus} pointer-events-none`} />
                        <input
                          type="date"
                          required
                          value={date}
                          onChange={(e) => setDate(e.target.value)}
                          className={`w-full ${isRtl ? "pr-9 pl-2.5" : "pl-9 pr-2.5"} py-2.5 rounded-2xl bg-white border ${appTheme.tableHeadBorderClass} focus:ring-4 focus:ring-black/5 outline-none text-[13px] font-bold text-slate-900 transition-all shadow-2xs`}
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-1.5 min-w-0">
                      <label
                        htmlFor="reminder-days-input"
                        className={`block text-xs font-black uppercase tracking-wider ${appTheme.odontogramDetailText} opacity-85`}
                      >
                        Délai (en jours) <span className="text-rose-600">*</span>
                      </label>
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          id="reminder-days-input"
                          ref={daysInputRef}
                          type="number"
                          inputMode="numeric"
                          min={0}
                          max={MAX_REMINDER_OFFSET_DAYS}
                          step={1}
                          required
                          data-testid="reminder-days-input"
                          value={daysInput}
                          onChange={(e) => handleDaysInputChange(e.target.value)}
                          placeholder="Ex : 10"
                          aria-label="Nombre de jours avant le rappel"
                          className={`w-[92px] shrink-0 px-3 py-2.5 rounded-2xl bg-white border ${appTheme.tableHeadBorderClass} focus:ring-4 focus:ring-black/5 outline-none text-[14px] font-extrabold font-mono tabular-nums text-slate-900 text-center transition-all shadow-2xs`}
                        />
                        <div
                          data-testid="reminder-days-preview"
                          aria-live="polite"
                          className="flex-1 min-w-0 text-sm leading-snug"
                        >
                          {offsetPreview ? (
                            <div className="flex flex-col min-w-0">
                              <span className="font-extrabold text-[#0e7490] truncate">
                                {offsetPreview.weekday}
                              </span>
                              <span className="text-xs font-semibold font-mono tabular-nums text-slate-500">
                                {offsetPreview.shortDate}
                              </span>
                            </div>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              Indiquez un nombre de jours
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label className={`block text-xs font-black uppercase tracking-wider ${appTheme.odontogramDetailText} opacity-85`}>
                      {rt.fieldTime} <span className="text-rose-600">*</span>
                    </label>
                    <div className="relative">
                      <Clock size={15} className={`absolute ${isRtl ? "right-3" : "left-3"} top-1/2 -translate-y-1/2 ${appTheme.odontogramDetailPlus} pointer-events-none`} />
                      <input
                        type="time"
                        required
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className={`w-full ${isRtl ? "pr-9 pl-2.5" : "pl-9 pr-2.5"} py-2.5 rounded-2xl bg-white border ${appTheme.tableHeadBorderClass} focus:ring-4 focus:ring-black/5 outline-none text-[13px] font-bold text-slate-900 transition-all shadow-2xs`}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className={`block text-xs font-black uppercase tracking-wider ${appTheme.odontogramDetailText} opacity-85`}>
                  {rt.fieldNotes}
                </label>
                <textarea
                  rows={4}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder={rt.fieldNotesPlaceholder}
                  className={`w-full px-3.5 py-2.5 rounded-2xl bg-white border ${appTheme.tableHeadBorderClass} focus:ring-4 focus:ring-black/5 outline-none text-sm font-medium text-slate-800 resize-none transition-all shadow-2xs`}
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsFormModalOpen(false);
                  resetForm();
                }}
                className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-700 hover:bg-slate-200/70 border border-slate-200 bg-white transition-colors cursor-pointer"
              >
                {ui.cancel}
              </button>
              <button
                type="submit"
                className={`px-5 py-2.5 rounded-xl active:scale-95 text-xs font-black transition-all cursor-pointer flex items-center gap-1.5 border ${appTheme.settingsSaveBtn}`}
              >
                {editingId ? <Check size={16} className="stroke-[2.5]" /> : <Plus size={16} className="stroke-[3]" />}
                <span>{editingId ? rt.saveChangesBtn : rt.addReminderBtn}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {reminderToDelete && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="fixed inset-0 -z-10" onClick={() => setReminderToDelete(null)} />
          <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 text-center space-y-4 animate-in zoom-in-95 duration-150">
            <div className="w-14 h-14 rounded-2xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto shadow-2xs">
              <Trash2 size={26} className="stroke-[2.2]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                {rt.confirmDeleteTitle}
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 font-medium leading-relaxed">
                {rt.confirmDeleteMsg} <br />
                <strong className="text-slate-900 font-black break-words" dir="auto">
                  « {reminderToDelete.title} »
                </strong>{" "}
                ?
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setReminderToDelete(null)}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                {ui.cancel}
              </button>
              <button
                type="button"
                onClick={confirmDeleteReminder}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white text-xs font-black shadow-md shadow-rose-600/20 transition-all cursor-pointer flex items-center gap-1.5"
              >
                <Trash2 size={13} />
                <span>{ui.delete}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface ReminderAlertPopupProps {
  reminder: ClinicReminder | null;
  queueCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  onDismiss: () => void;
  onSnooze: (minutes: number) => void;
  lang?: Language;
}

export const ReminderAlertPopup: React.FC<ReminderAlertPopupProps> = ({
  reminder,
  queueCount,
  isMuted,
  onToggleMute,
  onDismiss,
  onSnooze,
  lang = "fr",
}) => {
  const ui = useMemo(() => getTranslation(lang).sharedUi, [lang]);
  const rt = ui.reminders;
  const isRtl = lang === "ar";

  return (
    <AnimatePresence>
      {reminder && (
        <div
          className="fixed inset-0 z-[9500] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          dir={isRtl ? "rtl" : "ltr"}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 24 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className="w-[94vw] max-w-3xl min-h-[48vh] max-h-[85vh] bg-white rounded-[2.25rem] shadow-[0_30px_90px_rgba(15,23,42,0.5)] border-4 border-amber-400 overflow-hidden flex flex-col justify-between"
          >
            {/* Bandeau supérieur animé */}
            <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 px-6 sm:px-8 py-5 text-white flex items-center justify-between gap-4 shrink-0">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center relative shrink-0">
                  <span className="absolute inset-0 rounded-2xl bg-white/35 animate-ping" />
                  <BellRing size={28} className="relative z-10 animate-bounce" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[11px] font-black uppercase tracking-widest bg-white/20 px-3 py-1 rounded-full border border-white/25">
                      {rt.alertBadge}
                    </span>
                    {queueCount > 0 && (
                      <span className="text-[11px] font-black bg-slate-950/30 px-2.5 py-1 rounded-full">
                        +{queueCount} {rt.queueMore}
                      </span>
                    )}
                  </div>
                  <p className="text-sm sm:text-base font-bold text-amber-50 mt-1.5 flex items-center gap-2">
                    <Calendar size={15} />
                    <span>{formatReminderDateLabel(reminder.date, ui)}</span>
                    <span>•</span>
                    <Clock size={15} />
                    <span className="font-mono font-black">{reminder.time}</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleMute}
                className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-white text-xs font-black flex items-center gap-2 transition-colors cursor-pointer shrink-0"
                title={isMuted ? rt.soundActive : rt.soundMuted}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} className="animate-pulse" />}
                <span className="hidden sm:inline">{isMuted ? rt.soundMuted : rt.soundActive}</span>
              </button>
            </div>

            {/* Corps central (taille confortable demi-écran) */}
            <div className="flex-1 px-6 sm:px-10 py-8 flex flex-col items-center justify-center text-center overflow-y-auto space-y-5 bg-gradient-to-b from-amber-50/40 to-white">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200 text-xs font-black uppercase tracking-wider">
                <AlarmClock size={15} />
                <span>{rt.alertDue}</span>
              </div>

              <h2 className="text-2xl sm:text-4xl font-black text-slate-900 tracking-tight leading-snug max-w-2xl break-words">
                {reminder.title}
              </h2>

              {reminder.notes && (
                <div className="w-full max-w-xl p-4 sm:p-5 rounded-2xl bg-slate-50 border border-slate-200 text-slate-700 text-sm sm:text-base font-semibold leading-relaxed whitespace-pre-wrap">
                  {reminder.notes}
                </div>
              )}
            </div>

            {/* Barre d'actions inférieure */}
            <div className="px-6 sm:px-8 py-5 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={() => onSnooze(5)}
                  className="flex-1 sm:flex-none px-4 py-3 rounded-2xl bg-white hover:bg-amber-50 text-slate-800 hover:text-amber-900 border border-slate-300 hover:border-amber-300 text-xs sm:text-sm font-black transition-all cursor-pointer active:scale-95"
                >
                  {rt.snooze5}
                </button>
                <button
                  type="button"
                  onClick={() => onSnooze(15)}
                  className="flex-1 sm:flex-none px-4 py-3 rounded-2xl bg-white hover:bg-amber-50 text-slate-800 hover:text-amber-900 border border-slate-300 hover:border-amber-300 text-xs sm:text-sm font-black transition-all cursor-pointer active:scale-95"
                >
                  {rt.snooze15}
                </button>
              </div>

              <button
                type="button"
                onClick={onDismiss}
                className="px-7 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black shadow-lg shadow-emerald-600/25 flex items-center justify-center gap-2.5 transition-all cursor-pointer active:scale-95"
              >
                <CheckCircle2 size={20} />
                <span>{rt.dismiss}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default RemindersModal;
