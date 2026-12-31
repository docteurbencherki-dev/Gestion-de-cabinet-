import type { Surah } from './quranData';
import type { Reciter, RadioStation } from '../context/QuranAudioContext';

export function formatAudioTime(timeInSecs: number): string {
  if (!Number.isFinite(timeInSecs) || timeInSecs < 0) return '00:00';
  const totalSeconds = Math.floor(timeInSecs);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function normalizeSearchQuery(query: string): string {
  return String(query || '').trim().toLowerCase();
}

export function filterSurahs(surahs: Surah[], query: string): Surah[] {
  const q = normalizeSearchQuery(query);
  if (!q) return surahs;
  return surahs.filter((s) => {
    return (
      s.numStr.toLowerCase().includes(q) ||
      s.titleFr.toLowerCase().includes(q) ||
      s.titleAr.includes(query.trim())
    );
  });
}

export function filterReciters(reciters: Reciter[], query: string): Reciter[] {
  const q = normalizeSearchQuery(query);
  if (!q) return reciters;
  return reciters.filter((r) => {
    return (
      r.nameFr.toLowerCase().includes(q) ||
      r.nameAr.includes(query.trim()) ||
      r.id.toLowerCase().includes(q)
    );
  });
}

export function filterRadioStations(stations: RadioStation[], query: string): RadioStation[] {
  const q = normalizeSearchQuery(query);
  if (!q) return stations;
  return stations.filter((st) => {
    return (
      st.nameFr.toLowerCase().includes(q) ||
      st.nameAr.includes(query.trim()) ||
      st.descriptionFr.toLowerCase().includes(q) ||
      st.descriptionAr.includes(query.trim())
    );
  });
}

export function computeVolumePercent(volume: number, isMuted?: boolean): number {
  if (isMuted) return 0;
  if (!Number.isFinite(volume)) return 0;
  return Math.round(Math.max(0, Math.min(1, volume)) * 100);
}

export function computeProgressPercent(currentTime: number, duration: number): number {
  if (!Number.isFinite(currentTime) || !Number.isFinite(duration) || duration <= 0) {
    return 0;
  }
  return Math.max(0, Math.min(100, (currentTime / duration) * 100));
}
