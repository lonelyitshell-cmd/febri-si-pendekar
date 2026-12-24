import { CHAPTER_1, RELIC_DEFS } from './chapter1';
import type { ChapterConfig, ChapterMeta } from './types';

export { RELIC_DEFS };

export const CHAPTER_LIST: ChapterMeta[] = [
  {
    id: 1,
    title: 'Bab 1: Malam Keempat',
    subtitle: 'Jalan Desa Wanayasa',
    implemented: true,
  },
  {
    id: 2,
    title: 'Bab 2: Suara di Kebun Bambu',
    subtitle: 'Kuntilanak & Sekar',
    implemented: false,
  },
  {
    id: 3,
    title: 'Bab 3: Sumur Tua',
    subtitle: 'Teka-teki & Gelang Sekar',
    implemented: false,
  },
  {
    id: 4,
    title: 'Bab 4: Penjaga Makam',
    subtitle: 'Genderuwo & Lonceng Kuno',
    implemented: false,
  },
  {
    id: 5,
    title: 'Bab 5: Purnama Terakhir',
    subtitle: 'Ki Wira & Tiga Tahap',
    implemented: false,
  },
];

export const CHAPTER_CONFIGS: Record<number, ChapterConfig> = {
  1: CHAPTER_1,
};

export function getChapterConfig(id: number): ChapterConfig {
  return CHAPTER_CONFIGS[id] ?? CHAPTER_1;
}
