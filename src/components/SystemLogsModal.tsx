import React, { useState, useEffect } from "react";
import { X, RefreshCw, Trash2, CheckCircle2, AlertTriangle, Terminal, Info, Code, Cpu, ShieldCheck } from "lucide-react";

interface SystemLogsModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInline?: boolean;
  lang?: 'ar' | 'fr' | 'en';
}

const LOGS_I18N = {
  fr: {
    headerTitle: "Diagnostic & Intégrité Système",
    headerSubtitle: "Outils d'analyse de la Clinique Alyakeen",
    tabLogs: "Journal d'activité",
    tabLint: "Diagnostic de Code",
    readingLogs: "Lecture du fichier de logs en cours...",
    allClearTitle: "Le système est parfaitement stable et aucune erreur n'est enregistrée.",
    allClearDesc: "Tous les modules locaux et SQLite fonctionnent correctement. Aucun avertissement ou crash récent détecté.",
    terminalLocal: "Terminal local",
    lintTitle: "Vérification de l'intégrité globale du code",
    lintDesc: "Cette fonctionnalité effectue une compilation statique virtuelle en arrière-plan (tsc --noEmit) pour lister instantanément toutes les variables inutilisées, les imports caducs, ou les incohérences de types de votre code source local.",
    lintRunning: "Analyse du code en cours...",
    lintInspecting: "Inspection méticuleuse de tous les fichiers TSX de la clinique...",
    noLintYet: "Aucune vérification n'a été lancée pour cette session.",
    runLintBtn: "Lancer l'analyse du code",
    lintSuccessTitle: "Félicitations! Code 100% Intègre et Conforme",
    lintSuccessDesc: "Aucune variable inutilisée, aucune erreur de syntaxe ou import orphelin n'a été détecté dans l'ensemble de l'application. Votre espace de travail est parfaitement propre!",
    anomaliesFound: (n: number) => `Anomalies détectées : ${n}`,
    reScan: "Re-diagnostiquer",
    colFile: "Fichier",
    colLine: "Ligne",
    colMessage: "Message Diagnostic",
    clearLogBtn: "Vider le LOG",
    confirmClear: "Confirmer le vidage ?",
    yesClear: "Oui, Vider",
    cancel: "Annuler",
    refreshBtn: "Actualiser",
    analyzeBtn: "Analyser",
    close: "Fermer"
  },
  ar: {
    headerTitle: "تشخيص وسلامة النظام",
    headerSubtitle: "أدوات الفحص والتحليل لعيادة اليقين",
    tabLogs: "سجل العمليات (LOG)",
    tabLint: "فحص تكامل الكود",
    readingLogs: "جاري قراءة سجلات النظام...",
    allClearTitle: "النظام مستقر تماماً ولا توجد أية أخطاء مسجلة.",
    allClearDesc: "تعمل كافة الوحدات المحلية وقاعدة SQLite بسلاسة. لم يُسجل أي عطل أو تحذير.",
    terminalLocal: "الطرفية المحلية",
    lintTitle: "التحقق من السلامة العامة للكود",
    lintDesc: "تقوم هذه الخاصية بإجراء فحص وتجميع برمجي افتراضي في الخلفية للتحقق من سلامة الأنواع وعدم وجود أخطاء في ملفات العيادة.",
    lintRunning: "جاري فحص الكود البرمجي...",
    lintInspecting: "فحص دقيق لكافة ملفات النظام البرمجية...",
    noLintYet: "لم يتم تشغيل فحص خلال هذه الجلسة بعد.",
    runLintBtn: "بدء فحص الكود",
    lintSuccessTitle: "تهانينا! الكود سليم 100% وخالٍ من الأخطاء",
    lintSuccessDesc: "لم يتم العثور على أي خطأ نحوي أو تضارب في الأنواع في كامل التطبيق. بيئة العمل سليمة تماماً!",
    anomaliesFound: (n: number) => `الملاحظات المسجلة : ${n}`,
    reScan: "إعادة الفحص",
    colFile: "الملف",
    colLine: "السطر",
    colMessage: "رسالة التشخيص",
    clearLogBtn: "مسح السجل",
    confirmClear: "تأكيد مسح السجل؟",
    yesClear: "نعم، مسح",
    cancel: "إلغاء",
    refreshBtn: "تحديث",
    analyzeBtn: "فحص",
    close: "إغلاق"
  },
  en: {
    headerTitle: "System Diagnostics & Integrity",
    headerSubtitle: "Alyakeen Clinic Analysis Tools",
    tabLogs: "Activity Log",
    tabLint: "Code Diagnostics",
    readingLogs: "Reading system logs...",
    allClearTitle: "The system is completely stable and no errors are recorded.",
    allClearDesc: "All local modules and SQLite are functioning normally. No warnings or recent crashes detected.",
    terminalLocal: "Local Terminal",
    lintTitle: "Global Code Integrity Verification",
    lintDesc: "This feature runs a virtual background static compilation (tsc --noEmit) to instantly check types and syntax integrity across all clinic files.",
    lintRunning: "Analyzing code...",
    lintInspecting: "Inspecting all clinic source files...",
    noLintYet: "No scan has been run during this session.",
    runLintBtn: "Run Code Analysis",
    lintSuccessTitle: "Congratulations! Code is 100% Sound and Compliant",
    lintSuccessDesc: "No syntax errors or orphan imports detected across the application. Clean workspace!",
    anomaliesFound: (n: number) => `Issues detected: ${n}`,
    reScan: "Re-diagnose",
    colFile: "File",
    colLine: "Line",
    colMessage: "Diagnostic Message",
    clearLogBtn: "Clear Log",
    confirmClear: "Confirm clearing?",
    yesClear: "Yes, Clear",
    cancel: "Cancel",
    refreshBtn: "Refresh",
    analyzeBtn: "Analyze",
    close: "Close"
  }
};

const SystemLogsModal: React.FC<SystemLogsModalProps> = ({ isOpen, onClose, isInline, lang = 'fr' }) => {
  const t = LOGS_I18N[lang] || LOGS_I18N.fr;
  const isRtl = lang === 'ar';
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorStr, setErrorStr] = useState<string | null>(null);
  const [showConfirmClear, setShowConfirmClear] = useState(false);

  // States for live diagnostics
  const [activeTab, setActiveTab] = useState<"logs" | "lint">("logs");
  const [linting, setLinting] = useState(false);
  const [lintResults, setLintResults] = useState<any[] | null>(null);
  const [lintError, setLintError] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    setErrorStr(null);
    try {
      const res = await fetch("/api/system-logs");
      if (!res.ok) {
        throw new Error("Échec du chargement du fichier de diagnostic.");
      }
      const data = await res.json();
      setLogs(data.logs || []);
    } catch (err: any) {
      setErrorStr(err.message || "Impossible de se connecter au serveur");
    } finally {
      setLoading(false);
    }
  };

  const runCodeDiagnostic = async () => {
    setLinting(true);
    setLintError(null);
    setLintResults(null);
    try {
      const res = await fetch("/api/system/lint");
      if (!res.ok) {
        throw new Error("Impossible de démarrer l'analyse de code.");
      }
      const data = await res.json();
      setLintResults(data.errors || []);
    } catch (err: any) {
      setLintError(err.message || "Erreur lors de la connexion au compilateur de diagnostic");
    } finally {
      setLinting(false);
    }
  };

  const clearLogs = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/system-logs/clear", { method: "POST" });
      if (!res.ok) {
        throw new Error("Impossible de nettoyer le log");
      }
      setLogs([]);
      setShowConfirmClear(false);
    } catch (err: any) {
      setErrorStr(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchLogs();
      setShowConfirmClear(false);
      // Auto run diagnostic if tab is toggled
      if (activeTab === "lint" && lintResults === null) {
        runCodeDiagnostic();
      }
    }
  }, [isOpen, activeTab]);

  if (!isOpen) return null;

  // Helper color function to parse logs and styling log lines nicely
  const parseLogLine = (line: string, index: number) => {
    let textColor = "text-slate-300";
    let icon = <Info size={11} className="text-sky-400 shrink-0 inline-block mr-1.5" />;

    if (line.includes("[SUCCESS]")) {
      textColor = "text-emerald-400 font-medium";
      icon = <CheckCircle2 size={11} className="text-emerald-400 shrink-0 inline-block mr-1.5" />;
    } else if (line.includes("[WARNING]")) {
      textColor = "text-amber-400 font-medium";
      icon = <AlertTriangle size={11} className="text-amber-400 shrink-0 inline-block mr-1.5" />;
    } else if (line.includes("[CRITICAL]") || line.includes("[ERROR]")) {
      textColor = "text-rose-400 font-bold";
      icon = <AlertTriangle size={11} className="text-rose-400 shrink-0 inline-block mr-1.5 animate-pulse" />;
    }

    return (
      <div key={index} className="py-1 border-b border-slate-900/40 last:border-0 hover:bg-white/5 px-2 transition-colors flex items-start text-[11px] font-mono leading-relaxed">
        {icon}
        <span className={textColor}>{line}</span>
      </div>
    );
  };

  if (!isOpen && !isInline) return null;

  const content = (
    <div 
      dir={isRtl ? 'rtl' : 'ltr'}
      className={isInline ? "w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-lg flex flex-col text-slate-100 text-start" : "w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col text-slate-100 max-h-[85vh] text-start"}
    >
      
      {/* Modal Header (modal uniquement) */}
      {!isInline && (
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-600/30 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Terminal size={16} />
            </div>
            <div>
              <h3 className="text-[13px] font-black uppercase tracking-wider text-slate-200">
                {t.headerTitle}
              </h3>
              <p className="text-[10px] text-slate-400 font-mono animate-transition">
                {t.headerSubtitle}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="w-7 h-7 rounded-full bg-slate-800/80 hover:bg-slate-800 flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Tabs Menu */}
      <div className="bg-slate-950/50 px-6 border-b border-slate-800/80 flex gap-4">
        <button
          onClick={() => setActiveTab("logs")}
          className={`py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${activeTab === "logs" ? "border-indigo-500 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          <Terminal size={13} />
          {t.tabLogs}
        </button>
        <button
          onClick={() => setActiveTab("lint")}
          className={`py-3 text-xs font-bold border-b-2 transition-all flex items-center gap-2 cursor-pointer ${activeTab === "lint" ? "border-indigo-500 text-indigo-400" : "border-transparent text-slate-400 hover:text-slate-200"}`}
        >
          <Code size={13} />
          {t.tabLint}
        </button>
      </div>

      {/* Modal Body */}
      <div className="p-6 overflow-y-auto space-y-4 flex-1">
        {activeTab === "logs" ? (
          <>
            {errorStr && (
              <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{errorStr}</span>
              </div>
            )}

            {loading ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                <RefreshCw size={24} className="animate-spin text-indigo-400" />
                <span>{t.readingLogs}</span>
              </div>
            ) : logs.length === 0 ? (
              <div className="py-8 px-6 bg-emerald-950/30 border border-emerald-900/50 rounded-2xl flex flex-col items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/30 border-transparent">
                  <CheckCircle2 size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-300">
                    {t.allClearTitle}
                  </h4>
                  <p className="text-[10.5px] text-slate-400 mt-1 max-w-sm">
                    {t.allClearDesc}
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-slate-950/80 rounded-2xl border border-slate-800 flex flex-col overflow-hidden max-h-[350px]">
                <div className="bg-slate-950 px-3 py-1.5 border-b border-slate-900 flex items-center justify-between">
                  <div className="flex gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500/85 inline-block"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500/85 inline-block"></span>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/85 inline-block"></span>
                  </div>
                  <span className="text-[9px] font-mono text-slate-500 uppercase font-bold tracking-wider">
                    {t.terminalLocal}
                  </span>
                </div>
                <div className="p-3 overflow-y-auto flex-1 max-h-[300px] scrollbar-thin scrollbar-thumb-slate-800" dir="ltr">
                  {logs.map((line, idx) => parseLogLine(line, idx))}
                </div>
              </div>
            )}
          </>
        ) : (
          /* CODE DIAGNOSTIC TAB */
          <div className="space-y-4">
            <div className="p-4 bg-slate-950/50 rounded-2xl border border-slate-800/80 flex items-start gap-3.5">
              <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                <Cpu size={18} />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-bold text-slate-200">
                  {t.lintTitle}
                </h4>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {t.lintDesc}
                </p>
              </div>
            </div>

            {linting ? (
              <div className="py-12 flex flex-col items-center justify-center gap-3">
                <RefreshCw size={26} className="animate-spin text-indigo-400" />
                <div className="text-center">
                  <span className="text-xs font-semibold text-slate-300">{t.lintRunning}</span>
                  <p className="text-[10px] text-slate-500 mt-1">{t.lintInspecting}</p>
                </div>
              </div>
            ) : lintError ? (
              <div className="p-3 bg-rose-950/40 border border-rose-900/50 rounded-xl text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{lintError}</span>
              </div>
            ) : lintResults === null ? (
              <div className="py-8 text-center bg-slate-950/30 border border-slate-800/40 rounded-2xl">
                <p className="text-slate-400 text-xs">{t.noLintYet}</p>
                <button
                  onClick={runCodeDiagnostic}
                  className="mt-3 px-4 py-2 text-xs font-extrabold bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white transition-all inline-flex items-center gap-2 cursor-pointer shadow-lg shadow-indigo-600/10"
                >
                  <Cpu size={13} />
                  {t.runLintBtn}
                </button>
              </div>
            ) : lintResults.length === 0 ? (
              <div className="py-8 px-6 bg-emerald-950/30 border border-emerald-900/50 rounded-2xl flex flex-col items-center justify-center text-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 text-emerald-400 flex items-center justify-center border border-emerald-500/30 border-transparent">
                  <ShieldCheck size={26} />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-300">
                    {t.lintSuccessTitle}
                  </h4>
                  <p className="text-[10.5px] text-slate-400 mt-1 max-w-sm">
                    {t.lintSuccessDesc}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-400">
                    {t.anomaliesFound(lintResults.length)}
                  </span>
                  <button
                    onClick={runCodeDiagnostic}
                    className="text-[11px] font-bold text-indigo-400 hover:text-indigo-300 hover:underline flex items-center gap-1.5"
                  >
                    <RefreshCw size={11} /> {t.reScan}
                  </button>
                </div>
                
                <div className="bg-slate-950/80 rounded-2xl border border-slate-800 overflow-hidden max-h-[250px] overflow-y-auto">
                  <table className="w-full text-left border-collapse text-[11px] font-mono">
                    <thead>
                      <tr className="bg-slate-950 border-b border-slate-800 text-slate-400 uppercase tracking-widest text-[9px] font-bold">
                        <th className="p-2.5">{t.colFile}</th>
                        <th className="p-2.5 w-16">{t.colLine}</th>
                        <th className="p-2.5">{t.colMessage}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-900/40">
                      {lintResults.map((err, index) => (
                        <tr key={index} className="hover:bg-white/5 transition-colors">
                          <td className="p-2.5 text-slate-300 text-ellipsis overflow-hidden whitespace-nowrap max-w-[200px]" title={err.file}>
                            {err.file.replace(/^\.\//, "").replace("src/components/", "")}
                          </td>
                          <td className="p-2.5 text-indigo-400">
                            {err.line}
                          </td>
                          <td className="p-2.5 text-rose-300 leading-normal font-sans">
                            {err.message}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal Footer */}
      <div className="bg-slate-950 px-6 py-4 border-t border-slate-800 flex items-center justify-between">
        {activeTab === "logs" ? (
          <>
            {!showConfirmClear ? (
              <button
                onClick={() => setShowConfirmClear(true)}
                disabled={loading || logs.length === 0}
                className="px-4 py-2 text-xs font-semibold bg-rose-950/40 hover:bg-rose-900/60 border border-rose-900/30 rounded-xl text-rose-300 transition-all flex items-center gap-2 cursor-pointer disabled:opacity-40 disabled:pointer-events-none"
              >
                <Trash2 size={13} />
                {t.clearLogBtn}
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-rose-950/20 px-3 py-1.5 rounded-xl border border-rose-900/35">
                <span className="text-[10.5px] text-rose-300 font-bold mr-1">{t.confirmClear}</span>
                <button
                  onClick={clearLogs}
                  disabled={loading}
                  className="px-2.5 py-1 text-[10.5px] font-bold bg-rose-600 hover:bg-rose-500 rounded-lg text-white transition-all cursor-pointer"
                >
                  {t.yesClear}
                </button>
                <button
                  onClick={() => setShowConfirmClear(false)}
                  disabled={loading}
                  className="px-2.5 py-1 text-[10.5px] font-bold bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition-all cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="invisible" />
        )}

        <div className="flex items-center gap-2">
          {activeTab === "logs" ? (
            <button
              onClick={fetchLogs}
              disabled={loading}
              className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-200 transition-all flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
              {t.refreshBtn}
            </button>
          ) : (
            <button
              onClick={runCodeDiagnostic}
              disabled={linting}
              className="px-4 py-2 text-xs font-semibold bg-slate-800 hover:bg-slate-700 rounded-xl text-slate-200 transition-all flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw size={13} className={linting ? "animate-spin" : ""} />
              {t.analyzeBtn}
            </button>
          )}
          {!isInline && (
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 rounded-xl text-white transition-all cursor-pointer"
            >
              {t.close}
            </button>
          )}
        </div>
      </div>

    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <div id="system-logs-modal" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      {content}
    </div>
  );
};

export default SystemLogsModal;
