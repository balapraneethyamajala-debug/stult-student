import React, { useRef, useState, useCallback, useEffect } from 'react';

export interface JoystickVector {
  dx: number; // -1 .. 1
  dy: number; // -1 .. 1
  magnitude: number; // 0 .. 1
}

interface VirtualJoystickProps {
  size?: number;
  label?: string;
  onChange: (vec: JoystickVector) => void;
  className?: string;
}

export const VirtualJoystick: React.FC<VirtualJoystickProps> = ({
  size = 116,
  label = 'MOVE',
  onChange,
  className = '',
}) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const activePointerId = useRef<number | null>(null);

  const maxRadius = size * 0.36;

  const updateFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = baseRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      let rawX = clientX - cx;
      let rawY = clientY - cy;
      const dist = Math.hypot(rawX, rawY);
      if (dist > maxRadius && dist > 0) {
        rawX = (rawX / dist) * maxRadius;
        rawY = (rawY / dist) * maxRadius;
      }
      setKnobOffset({ x: rawX, y: rawY });
      const dx = Math.abs(rawX / maxRadius) < 0.14 ? 0 : Number((rawX / maxRadius).toFixed(2));
      const dy = Math.abs(rawY / maxRadius) < 0.14 ? 0 : Number((rawY / maxRadius).toFixed(2));
      const magnitude = Math.min(1, Number((Math.hypot(rawX, rawY) / maxRadius).toFixed(2)));
      onChange({ dx, dy, magnitude });
    },
    [maxRadius, onChange]
  );

  const resetStick = useCallback(() => {
    activePointerId.current = null;
    setIsDragging(false);
    setKnobOffset({ x: 0, y: 0 });
    onChange({ dx: 0, dy: 0, magnitude: 0 });
  }, [onChange]);

  useEffect(() => {
    const handleWindowMove = (e: PointerEvent) => {
      if (activePointerId.current !== null && e.pointerId === activePointerId.current) {
        updateFromClient(e.clientX, e.clientY);
      }
    };
    const handleWindowUp = (e: PointerEvent) => {
      if (activePointerId.current !== null && e.pointerId === activePointerId.current) {
        resetStick();
      }
    };
    window.addEventListener('pointermove', handleWindowMove);
    window.addEventListener('pointerup', handleWindowUp);
    window.addEventListener('pointercancel', handleWindowUp);
    return () => {
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowUp);
    };
  }, [updateFromClient, resetStick]);

  return (
    <div className={`flex flex-col items-center gap-1 select-none touch-none ${className}`}>
      <div
        ref={baseRef}
        onPointerDown={(e) => {
          e.preventDefault();
          activePointerId.current = e.pointerId;
          setIsDragging(true);
          updateFromClient(e.clientX, e.clientY);
        }}
        style={{ width: size, height: size }}
        className={`relative rounded-full border-2 flex items-center justify-center cursor-grab active:cursor-grabbing transition-colors ${
          isDragging
            ? 'bg-slate-900/95 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.45)]'
            : 'bg-slate-950/85 border-slate-600 shadow-inner'
        }`}
      >
        {/* Crosshair ring */}
        <div className="absolute inset-2 rounded-full border border-slate-700/70 pointer-events-none" />
        <span className="absolute top-1.5 text-[9px] text-slate-500 font-pixel pointer-events-none">▲</span>
        <span className="absolute bottom-1.5 text-[9px] text-slate-500 font-pixel pointer-events-none">▼</span>
        <span className="absolute left-2 text-[9px] text-slate-500 font-pixel pointer-events-none">◀</span>
        <span className="absolute right-2 text-[9px] text-slate-500 font-pixel pointer-events-none">▶</span>

        {/* Thumb Stick */}
        <div
          style={{
            width: size * 0.44,
            height: size * 0.44,
            transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
          }}
          className={`rounded-full border-2 flex items-center justify-center shadow-lg transition-transform duration-75 ${
            isDragging
              ? 'bg-gradient-to-br from-sky-400 to-indigo-600 border-white scale-105'
              : 'bg-gradient-to-br from-slate-600 to-slate-800 border-slate-400'
          }`}
        >
          <div className="w-3 h-3 rounded-full bg-white/30 pointer-events-none" />
        </div>
      </div>
      {label && <span className="text-[9px] font-pixel text-slate-400 tracking-wider">{label}</span>}
    </div>
  );
};
