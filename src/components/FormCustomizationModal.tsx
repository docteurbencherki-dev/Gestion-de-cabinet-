import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Check, Users, User, SlidersHorizontal, Type 
} from 'lucide-react';

export interface FormCustomization {
  nameFormat: 'full' | 'split';
  birthFormat: 'year' | 'full';
  genderStyle: 'binary' | 'custom' | 'multi' | any;
  hiddenGenders: string[];
  showMedicalAlerts: boolean;
  showMedication: boolean;
  showGeneralInfo: boolean;
  showDoctorSelection: boolean;
  showReason: boolean;
  showAddress: boolean;
}

interface FormCustomizationModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: FormCustomization;
  onUpdate: (newConfig: FormCustomization) => void;
  lang: string;
  t: any;
  translationOverride?: Record<string, string>;
}

const FormCustomizationModal: React.FC<FormCustomizationModalProps> = ({
  isOpen,
  onClose,
  config,
  onUpdate,
  lang,
  t,
  translationOverride
}) => {
  const [localConfig, setLocalConfig] = useState<FormCustomization>(config);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  const handleToggle = (key: keyof FormCustomization) => {
    const updated = { ...localConfig, [key]: !localConfig[key] };
    setLocalConfig(updated as any);
  };

  const handleSave = () => {
    onUpdate({
      ...localConfig,
      showAddress: true,
      showReason: true
    });
    onClose();
  };

  const labels = {
    fr: {
      title: "Personnaliser le formulaire",
      subtitle: "Gérez les champs affichés dans le formulaire patient",
      nameFormat: "Format du nom",
      fullName: "Nom complet",
      splitName: "Nom et Prénom séparés",
      birthFormat: "Format de naissance",
      yearOnly: "Année et âge uniquement",
      fullDate: "Date complète",
      fields: "Champs visibles",
      medicalAlerts: "Alertes médicales",
      medication: "Médicaments",
      generalInfo: "Informations générales",
      showReason: "Motif",
      showAddress: "Adresse",
      doctorSelection: "Sélection du médecin",
      save: "Enregistrer"
    },
    en: {
      title: "Customize Form",
      subtitle: "Manage fields displayed in the patient form",
      nameFormat: "Name Format",
      fullName: "Full Name",
      splitName: "First & Last Name",
      birthFormat: "Birth Date Format",
      yearOnly: "Year & Age only",
      fullDate: "Full Date",
      fields: "Visible Fields",
      medicalAlerts: "Medical Alerts",
      medication: "Current Medication",
      generalInfo: "General Info",
      showReason: "Reason for Visit",
      showAddress: "Address",
      doctorSelection: "Doctor Selection",
      save: "Save Changes"
    }
  };

  const curLabels = labels[lang as keyof typeof labels] || labels.fr;

  // Apply overrides if provided
  if (translationOverride) {
    Object.keys(translationOverride).forEach(key => {
      const parts = key.split('.');
      if (parts[0] === 'customization' && parts[1]) {
        (curLabels as any)[parts[1]] = translationOverride[key];
      }
    });
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10000] flex items-center justify-center p-4">
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-md"
          />
          
          <motion.div 
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-xl bg-white rounded-[3rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
          >
            <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center shadow-lg">
                  <SlidersHorizontal size={24} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">{curLabels.title}</h3>
                  <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{curLabels.subtitle}</p>
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center text-slate-400 hover:text-rose-600 transition-all rounded-xl hover:bg-rose-50"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-8 overflow-y-auto custom-scrollbar space-y-8">
              {/* Name Format */}
              <section className="space-y-4">
                <div className="flex items-center gap-2 text-emerald-600">
                  <Type size={18} className="shrink-0" />
                  <h4 className="text-xs font-black uppercase tracking-widest">{curLabels.nameFormat}</h4>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setLocalConfig({...localConfig, nameFormat: 'full'})}
                    className={`p-4 rounded-2xl border-2 transition-all flex flex-col gap-2 items-center text-center ${
                      localConfig.nameFormat === 'full' 
                        ? 'bg-emerald-600 border-emerald-800 text-white shadow-xl shadow-emerald-100' 
                        : 'bg-white border-slate-100 text-slate-600 hover:border-emerald-200'
                    }`}
                  >
                    <Users size={20} />
                    <span className="text-[10px] font-bold uppercase tracking-tight">{curLabels.fullName}</span>
                  </button>
                  <button
                    onClick={() => setLocalConfig({...localConfig, nameFormat: 'split'})}
                    className={`p-4 rounded-2xl border-2 transition-all flex flex-col gap-2 items-center text-center ${
                      localConfig.nameFormat === 'split' 
                        ? 'bg-emerald-600 border-emerald-800 text-white shadow-xl shadow-emerald-100' 
                        : 'bg-white border-slate-100 text-slate-600 hover:border-emerald-200'
                    }`}
                  >
                    <User size={20} />
                    <span className="text-[10px] font-bold uppercase tracking-tight">{curLabels.splitName}</span>
                  </button>
                </div>
              </section>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100">
              <button
                onClick={handleSave}
                className="w-full py-4 bg-emerald-600 text-white rounded-3xl font-black text-xs uppercase tracking-[0.2em] shadow-xl shadow-emerald-100 hover:bg-emerald-700 transition-all flex items-center justify-center gap-3"
              >
                <Check size={18} strokeWidth={3} />
                {curLabels.save}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default FormCustomizationModal;
