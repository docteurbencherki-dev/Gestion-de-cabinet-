import React, { createContext, useContext, useState } from 'react';
import { Patient } from '../types';

interface PatientsContextType {
  patients: Patient[];
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>;
  selectedPatient: Patient | null;
  setSelectedPatient: React.Dispatch<React.SetStateAction<Patient | null>>;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  nurseSearchQuery: string;
  setNurseSearchQuery: (query: string) => void;
  categorySearchQuery: string;
  setCategorySearchQuery: (query: string) => void;
  isAiSearchMode: boolean;
  setIsAiSearchMode: (val: boolean) => void;
  isAiSearching: boolean;
  setIsAiSearching: (val: boolean) => void;
  aiSearchResults: number[];
  setAiSearchResults: (results: number[]) => void;
  isAllPatientsView: boolean;
  setIsAllPatientsView: (val: boolean) => void;
  allPatientsFilter: 'all' | 'debtors' | 'incomplete' | 'diseases' | 'phone' | 'obs' | 'appointments' | 'odf' | 'prothese';
  setAllPatientsFilter: (filter: 'all' | 'debtors' | 'incomplete' | 'diseases' | 'phone' | 'obs' | 'appointments' | 'odf' | 'prothese') => void;
  obsSearchQuery: string;
  setObsSearchQuery: (query: string) => void;
  activeCategoryView: 'appointments' | 'debtors' | 'incomplete' | 'date' | null;
  setActiveCategoryView: (view: 'appointments' | 'debtors' | 'incomplete' | 'date' | null) => void;
  lastCategoryView: 'appointments' | 'debtors' | 'incomplete' | 'date' | null;
  setLastCategoryView: (view: 'appointments' | 'debtors' | 'incomplete' | 'date' | null) => void;
}

const PatientsContext = createContext<PatientsContextType | undefined>(undefined);

export const PatientsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [nurseSearchQuery, setNurseSearchQuery] = useState("");
  const [categorySearchQuery, setCategorySearchQuery] = useState("");
  const [isAiSearchMode, setIsAiSearchMode] = useState(false);
  const [isAiSearching, setIsAiSearching] = useState(false);
  const [aiSearchResults, setAiSearchResults] = useState<number[]>([]);
  const [isAllPatientsView, setIsAllPatientsView] = useState(false);
  const [allPatientsFilter, setAllPatientsFilter] = useState<'all' | 'debtors' | 'incomplete' | 'diseases' | 'phone' | 'obs' | 'appointments' | 'odf' | 'prothese'>('all');
  const [obsSearchQuery, setObsSearchQuery] = useState("");
  const [activeCategoryView, setActiveCategoryView] = useState<'appointments' | 'debtors' | 'incomplete' | 'date' | null>(null);
  const [lastCategoryView, setLastCategoryView] = useState<'appointments' | 'debtors' | 'incomplete' | 'date' | null>(null);

  return (
    <PatientsContext.Provider value={{
      patients,
      setPatients,
      selectedPatient,
      setSelectedPatient,
      searchQuery,
      setSearchQuery,
      nurseSearchQuery,
      setNurseSearchQuery,
      categorySearchQuery,
      setCategorySearchQuery,
      isAiSearchMode,
      setIsAiSearchMode,
      isAiSearching,
      setIsAiSearching,
      aiSearchResults,
      setAiSearchResults,
      isAllPatientsView,
      setIsAllPatientsView,
      allPatientsFilter,
      setAllPatientsFilter,
      obsSearchQuery,
      setObsSearchQuery,
      activeCategoryView,
      setActiveCategoryView,
      lastCategoryView,
      setLastCategoryView,
    }}>
      {children}
    </PatientsContext.Provider>
  );
};

export const usePatients = () => {
  const context = useContext(PatientsContext);
  if (!context) {
    throw new Error("usePatients must be used within a PatientsProvider");
  }
  return context;
};
