import React, { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { getApiBaseUrl } from "../lib/apiConfig";

interface TrialStatusResponse {
  isExpired: boolean;
  rawExpired?: boolean;
  enforced?: boolean;
  reason?: "active" | "expired" | "clock_rollback" | "tampered";
  installedAt?: number;
  expiresAt?: number;
  lastSeenAt?: number;
  daysRemaining?: number;
  totalTrialDays?: number;
}

function formatFrenchDate(timestamp?: number): string {
  if (!timestamp || !Number.isFinite(timestamp)) return "—";
  try {
    return new Intl.DateTimeFormat("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }).format(new Date(timestamp));
  } catch {
    return "—";
  }
}

export const TrialStatusSettingsPanel: React.FC = () => {
  const [trialStatus, setTrialStatus] = useState<TrialStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTrialStatus = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/trial/status`, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`Statut HTTP ${response.status}`);
      }
      const data: TrialStatusResponse = await response.json();
      setTrialStatus(data);
    } catch {
      setError("Impossible de récupérer l'état de la période d'essai.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchTrialStatus();
  }, [fetchTrialStatus]);

  const totalDays = trialStatus?.totalTrialDays ?? 30;
  const daysRemaining = Math.max(0, trialStatus?.daysRemaining ?? 0);
  const elapsedDays = Math.max(0, Math.min(totalDays, totalDays - daysRemaining));
  const remainingPercent =
    totalDays > 0 ? Math.min(100, Math.max(0, Math.round((daysRemaining / totalDays) * 100))) : 0;

  const reason = trialStatus?.reason || "active";
  const isExpiredOrInvalid = Boolean(trialStatus?.rawExpired || trialStatus?.isExpired || reason !== "active");

  const barColorClass = isExpiredOrInvalid
    ? "bg-rose-500"
    : daysRemaining <= 5
      ? "bg-amber-500"
      : "bg-cyan-600";

  return (
    <div className="w-full space-y-5">
      {loading ? (
        <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500 bg-white border border-slate-200/90 rounded-2xl">
          <div className="w-8 h-8 rounded-full border-2 border-cyan-600 border-t-transparent animate-spin" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Vérification de la période d&apos;essai...
          </span>
        </div>
      ) : error ? (
        <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-xs font-bold text-rose-800">{error}</p>
          <button
            type="button"
            onClick={() => void fetchTrialStatus()}
            className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black uppercase tracking-wider cursor-pointer shrink-0"
          >
            Réessayer
          </button>
        </div>
      ) : (
        <>
          {/* Compteur principal des jours restants */}
          <div
            className={`rounded-2xl border p-6 space-y-4 shadow-2xs ${
              isExpiredOrInvalid
                ? "bg-rose-50/80 border-rose-200"
                : daysRemaining <= 5
                  ? "bg-amber-50/80 border-amber-200"
                  : "bg-gradient-to-br from-cyan-50/80 via-sky-50/60 to-white border-cyan-200/80"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[11px] font-black uppercase tracking-widest text-slate-500">
                    Temps restant
                  </span>
                  {trialStatus && (
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        isExpiredOrInvalid
                          ? "bg-rose-100 text-rose-800 border-rose-200"
                          : "bg-emerald-100 text-emerald-800 border-emerald-200"
                      }`}
                    >
                      {isExpiredOrInvalid ? (
                        <>
                          <Lock size={11} />
                          <span>Expirée</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 size={11} />
                          <span>Active</span>
                        </>
                      )}
                    </span>
                  )}
                </div>
                <div className="mt-1.5 flex items-baseline gap-2.5">
                    <span
                      className={`text-4xl sm:text-5xl font-black tabular-nums tracking-tight ${
                        isExpiredOrInvalid
                          ? "text-rose-700"
                          : daysRemaining <= 5
                            ? "text-amber-700"
                            : "text-slate-900"
                      }`}
                    >
                      {daysRemaining}
                    </span>
                    <span className="text-base sm:text-lg font-extrabold text-slate-700">
                      {daysRemaining > 1 ? "jours restants" : "jour restant"}
                    </span>
                  </div>
                </div>

                <div className="text-xs font-bold text-slate-600 tabular-nums">
                  {elapsedDays} {elapsedDays > 1 ? "jours écoulés" : "jour écoulé"} sur{" "}
                  {totalDays} jours
                </div>
              </div>

              <div className="w-full h-3 rounded-full bg-slate-200/80 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${barColorClass}`}
                  style={{ width: `${remainingPercent}%` }}
                />
              </div>

              {reason === "clock_rollback" && (
                <p className="text-xs font-bold text-rose-700">
                  Une modification de l&apos;horloge système a été détectée.
                </p>
              )}
              {reason === "tampered" && (
                <p className="text-xs font-bold text-rose-700">
                  Les données de suivi de la période d&apos;essai ont été modifiées.
                </p>
              )}
            </div>

            {/* Détails des dates */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  <Calendar size={14} className="text-cyan-600 shrink-0" />
                  <span>Date d&apos;installation</span>
                </div>
                <div className="text-sm font-black text-slate-800">
                  {formatFrenchDate(trialStatus?.installedAt)}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  <Calendar size={14} className="text-rose-500 shrink-0" />
                  <span>Date d&apos;expiration</span>
                </div>
                <div className="text-sm font-black text-slate-800">
                  {formatFrenchDate(trialStatus?.expiresAt)}
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200/90 p-4 shadow-2xs">
                <div className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                  <Clock size={14} className="text-indigo-600 shrink-0" />
                  <span>Durée totale</span>
                </div>
                <div className="text-sm font-black text-slate-800 tabular-nums">
                  {totalDays} jours
                </div>
              </div>
            </div>

            {/* Note informative */}
            <div className="rounded-2xl bg-blue-50/80 border border-blue-200/80 p-4 flex items-start gap-3">
              <ShieldCheck size={20} className="text-blue-600 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-700 leading-relaxed">
                <p className="font-bold text-slate-900 mb-0.5">
                  Protection des données du cabinet
                </p>
                <p>
                  Tous vos dossiers patients, actes, radiographies et rendez-vous restent enregistrés en sécurité sur cet ordinateur pendant et après la période d&apos;évaluation.
                </p>
              </div>
            </div>
        </>
      )}
    </div>
  );
};

export default TrialStatusSettingsPanel;
