import { useState } from 'react';
import { X } from 'lucide-react';
import { CHAPTER_LIST, ENEMY_BESTIARY, JURUS_DEFS, JURUS_ORDER, RELIC_DEFS } from '../game/chapters';
import type { JurusId, RelicId } from '../game/chapters/types';

interface InventoryDrawerProps {
  relics: RelicId[];
  playerLevel: number;
  unlockedJurus: JurusId[];
  onClose: () => void;
}

const RELIC_ORDER: RelicId[] = ['surat', 'gelang', 'lonceng'];

type DrawerTab = 'benda' | 'jurus' | 'bab';

export function InventoryDrawer({
  relics,
  playerLevel,
  unlockedJurus,
  onClose,
}: InventoryDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('benda');

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 18, 0.80)' }}
      onClick={onClose}
    >
      <div
        className="flex max-h-[86vh] w-full max-w-xl flex-col rounded-md border border-[#c99c4a]/50 bg-[#101724] p-5"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: '0 16px 40px rgba(0,0,0,0.70)' }}
      >
        <div className="flex items-center justify-between border-b border-[#e6cfa4]/15 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f2d085]">
              Febri · Lv. {playerLevel}
            </h2>
            <p className="text-xs text-[#dfd2ba]/72 tabular-nums">
              Benda kunci {relics.length}/3 · Jurus terbuka {unlockedJurus.length}/5 · 10 Bab
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup Inventaris"
            className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e6cfa4]/25 text-[#f4ede1] hover:border-[#dfae5a]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Clean interactive segmented tabs */}
        <div className="mt-3 flex items-center gap-1 rounded-md bg-[#0a0f18] p-1">
          {(
            [
              { id: 'benda', label: 'Benda Kunci' },
              { id: 'jurus', label: 'Jurus Pendekar' },
              { id: 'bab', label: 'Daftar 10 Bab' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-[#2a2316] text-[#f5d58c]'
                  : 'text-[#a8b0bf] hover:text-[#f0e5cf]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div className="mt-3.5 overflow-y-auto pr-1">
          {tab === 'benda' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {RELIC_ORDER.map((id) => {
                const def = RELIC_DEFS[id];
                const found = relics.includes(id);
                return (
                  <div
                    key={id}
                    className="rounded border p-3"
                    style={{
                      backgroundColor: found ? 'rgba(42, 34, 20, 0.72)' : 'rgba(15, 22, 34, 0.65)',
                      borderColor: found
                        ? 'rgba(223, 174, 90, 0.65)'
                        : 'rgba(230, 207, 164, 0.14)',
                    }}
                  >
                    <span
                      className={`text-sm font-semibold ${
                        found ? 'text-[#f6d994]' : 'text-[#9aa4b5]'
                      }`}
                    >
                      {found ? def.name : 'Belum Ditemukan'}
                    </span>
                    <p className="mt-1 text-[11px] leading-snug text-[#d6cbb6]/75">
                      {found ? def.description : def.locationHint}
                    </p>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'jurus' && (
            <div className="space-y-2">
              {JURUS_ORDER.map((id) => {
                const j = JURUS_DEFS[id];
                const unlocked = unlockedJurus.includes(id);
                return (
                  <div
                    key={id}
                    className="flex items-start justify-between gap-3 rounded border p-3"
                    style={{
                      backgroundColor: unlocked
                        ? 'rgba(34, 28, 18, 0.72)'
                        : 'rgba(13, 18, 28, 0.55)',
                      borderColor: unlocked
                        ? 'rgba(223, 174, 90, 0.55)'
                        : 'rgba(230, 207, 164, 0.12)',
                    }}
                  >
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            unlocked ? 'text-[#f5d896]' : 'text-[#99a3b5]'
                          }`}
                        >
                          {j.name}
                        </span>
                        <span className="text-[11px] text-[#c7baa2]/70 tabular-nums">
                          Jeda {j.cooldownSec} dtk
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] leading-snug text-[#d6cbb6]/75">
                        {j.description}
                      </p>
                    </div>
                    <span
                      className={`text-[11px] whitespace-nowrap shrink-0 ${
                        unlocked ? 'text-[#e5b864]' : 'text-[#848fa3]'
                      }`}
                    >
                      {unlocked ? 'Aktif' : `Bab ${j.unlockChapter}`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'bab' && (
            <div className="space-y-1.5">
              {CHAPTER_LIST.map((ch) => {
                const spec = ch.enemyArchetype ? ENEMY_BESTIARY[ch.enemyArchetype] : null;
                return (
                  <div
                    key={ch.id}
                    className="rounded border px-3 py-2"
                    style={{
                      backgroundColor: ch.implemented
                        ? 'rgba(36, 30, 20, 0.70)'
                        : 'rgba(13, 18, 28, 0.45)',
                      borderColor: ch.implemented
                        ? 'rgba(223, 174, 90, 0.50)'
                        : 'rgba(230, 207, 164, 0.10)',
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span
                        className={`text-xs font-semibold ${
                          ch.implemented ? 'text-[#f7e3b7]' : 'text-[#c4cbd6]/85'
                        }`}
                      >
                        {ch.title}
                      </span>
                      <span
                        className={`text-[11px] whitespace-nowrap shrink-0 ${
                          ch.implemented ? 'text-[#e5b864]' : 'text-[#8791a3]/75'
                        }`}
                      >
                        {ch.implemented ? 'Aktif' : 'Menyusul'}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-[#aeb6c4]/75">
                      {ch.subtitle}
                      {spec?.hasVulnerabilityWindow ? ' · Kelemahan: serang saat apinya meredup' : ''}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
