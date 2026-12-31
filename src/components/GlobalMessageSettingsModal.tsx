import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Save, MessageSquare, MessageCircle, Phone } from 'lucide-react';
import { getTranslation, Language } from '../lib/translations';

interface GlobalMessageSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  settings: {
    whatsappPhone: string;
    smsPhone: string;
    defaultReminderMessage: string;
  };
  onSave: (settings: {
    whatsappPhone: string;
    smsPhone: string;
    defaultReminderMessage: string;
  }) => void;
  isInline?: boolean;
}

const GlobalMessageSettingsModal: React.FC<GlobalMessageSettingsModalProps> = ({
  isOpen,
  onClose,
  lang,
  settings: initialSettings,
  onSave,
  isInline
}) => {
  const [settings, setSettings] = React.useState(initialSettings);

  React.useEffect(() => {
    if (isOpen) {
      setSettings(initialSettings);
    }
  }, [isOpen, initialSettings]);

  if (!isOpen && !isInline) return null;

  const trans = getTranslation(lang);
  const t = trans.globalMessageSettings;

  const content = (
    <div 
      className={isInline ? "relative w-full max-w-4xl bg-white border border-slate-200 rounded-[1.5rem] shadow-sm flex flex-col overflow-hidden text-start" : "bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden border border-slate-200 text-start"}
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="p-5 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/10 rounded-lg flex items-center justify-center">
            <MessageSquare size={18} />
          </div>
          <h3 className="text-base font-bold tracking-tight">
            {t.title}
          </h3>
        </div>
        {!isInline && (
          <button 
            onClick={onClose} 
            className="w-10 h-10 flex items-center justify-center hover:bg-rose-500 hover:text-white rounded-xl transition-all group"
          >
            <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
          </button>
        )}
      </div>

          <div className="p-6 space-y-6">
            {/* Phone Numbers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <MessageCircle size={12} className="text-emerald-500" />
                  {t.whatsappPhone}
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={settings.whatsappPhone}
                    onChange={(e) => setSettings({ ...settings, whatsappPhone: e.target.value })}
                    placeholder={t.placeholderPhone}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-sm outline-none focus:border-slate-900 transition-all text-slate-800"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-2">
                  <MessageSquare size={12} className="text-blue-500" />
                  {t.smsPhone}
                </label>
                <div className="relative">
                  <Phone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-300" />
                  <input 
                    type="text"
                    value={settings.smsPhone}
                    onChange={(e) => setSettings({ ...settings, smsPhone: e.target.value })}
                    placeholder={t.placeholderPhone}
                    className="w-full pl-9 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium text-sm outline-none focus:border-slate-900 transition-all text-slate-800"
                  />
                </div>
              </div>
            </div>

            {/* Default Message */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                {t.defaultMessage}
              </label>
              <div 
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 focus-within:border-slate-400 transition-all flex flex-col gap-2"
              >
                <div className="text-xs font-bold text-slate-400 select-none opacity-80 border-b border-slate-200 pb-2 mb-1">
                  {t.reminderPrefix}
                </div>
                <textarea 
                  value={settings.defaultReminderMessage}
                  onChange={(e) => setSettings({ ...settings, defaultReminderMessage: e.target.value })}
                  placeholder={t.placeholderMessage}
                  className="w-full h-32 bg-transparent border-none outline-none p-0 transition-all font-medium text-sm text-slate-700 resize-none custom-scrollbar"
                />
              </div>
            </div>

            {/* Save Button */}
            <button 
              onClick={() => {
                onSave(settings);
                onClose();
              }}
              className="w-full py-3 bg-slate-900 text-white rounded-xl font-bold text-sm tracking-wide shadow-lg shadow-slate-100 hover:bg-slate-800 transition-all active:scale-95 flex items-center justify-center gap-2"
            >
              <Save size={16} />
              {t.save}
            </button>
          </div>
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <AnimatePresence>
      <div 
        className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.98, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.98, y: 10 }}
          onClick={(e) => e.stopPropagation()}
        >
          {content}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default GlobalMessageSettingsModal;
