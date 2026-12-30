import React, {useEffect, useMemo, useState} from 'react';
import {
  Clock,
  Fuel,
  MapPin,
  Navigation,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type {AppSettings, PrayerTimesData, TelemetryData, TripNote} from '../types';
import {TURKISH_CITIES} from '../data/defaults';

interface TripViewProps {
  telemetry: TelemetryData;
  settings: AppSettings;
  notes: TripNote[];
  onToggleSimulation: () => void;
  onStartGps: () => void;
  onResetTrip: () => void;
  onChangeCity: (city: string) => void;
  onAddNote: (note: Omit<TripNote, 'id' | 'createdAt'>) => void;
  onRemoveNote: (id: string) => void;
}

function formatDuration(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h} sa ${m} dk`;
  return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

export const TripView: React.FC<TripViewProps> = ({
  telemetry,
  settings,
  notes,
  onToggleSimulation,
  onStartGps,
  onResetTrip,
  onChangeCity,
  onAddNote,
  onRemoveNote,
}) => {
  const [prayer, setPrayer] = useState<PrayerTimesData | null>(null);
  const [prayerLoading, setPrayerLoading] = useState(false);

  const [noteText, setNoteText] = useState('');
  const [noteAmount, setNoteAmount] = useState('');
  const [noteCategory, setNoteCategory] = useState<'yakit' | 'bakim' | 'not'>('yakit');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setPrayerLoading(true);
      try {
        const apiUrl =
          telemetry.lat && telemetry.lon
            ? `https://api.aladhan.com/v1/timings?latitude=${telemetry.lat}&longitude=${telemetry.lon}&method=13`
            : `https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(settings.selectedCity)}&country=Turkey&method=13`;
        const resp = await fetch(apiUrl);
        if (!resp.ok) return;
        const json = (await resp.json()) as {
          data?: {
            timings: PrayerTimesData['timings'];
            date?: {
              readable?: string;
              hijri?: {day?: string; month?: {en?: string}; year?: string};
            };
          };
        };
        if (json.data && !cancelled) {
          const h = json.data.date?.hijri;
          setPrayer({
            city: telemetry.lat && telemetry.lon ? 'Konumunuz' : settings.selectedCity,
            dateReadable: json.data.date?.readable || '',
            hijriDate: h ? `${h.day} ${h.month?.en || ''} ${h.year}` : '',
            timings: {
              Fajr: json.data.timings.Fajr.slice(0, 5),
              Sunrise: json.data.timings.Sunrise.slice(0, 5),
              Dhuhr: json.data.timings.Dhuhr.slice(0, 5),
              Asr: json.data.timings.Asr.slice(0, 5),
              Maghrib: json.data.timings.Maghrib.slice(0, 5),
              Isha: json.data.timings.Isha.slice(0, 5),
            },
          });
        }
      } finally {
        if (!cancelled) setPrayerLoading(false);
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [settings.selectedCity, telemetry.lat, telemetry.lon]);

  const nextPrayer = useMemo(() => {
    if (!prayer) return null;
    const now = new Date();
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const items = [
      {label: 'İmsak', time: prayer.timings.Fajr},
      {label: 'Güneş', time: prayer.timings.Sunrise},
      {label: 'Öğle', time: prayer.timings.Dhuhr},
      {label: 'İkindi', time: prayer.timings.Asr},
      {label: 'Akşam', time: prayer.timings.Maghrib},
      {label: 'Yatsı', time: prayer.timings.Isha},
    ];
    for (const item of items) {
      const [hh, mm] = item.time.split(':').map(Number);
      const tMin = hh * 60 + mm;
      if (tMin > nowMin) {
        const diff = tMin - nowMin;
        return {
          ...item,
          remaining: `${Math.floor(diff / 60)} sa ${diff % 60} dk`,
        };
      }
    }
    return {label: 'İmsak', time: prayer.timings.Fajr, remaining: 'Yarın'};
  }, [prayer]);

  const estimatedFuelLiters = (telemetry.distanceKm * settings.fuelConsumptionAvg) / 100;
  const estimatedCostTry = estimatedFuelLiters * settings.fuelPriceTry;
  const avgSpeed =
    telemetry.elapsedSec > 0
      ? Math.round((telemetry.distanceKm / telemetry.elapsedSec) * 3600)
      : 0;

  const handleSubmitNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const parsedAmount = Number(noteAmount.replace(',', '.'));
    onAddNote({
      text: noteText.trim(),
      category: noteCategory,
      amountTry: Number.isFinite(parsedAmount) && parsedAmount > 0 ? parsedAmount : undefined,
    });
    setNoteText('');
    setNoteAmount('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Yolculuk</h1>
          <p className="text-xs text-white/55 mt-0.5">
            {telemetry.mode === 'gps'
              ? 'Gerçek GPS takibi aktif'
              : telemetry.mode === 'simulation'
                ? 'Sürüş simülasyonu aktif'
                : 'Mesafe, yakıt ve mola vakitleri tek ekranda'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onStartGps}
            className={`h-10 px-4 rounded-full text-xs font-semibold border flex items-center gap-1.5 cursor-pointer ${
              telemetry.mode === 'gps'
                ? 'mola-chip-active'
                : 'bg-[#191d1b] border-white/15 text-white hover:bg-[#222724]'
            }`}
          >
            <Navigation className="w-3.5 h-3.5" />
            GPS
          </button>
          <button
            type="button"
            onClick={onToggleSimulation}
            className="h-10 px-4 rounded-full text-xs font-semibold bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] flex items-center gap-1.5 cursor-pointer"
          >
            {telemetry.mode === 'simulation' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {telemetry.mode === 'simulation' ? 'Durdur' : 'Simülasyon'}
          </button>
          <button
            type="button"
            onClick={onResetTrip}
            aria-label="Sıfırla"
            className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white/80 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Trip Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="mola-card rounded-[24px] p-5">
          <p className="text-xs text-white/50">Mesafe</p>
          <p className="text-3xl font-display font-bold text-white tabular-nums mt-2">
            {telemetry.distanceKm.toFixed(1)}
            <span className="text-sm font-sans font-normal text-white/50 ml-1">km</span>
          </p>
        </div>
        <div className="mola-card rounded-[24px] p-5">
          <p className="text-xs text-white/50">Süre</p>
          <p className="text-3xl font-display font-bold text-white tabular-nums mt-2">
            {formatDuration(telemetry.elapsedSec)}
          </p>
        </div>
        <div className="mola-card rounded-[24px] p-5">
          <p className="text-xs text-white/50">Ortalama Hız</p>
          <p className="text-3xl font-display font-bold text-white tabular-nums mt-2">
            {avgSpeed}
            <span className="text-sm font-sans font-normal text-white/50 ml-1">km/s</span>
          </p>
        </div>
        <div className="mola-card rounded-[24px] p-5">
          <p className="text-xs text-white/50">Tahmini Yakıt</p>
          <p className="text-3xl font-display font-bold text-[#e6ae7a] tabular-nums mt-2">
            {estimatedCostTry.toFixed(1)}
            <span className="text-sm font-sans font-normal text-white/50 ml-1">TL</span>
          </p>
        </div>
      </div>

      {/* Prayer Times on Route (Diyanet Method 13) */}
      <div className="mola-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-[var(--mola-accent)]/15 flex items-center justify-center text-[var(--mola-accent)]">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-display font-semibold text-white">
                Yol Üstü Namaz Vakitleri
              </h2>
              <p className="text-xs text-white/55">
                {prayer ? `${prayer.city} · Diyanet yöntemi` : prayerLoading ? 'Yükleniyor…' : settings.selectedCity}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-white/45" />
            <select
              value={settings.selectedCity}
              onChange={(e) => onChangeCity(e.target.value)}
              className="h-10 px-3 rounded-xl bg-[#1d211f] border border-white/10 text-sm text-white focus:outline-none focus:border-[var(--mola-accent)]/60"
            >
              {TURKISH_CITIES.map((city) => (
                <option key={city} value={city} className="bg-[#141715]">
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        {nextPrayer && (
          <div className="rounded-2xl bg-[#1d231f] border border-[var(--mola-accent)]/25 px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-sm text-white/80">
              Sıradaki vakit: <strong className="text-white">{nextPrayer.label}</strong> ({nextPrayer.time})
            </span>
            <span className="text-sm font-mono font-semibold text-[var(--mola-accent)] tabular-nums">
              {nextPrayer.remaining}
            </span>
          </div>
        )}

        {prayer && (
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5">
            {[
              {label: 'İmsak', time: prayer.timings.Fajr},
              {label: 'Güneş', time: prayer.timings.Sunrise},
              {label: 'Öğle', time: prayer.timings.Dhuhr},
              {label: 'İkindi', time: prayer.timings.Asr},
              {label: 'Akşam', time: prayer.timings.Maghrib},
              {label: 'Yatsı', time: prayer.timings.Isha},
            ].map((item) => {
              const isNext = nextPrayer?.label === item.label;
              return (
                <div
                  key={item.label}
                  className={`rounded-2xl p-3 text-center border ${
                    isNext ? 'mola-chip-active' : 'bg-black/25 border-white/6'
                  }`}
                >
                  <p className="text-xs text-white/60">{item.label}</p>
                  <p className="text-base font-mono font-semibold text-white tabular-nums mt-1">
                    {item.time}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Road & Fuel Notes */}
      <div className="mola-card rounded-[28px] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Fuel className="w-5 h-5 text-[#c4885a]" />
          <h2 className="text-lg font-display font-semibold text-white">Yakıt &amp; Yol Notları</h2>
        </div>

        <form onSubmit={handleSubmitNote} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
          <select
            value={noteCategory}
            onChange={(e) => setNoteCategory(e.target.value as 'yakit' | 'bakim' | 'not')}
            className="sm:col-span-2 h-11 px-3 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white"
          >
            <option value="yakit" className="bg-[#141715]">Yakıt</option>
            <option value="bakim" className="bg-[#141715]">Bakım</option>
            <option value="not" className="bg-[#141715]">Not</option>
          </select>
          <input
            type="text"
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder="Ör: Shell'den 40 litre benzin"
            className="sm:col-span-6 h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
          />
          <input
            type="number"
            step="0.01"
            value={noteAmount}
            onChange={(e) => setNoteAmount(e.target.value)}
            placeholder="Tutar (TL)"
            className="sm:col-span-2 h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60 tabular-nums"
          />
          <button
            type="submit"
            className="sm:col-span-2 h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center justify-center gap-1 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Ekle
          </button>
        </form>

        <div className="space-y-2">
          {notes.length === 0 ? (
            <p className="text-xs text-white/45 py-2">
              Henüz kayıt yok. Sesli asistan düğmesinden “Yakıt notu: 1500 TL” diyerek de ekleyebilirsin.
            </p>
          ) : (
            notes.map((n) => (
              <div
                key={n.id}
                className="flex items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-black/25 border border-white/6"
              >
                <div className="min-w-0">
                  <p className="text-sm text-white truncate">{n.text}</p>
                  <p className="text-[11px] text-white/45 mt-0.5 tabular-nums">
                    {n.category === 'yakit' ? 'Yakıt' : n.category === 'bakim' ? 'Bakım' : 'Not'} ·{' '}
                    {new Date(n.createdAt).toLocaleString('tr-TR', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {n.amountTry && (
                    <span className="text-sm font-mono font-semibold text-[#e6ae7a] tabular-nums">
                      {n.amountTry.toLocaleString('tr-TR')} TL
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onRemoveNote(n.id)}
                    aria-label="Notu sil"
                    className="w-8 h-8 rounded-full hover:bg-red-500/20 flex items-center justify-center text-white/45 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
