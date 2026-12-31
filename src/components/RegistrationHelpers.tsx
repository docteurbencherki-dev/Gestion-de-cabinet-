import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Plus, ChevronDown, X, Check, AlertTriangle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { COMMON_DISEASES } from '../constants';
import { getTranslation, Language } from '../lib/translations';

const normalize = (s: any) => (s || '').toString().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

const getDiseaseName = (disease: any, lang: string, t: any) => {
  if (!disease) return "";
  const idKey = disease.id;
  if (idKey === 'diabetes') return t.diseaseDiabetes || disease.fr;
  if (idKey === 'hypertension') return t.diseaseHypertension || disease.fr;
  if (idKey === 'heart_disease') return t.diseaseHeartDisease || disease.fr;
  if (idKey === 'asthma') return t.diseaseAsthma || disease.fr;
  if (idKey === 'hepatitis') return t.diseaseHepatitis || disease.fr;
  if (idKey === 'hemophilia') return t.diseaseHemophilia || disease.fr;
  if (idKey === 'pregnancy') return t.diseasePregnancy || disease.fr;
  if (idKey === 'allergy') return t.diseaseAllergy || disease.fr;
  if (idKey === 'gastritis') return t.diseaseGastritis || disease.fr;
  if (idKey === 'epilepsy') return t.diseaseEpilepsy || disease.fr;
  if (idKey === 'thyroid') return t.diseaseThyroid || disease.fr;
  if (idKey === 'anemia') return t.diseaseAnemia || disease.fr;
  if (idKey === 'kidney') return t.diseaseKidney || disease.fr;
  
  if (lang === "ar") return disease.ar || disease.fr;
  if (lang === "en") return disease.en || disease.fr;
  return disease.fr;
};

export const MedicalHistoryPicker = ({ 
  selectedHistory, 
  onChange, 
  customDiseases = [],
  className,
  onArrowClick,
  lang = "fr"
}: { 
  selectedHistory: string, 
  onChange: (val: string) => void, 
  customDiseases?: any[],
  className?: string,
  onArrowClick?: () => void,
  lang?: string
}) => {
  const trans = getTranslation(lang as Language);
  const t = trans.app;
  const [isOpen, setIsOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);
  
  const currentDiseases = selectedHistory.split(',').map(s => s.trim()).filter(s => s.length > 0);
  const lastPart = selectedHistory.endsWith(',') || selectedHistory.endsWith(' ') ? '' : 
                   (currentDiseases.length > 0 ? normalize(currentDiseases[currentDiseases.length - 1]) : '');

  const diseasesSource = customDiseases.length > 0 ? customDiseases : COMMON_DISEASES;
  
  const filteredDiseases = diseasesSource.filter(disease => {
    if (disease.hidden) return false;
    const labelAr = normalize(disease.ar || '');
    const labelFr = normalize(disease.fr || '');
    const keyLabel = normalize(getDiseaseName(disease, lang, t));
    const searchPart = lastPart.toLowerCase();
    
    return searchPart.length >= 1 && (labelAr.includes(searchPart) || labelFr.includes(searchPart) || keyLabel.includes(searchPart)) &&
           !currentDiseases.some(cd => normalize(cd) === labelAr || normalize(cd) === labelFr || normalize(cd) === keyLabel);
  });

  const toggleDisease = (disease: string) => {
    const segments = selectedHistory.split(',').map(s => s.trim()).filter(s => s.length > 0);
    const isAlreadyPresent = segments.some(s => normalize(s) === normalize(disease));
    
    let next: string[] = [];
    if (isAlreadyPresent) {
      next = segments.filter(s => normalize(s) !== normalize(disease));
    } else {
      // If we are currently typing part of a disease, replace it with the selection
      if (lastPart && !segments.some(s => normalize(s) === normalize(disease))) {
        next = [...segments.slice(0, -1), disease];
      } else {
        next = [...segments, disease];
      }
    }
    const newValue = next.join(', ') + (next.length > 0 ? ', ' : '');
    onChange(newValue);
    setShowSuggestions(false);
  };

  const modalContent = (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-4xl rounded-[3rem] overflow-hidden flex flex-col max-h-[85vh] pointer-events-none"
          >
            {/* Header - Floating Card */}
            <div className="mx-6 mb-4 flex items-center justify-between p-6 bg-white border border-slate-100 rounded-[2.5rem] shadow-xl pointer-events-auto">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center shadow-sm">
                  <AlertTriangle size={24} />
                </div>
                <div className="flex flex-col">
                  <span className="text-lg font-black text-slate-800 uppercase tracking-widest leading-none mb-1">
                    {t.medicalHistoryTitle || "Antécédents Médicaux"}
                  </span>
                  <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
                    {t.selectPatientAntecedents || "Sélectionnez les antécédents du patient"}
                  </span>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-rose-600 rounded-xl bg-slate-50 transition-all border border-slate-100"
              >
                <X size={20} />
              </button>
            </div>
            
            {/* Floating Disconnected Cards Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4 custom-scrollbar scroll-smooth pointer-events-auto">
               <div className="flex flex-wrap gap-3 justify-center">
                {diseasesSource.filter(d => !d.hidden).map((disease, idx) => {
                  const label = disease.fr;
                  const displayLabel = getDiseaseName(disease, lang, t);
                  const isSelected = currentDiseases.some(cd => 
                    normalize(cd) === normalize(label) || 
                    normalize(cd) === normalize(disease.ar) || 
                    normalize(cd) === normalize(displayLabel)
                  );
                  
                  return (
                    <motion.button
                      key={`${disease.id || "disease"}-${idx}`}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0, transition: { delay: idx * 0.01 } }}
                      whileHover={{ scale: 1.05, y: -5 }}
                      whileTap={{ scale: 0.95 }}
                      type="button"
                      onClick={() => toggleDisease(label)}
                      className={`relative flex items-center gap-4 p-5 pr-8 rounded-[2rem] transition-all duration-300 border-2 text-[11px] font-black uppercase tracking-wider min-h-[80px] shadow-lg ${
                        isSelected 
                          ? 'bg-rose-600 text-white border-rose-700 shadow-rose-300 ring-8 ring-rose-50' 
                          : 'bg-white text-slate-600 border-white hover:border-rose-100 hover:shadow-xl'
                      }`}
                    >
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-all ${isSelected ? 'bg-white/20' : 'bg-rose-50'}`}>
                        <AlertTriangle size={20} className={isSelected ? 'text-white' : 'text-rose-500'} />
                      </div>
                      <span className="leading-tight text-start flex-1">{displayLabel}</span>
                      {isSelected && (
                        <div className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-white text-rose-600 flex items-center justify-center shadow-xl border-2 border-rose-600">
                          <Check size={14} strokeWidth={4} />
                        </div>
                      )}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Footer - Floating Button */}
            <div className="p-6 flex justify-center pointer-events-auto">
              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={() => setIsOpen(false)}
                className="px-20 py-5 bg-slate-900 text-white rounded-[2.5rem] font-black text-xs uppercase tracking-[0.3em] shadow-2xl hover:bg-black transition-all flex items-center justify-center gap-4"
              >
                <Check size={20} strokeWidth={3} />
                {trans.common.confirm}
              </motion.button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  return (
    <div className="relative">
      <div className="space-y-2">
        <div className="relative group">
          <textarea 
            className={className || "w-full bg-white border-2 border-rose-400 focus:ring-rose-100 focus:border-rose-700 rounded-2xl py-3 px-5 pr-14 outline-none transition-all font-bold text-slate-950 min-h-[60px] text-xs placeholder:text-rose-300 hover:shadow-[0_8px_20px_-8px_rgba(225,29,72,0.25)] custom-scrollbar"}
            value={selectedHistory}
            onChange={(e) => {
              onChange(e.target.value);
              setShowSuggestions(true);
            }}
            onFocus={() => setShowSuggestions(true)}
            placeholder={t.medicalHistoryPlaceholder}
          />
          <div className="absolute top-1.5 right-1.5">
            <button
              type="button"
              onClick={() => {
                if (onArrowClick) {
                  onArrowClick();
                } else {
                  setIsOpen(true);
                }
              }}
              className="w-11 h-11 bg-white border-2 border-rose-100 text-rose-500 rounded-xl flex items-center justify-center hover:bg-rose-500 hover:text-white hover:border-rose-600 transition-all shadow-md group-hover:shadow-lg active:scale-95"
            >
              <div className="bg-rose-50 rounded-lg p-1 group-hover:bg-rose-400 group-hover:text-white">
                <ChevronDown size={20} strokeWidth={4} />
              </div>
            </button>
          </div>

          {/* Real-time Suggestions Dropdown */}
          <AnimatePresence>
            {showSuggestions && lastPart.length >= 1 && filteredDiseases.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute z-[5000] bottom-full mb-4 left-0 right-0 pointer-events-none"
              >
                <div className="flex flex-wrap gap-3 justify-start pointer-events-auto max-h-[300px] overflow-y-auto custom-scrollbar p-4 bg-white/95 backdrop-blur-md rounded-[2.5rem] border border-slate-100 shadow-2xl ring-1 ring-black/5">
                  {filteredDiseases.map((disease, idx) => {
                    const label = disease.fr;
                    const displayLabel = getDiseaseName(disease, lang, t);
                    return (
                      <motion.button
                        key={`filter-disease-${disease.id ?? 'd'}-${idx}`}
                        type="button"
                        whileHover={{ scale: 1.05, y: -5 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => toggleDisease(label)}
                        className="flex items-center gap-3 px-5 py-3 bg-white border-2 border-rose-55 rounded-2xl shadow-lg hover:shadow-xl hover:border-rose-200 transition-all group"
                      >
                        <div className="w-8 h-8 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center shrink-0 group-hover:bg-rose-500 group-hover:text-white transition-colors shadow-sm">
                          <Plus size={14} strokeWidth={3} />
                        </div>
                        <span className="text-[11px] font-black text-slate-800 uppercase tracking-widest">{displayLabel}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
      
      {isMounted && createPortal(modalContent, document.body)}
    </div>
  );
};
