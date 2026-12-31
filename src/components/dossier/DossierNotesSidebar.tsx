import React from "react";
import { motion } from "motion/react";
import { StickyNote, Save } from "lucide-react";
import { Patient } from "../../types";
import { getTranslation } from "../../lib/translations";

export interface DossierNotesSidebarProps {
  showNotes: boolean;
  lang: string;
  notesContent: string;
  setNotesContent: (val: string) => void;
  storage: any;
  currentPatient: Patient;
  setLocalPatient: (p: Patient) => void;
  onUpdatePatient?: (p: Patient) => void;
}

export const DossierNotesSidebar: React.FC<DossierNotesSidebarProps> = ({
  showNotes,
  lang,
  notesContent,
  setNotesContent,
  storage,
  currentPatient,
  setLocalPatient,
  onUpdatePatient,
}) => {
  const [isSaved, setIsSaved] = React.useState(false);
  const t = getTranslation(lang as any).app;

  if (!showNotes) return null;

  const handleContentChange = (val: string) => {
    setNotesContent(val);
    setIsSaved(false);
  };

  const handleSaveNotes = async () => {
    try {
      const updated = await storage.updatePatient({
        ...currentPatient,
        information: notesContent,
      });
      setLocalPatient(updated);
      if (onUpdatePatient) onUpdatePatient(updated);

      setIsSaved(true);
      setTimeout(() => {
        setIsSaved(false);
      }, 2500);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col gap-4 p-6"
    >
      <div className="w-full bg-amber-50 dark:bg-amber-900/10 rounded-[2.5rem] p-8 shadow-2xl border-t-8 border-amber-400 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-16 h-16 bg-amber-200/50 dark:bg-amber-800/30 rounded-bl-[2.5rem] shadow-sm transform group-hover:scale-110 transition-transform origin-top-right" />

        <div className="flex items-center gap-3 mb-6">
          <StickyNote className="text-amber-600 dark:text-amber-400" size={28} />
          <div>
            <h3 className="text-2xl font-black text-amber-900 dark:text-amber-100 uppercase tracking-widest leading-tight">
              {t.doctorNotesTitle}
            </h3>
            <p className="text-[10px] font-black text-amber-600/60 dark:text-amber-400/60 uppercase tracking-[0.2em]">
              {t.doctorNotesSubtitle}
            </p>
          </div>
        </div>

        <div className="bg-white/40 dark:bg-black/20 backdrop-blur-sm rounded-[2rem] p-6 border border-amber-200/50 dark:border-amber-800/30 shadow-inner">
          <textarea
            className="w-full h-64 bg-transparent border-none outline-none resize-none font-bold text-amber-900 dark:text-amber-100 placeholder:text-amber-900/20 text-lg leading-relaxed selection:bg-amber-200"
            placeholder={t.doctorNotesPlaceholder}
            value={notesContent}
            onChange={(e) => handleContentChange(e.target.value)}
          />
        </div>

        <button
          onClick={handleSaveNotes}
          className={`mt-8 w-full font-black py-4 rounded-[1.5rem] shadow-xl active:scale-95 transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-xs border border-white/20 ${
            isSaved
              ? "bg-emerald-500 text-white hover:bg-emerald-600"
              : "bg-amber-500 text-white hover:bg-amber-600"
          }`}
        >
          {isSaved ? (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M20 6 9 17l-5-5"/>
              </svg>
              {t.doctorNotesSaved}
            </>
          ) : (
            <>
              <Save size={18} />
              {t.doctorNotesSave}
            </>
          )}
        </button>

        <p className="mt-6 text-[9px] font-black italic text-amber-800/40 dark:text-amber-200/20 text-center uppercase tracking-widest">
          {t.doctorNotesNote}
        </p>
      </div>
    </motion.div>
  );
};
