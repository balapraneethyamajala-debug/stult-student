import React, { useEffect, useRef, useState } from 'react';
import { ImpostorPlayerState, OnlinePlayerSlot } from '../types/arena';
import { getFighterById } from '../data/arenaRoster';
import { sounds } from '../utils/audio';
import { multiplayerClient } from '../utils/multiplayerClient';
import { JoystickVector, VirtualJoystick } from './VirtualJoystick';

interface ImpostorGameModalProps {
  isOnline?: boolean;
  onlinePlayers?: OnlinePlayerSlot[];
  playerName?: string;
  characterId?: string;
  onRewardPlayer?: (reputationGain: number) => void;
  onClose: () => void;
}

const ZONES = [
  { id: 'CLASSROOM', label: 'Classroom', x: 50, y: 40, w: 200, h: 130, color: '#1e3a8a' },
  { id: 'SCIENCE_LAB', label: 'Science Lab', x: 300, y: 40, w: 200, h: 130, color: '#065f46' },
  { id: 'LIBRARY', label: 'Library', x: 550, y: 40, w: 200, h: 130, color: '#78350f' },
  { id: 'CAFETERIA', label: 'Cafeteria', x: 140, y: 220, w: 220, h: 130, color: '#7c2d12' },
  { id: 'GYM', label: 'Gymnasium', x: 440, y: 220, w: 230, h: 130, color: '#581c87' },
];

const TASK_NODES = [
  { id: 't1', label: 'Fix Fusebox', zone: 'SCIENCE_LAB', x: 400, y: 95 },
  { id: 't2', label: 'Sort Books', zone: 'LIBRARY', x: 650, y: 95 },
  { id: 't3', label: 'Check Gym Lockers', zone: 'GYM', x: 560, y: 280 },
];

function getZoneAt(x: number, y: number): string {
  for (const z of ZONES) {
    if (x >= z.x && x <= z.x + z.w && y >= z.y && y <= z.y + z.h) {
      return z.id;
    }
  }
  return 'HALLWAY';
}

export const ImpostorGameModal: React.FC<ImpostorGameModalProps> = ({
  isOnline = false,
  onlinePlayers,
  playerName = 'Ren',
  characterId = 'ren',
  onRewardPlayer,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const myId = isOnline ? multiplayerClient.getClientId() || 'local' : 'local';

  const [myRole, setMyRole] = useState<'CREW' | 'IMPOSTOR'>('CREW');
  const [phase, setPhase] = useState<'ROAMING' | 'MEETING' | 'ENDED'>('ROAMING');
  const [winner, setWinner] = useState<'CREW' | 'IMPOSTOR' | null>(null);
  const [endReason, setEndReason] = useState<string | null>(null);

  const [players, setPlayers] = useState<Record<string, ImpostorPlayerState>>(() => {
    if (isOnline && onlinePlayers && onlinePlayers.length > 0) {
      const map: Record<string, ImpostorPlayerState> = {};
      onlinePlayers.forEach((p, idx) => {
        map[p.clientId] = {
          id: p.clientId,
          name: p.nickname,
          characterId: p.characterId,
          x: 160 + (idx % 4) * 120,
          y: 170 + Math.floor(idx / 4) * 60,
          zone: 'HALLWAY',
          alive: true,
          isBot: false,
          tasksDone: 0,
          votedFor: null,
        };
      });
      return map;
    }

    // Offline 6-student campus roster (1 secret AI Impostor)
    const bots = [
      { id: 'local', name: playerName, characterId, isBot: false },
      { id: 'bot_kenji', name: 'Kenji', characterId: 'kenji', isBot: true },
      { id: 'bot_maya', name: 'Maya', characterId: 'maya', isBot: true },
      { id: 'bot_leo', name: 'Leo', characterId: 'leo', isBot: true },
      { id: 'bot_daiki', name: 'Daiki', characterId: 'daiki', isBot: true },
      { id: 'bot_takeshi', name: 'Takeshi', characterId: 'takeshi', isBot: true },
    ];
    const map: Record<string, ImpostorPlayerState> = {};
    bots.forEach((b, i) => {
      map[b.id] = {
        id: b.id,
        name: b.name,
        characterId: b.characterId,
        x: 140 + i * 95,
        y: 195,
        zone: 'HALLWAY',
        alive: true,
        isBot: b.isBot,
        tasksDone: 0,
        votedFor: null,
      };
    });
    return map;
  });

  const [offlineImpostorId, setOfflineImpostorId] = useState<string>(() => {
    const botIds = ['bot_kenji', 'bot_maya', 'bot_leo', 'bot_daiki', 'bot_takeshi'];
    return botIds[Math.floor(Math.random() * botIds.length)];
  });

  const [completedTasks, setCompletedTasks] = useState<string[]>([]);
  const [chatFeed, setChatFeed] = useState<{ sender: string; text: string }[]>([
    {
      sender: 'SYSTEM',
      text: 'Roam Sunrise High, finish 3 tasks, or call an Emergency Meeting to eject the Impostor!',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [hasVoted, setHasVoted] = useState(false);

  const playersRef = useRef(players);
  playersRef.current = players;
  const joystickRef = useRef<JoystickVector>({ dx: 0, dy: 0, magnitude: 0 });
  const keysRef = useRef<Record<string, boolean>>({});

  // WebSocket listener for Online mode
  useEffect(() => {
    if (!isOnline) return;
    const unsub = multiplayerClient.subscribe((msg) => {
      if (msg.type === 'impostor:role') {
        setMyRole(msg.role === 'IMPOSTOR' ? 'IMPOSTOR' : 'CREW');
      } else if (msg.type === 'impostor:state' && msg.state && typeof msg.state === 'object') {
        const st = msg.state as {
          phase: 'ROAMING' | 'MEETING' | 'ENDED';
          players: Record<string, ImpostorPlayerState>;
          chat: { sender: string; text: string }[];
          winner: 'CREW' | 'IMPOSTOR' | null;
          reason: string | null;
        };
        setPhase(st.phase);
        setPlayers(st.players);
        setChatFeed(st.chat);
        setWinner(st.winner);
        setEndReason(st.reason);
        if (st.phase === 'MEETING') {
          setHasVoted(false);
        }
      } else if (msg.type === 'impostor:player_moved') {
        const cid = String(msg.clientId || '');
        setPlayers((prev) => {
          const cur = prev[cid];
          if (!cur) return prev;
          return {
            ...prev,
            [cid]: { ...cur, x: Number(msg.x) || cur.x, y: Number(msg.y) || cur.y, zone: String(msg.zone || cur.zone) },
          };
        });
      }
    });
    return unsub;
  }, [isOnline]);

  // Keyboard movement listeners
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement) return;
      keysRef.current[e.key.toLowerCase()] = true;
    };
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  // Real-time roaming + Offline Bot AI + Canvas Render loop
  useEffect(() => {
    let last = performance.now();
    let netTick = 0;
    let botTick = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      const me = playersRef.current[myId];
      if (me && me.alive && phase === 'ROAMING') {
        const k = keysRef.current;
        let vx = joystickRef.current.dx;
        let vy = joystickRef.current.dy;
        if (k['a'] || k['arrowleft']) vx = -1;
        if (k['d'] || k['arrowright']) vx = 1;
        if (k['w'] || k['arrowup']) vy = -1;
        if (k['s'] || k['arrowdown']) vy = 1;

        if (Math.abs(vx) > 0.05 || Math.abs(vy) > 0.05) {
          const nx = Math.max(40, Math.min(760, me.x + vx * 175 * dt));
          const ny = Math.max(40, Math.min(350, me.y + vy * 175 * dt));
          const nz = getZoneAt(nx, ny);
          me.x = nx;
          me.y = ny;
          me.zone = nz;
          netTick += dt;
          if (isOnline && netTick > 0.07) {
            netTick = 0;
            multiplayerClient.send({ type: 'impostor:move', x: nx, y: ny, zone: nz });
          }
        }
      }

      // Offline Bot Movement & Impostor AI
      if (!isOnline && phase === 'ROAMING') {
        botTick += dt;
        if (botTick >= 1.1) {
          botTick = 0;
          const copy = { ...playersRef.current };
          const imp = copy[offlineImpostorId];
          Object.keys(copy).forEach((id) => {
            const p = { ...copy[id] };
            if (p.isBot && p.alive) {
              p.x = Math.max(55, Math.min(740, p.x + (Math.random() - 0.5) * 90));
              p.y = Math.max(55, Math.min(340, p.y + (Math.random() - 0.5) * 70));
              p.zone = getZoneAt(p.x, p.y);
            }
            copy[id] = p;
          });

          let knockedOutVictim: ImpostorPlayerState | null = null;
          if (imp && imp.alive && Math.random() < 0.28) {
            const victim = Object.values(copy).find(
              (p) => p.id !== imp.id && p.id !== myId && p.alive && Math.hypot(p.x - imp.x, p.y - imp.y) < 120
            );
            if (victim) {
              victim.alive = false;
              knockedOutVictim = victim;
            }
          }

          setPlayers(copy);
          if (knockedOutVictim) {
            sounds.playAlert();
            setChatFeed((cf) => [
              ...cf.slice(-12),
              {
                sender: 'ALERT',
                text: `⚠️ ${knockedOutVictim!.name} was found knocked out near ${knockedOutVictim!.zone}!`,
              },
            ]);
          }
        }
      }

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, 0, canvas.width, canvas.height);

          // Corridor grid lines
          ctx.strokeStyle = 'rgba(148,163,184,0.12)';
          ctx.lineWidth = 1;
          for (let gx = 0; gx < canvas.width; gx += 40) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, canvas.height);
            ctx.stroke();
          }

          // Zones
          for (const z of ZONES) {
            ctx.fillStyle = z.color + '66';
            ctx.strokeStyle = '#64748b';
            ctx.lineWidth = 2;
            ctx.fillRect(z.x, z.y, z.w, z.h);
            ctx.strokeRect(z.x, z.y, z.w, z.h);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'left';
            ctx.fillText(z.label, z.x + 8, z.y + 18);
          }

          // Task stations
          for (const t of TASK_NODES) {
            const done = completedTasks.includes(t.id);
            ctx.fillStyle = done ? '#10b981' : '#facc15';
            ctx.beginPath();
            ctx.arc(t.x, t.y, 10, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.font = '10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(done ? `✓ ${t.label}` : t.label, t.x, t.y + 22);
          }

          // Players
          for (const p of Object.values(playersRef.current)) {
            const roster = getFighterById(p.characterId);
            ctx.save();
            if (!p.alive) {
              ctx.globalAlpha = 0.45;
            }
            ctx.fillStyle = p.alive ? roster.primaryColor : '#ef4444';
            ctx.beginPath();
            ctx.arc(p.x, p.y, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = p.id === myId ? '#38bdf8' : '#ffffff';
            ctx.lineWidth = p.id === myId ? 3 : 1.5;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 10px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(p.alive ? p.name : `${p.name} (KO)`, p.x, p.y - 20);
            ctx.restore();
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [completedTasks, isOnline, myId, offlineImpostorId, phase]);

  const myPlayer = players[myId];
  const nearbyTask = TASK_NODES.find(
    (t) =>
      myPlayer &&
      !completedTasks.includes(t.id) &&
      Math.hypot(myPlayer.x - t.x, myPlayer.y - t.y) < 55
  );

  const nearbyTarget = Object.values(players).find(
    (p) =>
      myPlayer &&
      p.id !== myId &&
      p.alive &&
      Math.hypot(myPlayer.x - p.x, myPlayer.y - p.y) < 65
  );

  const handleDoTask = () => {
    if (!nearbyTask || myRole === 'IMPOSTOR') return;
    sounds.playSuccess();
    const nextDone = [...completedTasks, nearbyTask.id];
    setCompletedTasks(nextDone);
    if (isOnline) {
      multiplayerClient.send({ type: 'impostor:task' });
    } else if (nextDone.length >= 3) {
      setPhase('ENDED');
      setWinner('CREW');
      setEndReason('You completed all 3 Campus Tasks! The Impostor was exposed!');
      onRewardPlayer?.(20);
    }
  };

  const handleEliminate = () => {
    if (myRole !== 'IMPOSTOR' || !nearbyTarget) return;
    sounds.playAlert();
    if (isOnline) {
      multiplayerClient.send({ type: 'impostor:eliminate', targetId: nearbyTarget.id });
    }
  };

  const handleCallMeeting = () => {
    sounds.playAlert();
    if (isOnline) {
      multiplayerClient.send({ type: 'impostor:meeting' });
    } else {
      setHasVoted(false);
      setPhase('MEETING');
      setChatFeed((cf) => [
        ...cf.slice(-12),
        { sender: 'BELL', text: '🚨 Emergency Meeting called! Vote who seems most suspicious.' },
      ]);
    }
  };

  const handleVote = (targetId: string) => {
    if (hasVoted) return;
    sounds.playSelect();
    setHasVoted(true);
    if (isOnline) {
      multiplayerClient.send({ type: 'impostor:vote', targetId });
    } else {
      if (targetId === offlineImpostorId) {
        sounds.playSuccess();
        setPhase('ENDED');
        setWinner('CREW');
        setEndReason(`⚖️ Correct! ${players[targetId]?.name} WAS the Campus Impostor! (+25 Reputation)`);
        onRewardPlayer?.(25);
      } else if (targetId === 'SKIP') {
        setPhase('ROAMING');
      } else {
        setPlayers((prev) => ({
          ...prev,
          [targetId]: { ...prev[targetId], alive: false },
        }));
        setChatFeed((cf) => [
          ...cf.slice(-12),
          {
            sender: 'VOTE',
            text: `${players[targetId]?.name} was ejected... but they were NOT the Impostor!`,
          },
        ]);
        setPhase('ROAMING');
      }
    }
  };

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    if (isOnline) {
      multiplayerClient.send({ type: 'impostor:chat', text: chatInput.trim() });
    } else {
      setChatFeed((cf) => [...cf.slice(-12), { sender: playerName, text: chatInput.trim() }]);
    }
    setChatInput('');
  };

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border-4 border-rose-600 rounded-xl shadow-2xl p-4 flex flex-col gap-3 max-h-[94vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-2">
          <div>
            <h2 className="font-pixel text-sm md:text-base text-rose-300">🕵️ FIND THE IMPOSTOR — CAMPUS DEDUCTION</h2>
            <div className="text-xs font-mono text-slate-300 mt-0.5 flex items-center gap-3">
              <span>
                YOUR ROLE:{' '}
                <strong className={myRole === 'IMPOSTOR' ? 'text-red-400' : 'text-emerald-400'}>
                  {myRole}
                </strong>
              </span>
              <span>TASKS: {completedTasks.length}/3</span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="px-3 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-pixel text-white cursor-pointer"
          >
            ✕ Exit
          </button>
        </div>

        {winner && (
          <div
            className={`p-3 rounded-lg border-2 text-center ${
              winner === 'CREW'
                ? 'bg-emerald-950 border-emerald-400 text-emerald-200'
                : 'bg-red-950 border-red-400 text-red-200'
            }`}
          >
            <div className="font-pixel text-sm">{winner === 'CREW' ? '🎉 CAMPUS CREW WINS!' : '😈 IMPOSTOR WINS!'}</div>
            <div className="text-xs font-mono mt-1">{endReason}</div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-[1.6fr_1fr] gap-3">
          {/* Campus Map or Voting Panel */}
          <div className="flex flex-col gap-2">
            {phase === 'MEETING' ? (
              <div className="bg-slate-950 border-2 border-amber-500 rounded-lg p-3 h-[350px] overflow-y-auto">
                <div className="font-pixel text-xs text-amber-300 mb-3">
                  🚨 EMERGENCY MEETING — VOTE OUT THE IMPOSTOR
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Object.values(players).map((p) => (
                    <button
                      key={p.id}
                      disabled={!p.alive || hasVoted}
                      onClick={() => handleVote(p.id)}
                      className={`p-2.5 rounded-lg border text-left flex items-center justify-between cursor-pointer ${
                        !p.alive
                          ? 'bg-red-950/30 border-red-900 text-slate-600 line-through'
                          : hasVoted
                          ? 'bg-slate-900 border-slate-800 text-slate-400'
                          : 'bg-slate-800 hover:bg-rose-950 border-slate-600 hover:border-rose-400 text-white'
                      }`}
                    >
                      <span className="font-pixel text-[10px]">{p.name}</span>
                      <span className="text-[9px] font-mono text-amber-300">
                        {p.alive ? (hasVoted ? 'VOTED' : 'VOTE') : 'KO'}
                      </span>
                    </button>
                  ))}
                  <button
                    disabled={hasVoted}
                    onClick={() => handleVote('SKIP')}
                    className="col-span-2 py-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 font-pixel text-[10px] text-slate-300 cursor-pointer"
                  >
                    ⏭️ SKIP VOTE
                  </button>
                </div>
              </div>
            ) : (
              <canvas
                ref={canvasRef}
                width={800}
                height={380}
                className="w-full h-[300px] md:h-[340px] rounded-lg border-2 border-slate-700 bg-slate-950"
              />
            )}

            {/* Controls Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-950 border border-slate-800 rounded-lg p-2.5">
              <VirtualJoystick
                size={96}
                label="ROAM"
                onChange={(v) => {
                  joystickRef.current = v;
                }}
              />
              <div className="flex flex-wrap gap-2 flex-1 justify-end">
                {myRole === 'CREW' ? (
                  <button
                    disabled={!nearbyTask || phase !== 'ROAMING'}
                    onClick={handleDoTask}
                    className={`px-3 py-2 rounded-lg font-pixel text-[10px] border cursor-pointer ${
                      nearbyTask
                        ? 'bg-emerald-600 hover:bg-emerald-500 border-emerald-300 text-white animate-pulse'
                        : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    🔧 {nearbyTask ? `DO: ${nearbyTask.label}` : 'WALK TO YELLOW TASK'}
                  </button>
                ) : (
                  <button
                    disabled={!nearbyTarget || phase !== 'ROAMING'}
                    onClick={handleEliminate}
                    className={`px-3 py-2 rounded-lg font-pixel text-[10px] border cursor-pointer ${
                      nearbyTarget
                        ? 'bg-red-600 hover:bg-red-500 border-red-300 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    🗡️ {nearbyTarget ? `AMBUSH ${nearbyTarget.name}` : 'GET CLOSE TO TARGET'}
                  </button>
                )}

                <button
                  disabled={phase !== 'ROAMING'}
                  onClick={handleCallMeeting}
                  className="px-3 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 border border-amber-300 text-slate-950 font-pixel text-[10px] font-bold cursor-pointer"
                >
                  🚨 EMERGENCY MEETING
                </button>
              </div>
            </div>
          </div>

          {/* Live Alibi / Discussion Chat */}
          <div className="bg-slate-950 border border-slate-800 rounded-lg p-3 flex flex-col justify-between h-[430px]">
            <div className="text-[10px] font-pixel text-rose-300 border-b border-slate-800 pb-1.5">
              CAMPUS LOGS & DISCUSSION
            </div>
            <div className="flex-1 overflow-y-auto py-2 flex flex-col gap-1.5 text-xs font-mono">
              {chatFeed.map((c, idx) => (
                <div key={idx} className="bg-slate-900 px-2 py-1 rounded text-slate-200">
                  <span className="text-amber-400 font-bold">{c.sender}: </span>
                  <span>{c.text}</span>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendChat} className="flex gap-1.5 pt-2 border-t border-slate-800">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Share clue or alibi..."
                className="flex-1 bg-slate-900 border border-slate-700 rounded px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-rose-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-pixel text-[10px] cursor-pointer"
              >
                CHAT
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};
