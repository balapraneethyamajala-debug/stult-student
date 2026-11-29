import React, { useState, useEffect, useRef } from 'react';
import { sounds } from '../utils/audio';
import { GAME_ASSETS } from '../assets/gameAssets';

interface ChalkMinigameProps {
  onSuccess: () => void;
  onFailRetry: () => void;
}

export const ChalkMinigame: React.FC<ChalkMinigameProps> = ({ onSuccess, onFailRetry }) => {
  const [angle, setAngle] = useState(48); // launch angle degrees
  const [power, setPower] = useState(62); // power 20 - 100
  const [powerDir, setPowerDir] = useState(1);
  const [isCharging, setIsCharging] = useState(false);
  const [throwsLeft, setThrowsLeft] = useState(3);
  const [chalkState, setChalkState] = useState<'aiming' | 'flying' | 'hit' | 'miss'>('aiming');
  const [chalkPos, setChalkPos] = useState({ x: 120, y: 380 });
  const [target, setTarget] = useState({ x: 420, y: 155, radius: 28 });
  const [feedback, setFeedback] = useState('Aim for the blackboard target while Mrs. Vance writes!');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const powerRef = useRef(power);
  const powerDirRef = useRef(powerDir);

  // Power oscillating meter when charging or auto-ping-pong
  useEffect(() => {
    if (chalkState !== 'aiming') return;
    const interval = setInterval(() => {
      let next = powerRef.current + powerDirRef.current * 2.5;
      if (next >= 95) {
        powerDirRef.current = -1;
        setPowerDir(-1);
        next = 95;
      } else if (next <= 25) {
        powerDirRef.current = 1;
        setPowerDir(1);
        next = 25;
      }
      powerRef.current = next;
      setPower(next);
    }, 30);
    return () => clearInterval(interval);
  }, [chalkState]);

  // Compute trajectory dots
  const getTrajectoryPoints = () => {
    const points: { x: number; y: number }[] = [];
    const rad = (angle * Math.PI) / 180;
    const velocity = power * 0.16;
    const vx = Math.cos(rad) * velocity * 8;
    const vy = -Math.sin(rad) * velocity * 8;
    const gravity = 0.42;

    let currX = 130;
    let currY = 380;
    let currVy = vy;

    for (let t = 0; t < 38; t++) {
      currX += vx;
      currY += currVy;
      currVy += gravity;
      points.push({ x: currX, y: currY });
      if (currY > 440 || currX > 620) break;
    }
    return points;
  };

  const handleThrow = () => {
    if (chalkState !== 'aiming' || throwsLeft <= 0) return;
    sounds.playWhoosh();
    setChalkState('flying');
    const rad = (angle * Math.PI) / 180;
    const velocity = power * 0.16;
    const vx = Math.cos(rad) * velocity * 8;
    const vy = -Math.sin(rad) * velocity * 8;
    const gravity = 0.42;

    let currX = 130;
    let currY = 380;
    let currVy = vy;

    const flightInterval = setInterval(() => {
      currX += vx;
      currY += currVy;
      currVy += gravity;
      setChalkPos({ x: currX, y: currY });

      // Check collision with target
      const dist = Math.hypot(currX - target.x, currY - target.y);
      if (dist <= target.radius) {
        clearInterval(flightInterval);
        sounds.playHit();
        setChalkState('hit');
        setFeedback('DIRECT HIT! The chalk struck the target perfectly!');
        setTimeout(() => {
          onSuccess();
        }, 1200);
        return;
      }

      // Check hit blackboard bounds or ground
      if (currX >= 340 && currX <= 540 && currY >= 100 && currY <= 260) {
        // Hit blackboard but missed bullseye
        clearInterval(flightInterval);
        sounds.playHit();
        setChalkState('miss');
        const remaining = throwsLeft - 1;
        setThrowsLeft(remaining);
        setFeedback(remaining > 0 ? `Hit the board off-target! ${remaining} attempts remaining.` : 'Out of chalk!');
        setTimeout(() => {
          if (remaining > 0) {
            setChalkState('aiming');
            setChalkPos({ x: 120, y: 380 });
          } else {
            onFailRetry();
          }
        }, 1200);
        return;
      }

      if (currY > 420 || currX > 620) {
        clearInterval(flightInterval);
        setChalkState('miss');
        const remaining = throwsLeft - 1;
        setThrowsLeft(remaining);
        setFeedback(remaining > 0 ? `Missed completely! ${remaining} chalks left.` : 'Out of chalk!');
        setTimeout(() => {
          if (remaining > 0) {
            setChalkState('aiming');
            setChalkPos({ x: 120, y: 380 });
          } else {
            onFailRetry();
          }
        }, 1200);
      }
    }, 24);
  };

  const trajectory = getTrajectoryPoints();

  return (
    <div className="relative w-full max-w-4xl mx-auto bg-slate-900 border-4 border-amber-600 rounded-lg shadow-2xl overflow-hidden font-sans">
      {/* Top Banner */}
      <div className="bg-slate-950 px-4 py-2 border-b-2 border-amber-600 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="bg-red-600 text-white text-xs px-2 py-0.5 rounded font-pixel tracking-wider">CHALK TASK</span>
          <span className="text-amber-300 font-pixel text-xs">Task: Hit the target with the chalk!</span>
        </div>
        <div className="flex items-center gap-4 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-1">
            <span>Chalks:</span>
            {Array.from({ length: 3 }).map((_, i) => (
              <span
                key={i}
                className={`inline-block w-2.5 h-6 rounded-sm ${
                  i < throwsLeft ? 'bg-amber-100 border border-amber-300' : 'bg-slate-700 opacity-40'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Classroom Perspective Arena (Matching Panel 5 in uploaded image) */}
      <div className="relative w-full h-[410px] bg-slate-950 overflow-hidden select-none">
        {/* Anime Classroom Backdrop */}
        <img
          src={GAME_ASSETS.classroom}
          alt="Classroom Interior"
          className="absolute inset-0 w-full h-full object-cover opacity-45 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/40"></div>

        {/* Blackboard Frame */}
        <div className="absolute top-8 left-[300px] w-72 h-40 bg-emerald-950/95 border-4 border-amber-900 rounded-sm shadow-2xl p-2.5 flex flex-col justify-between z-0">
          <div className="text-[11px] font-mono text-emerald-200/90 leading-tight">
            Today\'s Lesson: Science
            <br />
            - Plants & Photosynthesis
            <br />
            - 6CO₂ + 6H₂O → C₆H₁₂O₆
          </div>
          <div className="text-right text-[9px] text-emerald-400/60 font-mono">Do Not Erase</div>
        </div>

        {/* Target Reticle on Blackboard */}
        <div
          className="absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center pointer-events-none transition-all z-10"
          style={{ left: `${target.x}px`, top: `${target.y}px` }}
        >
          <div className="w-16 h-16 rounded-full border-2 border-red-500 border-dashed animate-spin flex items-center justify-center shadow-[0_0_15px_rgba(239,68,68,0.5)]">
            <div className="w-10 h-10 rounded-full border-2 border-red-400 flex items-center justify-center">
              <div className="w-3 h-3 rounded-full bg-red-500 animate-ping" />
            </div>
          </div>
        </div>

        {/* Teacher Mrs. Vance standing at podium with back turned */}
        <div className="absolute top-20 left-[220px] flex flex-col items-center z-10">
          {/* Hair bun */}
          <div className="w-8 h-8 rounded-full bg-purple-950 border border-purple-900 shadow"></div>
          {/* Teacher Back Suit */}
          <div className="w-12 h-14 bg-slate-700 rounded-t-lg border border-slate-600 -mt-1 shadow">
            <div className="text-center text-[7px] text-slate-400 mt-2 font-mono">Writing...</div>
          </div>
          {/* Skirt */}
          <div className="w-10 h-12 bg-slate-800 rounded-b"></div>
        </div>

        {/* Teacher Desk / Podium */}
        <div className="absolute top-40 left-[190px] w-36 h-14 bg-amber-900 border-2 border-amber-950 rounded shadow-lg flex items-center justify-around px-2 z-0">
          <div className="w-5 h-2 bg-white rounded-sm shadow-sm"></div>
          <div className="w-8 h-3 bg-red-800 rounded-sm"></div>
        </div>

        {/* Student Desks in Mid-ground */}
        <div className="absolute bottom-10 left-36 right-10 flex justify-between pointer-events-none opacity-80 z-0">
          <div className="w-28 h-18 bg-amber-800 border-2 border-amber-950 rounded shadow-md"></div>
          <div className="w-28 h-18 bg-amber-800 border-2 border-amber-950 rounded shadow-md"></div>
        </div>

        {/* Protagonist Student Back & Arm (Throwing Pose on Bottom Left - Matches Panel 5) */}
        <div className="absolute -bottom-6 left-6 flex flex-col items-center pointer-events-none z-20">
          <div className="relative w-36 h-48 flex items-center justify-center">
            {/* Dark Hair / Head */}
            <div className="absolute top-0 left-10 w-16 h-16 rounded-full bg-slate-900 border-2 border-sky-400 shadow-xl"></div>
            {/* Dark Blue Blazer / Shoulders */}
            <div className="absolute top-12 left-2 w-32 h-36 bg-blue-950 border-2 border-blue-700 rounded-t-2xl shadow-2xl">
              {/* Backpack Straps */}
              <div className="absolute left-6 top-0 w-3 h-28 bg-amber-800 rounded-sm"></div>
              <div className="absolute right-6 top-0 w-3 h-28 bg-amber-800 rounded-sm"></div>
            </div>
            {/* Raised Throwing Arm with Chalk */}
            <div className="absolute top-4 -right-2 flex items-center">
              <div className="w-12 h-5 bg-blue-900 border border-blue-600 rounded-full -rotate-45 shadow"></div>
              <div className="w-4 h-2 bg-white border border-slate-300 rounded-sm shadow-md animate-pulse"></div>
            </div>
          </div>
        </div>
        <div className="absolute bottom-6 left-16 flex gap-12 pointer-events-none">
          {/* Desk 1 (Player desk) */}
          <div className="w-36 h-24 bg-amber-700 border-4 border-amber-950 rounded-md shadow-xl p-2 relative">
            <div className="w-16 h-12 bg-amber-100/90 rounded border border-amber-300 text-[8px] font-mono text-slate-800 p-1">
              Notebook...
            </div>
            {/* Player Hand holding chalk */}
            <div className="absolute -top-6 right-2 w-8 h-8 rounded-full bg-amber-200 border-2 border-amber-400 shadow flex items-center justify-center">
              <div className="w-4 h-1.5 bg-white border border-slate-300 rounded-sm rotate-45" />
            </div>
          </div>

          {/* Desk 2 (Kenji) */}
          <div className="w-36 h-24 bg-amber-700 border-4 border-amber-950 rounded-md shadow-xl p-2 relative">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-slate-900 border border-slate-700"></div>
              <div className="w-14 h-12 bg-blue-900 rounded-t border border-blue-950"></div>
            </div>
          </div>

          {/* Desk 3 (Chloe) */}
          <div className="w-36 h-24 bg-amber-700 border-4 border-amber-950 rounded-md shadow-xl p-2 relative">
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex flex-col items-center">
              <div className="w-10 h-10 rounded-full bg-amber-600 border border-amber-800"></div>
              <div className="w-14 h-12 bg-blue-900 rounded-t border border-blue-950"></div>
            </div>
          </div>
        </div>

        {/* Trajectory Guide (Dotted curve when aiming) */}
        {chalkState === 'aiming' && (
          <svg className="absolute inset-0 w-full h-full pointer-events-none">
            {trajectory.map((p, idx) => (
              <circle
                key={idx}
                cx={p.x}
                cy={p.y}
                r={idx % 2 === 0 ? 3 : 2}
                fill={idx < 15 ? '#FBBF24' : '#F59E0B'}
                opacity={Math.max(0.2, 1 - idx / 35)}
              />
            ))}
          </svg>
        )}

        {/* Flying or Impact Chalk Piece */}
        {chalkState !== 'aiming' && (
          <div
            className={`absolute -translate-x-1/2 -translate-y-1/2 w-4 h-2 bg-white border border-amber-200 rounded shadow-lg transition-transform ${
              chalkState === 'hit' ? 'scale-150 animate-ping' : ''
            }`}
            style={{ left: `${chalkPos.x}px`, top: `${chalkPos.y}px` }}
          />
        )}

        {/* Hit Dust Burst */}
        {chalkState === 'hit' && (
          <div
            className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
            style={{ left: `${target.x}px`, top: `${target.y}px` }}
          >
            <div className="w-16 h-16 rounded-full bg-white/60 blur-sm animate-ping"></div>
          </div>
        )}
      </div>

      {/* Control Panel */}
      <div className="bg-slate-950 p-4 border-t-2 border-amber-600 flex flex-wrap items-center justify-between gap-4">
        {/* Sliders for Angle and Power */}
        <div className="flex items-center gap-6">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-pixel text-amber-400">
              <span>Trajectory Angle</span>
              <span className="font-mono">{angle}°</span>
            </div>
            <input
              type="range"
              min="20"
              max="75"
              value={angle}
              disabled={chalkState !== 'aiming'}
              onChange={(e) => setAngle(Number(e.target.value))}
              className="w-40 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-pixel text-emerald-400">
              <span>Throw Power</span>
              <span className="font-mono">{Math.round(power)}%</span>
            </div>
            <div className="w-40 h-4 bg-slate-800 border border-slate-700 rounded overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-500 transition-all duration-75"
                style={{ width: `${power}%` }}
              />
            </div>
          </div>
        </div>

        {/* Status prompt */}
        <div className="text-xs text-slate-300 font-mono italic max-w-xs">{feedback}</div>

        {/* Action Button */}
        <button
          onClick={handleThrow}
          disabled={chalkState !== 'aiming' || throwsLeft <= 0}
          className={`px-6 py-2.5 rounded font-pixel text-xs tracking-wider transition-all shadow-lg active:scale-95 ${
            chalkState === 'aiming' && throwsLeft > 0
              ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold border-2 border-amber-200 cursor-pointer'
              : 'bg-slate-800 text-slate-500 border border-slate-700 cursor-not-allowed'
          }`}
        >
          [SPACE] THROW CHALK
        </button>
      </div>
    </div>
  );
};
