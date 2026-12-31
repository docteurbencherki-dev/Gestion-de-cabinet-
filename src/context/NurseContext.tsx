import React, { createContext, useContext, useState } from 'react';
import { Patient } from '../types';

interface NurseContextType {
  activeNurseExpander: string | null;
  setActiveNurseExpander: (val: string | null) => void;
  nurseCallAlert: Patient | null;
  setNurseCallAlert: (val: Patient | null) => void;
  isCallModalOpen: boolean;
  setIsCallModalOpen: (val: boolean) => void;
  callMessage: string;
  setCallMessage: (val: string) => void;
  isSendingCall: boolean;
  setIsSendingCall: (val: boolean) => void;
  callError: string | null;
  setCallError: (val: string | null) => void;
  nurseTasks: any[];
  setNurseTasks: React.Dispatch<React.SetStateAction<any[]>>;
  nurseTaskPaid: Record<number, string>;
  setNurseTaskPaid: React.Dispatch<React.SetStateAction<Record<number, string>>>;
  taskNotifications: any[];
  setTaskNotifications: React.Dispatch<React.SetStateAction<any[]>>;
  isTasksOpen: boolean;
  setIsTasksOpen: (val: boolean) => void;
}

const NurseContext = createContext<NurseContextType | undefined>(undefined);

export const NurseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeNurseExpander, setActiveNurseExpander] = useState<string | null>(null);
  const [nurseCallAlert, setNurseCallAlert] = useState<Patient | null>(null);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [callMessage, setCallMessage] = useState("");
  const [isSendingCall, setIsSendingCall] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [nurseTasks, setNurseTasks] = useState<any[]>([]);
  const [nurseTaskPaid, setNurseTaskPaid] = useState<Record<number, string>>({});
  const [taskNotifications, setTaskNotifications] = useState<any[]>([]);
  const [isTasksOpen, setIsTasksOpen] = useState(false);

  return (
    <NurseContext.Provider value={{
      activeNurseExpander,
      setActiveNurseExpander,
      nurseCallAlert,
      setNurseCallAlert,
      isCallModalOpen,
      setIsCallModalOpen,
      callMessage,
      setCallMessage,
      isSendingCall,
      setIsSendingCall,
      callError,
      setCallError,
      nurseTasks,
      setNurseTasks,
      nurseTaskPaid,
      setNurseTaskPaid,
      taskNotifications,
      setTaskNotifications,
      isTasksOpen,
      setIsTasksOpen,
    }}>
      {children}
    </NurseContext.Provider>
  );
};

export const useNurse = () => {
  const context = useContext(NurseContext);
  if (!context) {
    throw new Error("useNurse must be used within a NurseProvider");
  }
  return context;
};
