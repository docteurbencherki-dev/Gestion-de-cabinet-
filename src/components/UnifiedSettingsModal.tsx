import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Building2, Palette, Tags, Stethoscope,
  HardDrive,
  Activity, Server,
  Trash2, AlertTriangle, Hourglass, Lock, X
} from 'lucide-react';
import { Language } from '../lib/translations';
import { Patient, Treatment } from '../types';
import { APP_THEME_PALETTES, normalizeAppColorTheme } from '../context/SettingsContext';
import { useAuth } from '../context/AuthContext';
import { getApiBaseUrl } from '../lib/apiConfig';

// Import our inline-capable sub-settings components
import ClinicSettingsModal from './ClinicSettingsModal';
import DisplaySettingsModal from './DisplaySettingsModal';
import MotifSettingsPanel from './MotifSettingsPanel';
import ActesSettingsPanel from './ActesSettingsPanel';
import TreatmentSettingsModal from './TreatmentSettingsModal';
import FirebaseSettingsModal from './FirebaseSettingsModal';
import StorageStatsModal from './StorageStatsModal';
import SystemLogsModal from './SystemLogsModal';
import GoogleSettingsModal from './GoogleSettingsModal';
import LanSyncModal from './LanSyncModal';
import TrialStatusSettingsPanel from './TrialStatusSettingsPanel';

export const SETTINGS_I18N = {
  fr: {
    systemSettings: "Paramètres Système",
    clinicName: "Clinique Alyakeen",
    globalAdmin: "Admin Globale",
    sectionsTitle: "Rubriques de configuration",
    close: "Fermer",
    hideMenu: "Masquer le menu",
    showMenu: "Afficher les Rubriques du Menu",
    fullScreenMode: "Mode Plein Écran",
    securePanel: "Panneau Sécurisé",
    securePanelDesc: "Modifications stockées localement et synchronisées en temps réel vers le serveur principal.",
    
    // Sidebar tabs
    tabClinic: "Informations Clinique",
    tabClinicDesc: "Coordonnées, horaires & praticien",
    tabSimulation: "Simulateur (Essai Temporaire)",
    tabSimulationDesc: "Mode démo fictif & suppression définitive",
    tabDisplay: "Thème et Affichage",
    tabDisplayDesc: "Couleurs de l'interface & écran d'attente",
    tabTreatment: "Traitements & Actes",
    tabTreatmentDesc: "Actes de soins cliniques & tarifs",
    tabPathologies: "Gestion des Pathologies",
    tabPathologiesDesc: "Maladies & conduites à tenir",
    tabMessages: "Notifications & Messages",
    tabMessagesDesc: "Modèles de rappels WhatsApp & SMS",
    tabGoogle: "Configuration Google",
    tabGoogleDesc: "Contacts Google & Rappels de RDV",
    tabFirebase: "Synchronisation Cloud",
    tabFirebaseDesc: "Liaison Firebase & sauvegardes",
    tabPc: "Poste Principal (PC)",
    tabPcDesc: "Serveur local, QR Code & terminaux",
    tabMobile: "Terminal Mobile / Scanner",
    tabMobileDesc: "Scanner QR Code & liaison au PC",
    tabStorage: "Stockage",
    tabStorageDesc: "Base de données, données & photos",
    tabLogs: "Journaux Système",
    tabLogsDesc: "Fichier de diagnostic en direct",

    // Simulator banner
    simBannerTitle: "Mode Simulateur (Temporaire — Pour essai uniquement)",
    simActiveBadge: "Actif (26 patients fictifs)",
    simInactiveBadge: "Inactif",
    simBannerDesc: "Ce simulateur génère des patients fictifs uniquement pour tester l'application. Vous pouvez supprimer définitivement les données du simulateur ainsi que le bouton « Simulation » du système.",
    simDeleteBtn: "Supprimer le simulateur et ses données",

    // Simulator tab
    simTabTitle: "Simulateur d'Essai (Temporaire)",
    simTabBadge: "Pour essai uniquement",
    simTabSubtitle: "Outil temporaire permettant de tester le cabinet avec des données fictives avant l'utilisation réelle.",
    simAlertTitle: "Fonctionnalité temporaire de démonstration",
    simAlertDesc: "Le simulateur n'est pas réel : il charge 26 patients fictifs (7 en salle d'attente, 7 en RDV d'aujourd'hui, 7 en RDV de demain et 5 dans l'historique) uniquement à des fins d'essai.",
    simStateTitle: "État actuel du simulateur",
    simStateActive: "Simulation active (Données fictives chargées)",
    simStateInactive: "Simulation désactivée",
    simDeactivateBtn: "Annuler simulation",
    simActivateBtn: "Activer la simulation",
    simPermanentTitle: "Suppression définitive du simulateur et de ses données",
    simPermanentDesc: "Cette action efface immédiatement tous les patients fictifs du simulateur et supprime définitivement le bouton « Simulation » du menu ainsi que cette rubrique des paramètres.",
    simPermanentBtn: "Supprimer définitivement le simulateur",

    // Toasts
    toastClinicSaved: "Paramètres de la clinique enregistrés avec succès",
    toastDisplaySaved: "Affichage mis à jour avec succès",
    toastMessagesSaved: "Modèles de messages enregistrés"
  },
  ar: {
    systemSettings: "إعدادات النظام",
    clinicName: "عيادة اليقين",
    globalAdmin: "الإدارة العامة",
    sectionsTitle: "أقسام الإعدادات",
    close: "إغلاق",
    hideMenu: "إخفاء القائمة",
    showMenu: "عرض قائمة الإعدادات",
    fullScreenMode: "وضع ملء الشاشة",
    securePanel: "لوحة تحكم مؤمنة",
    securePanelDesc: "يتم حفظ التعديلات محلياً وتحديثها لحظياً مع السيرفر الرئيسي للعيادة.",
    
    // Sidebar tabs
    tabClinic: "معلومات العيادة",
    tabClinicDesc: "بيانات الاتصال، التوقيت والطبيب المعالج",
    tabSimulation: "المحاكي (تجربة مؤقتة)",
    tabSimulationDesc: "وضع تجريبي وهمي وحذف نهائي",
    tabDisplay: "المظهر وشاشة العرض",
    tabDisplayDesc: "ألوان الواجهة وشاشة قاعة الانتظار",
    tabTreatment: "العلاجات والتدخلات",
    tabTreatmentDesc: "أعمال العلاج السريري والتسعيرات",
    tabPathologies: "إدارة الأمراض والسوابق",
    tabPathologiesDesc: "الأمراض والتوجيهات الطبية والاحتياطات",
    tabMessages: "الإشعارات والرسائل",
    tabMessagesDesc: "نماذج تذكير واتساب والرسائل القصيرة",
    tabGoogle: "إعدادات Google",
    tabGoogleDesc: "جهات اتصال Google وتذكير المواعيد",
    tabFirebase: "المزامنة السحابية",
    tabFirebaseDesc: "ربط Firebase والنسخ الاحتياطي السحابي",
    tabPc: "الجهاز الرئيسي (الكمبيوتر)",
    tabPcDesc: "السيرفر المحلي، رمز QR والأجهزة المتصلة",
    tabMobile: "الجهاز المحمول / الماسح",
    tabMobileDesc: "مسح رمز QR والربط المباشر بالكمبيوتر",
    tabStorage: "الفحص وقاعدة البيانات",
    tabStorageDesc: "تحليل ومراقبة مساحة القرص الصلب",
    tabLogs: "سجلات النظام",
    tabLogsDesc: "ملف الفحص والتشخيص المباشر للأخطاء",

    // Simulator banner
    simBannerTitle: "وضع المحاكي (مؤقت — للتجربة فقط)",
    simActiveBadge: "مفعل (26 مريضاً وهمياً)",
    simInactiveBadge: "غير مفعل",
    simBannerDesc: "يقوم هذا المحاكي بتوليد مرضى وهميين فقط لاختبار النظام وتجربته. يمكنك حذف بيانات المحاكي نهائياً مع إزالة زر «المحاكاة» من النظام كلياً.",
    simDeleteBtn: "حذف المحاكي وبياناته نهائياً",

    // Simulator tab
    simTabTitle: "محاكي التجربة (مؤقت)",
    simTabBadge: "للتجربة فقط",
    simTabSubtitle: "أداة مؤقتة تتيح تجربة العيادة ببيانات وهمية قبل بدء الاستخدام الفعلي.",
    simAlertTitle: "ميزة تجريبية مؤقتة للمعاينة",
    simAlertDesc: "المحاكي ليس حقيقياً: يقوم بتحميل 26 مريضاً وهمياً (7 في قاعة الانتظار، 7 في مواعيد اليوم، 7 في مواعيد الغد و5 في السجل) لأغراض التجربة فقط.",
    simStateTitle: "الحالة الحالية للمحاكي",
    simStateActive: "المحاكاة مفعلة (البيانات الوهمية محملة)",
    simStateInactive: "المحاكاة معطلة",
    simDeactivateBtn: "إلغاء المحاكاة",
    simActivateBtn: "تفعيل المحاكاة",
    simPermanentTitle: "الحذف النهائي للمحاكي وكافة بياناته",
    simPermanentDesc: "هذا الإجراء يحذف فوراً جميع المرضى الوهميين ويزيل زر «المحاكاة» من القائمة وقسم الإعدادات نهائياً دون رجعة.",
    simPermanentBtn: "حذف المحاكي نهائياً",

    // Toasts
    toastClinicSaved: "تم حفظ إعدادات العيادة بنجاح",
    toastDisplaySaved: "تم تحديث إعدادات العرض بنجاح",
    toastMessagesSaved: "تم حفظ نماذج الرسائل بنجاح"
  },
  en: {
    systemSettings: "System Settings",
    clinicName: "Alyakeen Clinic",
    globalAdmin: "Global Admin",
    sectionsTitle: "Configuration Sections",
    close: "Close",
    hideMenu: "Hide menu",
    showMenu: "Show Menu Sections",
    fullScreenMode: "Full Screen Mode",
    securePanel: "Secured Panel",
    securePanelDesc: "Changes stored locally and synced in real-time to the main server.",
    
    // Sidebar tabs
    tabClinic: "Clinic Information",
    tabClinicDesc: "Contact details, hours & practitioner",
    tabSimulation: "Simulator (Temporary Trial)",
    tabSimulationDesc: "Demo mode & permanent deletion",
    tabDisplay: "Theme & Display",
    tabDisplayDesc: "Interface colors & waiting screen",
    tabTreatment: "Treatments & Acts",
    tabTreatmentDesc: "Clinical care acts & pricing",
    tabPathologies: "Pathology Management",
    tabPathologiesDesc: "Diseases & clinical guidance",
    tabMessages: "Notifications & Messages",
    tabMessagesDesc: "WhatsApp & SMS reminder templates",
    tabGoogle: "Google Configuration",
    tabGoogleDesc: "Google Contacts & Appt Reminders",
    tabFirebase: "Cloud Synchronization",
    tabFirebaseDesc: "Firebase link & cloud backup",
    tabPc: "Main Workstation (PC)",
    tabPcDesc: "Local server, QR Code & devices",
    tabMobile: "Mobile Terminal / Scanner",
    tabMobileDesc: "Scan QR Code & link to PC",
    tabStorage: "Diagnostics & Storage",
    tabStorageDesc: "Physical disk space analysis",
    tabLogs: "System Logs",
    tabLogsDesc: "Live diagnostic logs file",

    // Simulator banner
    simBannerTitle: "Simulator Mode (Temporary — For trial only)",
    simActiveBadge: "Active (26 dummy patients)",
    simInactiveBadge: "Inactive",
    simBannerDesc: "This simulator generates fake patients only to test the application. You can permanently delete simulator data and remove the 'Simulation' button from the system.",
    simDeleteBtn: "Delete simulator and its data",

    // Simulator tab
    simTabTitle: "Trial Simulator (Temporary)",
    simTabBadge: "For trial only",
    simTabSubtitle: "Temporary tool allowing you to test the clinic with dummy data before real-world use.",
    simAlertTitle: "Temporary demonstration feature",
    simAlertDesc: "The simulator is not real: it loads 26 dummy patients (7 in waiting room, 7 in today's appointments, 7 in tomorrow's appointments, and 5 in history) purely for testing purposes.",
    simStateTitle: "Current simulator status",
    simStateActive: "Simulation active (Dummy data loaded)",
    simStateInactive: "Simulation disabled",
    simDeactivateBtn: "Disable simulation",
    simActivateBtn: "Enable simulation",
    simPermanentTitle: "Permanent deletion of simulator and its data",
    simPermanentDesc: "This action immediately deletes all fake patients and permanently removes the 'Simulation' button from the menu and this settings tab.",
    simPermanentBtn: "Permanently delete simulator",

    // Toasts
    toastClinicSaved: "Clinic settings saved successfully",
    toastDisplaySaved: "Display settings updated successfully",
    toastMessagesSaved: "Message templates saved successfully"
  }
};

interface UnifiedSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: SettingsTab;
  lang: Language;
  patients: Patient[];
  getTreatments: (patientId: string) => Treatment[];
  onNavigateToPatient: (patientId: string) => void;
  
  // Clinic & General Settings
  receptionSettings: any;
  setReceptionSettings: React.Dispatch<React.SetStateAction<any>>;
  
  // Storage Stats & Logs
  storageInfo: any;
  isFetchingStorage: boolean;
  fetchStorageInfo: () => void;
  
  // Treatment & Clinical States
  customDiseases: any[];
  setCustomDiseases: React.Dispatch<React.SetStateAction<any[]>>;
  customDentalActs: any[];
  setCustomDentalActs: React.Dispatch<React.SetStateAction<any[]>>;
  customProtocols: any;
  setCustomProtocols: any;
  customQuickPrices: any[];
  setCustomQuickPrices: React.Dispatch<React.SetStateAction<any[]>>;
  customSubOptions: any;
  setCustomSubOptions: any;

  // Simulation (Temporary Trial Mode)
  isSimulationActive?: boolean;
  isSimulatorDeleted?: boolean;
  onToggleSimulation?: () => void;
  onDeleteSimulatorPermanently?: () => void;

  // Callbacks
  onShowToast: (toast: { show: boolean, message: string }) => void;
}

type SettingsTab = 'clinic' | 'simulation' | 'display' | 'motifs' | 'actes' | 'pathologies' | 'google' | 'system' | 'firebase' | 'lansync' | 'lansync_pc' | 'lansync_mobile' | 'storage' | 'logs' | 'trial';

const normalizeSettingsTab = (tab?: SettingsTab): SettingsTab => {
  if (!tab) return 'clinic';
  if (
    tab === 'simulation' ||
    tab === 'google' ||
    tab === 'firebase' ||
    tab === 'lansync' ||
    tab === 'lansync_pc' ||
    tab === 'lansync_mobile' ||
    tab === 'logs'
  ) {
    return 'system';
  }
  return tab;
};

export default function UnifiedSettingsModal({
  isOpen,
  onClose,
  initialTab,
  lang,
  patients,
  getTreatments,
  onNavigateToPatient,
  receptionSettings,
  setReceptionSettings,
  storageInfo,
  isFetchingStorage,
  fetchStorageInfo,
  customDiseases,
  setCustomDiseases,
  customDentalActs,
  setCustomDentalActs,
  customProtocols,
  setCustomProtocols,
  customQuickPrices,
  setCustomQuickPrices,
  customSubOptions,
  setCustomSubOptions,
  isSimulationActive = false,
  isSimulatorDeleted = false,
  onToggleSimulation,
  onDeleteSimulatorPermanently,
  onShowToast
}: UnifiedSettingsModalProps) {
  
  const { refreshPublicDoctors } = useAuth();
  const t = SETTINGS_I18N[lang] || SETTINGS_I18N.fr;
  const isRtl = lang === 'ar';
  const appColorTheme = normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme);
  const appTheme = APP_THEME_PALETTES[appColorTheme];

  const [activeTab, setActiveTab] = useState<SettingsTab>(() => normalizeSettingsTab(initialTab));
  const [isSystemUnlocked, setIsSystemUnlocked] = useState(false);
  const [systemPinInput, setSystemPinInput] = useState("");
  const [systemPinError, setSystemPinError] = useState<string | null>(null);
  const [isVerifyingSystemPin, setIsVerifyingSystemPin] = useState(false);
  const systemPinInputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => {
    if (initialTab) {
      setActiveTab(normalizeSettingsTab(initialTab));
    }
  }, [initialTab]);

  React.useEffect(() => {
    if (!isOpen || activeTab !== 'system') {
      setIsSystemUnlocked(false);
      setSystemPinInput("");
      setSystemPinError(null);
      setIsVerifyingSystemPin(false);
    } else if (!isSystemUnlocked) {
      const timer = setTimeout(() => {
        systemPinInputRef.current?.focus();
      }, 60);
      return () => clearTimeout(timer);
    }
  }, [isOpen, activeTab, isSystemUnlocked]);

  React.useEffect(() => {
    if (isOpen && activeTab === 'storage') {
      fetchStorageInfo();
    }
  }, [isOpen, activeTab]);

  const handleVerifySystemPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = systemPinInput.trim();
    if (!trimmed) {
      setSystemPinError("Veuillez saisir le code secret.");
      systemPinInputRef.current?.focus();
      return;
    }

    setIsVerifyingSystemPin(true);
    setSystemPinError(null);

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/settings/verify-system-pin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: trimmed }),
      });
      const data = await response.json().catch(() => ({}));

      if (response.ok && data?.ok) {
        setIsSystemUnlocked(true);
        setSystemPinInput("");
        setSystemPinError(null);
      } else {
        setSystemPinInput("");
        setSystemPinError(
          data?.error ||
            (response.status === 429
              ? "Trop de tentatives. Veuillez réessayer dans quelques minutes."
              : "Code secret incorrect.")
        );
        systemPinInputRef.current?.focus();
      }
    } catch {
      setSystemPinError("Impossible de vérifier le code secret pour le moment.");
    } finally {
      setIsVerifyingSystemPin(false);
    }
  };

  if (!isOpen) return null;

  // Active Category Sidebar Items
  const sidebarItems = [
    {
      id: 'clinic' as SettingsTab,
      label: t.tabClinic,
      desc: t.tabClinicDesc,
      icon: Building2,
      color: 'text-indigo-600 bg-indigo-50 border-indigo-150',
      unselectedClass: 'bg-indigo-50/20 text-indigo-950 border-indigo-100/30 hover:bg-indigo-50/60 hover:border-indigo-200/50 hover:text-indigo-900',
      selectedClass: 'bg-indigo-600 text-white border-indigo-600 shadow-md shadow-indigo-600/25'
    },
    {
      id: 'display' as SettingsTab,
      label: t.tabDisplay,
      desc: t.tabDisplayDesc,
      icon: Palette,
      color: 'text-[#3b82f6] bg-blue-50 border-blue-150',
      unselectedClass: 'bg-blue-50/20 text-blue-950 border-blue-100/30 hover:bg-blue-50/60 hover:border-blue-200/50 hover:text-blue-900',
      selectedClass: 'bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-600/25'
    },
    {
      id: 'motifs' as SettingsTab,
      label: "Motifs de consultation",
      desc: "Options de motifs et couleurs par spécialité",
      icon: Tags,
      color: 'text-teal-600 bg-teal-50 border-teal-150',
      unselectedClass: 'bg-teal-50/20 text-teal-950 border-teal-100/30 hover:bg-teal-50/60 hover:border-teal-200/50 hover:text-teal-900',
      selectedClass: 'bg-teal-600 text-white border-teal-600 shadow-md shadow-teal-600/25'
    },
    {
      id: 'actes' as SettingsTab,
      label: "Personnaliser les actes",
      desc: "Actes cliniques, tarifs et motifs",
      icon: Stethoscope,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-150',
      unselectedClass: 'bg-emerald-50/20 text-emerald-950 border-emerald-100/30 hover:bg-emerald-50/60 hover:border-emerald-200/50 hover:text-emerald-900',
      selectedClass: 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-600/25'
    },
    {
      id: 'pathologies' as SettingsTab,
      label: t.tabPathologies,
      desc: t.tabPathologiesDesc,
      icon: Activity,
      color: 'text-rose-600 bg-rose-50 border-rose-150',
      unselectedClass: 'bg-rose-50/20 text-rose-950 border-rose-100/30 hover:bg-rose-50/60 hover:border-rose-200/50 hover:text-rose-900',
      selectedClass: 'bg-rose-600 text-white border-rose-600 shadow-md shadow-rose-600/25'
    },
    {
      id: 'system' as SettingsTab,
      label: "Système",
      desc: "Simulateur, Google, synchronisation, poste principal, terminal & journaux",
      icon: Server,
      color: 'text-slate-700 bg-slate-100 border-slate-200',
      unselectedClass: 'bg-slate-50 text-slate-900 border-slate-200/50 hover:bg-slate-100/80 hover:border-slate-300/60 hover:text-slate-950',
      selectedClass: 'bg-slate-800 text-white border-slate-800 shadow-md shadow-slate-800/25'
    },
    {
      id: 'storage' as SettingsTab,
      label: t.tabStorage,
      desc: t.tabStorageDesc,
      icon: HardDrive,
      color: 'text-violet-600 bg-violet-50 border-violet-150',
      unselectedClass: 'bg-violet-50/20 text-violet-950 border-violet-100/30 hover:bg-violet-50/60 hover:border-violet-200/50 hover:text-violet-900',
      selectedClass: 'bg-violet-600 text-white border-violet-600 shadow-md shadow-violet-600/25'
    },
    {
      id: 'trial' as SettingsTab,
      label: "Période d'essai",
      desc: "Jours restants et validité",
      icon: Hourglass,
      color: 'text-cyan-600 bg-cyan-50 border-cyan-150',
      unselectedClass: 'bg-cyan-50/20 text-cyan-950 border-cyan-100/30 hover:bg-cyan-50/60 hover:border-cyan-200/50 hover:text-cyan-900',
      selectedClass: 'bg-cyan-600 text-white border-cyan-600 shadow-md shadow-cyan-600/25'
    }
  ];

  return (
    <div className={`fixed inset-x-0 bottom-0 top-[var(--app-header-height,74px)] z-[90] flex items-stretch justify-stretch ${appTheme.pageBgClass} transition-colors duration-300`} dir="ltr">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className={`w-full h-full ${appTheme.pageBgClass} flex flex-col overflow-hidden transition-colors duration-300`}
      >
        <div className="flex-1 flex flex-col md:flex-row min-h-0 overflow-hidden" dir="ltr">
          {/* Barre latérale gauche des sections d'options */}
          <aside
            className={`w-full md:w-64 lg:w-[268px] shrink-0 ${appTheme.odontogramDetailHeaderBg} backdrop-blur-md border-b md:border-b-0 md:border-r ${appTheme.tableHeadBorderClass} shadow-2xs select-none overflow-y-auto custom-scrollbar transition-colors duration-300`}
            dir={isRtl ? 'rtl' : 'ltr'}
          >
            <nav
              className="grid grid-cols-2 sm:grid-cols-4 md:flex md:flex-col divide-y divide-slate-300/70"
              aria-label={t.sectionsTitle}
            >
              <button
                type="button"
                onClick={onClose}
                title="Fermer les paramètres"
                aria-label="Fermer les paramètres"
                className="col-span-2 sm:col-span-4 w-full px-4 py-3.5 flex items-center gap-3 text-left transition-colors cursor-pointer text-[13px] font-bold text-rose-700 bg-rose-50/70 hover:bg-rose-100 hover:text-rose-800"
              >
                <X size={16} strokeWidth={2.5} className="shrink-0" aria-hidden="true" />
                <span className="truncate">Fermer les paramètres</span>
              </button>
              {sidebarItems.map((item, idx) => {
                const Icon = item.icon;
                const isSelected = activeTab === item.id;
                const iconColorClass = item.color.split(' ').find((c) => c.startsWith('text-')) || 'text-slate-600';

                return (
                  <button
                    key={`${item.id || "tab"}-${idx}`}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    title={item.label}
                    className={`w-full px-4 py-3.5 flex items-center gap-3 text-left transition-all cursor-pointer text-[13px] ${
                      isSelected
                        ? `${appTheme.tableHeadBgClass} text-white font-bold shadow-inner`
                        : 'bg-transparent hover:bg-white/70 text-slate-700 hover:text-slate-950 font-semibold'
                    }`}
                  >
                    <Icon
                      size={16}
                      className={`shrink-0 transition-colors ${isSelected ? 'text-white' : iconColorClass}`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>

          {/* ZONE DE CONTENU PRINCIPALE */}
          <div className={`flex-1 ${appTheme.pageBgClass} overflow-y-auto overscroll-contain flex flex-col relative custom-scrollbar transition-colors duration-300`} dir={isRtl ? 'rtl' : 'ltr'}>
            <div className={`p-5 sm:p-6 md:p-8 max-w-7xl w-full mx-auto flex-1 flex flex-col justify-stretch ${appTheme.pageBgClass} transition-colors duration-300`}>
            
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.15 }}
                className="w-full flex-1 flex flex-col justify-start"
              >
                {/* Category Rendering */}
                {activeTab === 'clinic' && (
                  <ClinicSettingsModal
                    isInline={true}
                    isOpen={true}
                    onClose={() => {}}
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
                          }
                        })
                        .catch(e => console.error("Failed to persist settings", e));
                      onShowToast({
                        show: true,
                        message: t.toastClinicSaved
                      });
                    }}
                  />
                )}


                {activeTab === 'display' && (
                  <DisplaySettingsModal
                    isInline={true}
                    isOpen={true}
                    onClose={() => {}}
                    lang={lang}
                    t={null as any}
                    settings={receptionSettings}
                    onSave={(newSettings) => {
                      setReceptionSettings(newSettings);
                      localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
                      fetch('/api/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(newSettings)
                      }).catch(e => console.error("Failed to persist display settings", e));
                      onShowToast({
                        show: true,
                        message: t.toastDisplaySaved
                      });
                    }}
                  />
                )}

                {activeTab === 'motifs' && (
                  <MotifSettingsPanel
                    settings={receptionSettings}
                    onSave={(newSettings, toastMessage) => {
                      setReceptionSettings(newSettings);
                      localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
                      fetch('/api/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(newSettings)
                      }).catch(e => console.error("Failed to persist motif settings", e));
                      if (toastMessage) {
                        onShowToast({
                          show: true,
                          message: toastMessage
                        });
                      }
                    }}
                  />
                )}

                {activeTab === 'actes' && (
                  <ActesSettingsPanel
                    settings={receptionSettings}
                    onSaveSettings={(newSettings, toastMessage) => {
                      setReceptionSettings(newSettings);
                      localStorage.setItem('receptionSettings', JSON.stringify(newSettings));
                      fetch('/api/settings', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(newSettings)
                      }).catch(e => console.error("Failed to persist acts settings", e));
                      if (toastMessage) {
                        onShowToast({
                          show: true,
                          message: toastMessage
                        });
                      }
                    }}
                    onShowToast={onShowToast}
                  />
                )}

                {activeTab === 'pathologies' && (
                  <TreatmentSettingsModal
                    isInline={true}
                    isOpen={true}
                    onClose={() => {}}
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
                    forceTab="diseases"
                  />
                )}

                {activeTab === 'system' && (
                  !isSystemUnlocked ? (
                    <div className="w-full flex-1 flex items-center justify-center py-10 px-4">
                      <form
                        onSubmit={handleVerifySystemPin}
                        autoComplete="off"
                        className={`w-full max-w-md bg-white rounded-3xl border ${appTheme.tableHeadBorderClass} shadow-xl p-6 sm:p-8 space-y-5 text-center`}
                      >
                        <div className={`mx-auto w-14 h-14 rounded-2xl ${appTheme.settingsIconBg} text-white flex items-center justify-center shadow-md`}>
                          <Lock size={24} className="stroke-[2.25]" />
                        </div>

                        <div className="space-y-1.5">
                          <h3 className="text-lg font-black text-slate-900 tracking-tight">
                            Accès protégé — Système
                          </h3>
                          <p className="text-xs font-semibold text-slate-600 leading-relaxed">
                            Veuillez saisir le code secret pour accéder aux paramètres système.
                          </p>
                        </div>

                        <div className="space-y-2 text-left">
                          <label
                            htmlFor="system-pin-input"
                            className="block text-[11px] font-black uppercase tracking-wider text-slate-600 px-1"
                          >
                            Code secret
                          </label>
                          <input
                            id="system-pin-input"
                            ref={systemPinInputRef}
                            type="password"
                            inputMode="numeric"
                            autoComplete="new-password"
                            value={systemPinInput}
                            onChange={(e) => {
                              setSystemPinInput(e.target.value);
                              if (systemPinError) setSystemPinError(null);
                            }}
                            placeholder="••••"
                            disabled={isVerifyingSystemPin}
                            className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-200 focus:bg-white focus:border-slate-800 focus:ring-4 focus:ring-slate-900/10 outline-none text-center text-lg font-black tracking-[0.4em] text-slate-900 transition-all"
                          />
                        </div>

                        {systemPinError && (
                          <div className="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                            {systemPinError}
                          </div>
                        )}

                        <button
                          type="submit"
                          disabled={isVerifyingSystemPin}
                          className={`w-full py-3 px-5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all border ${appTheme.settingsSaveBtn} disabled:opacity-60`}
                        >
                          <Lock size={16} />
                          <span>
                            {isVerifyingSystemPin ? "Vérification..." : "Déverrouiller"}
                          </span>
                        </button>
                      </form>
                    </div>
                  ) : (
                  <div className="w-full space-y-8 pb-8">
                    {!isSimulatorDeleted && (
                      <>
                        <div className="w-full space-y-4">
                          <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200/80 flex items-start gap-3.5">
                            <AlertTriangle size={20} className="text-amber-600 shrink-0 mt-0.5" />
                            <div className="space-y-1">
                              <h4 className="text-xs font-black uppercase tracking-wider text-amber-900">
                                {t.simAlertTitle}
                              </h4>
                              <p className="text-xs font-semibold text-amber-800/90 leading-relaxed">
                                {t.simAlertDesc}
                              </p>
                            </div>
                          </div>

                          <div className="p-5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div>
                              <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                                {t.simStateTitle}
                              </span>
                              <h4 className="text-sm font-black text-slate-800 mt-1">
                                {isSimulationActive ? t.simStateActive : t.simStateInactive}
                              </h4>
                            </div>
                            {onToggleSimulation && (
                              <button
                                type="button"
                                onClick={onToggleSimulation}
                                className={`px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95 ${
                                  isSimulationActive
                                    ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                                    : appTheme.settingsSaveBtn
                                }`}
                              >
                                {isSimulationActive ? t.simDeactivateBtn : t.simActivateBtn}
                              </button>
                            )}
                          </div>

                          <div className="p-5 rounded-2xl bg-rose-50/80 border border-rose-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            <div className="space-y-1">
                              <h4 className="text-sm font-black text-rose-900">
                                {t.simPermanentTitle}
                              </h4>
                              <p className="text-xs font-semibold text-rose-700/90 leading-relaxed">
                                {t.simPermanentDesc}
                              </p>
                            </div>
                            {onDeleteSimulatorPermanently && (
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteSimulatorPermanently();
                                }}
                                className="px-5 py-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-rose-600/25 flex items-center gap-2 shrink-0 transition-all active:scale-95 cursor-pointer"
                              >
                                <Trash2 size={16} />
                                <span>{t.simPermanentBtn}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="w-full h-1.5 bg-slate-300/90 rounded-full" />
                      </>
                    )}

                    <GoogleSettingsModal
                      isInline={true}
                      isOpen={true}
                      onClose={() => {}}
                      patients={patients}
                      onShowToast={(toast) => {
                        onShowToast({
                          show: toast.show,
                          message: toast.message
                        });
                      }}
                    />

                    <div className="w-full h-1.5 bg-slate-300/90 rounded-full" />

                    <FirebaseSettingsModal
                      isInline={true}
                      isOpen={true}
                      onClose={() => {}}
                      onShowToast={(toast) => {
                        onShowToast({ show: toast.show, message: toast.message });
                      }}
                    />

                    <div className="w-full h-1.5 bg-slate-300/90 rounded-full" />

                    <LanSyncModal
                      isInline={true}
                      isOpen={true}
                      onClose={() => {}}
                      forcedMode="server"
                    />

                    <div className="w-full h-1.5 bg-slate-300/90 rounded-full" />

                    <LanSyncModal
                      isInline={true}
                      isOpen={true}
                      onClose={() => {}}
                      forcedMode="client"
                    />

                    <div className="w-full h-1.5 bg-slate-300/90 rounded-full" />

                    <SystemLogsModal
                      isInline={true}
                      isOpen={true}
                      onClose={() => {}}
                      lang={lang}
                    />
                  </div>
                  )
                )}

                {activeTab === 'storage' && (
                  <StorageStatsModal
                    isInline={true}
                    isOpen={true}
                    onClose={() => {}}
                    storageInfo={storageInfo}
                    isFetching={isFetchingStorage}
                    onRefresh={fetchStorageInfo}
                    lang={lang}
                  />
                )}

                {activeTab === 'trial' && <TrialStatusSettingsPanel />}

              </motion.div>
            </AnimatePresence>

          </div>
        </div>
        </div>

      </motion.div>
    </div>
  );
}
