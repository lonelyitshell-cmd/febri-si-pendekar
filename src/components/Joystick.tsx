import { useRef, useState } from 'react';

interface JoystickProps {
  onMove: (x: number, y: number) => void;
  disabled?: boolean;
}

const MAX_RADIUS = 44;

export function Joystick({ onMove, disabled = false }: JoystickProps) {
  const baseRef = useRef<HTMLDivElement>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, active: false });

  const updateFromClient = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    setKnob({ x: dx, y: dy, active: true });
    onMove(dx / MAX_RADIUS, dy / MAX_RADIUS);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || pointerIdRef.current !== null) return;
    e.preventDefault();
    e.stopPropagation();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    updateFromClient(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  };

  const resetStick = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    pointerIdRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setKnob({ x: 0, y: 0, active: false });
    onMove(0, 0);
  };

  return (
    <div
      ref={baseRef}
      role="application"
      aria-label="Joystick Gerak"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={resetStick}
      onPointerCancel={resetStick}
      className={`pointer-events-auto relative flex h-28 w-28 sm:h-32 sm:w-32 items-center justify-center rounded-full border transition-opacity duration-150 ${
        disabled ? 'opacity-30 pointer-events-none' : 'opacity-90'
      }`}
      style={{
        backgroundColor: 'rgba(11, 16, 28, 0.56)',
        borderColor: knob.active ? 'rgba(218, 174, 96, 0.72)' : 'rgba(235, 222, 198, 0.28)',
        boxShadow: 'inset 0 2px 14px rgba(0,0,0,0.45)',
        touchAction: 'none',
      }}
    >
      {/* Subtle cross compass ticks */}
      <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-35" viewBox="0 0 120 120">
        <path d="M60 12 L64 20 L56 20 Z" fill="#e6cfa4" />
        <path d="M60 108 L64 100 L56 100 Z" fill="#e6cfa4" />
        <path d="M12 60 L20 56 L20 64 Z" fill="#e6cfa4" />
        <path d="M108 60 L100 56 L100 64 Z" fill="#e6cfa4" />
        <circle cx="60" cy="60" r="26" fill="none" stroke="#e6cfa4" strokeWidth="1" strokeDasharray="3 5" />
      </svg>

      {/* Movable thumb knob */}
      <div
        className="pointer-events-none h-12 w-12 sm:h-14 sm:w-14 rounded-full border"
        style={{
          transform: `translate3d(${knob.x}px, ${knob.y}px, 0)`,
          background: knob.active
            ? 'radial-gradient(circle at 35% 30%, #f0c97a, #9e6e2e)'
            : 'radial-gradient(circle at 35% 30%, #d8c8aa, #6d5b42)',
          borderColor: 'rgba(255, 240, 210, 0.65)',
          boxShadow: '0 4px 12px rgba(0,0,0,0.55)',
          willChange: 'transform',
        }}
      />
    </div>
  );
}
