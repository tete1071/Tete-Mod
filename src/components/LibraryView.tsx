import React from 'react';
import {
  FileAudio,
  Music2,
  Play,
  Radio,
  Star,
  Trash2,
  Tv,
  Upload,
} from 'lucide-react';
import type {MusicTrack, RadioStation, TVChannel} from '../types';

interface LibraryViewProps {
  localTracks: MusicTrack[];
  favoriteTracks: MusicTrack[];
  favoriteRadioStations: RadioStation[];
  favoriteTVChannels: TVChannel[];
  activeId?: string;
  onUploadLocalAudio: (files: FileList | null) => void;
  onRemoveLocalTrack: (id: string) => void;
  onPlayTrack: (track: MusicTrack, list: MusicTrack[]) => void;
  onPlayRadio: (station: RadioStation) => void;
  onPlayTV: (channel: TVChannel) => void;
}

export const LibraryView: React.FC<LibraryViewProps> = ({
  localTracks,
  favoriteTracks,
  favoriteRadioStations,
  favoriteTVChannels,
  activeId,
  onUploadLocalAudio,
  onRemoveLocalTrack,
  onPlayTrack,
  onPlayRadio,
  onPlayTV,
}) => {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-display font-bold text-white">Telefonum</h1>
          <p className="text-xs text-white/55 mt-0.5">
            Cihazından müzik dosyası ekle ve favori yayınlarına tek yerden ulaş.
          </p>
        </div>

        <label className="h-11 px-5 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center gap-2 hover:opacity-95 transition cursor-pointer whitespace-nowrap shrink-0">
          <Upload className="w-4 h-4" />
          Ses dosyası ekle
          <input
            type="file"
            accept="audio/*"
            multiple
            onChange={(e) => {
              onUploadLocalAudio(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>
      </div>

      {/* Local audio files */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-display font-semibold text-white">
            Şarkılarım ({localTracks.length})
          </h2>
        </div>

        {localTracks.length === 0 ? (
          <label className="mola-card rounded-[24px] p-8 flex flex-col items-center justify-center text-center cursor-pointer hover:border-white/20 transition">
            <div className="w-12 h-12 rounded-2xl bg-[var(--mola-accent)]/15 flex items-center justify-center text-[var(--mola-accent)] mb-3">
              <FileAudio className="w-6 h-6" />
            </div>
            <p className="text-base font-medium text-white">Henüz cihazdan dosya eklenmedi</p>
            <p className="text-xs text-white/55 mt-1 max-w-sm">
              MP3, M4A, WAV veya OGG dosyalarını seçip internetsiz araç içinde dinleyebilirsin.
            </p>
            <input
              type="file"
              accept="audio/*"
              multiple
              onChange={(e) => {
                onUploadLocalAudio(e.target.files);
                e.target.value = '';
              }}
              className="sr-only"
            />
          </label>
        ) : (
          <div className="space-y-2">
            {localTracks.map((track) => {
              const active = activeId === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track, localTracks)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onPlayTrack(track, localTracks);
                    }
                  }}
                  className={`flex items-center justify-between gap-3 p-3.5 rounded-2xl border transition cursor-pointer ${
                    active ? 'mola-chip-active' : 'bg-[#161917] border-white/7 hover:bg-[#1c201d]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-white/8 flex items-center justify-center text-[var(--mola-accent)] shrink-0">
                      <Play className="w-4 h-4 fill-current" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                      <p className="text-xs text-white/50 truncate">{track.artist}</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveLocalTrack(track.id);
                    }}
                    aria-label="Sil"
                    className="w-9 h-9 rounded-full hover:bg-red-500/20 flex items-center justify-center text-white/55 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Favorites grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Favorite TV */}
        <div className="mola-card rounded-[24px] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
            <Tv className="w-4 h-4 text-[var(--mola-accent)]" />
            Favori TV ({favoriteTVChannels.length})
          </div>
          {favoriteTVChannels.length === 0 ? (
            <p className="text-xs text-white/45">Henüz favori kanal eklenmedi.</p>
          ) : (
            <div className="space-y-2">
              {favoriteTVChannels.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onPlayTV(ch)}
                  className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer"
                >
                  <span className="text-sm text-white truncate">{ch.name}</span>
                  <Star className="w-3.5 h-3.5 text-[#e8a876] fill-current shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Favorite Radio */}
        <div className="mola-card rounded-[24px] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
            <Radio className="w-4 h-4 text-[var(--mola-accent)]" />
            Favori Radyo ({favoriteRadioStations.length})
          </div>
          {favoriteRadioStations.length === 0 ? (
            <p className="text-xs text-white/45">Henüz favori radyo eklenmedi.</p>
          ) : (
            <div className="space-y-2">
              {favoriteRadioStations.map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => onPlayRadio(st)}
                  className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer"
                >
                  <span className="text-sm text-white truncate">{st.name}</span>
                  <Star className="w-3.5 h-3.5 text-[#e8a876] fill-current shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Favorite Songs */}
        <div className="mola-card rounded-[24px] p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-display font-semibold text-white">
            <Music2 className="w-4 h-4 text-[var(--mola-accent)]" />
            Favori Şarkılar ({favoriteTracks.length})
          </div>
          {favoriteTracks.length === 0 ? (
            <p className="text-xs text-white/45">Henüz favori şarkı eklenmedi.</p>
          ) : (
            <div className="space-y-2">
              {favoriteTracks.map((tr) => (
                <button
                  key={tr.id}
                  type="button"
                  onClick={() => onPlayTrack(tr, favoriteTracks)}
                  className="w-full text-left flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className="text-sm text-white truncate">{tr.title}</p>
                    <p className="text-[11px] text-white/50 truncate">{tr.artist}</p>
                  </div>
                  <Star className="w-3.5 h-3.5 text-[#e8a876] fill-current shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
