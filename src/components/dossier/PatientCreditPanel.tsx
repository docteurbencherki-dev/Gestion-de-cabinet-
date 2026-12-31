import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { CheckCircle2, ChevronRight, Stethoscope, Wallet, X } from "lucide-react";
import { motion } from "motion/react";
import { Treatment } from "../../types";
import { useCurrency } from "../../context/SettingsContext";
import { useAuth } from "../../context/AuthContext";
import { getOtherDoctorDisplayName } from "../../logic";

export interface CreditItem {
  id: string;
  primaryTreatment: Treatment;
  actName: string;
  teethDisplay: string;
  date?: string;
  totalPrice: number;
  totalPaid: number;
  credit: number;
}

type SupportedLang = "fr" | "ar" | "en";

function normalizeLang(lang?: string): SupportedLang {
  if (lang === "ar" || lang === "en") return lang;
  return "fr";
}

function formatDisplayDate(d?: string, lang: SupportedLang = "fr"): string {
  if (!d) return "—";
  try {
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString(lang === "en" ? "en-GB" : "fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    }
  } catch (_) {}
  return d;
}

interface PatientCreditPanelProps {
  creditItems: CreditItem[];
  totalCredit: number;
  totalAmount?: number;
  totalPaid?: number;
  patientName?: string;
  patientDoctor?: string;
  patientDoctorId?: string;
  isExternalModalOpen?: boolean;
  onEditTreatment: (treatment: Treatment) => void;
  onAddCreditPayment?: (amount: number, targetCreditItemId?: string) => Promise<void> | void;
  onClose?: () => void;
  inline?: boolean;
  lang?: string;
}

export interface CreditVersementModalProps {
  isOpen: boolean;
  onClose: () => void;
  creditItems: CreditItem[];
  totalCredit: number;
  onAddCreditPayment?: (
    amount: number,
    targetCreditItemId?: string
  ) => Promise<void> | void;
  lang?: string;
}

export const CreditVersementModal: React.FC<CreditVersementModalProps> = ({
  isOpen,
  onClose,
  creditItems,
  totalCredit,
  onAddCreditPayment,
  lang,
}) => {
  const l = normalizeLang(lang);
  const currency = useCurrency(l);
  const isRtl = l === "ar";
  const [amountInput, setAmountInput] = useState("");
  const [selectedTargetId, setSelectedTargetId] = useState<string>("auto");
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const amountInputRef = useRef<HTMLInputElement | null>(null);

  const selectedTargetItem =
    selectedTargetId !== "auto"
      ? creditItems.find((item) => item.id === selectedTargetId) || null
      : null;

  const maxAllowedAmount = selectedTargetItem
    ? selectedTargetItem.credit
    : totalCredit;

  useEffect(() => {
    if (isOpen) {
      setAmountInput("");
      setErrorMessage("");
      setIsSubmitting(false);
      setSelectedTargetId(creditItems.length === 1 ? creditItems[0].id : "auto");
      requestAnimationFrame(() => {
        amountInputRef.current?.focus();
      });
    }
  }, [isOpen, creditItems]);

  const handleConfirmVersement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !onAddCreditPayment) return;

    const parsedAmount = Number(amountInput);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setErrorMessage(
        l === "ar"
          ? "يرجى إدخال مبلغ صالح أكبر من 0."
          : l === "en"
          ? "Please enter a valid amount greater than 0."
          : "Veuillez saisir un montant valide supérieur à 0."
      );
      return;
    }

    if (parsedAmount > maxAllowedAmount) {
      setErrorMessage(
        l === "ar"
          ? `لا يمكن أن يتجاوز المبلغ ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}.`
          : l === "en"
          ? `Amount cannot exceed ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}.`
          : `Le montant ne peut pas dépasser ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}.`
      );
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      await onAddCreditPayment(
        parsedAmount,
        selectedTargetId === "auto" ? undefined : selectedTargetId
      );
      onClose();
      setAmountInput("");
    } catch (err: any) {
      setErrorMessage(
        err?.message ||
          (l === "ar"
            ? "تعذر تسجيل دفعة الدين."
            : l === "en"
            ? "Unable to save credit payment."
            : "Impossible d'enregistrer le versement de crédit.")
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || typeof document === "undefined") {
    return null;
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[100001] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        dir={isRtl ? "rtl" : "ltr"}
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-emerald-50/60">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-xs">
              <Wallet size={18} />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900">
                {l === "ar" ? "تسديد الدين" : l === "en" ? "Credit Payment" : "Versement de crédit"}
              </h4>
              <p className="text-[11px] font-bold text-rose-600">
                {l === "ar"
                  ? `المتبقي للدفع: ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}`
                  : l === "en"
                  ? `Remaining balance: ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}`
                  : `Reste à payer : ${maxAllowedAmount.toLocaleString("fr-FR")} ${currency}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer transition-colors"
            aria-label={l === "ar" ? "إغلاق" : l === "en" ? "Close" : "Fermer"}
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleConfirmVersement} className="p-5 space-y-4">
          {creditItems.length > 1 && (
            <div className="space-y-1.5">
              <label
                htmlFor="credit-target-select"
                className="block text-[11px] font-black uppercase tracking-wider text-slate-600"
              >
                {l === "ar" ? "الإجراء / السن المعني" : l === "en" ? "Target Act / Tooth" : "Acte / Dent concerné(e)"}
              </label>
              <select
                id="credit-target-select"
                value={selectedTargetId}
                onChange={(e) => {
                  setSelectedTargetId(e.target.value);
                  setErrorMessage("");
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs font-bold text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              >
                <option value="auto">
                  {l === "ar"
                    ? `توزيع تلقائي (${totalCredit.toLocaleString("fr-FR")} ${currency})`
                    : l === "en"
                    ? `Automatic distribution (${totalCredit.toLocaleString("fr-FR")} ${currency})`
                    : `Répartition automatique (${totalCredit.toLocaleString("fr-FR")} ${currency})`}
                </option>
                {creditItems.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.actName} — {l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} {item.teethDisplay} (
                    {item.credit.toLocaleString("fr-FR")} {currency})
                  </option>
                ))}
              </select>
            </div>
          )}

          {creditItems.length === 1 && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs font-bold text-slate-700 flex items-center justify-between gap-2">
              <span className="truncate">{creditItems[0].actName}</span>
              <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-[11px] shrink-0">
                {l === "ar" ? "السن" : l === "en" ? "Tooth" : "Dent"} {creditItems[0].teethDisplay}
              </span>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="credit-versement-amount"
                className="block text-[11px] font-black uppercase tracking-wider text-slate-600"
              >
                {l === "ar"
                  ? `مبلغ الدفعة (${currency})`
                  : l === "en"
                  ? `Payment amount (${currency})`
                  : `Montant du versement (${currency})`}
              </label>
              <button
                type="button"
                onClick={() => {
                  setAmountInput(String(maxAllowedAmount));
                  setErrorMessage("");
                }}
                className="text-[11px] font-black text-emerald-700 hover:text-emerald-900 underline cursor-pointer"
              >
                {l === "ar"
                  ? `تسديد الكل (${maxAllowedAmount.toLocaleString("fr-FR")} ${currency})`
                  : l === "en"
                  ? `Pay in full (${maxAllowedAmount.toLocaleString("fr-FR")} ${currency})`
                  : `Tout solder (${maxAllowedAmount.toLocaleString("fr-FR")} ${currency})`}
              </button>
            </div>
            <input
              ref={amountInputRef}
              id="credit-versement-amount"
              type="number"
              min="1"
              max={maxAllowedAmount}
              step="any"
              value={amountInput}
              onChange={(e) => {
                setAmountInput(e.target.value);
                if (errorMessage) setErrorMessage("");
              }}
              placeholder={l === "ar" ? "أدخل المبلغ..." : l === "en" ? "Enter amount..." : "Saisir le montant..."}
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-base font-black text-slate-900 tabular-nums"
            />
            {errorMessage && (
              <p className="text-xs font-bold text-rose-600 pt-0.5">
                {errorMessage}
              </p>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors cursor-pointer"
            >
              {l === "ar" ? "إلغاء" : l === "en" ? "Cancel" : "Annuler"}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !amountInput || Number(amountInput) <= 0}
              className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white shadow-md shadow-emerald-600/20 transition-all cursor-pointer active:scale-95"
            >
              {isSubmitting
                ? l === "ar"
                  ? "جارٍ الحفظ..."
                  : l === "en"
                  ? "Saving..."
                  : "Enregistrement..."
                : l === "ar"
                ? "تأكيد"
                : "OK"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export const PatientCreditPanel: React.FC<PatientCreditPanelProps> = ({
  creditItems,
  totalCredit,
  patientName,
  patientDoctor,
  patientDoctorId,
  isExternalModalOpen = false,
  onEditTreatment,
  onAddCreditPayment,
  onClose,
  inline = false,
  lang,
}) => {
  const l = normalizeLang(lang);
  const currency = useCurrency(l);
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();
  const isRtl = l === "ar";
  const [isVersementModalOpen, setIsVersementModalOpen] = useState(false);

  useEffect(() => {
    if (!onClose) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isVersementModalOpen && !isExternalModalOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, isVersementModalOpen, isExternalModalOpen]);

  const contentCard = (
    <motion.div
      key="credit-panel"
      initial={inline ? { opacity: 0, y: 10 } : { opacity: 0, scale: 0.97, y: 10 }}
      animate={inline ? { opacity: 1, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
      exit={inline ? { opacity: 0, y: 10 } : { opacity: 0, scale: 0.97, y: 10 }}
      transition={{ duration: 0.2 }}
      dir={isRtl ? "rtl" : "ltr"}
      onClick={inline ? undefined : (e) => e.stopPropagation()}
      className={
        inline
          ? "bg-white rounded-2xl sm:rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border-2 border-slate-200 p-4 sm:p-6 space-y-4 w-full max-w-full min-w-0"
          : "bg-white rounded-2xl sm:rounded-3xl w-full h-full shadow-2xl flex flex-col overflow-hidden border-2 border-slate-200 p-4 sm:p-6 space-y-4 min-w-0"
      }
    >
        {/* En-tête de la fenêtre */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-100 shrink-0">
          <div className="flex flex-wrap items-center gap-3 sm:gap-5 min-w-0">
            <div className="flex flex-wrap items-baseline gap-2 min-w-0">
              <span className="text-xs sm:text-sm font-black uppercase tracking-wider text-rose-700">
                {l === "ar"
                  ? "المتبقي للدفع (الدين) :"
                  : l === "en"
                  ? "Remaining Balance (Credit):"
                  : "Reste à payer (Crédit) :"}
              </span>
              <span className="text-base sm:text-lg font-black text-rose-700 tabular-nums leading-none">
                {totalCredit.toLocaleString("fr-FR")} {currency}
              </span>
            </div>

            {totalCredit > 0 && creditItems.length > 0 && onAddCreditPayment && (
              <button
                type="button"
                id="btn-versement-credit"
                onClick={() => setIsVersementModalOpen(true)}
                className="group rounded-xl bg-gradient-to-b from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-600 text-white border border-emerald-700 border-b-4 border-b-emerald-800 ring-1 ring-inset ring-white/25 px-3.5 py-2 flex items-center justify-center gap-2.5 font-black text-xs uppercase tracking-wider shadow-[0_4px_12px_-2px_rgba(5,150,105,0.45)] hover:shadow-[0_6px_16px_-2px_rgba(5,150,105,0.55)] hover:-translate-y-0.5 active:translate-y-0.5 active:border-b-2 transition-all duration-150 cursor-pointer shrink-0 select-none"
                title={
                  l === "ar"
                    ? "تسجيل دفعة لتسديد الدين"
                    : l === "en"
                    ? "Record a credit payment"
                    : "Enregistrer un versement de crédit"
                }
              >
                <span className="w-6 h-6 rounded-lg bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
                  <Wallet size={14} strokeWidth={2.5} className="text-white" />
                </span>
                <span>{l === "ar" ? "تسديد الدين" : l === "en" ? "Credit Payment" : "Versement de crédit"}</span>
                <ChevronRight
                  size={15}
                  strokeWidth={3}
                  className={`text-white/90 shrink-0 transition-transform ${isRtl ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"}`}
                />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="w-9 h-9 rounded-xl bg-red-600/90 hover:bg-red-600 text-white border border-red-700/20 flex items-center justify-center shadow-sm transition-all cursor-pointer active:scale-95 shrink-0"
                title="Fermer"
                aria-label="Fermer"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            )}
          </div>
        </div>

        {/* Contenu défilant */}
        <div className={inline ? "space-y-4" : "flex-1 min-h-0 overflow-y-auto space-y-4 pr-0.5"}>

          {/* Tableau des actes avec crédit */}
          {creditItems.length > 0 ? (
            <div className="overflow-x-auto w-full max-w-full rounded-2xl border border-[#c0c7d3] bg-white shadow-2xs">
              <table className={`w-full ${isRtl ? "text-right" : "text-left"} border-collapse text-xs`}>
                <thead>
                  <tr className="bg-[#90b3e8] border-b border-[#c0c7d3] text-[11px] font-black text-[#060707] uppercase tracking-wider">
                    <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#060707]">
                      {l === "ar" ? "الإجراء" : l === "en" ? "Act" : "Acte"}
                    </th>
                    <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#060707]">
                      {l === "ar" ? "السن / المنطقة" : l === "en" ? "Tooth / Area" : "Dent(s) / Zone"}
                    </th>
                    <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#0d0e0e]">
                      {l === "ar" ? "التاريخ" : l === "en" ? "Date" : "Date"}
                    </th>
                    <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} bg-[#90b3e8] text-[#0e0f10]`}>
                      {l === "ar" ? "المبلغ المطلوب" : l === "en" ? "Amount Due" : "Prix à payer"}
                    </th>
                    <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} bg-[#90b3e8] text-[#0e0f10]`}>
                      {l === "ar" ? "المبلغ المدفوع" : l === "en" ? "Amount Paid" : "Prix payé"}
                    </th>
                    <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} bg-[#90b3e8] text-[#0e0f10]`}>
                      {l === "ar" ? "الدين" : l === "en" ? "Credit" : "Crédit"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {creditItems.map((item, idx) => (
                    <tr
                      key={`${item.id}-${idx}`}
                      onClick={() => onEditTreatment(item.primaryTreatment)}
                      className="hover:bg-rose-50/70 transition-colors cursor-pointer group/row"
                      title={
                        l === "ar"
                          ? "انقر لتعديل أو تسديد هذا الإجراء"
                          : l === "en"
                          ? "Click to edit or pay this act"
                          : "Cliquez pour modifier ou régler cet acte"
                      }
                    >
                      <td className="py-3 px-3.5 sm:px-4 font-bold text-slate-800 group-hover/row:text-rose-700 transition-colors">
                        <div className="flex flex-col gap-1">
                          <span>{item.actName}</span>
                          {(() => {
                            const otherDoc = getOtherDoctorDisplayName(
                              item.primaryTreatment?.doctor,
                              item.primaryTreatment?.doctorId,
                              currentDoctor,
                              currentUser,
                              loginRole,
                              registeredDoctors,
                              patientDoctor,
                              patientDoctorId
                            );
                            return otherDoc ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md w-fit">
                                <Stethoscope size={11} className="shrink-0" />
                                <span>Réalisé par {otherDoc}</span>
                              </span>
                            ) : null;
                          })()}
                        </div>
                      </td>
                      <td className="py-3 px-3.5 sm:px-4">
                        <span className="px-2 py-0.5 bg-slate-100 border border-slate-200 text-slate-700 rounded-md font-bold text-[11px]">
                          {item.teethDisplay}
                        </span>
                      </td>
                      <td className="py-3 px-3.5 sm:px-4 text-slate-600 font-semibold whitespace-nowrap">
                        {formatDisplayDate(item.date, l)}
                      </td>
                      <td className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-black text-slate-800 tabular-nums whitespace-nowrap`}>
                        {item.totalPrice.toLocaleString("fr-FR")} {currency}
                      </td>
                      <td className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-black text-emerald-700 tabular-nums whitespace-nowrap`}>
                        {item.totalPaid.toLocaleString("fr-FR")} {currency}
                      </td>
                      <td className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} font-black text-rose-700 tabular-nums whitespace-nowrap`}>
                        {item.credit.toLocaleString("fr-FR")} {currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="py-10 px-6 text-center rounded-2xl border-2 border-dashed border-emerald-300 bg-slate-50/60 space-y-3">
              <div className="w-12 h-12 rounded-2xl border bg-emerald-50 text-emerald-700 border-emerald-200 flex items-center justify-center mx-auto shadow-2xs">
                <CheckCircle2 size={24} />
              </div>
              <p className="text-xs font-bold text-slate-600">
                {l === "ar"
                  ? "لا يوجد أي دين حالي لهذا المريض."
                  : l === "en"
                  ? "No outstanding credit for this patient."
                  : "Aucun crédit en cours pour ce patient."}
              </p>
            </div>
          )}
        </div>
      </motion.div>
  );

  const modalNode = (
    <div
      dir="ltr"
      className="fixed inset-0 z-[2000] bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 md:p-6"
      onClick={() => onClose?.()}
    >
      {contentCard}
    </div>
  );

  return (
    <>
      {inline
        ? contentCard
        : typeof document !== "undefined"
        ? createPortal(modalNode, document.body)
        : modalNode}

      <CreditVersementModal
        isOpen={isVersementModalOpen}
        onClose={() => setIsVersementModalOpen(false)}
        creditItems={creditItems}
        totalCredit={totalCredit}
        onAddCreditPayment={onAddCreditPayment}
        lang={l}
      />
    </>
  );
};

export default PatientCreditPanel;
