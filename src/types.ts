export type TabId = 'home' | 'music' | 'radio' | 'tv' | 'gauges' | 'library' | 'trip';

export type GaugeThemeId =
  | 'ruzgar'
  | 'motor'
  | 'aurora'
  | 'yorunge'
  | 'kure'
  | 'tunel'
  | 'mercek'
  | 'kokpit';

export type AccentId = 'sage' | 'copper' | 'ice' | 'amber';

export interface TVChannel {
  id: string;
  name: string;
  url: string;
  logo?: string;
  group: string;
  playlistId: string;
  playlistName: string;
  isDefault?: boolean;
}

export interface M3UPlaylist {
  id: string;
  name: string;
  sourceType: 'url' | 'file' | 'text' | 'builtin';
  sourceUrl?: string;
  channelCount: number;
  updatedAt: string;
  enabled: boolean;
}

export interface RadioStation {
  id: string;
  name: string;
  subtitle: string;
  shortCode: string;
  url: string;
  logo?: string;
  category: string;
  colorTint?: string;
  isCustom?: boolean;
}

export interface MusicTrack {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre: string;
  previewUrl: string;
  artwork?: string;
  durationSec?: number;
  isLocal?: boolean;
}

export interface ActiveMedia {
  kind: 'radio' | 'tv' | 'music' | 'local';
  id: string;
  title: string;
  subtitle: string;
  artwork?: string;
  streamUrl: string;
  isLive: boolean;
}

export interface TripNote {
  id: string;
  text: string;
  amountTry?: number;
  category: 'yakit' | 'bakim' | 'not';
  createdAt: string;
}

export interface PrayerTimesData {
  city: string;
  dateReadable: string;
  hijriDate: string;
  timings: {
    Fajr: string;
    Sunrise: string;
    Dhuhr: string;
    Asr: string;
    Maghrib: string;
    Isha: string;
  };
}

export interface TelemetryData {
  mode: 'idle' | 'simulation' | 'gps';
  speedKmh: number;
  rpm: number;
  engineTempC: number;
  fuelPercent: number;
  consumptionL100: number;
  voltage: number;
  distanceKm: number;
  elapsedSec: number;
  headingDeg: number;
  altitudeM: number;
  lat: number | null;
  lon: number | null;
  gpsError: string | null;
}

export interface AppSettings {
  homeGauge: GaugeThemeId;
  accent: AccentId;
  buttonScale: 100 | 115 | 130;
  useStreamProxy: boolean;
  audioOnlyAboveSpeed: boolean;
  voiceFeedback: boolean;
  vehicleName: string;
  fuelConsumptionAvg: number;
  fuelPriceTry: number;
  selectedCity: string;
  lastConnectedLabel: string;
}
