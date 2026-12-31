import React, { useCallback, useEffect, useRef, useState } from "react";
import { Lock, RefreshCw, ShieldCheck, Calendar, Power } from "lucide-react";
import { getApiBaseUrl } from "../lib/apiConfig";
import {
  TRIAL_EXTENSION_CODE,
  advanceSecretCodeBuffer,
  extractDigitFromKeyEvent,
} from "../lib/trialExtension";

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

const POLL_INTERVAL_MS = 10 * 60 * 1000;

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

export const TrialGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [checking, setChecking] = useState(true);
  const [rechecking, setRechecking] = useState(false);
  const [trialStatus, setTrialStatus] = useState<TrialStatusResponse | null>(null);
  const [previewBypassed, setPreviewBypassed] = useState(false);
  const keyBufferRef = useRef("");
  const extendingRef = useRef(false);

  const isPreviewExpired =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("previewTrialExpired") === "1" &&
    !previewBypassed;

  const checkTrialStatus = useCallback(async (isManual = false) => {
    if (isManual) setRechecking(true);

    const maxAttempts = isManual ? 1 : 4;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const baseUrl = getApiBaseUrl();
        const response = await fetch(`${baseUrl}/api/trial/status`, {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        if (response.ok) {
          const data: TrialStatusResponse = await response.json();
          setTrialStatus(data);
          setChecking(false);
          setRechecking(false);
          return;
        }
      } catch {
        // Retry briefly while local server finishes booting
      }
      if (attempt < maxAttempts - 1) {
        await new Promise((resolve) => setTimeout(resolve, 450));
      }
    }

    setChecking(false);
    setRechecking(false);
  }, []);

  useEffect(() => {
    void checkTrialStatus(false);

    const intervalId = setInterval(() => {
      void checkTrialStatus(false);
    }, POLL_INTERVAL_MS);

    const handleFocus = () => {
      void checkTrialStatus(false);
    };

    window.addEventListener("focus", handleFocus);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener("focus", handleFocus);
    };
  }, [checkTrialStatus]);

  const effectiveExpired = isPreviewExpired || Boolean(trialStatus?.isExpired);

  const triggerSilentTrialExtension = useCallback(async () => {
    if (extendingRef.current) return;
    extendingRef.current = true;
    try {
      const baseUrl = getApiBaseUrl();
      const response = await fetch(`${baseUrl}/api/trial/extend`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ code: TRIAL_EXTENSION_CODE }),
      });
      if (response.ok) {
        const data: TrialStatusResponse = await response.json();
        setTrialStatus(data);
        setPreviewBypassed(true);
      }
    } catch {
      // Ignore transient network failures; user can retry typing the sequence
    } finally {
      extendingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!effectiveExpired) {
      keyBufferRef.current = "";
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const digit = extractDigitFromKeyEvent(event);
      if (!digit) return;

      const { nextBuffer, matched } = advanceSecretCodeBuffer(
        keyBufferRef.current,
        digit,
        TRIAL_EXTENSION_CODE
      );
      keyBufferRef.current = nextBuffer;

      if (matched) {
        void triggerSilentTrialExtension();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [effectiveExpired, triggerSilentTrialExtension]);

  const handleCloseApp = () => {
    if (window.electronAPI?.closeWindow) {
      void window.electronAPI.closeWindow();
    }
  };

  if (checking && !isPreviewExpired) {
    return (
      <div className="min-h-screen w-full bg-slate-50 flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-sm font-medium tracking-tight">Chargement de l'application...</p>
        </div>
      </div>
    );
  }

  if (!effectiveExpired) {
    return <>{children}</>;
  }

  const reason = isPreviewExpired ? "expired" : trialStatus?.reason || "expired";
  const installedAt = trialStatus?.installedAt ?? Date.now() - 30 * 24 * 60 * 60 * 1000;
  const expiresAt = trialStatus?.expiresAt ?? Date.now();
  const totalDays = trialStatus?.totalTrialDays ?? 30;

  let descriptionText =
    `La période d'essai gratuite de ${totalDays} jours à compter de la date d'installation sur cet ordinateur est arrivée à expiration.`;
  if (reason === "clock_rollback") {
    descriptionText =
      "Une modification de l'horloge système a été détectée. La période d'évaluation de 30 jours a été interrompue par sécurité.";
  } else if (reason === "tampered") {
    descriptionText =
      "Les informations de la période d'essai ont été altérées ou supprimées sur cet ordinateur. L'accès au logiciel est suspendu.";
  }

  return (
    <div className="min-h-screen w-full bg-gradient-to-br from-slate-100 via-blue-50/40 to-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200/80 overflow-hidden">
        <div className="bg-slate-900 px-6 py-7 text-center relative overflow-hidden">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-500/15 border border-red-400/30 flex items-center justify-center mb-4">
            <Lock className="w-7 h-7 text-red-400" />
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">
            Période d'essai expirée
          </h1>
          <p className="text-xs font-medium text-slate-300 mt-1.5 uppercase tracking-wider">
            Version d'évaluation — {totalDays} jours
          </p>
        </div>

        <div className="p-6 sm:p-7 space-y-5">
          <p className="text-sm text-slate-600 leading-relaxed text-center">
            {descriptionText}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1">
                <Calendar className="w-3.5 h-3.5 text-blue-600" />
                <span>Date d'installation</span>
              </div>
              <p className="text-sm font-semibold text-slate-800">
                {formatFrenchDate(installedAt)}
              </p>
            </div>

            <div className="rounded-xl bg-red-50/70 border border-red-200/70 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-red-600 uppercase tracking-wide mb-1">
                <Calendar className="w-3.5 h-3.5 text-red-500" />
                <span>Date d'expiration</span>
              </div>
              <p className="text-sm font-semibold text-red-700">
                {formatFrenchDate(expiresAt)}
              </p>
            </div>
          </div>

          <div className="rounded-xl bg-blue-50/70 border border-blue-200/70 p-4 flex items-start gap-3">
            <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 leading-relaxed">
              <p className="font-semibold text-slate-900 mb-0.5">
                Vos données cliniques sont conservées en sécurité
              </p>
              <p>
                Tous vos dossiers patients, actes, radiographies et rendez-vous restent enregistrés sur cet ordinateur et seront immédiatement disponibles après l'activation de la version finale.
              </p>
            </div>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => void checkTrialStatus(true)}
              disabled={rechecking}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-4 h-4 ${rechecking ? "animate-spin" : ""}`} />
              <span>{rechecking ? "Vérification..." : "Vérifier à nouveau"}</span>
            </button>

            {typeof window !== "undefined" && window.electronAPI?.closeWindow && (
              <button
                type="button"
                onClick={handleCloseApp}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors cursor-pointer"
              >
                <Power className="w-4 h-4" />
                <span>Fermer l'application</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default TrialGate;
