import { matchesDoctorFilter } from '../logic';

export interface ModalDoctorOption {
  id?: string;
  name: string;
}

export interface ResolveModalDoctorStateParams {
  effectiveLockedDoctor?: string | null;
  activeAgendaDoctor?: string | null;
  doctorOptions: ModalDoctorOption[];
  editingAppId?: string | null;
}

export interface ModalDoctorState {
  isLocked: boolean;
  fixedDoctorName: string | null;
}

const findMatchingOptionName = (
  candidate: string | null | undefined,
  doctorOptions: ModalDoctorOption[]
): string | null => {
  const clean = (candidate || '').trim();
  if (!clean) return null;
  const matched = doctorOptions.find((doc) => matchesDoctorFilter(doc.name, clean));
  return matched ? matched.name : clean;
};

export const resolveModalDoctorState = ({
  effectiveLockedDoctor,
  activeAgendaDoctor,
  doctorOptions,
  editingAppId,
}: ResolveModalDoctorStateParams): ModalDoctorState => {
  const lockedName = findMatchingOptionName(effectiveLockedDoctor, doctorOptions);
  if (lockedName) {
    return {
      isLocked: true,
      fixedDoctorName: lockedName,
    };
  }

  if (!editingAppId) {
    const preselectedAgendaDoctor = findMatchingOptionName(activeAgendaDoctor, doctorOptions);
    if (preselectedAgendaDoctor) {
      return {
        isLocked: true,
        fixedDoctorName: preselectedAgendaDoctor,
      };
    }

    if (doctorOptions.length === 1 && doctorOptions[0]?.name?.trim()) {
      return {
        isLocked: true,
        fixedDoctorName: doctorOptions[0].name.trim(),
      };
    }
  }

  return {
    isLocked: false,
    fixedDoctorName: null,
  };
};

export const REQUIRED_DOCTOR_ERROR = 'Veuillez sélectionner un médecin.';

export const selectRequiredDoctor = (
  currentDoctor: string | null | undefined,
  clickedDoctorName: string
): string => {
  const cleanClicked = (clickedDoctorName || '').trim();
  if (!cleanClicked) return (currentDoctor || '').trim();
  if (currentDoctor && matchesDoctorFilter(currentDoctor, cleanClicked)) {
    return cleanClicked;
  }
  return cleanClicked;
};

export const resolveValidatedAppointmentDoctor = ({
  fixedDoctorName,
  selectedDoctor,
  doctorOptions,
}: {
  fixedDoctorName?: string | null;
  selectedDoctor?: string | null;
  doctorOptions: ModalDoctorOption[];
}): { doctor: string | null; error: string | null } => {
  const resolved = (fixedDoctorName || selectedDoctor || '').trim();
  if (resolved) {
    return { doctor: resolved, error: null };
  }
  const hasAvailableDoctors = doctorOptions.some((doc) => Boolean(doc?.name?.trim()));
  if (hasAvailableDoctors) {
    return { doctor: null, error: REQUIRED_DOCTOR_ERROR };
  }
  return { doctor: null, error: null };
};

export interface DoctorBadgeVisibilityParams {
  showDoctorBadge?: boolean;
  effectiveLockedDoctor?: string | null;
  loginRole?: 'doctor' | 'nurse' | null;
  currentDoctor?: { name?: string; isPrimary?: boolean } | null;
  currentUser?: string | null;
  registeredDoctors?: Array<{ name: string; isPrimary?: boolean }>;
  publicDoctors?: Array<{ name: string; isPrimary?: boolean }>;
}

export const canShowAppointmentDoctorBadge = ({
  showDoctorBadge,
  effectiveLockedDoctor,
  loginRole,
  currentDoctor,
  currentUser,
  registeredDoctors = [],
  publicDoctors = [],
}: DoctorBadgeVisibilityParams): boolean => {
  if (typeof showDoctorBadge === 'boolean') return showDoctorBadge;
  if ((effectiveLockedDoctor || '').trim()) return false;
  if (loginRole === 'nurse') return false;
  if (currentDoctor) return Boolean(currentDoctor.isPrimary);
  const cleanUser = (currentUser || '').trim();
  if (cleanUser) {
    const matched =
      registeredDoctors.find((doc) => matchesDoctorFilter(doc.name, cleanUser)) ||
      publicDoctors.find((doc) => matchesDoctorFilter(doc.name, cleanUser));
    if (matched) return Boolean(matched.isPrimary);
  }
  return true;
};

