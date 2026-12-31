import { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, Phone, MessageSquare, MapPin, Globe, User, Plus, Trash2, Save, Building,
  Coins, Search, Check, ChevronDown
} from 'lucide-react';
import { ReceptionSettings } from '../context/SettingsContext';
import {
  DEFAULT_CURRENCY_CODE,
  POPULAR_CURRENCY_CODES,
  WORLD_CURRENCIES,
  getCurrencyByCode,
} from '../lib/currencies';
import ClinicDoctorsManager from './ClinicDoctorsManager';

interface ClinicSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: 'ar' | 'fr' | 'en';
  settings: ReceptionSettings;
  onSave: (newSettings: ReceptionSettings) => void;
  isInline?: boolean;
}

export default function ClinicSettingsModal({ isOpen, onClose, lang, settings, onSave, isInline }: ClinicSettingsModalProps) {
  const [clinicName, setClinicName] = useState('');
  const [doctorName, setDoctorName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [extraPhones, setExtraPhones] = useState<string[]>([]);
  const [extraPhoneInput, setExtraPhoneInput] = useState('');
  const [address, setAddress] = useState('');
  const [website, setWebsite] = useState('');
  const [currencyCode, setCurrencyCode] = useState(DEFAULT_CURRENCY_CODE);
  const [isCurrencyDropdownOpen, setIsCurrencyDropdownOpen] = useState(false);
  const [currencySearch, setCurrencySearch] = useState('');
  const currencyDropdownRef = useRef<HTMLDivElement | null>(null);

  const selectedCurrency = useMemo(
    () => getCurrencyByCode(currencyCode),
    [currencyCode]
  );

  const filteredCurrencies = useMemo(() => {
    const q = currencySearch
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
    if (!q) return WORLD_CURRENCIES;
    return WORLD_CURRENCIES.filter((c) => {
      const hay = `${c.code} ${c.name} ${c.symbol} ${c.symbolAr}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [currencySearch]);

  useEffect(() => {
    if (!isCurrencyDropdownOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        currencyDropdownRef.current &&
        !currencyDropdownRef.current.contains(e.target as Node)
      ) {
        setIsCurrencyDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isCurrencyDropdownOpen]);

  // Translations dictionary
  const t = {
    fr: {
      title: "Paramètres de la Clinique",
      subtitle: "Gérez les coordonnées de votre cabinet dentaire, du médecin et les contacts publics.",
      doctorLabel: "Prénom & Nom du Praticien (Médecin)",
      doctorPlaceholder: "Ex: Dr. Bencherki",
      phoneLabel: "Numéro de Téléphone Principal",
      phonePlaceholder: "Ex: +213 555 12 34 56",
      whatsappLabel: "Numéro WhatsApp de la Clinique",
      whatsappPlaceholder: "Ex: +213 661 98 76 54",
      extraPhoneLabel: "Autres numéros de téléphone",
      extraPhonePlaceholder: "Ajouter un autre numéro...",
      addButton: "Ajouter",
      addressLabel: "Adresse de la Clinique",
      addressPlaceholder: "Ex: Cité des Pins, Villa N° 12, Mostaganem",
      websiteLabel: "Lien de Site Clinique / Page Facebook ou Google",
      websitePlaceholder: "Ex: https://alyakeendental.dz",
      saveButton: "Enregistrer les modifications",
      cancelButton: "Annuler",
      invalidWebsite: "Veuillez entrer une URL valide (commençant par http:// ou https://)",
      emptyFieldsAlert: "Il est conseillé de remplir au moins le nom du praticien et le téléphone principal.",
      phonesAdded: "Numéros additionnels",
    },
    ar: {
      title: "إعدادات العيادة",
      subtitle: "تخصيص معلومات عيادة الأسنان، الطبيب المعالج والاتصالات العامة.",
      doctorLabel: "اسم ولقب الطبيب المعالج",
      doctorPlaceholder: "مثال: د. بن شرقي",
      phoneLabel: "رقم هاتف العيادة الرئيسي",
      phonePlaceholder: "مثال: 0555 12 34 56",
      whatsappLabel: "واتساب العيادة",
      whatsappPlaceholder: "مثال: 0661 98 76 54",
      extraPhoneLabel: "أرقام هاتف إضافية أخرى",
      extraPhonePlaceholder: "أدخل رقماً إضافياً...",
      addButton: "إضافة",
      addressLabel: "عنوان العيادة بالكامل",
      addressPlaceholder: "مثال: حي الصنوبر، فيلا رقم 12، مستغانم",
      websiteLabel: "رابط موقع العيادة الإلكتروني أو صفحة التواصل الاجتماعي",
      websitePlaceholder: "مثال: https://alyakeendental.dz",
      saveButton: "حفظ التغييرات",
      cancelButton: "إلغاء",
      invalidWebsite: "يرجى إدخال رابط صحيح (يبدأ بـ http:// أو https://)",
      emptyFieldsAlert: "يُنصح بملء اسم الطبيب ورقم الهاتف الرئيسي على الأقل.",
      phonesAdded: "الأرقام المضافة",
    },
    en: {
      title: "Clinic Settings",
      subtitle: "Manage your dental clinic organization, practitioner name, and contacts.",
      doctorLabel: "Practitioner First & Last Name",
      doctorPlaceholder: "E.g., Dr. Bencherki",
      phoneLabel: "Principal Clinic Phone Number",
      phonePlaceholder: "E.g., +213 555 12 34 56",
      whatsappLabel: "Clinic WhatsApp Number",
      whatsappPlaceholder: "E.g., +213 661 98 76 54",
      extraPhoneLabel: "Other Phone Numbers",
      extraPhonePlaceholder: "Add another phone number...",
      addButton: "Add",
      addressLabel: "Clinic Address",
      addressPlaceholder: "E.g., Cite des Pins, Villa No. 12, Mostaganem",
      websiteLabel: "Clinic Website / URL (Facebook, Google Page)",
      websitePlaceholder: "E.g., https://alyakeendental.dz",
      saveButton: "Save Changes",
      cancelButton: "Cancel",
      invalidWebsite: "Please provide a valid URL (starting with http:// or https://)",
      emptyFieldsAlert: "We recommend providing at least the doctor's name and primary phone number.",
      phonesAdded: "Added Numbers",
    }
  };

  const currentT = t[lang === 'ar' ? 'ar' : lang === 'en' ? 'en' : 'fr'];

  useEffect(() => {
    if (isOpen) {
      setClinicName(settings.clinicNameFr || '');
      setDoctorName(settings.clinicDoctorName || '');
      setPhone(settings.clinicPhone || settings.phone || '');
      setWhatsapp(settings.clinicWhatsapp || settings.whatsappPhone || '');
      setExtraPhones(settings.clinicExtraPhones || []);
      setAddress(settings.clinicAddress || settings.addressFr || '');
      setWebsite(settings.clinicWebsite || '');
      setCurrencyCode(getCurrencyByCode(settings.currency).code);
      setExtraPhoneInput('');
    }
  }, [isOpen, settings]);

  const handleAddExtraPhone = () => {
    const trimmed = extraPhoneInput.trim();
    if (trimmed && !extraPhones.includes(trimmed)) {
      setExtraPhones([...extraPhones, trimmed]);
      setExtraPhoneInput('');
    }
  };

  const handleRemoveExtraPhone = (index: number) => {
    setExtraPhones(extraPhones.filter((_, i) => i !== index));
  };

  const handleSaveClick = () => {
    // Basic validation
    let cleanedWebsite = website.trim();
    if (cleanedWebsite && !/^https?:\/\//i.test(cleanedWebsite)) {
      cleanedWebsite = 'https://' + cleanedWebsite;
    }

    const updatedSettings: ReceptionSettings = {
      ...settings,
      clinicNameFr: clinicName.trim(),
      clinicDoctorName: doctorName.trim(),
      clinicPhone: phone.trim(),
      clinicWhatsapp: whatsapp.trim(),
      clinicExtraPhones: extraPhones,
      clinicAddress: address.trim(),
      clinicWebsite: cleanedWebsite,
      currency: getCurrencyByCode(currencyCode).code,
      // Keep backward sync active for standard fields
      phone: phone.trim() || settings.phone,
      addressFr: address.trim() || settings.addressFr,
      whatsappPhone: whatsapp.trim() || settings.whatsappPhone
    };

    onSave(updatedSettings);
    onClose();
  };

  const handleSelectCurrency = (code: string) => {
    const resolved = getCurrencyByCode(code).code;
    setCurrencyCode(resolved);
    setIsCurrencyDropdownOpen(false);
    setCurrencySearch('');
    if (isInline) {
      onSave({
        ...settings,
        currency: resolved,
      });
    }
  };

  if (!isOpen && !isInline) return null;

  const content = (
    <div className={isInline ? "w-full flex flex-col text-start" : "relative w-full max-w-2xl bg-white border border-slate-100 rounded-[2.5rem] shadow-2xl shadow-indigo-900/10 flex flex-col overflow-hidden max-h-[90vh]"}>
      {/* Header (modal uniquement) */}
      {!isInline && (
        <div className="bg-gradient-to-r from-blue-500/10 via-slate-50 to-indigo-500/10 px-8 py-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-500/20">
              <Building size={24} />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-800 tracking-tight leading-none">
                {currentT.title}
              </h3>
              <p className="text-xs font-bold text-slate-400 mt-1.5 leading-relaxed max-w-[420px]">
                {currentT.subtitle}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-10 h-10 bg-slate-100 hover:bg-slate-200 text-slate-500 rounded-xl flex items-center justify-center transition-all active:scale-90"
          >
            <X size={20} />
          </button>
        </div>
      )}

      {/* Form Content */}
      <div className={isInline ? "w-full space-y-6" : "flex-1 overflow-y-auto p-8 space-y-6"}>
            {/* Nom de la clinique (affiché sur la page Accueil) */}
            <div className="p-5 bg-white border border-cyan-200/90 rounded-3xl space-y-2.5 shadow-2xs">
              <label
                htmlFor="clinic-name-input"
                className="text-[11px] font-black text-cyan-950 uppercase tracking-wider flex items-center gap-2"
              >
                <Building size={15} className="text-[#0e7490]" />
                <span>Nom de la clinique</span>
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative group flex-1">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-[#0e7490] transition-colors">
                    <Building size={18} />
                  </div>
                  <input
                    id="clinic-name-input"
                    type="text"
                    value={clinicName}
                    onChange={(e) => setClinicName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && clinicName.trim() !== (settings.clinicNameFr || '').trim()) {
                        e.preventDefault();
                        onSave({ ...settings, clinicNameFr: clinicName.trim() });
                      }
                    }}
                    placeholder="Ex: Clinique Alyakeen Dentaire"
                    className="w-full py-3.5 pl-11 pr-5 bg-slate-50/50 focus:bg-white text-slate-900 text-sm font-bold border border-slate-200 focus:border-[#0e7490] rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-cyan-500/10"
                  />
                </div>
                {isInline && (
                  <button
                    type="button"
                    disabled={clinicName.trim() === (settings.clinicNameFr || '').trim()}
                    onClick={() => onSave({ ...settings, clinicNameFr: clinicName.trim() })}
                    className="px-5 py-3.5 rounded-2xl bg-[#0e7490] hover:bg-[#155e75] disabled:bg-slate-200 disabled:text-slate-400 disabled:cursor-not-allowed text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-colors shrink-0 cursor-pointer"
                  >
                    <Save size={15} />
                    <span>Enregistrer</span>
                  </button>
                )}
              </div>
              <p className="text-[11px] font-semibold text-slate-500">
                Ce nom s'affiche sur la page d'accueil du cabinet.
              </p>
            </div>

            {/* Devise de facturation */}
            <div
              dir="ltr"
              ref={currencyDropdownRef}
              className="p-5 bg-gradient-to-br from-emerald-50/70 to-white border border-emerald-200/90 rounded-3xl space-y-3.5 shadow-2xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-[11px] font-black text-emerald-900 uppercase tracking-wider flex items-center gap-2">
                  <Coins size={15} className="text-emerald-600" />
                  <span>Devise</span>
                </label>
                <span className="text-[11px] font-bold text-emerald-800 bg-white border border-emerald-200 px-2.5 py-0.5 rounded-lg font-mono">
                  15 000 {lang === 'ar' ? selectedCurrency.symbolAr : selectedCurrency.symbol}
                </span>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsCurrencyDropdownOpen((prev) => !prev)}
                  className="w-full py-3.5 px-4 bg-white hover:bg-emerald-50/30 text-slate-800 border border-emerald-200 focus:border-emerald-500 rounded-2xl flex items-center justify-between gap-3 transition-all shadow-xs cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl leading-none shrink-0">{selectedCurrency.flag}</span>
                    <div className="text-left min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">
                        {selectedCurrency.name} ({selectedCurrency.code})
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500">
                        Symbole : {selectedCurrency.symbol}
                        {selectedCurrency.symbolAr !== selectedCurrency.symbol
                          ? ` • ${selectedCurrency.symbolAr}`
                          : ''}
                      </div>
                    </div>
                  </div>
                  <ChevronDown
                    size={18}
                    className={`text-emerald-700 shrink-0 transition-transform ${
                      isCurrencyDropdownOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isCurrencyDropdownOpen && (
                  <div className="absolute left-0 right-0 mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl z-[120] overflow-hidden">
                    <div className="p-2.5 border-b border-slate-100 bg-slate-50">
                      <div className="relative">
                        <Search
                          size={15}
                          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                        />
                        <input
                          type="text"
                          value={currencySearch}
                          onChange={(e) => setCurrencySearch(e.target.value)}
                          placeholder="Rechercher une devise (nom, code, symbole)..."
                          autoFocus
                          className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 focus:border-emerald-500 rounded-xl text-xs font-bold text-slate-800 outline-none"
                        />
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                      {filteredCurrencies.length === 0 ? (
                        <div className="py-6 text-center text-xs font-semibold text-slate-400">
                          Aucune devise trouvée.
                        </div>
                      ) : (
                        filteredCurrencies.map((c) => {
                          const isSelected = c.code === selectedCurrency.code;
                          return (
                            <button
                              key={c.code}
                              type="button"
                              onClick={() => handleSelectCurrency(c.code)}
                              className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-50 text-emerald-950'
                                  : 'hover:bg-slate-50 text-slate-800'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="text-lg leading-none shrink-0">{c.flag}</span>
                                <div className="min-w-0">
                                  <div className="text-xs font-black truncate">{c.name}</div>
                                  <div className="text-[10px] font-bold text-slate-500 font-mono">
                                    {c.code} — {c.symbol}
                                    {c.symbolAr !== c.symbol ? ` / ${c.symbolAr}` : ''}
                                  </div>
                                </div>
                              </div>
                              {isSelected && (
                                <Check size={16} className="text-emerald-600 shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {POPULAR_CURRENCY_CODES.map((code) => {
                  const item = getCurrencyByCode(code);
                  const active = item.code === selectedCurrency.code;
                  return (
                    <button
                      key={`pop-curr-${code}`}
                      type="button"
                      onClick={() => handleSelectCurrency(code)}
                      className={`px-2.5 py-1 rounded-xl border text-[11px] font-black transition-all flex items-center gap-1 cursor-pointer ${
                        active
                          ? 'bg-emerald-600 border-emerald-700 text-white shadow-xs'
                          : 'bg-white border-emerald-200/80 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50'
                      }`}
                    >
                      <span>{item.flag}</span>
                      <span>{item.code}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] font-semibold text-emerald-800/80">
                {WORLD_CURRENCIES.length} devises disponibles. En mode arabe, le dinar algérien s'affiche en « دج ».
              </p>
            </div>

            {/* Équipe médicale : gestion multi-médecins, accès et visibilité */}
            <ClinicDoctorsManager onRequireLogin={!isInline ? onClose : undefined} />

            {/* Doctor Nom / Prénom */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                {currentT.doctorLabel}
              </label>
              <div className="relative group">
                <div className={`absolute inset-y-0 ${lang === 'ar' ? 'left-4' : 'left-4'} flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors`}>
                  <User size={18} />
                </div>
                <input
                  type="text"
                  value={doctorName}
                  onChange={(e) => setDoctorName(e.target.value)}
                  placeholder={currentT.doctorPlaceholder}
                  className={`w-full py-4 ${lang === 'ar' ? 'pr-5 pl-11' : 'pl-11 pr-5'} bg-white text-slate-800 text-sm font-bold border border-slate-200 focus:border-blue-500 rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-blue-500/10`}
                />
              </div>
            </div>

            {/* Grid for main phones */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Primary Phone */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                  {currentT.phoneLabel}
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                    <Phone size={18} />
                  </div>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={currentT.phonePlaceholder}
                    className="w-full py-4 pl-11 pr-5 bg-white text-slate-800 text-sm font-bold border border-slate-200 focus:border-blue-500 rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-blue-500/10"
                  />
                </div>
              </div>

              {/* Whatsapp */}
              <div className="space-y-2">
                <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                  {currentT.whatsappLabel}
                </label>
                <div className="relative group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                    <MessageSquare size={18} />
                  </div>
                  <input
                    type="text"
                    value={whatsapp}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder={currentT.whatsappPlaceholder}
                    className="w-full py-4 pl-11 pr-5 bg-white text-slate-800 text-sm font-bold border border-slate-200 focus:border-blue-500 rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-blue-500/10 animate-transition"
                  />
                </div>
              </div>
            </div>

            {/* Extra Phones Module */}
            <div className="p-5 bg-white border border-indigo-200/80 rounded-3xl space-y-4 shadow-2xs">
              <label className="text-[11px] font-black text-indigo-900 uppercase tracking-wider block">
                {currentT.extraPhoneLabel}
              </label>
              
              <div className="flex gap-3">
                <div className="relative flex-1 group">
                  <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-indigo-400 group-focus-within:text-indigo-600 transition-colors">
                    <Phone size={16} />
                  </div>
                  <input
                    type="text"
                    value={extraPhoneInput}
                    onChange={(e) => setExtraPhoneInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddExtraPhone(); } }}
                    placeholder={currentT.extraPhonePlaceholder}
                    className="w-full py-3.5 pl-11 pr-4 bg-white text-slate-800 text-sm font-bold border border-slate-200 focus:border-indigo-400 rounded-xl outline-none transition-all shadow-sm focus:ring-4 focus:ring-indigo-500/10"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleAddExtraPhone}
                  className="px-6 bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-indigo-600/10"
                >
                  <Plus size={16} />
                  {currentT.addButton}
                </button>
              </div>

              {/* Extra Phones badges list */}
              {extraPhones.length > 0 && (
                <div className="space-y-2 pt-2">
                  <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest block">
                    {currentT.phonesAdded} ({extraPhones.length}) :
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {extraPhones.map((ph, idx) => (
                      <div 
                        key={`extra-phone-${idx}`} 
                        className="flex items-center gap-2 bg-indigo-100/60 text-indigo-800 font-bold text-xs px-3 py-1.5 rounded-xl border border-indigo-200"
                      >
                        <Phone size={12} className="text-indigo-500" />
                        <span>{ph}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveExtraPhone(idx)}
                          className="w-5 h-5 bg-white text-indigo-800 hover:bg-rose-50 hover:text-rose-600 rounded-md flex items-center justify-center transition-colors"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Clinic Address */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                {currentT.addressLabel}
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                  <MapPin size={18} />
                </div>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={currentT.addressPlaceholder}
                  className="w-full py-4 pl-11 pr-5 bg-white text-slate-800 text-sm font-bold border border-slate-200 focus:border-blue-500 rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

            {/* Clinic Website/URL */}
            <div className="space-y-2">
              <label className="text-[11px] font-black text-slate-500 uppercase tracking-wider block">
                {currentT.websiteLabel}
              </label>
              <div className="relative group">
                <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-500 transition-colors">
                  <Globe size={18} />
                </div>
                <input
                  type="text"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder={currentT.websitePlaceholder}
                  className="w-full py-4 pl-11 pr-5 bg-white text-slate-800 text-sm font-mono border border-slate-200 focus:border-blue-500 rounded-2xl outline-none transition-all shadow-2xs focus:ring-4 focus:ring-blue-500/10"
                />
              </div>
            </div>

      </div>

      {/* Footer actions */}
      <div className={isInline
        ? "mt-6 pt-5 border-t border-slate-200/80 flex items-center justify-end"
        : "bg-slate-50 px-8 py-6 border-t border-slate-100 flex items-center justify-between"
      }>
        {!isInline && (
          <button
            onClick={onClose}
            className="px-6 py-3.5 bg-white border border-slate-200 hover:bg-slate-100 active:scale-95 text-slate-700 font-black text-xs uppercase tracking-widest rounded-xl transition-all shadow-sm"
          >
            {currentT.cancelButton}
          </button>
        )}
        <button
          onClick={handleSaveClick}
          className="px-8 py-3.5 bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-black text-xs uppercase tracking-widest rounded-xl flex items-center gap-2 transition-all shadow-lg shadow-blue-600/15 cursor-pointer"
        >
          <Save size={16} />
          {currentT.saveButton}
        </button>
      </div>
    </div>
  );

  if (isInline) {
    return content;
  }

  return (
    <AnimatePresence>
      <div className={`fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md overflow-y-auto ${lang === 'ar' ? 'font-rtl' : ''}`} style={{ direction: lang === 'ar' ? 'rtl' : 'ltr' }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
        >
          {content}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
