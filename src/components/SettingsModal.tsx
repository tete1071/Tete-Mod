import React, {useState} from 'react';
import {
  ArrowRight,
  ChevronRight,
  Download,
  Droplet,
  FolderArchive,
  Gauge,
  Home,
  Layout,
  List,
  Loader2,
  Mic,
  ShieldCheck,
  Thermometer,
  Tv,
  X,
} from 'lucide-react';
import type {AppSettings} from '../types';
import {ACCENT_OPTIONS, GAUGE_THEMES} from '../data/defaults';
import {usePWAInstall} from '../hooks/usePWAInstall';
import {downloadAndroidStudioZip} from '../utils/androidProjectGenerator';

interface SettingsModalProps {
  settings: AppSettings;
  onUpdate: (patch: Partial<AppSettings>) => void;
  onClose: () => void;
  onOpenCarMode: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdate,
  onClose,
  onOpenCarMode,
}) => {
  const {isInstallable, isInstalled, isIOS, install} = usePWAInstall();
  const [androidUrl, setAndroidUrl] = useState(() =>
    typeof window !== 'undefined' ? window.location.origin : 'https://moladrive.app'
  );
  const [exportingZip, setExportingZip] = useState(false);

  const handleDownloadAndroidZip = async () => {
    setExportingZip(true);
    try {
      await downloadAndroidStudioZip(androidUrl.trim() || window.location.origin);
    } finally {
      setExportingZip(false);
    }
  };

  const homeGaugeName =
    GAUGE_THEMES.find((g) => g.id === settings.homeGauge)?.name || 'Rüzgâr';

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-t-[32px] sm:rounded-[32px] bg-[#0f0f10] border border-white/10 p-5 sm:p-7 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-display font-bold text-white">Ayarlar</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="w-11 h-11 rounded-full bg-[#242426] hover:bg-[#303033] flex items-center justify-center text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Araba section matching Screenshot 5 */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-white/45 px-1">ARABA</p>
          <div className="rounded-[24px] bg-[#171719] border border-white/6 divide-y divide-white/6 overflow-hidden">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCarMode();
              }}
              className="w-full flex items-center gap-4 p-4 hover:bg-white/[0.04] transition text-left cursor-pointer"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                <ArrowRight className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-semibold text-white">Android Auto / Araba modu</p>
                <p className="text-xs text-white/55 truncate">{settings.lastConnectedLabel}</p>
              </div>
              <ChevronRight className="w-5 h-5 text-white/40 shrink-0" />
            </button>

            <div className="p-4 space-y-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-[var(--mola-accent)]/15 text-[var(--mola-accent)] flex items-center justify-center shrink-0 mt-0.5">
                  <FolderArchive className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white">
                    Android Studio Projesi (.zip)
                  </p>
                  <p className="text-xs text-white/55 mt-0.5 leading-relaxed">
                    CarAppService, Media3 radyo servisi ve tam ekran WebView içeren hazır Kotlin
                    projesi. İndir → Android Studio’da aç → APK üret → Bilinmeyen kaynaklardan
                    arabada dene.
                  </p>
                </div>
              </div>
              <input
                type="url"
                value={androidUrl}
                onChange={(e) => setAndroidUrl(e.target.value)}
                placeholder="https://uygulama-adresin"
                className="w-full h-10 px-3.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[var(--mola-accent)]/60"
              />
              <button
                type="button"
                disabled={exportingZip}
                onClick={() => void handleDownloadAndroidZip()}
                className="w-full h-11 rounded-xl bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-sm font-semibold flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
              >
                {exportingZip ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                Android Studio Projesi İndir (.zip)
              </button>
            </div>

            {!isInstalled && (isInstallable || isIOS) && (
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Download className="w-5 h-5 text-[var(--mola-accent)]" />
                  <p className="text-sm text-white">
                    {isIOS ? 'iPhone/iPad: Paylaş → Ana Ekrana Ekle' : 'Uygulamayı telefona yükle'}
                  </p>
                </div>
                {isInstallable && (
                  <button
                    type="button"
                    onClick={() => void install()}
                    className="px-4 py-2 rounded-full bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] text-xs font-semibold cursor-pointer"
                  >
                    Yükle
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Canlı TV & Güvenlik */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-white/45 px-1">
            CANLI TV &amp; M3U
          </p>
          <div className="rounded-[24px] bg-[#171719] border border-white/6 divide-y divide-white/6 overflow-hidden">
            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <Tv className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">Sunucu proxy modu</p>
                  <p className="text-xs text-white/55">
                    CORS hatası veren M3U/HLS yayınlarını otomatik yönlendir
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdate({useStreamProxy: !settings.useStreamProxy})}
                className={`w-12 h-7 rounded-full transition relative shrink-0 cursor-pointer ${
                  settings.useStreamProxy ? 'bg-[var(--mola-accent)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${
                    settings.useStreamProxy ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-base font-semibold text-white">Sürüş güvenliği modu</p>
                  <p className="text-xs text-white/55">
                    15 km/s üstünde TV görüntüsünü kapat, sesi devam ettir
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdate({audioOnlyAboveSpeed: !settings.audioOnlyAboveSpeed})}
                className={`w-12 h-7 rounded-full transition relative shrink-0 cursor-pointer ${
                  settings.audioOnlyAboveSpeed ? 'bg-[var(--mola-accent)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${
                    settings.audioOnlyAboveSpeed ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>
        </section>

        {/* Araç Verileri */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-white/45 px-1">
            ARAÇ VERİLERİ
          </p>
          <div className="rounded-[24px] bg-[#171719] border border-white/6 divide-y divide-white/6 overflow-hidden">
            <div className="flex items-center gap-4 p-4">
              <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                <Gauge className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-semibold text-white">Tüketim (L / 100 km)</p>
                <p className="text-xs text-white/55">Yakıt maliyeti hesabı için kullanılır</p>
              </div>
              <input
                type="number"
                step="0.1"
                min="2"
                max="30"
                value={settings.fuelConsumptionAvg}
                onChange={(e) =>
                  onUpdate({fuelConsumptionAvg: Math.max(2, Number(e.target.value) || 5.8)})
                }
                className="w-20 h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-sm font-mono text-white text-right tabular-nums"
              />
            </div>

            <div className="flex items-center gap-4 p-4">
              <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                <Thermometer className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-base font-semibold text-white">Yakıt litre fiyatı (TL)</p>
                <p className="text-xs text-white/55">{settings.vehicleName}</p>
              </div>
              <input
                type="number"
                step="0.5"
                min="1"
                max="200"
                value={settings.fuelPriceTry}
                onChange={(e) =>
                  onUpdate({fuelPriceTry: Math.max(1, Number(e.target.value) || 44.5)})
                }
                className="w-20 h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-sm font-mono text-white text-right tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Ekran */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-white/45 px-1">EKRAN</p>
          <div className="rounded-[24px] bg-[#171719] border border-white/6 divide-y divide-white/6 overflow-hidden">
            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <Home className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-semibold text-white">Ana kadran</p>
                  <p className="text-xs text-white/55">{homeGaugeName}</p>
                </div>
              </div>
              <select
                value={settings.homeGauge}
                onChange={(e) =>
                  onUpdate({homeGauge: e.target.value as AppSettings['homeGauge']})
                }
                className="h-10 px-3 rounded-xl bg-black/40 border border-white/10 text-sm text-white"
              >
                {GAUGE_THEMES.map((g) => (
                  <option key={g.id} value={g.id} className="bg-[#171719]">
                    {g.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <Layout className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-semibold text-white">Ekran ve boyutlar</p>
                  <p className="text-xs text-white/55">Tuş ölçeği %{settings.buttonScale}</p>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-black/40 p-1 rounded-xl border border-white/8">
                {([100, 115, 130] as const).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => onUpdate({buttonScale: sc})}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      settings.buttonScale === sc
                        ? 'bg-[var(--mola-accent)] text-[var(--mola-accent-ink)]'
                        : 'text-white/60 hover:text-white'
                    }`}
                  >
                    %{sc}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <Droplet className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-semibold text-white">Vurgu rengi</p>
                  <p className="text-xs text-white/55">
                    {ACCENT_OPTIONS.find((a) => a.id === settings.accent)?.name}
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-2 pl-1">
                {ACCENT_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onUpdate({accent: opt.id})}
                    className={`flex items-center gap-2 p-2.5 rounded-xl border transition cursor-pointer ${
                      settings.accent === opt.id
                        ? 'border-white/55 bg-white/10'
                        : 'border-white/8 bg-black/25 hover:bg-white/5'
                    }`}
                  >
                    <span
                      className="w-4 h-4 rounded-full shrink-0"
                      style={{backgroundColor: opt.hex}}
                    />
                    <span className="text-[11px] text-white/85 truncate">{opt.name.split(' ')[0]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Asistan ve Yol */}
        <section className="space-y-2.5">
          <p className="text-xs font-semibold tracking-wider text-white/45 px-1">
            ASİSTAN VE YOL
          </p>
          <div className="rounded-[24px] bg-[#171719] border border-white/6 divide-y divide-white/6 overflow-hidden">
            <div className="flex items-center justify-between gap-4 p-4">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                  <Mic className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-base font-semibold text-white">Asistan</p>
                  <p className="text-xs text-white/55">
                    Sesli cevap {settings.voiceFeedback ? 'açık' : 'kapalı'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onUpdate({voiceFeedback: !settings.voiceFeedback})}
                className={`w-12 h-7 rounded-full transition relative shrink-0 cursor-pointer ${
                  settings.voiceFeedback ? 'bg-[var(--mola-accent)]' : 'bg-white/15'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full bg-white absolute top-1 transition-transform ${
                    settings.voiceFeedback ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div className="flex items-start gap-4 p-4">
              <div className="w-12 h-12 rounded-2xl bg-[#272729] flex items-center justify-center text-white shrink-0">
                <List className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <p className="text-base font-semibold text-white">Neler söyleyebilirsin?</p>
                <p className="text-xs text-white/55 leading-relaxed">
                  “Canlı TV aç”, “TRT FM çal”, “Radyo aç”, “Kadranlar”, “Simülasyon başlat”,
                  “Duraklat”, “Namaz vakitleri”, “Yakıt notu 1500 TL”
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
