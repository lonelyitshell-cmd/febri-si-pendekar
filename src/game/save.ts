import type { SaveData } from './chapters/types';

const SAVE_KEY = 'febri_wanayasa_save_v1';

export function loadSave(): SaveData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (parsed.version !== 1 || typeof parsed.chapterId !== 'number') return null;
    return {
      version: 1,
      chapterId: parsed.chapterId,
      level: typeof parsed.level === 'number' ? parsed.level : undefined,
      activeJurusId: parsed.activeJurusId,
      talkedToVillager: Boolean(parsed.talkedToVillager),
      inspectedClue: Boolean(parsed.inspectedClue),
      enemyDefeated: Boolean(parsed.enemyDefeated),
      relics: Array.isArray(parsed.relics) ? parsed.relics : [],
      playerHp: typeof parsed.playerHp === 'number' ? parsed.playerHp : 100,
      hitsLanded: typeof parsed.hitsLanded === 'number' ? parsed.hitsLanded : 0,
      elapsedSeconds: typeof parsed.elapsedSeconds === 'number' ? parsed.elapsedSeconds : 0,
      chapterCompleted: Boolean(parsed.chapterCompleted),
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
    };
  } catch {
    return null;
  }
}

export function writeSave(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota issues on private browsing
  }
}

export function clearSave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore storage errors
  }
}
