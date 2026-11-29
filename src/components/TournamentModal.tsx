import React, { useState, useEffect } from 'react';
import { OnlinePlayerSlot, TournamentMatch } from '../types/arena';
import { BattleOpponent, PlayerStats, SquadMember } from '../types/game';
import { PLAYABLE_FIGHTERS, getFighterById } from '../data/arenaRoster';
import { getCharacterPortrait } from '../assets/gameAssets';
import { sounds } from '../utils/audio';
import { multiplayerClient } from '../utils/multiplayerClient';
import { BattleView } from './BattleView';

interface TournamentModalProps {
  playerStats: PlayerStats;
  playerSquad: SquadMember[];
  initialFighterId?: string;
  isOnline?: boolean;
  onlinePlayers?: OnlinePlayerSlot[];
  is3DMode: boolean;
  onToggle3DMode: () => void;
  onRewardPlayer: (updates: Partial<PlayerStats>) => void;
  onClose: () => void;
}

function buildInitialBracket(
  heroId: string,
  onlinePlayers?: OnlinePlayerSlot[]
): TournamentMatch[] {
  const pool = [...PLAYABLE_FIGHTERS];
  const slots: { id: string; label: string; owner?: string }[] = [];

  if (onlinePlayers && onlinePlayers.length > 0) {
    onlinePlayers.slice(0, 8).forEach((p) => {
      slots.push({ id: p.characterId, label: `${p.nickname} (${getFighterById(p.characterId).name})`, owner: p.clientId });
    });
  } else {
    const hero = getFighterById(heroId);
    slots.push({ id: hero.id, label: `YOU · ${hero.name}`, owner: 'local' });
  }

  let idx = 0;
  while (slots.length < 8) {
    const bot = pool[idx % pool.length];
    idx++;
    if (slots.length === 0 || bot.id !== heroId || pool.length <= 1) {
      slots.push({ id: bot.id, label: `CPU · ${bot.name}` });
    }
  }

  return [
    { id: 'qf1', round: 1, slotA: slots[0].id, slotB: slots[1].id, labelA: slots[0].label, labelB: slots[1].label, ownerA: slots[0].owner, ownerB: slots[1].owner, winner: null },
    { id: 'qf2', round: 1, slotA: slots[2].id, slotB: slots[3].id, labelA: slots[2].label, labelB: slots[3].label, ownerA: slots[2].owner, ownerB: slots[3].owner, winner: null },
    { id: 'qf3', round: 1, slotA: slots[4].id, slotB: slots[5].id, labelA: slots[4].label, labelB: slots[5].label, ownerA: slots[4].owner, ownerB: slots[5].owner, winner: null },
    { id: 'qf4', round: 1, slotA: slots[6].id, slotB: slots[7].id, labelA: slots[6].label, labelB: slots[7].label, ownerA: slots[6].owner, ownerB: slots[7].owner, winner: null },
    { id: 'sf1', round: 2, slotA: null, slotB: null, labelA: 'Winner QF1', labelB: 'Winner QF2', winner: null },
    { id: 'sf2', round: 2, slotA: null, slotB: null, labelA: 'Winner QF3', labelB: 'Winner QF4', winner: null },
    { id: 'final', round: 3, slotA: null, slotB: null, labelA: 'Winner SF1', labelB: 'Winner SF2', winner: null },
  ];
}

function advanceBracket(matches: TournamentMatch[], matchId: string, winnerSide: 'A' | 'B'): TournamentMatch[] {
  const next = matches.map((m) => (m.id === matchId ? { ...m, winner: winnerSide } : { ...m }));
  const done = next.find((m) => m.id === matchId);
  if (!done) return next;

  const winId = winnerSide === 'A' ? done.slotA : done.slotB;
  const winLabel = winnerSide === 'A' ? done.labelA : done.labelB;
  const winOwner = winnerSide === 'A' ? done.ownerA : done.ownerB;

  const mapNext: Record<string, { target: string; side: 'A' | 'B' }> = {
    qf1: { target: 'sf1', side: 'A' },
    qf2: { target: 'sf1', side: 'B' },
    qf3: { target: 'sf2', side: 'A' },
    qf4: { target: 'sf2', side: 'B' },
    sf1: { target: 'final', side: 'A' },
    sf2: { target: 'final', side: 'B' },
  };

  const link = mapNext[matchId];
  if (link) {
    const targetMatch = next.find((m) => m.id === link.target);
    if (targetMatch) {
      if (link.side === 'A') {
        targetMatch.slotA = winId;
        targetMatch.labelA = winLabel;
        targetMatch.ownerA = winOwner;
      } else {
        targetMatch.slotB = winId;
        targetMatch.labelB = winLabel;
        targetMatch.ownerB = winOwner;
      }
    }
  }
  return next;
}

export const TournamentModal: React.FC<TournamentModalProps> = ({
  playerStats,
  playerSquad,
  initialFighterId = 'ren',
  isOnline = false,
  onlinePlayers,
  is3DMode,
  onToggle3DMode,
  onRewardPlayer,
  onClose,
}) => {
  const [selectedHero, setSelectedHero] = useState(initialFighterId);
  const [bracket, setBracket] = useState<TournamentMatch[]>(() =>
    buildInitialBracket(initialFighterId, onlinePlayers)
  );
  const [activeMatch, setActiveMatch] = useState<TournamentMatch | null>(null);
  const [championLabel, setChampionLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!isOnline) return;
    return multiplayerClient.subscribe((msg) => {
      if (msg.type === 'tournament:bracket_update' && Array.isArray(msg.bracket)) {
        setBracket(msg.bracket as TournamentMatch[]);
      }
    });
  }, [isOnline]);

  const handleRebuild = (heroId: string) => {
    sounds.playSelect();
    setSelectedHero(heroId);
    const fresh = buildInitialBracket(heroId, onlinePlayers);
    setBracket(fresh);
    setChampionLabel(null);
    if (isOnline) {
      multiplayerClient.send({ type: 'tournament:sync_bracket', bracket: fresh });
    }
  };

  const handleStartMatch = (m: TournamentMatch) => {
    if (!m.slotA || !m.slotB || m.winner) return;
    sounds.playBattleEncounter();
    const myId = isOnline ? multiplayerClient.getClientId() : 'local';

    // If neither side belongs to local player, auto-simulate CPU bout cleanly
    if (m.ownerA !== myId && m.ownerB !== myId) {
      const winnerSide: 'A' | 'B' = Math.random() > 0.5 ? 'A' : 'B';
      const updated = advanceBracket(bracket, m.id, winnerSide);
      setBracket(updated);
      if (isOnline) multiplayerClient.send({ type: 'tournament:sync_bracket', bracket: updated });
      return;
    }

    setActiveMatch(m);
  };

  const handleSimulateAllCpu = () => {
    sounds.playSelect();
    const myId = isOnline ? multiplayerClient.getClientId() : 'local';
    let updated = [...bracket];
    for (const m of updated) {
      if (m.slotA && m.slotB && !m.winner && m.ownerA !== myId && m.ownerB !== myId) {
        updated = advanceBracket(updated, m.id, Math.random() > 0.5 ? 'A' : 'B');
      }
    }
    setBracket(updated);
    if (isOnline) multiplayerClient.send({ type: 'tournament:sync_bracket', bracket: updated });
  };

  if (activeMatch && activeMatch.slotA && activeMatch.slotB) {
    const myId = isOnline ? multiplayerClient.getClientId() : 'local';
    const playerIsA = activeMatch.ownerA === myId;
    const heroCharId = playerIsA ? activeMatch.slotA : activeMatch.slotB;
    const oppCharId = playerIsA ? activeMatch.slotB : activeMatch.slotA;
    const oppRoster = getFighterById(oppCharId);
    const opponentObj: BattleOpponent = {
      name: oppRoster.name,
      hp: oppRoster.maxHp,
      maxHp: oppRoster.maxHp,
      attackPower: oppRoster.attackPower,
      defense: oppRoster.defense,
      specialMove: oppRoster.signatureMoves[0],
    };

    return (
      <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-2 overflow-y-auto">
        <BattleView
          playerStats={playerStats}
          opponents={[opponentObj]}
          playerSquad={playerSquad}
          initialHeroId={heroCharId}
          is3DMode={is3DMode}
          onToggle3DMode={onToggle3DMode}
          isOnlineMatch={isOnline && Boolean(activeMatch.ownerA && activeMatch.ownerB && activeMatch.ownerA !== activeMatch.ownerB)}
          matchTitle={`🏆 TOURNAMENT ROUND ${activeMatch.round}: ${activeMatch.labelA} vs ${activeMatch.labelB}`}
          onExitArena={() => setActiveMatch(null)}
          onVictory={() => {
            const winSide: 'A' | 'B' = playerIsA ? 'A' : 'B';
            let updated = advanceBracket(bracket, activeMatch.id, winSide);
            // Auto-advance CPU brackets of same round
            for (const m of updated) {
              if (m.round === activeMatch.round && m.slotA && m.slotB && !m.winner && m.ownerA !== myId && m.ownerB !== myId) {
                updated = advanceBracket(updated, m.id, Math.random() > 0.5 ? 'A' : 'B');
              }
            }
            setBracket(updated);
            if (isOnline) multiplayerClient.send({ type: 'tournament:sync_bracket', bracket: updated });
            if (activeMatch.id === 'final') {
              setChampionLabel(playerIsA ? activeMatch.labelA : activeMatch.labelB);
              onRewardPlayer({
                reputation: Math.min(100, playerStats.reputation + 35),
                attackPower: (playerStats.attackPower || 30) + 6,
              });
            }
            setActiveMatch(null);
          }}
          onDefeat={() => {
            const winSide: 'A' | 'B' = playerIsA ? 'B' : 'A';
            const updated = advanceBracket(bracket, activeMatch.id, winSide);
            setBracket(updated);
            if (isOnline) multiplayerClient.send({ type: 'tournament:sync_bracket', bracket: updated });
            setActiveMatch(null);
          }}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/85 z-50 flex items-center justify-center p-3 overflow-y-auto">
      <div className="w-full max-w-4xl bg-slate-900 border-4 border-amber-500 rounded-xl shadow-2xl p-4 flex flex-col gap-4 max-h-[92vh] overflow-y-auto">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 pb-3">
          <div>
            <h2 className="font-pixel text-base text-amber-300">🏆 SUNRISE FIGHTING TOURNAMENT</h2>
            <p className="text-xs font-mono text-slate-300 mt-1">
              8-Fighter Knockout Bracket · {isOnline ? 'Online Synced Room' : 'Offline Grand Prix'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleSimulateAllCpu}
              className="px-2.5 py-1.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-[10px] font-pixel text-sky-300 cursor-pointer whitespace-nowrap"
            >
              ⚡ Fast-Forward CPU Bouts
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1.5 rounded bg-red-900 hover:bg-red-800 border border-red-500 text-xs font-pixel text-white cursor-pointer"
            >
              ✕ Close
            </button>
          </div>
        </div>

        {/* Champion Banner */}
        {championLabel && (
          <div className="bg-gradient-to-r from-amber-900 via-yellow-800 to-amber-900 border-2 border-yellow-300 rounded-lg p-3 text-center">
            <div className="font-pixel text-sm text-yellow-200">👑 TOURNAMENT CHAMPION CROWNED!</div>
            <div className="text-xs font-mono text-white mt-1">
              {championLabel} claimed the Sunrise Championship Belt (+6 ATK & +35 Reputation)!
            </div>
          </div>
        )}

        {/* Fighter Selection Strip */}
        <div className="bg-slate-950 border border-slate-800 rounded-lg p-2.5">
          <div className="text-[10px] font-pixel text-slate-400 mb-2">SELECT YOUR TOURNAMENT FIGHTER:</div>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {PLAYABLE_FIGHTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => handleRebuild(f.id)}
                className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 cursor-pointer transition-all ${
                  selectedHero === f.id
                    ? 'bg-sky-900/80 border-sky-400 ring-2 ring-sky-400/50'
                    : 'bg-slate-900 hover:bg-slate-800 border-slate-700'
                }`}
              >
                <img
                  src={getCharacterPortrait(f.id, is3DMode)}
                  alt={f.name}
                  className="w-10 h-10 rounded-full object-cover border border-slate-600"
                />
                <span className="text-[9px] font-pixel text-slate-200 truncate w-full text-center">{f.name}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3-Round Bracket Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[1, 2, 3].map((roundNum) => (
            <div key={roundNum} className="flex flex-col gap-2.5">
              <div className="font-pixel text-[11px] text-center py-1 rounded bg-slate-800 border border-slate-700 text-amber-300">
                {roundNum === 1 ? 'QUARTERFINALS' : roundNum === 2 ? 'SEMIFINALS' : 'GRAND FINAL'}
              </div>
              {bracket
                .filter((m) => m.round === roundNum)
                .map((m) => {
                  const readyToPlay = Boolean(m.slotA && m.slotB && !m.winner);
                  return (
                    <div
                      key={m.id}
                      className={`p-2.5 rounded-lg border-2 flex flex-col gap-1.5 ${
                        m.winner
                          ? 'bg-slate-950/60 border-emerald-700/70'
                          : readyToPlay
                          ? 'bg-slate-950 border-amber-500 shadow-lg'
                          : 'bg-slate-950/40 border-slate-800'
                      }`}
                    >
                      <div className={`text-xs font-mono flex justify-between ${m.winner === 'A' ? 'text-emerald-400 font-bold' : 'text-slate-200'}`}>
                        <span className="truncate">{m.labelA}</span>
                        {m.winner === 'A' && <span>WIN</span>}
                      </div>
                      <div className="text-[9px] font-pixel text-slate-500 text-center">VS</div>
                      <div className={`text-xs font-mono flex justify-between ${m.winner === 'B' ? 'text-emerald-400 font-bold' : 'text-slate-200'}`}>
                        <span className="truncate">{m.labelB}</span>
                        {m.winner === 'B' && <span>WIN</span>}
                      </div>
                      {readyToPlay && (
                        <button
                          onClick={() => handleStartMatch(m)}
                          className="mt-1 py-1.5 rounded bg-gradient-to-r from-red-700 to-amber-600 hover:from-red-600 hover:to-amber-500 text-white font-pixel text-[10px] cursor-pointer"
                        >
                          ⚔️ FIGHT MATCH
                        </button>
                      )}
                    </div>
                  );
                })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
