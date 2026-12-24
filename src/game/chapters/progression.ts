import type { EnemyArchetype, EnemySpec, JurusDef, JurusId } from './types';

export const JURUS_ORDER: JurusId[] = [
  'tebasan_beruntun',
  'hindaran_kilat',
  'pagar_gaib',
  'pukulan_tenaga_dalam',
  'golok_cahaya',
];

export const JURUS_DEFS: Record<JurusId, JurusDef> = {
  tebasan_beruntun: {
    id: 'tebasan_beruntun',
    name: 'Tebasan Beruntun',
    shortName: 'Jurus',
    unlockChapter: 1,
    cooldownSec: 5.5,
    description: 'Tiga tebasan golok cepat beruntun dengan jangkauan lebar yang mengguncang lawan.',
    accentColor: '#f2bd57',
  },
  hindaran_kilat: {
    id: 'hindaran_kilat',
    name: 'Hindaran Kilat',
    shortName: 'Kilat',
    unlockChapter: 2,
    cooldownSec: 4.5,
    description: 'Melesat sangat cepat melewati serangan musuh lalu membuka serangan balasan.',
    accentColor: '#76d4f7',
  },
  pagar_gaib: {
    id: 'pagar_gaib',
    name: 'Pagar Gaib',
    shortName: 'Pagar',
    unlockChapter: 4,
    cooldownSec: 9.0,
    description: 'Lingkaran pelindung batin yang menahan serangan arwah dan memantulkan energi jahat.',
    accentColor: '#8ef0c0',
  },
  pukulan_tenaga_dalam: {
    id: 'pukulan_tenaga_dalam',
    name: 'Pukulan Tenaga Dalam',
    shortName: 'Tenaga',
    unlockChapter: 6,
    cooldownSec: 7.5,
    description: 'Hentakan gelombang tenaga dalam yang mendorong mundur dan mematahkan pertahanan hantu.',
    accentColor: '#ff9466',
  },
  golok_cahaya: {
    id: 'golok_cahaya',
    name: 'Golok Cahaya',
    shortName: 'Cahaya',
    unlockChapter: 8,
    cooldownSec: 11.0,
    description: 'Membungkus golok dengan cahaya murni untuk menembus kegelapan dan arwah kuat.',
    accentColor: '#fff1a6',
  },
};

export const ENEMY_BESTIARY: Record<EnemyArchetype, EnemySpec> = {
  pocong: {
    archetype: 'pocong',
    name: 'Pocong',
    appearance: 'Sosok terbungkus kain kafan bertali dengan mata menyala hijau pucat.',
    soundProfile: 'Debuman lompatan berat dan desis naik sebelum menerkam.',
    attackPattern: 'Melompat mengejar, merunduk memerah, lalu menerkam lurus.',
    weakness: 'Terbuka saat jeda pemulihan setelah terkamannya dihindari.',
  },
  kuntilanak: {
    archetype: 'kuntilanak',
    name: 'Kuntilanak',
    appearance: 'Sosok bergaun putih panjang berambut terurai melayang di antara bambu.',
    soundProfile: 'Tawa lirih bergema dan panggilan nama warga.',
    attackPattern: 'Melayang menjauh, memanggil angin dingin, lalu menyambar diagonal.',
    weakness: 'Terganggu saat dihentikan dengan serangan jarak dekat setelah meluncur.',
  },
  tuyul: {
    archetype: 'tuyul',
    name: 'Tuyul',
    appearance: 'Sosok kecil gesit pembawa kunci sumur tua.',
    soundProfile: 'Langkah kaki cepat dan kekehan pelan.',
    attackPattern: 'Berlari memutar cepat, mencuri jarak, dan melempar debu.',
    weakness: 'Mudah terpental saat tersudut oleh Tebasan Beruntun.',
  },
  sundel_bolong: {
    archetype: 'sundel_bolong',
    name: 'Sundel Bolong',
    appearance: 'Sosok berjubah pucat di jembatan malam dengan punggung berlubang gelap.',
    soundProfile: 'Bisikan serak dan bunyi kayu jembatan berderit.',
    attackPattern: 'Berhenti membelakangi, lalu berbalik melepaskan cakaran kabut.',
    weakness: 'Rentan ketika memanggil kabut dari sisi depan.',
  },
  wewe_gombel: {
    archetype: 'wewe_gombel',
    name: 'Wewe Gombel',
    appearance: 'Sosok jangkung berambut lebat penjaga tempat persembunyian anak-anak.',
    soundProfile: 'Dengungan rendah dan gemerisik dedaunan.',
    attackPattern: 'Mencengkeram area lebar dan melompat mundur ke bayangan.',
    weakness: 'Terpukul keras oleh Pagar Gaib dan serangan balasan cepat.',
  },
  leak: {
    archetype: 'leak',
    name: 'Leak',
    appearance: 'Sosok bertopeng bara merah dengan taring panjang dan aura api gelap.',
    soundProfile: 'Auman serak dan percikan bara.',
    attackPattern: 'Berputar cepat dan menyemburkan bara di balai desa.',
    weakness: 'Terpental saat dihantam Pukulan Tenaga Dalam.',
  },
  banaspati: {
    archetype: 'banaspati',
    name: 'Banaspati',
    appearance: 'Bola api raksasa melayang yang membakar sawah malam.',
    soundProfile: 'Gemuruh lidah api dan letupan panas.',
    attackPattern: 'Terbang melayang sambil melempar bola api bertubi-tubi.',
    weakness: 'Hanya bisa diserang ketika apinya meredup sejenak setelah melempar api.',
    hasVulnerabilityWindow: true,
  },
  genderuwo: {
    archetype: 'genderuwo',
    name: 'Genderuwo',
    appearance: 'Raksasa berbulu gelap bermata merah penjaga gerbang makam.',
    soundProfile: 'Geraman berat menggema dan hentakan tanah.',
    attackPattern: 'Menghantam tanah menciptakan gelombang kejut dan serudukan bahu.',
    weakness: 'Rentan selama pulih dari hantaman tanah dan terhadap Golok Cahaya.',
  },
  ki_wira: {
    archetype: 'ki_wira',
    name: 'Ki Wira',
    appearance: 'Dukun tua berjubah gelap pemegang tongkat pusaka pengendali arwah.',
    soundProfile: 'Lantunan mantra berat berpadu dentang lonceng kuno.',
    attackPattern: 'Tiga tahap: memanggil arwah, perisai mantra, lalu badai purnama terakhir.',
    weakness: 'Surat, Gelang, dan Lonceng yang lengkap melemahkan perisai mantranya.',
  },
};

export interface PlayerProgressionStats {
  level: number;
  maxHp: number;
  baseDamage: number;
  unlockedJurus: JurusId[];
}

export function getPlayerStatsForChapter(chapterId: number): PlayerProgressionStats {
  const level = Math.max(1, Math.min(10, chapterId));
  const maxHp = 100 + (level - 1) * 15;
  const baseDamage = 16 + (level - 1) * 3;
  const unlockedJurus = JURUS_ORDER.filter((id) => JURUS_DEFS[id].unlockChapter <= level);
  return { level, maxHp, baseDamage, unlockedJurus };
}
