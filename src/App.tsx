import { useEffect, useRef, useState } from 'react';
import {
  Backpack,
  Flame,
  MessageSquare,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { InventoryDrawer } from './components/InventoryDrawer';
import { Joystick } from './components/Joystick';
import { Minimap } from './components/Minimap';
import { TitleSvg } from './components/TitleSvg';
import { CHAPTER_LIST, JURUS_DEFS } from './game/chapters';
import type { HudSnapshot } from './game/chapters/types';
import { WanayasaEngine } from './game/engine';

const INITIAL_HUD: HudSnapshot = {
  phase: 'title',
  chapterId: 1,
  chapterTitle: 'Bab 1: Malam Keempat',
  chapterSubtitle: 'Desa Wanayasa',
  playerLevel: 1,
  playerHp: 100,
  playerMaxHp: 100,
  unlockedJurus: ['tebasan_beruntun'],
  activeJurusId: 'tebasan_beruntun',
  jurusCooldownRatio: 0,
  jurusCooldownSec: 0,
  jurusActive: false,
  enemyName: 'Pocong Kebun Bambu',
  enemyHp: 100,
  enemyMaxHp: 100,
  enemyEngaged: false,
  enemyDefeated: false,
  enemyTelegraph: false,
  interactKind: null,
  interactLabel: 'Bicara',
  talkedToVillager: false,
  inspectedClue: false,
  attackCooldownRatio: 0,
  dodgeCooldownRatio: 0,
  damageFlash: 0,
  prologueIndex: 0,
  prologueTotal: 3,
  prologueText: '',
  activeNode: null,
  muted: false,
  objectiveText: 'Temui Pak Darma di pos ronda',
  relics: [],
  toastText: null,
  hitsLanded: 0,
  elapsedSeconds: 0,
  hasSave: false,
  lastSavedText: null,
  minimap: {
    player: { x: 0, z: 8.8, yaw: Math.PI, visible: true },
    villager: { x: -3.35, z: -2.5, visible: true },
    clue: { x: 1.6, z: -14.8, visible: true },
    enemy: { x: 0, z: -30.5, visible: true },
    relic: { x: -5.8, z: -34.2, visible: false },
  },
};

function useTypewriter(fullText: string, speedMs = 24) {
  const [displayed, setDisplayed] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    setDisplayed('');
    setDone(false);
    if (!fullText) return;
    let idx = 0;
    const id = window.setInterval(() => {
      idx += 1;
      if (idx >= fullText.length) {
        setDisplayed(fullText);
        setDone(true);
        window.clearInterval(id);
      } else {
        setDisplayed(fullText.slice(0, idx));
      }
    }, speedMs);
    return () => window.clearInterval(id);
  }, [fullText, speedMs]);

  const finishNow = () => {
    setDisplayed(fullText);
    setDone(true);
  };

  return { displayed, done, finishNow };
}

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function App() {
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<WanayasaEngine | null>(null);
  const dragPointerId = useRef<number | null>(null);
  const lastDragPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [isPortrait, setIsPortrait] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);

  useEffect(() => {
    const checkOrient = () => {
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 640);
    };
    checkOrient();
    window.addEventListener('resize', checkOrient);
    return () => window.removeEventListener('resize', checkOrient);
  }, []);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const engine = new WanayasaEngine(el, (snap) => setHud(snap), 1);
    engineRef.current = engine;
    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Drag-to-orbit camera handlers on open canvas area
  const handleCameraPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (hud.phase !== 'playing' || inventoryOpen) return;
    if (dragPointerId.current !== null) return;
    dragPointerId.current = e.pointerId;
    lastDragPos.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCameraPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerId.current !== e.pointerId) return;
    const dx = e.clientX - lastDragPos.current.x;
    const dy = e.clientY - lastDragPos.current.y;
    lastDragPos.current = { x: e.clientX, y: e.clientY };
    engineRef.current?.rotateCamera(dx, dy);
  };

  const handleCameraPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragPointerId.current !== e.pointerId) return;
    dragPointerId.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const prologueType = useTypewriter(hud.phase === 'prologue' ? hud.prologueText : '', 28);
  const dialogType = useTypewriter(
    hud.phase === 'dialog' && hud.activeNode ? hud.activeNode.text : '',
    18,
  );

  const handlePrologueTap = () => {
    if (!prologueType.done) {
      prologueType.finishNow();
    } else {
      engineRef.current?.advancePrologue();
    }
  };

  const handleDialogTap = () => {
    if (!dialogType.done) {
      dialogType.finishNow();
    } else if (hud.activeNode && (!hud.activeNode.choices || hud.activeNode.choices.length === 0)) {
      engineRef.current?.advanceDialog();
    }
  };

  const hasSurat = hud.relics.includes('surat');

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#090d16] text-[#f4ede1]">
      {/* Isolated WebGL canvas mount */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {/* Camera drag-to-orbit layer behind HUD buttons */}
      {hud.phase === 'playing' && !inventoryOpen && (
        <div
          onPointerDown={handleCameraPointerDown}
          onPointerMove={handleCameraPointerMove}
          onPointerUp={handleCameraPointerUp}
          onPointerCancel={handleCameraPointerUp}
          className="absolute inset-0 z-10 touch-none"
          aria-hidden="true"
        />
      )}

      {/* Subtle damage vignette flash */}
      {hud.damageFlash > 0.02 && (
        <div
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            opacity: hud.damageFlash * 0.62,
            background: 'radial-gradient(circle, transparent 42%, rgba(168, 28, 24, 0.92) 100%)',
          }}
        />
      )}

      {/* Portrait mode subtle reminder */}
      {isPortrait && hud.phase === 'playing' && (
        <div className="pointer-events-none absolute top-14 left-1/2 z-40 -translate-x-1/2 px-3 py-1 text-center text-[11px] text-[#f0dec0]/90 bg-[#0c121e]/88 border border-[#c99c4a]/40 rounded whitespace-nowrap">
          Putar HP ke mode landscape agar lebih nyaman
        </div>
      )}

      {/* Toast notification (relic pickup / heal / resume) */}
      {hud.toastText && hud.phase === 'playing' && (
        <div
          className="pointer-events-none absolute top-16 left-1/2 z-30 -translate-x-1/2 rounded border border-[#dfae5a]/60 px-4 py-1.5 text-xs sm:text-sm font-medium text-[#fff0ca] whitespace-nowrap"
          style={{
            backgroundColor: 'rgba(14, 19, 30, 0.92)',
            boxShadow: '0 6px 18px rgba(0,0,0,0.55)',
          }}
        >
          {hud.toastText}
        </div>
      )}

      {/* ================================================================= */}
      {/* TITLE SCREEN                                                      */}
      {/* ================================================================= */}
      {hud.phase === 'title' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-between safe-hud">
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(180deg, rgba(8,12,22,0.62) 0%, rgba(8,12,22,0.20) 48%, rgba(8,12,22,0.80) 100%)',
            }}
          />

          <div className="relative z-10 flex w-full items-center justify-between">
            <span className="text-xs tracking-[0.18em] text-[#dfae5a]/85">
              {hud.chapterTitle}
            </span>
            <button
              type="button"
              onClick={() => engineRef.current?.toggleMute()}
              aria-label={hud.muted ? 'Nyalakan suara' : 'Bisukan suara'}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e6cfa4]/30 bg-[#0c121e]/72 text-[#f4ede1] transition-colors hover:border-[#dfae5a]"
            >
              {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-4 sm:gap-6 pb-3 sm:pb-5">
            <TitleSvg />

            <div className="flex flex-wrap items-center justify-center gap-3">
              {hud.hasSave && (
                <button
                  type="button"
                  onClick={() => engineRef.current?.continueSavedGame()}
                  className="flex items-center gap-2.5 rounded-md border border-[#f2d085]/70 bg-[#b87f2d] px-7 py-3 text-sm sm:text-base font-semibold tracking-wider text-[#120d07] transition-all duration-150 hover:bg-[#d1973c] active:scale-95"
                  style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}
                >
                  <Play className="h-4 w-4 fill-current" />
                  Lanjutkan
                </button>
              )}

              <button
                type="button"
                onClick={() => engineRef.current?.startNewGame()}
                className={`flex items-center gap-2.5 rounded-md border px-8 py-3 text-sm sm:text-base font-semibold tracking-wider transition-all duration-150 active:scale-95 ${
                  hud.hasSave
                    ? 'border-[#e6cfa4]/40 bg-[#101828]/82 text-[#f4ede1] hover:border-[#dfae5a]'
                    : 'border-[#f2d085]/70 bg-[#b87f2d] text-[#120d07] hover:bg-[#d1973c]'
                }`}
                style={{ boxShadow: '0 8px 24px rgba(0,0,0,0.5)' }}
              >
                <Play className="h-4 w-4 fill-current" />
                {hud.hasSave ? 'Mulai Baru' : 'Mulai Petualangan'}
              </button>
            </div>

            <p className="text-xs tracking-wide text-[#e5d8bf]/80 text-center">
              Joystick / WASD · Geser Kamera · Serang · Jurus · Hindar · Bicara
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* CINEMATIC PROLOGUE                                                */}
      {/* ================================================================= */}
      {hud.phase === 'prologue' && (
        <div
          onClick={handlePrologueTap}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') handlePrologueTap();
          }}
          className="absolute inset-0 z-30 flex flex-col justify-between cursor-pointer safe-hud"
        >
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-20 sm:h-24"
            style={{ background: 'linear-gradient(180deg, rgba(6,9,16,0.92) 0%, rgba(6,9,16,0) 100%)' }}
          />
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-44 sm:h-52"
            style={{
              background:
                'linear-gradient(0deg, rgba(6,9,16,0.96) 0%, rgba(6,9,16,0.72) 55%, rgba(6,9,16,0) 100%)',
            }}
          />

          <div className="relative z-10 flex w-full items-center justify-between">
            <span className="text-xs tracking-[0.22em] text-[#dfae5a]/90 tabular-nums">
              Prolog · {hud.prologueIndex + 1} / {hud.prologueTotal}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                engineRef.current?.skipPrologue();
              }}
              className="px-3 py-1.5 text-xs text-[#e5d8bf]/80 transition-colors hover:text-[#f5d58c] whitespace-nowrap shrink-0"
            >
              Lewati
            </button>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-3xl pb-3 sm:pb-5 text-center">
            <p
              className="font-display text-xl sm:text-3xl leading-relaxed text-[#f7eedc]"
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.95)' }}
            >
              “{prologueType.displayed}”
            </p>
            <p className="mt-3 text-[11px] tracking-widest text-[#d4c29e]/75">
              {prologueType.done
                ? hud.prologueIndex < hud.prologueTotal - 1
                  ? 'Ketuk untuk melanjutkan'
                  : 'Ketuk untuk memulai Bab 1'
                : 'Ketuk untuk menampilkan teks'}
            </p>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* ACTIVE GAMEPLAY HUD                                               */}
      {/* ================================================================= */}
      {(hud.phase === 'playing' || hud.phase === 'dialog') && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between safe-hud">
          {/* Top Perimeter Row */}
          <div className="flex items-start justify-between gap-3">
            {/* Top-Left: Febri HP Bar & Mission Tracker */}
            <div className="flex flex-col gap-1 min-w-[156px] sm:min-w-[210px]">
              <div className="flex items-baseline justify-between text-xs gap-2">
                <span className="font-display text-base sm:text-lg font-semibold tracking-wide text-[#f2dfbc]">
                  Febri <span className="font-sans text-[11px] font-medium text-[#dfae5a] tabular-nums">Lv.{hud.playerLevel}</span>
                </span>
                <span className="tabular-nums text-[#e5d8bf]/85">
                  {hud.playerHp}/{hud.playerMaxHp}
                </span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-sm border border-[#e6cfa4]/35 bg-[#0c111a]/88">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${Math.max(0, (hud.playerHp / hud.playerMaxHp) * 100)}%`,
                    backgroundColor: hud.playerHp <= 30 ? '#d94538' : '#c93a2c',
                  }}
                />
              </div>

              <div
                className="mt-0.5 text-[11px] sm:text-xs text-[#f0e2c4]/90"
                style={{ textShadow: '0 2px 6px rgba(0,0,0,0.9)' }}
              >
                {hud.chapterTitle} · {hud.objectiveText}
              </div>

              {hud.lastSavedText && (
                <div className="text-[10px] text-[#d9c18a]/80">{hud.lastSavedText}</div>
              )}
            </div>

            {/* Top-Center: Enemy HP Bar (engaged & alive) */}
            {hud.enemyEngaged && !hud.enemyDefeated && (
              <div className="hidden sm:flex flex-col items-center gap-1 min-w-[210px] md:min-w-[260px]">
                <div className="flex w-full items-baseline justify-between text-xs">
                  <span className="font-display text-sm tracking-wide text-[#d4f2e6]">
                    {hud.enemyName}
                  </span>
                  <span className="tabular-nums text-[#cbe8db]/80">
                    {hud.enemyHp}/{hud.enemyMaxHp}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-sm border border-[#7bc9ab]/35 bg-[#091214]/85">
                  <div
                    className="h-full transition-all duration-150"
                    style={{
                      width: `${Math.max(0, (hud.enemyHp / hud.enemyMaxHp) * 100)}%`,
                      backgroundColor: hud.enemyTelegraph ? '#e04f4f' : '#6cc7a4',
                    }}
                  />
                </div>
                {hud.enemyTelegraph && (
                  <span className="text-[11px] font-medium tracking-wide text-[#ff9a8a]">
                    Awas, menerkam! Tekan Hindar
                  </span>
                )}
              </div>
            )}

            {/* Top-Right: Actions + Minimap */}
            <div className="flex flex-col items-end gap-2 shrink-0">
              <div className="pointer-events-auto flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setInventoryOpen(true)}
                  aria-label="Inventaris & Bab"
                  className="flex h-9 items-center gap-1.5 rounded-md border border-[#e6cfa4]/30 bg-[#0c121e]/78 px-2.5 text-xs text-[#f4ede1] transition-colors hover:border-[#dfae5a]"
                >
                  <Backpack className="h-3.5 w-3.5 text-[#dfae5a]" />
                  <span className="tabular-nums">{hud.relics.length}/3</span>
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.toggleMute()}
                  aria-label={hud.muted ? 'Nyalakan suara' : 'Bisukan suara'}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e6cfa4]/28 bg-[#0c121e]/78 text-[#f4ede1] transition-colors hover:border-[#dfae5a]"
                >
                  {hud.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => engineRef.current?.togglePause()}
                  aria-label="Jeda"
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-[#e6cfa4]/28 bg-[#0c121e]/78 text-[#f4ede1] transition-colors hover:border-[#dfae5a]"
                >
                  <Pause className="h-4 w-4" />
                </button>
              </div>
              {hud.phase === 'playing' && <Minimap data={hud.minimap} />}
            </div>
          </div>

          {/* Mobile compact Enemy HP bar */}
          {hud.enemyEngaged && !hud.enemyDefeated && (
            <div className="sm:hidden absolute top-[62px] left-1/2 -translate-x-1/2 flex flex-col items-center gap-0.5 w-44">
              <div className="flex w-full justify-between text-[11px] text-[#d4f2e6]">
                <span className="truncate">{hud.enemyName}</span>
                <span className="tabular-nums">{hud.enemyHp}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-sm border border-[#7bc9ab]/35 bg-[#091214]/85">
                <div
                  className="h-full transition-all duration-150"
                  style={{
                    width: `${Math.max(0, (hud.enemyHp / hud.enemyMaxHp) * 100)}%`,
                    backgroundColor: hud.enemyTelegraph ? '#e04f4f' : '#6cc7a4',
                  }}
                />
              </div>
            </div>
          )}

          {/* Bottom Controls during Active Play */}
          {hud.phase === 'playing' && (
            <div className="flex items-end justify-between w-full">
              {/* Left Thumb: Virtual Analog Joystick */}
              <Joystick
                onMove={(x, y) => engineRef.current?.setJoystick(x, y)}
                disabled={hud.phase !== 'playing'}
              />

              {/* Right Thumb: Bicara/Periksa/Ambil + Hindar + Serang */}
              <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3">
                {hud.interactKind && (
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      engineRef.current?.triggerInteract();
                    }}
                    className="flex h-15 w-15 sm:h-17 sm:w-17 flex-col items-center justify-center gap-0.5 rounded-full border border-[#f2d085]/85 text-[#f7ebd4] transition-transform duration-100 active:scale-92"
                    style={{
                      backgroundColor:
                        hud.interactKind === 'relic'
                          ? 'rgba(168, 122, 34, 0.94)'
                          : hud.interactKind === 'clue'
                            ? 'rgba(34, 88, 118, 0.92)'
                            : 'rgba(42, 79, 66, 0.92)',
                      boxShadow: '0 6px 18px rgba(0,0,0,0.52)',
                    }}
                  >
                    <MessageSquare className="h-4.5 w-4.5 text-[#ffe7ab]" />
                    <span className="text-[11px] font-medium">{hud.interactLabel}</span>
                  </button>
                )}

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    engineRef.current?.triggerJurus();
                  }}
                  aria-label={JURUS_DEFS[hud.activeJurusId].name}
                  className="relative flex h-16 w-16 sm:h-18 sm:w-18 flex-col items-center justify-center gap-0.5 rounded-full border border-[#f5c767]/75 bg-[#5a3b14]/92 text-[#fff0ca] transition-transform duration-100 active:scale-92 overflow-hidden"
                  style={{
                    boxShadow: '0 6px 18px rgba(0,0,0,0.52)',
                    opacity: hud.jurusCooldownRatio > 0.01 ? 0.65 : 1,
                  }}
                >
                  {/* Vertical cooldown fill overlay */}
                  {hud.jurusCooldownRatio > 0.01 && (
                    <div
                      className="pointer-events-none absolute inset-x-0 bottom-0 bg-black/55"
                      style={{ height: `${Math.round(hud.jurusCooldownRatio * 100)}%` }}
                    />
                  )}
                  <Flame className="relative z-10 h-5 w-5 text-[#ffd56e]" />
                  <span className="relative z-10 text-[11px] font-medium tabular-nums">
                    {hud.jurusCooldownRatio > 0.01
                      ? `${hud.jurusCooldownSec.toFixed(1)}d`
                      : JURUS_DEFS[hud.activeJurusId].shortName}
                  </span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    engineRef.current?.triggerDodge();
                  }}
                  aria-label="Hindar"
                  className="flex h-16 w-16 sm:h-18 sm:w-18 flex-col items-center justify-center gap-0.5 rounded-full border border-[#cfe1f5]/55 bg-[#1b2b3f]/90 text-[#eaf2fa] transition-transform duration-100 active:scale-92"
                  style={{
                    boxShadow: '0 6px 18px rgba(0,0,0,0.5)',
                    opacity: hud.dodgeCooldownRatio > 0.08 ? 0.55 : 1,
                  }}
                >
                  <Shield className="h-5 w-5 text-[#a8d0f8]" />
                  <span className="text-[11px] font-medium">Hindar</span>
                </button>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    engineRef.current?.triggerAttack();
                  }}
                  aria-label="Serang"
                  className="relative flex h-20 w-20 sm:h-24 sm:w-24 flex-col items-center justify-center gap-1 rounded-full border-2 border-[#f2cf84]/80 bg-[#9b3428]/92 text-[#fff5e2] transition-transform duration-100 active:scale-92"
                  style={{
                    boxShadow:
                      '0 8px 22px rgba(0,0,0,0.55), inset 0 2px 10px rgba(255,210,140,0.22)',
                    opacity: hud.attackCooldownRatio > 0.45 ? 0.72 : 1,
                  }}
                >
                  <Swords className="h-7 w-7 sm:h-8 sm:w-8 text-[#ffe3a3]" />
                  <span className="text-xs font-semibold tracking-wide">Serang</span>
                </button>
              </div>
            </div>
          )}

          {/* Branching Dialog Box */}
          {hud.phase === 'dialog' && hud.activeNode && (
            <div className="pointer-events-auto mx-auto w-full max-w-3xl pb-1">
              <div
                onClick={handleDialogTap}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleDialogTap();
                }}
                className="relative cursor-pointer rounded-md border border-[#c99c4a]/55 px-5 py-4 sm:px-6 sm:py-5"
                style={{
                  backgroundColor: 'rgba(11, 16, 26, 0.95)',
                  boxShadow: '0 12px 32px rgba(0,0,0,0.74)',
                }}
              >
                <div className="flex items-center justify-between gap-3 border-b border-[#e6cfa4]/15 pb-2">
                  <span className="font-display text-lg sm:text-xl font-semibold tracking-wide text-[#f0c97a]">
                    {hud.activeNode.speaker}
                  </span>
                </div>

                <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#f4ede1]">
                  {dialogType.displayed}
                </p>

                {dialogType.done && hud.activeNode.choices && hud.activeNode.choices.length > 0 ? (
                  <div className="mt-3.5 flex flex-wrap gap-2">
                    {hud.activeNode.choices.map((choice, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          engineRef.current?.chooseDialogOption(choice);
                        }}
                        className="rounded border border-[#dfae5a]/55 bg-[#1b2434] px-3.5 py-2 text-left text-xs sm:text-sm text-[#f7eedc] transition-colors hover:border-[#f2d085] hover:bg-[#2a3345]"
                      >
                        {choice.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="mt-3 flex justify-end">
                    <span className="text-xs font-medium tracking-wide text-[#dfae5a]">
                      {dialogType.done ? 'Lanjut ›' : 'Ketuk untuk mempercepat'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Inventory, Jurus & 10-Bab Roadmap Drawer */}
      {inventoryOpen && (
        <InventoryDrawer
          relics={hud.relics}
          playerLevel={hud.playerLevel}
          unlockedJurus={hud.unlockedJurus}
          onClose={() => setInventoryOpen(false)}
        />
      )}

      {/* ================================================================= */}
      {/* PAUSE MODAL                                                       */}
      {/* ================================================================= */}
      {hud.phase === 'paused' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(7, 10, 18, 0.78)' }}
        >
          <div className="w-full max-w-sm rounded-md border border-[#c99c4a]/45 bg-[#101724] p-6 text-center">
            <h2 className="font-display text-3xl font-bold tracking-wide text-[#f2d085]">
              Permainan Dijeda
            </h2>
            <p className="mt-2 text-xs text-[#dfd2ba]/75">
              Joystick / WASD · Geser Kamera · Serang: Spasi · Jurus: Q · Hindar: Shift · Bicara: E
            </p>
            <div className="mt-6 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.togglePause()}
                className="flex items-center justify-center gap-2 rounded-md bg-[#b87f2d] px-4 py-2.5 text-sm font-semibold text-[#140e08] transition-colors hover:bg-[#cf943b]"
              >
                <Play className="h-4 w-4 fill-current" />
                Lanjutkan
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.restartChapter()}
                className="flex items-center justify-center gap-2 rounded-md border border-[#e6cfa4]/30 px-4 py-2.5 text-sm text-[#f4ede1] transition-colors hover:border-[#dfae5a]"
              >
                <RotateCcw className="h-4 w-4" />
                Ulang Bab 1
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="px-4 py-2 text-xs text-[#d6cbb6]/75 hover:text-[#f2d085]"
              >
                Kembali ke Layar Awal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* CHAPTER 1 COMPLETE MODAL                                          */}
      {/* ================================================================= */}
      {hud.phase === 'chapter_complete' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(8, 12, 22, 0.78)' }}
        >
          <div className="w-full max-w-md rounded-md border border-[#dfae5a]/60 bg-[#101724]/95 p-6 sm:p-7 text-center">
            <p className="text-xs tracking-[0.22em] text-[#dfae5a]">Bab 1 Selesai</p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-[#fff1d0]">
              Malam Keempat Berakhir
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-[#e5d8bf]/85">
              {hasSurat
                ? 'Kamu berhasil mengalahkan pocong dan mengamankan Sobekan Surat misterius dari tepi kebun bambu.'
                : 'Pocong telah dikalahkan, namun sepertinya ada benda yang tertinggal di dekat tepi kebun bambu...'}
            </p>

            <div className="mt-4 flex items-center justify-center gap-4 border-y border-[#e6cfa4]/15 py-2.5 text-xs text-[#dfd2ba]/85 tabular-nums">
              <span>Benda: {hud.relics.length}/3</span>
              <span aria-hidden="true">·</span>
              <span>Tebasan: {hud.hitsLanded}</span>
              <span aria-hidden="true">·</span>
              <span>Waktu: {formatDuration(hud.elapsedSeconds)}</span>
            </div>

            <div className="mt-3.5 text-left text-xs text-[#c7baa2]/80">
              <p className="font-medium text-[#dfae5a] mb-1">
                Alur Selanjutnya (10 Bab — Menunggu Perintah):
              </p>
              {CHAPTER_LIST.slice(1, 4).map((ch) => (
                <div key={ch.id} className="flex justify-between py-0.5">
                  <span>{ch.title}</span>
                  <span className="text-[#8d96a8]">Segera</span>
                </div>
              ))}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => engineRef.current?.restartChapter()}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#b87f2d] px-6 py-2.5 text-sm font-semibold text-[#140e08] transition-colors hover:bg-[#cf943b]"
              >
                <RotateCcw className="h-4 w-4" />
                Mainkan Ulang Bab 1
              </button>
              <button
                type="button"
                onClick={() => engineRef.current?.returnToTitle()}
                className="rounded-md border border-[#e6cfa4]/30 px-4 py-2.5 text-sm text-[#f4ede1] hover:border-[#dfae5a]"
              >
                Layar Awal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* GAME OVER MODAL                                                   */}
      {/* ================================================================= */}
      {hud.phase === 'gameover' && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: 'rgba(12, 6, 8, 0.82)' }}
        >
          <div className="w-full max-w-md rounded-md border border-[#b34236]/60 bg-[#150e12]/95 p-6 sm:p-8 text-center">
            <p className="text-xs tracking-[0.22em] text-[#e07a6c]">Malam Belum Berakhir</p>
            <h2 className="mt-1 font-display text-4xl font-bold text-[#f7e7e4]">
              Febri Tumbang
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#e6d5d2]/82">
              Gunakan tombol Hindar saat tubuh pocong merunduk dan memerah, lalu balas dengan tebasan golok.
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => engineRef.current?.restartChapter()}
                className="inline-flex items-center justify-center gap-2 rounded-md bg-[#b03a2d] px-7 py-2.5 text-sm font-semibold text-[#fff3f0] transition-colors hover:bg-[#c94738]"
              >
                <RotateCcw className="h-4 w-4" />
                Coba Lagi
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
