import { X } from 'lucide-react';
import { CHAPTER_LIST, RELIC_DEFS } from '../game/chapters';
import type { RelicId } from '../game/chapters/types';

interface InventoryDrawerProps {
  relics: RelicId[];
  onClose: () => void;
}

const RELIC_ORDER: RelicId[] = ['surat', 'gelang', 'lonceng'];

export function InventoryDrawer({ relics, onClose }: InventoryDrawerProps) {
  return (
    <div
      className="pointer-events-auto absolute inset-0 z-40 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(6, 10, 18, 0.78)' }}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-md border border-[#c99c4a]/50 bg-[#101724] p-5 sm:p-6"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: '0 16px 40px rgba(0,0,0,0.68)' }}
      >
        <div className="flex items-center justify-between border-b border-[#e6cfa4]/15 pb-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#f2d085]">
              Benda Penting & Bab
            </h2>
            <p className="text-xs text-[#dfd2ba]/72">
              Terkumpul {relics.length} / 3 benda kunci untuk True Ending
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

        {/* 3 Relics grid */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {RELIC_ORDER.map((id) => {
            const def = RELIC_DEFS[id];
            const found = relics.includes(id);
            return (
              <div
                key={id}
                className="rounded border p-3"
                style={{
                  backgroundColor: found ? 'rgba(42, 34, 20, 0.72)' : 'rgba(15, 22, 34, 0.65)',
                  borderColor: found ? 'rgba(223, 174, 90, 0.65)' : 'rgba(230, 207, 164, 0.14)',
                }}
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span
                    className={`text-sm font-semibold ${
                      found ? 'text-[#f6d994]' : 'text-[#9aa4b5]'
                    }`}
                  >
                    {found ? def.name : 'Belum Ditemukan'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-[#d6cbb6]/75">
                  {found ? def.description : def.locationHint}
                </p>
              </div>
            );
          })}
        </div>

        {/* Modular Chapter Roadmap */}
        <div className="mt-5 border-t border-[#e6cfa4]/15 pt-3.5">
          <p className="text-xs font-medium tracking-wide text-[#dfae5a]">Alur Kisah Wanayasa</p>
          <div className="mt-2 space-y-1.5">
            {CHAPTER_LIST.map((ch) => (
              <div
                key={ch.id}
                className="flex items-center justify-between text-xs py-1 border-b border-[#e6cfa4]/8 last:border-b-0"
              >
                <span className={ch.implemented ? 'text-[#f5e7cb] font-medium' : 'text-[#9ca5b4]/75'}>
                  {ch.title}
                </span>
                <span className={ch.implemented ? 'text-[#e5b864]' : 'text-[#8791a3]/65'}>
                  {ch.implemented ? 'Aktif' : 'Menyusul'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
