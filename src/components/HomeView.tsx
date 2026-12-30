import React from 'react';
import {
  AudioLines,
  Download,
  Gauge,
  Music,
  Pause,
  Play,
  Route,
  SkipBack,
  SkipForward,
  Tv,
} from 'lucide-react';
import type {ActiveMedia, TabId} from '../types';
import {APP_ASSETS} from '../data/defaults';

interface HomeViewProps {
  activeMedia: ActiveMedia | null;
  isPlaying: boolean;
  tvChannelCount: number;
  radioStationCount: number;
  localTrackCount: number;
  speedKmh: number;
  onNavigate: (tab: TabId) => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onOpenCarMode: () => void;
  carMode?: boolean;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'Günaydın';
  if (hour >= 12 && hour < 18) return 'İyi günler';
  if (hour >= 18 && hour < 23) return 'İyi akşamlar';
  return 'İyi geceler';
}

export const HomeView: React.FC<HomeViewProps> = ({
  activeMedia,
  isPlaying,
  tvChannelCount,
  radioStationCount,
  localTrackCount,
  speedKmh,
  onNavigate,
  onTogglePlay,
  onPrev,
  onNext,
  onOpenCarMode,
  carMode = false,
}) => {
  const sourceLabel = activeMedia
    ? activeMedia.kind === 'tv'
      ? 'CANLI TV'
      : activeMedia.kind === 'radio'
        ? 'RADYO'
        : activeMedia.kind === 'local'
          ? 'TELEFONUM'
          : 'MÜZİK'
    : 'RADYO';

  const title = activeMedia?.title || 'SomaFM · Secret Agent';
  const statusLabel = isPlaying && activeMedia ? 'ÇALIYOR' : 'HAZIR';

  return (
    <div className="space-y-6">
      {/* Header matching Screenshot 1 */}
      <div className="flex items-center justify-between gap-4 pt-1">
        <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-tight text-white">
          {getGreeting()}
        </h1>
        {!carMode && (
          <button
            type="button"
            onClick={onOpenCarMode}
            className="h-10 px-5 rounded-full border border-white/25 bg-white/[0.04] hover:bg-white/[0.1] text-sm font-medium text-white transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            Arabada aç
          </button>
        )}
      </div>

      {/* Hero Split on Desktop, Stacked on Mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Hero Now Playing Card with sculpted copper M emblem */}
        <div
          onClick={() =>
            onNavigate(
              activeMedia?.kind === 'tv'
                ? 'tv'
                : activeMedia?.kind === 'music'
                  ? 'music'
                  : activeMedia?.kind === 'local'
                    ? 'library'
                    : 'radio'
            )
          }
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onNavigate(activeMedia?.kind === 'tv' ? 'tv' : 'radio');
            }
          }}
          className="lg:col-span-7 relative overflow-hidden rounded-[32px] bg-[#080908] border border-white/10 min-h-[290px] sm:min-h-[340px] flex flex-col justify-between p-6 sm:p-8 cursor-pointer group"
        >
          <img
            src={APP_ASSETS.heroEmblem}
            alt="Mola Drive"
            className="absolute inset-0 w-full h-full object-cover opacity-90 group-hover:scale-[1.02] transition-transform duration-500"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/82 via-black/42 to-black/15" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/78 via-transparent to-black/25" />

          <div className="relative z-10 max-w-md pt-4 sm:pt-8">
            <p className="text-xs font-semibold tracking-[0.18em] text-[#b4c4b2]">
              {sourceLabel}
            </p>
            <h2 className="text-3xl sm:text-4xl font-display font-bold text-white leading-[1.12] mt-2 drop-shadow-lg">
              {title}
            </h2>
            <div className="flex items-center gap-2 mt-3 text-xs font-semibold tracking-[0.12em] text-white/75">
              <span
                className={`w-2.5 h-2.5 rounded-full ${
                  isPlaying && activeMedia ? 'bg-[var(--mola-accent)] animate-pulse' : 'bg-white/40'
                }`}
              />
              <span>{statusLabel}</span>
              {activeMedia?.kind === 'tv' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>CANLI</span>
                </>
              )}
            </div>
          </div>

          <div
            className="relative z-10 flex items-center gap-3.5 pt-6"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={onPrev}
              aria-label="Önceki"
              className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/12 flex items-center justify-center text-white transition cursor-pointer"
            >
              <SkipBack className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className="w-[74px] h-[74px] rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95 flex items-center justify-center shadow-2xl transition cursor-pointer"
            >
              {isPlaying && activeMedia ? (
                <Pause className="w-8 h-8 fill-current" />
              ) : (
                <Play className="w-8 h-8 fill-current ml-1" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Sonraki"
              className="w-14 h-14 rounded-full bg-white/10 hover:bg-white/18 backdrop-blur-md border border-white/12 flex items-center justify-center text-white transition cursor-pointer"
            >
              <SkipForward className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Highlighted Live TV & Gauges Right Column on Desktop */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-4">
          {/* Canlı TV Featured Bento Card */}
          <button
            type="button"
            onClick={() => onNavigate('tv')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-5 min-h-[155px] flex items-end justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.liveTv}
              alt="Canlı TV"
              className="absolute right-0 top-0 h-full w-3/4 object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#131614] via-[#131614]/82 to-transparent" />
            <div className="relative z-10 flex flex-col justify-between h-full w-full">
              <div className="w-11 h-11 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)] mb-4">
                <Tv className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-white/60 tabular-nums">
                  M3U · {tvChannelCount} kanal
                </p>
                <p className="text-xl font-display font-bold text-white leading-tight">
                  Canlı TV
                </p>
              </div>
            </div>
          </button>

          {/* Kadranlar Featured Card */}
          <button
            type="button"
            onClick={() => onNavigate('gauges')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-5 min-h-[155px] flex items-end justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.gaugeCluster}
              alt="Kadranlar"
              className="absolute right-[-16px] top-1/2 -translate-y-1/2 h-[125%] w-[62%] object-cover rounded-full opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#131614] via-[#131614]/78 to-transparent" />
            <div className="relative z-10 flex flex-col justify-between h-full w-full">
              <div className="w-11 h-11 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)] mb-4">
                <Gauge className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs text-white/60 tabular-nums">
                  {speedKmh > 0 ? `${speedKmh} km/s` : '8 görünüm'}
                </p>
                <p className="text-xl font-display font-bold text-white leading-tight">
                  Kadranlar
                </p>
              </div>
            </div>
          </button>
        </div>
      </div>

      {/* Hızlı erişim section */}
      <div className="space-y-3.5">
        <h2 className="text-xl font-display font-semibold text-white">Hızlı erişim</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {/* Müzik */}
          <button
            type="button"
            onClick={() => onNavigate('music')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-4 sm:p-5 min-h-[142px] flex flex-col justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.vinylTurntable}
              alt="Türkçe Müzik"
              className="absolute -right-6 -bottom-4 w-32 h-32 object-cover rounded-full opacity-80 group-hover:rotate-12 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#151816] via-[#151816]/65 to-transparent" />
            <div className="relative z-10 w-10 h-10 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)]">
              <Music className="w-5 h-5" />
            </div>
            <div className="relative z-10">
              <p className="text-xs text-white/60">Türkçe</p>
              <p className="text-lg font-display font-bold text-white leading-tight">Müzik</p>
            </div>
          </button>

          {/* Canlı Radyo */}
          <button
            type="button"
            onClick={() => onNavigate('radio')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-4 sm:p-5 min-h-[142px] flex flex-col justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.vintageRadio}
              alt="Canlı Radyo"
              className="absolute -right-3 bottom-0 w-36 h-28 object-contain opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#151816] via-[#151816]/65 to-transparent" />
            <div className="relative z-10 w-10 h-10 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)]">
              <AudioLines className="w-5 h-5" />
            </div>
            <div className="relative z-10">
              <p className="text-xs text-white/60 tabular-nums">Canlı · {radioStationCount}</p>
              <p className="text-lg font-display font-bold text-white leading-tight">Radyo</p>
            </div>
          </button>

          {/* Telefonum */}
          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-4 sm:p-5 min-h-[142px] flex flex-col justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.vinylTurntable}
              alt="Telefonum"
              className="absolute -right-6 -bottom-4 w-32 h-32 object-cover rounded-full opacity-70 group-hover:rotate-12 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#151816] via-[#151816]/65 to-transparent" />
            <div className="relative z-10 w-10 h-10 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)]">
              <Download className="w-5 h-5" />
            </div>
            <div className="relative z-10">
              <p className="text-xs text-white/60 tabular-nums">
                {localTrackCount > 0 ? `${localTrackCount} dosya` : 'Şarkılarım'}
              </p>
              <p className="text-lg font-display font-bold text-white leading-tight">Telefonum</p>
            </div>
          </button>

          {/* Yolculuk */}
          <button
            type="button"
            onClick={() => onNavigate('trip')}
            className="relative overflow-hidden rounded-[26px] mola-card mola-card-interactive p-4 sm:p-5 min-h-[142px] flex flex-col justify-between text-left cursor-pointer group"
          >
            <img
              src={APP_ASSETS.tripRoute}
              alt="Yolculuk"
              className="absolute -right-2 bottom-0 w-32 h-28 object-cover rounded-2xl opacity-90 group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#151816] via-[#151816]/62 to-transparent" />
            <div className="relative z-10 w-10 h-10 rounded-full bg-[var(--mola-accent)] flex items-center justify-center text-[var(--mola-accent-ink)]">
              <Route className="w-5 h-5" />
            </div>
            <div className="relative z-10">
              <p className="text-xs text-white/60">Araçta &amp; Vakitler</p>
              <p className="text-lg font-display font-bold text-white leading-tight">Yolculuk</p>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
