import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Play, Pause, SkipForward, SkipBack, Volume2, VolumeX, 
  BookOpen, Music, ChevronDown, ChevronUp, RefreshCw, Sparkles, Search,
  Download, Check, Trash2, Loader2, Wifi, WifiOff, Radio, X, User,
  Square
} from 'lucide-react';
import { QURAN_SURAHS } from '../lib/quranData';
import { useQuranAudio, RECITERS, RADIO_STATIONS, RadioStation } from '../context/QuranAudioContext';

export type { RadioStation };
export { RADIO_STATIONS };

export type QuranTheme = 'emerald' | 'blue' | 'dark';

export const QURAN_THEME_STYLES: Record<QuranTheme, {
  name: string;
  container: string;
  headerRibbon: string;
  cardBg: string;
  tableBg: string;
  tableHeader: string;
  searchBg: string;
  rowInactive: string;
  rowActive: string;
  badgeInactive: string;
  badgeActive: string;
  arabicInactive: string;
  arabicActive: string;
  selectorBg: string;
  progressBar: string;
  playButton: string;
  subtext: string;
}> = {
  emerald: {
    name: 'Émeraude Spirituel',
    container: 'bg-gradient-to-br from-emerald-950 via-teal-950 to-slate-950 border-emerald-500/40 shadow-2xl shadow-emerald-950/60',
    headerRibbon: 'border-b border-emerald-500/20 bg-emerald-950/50',
    cardBg: 'bg-emerald-950/60 rounded-2.5xl p-5 border border-emerald-500/30 shadow-lg',
    tableBg: 'bg-emerald-950/60 border-emerald-500/30 shadow-lg',
    tableHeader: 'border-b border-emerald-500/25 bg-emerald-900/40',
    searchBg: 'bg-emerald-950/90 border-emerald-500/40 text-white placeholder-emerald-300/50 focus:border-amber-400',
    rowInactive: 'bg-emerald-900/20 hover:bg-emerald-800/35 text-emerald-50 border-emerald-500/15 hover:border-emerald-500/40',
    rowActive: 'bg-gradient-to-r from-amber-400 via-amber-300 to-amber-400 text-slate-950 shadow-md font-black border-amber-300',
    badgeInactive: 'bg-emerald-900/80 text-amber-300 border border-emerald-600/30',
    badgeActive: 'bg-slate-950 text-amber-300',
    arabicInactive: 'text-amber-300 font-bold',
    arabicActive: 'text-slate-950 font-black',
    selectorBg: 'bg-emerald-950/90 border-emerald-500/30',
    progressBar: 'bg-emerald-900/70',
    playButton: 'bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-amber-400/25',
    subtext: 'text-emerald-200/90',
  },
  blue: {
    name: 'Bleu Royal & Nuit',
    container: 'bg-gradient-to-br from-blue-950 via-slate-900 to-indigo-950 border-blue-500/40 shadow-2xl shadow-blue-950/60',
    headerRibbon: 'border-b border-white/10 bg-blue-950/40',
    cardBg: 'bg-white/5 rounded-2.5xl p-5 border border-white/10 shadow-lg',
    tableBg: 'bg-white/5 border-white/10 shadow-lg',
    tableHeader: 'border-b border-white/10 bg-blue-950/30',
    searchBg: 'bg-blue-950/60 border-white/15 text-white placeholder-slate-400 focus:border-amber-400',
    rowInactive: 'bg-white/[0.03] hover:bg-white/10 text-slate-200 border-white/5 hover:border-white/20',
    rowActive: 'bg-amber-400 text-slate-900 shadow-md font-black border-amber-300',
    badgeInactive: 'bg-white/10 text-blue-200 border border-white/10',
    badgeActive: 'bg-slate-900 text-amber-300',
    arabicInactive: 'text-amber-300/90 font-bold',
    arabicActive: 'text-slate-900 font-black',
    selectorBg: 'bg-blue-950/60 border-white/10',
    progressBar: 'bg-blue-900/60',
    playButton: 'bg-amber-400 hover:bg-amber-300 text-indigo-950 shadow-amber-400/20',
    subtext: 'text-blue-200',
  },
  dark: {
    name: 'Noir Onyx & Or',
    container: 'bg-gradient-to-br from-zinc-950 via-slate-950 to-black border-amber-500/30 shadow-2xl shadow-black/80',
    headerRibbon: 'border-b border-white/10 bg-black/50',
    cardBg: 'bg-white/[0.04] rounded-2.5xl p-5 border border-white/10 shadow-lg',
    tableBg: 'bg-black/40 border-white/10 shadow-lg',
    tableHeader: 'border-b border-white/10 bg-zinc-900/50',
    searchBg: 'bg-zinc-950 border-white/15 text-white placeholder-zinc-400 focus:border-amber-400',
    rowInactive: 'bg-white/[0.03] hover:bg-white/10 text-zinc-200 border-white/5 hover:border-white/20',
    rowActive: 'bg-gradient-to-r from-amber-400 to-amber-300 text-zinc-950 shadow-md font-black border-amber-300',
    badgeInactive: 'bg-zinc-800 text-amber-300 border border-zinc-700',
    badgeActive: 'bg-zinc-950 text-amber-300',
    arabicInactive: 'text-amber-300 font-bold',
    arabicActive: 'text-zinc-950 font-black',
    selectorBg: 'bg-zinc-900/80 border-white/10',
    progressBar: 'bg-zinc-800',
    playButton: 'bg-amber-400 hover:bg-amber-300 text-zinc-950 shadow-amber-400/20',
    subtext: 'text-zinc-300',
  }
};

export default function QuranAudioWidget({ 
  lang: _lang = 'fr', 
  settings, 
  forceOpen = false,
  fullScreen = false,
  onClose
}: { 
  lang?: string; 
  settings?: any; 
  forceOpen?: boolean;
  fullScreen?: boolean;
  onClose?: () => void;
} = {}) {
  const {
    currentReciter,
    setCurrentReciter,
    currentTrackIndex,
    setCurrentTrackIndex,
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
    currentTrack,
    // Offline extensions
    downloadedKeys,
    downloadingKeys,
    isOnline,
    downloadTrack,
    deleteTrack,
    playFirstOfflineTrack,
    // Persistent Radio extensions
    audioSourceMode: sourceMode,
    setAudioSourceMode: setSourceMode,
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
    handleToggleRadioMute
  } = useQuranAudio();

  const [isOpen, setIsOpen] = useState(forceOpen || false);
  const [searchQuery, setSearchQuery] = useState('');
  const [reciterSearchQuery, setReciterSearchQuery] = useState('');
  const [showOnlyDownloaded, setShowOnlyDownloaded] = useState(false);

  // Thème de couleur pour le tableau du Coran (fixé exclusivement sur le Vert Émeraude)
  const quranTheme: QuranTheme = 'emerald';
  const currentTheme = QURAN_THEME_STYLES.emerald;

  // Source selector UI state
  const [showSourceSelector, setShowSourceSelector] = useState(false);

  // Live clock and date helper
  const [_liveTime, setLiveTime] = useState(new Date());

  React.useEffect(() => {
    const timer = setInterval(() => {
      setLiveTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const _formatFrDate = (date: Date) => {
    const str = date.toLocaleDateString("fr-FR", { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const formatTime = (timeInSecs: number) => {
    if (isNaN(timeInSecs)) return "00:00";
    const mins = Math.floor(timeInSecs / 60);
    const secs = Math.floor(timeInSecs % 60);
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Filter reciters list (open directory)
  const filteredReciters = RECITERS.filter(r => {
    const q = reciterSearchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      r.nameFr.toLowerCase().includes(q) ||
      r.nameAr.includes(q) ||
      r.id.toLowerCase().includes(q)
    );
  });

  // Filter surahs list
  const filteredSurahs = QURAN_SURAHS.filter(s => {
    const query = searchQuery.toLowerCase();
    const matchesSearch = (
      s.numStr.includes(query) ||
      s.titleFr.toLowerCase().includes(query) ||
      s.titleAr.includes(query)
    );
    const isDownloaded = downloadedKeys.includes(`${currentReciter.id}_${s.id}`);
    
    if (showOnlyDownloaded) {
      return matchesSearch && isDownloaded;
    }
    return matchesSearch;
  });

  const _showDateTime = settings?.interfaceConfig?.waitingRoom?.showDateTimeWidget !== false;

  return (
    <div className={`w-full relative animate-fade-in ${fullScreen ? 'min-h-screen flex-1 flex flex-col' : ''}`}>
      {/* Main Widget Container */}
      <div className={`${currentTheme.container} text-white transition-colors duration-300 ${
        fullScreen 
          ? 'rounded-none border-0 min-h-screen flex flex-col flex-1 shadow-none w-full' 
          : 'rounded-[2rem] border shadow-2xl overflow-hidden'
      }`}>
        
        {/* Header Ribbon / Toggle Bar */}
        <div 
          onClick={() => { if (!forceOpen) setIsOpen(!isOpen); }}
          className={`px-4 sm:px-6 py-3.5 sm:py-4 flex items-center justify-between relative hover:bg-white/5 transition-all select-none ${
            forceOpen ? 'cursor-default' : 'cursor-pointer group/ribbon'
          } ${currentTheme.headerRibbon}`}
        >
          <div className="flex items-center gap-3 sm:gap-4 relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setShowSourceSelector(!showSourceSelector);
              }}
              className="w-10 h-10 rounded-2xl bg-white/10 text-amber-300 flex items-center justify-center shadow-lg border border-white/10 hover:bg-white/20 hover:scale-105 active:scale-95 transition-all focus:outline-none z-30 shrink-0"
              title="Changer de source • تغيير المصدر"
            >
              {sourceMode === 'quran' ? (
                isPlaying ? (
                  <Square size={16} className="fill-current text-amber-300 animate-pulse" />
                ) : (
                  <BookOpen size={18} />
                )
              ) : isRadioPlaying ? (
                <Square size={16} className="fill-current text-rose-400 animate-pulse" />
              ) : (
                <Radio size={18} />
              )}
            </button>

            {/* Source Selector Dropdown Menu */}
            <AnimatePresence>
              {showSourceSelector && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 10 }}
                  className="absolute left-0 top-12 w-56 bg-slate-950/95 backdrop-blur-xl border border-white/10 rounded-2xl shadow-2xl overflow-hidden z-50 text-white"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="p-2 space-y-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSourceMode('quran');
                        setShowSourceSelector(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition-colors ${sourceMode === 'quran' ? 'bg-amber-400 text-slate-900 font-extrabold' : 'hover:bg-white/5'}`}
                    >
                      <BookOpen size={16} className="shrink-0" />
                      <div className="flex-1 text-left">
                        <p className="text-xs font-bold leading-normal">Le Saint Coran</p>
                        <p className={`text-[10px] leading-normal ${sourceMode === 'quran' ? 'text-slate-800' : 'text-slate-400'}`}>القرآن الكريم</p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSourceMode('radio');
                        setShowSourceSelector(false);
                      }}
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl flex items-center gap-3 transition-colors ${sourceMode === 'radio' ? 'bg-amber-400 text-slate-900 font-extrabold' : 'hover:bg-white/5'}`}
                    >
                      <Radio size={16} className="shrink-0" />
                      <div className="flex-1 text-left">
                        <p className="text-xs font-bold leading-normal">Radio Direct & FM</p>
                        <p className={`text-[10px] leading-normal ${sourceMode === 'radio' ? 'text-slate-800' : 'text-slate-400'}`}>الراديو المباشر</p>
                      </div>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {(isOpen || !isOpen) && (
              <div className="text-left font-sans animate-fade-in">
                {sourceMode === 'quran' ? (
                  <>
                    <h4 className="text-xs font-black uppercase tracking-widest text-amber-300 hidden sm:block">Lecture Spirituelle & Audio</h4>
                    <h4 className="text-xs font-black uppercase tracking-widest text-amber-300 sm:hidden">Coran & Audio</h4>
                    <p className="text-[10px] font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
                      <span className="hidden xs:inline">Le Saint Coran • </span><span>القرآن الكريم</span>
                      {isPlaying && (
                        <span className="inline-flex gap-0.5 items-center justify-center h-3 w-4 shrink-0">
                          <span className="w-0.5 h-full bg-amber-400 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.1s' }} />
                          <span className="w-0.5 h-3/4 bg-amber-400 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.3s' }} />
                          <span className="w-0.5 h-full bg-amber-400 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.5s' }} />
                        </span>
                      )}
                    </p>
                  </>
                ) : (
                  <>
                    <h4 className="text-xs font-black uppercase tracking-widest text-rose-300 hidden sm:block">Radio Direct & FM</h4>
                    <h4 className="text-xs font-black uppercase tracking-widest text-rose-300 sm:hidden">Radio Directe</h4>
                    <p className="text-[10px] font-bold text-slate-100 flex items-center gap-1.5 mt-0.5">
                      <span className="hidden xs:inline">Izaât d'Algérie • </span><span>إذاعة محلية ودولية</span>
                      {isRadioPlaying && (
                        <span className="inline-flex gap-0.5 items-center justify-center h-3 w-4 shrink-0">
                          <span className="w-0.5 h-full bg-rose-500 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.1s' }} />
                          <span className="w-0.5 h-3/4 bg-rose-500 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.3s' }} />
                          <span className="w-0.5 h-full bg-rose-500 rounded-full animate-[pulse_0.8s_infinite_alternate]" style={{ animationDelay: '0.5s' }} />
                        </span>
                      )}
                    </p>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Contrôle du volume sonore au centre (éloigné du bouton fermer) */}
          <div className="flex-1 flex items-center justify-center px-2">
            <div 
              onClick={(e) => e.stopPropagation()}
              className="flex items-center gap-2 sm:gap-2.5 px-3 py-1.5 sm:py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/20 backdrop-blur-md shadow-xs transition-all"
              title="Réglage du volume sonore • التحكم في مستوى الصوت"
            >
              <button
                type="button"
                onClick={() => {
                  if (sourceMode === 'radio') {
                    handleToggleRadioMute();
                  } else {
                    handleToggleMute();
                  }
                }}
                className="w-7 h-7 flex items-center justify-center rounded-lg bg-white/10 hover:bg-white/25 text-white transition-all cursor-pointer shrink-0 active:scale-90"
                title={
                  (sourceMode === 'radio' ? (isRadioMuted || radioVolume === 0) : (isMuted || volume === 0))
                    ? "Activer le son • تشغيل الصوت"
                    : "Couper le son • كتم الصوت"
                }
              >
                {(sourceMode === 'radio' ? (isRadioMuted || radioVolume === 0) : (isMuted || volume === 0)) ? (
                  <VolumeX size={15} className="text-rose-300" />
                ) : (
                  <Volume2 size={15} className="text-amber-300" />
                )}
              </button>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={
                    sourceMode === 'radio' 
                      ? (isRadioMuted ? 0 : radioVolume) 
                      : (isMuted ? 0 : volume)
                  }
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    if (sourceMode === 'radio') {
                      handleRadioVolumeChange(val);
                    } else {
                      handleVolumeChange(val);
                    }
                  }}
                  className="w-20 xs:w-24 sm:w-32 md:w-40 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
                <span className="text-[10px] sm:text-xs font-mono font-bold text-amber-300 min-w-[28px] text-right select-none">
                  {Math.round(
                    (sourceMode === 'radio' 
                      ? (isRadioMuted ? 0 : radioVolume) 
                      : (isMuted ? 0 : volume)) * 100
                  )}%
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3.5 shrink-0">

            {/* Quick Micro player preview when collapsed */}
            {!isOpen && (
              sourceMode === 'quran' ? (
                <div 
                  onClick={(e) => { e.stopPropagation(); handlePlayPause(); }}
                  className="flex items-center justify-center cursor-pointer p-0.5"
                >
                  <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-900 flex items-center justify-center hover:scale-105 transition-transform active:scale-95 shadow-md">
                    {isPlaying ? <Square size={12} className="fill-current" /> : <Play size={13} className="ml-0.5" />}
                  </div>
                </div>
              ) : (
                <div 
                  onClick={(e) => { e.stopPropagation(); handleRadioPlayPause(); }}
                  className="flex items-center justify-center cursor-pointer p-0.5"
                >
                  <div className="w-8 h-8 rounded-full bg-rose-500 text-white flex items-center justify-center hover:scale-105 transition-transform active:scale-95 shadow-md">
                    {isRadioLoading ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : isRadioPlaying ? (
                      <Square size={12} className="fill-current" />
                    ) : (
                      <Play size={13} className="ml-0.5" />
                    )}
                  </div>
                </div>
              )
            )}

            {!forceOpen && (
              <button className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors">
                {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
              </button>
            )}

            {/* Bouton Fermer • إغلاق */}
            {onClose && (
              <button 
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className="flex items-center gap-2 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-white/15 hover:bg-rose-500 hover:border-rose-400 text-white transition-all active:scale-95 duration-200 border border-white/20 shadow-sm cursor-pointer group shrink-0"
                title="Fermer le Coran • إغلاق"
              >
                <X size={16} className="group-hover:rotate-90 transition-transform duration-300" />
                <span className="text-xs font-bold font-sans">Fermer • إغلاق</span>
              </button>
            )}
          </div>
        </div>

        {/* Expandable Panel */}
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className={`border-t border-white/10 ${fullScreen ? 'flex-1 flex flex-col border-t-0' : ''}`}
            >
              <div className={`p-5 md:p-6 space-y-5 ${fullScreen ? 'max-w-7xl mx-auto w-full flex-1 flex flex-col justify-start py-8 px-4 sm:px-8 lg:px-12 space-y-8' : ''}`}>
                
                {/* Connection Alert Banner */}
                {!isOnline && (
                  <motion.div 
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    onClick={() => {
                      if (downloadedKeys.length > 0) {
                        playFirstOfflineTrack();
                      }
                    }}
                    className="bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 p-4 rounded-2xl flex flex-col sm:flex-row items-center justify-between text-xs text-amber-200 font-medium gap-3 cursor-pointer transition-all select-none"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                        <WifiOff size={16} />
                      </div>
                      <div className="text-left">
                        <p className="text-xs sm:text-sm font-bold text-amber-300 leading-normal">
                          بث الراديو غير متوفر حالياً، اضغط هنا لتشغيل التلاوات المحملة مسبقاً
                        </p>
                        <p className="text-[10px] text-slate-300 mt-1 leading-normal">
                          L'écoute en direct nécessite internet. Cliquez ici pour lancer votre liste locale ({downloadedKeys.length} sourates sauvegardées).
                        </p>
                      </div>
                    </div>
                    {downloadedKeys.length > 0 ? (
                      <span className="bg-amber-400 hover:bg-amber-500 text-slate-950 px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider shrink-0 transition-colors">
                        Écouter Hors-Ligne • تشغيل المحمل
                      </span>
                    ) : (
                      <span className="text-[10px] text-amber-400 font-bold shrink-0 border border-amber-400/40 px-3 py-1.5 rounded-xl">
                        Aucune sourate enregistrée • لم يتم تحميل أي سورة
                      </span>
                    )}
                  </motion.div>
                )}

                {/* Controls and Selectors Grid */}
                {sourceMode === 'radio' ? (
                  <div className="flex flex-col md:flex-row gap-5 items-stretch animate-fade-in" id="radio-controls-grid">
                    {/* Left Column: Radio Tuner */}
                    <div className="flex-1 bg-white/5 rounded-2.5xl p-5 border border-white/10 flex flex-col justify-between space-y-4" id="radio-player-card">
                      {/* Selectors line */}
                      <div className="flex flex-wrap gap-2 justify-between">
                        {/* Selector Dropdown */}
                        <div className="relative flex items-center bg-rose-950/60 pl-3 rounded-xl border border-rose-500/20 shadow-inner group transition-all hover:bg-rose-950/80 focus-within:border-rose-400">
                          <span className="text-[9px] font-black uppercase text-rose-300 mr-1 opacity-90 shrink-0 select-none font-sans">
                            Station • المحطة:
                          </span>
                          <select
                            value={selectedStation.id}
                            onChange={(e) => {
                              const selected = RADIO_STATIONS.find(st => st.id === e.target.value);
                              if (selected) {
                                selectRadioStation(selected);
                              }
                            }}
                            className="bg-transparent text-white text-[10px] sm:text-[11px] font-black tracking-tight py-2 pl-1 pr-8 cursor-pointer focus:outline-none appearance-none font-sans shrink-0"
                          >
                            {RADIO_STATIONS.map((st, idx) => (
                              <option key={`st-opt-${st.id}-${idx}`} value={st.id} className="bg-slate-900 text-white font-sans text-xs">
                                {st.nameFr} {st.nameAr ? ` - ${st.nameAr}` : ''}
                              </option>
                            ))}
                          </select>
                          <div className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                            <ChevronDown size={11} className="group-hover:text-rose-300 transition-colors" />
                          </div>
                        </div>

                        {/* LIVE Badge */}
                        <div className="flex items-center gap-2 bg-rose-500/15 px-3 py-1.5 rounded-xl border border-rose-500/25">
                          <span className="relative flex h-2 w-2 shrink-0">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-500"></span>
                          </span>
                          <span className="text-[10px] font-black uppercase tracking-wider text-rose-300">
                            Direct • بث حي
                          </span>
                        </div>
                      </div>

                      {/* Station Title & Info */}
                      <div className="text-center md:text-left py-2 relative">
                        <span className="text-[9px] font-black text-rose-300 uppercase tracking-widest flex items-center gap-1 justify-center md:justify-start">
                          <span>Transmission en temps réel</span>
                        </span>
                        <h3 className="text-xl font-black tracking-tight mt-1 truncate text-white">{selectedStation.nameFr}</h3>
                        <h4 className="text-base font-bold text-rose-200 mt-1" dir="rtl">{selectedStation.nameAr}</h4>
                        <p className="text-[11px] text-slate-350 mt-2 font-medium">{selectedStation.descriptionFr}</p>
                        <p className="text-[11px] text-rose-200/90 mt-0.5 font-bold" dir="rtl">{selectedStation.descriptionAr}</p>
                      </div>

                      {/* Loading status or buffering or error */}
                      <div className="h-6 flex items-center justify-center text-xs">
                        {isRadioLoading ? (
                          <div className="flex items-center gap-2 animate-pulse font-medium text-rose-300">
                            <Loader2 size={12} className="animate-spin text-rose-400" />
                            <span>Connexion au flux... جاري الاتصال بالبث</span>
                          </div>
                        ) : radioError ? (
                          <div className="flex items-center gap-1.5 text-amber-200 bg-amber-500/15 border border-amber-500/25 px-2.5 py-0.5 rounded-lg text-[10px] font-semibold">
                            <span>{radioError}</span>
                          </div>
                        ) : null}
                      </div>

                      {/* Tuner Controls (Prev / Play-Stop / Next) */}
                      <div className="flex items-center justify-center gap-4 pt-2">
                        <button
                          type="button"
                          onClick={handleRadioBack}
                          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:text-white text-slate-300 active:scale-95 transition-all cursor-pointer"
                          title="Station précédente"
                        >
                          <SkipBack size={16} />
                        </button>

                        <button
                          type="button"
                          onClick={handleRadioPlayPause}
                          className="w-16 h-16 flex items-center justify-center rounded-full bg-rose-500 hover:bg-rose-400 text-white hover:shadow-lg shadow-rose-500/20 active:scale-95 transition-all outline-none cursor-pointer"
                          title={isRadioPlaying ? "Arrêter la radio • إيقاف الإذاعة" : "Écouter la radio • تشغيل الإذاعة"}
                        >
                          {isRadioLoading ? (
                            <Loader2 size={28} className="animate-spin" />
                          ) : isRadioPlaying ? (
                            <Square size={24} className="fill-current" />
                          ) : (
                            <Play size={28} className="ml-1" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleRadioNext}
                          className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:text-white text-slate-300 active:scale-95 transition-all cursor-pointer"
                          title="Station suivante"
                        >
                          <SkipForward size={16} />
                        </button>
                      </div>
                    </div>

                    {/* Right Column: Stations Directory */}
                    <div className="flex-1 bg-white/5 rounded-2.5xl border border-white/10 overflow-hidden flex flex-col" id="radio-stations-list">
                      <div className="p-3 border-b border-white/10 bg-rose-950/25 flex items-center justify-between shrink-0">
                        <div className="flex items-center gap-2">
                          <Radio size={14} className="text-rose-400 animate-pulse shrink-0" />
                          <span className="text-[10px] font-black uppercase tracking-widest text-rose-200 font-sans">
                            Stations de Radio
                          </span>
                        </div>
                        <span className="text-[9px] font-black tracking-tighter text-rose-300 bg-rose-950/80 px-2 py-0.5 rounded-full uppercase font-sans">
                          {RADIO_STATIONS.length} Station(s)
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1 bg-slate-950/10">
                        {RADIO_STATIONS.map((st, idx) => {
                          const isCurrent = selectedStation.id === st.id;
                          return (
                            <button
                              key={`radio-btn-${st.id}-${idx}`}
                              type="button"
                              onClick={() => {
                                selectRadioStation(st, true);
                              }}
                              className={`w-full text-left group/row px-3.5 py-2.5 rounded-xl flex items-center justify-between transition-all border border-white/0 ${
                                isCurrent 
                                  ? 'bg-rose-500 text-white shadow-md font-black' 
                                  : 'hover:bg-white/5 text-slate-200'
                              }`}
                            >
                              <div className="flex-1 text-left truncate mr-3">
                                <span className="text-xs font-bold block truncate leading-tight">{st.nameFr}</span>
                                <span className={`text-[10px] block truncate mt-0.5 ${isCurrent ? 'text-rose-100' : 'text-slate-400'}`}>
                                  {st.descriptionFr}
                                </span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`text-xs font-semibold ${isCurrent ? 'text-white' : 'text-rose-300/80'}`} dir="rtl">
                                  {st.nameAr}
                                </span>
                                {isCurrent && isRadioPlaying && (
                                  <span className="flex h-1.5 w-1.5 rounded-full bg-white animate-ping shrink-0" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 items-stretch animate-fade-in" id="quran-controls-grid">
                    
                    {/* Left Column: Liste ouverte des Récitateurs (جدول القراء - مفتوح) */}
                    <div 
                      className={`order-2 md:order-1 lg:order-1 md:col-span-1 lg:col-span-4 rounded-2.5xl border overflow-hidden flex flex-col h-[460px] lg:h-[520px] transition-colors ${currentTheme.tableBg}`}
                      id="quran-reciters-list"
                    >
                      <div className={`p-3 border-b flex flex-col gap-2 ${currentTheme.tableHeader}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <User size={14} className="text-amber-400 shrink-0" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-amber-200 font-sans">
                              Récitateurs • القراء
                            </span>
                          </div>
                          <span className="text-[9px] font-bold bg-white/10 px-2 py-0.5 rounded-lg shrink-0 text-amber-300">
                            {filteredReciters.length}
                          </span>
                        </div>

                        {/* Reciter Search */}
                        <div className="relative flex-1">
                          <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                          <input
                            type="text"
                            placeholder="Rechercher un récitateur... بحث قارئ"
                            value={reciterSearchQuery}
                            onChange={(e) => setReciterSearchQuery(e.target.value)}
                            className={`w-full border rounded-xl py-1.5 pl-8 pr-3 text-[11px] focus:outline-none transition-colors ${currentTheme.searchBg}`}
                          />
                        </div>
                      </div>

                      {/* Scrollable Reciters List */}
                      <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1.5 bg-black/20">
                        {filteredReciters.map((r, idx) => {
                          const isCurrent = currentReciter.id === r.id;
                          return (
                            <button
                              key={`${r.id || "reciter"}-${idx}`}
                              type="button"
                              onClick={() => {
                                setCurrentReciter(r);
                              }}
                              className={`w-full text-left group/row px-3 py-2.5 rounded-xl flex items-center justify-between transition-all border cursor-pointer ${
                                isCurrent 
                                  ? currentTheme.rowActive 
                                  : currentTheme.rowInactive
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1 mr-2">
                                <span className={`text-[10px] font-mono font-bold w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                  isCurrent ? currentTheme.badgeActive : currentTheme.badgeInactive
                                }`}>
                                  {idx + 1}
                                </span>
                                <div className="min-w-0 flex-1 text-left">
                                  <span className="text-xs font-bold block truncate leading-tight">{r.nameFr}</span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className={`text-xs font-semibold tracking-wide transition-colors ${isCurrent ? currentTheme.arabicActive : currentTheme.arabicInactive}`} dir="rtl">
                                  {r.nameAr}
                                </span>
                                {isCurrent && isPlaying && (
                                  <span className="flex h-1.5 w-1.5 rounded-full bg-slate-950 animate-ping shrink-0" />
                                )}
                              </div>
                            </button>
                          );
                        })}
                        {filteredReciters.length === 0 && (
                          <div className="text-center py-8 text-xs text-slate-400">
                            Aucun récitateur trouvé
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Center Column: Lecteur & Contrôles */}
                    <div 
                      className={`order-1 md:order-2 lg:order-2 md:col-span-1 lg:col-span-4 rounded-2.5xl p-5 border flex flex-col justify-between space-y-4 transition-colors ${currentTheme.cardBg}`}
                      id="quran-player-card"
                    >
                      {/* Active Reciter Display Badge */}
                      <div className={`p-3 rounded-2xl border flex items-center justify-between transition-all ${currentTheme.selectorBg}`}>
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center text-amber-300 shrink-0">
                            <User size={15} />
                          </div>
                          <div className="min-w-0 text-left">
                            <span className="text-[9px] font-black uppercase tracking-wider text-amber-300/80 block leading-tight">
                              Récitateur actif • القارئ
                            </span>
                            <span className="text-xs sm:text-sm font-black text-white truncate block">
                              {currentReciter.nameFr}
                            </span>
                          </div>
                        </div>
                        <span className="text-xs sm:text-sm font-bold text-amber-300 shrink-0 ml-2" dir="rtl">
                          {currentReciter.nameAr}
                        </span>
                      </div>

                      {/* Track info block */}
                      <div className="text-center md:text-left py-2 relative">
                        <span className="text-[9px] font-black text-amber-300 uppercase tracking-widest flex items-center gap-1 justify-center md:justify-start">
                          <span>Sourate en cours • {currentTrack.numStr}/114</span>
                          {downloadedKeys.includes(`${currentReciter.id}_${currentTrack.id}`) && (
                            <span className="bg-emerald-500 text-slate-950 text-[8px] font-black px-1.5 py-0.2 rounded uppercase ml-1 shrink-0">
                              Enregistré • محفوظ
                            </span>
                          )}
                        </span>
                        <h3 className="text-xl font-black tracking-tight mt-1 truncate text-white">{currentTrack.titleFr}</h3>
                        <h4 className="text-base font-bold text-amber-300/90 mt-1 animate-[pulse_3s_infinite]" dir="rtl">{currentTrack.titleAr}</h4>
                      </div>

                      {/* Scrubbing Timeline */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="text-[10px] font-semibold text-slate-300 w-10 text-left">{formatTime(currentTime)}</span>
                          
                          <input
                            type="range"
                            min="0"
                            max={duration || 100}
                            value={currentTime}
                            onChange={(e) => handleProgressBarChange(parseFloat(e.target.value))}
                            className={`flex-1 h-1.5 rounded-lg appearance-none cursor-pointer accent-amber-400 ${currentTheme.progressBar}`}
                          />
                          
                          <span className="text-[10px] font-semibold text-slate-300 w-10 text-right">{formatTime(duration)}</span>
                        </div>
                      </div>

                      {/* Player buttons & looping */}
                      <div className="flex items-center justify-between pt-1">
                        
                        {/* Loop Switch */}
                        <button 
                          type="button"
                          onClick={() => setIsLooping(!isLooping)}
                          className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all cursor-pointer ${isLooping ? 'bg-white/10 border-amber-400 text-amber-400' : 'bg-transparent border-white/15 text-slate-300 hover:text-white'}`}
                          title="Répéter la sourate • تكرار السورة"
                        >
                          <RefreshCw size={14} className={isLooping ? "animate-spin" : ""} style={{ animationDuration: '6s' }} />
                        </button>

                        {/* Main Navigation Controls */}
                        <div className="flex items-center gap-3">
                          <button 
                            type="button"
                            onClick={handleBack}
                            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:text-white text-slate-300 active:scale-95 transition-all cursor-pointer"
                            title="Sourate précédente • السورة السابقة"
                          >
                            <SkipBack size={16} />
                          </button>

                          <button 
                            type="button"
                            onClick={handlePlayPause}
                            className={`w-14 h-14 flex items-center justify-center rounded-full active:scale-95 transition-all cursor-pointer ${currentTheme.playButton}`}
                            title={isPlaying ? "Pause • إيقاف مؤقت" : "Lecture • تشغيل"}
                          >
                            {isPlaying ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
                          </button>

                          <button 
                            type="button"
                            onClick={handleNext}
                            className="w-10 h-10 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:text-white text-slate-300 active:scale-95 transition-all cursor-pointer"
                            title="Sourate suivante • السورة التالية"
                          >
                            <SkipForward size={16} />
                          </button>
                        </div>

                        {/* Placeholder for perfect symmetry */}
                        <div className="w-9 h-9" aria-hidden="true" />

                      </div>

                    </div>

                    {/* Right Column: Track selection list (جدول سور القرآن الكريم) */}
                    <div 
                      className={`order-3 md:order-3 lg:order-3 md:col-span-2 lg:col-span-4 rounded-2.5xl border overflow-hidden flex flex-col h-[460px] lg:h-[520px] transition-colors ${currentTheme.tableBg}`}
                      id="quran-surahs-list"
                    >
                      {/* Playlists Selection List with Search */}
                      <div className="flex-1 flex flex-col overflow-hidden">
                          <div className={`p-3 border-b flex flex-col gap-2 ${currentTheme.tableHeader}`}>
                            <div className="flex items-center gap-2">
                              <div className="relative flex-1">
                                <Search size={12} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input
                                  type="text"
                                  placeholder="Rechercher une sourate... بحث سورة"
                                  value={searchQuery}
                                  onChange={(e) => setSearchQuery(e.target.value)}
                                  className={`w-full border rounded-xl py-1.5 pl-8 pr-3 text-[11px] focus:outline-none transition-colors ${currentTheme.searchBg}`}
                                />
                              </div>
                              <span className="text-[9px] font-bold bg-white/10 px-2 py-1 rounded-lg shrink-0">
                                {filteredSurahs.length}
                              </span>
                            </div>
                            
                            {/* Connection Status & Offline Filter Tab */}
                            <div className="flex items-center justify-between gap-1 border-t border-white/5 pt-2">
                              <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1 leading-none">
                                {isOnline ? (
                                  <>
                                    <Wifi size={10} className="text-emerald-400 shrink-0" />
                                    <span>En ligne • متصل</span>
                                  </>
                                ) : (
                                  <>
                                    <WifiOff size={10} className="text-amber-400 shrink-0" />
                                    <span>Hors-ligne • غير متصل</span>
                                  </>
                                )}
                              </span>
                              
                              <button
                                type="button"
                                onClick={() => setShowOnlyDownloaded(!showOnlyDownloaded)}
                                className={`px-2 py-0.5 rounded text-[9px] font-bold transition-all border ${showOnlyDownloaded ? 'bg-amber-400 border-amber-400 text-indigo-950' : 'bg-transparent border-white/10 text-slate-300 hover:text-amber-300'}`}
                              >
                                {showOnlyDownloaded ? "Tout voir • الكل" : `Enregistré • المحفوظة (${downloadedKeys.length})`}
                              </button>
                            </div>
                          </div>

                          <div className="flex-1 overflow-y-auto custom-scrollbar p-2 space-y-1.5 bg-black/20">
                            {filteredSurahs.map((t, tIdx) => {
                              const indexInMain = QURAN_SURAHS.findIndex(s => s.id === t.id);
                              const isActive = currentTrackIndex === indexInMain;
                              const reciterTrackKey = `${currentReciter.id}_${t.id}`;
                              const isTrackOffline = downloadedKeys.includes(reciterTrackKey);
                              const isTrackDownloading = downloadingKeys[reciterTrackKey];
                              
                              // Uncached elements when offline get a dimmed treatment to make offline items pop clearly
                              const isBlockedOffline = !isOnline && !isTrackOffline;

                              return (
                                <div
                                  key={`${t.id || "surah"}-${tIdx}`}
                                  className={`w-full group/row px-3 py-2.5 rounded-xl flex items-center justify-between transition-all border ${
                                    isActive 
                                      ? currentTheme.rowActive 
                                      : currentTheme.rowInactive
                                  } ${isBlockedOffline ? 'opacity-30 border-transparent' : ''}`}
                                >
                                  {/* Left component: clickable track selection */}
                                  <button
                                    type="button"
                                    disabled={isBlockedOffline}
                                    onClick={() => {
                                      setCurrentTrackIndex(indexInMain);
                                      setIsPlaying(true);
                                    }}
                                    className="flex-1 text-left flex items-center gap-3 truncate mr-2 cursor-pointer"
                                  >
                                    <span className={`text-[10px] font-mono font-bold w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                                      isActive ? currentTheme.badgeActive : currentTheme.badgeInactive
                                    }`}>
                                      {parseInt(t.numStr, 10)}
                                    </span>
                                    <div className="truncate text-left">
                                      <span className="text-xs font-bold block truncate leading-tight">{t.titleFr}</span>
                                      {isBlockedOffline && (
                                        <span className="text-[8px] uppercase tracking-wider text-amber-400 font-extrabold flex items-center gap-0.5 leading-none mt-0.5 animate-pulse">
                                          <WifiOff size={8} className="inline mr-0.5" /> Besoin de réseau
                                        </span>
                                      )}
                                    </div>
                                  </button>

                                  {/* Right component: Arabic title & Download trigger */}
                                  <div className="flex items-center gap-3 shrink-0">
                                    <span className={`text-xs sm:text-sm font-semibold tracking-wide transition-colors ${isActive ? currentTheme.arabicActive : currentTheme.arabicInactive}`} dir="rtl">
                                      {t.titleAr}
                                    </span>

                                    {/* Download/Offline Action Button */}
                                    <div className="flex items-center justify-center min-w-[24px]">
                                      {isTrackDownloading ? (
                                        <Loader2 size={13} className="animate-spin text-amber-300 shrink-0" />
                                      ) : isTrackOffline ? (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            deleteTrack(currentReciter, t);
                                          }}
                                          className={`w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                                            isActive 
                                              ? 'text-slate-900 hover:bg-slate-900/10 hover:text-red-750' 
                                              : 'text-emerald-400 hover:bg-red-500/10 hover:text-red-400'
                                          }`}
                                          title="Supprimer le fichier local • حذف التنزيل"
                                        >
                                          <Check size={13} className="group-hover/row:hidden shrink-0" />
                                          <Trash2 size={13} className="hidden group-hover/row:block shrink-0" />
                                        </button>
                                      ) : (
                                        <button
                                          type="button"
                                          disabled={!isOnline}
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            downloadTrack(currentReciter, t);
                                          }}
                                          className={`w-6 h-6 rounded-md flex items-center justify-center transition-all cursor-pointer ${
                                            isActive 
                                              ? 'text-slate-900/70 hover:text-slate-900 hover:bg-slate-900/15' 
                                              : 'text-slate-400 hover:text-white hover:bg-white/10'
                                          } disabled:opacity-20 disabled:hover:bg-transparent`}
                                          title={isOnline ? "Enregistrer hors-ligne • تنزيل للاستماع دون نت" : "Connexion Internet requise"}
                                        >
                                          <Download size={13} className="shrink-0" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                            {filteredSurahs.length === 0 && (
                              <div className="text-center py-8 text-xs text-slate-400">
                                {showOnlyDownloaded 
                                  ? "Aucune sourate sauvegardée localement." 
                                  : "Aucune sourate ne correspond."}
                              </div>
                            )}
                          </div>
                      </div>
                    </div>

                  </div>
                )}

              </div>
            </motion.div>
          )}
        </AnimatePresence>

      </div>
    </div>
  );
}
