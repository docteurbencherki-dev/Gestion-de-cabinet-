import React, { useState, useEffect, useRef } from "react";
import { Mic, Check, X, Sparkles, Volume2, Square, RefreshCw, Trash2, ArrowRight } from "lucide-react";
import { useQuranAudio } from "../context/QuranAudioContext";
import { motion, AnimatePresence } from "motion/react";

interface VoiceCommandHandlerProps {
  lang: "fr" | "ar" | "en";
  setSelectedPatient: (p: any) => void;
  setActiveFilters: React.Dispatch<React.SetStateAction<string[]>>;
  setDoctorActiveFilter: (filter: any) => void;
  setIsCalendarOpen: (open: boolean) => void;
  setIsTasksOpen: (open: boolean) => void;
  setSearchQuery: (query: string) => void;
  setNurseSearchQuery: (query: string) => void;
  view: "nurse" | "doctor" | "patient" | "patient-portal" | "settings" | "waiting-room" | "odf-debt-report" | "camera-bridge";
  setView: (v: any) => void;
  previousView: any;
  setPreviousView: (v: any) => void;
  isLoggedIn: boolean;
  patients: any[];
  photos: any[];
  selectedPatient: any;
  deletePhoto?: (photoId: string) => Promise<void>;
  fetchPhotos?: () => Promise<void>;
  fetchPatientData?: (id: any) => Promise<any>;
}

export default function VoiceCommandHandler({
  lang,
  setSelectedPatient,
  setActiveFilters,
  setDoctorActiveFilter,
  setIsCalendarOpen,
  setIsTasksOpen,
  setSearchQuery,
  setNurseSearchQuery,
  view,
  setView,
  previousView,
  setPreviousView,
  isLoggedIn,
  patients = [],
  photos = [],
  selectedPatient,
  deletePhoto,
  fetchPhotos,
  fetchPatientData
}: VoiceCommandHandlerProps) {
  const { setIsPlaying } = useQuranAudio();
  const [isSupported, setIsSupported] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  
  // Voice Assistant State-Machine
  const [sessionState, setSessionState] = useState<"idle" | "listening" | "confirming" | "answering">("idle");
  const [transcript, setTranscript] = useState("");
  const [aiMessage, setAiMessage] = useState("");
  const [detectedAction, setDetectedAction] = useState<any>(null);
  const [isWaitingApi, setIsWaitingApi] = useState(false);
  const [micError, setMicError] = useState("");

  const recognitionRef = useRef<any>(null);
  const confirmRecognitionRef = useRef<any>(null);
  const sessionStateRef = useRef<string>("idle");

  useEffect(() => {
    sessionStateRef.current = sessionState;
  }, [sessionState]);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    setIsSupported(!!SpeechRecognition);

    return () => {
      cancelAllSpeechAndListen();
    };
  }, []);

  // Global Keyboard Shortcut: Pressing 'Control' standalone triggers the assistant
  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      // Standalone Control key trigger, avoiding overlaps with modifiers
      if (e.key === "Control" && !e.shiftKey && !e.altKey && !e.metaKey) {
        e.preventDefault();
        if (sessionState === "idle") {
          startListeningSession();
        } else {
          cancelSession();
        }
      } else if (e.key === "Enter" && sessionState === "confirming") {
        e.preventDefault();
        applyConfirmedAction();
      } else if (e.key === "Escape" && sessionState !== "idle") {
        e.preventDefault();
        cancelSession();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [sessionState, transcript, detectedAction]);

  // Clean speaking and listening tasks
  const cancelAllSpeechAndListen = () => {
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (err) {}
      recognitionRef.current = null;
    }
    if (confirmRecognitionRef.current) {
      try { confirmRecognitionRef.current.abort(); } catch (err) {}
      confirmRecognitionRef.current = null;
    }
  };

  // Perform browser speech synthesis
  const speakText = (text: string, onEndCallback?: () => void) => {
    if (!window.speechSynthesis) {
      if (onEndCallback) onEndCallback();
      return;
    }
    window.speechSynthesis.cancel();
    
    // Normalize speech tags
    const cleanText = text.replace(/[*_#`🏠👥📅📆🗓️🔍❌🔇🦷]/g, "");
    const utterance = new SpeechSynthesisUtterance(cleanText);
    
    // Detect Arabic characters to set voice and language accordingly
    const hasArabicUnicode = /[\u0600-\u06FF]/.test(cleanText);
    if (hasArabicUnicode) {
      utterance.lang = "ar-DZ";
      // Try to select an Arabic voice
      const voices = window.speechSynthesis.getVoices();
      const arVoice = voices.find(v => v.lang.startsWith("ar"));
      if (arVoice) {
        utterance.voice = arVoice;
      }
    } else {
      utterance.lang = "fr-FR";
    }
    
    utterance.onend = () => {
      if (onEndCallback) onEndCallback();
    };
    utterance.onerror = () => {
      if (onEndCallback) onEndCallback();
    };
    
    window.speechSynthesis.speak(utterance);
  };

  // 1. Kickstart Voice Assistant Session
  const startListeningSession = () => {
    if (sessionState !== "idle") {
      cancelSession();
      return;
    }
    cancelAllSpeechAndListen();
    setTranscript("");
    setAiMessage("");
    setDetectedAction(null);
    setMicError("");
    setSessionState("listening");

    // Pause potential Quran audio context
    setIsPlaying(false);

    // Synchronously start speech recognition right inside the user gesture click handler stack.
    // This is 100% reliable on all modern desktop and mobile browsers, including iOS Safari.
    launchSpeechRecognition();
  };

  // 2. Launch primary input capture
  const launchSpeechRecognition = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setMicError("التعرف على الصوت غير مدعوم على هذا الجهاز.");
      return;
    }

    setMicError("");
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch (e) {}
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "ar-DZ"; // Set to Arabic (Algeria) as explicitly requested

    rec.onresult = (event: any) => {
      const resultText = event.results[0][0].transcript;
      if (resultText && resultText.trim() !== "") {
        handleCapturedCommand(resultText.trim());
      } else {
        setMicError("لم يتم اكتشاف أي كلام. يرجى التحدث بصوت مرتفع.");
      }
    };

    rec.onerror = (e: any) => {
      console.warn("Speech recognition error:", e);
      // Give a highly descriptive visual warning instead of closing instantly
      if (e.error === "not-allowed") {
        setMicError("تم رفض الإذن بالوصول للميكروفون. يرجى تفعيله من إعدادات المتصفح.");
      } else if (e.error === "no-speech") {
        setMicError("لم يتم التقاط أي صوت. يرجى المحاولة مرة أخرى.");
      } else {
        setMicError(`خطأ الميكروفون : ${e.error || "غير معروف"}. اضغط للمحاولة.`);
      }
    };

    rec.onend = () => {
      // Safe boundary
    };

    recognitionRef.current = rec;
    try {
      rec.start();
    } catch (startErr) {
      console.error(startErr);
      setMicError("الميكروفون قيد الاستخدام حالياً أو محظور.");
    }
  };

  const isModifyOrDeleteCommand = (cmd: string): boolean => {
    const normalized = cmd.toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim();

    const keywords = [
      // Arabic edit/delete
      "تعديل", "تغير", "تغيير", "تصحيح", "تحديث", "حذف", "مسح", "إلغاء", "الغاء", "إزالة", "ازالة",
      // French edit/delete
      "modifier", "changer", "editer", "corriger", "mise a jour", "mettre a jour", "rectifier", "ajuster", "correction",
      "supprimer", "effacer", "retirer", "annuler", "suppression",
      // English edit/delete
      "edit", "modify", "change", "update", "correct", "delete", "remove", "erase", "cancel"
    ];
    return keywords.some(kw => normalized.includes(kw));
  };

  // 3. Command Captured - Process directly or prompt doctor to confirm in case of edit/delete
  const handleCapturedCommand = (command: string) => {
    setTranscript(command);
    
    // Check if the command requires confirmation (edit or delete request)
    const requiresConfirmation = isModifyOrDeleteCommand(command);

    if (requiresConfirmation) {
      setSessionState("confirming");
      setMicError("");

      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

      if (isTouchDevice) {
        // On mobile/tablets, speak the vocalized feedback without starting a new mic session
        // asynchronously inside callbacks, preventing device locks and resource crashes.
        const feedbackText = `قلت : ${command}`;
        speakText(feedbackText);
      } else {
        // On desktop, speak confirmation query and listen hands-free
        const promptText = `لقد قلت : ${command}. هل تؤكد ذلك؟`;
        speakText(promptText, () => {
          launchConfirmationListener();
        });
      }
    } else {
      // Direct execution without approval
      applyConfirmedAction(command);
    }
  };

  // 4. Quick listener for voice confirmation (Hands-Free optimization)
  const launchConfirmationListener = () => {
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) return; // Never restart mic inside async callbacks on mobile/touch interfaces

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) return;

    if (confirmRecognitionRef.current) {
      try { confirmRecognitionRef.current.abort(); } catch (e) {}
    }

    const rec = new SpeechRecognition();
    rec.continuous = false;
    rec.interimResults = false;
    rec.lang = "ar-DZ";

    rec.onresult = (event: any) => {
      const resultText = event.results[0][0].transcript.toLowerCase().trim();
      const positives = [
        "نعم", "موافق", "أكد", "اكد", "تأكيد", "تاكيد", "صح", "طبقه", "طبق", "نعم نعم", "أيوا", "ايوا", "ماشي", "خلاص", "تمام",
        "oui", "appliquer", "confirmer", "valider", "yes", "oui oui", "correct", "d'accord"
      ];
      const negatives = [
        "لا", "إلغاء", "الغاء", "تراجع", "لا لا", "ارفض", "أرفض", "قفل", "خلاص لا",
        "non", "annuler", "retour", "quitter", "no"
      ];

      if (positives.some(word => resultText.includes(word))) {
        applyConfirmedAction();
      } else if (negatives.some(word => resultText.includes(word))) {
        cancelSession();
      }
    };

    rec.onerror = () => {
      // On error, we don't crash, the doctor can just click the screen confirm button.
    };

    confirmRecognitionRef.current = rec;
    try {
      rec.start();
    } catch (e) {}
  };

  // 5. Apply Command - Query backend and perform action
  const applyConfirmedAction = async (directCommand?: any) => {
    const textToExecute = (directCommand && typeof directCommand === "string") ? directCommand : transcript;
    cancelAllSpeechAndListen();
    setSessionState("answering");
    setIsWaitingApi(true);
    setMicError("");

    try {
      const response = await fetch("/api/ai/voice-command", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          vocalInput: textToExecute,
          currentView: view
        })
      });

      if (response.ok) {
        const result = await response.json();
        setDetectedAction(result);
        setIsWaitingApi(false);
        setAiMessage(result.message || "Action exécutée.");

        speakText(result.message || "Action appliquée.", () => {
          executeClientAction(result);
        });
      } else {
        throw new Error("HTTP Error");
      }
    } catch (e) {
      console.error(e);
      setIsWaitingApi(false);
      const errorMsg = "Échec de connexion au serveur Gemini.";
      setAiMessage(errorMsg);
      speakText(errorMsg, () => {
        setTimeout(() => setSessionState("idle"), 2500);
      });
    }
  };

  // 6. Execute actual UI adjustments securely based on AI feedback
  const executeClientAction = async (aiFeedback: any) => {
    const action = aiFeedback.action;
    const query = aiFeedback.patient_query;

    switch (action) {
      case "OPEN_DOSSIER":
        if (query) {
          const lQuery = query.toLowerCase().trim();
          const matched = patients.find(p => 
            p.full_name?.toLowerCase().includes(lQuery) || 
            lQuery.includes(p.full_name?.toLowerCase())
          );

          if (matched && fetchPatientData) {
            await fetchPatientData(matched.id);
          } else {
            setAiMessage(`Désolé, impossible de trouver le patient "${query}".`);
            speakText(`Patient non trouvé.`);
          }
        }
        break;

      case "CLOSE_DOSSIER":
        setSelectedPatient(null);
        break;

      case "OPEN_WAITING_ROOM":
        setSelectedPatient(null);
        setActiveFilters([]);
        setDoctorActiveFilter("all");
        setIsCalendarOpen(false);
        setIsTasksOpen(false);
        setView("nurse");
        break;

      case "SHOW_TOMORROW_APPOINTMENTS":
        setSelectedPatient(null);
        setIsCalendarOpen(false);
        if (view === "doctor") {
          setDoctorActiveFilter("tomorrow");
        } else {
          setView("doctor");
          setTimeout(() => setDoctorActiveFilter("tomorrow"), 100);
        }
        break;

      case "SHOW_TODAY_APPOINTMENTS":
        setSelectedPatient(null);
        setIsCalendarOpen(false);
        if (view === "doctor") {
          setDoctorActiveFilter("appointments");
        } else {
          setView("doctor");
          setTimeout(() => setDoctorActiveFilter("appointments"), 100);
        }
        break;

      case "SHOW_AGENDA":
        setIsCalendarOpen(true);
        break;

      case "DELETE_PHOTO":
        if (selectedPatient) {
          const patientPhotos = photos.filter(p => String(p.patientId) === String(selectedPatient.id));
          if (patientPhotos.length > 0) {
            const latest = patientPhotos[patientPhotos.length - 1];
            if (deletePhoto) {
              await deletePhoto(latest.id);
              if (fetchPhotos) await fetchPhotos();
              setAiMessage("La dernière photo du patient a été supprimée avec succès.");
              speakText("Photo supprimée.");
            }
          } else {
            setAiMessage("Aucune photo disponible dans le dossier de ce patient.");
            speakText("Aucune photo à supprimer.");
          }
        } else {
          setAiMessage("Veuillez d'abord ouvrir la fiche d'un moustique ou d'un patient pour supprimer sa photo.");
          speakText("Ouvrez un dossier d'abord.");
        }
        break;

      case "CHAT_REPLY":
      default:
        break;
    }

    setTimeout(() => {
      if (sessionStateRef.current !== "idle") {
        setTranscript("");
        setAiMessage("");
        setDetectedAction(null);
        setSessionState("listening");
        launchSpeechRecognition();
      }
    }, 3500);
  };

  const cancelSession = () => {
    cancelAllSpeechAndListen();
    setSessionState("idle");
    setTranscript("");
    setMicError("");
    setDetectedAction(null);
  };

  if (!isSupported) return null;

  return (
    <>
      {/* Mic trigger */}
      <div className="relative flex items-center justify-center shrink-0">
        <button
          type="button"
          onClick={startListeningSession}
          onMouseEnter={() => setIsHovered(true)}
          onMouseLeave={() => setIsHovered(false)}
          className={`w-9 h-9 rounded-xl flex items-center justify-center relative border transition-all active:scale-95 duration-300 cursor-pointer ${
            sessionState === "listening"
              ? "bg-emerald-500 border-emerald-400 text-white animate-pulse"
              : "bg-slate-700/30 hover:bg-slate-700/60 border-white/10 text-white/70 hover:text-white"
          }`}
          title="Assistant Vocal (Ctrl)"
        >
          {sessionState === "listening" ? (
            <>
              <span className="absolute inset-0 rounded-xl bg-emerald-500 animate-ping opacity-60" />
              <Mic size={16} className="relative z-10 scale-110 drop-shadow" />
            </>
          ) : (
            <Mic size={16} className="transition-transform hover:scale-110" />
          )}
        </button>

        {/* Float directions on hover */}
        <AnimatePresence>
          {isHovered && sessionState === "idle" && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute top-full mt-2 right-0 w-64 bg-slate-900/95 backdrop-blur-md text-white p-3.5 rounded-xl border border-slate-700/60 shadow-2xl z-[150] text-right"
            >
              <div className="flex items-center justify-end gap-2 mb-2 pb-1.5 border-b border-slate-700/50 font-sans">
                <span className="text-xs font-black uppercase tracking-wider text-emerald-400">مساعد جيميناي الصوتي</span>
                <Sparkles size={14} className="text-emerald-400" />
              </div>
              <p className="text-[10px] text-slate-300 mb-2 leading-relaxed">
                اضغط على مفتاح <strong className="text-emerald-400 bg-slate-800 px-1 py-0.5 rounded">Ctrl</strong> في لوحة المفاتيح (أو انقر على الميكروفون) لإصدار الأوامر التالية:
              </p>
              <div className="space-y-1 font-mono text-[9px] text-slate-400">
                <div className="flex justify-between">
                  <span className="text-emerald-400">فتح الملف</span>
                  <span>&quot;افتح ملف [الاسم]&quot;</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-400">إغلاق</span>
                  <span>&quot;اغلق الملف&quot;</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-400">تنقل</span>
                  <span>&quot;قاعة الانتظار&quot;</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-400">تخطيط</span>
                  <span>&quot;مواعيد الغد&quot;</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-400">حذف</span>
                  <span>&quot;حذف الصورة&quot;</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-emerald-400">سؤال طبي</span>
                  <span>&quot;كيف نعالج تسوس الأسنان؟&quot;</span>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* FLOATING VOICE WIDGET (BACKGROUND RUNNING) */}
      <AnimatePresence>
        {sessionState !== "idle" && (
          <motion.div
            initial={{ opacity: 0, scale: 0.85, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.85, y: 40 }}
            transition={{ type: "spring", damping: 25, stiffness: 350 }}
            className="fixed bottom-6 right-6 z-[9999] w-[360px] bg-slate-900/95 backdrop-blur-md border border-slate-700/60 rounded-2xl p-5 shadow-2xl flex flex-col gap-3 font-sansDirection text-right text-white"
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-2 border-b border-slate-800/50">
              <button
                onClick={cancelSession}
                className="w-7 h-7 rounded-full hover:bg-slate-850 text-slate-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X size={14} />
              </button>
              <div className="flex items-center gap-2">
                <div className="text-right">
                  <h2 className="text-xs font-black text-white leading-none">مساعد جيميناي الصوتي</h2>
                  <span className="text-[9px] text-emerald-400 mt-0.5 inline-block">نشط في الخلفية</span>
                </div>
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 flex items-center justify-center text-indigo-400">
                  <Sparkles size={14} />
                </div>
              </div>
            </div>

            {/* Error display with a Retry button */}
            {micError ? (
              <div className="flex flex-col items-center gap-2 py-2 text-center">
                <div className="w-10 h-10 rounded-full bg-rose-500/10 text-rose-400 flex items-center justify-center">
                  <X size={20} />
                </div>
                <p className="text-xs text-slate-300 px-2 leading-relaxed">
                  {micError}
                </p>
                <button
                  onClick={launchSpeechRecognition}
                  className="mt-1 py-1.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-lg transition-transform active:scale-95 cursor-pointer"
                >
                  <Mic size={12} />
                  <span>إعادة تشغيل</span>
                </button>
              </div>
            ) : (
              <>
                {/* State Listening */}
                {sessionState === "listening" && (
                  <div className="flex flex-col items-center gap-3 py-2">
                    <div className="relative w-12 h-12 flex items-center justify-center">
                      <span className="absolute inset-0 rounded-full bg-indigo-500/25 animate-ping" />
                      <span className="absolute -inset-1 rounded-full border border-indigo-400/20 animate-pulse" />
                      <div className="w-10 h-10 rounded-full bg-indigo-505 text-white flex items-center justify-center shadow-md">
                        <Mic size={18} className="animate-pulse" />
                      </div>
                    </div>

                    <div className="text-center">
                      <p className="text-xs font-bold text-slate-200">
                        دكتور، أنا في الاستماع الآن...
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1">
                        تحدث بوضوح لإصدار الأوامر أو طرح الأسئلة
                      </p>
                    </div>

                    <div className="flex items-center gap-1 h-6 mt-1">
                      <span className="w-1 bg-indigo-500 rounded-full animate-bounce h-3" style={{ animationDelay: "100ms" }} />
                      <span className="w-1 bg-indigo-400 rounded-full animate-bounce h-5" style={{ animationDelay: "300ms" }} />
                      <span className="w-1 bg-indigo-300 rounded-full animate-bounce h-6" style={{ animationDelay: "500ms" }} />
                      <span className="w-1 bg-indigo-400 rounded-full animate-bounce h-5" style={{ animationDelay: "700ms" }} />
                      <span className="w-1 bg-indigo-500 rounded-full animate-bounce h-3" style={{ animationDelay: "900ms" }} />
                    </div>
                  </div>
                )}

                {/* State Confirming */}
                {sessionState === "confirming" && (
                  <div className="flex flex-col gap-3 py-1">
                    <div className="bg-slate-950/60 rounded-xl p-3 border border-slate-800/40 text-center">
                      <div className="text-slate-500 text-[10px] uppercase tracking-wider mb-1">العبارة المكتشفة :</div>
                      <div className="text-emerald-400 text-sm font-bold tracking-tight leading-relaxed">&quot;{transcript}&quot;</div>
                    </div>

                    <div className="text-center text-slate-400 text-[11px]">
                      هل ترغب في تأكيد الكلمة وتطبيق الإجراء؟
                    </div>

                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <button
                        onClick={cancelSession}
                        className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white font-bold text-[11px] transition-colors flex items-center justify-center gap-1.5 border border-slate-700/50 cursor-pointer text-center"
                      >
                        <X size={12} />
                        <span>إلغاء [Esc]</span>
                      </button>
                      <button
                        onClick={() => applyConfirmedAction()}
                        className="py-2 px-3 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-600 text-white font-bold text-[11px] transition-transform hover:scale-102 active:scale-98 flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer text-center"
                      >
                        <Check size={12} strokeWidth={2.5} />
                        <span>تأكيد [Enter]</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* State Answering / Executing */}
                {sessionState === "answering" && (
                  <div className="flex flex-col items-center gap-3 py-1">
                    {isWaitingApi ? (
                      <div className="flex flex-col items-center gap-2 py-3">
                        <RefreshCw className="animate-spin text-indigo-400" size={24} />
                        <p className="text-[11px] text-slate-400">تحليل وتفسير بمساعدة الذكاء الاصطناعي...</p>
                      </div>
                    ) : (
                      <div className="w-full flex flex-col gap-2.5">
                        <div className="flex items-center justify-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2.5 text-emerald-400 text-[11px] text-center">
                          <Check size={14} />
                          <span className="font-bold">
                            تم التفسير وجاري تطبيق وتوليد الإجابة...
                          </span>
                        </div>

                        <div className="bg-slate-950/65 rounded-xl p-3 border border-slate-800/40 text-center flex flex-col gap-1.5 max-h-48 overflow-y-auto">
                          <Volume2 className="text-indigo-400 mx-auto animate-pulse" size={18} />
                          <p className="text-white font-medium text-xs leading-relaxed">
                            {aiMessage}
                          </p>
                        </div>

                        {detectedAction?.action === "DELETE_PHOTO" && (
                          <div className="flex items-center gap-1.5 text-rose-400 text-[10px] justify-center font-bold">
                            <Trash2 size={11} />
                            <span>تم مسح ملفات الوسائط</span>
                          </div>
                        )}
                        
                        {detectedAction?.action === "OPEN_DOSSIER" && detectedAction?.patient_query && (
                          <div className="flex items-center gap-1.5 text-indigo-400 text-[10px] justify-center font-bold">
                            <ArrowRight size={11} />
                            <span>دخول ملف المريض : {detectedAction.patient_query}</span>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
