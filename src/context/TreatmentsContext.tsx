import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { Treatment, PaymentMode, Laboratory } from '../types';
import { usePatients } from './PatientsContext';
import { useAuth } from './AuthContext';
import { isTreatmentOnDate, isVersementTreatment, resolvePerformingDoctor, toLocalISO } from '../logic';
import { getCurrencySymbol, getStoredCurrencyCode } from '../lib/currencies';

interface TreatmentsContextType {
  treatments: Treatment[];
  setTreatments: React.Dispatch<React.SetStateAction<Treatment[]>>;
  treatmentTypes: { id: string; nameFr: string; defaultPrice: number }[];
  setTreatmentTypes: React.Dispatch<React.SetStateAction<{ id: string; nameFr: string; defaultPrice: number }[]>>;
  paymentMode: PaymentMode;
  setPaymentMode: React.Dispatch<React.SetStateAction<PaymentMode>>;
  isTreatmentSettingsOpen: boolean;
  setIsTreatmentSettingsOpen: (val: boolean) => void;
  fetchTreatments: (NOW?: number) => Promise<void>;
  getPatientTreatments: (patientId: string) => Treatment[];
  updateTreatment: (updated: Treatment, retryCount?: number) => Promise<void>;
  saveTreatment: (treatment: Treatment, currentView?: string, retryCount?: number) => Promise<void>;
  deleteTreatment: (treatmentId: string) => Promise<boolean>;
  deleteTreatmentBulk: (treatmentIds: string[]) => Promise<boolean>;
  
  laboratories: Laboratory[];
  fetchLaboratories: (NOW?: number) => Promise<void>;
  saveLaboratory: (lab: Laboratory) => Promise<boolean>;
  deleteLaboratory: (id: number) => Promise<boolean>;
}

const TreatmentsContext = createContext<TreatmentsContextType | undefined>(undefined);

export const TreatmentsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { patients, setPatients } = usePatients();
  const { currentDoctor, currentUser, loginRole, registeredDoctors } = useAuth();

  // 1. treatments state
  const [treatments, setTreatments] = useState<Treatment[]>(() => {
    try {
      const saved = localStorage.getItem("treatments");
      const parsed: Treatment[] = saved ? JSON.parse(saved) : [];
      const isSim = localStorage.getItem('clinic_simulation_active') === 'true' && localStorage.getItem('clinic_simulator_deleted') !== 'true';
      return isSim ? parsed : parsed.filter(t => !String(t.id).startsWith('sim-') && !String(t.patientId).startsWith('sim-'));
    } catch {
      return [];
    }
  });

  // 1b. laboratories state
  const [laboratories, setLaboratories] = useState<Laboratory[]>(() => {
    try {
      const saved = localStorage.getItem("laboratories");
      return saved ? JSON.parse(saved) : [];
    } catch (e) {
      return [];
    }
  });

  // Synchronize laboratories state to local storage
  useEffect(() => {
    localStorage.setItem("laboratories", JSON.stringify(laboratories));
  }, [laboratories]);

  // 2. treatmentTypes state
  const [treatmentTypes, setTreatmentTypes] = useState<{ id: string; nameFr: string; defaultPrice: number }[]>(() => {
    try {
      const saved = localStorage.getItem("treatmentTypes");
      return saved ? JSON.parse(saved) : [
        { id: '1', nameFr: 'Consultation', defaultPrice: 1500 },
        { id: '2', nameFr: 'Extraction', defaultPrice: 2000 },
        { id: '3', nameFr: 'Détartrage', defaultPrice: 3000 },
        { id: '4', nameFr: 'Traitement canalaire', defaultPrice: 5000 },
      ];
    } catch (e) {
      console.error("Failed to parse treatmentTypes from localStorage", e);
      return [
        { id: '1', nameFr: 'Consultation', defaultPrice: 1500 },
        { id: '2', nameFr: 'Extraction', defaultPrice: 2000 },
        { id: '3', nameFr: 'Détartrage', defaultPrice: 3000 },
        { id: '4', nameFr: 'Traitement canalaire', defaultPrice: 5000 },
      ];
    }
  });

  // 3. paymentMode state
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('total_price');

  // 4. isTreatmentSettingsOpen state
  const [isTreatmentSettingsOpen, setIsTreatmentSettingsOpen] = useState(false);

  // Sync treatments to local storage with robust QuotaExceededError protection
  useEffect(() => {
    try {
      localStorage.setItem("treatments", JSON.stringify(treatments));
    } catch (e) {
      console.warn("Storage Error (Treatments) - full save failed. Attempting lightweight cache...", e);
      try {
        const lightweight = treatments.map(t => ({
          id: t.id,
          patientId: t.patientId,
          toothNumber: t.toothNumber || t.tooth_number || [],
          type: t.type,
          price: t.price,
          paid: t.paid,
          date: t.date,
          motif: t.motif,
          origin_card_id: t.origin_card_id,
          motifConsultation: t.motifConsultation,
          description: t.description,
          observation: t.observation || t.observations || t.note || '',
          prochainRdv: t.prochainRdv || '',
          acte_realise: t.acte_realise,
          isFinished: t.isFinished,
          isFree: t.isFree,
          isRegistration: t.isRegistration,
          isConservativeForceShow: t.isConservativeForceShow,
          groupId: t.groupId,
          globalEstimatedPrice: t.globalEstimatedPrice,
          isVersement: t.isVersement,
          doctor: t.doctor,
          doctorId: t.doctorId,
          created_at: (t as any).created_at,
          updatedAt: (t as any).updatedAt || (t as any).updated_at
        }));
        localStorage.setItem("treatments", JSON.stringify(lightweight));
      } catch (innerError) {
        console.error("Storage Error (Treatments) - lightweight save also failed. Clearing cache fallback.", innerError);
        // If even lightweight fails, try to store only the 50 most recent treatments
        try {
          const sorted = [...treatments].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
          const limited = sorted.slice(0, 50).map(t => ({
            id: t.id,
            patientId: t.patientId,
            type: t.type,
            price: t.price,
            paid: t.paid,
            date: t.date
          }));
          localStorage.setItem("treatments", JSON.stringify(limited));
        } catch (deepError) {
          console.error("Critical storage error: completely unable to write treatments to localStorage. Removing the key.", deepError);
          localStorage.removeItem("treatments");
        }
      }
    }
  }, [treatments]);

  // Sync treatmentTypes to local storage
  useEffect(() => {
    localStorage.setItem("treatmentTypes", JSON.stringify(treatmentTypes));
  }, [treatmentTypes]);

  // Sync paymentMode to local storage (hardcoded default)
  useEffect(() => {
    localStorage.setItem("paymentMode", "total_price");
  }, []);

  // Logger helper
  const logActivity = async (activity: { patient_id?: string | number; patient_name?: string; action: string; details: string }) => {
    try {
      await fetch('/api/daily-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(activity)
      });
    } catch (e) {
      console.error("Failed to log activity:", e);
    }
  };

  // Fetch treatments from API
  const fetchTreatments = useCallback(async (NOW = Date.now()) => {
    try {
      const res = await fetch(`/api/treatments?t=${NOW}`);
      if (res.ok) {
        const data = await res.json();
        const uniqueTreatments = Array.from(new Map(data.map((t: any) => [String(t.id), t])).values()) as Treatment[];
        setTreatments(prev => {
          const isSim = localStorage.getItem('clinic_simulation_active') === 'true' && localStorage.getItem('clinic_simulator_deleted') !== 'true';
          const simItems = isSim ? prev.filter(t => String(t.id).startsWith('sim-')) : [];
          const serverIds = new Set(uniqueTreatments.map(t => String(t.id)));
          return [...uniqueTreatments, ...simItems.filter(t => !serverIds.has(String(t.id)))];
        });
      }
    } catch (e: any) {
      console.warn("Non-critical error fetching treatments inside context:", e.message);
    }
  }, []);

  // Filter patient's treatments
  const getPatientTreatments = useCallback((patientId: string) => {
    return treatments.filter(t => String(t.patientId) === String(patientId));
  }, [treatments]);

  // Update a single treatment
  const updateTreatment = useCallback(async (updated: Treatment, retryCount = 1): Promise<void> => {
    const existing = treatments.find(t => String(t.id) === String(updated.id));
    const stamped: Treatment = {
      ...updated,
      doctor: updated.doctor || existing?.doctor,
      doctorId: updated.doctorId || existing?.doctorId,
      updatedAt: updated.updatedAt || new Date().toISOString()
    };
    if (String(stamped.id).startsWith('sim-') || String(stamped.patientId).startsWith('sim-')) {
      setTreatments(prev => {
        const exists = prev.find(t => String(t.id) === String(stamped.id));
        if (!exists) return [...prev, stamped];
        return prev.map(t => String(t.id) === String(stamped.id) ? stamped : t);
      });
      return;
    }
    try {
      const res = await fetch(`/api/treatments/${stamped.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stamped)
      });
      if (res.ok) {
        setTreatments(prev => {
          const exists = prev.find(t => String(t.id) === String(stamped.id));
          if (!exists) return [...prev, stamped];
          return prev.map(t => String(t.id) === String(stamped.id) ? stamped : t);
        });
      }
    } catch (err: any) {
      if (retryCount > 0 && (err.message === 'Failed to fetch' || err.name === 'TypeError')) {
        console.warn("Network error in updateTreatment, retrying...", err);
        await new Promise(resolve => setTimeout(resolve, 1500));
        return updateTreatment(stamped, retryCount - 1);
      }
    }
  }, [treatments]);

  // Save/Create a treatment
  const saveTreatment = useCallback(async (treatment: Treatment, currentView = 'doctor', retryCount = 1): Promise<void> => {
    const exists = treatments.find(t => String(t.id) === String(treatment.id));
    const performingDoctor =
      currentView === 'nurse'
        ? null
        : resolvePerformingDoctor(currentDoctor, currentUser, loginRole, registeredDoctors);
    const payloadTreatment: Treatment = exists
      ? {
          ...treatment,
          doctor: treatment.doctor || exists.doctor,
          doctorId: treatment.doctor ? treatment.doctorId : exists.doctorId,
          updatedAt: treatment.updatedAt || new Date().toISOString()
        }
      : {
          ...treatment,
          doctor: treatment.doctor || performingDoctor?.doctor,
          doctorId: treatment.doctor ? treatment.doctorId : performingDoctor?.doctorId,
          updatedAt: treatment.updatedAt || new Date().toISOString(),
        };
    const isSimulationTx = String(payloadTreatment.id).startsWith('sim-') || String(payloadTreatment.patientId).startsWith('sim-');
    if (isSimulationTx) {
      setTreatments(prev => {
        const alreadyInState = prev.find(t => String(t.id) === String(payloadTreatment.id));
        if (alreadyInState) {
          return prev.map(t => String(t.id) === String(payloadTreatment.id) ? payloadTreatment : t);
        }
        return [...prev, payloadTreatment];
      });
      try {
        const pt = patients.find(p => String(p.id) === String(treatment.patientId));
        const todayStr = toLocalISO(new Date());
        const isClinicalTreatmentToday =
          !isVersementTreatment(treatment) &&
          isTreatmentOnDate(treatment, todayStr);
        if (
          pt &&
          (pt.status === 'waiting' ||
            pt.status === 'called' ||
            (isClinicalTreatmentToday && pt.status === 'appointment_today'))
        ) {
          setPatients(prev =>
            prev.map(p =>
              String(p.id) === String(treatment.patientId)
                ? { ...p, status: 'finished', is_anesthetized: false }
                : p
            )
          );
        }
      } catch (_) {}
      return;
    }
    try {
      const res = await fetch(exists ? `/api/treatments/${payloadTreatment.id}` : '/api/treatments', {
        method: exists ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadTreatment)
      });
      
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ error: 'Unknown server error' }));
        throw new Error(errData.error || 'Failed to save treatment');
      }

      // Log activity
      const patient = patients.find(p => String(p.id) === String(payloadTreatment.patientId));
      const logCurrency = getCurrencySymbol(getStoredCurrencyCode(), 'fr');
      logActivity({
        patient_id: payloadTreatment.patientId,
        patient_name: patient?.full_name,
        action: exists ? 'UPDATE_TREATMENT' : 'ADD_TREATMENT',
        details: `${payloadTreatment.type} - ${payloadTreatment.price} ${logCurrency} (Payé: ${payloadTreatment.paid} ${logCurrency})`
      });

      setTreatments(prev => {
        const alreadyInState = prev.find(t => String(t.id) === String(payloadTreatment.id));
        if (alreadyInState) {
          return prev.map(t => String(t.id) === String(payloadTreatment.id) ? payloadTreatment : t);
        }
        return [...prev, payloadTreatment];
      });

      // If the patient was in the waiting room OR had an appointment today and received a clinical treatment today, mark status as finished (Traité)
      try {
        const pt = patients.find(p => String(p.id) === String(treatment.patientId));
        const todayStr = toLocalISO(new Date());
        const isClinicalTreatmentToday =
          !isVersementTreatment(treatment) &&
          isTreatmentOnDate(treatment, todayStr);
        if (
          pt &&
          (pt.status === 'waiting' ||
            pt.status === 'called' ||
            (isClinicalTreatmentToday && pt.status === 'appointment_today'))
        ) {
          if (!String(treatment.patientId).startsWith('sim-')) {
            await fetch(`/api/patients/${treatment.patientId}/status`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ status: 'finished', is_anesthetized: false })
            });
          }
          setPatients(prev =>
            prev.map(p =>
              String(p.id) === String(treatment.patientId)
                ? { ...p, status: 'finished', is_anesthetized: false }
                : p
            )
          );
        }
      } catch (e) {
        console.error("Error updating patient status to finished after treatment:", e);
      }

      // Automatically create a nurse task if there is a debt and it's a new treatment or price was updated
      // Bypass if the doctor is configured to handle payments (paymentCollector === 'doctor')
      let skipNurseTask = false;
      try {
        const savedSettings = localStorage.getItem("receptionSettings");
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          if (parsed.paymentCollector === "doctor") {
            skipNurseTask = true;
          }
        }
      } catch (e) {
        console.error("Error reading receptionSettings in TreatmentsContext:", e);
      }

      if (!skipNurseTask && currentView === 'doctor' && treatment.price > 0 && Number(treatment.paid || 0) < Number(treatment.price)) {
        const patientData = patients.find(p => String(p.id) === String(treatment.patientId));
        const taskData = {
          task_text: `Paiement traitement: ${treatment.type}`,
          task_type: 'payment',
          patient_id: treatment.patientId,
          patient_name: patientData?.full_name || null,
          patient_phone: patientData?.phone || null,
          price: treatment.price,
          paid: treatment.paid || 0,
          treatment_id: treatment.id
        };

        try {
          await fetch("/api/nurse-tasks", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(taskData)
          });
        } catch (err) {
          console.error("Failed to create automatic payment task", err);
        }
      }
    } catch (err: any) {
      if (retryCount > 0 && (err.message === 'Failed to fetch' || err.name === 'TypeError')) {
        console.warn("Network error in saveTreatment, retrying...", err);
        await new Promise(resolve => setTimeout(resolve, 1500));
        return saveTreatment(treatment, currentView, retryCount - 1);
      }
      throw err;
    }
  }, [treatments, patients, setPatients, currentDoctor, currentUser, loginRole, registeredDoctors]);

  // Delete a single treatment
  const deleteTreatment = useCallback(async (treatmentId: string): Promise<boolean> => {
    const existing = treatments.find(t => String(t.id) === String(treatmentId));
    if (String(treatmentId).startsWith('sim-') || (existing && String(existing.patientId).startsWith('sim-'))) {
      setTreatments(prev => prev.filter(t => String(t.id) !== String(treatmentId)));
      return true;
    }
    try {
      const res = await fetch(`/api/treatments/${encodeURIComponent(treatmentId)}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setTreatments(prev => prev.filter(t => String(t.id) !== String(treatmentId)));
        return true;
      }
      return false;
    } catch (e) {
      console.error("Storage deleteTreatment error:", e);
      return false;
    }
  }, [treatments]);

  // Delete treatments in bulk
  const deleteTreatmentBulk = useCallback(async (treatmentIds: string[]): Promise<boolean> => {
    const simSet = new Set(
      treatmentIds.filter(id => {
        if (String(id).startsWith('sim-')) return true;
        const found = treatments.find(t => String(t.id) === String(id));
        return Boolean(found && String(found.patientId).startsWith('sim-'));
      }).map(String)
    );
    const realIds = treatmentIds.filter(id => !simSet.has(String(id)));
    if (simSet.size > 0) {
      setTreatments(prev => prev.filter(t => !simSet.has(String(t.id))));
    }
    if (realIds.length === 0) return true;
    try {
      const res = await fetch(`/api/treatments/bulk-delete`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: realIds })
      });
      if (res.ok) {
        const idsSet = new Set(realIds.map(id => String(id)));
        setTreatments(prev => prev.filter(t => !idsSet.has(String(t.id))));
        return true;
      }
      return false;
    } catch (e) {
      console.error("Storage deleteTreatmentBulk error:", e);
      return false;
    }
  }, [treatments]);

  const fetchLaboratories = useCallback(async (NOW = Date.now()) => {
    try {
      const res = await fetch(`/api/laboratories?t=${NOW}`);
      if (res.ok) {
        const data = await res.json();
        setLaboratories(data);
      }
    } catch (e) {
      console.warn("Error fetching laboratories inside context:", e);
    }
  }, []);

  const saveLaboratory = useCallback(async (lab: Laboratory): Promise<boolean> => {
    try {
      const res = await fetch('/api/laboratories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lab)
      });
      if (res.ok) {
        await fetchLaboratories();
        return true;
      }
      return false;
    } catch (e) {
      console.error("Failed to save laboratory inside context:", e);
      return false;
    }
  }, [fetchLaboratories]);

  const deleteLaboratory = useCallback(async (id: number): Promise<boolean> => {
    try {
      const res = await fetch(`/api/laboratories/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchLaboratories();
        return true;
      }
      return false;
    } catch (e) {
      console.error("Failed to delete laboratory inside context:", e);
      return false;
    }
  }, [fetchLaboratories]);

  return (
    <TreatmentsContext.Provider value={{
      treatments,
      setTreatments,
      treatmentTypes,
      setTreatmentTypes,
      paymentMode,
      setPaymentMode,
      isTreatmentSettingsOpen,
      setIsTreatmentSettingsOpen,
      fetchTreatments,
      getPatientTreatments,
      updateTreatment,
      saveTreatment,
      deleteTreatment,
      deleteTreatmentBulk,
      laboratories,
      fetchLaboratories,
      saveLaboratory,
      deleteLaboratory
    }}>
      {children}
    </TreatmentsContext.Provider>
  );
};

export const useTreatments = () => {
  const context = useContext(TreatmentsContext);
  if (!context) {
    throw new Error("useTreatments must be used within a TreatmentsProvider");
  }
  return context;
};
