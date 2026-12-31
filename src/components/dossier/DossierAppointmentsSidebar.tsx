import React from "react";
import { motion } from "motion/react";
import { CalendarDays, Plus } from "lucide-react";
import { Appointment } from "../../types";
import { getTranslation } from "../../lib/translations";

export interface DossierAppointmentsSidebarProps {
  showAppointments: boolean;
  readOnly: boolean;
  lang: string;
  allAppointments: Appointment[];
  onOpenCalendar?: (app?: Appointment, isNew?: boolean) => void;
  shouldHideQuickActions: boolean;
}

export const DossierAppointmentsSidebar: React.FC<DossierAppointmentsSidebarProps> = ({
  showAppointments,
  readOnly,
  lang,
  allAppointments,
  onOpenCalendar,
  shouldHideQuickActions,
}) => {
  if (!showAppointments) return null;

  const t = getTranslation(lang as any).app;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`relative flex flex-col items-center text-center space-y-4 px-4 py-4 justify-start border-b border-white/10 ${
        shouldHideQuickActions ? "pb-0" : "pb-8"
      }`}
    >
      <div
        className={`relative ${
          !readOnly ? "cursor-pointer group/add active:scale-95 transition-all" : ""
        }`}
        onClick={(e) => {
          if (!readOnly) {
            e.stopPropagation();
            onOpenCalendar?.();
          }
        }}
      >
        <div className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-2xl flex items-center justify-center shrink-0 border border-white/30 group-hover/add:bg-white/30 transition-all">
          <CalendarDays size={32} className="text-emerald-400" />
        </div>
        {!readOnly && (
          <div className="absolute -top-2 -right-2 w-8 h-8 bg-emerald-500 text-white rounded-full flex items-center justify-center shadow-lg border-2 border-blue-600 group-hover/add:bg-emerald-600 transition-all">
            <Plus size={20} className="stroke-[3]" />
          </div>
        )}
      </div>

      <div className="space-y-4 w-full">
        <h3 className="text-xl font-black uppercase tracking-widest text-emerald-400">
          {t.appointmentsTitle}
        </h3>

        <div className="space-y-3 w-full">
          {allAppointments.length > 0 ? (
            allAppointments
              .sort(
                (a, b) =>
                  new Date(a.date).getTime() - new Date(b.date).getTime()
              )
              .map((app, idx) => (
                <div
                  key={`dossier-app-${app.id || "a"}-${idx}`}
                  onDoubleClick={() => onOpenCalendar?.(app, false)}
                  className="flex flex-col p-4 bg-white/10 backdrop-blur-sm rounded-2xl border border-white/20 text-left hover:bg-white/20 transition-all cursor-pointer"
                >
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-sm font-black text-white">{app.date}</span>
                    <span className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                      {app.time}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[10px] font-bold text-white/60 uppercase truncate">
                      {app.reason || t.appointmentDefaultReason}
                    </p>
                    {app.status === "confirmed" && (
                      <span className="px-1.5 py-0.5 bg-emerald-500 text-white rounded-lg text-[8px] font-black uppercase tracking-widest">
                        {t.appointmentConfirmed}
                      </span>
                    )}
                  </div>
                </div>
              ))
          ) : (
            <p className="text-sm font-bold text-white/40 italic">
              {t.noAppointments}
            </p>
          )}
        </div>
      </div>
    </motion.div>
  );
};
