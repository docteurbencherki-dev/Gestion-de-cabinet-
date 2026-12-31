import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Database, HardDrive, Images, RefreshCw, Layers } from 'lucide-react';

interface StorageStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  storageInfo: {
    disk: { total: number; free: number; used: number };
    database: { size: number; dataSize?: number; photosInDbSize?: number; fileName?: string };
    photos: { size: number; count: number };
  } | null;
  isFetching: boolean;
  onRefresh: () => void;
  isInline?: boolean;
  lang?: 'ar' | 'fr' | 'en';
}

const STORAGE_I18N = {
  fr: {
    headerTitle: "Stockage & Base de Données",
    headerDesc: "Taille de la base de données, des données cliniques et des photos",
    calculating: "Calcul des capacités de stockage...",
    mainDiskTitle: "Disque Dur Principal de l'Ordinateur",
    mainDiskDesc: "Stockage partitionné de la machine hôte",
    consumed: "Consommé",
    totalCapacity: "Capacité totale",
    usedSpace: "Espace utilisé",
    freeSpace: "Espace disponible",
    dbTitle: "Données Cliniques",
    dbSubtitle: "Fichier SQLite Patient",
    activeDb: "Base active",
    status: "État",
    optimizedWal: "Optimisé WAL",
    sizeOnDisk: "Taille sur disque",
    photosTitle: "Clichés & Photos",
    photosSubtitle: "Galerie Médicale",
    totalVolume: "Volume total",
    savedPhotos: (n: number) => `${n} clichés enregistrés`,
    format: "Format",
    formatDesc: "Compacts JPEG / Base64",
    occupiedSpace: "Espace occupé",
    safetyTitle: "Sûreté Globale des Données",
    safetyDesc: "Vos fichiers et clichés de la clinique « Alyakeen » sont compressés et stockés au format d'extraction rapide SQLite WAL. Pensez à réaliser des synchronisations régulières vers le Cloud Drive sécurisé pour préserver vos données en cas de panne matérielle locale.",
    closeDiag: "Fermer Diagnostic",
    zeroBytes: "0 Octet",
    bytesUnit: ["Octets", "Ko", "Mo", "Go", "To", "Po", "Eo"]
  },
  ar: {
    headerTitle: "مساحة وتخزين العيادة",
    headerDesc: "سلامة النظام والتشخيص المباشر للمساحة التخزينية",
    calculating: "جاري حساب سعة التخزين...",
    mainDiskTitle: "القرص الصلب الرئيسي للكمبيوتر",
    mainDiskDesc: "التخزين المقسم للجهاز المستضيف",
    consumed: "مستهلك",
    totalCapacity: "السعة الإجمالية",
    usedSpace: "المساحة المستخدمة",
    freeSpace: "المساحة المتوفرة",
    dbTitle: "البيانات السريرية",
    dbSubtitle: "ملف SQLite لبيانات المرضى",
    activeDb: "قاعدة البيانات النشطة",
    status: "الحالة",
    optimizedWal: "محسّن بنمط WAL",
    sizeOnDisk: "الحجم على القرص",
    photosTitle: "الصور والملفات الطبية",
    photosSubtitle: "معرض الصور الطبي",
    totalVolume: "الحجم الإجمالي",
    savedPhotos: (n: number) => `${n} صورة مسجلة`,
    format: "الصيغة",
    formatDesc: "مضغوطة JPEG / Base64",
    occupiedSpace: "المساحة المشغولة",
    safetyTitle: "الأمان الشامل للبيانات",
    safetyDesc: "يتم تخزين ملفات وصور عيادة «اليقين» مضغوطة وفق صيغة SQLite WAL عالية السرعة والأمان. يُنصح بإجراء نسخ احتياطي سحابي دوري لضمان حماية بياناتكم في حال تعطل الجهاز المحلي.",
    closeDiag: "إغلاق نافذة الفحص",
    zeroBytes: "0 بايت",
    bytesUnit: ["بايت", "كيلوبايت", "ميجابايت", "جيجابايت", "تيرابايت", "بيتابايت", "إكسابايت"]
  },
  en: {
    headerTitle: "Clinic Space & Storage",
    headerDesc: "System safety and real-time disk space diagnostics",
    calculating: "Calculating storage capacities...",
    mainDiskTitle: "Computer Main Hard Drive",
    mainDiskDesc: "Partitioned storage of host machine",
    consumed: "Consumed",
    totalCapacity: "Total capacity",
    usedSpace: "Used space",
    freeSpace: "Available space",
    dbTitle: "Clinical Data",
    dbSubtitle: "Patient SQLite Database File",
    activeDb: "Active database",
    status: "Status",
    optimizedWal: "WAL Optimized",
    sizeOnDisk: "Size on disk",
    photosTitle: "Medical Photos & Scans",
    photosSubtitle: "Medical Gallery",
    totalVolume: "Total volume",
    savedPhotos: (n: number) => `${n} scans recorded`,
    format: "Format",
    formatDesc: "Compact JPEG / Base64",
    occupiedSpace: "Occupied space",
    safetyTitle: "Global Data Safety",
    safetyDesc: "Your files and scans for 'Alyakeen' clinic are compressed and stored in fast-extraction SQLite WAL format. Remember to perform regular cloud backups to protect your data in case of local hardware failure.",
    closeDiag: "Close Diagnostics",
    zeroBytes: "0 Byte",
    bytesUnit: ["Bytes", "KB", "MB", "GB", "TB", "PB", "EB"]
  }
};

const StorageStatsModal: React.FC<StorageStatsModalProps> = ({
  isOpen,
  onClose,
  storageInfo,
  isFetching,
  onRefresh,
  isInline,
  lang = 'fr'
}) => {
  const t = STORAGE_I18N[lang] || STORAGE_I18N.fr;
  const isRtl = lang === 'ar';

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return t.zeroBytes;
    const k = 1024;
    const sizes = t.bytesUnit;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    const idx = Math.min(i, sizes.length - 1);
    return parseFloat((bytes / Math.pow(k, idx)).toFixed(2)) + " " + sizes[idx];
  };

  const formatMo = (bytes: number) => {
    const mo = (bytes || 0) / (1024 * 1024);
    return `${mo.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mo`;
  };

  const totalDbBytes = storageInfo?.database?.size ?? 0;
  const photosBytes = storageInfo?.photos?.size ?? 0;
  const photosInDbBytes = storageInfo?.database?.photosInDbSize ?? Math.min(totalDbBytes, photosBytes);
  const dataOnlyBytes = storageInfo?.database?.dataSize ?? Math.max(0, totalDbBytes - photosInDbBytes);
  const photosCount = storageInfo?.photos?.count ?? 0;
  const dataSharePct = totalDbBytes > 0 ? Math.min(100, Math.round((dataOnlyBytes / totalDbBytes) * 100)) : 0;
  const photosSharePct = totalDbBytes > 0 ? Math.max(0, 100 - dataSharePct) : 0;

  if (!isOpen && !isInline) return null;

  const content = (
    <div 
      dir={isRtl ? 'rtl' : 'ltr'}
      className={isInline ? "w-full flex flex-col text-start" : "bg-white w-full h-full sm:h-auto sm:max-w-4xl sm:rounded-[3rem] shadow-2xl flex flex-col overflow-hidden border border-slate-200 text-start"}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header (modal uniquement) */}
      {!isInline && (
        <div className="px-5 sm:px-6 py-4 bg-gradient-to-r from-blue-500/10 via-slate-50 to-indigo-500/10 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-10 h-10 bg-blue-600 text-white rounded-xl flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <HardDrive size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-lg font-black text-slate-800 tracking-tight leading-none truncate">
                {t.headerTitle}
              </h2>
              <p className="text-xs font-semibold text-slate-400 mt-1 truncate">
                {t.headerDesc}
              </p>
            </div>
          </div>
          
          <div className="flex items-center gap-2 shrink-0">
            <button 
              type="button"
              onClick={onRefresh}
              disabled={isFetching}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white text-blue-700 hover:bg-blue-50 disabled:opacity-50 rounded-xl shadow-2xs border border-slate-200 text-xs font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
            >
              <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} />
              <span className="hidden sm:inline">Actualiser</span>
            </button>
            <button 
              type="button"
              onClick={onClose}
              className="w-9 h-9 flex items-center justify-center bg-white text-slate-400 hover:text-rose-500 rounded-xl shadow-2xs transition-all border border-slate-200 cursor-pointer group"
            >
              <X size={18} className="group-hover:rotate-90 transition-transform duration-300" />
            </button>
          </div>
        </div>
      )}

      {/* Content */}
      <div className={isInline ? "w-full" : "flex-1 p-4 sm:p-5 overflow-y-auto custom-scrollbar"}>
        {isFetching && !storageInfo ? (
          <div className="flex flex-col items-center justify-center py-14 gap-3">
            <RefreshCw size={36} className="text-blue-600 animate-spin" />
            <p className="text-xs font-bold text-slate-400 uppercase tracking-wider animate-pulse">
              {t.calculating}
            </p>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in duration-300">

            {/* 1. Ligne des 4 indicateurs principaux (Base de données & Photos) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-gradient-to-br from-violet-50/70 to-white border border-violet-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-violet-700">
                    Taille totale (BD)
                  </span>
                  <Database size={15} className="text-violet-500 shrink-0" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono tabular-nums">
                    {storageInfo ? formatMo(totalDbBytes) : "—"}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {storageInfo ? formatBytes(totalDbBytes) : ""}
                  </span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-indigo-50/70 to-white border border-indigo-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-indigo-700">
                    Données uniquement
                  </span>
                  <Layers size={15} className="text-indigo-500 shrink-0" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-indigo-700 font-mono tabular-nums">
                    {storageInfo ? formatMo(dataOnlyBytes) : "—"}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {storageInfo ? `${formatBytes(dataOnlyBytes)} (${dataSharePct}%)` : ""}
                  </span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-sky-50/70 to-white border border-sky-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-sky-700">
                    Photos uniquement
                  </span>
                  <Images size={15} className="text-sky-500 shrink-0" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-sky-700 font-mono tabular-nums">
                    {storageInfo ? formatMo(photosBytes) : "—"}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {storageInfo ? `${formatBytes(photosBytes)} (${photosSharePct}%)` : ""}
                  </span>
                </div>
              </div>

              <div className="bg-gradient-to-br from-emerald-50/70 to-white border border-emerald-200/90 rounded-2xl p-3.5 shadow-2xs flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700">
                    Nombre de photos
                  </span>
                  <Images size={15} className="text-emerald-500 shrink-0" />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2 flex-wrap">
                  <span className="text-xl sm:text-2xl font-black text-emerald-700 font-mono tabular-nums">
                    {storageInfo ? photosCount.toLocaleString('fr-FR') : "—"}
                  </span>
                  <span className="text-[11px] font-bold text-slate-400">
                    {photosCount <= 1 ? "photo enregistrée" : "photos enregistrées"}
                  </span>
                </div>
              </div>
            </div>

            {/* 2. Bandeau compact d'information système */}
            <div className="flex items-center justify-between gap-3 px-4 py-3 bg-blue-50/80 rounded-2xl border border-blue-200/80">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                  <Layers size={16} />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[11px] font-black text-blue-900 uppercase tracking-wider">
                    {t.safetyTitle}
                  </h4>
                  <p className="text-xs text-blue-700/90 leading-snug font-medium">
                    {t.safetyDesc}
                  </p>
                </div>
              </div>
              {isInline && (
                <button
                  type="button"
                  onClick={onRefresh}
                  disabled={isFetching}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-blue-100 text-blue-700 disabled:opacity-50 rounded-xl border border-blue-200 text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95 shrink-0"
                >
                  <RefreshCw size={12} className={isFetching ? "animate-spin" : ""} />
                  <span>Actualiser</span>
                </button>
              )}
            </div>

          </div>
        )}
      </div>

      {/* Footer */}
      {!isInline && (
        <div className="p-6 sm:p-8 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-12 py-4 bg-slate-800 hover:bg-slate-900 text-white rounded-[1.5rem] font-black text-sm uppercase tracking-[0.15em] shadow-lg transition-all active:scale-95 text-center"
          >
            {t.closeDiag}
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
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-0 sm:p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 30 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 30 }}
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default StorageStatsModal;
