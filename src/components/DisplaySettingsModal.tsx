import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Layout, Save, Volume2, PhoneCall, AlertTriangle, Bell, HeartPulse,
  CreditCard, Stethoscope, UserCheck, Check, BookOpen, Radio
} from 'lucide-react';
import { getTranslation, Language } from '../lib/translations';
import { DEFAULT_MOTIF_RING_COLORS, MotifRingColors, AppColorTheme, normalizeAppColorTheme, APP_THEME_PALETTES, getThemePrimaryHex } from '../context/SettingsContext';

// High-contrast, theme-adaptive footer button styles for the popup modal so buttons remain unmistakable on every color theme
const MODAL_FOOTER_BTN_STYLES: Record<AppColorTheme, { saveActive: string; saveIconBg: string; closeBtn: string }> = {
  ocean: {
    saveActive: 'bg-white hover:bg-cyan-50 text-[#0c4a6e] border-2 border-cyan-100 shadow-[0_6px_20px_rgba(8,51,68,0.45)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#0e7490] text-white',
    closeBtn: 'bg-cyan-950/35 hover:bg-cyan-950/55 text-white border border-white/45',
  },
  blue: {
    saveActive: 'bg-white hover:bg-blue-50 text-[#1e3271] border-2 border-blue-100 shadow-[0_6px_20px_rgba(15,23,42,0.45)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#2563eb] text-white',
    closeBtn: 'bg-blue-950/35 hover:bg-blue-950/55 text-white border border-white/45',
  },
  pink: {
    saveActive: 'bg-white hover:bg-pink-50 text-[#9d174d] border-2 border-white shadow-[0_6px_20px_rgba(131,24,67,0.35)] ring-2 ring-white/60 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#db2777] text-white',
    closeBtn: 'bg-rose-950/25 hover:bg-rose-950/40 text-white border border-white/60',
  },
  gray: {
    saveActive: 'bg-white hover:bg-slate-50 text-[#0f172a] border-2 border-slate-100 shadow-[0_6px_20px_rgba(15,23,42,0.5)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#334155] text-white',
    closeBtn: 'bg-slate-900/40 hover:bg-slate-900/60 text-white border border-white/40',
  },
  emerald: {
    saveActive: 'bg-white hover:bg-emerald-50 text-[#064e3b] border-2 border-emerald-100 shadow-[0_6px_20px_rgba(2,44,34,0.45)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#0f766e] text-white',
    closeBtn: 'bg-teal-950/35 hover:bg-teal-950/55 text-white border border-white/45',
  },
  purple: {
    saveActive: 'bg-white hover:bg-violet-50 text-[#4c1d95] border-2 border-violet-100 shadow-[0_6px_20px_rgba(46,16,101,0.45)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#6d28d9] text-white',
    closeBtn: 'bg-purple-950/35 hover:bg-purple-950/55 text-white border border-white/45',
  },
  amber: {
    saveActive: 'bg-white hover:bg-amber-50 text-[#78350f] border-2 border-amber-100 shadow-[0_6px_20px_rgba(69,26,3,0.45)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#b45309] text-white',
    closeBtn: 'bg-amber-950/30 hover:bg-amber-950/50 text-white border border-white/50',
  },
  burgundy: {
    saveActive: 'bg-white hover:bg-rose-50 text-[#881337] border-2 border-rose-100 shadow-[0_6px_20px_rgba(76,5,25,0.5)] ring-2 ring-white/45 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#9f1239] text-white',
    closeBtn: 'bg-rose-950/35 hover:bg-rose-950/55 text-white border border-white/45',
  },
  fjord_gold: {
    saveActive: 'bg-white hover:bg-teal-50 text-[#102a43] border-2 border-teal-100 shadow-[0_6px_20px_rgba(16,42,67,0.45)] ring-2 ring-amber-300/50 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#0f766e] text-white',
    closeBtn: 'bg-[#102a43]/40 hover:bg-[#102a43]/60 text-white border border-white/45',
  },
  terracotta_sage: {
    saveActive: 'bg-white hover:bg-emerald-50 text-[#1b4332] border-2 border-emerald-100 shadow-[0_6px_20px_rgba(27,67,50,0.45)] ring-2 ring-orange-300/50 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#c2410c] text-white',
    closeBtn: 'bg-[#1b4332]/40 hover:bg-[#1b4332]/60 text-white border border-white/45',
  },
  indigo_coral: {
    saveActive: 'bg-white hover:bg-indigo-50 text-[#1e1b4b] border-2 border-indigo-100 shadow-[0_6px_20px_rgba(30,27,75,0.45)] ring-2 ring-rose-300/50 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#e11d48] text-white',
    closeBtn: 'bg-[#1e1b4b]/40 hover:bg-[#1e1b4b]/60 text-white border border-white/45',
  },
  espresso_mint: {
    saveActive: 'bg-white hover:bg-emerald-50 text-[#292524] border-2 border-emerald-100 shadow-[0_6px_20px_rgba(41,37,36,0.45)] ring-2 ring-amber-300/50 active:scale-95 cursor-pointer',
    saveIconBg: 'bg-[#059669] text-white',
    closeBtn: 'bg-[#292524]/40 hover:bg-[#292524]/60 text-white border border-white/45',
  },
};

interface DisplaySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  settings: any;
  onSave: (newSettings: any) => void;
  t?: any;
  isInline?: boolean;
}

const DisplaySettingsModal: React.FC<DisplaySettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  settings,
  onSave,
  isInline
}) => {
  const normalizeWaitingRoomConfig = React.useCallback((wr: any) => ({
    ...(wr || {}),
    showTicker: wr?.showTicker !== false,
    showClock: wr?.showClock !== false,
    showStats: wr?.showStats !== false,
    showAnesthesia: wr?.showAnesthesia !== false,
    showWaitDuration: wr?.showWaitDuration !== false,
    showReason: wr?.showReason !== false,
    showPhone: Boolean(wr?.showPhone),
    showAgeGender: wr?.showAgeGender !== false,
    showDailyNum: wr?.showDailyNum !== false,
    showStatus: wr?.showStatus !== false,
    showIPAddress: Boolean(wr?.showIPAddress),
    showQuranWidget: wr?.showQuranWidget !== false,
    showSupplicationsWidget: wr?.showSupplicationsWidget !== false,
    showDateTimeWidget: wr?.showDateTimeWidget !== false,
    showQuickPatientBubble: wr?.showQuickPatientBubble !== false,
    showCall: Boolean(wr?.showCall),
    showConfirmRdv: wr?.showConfirmRdv !== false,
    viewMode: (wr?.viewMode === 'compact' ? 'compact' : 'table') as 'table' | 'compact',
    motifRingColors: {
      ...DEFAULT_MOTIF_RING_COLORS,
      ...(wr?.motifRingColors || {}),
    },
  }), []);

  const [localConfig, setLocalConfig] = React.useState(() =>
    normalizeWaitingRoomConfig(settings?.interfaceConfig?.waitingRoom)
  );

  const normalizeAudioSettings = React.useCallback((audio: any) => ({
    enablePatientCall: audio?.enablePatientCall !== false && audio?.enablePatientCall !== 'false',
    enableDebtAlert: audio?.enableDebtAlert !== false && audio?.enableDebtAlert !== 'false',
    enableDiseaseAlert: audio?.enableDiseaseAlert !== false && audio?.enableDiseaseAlert !== 'false',
    enableSystemAlerts: audio?.enableSystemAlerts !== false && audio?.enableSystemAlerts !== 'false',
  }), []);

  const [localAudioSettings, setLocalAudioSettings] = React.useState(() =>
    normalizeAudioSettings(settings?.audioSettings)
  );

  const [paymentCollector, setPaymentCollector] = React.useState<'nurse' | 'doctor'>(
    settings?.paymentCollector || 'nurse'
  );

  const [showQuranButton, setShowQuranButton] = React.useState<boolean>(
    settings?.interfaceConfig?.doctor?.showQuranButton !== false
  );

  const [showRadioButton, setShowRadioButton] = React.useState<boolean>(
    settings?.interfaceConfig?.doctor?.showRadioButton !== false
  );

  const appColorTheme: AppColorTheme = normalizeAppColorTheme(
    settings?.interfaceConfig?.doctor?.appColorTheme
  );
  const themePalette = APP_THEME_PALETTES[appColorTheme];

  React.useEffect(() => {
    if (isOpen) {
      setLocalConfig(normalizeWaitingRoomConfig(settings?.interfaceConfig?.waitingRoom));
      setPaymentCollector(settings?.paymentCollector || 'nurse');
      setLocalAudioSettings(normalizeAudioSettings(settings?.audioSettings));
      setShowQuranButton(settings?.interfaceConfig?.doctor?.showQuranButton !== false);
      setShowRadioButton(settings?.interfaceConfig?.doctor?.showRadioButton !== false);
    }
  }, [isOpen, settings, normalizeWaitingRoomConfig, normalizeAudioSettings]);

  const trans = getTranslation(lang);
  const t = trans.displaySettings;

  const buildSnapshot = React.useCallback(
    (
      wr: any,
      audio: any,
      collector: 'nurse' | 'doctor',
      quranVisible: boolean,
      radioVisible: boolean
    ) => {
      const normalizedWr = normalizeWaitingRoomConfig(wr);
      const normalizedAudio = normalizeAudioSettings(audio);
      const colorsState: Record<string, string> = {};
      (Object.keys(DEFAULT_MOTIF_RING_COLORS) as Array<keyof MotifRingColors>).forEach((key) => {
        const raw = normalizedWr.motifRingColors?.[key] || DEFAULT_MOTIF_RING_COLORS[key];
        colorsState[key] = String(raw).trim().toLowerCase();
      });

      return JSON.stringify({
        colors: colorsState,
        audio: normalizedAudio,
        paymentCollector: collector === 'doctor' ? 'doctor' : 'nurse',
        viewMode: normalizedWr.viewMode,
        showQuranButton: quranVisible,
        showRadioButton: radioVisible,
      });
    },
    [normalizeWaitingRoomConfig, normalizeAudioSettings]
  );

  const baselineSnapshot = React.useMemo(
    () =>
      buildSnapshot(
        settings?.interfaceConfig?.waitingRoom,
        settings?.audioSettings,
        settings?.paymentCollector || 'nurse',
        settings?.interfaceConfig?.doctor?.showQuranButton !== false,
        settings?.interfaceConfig?.doctor?.showRadioButton !== false
      ),
    [settings, buildSnapshot]
  );

  const currentSnapshot = React.useMemo(
    () =>
      buildSnapshot(
        localConfig,
        localAudioSettings,
        paymentCollector,
        showQuranButton,
        showRadioButton
      ),
    [localConfig, localAudioSettings, paymentCollector, showQuranButton, showRadioButton, buildSnapshot]
  );

  const hasChanges = currentSnapshot !== baselineSnapshot;

  const buildNextSettings = React.useCallback(
    (overrides?: {
      waitingRoom?: any;
      audioSettings?: any;
      paymentCollector?: 'nurse' | 'doctor';
      showQuranButton?: boolean;
      showRadioButton?: boolean;
    }) => {
      const nextWr = overrides?.waitingRoom ?? localConfig;
      const nextAudio = overrides?.audioSettings ?? localAudioSettings;
      const nextCollector = overrides?.paymentCollector ?? paymentCollector;
      const nextShowQuran = overrides?.showQuranButton ?? showQuranButton;
      const nextShowRadio = overrides?.showRadioButton ?? showRadioButton;
      return {
        ...settings,
        primaryColor: settings?.primaryColor || getThemePrimaryHex(appColorTheme),
        paymentCollector: nextCollector,
        audioSettings: nextAudio,
        interfaceConfig: {
          ...settings?.interfaceConfig,
          doctor: {
            ...settings?.interfaceConfig?.doctor,
            specialtyCircleStyle: 'illustrated' as const,
            headerGenderColor: false,
            quranButtonPosition: 'header' as const,
            showQuranButton: nextShowQuran,
            showRadioButton: nextShowRadio,
            appColorTheme,
          },
          waitingRoom: {
            ...settings?.interfaceConfig?.waitingRoom,
            ...nextWr,
            motifRingColors: {
              ...DEFAULT_MOTIF_RING_COLORS,
              ...(nextWr?.motifRingColors || {}),
            },
          },
        },
      };
    },
    [settings, localConfig, localAudioSettings, paymentCollector, showQuranButton, showRadioButton, appColorTheme]
  );

  const selectPaymentCollector = (nextCollector: 'nurse' | 'doctor') => {
    setPaymentCollector(nextCollector);
    if (isInline && nextCollector !== paymentCollector) {
      onSave(buildNextSettings({ paymentCollector: nextCollector }));
    }
  };

  const toggleAudioField = (field: string) => {
    const nextAudio = {
      ...localAudioSettings,
      [field]: !((localAudioSettings as any)?.[field] !== false && (localAudioSettings as any)?.[field] !== 'false'),
    };
    setLocalAudioSettings(nextAudio);
    if (isInline) {
      onSave(buildNextSettings({ audioSettings: nextAudio }));
    }
  };

  const toggleHeaderIcon = (target: 'quran' | 'radio') => {
    if (target === 'quran') {
      const nextVal = !showQuranButton;
      setShowQuranButton(nextVal);
      if (isInline) {
        onSave(buildNextSettings({ showQuranButton: nextVal }));
      }
    } else {
      const nextVal = !showRadioButton;
      setShowRadioButton(nextVal);
      if (isInline) {
        onSave(buildNextSettings({ showRadioButton: nextVal }));
      }
    }
  };

  const handleSave = () => {
    if (!hasChanges) return;
    onSave(buildNextSettings());
    onClose();
  };

  const modalFooterStyle = MODAL_FOOTER_BTN_STYLES[appColorTheme] || MODAL_FOOTER_BTN_STYLES.ocean;

  if (!isOpen && !isInline) return null;

  const content = (
    <div 
      className={isInline 
        ? "w-full flex flex-col text-start" 
        : "bg-white w-full max-h-[90vh] sm:max-h-[85vh] sm:max-w-4xl rounded-2xl shadow-2xl flex flex-col overflow-hidden border border-slate-200"
      }
      dir={lang === "ar" ? "rtl" : "ltr"}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header (modal uniquement) */}
      {!isInline && (
        <div className={`px-6 py-4.5 ${themePalette.settingsHeaderBg} border-b border-slate-200/80 flex items-center justify-between gap-4 shrink-0 transition-colors`}>
          <div className="flex items-center gap-3.5">
            <div className={`w-10 h-10 rounded-xl ${themePalette.settingsIconBg} text-white flex items-center justify-center shrink-0 shadow-xs`}>
              <Layout size={20} className="stroke-[2.2]" />
            </div>
            <h2 className="text-lg sm:text-xl font-black text-[#fefefe] tracking-tight leading-tight">
              {t.title}
            </h2>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="w-8 h-8 flex items-center justify-center bg-white text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-all border border-slate-200/80 shrink-0 cursor-pointer"
            title={t.close}
          >
            <X size={18} />
          </button>
        </div>
      )}

      {/* Content */}
      <div className={isInline ? "w-full space-y-7" : `flex-1 p-5 sm:p-7 overflow-y-auto custom-scrollbar space-y-7 ${themePalette.settingsBgClass}`}>

        {/* Section 1: Responsabilité des règlements */}
        <div>
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-blue-600/10 text-blue-700 border border-blue-200/80 flex items-center justify-center shrink-0">
              <CreditCard size={15} className="stroke-[2.3]" />
            </div>
            <h3 className="text-[13px] sm:text-sm font-black text-slate-900 uppercase tracking-wide">
              {t.sections?.paymentResponsibility || (lang === 'ar' ? 'مسؤولية تحصيل المبالغ والمدفوعات' : lang === 'en' ? 'Payment collection responsibility' : 'Responsabilité des Règlements')}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {/* Option Nurse */}
            <button
              type="button"
              onClick={() => selectPaymentCollector('nurse')}
              className={`flex items-center gap-3.5 p-4 rounded-xl border transition-all text-start cursor-pointer relative ${
                paymentCollector === 'nurse'
                  ? 'bg-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                paymentCollector === 'nurse'
                  ? 'bg-blue-50 text-blue-600 border border-blue-200'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
              }`}>
                <UserCheck size={18} className="stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <h4 className="text-sm font-bold text-slate-900 leading-tight">
                  {t.sections?.nurseCollects || (lang === 'ar' ? "الممرضة تستلم المدفوعات" : lang === 'en' ? "Nurse collects payment" : "L'infirmière encaisse")}
                </h4>
              </div>

              {/* Radio Indicator */}
              <div className="absolute top-1/2 -translate-y-1/2 right-4 rtl:right-auto rtl:left-4">
                <div className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  paymentCollector === 'nurse' ? 'border-blue-600' : 'border-slate-300'
                }`}>
                  {paymentCollector === 'nurse' && (
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  )}
                </div>
              </div>
            </button>

            {/* Option Doctor */}
            <button
              type="button"
              onClick={() => selectPaymentCollector('doctor')}
              className={`flex items-center gap-3.5 p-4 rounded-xl border transition-all text-start cursor-pointer relative ${
                paymentCollector === 'doctor'
                  ? 'bg-white border-blue-500 ring-2 ring-blue-500/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                paymentCollector === 'doctor'
                  ? 'bg-blue-50 text-blue-600 border border-blue-200'
                  : 'bg-slate-100 text-slate-400 border border-slate-200'
              }`}>
                <Stethoscope size={18} className="stroke-[2.2]" />
              </div>
              <div className="flex-1 min-w-0 pr-6">
                <h4 className="text-sm font-bold text-slate-900 leading-tight">
                  {t.sections?.doctorCollects || (lang === 'ar' ? "الطبيب يستلم المدفوعات" : lang === 'en' ? "Doctor collects payment" : "Le médecin encaisse")}
                </h4>
              </div>

              {/* Radio Indicator */}
              <div className="absolute top-1/2 -translate-y-1/2 right-4 rtl:right-auto rtl:left-4">
                <div className={`w-4.5 h-4.5 rounded-full border-2 flex items-center justify-center transition-colors ${
                  paymentCollector === 'doctor' ? 'border-blue-600' : 'border-slate-300'
                }`}>
                  {paymentCollector === 'doctor' && (
                    <div className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                  )}
                </div>
              </div>
            </button>
          </div>
        </div>

        {/* Section 3: Audio & Notifications */}
        {trans.audioSettings && (
          <div className="pt-6 border-t border-slate-200/80">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-7 h-7 rounded-lg bg-blue-600/10 text-blue-700 border border-blue-200/80 flex items-center justify-center shrink-0">
                <Volume2 size={15} className="stroke-[2.3]" />
              </div>
              <h3 className="text-[13px] sm:text-sm font-black text-slate-900 uppercase tracking-wide">
                {trans.audioSettings.title}
              </h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'enablePatientCall', icon: PhoneCall },
                { key: 'enableDebtAlert', icon: AlertTriangle },
                {
                  key: 'enableDiseaseAlert',
                  icon: HeartPulse,
                  fallback: {
                    label: lang === 'ar' ? "التنبيه الصوتي للأمراض والسوابق" : lang === 'en' ? "Medical condition voice alert" : "Alerte vocale des maladies",
                    desc: lang === 'ar'
                      ? "تنبيه صوتي عند فتح ملف المريض في حال وجود مرض مزمن أو سابقة طبية."
                      : lang === 'en'
                      ? "Announce aloud when opening a dossier if the patient has a disease or medical history."
                      : "Annoncer de vive voix si le patient a une maladie ou un antécédent médical à l'ouverture de sa fiche."
                  }
                },
                { key: 'enableSystemAlerts', icon: Bell }
              ].map(({ key, icon: IconComponent, fallback }) => {
                const isEnabled = (localAudioSettings as any)[key] !== false && (localAudioSettings as any)[key] !== 'false';
                const info = (trans.audioSettings as any)[key] || fallback;
                if (!info) return null;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => toggleAudioField(key)}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all text-start cursor-pointer group bg-white ${
                      isEnabled 
                        ? 'border-blue-200 shadow-xs ring-1 ring-blue-500/10' 
                        : 'border-slate-200/80 hover:border-slate-300 opacity-75 hover:opacity-100'
                    }`}
                  >
                    <div className={`w-9 h-9 rounded-lg transition-colors flex items-center justify-center shrink-0 ${
                      isEnabled 
                        ? 'bg-blue-50 text-blue-600 border border-blue-200/80' 
                        : 'bg-slate-100 text-slate-400 border border-slate-200/60'
                    }`}>
                      <IconComponent size={17} className="stroke-[2.2]" />
                    </div>

                    <div className="flex-1 min-w-0 pr-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-xs sm:text-sm font-bold leading-tight ${
                          isEnabled ? 'text-slate-900' : 'text-slate-600'
                        }`}>
                          {info.label}
                        </span>

                        {/* Switch Pill */}
                        <div className={`w-9 h-5 rounded-full transition-colors flex items-center px-0.5 shrink-0 ${
                          isEnabled ? 'bg-blue-600' : 'bg-slate-200'
                        }`}>
                          <div className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform transform ${
                            isEnabled ? 'translate-x-4' : 'translate-x-0'
                          }`} />
                        </div>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
        {/* Section 4: Affichage des icônes Coran & Radio */}
        <div className="pt-6 border-t border-slate-200/80">
          <div className="flex items-center gap-2.5 mb-4">
            <div className="w-7 h-7 rounded-lg bg-emerald-600/10 text-emerald-700 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <Radio size={15} className="stroke-[2.3]" />
            </div>
            <h3 className="text-[13px] sm:text-sm font-black text-slate-900 uppercase tracking-wide">
              Icônes Coran et Radio
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Bouton Coran */}
            <button
              type="button"
              onClick={() => toggleHeaderIcon('quran')}
              aria-pressed={showQuranButton}
              className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all text-start cursor-pointer group bg-white ${
                showQuranButton
                  ? 'border-emerald-200 shadow-xs ring-1 ring-emerald-500/10'
                  : 'border-slate-200/80 hover:border-slate-300 opacity-75 hover:opacity-100'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg transition-colors flex items-center justify-center shrink-0 ${
                showQuranButton
                  ? 'bg-emerald-50 text-emerald-600 border border-emerald-200/80'
                  : 'bg-slate-100 text-slate-400 border border-slate-200/60'
              }`}>
                <BookOpen size={17} className="stroke-[2.2]" />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`block text-xs sm:text-sm font-bold leading-tight ${
                      showQuranButton ? 'text-slate-900' : 'text-slate-600'
                    }`}>
                      Icône Coran
                    </span>
                    <span className="block text-[11px] font-medium text-slate-500 mt-0.5 truncate">
                      {showQuranButton ? 'Affichée' : 'Masquée'}
                    </span>
                  </div>

                  <div className={`w-9 h-5 rounded-full transition-colors flex items-center px-0.5 shrink-0 ${
                    showQuranButton ? 'bg-emerald-600' : 'bg-slate-200'
                  }`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform transform ${
                      showQuranButton ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </div>
                </div>
              </div>
            </button>

            {/* Bouton Radio */}
            <button
              type="button"
              onClick={() => toggleHeaderIcon('radio')}
              aria-pressed={showRadioButton}
              className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all text-start cursor-pointer group bg-white ${
                showRadioButton
                  ? 'border-rose-200 shadow-xs ring-1 ring-rose-500/10'
                  : 'border-slate-200/80 hover:border-slate-300 opacity-75 hover:opacity-100'
              }`}
            >
              <div className={`w-9 h-9 rounded-lg transition-colors flex items-center justify-center shrink-0 ${
                showRadioButton
                  ? 'bg-rose-50 text-rose-600 border border-rose-200/80'
                  : 'bg-slate-100 text-slate-400 border border-slate-200/60'
              }`}>
                <Radio size={17} className="stroke-[2.2]" />
              </div>

              <div className="flex-1 min-w-0 pr-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className={`block text-xs sm:text-sm font-bold leading-tight ${
                      showRadioButton ? 'text-slate-900' : 'text-slate-600'
                    }`}>
                      Icône Radio
                    </span>
                    <span className="block text-[11px] font-medium text-slate-500 mt-0.5 truncate">
                      {showRadioButton ? 'Affichée' : 'Masquée'}
                    </span>
                  </div>

                  <div className={`w-9 h-5 rounded-full transition-colors flex items-center px-0.5 shrink-0 ${
                    showRadioButton ? 'bg-rose-600' : 'bg-slate-200'
                  }`}>
                    <div className={`w-4 h-4 rounded-full bg-white shadow-xs transition-transform transform ${
                      showRadioButton ? 'translate-x-4' : 'translate-x-0'
                    }`} />
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Footer / Save Action (fenêtre modale uniquement ; en mode onglet intégré chaque choix est appliqué instantanément) */}
      {!isInline && (
        <div className={`px-6 py-4 ${themePalette.settingsHeaderBg} border-t border-white/20 flex items-center justify-between gap-3 shrink-0 transition-colors`}>
          <button
            type="button"
            onClick={onClose}
            className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${modalFooterStyle.closeBtn}`}
          >
            {t.close}
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={!hasChanges}
            className={`px-5 py-2 rounded-xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2.5 transition-all ${
              hasChanges
                ? modalFooterStyle.saveActive
                : 'bg-white/20 text-white/90 border border-white/40 shadow-none cursor-not-allowed backdrop-blur-2xs'
            }`}
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                hasChanges ? modalFooterStyle.saveIconBg : 'bg-white/20 text-white'
              }`}
            >
              <Save size={14} className="stroke-[2.5]" />
            </span>
            <span>{t.save}</span>
          </button>
        </div>
      )}
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div 
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.98, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 10 }}
            transition={{ duration: 0.2 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl"
          >
            {content}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default DisplaySettingsModal;
