import type {TVChannel} from '../types';

function hashId(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
}

function extractAttr(line: string, attr: string): string | undefined {
  const regex = new RegExp(`${attr}="([^"]*)"`, 'i');
  const match = line.match(regex);
  if (match && match[1].trim()) return match[1].trim();
  const singleRegex = new RegExp(`${attr}='([^']*)'`, 'i');
  const singleMatch = line.match(singleRegex);
  if (singleMatch && singleMatch[1].trim()) return singleMatch[1].trim();
  return undefined;
}

function resolveStreamUrl(rawUrl: string, baseUrl?: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.startsWith('#')) return null;
  try {
    const parsed = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function parseM3U(
  content: string,
  playlistId: string,
  playlistName: string,
  baseUrl?: string
): TVChannel[] {
  const lines = content.split(/\r?\n/);
  const channels: TVChannel[] = [];
  const seenUrls = new Set<string>();

  let pendingName = '';
  let pendingLogo: string | undefined;
  let pendingGroup: string | undefined;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF')) {
      const logo = extractAttr(line, 'tvg-logo') || extractAttr(line, 'logo');
      const group = extractAttr(line, 'group-title') || extractAttr(line, 'group');
      const tvgName = extractAttr(line, 'tvg-name');
      const commaIndex = line.indexOf(',');
      const displayName = commaIndex !== -1 ? line.slice(commaIndex + 1).trim() : '';

      pendingName = displayName || tvgName || 'İsimsiz Kanal';
      pendingLogo = logo && /^https?:\/\//i.test(logo) ? logo : undefined;
      pendingGroup = group || undefined;
      continue;
    }

    if (line.startsWith('#EXTGRP:')) {
      const grp = line.slice('#EXTGRP:'.length).trim();
      if (grp) pendingGroup = grp;
      continue;
    }

    if (line.startsWith('#')) {
      continue;
    }

    const url = resolveStreamUrl(line, baseUrl);
    if (!url || seenUrls.has(url)) {
      pendingName = '';
      pendingLogo = undefined;
      pendingGroup = undefined;
      continue;
    }

    seenUrls.add(url);
    const fallbackName = (() => {
      try {
        const u = new URL(url);
        const seg = u.pathname.split('/').filter(Boolean).pop() || u.hostname;
        return decodeURIComponent(seg.replace(/\.(m3u8|m3u|mp4|ts|mp3|aac)$/i, '')) || 'Yayın Kanalı';
      } catch {
        return 'Yayın Kanalı';
      }
    })();

    const name = (pendingName || fallbackName).replace(/\s+/g, ' ').trim();
    channels.push({
      id: `ch-${playlistId}-${hashId(url)}`,
      name,
      url,
      logo: pendingLogo,
      group: pendingGroup || 'Genel',
      playlistId,
      playlistName,
    });

    pendingName = '';
    pendingLogo = undefined;
    pendingGroup = undefined;
  }

  return channels;
}

export function exportChannelsToM3U(channels: TVChannel[]): string {
  const header = '#EXTM3U';
  const body = channels.map((ch) => {
    const logoPart = ch.logo ? ` tvg-logo="${ch.logo}"` : '';
    const groupPart = ch.group ? ` group-title="${ch.group}"` : '';
    return `#EXTINF:-1${logoPart}${groupPart},${ch.name}\n${ch.url}`;
  });
  return [header, ...body].join('\n');
}
