import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  BookOpen,
  Check,
  Loader2,
  Pause,
  Play,
  Radio,
  Repeat,
  SkipBack,
  SkipForward,
  Square,
  UserRound,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { QURAN_SURAHS } from '../lib/quranData';
import {
  RECITERS,
  RADIO_STATIONS,
  useQuranAudio,
} from '../context/QuranAudioContext';
import {
  computeProgressPercent,
  computeVolumePercent,
  formatAudioTime,
} from '../lib/audioPanelHelpers';

interface AudioStudioPanelProps {
  activeTab: 'quran' | 'radio';
  onTabChange: (tab: 'quran' | 'radio') => void;
  onClose: () => void;
  placement?: 'header' | 'bottom' | 'home';
  lang?: 'fr' | 'ar' | 'en';
}

const EqualizerBars: React.FC<{ colorClass?: string }> = ({ colorClass = 'bg-white' }) => (
  <span className="inline-flex items-end gap-[2px] h-3.5 shrink-0" aria-hidden="true">
    <span
      className={`w-[2.5px] rounded-full ${colorClass} animate-[pulse_0.7s_ease-in-out_infinite_alternate]`}
      style={{ height: '55%', animationDelay: '0ms' }}
    />
    <span
      className={`w-[2.5px] rounded-full ${colorClass} animate-[pulse_0.7s_ease-in-out_infinite_alternate]`}
      style={{ height: '100%', animationDelay: '180ms' }}
    />
    <span
      className={`w-[2.5px] rounded-full ${colorClass} animate-[pulse_0.7s_ease-in-out_infinite_alternate]`}
      style={{ height: '70%', animationDelay: '340ms' }}
    />
  </span>
);

const AudioStudioPanel: React.FC<AudioStudioPanelProps> = ({
  activeTab,
  onTabChange,
  onClose,
  placement = 'home',
  lang = 'fr',
}) => {
  const {
    currentReciter,
    setCurrentReciter,
    currentTrackIndex,
    setCurrentTrackIndex,
    currentTrack,
    isPlaying,
    setIsPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isLooping,
    setIsLooping,
    handlePlayPause,
    handleNext,
    handleBack,
    handleVolumeChange,
    handleToggleMute,
    handleProgressBarChange,
    downloadedKeys,
    selectedStation,
    selectRadioStation,
    isRadioPlaying,
    isRadioLoading,
    radioError,
    radioVolume,
    isRadioMuted,
    handleRadioPlayPause,
    handleRadioNext,
    handleRadioBack,
    handleRadioVolumeChange,
    handleToggleRadioMute,
  } = useQuranAudio();

  const [mobileListTab, setMobileListTab] = useState<'surahs' | 'reciters'>('surahs');

  const isQuran = activeTab === 'quran';
  const isBottom = placement === 'bottom';

  const quranVolumePercent = computeVolumePercent(volume, isMuted);
  const radioVolumePercent = computeVolumePercent(radioVolume, isRadioMuted);
  const progressPercent = computeProgressPercent(currentTime, duration);
  const isCurrentSurahDownloaded = downloadedKeys.includes(
    `${currentReciter.id}_${currentTrack.id}`
  );

  const positionClass = isBottom
    ? 'fixed inset-x-3 bottom-20 mx-auto lg:absolute lg:inset-x-auto lg:bottom-14 lg:right-0'
    : 'fixed inset-x-3 top-[178px] mx-auto lg:absolute lg:inset-x-auto lg:top-[calc(100%+12px)] lg:right-0';

  const widthClass = isQuran
    ? 'w-auto max-w-[700px] lg:w-[680px] xl:w-[720px]'
    : 'w-auto max-w-[460px] lg:w-[450px]';

  const frameAccentClass = isQuran
    ? 'border-b-emerald-300 shadow-[0_28px_60px_-18px_rgba(6,78,59,0.28),0_12px_26px_-10px_rgba(15,50,74,0.16),inset_0_1px_0_rgba(255,255,255,1)]'
    : 'border-b-rose-300 shadow-[0_28px_60px_-18px_rgba(136,19,55,0.24),0_12px_26px_-10px_rgba(15,50,74,0.16),inset_0_1px_0_rgba(255,255,255,1)]';

  return (
    <motion.div
      role="dialog"
      aria-label={isQuran ? 'Lecteur du Saint Coran' : 'Lecteur Radio en direct'}
      initial={{ opacity: 0, scale: 0.96, y: isBottom ? 10 : -10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, y: isBottom ? 10 : -10 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      onClick={(e) => e.stopPropagation()}
      className={`${positionClass} ${widthClass} z-[140] max-h-[min(570px,calc(100vh-225px))] flex flex-col rounded-3xl bg-gradient-to-b from-white via-[#fcfdff] to-[#f2f7fb] border border-white border-b-[6px] ${frameAccentClass} overflow-hidden text-slate-800`}
    >
      {/* Barre supérieure : sélecteur Coran / Radio + bouton Fermer */}
      <div className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3 border-b border-slate-200/75 bg-white/80 shrink-0">
        <div
          role="tablist"
          aria-label="Source audio"
          className="inline-flex items-center gap-1 p-1 rounded-2xl bg-slate-100/90 border border-slate-200/70"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isQuran}
            onClick={() => onTabChange('quran')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              isQuran
                ? 'bg-gradient-to-b from-emerald-500 to-teal-600 text-white shadow-[0_6px_14px_-6px_rgba(5,150,105,0.65)]'
                : 'text-slate-600 hover:text-emerald-700 hover:bg-white/70'
            }`}
          >
            <BookOpen size={14} className="shrink-0" aria-hidden="true" />
            <span>Coran</span>
            {isPlaying && !isQuran && (
              <EqualizerBars colorClass="bg-emerald-500" />
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isQuran}
            onClick={() => onTabChange('radio')}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
              !isQuran
                ? 'bg-gradient-to-b from-rose-500 to-red-600 text-white shadow-[0_6px_14px_-6px_rgba(225,29,72,0.55)]'
                : 'text-slate-600 hover:text-rose-700 hover:bg-white/70'
            }`}
          >
            <Radio size={14} className="shrink-0" aria-hidden="true" />
            <span>Radio</span>
            {isRadioPlaying && isQuran && (
              <EqualizerBars colorClass="bg-rose-500" />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer le lecteur audio"
          title="Fermer"
          className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200/70 hover:border-rose-200 flex items-center justify-center transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
        >
          <X size={16} />
        </button>
      </div>

      {isQuran ? (
        <>
          {/* Platine principale Coran */}
          <div className="px-4 sm:px-5 pt-4 pb-3.5 border-b border-slate-200/70 bg-gradient-to-br from-emerald-50/65 via-white to-teal-50/45 shrink-0">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Info sourate & récitateur */}
              <div className="flex items-center gap-3.5 min-w-0 flex-1">
                <div
                  className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                    isPlaying
                      ? 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-[0_10px_20px_-8px_rgba(5,150,105,0.6)]'
                      : 'bg-white text-emerald-700 border border-emerald-200/80 shadow-sm'
                  }`}
                >
                  {isPlaying ? (
                    <EqualizerBars colorClass="bg-white" />
                  ) : (
                    <BookOpen size={22} aria-hidden="true" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2.5 flex-wrap">
                    <span className="text-lg font-extrabold text-slate-900 leading-tight" dir="rtl">
                      {currentTrack.titleAr}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 truncate">
                      {currentTrack.titleFr}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 min-w-0">
                    <span className="font-mono tabular-nums font-semibold text-emerald-700 shrink-0">
                      {currentTrack.numStr}/114
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate font-medium text-slate-600">
                      {lang === 'ar'
                        ? currentReciter.nameAr || currentReciter.nameFr
                        : currentReciter.nameFr}
                    </span>
                    {isCurrentSurahDownloaded && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 font-semibold shrink-0">
                          <Check size={12} aria-hidden="true" />
                          <span>Hors ligne</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Commandes de lecture */}
              <div className="flex items-center justify-center sm:justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsLooping(!isLooping)}
                  aria-label="Répéter la sourate"
                  aria-pressed={isLooping}
                  title="Répéter la sourate"
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border transition-all cursor-pointer active:scale-95 ${
                    isLooping
                      ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <Repeat size={15} />
                </button>

                <button
                  type="button"
                  onClick={handleBack}
                  aria-label="Sourate précédente"
                  title="Sourate précédente"
                  className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                >
                  <SkipBack size={16} />
                </button>

                <button
                  type="button"
                  onClick={handlePlayPause}
                  aria-label={isPlaying ? 'Mettre en pause' : 'Lire la sourate'}
                  title={isPlaying ? 'Pause' : 'Lecture'}
                  className={`w-12 h-12 rounded-2xl text-white flex items-center justify-center border-b-[3px] transition-all cursor-pointer active:translate-y-0.5 ${
                    isPlaying
                      ? 'bg-gradient-to-b from-amber-500 to-amber-600 border-amber-700 shadow-[0_10px_20px_-8px_rgba(217,119,6,0.55)] hover:from-amber-400 hover:to-amber-600'
                      : 'bg-gradient-to-b from-emerald-500 to-teal-600 border-emerald-800 shadow-[0_10px_20px_-8px_rgba(5,150,105,0.6)] hover:from-emerald-400 hover:to-teal-600'
                  }`}
                >
                  {isPlaying ? (
                    <Pause size={20} className="fill-current" />
                  ) : (
                    <Play size={20} className="fill-current translate-x-[1px]" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleNext}
                  aria-label="Sourate suivante"
                  title="Sourate suivante"
                  className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                >
                  <SkipForward size={16} />
                </button>
              </div>
            </div>

            {/* Barre de progression & volume */}
            <div className="mt-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
              {/* Progression */}
              <div className="flex items-center gap-2.5 flex-1 min-w-0">
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-500 w-10 text-left shrink-0">
                  {formatAudioTime(currentTime)}
                </span>
                <input
                  type="range"
                  aria-label="Progression de la lecture"
                  min={0}
                  max={duration > 0 ? duration : 100}
                  step={1}
                  value={duration > 0 ? Math.min(currentTime, duration) : 0}
                  onChange={(e) => handleProgressBarChange(parseFloat(e.target.value))}
                  className="flex-1 min-w-0 w-full h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  style={{
                    background: `linear-gradient(to right, #059669 0%, #059669 ${progressPercent}%, #cbd5e1 ${progressPercent}%, #cbd5e1 100%)`,
                  }}
                />
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-500 w-10 text-right shrink-0">
                  {formatAudioTime(duration)}
                </span>
              </div>

              {/* Volume */}
              <div className="flex items-center gap-2 sm:w-44 shrink-0 sm:pl-3 sm:border-l sm:border-slate-200/80">
                <button
                  type="button"
                  onClick={handleToggleMute}
                  aria-label={isMuted || volume === 0 ? 'Activer le son' : 'Couper le son'}
                  title={isMuted || volume === 0 ? 'Activer le son' : 'Couper le son'}
                  className="text-slate-500 hover:text-emerald-700 transition-colors cursor-pointer shrink-0"
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX size={16} className="text-rose-500" />
                  ) : (
                    <Volume2 size={16} className="text-emerald-600" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume du Coran"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isMuted ? 0 : volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 min-w-0 w-full h-1.5 rounded-full appearance-none cursor-pointer accent-emerald-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                  style={{
                    background: `linear-gradient(to right, #059669 0%, #059669 ${quranVolumePercent}%, #cbd5e1 ${quranVolumePercent}%, #cbd5e1 100%)`,
                  }}
                />
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-600 w-9 text-right shrink-0">
                  {quranVolumePercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Sélecteur mobile Sourates / Récitateurs */}
          <div className="flex md:hidden items-center gap-1 p-2 border-b border-slate-200/70 bg-slate-50/70 shrink-0">
            <button
              type="button"
              onClick={() => setMobileListTab('surahs')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                mobileListTab === 'surahs'
                  ? 'bg-white text-emerald-700 shadow-sm border border-emerald-200/80'
                  : 'text-slate-600'
              }`}
            >
              Sourates ({QURAN_SURAHS.length})
            </button>
            <button
              type="button"
              onClick={() => setMobileListTab('reciters')}
              className={`flex-1 py-1.5 px-3 rounded-xl text-xs font-extrabold transition-colors cursor-pointer ${
                mobileListTab === 'reciters'
                  ? 'bg-white text-emerald-700 shadow-sm border border-emerald-200/80'
                  : 'text-slate-600'
              }`}
            >
              Récitateurs ({RECITERS.length})
            </button>
          </div>

          {/* Explorateur intégré : Récitateurs + Sourates côte à côte (zéro débordement) */}
          <div className="grid grid-cols-1 md:grid-cols-12 flex-1 min-h-0 overflow-hidden bg-white/60">
            {/* Colonne gauche : Récitateurs */}
            <div
              className={`${
                mobileListTab === 'reciters' ? 'flex' : 'hidden'
              } md:flex md:col-span-5 flex-col min-h-0 md:border-r md:border-slate-200/75`}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-100 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                    <UserRound size={14} className="text-emerald-600" aria-hidden="true" />
                    <span>Récitateurs</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-400">
                    {RECITERS.length}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto table-scroll-container p-2 space-y-1">
                {RECITERS.map((reciter) => {
                  const isActive = currentReciter.id === reciter.id;
                  return (
                    <button
                      key={reciter.id}
                      type="button"
                      onClick={() => setCurrentReciter(reciter)}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-2.5 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_6px_14px_-6px_rgba(5,150,105,0.65)]'
                          : 'hover:bg-emerald-50/75 text-slate-700'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <span className="block text-xs font-bold truncate leading-snug">
                          {reciter.nameFr}
                        </span>
                        <span
                          className={`block text-[11px] font-semibold truncate leading-snug mt-0.5 ${
                            isActive ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                          dir="rtl"
                        >
                          {reciter.nameAr}
                        </span>
                      </div>
                      {isActive && isPlaying && (
                        <EqualizerBars colorClass="bg-white" />
                      )}
                      {isActive && !isPlaying && (
                        <Check size={14} className="text-emerald-100 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Colonne droite : Sourates */}
            <div
              className={`${
                mobileListTab === 'surahs' ? 'flex' : 'hidden'
              } md:flex md:col-span-7 flex-col min-h-0`}
            >
              <div className="px-3.5 py-2.5 border-b border-slate-100 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-700">
                    <BookOpen size={14} className="text-emerald-600" aria-hidden="true" />
                    <span>Sourates</span>
                  </span>
                  <span className="text-xs font-mono tabular-nums font-semibold text-slate-400">
                    {QURAN_SURAHS.length}
                  </span>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto table-scroll-container p-2 space-y-1">
                {QURAN_SURAHS.map((surah, idx) => {
                  const isActive = currentTrackIndex === idx;
                  const isDownloaded = downloadedKeys.includes(
                    `${currentReciter.id}_${surah.id}`
                  );
                  return (
                    <button
                      key={surah.id}
                      type="button"
                      onClick={() => {
                        setCurrentTrackIndex(idx);
                        setIsPlaying(true);
                      }}
                      className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 transition-all cursor-pointer ${
                        isActive
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-[0_6px_14px_-6px_rgba(5,150,105,0.65)]'
                          : 'hover:bg-emerald-50/75 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`text-[11px] font-mono tabular-nums font-bold w-8 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-slate-100 text-emerald-700'
                          }`}
                        >
                          {surah.numStr}
                        </span>
                        <div className="min-w-0 flex-1">
                          <span className="block text-xs font-bold truncate leading-snug">
                            {surah.titleFr}
                          </span>
                          {isDownloaded && (
                            <span
                              className={`inline-flex items-center gap-1 text-[10px] font-semibold mt-0.5 ${
                                isActive ? 'text-emerald-100' : 'text-emerald-700'
                              }`}
                            >
                              <Check size={10} aria-hidden="true" />
                              <span>Disponible hors ligne</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`text-sm font-bold ${
                            isActive ? 'text-white' : 'text-emerald-800'
                          }`}
                          dir="rtl"
                        >
                          {surah.titleAr}
                        </span>
                        {isActive && isPlaying && (
                          <EqualizerBars colorClass="bg-white" />
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Platine principale Radio */}
          <div className="px-4 sm:px-5 pt-4 pb-4 border-b border-slate-200/70 bg-gradient-to-br from-rose-50/70 via-white to-orange-50/35 shrink-0">
            <div className="flex items-start gap-3.5">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                  isRadioPlaying
                    ? 'bg-gradient-to-br from-rose-500 to-red-600 text-white shadow-[0_10px_20px_-8px_rgba(225,29,72,0.55)]'
                    : 'bg-white text-rose-600 border border-rose-200/80 shadow-sm'
                }`}
              >
                {isRadioLoading ? (
                  <Loader2 size={21} className="animate-spin" aria-hidden="true" />
                ) : isRadioPlaying ? (
                  <EqualizerBars colorClass="bg-white" />
                ) : (
                  <Radio size={22} aria-hidden="true" />
                )}
              </div>

              <div className="min-w-0 flex-1 text-left">
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug truncate">
                  {selectedStation.nameFr}
                </h3>
                <p className="text-sm font-bold text-rose-700 leading-snug mt-0.5 text-left" dir="rtl">
                  {selectedStation.nameAr}
                </p>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {isRadioLoading
                    ? 'Connexion au flux en cours...'
                    : radioError
                      ? radioError
                      : isRadioPlaying
                        ? 'Diffusion en direct'
                        : selectedStation.descriptionFr}
                </p>
              </div>
            </div>

            {/* Commandes & volume Radio */}
            <div className="mt-4 flex flex-col sm:flex-row items-center justify-between gap-3">
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleRadioBack}
                  aria-label="Station précédente"
                  title="Station précédente"
                  className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                >
                  <SkipBack size={16} />
                </button>

                <button
                  type="button"
                  onClick={handleRadioPlayPause}
                  aria-label={isRadioPlaying ? 'Arrêter la radio' : 'Écouter la radio'}
                  title={isRadioPlaying ? 'Arrêter' : 'Écouter'}
                  className={`h-11 px-5 rounded-2xl text-white text-xs font-extrabold inline-flex items-center gap-2 border-b-[3px] transition-all cursor-pointer active:translate-y-0.5 whitespace-nowrap ${
                    isRadioPlaying
                      ? 'bg-gradient-to-b from-rose-500 to-red-600 border-red-800 shadow-[0_10px_20px_-8px_rgba(225,29,72,0.55)] hover:from-rose-400 hover:to-red-600'
                      : 'bg-gradient-to-b from-emerald-500 to-teal-600 border-emerald-800 shadow-[0_10px_20px_-8px_rgba(5,150,105,0.55)] hover:from-emerald-400 hover:to-teal-600'
                  }`}
                >
                  {isRadioLoading ? (
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                  ) : isRadioPlaying ? (
                    <Square size={14} className="fill-current" aria-hidden="true" />
                  ) : (
                    <Play size={15} className="fill-current" aria-hidden="true" />
                  )}
                  <span>{isRadioPlaying ? 'Arrêter' : 'Écouter'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRadioNext}
                  aria-label="Station suivante"
                  title="Station suivante"
                  className="w-9 h-9 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/80 hover:border-slate-300 text-slate-700 flex items-center justify-center transition-all cursor-pointer active:scale-95"
                >
                  <SkipForward size={16} />
                </button>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-44 min-w-0">
                <button
                  type="button"
                  onClick={handleToggleRadioMute}
                  aria-label={isRadioMuted || radioVolume === 0 ? 'Activer le son' : 'Couper le son'}
                  title={isRadioMuted || radioVolume === 0 ? 'Activer le son' : 'Couper le son'}
                  className="text-slate-500 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                >
                  {isRadioMuted || radioVolume === 0 ? (
                    <VolumeX size={16} className="text-rose-500" />
                  ) : (
                    <Volume2 size={16} className="text-rose-600" />
                  )}
                </button>
                <input
                  type="range"
                  aria-label="Volume de la radio"
                  min={0}
                  max={1}
                  step={0.05}
                  value={isRadioMuted ? 0 : radioVolume}
                  onChange={(e) => handleRadioVolumeChange(parseFloat(e.target.value))}
                  className="flex-1 min-w-0 w-full h-1.5 rounded-full appearance-none cursor-pointer accent-rose-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400"
                  style={{
                    background: `linear-gradient(to right, #e11d48 0%, #e11d48 ${radioVolumePercent}%, #cbd5e1 ${radioVolumePercent}%, #cbd5e1 100%)`,
                  }}
                />
                <span className="text-[11px] font-mono tabular-nums font-semibold text-slate-600 w-9 text-right shrink-0">
                  {radioVolumePercent}%
                </span>
              </div>
            </div>
          </div>

          {/* Liste des stations disponibles */}
          <div className="p-3 sm:p-4 bg-white/70 space-y-2 overflow-y-auto table-scroll-container">
            <div className="flex items-center justify-between px-1 pb-1">
              <span className="text-xs font-extrabold text-slate-700">
                Stations disponibles
              </span>
              <span className="text-xs font-mono tabular-nums font-semibold text-slate-400">
                {RADIO_STATIONS.length}
              </span>
            </div>

            {RADIO_STATIONS.map((station) => {
              const isActive = selectedStation.id === station.id;
              return (
                <button
                  key={station.id}
                  type="button"
                  onClick={() => selectRadioStation(station, true)}
                  className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                    isActive
                      ? 'bg-gradient-to-r from-rose-600 to-red-500 border-rose-500/50 text-white shadow-[0_10px_22px_-10px_rgba(225,29,72,0.58)]'
                      : 'bg-white hover:bg-rose-50/70 border-slate-200/80 hover:border-rose-200 text-slate-800'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold leading-snug">
                      {station.nameFr}
                    </span>
                    <span
                      className={`block text-xs font-bold mt-0.5 leading-snug ${
                        isActive ? 'text-rose-100' : 'text-rose-700'
                      }`}
                      dir="rtl"
                    >
                      {station.nameAr}
                    </span>
                    <span
                      className={`block text-[11px] mt-1 leading-snug ${
                        isActive ? 'text-white/85' : 'text-slate-500'
                      }`}
                    >
                      {station.descriptionFr}
                    </span>
                  </div>

                  <div
                    className={`shrink-0 flex items-center justify-center w-9 h-9 rounded-xl ${
                      isActive ? 'bg-white/20' : 'bg-rose-50'
                    }`}
                  >
                    {isActive && isRadioPlaying ? (
                      <EqualizerBars colorClass="bg-white" />
                    ) : isActive && isRadioLoading ? (
                      <Loader2 size={16} className="animate-spin text-white" aria-hidden="true" />
                    ) : (
                      <Play
                        size={16}
                        className={`translate-x-[1px] ${
                          isActive ? 'text-white fill-white' : 'text-rose-600 fill-rose-600'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </motion.div>
  );
};

export default AudioStudioPanel;
