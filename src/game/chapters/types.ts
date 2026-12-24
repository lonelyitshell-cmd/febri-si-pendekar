export type GamePhase =
  | 'title'
  | 'prologue'
  | 'playing'
  | 'dialog'
  | 'paused'
  | 'chapter_complete'
  | 'gameover';

export type RelicId = 'surat' | 'gelang' | 'lonceng';

export interface RelicDef {
  id: RelicId;
  name: string;
  chapter: number;
  description: string;
  locationHint: string;
}

export interface DialogChoice {
  label: string;
  nextNodeId: string | null; // null closes dialog
  action?: 'heal' | 'mark_talked' | 'finish_chapter';
}

export interface DialogNode {
  id: string;
  speaker: 'Pak Darma' | 'Febri' | 'Narator';
  text: string;
  nextNodeId?: string | null;
  choices?: DialogChoice[];
  action?: 'heal' | 'mark_talked' | 'finish_chapter';
}

export type EnemyArchetype =
  | 'pocong'
  | 'kuntilanak'
  | 'tuyul'
  | 'sundel_bolong'
  | 'wewe_gombel'
  | 'leak'
  | 'banaspati'
  | 'genderuwo'
  | 'ki_wira';

export type JurusId =
  | 'tebasan_beruntun'
  | 'hindaran_kilat'
  | 'pagar_gaib'
  | 'pukulan_tenaga_dalam'
  | 'golok_cahaya';

export interface JurusDef {
  id: JurusId;
  name: string;
  shortName: string;
  unlockChapter: number;
  cooldownSec: number;
  description: string;
  accentColor: string;
}

export interface EnemySpec {
  archetype: EnemyArchetype;
  name: string;
  appearance: string;
  soundProfile: string;
  attackPattern: string;
  weakness: string;
  hasVulnerabilityWindow?: boolean;
}

export interface EnemyConfig {
  archetype: EnemyArchetype;
  name: string;
  maxHp: number;
  speed: number;
  enragedThreshold: number;
  attackPatternDesc: string;
  weaknessDesc?: string;
  dropRelicId?: RelicId;
}

export interface ChapterMeta {
  id: number;
  title: string;
  subtitle: string;
  enemyArchetype?: EnemyArchetype;
  unlocksJurusId?: JurusId;
  rewardRelicId?: RelicId;
  implemented: boolean;
}

export interface ChapterConfig extends ChapterMeta {
  prologueBeats: string[];
  villagerName: string;
  villagerStartDialogId: string;
  villagerRepeatDialogId: string;
  villagerHealDialogId: string;
  villagerVictoryDialogId: string;
  clueInspectionDialogId: string;
  dialogNodes: Record<string, DialogNode>;
  enemy: EnemyConfig;
  playerMaxHp: number;
}

export interface SaveData {
  version: 1;
  chapterId: number;
  level?: number;
  activeJurusId?: JurusId;
  talkedToVillager: boolean;
  inspectedClue: boolean;
  enemyDefeated: boolean;
  relics: RelicId[];
  playerHp: number;
  hitsLanded: number;
  elapsedSeconds: number;
  chapterCompleted: boolean;
  updatedAt: number;
}

export interface MinimapBlip {
  x: number;
  z: number;
  yaw?: number;
  visible: boolean;
}

export interface MinimapState {
  player: MinimapBlip;
  villager: MinimapBlip;
  clue: MinimapBlip;
  enemy: MinimapBlip;
  relic: MinimapBlip;
}

export type InteractKind = 'villager' | 'clue' | 'relic' | null;

export interface HudSnapshot {
  phase: GamePhase;
  chapterId: number;
  chapterTitle: string;
  chapterSubtitle: string;
  playerLevel: number;
  playerHp: number;
  playerMaxHp: number;
  unlockedJurus: JurusId[];
  activeJurusId: JurusId;
  jurusCooldownRatio: number;
  jurusCooldownSec: number;
  jurusActive: boolean;
  enemyName: string;
  enemyHp: number;
  enemyMaxHp: number;
  enemyEngaged: boolean;
  enemyDefeated: boolean;
  enemyTelegraph: boolean;
  interactKind: InteractKind;
  interactLabel: string;
  talkedToVillager: boolean;
  inspectedClue: boolean;
  attackCooldownRatio: number;
  dodgeCooldownRatio: number;
  damageFlash: number;
  prologueIndex: number;
  prologueTotal: number;
  prologueText: string;
  activeNode: DialogNode | null;
  muted: boolean;
  objectiveText: string;
  relics: RelicId[];
  toastText: string | null;
  hitsLanded: number;
  elapsedSeconds: number;
  hasSave: boolean;
  lastSavedText: string | null;
  minimap: MinimapState;
}
