import React, { createContext, useContext, useState, useEffect } from 'react';
import { Appointment } from '../types';

interface AppointmentsContextType {
  appointments: Appointment[];
  setAppointments: React.Dispatch<React.SetStateAction<Appointment[]>>;
  isCalendarOpen: boolean;
  setIsCalendarOpen: (val: boolean) => void;
  calendarOrigin: 'dashboard' | 'dossier' | null;
  setCalendarOrigin: (origin: 'dashboard' | 'dossier' | null) => void;
  shouldOpenAppointments: boolean;
  setShouldOpenAppointments: (val: boolean) => void;
  autoOpenCalendarAdd: boolean;
  setAutoOpenCalendarAdd: (val: boolean) => void;
  calendarInitialDate: string | null;
  setCalendarInitialDate: (date: string | null) => void;
  highlightedAppointmentId: string | null;
  setHighlightedAppointmentId: (id: string | null) => void;
  isMovingAppointment: boolean;
  setIsMovingAppointment: (val: boolean) => void;
  isEditingAppointment: boolean;
  setIsEditingAppointment: (val: boolean) => void;
  calendarTargetDoctor: string | null;
  setCalendarTargetDoctor: (doctor: string | null) => void;
  calendarTargetReason: string | null;
  setCalendarTargetReason: (reason: string | null) => void;
}

const AppointmentsContext = createContext<AppointmentsContextType | undefined>(undefined);

const toLocalISO = (date: Date): string => {
  const tzOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - tzOffset).toISOString().split('T')[0];
};

export const AppointmentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [calendarOrigin, setCalendarOrigin] = useState<'dashboard' | 'dossier' | null>(null);
  const [shouldOpenAppointments, setShouldOpenAppointments] = useState(false);
  const [autoOpenCalendarAdd, setAutoOpenCalendarAdd] = useState(false);
  const [calendarInitialDate, setCalendarInitialDate] = useState<string | null>(null);
  const [highlightedAppointmentId, setHighlightedAppointmentId] = useState<string | null>(null);
  const [isMovingAppointment, setIsMovingAppointment] = useState(false);
  const [isEditingAppointment, setIsEditingAppointment] = useState(false);
  const [calendarTargetDoctor, setCalendarTargetDoctor] = useState<string | null>(null);
  const [calendarTargetReason, setCalendarTargetReason] = useState<string | null>(null);

  const [appointments, setAppointments] = useState<Appointment[]>(() => {
    try {
      const saved = localStorage.getItem("appointments");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // Filtrer les anciens faux rendez-vous mockés (ex: m1, m2, m3, m4, m5, m6)
          return parsed.filter((a: any) => a && a.id && !String(a.id).startsWith('m'));
        }
      }
      return [];
    } catch (e) {
      console.error("Failed to parse appointments from localStorage", e);
      return [];
    }
  });

  useEffect(() => {
    // Nettoyer les faux rendez-vous avant enregistrement
    const realAppointments = appointments.filter(a => a && a.id && !String(a.id).startsWith('m'));
    localStorage.setItem("appointments", JSON.stringify(realAppointments));
  }, [appointments]);

  return (
    <AppointmentsContext.Provider value={{
      appointments,
      setAppointments,
      isCalendarOpen,
      setIsCalendarOpen,
      calendarOrigin,
      setCalendarOrigin,
      shouldOpenAppointments,
      setShouldOpenAppointments,
      autoOpenCalendarAdd,
      setAutoOpenCalendarAdd,
      calendarInitialDate,
      setCalendarInitialDate,
      highlightedAppointmentId,
      setHighlightedAppointmentId,
      isMovingAppointment,
      setIsMovingAppointment,
      isEditingAppointment,
      setIsEditingAppointment,
      calendarTargetDoctor,
      setCalendarTargetDoctor,
      calendarTargetReason,
      setCalendarTargetReason,
    }}>
      {children}
    </AppointmentsContext.Provider>
  );
};

export const useAppointments = () => {
  const context = useContext(AppointmentsContext);
  if (!context) {
    throw new Error("useAppointments must be used within an AppointmentsProvider");
  }
  return context;
};
