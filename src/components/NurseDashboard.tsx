import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  UserPlus, X, Calendar, 
  MessageSquare, Bell, SlidersHorizontal 
} from 'lucide-react';
import PatientRegistrationForm from './PatientRegistrationForm';
import CalendarView from './CalendarView';
import WaitingRoomTable from './WaitingRoomTable';
import { Patient, Appointment } from '../types';
import { getTranslation, Language } from '../lib/translations';
import { isPatientWaitingToday, isPatientAbandonedOnDate, matchesDoctorFilter, toLocalISO } from '../logic';
import { APP_THEME_PALETTES, normalizeAppColorTheme } from '../context/SettingsContext';

interface NurseDashboardProps {
  receptionSettings: any;
  stats: any;
  t: any;
  lang: Language;
  activeNurseExpander: string | null;
  setActiveNurseExpander: (val: string | null) => void;
  formData: any;
  setFormData: (val: any) => void;
  handleSave: (e: any, targetStep?: any) => void;
  handleNameChange: (name: string) => void;
  calculateAge: (ageInput: string) => number | null;
  suggestions: any[];
  showSuggestions: boolean;
  setShowSuggestions: (val: boolean) => void;
  selectPatient: (p: any) => void;
  loading: boolean;
  reasonRef: React.RefObject<HTMLTextAreaElement>;
  appointments: Appointment[];
  onAddAppointment: (app: Appointment) => void;
  onUpdateAppointment: (app: Appointment) => void;
  onDeleteAppointment: (id: string) => void;
  patients: Patient[];
  selectedPatient: Patient | null;
  lastSavedPatient: Patient | null;
  emergencyMessage: string;
  setEmergencyMessage: (val: string) => void;
  sendEmergencyCall: () => void;
  nurseSearchQuery: string;
  setNurseSearchQuery: (val: string) => void;
  handleSendToDoctor: (p: Patient) => void;
  handlePatientCheckIn: (id: string, doctor?: string, reason?: string) => void;
  handleAnesthesia: (id: string) => void;
  handleCallPatient: (id: string) => void;
  handleSendBatchToDoctor: (ids: string[], type: 'whatsapp' | 'sms') => void;
  setSelectedPatient: (p: Patient | null) => void;
  fetchPatientData: (id: string) => void;
  onUpdateNurseNote: (id: string, note: string) => void;
  onUpdateAppointmentStatus: (id: string, status: 'confirmed' | 'postponed' | 'cancelled' | null, date?: string, appointmentId?: string) => void;
  onCancelWaiting?: (id: string, abandoned?: boolean) => void;
  onUpdatePatientPhone?: (id: string, phone: string) => void;
  onUpdatePatientReason?: (id: string, reason: string, options?: { appointmentId?: string; date?: string }) => void;
  sendingId: string | undefined;
  currentTime: Date;
  setSuccessToast: (val: any) => void;
  onUpdateSettings: (settings: any) => void;
  onOpenCalendar?: () => void;
  onOpenDisplaySettings?: () => void;
  customDiseases: any[];
  customActs: any[];
  customProtocols: any;
  activeFilter?: 'waiting' | 'appointments' | 'tomorrow' | 'all';
  onActiveFilterChange?: (filter: 'waiting' | 'appointments' | 'tomorrow' | 'all') => void;
  selectedDoctor?: string | null;
  onSelectDoctor?: (doctor: string | null) => void;
  glowPatientId?: string | null;
}

const NurseDashboard: React.FC<NurseDashboardProps> = ({
  receptionSettings,
  stats,
  t: propT,
  lang,
  activeNurseExpander,
  setActiveNurseExpander,
  formData,
  setFormData,
  handleSave,
  handleNameChange,
  calculateAge,
  suggestions,
  showSuggestions,
  setShowSuggestions,
  selectPatient,
  loading,
  reasonRef,
  appointments,
  onAddAppointment,
  onUpdateAppointment,
  onDeleteAppointment,
  patients,
  selectedPatient,
  lastSavedPatient,
  emergencyMessage,
  setEmergencyMessage,
  sendEmergencyCall,
  nurseSearchQuery,
  setNurseSearchQuery,
  handleSendToDoctor,
  handlePatientCheckIn,
  handleAnesthesia,
  handleCallPatient,
  handleSendBatchToDoctor,
  setSelectedPatient,
  fetchPatientData,
  onUpdateNurseNote,
  onUpdateAppointmentStatus,
  onCancelWaiting,
  onUpdatePatientPhone,
  onUpdatePatientReason,
  sendingId,
  currentTime,
  setSuccessToast,
  onUpdateSettings,
  onOpenCalendar,
  onOpenDisplaySettings,
  customDiseases,
  customActs,
  customProtocols,
  activeFilter: propActiveFilter,
  onActiveFilterChange,
  selectedDoctor: propSelectedDoctor,
  onSelectDoctor,
  glowPatientId = null
}) => {
  const themePalette = APP_THEME_PALETTES[normalizeAppColorTheme(receptionSettings?.interfaceConfig?.doctor?.appColorTheme)];
  const trans = getTranslation(lang);
  const t = { ...propT, ...trans.nurseDashboard };

  const [internalActiveFilter, setInternalActiveFilter] = React.useState<'waiting' | 'appointments' | 'tomorrow' | 'all'>(() => {
    try {
      const saved = localStorage.getItem('last_active_waiting_room_filter');
      if (saved === 'waiting' || saved === 'appointments' || saved === 'tomorrow' || saved === 'all') {
        return saved;
      }
    } catch (e) {}
    return propActiveFilter || 'waiting';
  });

  const activeFilter = propActiveFilter !== undefined ? propActiveFilter : internalActiveFilter;

  const handleFilterChange = (f: 'waiting' | 'appointments' | 'tomorrow' | 'all') => {
    setInternalActiveFilter(f);
    try {
      localStorage.setItem('last_active_waiting_room_filter', f);
    } catch (e) {}
    onActiveFilterChange?.(f);
  };
  const [highlightedId, setHighlightedId] = React.useState<string | null>(null);
  const [internalSelectedDoctor, setInternalSelectedDoctor] = React.useState<string | null>(null);
  const selectedDoctor = propSelectedDoctor !== undefined ? propSelectedDoctor : internalSelectedDoctor;
  const setSelectedDoctor = onSelectDoctor || setInternalSelectedDoctor;

  const handleSendAll = (type: 'whatsapp' | 'sms') => {
    const waitingPatients = patients.filter(p => (p.status === 'waiting' || p.status === 'called') && isPatientWaitingToday(p, todayStr) && (!selectedDoctor || matchesDoctorFilter(p.doctor, selectedDoctor)));
    if (waitingPatients.length === 0) return;
    
    const ids = waitingPatients.map(p => p.id);
    handleSendBatchToDoctor(ids, type);
  };

  const getLocalDateString = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [currentDateState, setCurrentDateState] = React.useState(() => {
    const today = getLocalDateString(new Date());
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return {
      todayStr: today,
      tomorrowStr: getLocalDateString(tomorrow)
    };
  });
  const { todayStr, tomorrowStr } = currentDateState;

  React.useEffect(() => {
    const timer = setInterval(() => {
      const today = getLocalDateString(new Date());
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      const tomorrowS = getLocalDateString(tomorrow);
      if (today !== currentDateState.todayStr) {
        setCurrentDateState({ todayStr: today, tomorrowStr: tomorrowS });
      }
    }, 15000);
    return () => clearInterval(timer);
  }, [currentDateState.todayStr]);

  const todayAppointmentsCount = React.useMemo(() => {
    const seenPatientIds = new Set<string>();
    patients.forEach(p => {
      if (p.appointment_date === todayStr && matchesDoctorFilter(p.doctor, selectedDoctor)) {
        seenPatientIds.add(String(p.id));
      }
    });
    appointments.forEach(a => {
      if (a.date === todayStr) {
        const linked = patients.find(pat => String(pat.id) === String(a.patientId));
        if (matchesDoctorFilter(a.doctor, selectedDoctor, linked?.doctor)) {
          seenPatientIds.add(String(a.patientId || a.id));
        }
      }
    });
    return seenPatientIds.size;
  }, [patients, appointments, todayStr, selectedDoctor]);

  const tomorrowAppointmentsCount = React.useMemo(() => {
    const seenPatientIds = new Set<string>();
    patients.forEach(p => {
      if (p.status === 'appointment_future' && p.appointment_date === tomorrowStr && matchesDoctorFilter(p.doctor, selectedDoctor)) {
        seenPatientIds.add(String(p.id));
      }
    });
    appointments.forEach(a => {
      if (a.date === tomorrowStr) {
        const linked = patients.find(pat => String(pat.id) === String(a.patientId));
        if (matchesDoctorFilter(a.doctor, selectedDoctor, linked?.doctor)) {
          seenPatientIds.add(String(a.patientId || a.id));
        }
      }
    });
    return seenPatientIds.size;
  }, [patients, appointments, tomorrowStr, selectedDoctor]);

  const waitingPatients = React.useMemo(() => {
    return patients.filter(p => (p.status === 'waiting' || p.status === 'called') && isPatientWaitingToday(p, todayStr) && matchesDoctorFilter(p.doctor, selectedDoctor));
  }, [patients, todayStr, selectedDoctor]);

  const filteredPatientsForTable = React.useMemo(() => {
    let baseList: Patient[] = [];
    if (activeFilter === 'appointments') {
      const dbApps = patients.filter(p => 
        p.appointment_date === todayStr
      );
      const localApps = appointments
        .filter(a => a.date === todayStr)
        .map(a => {
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return {
            ...p,
            id: a.id,
            patient_id: a.patientId, // Store original patient ID
            full_name: a.patientName,
            phone: p?.phone || '',
            age: p?.age || 0,
            gender: p?.gender,
            reason: a.reason,
            appointment_time: a.time,
            appointment_date: a.date,
            appointment_status: (a.status === 'confirmed' ? 'confirmed' : a.status === 'cancelled' ? 'cancelled' : undefined) || (p?.appointment_date === todayStr ? p?.appointment_status : undefined),
            status: (p?.status === 'waiting' || p?.status === 'called' || p?.status === 'finished' || p?.status === 'abandoned') ? p.status : 'appointment_today',
            doctor: a.doctor || p?.doctor,
            created_at: p?.created_at || new Date().toISOString()
          } as Patient;
        });
      baseList = [...localApps, ...dbApps];
      // Deduplicate to avoid showing same patient twice (once from DB and once from local appointments)
      const seenIds = new Set();
      baseList = baseList.filter(p => {
        const pid = (p as any).patient_id || p.id;
        if (seenIds.has(String(pid))) return false;
        seenIds.add(String(pid));
        return true;
      });
    } else if (activeFilter === 'tomorrow') {
      const dbTomorrow = patients.filter(p => 
        p.status === 'appointment_future' && p.appointment_date === tomorrowStr
      );
      const localTomorrow = appointments
        .filter(a => a.date === tomorrowStr)
        .map(a => {
          const p = patients.find(pat => String(pat.id) === String(a.patientId));
          return {
            ...p,
            id: a.id,
            patient_id: a.patientId,
            full_name: a.patientName,
            phone: p?.phone || '',
            age: p?.age || 0,
            gender: p?.gender,
            reason: a.reason,
            appointment_time: a.time,
            appointment_date: a.date,
            appointment_status: (a.status === 'confirmed' ? 'confirmed' : a.status === 'cancelled' ? 'cancelled' : undefined) || (p?.appointment_date === tomorrowStr ? p?.appointment_status : undefined),
            status: 'appointment_future',
            doctor: a.doctor || p?.doctor,
            created_at: p?.created_at || new Date().toISOString()
          } as Patient;
        });
      baseList = [...localTomorrow, ...dbTomorrow];
      // Deduplicate
      const seenIds = new Set();
      baseList = baseList.filter(p => {
        const pid = (p as any).patient_id || p.id;
        if (seenIds.has(String(pid))) return false;
        seenIds.add(String(pid));
        return true;
      });
    } else if (activeFilter === 'all') {
      baseList = patients.filter(p => {
        if ((p as any)._simulationSection) {
          return (p as any)._simulationSection === 'history' || p.status === 'finished' || p.status === 'abandoned' || isPatientAbandonedOnDate(p, todayStr, todayStr);
        }
        const realId = String((p as any).patient_id || p.id);
        return (
          isPatientWaitingToday(p, todayStr) ||
          isPatientAbandonedOnDate(p, todayStr, todayStr) ||
          (p.created_at && toLocalISO(new Date(p.created_at)) === todayStr) ||
          p.status === 'appointment_today' ||
          p.appointment_date === todayStr ||
          appointments.some(a => String(a.patientId) === realId && a.date === todayStr)
        );
      });
    } else {
      baseList = waitingPatients;
    }

    if (nurseSearchQuery && nurseSearchQuery.length >= 2) {
      baseList = baseList.filter(p => 
        (p.full_name || '').toLowerCase().includes(nurseSearchQuery.toLowerCase()) || 
        (p.phone && p.phone.includes(nurseSearchQuery)) ||
        (p.id && p.id.toString().includes(nurseSearchQuery))
      );
    }

    if (selectedDoctor) {
      baseList = baseList.filter(p => matchesDoctorFilter(p.doctor, selectedDoctor));
    }

    return baseList;
  }, [patients, appointments, activeFilter, todayStr, tomorrowStr, waitingPatients, nurseSearchQuery, selectedDoctor]);

  return (
    <div className="w-full max-w-7xl mx-auto pb-20 relative">
      <div className="space-y-4 sm:space-y-6 w-full">
        {/* Task Expanders at Top Level for Priority */}
        <AnimatePresence mode="popLayout">
          {activeNurseExpander === "registration" && (
            <motion.div
              data-nurse-registration
              initial={{ height: 0, opacity: 0, y: -20 }}
              animate={{ height: "auto", opacity: 1, y: 0 }}
              exit={{ height: 0, opacity: 0, y: -20 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="bg-white rounded-2xl border border-slate-200 shadow-lg mt-6 sm:mt-8 mb-8 overflow-hidden w-full max-h-[88vh] sm:max-h-[85vh] flex flex-col"
            >
              <div className="px-5 py-3.5 bg-emerald-600 text-white flex items-center justify-between shrink-0 sticky top-0 z-20 border-b border-emerald-700/30" dir="ltr">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/15 rounded-xl border border-white/20 flex items-center justify-center">
                    <UserPlus size={19} strokeWidth={2.25} />
                  </div>
                  <div>
                    <h3 className="text-[15px] font-bold uppercase tracking-wide leading-none">{t.registerPatient}</h3>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button 
                    type="button"
                    aria-label="Fermer le formulaire"
                    onClick={() => {
                      setActiveNurseExpander(null);
                      setFormData({
                        id: null,
                        status: null,
                        full_name: '',
                        firstName: '',
                        lastName: '',
                        full_birth_date: '',
                        age_input: '',
                        gender: '',
                        reason: '',
                        phone: '',
                        address: '',
                        medical_alerts: '',
                        current_medication: '',
                        general_info: '',
                        registration_date: new Date().toISOString().split('T')[0],
                        orientation: null,
                        appointment_date: new Date().toISOString().split('T')[0],
                        appointment_time: ''
                      });
                    }} 
                    className="w-9 h-9 flex items-center justify-center bg-white/10 hover:bg-rose-500 border border-white/20 hover:border-rose-500 text-white rounded-lg transition-colors group shrink-0 cursor-pointer"
                  >
                    <X size={19} strokeWidth={2.25} className="group-hover:rotate-90 transition-transform duration-200" />
                  </button>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto overflow-x-auto custom-scrollbar p-0">
                <PatientRegistrationForm 
                  formData={formData} setFormData={setFormData} handleSave={handleSave} handleNameChange={handleNameChange}
                  calculateAge={calculateAge} suggestions={suggestions} showSuggestions={showSuggestions}
                  setShowSuggestions={setShowSuggestions} selectPatient={selectPatient} loading={loading}
                  t={t} lang={lang} reasonRef={reasonRef} settings={receptionSettings}
                  customDiseases={customDiseases}
                  onOpenCalendar={onOpenCalendar || (() => setActiveNurseExpander("calendar"))}
                  role="nurse"
                />
              </div>
            </motion.div>
          )}

          {activeNurseExpander === "message_doctor" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="overflow-hidden bg-white rounded-3xl shadow-xl border border-blue-100 mb-6">
              <div className={`p-4 ${themePalette.nurseModalHeaderBg} text-white flex items-center justify-between`}>
                <div className={`flex items-center gap-2 flex-1 justify-end text-right`}>
                  <h3 className="text-sm font-black uppercase tracking-widest">{t.messageToDoctor}</h3>
                  <MessageSquare size={18} />
                </div>
                <button 
                  onClick={() => setActiveNurseExpander(null)} 
                  className="w-10 h-10 flex items-center justify-center hover:bg-rose-500 hover:text-white rounded-xl transition-all group shrink-0"
                >
                  <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                </button>
              </div>
              <div className="p-6 space-y-4">
                <textarea className="w-full h-32 bg-slate-50 border border-slate-200 rounded-2xl p-4 outline-none focus:border-amber-400 transition-all font-bold text-sm" placeholder={t.writeMessagePlaceholder}></textarea>
                <button onClick={() => { setSuccessToast({ show: true, message: t.messageSentSuccess }); setActiveNurseExpander(null); }} className="w-full py-3 bg-amber-500 text-white rounded-2xl font-black"> {t.sendNow} </button>
              </div>
            </motion.div>
          )}

          {activeNurseExpander === "emergency" && (
            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="overflow-hidden bg-white rounded-3xl shadow-xl border border-blue-100 mb-6">
              <div className={`p-4 ${themePalette.nurseModalHeaderBg} text-white flex items-center justify-between`}>
                <div className={`flex items-center gap-2 flex-1 justify-end text-right`}>
                  <h3 className="text-sm font-black uppercase tracking-widest">{t.emergencyCall}</h3>
                  <Bell size={18} />
                </div>
                <button 
                  onClick={() => setActiveNurseExpander(null)} 
                  className="w-10 h-10 flex items-center justify-center hover:bg-rose-500 hover:text-white rounded-xl transition-all group shrink-0"
                >
                  <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                </button>
              </div>
              {/* Professional Emergency Call Section */}
              <div className="p-4 bg-rose-50 border-y border-rose-100">
                <div className="flex flex-col md:flex-row gap-3">
                  <div className="flex-1 relative">
                    <input 
                      type="text" 
                      placeholder={t.emergencyPlaceholder} 
                      className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-rose-200 bg-white text-sm font-medium focus:ring-2 focus:ring-rose-500/10 focus:border-rose-500 outline-none transition-all" 
                      value={emergencyMessage} 
                      onChange={(e) => setEmergencyMessage(e.target.value)} 
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-rose-300">
                      <MessageSquare size={16} />
                    </div>
                  </div>
                  <button 
                    onClick={sendEmergencyCall} 
                    className="px-6 py-2.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl font-bold text-sm transition-all active:scale-95 flex items-center justify-center gap-2 shadow-sm shadow-rose-100"
                  >
                    <Bell size={16} className="animate-pulse" />
                    <span>{t.sendAlert}</span>
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Calendar View - Full Overlay mode when active */}
        <AnimatePresence>
          {activeNurseExpander === "calendar" && (
            <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} className="overflow-hidden bg-white rounded-3xl shadow-2xl border border-blue-100 h-[85vh]">
              <div className={`p-4 ${themePalette.nurseModalHeaderBg} text-white flex items-center justify-between`}>
                <div className={`flex items-center gap-2 flex-1 justify-end text-right`}>
                  <h3 className="text-sm font-black uppercase tracking-widest">{t.appointments}</h3>
                  <Calendar size={18} />
                </div>
                <button 
                  onClick={() => setActiveNurseExpander(null)} 
                  className="w-10 h-10 flex items-center justify-center hover:bg-rose-500 hover:text-white rounded-xl transition-all group shrink-0"
                >
                  <X size={24} className="group-hover:rotate-90 transition-transform duration-300" />
                </button>
              </div>
              <div className="h-full pb-14">
                <CalendarView appointments={appointments} patients={patients} onAddAppointment={onAddAppointment} onUpdateAppointment={onUpdateAppointment} onDeleteAppointment={onDeleteAppointment} onSelectPatient={fetchPatientData} onClose={() => setActiveNurseExpander(null)} lang={lang} showDoctorBadge={false} doctorFilterPersistKey="nurse"
                  initialPatient={formData.full_name ? { id: String(formData.id || 'temp'), name: formData.full_name } : selectedPatient ? { id: String(selectedPatient.id), name: selectedPatient.full_name } : lastSavedPatient ? { id: String(lastSavedPatient.id), name: lastSavedPatient.full_name } : undefined }
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Base Waiting Room Content */}
        {activeNurseExpander !== "calendar" && activeNurseExpander !== "registration" && (
          <div className="space-y-6">
            <WaitingRoomTable 
              patients={filteredPatientsForTable} 
              allPatients={patients} 
              lang={lang} 
              t={t} 
              onOpenCalendar={onOpenCalendar}
              onOpenDisplaySettings={onOpenDisplaySettings}
              onSend={(p) => {
                handleSendToDoctor(p);
              }} 
              onCheckIn={(id, doctor, reason) => {
                const p = filteredPatientsForTable.find(pat => pat.id === id);
                const realId = (p as any)?.patient_id || id;
                handlePatientCheckIn(realId, doctor, reason);
              }}
              onAnesthesia={(id) => {
                const p = filteredPatientsForTable.find(pat => pat.id === id);
                const realId = (p as any)?.patient_id || id;
                handleAnesthesia(realId);
              }} 
              onCall={(id) => {
                const p = filteredPatientsForTable.find(pat => pat.id === id);
                const realId = (p as any)?.patient_id || id;
                handleCallPatient(realId);
              }} 
              onSelectPatient={(p) => {
                if (receptionSettings?.interfaceConfig?.nurse?.canOpenDossier !== false) {
                  fetchPatientData((p as any).patient_id || p.id);
                }
              }}
              onUpdateNurseNote={onUpdateNurseNote} sendingId={sendingId} role="nurse" currentTime={currentTime} onSendAll={handleSendAll}
              todayAppointmentsCount={todayAppointmentsCount} tomorrowAppointmentsCount={tomorrowAppointmentsCount} activeFilter={activeFilter} onFilterChange={handleFilterChange}
              highlightedId={highlightedId || (selectedPatient?.id ? String(selectedPatient.id) : null)} glowPatientId={glowPatientId} onRowClick={setHighlightedId}
              onRowDoubleClick={(p) => {
                if (receptionSettings?.interfaceConfig?.nurse?.canOpenDossier !== false) {
                  fetchPatientData((p as any).patient_id || p.id);
                }
              }}
              settings={receptionSettings} onUpdateSettings={onUpdateSettings} onUpdateAppointmentStatus={onUpdateAppointmentStatus}
              onUpdatePatientPhone={onUpdatePatientPhone}
              onUpdatePatientReason={onUpdatePatientReason}
              onCancelWaiting={onCancelWaiting}
              selectedDoctor={selectedDoctor}
              onSelectDoctor={setSelectedDoctor}
            />
          </div>
        )}
      </div>
    </div>
  );
};

export default NurseDashboard;
