import React, { useState } from "react";
import { motion } from "motion/react";
import { Stethoscope, ChevronLeft } from "lucide-react";
import { PersonInChairIcon } from "./DossierHelpers";
import { Patient } from "../../types";
import { getTranslation } from "../../lib/translations";
import { useAuth } from "../../context/AuthContext";
import { getVisibleDoctorOptions, matchesDoctorFilter } from "../../logic";

export interface DossierWaitingConfirmationProps {
  isWaitingConfirmOpen: boolean;
  setIsWaitingConfirmOpen: (val: boolean) => void;
  patient: Patient;
  onStatusUpdate?: (status: "waiting" | "called" | "finished", doctor?: string) => void;
  lang: string;
}

export const DossierWaitingConfirmation: React.FC<DossierWaitingConfirmationProps> = ({
  isWaitingConfirmOpen,
  setIsWaitingConfirmOpen,
  patient,
  onStatusUpdate,
  lang,
}) => {
  const { registeredDoctors, publicDoctors, currentDoctor } = useAuth();
  const [showDoctorPicker, setShowDoctorPicker] = useState(false);

  if (!isWaitingConfirmOpen) return null;

  const translation = getTranslation(lang as any);
  const t = translation.app;
  const common = translation.common;

  const isAlreadyWaiting = patient.status === "waiting" || patient.status === "called";
  const doctorOptions = getVisibleDoctorOptions(registeredDoctors, publicDoctors);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="relative flex flex-col items-center text-center space-y-3 px-6 py-8 justify-center min-h-[300px] border-b border-white/10 pb-10"
    >
      <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center border border-white/20 mb-2">
        <PersonInChairIcon size={32} className="text-indigo-400" />
      </div>

      <div className="space-y-2 w-full">
        {!isAlreadyWaiting ? (
          <>
            <h3 className="text-xl font-black uppercase tracking-widest text-indigo-400">
              {showDoctorPicker ? "Choisir le médecin" : t.confirmTitle}
            </h3>

            <p className="text-lg font-bold text-white leading-relaxed px-2">
              {showDoctorPicker
                ? "Sélectionnez le médecin qui recevra ce patient :"
                : t.waitConfirmQuestion}
            </p>
          </>
        ) : (
          <div className="pt-4" />
        )}

        <div className="space-y-3 pt-6 border-t border-white/10">
          {!isAlreadyWaiting ? (
            showDoctorPicker && doctorOptions.length > 0 ? (
              <div className="space-y-2">
                {doctorOptions.map((doc) => {
                  const isAssigned = matchesDoctorFilter(patient.doctor, doc.name);
                  const isCurrent = matchesDoctorFilter(currentDoctor?.name, doc.name);
                  return (
                    <button
                      key={doc.id || doc.name}
                      type="button"
                      onClick={() => {
                        onStatusUpdate?.("waiting", doc.name);
                        setShowDoctorPicker(false);
                        setIsWaitingConfirmOpen(false);
                      }}
                      className="w-full bg-indigo-600/90 hover:bg-indigo-600 text-white font-bold py-3 px-4 rounded-2xl shadow-lg active:scale-95 transition-all text-xs border border-white/20 flex items-center justify-between gap-2 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Stethoscope size={15} className="shrink-0 text-indigo-200" />
                        <span className="truncate">{doc.name}</span>
                      </span>
                      {(isAssigned || isCurrent) && (
                        <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-white/20 text-white shrink-0">
                          {isAssigned ? "Assigné" : "Actuel"}
                        </span>
                      )}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setShowDoctorPicker(false)}
                  className="w-full bg-white/10 text-white border border-white/20 font-bold py-3 rounded-2xl hover:bg-white/20 transition-all text-[10px] uppercase tracking-widest flex items-center justify-center gap-1 cursor-pointer"
                >
                  <ChevronLeft size={14} />
                  <span>Retour</span>
                </button>
              </div>
            ) : (
              <>
                <button
                  onClick={() => {
                    if (doctorOptions.length > 0) {
                      setShowDoctorPicker(true);
                    } else {
                      onStatusUpdate?.("waiting");
                      setIsWaitingConfirmOpen(false);
                    }
                  }}
                  className="w-full bg-indigo-600 text-white font-black py-4 rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-xs border border-white/20 cursor-pointer"
                >
                  {t.yesConfirm}
                </button>
                <button
                  onClick={() => {
                    setShowDoctorPicker(false);
                    setIsWaitingConfirmOpen(false);
                  }}
                  className="w-full bg-white/10 text-white border border-white/20 font-bold py-3 rounded-2xl hover:bg-white/20 transition-all text-[10px] uppercase tracking-widest cursor-pointer"
                >
                  {common.cancel}
                </button>
              </>
            )
          ) : (
            <button
              onClick={() => setIsWaitingConfirmOpen(false)}
              className="w-full bg-indigo-600 text-white font-black py-4 px-6 rounded-2xl shadow-xl hover:bg-indigo-700 active:scale-95 transition-all uppercase tracking-widest text-sm border border-white/20 leading-tight cursor-pointer"
            >
              {t.alreadyInWaiting}
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
};
