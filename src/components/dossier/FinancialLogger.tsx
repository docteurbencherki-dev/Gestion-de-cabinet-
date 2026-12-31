import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  DollarSign,
  X,
  AlertCircle,
  Wallet,
  Activity,
  CheckCircle2,
  History,
  CreditCard,
  FileText,
  Loader2,
} from "lucide-react";
import { Patient } from "../../types";
import { getTranslation, Language } from "../../lib/translations";
import { useCurrency } from "../../context/SettingsContext";

export const PaymentModal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  amount: number;
  setAmount: (val: number) => void;
  method: "cash" | "card" | "check" | "wallet" | "other";
  setMethod: (val: "cash" | "card" | "check" | "wallet" | "other") => void;
  lang: string;
  treatmentType: string;
  rest: number;
  walletBalance?: number;
  isSubmitting?: boolean;
  patientId?: string;
}> = ({
  isOpen,
  onClose,
  onConfirm,
  amount,
  setAmount,
  method,
  setMethod,
  lang,
  treatmentType,
  rest,
  walletBalance = 0,
  isSubmitting = false,
  patientId,
}) => {
  const trans = getTranslation(lang as Language);
  const currency = useCurrency(lang);
  const [isBypassed, setIsBypassed] = useState(false);
  let paymentCollector = "nurse";
  try {
    const saved = localStorage.getItem("receptionSettings");
    if (saved) {
      paymentCollector = JSON.parse(saved).paymentCollector || "nurse";
    }
  } catch (e) {}

  React.useEffect(() => {
    if (!isOpen) {
      setIsBypassed(false);
    }
  }, [isOpen]);

  const handleConfirm = async () => {
    if (isBypassed && amount > 0 && patientId) {
      try {
        await fetch("/api/notify-payment-doctor", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ patientId })
        });
      } catch (e) {
        console.error("Failed to notify payment doctor", e);
      }
    }
    onConfirm();
    setIsBypassed(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[2050] bg-slate-900/60 backdrop-blur-md"
            onClick={onClose}
          />
          <div className="fixed inset-0 z-[2051] flex items-center justify-center p-4 pointer-events-none">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="pointer-events-auto w-full max-w-sm bg-white rounded-[2.5rem] shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] border-2 border-slate-100 overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                      <DollarSign size={24} />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-slate-800">
                        {trans.financial.addPayment}
                      </h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest truncate max-w-[180px]">
                        {treatmentType}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-rose-50 hover:text-rose-600 text-slate-400 rounded-xl transition-all"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between items-center mb-2 px-1">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {trans.financial.amount}
                      </label>
                      <span className="text-xs font-black text-rose-600 bg-rose-50 px-3 py-1 rounded-lg border border-rose-100 animate-pulse">
                        {trans.financial.remaining}: {Math.max(0, rest - amount)} {currency}
                      </span>
                    </div>
                    <div className="relative group">
                      <input
                        type="number"
                        autoFocus
                        value={amount ?? ""}
                        onChange={(e) => {
                          setAmount(
                            e.target.value === ""
                              ? ("" as any)
                              : Number(e.target.value),
                          );
                        }}
                        className={`w-full h-16 bg-slate-50 border-2 rounded-2xl text-2xl font-black px-6 outline-none transition-all text-center tabular-nums ${amount > rest ? "border-rose-500 text-rose-600 bg-rose-50 focus:border-rose-600" : "border-slate-100 text-slate-800 focus:border-emerald-500 focus:bg-white"}`}
                        placeholder="0.00"
                      />
                      <div className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-300 font-bold">
                        {currency}
                      </div>
                    </div>

                    {amount > rest && (
                      <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="mt-3 p-3 bg-rose-50 border-2 border-rose-100 rounded-2xl flex items-center gap-3"
                      >
                        <div className="w-8 h-8 bg-rose-500 text-white rounded-lg flex items-center justify-center shrink-0 shadow-sm">
                          <AlertCircle size={16} />
                        </div>
                        <p className="text-[10px] font-black text-rose-700 leading-tight">
                          {trans.financial.amountExceeds}
                        </p>
                      </motion.div>
                    )}

                    <div className="flex gap-2 mt-3">
                      {[1000, 2000, 5000]
                        .filter((val) => val < rest)
                        .map((val) => (
                          <button
                            key={val}
                            onClick={() => setAmount(val)}
                            className="flex-1 py-2 rounded-xl border-2 border-slate-100 text-[10px] font-bold text-slate-500 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600 transition-all active:scale-95"
                          >
                            +{val}
                          </button>
                        ))}
                      <button
                        onClick={() => setAmount(rest)}
                        className="flex-1 py-2 rounded-xl border-2 border-emerald-100 bg-emerald-50 text-[10px] font-black text-emerald-600 hover:bg-emerald-100 transition-all active:scale-95"
                      >
                        MAX
                      </button>
                    </div>

                    {walletBalance > 0 && (
                      <div className="mt-4 p-3 bg-indigo-50 border-2 border-indigo-100 rounded-2xl flex items-center justify-between group hover:border-indigo-300 transition-all">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-indigo-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
                            <Wallet size={18} />
                          </div>
                          <div>
                            <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest leading-none mb-1">
                              {trans.financial.portfolio}
                            </p>
                            <p className="text-xs font-black text-indigo-700">
                              {(walletBalance || 0).toLocaleString()} {currency}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={() => setAmount(Math.min(rest, walletBalance))}
                          className={`px-4 py-2 rounded-xl font-bold text-[10px] uppercase tracking-wider transition-all active:scale-95 ${
                            amount === Math.min(rest, walletBalance)
                              ? "bg-indigo-600 text-white"
                              : "bg-white text-indigo-600 border border-indigo-200 hover:bg-indigo-100"
                          }`}
                        >
                          {trans.financial.use}
                        </button>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-3 px-1">
                      {trans.financial.paymentMethod}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        {
                          id: "cash",
                          label: trans.financial.cash,
                          icon: DollarSign,
                        },
                        {
                          id: "card",
                          label: trans.financial.card,
                          icon: CreditCard,
                        },
                        {
                          id: "check",
                          label: trans.financial.check,
                          icon: FileText,
                        },
                        ...(walletBalance > 0
                          ? [
                              {
                                id: "wallet",
                                label: trans.financial.portfolio,
                                icon: Wallet,
                              },
                            ]
                          : []),
                      ].map((m) => (
                        <button
                          key={m.id}
                          onClick={() => setMethod(m.id as any)}
                          className={`flex items-center gap-3 p-3 rounded-2xl border-2 transition-all active:scale-95 ${method === m.id ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-100 text-slate-500 hover:bg-slate-50"}`}
                        >
                          <div
                            className={`p-2 rounded-lg ${method === m.id ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400"}`}
                          >
                            <m.icon size={14} />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest">
                            {m.label}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2">
                    <button
                      onClick={handleConfirm}
                      disabled={(paymentCollector === "nurse" && !isBypassed) || amount <= 0 || amount > rest || isSubmitting}
                      className="w-full h-14 bg-emerald-600 text-white rounded-2xl font-black text-sm uppercase tracking-widest shadow-xl shadow-emerald-100 hover:bg-emerald-700 disabled:opacity-50 disabled:hover:bg-emerald-600 transition-all active:scale-95 flex items-center justify-center gap-3"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 size={20} className="animate-spin" />
                          {trans.financial.confirming}
                        </>
                      ) : (
                        trans.financial.confirmPayment
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export interface FinancialLoggerProps {
  patient: Patient;
  lang: string;
  canSeePrices: boolean;
  totalAmount: number;
  totalPaid: number;
  debtBreakdown: {
    ongoing: number;
    finished: number;
    futureBudget: number;
  };
  totalRemainingToComplete: number;
  totalRealDebt: number;
  onGlobalPayment: (
    amount: number,
    method: "cash" | "card" | "check" | "wallet" | "other"
  ) => Promise<void>;
  isSubmittingGlobalPayment: boolean;
}

export const FinancialLogger: React.FC<FinancialLoggerProps> = ({
  patient,
  lang,
  canSeePrices,
  totalAmount,
  totalPaid,
  debtBreakdown,
  totalRemainingToComplete,
  totalRealDebt,
  onGlobalPayment,
  isSubmittingGlobalPayment,
}) => {
  const trans = getTranslation(lang as Language);
  const currency = useCurrency(lang);

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-4 px-4 sm:px-0">
        {canSeePrices && (
          <>
            {/* Total */}
            <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-slate-250 text-center space-y-1 relative overflow-hidden group">
              <div className="absolute -top-2 -right-2 p-2 opacity-5">
                <Activity className="text-slate-900" size={32} />
              </div>
              <p className="text-[8px] font-black uppercase tracking-widest text-slate-400">
                {trans.financial.totalActs}
              </p>
              <p className="text-lg font-black text-slate-800 tabular-nums">
                {(totalAmount || 0).toLocaleString()} {currency}
              </p>
            </div>

            {/* Payé */}
            <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-emerald-200 text-center space-y-1 relative overflow-hidden group">
              <div className="absolute -top-2 -right-2 p-2 opacity-5">
                <CheckCircle2 className="text-emerald-600" size={32} />
              </div>
              <p className="text-[8px] font-black uppercase tracking-widest text-emerald-400">
                {trans.financial.paid}
              </p>
              <p className="text-lg font-black text-emerald-500 tabular-nums">
                {(totalPaid || 0).toLocaleString()} {currency}
              </p>
            </div>
          </>
        )}

        {/* Ongoing Treatment Debt */}
        <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-yellow-250 text-center space-y-1 relative overflow-hidden group">
          <div className="absolute -top-2 -right-2 p-2 opacity-5">
            <History size={32} className="text-yellow-600" />
          </div>
          <p className="text-[8px] font-black uppercase tracking-widest text-yellow-500">
            {trans.financial.ongoingTreatments}
          </p>
          <p className="text-lg font-black text-yellow-600 tabular-nums">
            {(debtBreakdown.ongoing || 0).toLocaleString()} {currency}
          </p>
        </div>

        {/* Finished Treatment Debt */}
        <div className="bg-white p-4 rounded-[2rem] shadow-sm border border-rose-250 text-center space-y-1 relative overflow-hidden group">
          <div className="absolute -top-2 -right-2 p-2 opacity-5">
            <AlertCircle size={32} className="text-rose-600" />
          </div>
          <p className="text-[8px] font-black uppercase tracking-widest text-rose-500">
            {trans.financial.finishedSessionDebt}
          </p>
          <p className="text-lg font-black text-rose-600 tabular-nums">
            {(debtBreakdown.finished || 0).toLocaleString()} {currency}
          </p>
          {debtBreakdown.finished > 0 && (
            <div className="flex items-center justify-center gap-1">
              <div className="w-1 h-1 rounded-full bg-rose-500 animate-pulse" />
              <span className="text-[7px] font-black text-rose-400 uppercase tracking-widest animate-pulse">
                {trans.financial.toRecover}
              </span>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default FinancialLogger;
