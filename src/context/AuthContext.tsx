import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { UserAccount, DoctorAccount, DoctorDirectoryItem } from '../types';
import {
  isLegacyDefaultPrincipalName,
  normalizeDoctorIdentityKey,
  resolveOrphanedPrincipalDoctorTarget,
} from '../lib/legacyPrincipalDoctorMigration';

export const SIMULATION_DOCTORS: DoctorDirectoryItem[] = [
  { id: 'sim-doc-1', name: 'Dr. Amrani', visible: true, isPrimary: false },
  { id: 'sim-doc-2', name: 'Dr. Mansouri', visible: true, isPrimary: false },
];

interface AuthContextType {
  nurseEntered: boolean;
  setNurseEntered: (val: boolean) => void;
  showLanding: boolean;
  setShowLanding: (val: boolean) => void;
  showRoleSelection: boolean;
  setShowRoleSelection: (val: boolean) => void;
  showLogin: boolean;
  setShowLogin: (val: boolean) => void;
  loginRole: "doctor" | "nurse" | null;
  setLoginRole: (role: "doctor" | "nurse" | null) => void;
  isLoggedIn: boolean;
  setIsLoggedIn: (val: boolean) => void;
  currentUser: string | null;
  setCurrentUser: (user: string | null) => void;
  currentDoctor: DoctorAccount | null;
  setCurrentDoctor: (doctor: DoctorAccount | null) => void;
  doctorSessionToken: string | null;
  setDoctorSessionToken: (token: string | null) => void;
  publicDoctors: DoctorAccount[];
  registeredDoctors: DoctorDirectoryItem[];
  isLoadingPublicDoctors: boolean;
  refreshPublicDoctors: () => Promise<DoctorAccount[]>;
  refreshRegisteredDoctors: () => Promise<DoctorDirectoryItem[]>;
  logoutDoctor: () => Promise<void>;
  accounts: UserAccount[];
  setAccounts: React.Dispatch<React.SetStateAction<UserAccount[]>>;
  isSimulationActive: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [nurseEntered, setNurseEntered] = useState(false);
  const [showLanding, setShowLanding] = useState(true);
  const [showRoleSelection, setShowRoleSelection] = useState(false);
  const [showLogin, setShowLogin] = useState(false);
  const [loginRole, setLoginRole] = useState<"doctor" | "nurse" | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [currentUser, setCurrentUser] = useState<string | null>(null);
  const [currentDoctor, setCurrentDoctor] = useState<DoctorAccount | null>(null);
  // Bearer token held strictly in React memory (never persisted to localStorage/sessionStorage)
  const [doctorSessionToken, setDoctorSessionToken] = useState<string | null>(null);
  const [publicDoctors, setPublicDoctors] = useState<DoctorAccount[]>([]);
  const [registeredDoctors, setRegisteredDoctors] = useState<DoctorDirectoryItem[]>([]);
  const [isLoadingPublicDoctors, setIsLoadingPublicDoctors] = useState<boolean>(false);
  const [isSimulationActive, setIsSimulationActive] = useState<boolean>(() => {
    try {
      return (
        localStorage.getItem('clinic_simulation_active') === 'true' &&
        localStorage.getItem('clinic_simulator_deleted') !== 'true'
      );
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const syncSimulationState = () => {
      try {
        setIsSimulationActive(
          localStorage.getItem('clinic_simulation_active') === 'true' &&
          localStorage.getItem('clinic_simulator_deleted') !== 'true'
        );
      } catch {
        setIsSimulationActive(false);
      }
    };
    window.addEventListener('clinic-simulation-toggled', syncSimulationState);
    window.addEventListener('storage', syncSimulationState);
    return () => {
      window.removeEventListener('clinic-simulation-toggled', syncSimulationState);
      window.removeEventListener('storage', syncSimulationState);
    };
  }, []);

  const effectiveRegisteredDoctors = useMemo<DoctorDirectoryItem[]>(() => {
    if (!isSimulationActive) return registeredDoctors;
    const base: DoctorDirectoryItem[] =
      registeredDoctors.length > 0
        ? [...registeredDoctors]
        : [{ id: 'sim-doc-owner', name: currentDoctor?.name || 'admin', visible: true, isPrimary: true }];
    const normalizeDoc = (name?: string) => (name || '').trim().toLowerCase().replace(/^dr\.?\s*/i, '');
    const seen = new Set(base.map((d) => normalizeDoc(d.name)).filter(Boolean));
    for (const simDoc of SIMULATION_DOCTORS) {
      const norm = normalizeDoc(simDoc.name);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        base.push(simDoc);
      }
    }
    return base;
  }, [registeredDoctors, isSimulationActive, currentDoctor]);

  const effectivePublicDoctors = useMemo<DoctorAccount[]>(() => {
    if (!isSimulationActive) return publicDoctors;
    const toUsername = (name: string) =>
      name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/^dr\.?\s*/i, '')
        .replace(/[^a-z0-9._-]+/g, '.')
        .replace(/^\.+|\.+$/g, '') || 'medecin';
    const normalizeDoc = (name?: string) => (name || '').trim().toLowerCase().replace(/^dr\.?\s*/i, '');

    const base: DoctorAccount[] =
      publicDoctors.length > 0
        ? [...publicDoctors]
        : [
            {
              id: 'sim-doc-owner',
              name: currentDoctor?.name || 'admin',
              username: toUsername(currentDoctor?.name || 'admin'),
              visible: true,
              hasPassword: false,
              isPrimary: true,
            },
          ];

    const seen = new Set(base.map((d) => normalizeDoc(d.name)).filter(Boolean));
    for (const simDoc of SIMULATION_DOCTORS) {
      const norm = normalizeDoc(simDoc.name);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        base.push({
          id: simDoc.id,
          name: simDoc.name,
          username: toUsername(simDoc.name),
          visible: simDoc.visible !== false,
          hasPassword: false,
          isPrimary: Boolean(simDoc.isPrimary),
        });
      }
    }
    return base;
  }, [publicDoctors, isSimulationActive, currentDoctor]);

  const [accounts, setAccounts] = useState<UserAccount[]>(() => {
    try {
      const saved = localStorage.getItem("accounts");
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          // Strip any legacy plaintext password values if present
          return parsed.map((a: any) => ({
            id: String(a.id || ''),
            name: String(a.name || ''),
            password: '',
            role: a.role === 'nurse' ? 'nurse' : 'doctor',
            active: a.active !== false,
          }));
        }
      }
      return [
        { id: '1', name: 'admin', password: '', role: 'doctor', active: true },
        { id: '2', name: 'Inf. Fatima Zohra', password: '', role: 'nurse', active: true },
        { id: '7', name: 'Inf. Sarah Bensaid', password: '', role: 'nurse', active: true },
      ];
    } catch (e) {
      console.error("Failed to parse accounts from localStorage", e);
      return [
        { id: '1', name: 'admin', password: '', role: 'doctor', active: true },
        { id: '2', name: 'Inf. Fatima Zohra', password: '', role: 'nurse', active: true },
        { id: '7', name: 'Inf. Sarah Bensaid', password: '', role: 'nurse', active: true },
      ];
    }
  });

  const refreshRegisteredDoctors = useCallback(async (): Promise<DoctorDirectoryItem[]> => {
    try {
      const res = await fetch('/api/doctors/directory');
      if (!res.ok) return [];
      const data = await res.json();
      const list: DoctorDirectoryItem[] = Array.isArray(data?.doctors) ? data.doctors : [];
      setRegisteredDoctors(list);
      return list;
    } catch (err) {
      console.error("Failed to fetch doctors directory:", err);
      return [];
    }
  }, []);

  const refreshPublicDoctors = useCallback(async (): Promise<DoctorAccount[]> => {
    setIsLoadingPublicDoctors(true);
    try {
      const [pubRes] = await Promise.all([
        fetch('/api/doctors/public'),
        refreshRegisteredDoctors(),
      ]);
      if (!pubRes.ok) return [];
      const data = await pubRes.json();
      const list: DoctorAccount[] = Array.isArray(data?.doctors) ? data.doctors : [];
      setPublicDoctors(list);
      return list;
    } catch (err) {
      console.error("Failed to fetch visible doctors:", err);
      return [];
    } finally {
      setIsLoadingPublicDoctors(false);
    }
  }, [refreshRegisteredDoctors]);

  useEffect(() => {
    refreshPublicDoctors();
  }, [refreshPublicDoctors]);

  useEffect(() => {
    const orphanTarget = resolveOrphanedPrincipalDoctorTarget(registeredDoctors);

    if (orphanTarget) {
      setAccounts((prev) => {
        let changed = false;
        const next = prev.map((acc) => {
          if (acc.role === 'doctor' && isLegacyDefaultPrincipalName(acc.name) && acc.name.trim() !== orphanTarget.name) {
            changed = true;
            return { ...acc, name: orphanTarget.name };
          }
          return acc;
        });
        return changed ? next : prev;
      });
    }

    if (currentDoctor?.id) {
      const matched =
        publicDoctors.find((d) => d.id === currentDoctor.id) ||
        registeredDoctors.find((d) => d.id === currentDoctor.id);
      if (matched?.name?.trim()) {
        const nextName = matched.name.trim();
        const matchedUsername =
          'username' in matched && typeof matched.username === 'string' && matched.username.trim()
            ? matched.username
            : currentDoctor.username;
        if (nextName !== currentDoctor.name || matchedUsername !== currentDoctor.username) {
          setCurrentDoctor((prev) =>
            prev && prev.id === matched.id
              ? { ...prev, name: nextName, username: matchedUsername }
              : prev
          );
          setCurrentUser((prev) =>
            !prev ||
            isLegacyDefaultPrincipalName(prev) ||
            normalizeDoctorIdentityKey(prev) === normalizeDoctorIdentityKey(currentDoctor.name)
              ? nextName
              : prev
          );
        }
      }
    } else if (orphanTarget && currentUser && isLegacyDefaultPrincipalName(currentUser)) {
      setCurrentUser(orphanTarget.name);
    }
  }, [registeredDoctors, publicDoctors, currentDoctor?.id, currentDoctor?.name, currentDoctor?.username, currentUser]);

  const logoutDoctor = useCallback(async () => {
    const token = doctorSessionToken;
    setDoctorSessionToken(null);
    setCurrentDoctor(null);
    setCurrentUser(null);
    if (token) {
      try {
        await fetch('/api/doctors/logout', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
      } catch {
        // Ignore network errors on logout
      }
    }
  }, [doctorSessionToken]);

  useEffect(() => {
    // Never write passwords to localStorage
    const sanitized = accounts.map((a) => ({ ...a, password: '' }));
    localStorage.setItem("accounts", JSON.stringify(sanitized));
  }, [accounts]);

  return (
    <AuthContext.Provider value={{
      nurseEntered,
      setNurseEntered,
      showLanding,
      setShowLanding,
      showRoleSelection,
      setShowRoleSelection,
      showLogin,
      setShowLogin,
      loginRole,
      setLoginRole,
      isLoggedIn,
      setIsLoggedIn,
      currentUser,
      setCurrentUser,
      currentDoctor,
      setCurrentDoctor,
      doctorSessionToken,
      setDoctorSessionToken,
      publicDoctors: effectivePublicDoctors,
      registeredDoctors: effectiveRegisteredDoctors,
      isLoadingPublicDoctors,
      refreshPublicDoctors,
      refreshRegisteredDoctors,
      logoutDoctor,
      accounts,
      setAccounts,
      isSimulationActive,
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
