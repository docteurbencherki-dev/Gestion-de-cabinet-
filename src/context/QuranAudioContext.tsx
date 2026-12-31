import React, { createContext, useContext, useState, useRef, useEffect } from 'react';
import { QURAN_SURAHS, Surah } from '../lib/quranData';
import {
  saveOfflineTrack,
  deleteOfflineTrack,
  getOfflineTrackBlob,
  getAllOfflineTracks,
  
} from '../lib/quranOfflineDB';

export interface Reciter {
  id: string;
  nameFr: string;
  nameAr: string;
  baseUrl: string;
}

export const RECITERS: Reciter[] = [
  { id: "afs", nameFr: "Mishary Alafasy", nameAr: "مشاري العفاسي", baseUrl: "https://server8.mp3quran.net/afs/" },
  { id: "maher", nameFr: "Maher Al-Muaiqly", nameAr: "ماهر المعيقلي", baseUrl: "https://server12.mp3quran.net/maher/" },
  { id: "sds", nameFr: "Abdul Rahman Al-Sudais", nameAr: "عبد الرحمن السديس", baseUrl: "https://server11.mp3quran.net/sds/" },
  { id: "shur", nameFr: "Saud Al-Shuraim", nameAr: "سعود الشريم", baseUrl: "https://server7.mp3quran.net/shur/" },
  { id: "s_gmd", nameFr: "Saad Al-Ghamdi", nameAr: "سعد الغامدي", baseUrl: "https://server7.mp3quran.net/s_gmd/" },
  { id: "yasser", nameFr: "Yasser Al-Dosari", nameAr: "ياسر الدوسري", baseUrl: "https://server11.mp3quran.net/yasser/" },
  { id: "basit", nameFr: "Abdul Basit (Murattal)", nameAr: "عبد الباط (مرتل)", baseUrl: "https://server7.mp3quran.net/basit/" },
  { id: "basit_mjw", nameFr: "Abdul Basit (Mujawwad)", nameAr: "عبد الباسط (مجود)", baseUrl: "https://server13.mp3quran.net/basit_mojawad/" },
  { id: "minsh", nameFr: "Mohamed Al-Minshawi", nameAr: "محمد صديق المنشاوي", baseUrl: "https://server10.mp3quran.net/minsh/" },
  { id: "husr", nameFr: "Mahmoud Al-Husary", nameAr: "محمود خليل الحصري", baseUrl: "https://server13.mp3quran.net/husr/" },
  { id: "hudh", nameFr: "Ali Al-Huthaify", nameAr: "علي الحذيفي", baseUrl: "https://server9.mp3quran.net/hudh/" },
  { id: "frs_a", nameFr: "Fares Abbad", nameAr: "فارس عباد", baseUrl: "https://server8.mp3quran.net/frs_a/" },
  { id: "shatri", nameFr: "Abu Bakr Al-Shatri", nameAr: "أبو بكر الشاطري", baseUrl: "https://server11.mp3quran.net/shatri/" },
  { id: "qtm", nameFr: "Nasser Al-Qatami", nameAr: "ناصر القطامي", baseUrl: "https://server6.mp3quran.net/qtm/" },
  { id: "hazza", nameFr: "Hazza Al-Balushi", nameAr: "هزاع البلوشي", baseUrl: "https://server11.mp3quran.net/hazza/" },
  { id: "qur", nameFr: "Raad Al-Kurdi", nameAr: "رعد الكردي", baseUrl: "https://server12.mp3quran.net/qur/" }
];

export interface RadioStation {
  id: string;
  nameFr: string;
  nameAr: string;
  url: string;
  descriptionFr: string;
  descriptionAr: string;
  category?: 'national' | 'reciters' | 'wilaya';
}

export const RADIO_STATIONS: RadioStation[] = [
  {
    id: "tafsir",
    nameFr: "Radio Exégèse & Méditation (Tafsir)",
    nameAr: "إذاعة المختصر في تفسير القرآن",
    url: "https://backup.qurango.net/radio/mukhtasartafsir",
    descriptionFr: "Explications et méditations des versets du Saint Coran",
    descriptionAr: "تفسير ميسر وتدبر لآيات القرآن الكريم",
    category: "national"
  },
  {
    id: "coran_fr",
    nameFr: "Le Saint Coran en Français",
    nameAr: "إذاعة القرآن الكريم بالفرنسية",
    url: "https://backup.qurango.net/radio/translation_quran_french",
    descriptionFr: "Récitations du Saint Coran avec traduction en Français",
    descriptionAr: "تلاوات عطرة مع ترجمة المعاني باللغة الفرنسية",
    category: "national"
  }
];

interface QuranAudioContextProps {
  currentReciter: Reciter;
  setCurrentReciter: (r: Reciter) => void;
  currentTrackIndex: number;
  setCurrentTrackIndex: (index: number | ((prev: number) => number)) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
  currentTime: number;
  setCurrentTime: (time: number) => void;
  duration: number;
  setDuration: (duration: number) => void;
  volume: number;
  setVolume: (vol: number) => void;
  isMuted: boolean;
  setIsMuted: (muted: boolean) => void;
  isLooping: boolean;
  setIsLooping: (looping: boolean) => void;
  handlePlayPause: () => void;
  handleNext: () => void;
  handleBack: () => void;
  handleVolumeChange: (val: number) => void;
  handleToggleMute: () => void;
  handleProgressBarChange: (val: number) => void;
  currentTrack: Surah;
  // Offline functionality additions
  downloadedKeys: string[];
  downloadingKeys: Record<string, boolean>;
  isOnline: boolean;
  downloadTrack: (reciter: Reciter, track: Surah) => Promise<void>;
  deleteTrack: (reciter: Reciter, track: Surah) => Promise<void>;
  playFirstOfflineTrack: () => Promise<void>;
  refreshOfflineList: () => Promise<void>;
  // Persistent Radio streaming additions
  audioSourceMode: 'quran' | 'radio';
  setAudioSourceMode: (mode: 'quran' | 'radio') => void;
  selectedStation: RadioStation;
  selectRadioStation: (station: RadioStation, autoPlay?: boolean) => void;
  isRadioPlaying: boolean;
  isRadioLoading: boolean;
  radioError: string | null;
  radioVolume: number;
  isRadioMuted: boolean;
  handleRadioPlayPause: () => void;
  handleRadioStop: () => void;
  handleRadioNext: () => void;
  handleRadioBack: () => void;
  handleRadioVolumeChange: (val: number) => void;
  handleToggleRadioMute: () => void;
}

const QuranAudioContext = createContext<QuranAudioContextProps | undefined>(undefined);

export const QuranAudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentReciter, setCurrentReciter] = useState<Reciter>(RECITERS[0]);
  const [currentTrackIndex, setCurrentTrackIndex] = useState<number>(0);
  const [isPlaying, setIsPlayingState] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [volume, setVolume] = useState<number>(0.8);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isLooping, setIsLooping] = useState<boolean>(false);

  // New offline support state
  const [downloadedKeys, setDownloadedKeys] = useState<string[]>([]);
  const [downloadingKeys, setDownloadingKeys] = useState<Record<string, boolean>>({});
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [activeObjectUrl, setActiveObjectUrl] = useState<string | null>(null);

  // Persistent Radio streaming state
  const [audioSourceMode, setAudioSourceMode] = useState<'quran' | 'radio'>('quran');
  const [selectedStation, setSelectedStation] = useState<RadioStation>(RADIO_STATIONS[0]);
  const [isRadioPlaying, setIsRadioPlaying] = useState<boolean>(false);
  const [isRadioLoading, setIsRadioLoading] = useState<boolean>(false);
  const [radioError, setRadioError] = useState<string | null>(null);
  const [radioVolume, setRadioVolume] = useState<number>(0.8);
  const [isRadioMuted, setIsRadioMuted] = useState<boolean>(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const radioAudioRef = useRef<HTMLAudioElement | null>(null);
  const isRadioIntentPlayingRef = useRef<boolean>(false);
  const isPlayingRef = useRef<boolean>(false);
  const currentTrack = QURAN_SURAHS[currentTrackIndex] || QURAN_SURAHS[0];

  const stopRadioInternal = () => {
    isRadioIntentPlayingRef.current = false;
    const radioAudio = radioAudioRef.current;
    if (radioAudio) {
      radioAudio.pause();
      radioAudio.removeAttribute('src');
      radioAudio.load();
    }
    setIsRadioPlaying(false);
    setIsRadioLoading(false);
    setRadioError(null);
  };

  const setIsPlaying = (playing: boolean) => {
    isPlayingRef.current = playing;
    setIsPlayingState(playing);
    if (!playing) {
      audioRef.current?.pause();
    } else {
      stopRadioInternal();
    }
  };

  const getAudioUrl = (reciter: Reciter, track: Surah) => {
    return `${reciter.baseUrl}${track.numStr}.mp3`;
  };

  // Online / Offline sensing
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Sync / load downloaded tracks list
  const refreshOfflineList = async () => {
    try {
      const list = await getAllOfflineTracks();
      const keys = list.map(t => `${t.reciterId}_${t.surahId}`);
      setDownloadedKeys(keys);
    } catch (err) {
      console.error("Failed to load offline list:", err);
    }
  };

  useEffect(() => {
    refreshOfflineList();
  }, []);

  // Download a track
  const downloadTrack = async (reciter: Reciter, track: Surah) => {
    const key = `${reciter.id}_${track.id}`;
    if (downloadingKeys[key]) return;

    setDownloadingKeys(prev => ({ ...prev, [key]: true }));
    try {
      const url = getAudioUrl(reciter, track);
      const response = await fetch(url);
      if (!response.ok) throw new Error("File fetch failed");
      const blob = await response.blob();

      await saveOfflineTrack(reciter.id, track.id, blob, {
        surahNameAr: track.titleAr,
        surahNameFr: track.titleFr,
        reciterNameFr: reciter.nameFr,
        reciterNameAr: reciter.nameAr
      });

      await refreshOfflineList();
    } catch (err) {
      console.error("Failed to download track:", err);
    } finally {
      setDownloadingKeys(prev => {
        const copy = { ...prev };
        delete copy[key];
        return copy;
      });
    }
  };

  // Delete an offline track
  const deleteTrack = async (reciter: Reciter, track: Surah) => {
    const _key = `${reciter.id}_${track.id}`;
    try {
      await deleteOfflineTrack(reciter.id, track.id);
      await refreshOfflineList();
    } catch (err) {
      console.error("Failed to delete offline track:", err);
    }
  };

  // Play the first offline track if available (as request fallback)
  const playFirstOfflineTrack = async () => {
    try {
      const tracks = await getAllOfflineTracks();
      if (tracks.length > 0) {
        const first = tracks[0];
        const rec = RECITERS.find(r => r.id === first.reciterId) || RECITERS[0];
        const idx = QURAN_SURAHS.findIndex(s => s.id === first.surahId);
        if (idx !== -1) {
          setCurrentReciter(rec);
          setCurrentTrackIndex(idx);
          setIsPlaying(true);
        }
      }
    } catch (err) {
      console.error("Failed to play first offline track:", err);
    }
  };

  // Initialize Quran & Radio audio refs once at provider root
  useEffect(() => {
    audioRef.current = new Audio();
    audioRef.current.volume = volume;

    const audio = audioRef.current;

    const onTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
    };

    const onLoadedMetadata = () => {
      setDuration(audio.duration);
    };

    const onError = (e: any) => {
      console.error("Audio player error:", e);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('error', onError);

    const radioAudio = new Audio();
    radioAudio.volume = isRadioMuted ? 0 : radioVolume;
    radioAudioRef.current = radioAudio;

    const onRadioPlaying = () => {
      if (!isRadioIntentPlayingRef.current) return;
      setIsRadioPlaying(true);
      setIsRadioLoading(false);
      setRadioError(null);
    };
    const onRadioWaiting = () => {
      if (!isRadioIntentPlayingRef.current) return;
      setIsRadioLoading(true);
    };
    const onRadioError = (e: any) => {
      if (!isRadioIntentPlayingRef.current || !radioAudio.getAttribute('src')) return;
      console.warn("[Radio] Stream loading notice:", e);
      isRadioIntentPlayingRef.current = false;
      setIsRadioLoading(false);
      setIsRadioPlaying(false);
      setRadioError("Flux audio momentanément indisponible");
    };

    radioAudio.addEventListener('playing', onRadioPlaying);
    radioAudio.addEventListener('waiting', onRadioWaiting);
    radioAudio.addEventListener('error', onRadioError);

    return () => {
      audio.pause();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('error', onError);

      isRadioIntentPlayingRef.current = false;
      radioAudio.pause();
      radioAudio.removeAttribute('src');
      radioAudio.removeEventListener('playing', onRadioPlaying);
      radioAudio.removeEventListener('waiting', onRadioWaiting);
      radioAudio.removeEventListener('error', onRadioError);
    };
  }, []);

  // Sync ref when track or reciter changes - intelligently handle offline caches if present
  useEffect(() => {
    let active = true;
    const updateAudioSource = async () => {
      if (!audioRef.current || !currentTrack) return;
      
      const wasPlaying = isPlaying;
      
      // Revoke old object URL if any to free memory
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
        setActiveObjectUrl(null);
      }
      
      try {
        const offlineBlob = await getOfflineTrackBlob(currentReciter.id, currentTrack.id);
        
        if (!active) return;
        
        if (offlineBlob) {
          const objUrl = URL.createObjectURL(offlineBlob);
          setActiveObjectUrl(objUrl);
          audioRef.current.src = objUrl;
          console.log(`[Quran] Playing loaded offline cache for Surah ${currentTrack.titleFr} by ${currentReciter.nameFr}`);
        } else {
          audioRef.current.src = getAudioUrl(currentReciter, currentTrack);
        }
        
        audioRef.current.load();
        
        if (wasPlaying || isPlayingRef.current) {
          audioRef.current.play().catch(() => setIsPlaying(false));
        }
      } catch (err) {
        console.error("Error configuring audio source:", err);
        if (active) {
          audioRef.current.src = getAudioUrl(currentReciter, currentTrack);
          audioRef.current.load();
          if (wasPlaying || isPlayingRef.current) {
            audioRef.current.play().catch(() => setIsPlaying(false));
          }
        }
      }
    };

    updateAudioSource();

    return () => {
      active = false;
    };
  }, [currentTrackIndex, currentReciter]);

  // Sync volume & isMuted
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.muted = isMuted;
    }
  }, [volume, isMuted]);

  // Sync radio volume & mute
  useEffect(() => {
    if (radioAudioRef.current) {
      radioAudioRef.current.volume = isRadioMuted ? 0 : radioVolume;
      radioAudioRef.current.muted = isRadioMuted;
    }
  }, [radioVolume, isRadioMuted]);

  // Sync Quran isPlaying state to HTMLAudioElement & ensure Radio pauses when Quran plays
  useEffect(() => {
    isPlayingRef.current = isPlaying;
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      stopRadioInternal();
      setAudioSourceMode('quran');
      if (audio.paused && audio.src) {
        audio.play().catch((err) => {
          console.error("Error starting Quran playback:", err);
          isPlayingRef.current = false;
          setIsPlayingState(false);
        });
      }
    } else if (!audio.paused) {
      audio.pause();
    }
  }, [isPlaying]);

  // Clean object URL on unmount
  useEffect(() => {
    return () => {
      if (activeObjectUrl) {
        URL.revokeObjectURL(activeObjectUrl);
      }
    };
  }, [activeObjectUrl]);

  // Custom play pause for Quran
  const handlePlayPause = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      isPlayingRef.current = false;
      setIsPlayingState(false);
    } else {
      stopRadioInternal();
      setAudioSourceMode('quran');
      isPlayingRef.current = true;
      audioRef.current.play()
        .then(() => setIsPlayingState(true))
        .catch((err) => {
          console.error("Error starting Quran playback:", err);
          isPlayingRef.current = false;
          setIsPlayingState(false);
        });
    }
  };

  const handleNext = () => {
    setCurrentTrackIndex((prev) => (prev + 1) % QURAN_SURAHS.length);
  };

  const handleBack = () => {
    setCurrentTrackIndex((prev) => (prev - 1 + QURAN_SURAHS.length) % QURAN_SURAHS.length);
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    setIsMuted(val === 0);
  };

  const handleToggleMute = () => {
    setIsMuted((prev) => !prev);
  };

  const handleProgressBarChange = (val: number) => {
    setCurrentTime(val);
    if (audioRef.current) {
      audioRef.current.currentTime = val;
    }
  };

  // Persistent Radio controls
  const playRadioStation = (station: RadioStation) => {
    const radioAudio = radioAudioRef.current;
    if (!radioAudio) return;

    if (audioRef.current && !audioRef.current.paused) {
      audioRef.current.pause();
    }
    setIsPlayingState(false);

    setAudioSourceMode('radio');
    setSelectedStation(station);
    setRadioError(null);
    setIsRadioLoading(true);
    isRadioIntentPlayingRef.current = true;

    radioAudio.pause();
    radioAudio.src = station.url;
    radioAudio.volume = isRadioMuted ? 0 : radioVolume;
    radioAudio.muted = isRadioMuted;
    radioAudio.load();

    radioAudio.play()
      .then(() => {
        if (isRadioIntentPlayingRef.current) {
          setIsRadioPlaying(true);
          setIsRadioLoading(false);
        }
      })
      .catch((err) => {
        if (!isRadioIntentPlayingRef.current) return;
        console.warn("[Radio] Play attempt notice:", err);
        isRadioIntentPlayingRef.current = false;
        setIsRadioPlaying(false);
        setIsRadioLoading(false);
        setRadioError("Flux audio momentanément indisponible");
      });
  };

  const handleRadioPlayPause = () => {
    if (isRadioPlaying || isRadioLoading) {
      stopRadioInternal();
    } else {
      playRadioStation(selectedStation);
    }
  };

  const handleRadioStop = () => {
    stopRadioInternal();
  };

  const selectRadioStation = (station: RadioStation, autoPlay?: boolean) => {
    setSelectedStation(station);
    if (autoPlay || isRadioPlaying || isRadioLoading) {
      playRadioStation(station);
    }
  };

  const handleRadioNext = () => {
    const idx = RADIO_STATIONS.findIndex(st => st.id === selectedStation.id);
    const nextStation = RADIO_STATIONS[(idx + 1) % RADIO_STATIONS.length];
    if (isRadioPlaying || isRadioLoading) {
      playRadioStation(nextStation);
    } else {
      setSelectedStation(nextStation);
    }
  };

  const handleRadioBack = () => {
    const idx = RADIO_STATIONS.findIndex(st => st.id === selectedStation.id);
    const prevStation = RADIO_STATIONS[(idx - 1 + RADIO_STATIONS.length) % RADIO_STATIONS.length];
    if (isRadioPlaying || isRadioLoading) {
      playRadioStation(prevStation);
    } else {
      setSelectedStation(prevStation);
    }
  };

  const handleRadioVolumeChange = (val: number) => {
    setRadioVolume(val);
    setIsRadioMuted(val === 0);
  };

  const handleToggleRadioMute = () => {
    setIsRadioMuted(prev => !prev);
  };

  // Handle auto-next and loop behavior
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const onEnded = () => {
      if (isLooping) {
        audio.currentTime = 0;
        audio.play().catch(() => setIsPlaying(false));
      } else {
        handleNext();
      }
    };

    audio.addEventListener('ended', onEnded);
    return () => {
      audio.removeEventListener('ended', onEnded);
    };
  }, [isLooping, currentTrackIndex]);

  // Spacebar controls
  useEffect(() => {
    const handleSpacebar = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.key === ' ') {
        const active = document.activeElement;
        if (active) {
          const tagName = active.tagName.toLowerCase();
          const isContentEditable = active.getAttribute('contenteditable') === 'true';
          const isInput = tagName === 'input' || 
                        tagName === 'textarea' || 
                        tagName === 'select' || 
                        isContentEditable;
          if (isInput) {
            return;
          }
        }
        
        e.preventDefault();
        if (isRadioPlaying || isRadioLoading || (!isPlaying && audioSourceMode === 'radio')) {
          handleRadioPlayPause();
        } else {
          handlePlayPause();
        }
      }
    };

    window.addEventListener('keydown', handleSpacebar);
    return () => {
      window.removeEventListener('keydown', handleSpacebar);
    };
  }, [isPlaying, isRadioPlaying, isRadioLoading, audioSourceMode, selectedStation, currentTrackIndex, currentReciter]);

  return (
    <QuranAudioContext.Provider
      value={{
        currentReciter,
        setCurrentReciter,
        currentTrackIndex,
        setCurrentTrackIndex,
        isPlaying,
        setIsPlaying,
        currentTime,
        setCurrentTime,
        duration,
        setDuration,
        volume,
        setVolume,
        isMuted,
        setIsMuted,
        isLooping,
        setIsLooping,
        handlePlayPause,
        handleNext,
        handleBack,
        handleVolumeChange,
        handleToggleMute,
        handleProgressBarChange,
        currentTrack,
        // Offline capabilities
        downloadedKeys,
        downloadingKeys,
        isOnline,
        downloadTrack,
        deleteTrack,
        playFirstOfflineTrack,
        refreshOfflineList,
        // Persistent Radio capabilities
        audioSourceMode,
        setAudioSourceMode,
        selectedStation,
        selectRadioStation,
        isRadioPlaying,
        isRadioLoading,
        radioError,
        radioVolume,
        isRadioMuted,
        handleRadioPlayPause,
        handleRadioStop,
        handleRadioNext,
        handleRadioBack,
        handleRadioVolumeChange,
        handleToggleRadioMute
      }}
    >
      {children}
    </QuranAudioContext.Provider>
  );
};

export const useQuranAudio = () => {
  const context = useContext(QuranAudioContext);
  if (!context) {
    throw new Error('useQuranAudio must be used inside QuranAudioProvider');
  }
  return context;
};
