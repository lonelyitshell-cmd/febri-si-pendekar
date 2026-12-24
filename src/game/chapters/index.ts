import { CHAPTER_1, RELIC_DEFS } from './chapter1';
import { ENEMY_BESTIARY, getPlayerStatsForChapter, JURUS_DEFS, JURUS_ORDER } from './progression';
import type { ChapterConfig, ChapterMeta } from './types';

export { ENEMY_BESTIARY, getPlayerStatsForChapter, JURUS_DEFS, JURUS_ORDER, RELIC_DEFS };

export const CHAPTER_LIST: ChapterMeta[] = [
  {
    id: 1,
    title: 'Bab 1: Malam Keempat',
    subtitle: 'Jalan Desa Wanayasa · Pocong',
    enemyArchetype: 'pocong',
    unlocksJurusId: 'tebasan_beruntun',
    rewardRelicId: 'surat',
    implemented: true,
  },
  {
    id: 2,
    title: 'Bab 2: Suara di Kebun Bambu',
    subtitle: 'Kuntilanak · Mencari Sekar',
    enemyArchetype: 'kuntilanak',
    unlocksJurusId: 'hindaran_kilat',
    implemented: false,
  },
  {
    id: 3,
    title: 'Bab 3: Kunci Sumur Tua',
    subtitle: 'Tuyul · Gelang Sekar & Jejak Ki Wira',
    enemyArchetype: 'tuyul',
    rewardRelicId: 'gelang',
    implemented: false,
  },
  {
    id: 4,
    title: 'Bab 4: Saksi di Jembatan',
    subtitle: 'Sundel Bolong · Kesaksian Hilangnya Sekar',
    enemyArchetype: 'sundel_bolong',
    unlocksJurusId: 'pagar_gaib',
    implemented: false,
  },
  {
    id: 5,
    title: 'Bab 5: Anak-Anak yang Hilang',
    subtitle: 'Wewe Gombel · Hutan Belakang Desa',
    enemyArchetype: 'wewe_gombel',
    implemented: false,
  },
  {
    id: 6,
    title: 'Bab 6: Teror Balai Desa',
    subtitle: 'Leak · Api Gelap di Pendopo',
    enemyArchetype: 'leak',
    unlocksJurusId: 'pukulan_tenaga_dalam',
    implemented: false,
  },
  {
    id: 7,
    title: 'Bab 7: Sawah Membara',
    subtitle: 'Banaspati · Serang Saat Api Meredup',
    enemyArchetype: 'banaspati',
    implemented: false,
  },
  {
    id: 8,
    title: 'Bab 8: Penjaga Makam',
    subtitle: 'Genderuwo · Menjatuhkan Lonceng',
    enemyArchetype: 'genderuwo',
    unlocksJurusId: 'golok_cahaya',
    rewardRelicId: 'lonceng',
    implemented: false,
  },
  {
    id: 9,
    title: 'Bab 9: Malam Gerhana',
    subtitle: 'Semua Arwah Gentayangan Menyerang Desa',
    implemented: false,
  },
  {
    id: 10,
    title: 'Bab 10: Purnama Terakhir',
    subtitle: 'Ki Wira · Bos Tiga Tahap & True Ending',
    enemyArchetype: 'ki_wira',
    implemented: false,
  },
];

export const CHAPTER_CONFIGS: Record<number, ChapterConfig> = {
  1: CHAPTER_1,
};

export function getChapterConfig(id: number): ChapterConfig {
  return CHAPTER_CONFIGS[id] ?? CHAPTER_1;
}
