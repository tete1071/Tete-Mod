import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  AudioLines,
  Download,
  Gauge,
  Home,
  Mic,
  Minimize2,
  Music,
  Route,
  Settings,
  Tv,
} from 'lucide-react';
import type {
  ActiveMedia,
  AppSettings,
  M3UPlaylist,
  MusicTrack,
  RadioStation,
  TabId,
  TripNote,
  TVChannel,
} from './types';
import {
  BUILTIN_TV_CHANNELS,
  BUILTIN_TV_PLAYLIST,
  DEFAULT_RADIO_STATIONS,
  DEFAULT_SETTINGS,
} from './data/defaults';
import {parseM3U} from './utils/m3uParser';
import {useTelemetry} from './hooks/useTelemetry';
import {HomeView} from './components/HomeView';
import {LiveTVView} from './components/LiveTVView';
import {RadioView} from './components/RadioView';
import {MusicView} from './components/MusicView';
import {GaugesView} from './components/GaugesView';
import {LibraryView} from './components/LibraryView';
import {TripView} from './components/TripView';
import {SettingsModal} from './components/SettingsModal';
import {VoiceAssistantModal} from './components/VoiceAssistantModal';

const STORAGE_KEYS = {
  settings: 'moladrive_settings_v1',
  playlists: 'moladrive_playlists_v1',
  channels: 'moladrive_tv_channels_v1',
  customRadios: 'moladrive_custom_radios_v1',
  favTV: 'moladrive_fav_tv_v1',
  favRadio: 'moladrive_fav_radio_v1',
  favTracks: 'moladrive_fav_tracks_v1',
  notes: 'moladrive_trip_notes_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('home');
  const [carMode, setCarMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVoice, setShowVoice] = useState(false);
  const [clockLabel, setClockLabel] = useState(() =>
    new Date().toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'})
  );

  const [settings, setSettings] = useState<AppSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {}),
  }));

  const [playlists, setPlaylists] = useState<M3UPlaylist[]>(() => {
    const saved = readJson<M3UPlaylist[]>(STORAGE_KEYS.playlists, []);
    const customOnly = saved.filter((p) => p.id !== BUILTIN_TV_PLAYLIST.id);
    const savedBuiltin = saved.find((p) => p.id === BUILTIN_TV_PLAYLIST.id);
    return [
      {...BUILTIN_TV_PLAYLIST, enabled: savedBuiltin ? savedBuiltin.enabled : true},
      ...customOnly,
    ];
  });

  const [tvChannels, setTvChannels] = useState<TVChannel[]>(() => {
    const saved = readJson<TVChannel[]>(STORAGE_KEYS.channels, []);
    const customOnly = saved.filter((c) => c.playlistId !== BUILTIN_TV_PLAYLIST.id);
    return [...BUILTIN_TV_CHANNELS, ...customOnly];
  });

  const [customRadios, setCustomRadios] = useState<RadioStation[]>(() =>
    readJson<RadioStation[]>(STORAGE_KEYS.customRadios, [])
  );

  const [favTVIds, setFavTVIds] = useState<string[]>(() => readJson(STORAGE_KEYS.favTV, []));
  const [favRadioIds, setFavRadioIds] = useState<string[]>(() =>
    readJson(STORAGE_KEYS.favRadio, ['somafm-secret-agent'])
  );
  const [favTracks, setFavTracks] = useState<MusicTrack[]>(() =>
    readJson(STORAGE_KEYS.favTracks, [])
  );
  const [tripNotes, setTripNotes] = useState<TripNote[]>(() =>
    readJson(STORAGE_KEYS.notes, [])
  );

  // Ephemeral local audio files uploaded from device (URL.createObjectURL)
  const [localTracks, setLocalTracks] = useState<MusicTrack[]>([]);

  // Media playback state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [activeMedia, setActiveMedia] = useState<ActiveMedia | null>({
    kind: 'radio',
    id: DEFAULT_RADIO_STATIONS[0].id,
    title: DEFAULT_RADIO_STATIONS[0].name,
    subtitle: DEFAULT_RADIO_STATIONS[0].subtitle,
    streamUrl: DEFAULT_RADIO_STATIONS[0].url,
    isLive: true,
  });
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioProgress, setAudioProgress] = useState(0);
  const [audioDuration, setAudioDuration] = useState(30);
  const [musicQueue, setMusicQueue] = useState<MusicTrack[]>([]);

  const {telemetry, toggleSimulation, startGps, stopAll, resetTrip} = useTelemetry(
    settings.fuelConsumptionAvg
  );

  const allRadios = useMemo(
    () => [...customRadios, ...DEFAULT_RADIO_STATIONS],
    [customRadios]
  );

  // Persist changes
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {
      // ignore quota
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.playlists, JSON.stringify(playlists));
      localStorage.setItem(STORAGE_KEYS.channels, JSON.stringify(tvChannels));
    } catch {
      // ignore quota
    }
  }, [playlists, tvChannels]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.customRadios, JSON.stringify(customRadios));
      localStorage.setItem(STORAGE_KEYS.favTV, JSON.stringify(favTVIds));
      localStorage.setItem(STORAGE_KEYS.favRadio, JSON.stringify(favRadioIds));
      localStorage.setItem(STORAGE_KEYS.favTracks, JSON.stringify(favTracks));
      localStorage.setItem(STORAGE_KEYS.notes, JSON.stringify(tripNotes));
    } catch {
      // ignore quota
    }
  }, [customRadios, favTVIds, favRadioIds, favTracks, tripNotes]);

  // Live clock for Car Mode
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockLabel(new Date().toLocaleTimeString('tr-TR', {hour: '2-digit', minute: '2-digit'}));
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // Control shared HTML5 <audio> element for Radio / Music / Local
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!activeMedia || activeMedia.kind === 'tv') {
      audio.pause();
      return;
    }

    if (audio.src !== activeMedia.streamUrl) {
      audio.src = activeMedia.streamUrl;
      audio.load();
    }

    if (isPlaying) {
      audio.play().catch(() => {
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }, [activeMedia, isPlaying]);

  const activeTVChannel = useMemo(
    () =>
      activeMedia?.kind === 'tv'
        ? tvChannels.find((c) => c.id === activeMedia.id) || null
        : null,
    [activeMedia, tvChannels]
  );

  const activeRadioStation = useMemo(
    () =>
      activeMedia?.kind === 'radio'
        ? allRadios.find((r) => r.id === activeMedia.id) || null
        : null,
    [activeMedia, allRadios]
  );

  const activeMusicTrack = useMemo(() => {
    if (activeMedia?.kind !== 'music' && activeMedia?.kind !== 'local') return null;
    const all = [...localTracks, ...musicQueue, ...favTracks];
    return all.find((t) => t.id === activeMedia.id) || null;
  }, [activeMedia, localTracks, musicQueue, favTracks]);

  const selectRadio = (station: RadioStation) => {
    setActiveMedia({
      kind: 'radio',
      id: station.id,
      title: station.name,
      subtitle: station.subtitle,
      artwork: station.logo,
      streamUrl: station.url,
      isLive: true,
    });
    setIsPlaying(true);
  };

  const selectTV = (channel: TVChannel) => {
    setActiveMedia({
      kind: 'tv',
      id: channel.id,
      title: channel.name,
      subtitle: channel.group,
      artwork: channel.logo,
      streamUrl: channel.url,
      isLive: true,
    });
    setIsPlaying(true);
  };

  const selectTrack = (track: MusicTrack, list: MusicTrack[]) => {
    setMusicQueue(list);
    setActiveMedia({
      kind: track.isLocal ? 'local' : 'music',
      id: track.id,
      title: track.title,
      subtitle: track.artist,
      artwork: track.artwork,
      streamUrl: track.previewUrl,
      isLive: false,
    });
    setIsPlaying(true);
  };

  const stepActiveMedia = (delta: number) => {
    if (!activeMedia || activeMedia.kind === 'radio') {
      const idx = activeMedia ? allRadios.findIndex((r) => r.id === activeMedia.id) : 0;
      selectRadio(allRadios[(idx + delta + allRadios.length) % allRadios.length]);
    } else if (activeMedia.kind === 'tv') {
      if (tvChannels.length === 0) return;
      const idx = tvChannels.findIndex((c) => c.id === activeMedia.id);
      selectTV(tvChannels[(idx + delta + tvChannels.length) % tvChannels.length]);
    } else if (musicQueue.length > 0) {
      const idx = musicQueue.findIndex((t) => t.id === activeMedia.id);
      selectTrack(musicQueue[(idx + delta + musicQueue.length) % musicQueue.length], musicQueue);
    }
  };

  const handleOpenCarMode = async () => {
    setCarMode(true);
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // ignore unsupported fullscreen
    }
  };

  const handleExitCarMode = async () => {
    setCarMode(false);
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
    } catch {
      // ignore
    }
  };

  const handleAddPlaylist = (playlist: M3UPlaylist, newChannels: TVChannel[]) => {
    setPlaylists((prev) => [playlist, ...prev]);
    setTvChannels((prev) => [...newChannels, ...prev]);
  };

  const handleRemovePlaylist = (playlistId: string) => {
    setPlaylists((prev) => prev.filter((p) => p.id !== playlistId));
    setTvChannels((prev) => prev.filter((c) => c.playlistId !== playlistId));
  };

  const handleTogglePlaylistEnabled = (playlistId: string) => {
    setPlaylists((prev) =>
      prev.map((p) => (p.id === playlistId ? {...p, enabled: !p.enabled} : p))
    );
  };

  const handleRefreshPlaylist = async (playlist: M3UPlaylist) => {
    if (!playlist.sourceUrl) return;
    try {
      const resp = await fetch(playlist.sourceUrl);
      if (!resp.ok) return;
      const text = await resp.text();
      const parsed = parseM3U(text, playlist.id, playlist.name, playlist.sourceUrl);
      if (parsed.length === 0) return;
      setTvChannels((prev) => [...parsed, ...prev.filter((c) => c.playlistId !== playlist.id)]);
      setPlaylists((prev) =>
        prev.map((p) =>
          p.id === playlist.id
            ? {...p, channelCount: parsed.length, updatedAt: new Date().toISOString()}
            : p
        )
      );
    } catch {
      // direct CORS fetch failed; ignore silently during background refresh
    }
  };

  const handleUploadLocalAudio = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const added: MusicTrack[] = Array.from(files).map((file, idx) => ({
      id: `local-${Date.now().toString(36)}-${idx}`,
      title: file.name.replace(/\.(mp3|m4a|wav|ogg|flac|aac)$/i, ''),
      artist: 'Cihazımdaki dosya',
      genre: 'Yerel',
      previewUrl: URL.createObjectURL(file),
      isLocal: true,
    }));
    setLocalTracks((prev) => [...added, ...prev]);
    if (added[0]) selectTrack(added[0], [...added, ...localTracks]);
  };

  const handleRemoveLocalTrack = (id: string) => {
    setLocalTracks((prev) => {
      const target = prev.find((t) => t.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((t) => t.id !== id);
    });
  };

  const toggleFav = (list: string[], setter: React.Dispatch<React.SetStateAction<string[]>>, id: string) => {
    setter(list.includes(id) ? list.filter((x) => x !== id) : [id, ...list]);
  };

  const handleToggleFavTrack = (track: MusicTrack) => {
    setFavTracks((prev) =>
      prev.some((t) => t.id === track.id)
        ? prev.filter((t) => t.id !== track.id)
        : [track, ...prev]
    );
  };

  const handleAddTripNote = (note: Omit<TripNote, 'id' | 'createdAt'>) => {
    setTripNotes((prev) => [
      {
        ...note,
        id: `note-${Date.now().toString(36)}`,
        createdAt: new Date().toISOString(),
      },
      ...prev,
    ]);
  };

  const handleVoiceCommand = (raw: string): string => {
    const q = raw.toLocaleLowerCase('tr-TR');
    if (q.includes('duraklat') || q.includes('durdur') || q.includes('sus')) {
      setIsPlaying(false);
      return 'Oynatma duraklatıldı.';
    }
    if (q.includes('devam') || (q === 'çal' || q === 'oynat')) {
      setIsPlaying(true);
      return 'Oynatma başlatıldı.';
    }
    if (q.includes('canlı tv') || q.includes('televizyon') || q === 'tv') {
      setActiveTab('tv');
      return 'Canlı TV ekranı açıldı.';
    }
    if (q.includes('trt fm')) {
      const st = allRadios.find((r) => r.id === 'trt-fm');
      if (st) selectRadio(st);
      setActiveTab('radio');
      return 'TRT FM açılıyor.';
    }
    if (q.includes('radyo')) {
      setActiveTab('radio');
      return 'Radyo açıldı.';
    }
    if (q.includes('müzik') || q.includes('şarkı')) {
      setActiveTab('music');
      return 'Müzik ekranı açıldı.';
    }
    if (q.includes('simülasyon')) {
      toggleSimulation();
      setActiveTab('gauges');
      return telemetry.mode === 'simulation' ? 'Simülasyon durduruldu.' : 'Sürüş simülasyonu başlatıldı.';
    }
    if (q.includes('kadran') || q.includes('hız')) {
      setActiveTab('gauges');
      return 'Kadranlar açıldı.';
    }
    if (q.includes('namaz') || q.includes('vakit') || q.includes('yolculuk')) {
      setActiveTab('trip');
      return 'Yolculuk ve namaz vakitleri açıldı.';
    }
    if (q.includes('yakıt') || q.includes('benzin') || q.includes('mazot')) {
      const amountMatch = q.match(/(\d+(?:[.,]\d+)?)/);
      const amount = amountMatch ? Number(amountMatch[1].replace(',', '.')) : undefined;
      handleAddTripNote({
        text: raw.trim(),
        category: 'yakit',
        amountTry: amount,
      });
      setActiveTab('trip');
      return amount ? `${amount} TL yakıt notu kaydedildi.` : 'Yakıt notu kaydedildi.';
    }
    if (q.includes('ayar')) {
      setShowSettings(true);
      return 'Ayarlar açıldı.';
    }
    if (q.includes('ana sayfa')) {
      setActiveTab('home');
      return 'Ana sayfa açıldı.';
    }
    return 'Anlaşılamadı. “Canlı TV aç”, “TRT FM çal”, “Kadranlar” veya “Yakıt notu 1500 TL” diyebilirsin.';
  };

  const navItems: Array<{id: TabId; label: string; icon: React.ComponentType<{className?: string}>}> = [
    {id: 'home', label: 'Ana', icon: Home},
    {id: 'music', label: 'Müzik', icon: Music},
    {id: 'radio', label: 'Radyo', icon: AudioLines},
    {id: 'tv', label: 'TV', icon: Tv},
    {id: 'gauges', label: 'Kadran', icon: Gauge},
    {id: 'library', label: 'Dosya', icon: Download},
    {id: 'trip', label: 'Yol', icon: Route},
  ];

  const audioOnlyForced =
    settings.audioOnlyAboveSpeed && telemetry.mode !== 'idle' && telemetry.speedKmh > 15;

  const scaleClass =
    settings.buttonScale === 130
      ? 'text-[1.06rem]'
      : settings.buttonScale === 115
        ? 'text-[1.03rem]'
        : '';

  return (
    <div
      data-accent={settings.accent}
      className={`min-h-screen bg-[#0b0d0c] text-[#f4f2ee] flex flex-col ${scaleClass}`}
    >
      {/* Hidden shared audio engine for Radio / Music / Local tracks */}
      <audio
        ref={audioRef}
        onTimeUpdate={(e) => setAudioProgress(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          setAudioDuration(Number.isFinite(d) && d > 0 ? d : 30);
        }}
        onEnded={() => {
          if (activeMedia?.kind === 'music' || activeMedia?.kind === 'local') {
            stepActiveMedia(1);
          }
        }}
        onError={() => {
          if (activeMedia && activeMedia.kind !== 'tv') {
            setIsPlaying(false);
          }
        }}
      />

      {/* Android Auto / Car Mode Left Rail */}
      {carMode && (
        <aside className="fixed left-0 top-0 bottom-0 z-40 w-[88px] bg-[#0e100f] border-r border-white/10 flex flex-col items-center justify-between py-4 px-2">
          <div className="flex flex-col items-center gap-1">
            <span className="text-base font-mono font-bold text-white tabular-nums">
              {clockLabel}
            </span>
            <span className="text-[11px] font-mono text-[var(--mola-accent)] tabular-nums">
              {telemetry.speedKmh} km/s
            </span>
          </div>

          <nav className="flex flex-col items-center gap-2">
            {navItems.slice(0, 6).map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  title={item.label}
                  className={`w-14 h-12 rounded-2xl flex items-center justify-center transition cursor-pointer ${
                    active
                      ? 'bg-[var(--mola-accent)] text-[var(--mola-accent-ink)]'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-6 h-6" />
                </button>
              );
            })}
          </nav>

          <div className="flex flex-col items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowVoice(true)}
              aria-label="Sesli asistan"
              className="w-14 h-14 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] flex items-center justify-center shadow-xl cursor-pointer"
            >
              <Mic className="w-6 h-6" />
            </button>
            <button
              type="button"
              onClick={() => void handleExitCarMode()}
              title="Araba modundan çık"
              className="w-12 h-10 rounded-xl bg-white/8 hover:bg-white/14 flex items-center justify-center text-white/75 cursor-pointer"
            >
              <Minimize2 className="w-4 h-4" />
            </button>
          </div>
        </aside>
      )}

      {/* Main Content Container */}
      <main
        className={`flex-1 w-full mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 transition-all ${
          carMode ? 'pl-[104px] pr-5 pb-6 max-w-none' : 'max-w-6xl pb-28'
        }`}
      >
        {activeTab === 'home' && (
          <HomeView
            activeMedia={activeMedia}
            isPlaying={isPlaying}
            tvChannelCount={tvChannels.length}
            radioStationCount={allRadios.length}
            localTrackCount={localTracks.length}
            speedKmh={telemetry.speedKmh}
            onNavigate={setActiveTab}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onPrev={() => stepActiveMedia(-1)}
            onNext={() => stepActiveMedia(1)}
            onOpenCarMode={() => void handleOpenCarMode()}
            carMode={carMode}
          />
        )}

        {activeTab === 'tv' && (
          <LiveTVView
            channels={tvChannels}
            playlists={playlists}
            favoriteIds={favTVIds}
            activeChannel={activeTVChannel}
            isPlaying={activeMedia?.kind === 'tv' ? isPlaying : false}
            useStreamProxy={settings.useStreamProxy}
            audioOnlyForced={audioOnlyForced}
            onSelectChannel={selectTV}
            onTogglePlay={() => {
              if (activeMedia?.kind === 'tv') setIsPlaying((p) => !p);
              else if (tvChannels[0]) selectTV(tvChannels[0]);
            }}
            onToggleFavorite={(id) => toggleFav(favTVIds, setFavTVIds, id)}
            onAddPlaylist={handleAddPlaylist}
            onRemovePlaylist={handleRemovePlaylist}
            onTogglePlaylistEnabled={handleTogglePlaylistEnabled}
            onRefreshPlaylist={handleRefreshPlaylist}
            onToggleProxy={() =>
              setSettings((prev) => ({...prev, useStreamProxy: !prev.useStreamProxy}))
            }
            onPlayingStateChange={(playing) => {
              if (activeMedia?.kind === 'tv') setIsPlaying(playing);
            }}
            carMode={carMode}
          />
        )}

        {activeTab === 'radio' && (
          <RadioView
            stations={allRadios}
            favoriteIds={favRadioIds}
            activeStation={activeRadioStation}
            isPlaying={activeMedia?.kind === 'radio' ? isPlaying : false}
            onSelectStation={selectRadio}
            onTogglePlay={() => {
              if (activeMedia?.kind === 'radio') setIsPlaying((p) => !p);
              else if (allRadios[0]) selectRadio(allRadios[0]);
            }}
            onToggleFavorite={(id) => toggleFav(favRadioIds, setFavRadioIds, id)}
            onAddStation={(station) => setCustomRadios((prev) => [station, ...prev])}
          />
        )}

        {activeTab === 'music' && (
          <MusicView
            activeTrack={activeMusicTrack}
            isPlaying={
              (activeMedia?.kind === 'music' || activeMedia?.kind === 'local') && isPlaying
            }
            progress={audioProgress}
            duration={audioDuration}
            favoriteIds={favTracks.map((t) => t.id)}
            onSelectTrack={selectTrack}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            onSeek={(t) => {
              if (audioRef.current) audioRef.current.currentTime = t;
              setAudioProgress(t);
            }}
            onPrev={() => stepActiveMedia(-1)}
            onNext={() => stepActiveMedia(1)}
            onToggleFavorite={handleToggleFavTrack}
          />
        )}

        {activeTab === 'gauges' && (
          <GaugesView
            selectedTheme={settings.homeGauge}
            telemetry={telemetry}
            onSelectTheme={(theme) => setSettings((prev) => ({...prev, homeGauge: theme}))}
            onToggleSimulation={toggleSimulation}
            onStartGps={startGps}
            onStopTelemetry={stopAll}
          />
        )}

        {activeTab === 'library' && (
          <LibraryView
            localTracks={localTracks}
            favoriteTracks={favTracks}
            favoriteRadioStations={allRadios.filter((r) => favRadioIds.includes(r.id))}
            favoriteTVChannels={tvChannels.filter((c) => favTVIds.includes(c.id))}
            activeId={activeMedia?.id}
            onUploadLocalAudio={handleUploadLocalAudio}
            onRemoveLocalTrack={handleRemoveLocalTrack}
            onPlayTrack={(track, list) => {
              selectTrack(track, list);
              setActiveTab('music');
            }}
            onPlayRadio={(st) => {
              selectRadio(st);
              setActiveTab('radio');
            }}
            onPlayTV={(ch) => {
              selectTV(ch);
              setActiveTab('tv');
            }}
          />
        )}

        {activeTab === 'trip' && (
          <TripView
            telemetry={telemetry}
            settings={settings}
            notes={tripNotes}
            onToggleSimulation={toggleSimulation}
            onStartGps={startGps}
            onResetTrip={resetTrip}
            onChangeCity={(city) => setSettings((prev) => ({...prev, selectedCity: city}))}
            onAddNote={handleAddTripNote}
            onRemoveNote={(id) => setTripNotes((prev) => prev.filter((n) => n.id !== id))}
          />
        )}
      </main>

      {/* Bottom Floating Navigation Dock + Sage Green Mic Button (matching Screenshots 1–4) */}
      {!carMode && (
        <div className="fixed inset-x-0 bottom-0 z-30 flex justify-center px-2.5 pb-safe pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-full bg-[#171a18]/92 backdrop-blur-xl border border-white/10 shadow-[0_14px_40px_rgba(0,0,0,0.65)] max-w-full">
            <nav className="flex items-center gap-0.5 sm:gap-1 overflow-x-auto no-scrollbar">
              {navItems.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    aria-label={item.label}
                    title={item.label}
                    className={`min-w-[40px] sm:min-w-[46px] h-[44px] sm:h-[48px] px-2.5 rounded-full flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#364236] text-[#e7f0e6]'
                        : 'text-white/65 hover:text-white hover:bg-white/8'
                    }`}
                  >
                    <Icon className="w-[19px] h-[19px] sm:w-[21px] sm:h-[21px]" />
                    <span className="hidden md:inline text-xs font-medium whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setShowSettings(true)}
                aria-label="Ayarlar"
                title="Ayarlar"
                className="min-w-[40px] sm:min-w-[46px] h-[44px] sm:h-[48px] px-2.5 rounded-full flex items-center justify-center text-white/65 hover:text-white hover:bg-white/8 transition cursor-pointer shrink-0"
              >
                <Settings className="w-[19px] h-[19px] sm:w-[21px] sm:h-[21px]" />
              </button>
            </nav>

            <button
              type="button"
              onClick={() => setShowVoice(true)}
              aria-label="Sesli asistan"
              title="Sesli asistan"
              className="w-[46px] h-[46px] sm:w-[52px] sm:h-[52px] rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95 flex items-center justify-center shadow-lg transition cursor-pointer shrink-0"
            >
              <Mic className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </div>
        </div>
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdate={(patch) => setSettings((prev) => ({...prev, ...patch}))}
          onClose={() => setShowSettings(false)}
          onOpenCarMode={() => void handleOpenCarMode()}
        />
      )}

      {showVoice && (
        <VoiceAssistantModal
          voiceFeedback={settings.voiceFeedback}
          onExecuteCommand={handleVoiceCommand}
          onClose={() => setShowVoice(false)}
        />
      )}
    </div>
  );
}
