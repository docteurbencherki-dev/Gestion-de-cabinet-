import React, { createContext, useContext, useState } from 'react';
import { Patient } from '../types';

interface WaitingRoomContextType {
  doctorActiveFilter: 'waiting' | 'appointments' | 'tomorrow' | 'all';
  setDoctorActiveFilter: React.Dispatch<React.SetStateAction<'waiting' | 'appointments' | 'tomorrow' | 'all'>>;
  doctorSelectedDoctor: string | null;
  setDoctorSelectedDoctor: (doc: string | null) => void;
  doctorCustomMessages: Record<string, string>;
  setDoctorCustomMessages: React.Dispatch<React.SetStateAction<Record<string, string>>>;
  doctorSelectedForTomorrow: string | null;
  setDoctorSelectedForTomorrow: (id: string | null) => void;
  doctorMessageSettingsId: string | null;
  setDoctorMessageSettingsId: (id: string | null) => void;
  doctorIsGlobalSettingsOpen: boolean;
  setDoctorIsGlobalSettingsOpen: (open: boolean) => void;
  doctorHighlightedId: string | null;
  setDoctorHighlightedId: (id: string | null) => void;
  doctorDashboardTab: 'main';
  setDoctorDashboardTab: (tab: 'main') => void;
  doctorActionAlert: { patient: Patient; action: string } | null;
  setDoctorActionAlert: (alert: { patient: Patient; action: string } | null) => void;
  doctorNotifications: any[];
  setDoctorNotifications: React.Dispatch<React.SetStateAction<any[]>>;
}

const WaitingRoomContext = createContext<WaitingRoomContextType | undefined>(undefined);

export const WaitingRoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [doctorActiveFilter, setDoctorActiveFilter] = useState<'waiting' | 'appointments' | 'tomorrow' | 'all'>(() => {
    try {
      const saved = localStorage.getItem('last_active_waiting_room_filter');
      if (saved === 'waiting' || saved === 'appointments' || saved === 'tomorrow' || saved === 'all') {
        return saved;
      }
    } catch (e) {}
    return 'waiting';
  });

  React.useEffect(() => {
    try {
      localStorage.setItem('last_active_waiting_room_filter', doctorActiveFilter);
    } catch (e) {}
  }, [doctorActiveFilter]);

  const [doctorSelectedDoctor, setDoctorSelectedDoctor] = useState<string | null>(null);
  const [doctorCustomMessages, setDoctorCustomMessages] = useState<Record<string, string>>({});
  const [doctorSelectedForTomorrow, setDoctorSelectedForTomorrow] = useState<string | null>(null);
  const [doctorMessageSettingsId, setDoctorMessageSettingsId] = useState<string | null>(null);
  const [doctorIsGlobalSettingsOpen, setDoctorIsGlobalSettingsOpen] = useState(false);
  const [doctorHighlightedId, setDoctorHighlightedId] = useState<string | null>(null);
  const [doctorDashboardTab, setDoctorDashboardTab] = useState<'main'>('main');
  const [doctorActionAlert, setDoctorActionAlert] = useState<{ patient: Patient; action: string } | null>(null);
  const [doctorNotifications, setDoctorNotifications] = useState<any[]>([]);

  return (
    <WaitingRoomContext.Provider value={{
      doctorActiveFilter,
      setDoctorActiveFilter,
      doctorSelectedDoctor,
      setDoctorSelectedDoctor,
      doctorCustomMessages,
      setDoctorCustomMessages,
      doctorSelectedForTomorrow,
      setDoctorSelectedForTomorrow,
      doctorMessageSettingsId,
      setDoctorMessageSettingsId,
      doctorIsGlobalSettingsOpen,
      setDoctorIsGlobalSettingsOpen,
      doctorHighlightedId,
      setDoctorHighlightedId,
      doctorDashboardTab,
      setDoctorDashboardTab,
      doctorActionAlert,
      setDoctorActionAlert,
      doctorNotifications,
      setDoctorNotifications,
    }}>
      {children}
    </WaitingRoomContext.Provider>
  );
};

export const useWaitingRoom = () => {
  const context = useContext(WaitingRoomContext);
  if (!context) {
    throw new Error("useWaitingRoom must be used within a WaitingRoomProvider");
  }
  return context;
};
