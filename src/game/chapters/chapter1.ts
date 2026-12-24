import type { ChapterConfig, RelicDef } from './types';

export const RELIC_DEFS: Record<'surat' | 'gelang' | 'lonceng', RelicDef> = {
  surat: {
    id: 'surat',
    name: 'Sobekan Surat',
    chapter: 1,
    description:
      'Kertas kusut beraroma tanah basah dengan tulisan tangan yang terpotong: "...jangan percaya pada cahaya sumur, panggil namanya sebelum..."',
    locationHint: 'Jatuh di dekat semak tepi kebun bambu setelah pocong tumbang.',
  },
  gelang: {
    id: 'gelang',
    name: 'Gelang Sekar',
    chapter: 3,
    description: 'Gelang perak kecil milik Sekar yang tersembunyi di sekitar Sumur Tua.',
    locationHint: 'Akan ditemukan pada Bab 3: Kunci Sumur Tua.',
  },
  lonceng: {
    id: 'lonceng',
    name: 'Lonceng Kuno',
    chapter: 8,
    description: 'Lonceng perunggu milik Ki Wira yang dijatuhkan Genderuwo penjaga makam.',
    locationHint: 'Akan ditemukan pada Bab 8: Penjaga Makam.',
  },
};

export const CHAPTER_1: ChapterConfig = {
  id: 1,
  title: 'Bab 1: Malam Keempat',
  subtitle: 'Desa Wanayasa',
  implemented: true,
  playerMaxHp: 100,
  villagerName: 'Pak Darma',
  prologueBeats: [
    'Sudah tiga malam Desa Wanayasa tidak bisa tidur.',
    'Lampu padam sendiri, ayam diam, dan dari kebun bambu terdengar suara memanggil nama warga.',
    'Malam keempat, seorang pendekar datang. Namanya Febri.',
  ],
  villagerStartDialogId: 'darma_intro_1',
  villagerRepeatDialogId: 'darma_repeat',
  villagerHealDialogId: 'darma_heal_1',
  villagerVictoryDialogId: 'darma_victory_1',
  clueInspectionDialogId: 'clue_lantern',
  enemy: {
    archetype: 'pocong',
    name: 'Pocong Kebun Bambu',
    maxHp: 100,
    speed: 3.4,
    enragedThreshold: 0.5,
    attackPatternDesc: 'Melompat mengejar, merunduk merah lalu menerkam lurus.',
    dropRelicId: 'surat',
  },
  dialogNodes: {
    darma_intro_1: {
      id: 'darma_intro_1',
      speaker: 'Pak Darma',
      text: 'Syukurlah kamu tiba, Febri... Sejak malam pertama, lampu di sepanjang jalan padam satu per satu. Warga ketakutan di dalam rumah.',
      choices: [
        { label: 'Apa yang muncul di jalan desa?', nextNodeId: 'darma_explain' },
        { label: 'Dari mana suara panggilan itu?', nextNodeId: 'darma_voices' },
      ],
    },
    darma_explain: {
      id: 'darma_explain',
      speaker: 'Pak Darma',
      text: 'Sosok pocong berkeliaran di ujung jalan dekat kebun bambu. Periksa lentera yang padam di tengah jalan, lalu hadapi dia.',
      nextNodeId: 'darma_tip',
      action: 'mark_talked',
    },
    darma_voices: {
      id: 'darma_voices',
      speaker: 'Pak Darma',
      text: 'Suara itu datang dari kebun bambu yang lebih dalam... tapi malam ini jalan menuju ke sana dijaga oleh pocong itu.',
      nextNodeId: 'darma_tip',
      action: 'mark_talked',
    },
    darma_tip: {
      id: 'darma_tip',
      speaker: 'Pak Darma',
      text: 'Saat tubuhnya merunduk dan memerah, segera menghindar ke samping. Setelah ia mendarat, itulah celah untuk menebas.',
      choices: [
        { label: 'Siap, aku selidiki jalan sekarang.', nextNodeId: null, action: 'mark_talked' },
        { label: 'Ada hal lain yang mencurigakan?', nextNodeId: 'darma_clue_hint', action: 'mark_talked' },
      ],
    },
    darma_clue_hint: {
      id: 'darma_clue_hint',
      speaker: 'Pak Darma',
      text: 'Tadi sore aku melihat bayangan jatuh di dekat lentera yang pecah di tengah jalan. Mungkin ada petunjuk di sana.',
      nextNodeId: null,
      action: 'mark_talked',
    },
    darma_repeat: {
      id: 'darma_repeat',
      speaker: 'Pak Darma',
      text: 'Tetap waspada di ujung jalan dekat kebun bambu. Apakah kamu butuh istirahat sejenak?',
      choices: [
        { label: 'Aku masih kuat, Pak.', nextNodeId: null },
        { label: 'Boleh minta air hangat?', nextNodeId: 'darma_heal_1' },
      ],
    },
    darma_heal_1: {
      id: 'darma_heal_1',
      speaker: 'Pak Darma',
      text: 'Minumlah ramuan jahe hangat ini. Semoga tenagamu pulih sebelum kembali ke kebun bambu.',
      nextNodeId: null,
      action: 'heal',
    },
    clue_lantern: {
      id: 'clue_lantern',
      speaker: 'Febri',
      text: 'Lentera ini bukan padam karena angin. Kaca minyaknya retak dan ada jejak tanah basah mengarah ke tepi kebun bambu...',
      choices: [
        { label: 'Lanjutkan menyelidiki ke utara.', nextNodeId: null },
      ],
    },
    darma_victory_1: {
      id: 'darma_victory_1',
      speaker: 'Pak Darma',
      text: 'Hawa dingin di jalan akhirnya reda... Terima kasih, Febri! Tapi dari dalam kebun bambu, aku masih mendengar suara memanggil nama.',
      choices: [
        { label: 'Aku akan terus menyelidiki (Selesai Bab 1)', nextNodeId: null, action: 'finish_chapter' },
        { label: 'Beri aku waktu memeriksa sekitar dulu', nextNodeId: null },
      ],
    },
  },
};
