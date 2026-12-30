import React, {useMemo, useState} from 'react';
import {
  Loader2,
  Pause,
  Play,
  Plus,
  Search,
  SkipBack,
  SkipForward,
  Star,
  X,
} from 'lucide-react';
import type {RadioStation} from '../types';
import {RADIO_DISCOVERY_PRESETS} from '../data/defaults';

interface RadioViewProps {
  stations: RadioStation[];
  favoriteIds: string[];
  activeStation: RadioStation | null;
  isPlaying: boolean;
  onSelectStation: (station: RadioStation) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (id: string) => void;
  onAddStation: (station: RadioStation) => void;
}

export const RadioView: React.FC<RadioViewProps> = ({
  stations,
  favoriteIds,
  activeStation,
  isPlaying,
  onSelectStation,
  onTogglePlay,
  onToggleFavorite,
  onAddStation,
}) => {
  const [search, setSearch] = useState('');
  const [tab, setTab] = useState<'all' | 'fav'>('all');
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState('');
  const [newUrl, setNewUrl] = useState('');
  const [onlineResults, setOnlineResults] = useState<RadioStation[]>([]);
  const [searchingOnline, setSearchingOnline] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const combinedStations = useMemo(() => {
    const map = new Map<string, RadioStation>();
    if (activePreset && onlineResults.length > 0) {
      for (const s of onlineResults) map.set(s.id, s);
      for (const s of stations) if (!map.has(s.id)) map.set(s.id, s);
    } else {
      for (const s of stations) map.set(s.id, s);
      for (const s of onlineResults) if (!map.has(s.id)) map.set(s.id, s);
    }
    return Array.from(map.values());
  }, [stations, onlineResults, activePreset]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combinedStations.filter((s) => {
      if (tab === 'fav' && !favoriteIds.includes(s.id)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [combinedStations, search, tab, favoriteIds]);

  const stepStation = (delta: number) => {
    const list = filtered.length > 0 ? filtered : stations;
    if (list.length === 0) return;
    const idx = activeStation ? list.findIndex((s) => s.id === activeStation.id) : -1;
    onSelectStation(list[(idx + delta + list.length) % list.length]);
  };

  const fetchRadioPreset = async (params: {q?: string; country?: string; tag?: string}, presetId: string | null = null) => {
    setSearchingOnline(true);
    setActivePreset(presetId);
    try {
      const sp = new URLSearchParams({
        limit: '30',
        hidebroken: 'true',
        order: 'clickcount',
        reverse: 'true',
      });
      if (params.q) sp.set('name', params.q);
      else if (params.tag) sp.set('tag', params.tag);
      else if (params.country) sp.set('countrycode', params.country);
      else sp.set('countrycode', 'TR');
      const resp = await fetch(
        `https://de1.api.radio-browser.info/json/stations/search?${sp.toString()}`
      );
      if (!resp.ok) return;
      const rows = (await resp.json()) as Array<{
        stationuuid?: string;
        name?: string;
        url_resolved?: string;
        url?: string;
        tags?: string;
        country?: string;
        favicon?: string;
      }>;
      const mapped: RadioStation[] = rows
        .filter((r) => (r.url_resolved || r.url) && r.name)
        .slice(0, 24)
        .map((r) => {
          const cleanName = (r.name || 'Radyo').trim();
          const sub = [r.country, r.tags?.split(',')[0]].filter(Boolean).join(' · ');
          return {
            id: `rb-${r.stationuuid || cleanName}`,
            name: cleanName,
            subtitle: sub || 'İnternet radyosu',
            shortCode: cleanName.slice(0, 2).toUpperCase(),
            url: (r.url_resolved || r.url || '').trim(),
            logo: r.favicon && /^https?:\/\//i.test(r.favicon) ? r.favicon : undefined,
            category: r.tags?.split(',')[0]?.trim() || 'Dünya',
            colorTint: '#25312a',
          };
        });
      setOnlineResults(mapped);
    } finally {
      setSearchingOnline(false);
    }
  };

  const handleOnlineSearch = async () => {
    await fetchRadioPreset({q: search.trim()});
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !/^https?:\/\//i.test(newUrl.trim())) return;
    const station: RadioStation = {
      id: `custom-radio-${Date.now().toString(36)}`,
      name: newName.trim(),
      subtitle: 'Özel internet radyosu',
      shortCode: newName.trim().slice(0, 2).toUpperCase(),
      url: newUrl.trim(),
      category: 'Özel',
      colorTint: '#2d2621',
      isCustom: true,
    };
    onAddStation(station);
    onSelectStation(station);
    setNewName('');
    setNewUrl('');
    setShowAdd(false);
  };

  const current = activeStation || stations[0];
  const isFav = current ? favoriteIds.includes(current.id) : false;

  // Deterministic heights for the glowing equalizer bars matching the screenshot
  const eqBars = useMemo(
    () =>
      Array.from({length: 44}, (_, i) => {
        const wave = Math.sin(i * 0.35) * 0.45 + 0.55;
        return {
          height: 22 + wave * 68,
          delay: (i * 0.06) % 1.1,
          duration: 0.75 + ((i * 19) % 7) * 0.12,
        };
      }),
    []
  );

  return (
    <div className="space-y-6">
      {/* Big Live Radio Card matching Mola Drive aesthetic */}
      <div className="relative overflow-hidden rounded-[32px] border border-white/8 bg-[#121614] min-h-[340px] flex flex-col justify-between p-6 sm:p-8">
        {/* Ambient radial glow tinted by active station */}
        <div
          className="absolute inset-0 opacity-55 pointer-events-none"
          style={{
            background: `radial-gradient(circle at 50% 24%, ${
              current?.colorTint || '#35453b'
            } 0%, rgba(18,22,20,0.4) 52%, rgba(12,15,13,0.98) 100%)`,
          }}
        />

        {/* Equalizer bars along the bottom */}
        <div className="absolute inset-x-0 bottom-0 h-28 flex items-end justify-between gap-[3px] px-2 pointer-events-none opacity-65">
          {eqBars.map((bar, idx) => (
            <div
              key={idx}
              className={`flex-1 rounded-t-sm bg-gradient-to-t from-[#6e8170] via-[#9fb49f] to-[#d6e3d5] ${
                isPlaying && activeStation ? 'eq-bar-anim' : ''
              }`}
              style={{
                height: `${isPlaying && activeStation ? bar.height : bar.height * 0.32}%`,
                animationDelay: `${bar.delay}s`,
                animationDuration: `${bar.duration}s`,
              }}
            />
          ))}
        </div>

        <div className="relative z-10 flex flex-col items-center text-center pt-2">
          {/* Station Icon Square */}
          <div
            className="w-24 h-24 sm:w-28 sm:h-28 rounded-[26px] flex items-center justify-center shadow-2xl border border-white/10 mb-5 overflow-hidden"
            style={{backgroundColor: current?.colorTint || '#3b242c'}}
          >
            {current?.logo ? (
              <img
                src={current.logo}
                alt={current.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain p-3"
              />
            ) : (
              <span className="text-3xl font-display font-bold text-[#f3dede]">
                {current?.shortCode?.slice(0, 2) || 'RD'}
              </span>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-display font-bold text-white">
            {current?.name || 'Radyo seçin'}
          </h1>
          <p className="text-sm text-white/60 mt-1">{current?.subtitle || 'İnternet radyosu'}</p>

          <div className="mt-3 flex items-center gap-2 px-3 py-1 rounded-full bg-white/8 border border-white/10 text-[11px] font-semibold tracking-wide text-[#f2dede]">
            <span
              className={`w-2 h-2 rounded-full ${
                isPlaying && activeStation ? 'bg-red-400 animate-pulse' : 'bg-white/40'
              }`}
            />
            {isPlaying && activeStation ? 'CANLI' : 'HAZIR'}
          </div>
        </div>

        {/* Centered Controls */}
        <div className="relative z-10 flex items-center justify-center gap-4 pt-6 pb-4">
          <button
            type="button"
            onClick={() => stepStation(-1)}
            aria-label="Önceki istasyon"
            className="w-14 h-14 rounded-full bg-[#3a2e28]/85 hover:bg-[#4b3b33] backdrop-blur-sm border border-white/10 flex items-center justify-center text-white transition cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              if (!activeStation && current) onSelectStation(current);
              else onTogglePlay();
            }}
            aria-label={isPlaying ? 'Duraklat' : 'Çal'}
            className="w-[74px] h-[74px] rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95 flex items-center justify-center shadow-xl transition cursor-pointer"
          >
            {isPlaying && activeStation ? (
              <Pause className="w-8 h-8 fill-current" />
            ) : (
              <Play className="w-8 h-8 fill-current ml-1" />
            )}
          </button>

          <button
            type="button"
            onClick={() => stepStation(1)}
            aria-label="Sonraki istasyon"
            className="w-14 h-14 rounded-full bg-[#3a2e28]/85 hover:bg-[#4b3b33] backdrop-blur-sm border border-white/10 flex items-center justify-center text-white transition cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>

          {current && (
            <button
              type="button"
              onClick={() => onToggleFavorite(current.id)}
              aria-label="Favorilere ekle"
              className={`w-14 h-14 rounded-full backdrop-blur-sm border flex items-center justify-center transition cursor-pointer ${
                isFav
                  ? 'bg-[#c4885a]/35 border-[#e3a978]/50 text-[#ffdfb8]'
                  : 'bg-[#3a2e28]/85 border-white/10 text-white/80 hover:text-white'
              }`}
            >
              <Star className={`w-5 h-5 ${isFav ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* Search & Controls */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/45 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleOnlineSearch();
            }}
            placeholder="Radyo ara…"
            className="w-full h-12 pl-11 pr-4 rounded-full bg-[#171a18] border border-white/10 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[var(--mola-accent)]/60"
          />
        </div>
        <button
          type="button"
          onClick={() => void handleOnlineSearch()}
          disabled={searchingOnline}
          className="h-12 px-5 rounded-full bg-[#1e2320] border border-white/10 text-sm font-medium text-white hover:bg-[#262c28] flex items-center justify-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer"
        >
          {searchingOnline ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
          İnternette ara
        </button>
        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="h-12 px-4 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Ekle
        </button>
      </div>

      {/* Filter pills + World Radio Discovery Presets */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => {
              setTab('all');
              setActivePreset(null);
            }}
            className={`h-10 px-5 rounded-full text-sm font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'all' && !activePreset
                ? 'mola-chip-active'
                : 'bg-[#171a18] border-white/10 text-white/70 hover:text-white'
            }`}
          >
            Tümü ({stations.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('fav');
              setActivePreset(null);
            }}
            className={`h-10 px-5 rounded-full text-sm font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
              tab === 'fav'
                ? 'mola-chip-active'
                : 'bg-[#171a18] border-white/10 text-white/70 hover:text-white'
            }`}
          >
            Favoriler ({favoriteIds.length})
          </button>
          {RADIO_DISCOVERY_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={searchingOnline}
              onClick={() => {
                setTab('all');
                void fetchRadioPreset(
                  {country: preset.country, tag: preset.tag, q: preset.query},
                  preset.id
                );
              }}
              className={`h-10 px-4 rounded-full text-xs font-medium border transition cursor-pointer whitespace-nowrap shrink-0 ${
                activePreset === preset.id
                  ? 'mola-chip-active'
                  : 'bg-[#171a18] border-white/10 text-white/70 hover:text-white'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Station Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {filtered.map((station) => {
          const active = activeStation?.id === station.id;
          return (
            <button
              key={station.id}
              type="button"
              onClick={() => onSelectStation(station)}
              className={`rounded-2xl p-4 flex flex-col items-center justify-center text-center min-h-[126px] border transition mola-card-interactive cursor-pointer ${
                active
                  ? 'mola-chip-active'
                  : 'bg-[#161917] border-white/7 hover:bg-[#1c201d]'
              }`}
            >
              {station.logo ? (
                <img
                  src={station.logo}
                  alt={station.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-contain mb-2.5 bg-black/30 p-1"
                  onError={(e) => {
                    (e.currentTarget as HTMLImageElement).style.display = 'none';
                  }}
                />
              ) : (
                <div className="w-14 h-12 rounded-xl flex items-center justify-center mb-2 border border-white/10 bg-black/25">
                  <span className="text-xs font-display font-bold text-white/90 tracking-tight px-1">
                    {station.shortCode}
                  </span>
                </div>
              )}
              <span className="text-xs sm:text-sm font-semibold text-white line-clamp-2 leading-snug">
                {station.name}
              </span>
            </button>
          );
        })}
      </div>

      {/* Add Custom Radio Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-[28px] bg-[#141715] border border-white/10 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-display font-bold text-white">Radyo istasyonu ekle</h3>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="w-9 h-9 rounded-full bg-white/8 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddCustom} className="space-y-3">
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="İstasyon adı (ör: Alem FM)"
                className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
              />
              <input
                type="url"
                value={newUrl}
                onChange={(e) => setNewUrl(e.target.value)}
                placeholder="https://stream-adresi/live.mp3"
                className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
              />
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold cursor-pointer"
              >
                Kaydet ve Çal
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
