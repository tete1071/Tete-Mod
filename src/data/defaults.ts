import type {
  AccentId,
  AppSettings,
  GaugeThemeId,
  M3UPlaylist,
  RadioStation,
  TVChannel,
} from '../types';

import heroEmblemImg from '../assets/images/mola_hero_emblem_1798634738819.jpg';
import vinylTurntableImg from '../assets/images/card_vinyl_turntable_1798634738813.jpg';
import vintageRadioImg from '../assets/images/card_vintage_radio_1798634738416.jpg';
import liveTvImg from '../assets/images/card_live_tv_1798634738169.jpg';
import gaugeClusterImg from '../assets/images/card_gauge_cluster_1798634740092.jpg';
import tripRouteImg from '../assets/images/card_trip_route_1798634740122.jpg';

export const APP_ASSETS = {
  heroEmblem: heroEmblemImg,
  vinylTurntable: vinylTurntableImg,
  vintageRadio: vintageRadioImg,
  liveTv: liveTvImg,
  gaugeCluster: gaugeClusterImg,
  tripRoute: tripRouteImg,
};

export const DEFAULT_RADIO_STATIONS: RadioStation[] = [
  // Türkiye (TRT & Ulusal Kamu Yayınları)
  {
    id: 'trt-radyo-1',
    name: 'TRT Radyo-1',
    subtitle: 'Türkiye · Haber · Kültür',
    shortCode: 'TRT 1',
    url: 'https://trt.radyotvonline.net/trt1',
    category: 'Türkiye',
    colorTint: '#2b2420',
  },
  {
    id: 'trt-fm',
    name: 'TRT FM',
    subtitle: 'Türkiye · Türkçe Pop',
    shortCode: 'TRT FM',
    url: 'https://trt.radyotvonline.net/trtfm',
    category: 'Türkiye',
    colorTint: '#2b2224',
  },
  {
    id: 'trt-radyo-3',
    name: 'TRT Radyo-3',
    subtitle: 'Türkiye · Klasik · Caz',
    shortCode: 'TRT 3',
    url: 'https://trt.radyotvonline.net/trt3',
    category: 'Caz',
    colorTint: '#1f2829',
  },
  {
    id: 'trt-nagme',
    name: 'TRT Nağme',
    subtitle: 'Türkiye · Sanat Müziği',
    shortCode: 'NAĞME',
    url: 'https://trt.radyotvonline.net/trtnagme',
    category: 'TSM',
    colorTint: '#2d2520',
  },
  {
    id: 'trt-turku',
    name: 'TRT Türkü',
    subtitle: 'Türkiye · Halk Müziği',
    shortCode: 'TÜRKÜ',
    url: 'https://trt.radyotvonline.net/trtturku',
    category: 'Türkü',
    colorTint: '#262b21',
  },
  {
    id: 'trt-haber-radyo',
    name: 'TRT Radyo Haber',
    subtitle: 'Türkiye · Canlı Haber',
    shortCode: 'HABER',
    url: 'https://trt.radyotvonline.net/trtradyohaber',
    category: 'Haber',
    colorTint: '#2d2020',
  },
  {
    id: 'trt-kurdi-radyo',
    name: 'TRT Radyo Kurdî',
    subtitle: 'Türkiye · Bölgesel Yayın',
    shortCode: 'KURDÎ',
    url: 'https://trt.radyotvonline.net/trtradyokurdi',
    category: 'Türkiye',
    colorTint: '#25262e',
  },
  {
    id: 'trt-memleketim',
    name: 'TRT Memleketim FM',
    subtitle: 'Türkiye · Yerel & Nostalji',
    shortCode: 'MEM',
    url: 'https://trt.radyotvonline.net/trtmemleketimfm',
    category: 'Türkiye',
    colorTint: '#242c25',
  },

  // Dünya Radyoları (Reklamsız / Açık Kamu Yayınları)
  {
    id: 'somafm-secret-agent',
    name: 'SomaFM · Secret Agent',
    subtitle: 'ABD · Lounge & Casus Caz',
    shortCode: 'SA',
    url: 'https://ice2.somafm.com/secretagent-128-mp3',
    category: 'Lounge',
    colorTint: '#4d2730',
  },
  {
    id: 'somafm-groove-salad',
    name: 'SomaFM · Groove Salad',
    subtitle: 'ABD · Ambient & Downtempo',
    shortCode: 'GS',
    url: 'https://ice2.somafm.com/groovesalad-128-mp3',
    category: 'Chill',
    colorTint: '#253932',
  },
  {
    id: 'somafm-indie-pop',
    name: 'SomaFM · Indie Pop Rocks!',
    subtitle: 'ABD · Alternatif & Indie',
    shortCode: 'IP',
    url: 'https://ice2.somafm.com/indiepop-128-mp3',
    category: 'Pop',
    colorTint: '#3e2d24',
  },
  {
    id: 'somafm-drone-zone',
    name: 'SomaFM · Drone Zone',
    subtitle: 'ABD · Gece Sürüşü Ambient',
    shortCode: 'DZ',
    url: 'https://ice2.somafm.com/dronezone-128-mp3',
    category: 'Ambient',
    colorTint: '#262f3e',
  },
  {
    id: 'somafm-lush',
    name: 'SomaFM · Lush',
    subtitle: 'ABD · Vokal Elektronik',
    shortCode: 'LU',
    url: 'https://ice2.somafm.com/lush-128-mp3',
    category: 'Chill',
    colorTint: '#322638',
  },
  {
    id: 'somafm-deepspaceone',
    name: 'SomaFM · Deep Space One',
    subtitle: 'ABD · Derin Uzay Müziği',
    shortCode: 'DS',
    url: 'https://ice2.somafm.com/deepspaceone-128-mp3',
    category: 'Ambient',
    colorTint: '#1b2636',
  },
  {
    id: 'radio-paradise-main',
    name: 'Radio Paradise · Main',
    subtitle: 'ABD · Reklamsız Rock & Mix',
    shortCode: 'RP',
    url: 'https://stream.radioparadise.com/aac-128',
    category: 'Dünya',
    colorTint: '#2c3424',
  },
  {
    id: 'radio-paradise-mellow',
    name: 'Radio Paradise · Mellow',
    subtitle: 'ABD · Sakin Yol Müzikleri',
    shortCode: 'RPM',
    url: 'https://stream.radioparadise.com/mellow-128',
    category: 'Chill',
    colorTint: '#243038',
  },
  {
    id: 'radio-swiss-jazz',
    name: 'Radio Swiss Jazz',
    subtitle: 'İsviçre · Caz & Soul',
    shortCode: 'RSJ',
    url: 'https://stream.srg-ssr.ch/m/rsj/mp3_128',
    category: 'Caz',
    colorTint: '#3a2d20',
  },
  {
    id: 'radio-swiss-classic',
    name: 'Radio Swiss Classic',
    subtitle: 'İsviçre · Klasik Müzik',
    shortCode: 'RSC',
    url: 'https://stream.srg-ssr.ch/m/rsc_de/mp3_128',
    category: 'Klasik',
    colorTint: '#2c2530',
  },
  {
    id: 'radio-swiss-pop',
    name: 'Radio Swiss Pop',
    subtitle: 'İsviçre · Uluslararası Pop',
    shortCode: 'RSP',
    url: 'https://stream.srg-ssr.ch/m/rsp/mp3_128',
    category: 'Pop',
    colorTint: '#203230',
  },
  {
    id: 'fip-france',
    name: 'FIP Radio France',
    subtitle: 'Fransa · Eklektik Caz & Soul',
    shortCode: 'FIP',
    url: 'https://icecast.radiofrance.fr/fip-midfi.mp3',
    category: 'Dünya',
    colorTint: '#3d2230',
  },
  {
    id: 'france-inter',
    name: 'France Inter',
    subtitle: 'Fransa · Ulusal Haber & Kültür',
    shortCode: 'FI',
    url: 'https://icecast.radiofrance.fr/franceinter-midfi.mp3',
    category: 'Haber',
    colorTint: '#292934',
  },
  {
    id: 'bbc-world-service',
    name: 'BBC World Service',
    subtitle: 'İngiltere · Küresel Haber',
    shortCode: 'BBC',
    url: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service',
    category: 'Haber',
    colorTint: '#382020',
  },
  {
    id: 'deutschlandfunk',
    name: 'Deutschlandfunk',
    subtitle: 'Almanya · Kamu Haber & Kültür',
    shortCode: 'DLF',
    url: 'https://st01.sslstream.dlf.de/dlf/01/128/mp3/stream.mp3',
    category: 'Haber',
    colorTint: '#222830',
  },
];

export const RADIO_DISCOVERY_PRESETS = [
  {id: 'tr', label: 'Türkiye Canlı', country: 'TR', tag: '', query: ''},
  {id: 'gb', label: 'İngiltere', country: 'GB', tag: '', query: ''},
  {id: 'de', label: 'Almanya', country: 'DE', tag: '', query: ''},
  {id: 'fr', label: 'Fransa', country: 'FR', tag: '', query: ''},
  {id: 'us', label: 'ABD', country: 'US', tag: '', query: ''},
  {id: 'jazz', label: 'Dünya Caz', country: '', tag: 'jazz', query: ''},
  {id: 'news', label: 'Global Haber', country: '', tag: 'news', query: ''},
  {id: 'classical', label: 'Klasik', country: '', tag: 'classical', query: ''},
  {id: 'rock', label: 'Rock', country: '', tag: 'rock', query: ''},
];

export const PUBLIC_M3U_PACKS: Array<{
  id: string;
  name: string;
  description: string;
  url: string;
}> = [
  {
    id: 'pack-iptv-tr',
    name: 'Türkiye Açık Kanallar (IPTV-org)',
    description: 'Ulusal, yerel ve bölgesel ücretsiz açık yayın listesi',
    url: 'https://iptv-org.github.io/iptv/countries/tr.m3u',
  },
  {
    id: 'pack-iptv-news',
    name: 'Dünya Haber Kanalları',
    description: 'Uluslararası ücretsiz haber yayınları',
    url: 'https://iptv-org.github.io/iptv/categories/news.m3u',
  },
  {
    id: 'pack-iptv-doc',
    name: 'Dünya Belgesel Kanalları',
    description: 'Bilim, doğa ve tarih belgesel yayınları',
    url: 'https://iptv-org.github.io/iptv/categories/documentary.m3u',
  },
  {
    id: 'pack-iptv-music',
    name: 'Dünya Müzik Kanalları',
    description: 'Canlı müzik ve klip televizyonları',
    url: 'https://iptv-org.github.io/iptv/categories/music.m3u',
  },
];

export const BUILTIN_PLAYLIST_ID = 'builtin-open-tv';

// Public official open HLS streams for immediate out-of-box playback.
export const BUILTIN_TV_CHANNELS: TVChannel[] = [
  // Türkiye Ulusal & Kamu
  {
    id: 'tv-trt-1',
    name: 'TRT 1 HD',
    url: 'https://tv-trt1.medya.trt.com.tr/master.m3u8',
    group: 'Ulusal',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-2',
    name: 'TRT 2 Kültür',
    url: 'https://tv-trt2.medya.trt.com.tr/master.m3u8',
    group: 'Ulusal',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-haber',
    name: 'TRT Haber HD',
    url: 'https://tv-trthaber.medya.trt.com.tr/master.m3u8',
    group: 'Haber',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-spor',
    name: 'TRT Spor HD',
    url: 'https://tv-trtspor1.medya.trt.com.tr/master.m3u8',
    group: 'Spor',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-spor-yildiz',
    name: 'TRT Spor Yıldız',
    url: 'https://tv-trtspor2.medya.trt.com.tr/master.m3u8',
    group: 'Spor',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-belgesel',
    name: 'TRT Belgesel',
    url: 'https://tv-trtbelgesel.medya.trt.com.tr/master.m3u8',
    group: 'Belgesel',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-muzik',
    name: 'TRT Müzik',
    url: 'https://tv-trtmuzik.medya.trt.com.tr/master.m3u8',
    group: 'Müzik',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-cocuk',
    name: 'TRT Çocuk',
    url: 'https://tv-trtcocuk.medya.trt.com.tr/master.m3u8',
    group: 'Çocuk',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-avaz',
    name: 'TRT Avaz',
    url: 'https://tv-trtavaz.medya.trt.com.tr/master.m3u8',
    group: 'Ulusal',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-kurdi',
    name: 'TRT Kurdî',
    url: 'https://tv-trtkurdi.medya.trt.com.tr/master.m3u8',
    group: 'Yerel',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-arabi',
    name: 'TRT Arabi',
    url: 'https://tv-trtarabi.medya.trt.com.tr/master.m3u8',
    group: 'Dünya',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-trt-world',
    name: 'TRT World HD',
    url: 'https://tv-trtworld.medya.trt.com.tr/master.m3u8',
    group: 'Dünya',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },

  // Uluslararası Açık Yayınlar
  {
    id: 'tv-aljazeera-en',
    name: 'Al Jazeera English',
    url: 'https://live-hls-web-aje.getaj.net/AJE/01.m3u8',
    group: 'Dünya',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-dw-en',
    name: 'DW News (EN)',
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    group: 'Haber',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-france24-en',
    name: 'France 24 (EN)',
    url: 'https://cdn-ue1-prod.tsv2.amagi.tv/linear/amg00106-france24-france24-lg/playlist.m3u8',
    group: 'Haber',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-redbull',
    name: 'Red Bull TV',
    url: 'https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8',
    group: 'Spor',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
  {
    id: 'tv-mux-test',
    name: 'Test Yayını (HLS 1080p)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    group: 'Test',
    playlistId: BUILTIN_PLAYLIST_ID,
    playlistName: 'Açık Yayın Başlangıç Listesi',
    isDefault: true,
  },
];

export const BUILTIN_TV_PLAYLIST: M3UPlaylist = {
  id: BUILTIN_PLAYLIST_ID,
  name: 'Açık Yayın Başlangıç Listesi',
  sourceType: 'builtin',
  channelCount: BUILTIN_TV_CHANNELS.length,
  updatedAt: new Date().toISOString(),
  enabled: true,
};

export const GAUGE_THEMES: Array<{
  id: GaugeThemeId;
  name: string;
  subtitle: string;
}> = [
  {id: 'ruzgar', name: 'Rüzgâr', subtitle: 'Akışkan bakır çizgiler'},
  {id: 'motor', name: 'Motor', subtitle: 'Sıcaklık, yakıt ve akü paneli'},
  {id: 'aurora', name: 'Aurora', subtitle: 'Gece sürüşü kuzey ışığı'},
  {id: 'yorunge', name: 'Yörünge', subtitle: 'Bakır parçacıklı hız halkası'},
  {id: 'kure', name: 'Küre', subtitle: 'Eşmerkezli derin dalgalar'},
  {id: 'tunel', name: 'Tünel', subtitle: 'Hıza duyarlı ışık çizgileri'},
  {id: 'mercek', name: 'Mercek', subtitle: 'Klasik kronograf kadran'},
  {id: 'kokpit', name: 'Kokpit', subtitle: 'Hassas analog hız göstergesi'},
];

export const ACCENT_OPTIONS: Array<{id: AccentId; name: string; hex: string}> = [
  {id: 'sage', name: 'Adaçayı Yeşili', hex: '#9fb49f'},
  {id: 'copper', name: 'Sıcak Bakır', hex: '#d29463'},
  {id: 'ice', name: 'Buz Mavisi', hex: '#93b7c8'},
  {id: 'amber', name: 'Kehribar', hex: '#e0b872'},
];

export const TURKISH_CITIES = [
  'Istanbul',
  'Ankara',
  'Izmir',
  'Bursa',
  'Antalya',
  'Konya',
  'Adana',
  'Gaziantep',
  'Kayseri',
  'Trabzon',
  'Samsun',
  'Eskisehir',
  'Mersin',
  'Diyarbakir',
  'Erzurum',
  'Sakarya',
];

export const DEFAULT_SETTINGS: AppSettings = {
  homeGauge: 'ruzgar',
  accent: 'sage',
  buttonScale: 100,
  useStreamProxy: false,
  audioOnlyAboveSpeed: false,
  voiceFeedback: true,
  vehicleName: 'Arabam',
  fuelConsumptionAvg: 5.8,
  fuelPriceTry: 44.5,
  selectedCity: 'Istanbul',
  lastConnectedLabel: 'Android Studio projesi hazır',
};
