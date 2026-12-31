import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatAudioTime,
  filterSurahs,
  filterReciters,
  filterRadioStations,
  computeVolumePercent,
  computeProgressPercent,
} from './audioPanelHelpers';
import { QURAN_SURAHS } from './quranData';
import type { Reciter, RadioStation } from '../context/QuranAudioContext';

const SAMPLE_RECITERS: Reciter[] = [
  { id: 'afs', nameFr: 'Mishary Alafasy', nameAr: 'مشاري العفاسي', baseUrl: 'https://example.com/afs/' },
  { id: 'maher', nameFr: 'Maher Al-Muaiqly', nameAr: 'ماهر المعيقلي', baseUrl: 'https://example.com/maher/' },
  { id: 'basit', nameFr: 'Abdul Basit (Murattal)', nameAr: 'عبد الباسط (مرتل)', baseUrl: 'https://example.com/basit/' },
];

const SAMPLE_STATIONS: RadioStation[] = [
  {
    id: 'tafsir',
    nameFr: 'Radio Exégèse & Méditation (Tafsir)',
    nameAr: 'إذاعة المختصر في تفسير القرآن',
    url: 'https://example.com/tafsir',
    descriptionFr: 'Explications et méditations des versets du Saint Coran',
    descriptionAr: 'تفسير ميسر وتدبر لآيات القرآن الكريم',
  },
  {
    id: 'coran_fr',
    nameFr: 'Le Saint Coran en Français',
    nameAr: 'إذاعة القرآن الكريم بالفرنسية',
    url: 'https://example.com/fr',
    descriptionFr: 'Récitations du Saint Coran avec traduction en Français',
    descriptionAr: 'تلاوات عطرة مع ترجمة المعاني باللغة الفرنسية',
  },
];

test('formatAudioTime formats seconds safely as MM:SS', () => {
  assert.equal(formatAudioTime(0), '00:00');
  assert.equal(formatAudioTime(9), '00:09');
  assert.equal(formatAudioTime(75), '01:15');
  assert.equal(formatAudioTime(3605), '60:05');
  assert.equal(formatAudioTime(NaN), '00:00');
  assert.equal(formatAudioTime(-10), '00:00');
});

test('filterSurahs matches by number, French title, and Arabic title', () => {
  assert.equal(filterSurahs(QURAN_SURAHS, '').length, 114);
  assert.equal(filterSurahs(QURAN_SURAHS, '018').length, 1);
  assert.equal(filterSurahs(QURAN_SURAHS, '018')[0].titleFr, 'Al-Kahf (La Caverne)');
  assert.equal(filterSurahs(QURAN_SURAHS, 'caverne').length, 1);
  assert.equal(filterSurahs(QURAN_SURAHS, 'الكهف')[0].numStr, '018');
  assert.equal(filterSurahs(QURAN_SURAHS, 'zzzznotfound').length, 0);
});

test('filterReciters matches French, Arabic, and id', () => {
  assert.equal(filterReciters(SAMPLE_RECITERS, '').length, 3);
  assert.equal(filterReciters(SAMPLE_RECITERS, 'maher').length, 1);
  assert.equal(filterReciters(SAMPLE_RECITERS, 'العفاسي')[0].id, 'afs');
  assert.equal(filterReciters(SAMPLE_RECITERS, 'basit').length, 1);
  assert.equal(filterReciters(SAMPLE_RECITERS, 'unknown').length, 0);
});

test('filterRadioStations matches name and description in FR and AR', () => {
  assert.equal(filterRadioStations(SAMPLE_STATIONS, '').length, 2);
  assert.equal(filterRadioStations(SAMPLE_STATIONS, 'tafsir')[0].id, 'tafsir');
  assert.equal(filterRadioStations(SAMPLE_STATIONS, 'بالفرنسية')[0].id, 'coran_fr');
  assert.equal(filterRadioStations(SAMPLE_STATIONS, 'traduction')[0].id, 'coran_fr');
});

test('computeVolumePercent and computeProgressPercent clamp values accurately', () => {
  assert.equal(computeVolumePercent(0.8, false), 80);
  assert.equal(computeVolumePercent(0.8, true), 0);
  assert.equal(computeVolumePercent(1.4, false), 100);
  assert.equal(computeVolumePercent(-0.2, false), 0);
  assert.equal(computeProgressPercent(30, 120), 25);
  assert.equal(computeProgressPercent(200, 120), 100);
  assert.equal(computeProgressPercent(10, 0), 0);
});
