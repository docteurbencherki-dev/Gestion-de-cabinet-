import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Trash2, Globe, MessageSquare, MessageCircle, Mic, Square, Play, Pause, AudioLines } from 'lucide-react';
import { getTranslation, Language } from '../lib/translations';

interface MessageSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  patientName: string;
  patientPhone?: string;
  currentMessage: string;
  onSave: (message: string) => void;
  onSend: (type: 'whatsapp' | 'sms', message: string) => void;
  onDelete: () => void;
  appointmentTime?: string;
  defaultTemplate?: string;
  clinicSettings?: {
    whatsappPhone: string;
    smsPhone: string;
  };
}

const MessageSettingsModal: React.FC<MessageSettingsModalProps> = ({
  isOpen,
  onClose,
  lang: appLang,
  patientName,
  patientPhone,
  currentMessage,
  onSave,
  onSend,
  onDelete,
  appointmentTime = '',
  defaultTemplate,
  clinicSettings
}) => {
  const [message, setMessage] = React.useState(currentMessage);
  const [selectedLang, setSelectedLang] = React.useState<Language>(appLang);
  const [error, setError] = React.useState<string | null>(null);

  // Audio recording states
  const mediaRecorderRef = React.useRef<MediaRecorder | null>(null);
  const audioChunksRef = React.useRef<Blob[]>([]);
  const [isRecording, setIsRecording] = React.useState(false);
  const [_audioBlob, setAudioBlob] = React.useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = React.useState<string | null>(null);
  const [duration, setDuration] = React.useState(0);
  const timerRef = React.useRef<any | null>(null);
  const playbackRef = React.useRef<HTMLAudioElement | null>(null);
  const [isPlaybackPlaying, setIsPlaybackPlaying] = React.useState(false);

  const trans = getTranslation(appLang);
  const t = trans.messageSettings;

  const startRecording = async () => {
    try {
      setError(null);
      // Reset previous recordings
      if (playbackRef.current) {
        playbackRef.current.pause();
        setIsPlaybackPlaying(false);
      }
      setAudioBlob(null);
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
        setAudioUrl(null);
      }
      setDuration(0);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        // Clean tracks
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        setDuration(prev => prev + 1);
      }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(selectedLang === 'ar' ? 'فشل الوصول إلى الميكروفون' : 'Impossible d\'accéder au microphone');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  };

  const deleteRecording = () => {
    if (playbackRef.current) {
      playbackRef.current.pause();
      setIsPlaybackPlaying(false);
    }
    setAudioBlob(null);
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
      setAudioUrl(null);
    }
    setDuration(0);
  };

  const togglePlayback = () => {
    if (!audioUrl) return;
    if (!playbackRef.current) {
      const audio = new Audio(audioUrl);
      playbackRef.current = audio;
      audio.onended = () => {
        setIsPlaybackPlaying(false);
      };
    }

    if (isPlaybackPlaying) {
      playbackRef.current.pause();
      setIsPlaybackPlaying(false);
    } else {
      playbackRef.current.play().then(() => {
        setIsPlaybackPlaying(true);
      }).catch(err => {
        console.error("Playback failed:", err);
      });
    }
  };

  const insertRecordingInMessage = () => {
    if (duration > 0) {
      const formattedDuration = `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`;
      const insertText = selectedLang === 'ar' 
        ? `\n[🎙️ تسجيل صوتي: ${formattedDuration}]` 
        : `\n[🎙️ Message vocal: ${formattedDuration}]`;
      setMessage(prev => prev + insertText);
    }
  };

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (playbackRef.current) {
        playbackRef.current.pause();
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  const getFixedPrefix = (l: Language) => {
    const tSelected = getTranslation(l).messageSettings;
    return tSelected.reminderText.replace('{time}', appointmentTime) + "\n";
  };

  const fixedPrefix = getFixedPrefix(selectedLang);

  React.useEffect(() => {
    if (isOpen) {
      // If currentMessage starts with the fixed prefix, strip it for editing
      const prefix = getFixedPrefix(selectedLang);
      if (currentMessage.startsWith(prefix)) {
        setMessage(currentMessage.substring(prefix.length));
      } else {
        setMessage(currentMessage);
      }
      setSelectedLang(appLang);
    }
  }, [isOpen, currentMessage, appLang, appointmentTime]);

  const getTemplate = (l: Language) => {
    if (defaultTemplate && l === appLang) {
      return defaultTemplate.replace('{time}', appointmentTime);
    }
    return getTranslation(l).messageSettings.confirmText;
  };

  const handleLangChange = (l: Language) => {
    setSelectedLang(l);
    setMessage(getTemplate(l));
  };

  const getFullMessage = () => fixedPrefix + message;

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-100"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="p-6 bg-blue-600 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                <MessageSquare size={20} />
              </div>
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight">
                  {t.title}
                </h3>
                <div className="flex flex-col">
                  <p className="text-xs font-bold opacity-80">{patientName}</p>
                  {patientPhone ? (
                    <p className="text-[10px] font-bold opacity-70">{patientPhone}</p>
                  ) : (
                    <p className="text-[10px] font-black text-red-200">
                      {t.patientPhoneMissing}
                    </p>
                  )}
                </div>
              </div>
            </div>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-xl transition-all"
            >
              <X size={20} />
            </button>
          </div>

          <div className="p-6 space-y-6">
            {/* Error Message */}
            <AnimatePresence>
              {error && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="bg-red-50 border border-red-100 rounded-2xl p-3 text-red-600 text-xs font-bold flex items-center gap-2"
                >
                  <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                  {error}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Language Selection */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                <Globe size={14} />
                {t.langLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'ar', label: 'العربية' },
                  { id: 'fr', label: 'Français' }
                ].map((l) => (
                  <button
                    key={l.id}
                    onClick={() => handleLangChange(l.id as any)}
                    className={`py-2.5 rounded-xl text-xs font-black transition-all border-2 ${
                      selectedLang === l.id 
                        ? 'bg-blue-50 border-blue-500 text-blue-600' 
                        : 'bg-slate-50 border-transparent text-slate-500 hover:bg-slate-100'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Voice Message Recorder Widget */}
            <div className="p-4 rounded-[1.5rem] border-2 border-slate-100 bg-slate-50/50 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                  <Mic size={14} className="text-blue-500" />
                  {selectedLang === 'ar' ? 'سجل رسالة صوتية لإدخالها' : 'Message Vocal'}
                </h4>
                {duration > 0 && (
                  <span className="text-[10px] font-black uppercase tracking-wider bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-full select-none">
                    {Math.floor(duration / 60)}:{String(duration % 60).padStart(2, '0')}
                  </span>
                )}
              </div>

              {/* State 1: Recording Mode */}
              {isRecording ? (
                <div className="flex items-center justify-between p-3 bg-red-50/70 border border-red-100 rounded-2xl animate-pulse">
                  <div className="flex items-center gap-3">
                    <div className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
                    <span className="text-xs font-black text-red-700 animate-pulse">
                      {selectedLang === 'ar' ? 'جاري التسجيل...' : 'Enregistrement en cours...'}
                    </span>
                  </div>
                  
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black transition-all shadow-md cursor-pointer active:scale-95"
                  >
                    <Square size={12} fill="currentColor" />
                    <span>{selectedLang === 'ar' ? 'توقف' : 'Arrêter'}</span>
                  </button>
                </div>
              ) : !audioUrl ? (
                /* State 2: Ready to Record */
                <button
                  type="button"
                  onClick={startRecording}
                  className="w-full py-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-2xl flex items-center justify-center gap-2.5 font-bold text-xs transition-all shadow-sm cursor-pointer active:scale-95 group"
                >
                  <div className="w-6 h-6 rounded-full bg-red-100 hover:bg-red-200 flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
                    <Mic size={12} />
                  </div>
                  <span>{selectedLang === 'ar' ? 'أبدأ التسجيل بالمايكروفون' : 'Démarrer l\'enregistrement'}</span>
                </button>
              ) : (
                /* State 3: Recording holds a playable file - 3 Options: Playback, Delete, Insert */
                <div className="space-y-2.5">
                  <div className="p-3 bg-indigo-50/50 border border-indigo-100 rounded-2xl flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={togglePlayback}
                        className="w-10 h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center shadow-md active:scale-90 transition-all cursor-pointer"
                        title={selectedLang === 'ar' ? 'استماع' : 'Écouter'}
                      >
                        {isPlaybackPlaying ? <Pause size={16} /> : <Play size={16} className="ml-0.5" />}
                      </button>
                      <div>
                        <p className="text-[11px] font-black text-indigo-950 text-start leading-none mb-0.5">
                          {selectedLang === 'ar' ? 'التسجيل جاهز' : 'Enregistrement complété'}
                        </p>
                        <p className="text-[9px] font-bold text-indigo-500 text-start leading-none">
                          {selectedLang === 'ar' ? 'اضغط للمحاكاة أو الاستماع' : 'Prêt à être inséré ou écouté'}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={deleteRecording}
                      className="p-2.5 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl transition-all cursor-pointer active:scale-95"
                      title={selectedLang === 'ar' ? 'حذف' : 'Supprimer'}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  {/* Insert into Textarea Action Button */}
                  <button
                    type="button"
                    onClick={insertRecordingInMessage}
                    className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-2xl flex items-center justify-center gap-2 font-black text-xs transition-all shadow-md active:scale-95 cursor-pointer"
                  >
                    <AudioLines size={14} />
                    <span>{selectedLang === 'ar' ? 'إدخال التسجيل في الرسالة النصية' : 'Insérer le vocal dans la lettre écrite'}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Message Editor */}
            <div className="space-y-3">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest">
                {t.contentLabel}
              </label>
              <div 
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-100 transition-all flex flex-col gap-0"
                dir={selectedLang === 'ar' ? 'rtl' : 'ltr'}
              >
                <div className="text-sm font-bold text-slate-800 whitespace-pre-wrap select-none">
                  {fixedPrefix}
                </div>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full h-32 bg-transparent border-none outline-none p-0 transition-all font-bold text-sm text-slate-800 resize-none"
                  placeholder={t.placeholderMessage}
                  dir={selectedLang === 'ar' ? 'rtl' : 'ltr'}
                />
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <div className="flex-1 flex flex-col gap-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    {t.sendVia}
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => {
                        setError(null);
                        if (!clinicSettings?.whatsappPhone) {
                          setError(t.clinicPhoneMissing);
                          return;
                        }
                        if (!patientPhone) {
                          setError(t.patientPhoneMissing);
                          return;
                        }
                        const fullMsg = getFullMessage();
                        onSave(message); // We save only the editable part
                        onSend('whatsapp', fullMsg);
                        onClose();
                      }}
                      className="flex-1 py-3.5 bg-green-500 text-white rounded-2xl font-black shadow-lg shadow-green-100 hover:bg-green-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <MessageCircle size={18} />
                      {t.whatsapp}
                    </button>
                    <button
                      onClick={() => {
                        setError(null);
                        if (!clinicSettings?.smsPhone) {
                          setError(t.clinicPhoneMissing);
                          return;
                        }
                        if (!patientPhone) {
                          setError(t.patientPhoneMissing);
                          return;
                        }
                        const fullMsg = getFullMessage();
                        onSave(message); // We save only the editable part
                        onSend('sms', fullMsg);
                        onClose();
                      }}
                      className="flex-1 py-3.5 bg-blue-500 text-white rounded-2xl font-black shadow-lg shadow-blue-100 hover:bg-blue-600 transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                      <MessageSquare size={18} />
                      {t.sms}
                    </button>
                  </div>
                </div>
                <button
                  onClick={() => {
                    onDelete();
                    onClose();
                  }}
                  className="mt-6 p-4 bg-red-50 text-red-600 rounded-2xl hover:bg-red-100 transition-all active:scale-95"
                  title={t.delete}
                >
                  <Trash2 size={20} />
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default MessageSettingsModal;
