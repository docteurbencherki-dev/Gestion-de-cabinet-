import React, { useState } from "react";
import {
  Pill,
  Printer,
  Trash2,
  Calendar,
  X,
  Plus,
} from "lucide-react";
import { motion } from "motion/react";
import { Patient, Prescription } from "../../types";
import { printElement } from "../../lib/printUtils";
import ConfirmDialog from "../ui/ConfirmDialog";

interface PatientPrescriptionsModalProps {
  patient: Patient;
  prescriptions: Prescription[];
  onClose?: () => void;
  onAddOrdonnance?: () => void;
  onDeletePrescription: (prescriptionId: string) => Promise<void>;
  settings: any;
  inline?: boolean;
  lang?: string;
}

export const PatientPrescriptionsModal: React.FC<PatientPrescriptionsModalProps> = ({
  patient,
  prescriptions,
  onClose,
  onAddOrdonnance,
  onDeletePrescription,
  settings,
  inline = false,
  lang,
}) => {
  const l: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const [prescriptionToDelete, setPrescriptionToDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);
  const [printingId, setPrintingId] = useState<string | null>(null);

  const formatRxDate = (dateStr: string) => {
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString(l === "en" ? "en-GB" : "fr-FR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
    } catch {
      return dateStr;
    }
  };

  const formatDurationLabel = (duration?: string) => {
    if (!duration) return "";
    const trimmed = duration.trim();
    if (!trimmed) return "";
    if (l === "ar") return `لمدة ${trimmed}`;
    if (l === "en") return `For ${trimmed}`;
    return /^pendant\b/i.test(trimmed) ? trimmed : `Pendant ${trimmed}`;
  };

  const handlePrintRx = (rx: Prescription) => {
    setPrintingId(rx.id);
    setTimeout(() => {
      printElement(`printable-history-rx-${rx.id}`, {
        format: "A5",
        orientation: "portrait",
        title: `Ordonnance_${patient.full_name.replace(/\s+/g, "_")}`,
      });
      setPrintingId(null);
    }, 150);
  };

  const clinicName = settings?.clinicNameFr || settings?.clinicName || "Clinique Médicale";
  const clinicAddress = settings?.addressFr || settings?.address || "";
  const clinicPhone = settings?.phone || "";

  const contentCard = (
    <motion.div
      key="prescriptions-panel"
      initial={inline ? { opacity: 0, y: 10 } : { opacity: 0, scale: 0.95, y: 15 }}
      animate={inline ? { opacity: 1, y: 0 } : { opacity: 1, scale: 1, y: 0 }}
      exit={inline ? { opacity: 0, y: 10 } : { opacity: 0, scale: 0.95, y: 15 }}
      transition={{ duration: 0.2 }}
      dir={isRtl ? "rtl" : "ltr"}
      className={
        inline
          ? "bg-white rounded-2xl sm:rounded-[2rem] md:rounded-[2.5rem] overflow-hidden border-2 border-slate-200 p-4 sm:p-6 space-y-4 w-full max-w-full min-w-0"
          : "bg-white rounded-3xl w-full max-w-4xl max-h-[92vh] shadow-2xl flex flex-col overflow-hidden border-2 border-slate-200 p-4 sm:p-6 space-y-4"
      }
      onClick={inline ? undefined : (e) => e.stopPropagation()}
    >
      {/* En-tête du tableau des ordonnances */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-slate-100 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <h3 className="text-base sm:text-lg font-black text-slate-800 tracking-tight leading-none">
              {l === "ar" ? "الوصفات الطبية" : l === "en" ? "Medical Prescriptions" : "Ordonnances médicales"}
            </h3>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-black text-[11px] tabular-nums">
              {String(prescriptions.length).padStart(2, "0")}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {onAddOrdonnance && (
            <button
              type="button"
              onClick={onAddOrdonnance}
              className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 shadow-xs cursor-pointer active:scale-95"
              title={
                l === "ar"
                  ? "إنشاء وصفة طبية جديدة"
                  : l === "en"
                  ? "Create a new prescription"
                  : "Créer une nouvelle ordonnance"
              }
            >
              <Plus size={14} />
              <span>
                {l === "ar" ? "إضافة وصفة" : l === "en" ? "Add Prescription" : "Ajouter une ordonnance"}
              </span>
            </button>
          )}

          {onAddOrdonnance && onClose && (
            <div
              className="h-6 w-[1px] bg-slate-300 rounded-full shrink-0"
              aria-hidden="true"
            />
          )}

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

      {/* Contenu / Tableau des ordonnances */}
      <div className={inline ? "" : "flex-1 overflow-y-auto"}>
        {prescriptions.length === 0 ? (
          <div className="py-12 px-4 bg-white rounded-2xl border border-dashed border-emerald-300 text-center flex flex-col items-center justify-center">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mb-3">
              <Pill size={26} />
            </div>
            <p className="text-xs font-bold text-slate-600">
              {l === "ar"
                ? "لا توجد أي وصفة طبية مسجلة لهذا المريض."
                : l === "en"
                ? "No prescriptions recorded for this patient."
                : "Aucune ordonnance enregistrée pour ce patient."}
            </p>
            {onAddOrdonnance && (
              <button
                type="button"
                onClick={onAddOrdonnance}
                className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs active:scale-95"
              >
                <Plus size={14} />
                <span>
                  {l === "ar" ? "إضافة وصفة" : l === "en" ? "Add Prescription" : "Ajouter une ordonnance"}
                </span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto w-full max-w-full rounded-2xl border border-[#c0c7d3] bg-white shadow-2xs">
            <table className={`w-full ${isRtl ? "text-right" : "text-left"} border-collapse text-xs`}>
              <thead>
                <tr className="bg-[#90b3e8] border-b border-[#c0c7d3] text-[11px] font-black text-[#060707] uppercase tracking-wider">
                  <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#060707] border-r border-[#759bd6] w-16 text-center">
                    {l === "ar" ? "الرقم" : l === "en" ? "No." : "N°"}
                  </th>
                  <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#060707] border-r border-[#759bd6] whitespace-nowrap">
                    {l === "ar" ? "التاريخ" : l === "en" ? "Date" : "Date"}
                  </th>
                  <th className="py-3 px-3.5 sm:px-4 bg-[#90b3e8] text-[#0d0d0e] border-r border-[#759bd6]">
                    {l === "ar" ? "الأدوية والجرعات" : l === "en" ? "Medications & Dosage" : "Médicaments & Posologie"}
                  </th>
                  <th className={`py-3 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} bg-[#90b3e8] text-[#0e0f10] whitespace-nowrap`}>
                    {l === "ar" ? "الإجراءات" : l === "en" ? "Actions" : "Actions"}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 font-medium">
                {prescriptions.map((rx, index) => {
                  const rxCount = prescriptions.length - index;

                  return (
                    <tr
                      key={`${rx.id || "rx"}-${index}`}
                      className="hover:bg-emerald-50/50 transition-colors align-top"
                    >
                      {/* Numéro */}
                      <td className="py-3.5 px-3.5 sm:px-4 text-center border-r border-[#c0c7d3] whitespace-nowrap">
                        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 font-black text-[11px] border border-emerald-200 tabular-nums">
                          {String(rxCount).padStart(2, "0")}
                        </span>
                      </td>

                      {/* Date & Praticien */}
                      <td className="py-3.5 px-3.5 sm:px-4 border-r border-[#c0c7d3] whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-slate-700 font-bold font-mono text-[11px]">
                          <Calendar size={12} className="text-slate-400 shrink-0" />
                          <span>{formatRxDate(rx.date)}</span>
                        </div>
                        {rx.doctor && (
                          <div className="text-[11px] text-slate-500 font-semibold mt-1">
                            Dr. {rx.doctor}
                          </div>
                        )}
                      </td>

                      {/* Médicaments */}
                      <td className="py-3.5 px-3.5 sm:px-4 border-r border-[#c0c7d3]">
                        {rx.medications && rx.medications.length > 0 ? (
                          <div className="space-y-2">
                            {rx.medications.map((med, mIdx) => {
                              const durationLabel = formatDurationLabel(med.duration);
                              return (
                                <div
                                  key={mIdx}
                                  className="flex items-start gap-2 text-xs"
                                >
                                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 text-[10px] font-black flex items-center justify-center shrink-0 mt-0.5">
                                    {mIdx + 1}
                                  </span>
                                  <div className="min-w-0">
                                    <div className="font-bold text-slate-900 leading-snug">
                                      {med.name}
                                    </div>
                                    {(med.dosage || durationLabel || med.instructions) && (
                                      <div className="text-[11px] text-slate-600 font-medium flex flex-wrap items-center gap-1.5 mt-0.5">
                                        {med.dosage && (
                                          <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-100">
                                            {med.dosage}
                                          </span>
                                        )}
                                        {durationLabel && (
                                          <span className="text-blue-700 font-semibold bg-blue-50 px-1.5 py-0.5 rounded border border-blue-100">
                                            {durationLabel}
                                          </span>
                                        )}
                                        {med.instructions && (
                                          <span className="text-slate-500 italic">
                                            ({med.instructions})
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 italic">
                            {l === "ar"
                              ? "لم يتم إدخال أي دواء."
                              : l === "en"
                              ? "No medication specified."
                              : "Aucun médicament renseigné."}
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className={`py-3.5 px-3.5 sm:px-4 ${isRtl ? "text-left" : "text-right"} whitespace-nowrap`}>
                        <div className="inline-flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handlePrintRx(rx)}
                            disabled={printingId === rx.id}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200 font-bold text-xs transition-all active:scale-95 cursor-pointer shadow-2xs"
                            title={
                              l === "ar"
                                ? "طباعة هذه الوصفة"
                                : l === "en"
                                ? "Print this prescription"
                                : "Imprimer cette ordonnance"
                            }
                          >
                            <Printer size={14} />
                            <span>{l === "ar" ? "طباعة" : l === "en" ? "Print" : "Imprimer"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPrescriptionToDelete({
                                id: rx.id,
                                label: formatRxDate(rx.date),
                              })
                            }
                            className="w-8 h-8 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-slate-200/80 hover:border-rose-200 inline-flex items-center justify-center transition-all cursor-pointer"
                            title="Supprimer cette ordonnance"
                            aria-label="Supprimer cette ordonnance"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modèles imprimables masqués pour chaque ordonnance */}
      <div className="hidden">
        {prescriptions.map((rx, index) => (
          <div
            key={`print-${rx.id || "rx"}-${index}`}
            id={`printable-history-rx-${rx.id}`}
            className="p-8 bg-white text-slate-900"
            style={{ fontFamily: "Arial, sans-serif", width: "148mm", minHeight: "210mm" }}
          >
            <div className="border-b-2 border-slate-800 pb-3 mb-6 flex justify-between items-start">
              <div>
                <h1 className="text-lg font-black uppercase tracking-wider text-slate-900">
                  {clinicName}
                </h1>
                <p className="text-xs text-slate-600">{clinicAddress}</p>
                {clinicPhone && <p className="text-xs text-slate-600">Tél : {clinicPhone}</p>}
              </div>
              <div className="text-right">
                <p className="text-xs font-bold text-slate-700">
                  Le : {new Date(rx.date).toLocaleDateString("fr-FR")}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 mb-6 flex justify-between text-xs">
              <div>
                <span className="font-bold">Patient(e) : </span>
                <span className="font-black text-sm">{patient.full_name}</span>
              </div>
              {patient.age ? (
                <div>
                  <span className="font-bold">Âge : </span>
                  <span>{patient.age} ans</span>
                </div>
              ) : null}
            </div>

            <div className="text-center my-6">
              <h2 className="text-xl font-black uppercase tracking-widest underline decoration-2 underline-offset-4">
                ORDONNANCE
              </h2>
            </div>

            <div className="space-y-4 my-8 pl-4">
              {rx.medications?.map((m, i) => {
                const durationLabel = formatDurationLabel(m.duration);
                return (
                  <div key={i} className="text-sm">
                    <div className="font-bold text-slate-900">
                      {i + 1}. {m.name}
                    </div>
                    <div className="text-xs text-slate-700 pl-4 mt-0.5">
                      {m.dosage && <span>{m.dosage} </span>}
                      {durationLabel && <span>- {durationLabel} </span>}
                      {m.instructions && <span>({m.instructions})</span>}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-16 text-right pr-6">
              <div className="h-16"></div>
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );

  const confirmDeleteModal = (
    <ConfirmDialog
      isOpen={Boolean(prescriptionToDelete)}
      title="Supprimer cette ordonnance ?"
      message={
        prescriptionToDelete
          ? `Voulez-vous vraiment supprimer l'ordonnance du ${prescriptionToDelete.label} ? Cette action est irréversible.`
          : ""
      }
      onConfirm={() => {
        if (!prescriptionToDelete) return;
        const targetId = prescriptionToDelete.id;
        setPrescriptionToDelete(null);
        void onDeletePrescription(targetId);
      }}
      onCancel={() => setPrescriptionToDelete(null)}
      type="danger"
      lang="fr"
    />
  );

  if (inline) {
    return (
      <>
        {contentCard}
        {confirmDeleteModal}
      </>
    );
  }

  return (
    <>
      <div
        className="fixed inset-0 z-[250] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 md:p-6"
        onClick={onClose}
      >
        {contentCard}
      </div>
      {confirmDeleteModal}
    </>
  );
};

export default PatientPrescriptionsModal;
