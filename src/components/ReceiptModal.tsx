import React from "react";
import { Printer, X, Activity, ExternalLink, User, Receipt, FileText } from "lucide-react";
import { motion } from "motion/react";
import { printElement } from "../lib/printUtils";
import { Patient, Treatment } from "../types";
import { safeDateFormat } from "../logic";
import { getTranslation, Language } from "../lib/translations";

interface ReceiptModalProps {
  patient: Patient;
  treatment: Treatment;
  onClose: () => void;
  lang: Language;
  settings: any;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
}

const ReceiptModal: React.FC<ReceiptModalProps> = ({
  patient,
  treatment,
  onClose,
  lang,
  settings,
  setSuccessToast,
}) => {
  const trans = getTranslation(lang);
  const isRtl = lang === "ar";

  const getClinicName = () => {
    if (lang === "ar") return settings.clinicNameAr || settings.clinicNameFr || trans.receiptModal.defaultClinicName;
    if (lang === "en") return settings.clinicNameEn || settings.clinicNameFr || trans.receiptModal.defaultClinicName;
    return settings.clinicNameFr || trans.receiptModal.defaultClinicName;
  };

  const getClinicAddress = () => {
    if (lang === "ar") return settings.addressAr || settings.addressFr || trans.receiptModal.defaultAddress;
    if (lang === "en") return settings.addressEn || settings.addressFr || trans.receiptModal.defaultAddress;
    return settings.addressFr || trans.receiptModal.defaultAddress;
  };

  const t = {
    ...trans.receiptModal,
    clinic: getClinicName(),
    address: getClinicAddress(),
    phone: settings.phone || trans.receiptModal.defaultPhone,
  };

  const remainingAmount = (treatment.price || 0) - (treatment.paid || 0);

  return (
    <div
      className="print-only fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[250] flex items-center justify-center p-4 print:p-0 print:bg-white print:backdrop-blur-none"
      onClick={onClose}
    >
      <motion.div
        id="printable-receipt"
        initial={{ opacity: 0, y: 15, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 15, scale: 0.98 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="bg-white rounded-[2rem] w-full max-w-lg max-h-[92vh] overflow-hidden shadow-2xl flex flex-col border border-slate-100 print:shadow-none print:rounded-none print:max-w-none print:border-none print:h-auto"
        onClick={(e) => e.stopPropagation()}
        dir={isRtl ? "rtl" : "ltr"}
      >
        {/* Modal Header inside UI - Hidden on Print */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 shrink-0 no-print">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-teal-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-teal-600/20">
              <Receipt size={18} />
            </div>
            <div>
              <h3 className="font-black text-xs uppercase tracking-wider text-slate-800">
                {t.receipt}
              </h3>
              <p className="text-[10px] font-bold text-slate-400 font-mono">
                #{String(treatment.id).substring(0, 8).toUpperCase()}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => window.open(window.location.href, "_blank")}
              className="w-8 h-8 bg-white text-slate-400 rounded-lg flex items-center justify-center hover:text-teal-600 transition-all active:scale-95 shadow-sm border border-slate-100"
              title={t.newTab}
            >
              <ExternalLink size={14} />
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-white text-slate-400 rounded-lg flex items-center justify-center hover:text-rose-500 transition-colors shadow-sm border border-slate-100"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Receipt Content Container */}
        <div className="p-8 space-y-6 flex-1 overflow-y-auto print:p-6 print:overflow-visible">
          {/* Clinic Header Block */}
          <div className="text-center space-y-2 border-b border-dashed border-slate-200 pb-5">
            <div className="flex justify-center mb-3">
              {settings.logoUrl ? (
                <img
                  src={settings.logoUrl}
                  alt="Logo"
                  className="h-14 w-auto object-contain print:h-12"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-12 h-12 bg-slate-900 text-white rounded-xl flex items-center justify-center shadow-md">
                  <Activity size={24} className="text-teal-400" />
                </div>
              )}
            </div>
            <h1 className="text-xl font-black text-slate-900 tracking-tight leading-tight uppercase">
              {t.clinic}
            </h1>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide max-w-[280px] mx-auto leading-relaxed">
              {t.address}
            </p>
            <p className="text-[10px] font-black text-teal-600 font-mono tracking-wider">
              {t.phone}
            </p>
          </div>

          {/* Receipt Meta (Date, Receipt No) */}
          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className={`p-3 bg-slate-50 rounded-xl space-y-1 ${isRtl ? "text-right" : "text-left"}`}>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                {t.receipt}
              </span>
              <span className="font-mono font-black text-slate-800 block">
                #{String(treatment.id).substring(0, 10).toUpperCase()}
              </span>
            </div>
            <div className={`p-3 bg-slate-50 rounded-xl space-y-1 ${isRtl ? "text-right" : "text-left"}`}>
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                {t.date}
              </span>
              <span className="font-black text-slate-800 block">
                {safeDateFormat(
                  treatment.date,
                  lang === "ar" ? "ar-DZ" : lang === "fr" ? "fr-FR" : "en-US"
                )}
              </span>
            </div>
          </div>

          {/* Patient Details & Act Section */}
          <div className="space-y-3.5 border-t border-slate-100 pt-4">
            {/* Patient Name row */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <User size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                  {t.patient}
                </span>
                <span className="text-sm font-black text-slate-900 block truncate">
                  {patient.full_name}
                </span>
              </div>
            </div>

            {/* Act / Description row */}
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <FileText size={16} />
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">
                  {t.treatment}
                </span>
                <span className="text-xs font-bold text-slate-700 block leading-tight">
                  {treatment.type}
                </span>
                {treatment.toothNumber && treatment.toothNumber.length > 0 && (
                  <span className="text-[10px] font-bold text-teal-600 mt-1 block">
                    {t.tooth}: {treatment.toothNumber.join(", ")}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Pricing Ledger Card */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 space-y-3 shadow-xl shadow-slate-900/10 print:bg-slate-100 print:text-slate-900 print:shadow-none print:border print:border-slate-200">
            {/* Total */}
            <div className="flex justify-between items-center text-xs">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest print:text-slate-500">
                {t.amount}
              </span>
              <span className="font-mono font-black text-sm">
                {treatment.price} {t.currency}
              </span>
            </div>

            {/* Paid */}
            <div className="flex justify-between items-center text-xs border-b border-white/5 pb-2.5 print:border-slate-300">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest print:text-slate-500">
                {t.paid}
              </span>
              <span className="font-mono font-black text-sm text-teal-400 print:text-teal-700">
                {treatment.paid} {t.currency}
              </span>
            </div>

            {/* Remaining */}
            <div className="flex justify-between items-center pt-1">
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-200 print:text-slate-800">
                {t.remaining}
              </span>
              <span className={`font-mono font-black text-base ${remainingAmount > 0 ? "text-amber-400 print:text-amber-600" : "text-teal-400 print:text-teal-600"}`}>
                {remainingAmount} {t.currency}
              </span>
            </div>
          </div>

          {/* Stamp/Signature Space for Print-Specific Layout */}
          <div className="hidden print:flex justify-end pt-5 text-right">
            <div className="w-40 text-center space-y-8">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">
                {lang === "ar" ? "الختم والتوقيع" : lang === "fr" ? "Cachet et Signature" : "Stamp & Signature"}
              </span>
              <div className="h-10 border-b border-slate-200 w-full"></div>
            </div>
          </div>

          {/* Receipt Footer Message */}
          <div className="text-center pt-4 border-t border-slate-100">
            <p className="text-[9px] font-black text-teal-600/70 uppercase tracking-widest italic tracking-wide">
              {t.thankYou}
            </p>
          </div>
        </div>

        {/* Modal Action Buttons - Hidden on Print */}
        <div className="p-5 bg-slate-50 border-t border-slate-100 flex gap-2.5 shrink-0 no-print">
          <button
            onClick={onClose}
            className="flex-1 py-3.5 bg-white text-slate-600 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-slate-100 transition-all active:scale-[0.98] border border-slate-200"
          >
            {t.close}
          </button>
          
          {window.self !== window.top && (
            <button
              onClick={() => window.open(window.location.href, "_blank")}
              className="p-3 bg-teal-50 text-teal-600 rounded-xl hover:bg-teal-100 transition-all active:scale-[0.98] border border-teal-100"
              title={t.newTabPrintHelp}
            >
              <ExternalLink size={16} />
            </button>
          )}

          <button
            onClick={() => {
              printElement("printable-receipt");
            }}
            className="flex-1 py-3.5 bg-teal-600 text-white rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-teal-600/10 hover:bg-teal-700 transition-all active:scale-[0.98] flex items-center justify-center gap-2"
          >
            <Printer size={14} />
            {t.print}
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default ReceiptModal;
