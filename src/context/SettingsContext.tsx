import React, { createContext, useContext, useState, useEffect } from 'react';
import { DEFAULT_CURRENCY_CODE, getCurrencySymbol } from '../lib/currencies';

export interface MotifRingColors {
  extraction: string;
  soin: string;
  parodontologie: string;
  orthodontie: string;
  protheseImplant: string;
  visite: string;
}

export const DEFAULT_MOTIF_RING_COLORS: MotifRingColors = {
  extraction: '#ef4444',
  soin: '#3b82f6',
  parodontologie: '#10b981',
  orthodontie: '#eab308',
  protheseImplant: '#000000',
  visite: '#6b7280',
};

export interface MotifSpecialtyItem {
  id: string;
  label: string;
  color: string;
}

export interface MotifOptionItem {
  id: string;
  label: string;
  specialtyId: string;
}

export const DEFAULT_MOTIF_SPECIALTIES: MotifSpecialtyItem[] = [
  { id: 'visite', label: 'Consultation / Visite', color: DEFAULT_MOTIF_RING_COLORS.visite },
  { id: 'soin', label: 'Soins dentaires', color: DEFAULT_MOTIF_RING_COLORS.soin },
  { id: 'extraction', label: 'Chirurgie / Extraction', color: DEFAULT_MOTIF_RING_COLORS.extraction },
  { id: 'parodontologie', label: 'Parodontologie', color: DEFAULT_MOTIF_RING_COLORS.parodontologie },
  { id: 'orthodontie', label: 'Orthodontie (ODF)', color: DEFAULT_MOTIF_RING_COLORS.orthodontie },
  { id: 'protheseImplant', label: 'Prothèse & Implant', color: DEFAULT_MOTIF_RING_COLORS.protheseImplant },
];

export const DEFAULT_MOTIF_OPTIONS: MotifOptionItem[] = [
  { id: 'motif-consultation', label: 'Consultation', specialtyId: 'visite' },
  { id: 'motif-controle', label: 'Contrôle', specialtyId: 'visite' },
  { id: 'motif-radio', label: 'Radio', specialtyId: 'visite' },
  { id: 'motif-soin', label: 'Soin', specialtyId: 'soin' },
  { id: 'motif-obturation', label: 'Obturation', specialtyId: 'soin' },
  { id: 'motif-blanchiment', label: 'Blanchiment', specialtyId: 'soin' },
  { id: 'motif-extraction', label: 'Extraction', specialtyId: 'extraction' },
  { id: 'motif-chirurgie', label: 'Chirurgie', specialtyId: 'extraction' },
  { id: 'motif-urgence', label: 'Urgence', specialtyId: 'extraction' },
  { id: 'motif-detartrage', label: 'Détartrage', specialtyId: 'parodontologie' },
  { id: 'motif-parodontologie', label: 'Parodontologie', specialtyId: 'parodontologie' },
  { id: 'motif-odf', label: 'ODF', specialtyId: 'orthodontie' },
  { id: 'motif-prothese', label: 'Prothèse', specialtyId: 'protheseImplant' },
  { id: 'motif-implantologie', label: 'Implantologie', specialtyId: 'protheseImplant' },
];

export const MOTIF_RING_MATCHERS: Array<{ key: keyof MotifRingColors; pattern: RegExp }> = [
  { key: 'extraction', pattern: /\bextraction\b|\bavulsion\b|\bchirurgie\b|\burgence\b|\bdouleur\b|خلع|نزع/ },
  { key: 'parodontologie', pattern: /parodont|detartrage|surfacage|gingiv|لثة/ },
  { key: 'orthodontie', pattern: /orthodont|\bodf\b|multi-attaches|bagues|aligneur|تقويم/ },
  { key: 'protheseImplant', pattern: /prothes|implant|couronne|bridge|stellite|facette|تركيبة|زراعة/ },
  { key: 'soin', pattern: /\bsoin|\bcarie|composite|obturation|endo|devitalisation|pulpite|blanchiment|علاج/ },
  { key: 'visite', pattern: /\bvisite\b|\bconsultation\b|\bcontrole\b|\bbilan\b|\bradio\b|فحص|كشف/ },
];

export const normalizeMotifText = (value?: string | null): string =>
  (value || '')
    .toString()
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export const getConfiguredMotifSpecialties = (settings?: any): MotifSpecialtyItem[] => {
  const ringColors: Record<string, string> = {
    ...DEFAULT_MOTIF_RING_COLORS,
    ...(settings?.interfaceConfig?.waitingRoom?.motifRingColors || {}),
  };
  const saved = settings?.interfaceConfig?.waitingRoom?.motifSpecialties;
  if (Array.isArray(saved) && saved.length > 0) {
    return saved
      .filter((item: any) => item && typeof item.label === 'string' && item.label.trim())
      .map((item: any, idx: number) => {
        const id = String(item.id || `spec-${idx}`);
        const color = String(item.color || ringColors[id] || '#3b82f6').trim();
        return {
          id,
          label: item.label.trim(),
          color,
        };
      });
  }
  return DEFAULT_MOTIF_SPECIALTIES.map((spec) => ({
    ...spec,
    color: ringColors[spec.id] || spec.color,
  }));
};

export const getConfiguredMotifOptions = (settings?: any): MotifOptionItem[] => {
  const specialties = getConfiguredMotifSpecialties(settings);
  const fallbackSpecId = specialties[0]?.id || 'visite';
  const validSpecIds = new Set(specialties.map((s) => s.id));
  const saved = settings?.interfaceConfig?.waitingRoom?.motifOptions;
  if (Array.isArray(saved)) {
    return saved
      .filter((item: any) => item && typeof item.label === 'string' && item.label.trim())
      .map((item: any, idx: number) => ({
        id: String(item.id || `motif-${idx}`),
        label: item.label.trim(),
        specialtyId: validSpecIds.has(String(item.specialtyId))
          ? String(item.specialtyId)
          : fallbackSpecId,
      }));
  }
  return DEFAULT_MOTIF_OPTIONS.map((opt) => ({
    ...opt,
    specialtyId: validSpecIds.has(opt.specialtyId) ? opt.specialtyId : fallbackSpecId,
  }));
};

export const resolveMotifSpecialtyAndColor = (
  reason?: string | null,
  settings?: any
): { specialty?: MotifSpecialtyItem; color: string | null } => {
  const normReason = normalizeMotifText(reason);
  if (!normReason) return { color: null };

  const specialties = getConfiguredMotifSpecialties(settings);
  const options = getConfiguredMotifOptions(settings);
  const specMap = new Map(specialties.map((s) => [s.id, s]));

  // 1. Exact configured motif match
  const exactOpt = options.find((o) => normalizeMotifText(o.label) === normReason);
  if (exactOpt) {
    const spec = specMap.get(exactOpt.specialtyId);
    if (spec) return { specialty: spec, color: spec.color };
  }

  // 2. Partial configured motif match (e.g., composed strings from Prochain RDV or notes)
  let bestPartialOpt: MotifOptionItem | null = null;
  let bestPartialIdx = Number.POSITIVE_INFINITY;
  let bestPartialLen = -1;
  for (const o of options) {
    const normOpt = normalizeMotifText(o.label);
    if (normOpt.length < 2) continue;
    const matchIdx = normReason.indexOf(normOpt);
    if (matchIdx !== -1) {
      if (matchIdx < bestPartialIdx || (matchIdx === bestPartialIdx && normOpt.length > bestPartialLen)) {
        bestPartialOpt = o;
        bestPartialIdx = matchIdx;
        bestPartialLen = normOpt.length;
      }
    }
  }
  if (bestPartialOpt) {
    const spec = specMap.get(bestPartialOpt.specialtyId);
    if (spec) return { specialty: spec, color: spec.color };
  }

  // 3. Direct specialty label match
  const specLabelMatch = specialties.find((s) => normalizeMotifText(s.label) === normReason);
  if (specLabelMatch) {
    return { specialty: specLabelMatch, color: specLabelMatch.color };
  }

  // 4. Regex fallback matched to specialty or motifRingColors
  const ringColors: MotifRingColors = {
    ...DEFAULT_MOTIF_RING_COLORS,
    ...(settings?.interfaceConfig?.waitingRoom?.motifRingColors || {}),
  };
  for (const { key, pattern } of MOTIF_RING_MATCHERS) {
    if (pattern.test(normReason)) {
      const spec = specMap.get(key);
      return {
        specialty: spec,
        color: spec?.color || ringColors[key] || DEFAULT_MOTIF_RING_COLORS[key],
      };
    }
  }

  return { color: null };
};

export const getReadableContrastText = (hexColor?: string | null): string => {
  const hex = (hexColor || '').replace('#', '').trim();
  if (hex.length !== 6) return '#ffffff';
  const r = parseInt(hex.slice(0, 2), 16);
  const g = parseInt(hex.slice(2, 4), 16);
  const b = parseInt(hex.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return '#ffffff';
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.64 ? '#0f172a' : '#ffffff';
};

export type QuranButtonPosition = 'header' | 'bottom' | 'hidden';
export type AppColorTheme =
  | 'blue'
  | 'pink'
  | 'gray'
  | 'emerald'
  | 'purple'
  | 'ocean'
  | 'amber'
  | 'burgundy'
  | 'fjord_gold'
  | 'terracotta_sage'
  | 'indigo_coral'
  | 'espresso_mint';

export const DEFAULT_APP_COLOR_THEME: AppColorTheme = 'ocean';

export const THEME_PRIMARY_HEX: Record<AppColorTheme, string> = {
  ocean: '#0e7490',
  blue: '#2563eb',
  pink: '#db2777',
  gray: '#334155',
  emerald: '#0f766e',
  purple: '#5b21b6',
  amber: '#b45309',
  burgundy: '#881337',
  fjord_gold: '#0f766e',
  terracotta_sage: '#c2410c',
  indigo_coral: '#4338ca',
  espresso_mint: '#059669',
};

export const getThemePrimaryHex = (theme: AppColorTheme): string =>
  THEME_PRIMARY_HEX[theme] || THEME_PRIMARY_HEX[DEFAULT_APP_COLOR_THEME];

export const normalizeAppColorTheme = (_val: unknown): AppColorTheme => {
  return DEFAULT_APP_COLOR_THEME;
};

export interface AppThemePalette {
  headerBg: string;
  headerWrapperBg: string;
  rolledBgHex: string;
  pageBgHex: string;
  pageOuterHex: string;
  pageBgClass: string;
  headerActionGrad: string;
  menuBtnGrad: string;
  quranBtnGrad: string;
  winCtrlGrad: string;
  nurseAddGrad: string;
  intercomGrad: string;
  intercomActiveGrad: string;
  ringOffset: string;
  navLabelActive: string;
  navLabelIdle: string;
  searchInputClass: string;
  sidebarLangActive: string;
  filterBarBgHex: string;
  filterBarBgClass: string;
  tableHeadBgClass: string;
  tableHeadBorderClass: string;
  mobileNotchBg: string;
  modalHeaderGrad: string;
  modalSubText: string;
  settingsBgClass: string;
  settingsPanelBgClass: string;
  settingsHeaderBg: string;
  settingsIconBg: string;
  settingsBadge: string;
  settingsSaveBtn: string;
  waitingDotActive: string;
  waitingTabActive: string;
  waitingPhoneActive: string;
  waitingGearHex: string;
  waitingGearClass: string;
  historySummaryBgHex: string;
  historySummaryBgClass: string;
  historyReqGrad: string;
  historyReqLabel: string;
  historyReqValueText: string;
  historyReqCurrText: string;
  nurseModalHeaderBg: string;
  odontogramDetailHeaderBg: string;
  odontogramDetailText: string;
  odontogramDetailPlus: string;
  odontogramDetailBackBtn: string;
}

export const APP_THEME_PALETTES: Record<AppColorTheme, AppThemePalette> = {
  blue: {
    headerBg: 'bg-[#1e3271]',
    headerWrapperBg: 'bg-blue-800 border-b-blue-900 shadow-blue-900/10',
    rolledBgHex: '#1e40af',
    pageBgHex: '#e4e8f9',
    pageOuterHex: '#f8fafc',
    pageBgClass: 'bg-[#e4e8f9]',
    headerActionGrad: 'from-[#2563eb] to-[#1d4ed8] hover:from-[#3b82f6] hover:to-[#2563eb]',
    menuBtnGrad: 'bg-gradient-to-br from-blue-500 to-blue-700 hover:from-blue-400 hover:to-blue-600',
    quranBtnGrad: 'bg-gradient-to-br from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600 border-white/25 text-white',
    winCtrlGrad: 'from-blue-600 to-indigo-700 hover:from-blue-500 hover:to-indigo-600',
    nurseAddGrad: 'bg-gradient-to-br from-blue-400 to-blue-600',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#2563eb] to-[#1d4ed8] hover:from-[#3b82f6] hover:to-[#2563eb] border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-cyan-500 to-blue-600 ring-2 ring-cyan-300 border-white/40 text-white',
    ringOffset: 'ring-offset-blue-800',
    navLabelActive: 'text-blue-300',
    navLabelIdle: 'text-white/70',
    searchInputClass: 'bg-[#0f3de0] border-white/20 text-white placeholder:text-white/50 focus:bg-[#0d35c4] focus:border-white/35 shadow-inner',
    sidebarLangActive: 'bg-blue-600 text-white shadow-xs',
    filterBarBgHex: '#c4cce4',
    filterBarBgClass: 'bg-[#c4cce4]',
    tableHeadBgClass: 'bg-[#1e3271]',
    tableHeadBorderClass: 'border-blue-500',
    mobileNotchBg: 'bg-blue-800',
    modalHeaderGrad: 'from-blue-600 to-indigo-700',
    modalSubText: 'text-blue-100',
    settingsBgClass: 'bg-[#b7dbf3]',
    settingsPanelBgClass: 'bg-[#99cde7]',
    settingsHeaderBg: 'bg-[#1e3271]',
    settingsIconBg: 'bg-blue-600',
    settingsBadge: 'bg-blue-600/10 text-blue-700 border-blue-200/80',
    settingsSaveBtn: 'bg-blue-600 hover:bg-blue-700 text-white border-blue-600 shadow-md shadow-blue-600/25 ring-2 ring-blue-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-blue-600',
    waitingTabActive: 'bg-blue-600 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-blue-600 border-blue-600 text-white shadow-sm',
    waitingGearHex: '#0925b4',
    waitingGearClass: 'bg-[#0925b4] hover:bg-[#071d8f] border-[#0925b4]',
    historySummaryBgHex: '#e0f1ff',
    historySummaryBgClass: 'bg-[#e0f1ff]',
    historyReqGrad: 'from-blue-600 to-indigo-600 shadow-blue-500/20 border-blue-400/30',
    historyReqLabel: 'text-blue-100',
    historyReqValueText: 'text-blue-950',
    historyReqCurrText: 'text-blue-600',
    nurseModalHeaderBg: 'bg-blue-800',
    odontogramDetailHeaderBg: 'bg-[#e4e8f9] border-slate-700/70',
    odontogramDetailText: 'text-[#1e3a8a]',
    odontogramDetailPlus: 'text-blue-600',
    odontogramDetailBackBtn: 'bg-[#092095] hover:bg-[#071a7a] border-red-400/60',
  },
  pink: {
    headerBg: 'bg-[#f472b6]',
    headerWrapperBg: 'bg-[#f472b6] border-b-pink-500 shadow-pink-900/10',
    rolledBgHex: '#db2777',
    pageBgHex: '#fcebf2',
    pageOuterHex: '#fdf2f6',
    pageBgClass: 'bg-[#fcebf2]',
    headerActionGrad: 'from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500',
    menuBtnGrad: 'bg-gradient-to-br from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500',
    quranBtnGrad: 'bg-gradient-to-br from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 border-white/25 text-white',
    winCtrlGrad: 'from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500',
    nurseAddGrad: 'bg-gradient-to-br from-pink-500 to-rose-600',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-pink-500 to-rose-600 hover:from-pink-400 hover:to-rose-500 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-pink-500 to-rose-600 ring-2 ring-pink-300 border-white/40 text-white',
    ringOffset: 'ring-offset-pink-500',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/90',
    searchInputClass: 'bg-rose-950/30 border-white/30 text-white placeholder:text-white/75 focus:bg-rose-950/45 focus:border-white/50 shadow-inner',
    sidebarLangActive: 'bg-pink-600 text-white shadow-xs',
    filterBarBgHex: '#fbcfe8',
    filterBarBgClass: 'bg-[#fbcfe8]',
    tableHeadBgClass: 'bg-[#db2777]',
    tableHeadBorderClass: 'border-pink-400',
    mobileNotchBg: 'bg-pink-500',
    modalHeaderGrad: 'from-[#ec4899] to-[#db2777]',
    modalSubText: 'text-pink-100',
    settingsBgClass: 'bg-[#fcebf2]',
    settingsPanelBgClass: 'bg-[#f5b8d5]',
    settingsHeaderBg: 'bg-[#f472b6]',
    settingsIconBg: 'bg-pink-600',
    settingsBadge: 'bg-pink-500/10 text-pink-600 border-pink-200/80',
    settingsSaveBtn: 'bg-pink-600 hover:bg-pink-700 text-white border-pink-600 shadow-md shadow-pink-600/25 ring-2 ring-pink-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-pink-500',
    waitingTabActive: 'bg-pink-500 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-pink-500 border-pink-500 text-white shadow-sm',
    waitingGearHex: '#db2777',
    waitingGearClass: 'bg-[#db2777] hover:bg-[#be185d] border-[#db2777]',
    historySummaryBgHex: '#fce7f3',
    historySummaryBgClass: 'bg-[#fce7f3]',
    historyReqGrad: 'from-pink-500 to-rose-600 shadow-pink-500/20 border-pink-400/30',
    historyReqLabel: 'text-pink-100',
    historyReqValueText: 'text-pink-950',
    historyReqCurrText: 'text-pink-600',
    nurseModalHeaderBg: 'bg-[#ec4899]',
    odontogramDetailHeaderBg: 'bg-[#fcebf2] border-pink-300/80',
    odontogramDetailText: 'text-[#9d174d]',
    odontogramDetailPlus: 'text-pink-600',
    odontogramDetailBackBtn: 'bg-[#db2777] hover:bg-[#be185d] border-pink-300/60',
  },
  gray: {
    headerBg: 'bg-[#334155]',
    headerWrapperBg: 'bg-[#334155] border-b-slate-700 shadow-slate-900/15',
    rolledBgHex: '#1e293b',
    pageBgHex: '#e5e7eb',
    pageOuterHex: '#f1f5f9',
    pageBgClass: 'bg-[#e5e7eb]',
    headerActionGrad: 'from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600',
    menuBtnGrad: 'bg-gradient-to-br from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600',
    quranBtnGrad: 'bg-gradient-to-br from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600 border-white/25 text-white',
    winCtrlGrad: 'from-slate-500 to-slate-700 hover:from-slate-400 hover:to-slate-600',
    nurseAddGrad: 'bg-gradient-to-br from-slate-500 to-slate-700',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-slate-600 to-slate-800 hover:from-slate-500 hover:to-slate-700 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-slate-500 to-slate-700 ring-2 ring-slate-300 border-white/40 text-white',
    ringOffset: 'ring-offset-slate-700',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/85',
    searchInputClass: 'bg-slate-900/40 border-white/25 text-white placeholder:text-white/65 focus:bg-slate-900/55 focus:border-white/45 shadow-inner',
    sidebarLangActive: 'bg-slate-700 text-white shadow-xs',
    filterBarBgHex: '#cbd5e1',
    filterBarBgClass: 'bg-[#cbd5e1]',
    tableHeadBgClass: 'bg-[#334155]',
    tableHeadBorderClass: 'border-slate-500',
    mobileNotchBg: 'bg-slate-700',
    modalHeaderGrad: 'from-slate-600 to-slate-800',
    modalSubText: 'text-slate-200',
    settingsBgClass: 'bg-[#e5e7eb]',
    settingsPanelBgClass: 'bg-[#cbd5e1]',
    settingsHeaderBg: 'bg-[#334155]',
    settingsIconBg: 'bg-slate-600',
    settingsBadge: 'bg-slate-600/10 text-slate-700 border-slate-300',
    settingsSaveBtn: 'bg-slate-700 hover:bg-slate-800 text-white border-slate-700 shadow-md shadow-slate-700/25 ring-2 ring-slate-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-slate-700',
    waitingTabActive: 'bg-slate-700 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-slate-700 border-slate-700 text-white shadow-sm',
    waitingGearHex: '#334155',
    waitingGearClass: 'bg-[#334155] hover:bg-[#1e293b] border-[#334155]',
    historySummaryBgHex: '#e2e8f0',
    historySummaryBgClass: 'bg-[#e2e8f0]',
    historyReqGrad: 'from-slate-600 to-slate-700 shadow-slate-500/20 border-slate-400/30',
    historyReqLabel: 'text-slate-200',
    historyReqValueText: 'text-slate-900',
    historyReqCurrText: 'text-slate-600',
    nurseModalHeaderBg: 'bg-slate-700',
    odontogramDetailHeaderBg: 'bg-[#e5e7eb] border-slate-400/80',
    odontogramDetailText: 'text-slate-800',
    odontogramDetailPlus: 'text-slate-700',
    odontogramDetailBackBtn: 'bg-[#334155] hover:bg-[#1e293b] border-slate-400/60',
  },
  emerald: {
    headerBg: 'bg-[#0f766e]',
    headerWrapperBg: 'bg-[#0f766e] border-b-teal-900 shadow-teal-900/15',
    rolledBgHex: '#065f46',
    pageBgHex: '#e6f4ef',
    pageOuterHex: '#ecfdf5',
    pageBgClass: 'bg-[#e6f4ef]',
    headerActionGrad: 'from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600',
    menuBtnGrad: 'bg-gradient-to-br from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600',
    quranBtnGrad: 'bg-gradient-to-br from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600 border-white/25 text-white',
    winCtrlGrad: 'from-emerald-500 to-teal-700 hover:from-emerald-400 hover:to-teal-600',
    nurseAddGrad: 'bg-gradient-to-br from-emerald-500 to-teal-700',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-emerald-600 to-teal-700 hover:from-emerald-500 hover:to-teal-600 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-emerald-500 to-teal-600 ring-2 ring-emerald-300 border-white/40 text-white',
    ringOffset: 'ring-offset-teal-700',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/90',
    searchInputClass: 'bg-teal-950/30 border-white/25 text-white placeholder:text-white/70 focus:bg-teal-950/45 focus:border-white/45 shadow-inner',
    sidebarLangActive: 'bg-emerald-600 text-white shadow-xs',
    filterBarBgHex: '#bce3d6',
    filterBarBgClass: 'bg-[#bce3d6]',
    tableHeadBgClass: 'bg-[#0f766e]',
    tableHeadBorderClass: 'border-emerald-500',
    mobileNotchBg: 'bg-teal-700',
    modalHeaderGrad: 'from-emerald-600 to-teal-700',
    modalSubText: 'text-emerald-100',
    settingsBgClass: 'bg-[#e6f4ef]',
    settingsPanelBgClass: 'bg-[#9ad8c6]',
    settingsHeaderBg: 'bg-[#0f766e]',
    settingsIconBg: 'bg-emerald-600',
    settingsBadge: 'bg-emerald-600/10 text-emerald-700 border-emerald-200/80',
    settingsSaveBtn: 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600 shadow-md shadow-emerald-600/25 ring-2 ring-emerald-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-emerald-600',
    waitingTabActive: 'bg-emerald-600 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-emerald-600 border-emerald-600 text-white shadow-sm',
    waitingGearHex: '#0f766e',
    waitingGearClass: 'bg-[#0f766e] hover:bg-[#0d5f59] border-[#0f766e]',
    historySummaryBgHex: '#e0f2ec',
    historySummaryBgClass: 'bg-[#e0f2ec]',
    historyReqGrad: 'from-emerald-600 to-teal-700 shadow-emerald-500/20 border-emerald-400/30',
    historyReqLabel: 'text-emerald-100',
    historyReqValueText: 'text-emerald-950',
    historyReqCurrText: 'text-emerald-600',
    nurseModalHeaderBg: 'bg-teal-700',
    odontogramDetailHeaderBg: 'bg-[#e6f4ef] border-emerald-300/80',
    odontogramDetailText: 'text-emerald-900',
    odontogramDetailPlus: 'text-emerald-600',
    odontogramDetailBackBtn: 'bg-[#0f766e] hover:bg-[#0d5f59] border-emerald-400/60',
  },
  purple: {
    headerBg: 'bg-[#5b21b6]',
    headerWrapperBg: 'bg-[#5b21b6] border-b-purple-900 shadow-purple-900/15',
    rolledBgHex: '#4c1d95',
    pageBgHex: '#efe9fc',
    pageOuterHex: '#f5f3ff',
    pageBgClass: 'bg-[#efe9fc]',
    headerActionGrad: 'from-violet-500 to-purple-700 hover:from-violet-400 hover:to-purple-600',
    menuBtnGrad: 'bg-gradient-to-br from-violet-500 to-purple-700 hover:from-violet-400 hover:to-purple-600',
    quranBtnGrad: 'bg-gradient-to-br from-violet-500 to-purple-700 hover:from-violet-400 hover:to-purple-600 border-white/25 text-white',
    winCtrlGrad: 'from-violet-500 to-purple-700 hover:from-violet-400 hover:to-purple-600',
    nurseAddGrad: 'bg-gradient-to-br from-violet-500 to-purple-700',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-violet-600 to-purple-800 hover:from-violet-500 hover:to-purple-700 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-violet-500 to-purple-700 ring-2 ring-violet-300 border-white/40 text-white',
    ringOffset: 'ring-offset-purple-700',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/90',
    searchInputClass: 'bg-purple-950/35 border-white/25 text-white placeholder:text-white/70 focus:bg-purple-950/50 focus:border-white/45 shadow-inner',
    sidebarLangActive: 'bg-violet-600 text-white shadow-xs',
    filterBarBgHex: '#ddd6fe',
    filterBarBgClass: 'bg-[#ddd6fe]',
    tableHeadBgClass: 'bg-[#5b21b6]',
    tableHeadBorderClass: 'border-violet-400',
    mobileNotchBg: 'bg-violet-700',
    modalHeaderGrad: 'from-violet-600 to-purple-800',
    modalSubText: 'text-violet-100',
    settingsBgClass: 'bg-[#efe9fc]',
    settingsPanelBgClass: 'bg-[#c6b8f5]',
    settingsHeaderBg: 'bg-[#5b21b6]',
    settingsIconBg: 'bg-violet-600',
    settingsBadge: 'bg-violet-600/10 text-violet-700 border-violet-200/80',
    settingsSaveBtn: 'bg-violet-600 hover:bg-violet-700 text-white border-violet-600 shadow-md shadow-violet-600/25 ring-2 ring-violet-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-violet-600',
    waitingTabActive: 'bg-violet-600 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-violet-600 border-violet-600 text-white shadow-sm',
    waitingGearHex: '#5b21b6',
    waitingGearClass: 'bg-[#5b21b6] hover:bg-[#4c1d95] border-[#5b21b6]',
    historySummaryBgHex: '#ede9fe',
    historySummaryBgClass: 'bg-[#ede9fe]',
    historyReqGrad: 'from-violet-600 to-purple-700 shadow-violet-500/20 border-violet-400/30',
    historyReqLabel: 'text-violet-100',
    historyReqValueText: 'text-violet-950',
    historyReqCurrText: 'text-violet-600',
    nurseModalHeaderBg: 'bg-violet-800',
    odontogramDetailHeaderBg: 'bg-[#efe9fc] border-violet-300/80',
    odontogramDetailText: 'text-violet-900',
    odontogramDetailPlus: 'text-violet-600',
    odontogramDetailBackBtn: 'bg-[#5b21b6] hover:bg-[#4c1d95] border-violet-400/60',
  },
  ocean: {
    headerBg: 'bg-gradient-to-r from-[#234d66] via-[#2c5d79] to-[#234d66]',
    headerWrapperBg: 'bg-[#234d66] border-b-[#1a394c] shadow-slate-900/15',
    rolledBgHex: '#234d66',
    pageBgHex: '#dde7f0',
    pageOuterHex: '#e2eaf2',
    pageBgClass: 'bg-gradient-to-br from-[#d3dfe9] via-[#e2eaf2] to-[#ccd9e6]',
    headerActionGrad: 'from-[#357fa9] to-[#2a6282] hover:from-[#3d8cb8] hover:to-[#307094]',
    menuBtnGrad: 'bg-gradient-to-br from-[#357fa9] to-[#2a6282] hover:from-[#3d8cb8] hover:to-[#307094]',
    quranBtnGrad: 'bg-gradient-to-br from-[#357fa9] to-[#2a6282] hover:from-[#3d8cb8] hover:to-[#307094] border-white/20 text-white',
    winCtrlGrad: 'from-[#357fa9] to-[#2a6282] hover:from-[#3d8cb8] hover:to-[#307094]',
    nurseAddGrad: 'bg-gradient-to-br from-[#357fa9] to-[#2a6282]',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#357fa9] to-[#2a6282] hover:from-[#3d8cb8] hover:to-[#307094] border-white/20 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-[#308bbe] to-[#266b91] ring-2 ring-[#7cc4e8] border-white/35 text-white',
    ringOffset: 'ring-offset-[#234d66]',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-slate-100/90',
    searchInputClass: 'bg-[#1a394c]/55 border-white/20 text-white placeholder:text-slate-200/75 focus:bg-[#163142]/70 focus:border-[#6eb6de]/70 shadow-inner',
    sidebarLangActive: 'bg-[#308bbe] text-white shadow-xs',
    filterBarBgHex: '#bae6fd',
    filterBarBgClass: 'bg-[#bae6fd]',
    tableHeadBgClass: 'bg-[#0e7490]',
    tableHeadBorderClass: 'border-cyan-400',
    mobileNotchBg: 'bg-[#234d66]',
    modalHeaderGrad: 'from-cyan-600 to-sky-700',
    modalSubText: 'text-cyan-100',
    settingsBgClass: 'bg-[#e4f4f8]',
    settingsPanelBgClass: 'bg-[#97d6ea]',
    settingsHeaderBg: 'bg-[#0e7490]',
    settingsIconBg: 'bg-cyan-600',
    settingsBadge: 'bg-cyan-600/10 text-cyan-700 border-cyan-200/80',
    settingsSaveBtn: 'bg-cyan-600 hover:bg-cyan-700 text-white border-cyan-600 shadow-md shadow-cyan-600/25 ring-2 ring-cyan-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-cyan-600',
    waitingTabActive: 'bg-cyan-600 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-cyan-600 border-cyan-600 text-white shadow-sm',
    waitingGearHex: '#0e7490',
    waitingGearClass: 'bg-[#0e7490] hover:bg-[#155e75] border-[#0e7490]',
    historySummaryBgHex: '#e0f2fe',
    historySummaryBgClass: 'bg-[#e0f2fe]',
    historyReqGrad: 'from-cyan-600 to-sky-700 shadow-cyan-500/20 border-cyan-400/30',
    historyReqLabel: 'text-cyan-100',
    historyReqValueText: 'text-cyan-950',
    historyReqCurrText: 'text-cyan-600',
    nurseModalHeaderBg: 'bg-cyan-700',
    odontogramDetailHeaderBg: 'bg-[#d9e4ee]/95 backdrop-blur-md border-slate-300/80',
    odontogramDetailText: 'text-[#0e4f63]',
    odontogramDetailPlus: 'text-[#0e7490]',
    odontogramDetailBackBtn: 'bg-[#3d6073] hover:bg-[#314e5e] border-[#2e4959]/70',
  },
  amber: {
    headerBg: 'bg-[#b45309]',
    headerWrapperBg: 'bg-[#b45309] border-b-amber-900 shadow-amber-900/15',
    rolledBgHex: '#92400e',
    pageBgHex: '#fbf2e0',
    pageOuterHex: '#fffbeb',
    pageBgClass: 'bg-[#fbf2e0]',
    headerActionGrad: 'from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500',
    menuBtnGrad: 'bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500',
    quranBtnGrad: 'bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 border-white/25 text-white',
    winCtrlGrad: 'from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500',
    nurseAddGrad: 'bg-gradient-to-br from-amber-500 to-orange-600',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-amber-500 to-orange-600 ring-2 ring-amber-300 border-white/40 text-white',
    ringOffset: 'ring-offset-amber-700',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/90',
    searchInputClass: 'bg-amber-950/30 border-white/25 text-white placeholder:text-white/75 focus:bg-amber-950/45 focus:border-white/45 shadow-inner',
    sidebarLangActive: 'bg-amber-600 text-white shadow-xs',
    filterBarBgHex: '#fde68a',
    filterBarBgClass: 'bg-[#fde68a]',
    tableHeadBgClass: 'bg-[#b45309]',
    tableHeadBorderClass: 'border-amber-400',
    mobileNotchBg: 'bg-amber-600',
    modalHeaderGrad: 'from-amber-600 to-orange-700',
    modalSubText: 'text-amber-100',
    settingsBgClass: 'bg-[#fbf2e0]',
    settingsPanelBgClass: 'bg-[#f5cf8e]',
    settingsHeaderBg: 'bg-[#b45309]',
    settingsIconBg: 'bg-amber-600',
    settingsBadge: 'bg-amber-600/10 text-amber-700 border-amber-200/80',
    settingsSaveBtn: 'bg-amber-600 hover:bg-amber-700 text-white border-amber-600 shadow-md shadow-amber-600/25 ring-2 ring-amber-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-amber-600',
    waitingTabActive: 'bg-amber-600 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-amber-600 border-amber-600 text-white shadow-sm',
    waitingGearHex: '#b45309',
    waitingGearClass: 'bg-[#b45309] hover:bg-[#92400e] border-[#b45309]',
    historySummaryBgHex: '#fef3c7',
    historySummaryBgClass: 'bg-[#fef3c7]',
    historyReqGrad: 'from-amber-500 to-orange-600 shadow-amber-500/20 border-amber-400/30',
    historyReqLabel: 'text-amber-100',
    historyReqValueText: 'text-amber-950',
    historyReqCurrText: 'text-amber-600',
    nurseModalHeaderBg: 'bg-amber-700',
    odontogramDetailHeaderBg: 'bg-[#fbf2e0] border-amber-300/80',
    odontogramDetailText: 'text-amber-900',
    odontogramDetailPlus: 'text-amber-600',
    odontogramDetailBackBtn: 'bg-[#b45309] hover:bg-[#92400e] border-amber-400/60',
  },
  burgundy: {
    headerBg: 'bg-[#881337]',
    headerWrapperBg: 'bg-[#881337] border-b-rose-950 shadow-rose-950/15',
    rolledBgHex: '#4c0519',
    pageBgHex: '#fae8ed',
    pageOuterHex: '#fff1f2',
    pageBgClass: 'bg-[#fae8ed]',
    headerActionGrad: 'from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700',
    menuBtnGrad: 'bg-gradient-to-br from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700',
    quranBtnGrad: 'bg-gradient-to-br from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700 border-white/25 text-white',
    winCtrlGrad: 'from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700',
    nurseAddGrad: 'bg-gradient-to-br from-rose-600 to-red-800',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-rose-600 to-red-800 hover:from-rose-500 hover:to-red-700 border-white/25 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-rose-600 to-red-800 ring-2 ring-rose-300 border-white/40 text-white',
    ringOffset: 'ring-offset-rose-800',
    navLabelActive: 'text-white',
    navLabelIdle: 'text-white/90',
    searchInputClass: 'bg-rose-950/40 border-white/25 text-white placeholder:text-white/70 focus:bg-rose-950/55 focus:border-white/45 shadow-inner',
    sidebarLangActive: 'bg-rose-700 text-white shadow-xs',
    filterBarBgHex: '#fecdd3',
    filterBarBgClass: 'bg-[#fecdd3]',
    tableHeadBgClass: 'bg-[#881337]',
    tableHeadBorderClass: 'border-rose-400',
    mobileNotchBg: 'bg-rose-800',
    modalHeaderGrad: 'from-rose-700 to-red-900',
    modalSubText: 'text-rose-100',
    settingsBgClass: 'bg-[#fae8ed]',
    settingsPanelBgClass: 'bg-[#eab0be]',
    settingsHeaderBg: 'bg-[#881337]',
    settingsIconBg: 'bg-rose-700',
    settingsBadge: 'bg-rose-700/10 text-rose-800 border-rose-200/80',
    settingsSaveBtn: 'bg-rose-700 hover:bg-rose-800 text-white border-rose-700 shadow-md shadow-rose-700/25 ring-2 ring-rose-500/20 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-rose-700',
    waitingTabActive: 'bg-rose-700 text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-rose-700 border-rose-700 text-white shadow-sm',
    waitingGearHex: '#881337',
    waitingGearClass: 'bg-[#881337] hover:bg-[#4c0519] border-[#881337]',
    historySummaryBgHex: '#ffe4e6',
    historySummaryBgClass: 'bg-[#ffe4e6]',
    historyReqGrad: 'from-rose-700 to-red-800 shadow-rose-500/20 border-rose-400/30',
    historyReqLabel: 'text-rose-100',
    historyReqValueText: 'text-rose-950',
    historyReqCurrText: 'text-rose-700',
    nurseModalHeaderBg: 'bg-rose-800',
    odontogramDetailHeaderBg: 'bg-[#fae8ed] border-rose-300/80',
    odontogramDetailText: 'text-rose-950',
    odontogramDetailPlus: 'text-rose-700',
    odontogramDetailBackBtn: 'bg-[#881337] hover:bg-[#4c0519] border-rose-400/60',
  },
  fjord_gold: {
    headerBg: 'bg-gradient-to-r from-[#102a43] via-[#134e4a] to-[#0f766e]',
    headerWrapperBg: 'bg-[#102a43] border-b-teal-900 shadow-teal-950/20',
    rolledBgHex: '#102a43',
    pageBgHex: '#eef5f6',
    pageOuterHex: '#f5fafb',
    pageBgClass: 'bg-[#eef5f6]',
    headerActionGrad: 'from-[#0d9488] to-[#0f766e] hover:from-[#14b8a6] hover:to-[#0d9488]',
    menuBtnGrad: 'bg-gradient-to-br from-[#d97706] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706]',
    quranBtnGrad: 'bg-gradient-to-br from-[#0d9488] to-[#0f766e] hover:from-[#14b8a6] hover:to-[#0d9488] border-white/25 text-white',
    winCtrlGrad: 'from-[#0d9488] to-[#102a43] hover:from-[#14b8a6] hover:to-[#1e3a5f]',
    nurseAddGrad: 'bg-gradient-to-br from-[#0d9488] to-[#d97706]',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#102a43] to-[#0f766e] hover:from-[#1e3a5f] hover:to-[#14b8a6] border-amber-300/35 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-[#d97706] to-[#0f766e] ring-2 ring-amber-300 border-white/40 text-white',
    ringOffset: 'ring-offset-[#102a43]',
    navLabelActive: 'text-amber-300',
    navLabelIdle: 'text-white/85',
    searchInputClass: 'bg-[#091c2e]/55 border-teal-200/25 text-white placeholder:text-teal-100/65 focus:bg-[#091c2e]/75 focus:border-amber-300/50 shadow-inner',
    sidebarLangActive: 'bg-[#0f766e] text-white shadow-xs',
    filterBarBgHex: '#d5ebe9',
    filterBarBgClass: 'bg-[#d5ebe9]',
    tableHeadBgClass: 'bg-[#102a43]',
    tableHeadBorderClass: 'border-teal-500/70',
    mobileNotchBg: 'bg-[#102a43]',
    modalHeaderGrad: 'from-[#102a43] via-[#134e4a] to-[#0f766e]',
    modalSubText: 'text-amber-100',
    settingsBgClass: 'bg-[#eef5f6]',
    settingsPanelBgClass: 'bg-[#cce3e1]',
    settingsHeaderBg: 'bg-gradient-to-r from-[#102a43] to-[#0f766e]',
    settingsIconBg: 'bg-[#d97706]',
    settingsBadge: 'bg-teal-600/10 text-teal-800 border-teal-300/80',
    settingsSaveBtn: 'bg-gradient-to-r from-[#0f766e] to-[#d97706] hover:opacity-95 text-white border-teal-700 shadow-md shadow-teal-700/25 ring-2 ring-amber-400/25 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-[#d97706]',
    waitingTabActive: 'bg-gradient-to-r from-[#0f766e] to-[#102a43] text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-[#0f766e] border-[#0f766e] text-white shadow-sm',
    waitingGearHex: '#d97706',
    waitingGearClass: 'bg-[#d97706] hover:bg-[#b45309] border-[#d97706]',
    historySummaryBgHex: '#e6f4f3',
    historySummaryBgClass: 'bg-[#e6f4f3]',
    historyReqGrad: 'from-[#102a43] via-[#0f766e] to-[#d97706] shadow-teal-600/20 border-amber-300/35',
    historyReqLabel: 'text-amber-100',
    historyReqValueText: 'text-[#102a43]',
    historyReqCurrText: 'text-[#d97706]',
    nurseModalHeaderBg: 'bg-[#102a43]',
    odontogramDetailHeaderBg: 'bg-[#eef5f6] border-teal-400/70',
    odontogramDetailText: 'text-[#102a43]',
    odontogramDetailPlus: 'text-[#d97706]',
    odontogramDetailBackBtn: 'bg-[#102a43] hover:bg-[#0f766e] border-amber-400/60',
  },
  terracotta_sage: {
    headerBg: 'bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#40916c]',
    headerWrapperBg: 'bg-[#1b4332] border-b-emerald-950 shadow-emerald-950/20',
    rolledBgHex: '#1b4332',
    pageBgHex: '#f2f5f0',
    pageOuterHex: '#f8faf6',
    pageBgClass: 'bg-[#f2f5f0]',
    headerActionGrad: 'from-[#ea580c] to-[#c2410c] hover:from-[#f97316] hover:to-[#ea580c]',
    menuBtnGrad: 'bg-gradient-to-br from-[#ea580c] to-[#c2410c] hover:from-[#f97316] hover:to-[#ea580c]',
    quranBtnGrad: 'bg-gradient-to-br from-[#2d6a4f] to-[#1b4332] hover:from-[#40916c] hover:to-[#2d6a4f] border-white/25 text-white',
    winCtrlGrad: 'from-[#c2410c] to-[#9a3412] hover:from-[#ea580c] hover:to-[#c2410c]',
    nurseAddGrad: 'bg-gradient-to-br from-[#2d6a4f] to-[#ea580c]',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#1b4332] to-[#2d6a4f] hover:from-[#2d6a4f] hover:to-[#40916c] border-orange-300/35 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-[#ea580c] to-[#c2410c] ring-2 ring-orange-300 border-white/40 text-white',
    ringOffset: 'ring-offset-[#1b4332]',
    navLabelActive: 'text-orange-200',
    navLabelIdle: 'text-white/85',
    searchInputClass: 'bg-[#0f291e]/50 border-emerald-200/25 text-white placeholder:text-emerald-100/65 focus:bg-[#0f291e]/70 focus:border-orange-300/50 shadow-inner',
    sidebarLangActive: 'bg-[#c2410c] text-white shadow-xs',
    filterBarBgHex: '#dde9df',
    filterBarBgClass: 'bg-[#dde9df]',
    tableHeadBgClass: 'bg-[#1b4332]',
    tableHeadBorderClass: 'border-orange-400/60',
    mobileNotchBg: 'bg-[#1b4332]',
    modalHeaderGrad: 'from-[#1b4332] via-[#2d6a4f] to-[#c2410c]',
    modalSubText: 'text-orange-100',
    settingsBgClass: 'bg-[#f2f5f0]',
    settingsPanelBgClass: 'bg-[#cfe0d3]',
    settingsHeaderBg: 'bg-gradient-to-r from-[#1b4332] to-[#2d6a4f]',
    settingsIconBg: 'bg-[#c2410c]',
    settingsBadge: 'bg-emerald-700/10 text-emerald-900 border-emerald-300/80',
    settingsSaveBtn: 'bg-gradient-to-r from-[#2d6a4f] to-[#c2410c] hover:opacity-95 text-white border-emerald-800 shadow-md shadow-emerald-800/20 ring-2 ring-orange-400/25 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-[#c2410c]',
    waitingTabActive: 'bg-gradient-to-r from-[#c2410c] to-[#ea580c] text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-[#c2410c] border-[#c2410c] text-white shadow-sm',
    waitingGearHex: '#1b4332',
    waitingGearClass: 'bg-[#1b4332] hover:bg-[#2d6a4f] border-[#1b4332]',
    historySummaryBgHex: '#eaf2ec',
    historySummaryBgClass: 'bg-[#eaf2ec]',
    historyReqGrad: 'from-[#1b4332] via-[#2d6a4f] to-[#c2410c] shadow-emerald-700/20 border-orange-300/35',
    historyReqLabel: 'text-orange-100',
    historyReqValueText: 'text-[#1b4332]',
    historyReqCurrText: 'text-[#c2410c]',
    nurseModalHeaderBg: 'bg-[#1b4332]',
    odontogramDetailHeaderBg: 'bg-[#f2f5f0] border-emerald-400/70',
    odontogramDetailText: 'text-[#1b4332]',
    odontogramDetailPlus: 'text-[#c2410c]',
    odontogramDetailBackBtn: 'bg-[#1b4332] hover:bg-[#c2410c] border-orange-300/60',
  },
  indigo_coral: {
    headerBg: 'bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#4338ca]',
    headerWrapperBg: 'bg-[#1e1b4b] border-b-indigo-950 shadow-indigo-950/20',
    rolledBgHex: '#1e1b4b',
    pageBgHex: '#eef0fb',
    pageOuterHex: '#f5f6fe',
    pageBgClass: 'bg-[#eef0fb]',
    headerActionGrad: 'from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#f43f5e]',
    menuBtnGrad: 'bg-gradient-to-br from-[#f43f5e] to-[#e11d48] hover:from-[#fb7185] hover:to-[#f43f5e]',
    quranBtnGrad: 'bg-gradient-to-br from-[#4338ca] to-[#312e81] hover:from-[#4f46e5] hover:to-[#4338ca] border-white/25 text-white',
    winCtrlGrad: 'from-[#e11d48] to-[#be123c] hover:from-[#f43f5e] hover:to-[#e11d48]',
    nurseAddGrad: 'bg-gradient-to-br from-[#4338ca] to-[#f43f5e]',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#312e81] to-[#4338ca] hover:from-[#4338ca] hover:to-[#4f46e5] border-rose-300/35 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-[#f43f5e] to-[#e11d48] ring-2 ring-rose-300 border-white/40 text-white',
    ringOffset: 'ring-offset-[#1e1b4b]',
    navLabelActive: 'text-rose-300',
    navLabelIdle: 'text-white/85',
    searchInputClass: 'bg-[#0f0d2e]/55 border-indigo-200/25 text-white placeholder:text-indigo-100/65 focus:bg-[#0f0d2e]/75 focus:border-rose-300/50 shadow-inner',
    sidebarLangActive: 'bg-[#e11d48] text-white shadow-xs',
    filterBarBgHex: '#dfe3fa',
    filterBarBgClass: 'bg-[#dfe3fa]',
    tableHeadBgClass: 'bg-[#312e81]',
    tableHeadBorderClass: 'border-rose-400/60',
    mobileNotchBg: 'bg-[#1e1b4b]',
    modalHeaderGrad: 'from-[#1e1b4b] via-[#4338ca] to-[#e11d48]',
    modalSubText: 'text-rose-100',
    settingsBgClass: 'bg-[#eef0fb]',
    settingsPanelBgClass: 'bg-[#d0d5f7]',
    settingsHeaderBg: 'bg-gradient-to-r from-[#1e1b4b] to-[#4338ca]',
    settingsIconBg: 'bg-[#e11d48]',
    settingsBadge: 'bg-indigo-600/10 text-indigo-800 border-indigo-300/80',
    settingsSaveBtn: 'bg-gradient-to-r from-[#4338ca] to-[#e11d48] hover:opacity-95 text-white border-indigo-700 shadow-md shadow-indigo-700/25 ring-2 ring-rose-400/25 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-[#e11d48]',
    waitingTabActive: 'bg-gradient-to-r from-[#4338ca] to-[#e11d48] text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-[#e11d48] border-[#e11d48] text-white shadow-sm',
    waitingGearHex: '#4338ca',
    waitingGearClass: 'bg-[#4338ca] hover:bg-[#312e81] border-[#4338ca]',
    historySummaryBgHex: '#eaecfc',
    historySummaryBgClass: 'bg-[#eaecfc]',
    historyReqGrad: 'from-[#1e1b4b] via-[#4338ca] to-[#e11d48] shadow-indigo-600/20 border-rose-300/35',
    historyReqLabel: 'text-rose-100',
    historyReqValueText: 'text-[#1e1b4b]',
    historyReqCurrText: 'text-[#e11d48]',
    nurseModalHeaderBg: 'bg-[#312e81]',
    odontogramDetailHeaderBg: 'bg-[#eef0fb] border-indigo-400/70',
    odontogramDetailText: 'text-[#1e1b4b]',
    odontogramDetailPlus: 'text-[#e11d48]',
    odontogramDetailBackBtn: 'bg-[#312e81] hover:bg-[#e11d48] border-rose-300/60',
  },
  espresso_mint: {
    headerBg: 'bg-gradient-to-r from-[#292524] via-[#3f3a36] to-[#065f46]',
    headerWrapperBg: 'bg-[#292524] border-b-stone-900 shadow-stone-950/20',
    rolledBgHex: '#292524',
    pageBgHex: '#f1f5f3',
    pageOuterHex: '#f7faf8',
    pageBgClass: 'bg-[#f1f5f3]',
    headerActionGrad: 'from-[#10b981] to-[#059669] hover:from-[#34d399] hover:to-[#10b981]',
    menuBtnGrad: 'bg-gradient-to-br from-[#d97706] to-[#b45309] hover:from-[#f59e0b] hover:to-[#d97706]',
    quranBtnGrad: 'bg-gradient-to-br from-[#059669] to-[#047857] hover:from-[#10b981] hover:to-[#059669] border-white/25 text-white',
    winCtrlGrad: 'from-[#44403c] to-[#292524] hover:from-[#57534e] hover:to-[#44403c]',
    nurseAddGrad: 'bg-gradient-to-br from-[#059669] to-[#d97706]',
    intercomGrad: 'w-[44px] bg-gradient-to-br from-[#292524] to-[#065f46] hover:from-[#44403c] hover:to-[#047857] border-emerald-300/35 text-white',
    intercomActiveGrad: 'w-[44px] bg-gradient-to-br from-[#10b981] to-[#059669] ring-2 ring-emerald-300 border-white/40 text-white',
    ringOffset: 'ring-offset-[#292524]',
    navLabelActive: 'text-emerald-300',
    navLabelIdle: 'text-white/85',
    searchInputClass: 'bg-[#1c1917]/55 border-emerald-200/25 text-white placeholder:text-stone-200/65 focus:bg-[#1c1917]/75 focus:border-emerald-300/50 shadow-inner',
    sidebarLangActive: 'bg-[#059669] text-white shadow-xs',
    filterBarBgHex: '#dce8e2',
    filterBarBgClass: 'bg-[#dce8e2]',
    tableHeadBgClass: 'bg-[#292524]',
    tableHeadBorderClass: 'border-emerald-500/60',
    mobileNotchBg: 'bg-[#292524]',
    modalHeaderGrad: 'from-[#292524] via-[#065f46] to-[#059669]',
    modalSubText: 'text-emerald-100',
    settingsBgClass: 'bg-[#f1f5f3]',
    settingsPanelBgClass: 'bg-[#cde0d7]',
    settingsHeaderBg: 'bg-gradient-to-r from-[#292524] to-[#065f46]',
    settingsIconBg: 'bg-[#059669]',
    settingsBadge: 'bg-emerald-700/10 text-emerald-900 border-emerald-300/80',
    settingsSaveBtn: 'bg-gradient-to-r from-[#292524] via-[#065f46] to-[#059669] hover:opacity-95 text-white border-emerald-700 shadow-md shadow-emerald-700/20 ring-2 ring-amber-400/25 active:scale-95 cursor-pointer',
    waitingDotActive: 'w-4 bg-[#059669]',
    waitingTabActive: 'bg-gradient-to-r from-[#059669] to-[#065f46] text-white shadow-xs font-black',
    waitingPhoneActive: 'bg-[#059669] border-[#059669] text-white shadow-sm',
    waitingGearHex: '#d97706',
    waitingGearClass: 'bg-[#d97706] hover:bg-[#b45309] border-[#d97706]',
    historySummaryBgHex: '#e8f3ee',
    historySummaryBgClass: 'bg-[#e8f3ee]',
    historyReqGrad: 'from-[#292524] via-[#065f46] to-[#d97706] shadow-emerald-700/20 border-emerald-300/35',
    historyReqLabel: 'text-emerald-100',
    historyReqValueText: 'text-[#292524]',
    historyReqCurrText: 'text-[#059669]',
    nurseModalHeaderBg: 'bg-[#292524]',
    odontogramDetailHeaderBg: 'bg-[#f1f5f3] border-emerald-400/70',
    odontogramDetailText: 'text-[#292524]',
    odontogramDetailPlus: 'text-[#059669]',
    odontogramDetailBackBtn: 'bg-[#292524] hover:bg-[#059669] border-amber-400/60',
  },
};

export interface DossierGenderPalette {
  cardBgClass: string;
  cardBgHex: string;
  overlayGrad: string;
  overlaySubText: string;
  overlayAccentText: string;
  overlayAccentIconBg: string;
  overlayBtnShadow: string;
  overlaySessionBar: string;
  overlaySessionMeta: string;
  overlaySessionDate: string;
  actActiveBtn: string;
  actIdleBtn: string;
  actIdleIconBg: string;
  actIdleIconText: string;
  actSaveBtn: string;
  odontogramCardClass: string;
  odontogramArchBgClass: string;
  odontogramArchBorderClass: string;
  odontogramTreatedCellClass: string;
  odontogramTreatedBgClass: string;
  odontogramToothBadgeClass: string;
  odontogramFooterBorder: string;
  bioAvatarClass: string;
  bioIconWrapClass: string;
  bioCountdownBox: string;
  bioCountdownTitle: string;
  bioCountdownNum: string;
  bioCountdownUnit: string;
  genderBadgeClass: string;
  editModalBorder: string;
  editModalHeaderGrad: string;
  editModalSubText: string;
  editModalBodyBg: string;
  editModalCardClass: string;
  editModalLabel: string;
  editModalIcon: string;
  editModalInput: string;
  editModalHoverBg: string;
  editModalAgeBadge: string;
  editModalActiveTab: string;
  editModalFooter: string;
  editModalSaveBtn: string;
}

const CLASSIC_MALE_GENDER_BASE: DossierGenderPalette = {
  cardBgClass: 'bg-[#397af4] border-slate-200',
  cardBgHex: '#397af4',
  overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#1e40af] to-[#172554]',
  overlaySubText: 'text-blue-200',
  overlayAccentText: 'text-[#1e40af]',
  overlayAccentIconBg: 'bg-[#1e40af]/10 text-[#1e40af]',
  overlayBtnShadow: 'shadow-[0_4px_12px_rgba(30,64,175,0.2)] hover:bg-blue-50',
  overlaySessionBar: 'bg-blue-300',
  overlaySessionMeta: 'text-blue-200',
  overlaySessionDate: 'text-blue-100',
  actActiveBtn: 'bg-[#1e40af] border-[#1e40af] text-white shadow-xl',
  actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-[#1e40af]/35 hover:bg-slate-50',
  actIdleIconBg: 'bg-blue-50',
  actIdleIconText: 'text-[#1e40af]',
  actSaveBtn: 'bg-[#1e40af] text-white hover:bg-opacity-90 shadow-blue-100',
  odontogramCardClass: 'bg-[#cbe0ff] border-blue-200/80',
  odontogramArchBgClass: 'bg-[#e3eeff]',
  odontogramArchBorderClass: 'border-blue-300/80',
  odontogramTreatedCellClass: 'bg-[#cadaff] hover:bg-[#bdd0ff]',
  odontogramTreatedBgClass: 'bg-[#cadaff]',
  odontogramToothBadgeClass: 'bg-[#e4e8f9] text-[#1e3a8a] border border-[#b8c3d4]/80',
  odontogramFooterBorder: 'border-blue-200/80',
  bioAvatarClass: 'bg-gradient-to-b from-blue-50 to-indigo-50/70 border-blue-200 border-2',
  bioIconWrapClass: 'bg-blue-50 text-blue-600',
  bioCountdownBox: 'bg-blue-50/80 border-blue-100',
  bioCountdownTitle: 'text-blue-700 group-hover:text-blue-900',
  bioCountdownNum: 'text-blue-900',
  bioCountdownUnit: 'text-blue-600',
  genderBadgeClass: 'bg-blue-600 text-white border-2 border-white shadow-sm',
  editModalBorder: 'border-blue-200/90',
  editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] to-[#1d4ed8]',
  editModalSubText: 'text-blue-100/95',
  editModalBodyBg: 'bg-blue-50/20',
  editModalCardClass: 'bg-[#cbe0ff] border-blue-300/80',
  editModalLabel: 'text-blue-950',
  editModalIcon: 'text-blue-700',
  editModalInput: 'border-blue-300 hover:border-blue-400 focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-100 shadow-[0_2px_8px_-2px_rgba(37,99,235,0.15)]',
  editModalHoverBg: 'hover:bg-blue-50',
  editModalAgeBadge: 'bg-blue-100 text-blue-800 border-blue-300',
  editModalActiveTab: 'bg-blue-600 text-white shadow-xs',
  editModalFooter: 'border-blue-100 bg-blue-50/60',
  editModalSaveBtn: 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/25',
};

const CLASSIC_FEMALE_GENDER_BASE: DossierGenderPalette = {
  cardBgClass: 'bg-[#f472b6] border-pink-300',
  cardBgHex: '#f472b6',
  overlayGrad: 'bg-gradient-to-br from-[#ec4899] via-[#db2777] to-[#9d174d]',
  overlaySubText: 'text-pink-100',
  overlayAccentText: 'text-[#db2777]',
  overlayAccentIconBg: 'bg-[#db2777]/10 text-[#db2777]',
  overlayBtnShadow: 'shadow-[0_4px_12px_rgba(219,39,119,0.2)] hover:bg-pink-50',
  overlaySessionBar: 'bg-pink-300',
  overlaySessionMeta: 'text-pink-200',
  overlaySessionDate: 'text-pink-100',
  actActiveBtn: 'bg-[#db2777] border-[#db2777] text-white shadow-xl',
  actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-[#db2777]/35 hover:bg-pink-50/40',
  actIdleIconBg: 'bg-pink-50',
  actIdleIconText: 'text-[#db2777]',
  actSaveBtn: 'bg-[#db2777] text-white hover:bg-opacity-90 shadow-pink-100',
  odontogramCardClass: 'bg-[#fccbdb] border-pink-200/80',
  odontogramArchBgClass: 'bg-[#fde0eb]',
  odontogramArchBorderClass: 'border-pink-300/80',
  odontogramTreatedCellClass: 'bg-[#fad0e1] hover:bg-[#f6c0d6]',
  odontogramTreatedBgClass: 'bg-[#fad0e1]',
  odontogramToothBadgeClass: 'bg-[#fcebf2] text-[#9d174d] border border-pink-300/80',
  odontogramFooterBorder: 'border-pink-200/80',
  bioAvatarClass: 'bg-gradient-to-b from-pink-50 to-rose-50/70 border-pink-200 border-2',
  bioIconWrapClass: 'bg-pink-50 text-pink-600',
  bioCountdownBox: 'bg-pink-50/80 border-pink-200',
  bioCountdownTitle: 'text-pink-700 group-hover:text-pink-900',
  bioCountdownNum: 'text-pink-900',
  bioCountdownUnit: 'text-pink-600',
  genderBadgeClass: 'bg-pink-600 text-white border-2 border-white shadow-sm',
  editModalBorder: 'border-pink-200/90',
  editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] to-[#db2777]',
  editModalSubText: 'text-pink-100/95',
  editModalBodyBg: 'bg-pink-50/20',
  editModalCardClass: 'bg-[#fccbdb] border-pink-300/80',
  editModalLabel: 'text-pink-950',
  editModalIcon: 'text-pink-700',
  editModalInput: 'border-pink-300 hover:border-pink-400 focus:bg-white focus:border-pink-500 focus:ring-4 focus:ring-pink-100 shadow-[0_2px_8px_-2px_rgba(236,72,153,0.15)]',
  editModalHoverBg: 'hover:bg-pink-50',
  editModalAgeBadge: 'bg-pink-100 text-pink-800 border-pink-300',
  editModalActiveTab: 'bg-pink-600 text-white shadow-xs',
  editModalFooter: 'border-pink-100 bg-pink-50/60',
  editModalSaveBtn: 'bg-pink-600 hover:bg-pink-700 shadow-pink-600/25',
};

export const getDossierGenderPalette = (theme: AppColorTheme, isFemale: boolean): DossierGenderPalette => {
  switch (theme) {
    case 'purple':
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#f472b6_0%,#ec4899_38%,#c026d3_72%,#7c3aed_100%)] border-fuchsia-300',
            cardBgHex: '#d946ef',
            overlayGrad: 'bg-gradient-to-br from-[#db2777] via-[#a21caf] to-[#5b21b6]',
            overlaySubText: 'text-fuchsia-100',
            overlayAccentText: 'text-[#a21caf]',
            overlayAccentIconBg: 'bg-[#a21caf]/10 text-[#a21caf]',
            overlayBtnShadow: 'shadow-[0_4px_12px_rgba(162,28,175,0.22)] hover:bg-fuchsia-50',
            overlaySessionBar: 'bg-fuchsia-300',
            overlaySessionMeta: 'text-fuchsia-200',
            overlaySessionDate: 'text-fuchsia-100',
            actActiveBtn: 'bg-gradient-to-r from-[#db2777] to-[#7c3aed] border-fuchsia-600 text-white shadow-xl',
            actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-fuchsia-400/50 hover:bg-fuchsia-50/40',
            actIdleIconBg: 'bg-fuchsia-50',
            actIdleIconText: 'text-[#a21caf]',
            actSaveBtn: 'bg-gradient-to-r from-[#db2777] to-[#7c3aed] text-white hover:opacity-95 shadow-fuchsia-200',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#fae8ff_58%,#f3e8ff_100%)] border-fuchsia-300/80',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#fae4f0_0%,#f7e4fd_58%,#efe4fe_100%)]',
            odontogramArchBorderClass: 'border-fuchsia-300/80',
            odontogramTreatedCellClass: 'bg-[#edd0fa] hover:bg-[#e5bef7]',
            odontogramTreatedBgClass: 'bg-[#edd0fa]',
            odontogramToothBadgeClass: 'bg-[#fae8ff] text-[#86198f] border border-fuchsia-300/80',
            odontogramFooterBorder: 'border-fuchsia-200/80',
            bioAvatarClass: 'bg-gradient-to-b from-pink-50 to-fuchsia-100/70 border-fuchsia-300 border-2',
            bioIconWrapClass: 'bg-fuchsia-50 text-fuchsia-600',
            bioCountdownBox: 'bg-fuchsia-50/80 border-fuchsia-200',
            bioCountdownTitle: 'text-fuchsia-700 group-hover:text-fuchsia-900',
            bioCountdownNum: 'text-fuchsia-900',
            bioCountdownUnit: 'text-fuchsia-600',
            editModalBorder: 'border-fuchsia-200/90',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] via-[#c026d3] to-[#7c3aed]',
            editModalSubText: 'text-fuchsia-100/95',
            editModalBodyBg: 'bg-fuchsia-50/20',
            editModalCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#fae8ff_60%,#f3e8ff_100%)] border-fuchsia-300/80',
            editModalLabel: 'text-fuchsia-950',
            editModalIcon: 'text-fuchsia-700',
            editModalInput: 'border-fuchsia-300 hover:border-fuchsia-400 focus:bg-white focus:border-fuchsia-500 focus:ring-4 focus:ring-fuchsia-100 shadow-[0_2px_8px_-2px_rgba(192,38,211,0.15)]',
            editModalHoverBg: 'hover:bg-fuchsia-50',
            editModalAgeBadge: 'bg-fuchsia-100 text-fuchsia-800 border-fuchsia-300',
            editModalActiveTab: 'bg-fuchsia-600 text-white shadow-xs',
            editModalFooter: 'border-fuchsia-100 bg-fuchsia-50/60',
            editModalSaveBtn: 'bg-gradient-to-r from-[#db2777] to-[#7c3aed] hover:opacity-95 shadow-fuchsia-600/25',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#3b82f6_38%,#4f46e5_70%,#6d28d9_100%)] border-indigo-300',
            cardBgHex: '#4f46e5',
            overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#4338ca] to-[#4c1d95]',
            overlaySubText: 'text-indigo-100',
            overlayAccentText: 'text-[#4338ca]',
            overlayAccentIconBg: 'bg-[#4338ca]/10 text-[#4338ca]',
            overlayBtnShadow: 'shadow-[0_4px_12px_rgba(67,56,202,0.22)] hover:bg-indigo-50',
            overlaySessionBar: 'bg-indigo-300',
            overlaySessionMeta: 'text-indigo-200',
            overlaySessionDate: 'text-indigo-100',
            actActiveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#6d28d9] border-indigo-600 text-white shadow-xl',
            actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-indigo-400/50 hover:bg-indigo-50/40',
            actIdleIconBg: 'bg-indigo-50',
            actIdleIconText: 'text-[#4338ca]',
            actSaveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#6d28d9] text-white hover:opacity-95 shadow-indigo-200',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_58%,#ede9fe_100%)] border-indigo-300/80',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e5efff_0%,#e9edff_58%,#f1edfe_100%)]',
            odontogramArchBorderClass: 'border-indigo-300/80',
            odontogramTreatedCellClass: 'bg-[#d4dcff] hover:bg-[#c5d0ff]',
            odontogramTreatedBgClass: 'bg-[#d4dcff]',
            odontogramToothBadgeClass: 'bg-[#e0e7ff] text-[#3730a3] border border-indigo-300/80',
            odontogramFooterBorder: 'border-indigo-200/80',
            bioAvatarClass: 'bg-gradient-to-b from-blue-50 to-indigo-100/70 border-indigo-300 border-2',
            bioIconWrapClass: 'bg-indigo-50 text-indigo-600',
            bioCountdownBox: 'bg-indigo-50/80 border-indigo-200',
            bioCountdownTitle: 'text-indigo-700 group-hover:text-indigo-900',
            bioCountdownNum: 'text-indigo-900',
            bioCountdownUnit: 'text-indigo-600',
            editModalBorder: 'border-indigo-200/90',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] via-[#4f46e5] to-[#6d28d9]',
            editModalSubText: 'text-indigo-100/95',
            editModalBodyBg: 'bg-indigo-50/20',
            editModalCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_60%,#ede9fe_100%)] border-indigo-300/80',
            editModalLabel: 'text-indigo-950',
            editModalIcon: 'text-indigo-700',
            editModalInput: 'border-indigo-300 hover:border-indigo-400 focus:bg-white focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100 shadow-[0_2px_8px_-2px_rgba(79,70,229,0.15)]',
            editModalHoverBg: 'hover:bg-indigo-50',
            editModalAgeBadge: 'bg-indigo-100 text-indigo-800 border-indigo-300',
            editModalActiveTab: 'bg-indigo-600 text-white shadow-xs',
            editModalFooter: 'border-indigo-100 bg-indigo-50/60',
            editModalSaveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#6d28d9] hover:opacity-95 shadow-indigo-600/25',
          };

    case 'emerald':
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#f472b6_0%,#ec4899_58%,#db2777_100%)] border-2 border-teal-300/90',
            cardBgHex: '#ec4899',
            odontogramCardClass: 'bg-[#fce4ee] border-teal-300/85',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#fde9f1_0%,#e6f7f2_100%)]',
            odontogramArchBorderClass: 'border-teal-300/85',
            odontogramTreatedCellClass: 'bg-[#f5d2e3] hover:bg-[#eec2d7]',
            odontogramTreatedBgClass: 'bg-[#f5d2e3]',
            odontogramFooterBorder: 'border-teal-200/80',
            editModalBorder: 'border-teal-300/80',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] via-[#db2777] to-[#0f766e]',
            editModalCardClass: 'bg-[#fce4ee] border-teal-300/80',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#0284c7_46%,#0d9488_78%,#0f766e_100%)] border-teal-300',
            cardBgHex: '#0284c7',
            overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#0369a1] to-[#0f766e]',
            overlaySubText: 'text-cyan-100',
            overlayAccentText: 'text-[#0369a1]',
            overlayAccentIconBg: 'bg-[#0369a1]/10 text-[#0369a1]',
            overlayBtnShadow: 'shadow-[0_4px_12px_rgba(3,105,161,0.22)] hover:bg-cyan-50',
            overlaySessionBar: 'bg-cyan-300',
            overlaySessionMeta: 'text-cyan-200',
            overlaySessionDate: 'text-cyan-100',
            actActiveBtn: 'bg-gradient-to-r from-[#0284c7] to-[#0f766e] border-teal-700 text-white shadow-xl',
            actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-teal-500/40 hover:bg-teal-50/40',
            actIdleIconBg: 'bg-cyan-50',
            actIdleIconText: 'text-[#0369a1]',
            actSaveBtn: 'bg-gradient-to-r from-[#0284c7] to-[#0f766e] text-white hover:opacity-95 shadow-teal-200',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#cffafe_55%,#d1fae5_100%)] border-teal-300/85',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e5f1fe_0%,#dcfafd_55%,#ddfceb_100%)]',
            odontogramArchBorderClass: 'border-teal-300/85',
            odontogramTreatedCellClass: 'bg-[#cbeee8] hover:bg-[#bae6de]',
            odontogramTreatedBgClass: 'bg-[#cbeee8]',
            odontogramToothBadgeClass: 'bg-[#e0f2fe] text-[#0c4a6e] border border-teal-300/80',
            odontogramFooterBorder: 'border-teal-200/80',
            bioAvatarClass: 'bg-gradient-to-b from-sky-50 to-teal-100/70 border-teal-300 border-2',
            bioIconWrapClass: 'bg-sky-50 text-sky-700',
            editModalBorder: 'border-teal-300/80',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] via-[#0284c7] to-[#0f766e]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#cffafe_60%,#d1fae5_100%)] border-teal-300/80',
            editModalSaveBtn: 'bg-gradient-to-r from-[#0284c7] to-[#0f766e] hover:opacity-95 shadow-teal-600/25',
          };

    case 'ocean': {
      const neutralOdontogram = {
        odontogramCardClass: 'bg-white border-slate-300/90 shadow-md',
        odontogramArchBgClass: 'bg-[#f1f6fa]',
        odontogramArchBorderClass: 'border-slate-300/80',
        odontogramTreatedCellClass: 'bg-[#dcebf3] hover:bg-[#cfe3ee]',
        odontogramTreatedBgClass: 'bg-[#dcebf3]',
        odontogramToothBadgeClass: 'bg-[#e6f1f6] text-[#0e4f63] border border-[#0e7490]/25',
        odontogramFooterBorder: 'border-slate-300/80',
      };
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[#ea7daa] border-pink-300/90',
            cardBgHex: '#ea7daa',
            overlayGrad: 'bg-[#db2777]',
            ...neutralOdontogram,
            editModalBorder: 'border-pink-300/90',
            editModalHeaderGrad: 'bg-[#ec4899]',
            editModalCardClass: 'bg-[#fce7f3] border-pink-300/80',
            editModalSaveBtn: 'bg-[#db2777] hover:bg-[#be185d] shadow-pink-600/25',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[#589de8] border-blue-300/90',
            cardBgHex: '#589de8',
            overlayGrad: 'bg-[#2563eb]',
            ...neutralOdontogram,
            editModalBorder: 'border-blue-300/90',
            editModalHeaderGrad: 'bg-[#2563eb]',
            editModalCardClass: 'bg-[#dbeafe] border-blue-300/80',
            editModalSaveBtn: 'bg-[#2563eb] hover:bg-[#1d4ed8] shadow-blue-600/25',
          };
    }

    case 'gray':
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#f472b6_0%,#db2777_46%,#64748b_86%,#475569_100%)] border-slate-300',
            cardBgHex: '#db2777',
            overlayGrad: 'bg-gradient-to-br from-[#db2777] via-[#9d174d] to-[#334155]',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#f1f5f9_100%)] border-slate-300/90',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#fce9f3_0%,#e8edf3_100%)]',
            odontogramArchBorderClass: 'border-slate-300/90',
            odontogramTreatedCellClass: 'bg-[#ecd6e5] hover:bg-[#e3c7da]',
            odontogramTreatedBgClass: 'bg-[#ecd6e5]',
            odontogramFooterBorder: 'border-slate-300/80',
            editModalBorder: 'border-slate-300/90',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] via-[#9d174d] to-[#334155]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#f1f5f9_100%)] border-slate-300/90',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#3b82f6_42%,#475569_82%,#334155_100%)] border-slate-300',
            cardBgHex: '#3b82f6',
            overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#1e40af] to-[#334155]',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e2e8f0_100%)] border-slate-300/90',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e5f0fe_0%,#e7edf3_100%)]',
            odontogramArchBorderClass: 'border-slate-300/90',
            odontogramTreatedCellClass: 'bg-[#d2dce8] hover:bg-[#c3d0e0]',
            odontogramTreatedBgClass: 'bg-[#d2dce8]',
            odontogramFooterBorder: 'border-slate-300/80',
            editModalBorder: 'border-slate-300/90',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] via-[#1e40af] to-[#334155]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e2e8f0_100%)] border-slate-300/90',
          };

    case 'amber':
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#f472b6_0%,#ec4899_42%,#e11d48_74%,#d97706_100%)] border-amber-300',
            cardBgHex: '#ec4899',
            overlayGrad: 'bg-gradient-to-br from-[#db2777] via-[#be123c] to-[#b45309]',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#ffe4e6_55%,#fef3c7_100%)] border-amber-300/90',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#fce8f3_0%,#ffe9eb_55%,#fef4cd_100%)]',
            odontogramArchBorderClass: 'border-amber-300/90',
            odontogramTreatedCellClass: 'bg-[#fce0d2] hover:bg-[#f9d1bd]',
            odontogramTreatedBgClass: 'bg-[#fce0d2]',
            odontogramFooterBorder: 'border-amber-200/80',
            editModalBorder: 'border-amber-300/85',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] via-[#e11d48] to-[#b45309]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#ffe4e6_55%,#fef3c7_100%)] border-amber-300/85',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#3b82f6_36%,#d97706_74%,#b45309_100%)] border-amber-300',
            cardBgHex: '#2563eb',
            overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#b45309] to-[#92400e]',
            overlaySubText: 'text-amber-100',
            overlayAccentText: 'text-[#b45309]',
            overlayAccentIconBg: 'bg-[#b45309]/10 text-[#b45309]',
            overlayBtnShadow: 'shadow-[0_4px_12px_rgba(180,83,9,0.22)] hover:bg-amber-50',
            overlaySessionBar: 'bg-amber-300',
            overlaySessionMeta: 'text-amber-200',
            overlaySessionDate: 'text-amber-100',
            actActiveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#b45309] border-amber-700 text-white shadow-xl',
            actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-amber-500/40 hover:bg-amber-50/40',
            actIdleIconBg: 'bg-blue-50',
            actIdleIconText: 'text-[#1d4ed8]',
            actSaveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#b45309] text-white hover:opacity-95 shadow-amber-200',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_65%,#fef3c7_100%)] border-amber-300/90',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e6f1fe_0%,#e9eeff_65%,#fef4cd_100%)]',
            odontogramArchBorderClass: 'border-amber-300/90',
            odontogramTreatedCellClass: 'bg-[#d6e1fa] hover:bg-[#c7d6f7]',
            odontogramTreatedBgClass: 'bg-[#d6e1fa]',
            odontogramFooterBorder: 'border-amber-200/80',
            editModalBorder: 'border-amber-300/85',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] via-[#1d4ed8] to-[#b45309]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_65%,#fef3c7_100%)] border-amber-300/85',
            editModalSaveBtn: 'bg-gradient-to-r from-[#2563eb] to-[#b45309] hover:opacity-95 shadow-amber-600/25',
          };

    case 'burgundy':
      return isFemale
        ? {
            ...CLASSIC_FEMALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#f472b6_0%,#db2777_45%,#be123c_76%,#881337_100%)] border-rose-300',
            cardBgHex: '#db2777',
            overlayGrad: 'bg-gradient-to-br from-[#db2777] via-[#be123c] to-[#881337]',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#ffe4e6_100%)] border-rose-300/90',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#fce8f3_0%,#ffe8ec_100%)]',
            odontogramArchBorderClass: 'border-rose-300/90',
            odontogramTreatedCellClass: 'bg-[#f8d3de] hover:bg-[#f4c2d0]',
            odontogramTreatedBgClass: 'bg-[#f8d3de]',
            odontogramFooterBorder: 'border-rose-200/80',
            editModalBorder: 'border-rose-300/85',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#ec4899] via-[#be123c] to-[#881337]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#fce7f3_0%,#ffe4e6_100%)] border-rose-300/85',
          }
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#4338ca_48%,#6d28d9_75%,#881337_100%)] border-rose-300/80',
            cardBgHex: '#4338ca',
            overlayGrad: 'bg-gradient-to-br from-[#1d4ed8] via-[#4338ca] to-[#881337]',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_58%,#ffe4e6_100%)] border-rose-300/80',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e5f0fe_0%,#e8edff_58%,#ffe8ec_100%)]',
            odontogramArchBorderClass: 'border-rose-300/80',
            odontogramTreatedCellClass: 'bg-[#d5dcfa] hover:bg-[#c6cff7]',
            odontogramTreatedBgClass: 'bg-[#d5dcfa]',
            odontogramToothBadgeClass: 'bg-[#e0e7ff] text-[#3730a3] border border-indigo-300/80',
            odontogramFooterBorder: 'border-rose-200/80',
            editModalBorder: 'border-rose-300/80',
            editModalHeaderGrad: 'bg-gradient-to-r from-[#2563eb] via-[#4338ca] to-[#881337]',
            editModalCardClass: 'bg-[linear-gradient(135deg,#dbeafe_0%,#e0e7ff_58%,#ffe4e6_100%)] border-rose-300/80',
          };

    case 'pink':
      return isFemale
        ? CLASSIC_FEMALE_GENDER_BASE
        : {
            ...CLASSIC_MALE_GENDER_BASE,
            cardBgClass: 'bg-[linear-gradient(135deg,#2563eb_0%,#3b82f6_52%,#6366f1_82%,#db2777_100%)] border-blue-300',
            cardBgHex: '#397af4',
            odontogramCardClass: 'bg-[linear-gradient(135deg,#cbe0ff_0%,#dbeafe_75%,#fce7f3_100%)] border-blue-300/80',
            odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e0ecff_0%,#e9f1fe_75%,#fce8f4_100%)]',
            odontogramArchBorderClass: 'border-blue-300/80',
          };

    case 'fjord_gold':
      return {
        ...CLASSIC_MALE_GENDER_BASE,
        cardBgClass: 'bg-[linear-gradient(135deg,#102a43_0%,#134e4a_52%,#0f766e_82%,#d97706_100%)] border-teal-300/80',
        cardBgHex: '#0f766e',
        overlayGrad: 'bg-gradient-to-br from-[#102a43] via-[#134e4a] to-[#0f766e]',
        overlaySubText: 'text-amber-100',
        overlayAccentText: 'text-[#0f766e]',
        overlayAccentIconBg: 'bg-[#0f766e]/10 text-[#0f766e]',
        overlayBtnShadow: 'shadow-[0_4px_12px_rgba(15,118,110,0.22)] hover:bg-teal-50',
        overlaySessionBar: 'bg-amber-300',
        overlaySessionMeta: 'text-teal-100',
        overlaySessionDate: 'text-amber-100',
        actActiveBtn: 'bg-gradient-to-r from-[#102a43] via-[#0f766e] to-[#d97706] border-teal-700 text-white shadow-xl',
        actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-teal-500/40 hover:bg-teal-50/40',
        actIdleIconBg: 'bg-teal-50',
        actIdleIconText: 'text-[#0f766e]',
        actSaveBtn: 'bg-gradient-to-r from-[#0f766e] to-[#d97706] text-white hover:opacity-95 shadow-teal-200',
        odontogramCardClass: 'bg-[linear-gradient(135deg,#e0f2fe_0%,#ccfbf1_58%,#fef3c7_100%)] border-teal-300/85',
        odontogramArchBgClass: 'bg-[linear-gradient(135deg,#eaf7fe_0%,#dcfaef_58%,#fef6d5_100%)]',
        odontogramArchBorderClass: 'border-teal-300/85',
        odontogramTreatedCellClass: 'bg-[#cdece9] hover:bg-[#bde4e0]',
        odontogramTreatedBgClass: 'bg-[#cdece9]',
        odontogramToothBadgeClass: 'bg-[#e6f4f3] text-[#102a43] border border-teal-300/80',
        odontogramFooterBorder: 'border-teal-200/80',
        bioAvatarClass: 'bg-gradient-to-b from-teal-50 to-amber-50/70 border-teal-300 border-2',
        bioIconWrapClass: 'bg-teal-50 text-[#0f766e]',
        bioCountdownBox: 'bg-amber-50/80 border-amber-200',
        bioCountdownTitle: 'text-amber-800 group-hover:text-amber-950',
        bioCountdownNum: 'text-[#102a43]',
        bioCountdownUnit: 'text-[#d97706]',
        genderBadgeClass: isFemale
          ? 'bg-[#d97706] text-white border-2 border-white shadow-sm'
          : 'bg-[#0f766e] text-white border-2 border-white shadow-sm',
        editModalBorder: 'border-teal-300/85',
        editModalHeaderGrad: 'bg-gradient-to-r from-[#102a43] via-[#0f766e] to-[#d97706]',
        editModalSubText: 'text-amber-100/95',
        editModalBodyBg: 'bg-teal-50/20',
        editModalCardClass: 'bg-[linear-gradient(135deg,#e0f2fe_0%,#ccfbf1_58%,#fef3c7_100%)] border-teal-300/85',
        editModalLabel: 'text-[#102a43]',
        editModalIcon: 'text-[#0f766e]',
        editModalInput: 'border-teal-300 hover:border-teal-400 focus:bg-white focus:border-teal-600 focus:ring-4 focus:ring-teal-100 shadow-[0_2px_8px_-2px_rgba(15,118,110,0.15)]',
        editModalHoverBg: 'hover:bg-teal-50',
        editModalAgeBadge: 'bg-amber-100 text-amber-900 border-amber-300',
        editModalActiveTab: 'bg-[#0f766e] text-white shadow-xs',
        editModalFooter: 'border-teal-100 bg-teal-50/50',
        editModalSaveBtn: 'bg-gradient-to-r from-[#0f766e] to-[#d97706] hover:opacity-95 shadow-teal-600/25',
      };

    case 'terracotta_sage':
      return {
        ...CLASSIC_MALE_GENDER_BASE,
        cardBgClass: 'bg-[linear-gradient(135deg,#1b4332_0%,#2d6a4f_52%,#52b788_78%,#ea580c_100%)] border-emerald-300/80',
        cardBgHex: '#2d6a4f',
        overlayGrad: 'bg-gradient-to-br from-[#1b4332] via-[#2d6a4f] to-[#c2410c]',
        overlaySubText: 'text-orange-100',
        overlayAccentText: 'text-[#1b4332]',
        overlayAccentIconBg: 'bg-[#2d6a4f]/10 text-[#1b4332]',
        overlayBtnShadow: 'shadow-[0_4px_12px_rgba(27,67,50,0.22)] hover:bg-emerald-50',
        overlaySessionBar: 'bg-orange-300',
        overlaySessionMeta: 'text-emerald-100',
        overlaySessionDate: 'text-orange-100',
        actActiveBtn: 'bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#c2410c] border-emerald-800 text-white shadow-xl',
        actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-orange-400/50 hover:bg-orange-50/35',
        actIdleIconBg: 'bg-emerald-50',
        actIdleIconText: 'text-[#2d6a4f]',
        actSaveBtn: 'bg-gradient-to-r from-[#2d6a4f] to-[#c2410c] text-white hover:opacity-95 shadow-emerald-200',
        odontogramCardClass: 'bg-[linear-gradient(135deg,#ecfdf5_0%,#e7f3eb_58%,#ffedd5_100%)] border-emerald-300/85',
        odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e5f8ee_0%,#e5f1e8_58%,#ffeed9_100%)]',
        odontogramArchBorderClass: 'border-emerald-300/85',
        odontogramTreatedCellClass: 'bg-[#d3e9db] hover:bg-[#c2e0cd]',
        odontogramTreatedBgClass: 'bg-[#d3e9db]',
        odontogramToothBadgeClass: 'bg-[#eaf2ec] text-[#1b4332] border border-emerald-300/80',
        odontogramFooterBorder: 'border-emerald-200/80',
        bioAvatarClass: 'bg-gradient-to-b from-emerald-50 to-orange-50/70 border-emerald-300 border-2',
        bioIconWrapClass: 'bg-emerald-50 text-[#2d6a4f]',
        bioCountdownBox: 'bg-orange-50/80 border-orange-200',
        bioCountdownTitle: 'text-orange-800 group-hover:text-orange-950',
        bioCountdownNum: 'text-[#1b4332]',
        bioCountdownUnit: 'text-[#c2410c]',
        genderBadgeClass: isFemale
          ? 'bg-[#ea580c] text-white border-2 border-white shadow-sm'
          : 'bg-[#2d6a4f] text-white border-2 border-white shadow-sm',
        editModalBorder: 'border-emerald-300/85',
        editModalHeaderGrad: 'bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#c2410c]',
        editModalSubText: 'text-orange-100/95',
        editModalBodyBg: 'bg-emerald-50/20',
        editModalCardClass: 'bg-[linear-gradient(135deg,#ecfdf5_0%,#e7f3eb_58%,#ffedd5_100%)] border-emerald-300/85',
        editModalLabel: 'text-[#1b4332]',
        editModalIcon: 'text-[#2d6a4f]',
        editModalInput: 'border-emerald-300 hover:border-emerald-400 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 shadow-[0_2px_8px_-2px_rgba(45,106,79,0.15)]',
        editModalHoverBg: 'hover:bg-emerald-50',
        editModalAgeBadge: 'bg-orange-100 text-orange-900 border-orange-300',
        editModalActiveTab: 'bg-[#2d6a4f] text-white shadow-xs',
        editModalFooter: 'border-emerald-100 bg-emerald-50/50',
        editModalSaveBtn: 'bg-gradient-to-r from-[#2d6a4f] to-[#c2410c] hover:opacity-95 shadow-emerald-600/25',
      };

    case 'indigo_coral':
      return {
        ...CLASSIC_MALE_GENDER_BASE,
        cardBgClass: 'bg-[linear-gradient(135deg,#1e1b4b_0%,#312e81_42%,#4338ca_74%,#f43f5e_100%)] border-indigo-300',
        cardBgHex: '#4338ca',
        overlayGrad: 'bg-gradient-to-br from-[#1e1b4b] via-[#4338ca] to-[#e11d48]',
        overlaySubText: 'text-rose-100',
        overlayAccentText: 'text-[#4338ca]',
        overlayAccentIconBg: 'bg-[#4338ca]/10 text-[#4338ca]',
        overlayBtnShadow: 'shadow-[0_4px_12px_rgba(67,56,202,0.22)] hover:bg-indigo-50',
        overlaySessionBar: 'bg-rose-300',
        overlaySessionMeta: 'text-indigo-100',
        overlaySessionDate: 'text-rose-100',
        actActiveBtn: 'bg-gradient-to-r from-[#4338ca] to-[#e11d48] border-indigo-700 text-white shadow-xl',
        actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-rose-400/50 hover:bg-rose-50/35',
        actIdleIconBg: 'bg-indigo-50',
        actIdleIconText: 'text-[#4338ca]',
        actSaveBtn: 'bg-gradient-to-r from-[#4338ca] to-[#e11d48] text-white hover:opacity-95 shadow-indigo-200',
        odontogramCardClass: 'bg-[linear-gradient(135deg,#e0e7ff_0%,#ede9fe_56%,#ffe4e6_100%)] border-indigo-300/85',
        odontogramArchBgClass: 'bg-[linear-gradient(135deg,#e7ecff_0%,#efeafe_56%,#ffe8ea_100%)]',
        odontogramArchBorderClass: 'border-indigo-300/85',
        odontogramTreatedCellClass: 'bg-[#d8defc] hover:bg-[#c9d1fa]',
        odontogramTreatedBgClass: 'bg-[#d8defc]',
        odontogramToothBadgeClass: 'bg-[#eaecfc] text-[#1e1b4b] border border-indigo-300/80',
        odontogramFooterBorder: 'border-indigo-200/80',
        bioAvatarClass: 'bg-gradient-to-b from-indigo-50 to-rose-50/70 border-indigo-300 border-2',
        bioIconWrapClass: 'bg-indigo-50 text-[#4338ca]',
        bioCountdownBox: 'bg-rose-50/80 border-rose-200',
        bioCountdownTitle: 'text-rose-700 group-hover:text-rose-900',
        bioCountdownNum: 'text-[#1e1b4b]',
        bioCountdownUnit: 'text-[#e11d48]',
        genderBadgeClass: isFemale
          ? 'bg-[#e11d48] text-white border-2 border-white shadow-sm'
          : 'bg-[#4338ca] text-white border-2 border-white shadow-sm',
        editModalBorder: 'border-indigo-300/85',
        editModalHeaderGrad: 'bg-gradient-to-r from-[#1e1b4b] via-[#4338ca] to-[#e11d48]',
        editModalSubText: 'text-rose-100/95',
        editModalBodyBg: 'bg-indigo-50/20',
        editModalCardClass: 'bg-[linear-gradient(135deg,#e0e7ff_0%,#ede9fe_56%,#ffe4e6_100%)] border-indigo-300/85',
        editModalLabel: 'text-[#1e1b4b]',
        editModalIcon: 'text-[#4338ca]',
        editModalInput: 'border-indigo-300 hover:border-indigo-400 focus:bg-white focus:border-indigo-600 focus:ring-4 focus:ring-indigo-100 shadow-[0_2px_8px_-2px_rgba(67,56,202,0.15)]',
        editModalHoverBg: 'hover:bg-indigo-50',
        editModalAgeBadge: 'bg-rose-100 text-rose-900 border-rose-300',
        editModalActiveTab: 'bg-[#4338ca] text-white shadow-xs',
        editModalFooter: 'border-indigo-100 bg-indigo-50/50',
        editModalSaveBtn: 'bg-gradient-to-r from-[#4338ca] to-[#e11d48] hover:opacity-95 shadow-indigo-600/25',
      };

    case 'espresso_mint':
      return {
        ...CLASSIC_MALE_GENDER_BASE,
        cardBgClass: 'bg-[linear-gradient(135deg,#292524_0%,#065f46_48%,#10b981_80%,#d97706_100%)] border-emerald-300/80',
        cardBgHex: '#059669',
        overlayGrad: 'bg-gradient-to-br from-[#292524] via-[#065f46] to-[#059669]',
        overlaySubText: 'text-emerald-100',
        overlayAccentText: 'text-[#065f46]',
        overlayAccentIconBg: 'bg-[#059669]/10 text-[#065f46]',
        overlayBtnShadow: 'shadow-[0_4px_12px_rgba(5,150,105,0.22)] hover:bg-emerald-50',
        overlaySessionBar: 'bg-emerald-300',
        overlaySessionMeta: 'text-stone-200',
        overlaySessionDate: 'text-emerald-100',
        actActiveBtn: 'bg-gradient-to-r from-[#292524] via-[#065f46] to-[#059669] border-emerald-800 text-white shadow-xl',
        actIdleBtn: 'bg-white border-slate-100 text-slate-700 hover:border-emerald-500/40 hover:bg-emerald-50/40',
        actIdleIconBg: 'bg-emerald-50',
        actIdleIconText: 'text-[#059669]',
        actSaveBtn: 'bg-gradient-to-r from-[#065f46] to-[#059669] text-white hover:opacity-95 shadow-emerald-200',
        odontogramCardClass: 'bg-[linear-gradient(135deg,#f5f5f4_0%,#d1fae5_62%,#fef3c7_100%)] border-emerald-300/85',
        odontogramArchBgClass: 'bg-[linear-gradient(135deg,#f0efed_0%,#dcfbe9_62%,#fef5d1_100%)]',
        odontogramArchBorderClass: 'border-emerald-300/85',
        odontogramTreatedCellClass: 'bg-[#d0ebe0] hover:bg-[#bfe3d4]',
        odontogramTreatedBgClass: 'bg-[#d0ebe0]',
        odontogramToothBadgeClass: 'bg-[#e8f3ee] text-[#292524] border border-emerald-300/80',
        odontogramFooterBorder: 'border-emerald-200/80',
        bioAvatarClass: 'bg-gradient-to-b from-stone-50 to-emerald-50/80 border-emerald-300 border-2',
        bioIconWrapClass: 'bg-emerald-50 text-[#059669]',
        bioCountdownBox: 'bg-stone-100/80 border-stone-200',
        bioCountdownTitle: 'text-stone-700 group-hover:text-stone-950',
        bioCountdownNum: 'text-[#292524]',
        bioCountdownUnit: 'text-[#059669]',
        genderBadgeClass: isFemale
          ? 'bg-[#d97706] text-white border-2 border-white shadow-sm'
          : 'bg-[#059669] text-white border-2 border-white shadow-sm',
        editModalBorder: 'border-emerald-300/85',
        editModalHeaderGrad: 'bg-gradient-to-r from-[#292524] via-[#065f46] to-[#059669]',
        editModalSubText: 'text-emerald-100/95',
        editModalBodyBg: 'bg-emerald-50/20',
        editModalCardClass: 'bg-[linear-gradient(135deg,#f5f5f4_0%,#d1fae5_62%,#fef3c7_100%)] border-emerald-300/85',
        editModalLabel: 'text-[#292524]',
        editModalIcon: 'text-[#059669]',
        editModalInput: 'border-emerald-300 hover:border-emerald-400 focus:bg-white focus:border-emerald-600 focus:ring-4 focus:ring-emerald-100 shadow-[0_2px_8px_-2px_rgba(5,150,105,0.15)]',
        editModalHoverBg: 'hover:bg-emerald-50',
        editModalAgeBadge: 'bg-amber-100 text-amber-900 border-amber-300',
        editModalActiveTab: 'bg-[#059669] text-white shadow-xs',
        editModalFooter: 'border-emerald-100 bg-emerald-50/50',
        editModalSaveBtn: 'bg-gradient-to-r from-[#292524] to-[#059669] hover:opacity-95 shadow-emerald-600/25',
      };

    case 'blue':
    default:
      return isFemale ? CLASSIC_FEMALE_GENDER_BASE : CLASSIC_MALE_GENDER_BASE;
  }
};

export interface InterfaceConfig {
  nurse: {
    enabled: boolean;
    showEmergency: boolean;
    showRegistration: boolean;
    showDailyList: boolean;
    canOpenDossier: boolean;
    canEditDossier: boolean;
    canSeeTreatments: boolean;
    dossierVisibility: 'full' | 'limited' | 'none';
  };
  doctor: {
    enabled: boolean;
    showCalendar: boolean;
    showSearch: boolean;
    calendarMode: 'classic' | 'flexible_full' | 'mixed';
    specialtyCircleStyle?: 'illustrated';
    headerGenderColor?: boolean;
    quranButtonPosition?: QuranButtonPosition;
    showQuranButton?: boolean;
    showRadioButton?: boolean;
    appColorTheme?: AppColorTheme;
  };
  patient: {
    showQR: boolean;
    showLogo: boolean;
    showLanguage: boolean;
  };
  waitingRoom: {
    showTicker: boolean;
    showClock: boolean;
    showAnesthesia: boolean;
    showWaitDuration: boolean;
    showReason?: boolean;
    showPhone?: boolean;
    showIPAddress?: boolean;
    showQuickPatientBubble?: boolean;
    showCall?: boolean;
    showConfirmRdv?: boolean;
    viewMode?: 'table' | 'room' | 'compact';
    seatCapacity?: 8 | 10 | 12 | 15;
    motifRingColors?: MotifRingColors;
    motifSpecialties?: MotifSpecialtyItem[];
    motifOptions?: MotifOptionItem[];
    quickCategoryActs?: any;
    quickMotifs?: any;
    customProtheseSubTypeActs?: any;
    customEsthetiqueSubTypeActs?: any;
  };
}

export interface ReceptionSettings {
  welcomeTitleFr: string;
  welcomeTitleEn: string;
  welcomeSubFr: string;
  welcomeSubEn: string;
  primaryColor: string;
  logoUrl: string;
  tickerEnabled: string | boolean;
  tickerDuration: string;
  newPatientSound: string;
  nurseCallSound: string;
  clinicNameFr: string;
  clinicNameEn: string;
  addressFr: string;
  addressEn: string;
  phone: string;
  logRetentionMonths: number;
  interfaceConfig: InterfaceConfig;
  defaultReminderMessage?: string;
  doctorReportPhone?: string;
  whatsappPhone?: string;
  smsPhone?: string;
  paymentCollector?: 'nurse' | 'doctor';
  clinicDoctorName?: string;
  clinicPhone?: string;
  clinicWhatsapp?: string;
  clinicExtraPhones?: string[];
  clinicAddress?: string;
  clinicWebsite?: string;
  currency?: string;
  audioSettings?: {
    enablePatientCall: boolean;
    enableDebtAlert: boolean;
    enableDiseaseAlert?: boolean;
    enableSystemAlerts: boolean;
  };
}

interface SettingsContextType {
  receptionSettings: ReceptionSettings;
  setReceptionSettings: React.Dispatch<React.SetStateAction<ReceptionSettings>>;
  customIP: string;
  setCustomIP: (ip: string) => void;
  tempIP: string;
  setTempIP: (ip: string) => void;
  modemPassword: string;
  setModemPassword: (pwd: string) => void;
  lastSyncTime: string | null;
  setLastSyncTime: (time: string | null) => void;
  isReceptionSettingsOpen: boolean;
  setIsReceptionSettingsOpen: (val: boolean) => void;
  isDataSettingsOpen: boolean;
  setIsDataSettingsOpen: (val: boolean) => void;
  isPatientFileSettingsOpen: boolean;
  setIsPatientFileSettingsOpen: (val: boolean) => void;
  syncStatus: "idle" | "syncing" | "error" | "success";
  setSyncStatus: (status: "idle" | "syncing" | "error" | "success") => void;
  isSyncingManual: boolean;
  setIsSyncingManual: (val: boolean) => void;
  syncError: string | null;
  setSyncError: (err: string | null) => void;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // 1. receptionSettings state
  const [receptionSettings, setReceptionSettings] = useState<ReceptionSettings>(() => {
    const defaultSettings: ReceptionSettings = {
      welcomeTitleFr: "Recherchez votre nom",
      welcomeTitleEn: "Search for your name",
      welcomeSubFr: "Entrez votre nom et prénom pour vérifier votre inscription",
      welcomeSubEn: "Enter your full name to verify your registration",
      primaryColor: THEME_PRIMARY_HEX[DEFAULT_APP_COLOR_THEME], // Default Turquoise (Océan)
      logoUrl: "",
      tickerEnabled: "true",
      tickerDuration: "30",
      newPatientSound: "chime",
      nurseCallSound: "bell",
      clinicNameFr: "Clinique Alyakeen Dentaire",
      clinicNameEn: "Alyakeen Dental Clinic",
      addressFr: "Adresse de la clinique ici",
      addressEn: "Clinic address here",
      phone: "05XX XX XX XX",
      logRetentionMonths: 6,
      interfaceConfig: {
        nurse: { 
          enabled: true,
          showEmergency: true, 
          showRegistration: true, 
          showDailyList: true,
          canOpenDossier: true,
          canEditDossier: false,
          canSeeTreatments: true,
          dossierVisibility: 'full'
        },
        doctor: { enabled: true, showCalendar: true, showSearch: true, calendarMode: 'mixed', specialtyCircleStyle: 'illustrated', headerGenderColor: false, quranButtonPosition: 'header', showQuranButton: true, showRadioButton: true, appColorTheme: DEFAULT_APP_COLOR_THEME },
        patient: { showQR: true, showLogo: true, showLanguage: true },
        waitingRoom: {
          showTicker: true,
          showClock: true,
          showAnesthesia: true,
          showWaitDuration: true,
          showQuickPatientBubble: true,
          showCall: false,
          showConfirmRdv: true,
          showPhone: false,
          viewMode: 'table',
          seatCapacity: 8,
          motifRingColors: { ...DEFAULT_MOTIF_RING_COLORS },
          motifSpecialties: DEFAULT_MOTIF_SPECIALTIES.map((s) => ({ ...s })),
          motifOptions: DEFAULT_MOTIF_OPTIONS.map((o) => ({ ...o })),
        }
      },
      paymentCollector: 'nurse',
      currency: DEFAULT_CURRENCY_CODE,
      audioSettings: {
        enablePatientCall: true,
        enableDebtAlert: true,
        enableDiseaseAlert: true,
        enableSystemAlerts: true,
      }
    };

    const DEFAULT_THEME_MIGRATION_KEY = "app_default_theme_ocean_v1";
    const needsOceanDefaultMigration = !localStorage.getItem(DEFAULT_THEME_MIGRATION_KEY);

    try {
      const saved = localStorage.getItem("receptionSettings");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (!parsed.audioSettings) {
          parsed.audioSettings = {
            enablePatientCall: true,
            enableDebtAlert: true,
            enableDiseaseAlert: true,
            enableSystemAlerts: true,
          };
        } else {
          if (parsed.audioSettings.enablePatientCall === undefined) parsed.audioSettings.enablePatientCall = true;
          if (parsed.audioSettings.enableDebtAlert === undefined) parsed.audioSettings.enableDebtAlert = true;
          if (parsed.audioSettings.enableDiseaseAlert === undefined) parsed.audioSettings.enableDiseaseAlert = true;
          if (parsed.audioSettings.enableSystemAlerts === undefined) parsed.audioSettings.enableSystemAlerts = true;
        }
        // Ensure nurse config exists and has new keys
        if (parsed.interfaceConfig && parsed.interfaceConfig.nurse) {
          if (parsed.interfaceConfig.nurse.enabled === undefined) parsed.interfaceConfig.nurse.enabled = true;
          if (parsed.interfaceConfig.nurse.canOpenDossier === undefined) parsed.interfaceConfig.nurse.canOpenDossier = true;
          if (parsed.interfaceConfig.nurse.canEditDossier === undefined) parsed.interfaceConfig.nurse.canEditDossier = false;
          if (parsed.interfaceConfig.nurse.canSeeTreatments === undefined) parsed.interfaceConfig.nurse.canSeeTreatments = true;
          if (parsed.interfaceConfig.nurse.dossierVisibility === undefined) parsed.interfaceConfig.nurse.dossierVisibility = 'full';
        }
        if (parsed.interfaceConfig && parsed.interfaceConfig.doctor) {
          if (parsed.interfaceConfig.doctor.enabled === undefined) parsed.interfaceConfig.doctor.enabled = true;
          if (parsed.interfaceConfig.doctor.calendarMode === undefined) parsed.interfaceConfig.doctor.calendarMode = 'mixed';
          parsed.interfaceConfig.doctor.specialtyCircleStyle = 'illustrated';
          if (parsed.interfaceConfig.doctor.headerGenderColor === undefined) parsed.interfaceConfig.doctor.headerGenderColor = false;
          if (!['header', 'bottom', 'hidden'].includes(parsed.interfaceConfig.doctor.quranButtonPosition)) {
            parsed.interfaceConfig.doctor.quranButtonPosition = 'header';
          }
          if (parsed.interfaceConfig.doctor.showQuranButton === undefined) parsed.interfaceConfig.doctor.showQuranButton = true;
          if (parsed.interfaceConfig.doctor.showRadioButton === undefined) parsed.interfaceConfig.doctor.showRadioButton = true;
          if (needsOceanDefaultMigration && (!parsed.interfaceConfig.doctor.appColorTheme || parsed.interfaceConfig.doctor.appColorTheme === 'blue')) {
            parsed.interfaceConfig.doctor.appColorTheme = DEFAULT_APP_COLOR_THEME;
          } else {
            parsed.interfaceConfig.doctor.appColorTheme = normalizeAppColorTheme(parsed.interfaceConfig.doctor.appColorTheme);
          }
        }
        if (needsOceanDefaultMigration && (!parsed.primaryColor || parsed.primaryColor === '#3b82f6')) {
          parsed.primaryColor = THEME_PRIMARY_HEX[DEFAULT_APP_COLOR_THEME];
        }
        if (needsOceanDefaultMigration) {
          localStorage.setItem(DEFAULT_THEME_MIGRATION_KEY, "1");
        }
        if (parsed.interfaceConfig && parsed.interfaceConfig.waitingRoom) {
          parsed.interfaceConfig.waitingRoom.motifRingColors = {
            ...DEFAULT_MOTIF_RING_COLORS,
            ...(parsed.interfaceConfig.waitingRoom.motifRingColors || {}),
          };
          if (!Array.isArray(parsed.interfaceConfig.waitingRoom.motifSpecialties) || parsed.interfaceConfig.waitingRoom.motifSpecialties.length === 0) {
            const rc = parsed.interfaceConfig.waitingRoom.motifRingColors;
            parsed.interfaceConfig.waitingRoom.motifSpecialties = DEFAULT_MOTIF_SPECIALTIES.map((s) => ({
              ...s,
              color: (rc as any)?.[s.id] || s.color,
            }));
          }
          if (!Array.isArray(parsed.interfaceConfig.waitingRoom.motifOptions)) {
            parsed.interfaceConfig.waitingRoom.motifOptions = DEFAULT_MOTIF_OPTIONS.map((o) => ({ ...o }));
          }
          const parsedCap = Number(parsed.interfaceConfig.waitingRoom.seatCapacity);
          parsed.interfaceConfig.waitingRoom.seatCapacity =
            parsedCap === 10 || parsedCap === 12 || parsedCap === 15 || parsedCap === 8 ? parsedCap : 8;
        }
        if (parsed.logRetentionMonths === undefined) parsed.logRetentionMonths = 6;
        if (parsed.paymentCollector === undefined) parsed.paymentCollector = 'nurse';
        if (!parsed.currency) parsed.currency = DEFAULT_CURRENCY_CODE;
        return parsed;
      }
      if (needsOceanDefaultMigration) {
        localStorage.setItem(DEFAULT_THEME_MIGRATION_KEY, "1");
      }
    } catch (e) {
      console.error("Failed to parse receptionSettings from localStorage", e);
    }
    return defaultSettings;
  });

  // 2. customIP state
  const [customIP, setCustomIPState] = useState<string>(() => {
    return localStorage.getItem("customIP") || window.location.hostname;
  });
  const setCustomIP = (ip: string) => {
    localStorage.setItem("customIP", ip);
    setCustomIPState(ip);
  };

  // 3. tempIP state
  const [tempIP, setTempIP] = useState<string>(customIP);

  // 4. modemPassword state
  const [modemPassword, setModemPasswordState] = useState<string>(() => {
    return localStorage.getItem("modemPassword") || "123456";
  });
  const setModemPassword = (pwd: string) => {
    localStorage.setItem("modemPassword", pwd);
    setModemPasswordState(pwd);
  };

  // 5. lastSyncTime state
  const [lastSyncTime, setLastSyncTimeState] = useState<string | null>(() => {
    return localStorage.getItem("lastSyncTime");
  });
  const setLastSyncTime = (time: string | null) => {
    if (time) {
      localStorage.setItem("lastSyncTime", time);
    } else {
      localStorage.removeItem("lastSyncTime");
    }
    setLastSyncTimeState(time);
  };

  // 6. Settings toggles
  const [isReceptionSettingsOpen, setIsReceptionSettingsOpen] = useState(false);
  const [isDataSettingsOpen, setIsDataSettingsOpen] = useState(false);
  const [isPatientFileSettingsOpen, setIsPatientFileSettingsOpen] = useState(false);

  // 7. sync state variables
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "error" | "success">("idle");
  const [isSyncingManual, setIsSyncingManual] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Sync receptionSettings to local storage
  useEffect(() => {
    localStorage.setItem("receptionSettings", JSON.stringify(receptionSettings));
  }, [receptionSettings]);

  return (
    <SettingsContext.Provider value={{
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
    }}>
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used within a SettingsProvider");
  }
  return context;
};

export const useCurrency = (lang?: string): string => {
  const context = useContext(SettingsContext);
  const code = context?.receptionSettings?.currency || DEFAULT_CURRENCY_CODE;
  return getCurrencySymbol(code, lang);
};

export interface OdfThemePalette {
  theme: AppColorTheme;
  appTheme: AppThemePalette;
  primaryHex: string;
  pageBgClass: string;
  pageBgHex: string;
  headerBg: string;
  cardHeaderBg: string;
  solidBg: string;
  solidBtnClass: string;
  cardBorder: string;
  hoverCardBorder: string;
  headerDividerBorder: string;
  subBorder: string;
  softBg: string;
  altRowBg: string;
  hoverSoftBg: string;
  accentText: string;
  accentHighlight: string;
  accentIcon: string;
  focusBorder: string;
  focusInput: string;
  focusWithinInput: string;
  ringActive: string;
  navActiveClass: string;
  navIdleClass: string;
  dividerClass: string;
  emptyPhotoGrad: string;
}

const ODF_THEME_EXTRAS: Record<
  AppColorTheme,
  Omit<
    OdfThemePalette,
    | 'theme'
    | 'appTheme'
    | 'primaryHex'
    | 'pageBgClass'
    | 'pageBgHex'
    | 'headerBg'
    | 'solidBg'
    | 'softBg'
    | 'accentText'
    | 'accentHighlight'
    | 'accentIcon'
    | 'navActiveClass'
    | 'navIdleClass'
  >
> = {
  ocean: {
    cardHeaderBg: 'bg-[#0e7490]',
    solidBtnClass: 'bg-[#0e7490] hover:bg-[#155e75] text-white',
    cardBorder: 'border-cyan-300/80',
    hoverCardBorder: 'hover:border-cyan-400',
    headerDividerBorder: 'border-cyan-300/30',
    subBorder: 'border-cyan-200/90',
    altRowBg: 'bg-[#d8eef5]',
    hoverSoftBg: 'hover:bg-cyan-50',
    focusBorder: 'focus:border-cyan-700',
    focusInput: 'focus:border-cyan-700 focus:ring-cyan-700/20',
    focusWithinInput: 'focus-within:border-cyan-700 focus-within:ring-cyan-700/20',
    ringActive: 'ring-2 ring-cyan-300',
    dividerClass: 'bg-cyan-700/20',
    emptyPhotoGrad: 'from-slate-800 via-[#0e7490] to-slate-900',
  },
  blue: {
    cardHeaderBg: 'bg-[#1e3271]',
    solidBtnClass: 'bg-[#1e3271] hover:bg-[#1e40af] text-white',
    cardBorder: 'border-blue-300/80',
    hoverCardBorder: 'hover:border-blue-400',
    headerDividerBorder: 'border-blue-300/30',
    subBorder: 'border-blue-200/90',
    altRowBg: 'bg-[#dbe3fa]',
    hoverSoftBg: 'hover:bg-blue-50',
    focusBorder: 'focus:border-blue-700',
    focusInput: 'focus:border-blue-700 focus:ring-blue-700/20',
    focusWithinInput: 'focus-within:border-blue-700 focus-within:ring-blue-700/20',
    ringActive: 'ring-2 ring-blue-300',
    dividerClass: 'bg-blue-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#1e3271] to-slate-900',
  },
  pink: {
    cardHeaderBg: 'bg-[#db2777]',
    solidBtnClass: 'bg-[#db2777] hover:bg-[#be185d] text-white',
    cardBorder: 'border-pink-300/80',
    hoverCardBorder: 'hover:border-pink-400',
    headerDividerBorder: 'border-pink-300/30',
    subBorder: 'border-pink-200/90',
    altRowBg: 'bg-[#fad8e8]',
    hoverSoftBg: 'hover:bg-pink-50',
    focusBorder: 'focus:border-pink-600',
    focusInput: 'focus:border-pink-600 focus:ring-pink-600/20',
    focusWithinInput: 'focus-within:border-pink-600 focus-within:ring-pink-600/20',
    ringActive: 'ring-2 ring-pink-300',
    dividerClass: 'bg-pink-700/20',
    emptyPhotoGrad: 'from-slate-800 via-[#9d174d] to-slate-900',
  },
  gray: {
    cardHeaderBg: 'bg-[#334155]',
    solidBtnClass: 'bg-[#334155] hover:bg-[#1e293b] text-white',
    cardBorder: 'border-slate-300/90',
    hoverCardBorder: 'hover:border-slate-400',
    headerDividerBorder: 'border-slate-400/30',
    subBorder: 'border-slate-200',
    altRowBg: 'bg-[#d8dee6]',
    hoverSoftBg: 'hover:bg-slate-100',
    focusBorder: 'focus:border-slate-700',
    focusInput: 'focus:border-slate-700 focus:ring-slate-700/20',
    focusWithinInput: 'focus-within:border-slate-700 focus-within:ring-slate-700/20',
    ringActive: 'ring-2 ring-slate-300',
    dividerClass: 'bg-slate-600/20',
    emptyPhotoGrad: 'from-slate-800 via-slate-700 to-slate-900',
  },
  emerald: {
    cardHeaderBg: 'bg-[#0f766e]',
    solidBtnClass: 'bg-[#0f766e] hover:bg-[#0d5f59] text-white',
    cardBorder: 'border-emerald-300/80',
    hoverCardBorder: 'hover:border-emerald-400',
    headerDividerBorder: 'border-emerald-300/30',
    subBorder: 'border-emerald-200/90',
    altRowBg: 'bg-[#d1ece3]',
    hoverSoftBg: 'hover:bg-emerald-50',
    focusBorder: 'focus:border-emerald-700',
    focusInput: 'focus:border-emerald-700 focus:ring-emerald-700/20',
    focusWithinInput: 'focus-within:border-emerald-700 focus-within:ring-emerald-700/20',
    ringActive: 'ring-2 ring-emerald-300',
    dividerClass: 'bg-emerald-800/20',
    emptyPhotoGrad: 'from-slate-800 via-[#0f766e] to-slate-900',
  },
  purple: {
    cardHeaderBg: 'bg-[#5b21b6]',
    solidBtnClass: 'bg-[#5b21b6] hover:bg-[#4c1d95] text-white',
    cardBorder: 'border-violet-300/80',
    hoverCardBorder: 'hover:border-violet-400',
    headerDividerBorder: 'border-violet-300/30',
    subBorder: 'border-violet-200/90',
    altRowBg: 'bg-[#e3daf9]',
    hoverSoftBg: 'hover:bg-violet-50',
    focusBorder: 'focus:border-violet-700',
    focusInput: 'focus:border-violet-700 focus:ring-violet-700/20',
    focusWithinInput: 'focus-within:border-violet-700 focus-within:ring-violet-700/20',
    ringActive: 'ring-2 ring-violet-300',
    dividerClass: 'bg-violet-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#5b21b6] to-slate-900',
  },
  amber: {
    cardHeaderBg: 'bg-[#b45309]',
    solidBtnClass: 'bg-[#b45309] hover:bg-[#92400e] text-white',
    cardBorder: 'border-amber-300/80',
    hoverCardBorder: 'hover:border-amber-400',
    headerDividerBorder: 'border-amber-300/30',
    subBorder: 'border-amber-200/90',
    altRowBg: 'bg-[#f8e7c3]',
    hoverSoftBg: 'hover:bg-amber-50',
    focusBorder: 'focus:border-amber-700',
    focusInput: 'focus:border-amber-700 focus:ring-amber-700/20',
    focusWithinInput: 'focus-within:border-amber-700 focus-within:ring-amber-700/20',
    ringActive: 'ring-2 ring-amber-300',
    dividerClass: 'bg-amber-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#92400e] to-slate-900',
  },
  burgundy: {
    cardHeaderBg: 'bg-[#881337]',
    solidBtnClass: 'bg-[#881337] hover:bg-[#4c0519] text-white',
    cardBorder: 'border-rose-300/80',
    hoverCardBorder: 'hover:border-rose-400',
    headerDividerBorder: 'border-rose-300/30',
    subBorder: 'border-rose-200/90',
    altRowBg: 'bg-[#f5d5de]',
    hoverSoftBg: 'hover:bg-rose-50',
    focusBorder: 'focus:border-rose-800',
    focusInput: 'focus:border-rose-800 focus:ring-rose-800/20',
    focusWithinInput: 'focus-within:border-rose-800 focus-within:ring-rose-800/20',
    ringActive: 'ring-2 ring-rose-300',
    dividerClass: 'bg-rose-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#881337] to-slate-900',
  },
  fjord_gold: {
    cardHeaderBg: 'bg-gradient-to-r from-[#102a43] via-[#134e4a] to-[#0f766e]',
    solidBtnClass: 'bg-[#102a43] hover:bg-[#0f766e] text-white',
    cardBorder: 'border-teal-400/70',
    hoverCardBorder: 'hover:border-teal-400',
    headerDividerBorder: 'border-amber-300/30',
    subBorder: 'border-teal-200/90',
    altRowBg: 'bg-[#dceceb]',
    hoverSoftBg: 'hover:bg-teal-50',
    focusBorder: 'focus:border-teal-700',
    focusInput: 'focus:border-teal-700 focus:ring-teal-700/20',
    focusWithinInput: 'focus-within:border-teal-700 focus-within:ring-teal-700/20',
    ringActive: 'ring-2 ring-amber-300',
    dividerClass: 'bg-teal-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#102a43] to-slate-900',
  },
  terracotta_sage: {
    cardHeaderBg: 'bg-gradient-to-r from-[#1b4332] via-[#2d6a4f] to-[#40916c]',
    solidBtnClass: 'bg-[#1b4332] hover:bg-[#c2410c] text-white',
    cardBorder: 'border-emerald-400/70',
    hoverCardBorder: 'hover:border-emerald-400',
    headerDividerBorder: 'border-orange-300/30',
    subBorder: 'border-emerald-200/90',
    altRowBg: 'bg-[#e1ede4]',
    hoverSoftBg: 'hover:bg-emerald-50',
    focusBorder: 'focus:border-emerald-800',
    focusInput: 'focus:border-emerald-800 focus:ring-emerald-800/20',
    focusWithinInput: 'focus-within:border-emerald-800 focus-within:ring-emerald-800/20',
    ringActive: 'ring-2 ring-orange-300',
    dividerClass: 'bg-emerald-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#1b4332] to-slate-900',
  },
  indigo_coral: {
    cardHeaderBg: 'bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#4338ca]',
    solidBtnClass: 'bg-[#312e81] hover:bg-[#e11d48] text-white',
    cardBorder: 'border-indigo-400/70',
    hoverCardBorder: 'hover:border-indigo-400',
    headerDividerBorder: 'border-rose-300/30',
    subBorder: 'border-indigo-200/90',
    altRowBg: 'bg-[#e1e4fa]',
    hoverSoftBg: 'hover:bg-indigo-50',
    focusBorder: 'focus:border-indigo-700',
    focusInput: 'focus:border-indigo-700 focus:ring-indigo-700/20',
    focusWithinInput: 'focus-within:border-indigo-700 focus-within:ring-indigo-700/20',
    ringActive: 'ring-2 ring-rose-300',
    dividerClass: 'bg-indigo-900/20',
    emptyPhotoGrad: 'from-slate-800 via-[#312e81] to-slate-900',
  },
  espresso_mint: {
    cardHeaderBg: 'bg-gradient-to-r from-[#292524] via-[#3f3a36] to-[#065f46]',
    solidBtnClass: 'bg-[#292524] hover:bg-[#059669] text-white',
    cardBorder: 'border-emerald-400/70',
    hoverCardBorder: 'hover:border-emerald-400',
    headerDividerBorder: 'border-emerald-300/30',
    subBorder: 'border-emerald-200/90',
    altRowBg: 'bg-[#dfece6]',
    hoverSoftBg: 'hover:bg-emerald-50',
    focusBorder: 'focus:border-emerald-800',
    focusInput: 'focus:border-emerald-800 focus:ring-emerald-800/20',
    focusWithinInput: 'focus-within:border-emerald-800 focus-within:ring-emerald-800/20',
    ringActive: 'ring-2 ring-emerald-300',
    dividerClass: 'bg-stone-700/20',
    emptyPhotoGrad: 'from-slate-800 via-[#292524] to-slate-900',
  },
};

export const getOdfThemePalette = (theme: AppColorTheme): OdfThemePalette => {
  const normalized = normalizeAppColorTheme(theme);
  const appTheme = APP_THEME_PALETTES[normalized];
  const extras = ODF_THEME_EXTRAS[normalized];
  return {
    theme: normalized,
    appTheme,
    primaryHex: getThemePrimaryHex(normalized),
    pageBgClass: appTheme.pageBgClass,
    pageBgHex: appTheme.pageBgHex,
    headerBg: appTheme.headerBg,
    solidBg: appTheme.tableHeadBgClass,
    softBg: appTheme.historySummaryBgClass,
    accentText: appTheme.odontogramDetailText,
    accentHighlight: appTheme.odontogramDetailPlus,
    accentIcon: appTheme.modalSubText,
    navActiveClass: `bg-white ${appTheme.odontogramDetailText} border-white shadow-md`,
    navIdleClass: 'bg-white/15 hover:bg-white/25 text-white border-white/25 shadow-sm',
    ...extras,
  };
};

export const useOdfTheme = (): OdfThemePalette => {
  const context = useContext(SettingsContext);
  const theme = normalizeAppColorTheme(
    context?.receptionSettings?.interfaceConfig?.doctor?.appColorTheme
  );
  return getOdfThemePalette(theme);
};

