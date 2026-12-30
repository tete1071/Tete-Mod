import React, {useEffect, useMemo, useRef, useState} from 'react';
import Hls from 'hls.js';
import {
  AlertCircle,
  Download,
  ExternalLink,
  FileUp,
  Headphones,
  ListPlus,
  Loader2,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  RefreshCw,
  Search,
  SkipBack,
  SkipForward,
  Star,
  Trash2,
  Tv,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type {M3UPlaylist, TVChannel} from '../types';
import {exportChannelsToM3U, parseM3U} from '../utils/m3uParser';
import {APP_ASSETS, PUBLIC_M3U_PACKS} from '../data/defaults';

interface LiveTVViewProps {
  channels: TVChannel[];
  playlists: M3UPlaylist[];
  favoriteIds: string[];
  activeChannel: TVChannel | null;
  isPlaying: boolean;
  useStreamProxy: boolean;
  audioOnlyForced: boolean;
  onSelectChannel: (channel: TVChannel) => void;
  onTogglePlay: () => void;
  onToggleFavorite: (id: string) => void;
  onAddPlaylist: (playlist: M3UPlaylist, newChannels: TVChannel[]) => void;
  onRemovePlaylist: (playlistId: string) => void;
  onTogglePlaylistEnabled: (playlistId: string) => void;
  onRefreshPlaylist: (playlist: M3UPlaylist) => Promise<void>;
  onToggleProxy: () => void;
  onPlayingStateChange: (playing: boolean) => void;
  carMode?: boolean;
}

type AddMode = 'url' | 'file' | 'text' | 'single';

export const LiveTVView: React.FC<LiveTVViewProps> = ({
  channels,
  playlists,
  favoriteIds,
  activeChannel,
  isPlaying,
  useStreamProxy,
  audioOnlyForced,
  onSelectChannel,
  onTogglePlay,
  onToggleFavorite,
  onAddPlaylist,
  onRemovePlaylist,
  onTogglePlaylistEnabled,
  onRefreshPlaylist,
  onToggleProxy,
  onPlayingStateChange,
  carMode = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const playerBoxRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [search, setSearch] = useState('');
  const [selectedGroup, setSelectedGroup] = useState('Tümü');
  const [showManager, setShowManager] = useState(false);
  const [addMode, setAddMode] = useState<AddMode>('url');

  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [audioOnly, setAudioOnly] = useState(false);
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [retryWithProxy, setRetryWithProxy] = useState(false);

  // Add playlist form state
  const [plName, setPlName] = useState('');
  const [plUrl, setPlUrl] = useState('');
  const [plText, setPlText] = useState('');
  const [singleName, setSingleName] = useState('');
  const [singleUrl, setSingleUrl] = useState('');
  const [singleGroup, setSingleGroup] = useState('Ulusal');
  const [formLoading, setFormLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [refreshingId, setRefreshingId] = useState<string | null>(null);

  const effectiveAudioOnly = audioOnly || audioOnlyForced;
  const shouldProxy = useStreamProxy || retryWithProxy;

  // Visible channels come only from enabled playlists
  const enabledPlaylistIds = useMemo(
    () => new Set(playlists.filter((p) => p.enabled).map((p) => p.id)),
    [playlists]
  );

  const visibleChannels = useMemo(
    () => channels.filter((ch) => enabledPlaylistIds.has(ch.playlistId)),
    [channels, enabledPlaylistIds]
  );

  const groups = useMemo(() => {
    const counts = new Map<string, number>();
    for (const ch of visibleChannels) {
      counts.set(ch.group, (counts.get(ch.group) || 0) + 1);
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g);
    return ['Tümü', 'Favoriler', ...sorted];
  }, [visibleChannels]);

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return visibleChannels.filter((ch) => {
      if (selectedGroup === 'Favoriler' && !favoriteIds.includes(ch.id)) return false;
      if (selectedGroup !== 'Tümü' && selectedGroup !== 'Favoriler' && ch.group !== selectedGroup) {
        return false;
      }
      if (!q) return true;
      return ch.name.toLowerCase().includes(q) || ch.group.toLowerCase().includes(q);
    });
  }, [visibleChannels, search, selectedGroup, favoriteIds]);

  // Reset per-channel proxy override when changing channel
  useEffect(() => {
    setRetryWithProxy(false);
  }, [activeChannel?.id]);

  // Attach HLS / native stream
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeChannel) {
      setStatus('idle');
      setErrorMsg(null);
      return;
    }

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const rawUrl = activeChannel.url;
    const playUrl = shouldProxy ? `/api/stream-proxy?url=${encodeURIComponent(rawUrl)}` : rawUrl;
    const isHlsUrl =
      /\.m3u8(\?|$)/i.test(rawUrl) ||
      /master|playlist|index|live/i.test(rawUrl.toLowerCase());

    setStatus('loading');
    setErrorMsg(null);

    if (isHlsUrl && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        backBufferLength: 30,
      });
      hlsRef.current = hls;
      hls.loadSource(playUrl);
      hls.attachMedia(video);

      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (isPlaying) {
          video.play().catch(() => {
            setStatus('idle');
            onPlayingStateChange(false);
          });
        } else {
          setStatus('idle');
        }
      });

      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            setStatus('error');
            setErrorMsg(
              shouldProxy
                ? 'Yayın kaynağı yanıt vermiyor veya bölge kısıtlamalı olabilir.'
                : 'Tarayıcı CORS nedeniyle yayını açamadı. "Proxy ile dene" butonuna basabilirsin.'
            );
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls.recoverMediaError();
          } else {
            hls.destroy();
            hlsRef.current = null;
            setStatus('error');
            setErrorMsg('Bu yayın biçimi tarayıcıda desteklenmiyor.');
          }
        }
      });
    } else if (video.canPlayType('application/vnd.apple.mpegurl') || !isHlsUrl) {
      video.src = playUrl;
      if (isPlaying) {
        video.play().catch(() => {
          setStatus('error');
          setErrorMsg('Yayın başlatılamadı. Proxy modunu deneyin veya bağlantıyı kontrol edin.');
        });
      }
    } else {
      setStatus('error');
      setErrorMsg('Bu cihazda HLS canlı yayın desteği bulunamadı.');
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChannel?.id, shouldProxy]);

  // Sync play/pause
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !activeChannel) return;
    if (isPlaying) {
      video.play().catch(() => {
        // handled by events
      });
    } else {
      video.pause();
    }
  }, [isPlaying, activeChannel]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = muted;
    video.volume = volume;
  }, [muted, volume]);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const el = playerBoxRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // ignore unsupported fullscreen
    }
  };

  const handlePiP = async () => {
    const video = videoRef.current;
    if (!video || !document.pictureInPictureEnabled) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await video.requestPictureInPicture();
      }
    } catch {
      // ignore
    }
  };

  const stepChannel = (delta: number) => {
    if (filteredChannels.length === 0) return;
    const list = filteredChannels;
    const idx = activeChannel ? list.findIndex((c) => c.id === activeChannel.id) : -1;
    const nextIdx = (idx + delta + list.length) % list.length;
    onSelectChannel(list[nextIdx]);
  };

  const handleImportPack = async (name: string, url: string) => {
    setFormError(null);
    setFormSuccess(null);
    setFormLoading(true);
    try {
      const resp = await fetch(`/api/m3u-proxy?url=${encodeURIComponent(url)}`);
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({error: 'Liste alınamadı.'}));
        throw new Error(errData.error || 'Liste indirilemedi.');
      }
      const text = await resp.text();
      const id = `pl-${Date.now().toString(36)}`;
      const parsed = parseM3U(text, id, name, url);
      if (parsed.length === 0) {
        throw new Error('Bu listede geçerli kanal bulunamadı.');
      }
      onAddPlaylist(
        {
          id,
          name,
          sourceType: 'url',
          sourceUrl: url,
          channelCount: parsed.length,
          updatedAt: new Date().toISOString(),
          enabled: true,
        },
        parsed
      );
      setFormSuccess(`${parsed.length} kanal "${name}" paketinden eklendi.`);
      onSelectChannel(parsed[0]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Paket eklenemedi.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleImportFromUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    const trimmed = plUrl.trim();
    if (!trimmed) {
      setFormError('Lütfen bir M3U / M3U8 listesi bağlantısı girin.');
      return;
    }

    setFormLoading(true);
    try {
      const resp = await fetch(`/api/m3u-proxy?url=${encodeURIComponent(trimmed)}`);
      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({error: 'Liste alınamadı.'}));
        throw new Error(errData.error || 'Liste indirilemedi.');
      }
      const text = await resp.text();
      const id = `pl-${Date.now().toString(36)}`;
      const name = plName.trim() || (() => {
        try {
          return new URL(trimmed).hostname;
        } catch {
          return 'Yeni M3U Listesi';
        }
      })();
      const parsed = parseM3U(text, id, name, trimmed);
      if (parsed.length === 0) {
        throw new Error('Bu listede geçerli bir kanal bağlantısı bulunamadı.');
      }
      onAddPlaylist(
        {
          id,
          name,
          sourceType: 'url',
          sourceUrl: trimmed,
          channelCount: parsed.length,
          updatedAt: new Date().toISOString(),
          enabled: true,
        },
        parsed
      );
      setFormSuccess(`${parsed.length} kanal "${name}" listesine eklendi.`);
      setPlName('');
      setPlUrl('');
      onSelectChannel(parsed[0]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Liste eklenemedi.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError(null);
    setFormSuccess(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const id = `pl-${Date.now().toString(36)}`;
      const name = plName.trim() || file.name.replace(/\.(m3u8?|txt)$/i, '');
      const parsed = parseM3U(text, id, name);
      if (parsed.length === 0) {
        setFormError('Dosyada geçerli bir yayın bağlantısı bulunamadı.');
        return;
      }
      onAddPlaylist(
        {
          id,
          name,
          sourceType: 'file',
          channelCount: parsed.length,
          updatedAt: new Date().toISOString(),
          enabled: true,
        },
        parsed
      );
      setFormSuccess(`${parsed.length} kanal "${name}" dosyasından yüklendi.`);
      setPlName('');
      onSelectChannel(parsed[0]);
    } catch {
      setFormError('Dosya okunamadı.');
    } finally {
      e.target.value = '';
    }
  };

  const handleImportText = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    if (!plText.trim()) {
      setFormError('Lütfen M3U içeriğini yapıştırın.');
      return;
    }
    const id = `pl-${Date.now().toString(36)}`;
    const name = plName.trim() || 'Yapıştırılan Liste';
    const parsed = parseM3U(plText, id, name);
    if (parsed.length === 0) {
      setFormError('Geçerli #EXTINF veya HTTP yayın bağlantısı bulunamadı.');
      return;
    }
    onAddPlaylist(
      {
        id,
        name,
        sourceType: 'text',
        channelCount: parsed.length,
        updatedAt: new Date().toISOString(),
        enabled: true,
      },
      parsed
    );
    setFormSuccess(`${parsed.length} kanal eklendi.`);
    setPlName('');
    setPlText('');
    onSelectChannel(parsed[0]);
  };

  const handleAddSingleChannel = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    const trimmedUrl = singleUrl.trim();
    if (!singleName.trim() || !/^https?:\/\//i.test(trimmedUrl)) {
      setFormError('Kanal adı ve http:// veya https:// ile başlayan geçerli bir adres girin.');
      return;
    }
    const id = `pl-single-${Date.now().toString(36)}`;
    const channel: TVChannel = {
      id: `ch-${Date.now().toString(36)}`,
      name: singleName.trim(),
      url: trimmedUrl,
      group: singleGroup.trim() || 'Özel',
      playlistId: id,
      playlistName: 'Tekil Kanallar',
    };
    onAddPlaylist(
      {
        id,
        name: singleName.trim(),
        sourceType: 'text',
        channelCount: 1,
        updatedAt: new Date().toISOString(),
        enabled: true,
      },
      [channel]
    );
    setFormSuccess(`"${channel.name}" eklendi ve açılıyor.`);
    setSingleName('');
    setSingleUrl('');
    onSelectChannel(channel);
  };

  const handleExportM3U = () => {
    const content = exportChannelsToM3U(visibleChannels);
    const blob = new Blob([content], {type: 'audio/x-mpegurl;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mola-drive-kanallar.m3u';
    a.click();
    URL.revokeObjectURL(url);
  };

  const isFav = activeChannel ? favoriteIds.includes(activeChannel.id) : false;

  return (
    <div className="space-y-6">
      {/* Main Video Player Card */}
      <div
        ref={playerBoxRef}
        className={`relative overflow-hidden rounded-[28px] bg-black border border-white/10 ${
          isFullscreen ? 'flex flex-col justify-center' : ''
        }`}
      >
        <div
          className={`relative w-full bg-[#090b0a] ${
            carMode ? 'aspect-[16/7] max-h-[54vh]' : 'aspect-video max-h-[60vh]'
          }`}
        >
          <video
            ref={videoRef}
            playsInline
            onPlaying={() => {
              setStatus('playing');
              setErrorMsg(null);
              onPlayingStateChange(true);
            }}
            onPause={() => {
              if (status === 'playing') setStatus('idle');
            }}
            onWaiting={() => setStatus('loading')}
            onError={() => {
              if (activeChannel) {
                setStatus('error');
                setErrorMsg(
                  shouldProxy
                    ? 'Yayın şu anda ulaşılamaz durumda veya bölge kısıtlamalı.'
                    : 'Yayın doğrudan açılamadı. "Proxy ile dene" seçeneğini deneyin.'
                );
              }
            }}
            className={`w-full h-full object-contain bg-black transition-opacity duration-200 ${
              effectiveAudioOnly || !activeChannel ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          />

          {/* Audio-only / Idle visual layer */}
          {(!activeChannel || effectiveAudioOnly) && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-[#0d100e]">
              <img
                src={APP_ASSETS.liveTv}
                alt="Canlı TV"
                className="absolute inset-0 w-full h-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-black/70" />
              <div className="relative z-10 max-w-md space-y-2">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-[var(--mola-accent)]/15 border border-[var(--mola-accent)]/35 flex items-center justify-center text-[var(--mola-accent)] mb-3">
                  {effectiveAudioOnly ? <Headphones className="w-7 h-7" /> : <Tv className="w-7 h-7" />}
                </div>
                <h2 className="text-xl sm:text-2xl font-display font-semibold text-white">
                  {activeChannel ? activeChannel.name : 'Canlı TV’ye hazır'}
                </h2>
                <p className="text-sm text-white/65">
                  {audioOnlyForced
                    ? 'Sürüş güvenliği için video kapatıldı, ses çalmaya devam ediyor.'
                    : effectiveAudioOnly
                      ? 'Sadece ses modu aktif. Görüntüyü açmak için aşağıdaki kulaklık düğmesine dokun.'
                      : 'Aşağıdan bir kanal seç veya kendi M3U / M3U8 listeni ekleyerek izlemeye başla.'}
                </p>
              </div>
            </div>
          )}

          {/* Loading overlay */}
          {activeChannel && status === 'loading' && !effectiveAudioOnly && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/55 backdrop-blur-xs z-10">
              <Loader2 className="w-9 h-9 text-[var(--mola-accent)] animate-spin mb-2" />
              <p className="text-sm text-white/85">{activeChannel.name} bağlanıyor…</p>
            </div>
          )}

          {/* Error overlay */}
          {activeChannel && status === 'error' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-black/80 text-center z-20">
              <AlertCircle className="w-9 h-9 text-[#e09c60] mb-3" />
              <p className="text-base font-medium text-white mb-1">{activeChannel.name}</p>
              <p className="text-xs sm:text-sm text-white/70 max-w-md mb-4">{errorMsg}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {!shouldProxy && (
                  <button
                    type="button"
                    onClick={() => setRetryWithProxy(true)}
                    className="px-4 py-2 rounded-full text-xs font-semibold bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-90 transition cursor-pointer"
                  >
                    Proxy ile dene
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setRetryWithProxy((p) => !p);
                    window.setTimeout(() => onTogglePlay(), 100);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-medium bg-white/10 text-white hover:bg-white/15 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tekrar dene
                </button>
                <a
                  href={activeChannel.url}
                  target="_blank"
                  rel="noreferrer"
                  className="px-4 py-2 rounded-full text-xs font-medium bg-white/10 text-white hover:bg-white/15 transition flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Doğrudan aç
                </a>
              </div>
            </div>
          )}

          {/* Subtle top scrim when playing */}
          {activeChannel && (
            <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/75 to-transparent flex items-start justify-between gap-4 pointer-events-none z-10">
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-medium text-white/80">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      status === 'playing' ? 'bg-red-500 animate-pulse' : 'bg-white/40'
                    }`}
                  />
                  <span>{status === 'playing' ? 'CANLI' : 'HAZIR'}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activeChannel.group}</span>
                  {shouldProxy && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#e0b872]">Proxy</span>
                    </>
                  )}
                </div>
                <p className="text-base sm:text-lg font-display font-semibold text-white truncate">
                  {activeChannel.name}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Player Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 bg-[#121513] border-t border-white/5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepChannel(-1)}
              aria-label="Önceki kanal"
              className="w-11 h-11 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white transition cursor-pointer"
            >
              <SkipBack className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                if (!activeChannel && filteredChannels[0]) {
                  onSelectChannel(filteredChannels[0]);
                } else {
                  onTogglePlay();
                }
              }}
              aria-label={isPlaying ? 'Duraklat' : 'Oynat'}
              className="w-12 h-12 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] hover:opacity-95 flex items-center justify-center transition cursor-pointer"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={() => stepChannel(1)}
              aria-label="Sonraki kanal"
              className="w-11 h-11 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white transition cursor-pointer"
            >
              <SkipForward className="w-4 h-4" />
            </button>
            {activeChannel && (
              <button
                type="button"
                onClick={() => onToggleFavorite(activeChannel.id)}
                aria-label="Favorilere ekle"
                className={`w-11 h-11 rounded-full flex items-center justify-center transition cursor-pointer ${
                  isFav
                    ? 'bg-[#c4885a]/25 text-[#e8a876]'
                    : 'bg-white/8 text-white/70 hover:text-white'
                }`}
              >
                <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            {/* Volume */}
            <div className="hidden sm:flex items-center gap-2 pr-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Sesi aç' : 'Sessize al'}
                className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
              >
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  setVolume(v);
                  if (v > 0 && muted) setMuted(false);
                }}
                aria-label="Ses seviyesi"
                className="w-20 accent-[#9fb49f] cursor-pointer"
              />
            </div>

            <button
              type="button"
              onClick={() => setAudioOnly((a) => !a)}
              title="Sadece ses modu"
              className={`h-10 px-3 rounded-full text-xs font-medium flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                effectiveAudioOnly
                  ? 'mola-chip-active border'
                  : 'bg-white/8 text-white/75 hover:bg-white/14 hover:text-white'
              }`}
            >
              <Headphones className="w-4 h-4" />
              <span className="hidden md:inline">Sadece ses</span>
            </button>

            <button
              type="button"
              onClick={handlePiP}
              title="Küçük pencere"
              className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white/75 hover:text-white transition cursor-pointer"
            >
              <PictureInPicture2 className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleFullscreen}
              title="Tam ekran"
              className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white/75 hover:text-white transition cursor-pointer"
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* Header + Search + M3U List Management */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Canlı TV</h1>
          <p className="text-xs text-white/55 mt-0.5 tabular-nums">
            {visibleChannels.length} kanal · {playlists.filter((p) => p.enabled).length} aktif M3U listesi
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 md:w-64 min-w-[180px]">
            <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Kanal ara…"
              className="w-full h-11 pl-10 pr-4 rounded-full bg-[#191d1b] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
            />
          </div>
          <button
            type="button"
            onClick={() => setShowManager(true)}
            className="h-11 px-4 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center gap-2 hover:opacity-95 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ListPlus className="w-4 h-4" />
            M3U Ekle
          </button>
        </div>
      </div>

      {/* Group filter chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {groups.map((grp) => {
          const active = selectedGroup === grp;
          return (
            <button
              key={grp}
              type="button"
              onClick={() => setSelectedGroup(grp)}
              className={`h-10 px-4 rounded-full text-xs font-medium border transition whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'mola-chip-active'
                  : 'bg-[#171a18] border-white/8 text-white/70 hover:text-white hover:border-white/20'
              }`}
            >
              {grp}
            </button>
          );
        })}
      </div>

      {/* Channel grid */}
      {filteredChannels.length === 0 ? (
        <div className="mola-card rounded-3xl p-8 text-center">
          <Tv className="w-10 h-10 text-white/30 mx-auto mb-3" />
          <p className="text-base font-medium text-white mb-1">Gösterilecek kanal yok</p>
          <p className="text-sm text-white/55 mb-4">
            Arama filtresini temizleyin veya yeni bir M3U listesi ekleyin.
          </p>
          <button
            type="button"
            onClick={() => setShowManager(true)}
            className="px-5 py-2.5 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold cursor-pointer"
          >
            M3U Listesi Ekle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {filteredChannels.map((ch) => {
            const active = activeChannel?.id === ch.id;
            const fav = favoriteIds.includes(ch.id);
            const initials = ch.name
              .replace(/[^a-zA-Z0-9ğüşıöçĞÜŞİÖÇ ]/g, '')
              .split(' ')
              .filter(Boolean)
              .slice(0, 2)
              .map((w) => w[0])
              .join('')
              .toUpperCase();
            return (
              <div
                key={ch.id}
                onClick={() => onSelectChannel(ch)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectChannel(ch);
                  }
                }}
                className={`group relative rounded-2xl p-4 flex flex-col justify-between min-h-[118px] border cursor-pointer mola-card-interactive ${
                  active
                    ? 'mola-chip-active'
                    : 'bg-[#161917] border-white/7 hover:bg-[#1c201d]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-11 h-11 rounded-xl bg-black/45 border border-white/8 flex items-center justify-center overflow-hidden shrink-0">
                    {ch.logo ? (
                      <img
                        src={ch.logo}
                        alt={ch.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain p-1"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = 'none';
                        }}
                      />
                    ) : (
                      <span className="text-xs font-display font-bold text-white/85">
                        {initials || 'TV'}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(ch.id);
                    }}
                    aria-label="Favori"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition cursor-pointer ${
                      fav ? 'text-[#e8a876]' : 'text-white/25 hover:text-white/80'
                    }`}
                  >
                    <Star className={`w-4 h-4 ${fav ? 'fill-current' : ''}`} />
                  </button>
                </div>
                <div className="mt-3 min-w-0">
                  <p className="text-sm font-semibold text-white truncate">{ch.name}</p>
                  <p className="text-[11px] text-white/50 truncate mt-0.5">{ch.group}</p>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* M3U Playlist Manager Modal */}
      {showManager && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-[#141715] border border-white/10 p-5 sm:p-6 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-display font-bold text-white">M3U Listeleri &amp; Kanallar</h2>
                <p className="text-xs text-white/55 mt-0.5">
                  IPTV / M3U8 bağlantısı ekle, dosya yükle veya tekil yayın tanımla.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowManager(false)}
                aria-label="Kapat"
                className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/14 flex items-center justify-center text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Add mode switcher */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/5">
              {(
                [
                  {id: 'url', label: 'URL ile'},
                  {id: 'file', label: 'Dosya yükle'},
                  {id: 'text', label: 'Metin yapıştır'},
                  {id: 'single', label: 'Tek kanal'},
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAddMode(tab.id);
                    setFormError(null);
                    setFormSuccess(null);
                  }}
                  className={`h-10 rounded-xl text-xs font-semibold transition cursor-pointer ${
                    addMode === tab.id
                      ? 'bg-[var(--mola-accent)] text-[var(--mola-accent-ink)]'
                      : 'text-white/70 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {addMode === 'url' && (
              <form onSubmit={handleImportFromUrl} className="space-y-3">
                <input
                  type="text"
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                  placeholder="Liste adı (ör: Ulusal Kanallar)"
                  className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <input
                  type="url"
                  value={plUrl}
                  onChange={(e) => setPlUrl(e.target.value)}
                  placeholder="https://ornek.com/playlist.m3u"
                  className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <p className="text-[11px] text-white/45">
                  Listeler sunucu üzerinden güvenli şekilde indirilir; tarayıcı CORS engeline takılmaz.
                </p>
                <button
                  type="submit"
                  disabled={formLoading}
                  className="w-full h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {formLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  Listeyi İndir ve Ekle
                </button>
              </form>
            )}

            {addMode === 'file' && (
              <div className="space-y-3">
                <input
                  type="text"
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                  placeholder="Liste adı (isteğe bağlı)"
                  className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <label className="flex flex-col items-center justify-center gap-2 p-6 rounded-2xl border border-dashed border-white/20 bg-white/[0.03] hover:bg-white/[0.06] transition cursor-pointer">
                  <FileUp className="w-7 h-7 text-[var(--mola-accent)]" />
                  <span className="text-sm font-medium text-white">.m3u veya .m3u8 dosyası seç</span>
                  <span className="text-xs text-white/45">Cihazınızdan doğrudan yükleyin</span>
                  <input
                    type="file"
                    accept=".m3u,.m3u8,.txt"
                    onChange={handleFileUpload}
                    className="sr-only"
                  />
                </label>
              </div>
            )}

            {addMode === 'text' && (
              <form onSubmit={handleImportText} className="space-y-3">
                <input
                  type="text"
                  value={plName}
                  onChange={(e) => setPlName(e.target.value)}
                  placeholder="Liste adı (ör: Favori Kanallarım)"
                  className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <textarea
                  rows={5}
                  value={plText}
                  onChange={(e) => setPlText(e.target.value)}
                  placeholder={'#EXTM3U\n#EXTINF:-1 group-title="Ulusal",Örnek Kanal\nhttps://example.com/live.m3u8'}
                  className="w-full p-3.5 rounded-xl bg-[#1c201e] border border-white/10 text-xs font-mono text-white placeholder:text-white/30 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold cursor-pointer"
                >
                  İçeriği Ayrıştır ve Ekle
                </button>
              </form>
            )}

            {addMode === 'single' && (
              <form onSubmit={handleAddSingleChannel} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder="Kanal adı"
                    className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                  />
                  <input
                    type="text"
                    value={singleGroup}
                    onChange={(e) => setSingleGroup(e.target.value)}
                    placeholder="Kategori (ör: Spor, Haber)"
                    className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                  />
                </div>
                <input
                  type="url"
                  value={singleUrl}
                  onChange={(e) => setSingleUrl(e.target.value)}
                  placeholder="https://yayin-adresi.m3u8"
                  className="w-full h-11 px-4 rounded-xl bg-[#1c201e] border border-white/10 text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
                />
                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold cursor-pointer"
                >
                  Kanalı Ekle ve Oynat
                </button>
              </form>
            )}

            {formError && (
              <div className="rounded-xl bg-red-500/15 border border-red-500/30 px-3.5 py-2.5 text-xs text-red-200">
                {formError}
              </div>
            )}
            {formSuccess && (
              <div className="rounded-xl bg-[#9fb49f]/15 border border-[#9fb49f]/35 px-3.5 py-2.5 text-xs text-[#d6e4d6]">
                {formSuccess}
              </div>
            )}

            {/* One-click public M3U packs */}
            <div className="space-y-2">
              <h3 className="text-xs font-semibold text-white/55 tracking-wide">
                Tek tıkla hazır açık listeler
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {PUBLIC_M3U_PACKS.map((pack) => (
                  <button
                    key={pack.id}
                    type="button"
                    disabled={formLoading}
                    onClick={() => void handleImportPack(pack.name, pack.url)}
                    className="flex flex-col items-start gap-0.5 p-3 rounded-2xl bg-[#1a1e1c] border border-white/8 hover:border-[var(--mola-accent)]/45 hover:bg-[#202623] text-left transition cursor-pointer disabled:opacity-50"
                  >
                    <span className="text-xs font-semibold text-white">{pack.name}</span>
                    <span className="text-[11px] text-white/45 line-clamp-1">{pack.description}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Playback options */}
            <div className="flex items-center justify-between gap-4 py-3 px-4 rounded-2xl bg-black/30 border border-white/6">
              <div>
                <p className="text-sm font-medium text-white">Varsayılan proxy modu</p>
                <p className="text-[11px] text-white/50">
                  CORS hatası veren yayınları sunucu üzerinden yönlendir
                </p>
              </div>
              <button
                type="button"
                onClick={onToggleProxy}
                className={`w-12 h-7 rounded-full transition relative cursor-pointer ${
                  useStreamProxy ? 'bg-[var(--mola-accent)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${
                    useStreamProxy ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            {/* Saved playlists list */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white/55 tracking-wide">
                  Kayıtlı listeler ({playlists.length})
                </h3>
                <button
                  type="button"
                  onClick={handleExportM3U}
                  className="text-xs text-[var(--mola-accent)] hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Dışa aktar (.m3u)
                </button>
              </div>

              <div className="space-y-2">
                {playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#1a1e1c] border border-white/6"
                  >
                    <button
                      type="button"
                      onClick={() => onTogglePlaylistEnabled(pl.id)}
                      className="flex items-center gap-3 min-w-0 text-left flex-1 cursor-pointer"
                    >
                      <span
                        className={`w-3 h-3 rounded-full shrink-0 ${
                          pl.enabled ? 'bg-[var(--mola-accent)]' : 'bg-white/20'
                        }`}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-white truncate">{pl.name}</p>
                        <p className="text-[11px] text-white/45 truncate tabular-nums">
                          {pl.channelCount} kanal ·{' '}
                          {pl.sourceType === 'url'
                            ? 'URL listesi'
                            : pl.sourceType === 'file'
                              ? 'Dosya'
                              : pl.sourceType === 'builtin'
                                ? 'Açık başlangıç listesi'
                                : 'Özel'}
                        </p>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      {pl.sourceType === 'url' && pl.sourceUrl && (
                        <button
                          type="button"
                          onClick={async () => {
                            setRefreshingId(pl.id);
                            try {
                              await onRefreshPlaylist(pl);
                            } finally {
                              setRefreshingId(null);
                            }
                          }}
                          title="Listeyi yenile"
                          className="w-9 h-9 rounded-full hover:bg-white/10 flex items-center justify-center text-white/70 cursor-pointer"
                        >
                          <RefreshCw
                            className={`w-4 h-4 ${refreshingId === pl.id ? 'animate-spin' : ''}`}
                          />
                        </button>
                      )}
                      {pl.sourceType !== 'builtin' && (
                        <button
                          type="button"
                          onClick={() => onRemovePlaylist(pl.id)}
                          title="Listeyi sil"
                          className="w-9 h-9 rounded-full hover:bg-red-500/20 flex items-center justify-center text-white/60 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
