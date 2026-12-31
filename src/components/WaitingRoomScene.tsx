import React, { useMemo } from 'react';
import {
  AlertCircle,
  PhoneOutgoing,
  Stethoscope,
  Syringe,
} from 'lucide-react';
import { Patient } from '../types';
import * as logic from '../logic';
import { Language } from '../lib/translations';
import {
  ChairPalette,
  chunkWaitingRoomSeats,
  computeWaitingRoomSeatCount,
  deriveChairPaletteFromColor,
  getWaitingRoomLayoutPreset,
  WaitingRoomAppointmentBadge,
  WaitingRoomSeatCapacity,
} from '../lib/waitingRoomLayout';
import { getMotifRingColor, PatientAvatar } from './WaitingRoomTable';
import waitingRoomStageImg from '../assets/images/waiting_room_stage_1798057529839.jpg';

interface ClockStyleInfo {
  bg: string;
  text: string;
  clockBg: string;
  hands: string;
}

interface DoctorBadgeTheme {
  badgeClass: string;
  badgeIconClass: string;
}

export interface WaitingRoomSceneProps {
  patients: Patient[];
  lang: Language;
  t: any;
  role: 'doctor' | 'nurse';
  currentTime: Date;
  settings?: any;
  isLargeDisplay?: boolean;
  isCallVisible: boolean;
  selectedDoctor?: string | null;
  shouldGroupByDoctor: boolean;
  highlightedId?: string | null;
  statusDropdownPatientId: string | null;
  activeNoteId: string | null;
  setActiveNoteId: (id: string | null) => void;
  onSelectPatient?: (p: Patient) => void;
  onCall?: (id: string) => void;
  onOpenReasonModal: (p: Patient, realId: string, e: React.MouseEvent) => void;
  renderStatusCell: (p: Patient, realId: string, isMobile?: boolean) => React.ReactNode;
  getClockStyles: (startTime?: string) => ClockStyleInfo;
  getAppointmentWait: (p: Patient) => string | null;
  getDoctorColorTheme: (doctor?: string | null) => DoctorBadgeTheme;
  getAppointmentBadge?: (p: Patient, realId: string) => WaitingRoomAppointmentBadge;
  renderDoctorHeaderBadge: () => React.ReactNode;
}

type SeatVisualState = 'empty' | 'waiting' | 'called' | 'anesthesia';

const CHAIR_PALETTES: Record<
  SeatVisualState,
  ChairPalette & {
    badgeBg: string;
    badgeText: string;
    cardRing: string;
  }
> = {
  empty: {
    backTop: '#d4dbe3',
    backMid: '#c1cbd6',
    backBottom: '#a7b4c2',
    armFront: '#9aa8b8',
    armTop: '#cbd4de',
    seatCushion: '#bcc7d3',
    piping: '#8c9bae',
    shadow: 'rgba(15, 23, 42, 0.20)',
    badgeBgColor: '#e2e8f0',
    badgeBorderColor: '#cbd5e1',
    badgeTextColor: '#475569',
    cardBorderColor: 'rgba(255, 255, 255, 0.75)',
    badgeBg: 'bg-slate-200/90 border-slate-300/90',
    badgeText: 'text-slate-600',
    cardRing: 'border-white/75',
  },
  waiting: {
    backTop: '#2a9d8f',
    backMid: '#1f837a',
    backBottom: '#166862',
    armFront: '#135752',
    armTop: '#31a89a',
    seatCushion: '#1d7e76',
    piping: '#0f4743',
    shadow: 'rgba(15, 63, 59, 0.28)',
    badgeBgColor: '#0f766e',
    badgeBorderColor: '#115e59',
    badgeTextColor: '#ffffff',
    cardBorderColor: 'rgba(94, 234, 212, 0.8)',
    badgeBg: 'bg-teal-700 border-teal-800/60',
    badgeText: 'text-white',
    cardRing: 'border-teal-300/80',
  },
  called: {
    backTop: '#f59e0b',
    backMid: '#d97706',
    backBottom: '#b45309',
    armFront: '#9a4408',
    armTop: '#fbbf24',
    seatCushion: '#d97706',
    piping: '#7c3405',
    shadow: 'rgba(146, 64, 14, 0.34)',
    badgeBgColor: '#d97706',
    badgeBorderColor: '#b45309',
    badgeTextColor: '#ffffff',
    cardBorderColor: '#fbbf24',
    badgeBg: 'bg-amber-600 border-amber-700/70',
    badgeText: 'text-white',
    cardRing: 'border-amber-400 ring-2 ring-amber-400/50',
  },
  anesthesia: {
    backTop: '#8b5cf6',
    backMid: '#7c3aed',
    backBottom: '#6d28d9',
    armFront: '#5b21b6',
    armTop: '#a78bfa',
    seatCushion: '#7c3aed',
    piping: '#4c1d95',
    shadow: 'rgba(76, 29, 149, 0.32)',
    badgeBgColor: '#6d28d9',
    badgeBorderColor: '#5b21b6',
    badgeTextColor: '#ffffff',
    cardBorderColor: '#a78bfa',
    badgeBg: 'bg-violet-700 border-violet-800/60',
    badgeText: 'text-white',
    cardRing: 'border-violet-400 ring-2 ring-violet-400/40',
  },
};

const SHIRT_PALETTES_MALE = [
  { main: '#334155', shade: '#1e293b', collar: '#e2e8f0' },
  { main: '#3b6d8c', shade: '#274f68', collar: '#f1f5f9' },
  { main: '#475569', shade: '#334155', collar: '#e2e8f0' },
  { main: '#4f6272', shade: '#384856', collar: '#f8fafc' },
];

const SHIRT_PALETTES_FEMALE = [
  { main: '#64748b', shade: '#475569', collar: '#f8fafc' },
  { main: '#7c657f', shade: '#5e4961', collar: '#fdf2f8' },
  { main: '#4d7c7c', shade: '#355c5c', collar: '#f0fdfa' },
  { main: '#8a6b62', shade: '#6b514a', collar: '#fef7f5' },
];

function formatSeatNumber(seatIndex: number): string {
  return String(seatIndex + 1).padStart(2, '0');
}

function isFemalePatient(p: Patient): boolean {
  const g = String(p.gender || '').toLowerCase();
  return g.includes('woman') || g.includes('femme') || g.includes('female') || g === 'f' || g === 'أنثى';
}

const ChairBackSvg: React.FC<{ palette: ChairPalette; seatId: string }> = ({ palette: p, seatId }) => {
  const gradId = `wr-back-${seatId}`;
  const cushionId = `wr-cushion-${seatId}`;

  return (
    <svg
      viewBox="0 0 180 156"
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.backTop} />
          <stop offset="55%" stopColor={p.backMid} />
          <stop offset="100%" stopColor={p.backBottom} />
        </linearGradient>
        <linearGradient id={cushionId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={p.backTop} stopOpacity="0.92" />
          <stop offset="100%" stopColor={p.seatCushion} />
        </linearGradient>
      </defs>

      {/* Soft grounded floor shadow beneath chair legs */}
      <ellipse cx="90" cy="147" rx="64" ry="8" fill={p.shadow} />

      {/* Tapered Scandinavian oak legs (back & front) */}
      <g>
        {/* Back inner legs */}
        <path d="M52 118 L46 142 L52 143 L59 119 Z" fill="#9a6e43" />
        <path d="M128 118 L134 142 L128 143 L121 119 Z" fill="#9a6e43" />
        {/* Front tapered legs */}
        <path d="M38 118 L30 146 L38 147 L47 119 Z" fill="#c08e5a" />
        <path d="M38 118 L41 119 L34 146 L30 146 Z" fill="#d9ad7c" opacity="0.55" />
        <path d="M142 118 L150 146 L142 147 L133 119 Z" fill="#c08e5a" />
        <path d="M142 118 L139 119 L146 146 L150 146 Z" fill="#a87948" opacity="0.45" />
        {/* Oak under-frame apron */}
        <rect x="38" y="114" width="104" height="7" rx="3" fill="#8b6239" />
      </g>

      {/* Outer curved shell backrest */}
      <path
        d="M32 42 C32 16 54 6 90 6 C126 6 148 16 148 42 L148 106 L32 106 Z"
        fill={`url(#${gradId})`}
        stroke={p.piping}
        strokeWidth="1.2"
      />
      {/* Top backrest rim highlight */}
      <path
        d="M44 26 C56 12 72 9 90 9 C108 9 124 12 136 26"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.28"
      />
      {/* Vertical tufted cushion seam lines */}
      <line x1="68" y1="24" x2="68" y2="88" stroke={p.piping} strokeWidth="1.2" opacity="0.24" />
      <line x1="90" y1="20" x2="90" y2="88" stroke={p.piping} strokeWidth="1.2" opacity="0.24" />
      <line x1="112" y1="24" x2="112" y2="88" stroke={p.piping} strokeWidth="1.2" opacity="0.24" />

      {/* Back inner armrests depth */}
      <rect x="18" y="66" width="22" height="46" rx="10" fill={p.armFront} opacity="0.92" />
      <rect x="140" y="66" width="22" height="46" rx="10" fill={p.armFront} opacity="0.92" />

      {/* Thick plush seat cushion */}
      <rect
        x="28"
        y="86"
        width="124"
        height="30"
        rx="11"
        fill={`url(#${cushionId})`}
        stroke={p.piping}
        strokeWidth="1.2"
      />
      <path
        d="M40 91 L140 91"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.22"
      />
    </svg>
  );
};

const SeatedTorsoSvg: React.FC<{ isFemale: boolean; index: number }> = ({ isFemale, index }) => {
  const paletteList = isFemale ? SHIRT_PALETTES_FEMALE : SHIRT_PALETTES_MALE;
  const shirt = paletteList[index % paletteList.length];

  return (
    <svg
      viewBox="0 0 180 156"
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Subtle contact shadow behind torso on backrest */}
      <ellipse cx="90" cy="96" rx="44" ry="20" fill="rgba(15, 23, 42, 0.16)" />

      {/* Shoulders & seated upper torso */}
      <path
        d="M42 114 C42 82 56 64 90 64 C124 64 138 82 138 114 Z"
        fill={shirt.main}
      />
      {/* Side shading on sleeves */}
      <path
        d="M42 114 C42 88 51 73 68 68 L62 114 Z"
        fill={shirt.shade}
        opacity="0.55"
      />
      <path
        d="M138 114 C138 88 129 73 112 68 L118 114 Z"
        fill={shirt.shade}
        opacity="0.55"
      />
      {/* Collar V neckline */}
      <path
        d="M78 64 L90 79 L102 64"
        fill={shirt.collar}
        opacity="0.95"
      />
      {/* Subtle neck shadow */}
      <rect x="82" y="54" width="16" height="14" rx="6" fill="#d4a786" />
      <rect x="82" y="54" width="16" height="5" rx="3" fill="#b88968" opacity="0.5" />

      {/* Resting forearms / lap */}
      <path
        d="M52 112 C56 102 69 98 90 98 C111 98 124 102 128 112 Z"
        fill={shirt.shade}
        opacity="0.88"
      />
    </svg>
  );
};

const ChairFrontArmsSvg: React.FC<{ palette: ChairPalette }> = ({ palette: p }) => {
  return (
    <svg
      viewBox="0 0 180 156"
      className="w-full h-full select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Left front armrest overlapping outer torso */}
      <rect
        x="16"
        y="74"
        width="26"
        height="40"
        rx="11"
        fill={p.armFront}
        stroke={p.piping}
        strokeWidth="1"
      />
      <rect x="20" y="74" width="18" height="9" rx="4.5" fill={p.armTop} opacity="0.8" />

      {/* Right front armrest overlapping outer torso */}
      <rect
        x="138"
        y="74"
        width="26"
        height="40"
        rx="11"
        fill={p.armFront}
        stroke={p.piping}
        strokeWidth="1"
      />
      <rect x="142" y="74" width="18" height="9" rx="4.5" fill={p.armTop} opacity="0.8" />

      {/* Front seat lip edge to ground seated torso */}
      <rect
        x="30"
        y="102"
        width="120"
        height="14"
        rx="7"
        fill={p.seatCushion}
        stroke={p.piping}
        strokeWidth="1"
      />
      <path
        d="M42 106 L138 106"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.18"
      />
    </svg>
  );
};

const CustomMiniClock: React.FC<{ size: number; fill: string; stroke: string }> = ({
  size,
  fill,
  stroke,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={stroke}
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <circle cx="12" cy="12" r="10" fill={fill} stroke={fill === 'transparent' ? stroke : fill} />
    <polyline points="12 6 12 12 16 14" stroke={stroke} />
  </svg>
);

const SCENE_DENSITY_STYLES: Record<
  WaitingRoomSeatCapacity,
  {
    wrapperPadding: string;
    innerMaxWidth: string;
    rowsGap: string;
    gridColsClass: string;
    chairSizeClass: string;
    avatarSizeClass: string;
    emptyLabelClass: string;
    cardClass: string;
    nameTextClass: string;
    metaTextClass: string;
    motifTextClass: string;
    motifBtnClass: string;
    seatBadgeClass: string;
    statusChipClass: string;
    torsoRdvTextClass: string;
    isCompact: boolean;
    isUltraCompact: boolean;
  }
> = {
  8: {
    wrapperPadding: 'px-3 sm:px-6 lg:px-8 pt-10 sm:pt-14 lg:pt-16 pb-5 sm:pb-7',
    innerMaxWidth: 'max-w-6xl',
    rowsGap: 'gap-5 sm:gap-7',
    gridColsClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 lg:gap-x-6 gap-y-5',
    chairSizeClass: 'w-36 sm:w-40 lg:w-[168px]',
    avatarSizeClass: 'w-12 h-12 sm:w-[52px] sm:h-[52px] lg:w-[56px] lg:h-[56px]',
    emptyLabelClass: 'max-w-[238px] mt-1 px-2.5 py-1.5',
    cardClass: 'max-w-[238px] mt-1 px-2.5 py-2 gap-1.5 rounded-xl',
    nameTextClass: 'text-[12.5px]',
    metaTextClass: 'text-[10px] px-1.5 py-0.5',
    motifTextClass: 'text-[10.5px]',
    motifBtnClass: 'px-2 py-1 rounded-md',
    seatBadgeClass: 'text-[9px] px-1.5 py-0.5',
    statusChipClass: 'text-[9px] px-1.5 py-0.5',
    torsoRdvTextClass: 'text-[10px] leading-none max-w-[68%]',
    isCompact: false,
    isUltraCompact: false,
  },
  10: {
    wrapperPadding: 'px-3 sm:px-5 lg:px-6 pt-10 sm:pt-14 lg:pt-16 pb-5 sm:pb-6',
    innerMaxWidth: 'max-w-full',
    rowsGap: 'gap-5 sm:gap-6 lg:gap-8',
    gridColsClass: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-4 sm:gap-x-4 lg:gap-x-3.5 gap-y-5',
    chairSizeClass: 'w-32 sm:w-36 lg:w-[148px]',
    avatarSizeClass: 'w-11 h-11 sm:w-12 sm:h-12 lg:w-[49px] lg:h-[49px]',
    emptyLabelClass: 'max-w-[206px] mt-1 px-2 py-1.5',
    cardClass: 'max-w-[216px] mt-1 px-2 py-1.5 gap-1 rounded-xl',
    nameTextClass: 'text-[11.5px]',
    metaTextClass: 'text-[9.5px] px-1.5 py-0.5',
    motifTextClass: 'text-[10px]',
    motifBtnClass: 'px-1.5 py-1 rounded-md',
    seatBadgeClass: 'text-[8.5px] px-1.5 py-0.5',
    statusChipClass: 'text-[8.5px] px-1.5 py-0.5',
    torsoRdvTextClass: 'text-[9px] leading-none max-w-[72%]',
    isCompact: true,
    isUltraCompact: false,
  },
  12: {
    wrapperPadding: 'px-3 sm:px-5 lg:px-7 pt-10 sm:pt-14 lg:pt-16 pb-4 sm:pb-5 lg:pb-4',
    innerMaxWidth: 'max-w-6xl',
    rowsGap: 'gap-4 sm:gap-5 lg:gap-4',
    gridColsClass: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-4 sm:gap-x-5 lg:gap-x-5 gap-y-4 lg:gap-y-3',
    chairSizeClass: 'w-32 sm:w-32 lg:w-[106px]',
    avatarSizeClass: 'w-10 h-10 sm:w-11 sm:h-11 lg:w-[36px] lg:h-[36px]',
    emptyLabelClass: 'max-w-[186px] mt-0.5 px-2 py-1',
    cardClass: 'max-w-[224px] mt-0.5 px-2 py-1 gap-0.5 rounded-lg',
    nameTextClass: 'text-[11px]',
    metaTextClass: 'text-[9px] px-1 py-0.5',
    motifTextClass: 'text-[9.5px]',
    motifBtnClass: 'px-1.5 py-0.5 rounded-md',
    seatBadgeClass: 'text-[8px] px-1 py-0.5',
    statusChipClass: 'text-[8px] px-1 py-0.5',
    torsoRdvTextClass: 'text-[7.5px] leading-none max-w-[76%]',
    isCompact: true,
    isUltraCompact: true,
  },
  15: {
    wrapperPadding: 'px-3 sm:px-4 lg:px-5 pt-10 sm:pt-14 lg:pt-16 pb-4 sm:pb-5 lg:pb-4',
    innerMaxWidth: 'max-w-full',
    rowsGap: 'gap-4 sm:gap-5 lg:gap-4',
    gridColsClass: 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-x-3.5 sm:gap-x-4 lg:gap-x-3 gap-y-4 lg:gap-y-3',
    chairSizeClass: 'w-28 sm:w-32 lg:w-[102px]',
    avatarSizeClass: 'w-10 h-10 sm:w-10 sm:h-10 lg:w-[34px] lg:h-[34px]',
    emptyLabelClass: 'max-w-[176px] mt-0.5 px-2 py-1',
    cardClass: 'max-w-[214px] mt-0.5 px-1.5 py-1 gap-0.5 rounded-lg',
    nameTextClass: 'text-[10.5px]',
    metaTextClass: 'text-[8.5px] px-1 py-0.5',
    motifTextClass: 'text-[9px]',
    motifBtnClass: 'px-1.5 py-0.5 rounded',
    seatBadgeClass: 'text-[8px] px-1 py-0.5',
    statusChipClass: 'text-[8px] px-1 py-0.5',
    torsoRdvTextClass: 'text-[7px] leading-none max-w-[76%]',
    isCompact: true,
    isUltraCompact: true,
  },
};

function getRowPerspectiveClass(rowIndex: number, totalRows: number): string {
  const depthFromFront = totalRows - 1 - rowIndex;
  if (depthFromFront <= 0) return '';
  if (depthFromFront === 1) {
    return totalRows >= 3 ? 'lg:scale-[0.97] lg:origin-bottom' : 'lg:scale-[0.95] lg:origin-bottom';
  }
  return 'lg:scale-[0.94] lg:origin-bottom';
}

const WaitingRoomScene: React.FC<WaitingRoomSceneProps> = ({
  patients,
  lang,
  t,
  role,
  settings,
  isLargeDisplay = false,
  isCallVisible,
  shouldGroupByDoctor,
  highlightedId = null,
  statusDropdownPatientId,
  activeNoteId,
  setActiveNoteId,
  onSelectPatient,
  onCall,
  onOpenReasonModal,
  renderStatusCell,
  getClockStyles,
  getAppointmentWait,
  getDoctorColorTheme,
  getAppointmentBadge,
}) => {
  const showWaitDuration = settings?.interfaceConfig?.waitingRoom?.showWaitDuration !== false;
  const showReason = settings?.interfaceConfig?.waitingRoom?.showReason !== false;
  const showStatus = settings?.interfaceConfig?.waitingRoom?.showStatus !== false;

  const configuredCapacity = settings?.interfaceConfig?.waitingRoom?.seatCapacity;
  const preset = useMemo(
    () => getWaitingRoomLayoutPreset(configuredCapacity),
    [configuredCapacity]
  );
  const density = SCENE_DENSITY_STYLES[preset.capacity];

  const totalSeats = useMemo(
    () => computeWaitingRoomSeatCount(patients.length, preset.capacity),
    [patients.length, preset.capacity]
  );

  const seatRows = useMemo(() => {
    const seats: Array<{ seatIndex: number; patient: Patient | null }> = Array.from(
      { length: totalSeats },
      (_, seatIndex) => ({
        seatIndex,
        patient: patients[seatIndex] || null,
      })
    );
    return chunkWaitingRoomSeats(seats, preset.capacity);
  }, [patients, totalSeats, preset.capacity]);

  const isOverflowingPresetRows = seatRows.length > preset.rows;
  const hasAnyOverlay = Boolean(statusDropdownPatientId || activeNoteId);

  return (
    <div
      data-testid="waiting-room-scene"
      data-seat-capacity={preset.capacity}
      data-seat-count={totalSeats}
      data-row-count={seatRows.length}
      data-col-count={preset.columns}
      className={`relative w-full min-h-[470px] sm:min-h-[540px] ${
        isOverflowingPresetRows ? 'lg:min-h-[650px]' : 'lg:h-[650px]'
      } flex flex-col justify-end bg-[#e7e2da] rounded-xl sm:rounded-2xl ${
        hasAnyOverlay ? 'z-[50] overflow-visible' : 'z-0 overflow-hidden'
      }`}
    >
      {/* Clipped background layer for photo & scrims so dropdown menus are never clipped */}
      <div className="absolute inset-0 overflow-hidden rounded-xl sm:rounded-2xl pointer-events-none">
        <img
          src={waitingRoomStageImg}
          alt="Salle d'attente réaliste du cabinet"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-bottom"
        />

        {/* Subtle ambient floor depth scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(15, 23, 42, 0.04) 0%, rgba(15, 23, 42, 0.0) 24%, rgba(255, 255, 255, 0.03) 58%, rgba(15, 23, 42, 0.14) 100%)',
          }}
        />
      </div>

      {/* Floor-grounded armchair rows anchored high so empty/partial states stay at the exact same height */}
      <div
        className={`relative flex-1 flex flex-col justify-start bg-[#d1d7dd] ${density.wrapperPadding} ${
          hasAnyOverlay ? 'z-[50]' : 'z-10'
        }`}
      >
        <div className={`w-full ${density.innerMaxWidth} mx-auto flex flex-col ${density.rowsGap}`}>
          {seatRows.map((rowSeats, rowIndex) => {
            const isBackRow = rowIndex < seatRows.length - 1;
            const rowHasOverlay = rowSeats.some(({ patient }) => {
              if (!patient) return false;
              const rId = String((patient as any).patient_id || patient.id);
              return statusDropdownPatientId === rId || activeNoteId === patient.id;
            });

            return (
              <div
                key={`wr-row-${rowIndex}`}
                className={`relative grid ${density.gridColsClass} items-start ${
                  rowHasOverlay ? 'z-[70]' : 'z-10'
                } ${isBackRow ? getRowPerspectiveClass(rowIndex, seatRows.length) : ''}`}
              >
                {rowSeats.map(({ seatIndex, patient }) => {
                  const seatNum = formatSeatNumber(seatIndex);

                  if (!patient) {
                    return (
                      <div
                        key={`wr-seat-empty-${seatIndex}`}
                        data-testid="waiting-room-seat"
                        data-seat-occupied="false"
                        className="flex flex-col items-center justify-start opacity-95 min-w-0"
                      >
                        {/* Empty armchair resting directly on floor */}
                        <div className={`relative ${density.chairSizeClass} aspect-[180/156] shrink-0`}>
                          <ChairBackSvg palette={CHAIR_PALETTES.empty} seatId={`empty-${seatIndex}`} />
                          <span className={`absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 ${density.isUltraCompact ? 'text-[9.5px]' : 'text-[11px]'} font-black tracking-widest text-slate-500/75 tabular-nums`}>
                            {seatNum}
                          </span>
                        </div>

                        {/* Minimal grounded label aligned below oak legs */}
                        <div className={`w-full ${density.emptyLabelClass} rounded-lg bg-white/75 backdrop-blur-sm border border-white/85 shadow-sm flex items-center justify-between gap-2`}>
                          <span className={`${density.isUltraCompact ? 'text-[9px] px-1 py-0.5' : 'text-[10px] px-1.5 py-0.5'} font-black rounded bg-slate-200/90 text-slate-600 tabular-nums border border-slate-300/70`}>
                            {seatNum}
                          </span>
                          <span className={`${density.isUltraCompact ? 'text-[10px]' : 'text-[11px]'} font-bold text-slate-500`}>
                            Place libre
                          </span>
                        </div>
                      </div>
                    );
                  }

                  const realId = String((patient as any).patient_id || patient.id);
                  const isFinished =
                    patient.status === 'finished' ||
                    (patient as any).status === 'traité' ||
                    (patient as any).status === 'traite';
                  const isCalled =
                    !isFinished &&
                    ((patient.status as string) === 'called' ||
                      (patient.status as string) === 'in_treatment');
                  const isRecalled = Boolean(patient.is_recalled);
                  const isRecall =
                    !isFinished && !isCalled && Boolean(patient.is_anesthetized || isRecalled);
                  const state: SeatVisualState = isCalled
                    ? 'called'
                    : isRecall
                    ? 'anesthesia'
                    : 'waiting';
                  const statePalette = CHAIR_PALETTES[state];
                  const isFemale = isFemalePatient(patient);
                  const motifRingColor = getMotifRingColor(patient.reason, settings);
                  const motifChairPalette = deriveChairPaletteFromColor(motifRingColor);
                  // Occupied chairs are colored by consultation motif; fall back to default teal when no motif color is set.
                  const chairPalette: ChairPalette = motifChairPalette || CHAIR_PALETTES.waiting;
                  const isSelected = highlightedId === patient.id;
                  const clockStyles = getClockStyles(patient.check_in_time || patient.created_at);
                  const appWait = getAppointmentWait(patient);
                  const cleanReason = (patient.reason || '').trim();
                  const hasReason = Boolean(cleanReason && cleanReason !== '---');
                  const isMenuOpen = statusDropdownPatientId === realId;
                  const isNoteOpen = activeNoteId === patient.id;
                  const anesthesiaStart = (patient as any).anesthesia_time;
                  const anesthesiaDuration = anesthesiaStart
                    ? logic.getWaitingDuration(anesthesiaStart)
                    : '0m';
                  const docBadgeTheme = patient.doctor ? getDoctorColorTheme(patient.doctor) : null;
                  const rdvBadge = getAppointmentBadge ? getAppointmentBadge(patient, realId) : null;

                  return (
                    <div
                      key={`wr-seat-${seatIndex}-${patient.id}`}
                      data-testid="waiting-room-seat"
                      data-seat-occupied="true"
                      data-motif-color={chairPalette.backMid}
                      className={`relative flex flex-col items-center justify-start min-w-0 transition-transform duration-200 ${
                        isMenuOpen || isNoteOpen ? 'z-[60]' : 'z-10'
                      } ${isSelected ? 'scale-[1.02]' : ''}`}
                    >
                      {/* Layered 2.5D Armchair + Seated Patient fully grounded on floor */}
                      <div
                        className={`relative ${density.chairSizeClass} aspect-[180/156] shrink-0 cursor-pointer group`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectPatient?.(patient);
                        }}
                        title={`Ouvrir le dossier de ${patient.full_name}`}
                      >
                        {/* Pulsing floor halo when called */}
                        {isCalled && (
                          <div
                            className="absolute bottom-[2%] left-1/2 -translate-x-1/2 w-[88%] h-[16%] rounded-full bg-amber-400/50 blur-sm animate-pulse pointer-events-none"
                            aria-hidden="true"
                          />
                        )}

                        {/* Layer 1: Chair backrest, seat cushion, oak legs & cast shadow */}
                        <ChairBackSvg palette={chairPalette} seatId={`seat-${seatIndex}`} />

                        {/* Layer 2: Seated torso */}
                        <div className="absolute inset-0 pointer-events-none">
                          <SeatedTorsoSvg isFemale={isFemale} index={seatIndex} />
                        </div>

                        {/* Layer 3: Patient head avatar (clean border, chair carries motif color) */}
                        <div className="absolute top-[11%] left-1/2 -translate-x-1/2 z-10 transition-transform duration-200 group-hover:-translate-y-0.5">
                          <PatientAvatar
                            patient={patient}
                            className={`${density.avatarSizeClass} shadow-md`}
                          />
                        </div>

                        {/* Layer 4: Front armrests & seat lip overlapping torso */}
                        <div className="absolute inset-0 z-20 pointer-events-none">
                          <ChairFrontArmsSvg palette={chairPalette} />
                        </div>

                        {/* Layer 5: RDV label positioned directly under the chair between the legs (zero extra spacing) */}
                        {rdvBadge && (
                          <div
                            data-testid="seat-rdv-label"
                            data-rdv-variant={rdvBadge.variant}
                            title={rdvBadge.label}
                            className={`absolute top-[85%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-[25] font-extrabold tracking-tight text-center whitespace-nowrap truncate pointer-events-none select-none rounded-md bg-white/90 border border-slate-300/70 shadow-2xs ${
                              density.isUltraCompact ? 'px-1 py-[1px]' : 'px-1.5 py-0.5'
                            } ${
                              rdvBadge.variant === 'sans_rdv'
                                ? 'text-slate-700'
                                : rdvBadge.variant === 'rdv_time'
                                ? 'text-blue-800'
                                : 'text-teal-800'
                            } ${density.torsoRdvTextClass}`}
                          >
                            {rdvBadge.label}
                          </div>
                        )}

                        {/* Seat number embossed at top-left edge of chair frame */}
                        <span
                          className={`absolute top-[4%] left-[12%] z-30 rounded-md border font-black leading-none tabular-nums shadow-xs ${density.seatBadgeClass}`}
                          style={{
                            backgroundColor: chairPalette.badgeBgColor,
                            borderColor: chairPalette.badgeBorderColor,
                            color: chairPalette.badgeTextColor,
                          }}
                        >
                          {seatNum}
                        </span>

                        {/* Status icon indicator when called or anesthetized */}
                        {(isCalled || isRecall) && (
                          <span
                            className={`absolute top-[4%] right-[12%] z-30 rounded-md font-black leading-none uppercase tracking-tight shadow-sm inline-flex items-center gap-0.5 ${density.statusChipClass} ${
                              isCalled
                                ? 'bg-amber-500 text-white'
                                : 'bg-violet-600 text-white'
                            }`}
                          >
                            {isCalled ? (
                              <>
                                <PhoneOutgoing size={density.isUltraCompact ? 8 : 9} className="shrink-0" />
                                {!density.isUltraCompact && <span>Appelé</span>}
                              </>
                            ) : (
                              <>
                                <Syringe size={density.isUltraCompact ? 8 : 9} className="shrink-0" />
                                <span>{anesthesiaDuration}</span>
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Compact frosted nameplate cleanly below the oak legs */}
                      <div
                        className={`relative z-30 w-full ${density.cardClass} bg-white/95 backdrop-blur-md border shadow-md flex flex-col transition-all ${
                          state === 'waiting' ? '' : statePalette.cardRing
                        } ${isSelected ? 'ring-2 ring-blue-500/60' : ''}`}
                        style={state === 'waiting' ? { borderColor: chairPalette.cardBorderColor } : undefined}
                      >
                        {/* Row 1: Name + nurse note + right-aligned hourglass status control */}
                        <div className="flex items-start justify-between gap-1 min-w-0">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectPatient?.(patient);
                                }}
                                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                                className={`${density.nameTextClass} font-black text-slate-900 hover:text-teal-700 transition-colors truncate cursor-pointer text-left leading-tight`}
                                title={patient.full_name}
                              >
                                {patient.full_name}
                              </button>

                              {role === 'doctor' && patient.nurse_note && (
                                <div className="relative shrink-0">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setActiveNoteId(isNoteOpen ? null : patient.id);
                                    }}
                                    className="p-0.5 rounded focus:outline-none cursor-pointer"
                                    title="Note infirmière"
                                  >
                                    <AlertCircle size={12} className="text-blue-600 animate-pulse" />
                                  </button>
                                  {isNoteOpen && (
                                    <>
                                      <div
                                        className="fixed inset-0 z-[90]"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setActiveNoteId(null);
                                        }}
                                      />
                                      <div
                                        onClick={(e) => e.stopPropagation()}
                                        className="absolute bottom-full left-0 mb-2 w-48 p-2.5 bg-slate-900 text-white text-[11px] font-semibold rounded-xl shadow-2xl z-[100]"
                                      >
                                        {patient.nurse_note}
                                      </div>
                                    </>
                                  )}
                                </div>
                              )}
                            </div>

                            {/* Wait duration only (arrival time intentionally omitted in chair view) */}
                            {((showWaitDuration && !isFinished && !isRecall) ||
                              (density.isUltraCompact && shouldGroupByDoctor && patient.doctor && docBadgeTheme)) && (
                              <div className={`flex flex-wrap items-center gap-1 ${density.isUltraCompact ? 'mt-0.5' : 'mt-1'}`}>
                                {showWaitDuration && !isFinished && !isRecall && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 font-bold rounded tabular-nums ${density.metaTextClass} ${clockStyles.bg} ${clockStyles.text}`}
                                  >
                                    <CustomMiniClock
                                      size={density.isUltraCompact ? 8 : 9}
                                      fill={clockStyles.clockBg}
                                      stroke={clockStyles.hands}
                                    />
                                    {logic.getWaitingDuration(patient.check_in_time || patient.created_at)}
                                  </span>
                                )}
                                {showWaitDuration && !isFinished && !isRecall && appWait && (
                                  <span className={`inline-flex items-center gap-0.5 font-bold text-blue-700 bg-blue-50 rounded tabular-nums ${density.metaTextClass}`}>
                                    {appWait}
                                  </span>
                                )}
                                {density.isUltraCompact && shouldGroupByDoctor && patient.doctor && docBadgeTheme && (
                                  <span
                                    className={`inline-flex items-center gap-0.5 px-1 py-0.5 rounded border text-[8.5px] font-bold leading-none max-w-[96px] truncate ${docBadgeTheme.badgeClass}`}
                                  >
                                    <Stethoscope size={8} className={`${docBadgeTheme.badgeIconClass} shrink-0`} />
                                    <span className="truncate">{patient.doctor}</span>
                                  </span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Status control (hourglass trigger) */}
                          {showStatus && (
                            <div
                              className={`relative shrink-0 ${density.isUltraCompact ? 'scale-90 origin-top-right' : ''} ${isMenuOpen ? 'z-[60]' : ''}`}
                              onClick={(e) => e.stopPropagation()}
                            >
                              {renderStatusCell(patient, realId, false)}
                            </div>
                          )}
                        </div>

                        {/* Row 2: Clickable motif line (when enabled) + optional compact Call/Doctor action */}
                        {(showReason ||
                          (density.isUltraCompact &&
                            ((shouldGroupByDoctor && patient.doctor && docBadgeTheme) ||
                              (!isLargeDisplay && role === 'doctor' && isCallVisible && !isFinished)))) && (
                          <div className="flex items-center gap-1 min-w-0">
                            {showReason ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenReasonModal(patient, realId, e);
                                }}
                                title="Cliquer pour modifier le motif"
                                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                                className={`flex-1 text-left ${density.motifBtnClass} bg-slate-50/95 hover:bg-blue-50/90 border border-slate-200/75 ${density.motifTextClass} font-semibold leading-tight text-slate-700 transition-colors cursor-pointer flex items-center min-w-0`}
                              >
                                <span className={`truncate ${hasReason ? 'text-slate-800' : 'text-slate-400 italic'}`}>
                                  {hasReason ? cleanReason : 'Motif non défini'}
                                </span>
                              </button>
                            ) : (
                              <span className="flex-1" />
                            )}

                            {density.isUltraCompact && !isLargeDisplay && role === 'doctor' && isCallVisible && !isFinished && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCall?.(realId);
                                }}
                                title={isCalled ? (t.called || 'Appelé') : (t.call || 'Appeler')}
                                aria-label={isCalled ? (t.called || 'Appelé') : (t.call || 'Appeler')}
                                className={`inline-flex items-center justify-center p-1 rounded text-[9px] font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
                                  isCalled
                                    ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-xs'
                                    : 'bg-slate-800 text-white hover:bg-slate-900 shadow-xs'
                                }`}
                              >
                                <PhoneOutgoing size={10} className="shrink-0" />
                              </button>
                            )}
                          </div>
                        )}

                        {/* Row 3: Optional doctor label & optional Call action (for spacious 8/10 layouts) */}
                        {!density.isUltraCompact &&
                          ((shouldGroupByDoctor && patient.doctor && docBadgeTheme) ||
                            (!isLargeDisplay && role === 'doctor' && isCallVisible && !isFinished)) && (
                          <div className="flex items-center justify-between gap-1.5 pt-0.5">
                            {shouldGroupByDoctor && patient.doctor && docBadgeTheme ? (
                              <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] font-bold leading-none max-w-full truncate ${docBadgeTheme.badgeClass}`}
                              >
                                <Stethoscope size={8.5} className={`${docBadgeTheme.badgeIconClass} shrink-0`} />
                                <span className="truncate">{patient.doctor}</span>
                              </span>
                            ) : (
                              <span />
                            )}

                            {!isLargeDisplay && role === 'doctor' && isCallVisible && !isFinished && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onCall?.(realId);
                                }}
                                className={`inline-flex items-center justify-center gap-1 px-2 py-1 rounded-md text-[10px] font-bold transition-all active:scale-95 cursor-pointer shrink-0 ${
                                  isCalled
                                    ? 'bg-amber-500 text-white hover:bg-amber-600 shadow-xs'
                                    : 'bg-slate-800 text-white hover:bg-slate-900 shadow-xs'
                                }`}
                              >
                                <PhoneOutgoing size={10} className="shrink-0" />
                                <span>{isCalled ? (t.called || 'Appelé') : (t.call || 'Appeler')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default WaitingRoomScene;
