import {useCallback, useEffect, useRef, useState} from 'react';
import type {TelemetryData} from '../types';

const INITIAL_TELEMETRY: TelemetryData = {
  mode: 'idle',
  speedKmh: 0,
  rpm: 820,
  engineTempC: 88,
  fuelPercent: 64,
  consumptionL100: 5.8,
  voltage: 14.2,
  distanceKm: 0,
  elapsedSec: 0,
  headingDeg: 45,
  altitudeM: 118,
  lat: null,
  lon: null,
  gpsError: null,
};

function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function useTelemetry(baseConsumption = 5.8) {
  const [data, setData] = useState<TelemetryData>({
    ...INITIAL_TELEMETRY,
    consumptionL100: baseConsumption,
  });
  const watchIdRef = useRef<number | null>(null);
  const lastCoordsRef = useRef<{lat: number; lon: number} | null>(null);
  const simTickRef = useRef<number>(0);

  const stopAll = useCallback(() => {
    if (watchIdRef.current !== null && 'geolocation' in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    lastCoordsRef.current = null;
    setData((prev) => ({...prev, mode: 'idle', gpsError: null}));
  }, []);

  const toggleSimulation = useCallback(() => {
    setData((prev) => {
      if (prev.mode === 'simulation') {
        return {...prev, mode: 'idle'};
      }
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return {
        ...prev,
        mode: 'simulation',
        gpsError: null,
        speedKmh: prev.speedKmh > 10 ? prev.speedKmh : 72,
      };
    });
  }, []);

  const startGps = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setData((prev) => ({
        ...prev,
        gpsError: 'Bu cihazda GPS konum özelliği desteklenmiyor.',
      }));
      return;
    }

    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }

    setData((prev) => ({...prev, mode: 'gps', gpsError: null}));

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const {latitude, longitude, speed, heading, altitude} = pos.coords;
        const speedKmh = speed !== null && Number.isFinite(speed) ? Math.max(0, Math.round(speed * 3.6)) : 0;

        setData((prev) => {
          let addedKm = 0;
          if (lastCoordsRef.current) {
            const d = haversineKm(lastCoordsRef.current.lat, lastCoordsRef.current.lon, latitude, longitude);
            if (d > 0.005 && d < 2) addedKm = d;
          }
          lastCoordsRef.current = {lat: latitude, lon: longitude};
          return {
            ...prev,
            mode: 'gps',
            speedKmh,
            rpm: Math.round(800 + speedKmh * 22),
            headingDeg: heading !== null && Number.isFinite(heading) ? Math.round(heading) : prev.headingDeg,
            altitudeM: altitude !== null && Number.isFinite(altitude) ? Math.round(altitude) : prev.altitudeM,
            distanceKm: Number((prev.distanceKm + addedKm).toFixed(2)),
            lat: latitude,
            lon: longitude,
            gpsError: null,
          };
        });
      },
      (err) => {
        setData((prev) => ({
          ...prev,
          mode: 'idle',
          gpsError:
            err.code === err.PERMISSION_DENIED
              ? 'Konum izni verilmedi. İstersen simülasyonu başlatabilirsin.'
              : 'GPS sinyali alınamadı.',
        }));
      },
      {enableHighAccuracy: true, maximumAge: 2000, timeout: 12000}
    );
  }, []);

  const resetTrip = useCallback(() => {
    lastCoordsRef.current = null;
    simTickRef.current = 0;
    setData((prev) => ({
      ...prev,
      distanceKm: 0,
      elapsedSec: 0,
      speedKmh: prev.mode === 'simulation' ? 68 : 0,
    }));
  }, []);

  useEffect(() => {
    if (data.mode !== 'simulation') return;
    const interval = window.setInterval(() => {
      simTickRef.current += 1;
      const t = simTickRef.current;
      const targetSpeed = Math.round(
        78 + Math.sin(t * 0.09) * 26 + Math.cos(t * 0.04) * 14
      );
      const clampedSpeed = Math.max(38, Math.min(134, targetSpeed));
      setData((prev) => ({
        ...prev,
        speedKmh: clampedSpeed,
        rpm: Math.round(1150 + clampedSpeed * 18 + Math.sin(t * 0.25) * 90),
        engineTempC: Math.round(87 + Math.sin(t * 0.05) * 3),
        fuelPercent: Math.max(12, Number((prev.fuelPercent - 0.004).toFixed(2))),
        consumptionL100: Number(
          Math.max(4.1, baseConsumption + (clampedSpeed - 85) * 0.028).toFixed(1)
        ),
        voltage: Number((14.1 + Math.sin(t * 0.15) * 0.15).toFixed(1)),
        distanceKm: Number((prev.distanceKm + clampedSpeed / 3600).toFixed(2)),
        elapsedSec: prev.elapsedSec + 1,
        headingDeg: (prev.headingDeg + (t % 7 === 0 ? 1 : 0)) % 360,
      }));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [data.mode, baseConsumption]);

  useEffect(() => {
    if (data.mode !== 'gps') return;
    const timer = window.setInterval(() => {
      setData((prev) => ({...prev, elapsedSec: prev.elapsedSec + 1}));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [data.mode]);

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  return {
    telemetry: data,
    toggleSimulation,
    startGps,
    stopAll,
    resetTrip,
  };
}
