import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  Printer,
  X,
  FileText,
  Download,
  Loader2,
  Trash2,
  Zap,
  ExternalLink,
} from "lucide-react";
import { generatePdfFromElement } from "../lib/pdfUtils";
import { Patient } from "../types";
import {
  PrintableDocumentState,
  usePrintableDocumentState,
} from "./dossier/usePrintableDocumentState";
import { printElement } from "../lib/printUtils";
import {
  isSimulationPatientId,
  saveSimulationPrescription,
} from "../data/simulationPrescriptions";

interface PrintableDocumentsModuleProps {
  patient: Patient;
  lang?: "fr" | "ar" | "en";
  role?: "doctor" | "nurse";
  isPrescriptionMode: boolean;
  isOrientationMode: boolean;
  isCertificatMode: boolean;
  isAbsenceMode: boolean;
  isRadioMode: boolean;
  isAnalyseMode: boolean;
  onClose: () => void;
  setSuccessToast?: (toast: {
    show: boolean;
    message: string;
    type?: "success" | "warning" | "error" | "info";
  }) => void;
  docState?: PrintableDocumentState;
  onOpenDocSettings?: () => void;
  onSavePatientAge?: (age: number) => void | Promise<void>;
  targetTooth?: string | null;
  onSavePrescriptionToTooth?: (
    tooth: string,
    summary: {
      treatmentId?: string;
      prescriptionId?: string;
      medicationsSummary: string;
      date: string;
    }
  ) => Promise<string | void> | string | void;
}

export const PrintableDocumentsModule: React.FC<PrintableDocumentsModuleProps> = ({
  patient,
  isPrescriptionMode,
  isOrientationMode,
  isCertificatMode,
  isAbsenceMode,
  isRadioMode,
  isAnalyseMode,
  onClose,
  setSuccessToast,
  docState,
  onOpenDocSettings,
  onSavePatientAge,
  targetTooth,
  onSavePrescriptionToTooth,
}) => {
  // Use passed docState or fallback to local hook instance
  const internalDocState = usePrintableDocumentState({
    patient,
    isPrescriptionMode,
    isOrientationMode,
    isCertificatMode,
    isAbsenceMode,
    isRadioMode,
    isAnalyseMode,
    setSuccessToast,
  });

  const state = docState || internalDocState;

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
    docDoctorName,
    setDocDoctorName,
    isDocumentFlipped,
    setIsDocumentFlipped,
    prescriptionModeRows,
    setPrescriptionModeRows,
    selectedRadios,
    setSelectedRadios,
    selectedAnalyses,
    setSelectedAnalyses,
    orientationTitle,
    setOrientationTitle,
    orientationContent,
    setOrientationContent,
    certificatTitle,
    setCertificatTitle,
    certificatContent,
    setCertificatContent,
    absenceType,
    setAbsenceType,
    absenceTitle,
    setAbsenceTitle,
    absenceContent,
    setAbsenceContent,
    absenceDays,
    setAbsenceDays,
    absenceStartDate,
    setAbsenceStartDate,
    handleImageUpload,
    handlePrintLocal,
    handlePreviewLocal,
    customPatientName,
    setCustomPatientName,
    customPatientAge,
    setCustomPatientAge,
    customDocDate,
    setCustomDocDate,
    radioNotes,
    setRadioNotes,
    analyseNotes,
    setAnalyseNotes,
    handleResetPatientInfo,
  } = state;

  const [paperFormat] = useState<"A4" | "A5">("A5");
  const [paperOrientation] = useState<"portrait" | "landscape">("portrait");

  const getCurrentElementId = () => {
    if (isPrescriptionMode) return "printable-prescription";
    if (isRadioMode) return "printable-radio";
    if (isAnalyseMode) return "printable-analyse";
    if (isOrientationMode || isCertificatMode) return "printable-orientation";
    if (isAbsenceMode) return "printable-absence";
    return "printable-prescription";
  };

  const [isEditingAge, setIsEditingAge] = useState(false);

  const handleAgeBlur = () => {
    setIsEditingAge(false);
    const trimmedAge = (customPatientAge || "").trim();
    const parsedAge = parseInt(trimmedAge, 10);
    const hasExistingPatientAge =
      patient?.age !== undefined &&
      patient?.age !== null &&
      String(patient.age).trim() !== "" &&
      Number(patient.age) > 0;

    if (!hasExistingPatientAge && !isNaN(parsedAge) && parsedAge > 0 && onSavePatientAge) {
      onSavePatientAge(parsedAge);
    }
  };

  const renderEditableAge = () => {
    const trimmedAge = (customPatientAge || "").trim();
    const isDefaultAdulte = !trimmedAge || trimmedAge.toLowerCase() === "adulte";

    if (isEditingAge) {
      return (
        <div className="flex items-center gap-1" style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          <input
            type="text"
            inputMode="numeric"
            autoFocus
            value={trimmedAge.toLowerCase() === "adulte" ? "" : customPatientAge}
            onChange={(e) => {
              const digitsOnly = e.target.value.replace(/[^0-9]/g, "");
              setCustomPatientAge(digitsOnly);
            }}
            onBlur={handleAgeBlur}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === "Escape") {
                e.currentTarget.blur();
              }
            }}
            placeholder="Âge"
            className="font-bold text-black bg-white ring-1 ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-12 text-center"
            style={{ width: "3rem", textAlign: "center", color: "#000000" }}
          />
          {trimmedAge && trimmedAge.toLowerCase() !== "adulte" && (
            <span className="font-bold text-black" style={{ color: "#000000" }}>ans</span>
          )}
        </div>
      );
    }

    return (
      <span
        role="button"
        tabIndex={0}
        onClick={() => setIsEditingAge(true)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setIsEditingAge(true);
          }
        }}
        className="font-bold text-black bg-transparent hover:bg-slate-100/80 rounded px-1.5 py-0.5 cursor-pointer transition-all inline-block"
        style={{ color: "#000000" }}
        title="Cliquez pour saisir ou modifier l'âge"
      >
        {isDefaultAdulte ? "Adulte" : `${trimmedAge} ans`}
      </span>
    );
  };

  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [pdfData, setPdfData] = useState<{ url: string; filename: string; base64?: string } | null>(null);

  // Écoute de la touche Échap et raccourcis pour le mode plein écran PDF
  useEffect(() => {
    if (!pdfData) return;
    const handlePdfKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPdfData(null);
      }
    };
    window.addEventListener("keydown", handlePdfKeyDown);
    return () => window.removeEventListener("keydown", handlePdfKeyDown);
  }, [pdfData]);

  const getDocumentTitle = () => {
    if (isPrescriptionMode) return "Ordonnance";
    if (isRadioMode) return "Demande_Radio";
    if (isAnalyseMode) return "Bilan_Biologique";
    if (isOrientationMode) return "Orientation";
    if (isCertificatMode) return "Certificat_Medical";
    if (isAbsenceMode) {
      return absenceType === "arret" ? "Arret_de_Travail" : "Justification_Absence";
    }
    return "Document_Medical";
  };

  const [isSavingPrescription, setIsSavingPrescription] = useState(false);
  const savedPrescriptionIdRef = useRef<string | null>(null);
  const savedToothTreatmentIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!isPrescriptionMode) {
      savedPrescriptionIdRef.current = null;
      savedToothTreatmentIdRef.current = null;
    }
  }, [isPrescriptionMode, patient?.id, targetTooth]);

  const saveCurrentPrescription = useCallback(
    async (showFeedback = true) => {
      if (!isPrescriptionMode || !patient?.id) return;
      const validRows = prescriptionModeRows.filter(
        (r: any) => r.medicine && r.medicine.trim()
      );
      if (validRows.length === 0) {
        if (showFeedback && setSuccessToast) {
          setSuccessToast({
            show: true,
            message: "Veuillez saisir au moins un médicament avec son nom.",
            type: "warning",
          });
        }
        return;
      }

      const rxDate = new Date().toISOString();

      try {
        setIsSavingPrescription(true);
        const rxPayload = {
          id: savedPrescriptionIdRef.current || undefined,
          patientId: patient.id,
          date: rxDate,
          doctor: docDoctorName || "",
          medications: validRows.map((r: any) => {
            let rowQuantity = r.quantity || "";
            let rowDosage = r.dosage || "";
            if (!rowQuantity && rowDosage.includes(" — ")) {
              const match = rowDosage.match(
                /^(\d+\s*(?:boîtes?|flacons?|tubes?|sachets?|unités?|pipettes?|boite|flacon|tube|sachet))\s*—\s*(.*)$/i
              );
              if (match) {
                rowQuantity = match[1].trim();
                rowDosage = match[2].trim();
              }
            }
            return {
              name: r.medicine.trim(),
              dosage: [rowQuantity, rowDosage].filter(Boolean).join(" — "),
              duration: r.duration ? `Pendant ${r.duration}` : "",
              instructions: r.notes || r.instructions || "",
            };
          }),
        };

        let savedData: any = null;
        if (isSimulationPatientId(patient.id)) {
          savedData = saveSimulationPrescription(String(patient.id), rxPayload);
        } else {
          const res = await fetch(`/api/patients/${patient.id}/prescriptions`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(rxPayload),
          });
          if (res.ok) {
            savedData = await res.json().catch(() => null);
          }
        }

        if (savedData) {
          if (savedData?.id) {
            savedPrescriptionIdRef.current = String(savedData.id);
          }

          if (targetTooth && onSavePrescriptionToTooth) {
            const medicationsSummary = validRows
              .map((r: any) => String(r.medicine || "").trim())
              .filter(Boolean)
              .join(", ");
            const treatmentId = await onSavePrescriptionToTooth(targetTooth, {
              treatmentId: savedToothTreatmentIdRef.current || undefined,
              prescriptionId: savedData?.id
                ? String(savedData.id)
                : savedPrescriptionIdRef.current || undefined,
              medicationsSummary,
              date: rxDate,
            });
            if (typeof treatmentId === "string" && treatmentId) {
              savedToothTreatmentIdRef.current = treatmentId;
            }
          }

          const deletedIds: string[] = Array.isArray(savedData?.deletedIds)
            ? savedData.deletedIds.map(String)
            : [];
          const deletedTreatmentIds: string[] = Array.isArray(
            savedData?.deletedTreatmentIds
          )
            ? savedData.deletedTreatmentIds.map(String)
            : [];

          window.dispatchEvent(
            new CustomEvent("saned:prescriptions-updated", {
              detail: {
                patientId: patient.id,
                deletedIds,
                deletedTreatmentIds,
              },
            })
          );
          if (showFeedback && setSuccessToast) {
            setSuccessToast({
              show: true,
              message: targetTooth
                ? `Ordonnance enregistrée pour la dent #${targetTooth} !`
                : "Ordonnance enregistrée au dossier du patient !",
              type: "success",
            });
          }
        }
      } catch (err) {
        console.error("Erreur enregistrement ordonnance:", err);
      } finally {
        setIsSavingPrescription(false);
      }
    },
    [
      isPrescriptionMode,
      patient?.id,
      prescriptionModeRows,
      docDoctorName,
      setSuccessToast,
      targetTooth,
      onSavePrescriptionToTooth,
    ]
  );

  const handleExecutePrint = useCallback(() => {
    // Auto-save prescription to archive when printing
    if (isPrescriptionMode) {
      saveCurrentPrescription(false);
    }
    const elementId = getCurrentElementId();
    printElement(elementId, {
      format: paperFormat,
      orientation: paperOrientation,
      title: getDocumentTitle(),
    });
  }, [paperFormat, paperOrientation, isPrescriptionMode, isRadioMode, isAnalyseMode, isOrientationMode, isCertificatMode, isAbsenceMode, absenceType, saveCurrentPrescription]);

  // Keyboard shortcuts: Ctrl+P / Cmd+P to print, Escape to close PDF preview modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && pdfData) {
        e.preventDefault();
        setPdfData(null);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "p") {
        e.preventDefault();
        e.stopPropagation();
        handleExecutePrint();
      }
    };
    window.addEventListener("keydown", handleKeyDown, true);
    return () => window.removeEventListener("keydown", handleKeyDown, true);
  }, [handleExecutePrint, pdfData]);

  const handleOpenPdfPreview = async () => {
    if (isGeneratingPdf) return;
    // Auto-save prescription to archive when generating/previewing PDF
    if (isPrescriptionMode) {
      saveCurrentPrescription(false);
    }
    setIsGeneratingPdf(true);
    try {
      const elementId = getCurrentElementId();
      const docTitle = getDocumentTitle();
      const patientSafeName = (customPatientName || patient.full_name || "Patient")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "_");
      const filename = `${docTitle}_${patientSafeName}_${new Date().toISOString().split("T")[0]}.pdf`;

      const result = await generatePdfFromElement(elementId, {
        title: docTitle,
        format: paperFormat.toLowerCase() as "a4" | "a5",
        orientation: paperOrientation,
        filename,
      });

      if (result) {
        const base64Data = (result as any).base64 || "";
        setPdfData({ url: result.url, filename: result.filename, base64: base64Data });
      } else {
        handleExecutePrint();
      }
    } catch (e) {
      console.error("PDF generation error:", e);
      handleExecutePrint();
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const [isOpeningChrome, setIsOpeningChrome] = useState(false);

  const handleOpenInChrome = async () => {
    if (isOpeningChrome || isGeneratingPdf) return;
    if (isPrescriptionMode) {
      saveCurrentPrescription(false);
    }
    setIsOpeningChrome(true);

    // Calculate dimensions for a clean popup window
    const screenW = window.screen?.availWidth || 1280;
    const screenH = window.screen?.availHeight || 850;
    const winW = Math.min(1150, Math.round(screenW * 0.9));
    const winH = Math.min(950, Math.round(screenH * 0.94));
    const left = Math.max(0, Math.round((screenW - winW) / 2));
    const top = Math.max(0, Math.round((screenH - winH) / 2));

    // Force standalone popup window without address bar / omnibox / tabs / navigation bar
    const windowFeatures = [
      "popup=yes",
      `width=${winW}`,
      `height=${winH}`,
      `left=${left}`,
      `top=${top}`,
      "location=no",
      "toolbar=no",
      "menubar=no",
      "status=no",
      "directories=no",
      "scrollbars=no",
      "resizable=yes"
    ].join(",");

    // Open target window immediately during the user click gesture to avoid browser popup blockers
    let targetWindow: Window | null = null;
    if (!window.electronAPI?.openPdfSystem) {
      try {
        targetWindow = window.open("about:blank", "_blank", windowFeatures);
        if (targetWindow) {
          targetWindow.document.title = "Préparation du document...";
          targetWindow.document.body.style.margin = "0";
          targetWindow.document.body.style.padding = "0";
          targetWindow.document.body.style.background = "#0f172a";
          targetWindow.document.body.style.fontFamily = "system-ui, -apple-system, sans-serif";
          targetWindow.document.body.style.color = "#ffffff";
          targetWindow.document.body.style.display = "flex";
          targetWindow.document.body.style.alignItems = "center";
          targetWindow.document.body.style.justifyContent = "center";
          targetWindow.document.body.style.height = "100vh";
          targetWindow.document.body.innerHTML = `
            <div style="text-align: center;">
              <div style="width: 40px; height: 40px; border: 3px solid rgba(255,255,255,0.15); border-top-color: #38bdf8; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px auto;"></div>
              <div style="font-size: 15px; font-weight: 600; letter-spacing: 0.3px;">Ouverture du document PDF dans une nouvelle fenêtre...</div>
              <div style="font-size: 12px; color: #94a3b8; margin-top: 6px;">Veuillez patienter un instant</div>
              <style>@keyframes spin { to { transform: rotate(360deg); } }</style>
            </div>
          `;
        }
      } catch (e) {
        console.warn("Could not pre-open window:", e);
      }
    }

    try {
      const elementId = getCurrentElementId();
      const docTitle = getDocumentTitle();
      const patientSafeName = (customPatientName || patient.full_name || "Patient")
        .trim()
        .replace(/[^a-zA-Z0-9_-]/g, "_");
      const filename = `${docTitle}_${patientSafeName}_${new Date().toISOString().split("T")[0]}.pdf`;

      const result = await generatePdfFromElement(elementId, {
        title: docTitle,
        format: paperFormat.toLowerCase() as "a4" | "a5",
        orientation: paperOrientation,
        filename,
      });

      if (result) {
        const base64Data = (result as any).base64 || "";
        if (window.electronAPI?.openPdfSystem && base64Data) {
          if (targetWindow && !targetWindow.closed) {
            targetWindow.close();
          }
          await window.electronAPI.openPdfSystem({
            base64: base64Data,
            filename: result.filename,
          });
        } else {
          const cleanDocTitle = filename.replace(/\.pdf$/i, "").replace(/_/g, " ");
          if (targetWindow && !targetWindow.closed) {
            try {
              targetWindow.document.open();
              targetWindow.document.write(`
                <!DOCTYPE html>
                <html lang="fr">
                  <head>
                    <meta charset="UTF-8">
                    <title>${cleanDocTitle}</title>
                    <style>
                      * { box-sizing: border-box; }
                      html, body {
                        margin: 0 !important;
                        padding: 0 !important;
                        width: 100vw !important;
                        height: 100vh !important;
                        overflow: hidden !important;
                        background-color: #525659 !important;
                      }
                      iframe, embed {
                        width: 100vw !important;
                        height: 100vh !important;
                        border: none !important;
                        display: block !important;
                      }
                    </style>
                  </head>
                  <body>
                    <iframe src="${result.url}#toolbar=1&navpanes=0&view=FitH" width="100%" height="100%" allow="fullscreen" title="${cleanDocTitle}"></iframe>
                  </body>
                </html>
              `);
              targetWindow.document.close();
            } catch (err) {
              try {
                targetWindow.location.replace(result.url);
              } catch {
                window.open(result.url, "_blank", windowFeatures);
              }
            }
          } else {
            const fallbackWin = window.open("", "_blank", windowFeatures);
            if (fallbackWin) {
              try {
                fallbackWin.document.title = cleanDocTitle;
                fallbackWin.document.body.innerHTML = `
                  <style>
                    html, body { margin: 0; padding: 0; width: 100vw; height: 100vh; overflow: hidden; background: #525659; }
                    iframe { width: 100vw; height: 100vh; border: none; display: block; }
                  </style>
                  <iframe src="${result.url}#toolbar=1&navpanes=0&view=FitH" width="100%" height="100%" allow="fullscreen"></iframe>
                `;
              } catch {
                fallbackWin.location.href = result.url;
              }
            } else {
              window.open(result.url, "_blank", windowFeatures);
            }
          }
        }
      } else {
        if (targetWindow && !targetWindow.closed) {
          targetWindow.close();
        }
      }
    } catch (err) {
      console.error("Erreur ouverture Chrome:", err);
      if (targetWindow && !targetWindow.closed) {
        targetWindow.close();
      }
    } finally {
      setIsOpeningChrome(false);
    }
  };

  const getDocDimensions = () => {
    if (paperFormat === "A4") {
      return paperOrientation === "portrait"
        ? "w-[21cm] h-[29.7cm] min-h-[29.7cm] max-h-[29.7cm]"
        : "w-[29.7cm] h-[21cm] min-h-[21cm] max-h-[21cm]";
    }
    return paperOrientation === "portrait"
      ? "w-[14.8cm] h-[21cm] min-h-[21cm] max-h-[21cm]"
      : "w-[21cm] h-[14.8cm] min-h-[14.8cm] max-h-[14.8cm]";
  };

  const renderTopBarActions = (_allowFlip = false) => (
    <div className="w-full flex items-center justify-end gap-2 pb-2 px-1 print:hidden select-none">
      <div className="flex items-center gap-2 flex-wrap justify-end">
        {isPrescriptionMode && targetTooth && (
          <span className="h-8 px-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-xs font-black flex items-center gap-1.5 shadow-2xs shrink-0">
            Dent #{targetTooth}
          </span>
        )}

        {/* Bouton Imprimer (Vert avec icône imprimante et texte Imprimer) */}
        <button
          type="button"
          onClick={handleOpenInChrome}
          disabled={isOpeningChrome || isGeneratingPdf}
          className="h-8 bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-bold px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 text-xs uppercase tracking-wider shadow-sm shadow-emerald-500/25 transition-all cursor-pointer whitespace-nowrap disabled:opacity-50 border border-emerald-500/30 shrink-0"
          title="Imprimer le document (Ouvrir dans une nouvelle fenêtre)"
        >
          {isOpeningChrome ? (
            <Loader2 size={15} className="animate-spin text-white" />
          ) : (
            <Printer size={15} className="text-white" />
          )}
          <span>{isOpeningChrome ? "Préparation..." : "Imprimer"}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="w-8 h-8 border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-600 hover:border-rose-200 active:scale-95 rounded-xl text-slate-500 cursor-pointer shadow-xs flex items-center justify-center transition-all"
          title="Fermer"
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );

  // Header/Footer editor component
  const renderHeaderFooterEditor = () => (
    <div className="w-full max-w-md bg-white p-6 rounded-2xl border border-slate-200 space-y-4 shadow-sm">
      <h4 className="font-black text-rose-700 uppercase tracking-wide text-xs">
        Ajuster En-tête / Pied de page
      </h4>
      <div className="space-y-3">
        <div>
          <label className="text-[10px] font-black uppercase text-slate-400">
            Section En-tête (Image)
          </label>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            id="header-img-doc"
            onChange={(e) => handleImageUpload(e, "header")}
          />
          <div className="flex gap-2 mt-1">
            <button
              type="button"
              onClick={() => document.getElementById("header-img-doc")?.click()}
              className="flex-1 bg-slate-50 hover:bg-slate-100 p-2 border border-slate-200 rounded-lg text-xs font-bold text-slate-600 cursor-pointer"
            >
              Télécharger
            </button>
            {docHeaderImage && (
              <button
                type="button"
                onClick={() => setDocHeaderImage("")}
                className="bg-red-50 hover:bg-red-100 text-red-600 px-3 rounded-lg text-xs cursor-pointer"
              >
                Effacer
              </button>
            )}
          </div>
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400">
            Nom du praticien
          </label>
          <input
            type="text"
            value={docDoctorName}
            onChange={(e) => setDocDoctorName(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none focus:border-red-500 mt-1"
          />
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400">
            Titre Clinique / En-tête texte
          </label>
          <input
            type="text"
            value={docHeader}
            onChange={(e) => setDocHeader(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none focus:border-red-500 mt-1"
          />
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400">
            Sous-titre En-tête
          </label>
          <input
            type="text"
            value={docSubHeader}
            onChange={(e) => setDocSubHeader(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none focus:border-red-500 mt-1"
          />
        </div>

        <div>
          <label className="text-[10px] font-black uppercase text-slate-400">
            Adresse / Pied de page (Texte)
          </label>
          <textarea
            value={docFooter}
            onChange={(e) => setDocFooter(e.target.value)}
            rows={2}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2 text-xs outline-none focus:border-red-500 mt-1"
          />
        </div>
      </div>
    </div>
  );

  return (
    <div
      dir="ltr"
      className="w-full flex-1 flex flex-col"
      id="printable-documents-wrapper"
    >
      {/* 1. PRESCRIPTION MODE PREVIEW */}
      {isPrescriptionMode && (
        <div className="w-full flex flex-col items-end">
          {renderTopBarActions(true)}

          <div 
            className="w-[580px] max-w-full bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-inner p-1.5 sm:p-2.5 min-h-[500px] flex items-start justify-end overflow-auto custom-scrollbar h-[calc(100vh-90px)]"
            style={{ width: "580px" }}
          >
            {isDocumentFlipped ? (
              renderHeaderFooterEditor()
            ) : (
              <div
                id="printable-prescription"
                className={`text-slate-900 flex flex-col ${getDocDimensions()} bg-white shadow-2xl overflow-hidden border border-slate-200 font-sans p-0 self-start ml-auto rounded-md transition-all duration-200`}
                style={{ display: "flex", flexDirection: "column", boxSizing: "border-box" }}
              >
                {/* Header Image or Custom Header */}
                {docHeaderImage ? (
                  <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
                    <img
                      src={docHeaderImage}
                      alt="En-tête"
                      className="w-full h-auto block doc-header-img"
                      style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <div className="border-b-2 border-slate-100 pb-2 mb-2 text-center shrink-0 pt-4 px-4">
                    <h1 className="text-lg font-black uppercase tracking-wider text-rose-700">
                      {docHeader}
                    </h1>
                    <p className="text-xs text-slate-500 font-bold">{docSubHeader}</p>
                  </div>
                )}

                <div className="flex-1 flex flex-col px-4 sm:px-6 py-4" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%", boxSizing: "border-box" }}>
                  {/* Patient Meta and Date */}
                  <div className="flex justify-between items-start text-xs border-b border-dashed border-slate-200 pb-2 mb-3 shrink-0 text-black font-mono" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", width: "100%", boxSizing: "border-box", color: "#000000" }}>
                    <div className="space-y-1 flex-1 max-w-[70%]" style={{ display: "flex", flexDirection: "column", gap: "4px", flex: 1, maxWidth: "70%", boxSizing: "border-box" }}>
                      <div className="flex items-center gap-1.5 flex-wrap" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Patient :</strong>{" "}
                        <input
                          type="text"
                          dir="auto"
                          value={customPatientName}
                          onChange={(e) => setCustomPatientName(e.target.value)}
                          placeholder="Nom & Prénom"
                          className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-left !text-left"
                          style={{
                            textAlign: "left",
                            width: customPatientName ? `${Math.max(12, customPatientName.length + 1)}ch` : "14ch",
                            maxWidth: "280px",
                            color: "#000000",
                          }}
                          title="Cliquez pour modifier le nom du bénéficiaire sur l'ordonnance"
                        />
                      </div>
                      <div className="flex items-center gap-1.5" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Âge :</strong>{" "}
                        {renderEditableAge()}
                      </div>
                    </div>
                    <div className="text-right shrink-0 flex items-center justify-end gap-1" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "4px" }}>
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Date :</strong>{" "}
                      <input
                        type="text"
                        value={customDocDate}
                        onChange={(e) => setCustomDocDate(e.target.value)}
                        placeholder="JJ/MM/AAAA"
                        className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-[5.5rem] text-center font-mono"
                        style={{ width: "5.5rem", textAlign: "center", color: "#000000" }}
                        title="Modifier la date de l'ordonnance"
                      />
                    </div>
                  </div>

                  {/* Body - Rx */}
                  <div className="flex-1 px-2 my-1 relative flex flex-col min-h-0" style={{ flex: 1, minHeight: 0 }}>
                    <h2
                      className="w-full text-center text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-1.5 mb-3 shrink-0 doc-title"
                      style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                    >
                      ORDONNANCE
                    </h2>
                    <div className="space-y-2.5 flex-1 text-sm font-medium pr-1 overflow-y-auto">
                      {prescriptionModeRows.map((row, i) => {
                        let rowQuantity = row.quantity || "";
                        let rowDosage = row.dosage || "";
                        if (!rowQuantity && rowDosage.includes(" — ")) {
                          const match = rowDosage.match(/^(\d+\s*(?:boîtes?|flacons?|tubes?|sachets?|unités?|pipettes?|boite|flacon|tube|sachet))\s*—\s*(.*)$/i);
                          if (match) {
                            rowQuantity = match[1].trim();
                            rowDosage = match[2].trim();
                          }
                        }

                        return (
                          <div key={i} className={`flex flex-col gap-1 border-b border-slate-100 pb-2 group overflow-visible ${!row.medicine?.trim() && prescriptionModeRows.length > 1 ? "print:hidden" : ""}`}>
                            {/* Ligne 1: Nom du médicament à gauche + Nombre de boîtes à l'extrême droite */}
                            <div className="flex items-center justify-between gap-2 overflow-visible">
                              <div className="flex items-center gap-1.5 flex-1 overflow-visible">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const updated = prescriptionModeRows.filter((_, idx) => idx !== i);
                                    setPrescriptionModeRows(
                                      updated.length > 0 ? updated : [{ medicine: "", dosage: "", quantity: "", duration: "" }]
                                    );
                                  }}
                                  className="print:hidden p-1 text-slate-300 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-all cursor-pointer shrink-0 active:scale-95"
                                  title="Supprimer ce médicament de l'ordonnance"
                                >
                                  <Trash2 size={13} className="stroke-[2.2]" />
                                </button>
                                <span
                                  className="font-mono text-xs text-rose-500 font-bold shrink-0 doc-accent"
                                  style={{ color: "#f43f5e" }}
                                >
                                  {i + 1}.
                                </span>
                                <input
                                  type="text"
                                  value={row.medicine}
                                  onChange={(e) => {
                                    const updated = [...prescriptionModeRows];
                                    updated[i] = { ...updated[i], medicine: e.target.value };
                                    setPrescriptionModeRows(updated);
                                  }}
                                  placeholder="Nom du médicament..."
                                  className="font-bold text-slate-800 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-1 outline-none transition-all flex-1 text-sm leading-normal overflow-visible"
                                  title="Modifier le médicament"
                                />
                              </div>

                              {/* Nombre de boîtes / Quantité à l'extrême droite */}
                              <div className="shrink-0 flex items-center justify-end">
                                <input
                                  type="text"
                                  value={rowQuantity}
                                  onChange={(e) => {
                                    const updated = [...prescriptionModeRows];
                                    updated[i] = { ...updated[i], quantity: e.target.value, dosage: rowDosage };
                                    setPrescriptionModeRows(updated);
                                  }}
                                  placeholder="Nb boîtes..."
                                  className="font-bold text-slate-800 text-right bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-xs w-28 uppercase tracking-wide"
                                  title="Nombre de boîtes / conditionnement"
                                />
                              </div>
                            </div>

                            {/* Ligne 2: Posologie & Durée */}
                            <div className="pl-5 flex items-center gap-2 flex-wrap text-xs text-slate-500">
                              <input
                                type="text"
                                value={rowDosage}
                                onChange={(e) => {
                                  const updated = [...prescriptionModeRows];
                                  updated[i] = { ...updated[i], dosage: e.target.value, quantity: rowQuantity };
                                  setPrescriptionModeRows(updated);
                                }}
                                placeholder="Posologie (ex: 1 gélule 2 fois/jour)..."
                                className="bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all flex-1 text-xs text-slate-600"
                                title="Modifier la posologie"
                              />
                              {row.duration && row.duration.trim() ? (
                                <div className="flex items-center gap-1 shrink-0">
                                  <span className="text-[11px] text-slate-400 font-bold">Pdt :</span>
                                  <input
                                    type="text"
                                    value={row.duration}
                                    onChange={(e) => {
                                      const updated = [...prescriptionModeRows];
                                      updated[i] = { ...updated[i], duration: e.target.value };
                                      setPrescriptionModeRows(updated);
                                    }}
                                    placeholder="Durée..."
                                    className="font-bold text-slate-600 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all w-20 text-xs"
                                    title="Modifier la durée"
                                  />
                                </div>
                              ) : null}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                  </div>


                </div>

                {/* Footer */}
                {docFooterImage ? (
                  <div className="w-full shrink-0 mt-auto m-0 p-0 leading-none overflow-hidden doc-footer-container" data-doc-footer="true" style={{ paddingBottom: "8px" }}>
                    <img
                      src={docFooterImage}
                      alt="Pied de page"
                      className="w-full h-auto block doc-footer-img"
                      style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                      referrerPolicy="no-referrer"
                    />
                  </div>
                ) : (
                  <div className="border-t border-slate-300 pt-2 pb-3 text-center shrink-0 text-[11px] font-bold text-black mt-auto px-6 doc-footer-container" data-doc-footer="true" style={{ color: "#000000", paddingBottom: "10px" }}>
                    <p className="whitespace-pre-line leading-relaxed font-mono text-black font-bold" style={{ color: "#000000" }}>{docFooter}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 2. RADIOGRAPHY MODE PREVIEW */}
      {isRadioMode && (
        <div className="w-full flex flex-col items-center">
          {renderTopBarActions(false)}

          <div className="w-full bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-inner p-1.5 sm:p-2.5 min-h-[500px] flex items-start justify-center overflow-auto custom-scrollbar h-[calc(100vh-90px)]">
            <div
              id="printable-radio"
              className={`text-slate-900 flex flex-col ${getDocDimensions()} bg-white shadow-2xl overflow-hidden border border-slate-200 font-sans p-0 self-start rounded-md transition-all duration-200`}
            >
              {/* Header Image or Custom Header */}
              {docHeaderImage ? (
                <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
                  <img
                    src={docHeaderImage}
                    alt="En-tête"
                    className="w-full h-auto block doc-header-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-b-2 border-slate-100 pb-3 mb-2 text-center pt-6 px-6 shrink-0">
                  <h1 className="text-lg font-black uppercase tracking-wider text-rose-700">{docHeader}</h1>
                  <p className="text-xs text-slate-500 font-bold">{docSubHeader}</p>
                </div>
              )}

              <div className="flex-1 flex flex-col px-6 sm:px-8 py-5">
                <div className="flex justify-between items-start text-xs border-b border-dashed border-slate-200 pb-3 mb-6 text-black font-mono" style={{ color: "#000000" }}>
                  <div className="space-y-1.5 flex-1 max-w-[70%]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Patient :</strong>{" "}
                      <input
                        type="text"
                        dir="auto"
                        value={customPatientName}
                        onChange={(e) => setCustomPatientName(e.target.value)}
                        placeholder="Nom & Prénom"
                        className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-left !text-left"
                        style={{
                          textAlign: "left",
                          width: customPatientName ? `${Math.max(12, customPatientName.length + 1)}ch` : "14ch",
                          maxWidth: "280px",
                          color: "#000000",
                        }}
                        title="Modifier le nom du patient"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Âge :</strong>{" "}
                      {renderEditableAge()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center justify-end gap-1">
                    <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Date :</strong>{" "}
                    <input
                      type="text"
                      value={customDocDate}
                      onChange={(e) => setCustomDocDate(e.target.value)}
                      placeholder="JJ/MM/AAAA"
                      className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-[5.5rem] text-center font-mono"
                      style={{ width: "5.5rem", textAlign: "center", color: "#000000" }}
                      title="Modifier la date"
                    />
                  </div>
                </div>

                <div className="flex-1 min-h-0 px-2 my-1 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, boxSizing: "border-box" }}>
                  <h2
                    className="text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-2 mb-4 text-center shrink-0 doc-title"
                    style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                  >
                    Demande d'Examen Radiologique
                  </h2>
                  <p className="text-xs text-slate-600 mb-3 font-bold shrink-0">
                    Prière de pratiquer chez le patient l'examen radiologique suivant :
                  </p>
                  <div className="space-y-2.5 pl-4 flex-1 min-h-0 overflow-y-auto">
                    {selectedRadios.map((rad, i) => (
                      <div key={i} className="flex items-start gap-2.5 font-semibold text-sm text-slate-800">
                        <div
                          className="w-4 h-4 border border-rose-500 rounded flex items-center justify-center font-bold text-rose-500 text-[10px] shrink-0 mt-0.5"
                          style={{ borderColor: "#f43f5e", color: "#f43f5e" }}
                        >
                          ✓
                        </div>
                        <textarea
                          rows={1}
                          value={rad}
                          onChange={(e) => {
                            const updated = [...selectedRadios];
                            updated[i] = e.target.value;
                            setSelectedRadios(updated);
                            e.target.style.height = "auto";
                            e.target.style.height = `${e.target.scrollHeight}px`;
                          }}
                          ref={(el) => {
                            if (el) {
                              el.style.height = "auto";
                              el.style.height = `${el.scrollHeight}px`;
                            }
                          }}
                          className="radio-item-textarea bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all flex-1 text-sm font-semibold text-slate-800 resize-none overflow-hidden leading-snug whitespace-pre-wrap break-words"
                          title="Modifier l'intitulé de la radio"
                        />
                      </div>
                    ))}
                    {selectedRadios.length === 0 && (
                      <span className="text-xs text-slate-400 italic">Veuillez sélectionner des radios.</span>
                    )}
                  </div>
                </div>


              </div>

              {docFooterImage ? (
                <div className="w-full shrink-0 mt-auto m-0 p-0 leading-none overflow-hidden doc-footer-container" data-doc-footer="true" style={{ paddingBottom: "8px" }}>
                  <img
                    src={docFooterImage}
                    alt="Pied de page"
                    className="w-full h-auto block doc-footer-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-t border-slate-300 pt-2 pb-3 text-center text-[11px] font-bold text-black mt-auto font-mono px-6 shrink-0 doc-footer-container" data-doc-footer="true" style={{ color: "#000000", paddingBottom: "10px" }}>
                  <p className="whitespace-pre-line leading-relaxed text-black font-bold" style={{ color: "#000000" }}>{docFooter}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. BIOLOGICAL ANALYSES MODE PREVIEW */}
      {isAnalyseMode && (
        <div className="w-full flex flex-col items-center">
          {renderTopBarActions(false)}

          <div className="w-full bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-inner p-1.5 sm:p-2.5 min-h-[500px] flex items-start justify-center overflow-auto custom-scrollbar h-[calc(100vh-90px)]">
            <div
              id="printable-analyse"
              className={`text-slate-900 flex flex-col ${getDocDimensions()} bg-white shadow-2xl overflow-hidden border border-slate-200 font-sans p-0 self-start rounded-md transition-all duration-200`}
            >
              {/* Header Image or Custom Header */}
              {docHeaderImage ? (
                <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
                  <img
                    src={docHeaderImage}
                    alt="En-tête"
                    className="w-full h-auto block doc-header-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-b-2 border-slate-100 pb-3 mb-2 text-center pt-6 px-6 shrink-0">
                  <h1 className="text-lg font-black uppercase tracking-wider text-rose-700">{docHeader}</h1>
                  <p className="text-xs text-slate-500 font-bold">{docSubHeader}</p>
                </div>
              )}

              <div className="flex-1 flex flex-col px-6 sm:px-8 py-5">
                <div className="flex justify-between items-start text-xs border-b border-dashed border-slate-200 pb-3 mb-6 text-black font-mono" style={{ color: "#000000" }}>
                  <div className="space-y-1.5 flex-1 max-w-[70%]">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Patient :</strong>{" "}
                      <input
                        type="text"
                        dir="auto"
                        value={customPatientName}
                        onChange={(e) => setCustomPatientName(e.target.value)}
                        placeholder="Nom & Prénom"
                        className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-left !text-left"
                        style={{
                          textAlign: "left",
                          width: customPatientName ? `${Math.max(12, customPatientName.length + 1)}ch` : "14ch",
                          maxWidth: "280px",
                          color: "#000000",
                        }}
                        title="Modifier le nom du patient"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Âge :</strong>{" "}
                      {renderEditableAge()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center justify-end gap-1">
                    <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Date :</strong>{" "}
                    <input
                      type="text"
                      value={customDocDate}
                      onChange={(e) => setCustomDocDate(e.target.value)}
                      placeholder="JJ/MM/AAAA"
                      className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-[5.5rem] text-center font-mono"
                      style={{ width: "5.5rem", textAlign: "center", color: "#000000" }}
                      title="Modifier la date"
                    />
                  </div>
                </div>

                <div className="flex-1 min-h-0 px-2 my-1 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, boxSizing: "border-box" }}>
                  <h2
                    className="text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-2 mb-4 text-center shrink-0 doc-title"
                    style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                  >
                    Demande de Bilan Biologique
                  </h2>
                  <p className="text-xs text-slate-600 mb-3 font-bold font-mono shrink-0">
                    Je sollicite pour le patient susnommé la réalisation du bilan sanguin de contrôle biologique suivant :
                  </p>
                  <div className="space-y-2.5 pl-4 flex-1 min-h-0 overflow-y-auto">
                    {selectedAnalyses.map((ana, i) => (
                      <div key={i} className="flex items-center gap-3 font-semibold text-sm text-slate-800">
                        <div
                          className="w-4 h-4 border border-rose-500 rounded flex items-center justify-center font-bold text-rose-500 text-[10px] shrink-0"
                          style={{ borderColor: "#f43f5e", color: "#f43f5e" }}
                        >
                          ✓
                        </div>
                        <input
                          type="text"
                          value={ana}
                          onChange={(e) => {
                            const updated = [...selectedAnalyses];
                            updated[i] = e.target.value;
                            setSelectedAnalyses(updated);
                          }}
                          className="bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all flex-1 text-sm font-semibold text-slate-800"
                          title="Modifier l'intitulé de l'analyse"
                        />
                      </div>
                    ))}
                    {selectedAnalyses.length === 0 && (
                      <span className="text-xs text-slate-400 italic">Veuillez sélectionner des analyses biologiques.</span>
                    )}

                    {/* Zone de notes complémentaires */}
                    <div className="pt-3 border-t border-slate-100 mt-3 shrink-0">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                        Précisions complémentaires / Remarques :
                      </label>
                      <textarea
                        value={analyseNotes}
                        onChange={(e) => setAnalyseNotes(e.target.value)}
                        placeholder="Recommandations pré-analytiques ou contexte clinique..."
                        rows={2}
                        className="w-full bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-1.5 text-xs text-slate-700 outline-none resize-none transition-all border border-transparent hover:border-slate-200"
                        title="Ajouter des remarques complémentaires"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {docFooterImage ? (
                <div className="w-full shrink-0 mt-auto m-0 p-0 leading-none overflow-hidden doc-footer-container" data-doc-footer="true" style={{ paddingBottom: "8px" }}>
                  <img
                    src={docFooterImage}
                    alt="Pied de page"
                    className="w-full h-auto block doc-footer-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-t border-slate-300 pt-2 pb-3 text-center text-[11px] font-bold text-black mt-auto font-mono px-6 shrink-0 doc-footer-container" data-doc-footer="true" style={{ color: "#000000", paddingBottom: "10px" }}>
                  <p className="whitespace-pre-line leading-relaxed text-black font-bold" style={{ color: "#000000" }}>{docFooter}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 4. ORIENTATION & CERTIFICAT MEDICAL MODE PREVIEW */}
      {(isOrientationMode || isCertificatMode) && (
        <div className="w-full flex flex-col items-center">
          {renderTopBarActions(false)}

          <div className="w-full bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-inner p-1.5 sm:p-2.5 min-h-[500px] flex items-start justify-center overflow-auto custom-scrollbar h-[calc(100vh-90px)]">
            <div
              id="printable-orientation"
              className={`text-slate-900 flex flex-col ${getDocDimensions()} bg-white shadow-2xl overflow-hidden border border-slate-200 font-sans p-0 self-start rounded-md transition-all duration-200`}
              style={{ display: "flex", flexDirection: "column", boxSizing: "border-box" }}
            >
              {/* Header Image or Custom Header */}
              {docHeaderImage ? (
                <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
                  <img
                    src={docHeaderImage}
                    alt="En-tête"
                    className="w-full h-auto block doc-header-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-b-2 border-slate-100 pb-3 mb-2 text-center pt-6 px-6 shrink-0">
                  <h1 className="text-lg font-black uppercase tracking-wider text-rose-700">{docHeader}</h1>
                  <p className="text-xs text-slate-500 font-bold">{docSubHeader}</p>
                </div>
              )}

              <div className="flex-1 flex flex-col px-6 sm:px-8 py-5" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%", boxSizing: "border-box" }}>
                <div className="flex justify-between items-start text-xs border-b border-dashed border-slate-200 pb-3 mb-6 text-black font-mono" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", width: "100%", boxSizing: "border-box", color: "#000000" }}>
                  <div className="space-y-1.5 flex-1 max-w-[70%]" style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, maxWidth: "70%", boxSizing: "border-box" }}>
                    <div className="flex items-center gap-1.5 flex-wrap" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Patient :</strong>{" "}
                      <input
                        type="text"
                        dir="auto"
                        value={customPatientName}
                        onChange={(e) => setCustomPatientName(e.target.value)}
                        placeholder="Nom & Prénom"
                        className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-left !text-left"
                        style={{
                          textAlign: "left",
                          width: customPatientName ? `${Math.max(12, customPatientName.length + 1)}ch` : "14ch",
                          maxWidth: "280px",
                          color: "#000000",
                        }}
                        title="Modifier le nom du patient"
                      />
                    </div>
                    <div className="flex items-center gap-1.5" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Âge :</strong>{" "}
                      {renderEditableAge()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center justify-end gap-1" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "4px" }}>
                    <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Date :</strong>{" "}
                    <input
                      type="text"
                      value={customDocDate}
                      onChange={(e) => setCustomDocDate(e.target.value)}
                      placeholder="JJ/MM/AAAA"
                      className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-[5.5rem] text-center font-mono"
                      style={{ width: "5.5rem", textAlign: "center", color: "#000000" }}
                      title="Modifier la date"
                    />
                  </div>
                </div>

                <div className="flex-1 min-h-0 px-2 my-1 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, width: "100%", boxSizing: "border-box" }}>
                  {isOrientationMode ? (
                    <input
                      type="text"
                      dir="auto"
                      value={orientationTitle}
                      onChange={(e) => setOrientationTitle(e.target.value)}
                      placeholder="Lettre d'Orientation"
                      className="w-full text-center text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-2 mb-3 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-rose-400 rounded outline-none transition-all shrink-0 doc-title"
                      style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                      title="Modifier le titre"
                    />
                  ) : isCertificatMode ? (
                    <input
                      type="text"
                      dir="auto"
                      value={certificatTitle}
                      onChange={(e) => setCertificatTitle(e.target.value)}
                      placeholder="Certificat Médical"
                      className="w-full text-center text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-2 mb-3 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-rose-400 rounded outline-none transition-all shrink-0 doc-title"
                      style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                      title="Modifier le titre"
                    />
                  ) : null}

                  <div className="flex-1 min-h-0 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, width: "100%" }}>
                    <textarea
                      dir="auto"
                      value={isOrientationMode ? orientationContent : certificatContent}
                      onChange={(e) => {
                        if (isOrientationMode) setOrientationContent(e.target.value);
                        else setCertificatContent(e.target.value);
                      }}
                      placeholder="Saisissez ou modifiez directement le contenu du document médical ici..."
                      className="w-full flex-1 min-h-0 bg-transparent hover:bg-slate-50/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-2 text-xs leading-relaxed text-slate-800 font-medium outline-none resize-none transition-all whitespace-pre-line border border-transparent hover:border-slate-200 focus:border-blue-300"
                      title="Cliquez pour modifier directement le contenu du document"
                    />
                  </div>
                </div>


              </div>

              {docFooterImage ? (
                <div className="w-full shrink-0 mt-auto m-0 p-0 leading-none overflow-hidden doc-footer-container" data-doc-footer="true" style={{ paddingBottom: "8px" }}>
                  <img
                    src={docFooterImage}
                    alt="Pied de page"
                    className="w-full h-auto block doc-footer-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-t border-slate-300 pt-2 pb-3 text-center text-[11px] font-bold text-black mt-auto font-mono px-6 shrink-0 doc-footer-container" data-doc-footer="true" style={{ color: "#000000", paddingBottom: "10px" }}>
                  <p className="whitespace-pre-line leading-relaxed text-black font-bold" style={{ color: "#000000" }}>{docFooter}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. JUSTIFICATION D'ABSENCE & ARRÊT DE TRAVAIL PREVIEW */}
      {isAbsenceMode && (
        <div className="w-full flex flex-col items-center">
          {renderTopBarActions(false)}

          <div className="w-full bg-slate-100/80 rounded-2xl border border-slate-200/80 shadow-inner p-1.5 sm:p-2.5 min-h-[500px] flex items-start justify-center overflow-auto custom-scrollbar h-[calc(100vh-90px)]">
            <div
              id="printable-absence"
              className={`text-slate-900 flex flex-col ${getDocDimensions()} bg-white shadow-2xl overflow-hidden border border-slate-200 font-sans p-0 self-start rounded-md transition-all duration-200`}
              style={{ display: "flex", flexDirection: "column", boxSizing: "border-box" }}
            >
              {/* Header Image or Custom Header */}
              {docHeaderImage ? (
                <div className="w-full shrink-0 doc-header-container m-0 p-0 leading-none overflow-hidden">
                  <img
                    src={docHeaderImage}
                    alt="En-tête"
                    className="w-full h-auto block doc-header-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-b-2 border-slate-100 pb-3 mb-2 text-center pt-6 px-6 shrink-0">
                  <h1 className="text-lg font-black uppercase tracking-wider text-rose-700">{docHeader}</h1>
                  <p className="text-xs text-slate-500 font-bold">{docSubHeader}</p>
                </div>
              )}

              <div className="flex-1 flex flex-col px-6 sm:px-8 py-5" style={{ display: "flex", flexDirection: "column", flex: 1, width: "100%", boxSizing: "border-box" }}>
                <div className="flex justify-between items-start text-xs border-b border-dashed border-slate-200 pb-3 mb-6 text-black font-mono" style={{ display: "flex", flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", width: "100%", boxSizing: "border-box", color: "#000000" }}>
                  <div className="space-y-1.5 flex-1 max-w-[70%]" style={{ display: "flex", flexDirection: "column", gap: "6px", flex: 1, maxWidth: "70%", boxSizing: "border-box" }}>
                    <div className="flex items-center gap-1.5 flex-wrap" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Patient :</strong>{" "}
                      <input
                        type="text"
                        dir="auto"
                        value={customPatientName}
                        onChange={(e) => setCustomPatientName(e.target.value)}
                        placeholder="Nom & Prénom"
                        className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1.5 py-0.5 outline-none transition-all text-left !text-left"
                        style={{
                          textAlign: "left",
                          width: customPatientName ? `${Math.max(12, customPatientName.length + 1)}ch` : "14ch",
                          maxWidth: "280px",
                          color: "#000000",
                        }}
                        title="Modifier le nom du patient"
                      />
                    </div>
                    <div className="flex items-center gap-1.5" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Âge :</strong>{" "}
                      {renderEditableAge()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex items-center justify-end gap-1" style={{ display: "flex", alignItems: "center", justifyContent: "flex-end", gap: "4px" }}>
                    <strong className="text-black font-bold shrink-0" style={{ color: "#000000" }}>Date :</strong>{" "}
                    <input
                      type="text"
                      value={customDocDate}
                      onChange={(e) => setCustomDocDate(e.target.value)}
                      placeholder="JJ/MM/AAAA"
                      className="font-bold text-black bg-transparent hover:bg-slate-100/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded px-1 py-0.5 outline-none transition-all w-[5.5rem] text-center font-mono"
                      style={{ width: "5.5rem", textAlign: "center", color: "#000000" }}
                      title="Modifier la date"
                    />
                  </div>
                </div>

                <div className="flex-1 min-h-0 px-2 my-1 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, width: "100%", boxSizing: "border-box" }}>
                  {!absenceType ? (
                    <div className="h-full min-h-[4cm] flex flex-col items-center justify-center text-slate-400 italic text-center py-8 px-4 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                      <p className="font-bold text-xs text-slate-500 mb-1">Aucun type de document sélectionné</p>
                      <p className="text-[11px] text-slate-400">Veuillez choisir entre « Arrêt de travail » ou « Justification » dans le panneau de gauche pour charger le document.</p>
                    </div>
                  ) : (
                    <>
                      <input
                        type="text"
                        dir="auto"
                        value={absenceTitle || (absenceType === "justification" ? "Justification d'absence" : "Arrêt de Travail")}
                        onChange={(e) => setAbsenceTitle(e.target.value)}
                        placeholder={absenceType === "justification" ? "Justification d'absence" : "Arrêt de Travail"}
                        className="w-full text-center text-sm font-black uppercase tracking-widest text-[#BA2343] border-b border-rose-200 pb-2 mb-3 bg-transparent hover:bg-slate-50 focus:bg-white focus:ring-1 focus:ring-rose-400 rounded outline-none transition-all shrink-0 doc-title"
                        style={{ color: "#BA2343", borderBottomColor: "#fecdd3" }}
                        title="Modifier le titre"
                      />
                      <div className="flex-1 min-h-0 flex flex-col" style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0, width: "100%" }}>
                        <textarea
                          dir="auto"
                          value={absenceContent}
                          onChange={(e) => setAbsenceContent(e.target.value)}
                          placeholder="Saisissez ou modifiez directement le contenu du document médical ici..."
                          className="w-full flex-1 min-h-0 bg-transparent hover:bg-slate-50/80 focus:bg-white focus:ring-1 focus:ring-blue-500 rounded p-2 text-xs leading-relaxed text-slate-800 font-medium outline-none resize-none transition-all whitespace-pre-line border border-transparent hover:border-slate-200 focus:border-blue-300"
                          title="Cliquez pour modifier directement le contenu du document"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {docFooterImage ? (
                <div className="w-full shrink-0 mt-auto m-0 p-0 leading-none overflow-hidden doc-footer-container" data-doc-footer="true" style={{ paddingBottom: "8px" }}>
                  <img
                    src={docFooterImage}
                    alt="Pied de page"
                    className="w-full h-auto block doc-footer-img"
                    style={{ width: "100%", minWidth: "100%", maxWidth: "100%", display: "block", margin: 0, padding: 0 }}
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="border-t border-slate-300 pt-2 pb-3 text-center text-[11px] font-bold text-black mt-auto font-mono px-6 shrink-0 doc-footer-container" data-doc-footer="true" style={{ color: "#000000", paddingBottom: "10px" }}>
                  <p className="whitespace-pre-line leading-relaxed text-black font-bold" style={{ color: "#000000", fontFamily: "Arial, sans-serif", fontSize: "13px" }}>{docFooter}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Aperçu PDF Natif (Style Google Chrome avec barre d'outils complète) */}
      {pdfData && typeof document !== "undefined" && createPortal(
        <div
          className="fixed inset-0 z-[999999] w-screen h-screen bg-[#323639] flex flex-col m-0 p-0 overflow-hidden select-none"
          dir="ltr"
        >
          {/* Boutons flottants discrets en haut à droite */}
          <div className="absolute top-2.5 right-4 z-50 flex items-center gap-2 pointer-events-auto">
            {/* Bouton Lancer l'impression directe (A5 silencieuse) */}
            <button
              type="button"
              onClick={() => {
                if (isPrescriptionMode) {
                  saveCurrentPrescription(false);
                }
                const elementId = getCurrentElementId();
                printElement(elementId, {
                  format: paperFormat,
                  orientation: paperOrientation,
                  title: getDocumentTitle(),
                  silent: true,
                });
                if (setSuccessToast) {
                  setSuccessToast({
                    show: true,
                    message: "Impression directe A5 envoyée à l'imprimante par défaut",
                    type: "success",
                  });
                }
              }}
              className="px-3 py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-lg text-xs font-black shadow-xl border border-emerald-400/40 backdrop-blur-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Lancer l'impression directe A5 sans ouvrir la boîte de dialogue"
            >
              <Zap size={14} className="text-amber-300 fill-amber-300" />
              <span>Lancer l'impression</span>
            </button>

            {/* Bouton Imprimer */}
            <button
              type="button"
              onClick={() => {
                const pdfIframe = (document.getElementById("pdf-preview-embed-iframe") ||
                  document.querySelector('iframe[title="Aperçu PDF"]')) as HTMLIFrameElement;
                if (pdfIframe?.contentWindow) {
                  try {
                    pdfIframe.contentWindow.focus();
                    pdfIframe.contentWindow.print();
                    return;
                  } catch (e) {
                    console.log("PDF iframe print fallback:", e);
                  }
                }
                const elementId = getCurrentElementId();
                printElement(elementId, {
                  format: paperFormat,
                  orientation: paperOrientation,
                  title: getDocumentTitle(),
                  silent: false,
                });
              }}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg text-xs font-black shadow-xl border border-blue-400/40 backdrop-blur-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Imprimer (choisir l'imprimante, copies, paramètres)"
            >
              <Printer size={14} />
              <span>Imprimer</span>
            </button>

            <button
              type="button"
              onClick={() => setPdfData(null)}
              className="px-3 py-1.5 bg-rose-600/90 hover:bg-rose-500 text-white rounded-lg text-xs font-black shadow-xl border border-rose-400/50 backdrop-blur-md flex items-center gap-1.5 transition-all cursor-pointer active:scale-95"
              title="Fermer l'aperçu (Échap)"
            >
              <X size={14} />
              <span>Fermer (Échap)</span>
            </button>
          </div>

          {/* Visionneuse PDF Native Google Chrome avec barre d'outils, zoom, impression et miniatures */}
          <div className="flex-1 w-full h-full bg-[#323639] overflow-hidden relative">
            <iframe
              id="pdf-preview-embed-iframe"
              src={`${pdfData.url}#toolbar=1&navpanes=1`}
              title={pdfData.filename || "Aperçu PDF"}
              className="w-full h-full border-0 block"
            />
          </div>
        </div>,
        document.body
      )}

    </div>
  );
};
