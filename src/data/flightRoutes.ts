import { RouteId } from '../types/learning';

export type RouteBiome = 'coastal' | 'volcano' | 'archipelago' | 'mountain';

export interface FlightRouteConfig {
  id: RouteId;
  name: string;
  originCode: string;
  originCity: string;
  originAirport: string;
  destCode: string;
  destCity: string;
  destAirport: string;
  realDistanceKm: number;
  flightDurationLabel: string;
  biome: RouteBiome;
  headwindKmh: number;
  skyTopHex: number;
  skyHorizonHex: number;
  fogHex: number;
  groundHex: number;
  accentTerrainHex: number;
  hasOcean: boolean;
  inspirationFact: string;
  scienceTip: string;
}

export const FLIGHT_ROUTES: Record<RouteId, FlightRouteConfig> = {
  makassar_bali: {
    id: 'makassar_bali',
    name: 'Makassar → Bali',
    originCode: 'UPG',
    originCity: 'Makassar',
    originAirport: 'Bandara Sultan Hasanuddin',
    destCode: 'DPS',
    destCity: 'Denpasar, Bali',
    destAirport: 'Bandara I Gusti Ngurah Rai',
    realDistanceKm: 635,
    flightDurationLabel: '1 jam 20 menit',
    biome: 'coastal',
    headwindKmh: 4,
    skyTopHex: 0x38bdf8,
    skyHorizonHex: 0xdbeafe,
    fogHex: 0xdbeafe,
    groundHex: 0x4ade80,
    accentTerrainHex: 0x16a34a,
    hasOcean: true,
    inspirationFact:
      'Bandara Sultan Hasanuddin di Makassar adalah hub penerbangan penting di Indonesia Timur, sedangkan landasan Ngurah Rai di Bali berada tepat di tepi laut biru!',
    scienceTip:
      'Saat mendarat di tepi laut, angin laut dari depan membantu sayap menghasilkan Gaya Angkat lebih stabil.',
  },
  jakarta_jogja: {
    id: 'jakarta_jogja',
    name: 'Jakarta → Yogyakarta',
    originCode: 'CGK',
    originCity: 'Jakarta',
    originAirport: 'Bandara Soekarno-Hatta',
    destCode: 'YIA',
    destCity: 'Yogyakarta',
    destAirport: 'Bandara Yogyakarta International',
    realDistanceKm: 440,
    flightDurationLabel: '1 jam 5 menit',
    biome: 'volcano',
    headwindKmh: 6,
    skyTopHex: 0x0ea5e9,
    skyHorizonHex: 0xe0f2fe,
    fogHex: 0xe0f2fe,
    groundHex: 0x65a30d,
    accentTerrainHex: 0x4d7c0f,
    hasOcean: false,
    inspirationFact:
      'Di Pulau Jawa, pesawat melintasi hamparan sawah hijau dan pemandangan gunung berapi megah seperti Gunung Slamet dan Gunung Merapi.',
    scienceTip:
      'Untuk naik melewati pegunungan saat lepas landas, gunakan Tenaga + besar agar Gaya Dorong mempercepat aliran udara di sayap.',
  },
  surabaya_bajo: {
    id: 'surabaya_bajo',
    name: 'Surabaya → Labuan Bajo',
    originCode: 'SUB',
    originCity: 'Surabaya',
    originAirport: 'Bandara Juanda',
    destCode: 'LBJ',
    destCity: 'Labuan Bajo',
    destAirport: 'Bandara Komodo',
    realDistanceKm: 790,
    flightDurationLabel: '1 jam 35 menit',
    biome: 'archipelago',
    headwindKmh: 8,
    skyTopHex: 0x0284c7,
    skyHorizonHex: 0xe0f2fe,
    fogHex: 0xe0f2fe,
    groundHex: 0x84cc16,
    accentTerrainHex: 0xca8a04,
    hasOcean: true,
    inspirationFact:
      'Indonesia punya lebih dari 17.000 pulau! Pesawat mempercepat perjalanan antarpulau dari Surabaya menuju Taman Nasional Komodo hanya dalam 95 menit.',
    scienceTip:
      'Perhatikan perbukitan di sekitar bandara tujuan; kurangi tenaga secara bertahap dan jaga laju turun di bawah 3 m/s.',
  },
  jayapura_wamena: {
    id: 'jayapura_wamena',
    name: 'Jayapura → Wamena',
    originCode: 'DJJ',
    originCity: 'Jayapura',
    originAirport: 'Bandara Sentani',
    destCode: 'WMX',
    destCity: 'Wamena',
    destAirport: 'Bandara Wamena (Lembah Baliem)',
    realDistanceKm: 255,
    flightDurationLabel: '45 menit',
    biome: 'mountain',
    headwindKmh: 11,
    skyTopHex: 0x2563eb,
    skyHorizonHex: 0xdbeafe,
    fogHex: 0xdbeafe,
    groundHex: 0x22c55e,
    accentTerrainHex: 0x15803d,
    hasOcean: false,
    inspirationFact:
      'Di Pegunungan Tengah Papua, pesawat menjadi jalur utama pengantar obat, buku sekolah, dan kebutuhan warga melewati Lembah Baliem yang dikelilingi gunung tinggi.',
    scienceTip:
      'Rute menantang! Angin pegunungan cukup kencang, jadi jaga kecepatan di atas 150 km/h agar pesawat tidak stall saat mendekati landasan.',
  },
};

export const ROUTE_LIST: FlightRouteConfig[] = [
  FLIGHT_ROUTES.makassar_bali,
  FLIGHT_ROUTES.jakarta_jogja,
  FLIGHT_ROUTES.surabaya_bajo,
  FLIGHT_ROUTES.jayapura_wamena,
];
