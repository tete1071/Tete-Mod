import React, {useEffect, useState} from 'react';
import {
  Loader2,
  Music2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Star,
} from 'lucide-react';
import type {MusicTrack} from '../types';

interface MusicViewProps {
  activeTrack: MusicTrack | null;
  isPlaying: boolean;
  progress: number;
  duration: number;
  favoriteIds: string[];
  onSelectTrack: (track: MusicTrack, list: MusicTrack[]) => void;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleFavorite: (track: MusicTrack) => void;
}

const GENRES = [
  {id: 'tumu', label: 'Tümü', query: 'türkçe pop hit'},
  {id: 'arabesk', label: 'Arabesk', query: 'türkçe arabesk'},
  {id: 'pop', label: 'Pop', query: 'türkçe pop'},
  {id: 'rock', label: 'Rock', query: 'anadolu rock türkçe'},
  {id: 'turku', label: 'Türkü', query: 'türkü bağlama'},
  {id: 'caz', label: 'Caz', query: 'turkish jazz'},
];

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export const MusicView: React.FC<MusicViewProps> = ({
  activeTrack,
  isPlaying,
  progress,
  duration,
  favoriteIds,
  onSelectTrack,
  onTogglePlay,
  onSeek,
  onPrev,
  onNext,
  onToggleFavorite,
}) => {
  const [genre, setGenre] = useState('tumu');
  const [searchInput, setSearchInput] = useState('');
  const [tracks, setTracks] = useState<MusicTrack[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchTracks = async (query: string, genreLabel: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(query)}&country=TR&media=music&entity=song&limit=16`
      );
      if (!resp.ok) throw new Error('Arama başarısız');
      const data = (await resp.json()) as {
        results?: Array<{
          trackId: number;
          trackName: string;
          artistName: string;
          collectionName?: string;
          primaryGenreName?: string;
          previewUrl?: string;
          artworkUrl100?: string;
          trackTimeMillis?: number;
        }>;
      };
      const items: MusicTrack[] = (data.results || [])
        .filter((r) => r.previewUrl && r.trackName)
        .map((r) => ({
          id: `it-${r.trackId}`,
          title: r.trackName,
          artist: r.artistName,
          album: r.collectionName,
          genre: r.primaryGenreName || genreLabel,
          previewUrl: r.previewUrl!,
          artwork: r.artworkUrl100?.replace('100x100bb', '400x400bb'),
          durationSec: 30,
        }));
      setTracks(items);
    } catch {
      setError('Müzik servisine bağlanılamadı. Tekrar deneyin.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const activeGenre = GENRES.find((g) => g.id === genre) || GENRES[0];
    void fetchTracks(activeGenre.query, activeGenre.label);
  }, [genre]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchInput.trim()) return;
    void fetchTracks(searchInput.trim(), 'Arama');
  };

  return (
    <div className="space-y-6">
      {/* Main Music Player Card */}
      <div className="relative overflow-hidden rounded-[32px] bg-gradient-to-b from-[#231d19] via-[#131513] to-[#0f1110] border border-white/8 p-6 sm:p-8 flex flex-col items-center text-center">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-[26px] bg-[#262a2a] border border-white/10 overflow-hidden flex items-center justify-center mb-5 shadow-2xl">
          {activeTrack?.artwork ? (
            <img
              src={activeTrack.artwork}
              alt={activeTrack.title}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : (
            <Music2 className="w-11 h-11 text-white/85" />
          )}
        </div>

        <h1 className="text-xl sm:text-2xl font-display font-bold text-white max-w-md truncate">
          {activeTrack ? activeTrack.title : 'Bir şarkı seç'}
        </h1>
        <p className="text-sm text-white/55 mt-1 max-w-md truncate">
          {activeTrack ? activeTrack.artist : 'Türkçe müzik · 30 sn önizleme'}
        </p>

        {/* Seek bar */}
        <div className="w-full max-w-md mt-6 flex items-center gap-3">
          <span className="text-xs font-mono text-white/60 tabular-nums w-10 text-right">
            {formatTime(progress)}
          </span>
          <input
            type="range"
            min={0}
            max={duration > 0 ? duration : 30}
            step={0.1}
            value={Math.min(progress, duration || 30)}
            onChange={(e) => onSeek(Number(e.target.value))}
            aria-label="İlerleme"
            className="flex-1 accent-[#9fb49f] cursor-pointer"
          />
          <span className="text-xs font-mono text-white/60 tabular-nums w-10 text-left">
            {formatTime(duration)}
          </span>
        </div>

        {/* Transport buttons */}
        <div className="flex items-center justify-center gap-5 mt-6">
          <button
            type="button"
            onClick={onPrev}
            aria-label="Önceki şarkı"
            className="w-14 h-14 rounded-full bg-[#3a2e28]/90 hover:bg-[#493a32] flex items-center justify-center text-white transition cursor-pointer"
          >
            <SkipBack className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              if (!activeTrack && tracks[0]) onSelectTrack(tracks[0], tracks);
              else onTogglePlay();
            }}
            aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
            className="w-[74px] h-[74px] rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95 flex items-center justify-center shadow-xl transition cursor-pointer"
          >
            {isPlaying && activeTrack ? (
              <Pause className="w-8 h-8 fill-current" />
            ) : (
              <Play className="w-8 h-8 fill-current ml-1" />
            )}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Sonraki şarkı"
            className="w-14 h-14 rounded-full bg-[#3a2e28]/90 hover:bg-[#493a32] flex items-center justify-center text-white transition cursor-pointer"
          >
            <SkipForward className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Heading + Search Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h2 className="text-2xl font-display font-bold text-white">Müzik</h2>
        <form onSubmit={handleSearch} className="flex items-center flex-1 sm:max-w-md rounded-full bg-[#181c1a] border border-white/10 p-1">
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Şarkı veya sanatçı ara"
            className="flex-1 bg-transparent px-4 text-sm text-white placeholder:text-white/40 focus:outline-none"
          />
          <button
            type="submit"
            className="h-10 px-5 rounded-full bg-[#242926] hover:bg-[#2e3431] text-sm font-medium text-white transition cursor-pointer whitespace-nowrap shrink-0"
          >
            Ara
          </button>
        </form>
      </div>

      {/* Genre chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {GENRES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setGenre(g.id)}
            className={`h-10 px-5 rounded-full text-sm font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
              genre === g.id
                ? 'mola-chip-active'
                : 'bg-[#171a18] border-white/10 text-white/75 hover:text-white'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* Track Cards */}
      <div>
        <h3 className="text-lg font-display font-semibold text-white mb-3">Senin için</h3>
        {loading ? (
          <div className="py-12 flex items-center justify-center gap-2 text-white/60">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--mola-accent)]" />
            <span className="text-sm">Şarkılar yükleniyor…</span>
          </div>
        ) : error ? (
          <div className="mola-card rounded-2xl p-6 text-center text-sm text-white/65">{error}</div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {tracks.map((track) => {
              const active = activeTrack?.id === track.id;
              const fav = favoriteIds.includes(track.id);
              return (
                <div
                  key={track.id}
                  onClick={() => onSelectTrack(track, tracks)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectTrack(track, tracks);
                    }
                  }}
                  className={`group rounded-2xl p-2.5 border transition cursor-pointer mola-card-interactive ${
                    active
                      ? 'mola-chip-active'
                      : 'bg-[#141715] border-white/6 hover:bg-[#1a1e1c]'
                  }`}
                >
                  <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#1e2220] mb-2.5">
                    {track.artwork ? (
                      <img
                        src={track.artwork}
                        alt={track.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Music2 className="w-8 h-8 text-white/30" />
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleFavorite(track);
                      }}
                      aria-label="Favorilere kaydet"
                      className={`absolute top-2 right-2 w-8 h-8 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center transition cursor-pointer ${
                        fav ? 'text-[#e8a876]' : 'text-white/80 hover:text-white'
                      }`}
                    >
                      <Star className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-white truncate px-0.5">{track.title}</p>
                  <p className="text-xs text-white/55 truncate px-0.5 mt-0.5">{track.artist}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
