import React, { useState, useEffect, useCallback } from 'react';
import {
  Stethoscope,
  UserPlus,
  Eye,
  EyeOff,
  Pencil,
  Trash2,
  Lock,
  Unlock,
  Check,
  X,
  KeyRound,
  User,
  Loader2,
  AlertCircle,
  CheckCircle2,
  LogIn,
} from 'lucide-react';
import { DoctorAccount } from '../types';
import { useAuth } from '../context/AuthContext';
import { useTreatments } from '../context/TreatmentsContext';
import {
  countTreatmentsForDoctor,
  getDoctorManagementPermissions,
} from '../lib/legacyPrincipalDoctorMigration';

interface ClinicDoctorsManagerProps {
  onRequireLogin?: () => void;
}

const slugifyUsername = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/^dr\.?\s*/i, '')
    .replace(/[^a-z0-9._-]+/g, '.')
    .replace(/^\.+|\.+$/g, '')
    .slice(0, 48);

const getInitials = (name: string): string => {
  const cleaned = name.replace(/^dr\.?\s*/i, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DR';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

export const ClinicDoctorsManager: React.FC<ClinicDoctorsManagerProps> = ({ onRequireLogin }) => {
  const {
    doctorSessionToken,
    currentDoctor,
    setCurrentDoctor,
    setCurrentUser,
    publicDoctors,
    isSimulationActive,
    refreshPublicDoctors,
    setShowLogin,
    setLoginRole,
    setShowLanding,
    setShowRoleSelection,
    setDoctorSessionToken,
  } = useAuth();
  const { treatments } = useTreatments();

  const [doctors, setDoctors] = useState<DoctorAccount[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [needsReauth, setNeedsReauth] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  // Add form state
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [usernameManuallyEdited, setUsernameManuallyEdited] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [newVisible, setNewVisible] = useState(true);
  const [isSubmittingAdd, setIsSubmittingAdd] = useState(false);

  // Edit form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editPassword, setEditPassword] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editClearPassword, setEditClearPassword] = useState(false);
  const [editVisible, setEditVisible] = useState(true);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Busy / delete confirmation states
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const showNotice = useCallback((type: 'error' | 'success', text: string) => {
    setFeedback({ type, text });
  }, []);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), 5000);
    return () => clearTimeout(timer);
  }, [feedback]);

  const isNonPrincipalDoctor = Boolean(currentDoctor && !currentDoctor.isPrimary);

  const loadDoctors = useCallback(async () => {
    if (isNonPrincipalDoctor) {
      setNeedsReauth(false);
      setDoctors([]);
      return;
    }
    if (!doctorSessionToken) {
      setNeedsReauth(true);
      setDoctors([]);
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch('/api/doctors', {
        headers: { Authorization: `Bearer ${doctorSessionToken}` },
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setDoctorSessionToken(null);
        setDoctors([]);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showNotice('error', data?.error || 'Impossible de charger les comptes médecins.');
        return;
      }
      setNeedsReauth(false);
      setDoctors(Array.isArray(data?.doctors) ? data.doctors : []);
    } catch {
      showNotice('error', 'Erreur réseau lors du chargement des médecins.');
    } finally {
      setIsLoading(false);
    }
  }, [doctorSessionToken, isNonPrincipalDoctor, setDoctorSessionToken, showNotice]);

  const realTreatmentsSignature = React.useMemo(
    () =>
      treatments
        .filter((t) => t && !String(t.id).startsWith('sim-') && !String(t.patientId).startsWith('sim-'))
        .map((t) => `${t.id}:${t.doctorId || ''}:${t.doctor || ''}`)
        .join('|'),
    [treatments]
  );

  useEffect(() => {
    loadDoctors();
  }, [loadDoctors, realTreatmentsSignature]);

  const handleGoToLogin = () => {
    if (onRequireLogin) {
      onRequireLogin();
    }
    setLoginRole('doctor');
    setShowLanding(false);
    setShowRoleSelection(false);
    setShowLogin(true);
  };

  const resetAddForm = () => {
    setNewName('');
    setNewUsername('');
    setUsernameManuallyEdited(false);
    setNewPassword('');
    setShowNewPassword(false);
    setNewVisible(true);
    setIsAddOpen(false);
  };

  const handleCreateDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorSessionToken) {
      setNeedsReauth(true);
      return;
    }
    const cleanName = newName.trim();
    const cleanUsername = newUsername.trim();
    const cleanPassword = newPassword.trim();

    if (cleanName.length < 2) {
      showNotice('error', 'Veuillez saisir le nom complet du médecin (minimum 2 caractères).');
      return;
    }
    if (cleanUsername.length < 2) {
      showNotice('error', "Veuillez saisir un nom d'utilisateur valide (minimum 2 caractères).");
      return;
    }
    if (cleanPassword.length > 0 && cleanPassword.length < 4) {
      showNotice('error', 'Le code secret / mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    setIsSubmittingAdd(true);
    try {
      const res = await fetch('/api/doctors', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${doctorSessionToken}`,
        },
        body: JSON.stringify({
          name: cleanName,
          username: cleanUsername,
          password: cleanPassword,
          visible: newVisible,
        }),
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setDoctorSessionToken(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showNotice('error', data?.error || "Impossible d'ajouter le médecin.");
        return;
      }
      setDoctors((prev) => [...prev, data.doctor]);
      await refreshPublicDoctors();
      resetAddForm();
      showNotice('success', `${data.doctor.name} a été ajouté avec succès.`);
    } catch {
      showNotice('error', "Erreur réseau lors de l'ajout du médecin.");
    } finally {
      setIsSubmittingAdd(false);
    }
  };

  const startEdit = (doc: DoctorAccount) => {
    setConfirmDeleteId(null);
    setEditingId(doc.id);
    setEditName(doc.name);
    setEditUsername(doc.username);
    setEditPassword('');
    setShowEditPassword(false);
    setEditClearPassword(false);
    setEditVisible(doc.visible);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditPassword('');
    setShowEditPassword(false);
    setEditClearPassword(false);
  };

  const handleSaveEdit = async (doc: DoctorAccount) => {
    if (!doctorSessionToken) {
      setNeedsReauth(true);
      return;
    }
    const cleanName = editName.trim();
    const cleanUsername = editUsername.trim();
    const cleanPassword = editPassword.trim();

    if (cleanName.length < 2) {
      showNotice('error', 'Le nom du médecin doit contenir au moins 2 caractères.');
      return;
    }
    if (cleanUsername.length < 2) {
      showNotice('error', "Le nom d'utilisateur doit contenir au moins 2 caractères.");
      return;
    }
    if (!editClearPassword && cleanPassword.length > 0 && cleanPassword.length < 4) {
      showNotice('error', 'Le nouveau mot de passe doit contenir au moins 4 caractères.');
      return;
    }

    setIsSubmittingEdit(true);
    try {
      const res = await fetch(`/api/doctors/${encodeURIComponent(doc.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${doctorSessionToken}`,
        },
        body: JSON.stringify({
          name: cleanName,
          username: cleanUsername,
          visible: doc.isPrimary ? true : editVisible,
          clearPassword: editClearPassword,
          ...(cleanPassword && !editClearPassword ? { password: cleanPassword } : {}),
        }),
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setDoctorSessionToken(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showNotice('error', data?.error || 'Impossible de modifier ce médecin.');
        return;
      }
      const updated: DoctorAccount = data.doctor;
      setDoctors((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      if (currentDoctor?.id === updated.id) {
        setCurrentDoctor(updated);
        setCurrentUser(updated.name);
      }
      await refreshPublicDoctors();
      window.dispatchEvent(
        new CustomEvent('clinic-doctors-data-sync', {
          detail: { doctor: updated, previousName: doc.name },
        })
      );
      cancelEdit();
      showNotice('success', `Compte de ${updated.name} mis à jour.`);
    } catch {
      showNotice('error', 'Erreur réseau lors de la modification.');
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const handleToggleVisibility = async (doc: DoctorAccount) => {
    if (!doctorSessionToken) {
      setNeedsReauth(true);
      return;
    }
    setTogglingId(doc.id);
    try {
      const res = await fetch(`/api/doctors/${encodeURIComponent(doc.id)}/visibility`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${doctorSessionToken}`,
        },
        body: JSON.stringify({ visible: !doc.visible }),
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setDoctorSessionToken(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showNotice('error', data?.error || 'Impossible de modifier la visibilité.');
        return;
      }
      const updated: DoctorAccount = data.doctor;
      setDoctors((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
      await refreshPublicDoctors();
      showNotice(
        'success',
        updated.visible
          ? `${updated.name} est maintenant visible sur l'interface.`
          : `${updated.name} est masqué de l'interface.`
      );
    } catch {
      showNotice('error', 'Erreur réseau lors du changement de visibilité.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDeleteDoctor = async (doc: DoctorAccount) => {
    if (!doctorSessionToken) {
      setNeedsReauth(true);
      return;
    }
    setDeletingId(doc.id);
    try {
      const res = await fetch(`/api/doctors/${encodeURIComponent(doc.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${doctorSessionToken}` },
      });
      if (res.status === 401) {
        setNeedsReauth(true);
        setDoctorSessionToken(null);
        return;
      }
      const data = await res.json();
      if (!res.ok) {
        showNotice('error', data?.error || 'Impossible de supprimer ce médecin.');
        return;
      }
      setConfirmDeleteId(null);
      await loadDoctors();
      await refreshPublicDoctors();
      window.dispatchEvent(
        new CustomEvent('clinic-doctors-data-sync', {
          detail: { deletedDoctorId: doc.id, previousName: doc.name },
        })
      );
      showNotice('success', `${doc.name} a été supprimé.`);
    } catch {
      showNotice('error', 'Erreur réseau lors de la suppression.');
    } finally {
      setDeletingId(null);
    }
  };

  const normalizeDocName = (name?: string) =>
    (name || '').trim().toLowerCase().replace(/^dr\.?\s*/i, '');

  const displayDoctors = React.useMemo(() => {
    if (isNonPrincipalDoctor) return [];
    const base = needsReauth
      ? isSimulationActive
        ? [...publicDoctors]
        : []
      : [...doctors];

    if (!isSimulationActive) return base;

    const seen = new Set(base.map((d) => normalizeDocName(d.name)).filter(Boolean));
    for (const pubDoc of publicDoctors) {
      if (!String(pubDoc.id).startsWith('sim-')) continue;
      const norm = normalizeDocName(pubDoc.name);
      if (norm && !seen.has(norm)) {
        seen.add(norm);
        base.push(pubDoc);
      }
    }
    return base;
  }, [doctors, publicDoctors, isSimulationActive, needsReauth, isNonPrincipalDoctor]);

  const realVisibleCount = doctors.filter((d) => d.visible).length;
  const visibleCount = displayDoctors.filter((d) => d.visible).length;
  const hiddenCount = displayDoctors.length - visibleCount;

  return (
    <div
      dir="ltr"
      className="p-5 bg-gradient-to-br from-cyan-50/80 via-white to-white border border-cyan-200/90 rounded-3xl space-y-4 shadow-2xs"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-cyan-700 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Stethoscope size={18} />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-black text-cyan-950 uppercase tracking-wider leading-tight">
              Médecins du cabinet &amp; accès
            </h4>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              Ajoutez plusieurs praticiens, définissez identifiant et code secret, et choisissez qui afficher à la connexion.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {displayDoctors.length > 0 && (
            <div className="flex items-center gap-1.5 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded-lg bg-cyan-50 text-cyan-800 border border-cyan-200">
                {visibleCount} visible{visibleCount > 1 ? 's' : ''}
              </span>
              {hiddenCount > 0 && (
                <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 border border-slate-200">
                  {hiddenCount} masqué{hiddenCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
          )}
          {!needsReauth && !isNonPrincipalDoctor && (
            <button
              type="button"
              onClick={() => {
                setEditingId(null);
                setConfirmDeleteId(null);
                setIsAddOpen((prev) => !prev);
              }}
              className="px-3.5 py-2 bg-cyan-700 hover:bg-cyan-800 active:scale-95 text-white text-xs font-black rounded-xl flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
            >
              {isAddOpen ? <X size={14} /> : <UserPlus size={14} />}
              <span>{isAddOpen ? 'Fermer' : 'Ajouter un médecin'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl border text-xs font-bold ${
            feedback.type === 'error'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
          }`}
        >
          {feedback.type === 'error' ? (
            <AlertCircle size={15} className="shrink-0" />
          ) : (
            <CheckCircle2 size={15} className="shrink-0" />
          )}
          <span className="flex-1">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-60 hover:opacity-100 cursor-pointer"
            aria-label="Fermer le message"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Restricted access notice for non-principal doctors */}
      {isNonPrincipalDoctor && (
        <div className="p-4 bg-white border border-amber-200 rounded-2xl flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
            <Lock size={16} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-black text-slate-900">
              Accès réservé au médecin principal
            </p>
            <p className="text-[11px] font-semibold text-slate-500">
              Seul le médecin principal peut consulter ou gérer les autres praticiens du cabinet.
            </p>
          </div>
        </div>
      )}

      {/* Re-auth required notice */}
      {!isNonPrincipalDoctor && needsReauth && (
        <div className="p-4 bg-white border border-amber-200 rounded-2xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center shrink-0">
              <Lock size={16} />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-black text-slate-900">
                Session médecin requise
              </p>
              <p className="text-[11px] font-semibold text-slate-500">
                Connectez-vous avec un compte médecin principal pour ajouter, modifier ou masquer des praticiens.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleGoToLogin}
            className="px-4 py-2 bg-cyan-700 hover:bg-cyan-800 text-white text-xs font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            <LogIn size={14} />
            <span>Se reconnecter</span>
          </button>
        </div>
      )}

      {!isNonPrincipalDoctor && (!needsReauth || isSimulationActive) && (
        <>
          {/* Add Doctor Form */}
          {isAddOpen && (
            <form
              onSubmit={handleCreateDoctor}
              className="p-4 bg-white border-2 border-cyan-200 rounded-2xl space-y-3.5 shadow-sm"
            >
              <div className="text-xs font-black text-cyan-900 uppercase tracking-wide flex items-center gap-1.5">
                <UserPlus size={14} className="text-cyan-700" />
                <span>Nouveau compte médecin</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                    Nom complet
                  </label>
                  <div className="relative">
                    <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type="text"
                      value={newName}
                      onChange={(e) => {
                        const val = e.target.value;
                        setNewName(val);
                        if (!usernameManuallyEdited) {
                          setNewUsername(slugifyUsername(val));
                        }
                      }}
                      placeholder="Ex: Dr. Amine Meliani"
                      required
                      maxLength={120}
                      className="w-full py-2.5 pl-9 pr-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-bold text-slate-800 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                    Nom d&apos;utilisateur
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs font-mono font-bold pointer-events-none">
                      @
                    </span>
                    <input
                      type="text"
                      value={newUsername}
                      onChange={(e) => {
                        setUsernameManuallyEdited(true);
                        setNewUsername(e.target.value);
                      }}
                      placeholder="Ex: amine.meliani"
                      required
                      maxLength={60}
                      autoComplete="off"
                      className="w-full py-2.5 pl-7 pr-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                    Mot de passe / Code secret
                  </label>
                  <div className="relative">
                    <KeyRound size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Min. 4 caractères (optionnel)"
                      maxLength={128}
                      autoComplete="new-password"
                      className="w-full py-2.5 pl-9 pr-9 bg-slate-50 focus:bg-white border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-bold text-slate-800 outline-none transition-all"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      title={showNewPassword ? 'Masquer' : 'Afficher'}
                    >
                      {showNewPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={newVisible}
                    onChange={(e) => setNewVisible(e.target.checked)}
                    className="w-4 h-4 rounded accent-cyan-700 cursor-pointer"
                  />
                  <span>Afficher ce médecin sur l&apos;interface de connexion</span>
                </label>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={resetAddForm}
                    className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl transition-colors cursor-pointer"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingAdd}
                    className="px-4 py-2 bg-cyan-700 hover:bg-cyan-800 disabled:opacity-60 text-white text-xs font-black rounded-xl flex items-center gap-1.5 transition-all cursor-pointer"
                  >
                    {isSubmittingAdd ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                    <span>Enregistrer le médecin</span>
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Doctors List */}
          {isLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs font-bold text-slate-500">
              <Loader2 size={16} className="animate-spin text-cyan-700" />
              <span>Chargement des médecins...</span>
            </div>
          ) : displayDoctors.length === 0 ? (
            <div className="py-6 text-center text-xs font-semibold text-slate-400 bg-white rounded-2xl border border-slate-200">
              Aucun compte médecin enregistré.
            </div>
          ) : (
            <div className="space-y-2.5">
              {displayDoctors.map((doc) => {
                const isSimDoc = String(doc.id).startsWith('sim-');
                const isReadOnlyDoc = isSimDoc || needsReauth;
                const isEditing = !isReadOnlyDoc && editingId === doc.id;
                const isCurrent =
                  currentDoctor?.id === doc.id ||
                  (Boolean(currentDoctor?.name) && normalizeDocName(currentDoctor?.name) === normalizeDocName(doc.name));
                const isLastVisible = !isSimDoc && doc.visible && realVisibleCount <= 1;
                const effectiveTreatmentCount =
                  typeof doc.treatmentCount === 'number'
                    ? doc.treatmentCount
                    : countTreatmentsForDoctor(doc, treatments);
                const perms = getDoctorManagementPermissions({
                  doctor: doc,
                  isCurrent,
                  totalDoctors: doctors.length,
                  visibleDoctorsCount: realVisibleCount,
                  treatmentCount: effectiveTreatmentCount,
                  readOnly: isReadOnlyDoc,
                });
                const isConfirmingDelete = !isReadOnlyDoc && perms.canDelete && confirmDeleteId === doc.id;

                if (isEditing) {
                  return (
                    <div
                      key={doc.id}
                      className="p-4 bg-white border-2 border-cyan-400 rounded-2xl space-y-3 shadow-sm"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-black text-cyan-900 uppercase tracking-wide">
                          Modifier {doc.name}
                        </span>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          className="text-slate-400 hover:text-slate-700 cursor-pointer"
                          aria-label="Annuler la modification"
                        >
                          <X size={16} />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                            Nom complet
                          </label>
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            maxLength={120}
                            className="w-full py-2.5 px-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-bold text-slate-800 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                            Nom d&apos;utilisateur
                          </label>
                          <input
                            type="text"
                            value={editUsername}
                            onChange={(e) => setEditUsername(e.target.value)}
                            maxLength={60}
                            autoComplete="off"
                            className="w-full py-2.5 px-3 bg-slate-50 focus:bg-white border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-mono font-bold text-slate-800 outline-none"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-[10px] font-black text-slate-500 uppercase tracking-wider block">
                            Nouveau mot de passe
                          </label>
                          <div className="relative">
                            <input
                              type={showEditPassword ? 'text' : 'password'}
                              value={editPassword}
                              disabled={editClearPassword}
                              onChange={(e) => setEditPassword(e.target.value)}
                              placeholder={
                                editClearPassword
                                  ? 'Mot de passe retiré'
                                  : doc.hasPassword
                                    ? 'Laisser vide pour conserver'
                                    : 'Définir un code (optionnel)'
                              }
                              maxLength={128}
                              autoComplete="new-password"
                              className="w-full py-2.5 pl-3 pr-9 bg-slate-50 focus:bg-white disabled:opacity-50 border border-slate-200 focus:border-cyan-500 rounded-xl text-xs font-bold text-slate-800 outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => setShowEditPassword((prev) => !prev)}
                              disabled={editClearPassword}
                              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                            >
                              {showEditPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="flex flex-wrap items-center gap-4">
                          <label
                            className={`inline-flex items-center gap-2 text-xs font-bold select-none ${
                              doc.isPrimary ? 'text-slate-500 cursor-not-allowed' : 'text-slate-700 cursor-pointer'
                            }`}
                            title={doc.isPrimary ? 'Le médecin principal reste toujours visible et ne peut pas être masqué.' : undefined}
                          >
                            <input
                              type="checkbox"
                              checked={doc.isPrimary ? true : editVisible}
                              disabled={doc.isPrimary || (isLastVisible && editVisible)}
                              onChange={(e) => {
                                if (!doc.isPrimary) setEditVisible(e.target.checked);
                              }}
                              className="w-4 h-4 rounded accent-cyan-700 cursor-pointer disabled:cursor-not-allowed"
                            />
                            <span>
                              {doc.isPrimary
                                ? "Toujours visible (médecin principal)"
                                : "Visible sur l'interface"}
                            </span>
                          </label>

                          {doc.hasPassword && (
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-700 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                checked={editClearPassword}
                                onChange={(e) => {
                                  setEditClearPassword(e.target.checked);
                                  if (e.target.checked) setEditPassword('');
                                }}
                                className="w-4 h-4 rounded accent-amber-600 cursor-pointer"
                              />
                              <span>Retirer le code secret</span>
                            </label>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={cancelEdit}
                            className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold rounded-xl cursor-pointer"
                          >
                            Annuler
                          </button>
                          <button
                            type="button"
                            disabled={isSubmittingEdit}
                            onClick={() => handleSaveEdit(doc)}
                            className="px-4 py-2 bg-cyan-700 hover:bg-cyan-800 disabled:opacity-60 text-white text-xs font-black rounded-xl flex items-center gap-1.5 cursor-pointer"
                          >
                            {isSubmittingEdit ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
                            <span>Enregistrer</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={doc.id}
                    className={`p-3.5 rounded-2xl border transition-all flex flex-wrap items-center justify-between gap-3 ${
                      doc.visible
                        ? 'bg-white border-slate-200/90 hover:border-cyan-300 shadow-2xs'
                        : 'bg-slate-50/90 border-dashed border-slate-300 opacity-80'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center text-xs font-black shrink-0 ${
                          doc.visible
                            ? 'bg-cyan-700 text-white'
                            : 'bg-slate-300 text-slate-700'
                        }`}
                      >
                        {getInitials(doc.name)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black text-slate-900 truncate">
                            {doc.name}
                          </span>
                          {isCurrent && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-50 text-cyan-700 border border-cyan-200">
                              Connecté
                            </span>
                          )}
                          {doc.isPrimary && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                              Principal
                            </span>
                          )}
                          {isSimDoc && (
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Simulation
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 mt-0.5 flex-wrap text-[11px] font-semibold text-slate-500">
                          <span className="font-mono text-slate-600">@{doc.username}</span>
                          <span className="text-slate-300">•</span>
                          {doc.hasPassword ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-bold">
                              <Lock size={11} />
                              <span>Protégé par code</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-amber-600 font-bold">
                              <Unlock size={11} />
                              <span>Sans code secret</span>
                            </span>
                          )}
                          {!isSimDoc && !doc.isPrimary && effectiveTreatmentCount > 0 && (
                            <>
                              <span className="text-slate-300">•</span>
                              <span className="text-amber-700 font-bold">
                                {effectiveTreatmentCount} traitement{effectiveTreatmentCount > 1 ? 's' : ''} (masquage uniquement)
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={!perms.canHide || togglingId === doc.id}
                        onClick={() => {
                          if (perms.canHide) handleToggleVisibility(doc);
                        }}
                        title={
                          isSimDoc
                            ? 'Compte de simulation (visible automatiquement en mode simulation)'
                            : needsReauth
                              ? 'Connectez-vous avec un compte médecin principal pour modifier'
                              : doc.isPrimary
                                ? 'Le médecin principal reste toujours visible et ne peut pas être masqué'
                                : isLastVisible
                                  ? "Au moins un médecin doit rester visible sur l'interface"
                                  : doc.visible
                                    ? "Masquer ce médecin de l'interface"
                                    : "Afficher ce médecin sur l'interface"
                        }
                        className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          doc.visible
                            ? 'bg-cyan-50 text-cyan-800 border-cyan-200 hover:bg-cyan-100'
                            : 'bg-slate-200/80 text-slate-700 border-slate-300 hover:bg-slate-300/80'
                        }`}
                      >
                        {togglingId === doc.id ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : doc.visible ? (
                          <Eye size={13} />
                        ) : (
                          <EyeOff size={13} />
                        )}
                        <span>{doc.visible ? 'Visible' : 'Masqué'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={!perms.canEdit}
                        onClick={() => startEdit(doc)}
                        title={
                          isSimDoc
                            ? 'Compte de simulation (géré automatiquement)'
                            : needsReauth
                              ? 'Session médecin requise pour modifier'
                              : "Modifier le nom, l'identifiant ou le code secret"
                        }
                        className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-cyan-50 text-slate-600 hover:text-cyan-800 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                      >
                        <Pencil size={14} />
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-200 rounded-xl px-2 py-1">
                          <button
                            type="button"
                            disabled={deletingId === doc.id}
                            onClick={() => handleDeleteDoctor(doc)}
                            className="text-[11px] font-black text-rose-700 hover:text-rose-900 px-1 cursor-pointer"
                          >
                            {deletingId === doc.id ? '...' : 'Confirmer'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-slate-400 hover:text-slate-700 cursor-pointer"
                            aria-label="Annuler la suppression"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={!perms.canDelete}
                          onClick={() => {
                            if (perms.canDelete) setConfirmDeleteId(doc.id);
                          }}
                          title={
                            isSimDoc
                              ? 'Compte de simulation (supprimé automatiquement à la fermeture de la simulation)'
                              : needsReauth
                                ? 'Session médecin requise pour supprimer'
                                : perms.deleteBlockedReason === 'primary'
                                  ? 'Le médecin principal ne peut pas être supprimé'
                                  : perms.deleteBlockedReason === 'current'
                                    ? 'Impossible de supprimer le compte actuellement connecté'
                                    : perms.deleteBlockedReason === 'has_treatments'
                                      ? `Suppression impossible : ${effectiveTreatmentCount} traitement${effectiveTreatmentCount > 1 ? 's' : ''} effectué${effectiveTreatmentCount > 1 ? 's' : ''}. Masquez-le ou supprimez d'abord tous ses traitements.`
                                      : perms.deleteBlockedReason === 'last'
                                        ? 'Au moins un médecin est requis'
                                        : 'Supprimer ce médecin'
                          }
                          className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default ClinicDoctorsManager;
