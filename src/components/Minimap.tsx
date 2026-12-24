import type { MinimapState } from '../game/chapters/types';

interface MinimapProps {
  data: MinimapState;
}

// World Z spans roughly [-40, 12] -> map to Y [10, 92]
// World X spans roughly [-10, 10] -> map to X [12, 68]
function worldToMap(x: number, z: number): { mx: number; my: number } {
  const mx = 40 + (x / 10.5) * 28;
  const my = 12 + ((z + 40) / 52) * 76;
  return {
    mx: Math.max(8, Math.min(72, mx)),
    my: Math.max(8, Math.min(92, my)),
  };
}

export function Minimap({ data }: MinimapProps) {
  const p = worldToMap(data.player.x, data.player.z);
  const v = worldToMap(data.villager.x, data.villager.z);
  const c = worldToMap(data.clue.x, data.clue.z);
  const e = worldToMap(data.enemy.x, data.enemy.z);
  const r = worldToMap(data.relic.x, data.relic.z);

  // Player yaw: 0 faces +Z (down on map), PI faces -Z (up on map)
  const arrowDeg = -((data.player.yaw ?? Math.PI) * 180) / Math.PI;

  return (
    <div
      className="relative overflow-hidden rounded-md border border-[#e6cfa4]/30"
      style={{
        width: 72,
        height: 92,
        backgroundColor: 'rgba(10, 15, 25, 0.78)',
        boxShadow: '0 4px 12px rgba(0,0,0,0.45)',
      }}
      aria-label="Peta Kecil Desa Wanayasa"
    >
      <svg viewBox="0 0 80 100" className="h-full w-full">
        {/* Clearing circle (Kebun Bambu arena) */}
        <circle cx="40" cy="24" r="18" fill="#2a2822" stroke="#4c4a3d" strokeWidth="1" />
        {/* Village road corridor */}
        <rect x="30" y="24" width="20" height="66" rx="2" fill="#2d2720" stroke="#4b4234" strokeWidth="1" />
        {/* North marker */}
        <text x="40" y="10" textAnchor="middle" fill="#c9b692" fontSize="7" fontWeight="600">
          U
        </text>

        {/* Clue lantern (blue-white diamond) */}
        {data.clue.visible && (
          <polygon
            points={`${c.mx},${c.my - 3.5} ${c.mx + 3.2},${c.my} ${c.mx},${c.my + 3.5} ${c.mx - 3.2},${c.my}`}
            fill="#84d9f7"
          />
        )}

        {/* Relic Sobekan Surat (warm gold star dot) */}
        {data.relic.visible && (
          <circle cx={r.mx} cy={r.my} r="3.4" fill="#ffd86e" stroke="#4a310a" strokeWidth="0.9" />
        )}

        {/* Pak Darma (warm amber dot) */}
        {data.villager.visible && (
          <circle cx={v.mx} cy={v.my} r="3.2" fill="#e8a84a" stroke="#18120a" strokeWidth="0.8" />
        )}

        {/* Pocong enemy (jade-red threat dot) */}
        {data.enemy.visible && (
          <circle cx={e.mx} cy={e.my} r="3.8" fill="#e05252" stroke="#1c0a0a" strokeWidth="0.8" />
        )}

        {/* Febri player directional chevron */}
        <g transform={`translate(${p.mx}, ${p.my}) rotate(${arrowDeg})`}>
          <polygon points="0,4.8 -3.4,-3.2 0,-1.4 3.4,-3.2" fill="#f7f1e1" stroke="#11161f" strokeWidth="0.8" />
        </g>
      </svg>
    </div>
  );
}
