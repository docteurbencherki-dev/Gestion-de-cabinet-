import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Phone,
  Clock,
  MapPin,
  ClipboardList,
  ExternalLink,
  ShieldAlert,
  Info,
  X,
} from "lucide-react";
import { Patient } from "../../types";
import { COMMON_DISEASES } from "../../constants";
import { getTranslation, getDiseaseName, getDiseaseInstructions } from "../../lib/translations";
import { DossierGenderPalette, getDossierGenderPalette } from "../../context/SettingsContext";
import standardMaleAvatar from "../../assets/images/standard_male_avatar_1796294994217.jpg";
import standardFemaleAvatar from "../../assets/images/standard_female_avatar_1796294993833.jpg";

export interface PatientBioCardProps {
  localPatient: Patient;
  customization: {
    nameFormat: "full" | "split";
    birthFormat: "full" | "short" | "year";
    showAddress?: boolean;
    showMedicalAlerts?: boolean;
  };
  currentPatient: Patient;
  lang: string;
  showMedicalBanner: boolean;
  diseaseList: any[];
  appointmentCountdown: { days: number; hours: number } | null;
  firstVisit: Date | null;
  lastVisit: Date | null;
  getDaysAgo: (date: Date) => string;
  onOpenMedicalBanner?: (diseaseName?: string) => void;
  onOpenDiseasesTable?: () => void;
  role?: "doctor" | "nurse" | string;
  genderPalette?: DossierGenderPalette;
}

export const PatientBioCard: React.FC<PatientBioCardProps> = ({
  localPatient,
  customization,
  currentPatient,
  lang,
  showMedicalBanner,
  diseaseList,
  appointmentCountdown,
  firstVisit,
  lastVisit,
  getDaysAgo,
  onOpenMedicalBanner,
  onOpenDiseasesTable,
  role,
  genderPalette: propGenderPalette,
}) => {
  const [expandedDiseaseId, setExpandedDiseaseId] = useState<string | null>(null);
  const [showGeneralInfoHover, setShowGeneralInfoHover] = useState<boolean>(false);

  const translation = getTranslation(lang as any);
  const t = translation.app;
  const odf = translation.odf;

  const isFemale = (() => {
    const g = String(currentPatient?.gender || localPatient?.gender || '').toLowerCase();
    return g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f' || g === 'أنثى';
  })();

  const genderPalette = propGenderPalette || getDossierGenderPalette('blue', isFemale);

  const { hasGeneralInfo, generalInfoText } = (() => {
    const rawInfo = (
      (typeof currentPatient?.information === "string" ? currentPatient.information : "") ||
      (typeof (currentPatient as any)?.general_info === "string" ? (currentPatient as any).general_info : "")
    );
    const cleaned = rawInfo.replace(/<[^>]*>/g, "").trim();
    const isPlaceholder =
      !cleaned ||
      cleaned.toLowerCase() === "null" ||
      cleaned.toLowerCase() === "undefined" ||
      cleaned.toLowerCase() === "néant" ||
      cleaned.toLowerCase() === "neant" ||
      cleaned.toLowerCase() === "aucun" ||
      cleaned.toLowerCase() === "aucune" ||
      cleaned.toLowerCase() === "none" ||
      cleaned.toLowerCase() === "rien" ||
      cleaned.toLowerCase() === "{}" ||
      cleaned.toLowerCase() === "[]" ||
      cleaned === "-" ||
      cleaned === "--" ||
      cleaned === "/" ||
      cleaned === ".";
    const canSeeGeneralInfo = role !== "nurse";
    return {
      hasGeneralInfo: canSeeGeneralInfo && !isPlaceholder,
      generalInfoText: canSeeGeneralInfo && !isPlaceholder ? cleaned : "",
    };
  })();

  return (
    <div className="relative flex flex-col items-center w-full max-w-full min-w-0 space-y-4 px-0.5 sm:px-1">
      <div
        onMouseEnter={() => {
          if (hasGeneralInfo) setShowGeneralInfoHover(true);
        }}
        onMouseLeave={() => setShowGeneralInfoHover(false)}
        className="relative flex items-center justify-center shrink-0"
      >
        <div
          className={`w-20 h-20 ${
            hasGeneralInfo
              ? "bg-gradient-to-b from-yellow-300 to-amber-400 border-yellow-400 border-2 shadow-md shadow-yellow-400/30 ring-2 ring-yellow-300/60"
              : genderPalette.bioAvatarClass
          } rounded-[2rem] flex items-center justify-center shrink-0 transition-all duration-300 relative overflow-hidden group/avatar shadow-xs select-none`}
        >
          <img
            src={
              localPatient.photo_url ||
              currentPatient.photo_url ||
              (isFemale ? standardFemaleAvatar : standardMaleAvatar)
            }
            className={`w-full h-full object-cover select-none pointer-events-none ${
              localPatient.photo_url || currentPatient.photo_url ? "" : "scale-[1.12]"
            }`}
            alt={currentPatient.full_name || "Profile"}
            referrerPolicy="no-referrer"
          />
        </div>
        <span
          className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-full ${genderPalette.genderBadgeClass} flex items-center justify-center text-[11px] font-black leading-none select-none pointer-events-none z-10`}
          title={isFemale ? (lang === "ar" ? "أنثى" : lang === "en" ? "Female" : "Femme") : (lang === "ar" ? "ذكر" : lang === "en" ? "Male" : "Homme")}
        >
          {isFemale ? "♀" : "♂"}
        </span>

        <AnimatePresence>
          {hasGeneralInfo && showGeneralInfoHover && (
            <motion.div
              key="avatar-general-info-hover"
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6, scale: 0.95 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
              dir={lang === "ar" ? "rtl" : "ltr"}
              className={`absolute left-1/2 -translate-x-1/2 top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-2.5rem)] bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-2xl shadow-2xl p-3 z-[9999] ${lang === "ar" ? "text-right" : "text-left"} flex flex-col gap-2 ring-1 ring-black/40 pointer-events-none`}
            >
              <div className="px-1 py-0.5 border-b border-white/10 flex items-center gap-2">
                <Info size={14} className="text-yellow-400 shrink-0" />
                <span className="text-[11px] font-black uppercase tracking-wider text-yellow-300">
                  {t.generalInformation}
                </span>
              </div>
              <div className="py-0.5 text-xs">
                <div className="p-3 bg-white/5 border border-white/10 rounded-xl max-h-52 overflow-y-auto">
                  <p className="text-white/95 font-medium text-xs leading-relaxed whitespace-pre-wrap break-words">
                    {generalInfoText}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Ligne de séparation au-dessus du nom du patient */}
      <div className="w-full pt-3 border-t border-slate-100 space-y-4">
        <div className="space-y-1 w-full text-center">
          <div className="flex items-center justify-center gap-2 flex-wrap">
            <h2 className="text-lg sm:text-xl font-black tracking-tight leading-snug text-slate-900 break-words capitalize">
              {customization.nameFormat === "split" &&
              currentPatient.firstName &&
              currentPatient.lastName
                ? `${currentPatient.firstName} ${currentPatient.lastName}`
                : currentPatient.full_name}
            </h2>
          </div>
        </div>

        <div className={`space-y-2 pt-3 border-t border-slate-100 w-full ${lang === "ar" ? "text-right" : "text-left"} px-1`}>
          {/* Phone */}
          {(() => {
            const rawPhone = currentPatient.phone?.trim();
            const hasPhone = Boolean(
              rawPhone &&
              rawPhone !== "---" &&
              rawPhone !== "null" &&
              rawPhone !== "undefined" &&
              rawPhone !== ""
            );

            const formattedPhone = (() => {
              if (!hasPhone || !rawPhone) return "";
              const digits = rawPhone.replace(/\D/g, "");
              if (digits.length === 10) {
                return `${digits.slice(0, 4)} ${digits.slice(4, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)}`;
              }
              if (digits.length === 9 && digits.startsWith("0")) {
                return `${digits.slice(0, 3)} ${digits.slice(3, 5)} ${digits.slice(5, 7)} ${digits.slice(7, 9)}`;
              }
              if (digits.length === 12 && digits.startsWith("213")) {
                return `+213 ${digits.slice(3, 6)} ${digits.slice(6, 8)} ${digits.slice(8, 10)} ${digits.slice(10, 12)}`;
              }
              return rawPhone;
            })();

            return (
              <div className="w-full flex items-center gap-2.5 py-1 text-slate-700 text-xs font-bold">
                <div className={`w-6 h-6 rounded-lg ${genderPalette.bioIconWrapClass} flex items-center justify-center shrink-0`}>
                  <Phone size={13} className="shrink-0" />
                </div>
                {hasPhone && formattedPhone && (
                  <span className="truncate font-stylish-phone" dir="ltr">{formattedPhone}</span>
                )}
              </div>
            );
          })()}

          {/* Age */}
          {(() => {
            const rawAge = currentPatient.age !== undefined && currentPatient.age !== null ? String(currentPatient.age).trim() : "";
            const numAge = Number(rawAge);
            const hasValidAge = rawAge !== "" && rawAge !== "---" && rawAge !== "null" && !isNaN(numAge) && numAge > 0;

            return (
              <div className="w-full flex items-center gap-2.5 py-1 text-slate-700 text-xs font-bold">
                <div className={`w-6 h-6 rounded-lg ${genderPalette.bioIconWrapClass} flex items-center justify-center shrink-0`}>
                  <Clock size={13} className="shrink-0" />
                </div>
                {hasValidAge && (
                  <span className="truncate">
                    {lang === 'ar' ? `${numAge} سنة` : (lang === 'en' ? `${numAge} yrs` : `${numAge} ans`)}
                  </span>
                )}
              </div>
            );
          })()}

          {/* Address (only shown when written) */}
          {(() => {
            const rawAddress = currentPatient.address?.trim();
            const hasAddress = Boolean(
              rawAddress &&
              rawAddress !== "---" &&
              rawAddress !== "null" &&
              rawAddress !== "undefined" &&
              rawAddress !== ""
            );

            if (!hasAddress || !rawAddress) return null;

            return (
              <div className="w-full flex items-center gap-2.5 py-1 text-slate-700 text-xs font-bold">
                <div className={`w-6 h-6 rounded-lg ${genderPalette.bioIconWrapClass} flex items-center justify-center shrink-0`}>
                  <MapPin size={13} className="shrink-0" />
                </div>
                <span className="truncate">{rawAddress}</span>
              </div>
            );
          })()}

          {/* Appointment Countdown */}
          {appointmentCountdown && (
            <div
              className={`flex items-center justify-between w-full px-2.5 py-1.5 rounded-xl ${genderPalette.bioCountdownBox} border group cursor-help mt-1`}
              title={odf.nextAppointment}
            >
              <div className={`text-[10px] font-black ${genderPalette.bioCountdownTitle} uppercase tracking-wider transition-colors`}>
                {odf.nextAppointment}
              </div>
              <div className="flex gap-1 items-baseline">
                {appointmentCountdown.days > 0 && (
                  <>
                    <span className={`text-sm font-black ${genderPalette.bioCountdownNum} leading-none`}>
                      {appointmentCountdown.days}
                    </span>
                    <span className={`text-[9px] font-bold ${genderPalette.bioCountdownUnit} uppercase`}>
                      {t.dayShorthand}
                    </span>
                  </>
                )}
                <span className={`text-sm font-black ${genderPalette.bioCountdownNum} leading-none ml-1`}>
                  {appointmentCountdown.hours}
                </span>
                <span className={`text-[9px] font-bold ${genderPalette.bioCountdownUnit} uppercase`}>
                  {t.hourShorthand}
                </span>
              </div>
            </div>
          )}

          {/* Première et Dernière visite (avec ligne de séparation au-dessus) */}
          {(firstVisit || lastVisit) && (
            <div className="w-full pt-2.5 border-t border-slate-100 flex flex-col gap-2">
              {firstVisit && (
                <div key="bio-first-visit" className="flex items-center justify-between gap-2 p-2.5 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200/80 transition-all text-left">
                  <span className="text-xs font-bold text-slate-600 tracking-wide shrink-0">
                    {t.firstVisit}
                  </span>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg shadow-2xs text-right whitespace-nowrap">
                    {getDaysAgo(firstVisit)}
                  </span>
                </div>
              )}
              {lastVisit && (
                <div key="bio-last-visit" className="flex items-center justify-between gap-2 p-2.5 px-3.5 rounded-xl bg-slate-50 hover:bg-slate-100/70 border border-slate-200/80 transition-all text-left">
                  <span className="text-xs font-bold text-slate-600 tracking-wide shrink-0">
                    {t.lastVisit}
                  </span>
                  <span className="text-xs font-black text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-lg shadow-2xs text-right whitespace-nowrap">
                    {getDaysAgo(lastVisit)}
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Ligne de séparation et liste des maladies si présentes */}
          {currentPatient.medicalAlerts && currentPatient.medicalAlerts.length > 0 && (
            <div className="w-full pt-3 border-t border-slate-100 space-y-2">
              <div className="space-y-1.5 w-full">
                {currentPatient.medicalAlerts.map((alert, idx) => {
                  const normalizedAlert = alert.trim().toLowerCase();
                  const disease = (
                    diseaseList && diseaseList.length > 0
                      ? diseaseList
                      : COMMON_DISEASES
                  ).find(
                    (d: any) =>
                      d &&
                      ((d.fr || "").toLowerCase().trim() === normalizedAlert ||
                        (d.ar || "").trim() === alert.trim())
                  );
                  const displayTitle = disease ? getDiseaseName(disease, lang as any) : alert;

                  return (
                    <div
                      key={idx}
                      onClick={() => onOpenMedicalBanner?.(displayTitle)}
                      className="w-full flex items-center justify-between py-1.5 px-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 shadow-2xs transition-all cursor-pointer hover:bg-rose-100 active:scale-[0.99]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldAlert size={14} className="text-rose-600 shrink-0" />
                        <span className="text-xs font-black uppercase tracking-wider text-rose-800 truncate">
                          {displayTitle}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
