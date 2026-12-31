import React, { useState, useRef } from "react";
import {
  X,
  Settings,
  Upload,
  Trash2,
  Check,
  User,
  MapPin,
  Image as ImageIcon,
  Building,
  Info,
} from "lucide-react";
import { PrintableDocumentState, usePrintableDocumentState } from "./usePrintableDocumentState";

interface PrintableDocumentSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  docState?: PrintableDocumentState;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
}

export const PrintableDocumentSettingsModal: React.FC<
  PrintableDocumentSettingsModalProps
> = ({ isOpen, onClose, docState: externalDocState, setSuccessToast }) => {
  const fallbackDocState = usePrintableDocumentState({
    patient: { id: 'default', full_name: 'Patient', age: 0, gender: 'man', phone: '', generalHealth: [] } as any,
    isPrescriptionMode: false,
    isRadioMode: false,
    isAnalyseMode: false,
    isOrientationMode: false,
    isCertificatMode: false,
    isAbsenceMode: false,
    setSuccessToast,
  });

  const docState = externalDocState || fallbackDocState;
  const {
    docHeader,
    setDocHeader,
    docSubHeader,
    setDocSubHeader,
    docFooter,
    setDocFooter,
    docHeaderImage,
    setDocHeaderImage,
    docFooterImage,
    setDocFooterImage,
    docDoctorName,
    setDocDoctorName,
  } = docState;

  // Local state for easy editing and rollback if desired
  const [headerImg, setHeaderImg] = useState(docHeaderImage || "");
  const [footerImg, setFooterImg] = useState(docFooterImage || "");
  const [doctorName, setDoctorName] = useState(docDoctorName || "");
  const [footerText, setFooterText] = useState(docFooter || "");
  const [headerText, setHeaderText] = useState(docHeader || "");
  const [subHeaderText, setSubHeaderText] = useState(docSubHeader || "");
  const [saveSuccess, setSaveSuccess] = useState(false);

  const headerFileInputRef = useRef<HTMLInputElement>(null);
  const footerFileInputRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleHeaderImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("La taille de l'image ne doit pas dépasser 5 Mo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setHeaderImg(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleFooterImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        alert("La taille de l'image ne doit pas dépasser 5 Mo.");
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        setFooterImg(result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    setDocHeaderImage(headerImg);
    setDocFooterImage(footerImg);
    setDocDoctorName(doctorName);
    setDocFooter(footerText);
    setDocHeader(headerText);
    setDocSubHeader(subHeaderText);

    localStorage.setItem("docHeaderImage", headerImg);
    localStorage.setItem("docFooterImage", footerImg);
    localStorage.setItem("docDoctorName", doctorName);
    localStorage.setItem("docFooter", footerText);
    localStorage.setItem("docHeader", headerText);
    localStorage.setItem("docSubHeader", subHeaderText);

    setSaveSuccess(true);
    if (setSuccessToast) {
      setSuccessToast({
        show: true,
        message: "Paramètres des ordonnances et documents enregistrés avec succès !",
        type: "success",
      });
    }

    setTimeout(() => {
      setSaveSuccess(false);
      onClose();
    }, 700);
  };

  return (
    <div
      className="fixed inset-0 z-[600] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 select-none animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden text-slate-800"
        onClick={(e) => e.stopPropagation()}
        dir="ltr"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-slate-50 to-blue-50/40 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-600/10 border border-blue-500/20 text-blue-600 flex items-center justify-center font-bold shadow-xs">
              <Settings size={20} className="stroke-[2.5]" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 tracking-tight">
                Paramètres des Ordonnances & Documents
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Personnalisation de l'en-tête, du pied de page et des coordonnées
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 text-slate-400 flex items-center justify-center transition-all cursor-pointer shadow-xs active:scale-95"
            title="Fermer"
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar text-left">
          {/* Section 1: Nom du Médecin */}
          <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-slate-900">
              <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                <User size={15} className="stroke-[2.5]" />
              </div>
              <h4 className="text-xs font-black uppercase tracking-wider">
                1. Nom du Médecin / Praticien
              </h4>
            </div>
            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Ce nom est imprimé dans la case de signature de toutes les ordonnances ainsi que dans le corps des certificats et arrêts de travail.
            </p>
            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                Nom complet à inscrire sur les ordonnances
              </label>
              <input
                type="text"
                value={doctorName}
                onChange={(e) => setDoctorName(e.target.value)}
                placeholder="Ex: Dr. Bencherki"
                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3.5 py-2.5 text-xs font-bold text-slate-800 placeholder-slate-400 outline-none transition-all shadow-xs"
              />
            </div>
          </div>

          {/* Section 2: Image d'En-tête (Haut des ordonnances) */}
          <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <ImageIcon size={15} className="stroke-[2.5]" />
                </div>
                <h4 className="text-xs font-black uppercase tracking-wider">
                  2. Image d'En-tête (Haut des ordonnances)
                </h4>
              </div>
              {headerImg && (
                <button
                  type="button"
                  onClick={() => {
                    setHeaderImg("");
                    if (headerFileInputRef.current) {
                      headerFileInputRef.current.value = "";
                    }
                  }}
                  className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                  title="Supprimer l'image d'en-tête"
                >
                  <Trash2 size={13} />
                  <span>Supprimer l'image</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Ajoutez l'image officielle ou le logo de votre cabinet qui apparaîtra en haut de chaque ordonnance et document imprimable.
            </p>

            {/* Hidden File Input */}
            <input
              type="file"
              ref={headerFileInputRef}
              onChange={handleHeaderImageUpload}
              accept="image/*"
              className="hidden"
            />

            {headerImg ? (
              <div className="space-y-2">
                <div className="relative border-2 border-dashed border-blue-300 rounded-2xl p-2 bg-white flex items-center justify-center overflow-hidden max-h-36 shadow-xs">
                  <img
                    src={headerImg}
                    alt="Aperçu de l'en-tête"
                    className="max-h-32 w-auto object-contain rounded-lg"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                    <Check size={13} className="stroke-[3]" />
                    Image d'en-tête configurée
                  </span>
                  <button
                    type="button"
                    onClick={() => headerFileInputRef.current?.click()}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                  >
                    Changer l'image
                  </button>
                </div>
              </div>
            ) : (
              <div
                onClick={() => headerFileInputRef.current?.click()}
                className="border-2 border-dashed border-slate-300 hover:border-blue-500 bg-white hover:bg-blue-50/30 rounded-2xl p-6 text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-2 group"
              >
                <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-blue-100 text-slate-500 group-hover:text-blue-600 flex items-center justify-center transition-colors">
                  <Upload size={18} className="stroke-[2.5]" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-black text-slate-700 group-hover:text-blue-700 transition-colors">
                    Cliquez pour choisir une image d'en-tête
                  </p>
                  <p className="text-[10px] text-slate-400 font-medium">
                    Formats acceptés : PNG, JPG, WebP (Recommandé : bannière horizontale)
                  </p>
                </div>
              </div>
            )}

            {/* Alternative text header if no image */}
            {!headerImg && (
              <div className="pt-3 border-t border-slate-200/80 space-y-3">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <Building size={14} />
                  <span className="text-[11px] font-black uppercase tracking-wider text-slate-600">
                    En-tête textuel alternatif (si aucune image n'est choisie)
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Nom du cabinet / Établissement
                    </label>
                    <input
                      type="text"
                      value={headerText}
                      onChange={(e) => setHeaderText(e.target.value)}
                      placeholder="Ex: AL YAKEEN DENTAL"
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none transition-all shadow-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                      Spécialité / Sous-titre
                    </label>
                    <input
                      type="text"
                      value={subHeaderText}
                      onChange={(e) => setSubHeaderText(e.target.value)}
                      placeholder="Ex: Cabinet Dentaire Spécialisé"
                      className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 outline-none transition-all shadow-xs"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Adresse & Coordonnées (Bas des ordonnances / Pied de page) */}
          <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-900">
                <div className="w-7 h-7 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center">
                  <MapPin size={15} className="stroke-[2.5]" />
                </div>
                <h4 className="text-xs font-black uppercase tracking-wider">
                  3. Adresse & Pied de page (Bas des ordonnances)
                </h4>
              </div>
              {footerImg && (
                <button
                  type="button"
                  onClick={() => {
                    setFooterImg("");
                    if (footerFileInputRef.current) {
                      footerFileInputRef.current.value = "";
                    }
                  }}
                  className="text-xs font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2.5 py-1 rounded-lg flex items-center gap-1 transition-all cursor-pointer shadow-xs active:scale-95"
                  title="Supprimer l'image de pied de page"
                >
                  <Trash2 size={13} />
                  <span>Supprimer l'image</span>
                </button>
              )}
            </div>

            <p className="text-[11px] text-slate-500 font-medium leading-relaxed">
              Ce texte figurera au bas de toutes les ordonnances et documents médicaux (adresse du cabinet, numéros de téléphone, email, etc.).
            </p>

            <div>
              <label className="text-[10px] font-black uppercase tracking-wider text-slate-400 block mb-1">
                Adresse, Téléphone et Mentions légales
              </label>
              <textarea
                rows={3}
                value={footerText}
                onChange={(e) => setFooterText(e.target.value)}
                placeholder="Ex: Cité 500 Logements, Bâtiment B, Tipaza&#10;Tél: 0550 00 00 00 / 024 00 00 00 | Email: contact@cabinet.com"
                className="w-full bg-white border border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 rounded-xl p-3 text-xs font-medium text-slate-800 placeholder-slate-400 outline-none transition-all shadow-xs resize-y"
              />
            </div>

            {/* Optional Footer Image Banner */}
            <div className="pt-3 border-t border-slate-200/80">
              <input
                type="file"
                ref={footerFileInputRef}
                onChange={handleFooterImageUpload}
                accept="image/*"
                className="hidden"
              />
              {footerImg ? (
                <div className="space-y-2">
                  <div className="relative border-2 border-dashed border-blue-300 rounded-2xl p-2 bg-white flex items-center justify-center overflow-hidden max-h-24 shadow-xs">
                    <img
                      src={footerImg}
                      alt="Aperçu du pied de page"
                      className="max-h-20 w-auto object-contain rounded-lg"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                      <Check size={13} className="stroke-[3]" />
                      Bannière de pied de page configurée
                    </span>
                    <button
                      type="button"
                      onClick={() => footerFileInputRef.current?.click()}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                    >
                      Changer la bannière
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => footerFileInputRef.current?.click()}
                  className="w-full py-2.5 px-3 border border-slate-200 hover:border-blue-300 bg-white hover:bg-blue-50/30 rounded-xl text-xs font-bold text-slate-600 hover:text-blue-700 transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xs"
                >
                  <Upload size={14} />
                  <span>Ajouter une image/bannière de pied de page (optionnel)</span>
                </button>
              )}
            </div>
          </div>

          <div className="p-3.5 bg-blue-50/60 border border-blue-100 rounded-2xl flex items-start gap-2.5 text-blue-900">
            <Info size={16} className="text-blue-600 shrink-0 mt-0.5" />
            <p className="text-[11px] font-medium leading-relaxed">
              Ces réglages sont automatiquement appliqués et mémorisés pour l'ensemble des ordonnances, demandes de radio, bilans et certificats médicaux.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/90 flex items-center justify-end gap-3 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
          >
            Fermer
          </button>
          <button
            type="button"
            onClick={handleSave}
            className={`px-5 py-2.5 rounded-xl text-white text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 cursor-pointer shadow-md active:scale-95 ${
              saveSuccess
                ? "bg-emerald-600 shadow-emerald-500/20"
                : "bg-blue-600 hover:bg-blue-700 shadow-blue-500/20"
            }`}
          >
            <Check size={15} className="stroke-[3]" />
            <span>
              {saveSuccess ? "Enregistré !" : "Enregistrer les modifications"}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default PrintableDocumentSettingsModal;
