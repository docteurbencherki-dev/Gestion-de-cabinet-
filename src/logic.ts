import React from "react";
import { Patient as DossierPatient, Treatment } from './types';
import { getTranslation } from "./lib/translations";
import {
  normalizeDoctorIdentityKey,
  resolveEffectiveDoctorReference,
} from "./lib/legacyPrincipalDoctorMigration";

// --- Types ---
export interface Patient {
  id: string;
  full_name: string;
  phone: string;
  age: number;
  gender: string;
  reason: string;
  history: string;
  sent: number;
  created_at: string;
  registration_date?: string;
  status?: 'waiting' | 'appointment_today' | 'appointment_future';
  appointment_time?: string;
  appointment_status?: 'confirmed' | 'postponed' | 'cancelled';
  appointment_date?: string;
  arrival_time?: string;
  check_in_time?: string;
  generalHealth: string[];
  information?: string;
  walletBalance?: number;
}

export interface Medicine {
  id: string;
  name: string;
  categoryId: string;
}

export interface MedicineCategory {
  id: string;
  nameFr: string;
  emoji: string;
}

export interface Stats {
  total_patients: number;
}

export interface PrescriptionTemplate {
  clinicNameFr: string;
  doctorNameFr: string;
  specialtyFr: string;
  phone: string;
  addressFr: string;
  footerFr: string;
}

export interface PrescriptionRow {
  id: string;
  medicine: string;
  dosage: string;
  duration: string;
}

// --- Helper Functions ---

export const toLocalISO = (date: Date): string => {
  if (!date || isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

export const matchesDate = (dateVal?: any, targetDateStr?: string): boolean => {
  if (!dateVal || !targetDateStr) return false;
  const s = String(dateVal).trim();
  if (!s) return false;

  // Direct start or substring matching (ISO 8601 or YYYY-MM-DD)
  if (s.startsWith(targetDateStr)) return true;
  if (s.length >= 10 && s.substring(0, 10) === targetDateStr) return true;

  // DD/MM/YYYY or DD-MM-YYYY format
  const parts = s.split(/[\/\-]/);
  if (parts.length >= 3) {
    if (parts[2]?.length >= 4 && parts[0]?.length <= 2) {
      const year = parts[2].substring(0, 4);
      const month = parts[1].padStart(2, '0');
      const day = parts[0].padStart(2, '0');
      if (`${year}-${month}-${day}` === targetDateStr) return true;
    } else if (parts[0]?.length === 4) {
      const year = parts[0];
      const month = parts[1].padStart(2, '0');
      const day = parts[2].substring(0, 2).padStart(2, '0');
      if (`${year}-${month}-${day}` === targetDateStr) return true;
    }
  }

  try {
    const d = new Date(s);
    if (!isNaN(d.getTime())) {
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      const day = String(d.getDate()).padStart(2, '0');
      if (`${year}-${month}-${day}` === targetDateStr) return true;
    }
  } catch {}

  return false;
};

export const isTreatmentOnDate = (t: any, targetDateStr: string): boolean => {
  if (!t || !targetDateStr) return false;
  // If treatment has an explicit date, use ONLY t.date!
  if (t.date && String(t.date).trim()) {
    return matchesDate(t.date, targetDateStr);
  }
  // Only fall back to created_at if t.date is completely missing
  if (t.created_at) {
    return matchesDate(t.created_at, targetDateStr);
  }
  return false;
};

export const isVersementTreatment = (t: any): boolean => {
  if (!t) return false;
  const typeLower = String(t.type || "").trim().toLowerCase();
  const actLower = String(t.acte_realise || "").trim().toLowerCase();
  return Boolean(
    t.isVersement ||
    typeLower === "versement" ||
    typeLower === "versement global" ||
    typeLower === "تسديد" ||
    typeLower === "تسديد شامل" ||
    actLower.includes("versement") ||
    actLower.includes("وصل دفع")
  );
};

export const normalizeToothKeys = (t: any): string[] => {
  const raw = t?.toothNumber ?? t?.tooth_number;
  const parts: string[] = [];
  if (Array.isArray(raw)) {
    raw.forEach((item) => {
      String(item)
        .split(/[\s,]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .forEach((s) => parts.push(s));
    });
  } else if (typeof raw === "string" && raw.trim()) {
    raw
      .split(/[\s,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((s) => parts.push(s));
  }
  return Array.from(new Set(parts)).sort((a, b) => {
    const na = parseInt(a, 10);
    const nb = parseInt(b, 10);
    if (!isNaN(na) && !isNaN(nb)) return na - nb;
    return a.localeCompare(b);
  });
};

export const hasTreatmentActivityOnDate = (t: any, targetDateStr: string): boolean => {
  if (!t || !targetDateStr) return false;
  if (isTreatmentOnDate(t, targetDateStr)) return true;
  if (Array.isArray(t.payments) && t.payments.some((pm: any) => pm && matchesDate((pm.date && String(pm.date).trim()) ? pm.date : pm.created_at, targetDateStr))) {
    return true;
  }
  if (Array.isArray(t.subSessions) && t.subSessions.some((sub: any) => sub && matchesDate((sub.date && String(sub.date).trim()) ? sub.date : sub.created_at, targetDateStr))) {
    return true;
  }
  if (Array.isArray(t.parodontologieData?.financial?.installments) && t.parodontologieData.financial.installments.some((inst: any) => inst && matchesDate((inst.date && String(inst.date).trim()) ? inst.date : inst.created_at, targetDateStr))) {
    return true;
  }
  return false;
};

export const getPatientPaidOnDate = (
  patientId: string | number,
  treatments: any[],
  targetDateStr: string
): { totalPaid: number; hasActivity: boolean } => {
  const realId = String(patientId);
  const patientTreatments = (treatments || []).filter(
    (t) => String(t.patientId || t.patient_id) === realId
  );

  let totalPaid = 0;
  let hasActivity = false;

  patientTreatments.forEach((t) => {
    const isVersement = isVersementTreatment(t);
    const isOnDay = isTreatmentOnDate(t, targetDateStr);

    if (isVersement) {
      if (isOnDay) {
        hasActivity = true;
        totalPaid += Number(t.paid) || Number(t.price) || 0;
      }
      return;
    }

    let subPaidSum = 0;
    let hasSubRecords = false;

    // 1. Payment records array inside treatment
    if (t.payments && Array.isArray(t.payments) && t.payments.length > 0) {
      hasSubRecords = true;
      t.payments.forEach((pm: any) => {
        if (!pm) return;
        const pmDate = (pm.date && String(pm.date).trim()) ? pm.date : pm.created_at;
        if (pmDate && matchesDate(pmDate, targetDateStr)) {
          subPaidSum += Number(pm.amount || pm.paid) || 0;
          hasActivity = true;
        }
      });
    }

    // 2. SubSessions
    if (t.subSessions && Array.isArray(t.subSessions) && t.subSessions.length > 0) {
      hasSubRecords = true;
      t.subSessions.forEach((sub: any) => {
        if (!sub) return;
        const subDate = (sub.date && String(sub.date).trim()) ? sub.date : (sub as any).created_at;
        if (subDate && matchesDate(subDate, targetDateStr)) {
          subPaidSum += Number(sub.paid) || 0;
          hasActivity = true;
        }
      });
    }

    // 3. Parodontologie installments
    if (t.parodontologieData?.financial?.installments && Array.isArray(t.parodontologieData.financial.installments)) {
      t.parodontologieData.financial.installments.forEach((inst: any) => {
        if (!inst) return;
        const instDate = (inst.date && String(inst.date).trim()) ? inst.date : inst.created_at;
        if (instDate && matchesDate(instDate, targetDateStr)) {
          totalPaid += Number(inst.amount) || 0;
          hasActivity = true;
        }
      });
    }

    // 4. Regular treatment performed on this exact date
    if (isOnDay) {
      hasActivity = true;
      if (!hasSubRecords) {
        totalPaid += Number(t.paid) || 0;
      } else {
        totalPaid += subPaidSum;
      }
    } else if (hasSubRecords) {
      totalPaid += subPaidSum;
    }
  });

  return { totalPaid, hasActivity };
};

export const isPatientWaitingToday = (patient: any, todayStrInput?: string): boolean => {
  if (!patient) return false;
  const today = todayStrInput || toLocalISO(new Date());

  if (patient.check_in_time) {
    try {
      const d = new Date(patient.check_in_time);
      if (!isNaN(d.getTime())) {
        return toLocalISO(d) === today;
      }
    } catch (e) {}
  }
  if (patient.called_at) {
    try {
      const d = new Date(patient.called_at);
      if (!isNaN(d.getTime())) {
        return toLocalISO(d) === today;
      }
    } catch (e) {}
  }
  if (patient.appointment_date) {
    return matchesDate(patient.appointment_date, today);
  }
  if (patient.registration_date) {
    return matchesDate(patient.registration_date, today);
  }
  if (patient.created_at) {
    try {
      const d = new Date(patient.created_at);
      if (!isNaN(d.getTime())) {
        return toLocalISO(d) === today;
      }
    } catch (e) {}
  }
  return false;
};

export const getPatientAbandonedDates = (patient: any): string[] => {
  if (!patient) return [];
  const raw = patient.abandonedDates ?? patient.abandoned_dates;
  let arr: any[] = [];
  if (Array.isArray(raw)) {
    arr = raw;
  } else if (typeof raw === 'string' && raw.trim().startsWith('[')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) arr = parsed;
    } catch {}
  }
  return Array.from(
    new Set(
      arr
        .map((v) => (typeof v === 'string' ? v.trim().substring(0, 10) : ''))
        .filter((v) => /^\d{4}-\d{2}-\d{2}$/.test(v))
    )
  );
};

export const isPatientAbandonedOnDate = (
  patient: any,
  targetDateStr?: string,
  todayStrInput?: string
): boolean => {
  if (!patient) return false;
  const today = todayStrInput || toLocalISO(new Date());
  const target = targetDateStr || today;
  const dates = getPatientAbandonedDates(patient);
  if (dates.some((d) => matchesDate(d, target))) {
    return true;
  }
  if (patient.abandoned_at && matchesDate(patient.abandoned_at, target)) {
    return true;
  }
  if (patient.status === 'abandoned' && target === today && !patient.abandoned_at && dates.length === 0) {
    return true;
  }
  return false;
};

const parseTimestampUtcMs = (value?: string | null): number | null => {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  // SQLite CURRENT_TIMESTAMP produces "YYYY-MM-DD HH:MM:SS" in UTC without timezone suffix
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(\.\d+)?$/.test(trimmed)
    ? `${trimmed.replace(' ', 'T')}Z`
    : trimmed;
  const ms = Date.parse(normalized);
  return Number.isNaN(ms) ? null : ms;
};

export const hasAppointmentBookedAfterAbandonment = (
  patient: any,
  appointments: any[] | undefined,
  targetDateStr?: string,
  todayStrInput?: string
): boolean => {
  if (!patient || !Array.isArray(appointments) || appointments.length === 0) return false;
  const today = todayStrInput || toLocalISO(new Date());
  const target = targetDateStr || today;
  const realId = String(patient.patient_id ?? patient.id ?? '');
  if (!realId) return false;

  const abandonedMs = parseTimestampUtcMs(patient.abandoned_at);
  if (abandonedMs === null) return false;
  // Only compare against appointments booked after the abandonment timestamp on that same day
  if (!matchesDate(patient.abandoned_at, target)) return false;

  return appointments.some((a) => {
    if (!a || a.status === 'cancelled') return false;
    const apptPatientId = String(a.patientId ?? a.patient_id ?? '');
    if (apptPatientId !== realId) return false;
    const apptDate = typeof a.date === 'string' ? a.date.trim().substring(0, 10) : '';
    if (!apptDate || apptDate < target) return false;
    const apptCreatedMs = parseTimestampUtcMs(a.created_at ?? a.createdAt);
    return apptCreatedMs !== null && apptCreatedMs > abandonedMs;
  });
};

export const isPatientEffectivelyAbandonedOnDate = (
  patient: any,
  targetDateStr?: string,
  appointments?: any[],
  todayStrInput?: string
): boolean => {
  if (!isPatientAbandonedOnDate(patient, targetDateStr, todayStrInput)) {
    return false;
  }
  return !hasAppointmentBookedAfterAbandonment(patient, appointments, targetDateStr, todayStrInput);
};

export const calculateAge = (birthDate: string): number => {
  if (!birthDate) return 0;
  const today = new Date();
  const birth = new Date(birthDate);
  if (isNaN(birth.getTime())) return 0;
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
};

export const generateWhatsAppLink = (phone: string, message: string): string => {
  const cleanPhone = phone.replace(/\s/g, '').replace(/^0/, '+213');
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
};

export const getPatientColor = (status: string): string => {
  switch (status) {
    case 'waiting': return 'bg-amber-50 text-amber-600 border-amber-100';
    case 'called': return 'bg-blue-50 text-blue-600 border-blue-100 animate-pulse';
    case 'in-progress': return 'bg-emerald-50 text-emerald-600 border-emerald-100';
    case 'completed': return 'bg-slate-50 text-slate-400 border-slate-100';
    case 'emergency': return 'bg-rose-50 text-rose-600 border-rose-100';
    case 'confirmed': return 'bg-emerald-50 text-emerald-600 border-emerald-200';
    default: return 'bg-slate-50 text-slate-600 border-slate-100';
  }
};

export const getWaitingDuration = (createdAt: string): string => {
  if (!createdAt) return '0m';
  const dateObj = new Date(createdAt);
  if (isNaN(dateObj.getTime())) return '0m';
  const start = dateObj.getTime();
  const now = Date.now();
  // Ne jamais compter en négatif : le compteur commence à 0m et augmente au fur et à mesure
  const diffMs = Math.max(0, now - start);
  const diff = Math.floor(diffMs / 60000); // minutes
  if (diff < 60) return `${diff}m`;
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hours}h ${mins}m`;
};

export const formatDuration = (minutes: number): string => {
  const safeMinutes = Math.max(0, Math.floor(minutes));
  if (safeMinutes < 60) return `${safeMinutes}m`;
  const hours = Math.floor(safeMinutes / 60);
  const mins = safeMinutes % 60;
  return `${hours}h ${mins}m`;
};

export const safeDateFormat = (dateInput: any, locale: string = 'fr-FR', options?: Intl.DateTimeFormatOptions): string => {
  if (!dateInput || dateInput === 'undefined' || dateInput === 'null' || dateInput === '') return '';
  
  try {
    // If it's a string, try splitting by '-' to avoid timezone shifts
    if (typeof dateInput === 'string' && dateInput.includes('-') && !dateInput.includes('T') && !dateInput.includes(':')) {
      const parts = dateInput.split('-');
      if (parts.length === 3) {
        const [y, m, d] = parts.map(Number);
        if (!isNaN(y) && !isNaN(m) && !isNaN(d) && y > 1980) {
          const dateObj = new Date(y, m - 1, d);
          if (!isNaN(dateObj.getTime())) {
            return dateObj.toLocaleDateString(locale, options);
          }
        }
      }
    }

    const date = new Date(dateInput);
    if (isNaN(date.getTime()) || date.getFullYear() < 1980) return '';
    return date.toLocaleDateString(locale, options);
  } catch (e) {
    return '';
  }
};

export const safeDateTimeFormat = (dateInput: any, locale: string = 'fr-FR', options?: Intl.DateTimeFormatOptions): string => {
  if (!dateInput || dateInput === 'undefined' || dateInput === 'null' || dateInput === '') return '';
  
  try {
    const date = new Date(dateInput);
    if (isNaN(date.getTime()) || date.getFullYear() < 1980) return '';
    return date.toLocaleString(locale, options);
  } catch (e) {
    return '';
  }
};

// --- API Functions ---

export const fetchData = async (
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>,
  setStats: (s: any) => void,
  setLoading: (l: boolean) => void
) => {
  setLoading(true);
  try {
    const [patientsRes, statsRes] = await Promise.allSettled([
      fetch('/api/patients'),
      fetch('/api/stats')
    ]);
    
    if (patientsRes.status === 'fulfilled' && patientsRes.value.ok) {
      const patientsData = await patientsRes.value.json();
      setPatients(patientsData);
    } else {
      console.error("Failed to fetch patients");
    }

    if (statsRes.status === 'fulfilled' && statsRes.value.ok) {
      const statsData = await statsRes.value.json();
      setStats(statsData);
    } else {
      console.error("Failed to fetch stats");
    }
  } catch (error) {
    console.error('Error fetching data:', error);
  } finally {
    setLoading(false);
  }
};

export const handleSave = async (
  e: React.FormEvent | null,
  formData: any,
  setFormData: (data: any) => void,
  setLoading: (l: boolean) => void,
  setLastSavedPatient: (p: any) => void,
  setModalStep: (step: string) => void,
  setShowModal: (show: boolean) => void,
  setActiveNurseExpander: (id: any) => void,
  setIsDoctorExpanderOpen: (open: boolean) => void,
  setAppointmentAlert: (alert: any) => void,
  fetchData: () => void,
  _lang: string,
  targetStep: 'options' | 'today_time' | 'future_calendar' | 'waiting' = 'options'
) => {
  if (e) e.preventDefault();
  if (!formData.full_name) return;

  setLoading(true);
  try {
    const finalAge = calculateAge(formData.age_input);
    const isUpdate = formData.id && formData.status === 'appointment_today';
    
    const res = await fetch(isUpdate ? `/api/patients/${formData.id}` : "/api/patients", {
      method: isUpdate ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: formData.full_name,
        age: finalAge,
        gender: formData.gender,
        reason: formData.reason,
        phone: formData.phone,
        medicalAlerts: formData.medical_alerts ? formData.medical_alerts.split(',').map((s: string) => s.trim()).filter((s: string) => s !== '') : [],
        currentMedication: formData.current_medication,
        information: formData.general_info,
        registration_date: formData.registration_date
      })
    });

    if (res.ok) {
      const saved = await res.json();
      setLastSavedPatient(saved);
      
      if (targetStep === 'waiting') {
        const now = new Date();
        const timeStr = now.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
        
        await fetch(`/api/patients/${saved.id}/status`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            status: 'waiting',
            arrival_time: timeStr,
            check_in_time: now.toISOString()
          })
        });
        
        setShowModal(false);
        setLastSavedPatient(null);
        setActiveNurseExpander(null);
        setIsDoctorExpanderOpen(false);
        setAppointmentAlert(null);
        fetchData();
      } else {
        setModalStep(targetStep);
        setShowModal(true);
      }

      setFormData({
        id: null,
        status: null,
        full_name: "",
        age_input: "",
        gender: "",
        reason: "",
        history: "",
        phone: "",
        registration_date: toLocalISO(new Date())
      });
      fetchData();
    }
  } catch (error) {
    console.error("Failed to save", error);
  } finally {
    setLoading(false);
  }
};

export const syncToGoogleDrive = async (
  setSyncing: (s: boolean) => void,
  setLastSyncTime: (t: string) => void,
  _lang: string
) => {
  setSyncing(true);
  try {
    const res = await fetch('/api/sync', { method: 'POST' });
    if (res.ok) {
      const now = new Date().toLocaleString('fr-FR');
      setLastSyncTime(now);
      localStorage.setItem('lastSyncTime', now);
    }
  } catch (error) {
    console.error('Sync error:', error);
  } finally {
    setSyncing(false);
  }
};

export const handlePatientSelfRegister = async (
  patient: Partial<Patient>,
  _setPatients: React.Dispatch<React.SetStateAction<Patient[]>>,
  fetchData: () => void
) => {
  try {
    const res = await fetch('/api/patients', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...patient, status: 'waiting' })
    });
    if (res.ok) {
      fetchData();
    }
  } catch (error) {
    console.error('Registration error:', error);
  }
};

export const handlePatientCheckIn = async (
  patientId: string,
  fetchData: () => void
) => {
  try {
    const res = await fetch(`/api/patients/${patientId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'waiting' })
    });
    if (res.ok) {
      fetchData();
    }
  } catch (error) {
    console.error('Check-in error:', error);
  }
};

export const handleNameChange = async (
  name: string,
  formData: any,
  setFormData: (data: any) => void,
  setAppointmentAlert: (alert: any) => void,
  setSuggestions: (s: any[]) => void,
  setShowSuggestions: (show: boolean) => void
) => {
  setFormData({ ...formData, full_name: name });
  setAppointmentAlert(null);
  if (name.length > 1) {
    try {
      const res = await fetch(`/api/patients/search?q=${encodeURIComponent(name)}`);
      const data = await res.json();
      setSuggestions(data);
      setShowSuggestions(true);
    } catch (error) {
      console.error("Search failed", error);
    }
  } else {
    setSuggestions([]);
    setShowSuggestions(false);
  }
};

export const selectPatient = (
  patient: Partial<Patient>,
  formData: any,
  setFormData: (data: any) => void,
  setSuggestions: (s: any[]) => void,
  setShowSuggestions: (show: boolean) => void,
  reasonRef: React.RefObject<HTMLTextAreaElement | null>,
  setAppointmentAlert: (alert: any) => void
) => {
  setFormData({
    ...formData,
    id: patient.id || null,
    status: patient.status || null,
    full_name: patient.full_name || "",
    age_input: patient.age?.toString() || "",
    gender: patient.gender || "man",
    phone: patient.phone || "",
    medical_alerts: (patient as any).medicalAlerts?.join(', ') || "",
    current_medication: (patient as any).currentMedication || "",
    general_info: (patient as any).information || "",
    reason: ""
  });
  setSuggestions([]);
  setShowSuggestions(false);

  setTimeout(() => {
    reasonRef.current?.focus();
  }, 100);

  if (patient.status === 'appointment_today' && patient.appointment_time) {
    const timeParts = patient.appointment_time.split(':');
    if (timeParts.length === 2) {
      const h = parseInt(timeParts[0]);
      const m = parseInt(timeParts[1]);
      if (!isNaN(h) && !isNaN(m)) {
        const now = new Date();
        const appt = new Date();
        appt.setHours(h, m, 0, 0);
        
        const diffMs = appt.getTime() - now.getTime();
        const diffMin = Math.round(diffMs / 60000);
        
        setAppointmentAlert({
          time: patient.appointment_time,
          diff: Math.abs(diffMin),
          isLate: diffMin < 0
        });
      }
    }
  }
};

export const handleSendToDoctor = async (
  patient: Patient,
  setSendingId: (id: string | null) => void,
  setSuccessToast: (toast: any) => void,
  setShowPatientSendSuccess: (show: boolean) => void,
  setPatients: React.Dispatch<React.SetStateAction<Patient[]>>,
  fetchData: () => void,
  lang: string,
  _translations: any
) => {
  setSendingId(patient.id);
  try {
    const message = `👤 Patient: ${patient.full_name}
🎂 Age: ${patient.age} ans
🚻 Sexe: ${patient.gender === "man" ? "Masculin 👨" : "Féminin 👩"}
📍 Status: ${patient.status || "Non défini"}
📝 Motif: ${patient.reason || "Non défini"}
🏥 Antécédents: ${patient.history || "Aucun"}
📅 Date: ${(() => {
                        const d = new Date(patient.created_at);
                        if (isNaN(d.getTime())) return "Non défini";
                        return d.toLocaleString("fr-FR");
                      })()}`;
    
    const link = `https://wa.me/213654803806?text=${encodeURIComponent(message)}`;
    window.open(link, '_blank');

    const res = await fetch(`/api/patients/${patient.id}/sent`, { method: "PATCH" });
    if (!res.ok) throw new Error("Failed to update");
    
    const t = getTranslation(lang as any).app;
    setSuccessToast({ show: true, message: t.successSent });
    setShowPatientSendSuccess(true);
    
    setPatients((prev: Patient[]) => prev.map(p => p.id === patient.id ? { ...p, sent: 1 } : p));
    fetchData();
    
    setTimeout(() => setSendingId(null), 1000);
    setTimeout(() => {
      setShowPatientSendSuccess(false);
      setSuccessToast((prev: any) => ({ ...prev, show: false }));
    }, 10000);
  } catch (error) {
    console.error("Failed to send to doctor", error);
    setSendingId(null);
  }
};

export const finalizeStatus = async (
  patientId: string,
  status: string,
  appointmentAlert: any,
  setModalStep: (step: string) => void,
  setShowModal: (show: boolean) => void,
  setLastSavedPatient: (p: any) => void,
  setActiveNurseExpander: (id: any) => void,
  setIsDoctorExpanderOpen: (open: boolean) => void,
  setAppointmentAlert: (alert: any) => void,
  fetchData: () => void,
  time?: string,
  date?: string,
  arrival_time?: string,
  check_in_time?: string
) => {
  try {
    await fetch(`/api/patients/${patientId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        time,
        date,
        arrival_time,
        check_in_time
      })
    });
    
    if (status === 'waiting' && appointmentAlert) {
      setModalStep('appointment_status_alert');
    } else {
      setShowModal(false);
      setLastSavedPatient(null);
      setActiveNurseExpander(null);
      setIsDoctorExpanderOpen(false);
      setAppointmentAlert(null);
      fetchData();
    }
  } catch (error) {
    console.error("Failed to update status", error);
  }
};

export const callPatient = async (
  patientId: string,
  socket: any,
  fetchData: () => void
) => {
  try {
    const res = await fetch(`/api/patients/${patientId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'called' })
    });
    if (res.ok) {
      socket?.emit('patient-called', { patientId });
      fetchData();
    }
  } catch (error) {
    console.error('Call error:', error);
  }
};

export const updatePatientStatus = async (
  patientId: string,
  status: string,
  fetchData: () => void
) => {
  try {
    const res = await fetch(`/api/patients/${patientId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    if (res.ok) {
      fetchData();
    }
  } catch (error) {
    console.error('Status update error:', error);
  }
};

export const triggerBell = async (modemPassword?: string) => {
  try {
    await fetch('/api/trigger-bell', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: modemPassword })
    });
  } catch (error) {
    console.error('Bell error:', error);
  }
};

export const handleAccept = async (
  patientId: string,
  socket: any,
  fetchData: () => void
) => {
  try {
    const res = await fetch(`/api/patients/${patientId}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'in-progress' })
    });
    if (res.ok) {
      socket?.emit('patient-accepted', { patientId });
      fetchData();
    }
  } catch (error) {
    console.error('Accept error:', error);
  }
};

// --- Smart Alerts Logic ---

export interface MedicalAlert {
  id: string;
  type: 'allergy';
  severity: 'warning';
  messageAr: string;
  messageFr: string;
  patientId: string;
  patientName: string;
}

export const getSmartAlerts = (patients: Patient[]): MedicalAlert[] => {
  const alerts: MedicalAlert[] = [];

  patients.forEach(patient => {
    // Check Allergies in History
    const allergyKeywords = ["allergy", "allergic", "allergie"];
    const hasAllergy = allergyKeywords.some(keyword => 
      patient.history?.toLowerCase().includes(keyword) || 
      patient.reason?.toLowerCase().includes(keyword)
    );

    if (hasAllergy) {
      alerts.push({
        id: `allergy-${patient.id}`,
        type: 'allergy',
        severity: 'warning',
        messageAr: `Attention : Le patient a des antécédents d'allergie`,
        messageFr: `Attention : Le patient a des antécédents d'allergie`,
        patientId: patient.id,
        patientName: patient.full_name
      });
    }
  });

  return alerts;
};

// --- Unified Financial & Debt Logic (Single Source of Truth) ---

export interface TreatmentGroupSummary {
  groupKey: string;
  items: any[];
  primaryTreatment: any;
  effectivePrice: number;
  totalWorkDone: number;
  globalBudget: number;
  totalPaid: number;
  credit: number;
}

export interface UnifiedCreditItem {
  id: string;
  primaryTreatment: Treatment;
  actName: string;
  teethDisplay: string;
  date?: string;
  totalPrice: number;
  totalPaid: number;
  credit: number;
}

export interface PatientCreditSummary {
  totalCredit: number;
  totalPrice: number;
  totalPaid: number;
  groups: TreatmentGroupSummary[];
  items: UnifiedCreditItem[];
}

export const getPatientTreatmentGroups = (
  treatments: any[],
  patientId?: string | number
): TreatmentGroupSummary[] => {
  const filtered = patientId !== undefined
    ? (treatments || []).filter((t) => String(t.patientId || t.patient_id) === String(patientId))
    : (treatments || []);

  // Deduplicate by treatment ID
  const uniqueList = Array.from(
    new Map(filtered.map((t) => [String(t.id), t])).values()
  );

  const clinicalItems: any[] = [];
  const versementItems: any[] = [];

  uniqueList.forEach((t) => {
    if (isVersementTreatment(t)) {
      versementItems.push(t);
    } else {
      clinicalItems.push(t);
    }
  });

  const groupsMap = new Map<string, any[]>();
  const groupsByGid = new Map<string, string[]>();
  const groupsByTooth = new Map<string, string[]>();

  const registerIndex = (map: Map<string, string[]>, idxKey: string, groupKey: string) => {
    if (!idxKey) return;
    const list = map.get(idxKey) || [];
    if (!list.includes(groupKey)) {
      list.push(groupKey);
      map.set(idxKey, list);
    }
  };

  clinicalItems.forEach((t) => {
    const teeth = normalizeToothKeys(t);
    const toothKey = teeth.join(",") || "general";
    const gid = String(t.groupId || t.id || "").trim() || String(t.id);
    const groupKey = `${toothKey}|${gid}`;

    const list = groupsMap.get(groupKey) || [];
    list.push(t);
    groupsMap.set(groupKey, list);

    registerIndex(groupsByGid, gid, groupKey);
    registerIndex(groupsByGid, String(t.id), groupKey);
    registerIndex(groupsByTooth, toothKey, groupKey);
    teeth.forEach((tooth) => registerIndex(groupsByTooth, tooth, groupKey));
  });

  const computeTempGroupRemaining = (items: any[]): number => {
    const clinical = items.filter((item) => !isVersementTreatment(item));
    const explicitBudget = Math.max(...clinical.map((item) => Number(item.globalEstimatedPrice || 0)), 0);
    const totalWorkDone = clinical.reduce((sum, item) => sum + (Number(item.price) || 0), 0);
    const effectivePrice = explicitBudget > 0 ? explicitBudget : totalWorkDone;
    const paid = items.reduce(
      (sum, item) => sum + (isVersementTreatment(item) ? (Number(item.paid) || Number(item.price) || 0) : (Number(item.paid) || 0)),
      0
    );
    return Math.max(0, effectivePrice - paid);
  };

  // Attach Versement records to their corresponding clinical treatment group
  versementItems.forEach((v) => {
    const vTeeth = normalizeToothKeys(v);
    const vToothKey = vTeeth.join(",") || "general";
    const vGid = String(v.groupId || "").trim();

    // 1. Exact (toothKey | groupId) match
    if (vGid && groupsMap.has(`${vToothKey}|${vGid}`)) {
      groupsMap.get(`${vToothKey}|${vGid}`)!.push(v);
      return;
    }

    // 2. Match by groupId / primary treatment id (handles cases where toothNumber was edited later)
    if (vGid && groupsByGid.has(vGid)) {
      const candidates = groupsByGid.get(vGid)!;
      const withDebt = candidates.filter((gk) => computeTempGroupRemaining(groupsMap.get(gk) || []) > 0);
      const targetKey = withDebt[0] || candidates[0];
      if (targetKey && groupsMap.has(targetKey)) {
        groupsMap.get(targetKey)!.push(v);
        return;
      }
    }

    // 3. Fallback: match by tooth key if a clinical group on that tooth has unpaid balance
    if (vToothKey !== "general") {
      const toothCandidates = [
        ...(groupsByTooth.get(vToothKey) || []),
        ...vTeeth.flatMap((tooth) => groupsByTooth.get(tooth) || []),
      ];
      const uniqueCandidates = Array.from(new Set(toothCandidates));
      const withDebt = uniqueCandidates.filter((gk) => computeTempGroupRemaining(groupsMap.get(gk) || []) > 0);
      if (withDebt.length > 0) {
        groupsMap.get(withDebt[0])!.push(v);
        return;
      }
    }

    // 4. Unmatched versement (standalone)
    const fallbackKey = `${vToothKey}|${vGid || v.id}`;
    const list = groupsMap.get(fallbackKey) || [];
    list.push(v);
    groupsMap.set(fallbackKey, list);
  });

  const summaries: TreatmentGroupSummary[] = [];
  groupsMap.forEach((items, groupKey) => {
    const clinicalInGroup = items.filter((t) => !isVersementTreatment(t));
    const explicitBudget = Math.max(
      ...clinicalInGroup.map((t) => Number(t.globalEstimatedPrice || 0)),
      0
    );
    const totalWorkDone = clinicalInGroup.reduce(
      (sum, t) => sum + (Number(t.price) || 0),
      0
    );
    const globalBudget = explicitBudget > 0 ? explicitBudget : totalWorkDone;
    const effectivePrice = globalBudget;
    const totalPaid = items.reduce(
      (sum, t) =>
        sum +
        (isVersementTreatment(t)
          ? Number(t.paid) || Number(t.price) || 0
          : Number(t.paid) || 0),
      0
    );
    const credit = Math.max(0, effectivePrice - totalPaid);

    const sortedClinical = [...clinicalInGroup].sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    const sortedAll = [...items].sort(
      (a, b) => new Date(b.date || 0).getTime() - new Date(a.date || 0).getTime()
    );
    const primaryTreatment = sortedClinical[0] || sortedAll[0];

    summaries.push({
      groupKey,
      items,
      primaryTreatment,
      effectivePrice,
      totalWorkDone,
      globalBudget,
      totalPaid,
      credit,
    });
  });

  return summaries;
};

export const isSoinTreatment = (t: any): boolean => {
  if (!t || isVersementTreatment(t)) return false;
  if (
    t.type === "Parodontologie" ||
    t.type === "Prothèse" ||
    t.type === "Orthodontie" ||
    t.type === "Esthétique" ||
    t.type === "Autre acte général" ||
    t.type === "Radiologie"
  ) {
    return false;
  }

  const typeStr = `${t.type || ""} ${t.acte_realise || ""}`.toLowerCase();

  if (
    t.type === "Urgence" ||
    typeStr.includes("urgence") ||
    typeStr.includes("abcès") ||
    typeStr.includes("abces") ||
    typeStr.includes("drainage") ||
    typeStr.includes("ouverture de chambre") ||
    typeStr.includes("alvéolite") ||
    typeStr.includes("alveolite") ||
    (t.type !== "Soin dentaire" &&
      (typeStr.includes("pansement calmant") ||
        (typeStr.includes("calmant") &&
          (typeStr.includes("eug") || typeStr.includes("irm")))))
  ) {
    return false;
  }

  if (
    t.type === "Visite" ||
    typeStr.includes("visite") ||
    typeStr.includes("consultation") ||
    typeStr.includes("contrôle") ||
    typeStr.includes("controle") ||
    typeStr.includes("devis") ||
    typeStr.includes("bilan dentaire") ||
    typeStr.includes("lecture radio") ||
    typeStr.includes("certificat")
  ) {
    return false;
  }

  if (
    t.type === "Chirurgie" ||
    typeStr.includes("chirurgie") ||
    typeStr.includes("extraction") ||
    typeStr.includes("جراحة") ||
    typeStr.includes("قلع") ||
    typeStr.includes("alveo") ||
    typeStr.includes("alvéol") ||
    typeStr.includes("suture")
  ) {
    return false;
  }

  return (
    t.type === "Soin dentaire" ||
    typeStr.includes("soin") ||
    typeStr.includes("pulpotec") ||
    typeStr.includes("obturation") ||
    typeStr.includes("composite") ||
    typeStr.includes("amalgame") ||
    typeStr.includes("pansement") ||
    typeStr.includes("calmant") ||
    typeStr.includes("cavité") ||
    typeStr.includes("cavite") ||
    typeStr.includes("dent ouverte") ||
    typeStr.includes("endo") ||
    typeStr.includes("pulpectomie") ||
    typeStr.includes("علاج") ||
    typeStr.includes("عصب")
  );
};

const resolvePatientToothStatesArg = (
  patientOrStates?: any,
  patientId?: string | number
): Record<string, string> | null => {
  if (!patientOrStates) return null;
  if (Array.isArray(patientOrStates)) {
    if (patientId === undefined) return null;
    const match = patientOrStates.find(
      (p) =>
        p &&
        (String(p.id) === String(patientId) ||
          String(p.patient_id) === String(patientId))
    );
    return match ? getPatientToothStates(match) : null;
  }
  if (
    typeof patientOrStates === "object" &&
    ("toothStates" in patientOrStates ||
      "tooth_states" in patientOrStates ||
      "id" in patientOrStates ||
      "full_name" in patientOrStates)
  ) {
    return getPatientToothStates(patientOrStates);
  }
  if (typeof patientOrStates === "object") {
    return patientOrStates as Record<string, string>;
  }
  return null;
};

const getUnfinishedSoinTeethSet = (
  groups: TreatmentGroupSummary[],
  toothStates: Record<string, string> | null
): Set<string> => {
  const unfinished = new Set<string>();
  if (!toothStates) return unfinished;
  groups.forEach((g) => {
    g.items.forEach((t) => {
      if (!isSoinTreatment(t)) return;
      const teeth = normalizeToothKeys(t).filter((tooth) => /^\d{2}$/.test(tooth));
      teeth.forEach((tooth) => {
        if (toothStates[tooth] !== "termine") {
          unfinished.add(tooth);
        }
      });
    });
  });
  return unfinished;
};

const isGroupOnUnfinishedSoinTooth = (
  g: TreatmentGroupSummary,
  unfinishedSoinTeeth: Set<string>
): boolean => {
  if (unfinishedSoinTeeth.size === 0) return false;
  return g.items.some(
    (t) =>
      !isVersementTreatment(t) &&
      normalizeToothKeys(t).some((tooth) => unfinishedSoinTeeth.has(tooth))
  );
};

export const isOrthodontieTreatment = (t: any): boolean => {
  if (!t || isVersementTreatment(t)) return false;
  if (t.odfData) return true;
  const typeLower = (t.type || "").toLowerCase().trim();
  if (typeLower === "orthodontie") return true;
  if (
    typeLower === "soin dentaire" ||
    typeLower === "chirurgie" ||
    typeLower === "visite" ||
    typeLower === "urgence" ||
    typeLower === "couronne" ||
    typeLower === "prothèse" ||
    typeLower === "prothese" ||
    typeLower === "bridge" ||
    typeLower === "parodontologie" ||
    typeLower === "esthétique" ||
    typeLower === "esthetique" ||
    typeLower === "autre acte général" ||
    typeLower === "radiologie"
  ) {
    return false;
  }
  const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.description || ""} ${t.motif || ""}`.toLowerCase();
  return (
    typeStr.includes("orthodont") ||
    /\bodf\b/.test(typeStr) ||
    typeStr.includes("تقويم")
  );
};

const isOrthodontieGroup = (g: TreatmentGroupSummary): boolean =>
  g.items.some((t) => isOrthodontieTreatment(t)) ||
  String(g.groupKey || "").toLowerCase().includes("orthodont");

export const getPatientCreditSummary = (
  treatments: any[],
  patientId?: string | number,
  patientOrToothStates?: any
): PatientCreditSummary => {
  const groups = getPatientTreatmentGroups(treatments, patientId);
  const resolvedToothStates = resolvePatientToothStatesArg(
    patientOrToothStates,
    patientId
  );
  const unfinishedSoinTeeth = getUnfinishedSoinTeethSet(groups, resolvedToothStates);

  const items: UnifiedCreditItem[] = [];
  let totalCredit = 0;
  let totalPrice = 0;
  let totalPaid = 0;

  groups.forEach((g, idx) => {
    totalPrice += g.effectivePrice;
    totalPaid += g.totalPaid;
    const isPendingSoin = isGroupOnUnfinishedSoinTooth(g, unfinishedSoinTeeth);
    const isOdfGroup = isOrthodontieGroup(g);
    if (g.credit > 0 && !isPendingSoin && !isOdfGroup) {
      totalCredit += g.credit;
      const primary = g.primaryTreatment;
      const teeth = normalizeToothKeys(primary);
      const teethDisplay = teeth.length > 0 ? teeth.join(", ") : "Général";
      const actName =
        primary?.acte_realise ||
        primary?.type ||
        primary?.description ||
        primary?.motif ||
        "Acte clinique";

      items.push({
        id: `${String(primary?.groupId || primary?.id || "credit")}-${idx}`,
        primaryTreatment: primary,
        actName,
        teethDisplay,
        date: primary?.date,
        totalPrice: g.effectivePrice,
        totalPaid: g.totalPaid,
        credit: g.credit,
      });
    }
  });

  items.sort((a, b) => {
    const da = a.date ? new Date(a.date).getTime() : 0;
    const db = b.date ? new Date(b.date).getTime() : 0;
    return db - da;
  });

  return { totalCredit, totalPrice, totalPaid, groups, items };
};

export const getPatientTodayFinancialSummary = (
  patientId: string | number,
  treatments: any[],
  targetDateStr: string,
  patientOrToothStates?: any
): {
  paidToday: number;
  remainingToday: number;
  dueToday: number;
  hasActivity: boolean;
  totalPatientCredit: number;
} => {
  const paidResult = getPatientPaidOnDate(patientId, treatments, targetDateStr);
  const creditSummary = getPatientCreditSummary(
    treatments,
    patientId,
    patientOrToothStates
  );
  const resolvedToothStates = resolvePatientToothStatesArg(
    patientOrToothStates,
    patientId
  );
  const unfinishedSoinTeeth = getUnfinishedSoinTeethSet(
    creditSummary.groups,
    resolvedToothStates
  );

  const touchedTodayGroups = creditSummary.groups.filter((g) =>
    g.items.some((t) => hasTreatmentActivityOnDate(t, targetDateStr))
  );

  const remainingOnTouched = touchedTodayGroups.reduce(
    (sum, g) =>
      sum +
      (isGroupOnUnfinishedSoinTooth(g, unfinishedSoinTeeth) || isOrthodontieGroup(g)
        ? 0
        : g.credit),
    0
  );
  const remainingToday =
    creditSummary.totalCredit <= 0 ? 0 : remainingOnTouched;
  const paidToday = paidResult.totalPaid || 0;
  const dueToday = paidToday + remainingToday;

  return {
    paidToday,
    remainingToday,
    dueToday,
    hasActivity: paidResult.hasActivity || touchedTodayGroups.length > 0,
    totalPatientCredit: creditSummary.totalCredit,
  };
};

export const calculatePatientDebt = (
  treatments: Treatment[],
  patientId: string,
  patientOrPatients?: any
): number => {
  return getPatientCreditSummary(treatments, patientId, patientOrPatients).totalCredit;
};

export const calculateTotalDebt = (
  treatments: Treatment[],
  patients?: any[]
): number => {
  const byPatient = new Map<string, Treatment[]>();
  (treatments || []).forEach((t) => {
    const pid = String(t.patientId || (t as any).patient_id || "");
    if (!pid) return;
    const list = byPatient.get(pid) || [];
    list.push(t);
    byPatient.set(pid, list);
  });
  let total = 0;
  byPatient.forEach((list, pid) => {
    total += getPatientCreditSummary(list, pid, patients).totalCredit;
  });
  return total;
};

export const getDebtPatients = (patients: DossierPatient[], treatments: Treatment[]) => {
  return patients.map(p => ({
    ...p,
    debt: calculatePatientDebt(treatments, p.id, p)
  })).filter(p => p.debt > 0);
};

export const getPatientToothStates = (patient: any): Record<string, string> => {
  if (!patient) return {};
  if (patient.toothStates && typeof patient.toothStates === 'object' && !Array.isArray(patient.toothStates)) {
    return patient.toothStates as Record<string, string>;
  }
  const raw = patient.tooth_states;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    } catch {}
  } else if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, string>;
  }
  return {};
};

export const hasPatientIncompleteTreatments = (patient: any, treatments: any[]): boolean => {
  if (!patient || !Array.isArray(treatments) || treatments.length === 0) return false;
  const pid = String(patient.patient_id || patient.id);
  const toothStates = getPatientToothStates(patient);

  return treatments.some((t) => {
    if (String(t.patientId || t.patient_id) !== pid) return false;
    if (!isSoinTreatment(t)) return false;
    const teeth = normalizeToothKeys(t).filter((tooth) => /^\d{2}$/.test(tooth));
    if (teeth.length === 0) return false;
    return teeth.some((tooth) => toothStates[tooth] !== 'termine');
  });
};

export const normalizeDoctorName = (name?: string | null): string =>
  (name || '').trim().replace(/\s+/g, ' ').toLowerCase();

export const getNormalizedDoctorIdentity = (name?: string | null): string =>
  normalizeDoctorIdentityKey(name);

export const resolvePerformingDoctor = (
  currentDoctor?: { id?: string | null; name?: string | null } | null,
  currentUser?: string | null,
  loginRole?: 'doctor' | 'nurse' | null,
  registeredDoctors?: { id: string; name: string }[]
): { doctor: string; doctorId?: string } | null => {
  if (loginRole === 'nurse') return null;
  if (currentDoctor?.name && currentDoctor.name.trim()) {
    return {
      doctor: currentDoctor.name.trim(),
      doctorId: currentDoctor.id ? String(currentDoctor.id).trim() : undefined,
    };
  }
  const cleanUser = (currentUser || '').trim();
  if (cleanUser && !/^inf\.?\b|^infirmi[eè]re$/i.test(cleanUser)) {
    const normUser = getNormalizedDoctorIdentity(cleanUser);
    const matched = (registeredDoctors || []).find(
      (d) => getNormalizedDoctorIdentity(d.name) === normUser
    );
    return {
      doctor: matched?.name || cleanUser,
      doctorId: matched?.id,
    };
  }
  return null;
};

export const isTreatmentByCurrentDoctor = (
  recordDoctor?: string | null,
  recordDoctorId?: string | null,
  currentDoctor?: { id?: string | null; name?: string | null } | null,
  currentUser?: string | null,
  loginRole?: 'doctor' | 'nurse' | null
): boolean => {
  if (loginRole === 'nurse') return false;

  const activeDocId = currentDoctor?.id ? String(currentDoctor.id).trim() : '';
  const activeDocName =
    (currentDoctor?.name || '').trim() ||
    (currentUser && !/^inf\.?\b|^infirmi[eè]re$/i.test(currentUser.trim())
      ? currentUser.trim()
      : '');

  if (!activeDocId && !activeDocName) return false;

  const txDocId = recordDoctorId ? String(recordDoctorId).trim() : '';
  const txDocName = (recordDoctor || '').trim();

  if (txDocId && activeDocId) {
    return txDocId === activeDocId;
  }

  const normTx = getNormalizedDoctorIdentity(txDocName);
  const normActive = getNormalizedDoctorIdentity(activeDocName);
  if (normTx && normActive) {
    return normTx === normActive;
  }

  return false;
};

export const getOtherDoctorDisplayName = (
  recordDoctor?: string | null,
  recordDoctorId?: string | null,
  currentDoctor?: { id?: string | null; name?: string | null } | null,
  currentUser?: string | null,
  loginRole?: 'doctor' | 'nurse' | null,
  registeredDoctors?: { id: string; name: string }[],
  fallbackDoctor?: string | null,
  fallbackDoctorId?: string | null
): string | null => {
  const hasExplicitDoctor = Boolean(
    (recordDoctor || '').trim() || (recordDoctorId || '').trim()
  );
  const rawDocId = hasExplicitDoctor ? recordDoctorId : fallbackDoctorId;
  const rawDocName = hasExplicitDoctor ? recordDoctor : fallbackDoctor;

  const txDocId = rawDocId ? String(rawDocId).trim() : '';
  const resolvedRef = resolveEffectiveDoctorReference(
    rawDocName,
    txDocId,
    registeredDoctors || []
  );
  const effectiveDocName = (resolvedRef.doctor || rawDocName || '').trim();
  const effectiveDocId = resolvedRef.doctorId || txDocId;
  if (!effectiveDocName) return null;
  if (/^inf\.?\b|^infirmi[eè]re$/i.test(effectiveDocName)) return null;

  if (
    isTreatmentByCurrentDoctor(
      effectiveDocName,
      effectiveDocId,
      currentDoctor,
      currentUser,
      loginRole
    )
  ) {
    return null;
  }

  return effectiveDocName;
};

export const matchesDoctorFilter = (
  recordDoctor?: string | null,
  selectedDoctor?: string | null,
  fallbackDoctor?: string | null
): boolean => {
  const target = normalizeDoctorName(selectedDoctor);
  if (!target) return true;
  const primary = normalizeDoctorName(recordDoctor);
  const fallback = normalizeDoctorName(fallbackDoctor);
  const effective = primary || fallback;
  return effective === target;
};

export interface DoctorColorTheme {
  cardIdle: string;
  cardSelected: string;
  iconBg: string;
  titleText: string;
  checkText: string;
  badgeClass: string;
  badgeIconClass: string;
  waitBtnActive: string;
  waitBtnIdle: string;
  apptBtnActive: string;
  apptBtnIdle: string;
  buttonBgHex: string;
}

export const DOCTOR_COLOR_THEMES: DoctorColorTheme[] = [
  {
    cardIdle: 'bg-sky-200/90 border-sky-400 hover:bg-sky-300/85 hover:border-sky-500',
    cardSelected: 'bg-sky-300 border-sky-600 ring-2 ring-sky-500/45 shadow-sm',
    iconBg: 'bg-sky-700 text-white',
    titleText: 'text-sky-950',
    checkText: 'text-sky-800',
    badgeClass: 'bg-[#78b0e9] text-sky-950 border-sky-400',
    badgeIconClass: 'text-sky-700',
    waitBtnActive: 'bg-sky-700 text-white border-sky-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-sky-950 border-sky-400/70',
    apptBtnActive: 'bg-sky-900 text-white border-sky-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-sky-950 border-sky-400/70',
    buttonBgHex: '#0284c7',
  },
  {
    cardIdle: 'bg-emerald-200/90 border-emerald-400 hover:bg-emerald-300/85 hover:border-emerald-500',
    cardSelected: 'bg-emerald-300 border-emerald-600 ring-2 ring-emerald-500/45 shadow-sm',
    iconBg: 'bg-emerald-700 text-white',
    titleText: 'text-emerald-950',
    checkText: 'text-emerald-800',
    badgeClass: 'bg-[#5aeaa1] text-emerald-950 border-emerald-400',
    badgeIconClass: 'text-emerald-700',
    waitBtnActive: 'bg-emerald-700 text-white border-emerald-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-emerald-950 border-emerald-400/70',
    apptBtnActive: 'bg-emerald-900 text-white border-emerald-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-emerald-950 border-emerald-400/70',
    buttonBgHex: '#059669',
  },
  {
    cardIdle: 'bg-violet-200/90 border-violet-400 hover:bg-violet-300/85 hover:border-violet-500',
    cardSelected: 'bg-violet-300 border-violet-600 ring-2 ring-violet-500/45 shadow-sm',
    iconBg: 'bg-violet-700 text-white',
    titleText: 'text-violet-950',
    checkText: 'text-violet-800',
    badgeClass: 'bg-[#9f8df6] text-violet-950 border-violet-400',
    badgeIconClass: 'text-violet-700',
    waitBtnActive: 'bg-violet-700 text-white border-violet-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-violet-950 border-violet-400/70',
    apptBtnActive: 'bg-violet-900 text-white border-violet-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-violet-950 border-violet-400/70',
    buttonBgHex: '#7c3aed',
  },
  {
    cardIdle: 'bg-amber-200/90 border-amber-400 hover:bg-amber-300/85 hover:border-amber-500',
    cardSelected: 'bg-amber-300 border-amber-600 ring-2 ring-amber-500/45 shadow-sm',
    iconBg: 'bg-amber-700 text-white',
    titleText: 'text-amber-950',
    checkText: 'text-amber-800',
    badgeClass: 'bg-amber-100 text-amber-950 border-amber-400',
    badgeIconClass: 'text-amber-700',
    waitBtnActive: 'bg-amber-700 text-white border-amber-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-amber-950 border-amber-400/70',
    apptBtnActive: 'bg-amber-900 text-white border-amber-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-amber-950 border-amber-400/70',
    buttonBgHex: '#d97706',
  },
  {
    cardIdle: 'bg-rose-200/90 border-rose-400 hover:bg-rose-300/85 hover:border-rose-500',
    cardSelected: 'bg-rose-300 border-rose-600 ring-2 ring-rose-500/45 shadow-sm',
    iconBg: 'bg-rose-700 text-white',
    titleText: 'text-rose-950',
    checkText: 'text-rose-800',
    badgeClass: 'bg-rose-100 text-rose-950 border-rose-400',
    badgeIconClass: 'text-rose-700',
    waitBtnActive: 'bg-rose-700 text-white border-rose-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-rose-950 border-rose-400/70',
    apptBtnActive: 'bg-rose-900 text-white border-rose-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-rose-950 border-rose-400/70',
    buttonBgHex: '#e11d48',
  },
  {
    cardIdle: 'bg-teal-200/90 border-teal-400 hover:bg-teal-300/85 hover:border-teal-500',
    cardSelected: 'bg-teal-300 border-teal-600 ring-2 ring-teal-500/45 shadow-sm',
    iconBg: 'bg-teal-700 text-white',
    titleText: 'text-teal-950',
    checkText: 'text-teal-800',
    badgeClass: 'bg-teal-100 text-teal-950 border-teal-400',
    badgeIconClass: 'text-teal-700',
    waitBtnActive: 'bg-teal-700 text-white border-teal-700 shadow-xs',
    waitBtnIdle: 'bg-white/95 hover:bg-white text-teal-950 border-teal-400/70',
    apptBtnActive: 'bg-teal-900 text-white border-teal-900 shadow-xs',
    apptBtnIdle: 'bg-white/95 hover:bg-white text-teal-950 border-teal-400/70',
    buttonBgHex: '#0d9488',
  },
];

export const getDoctorColorThemeForName = (
  docName: string | null | undefined,
  doctorList: Array<{ name?: string | null }>,
  fallbackIdx = 0
): DoctorColorTheme => {
  if (docName && doctorList.length > 0) {
    const idx = doctorList.findIndex((doc) => matchesDoctorFilter(doc.name, docName));
    if (idx >= 0) {
      return DOCTOR_COLOR_THEMES[idx % DOCTOR_COLOR_THEMES.length];
    }
  }
  return DOCTOR_COLOR_THEMES[fallbackIdx % DOCTOR_COLOR_THEMES.length];
};

export const getVisibleDoctorOptions = <
  T extends { id?: string; name?: string | null; visible?: boolean }
>(
  registeredDoctors: T[] = [],
  publicDoctors: T[] = []
): T[] => {
  const hiddenNorms = new Set(
    registeredDoctors
      .filter((d) => d?.visible === false)
      .map((d) => normalizeDoctorName(d?.name))
      .filter(Boolean)
  );
  const source = registeredDoctors.length > 0 ? registeredDoctors : publicDoctors;
  const seen = new Set<string>();
  return source.filter((doc) => {
    if (doc?.visible === false) return false;
    const norm = normalizeDoctorName(doc?.name);
    if (!norm || hiddenNorms.has(norm) || seen.has(norm)) return false;
    seen.add(norm);
    return true;
  });
};

export interface ClinicPerformingDoctorOption {
  id?: string;
  name: string;
  isPrimary?: boolean;
  isPatientDoctor?: boolean;
  isCurrentPrincipal?: boolean;
}

export const resolveActivePrincipalDoctor = (params: {
  currentDoctor?: { id?: string | null; name?: string | null; isPrimary?: boolean } | null;
  currentUser?: string | null;
  loginRole?: 'doctor' | 'nurse' | null;
  registeredDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
  publicDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
}): { doctor: string; doctorId?: string; isPrimary?: boolean } | null => {
  const { currentDoctor, currentUser, loginRole, registeredDoctors = [], publicDoctors = [] } = params;
  if (loginRole === 'nurse') return null;

  const resolved = resolvePerformingDoctor(currentDoctor, currentUser, loginRole, registeredDoctors);
  if (resolved) {
    const allDocs = [...registeredDoctors, ...publicDoctors];
    const matched = allDocs.find(
      (d) =>
        (resolved.doctorId && String(d.id).trim() === String(resolved.doctorId).trim()) ||
        getNormalizedDoctorIdentity(d.name) === getNormalizedDoctorIdentity(resolved.doctor)
    );
    return {
      doctor: resolved.doctor,
      doctorId: resolved.doctorId || matched?.id,
      isPrimary:
        typeof currentDoctor?.isPrimary === 'boolean'
          ? currentDoctor.isPrimary
          : matched
          ? Boolean(matched.isPrimary)
          : true,
    };
  }

  const allDocs = [...registeredDoctors, ...publicDoctors];
  const primary = allDocs.find((d) => d.isPrimary && d.visible !== false) || allDocs.find((d) => d.visible !== false) || allDocs[0];
  if (primary?.name?.trim()) {
    return {
      doctor: primary.name.trim(),
      doctorId: primary.id ? String(primary.id).trim() : undefined,
      isPrimary: Boolean(primary.isPrimary ?? true),
    };
  }

  return null;
};

export const shouldPromptPerformingDoctor = (params: {
  patientDoctor?: string | null;
  patientDoctorId?: string | null;
  currentDoctor?: { id?: string | null; name?: string | null; isPrimary?: boolean } | null;
  currentUser?: string | null;
  loginRole?: 'doctor' | 'nurse' | null;
  registeredDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
  publicDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
  lockedDoctorName?: string | null;
  role?: 'doctor' | 'nurse' | null;
}): boolean => {
  const {
    patientDoctor,
    patientDoctorId,
    currentDoctor,
    currentUser,
    loginRole,
    registeredDoctors = [],
    publicDoctors = [],
    lockedDoctorName,
    role,
  } = params;

  if (role === 'nurse' || loginRole === 'nurse') return false;
  if (lockedDoctorName && lockedDoctorName.trim()) return false;
  if (currentDoctor && currentDoctor.isPrimary === false) return false;

  const cleanPatientDoctor = (patientDoctor || '').trim();
  if (!cleanPatientDoctor) return false;

  const allDoctors = [...registeredDoctors, ...publicDoctors];
  const resolvedPatientDoctor = resolveEffectiveDoctorReference(
    cleanPatientDoctor,
    patientDoctorId,
    allDoctors
  );
  const effectivePatientDoctor = resolvedPatientDoctor.doctor || cleanPatientDoctor;

  const activePrincipal = resolveActivePrincipalDoctor({
    currentDoctor,
    currentUser,
    loginRole,
    registeredDoctors,
    publicDoctors,
  });

  if (!activePrincipal?.doctor) return false;
  if (activePrincipal.isPrimary === false) return false;

  return (
    getNormalizedDoctorIdentity(effectivePatientDoctor) !==
    getNormalizedDoctorIdentity(activePrincipal.doctor)
  );
};

export const getClinicPerformingDoctorOptions = (params: {
  patientDoctor?: string | null;
  patientDoctorId?: string | null;
  currentDoctor?: { id?: string | null; name?: string | null; isPrimary?: boolean } | null;
  currentUser?: string | null;
  loginRole?: 'doctor' | 'nurse' | null;
  registeredDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
  publicDoctors?: Array<{ id: string; name: string; isPrimary?: boolean; visible?: boolean }>;
}): ClinicPerformingDoctorOption[] => {
  const {
    patientDoctor,
    patientDoctorId,
    currentDoctor,
    currentUser,
    loginRole,
    registeredDoctors = [],
    publicDoctors = [],
  } = params;

  const activePrincipal = resolveActivePrincipalDoctor({
    currentDoctor,
    currentUser,
    loginRole,
    registeredDoctors,
    publicDoctors,
  });

  const allDoctors = [...registeredDoctors, ...publicDoctors];
  const resolvedPatientDoc = resolveEffectiveDoctorReference(
    patientDoctor,
    patientDoctorId,
    allDoctors
  );
  const effectivePatientDocName = resolvedPatientDoc.doctor || (patientDoctor || '').trim();
  const effectivePatientDocId = resolvedPatientDoc.doctorId || patientDoctorId;

  const patientDocNorm = getNormalizedDoctorIdentity(effectivePatientDocName);
  const principalDocNorm = getNormalizedDoctorIdentity(activePrincipal?.doctor);

  const hiddenNorms = new Set(
    allDoctors
      .filter((d) => d?.visible === false)
      .map((d) => getNormalizedDoctorIdentity(d?.name))
      .filter(Boolean)
  );

  const merged: ClinicPerformingDoctorOption[] = [];
  const seen = new Set<string>();

  const pushOption = (item: { id?: string | null; name?: string | null; isPrimary?: boolean; visible?: boolean }) => {
    const cleanName = (item.name || '').trim();
    if (!cleanName) return;
    if (item.visible === false) return;
    const norm = getNormalizedDoctorIdentity(cleanName);
    if (!norm || hiddenNorms.has(norm) || seen.has(norm)) return;
    seen.add(norm);
    merged.push({
      id: item.id ? String(item.id).trim() : undefined,
      name: cleanName,
      isPrimary: Boolean(item.isPrimary),
      isPatientDoctor: Boolean(patientDocNorm && norm === patientDocNorm),
      isCurrentPrincipal: Boolean(principalDocNorm && norm === principalDocNorm),
    });
  };

  if (effectivePatientDocName) {
    const matchedPatientDoc = allDoctors.find(
      (d) => getNormalizedDoctorIdentity(d.name) === patientDocNorm
    );
    pushOption({
      id: effectivePatientDocId || matchedPatientDoc?.id,
      name: matchedPatientDoc?.name || effectivePatientDocName,
      isPrimary: matchedPatientDoc?.isPrimary,
      visible: matchedPatientDoc?.visible,
    });
  }

  if (activePrincipal?.doctor) {
    pushOption({
      id: activePrincipal.doctorId,
      name: activePrincipal.doctor,
      isPrimary: activePrincipal.isPrimary ?? true,
    });
  }

  for (const doc of allDoctors) {
    pushOption(doc);
  }

  return merged;
};

export const isOdfClinicalTreatment = (t: any): boolean => {
  if (!t || isVersementTreatment(t)) return false;
  if (t.odfData) return true;
  const typeLower = (t.type || "").toLowerCase().trim();
  if (typeLower === "orthodontie") return true;
  if (
    typeLower === "soin dentaire" ||
    typeLower === "chirurgie" ||
    typeLower === "visite" ||
    typeLower === "urgence" ||
    typeLower === "couronne" ||
    typeLower === "prothèse" ||
    typeLower === "prothese" ||
    typeLower === "bridge" ||
    typeLower === "parodontologie" ||
    typeLower === "esthétique" ||
    typeLower === "esthetique" ||
    typeLower === "autre acte général" ||
    typeLower === "radiologie"
  ) {
    return false;
  }
  const subActs = Array.isArray(t.subSessions)
    ? t.subSessions.map((s: any) => s?.act || "").join(" ")
    : "";
  const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""} ${subActs}`.toLowerCase();
  return (
    typeStr.includes("orthodont") ||
    /\bodf\b/.test(typeStr) ||
    /\bortho\b/.test(typeStr) ||
    typeStr.includes("multi-attache") ||
    typeStr.includes("aligneur") ||
    typeStr.includes("disjoncteur") ||
    typeStr.includes("mainteneur d'espace") ||
    typeStr.includes("تقويم")
  );
};

const hasOdfText = (val: unknown): boolean =>
  typeof val === "string" && val.trim().length > 0;

export const hasPatientOdfDossierData = (patient: any): boolean => {
  const odf = patient?.odfDossier;
  if (!odf || typeof odf !== "object") return false;

  if (hasOdfText(odf.motifConsultation)) return true;

  const face = odf.examenDeFace;
  if (
    face &&
    (hasOdfText(face.symetrie) ||
      hasOdfText(face.egaliteEtages) ||
      hasOdfText(face.etageInferieur) ||
      hasOdfText(face.sourireGingival) ||
      hasOdfText(face.observations))
  ) {
    return true;
  }

  const profil = odf.examenDeProfil;
  if (
    profil &&
    (hasOdfText(profil.profil) ||
      hasOdfText(profil.planFrancfort) ||
      hasOdfText(profil.angleNasoLabial) ||
      hasOdfText(profil.levres) ||
      hasOdfText(profil.observations))
  ) {
    return true;
  }

  const occlusion = odf.examenRelationsOcclusion;
  if (
    occlusion &&
    (hasOdfText(occlusion.relationMolaireGauche) ||
      hasOdfText(occlusion.relationMolaireDroit) ||
      hasOdfText(occlusion.relationCanineGauche) ||
      hasOdfText(occlusion.relationCanineDroit) ||
      hasOdfText(occlusion.ligneMediane) ||
      hasOdfText(occlusion.overjet) ||
      hasOdfText(occlusion.overbite) ||
      hasOdfText(occlusion.courbeDeSpee) ||
      (Array.isArray(occlusion.malocclusions) &&
        occlusion.malocclusions.some((m: unknown) => hasOdfText(m))) ||
      hasOdfText(occlusion.observations))
  ) {
    return true;
  }

  const espace = odf.examenEspaceEncombrement;
  if (
    espace &&
    (hasOdfText(espace.diasteme) ||
      hasOdfText(espace.encombrementArcadeSup) ||
      hasOdfText(espace.encombrementArcadeInf) ||
      hasOdfText(espace.formeArcade) ||
      hasOdfText(espace.hygiene) ||
      hasOdfText(espace.observations))
  ) {
    return true;
  }

  const etat = odf.examenEtatDentaire;
  if (
    etat &&
    (Object.keys(etat.demandesExo || {}).length > 0 ||
      Object.keys(etat.demandesSoins || {}).length > 0 ||
      Object.keys(etat.anomalies || {}).length > 0 ||
      hasOdfText(etat.demandeDetartrage) ||
      hasOdfText(etat.observations))
  ) {
    return true;
  }

  const ant = odf.antecedentOrthodontique;
  if (ant) {
    const typeApp = typeof ant.typeAppareil === "string" ? ant.typeAppareil.trim() : "";
    const arcade = typeof ant.arcade === "string" ? ant.arcade.trim() : "";
    const extractions =
      typeof ant.extractionsEffectuees === "string"
        ? ant.extractionsEffectuees.trim().toLowerCase()
        : "";
    if (
      ant.hasAntecedent === "Oui" ||
      (typeApp !== "" && typeApp !== "Aucun") ||
      hasOdfText(ant.typeAppareilAutre) ||
      (arcade !== "" && arcade !== "Non précisée") ||
      hasOdfText(ant.anneeTraitement) ||
      (extractions !== "" && extractions !== "non") ||
      hasOdfText(ant.dentsExtraites) ||
      hasOdfText(ant.actesRealises) ||
      hasOdfText(ant.observations)
    ) {
      return true;
    }
  }

  const reprise = odf.repriseTraitement;
  if (reprise) {
    const dejaPose =
      typeof reprise.appareilDejaPose === "string"
        ? reprise.appareilDejaPose.trim().toLowerCase()
        : "";
    const typeApp = typeof reprise.typeAppareil === "string" ? reprise.typeAppareil.trim() : "";
    const arcade = typeof reprise.arcade === "string" ? reprise.arcade.trim() : "";
    const extractions =
      typeof reprise.extractionsEffectuees === "string"
        ? reprise.extractionsEffectuees.trim().toLowerCase()
        : "";
    if (
      reprise.isReprise === "Oui" ||
      (dejaPose !== "" && dejaPose !== "non") ||
      (typeApp !== "" && typeApp !== "Aucun") ||
      hasOdfText(reprise.typeAppareilAutre) ||
      (arcade !== "" && arcade !== "Non précisée") ||
      hasOdfText(reprise.anneeDebut) ||
      (extractions !== "" && extractions !== "non") ||
      hasOdfText(reprise.dentsExtraites) ||
      hasOdfText(reprise.observations)
    ) {
      return true;
    }
  }

  const ceph = odf.cephalometrie;
  if (
    ceph &&
    (hasOdfText(ceph.photoUrl) ||
      (Array.isArray(ceph.landmarks) && ceph.landmarks.length > 0) ||
      (Array.isArray(ceph.results) && ceph.results.length > 0) ||
      hasOdfText(ceph.notes) ||
      hasOdfText(ceph.classification))
  ) {
    return true;
  }

  const plan = odf.planDeTraitement;
  if (
    plan &&
    (hasOdfText(plan.planText) ||
      hasOdfText(plan.dureeValeur) ||
      hasOdfText(plan.dureeMois) ||
      hasOdfText(plan.dureeSeances) ||
      hasOdfText(plan.prixTotal))
  ) {
    return true;
  }

  if (
    Array.isArray(odf.bilanCliniqueInitial) &&
    odf.bilanCliniqueInitial.some((row: any) => hasOdfText(row?.description))
  ) {
    return true;
  }

  if (Array.isArray(odf.seances) && odf.seances.length > 0) return true;
  if (Array.isArray(odf.collagesBrackets) && odf.collagesBrackets.length > 0) return true;
  if (Array.isArray(odf.versements) && odf.versements.length > 0) return true;

  if (
    odf.prochainRdv &&
    (hasOdfText(odf.prochainRdv.date) || hasOdfText(odf.prochainRdv.observations))
  ) {
    return true;
  }

  return false;
};

export const hasPatientOdf = (patient: any, treatments: any[]): boolean => {
  if (!patient) return false;
  if (hasPatientOdfDossierData(patient)) return true;
  const pid = String(patient.id);
  return (treatments || []).some(
    (t) => String(t?.patientId || t?.patient_id) === pid && isOdfClinicalTreatment(t)
  );
};

export const isProtheseClinicalTreatment = (t: any): boolean => {
  if (!t || isVersementTreatment(t)) return false;
  if (t.protheseTotaleData || t.bridgeData || t.implantologieData) {
    return true;
  }
  const typeLower = (t.type || "").toLowerCase().trim();
  if (
    typeLower === "prothèse" ||
    typeLower === "prothese" ||
    typeLower === "couronne" ||
    typeLower === "bridge"
  ) {
    return true;
  }
  if (
    typeLower === "soin dentaire" ||
    typeLower === "chirurgie" ||
    typeLower === "visite" ||
    typeLower === "urgence" ||
    typeLower === "orthodontie" ||
    typeLower === "parodontologie" ||
    typeLower === "esthétique" ||
    typeLower === "esthetique" ||
    typeLower === "autre acte général" ||
    typeLower === "radiologie"
  ) {
    return false;
  }
  const subActs = Array.isArray(t.subSessions)
    ? t.subSessions.map((s: any) => s?.act || "").join(" ")
    : "";
  const typeStr = `${t.type || ""} ${t.acte_realise || ""} ${t.motif || ""} ${t.description || ""} ${subActs}`.toLowerCase();
  if (
    typeStr.includes("orthodont") ||
    /\bodf\b/.test(typeStr)
  ) {
    return false;
  }
  return (
    typeStr.includes("proth") ||
    typeStr.includes("couronne") ||
    typeStr.includes("crown") ||
    typeStr.includes("bridge") ||
    typeStr.includes("implant") ||
    typeStr.includes("stellite") ||
    typeStr.includes("inlay-core") ||
    typeStr.includes("faux moignon") ||
    typeStr.includes("rebasage") ||
    /\bpac\b/.test(typeStr) ||
    /\bpap\b/.test(typeStr) ||
    typeStr.includes("adjointe") ||
    typeStr.includes("amovible") ||
    typeStr.includes("طقم") ||
    typeStr.includes("جسر") ||
    typeStr.includes("تاج") ||
    typeStr.includes("بدلة") ||
    typeStr.includes("زرع")
  );
};

export const hasPatientProthese = (patient: any, treatments: any[]): boolean => {
  if (!patient) return false;
  const pid = String(patient.id);
  return (treatments || []).some(
    (t) => String(t?.patientId || t?.patient_id) === pid && isProtheseClinicalTreatment(t)
  );
};

const normalizeIsoDatePart = (val: unknown): string => {
  if (typeof val !== "string") return "";
  const trimmed = val.trim();
  const match = trimmed.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : "";
};

const addOdfIntervalToIso = (
  baseIso: string,
  valeur: number,
  unite?: string
): string => {
  const clean = normalizeIsoDatePart(baseIso);
  if (!clean || !Number.isFinite(valeur) || valeur <= 0) return "";
  const [y, m, d] = clean.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (Number.isNaN(dt.getTime())) return "";
  if (unite === "Mois") {
    dt.setUTCMonth(dt.getUTCMonth() + Math.round(valeur));
  } else if (unite === "Semaines") {
    dt.setUTCDate(dt.getUTCDate() + Math.round(valeur) * 7);
  } else {
    dt.setUTCDate(dt.getUTCDate() + Math.round(valeur));
  }
  return dt.toISOString().slice(0, 10);
};

export const diffIsoDays = (laterIso: string, earlierIso: string): number | null => {
  const a = normalizeIsoDatePart(laterIso);
  const b = normalizeIsoDatePart(earlierIso);
  if (!a || !b) return null;
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const utcA = Date.UTC(ay, am - 1, ad);
  const utcB = Date.UTC(by, bm - 1, bd);
  return Math.round((utcA - utcB) / (1000 * 60 * 60 * 24));
};

export interface PatientOdfRdvInfo {
  allDates: string[];
  nextRdvDate: string | null;
  overdueDate: string | null;
  retardDays: number;
}

export const getPatientOdfRdvInfo = (
  patient: any,
  appointments: any[],
  todayStr: string
): PatientOdfRdvInfo => {
  const todayIso = normalizeIsoDatePart(todayStr) || toLocalISO(new Date());
  const pid = String(patient?.id ?? "");
  const dateSet = new Set<string>();

  const collectAppDate = (app: any) => {
    if (!app || app.status === "cancelled" || app.status === "completed") return;
    const d = normalizeIsoDatePart(app.date);
    if (d) dateSet.add(d);
  };

  if (Array.isArray(appointments) && pid) {
    appointments.forEach((a) => {
      if (String(a?.patientId ?? a?.patient_id ?? "") === pid) {
        collectAppDate(a);
      }
    });
  }
  if (Array.isArray(patient?.appointments)) {
    patient.appointments.forEach(collectAppDate);
  }
  if (
    patient?.appointment_date &&
    patient?.appointment_status !== "cancelled" &&
    patient?.status !== "finished" &&
    patient?.status !== "abandoned"
  ) {
    const legacyD = normalizeIsoDatePart(patient.appointment_date);
    if (legacyD) dateSet.add(legacyD);
  }

  const odf = patient?.odfDossier;
  if (odf && typeof odf === "object") {
    const seances = Array.isArray(odf.seances)
      ? [...odf.seances].sort((a: any, b: any) => {
          const da = normalizeIsoDatePart(a?.date);
          const db = normalizeIsoDatePart(b?.date);
          if (da !== db) return da.localeCompare(db);
          return (Number(a?.numero) || 0) - (Number(b?.numero) || 0);
        })
      : [];
    const lastSession = seances.length > 0 ? seances[seances.length - 1] : null;
    const lastSessionDate = normalizeIsoDatePart(lastSession?.date);
    const explicitProchain = normalizeIsoDatePart(odf?.prochainRdv?.date);
    const sessionNext =
      normalizeIsoDatePart(lastSession?.prochainRdvDate) ||
      (lastSessionDate && Number(lastSession?.prochainRdvValeur) > 0
        ? addOdfIntervalToIso(
            lastSessionDate,
            Number(lastSession.prochainRdvValeur),
            lastSession.prochainRdvUnite
          )
        : "");

    const resolvedOdfNext =
      explicitProchain &&
      lastSessionDate &&
      lastSessionDate > explicitProchain &&
      sessionNext
        ? sessionNext
        : explicitProchain || sessionNext;

    if (resolvedOdfNext) {
      dateSet.add(resolvedOdfNext);
    }
  }

  const allDates = Array.from(dateSet).sort();
  const upcomingOrToday = allDates.filter((d) => d >= todayIso);
  const pastDates = allDates.filter((d) => d < todayIso);

  if (upcomingOrToday.length > 0) {
    return {
      allDates,
      nextRdvDate: upcomingOrToday[0],
      overdueDate: null,
      retardDays: 0,
    };
  }

  if (pastDates.length > 0) {
    const overdueDate = pastDates[pastDates.length - 1];
    const retardDays = Math.max(1, diffIsoDays(todayIso, overdueDate) || 1);
    return {
      allDates,
      nextRdvDate: overdueDate,
      overdueDate,
      retardDays,
    };
  }

  return {
    allDates,
    nextRdvDate: null,
    overdueDate: null,
    retardDays: 0,
  };
};
