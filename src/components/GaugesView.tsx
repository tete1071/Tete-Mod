import React, {useEffect, useRef, useState} from 'react';
import {
  Maximize2,
  Minimize2,
  Navigation,
  Pause,
  Play,
  SlidersHorizontal,
} from 'lucide-react';
import type {GaugeThemeId, TelemetryData} from '../types';
import {GAUGE_THEMES} from '../data/defaults';

interface GaugesViewProps {
  selectedTheme: GaugeThemeId;
  telemetry: TelemetryData;
  onSelectTheme: (theme: GaugeThemeId) => void;
  onToggleSimulation: () => void;
  onStartGps: () => void;
  onStopTelemetry: () => void;
}

const GaugeCanvas: React.FC<{
  theme: GaugeThemeId;
  speed: number;
  rpm: number;
  compact?: boolean;
}> = ({theme, speed, rpm, compact = false}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;

    const render = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        rafId = requestAnimationFrame(render);
        return;
      }
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      const cx = w / 2;
      const cy = h / 2;
      const speedNorm = Math.min(1, Math.max(0.05, speed / 180));
      phase += 0.015 + speedNorm * 0.035;

      ctx.clearRect(0, 0, w, h);

      if (theme === 'ruzgar') {
        const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.65);
        bg.addColorStop(0, 'rgba(130, 62, 34, 0.35)');
        bg.addColorStop(1, '#0d0c0b');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        const lines = compact ? 7 : 11;
        for (let i = 0; i < lines; i++) {
          const t = i / (lines - 1) - 0.5;
          ctx.beginPath();
          for (let x = 0; x <= w; x += 6) {
            const nx = (x - cx) / (w * 0.48);
            const bell = Math.exp(-nx * nx * 2.5);
            const wave = Math.sin(nx * 3.5 + phase + i * 0.35) * (compact ? 2 : 5) * speedNorm;
            const y = cy + t * (h * 0.72) * (0.45 + bell * 0.8) + wave;
            if (x === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.strokeStyle = `rgba(218, 128, 76, ${0.22 + (1 - Math.abs(t) * 1.4) * 0.55})`;
          ctx.lineWidth = compact ? 1.1 : 1.7;
          ctx.stroke();
        }
      } else if (theme === 'aurora') {
        const bg = ctx.createLinearGradient(0, 0, w, h);
        bg.addColorStop(0, '#071413');
        bg.addColorStop(0.5, '#0e2c2a');
        bg.addColorStop(1, '#081014');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);

        for (let b = 0; b < 3; b++) {
          const grad = ctx.createRadialGradient(
            cx + Math.sin(phase * 0.7 + b * 2) * w * 0.25,
            cy + Math.cos(phase * 0.5 + b) * h * 0.16,
            4,
            cx,
            cy,
            w * 0.55
          );
          grad.addColorStop(0, b === 0 ? 'rgba(92, 194, 168, 0.38)' : 'rgba(130, 180, 195, 0.25)');
          grad.addColorStop(1, 'transparent');
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, w, h);
        }
        const r = Math.min(w, h) * 0.34;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
        ctx.strokeStyle = 'rgba(255,255,255,0.16)';
        ctx.lineWidth = compact ? 2 : 4;
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * speedNorm));
        ctx.strokeStyle = '#92d7c4';
        ctx.lineWidth = compact ? 2.5 : 5;
        ctx.stroke();
      } else if (theme === 'yorunge') {
        ctx.fillStyle = '#0c0b09';
        ctx.fillRect(0, 0, w, h);
        const count = compact ? 45 : 95;
        for (let i = 0; i < count; i++) {
          const angle = i * 2.3999 + phase * (0.12 + (i % 5) * 0.03);
          const dist = ((i * 7.3) % 100) / 100;
          const r = Math.min(w, h) * (0.24 + dist * 0.45);
          const x = cx + Math.cos(angle) * r * 1.35;
          const y = cy + Math.sin(angle) * r * 0.85;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(232, 182, 126, 0.8)' : 'rgba(255, 255, 255, 0.35)';
          ctx.beginPath();
          ctx.arc(x, y, (i % 4 === 0 ? 2 : 1.1) * (compact ? 0.75 : 1.2), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * 0.32, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(220, 168, 112, 0.45)';
        ctx.lineWidth = compact ? 1.5 : 2.5;
        ctx.stroke();
      } else if (theme === 'kure') {
        ctx.fillStyle = '#0c0a12';
        ctx.fillRect(0, 0, w, h);
        const rings = compact ? 5 : 8;
        for (let i = 1; i <= rings; i++) {
          const rr = (Math.min(w, h) * 0.14) + i * (Math.min(w, h) * (compact ? 0.08 : 0.07)) + Math.sin(phase + i) * 3;
          ctx.beginPath();
          ctx.arc(cx, cy, rr, 0, Math.PI * 2);
          ctx.strokeStyle = i % 2 === 0 ? 'rgba(160, 112, 224, 0.5)' : 'rgba(104, 150, 232, 0.32)';
          ctx.lineWidth = compact ? 1.8 : 3;
          ctx.stroke();
        }
      } else if (theme === 'tunel') {
        ctx.fillStyle = '#10090c';
        ctx.fillRect(0, 0, w, h);
        const rays = compact ? 22 : 42;
        for (let i = 0; i < rays; i++) {
          const ang = (i / rays) * Math.PI * 2 + phase * 0.08;
          const inner = Math.min(w, h) * (0.28 + ((phase * 0.6 + i * 0.17) % 0.25));
          const outer = inner + (compact ? 14 : 36) * (0.4 + speedNorm);
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
          ctx.lineTo(cx + Math.cos(ang) * outer, cy + Math.sin(ang) * outer);
          ctx.strokeStyle = i % 3 === 0 ? 'rgba(235, 118, 92, 0.72)' : 'rgba(218, 160, 112, 0.35)';
          ctx.lineWidth = compact ? 1.2 : 2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, Math.min(w, h) * 0.3, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(220, 145, 108, 0.65)';
        ctx.lineWidth = compact ? 1.5 : 3;
        ctx.stroke();
      } else if (theme === 'motor') {
        ctx.fillStyle = '#100d0c';
        ctx.fillRect(0, 0, w, h);
        const r = Math.min(w, h) * 0.37;
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * 2.25);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = compact ? 5 : 10;
        ctx.lineCap = 'round';
        ctx.stroke();

        const rpmNorm = Math.min(1, Math.max(0.08, rpm / 6500));
        ctx.beginPath();
        ctx.arc(cx, cy, r, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * rpmNorm));
        ctx.strokeStyle = rpmNorm > 0.75 ? '#e06b54' : '#d28359';
        ctx.lineWidth = compact ? 5 : 10;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else if (theme === 'mercek') {
        const bg = ctx.createRadialGradient(cx, cy, 4, cx, cy, w * 0.65);
        bg.addColorStop(0, '#2a1f16');
        bg.addColorStop(1, '#090908');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, w, h);
        const r = Math.min(w, h) * 0.4;
        const ticks = 36;
        for (let i = 0; i <= ticks; i++) {
          const ang = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
          const isMajor = i % 6 === 0;
          const inner = r - (isMajor ? (compact ? 7 : 15) : (compact ? 3 : 8));
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * inner, cy + Math.sin(ang) * inner);
          ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
          ctx.strokeStyle = i / ticks <= speedNorm ? '#e8b375' : 'rgba(255,255,255,0.25)';
          ctx.lineWidth = isMajor ? (compact ? 1.8 : 2.6) : 1;
          ctx.stroke();
        }
      } else {
        // kokpit
        ctx.fillStyle = '#0d0f0e';
        ctx.fillRect(0, 0, w, h);
        const r = Math.min(w, h) * 0.4;
        const ticks = 28;
        for (let i = 0; i <= ticks; i++) {
          const ang = Math.PI * 0.75 + (i / ticks) * Math.PI * 1.5;
          const active = i / ticks <= speedNorm;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * (r - (compact ? 6 : 12)), cy + Math.sin(ang) * (r - (compact ? 6 : 12)));
          ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
          ctx.strokeStyle = active ? '#9fb49f' : 'rgba(255,255,255,0.22)';
          ctx.lineWidth = i % 4 === 0 ? 2.5 : 1.2;
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.86, Math.PI * 0.75, Math.PI * (0.75 + 1.5 * speedNorm));
        ctx.strokeStyle = '#9fb49f';
        ctx.lineWidth = compact ? 3 : 6;
        ctx.stroke();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [theme, speed, rpm, compact]);

  return <canvas ref={canvasRef} className="w-full h-full block" />;
};

export const GaugesView: React.FC<GaugesViewProps> = ({
  selectedTheme,
  telemetry,
  onSelectTheme,
  onToggleSimulation,
  onStartGps,
  onStopTelemetry,
}) => {
  const [expanded, setExpanded] = useState(false);
  const displaySpeed = telemetry.mode === 'idle' ? 72 : telemetry.speedKmh;
  const activeMeta = GAUGE_THEMES.find((t) => t.id === selectedTheme) || GAUGE_THEMES[0];

  return (
    <div className="space-y-6">
      {/* Header matching Screenshot 3 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-display font-bold text-white">Kadranlar</h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => (telemetry.mode === 'gps' ? onStopTelemetry() : onStartGps())}
            className={`h-11 px-4 rounded-full text-sm font-medium border flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
              telemetry.mode === 'gps'
                ? 'mola-chip-active'
                : 'bg-[#191d1b] border-white/15 text-white/85 hover:bg-[#232825]'
            }`}
          >
            <Navigation className="w-4 h-4" />
            {telemetry.mode === 'gps' ? 'GPS Aktif' : 'Gerçek GPS'}
          </button>
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`h-11 px-5 rounded-full text-sm font-semibold border flex items-center gap-2 transition cursor-pointer whitespace-nowrap shrink-0 ${
              telemetry.mode === 'simulation'
                ? 'bg-[var(--mola-accent)] text-[var(--mola-accent-ink)] border-transparent'
                : 'bg-[#202422] border-white/20 text-white hover:bg-[#2b302d]'
            }`}
          >
            {telemetry.mode === 'simulation' ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {telemetry.mode === 'simulation' ? 'Simülasyonu durdur' : 'Simülasyonu başlat'}
          </button>
        </div>
      </div>

      {telemetry.gpsError && (
        <div className="rounded-2xl bg-[#c4885a]/15 border border-[#c4885a]/35 px-4 py-3 text-xs text-[#f2d6bd]">
          {telemetry.gpsError}
        </div>
      )}

      {/* Active Live Gauge Display */}
      <div
        className={`relative rounded-[30px] overflow-hidden border border-white/10 bg-[#0d0f0e] ${
          expanded ? 'fixed inset-3 z-50 rounded-[32px]' : 'aspect-[16/9] sm:aspect-[21/9] max-h-[380px]'
        }`}
      >
        <GaugeCanvas theme={selectedTheme} speed={displaySpeed} rpm={telemetry.rpm} />

        {/* Centered Speed Readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
          <p className="text-xs uppercase tracking-[0.22em] text-white/55 mb-1">
            {activeMeta.name}
          </p>
          <p className="text-6xl sm:text-7xl md:text-8xl font-display font-bold text-white tabular-nums leading-none drop-shadow-2xl">
            {displaySpeed}
          </p>
          <p className="text-sm font-mono text-white/70 mt-1">km/s</p>
          <div className="flex items-center gap-4 mt-4 text-xs font-mono text-white/65 tabular-nums">
            <span>{telemetry.distanceKm.toFixed(1)} km</span>
            <span>·</span>
            <span>{telemetry.rpm} devir</span>
            <span>·</span>
            <span>{telemetry.engineTempC}°C</span>
          </div>
        </div>

        {/* Bottom mini telemetry strip */}
        <div className="absolute bottom-4 inset-x-5 flex items-center justify-between text-xs font-mono text-white/70 tabular-nums">
          <div className="flex items-center gap-4">
            <span>Yakıt %{Math.round(telemetry.fuelPercent)}</span>
            <span className="hidden sm:inline">Tüketim {telemetry.consumptionL100} L/100</span>
            <span className="hidden sm:inline">Akü {telemetry.voltage} V</span>
          </div>
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="w-10 h-10 rounded-full bg-black/55 border border-white/15 flex items-center justify-center text-white hover:bg-black/75 transition cursor-pointer"
            title={expanded ? 'Küçült' : 'Tam ekran'}
          >
            {expanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Theme Picker Grid (2 cols on mobile, 4 on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {GAUGE_THEMES.map((item) => {
          const active = selectedTheme === item.id;
          return (
            <div
              key={item.id}
              onClick={() => onSelectTheme(item.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectTheme(item.id);
                }
              }}
              className={`rounded-[24px] p-2.5 border transition cursor-pointer mola-card-interactive ${
                active
                  ? 'border-[var(--mola-accent)] bg-[#191d1b] shadow-[0_0_0_1px_rgba(159,180,159,0.28)]'
                  : 'border-white/7 bg-[#151816] hover:bg-[#1b1f1c]'
              }`}
            >
              <div className="relative aspect-[16/9] rounded-2xl overflow-hidden bg-black">
                <GaugeCanvas theme={item.id} speed={104} rpm={2400} compact />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-xl font-display font-bold text-white tabular-nums leading-none">
                    {item.id === 'ruzgar' || item.id === 'kokpit' ? 72 : 104}
                  </span>
                  <span className="text-[10px] font-mono text-white/65">km/s</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 px-1.5 pt-3 pb-1">
                <div className="min-w-0">
                  <p className="text-base font-display font-semibold text-white truncate">
                    {item.name}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectTheme(item.id);
                    setExpanded(true);
                  }}
                  aria-label={`${item.name} temasını büyüt`}
                  className="w-10 h-10 rounded-full bg-white/8 hover:bg-white/15 flex items-center justify-center text-white/80 cursor-pointer shrink-0"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
