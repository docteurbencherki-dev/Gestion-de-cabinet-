import React, { useMemo } from "react";
import { AlertCircle, Check, Stethoscope, UserCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  getClinicPerformingDoctorOptions,
  getDoctorColorThemeForName,
  getNormalizedDoctorIdentity,
  getVisibleDoctorOptions,
  shouldPromptPerformingDoctor,
} from "../logic";

export interface SelectedPerformingDoctor {
  doctor: string;
  doctorId?: string;
}

interface PerformingDoctorSelectorProps {
  patientDoctor?: string | null;
  patientDoctorId?: string | null;
  value: SelectedPerformingDoctor | null;
  onChange: (doc: SelectedPerformingDoctor) => void;
  lockedDoctorName?: string | null;
  role?: "doctor" | "nurse" | null;
  error?: string | null;
  label?: string;
  compact?: boolean;
  className?: string;
}

const getDoctorInitials = (name: string): string => {
  const clean = name.replace(/^dr\.?\s+/i, "").trim();
  if (!clean) return "DR";
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return clean.slice(0, 2).toUpperCase();
};

export const PerformingDoctorSelector: React.FC<PerformingDoctorSelectorProps> = ({
  patientDoctor,
  patientDoctorId,
  value,
  onChange,
  lockedDoctorName = null,
  role = "doctor",
  error = null,
  label = "Médecin ayant réalisé l'acte",
  compact = false,
  className = "",
}) => {
  const { currentDoctor, currentUser, loginRole, registeredDoctors, publicDoctors } =
    useAuth();

  const shouldShow = useMemo(
    () =>
      shouldPromptPerformingDoctor({
        patientDoctor,
        currentDoctor,
        currentUser,
        loginRole,
        registeredDoctors,
        publicDoctors,
        lockedDoctorName,
        role,
      }),
    [
      patientDoctor,
      currentDoctor,
      currentUser,
      loginRole,
      registeredDoctors,
      publicDoctors,
      lockedDoctorName,
      role,
    ]
  );

  const doctorOptions = useMemo(
    () =>
      shouldShow
        ? getClinicPerformingDoctorOptions({
            patientDoctor,
            patientDoctorId,
            currentDoctor,
            currentUser,
            loginRole,
            registeredDoctors,
            publicDoctors,
          })
        : [],
    [
      shouldShow,
      patientDoctor,
      patientDoctorId,
      currentDoctor,
      currentUser,
      loginRole,
      registeredDoctors,
      publicDoctors,
    ]
  );

  const colorList = useMemo(() => {
    const visible = getVisibleDoctorOptions(registeredDoctors, publicDoctors);
    return visible.length > 0 ? visible : doctorOptions;
  }, [registeredDoctors, publicDoctors, doctorOptions]);

  if (!shouldShow || doctorOptions.length === 0) {
    return null;
  }

  const selectedNorm = getNormalizedDoctorIdentity(value?.doctor);
  const selectedId = value?.doctorId ? String(value.doctorId).trim() : "";

  return (
    <div
      className={`rounded-2xl border-2 transition-all ${
        compact ? "p-3" : "p-4"
      } ${
        error
          ? "border-rose-400 bg-rose-50/85 ring-2 ring-rose-500/20"
          : value
          ? "border-emerald-300 bg-emerald-50/45"
          : "border-amber-300 bg-amber-50/75"
      } ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 ${
              error
                ? "bg-rose-600 text-white"
                : value
                ? "bg-emerald-600 text-white"
                : "bg-amber-600 text-white"
            }`}
          >
            <Stethoscope size={14} />
          </div>
          <span className="text-xs font-black uppercase tracking-wider text-slate-900">
            {label} <span className="text-rose-600">*</span>
          </span>
        </div>

        {patientDoctor && (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-700 bg-white/90 border border-slate-200 px-2.5 py-0.5 rounded-lg shrink-0">
            <UserCheck size={12} className="text-slate-500 shrink-0" />
            <span>Patient suivi par {patientDoctor}</span>
          </span>
        )}
      </div>

      <div
        className={`grid gap-2 ${
          doctorOptions.length <= 2
            ? "grid-cols-1 sm:grid-cols-2"
            : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
        }`}
      >
        {doctorOptions.map((doc, idx) => {
          const docNorm = getNormalizedDoctorIdentity(doc.name);
          const isSelected = Boolean(
            value &&
              ((selectedId && doc.id && selectedId === String(doc.id).trim()) ||
                (selectedNorm && docNorm === selectedNorm))
          );
          const theme = getDoctorColorThemeForName(doc.name, colorList, idx);

          return (
            <button
              key={`performing-doc-${doc.id || doc.name}-${idx}`}
              type="button"
              onClick={() =>
                onChange({
                  doctor: doc.name,
                  ...(doc.id ? { doctorId: doc.id } : {}),
                })
              }
              aria-pressed={isSelected}
              className={`w-full rounded-xl border-2 px-3 py-2.5 flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer active:scale-[0.98] ${
                isSelected ? theme.cardSelected : `${theme.cardIdle} opacity-95`
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-8 h-8 rounded-lg ${theme.iconBg} flex items-center justify-center text-[11px] font-black shrink-0 shadow-2xs`}
                >
                  {getDoctorInitials(doc.name)}
                </div>
                <div className="min-w-0">
                  <div className={`text-xs sm:text-[13px] font-black truncate ${theme.titleText}`}>
                    {doc.name}
                  </div>
                  <div className="text-[10px] font-bold text-slate-700/85 truncate">
                    {doc.isPatientDoctor
                      ? "Médecin traitant"
                      : doc.isCurrentPrincipal
                      ? "Session ouverte (Principal)"
                      : "Médecin du cabinet"}
                  </div>
                </div>
              </div>

              {isSelected && (
                <span
                  className={`w-5 h-5 rounded-full bg-white ${theme.checkText} flex items-center justify-center shrink-0 shadow-xs`}
                >
                  <Check size={12} strokeWidth={3} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mt-2 flex items-center gap-1.5 text-xs font-bold text-rose-700">
          <AlertCircle size={14} className="shrink-0" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
};

export default PerformingDoctorSelector;
