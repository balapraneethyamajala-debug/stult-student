import React, { useEffect, useRef, useState } from 'react';
import { DrawStroke } from '../types/arena';
import { sounds } from '../utils/audio';
import { multiplayerClient } from '../utils/multiplayerClient';

interface DrawingGameModalProps {
  isOnline?: boolean;
  playerName?: string;
  onRewardScore?: (reputationGain: number) => void;
  onClose: () => void;
}

const PALETTE = [
  '#0f172a',
  '#ef4444',
  '#f97316',
  '#facc15',
  '#22c55e',
  '#38bdf8',
  '#6366f1',
  '#ec4899',
  '#a855f7',
  '#ffffff',
];

const OFFLINE_PROMPTS = [
  'Kamehameha',
  'Thunderbolt',
  'Earth Power',
  'Cricket Bat',
  'Super Saiyan',
  'Volcano',
  'School Bus',
  'Lightning',
];

export const DrawingGameModal: React.FC<DrawingGameModalProps> = ({
  isOnline = false,
  playerName = 'Ren',
  onRewardScore,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [strokes, setStrokes] = useState<DrawStroke[]>([]);
  const activeStrokeRef = useRef<DrawStroke | null>(null);
  const isDrawingRef = useRef(false);

  const [color, setColor] = useState('#38bdf8');
  const [size, setSize] = useState(6);
  const [brush, setBrush] = useState<'pen' | 'marker' | 'spray' | 'eraser'>('pen');

  // Online / Offline prompt state
  const [drawerId, setDrawerId] = useState<string>('local');
  const [prompt, setPrompt] = useState<string>(
    OFFLINE_PROMPTS[Math.floor(Math.random() * OFFLINE_PROMPTS.length)]
  );
  const [promptLength, setPromptLength] = useState<number>(prompt.length);
  const [guessInput, setGuessInput] = useState('');
  const [chatFeed, setChatFeed] = useState<{ sender: string; text: string; correct?: boolean }[]>([
    {
      sender: 'CLUB HOST',
      text: isOnline
        ? 'Connected to Art & Sketch Room! Draw or guess live!'
        : 'Draw the prompt below! Click "Submit Art to Squad" when ready!',
    },
  ]);
  const [scores, setScores] = useState<Record<string, number>>({});

  const myClientId = multiplayerClient.getClientId() || 'local';
  const isMyTurnToDraw = !isOnline || drawerId === myClientId;

  const redrawAll = (list: DrawStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    for (const s of list) {
      if (s.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = s.brush === 'eraser' ? '#f8fafc' : s.color;
      ctx.fillStyle = s.brush === 'eraser' ? '#f8fafc' : s.color;
      ctx.lineWidth = s.brush === 'marker' ? s.size * 1.8 : s.size;
      ctx.globalAlpha = s.brush === 'marker' ? 0.55 : 1;

      if (s.brush === 'spray') {
        for (const pt of s.points) {
          for (let i = 0; i < 8; i++) {
            const ox = (Math.random() - 0.5) * s.size * 3;
            const oy = (Math.random() - 0.5) * s.size * 3;
            ctx.fillRect(pt.x + ox, pt.y + oy, 2, 2);
          }
        }
      } else {
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  useEffect(() => {
    redrawAll(strokes);
  }, [strokes]);

  useEffect(() => {
    if (!isOnline) return;
    const unsub = multiplayerClient.subscribe((msg) => {
      if (msg.type === 'draw:state') {
        setDrawerId(String(msg.drawerId || ''));
        setPrompt(typeof msg.prompt === 'string' ? msg.prompt : '');
        setPromptLength(Number(msg.promptLength) || 6);
        setStrokes(Array.isArray(msg.strokes) ? (msg.strokes as DrawStroke[]) : []);
        if (msg.scores && typeof msg.scores === 'object') {
          setScores(msg.scores as Record<string, number>);
        }
      } else if (msg.type === 'draw:stroke_added' && msg.stroke) {
        setStrokes((prev) => [...prev, msg.stroke as DrawStroke]);
      } else if (msg.type === 'draw:cleared') {
        setStrokes([]);
      } else if (msg.type === 'draw:guess_result') {
        setChatFeed((prev) => [
          ...prev.slice(-14),
          {
            sender: String(msg.playerName || 'Player'),
            text: String(msg.guess || ''),
            correct: Boolean(msg.correct),
          },
        ]);
        if (msg.scores && typeof msg.scores === 'object') {
          setScores(msg.scores as Record<string, number>);
        }
        if (msg.correct) sounds.playSuccess();
      }
    });
    return unsub;
  }, [isOnline]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isMyTurnToDraw) return;
    const pt = getCanvasCoords(e);
    isDrawingRef.current = true;
    const stroke: DrawStroke = {
      id: `stk_${Date.now()}_${Math.random()}`,
      color,
      size,
      brush,
      points: [pt],
    };
    activeStrokeRef.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !activeStrokeRef.current || !isMyTurnToDraw) return;
    const pt = getCanvasCoords(e);
    activeStrokeRef.current.points.push(pt);
    redrawAll([...strokes.slice(0, -1), activeStrokeRef.current]);
  };

  const handlePointerUp = () => {
    if (!isDrawingRef.current || !activeStrokeRef.current) return;
    isDrawingRef.current = false;
    const finished = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (isOnline) {
      multiplayerClient.sendStroke(finished);
    }
  };

  const handleClear = () => {
    sounds.playSelect();
    setStrokes([]);
    if (isOnline) multiplayerClient.send({ type: 'draw:clear' });
  };

  const handleUndo = () => {
    sounds.playSelect();
    setStrokes((prev) => prev.slice(0, -1));
  };

  const handleSendGuess = (e: React.FormEvent) => {
    e.preventDefault();
    if (!guessInput.trim()) return;
    if (isOnline) {
      multiplayerClient.send({ type: 'draw:guess', guess: guessInput.trim() });
    } else {
      const ok = guessInput.trim().toLowerCase() === prompt.toLowerCase();
      setChatFeed((prev) => [
        ...prev.slice(-12),
        { sender: playerName, text: ok ? `✅ Nailed it! (${prompt})` : guessInput.trim(), correct: ok },
      ]);
    }
    setGuessInput('');
  };

  const handleOfflineJudge = () => {
    const strokeScore = Math.min(100, strokes.length * 14 + 25);
    sounds.playSuccess();
    setChatFeed((prev) => [
      ...prev.slice(-12),
      { sender: 'MAYA', text: `🎨 Ooh! Looks just like "${prompt}"! Score: ${strokeScore}/100!`, correct: true },
    ]);
    onRewardScore?.(8);
    const nextPrompt = OFFLINE_PROMPTS[Math.floor(Math.random() * OFFLINE_PROMPTS.length)];
    setPrompt(nextPrompt);
    setPromptLength(nextPrompt.length);
    setStrokes([]);
  };

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border-4 border-pink-500 rounded-xl shadow-2xl p-4 flex flex-col gap-3 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2">
          <div>
            <h2 className="font-pixel text-sm md:text-base text-pink-300">🎨 ART STUDIO & SKETCH GUESSING</h2>
            <p className="text-[11px] font-mono text-slate-300">
              {isMyTurnToDraw ? (
                <>
                  DRAW PROMPT: <span className="text-amber-300 font-bold uppercase">{prompt}</span>
                </>
              ) : (
                <>GUESS THE SKETCH ({promptLength} LETTERS) · LIVE ONLINE ROOM</>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-pixel text-white cursor-pointer"
          >
            ✕ Close
          </button>
        </div>

        {/* Tools Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-950 border border-slate-800 rounded-lg p-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {PALETTE.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                  color === c ? 'border-white scale-110 ring-2 ring-sky-400' : 'border-slate-700'
                }`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['pen', 'marker', 'spray', 'eraser'] as const).map((b) => (
              <button
                key={b}
                onClick={() => setBrush(b)}
                className={`px-2 py-1 rounded text-[10px] font-pixel border cursor-pointer uppercase ${
                  brush === b
                    ? 'bg-pink-600 text-white border-pink-300'
                    : 'bg-slate-800 text-slate-300 border-slate-700'
                }`}
              >
                {b}
              </button>
            ))}
            <input
              type="range"
              min={2}
              max={24}
              value={size}
              onChange={(e) => setSize(Number(e.target.value))}
              className="w-20 accent-pink-500"
            />
            <button
              onClick={handleUndo}
              disabled={!isMyTurnToDraw}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[10px] font-pixel text-slate-200 border border-slate-600 cursor-pointer"
            >
              ↩ Undo
            </button>
            <button
              onClick={handleClear}
              disabled={!isMyTurnToDraw}
              className="px-2 py-1 rounded bg-red-950 hover:bg-red-900 text-[10px] font-pixel text-red-200 border border-red-600 cursor-pointer"
            >
              🗑 Clear
            </button>
          </div>
        </div>

        {/* Main Canvas + Guess Chat */}
        <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr] gap-3">
          <div className="flex flex-col gap-2">
            <canvas
              ref={canvasRef}
              width={560}
              height={340}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerLeave={handlePointerUp}
              className={`w-full h-[300px] md:h-[340px] rounded-lg border-2 border-slate-600 bg-slate-50 touch-none ${
                isMyTurnToDraw ? 'cursor-crosshair' : 'cursor-not-allowed'
              }`}
            />
            {!isOnline && (
              <button
                onClick={handleOfflineJudge}
                className="py-2 rounded-lg bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 font-pixel text-xs text-white cursor-pointer shadow"
              >
                ✨ Submit Sketch to Art Club (+8 Reputation)
              </button>
            )}
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between h-[340px]">
            <div className="text-[10px] font-pixel text-pink-300 border-b border-slate-800 pb-1.5 flex justify-between">
              <span>LIVE GUESSES & CHAT</span>
              {Object.keys(scores).length > 0 && (
                <span className="text-emerald-400">PTS: {scores[myClientId] || 0}</span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto py-2 flex flex-col gap-1.5 text-xs font-mono">
              {chatFeed.map((item, i) => (
                <div
                  key={i}
                  className={`px-2 py-1 rounded ${
                    item.correct ? 'bg-emerald-950/80 text-emerald-300 border border-emerald-700' : 'bg-slate-900 text-slate-200'
                  }`}
                >
                  <span className="font-bold text-sky-400">{item.sender}: </span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendGuess} className="flex gap-1.5 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={guessInput}
                onChange={(e) => setGuessInput(e.target.value)}
                placeholder={isMyTurnToDraw ? 'Chat with room...' : 'Type your guess...'}
                className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-pink-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-pink-600 hover:bg-pink-500 text-white font-pixel text-[10px] cursor-pointer"
              >
                SEND
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
