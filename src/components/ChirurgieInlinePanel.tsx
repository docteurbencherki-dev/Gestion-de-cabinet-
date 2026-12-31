import React, { useState, useMemo } from "react";
import {
  Calendar,
  FileText,
  Pencil,
  Stethoscope
} from "lucide-react";
import { Treatment, Patient } from "../types";
import AddChirurgieModal from "./AddChirurgieModal";
import { getClinicalActLabel } from "../lib/translations";
import { useCurrency } from "../context/SettingsContext";
import { useAuth } from "../context/AuthContext";
import { getOtherDoctorDisplayName } from "../logic";

interface ChirurgieInlinePanelProps {
  patient: Patient;
  treatments: Treatment[];
  onAddTreatment: (treatment: Treatment) => Promise<void> | void;
  onUpdateTreatment?: (treatment: Treatment) => Promise<void> | void;
  onDeleteTreatment: (id: string) => Promise<void> | void;
  readOnly?: boolean;
  isAddFormOpen?: boolean;
  onToggleAddForm?: (isOpen: boolean) => void;
  category?: string;
  lang?: string;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse";
}

const getToothGroupKey = (t: Treatment): string => {
  const teeth = t.toothNumber || (t as any).tooth_number || [];
  if (Array.isArray(teeth) && teeth.length > 0) {
    return teeth.map(String).join(", ").trim();
  }
  if (typeof teeth === "string" && teeth.trim()) {
    return teeth.trim();
  }
  return "---";
};

export const ChirurgieInlinePanel: React.FC<ChirurgieInlinePanelProps> = ({
  patient,
  treatments,
  onAddTreatment: _onAddTreatment,
  onUpdateTreatment,
  onDeleteTreatment,
  readOnly = false,
  isAddFormOpen: _isAddFormOpen,
  onToggleAddForm: _onToggleAddForm,
  category = "Chirurgie",
  lang = "fr",
  lockedDoctorName = null,
  role = "doctor",
}) => {
  const l: "fr" | "ar" | "en" = lang === "ar" ? "ar" : lang === "en" ? "en" : "fr";
  const isRtl = l === "ar";
  const currency = useCurrency(l);
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();
  const dateLocale = l === "ar" ? "ar-DZ" : l === "en" ? "en-GB" : "fr-FR";
  // Treatment selected for edit/delete via double click
  const [selectedTreatmentForEdit, setSelectedTreatmentForEdit] = useState<Treatment | null>(null);

  const panelCategory = category || "Chirurgie";

  // Filter treatments according to category
  const chirurgieTreatments = useMemo(() => {
    return treatments.filter((t) => {
      if (t.isVersement) return false;
      const typeLower = (t.type || "").toLowerCase();
      const actLower = (t.acte_realise || "").toLowerCase();

      // Ignore empty uninitialized placeholder treatments
      const isBlankPlaceholder =
        (!t.acte_realise ||
          t.acte_realise.trim() === "" ||
          t.acte_realise.toLowerCase() === "chirurgie" ||
          t.acte_realise.toLowerCase() === "soin dentaire" ||
          t.acte_realise.toLowerCase() === "parodontologie") &&
        (Number(t.price) || 0) === 0 &&
        (Number(t.paid) || 0) === 0 &&
        (!t.toothNumber || t.toothNumber.length === 0);

      if (isBlankPlaceholder) return false;

      if (panelCategory === "Soin dentaire") {
        return (
          t.type === "Soin dentaire" ||
          t.type === "Standard" ||
          typeLower.includes("soin") ||
          typeLower.includes("composite") ||
          typeLower.includes("carie") ||
          typeLower.includes("endo") ||
          typeLower.includes("obturation") ||
          typeLower.includes("علاج الأسنان") ||
          actLower.includes("composite") ||
          actLower.includes("carie") ||
          actLower.includes("endo") ||
          actLower.includes("obturation") ||
          actLower.includes("pulpectomie") ||
          actLower.includes("dévitalisation")
        );
      }

      if (panelCategory === "Parodontologie") {
        return (
          t.type === "Parodontologie" ||
          typeLower.includes("parodont") ||
          typeLower.includes("détartrage") ||
          typeLower.includes("detartrage") ||
          typeLower.includes("أمراض اللثة") ||
          typeLower.includes("تنظيف") ||
          actLower.includes("parodont") ||
          actLower.includes("détartrage") ||
          actLower.includes("detartrage") ||
          actLower.includes("surfaçage") ||
          actLower.includes("curetage")
        );
      }

      // Default: Chirurgie
      return (
        t.type === "Chirurgie" ||
        typeLower.includes("chirurgie") ||
        typeLower.includes("extraction") ||
        actLower.includes("extraction") ||
        typeLower.includes("جراحة") ||
        typeLower.includes("قلع")
      );
    });
  }, [treatments, panelCategory]);

  // Group treatments by tooth number and sort sessions chronologically (1st session at top, later sessions below)
  const groupedTreatments = useMemo(() => {
    const groupsMap = new Map<string, Treatment[]>();

    chirurgieTreatments.forEach((t) => {
      const key = getToothGroupKey(t);
      if (!groupsMap.has(key)) {
        groupsMap.set(key, []);
      }
      groupsMap.get(key)!.push(t);
    });

    const groups: {
      toothKey: string;
      treatments: Treatment[];
      latestDate: number;
      earliestDate: number;
    }[] = [];

    groupsMap.forEach((txList, toothKey) => {
      // Sort treatments within each tooth group from OLDEST to NEWEST (1ère séance en haut, séances suivantes en bas)
      const sorted = [...txList].sort((a, b) => {
        const timeA = a.date ? new Date(a.date).getTime() : 0;
        const timeB = b.date ? new Date(b.date).getTime() : 0;
        if (timeA !== timeB) return timeA - timeB;
        // If same date, sort by ID / stable order
        return String(a.id || "").localeCompare(String(b.id || ""));
      });

      const earliestDate = sorted[0]?.date ? new Date(sorted[0].date).getTime() : 0;
      const latestDate = sorted[sorted.length - 1]?.date ? new Date(sorted[sorted.length - 1].date).getTime() : 0;

      groups.push({
        toothKey,
        treatments: sorted,
        earliestDate,
        latestDate,
      });
    });

    // Sort tooth groups by latest activity descending (most active tooth first)
    groups.sort((a, b) => b.latestDate - a.latestDate);

    return groups;
  }, [chirurgieTreatments]);

  const emptyTitle =
    panelCategory === "Soin dentaire"
      ? l === "ar"
        ? "لا يوجد أي علاج مسجل"
        : l === "en"
        ? "No dental care recorded"
        : "Aucun soin dentaire enregistré"
      : panelCategory === "Parodontologie"
      ? l === "ar"
        ? "لا يوجد أي إجراء للثة مسجل"
        : l === "en"
        ? "No periodontal procedure recorded"
        : "Aucun acte de parodontologie enregistré"
      : l === "ar"
      ? "لا يوجد أي إجراء جراحي مسجل"
      : l === "en"
      ? "No surgical procedure recorded"
      : "Aucun acte chirurgical enregistré";

  const emptySub =
    panelCategory === "Soin dentaire"
      ? l === "ar"
        ? "انقر على زر + الأخضر لإضافة علاج أسنان."
        : l === "en"
        ? "Click the green + button to add a dental care procedure."
        : "Cliquez sur le bouton + vert pour ajouter un soin dentaire."
      : panelCategory === "Parodontologie"
      ? l === "ar"
        ? "انقر على زر + الأخضر لإضافة إجراء لثوي."
        : l === "en"
        ? "Click the green + button to add a periodontal procedure."
        : "Cliquez sur le bouton + vert pour ajouter un acte de parodontologie."
      : l === "ar"
      ? "انقر على زر + الأخضر لإضافة إجراء جراحي."
      : l === "en"
      ? "Click the green + button to add a surgical procedure."
      : "Cliquez sur le bouton + vert pour ajouter un acte chirurgical.";

  return (
    <div dir={isRtl ? "rtl" : "ltr"} className="w-full select-auto">
      {/* Chirurgie Table spanning the full container width */}
      <div className="w-full overflow-x-auto bg-white border-t border-slate-200">
        <table className={`w-full ${isRtl ? "text-right" : "text-left"} border-collapse`}>
          <thead>
            <tr className="bg-slate-100/90 text-slate-700 text-[11px] font-black uppercase tracking-wider border-b border-slate-200 divide-x divide-slate-200">
              <th className="py-3 px-3 text-center w-20 whitespace-nowrap">
                {l === "ar" ? "رقم السن" : l === "en" ? "Tooth No." : "N° Dent"}
              </th>
              <th className="py-3 px-4 whitespace-nowrap">
                {l === "ar" ? "الإجراء المنجز" : l === "en" ? "Procedure Performed" : "Acte Réalisé"}
              </th>
              <th className={`py-3 px-4 ${isRtl ? "text-right" : "text-left"}`}>
                {l === "ar" ? "ملاحظة" : l === "en" ? "Observation" : "Observation"}
              </th>
              <th className="py-3 px-3 text-center w-32 whitespace-nowrap min-w-[110px]">
                {l === "ar" ? "التاريخ" : l === "en" ? "Date" : "Date"}
              </th>
              <th className={`py-3 px-3 ${isRtl ? "text-left" : "text-right"} whitespace-nowrap min-w-[120px]`}>
                {l === "ar" ? "المبلغ المستحق" : l === "en" ? "Amount Due" : "Prix à payer"}
              </th>
              <th className={`py-3 px-3 ${isRtl ? "text-left" : "text-right"} whitespace-nowrap min-w-[130px]`}>
                {l === "ar" ? "المبلغ المدفوع" : l === "en" ? "Amount Paid" : "Prix payé"}
              </th>
            </tr>
          </thead>
          <tbody className="text-xs font-bold text-slate-800">
            {chirurgieTreatments.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-10 text-center text-slate-400">
                  <div className="flex flex-col items-center justify-center gap-2">
                    <div className={`w-10 h-10 rounded-2xl flex items-center justify-center ${
                      panelCategory === "Soin dentaire"
                        ? "bg-emerald-50 text-emerald-500"
                        : panelCategory === "Parodontologie"
                        ? "bg-cyan-50 text-cyan-500"
                        : "bg-rose-50 text-rose-400"
                    }`}>
                      <FileText size={20} />
                    </div>
                    <p className="text-xs font-black uppercase text-slate-500">
                      {emptyTitle}
                    </p>
                    <p className="text-[11px] font-medium text-slate-400">
                      {emptySub}
                    </p>
                  </div>
                </td>
              </tr>
            ) : (
              groupedTreatments.flatMap((group, groupIdx) => {
                const isLastGroup = groupIdx === groupedTreatments.length - 1;
                const isMultiSession = group.treatments.length > 1;

                return group.treatments.map((t, rowIdx) => {
                  const isFirstRowOfTooth = rowIdx === 0;
                  const isLastRowOfTooth = rowIdx === group.treatments.length - 1;
                  const tPrice = Number(t.price) || 0;
                  const tPaid = Number(t.paid) || 0;
                  const tReste = Math.max(0, tPrice - tPaid);

                  return (
                    <tr
                      key={`chirurgie-inline-${t.id || 't'}-${groupIdx}-${rowIdx}`}
                      onClick={() => {
                        if (!readOnly) setSelectedTreatmentForEdit(t);
                      }}
                      onDoubleClick={() => {
                        if (!readOnly) setSelectedTreatmentForEdit(t);
                      }}
                      className={`hover:bg-emerald-50/60 cursor-pointer transition-colors select-none group ${
                        isLastRowOfTooth && !isLastGroup ? "border-b-2 border-slate-300" : "border-b border-slate-200"
                      }`}
                      title={
                        readOnly
                          ? undefined
                          : l === "ar"
                          ? "انقر لتعديل الإجراء أو الملاحظة أو التاريخ أو السعر"
                          : l === "en"
                          ? "Click to edit procedure, note, date or price"
                          : "Cliquez pour modifier l'acte, l'observation, la date ou le prix"
                      }
                    >
                      {/* N° Dent : Cellule unique et ouverte commune à toutes les séances de cette dent */}
                      {isFirstRowOfTooth && (
                        <td
                          rowSpan={group.treatments.length}
                          className="py-3 px-3 text-center align-middle bg-slate-50/60 border-r border-slate-200"
                        >
                          <div className="flex flex-col items-center justify-center gap-1">
                            <span className={`px-2.5 py-1 rounded-lg text-xs font-black inline-block min-w-[32px] shadow-xs ${
                              panelCategory === "Soin dentaire"
                                ? "bg-emerald-100 text-emerald-800 border border-emerald-300"
                                : panelCategory === "Parodontologie"
                                ? "bg-cyan-100 text-cyan-800 border border-cyan-300"
                                : "bg-rose-100 text-rose-800 border border-rose-300"
                            }`}>
                              {group.toothKey}
                            </span>
                            {isMultiSession && (
                              <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider">
                                {group.treatments.length}{" "}
                                {l === "ar" ? "حصص" : l === "en" ? "sessions" : "séances"}
                              </span>
                            )}
                          </div>
                        </td>
                      )}

                      {/* Acte Réalisé */}
                      <td className="py-3 px-4 border-r border-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <span
                                style={{ color: "#2056dc", fontFamily: "Commissioner, sans-serif" }}
                                className="font-bold text-xs uppercase tracking-tight"
                              >
                                {getClinicalActLabel(t.acte_realise || t.type || "Chirurgie", l)}
                              </span>
                              {isMultiSession && (
                                <span className="text-[9px] font-bold text-slate-500 bg-slate-100 border border-slate-200/80 px-1.5 py-0.5 rounded-md whitespace-nowrap">
                                  {l === "ar"
                                    ? rowIdx === 0
                                      ? "الحصة 1"
                                      : `الحصة ${rowIdx + 1}`
                                    : l === "en"
                                    ? rowIdx === 0
                                      ? "1st session"
                                      : `Session ${rowIdx + 1}`
                                    : rowIdx === 0
                                    ? "1ère séance"
                                    : `${rowIdx + 1}e séance`}
                                </span>
                              )}
                            </div>
                            {(() => {
                              const otherDoc = getOtherDoctorDisplayName(
                                t.doctor,
                                t.doctorId,
                                currentDoctor,
                                currentUser,
                                loginRole,
                                registeredDoctors,
                                patient?.doctor,
                                patient?.doctorId
                              );
                              return otherDoc ? (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50/90 border border-indigo-200/80 px-2 py-0.5 rounded-md w-fit">
                                  <Stethoscope size={11} className="shrink-0" />
                                  <span>Réalisé par {otherDoc}</span>
                                </span>
                              ) : null;
                            })()}
                          </div>
                          {!readOnly && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTreatmentForEdit(t);
                              }}
                              className="opacity-0 group-hover:opacity-100 p-1 rounded-lg text-emerald-700 bg-emerald-50 hover:bg-emerald-100 transition-all cursor-pointer shrink-0"
                              title={
                                l === "ar"
                                  ? "تعديل هذا الإجراء (الإجراء، الملاحظة، التاريخ، السعر)"
                                  : l === "en"
                                  ? "Edit this procedure (procedure, note, date, price)"
                                  : "Modifier cet acte (acte, observation, date, prix)"
                              }
                            >
                              <Pencil size={13} />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Observation */}
                      <td className={`py-3 px-4 ${isRtl ? "text-right" : "text-left"} border-r border-slate-200`}>
                        {t.observation ? (
                          <span className="text-xs font-medium text-slate-700 break-words" title={t.observation}>
                            {t.observation}
                          </span>
                        ) : (
                          <span className="text-slate-300 font-bold">-</span>
                        )}
                      </td>

                      {/* Date (Placée avant Prix à payer & Prix payé) */}
                      <td className="py-3 px-3 text-center text-slate-600 font-bold whitespace-nowrap text-xs min-w-[110px] border-r border-slate-200">
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                          <Calendar size={13} className="text-slate-400 shrink-0" />
                          <span>{t.date ? new Date(t.date).toLocaleDateString(dateLocale) : "---"}</span>
                        </span>
                      </td>

                      {/* Prix à payer */}
                      <td className={`py-3 px-3 ${isRtl ? "text-left" : "text-right"} whitespace-nowrap min-w-[120px] border-r border-slate-200`}>
                        <span className={`font-black text-xs whitespace-nowrap inline-block ${Boolean(t.isFree) && tPrice === 0 ? "text-emerald-700" : "text-slate-800"}`}>
                          {Boolean(t.isFree) && tPrice === 0
                            ? "Gratuit"
                            : `${tPrice.toLocaleString()} ${currency}`}
                        </span>
                      </td>

                      {/* Prix payé */}
                      <td className={`py-3 px-3 ${isRtl ? "text-left" : "text-right"} whitespace-nowrap min-w-[130px]`}>
                        <span className={`font-black text-xs whitespace-nowrap inline-block ${tPaid > 0 ? "text-emerald-600" : "text-slate-400"}`}>
                          {tPaid.toLocaleString()} {currency}
                        </span>
                        {tReste > 0 && (
                          <span className="block text-[9px] font-bold text-amber-600 whitespace-nowrap mt-0.5">
                            {l === "ar" ? "الباقي:" : l === "en" ? "Remaining:" : "Reste:"} {tReste.toLocaleString()} {currency}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                });
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Modal to edit or delete when double clicking a row */}
      {selectedTreatmentForEdit && (
        <AddChirurgieModal
          isOpen={!!selectedTreatmentForEdit}
          onClose={() => setSelectedTreatmentForEdit(null)}
          patient={patient}
          initialTreatment={selectedTreatmentForEdit}
          onUpdateTreatment={onUpdateTreatment}
          onDeleteTreatment={onDeleteTreatment}
          category={panelCategory}
          lang={l}
          lockedDoctorName={lockedDoctorName}
          role={role}
        />
      )}
    </div>
  );
};

export default ChirurgieInlinePanel;
