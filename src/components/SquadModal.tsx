import React, { useState } from 'react';
import { SquadMember } from '../types/game';
import { sounds } from '../utils/audio';
import { getCharacterPortrait } from '../assets/gameAssets';
import { ARENA_SPECIAL_MOVES, getFighterSignatureMoves } from '../data/arenaRoster';

interface SquadModalProps {
  squad: SquadMember[];
  onUpdateSquad: (updated: SquadMember[]) => void;
  onTriggerFinalBattle: () => void;
  onClose: () => void;
  is3DMode?: boolean;
  onToggle3DMode?: () => void;
}

export const SquadModal: React.FC<SquadModalProps> = ({
  squad,
  onUpdateSquad,
  onTriggerFinalBattle,
  onClose,
  is3DMode = true,
  onToggle3DMode,
}) => {
  const [selectedMember, setSelectedMember] = useState<SquadMember>(squad[1]);
  const [vibeFeedback, setVibeFeedback] = useState<string | null>(null);

  const matchedCount = squad.filter((m) => m.vibeMatched).length;

  const handleVibeChoice = (memberId: string, isMatch: boolean, response: string) => {
    if (isMatch) {
      sounds.playSuccess();
      setVibeFeedback(`✨ VIBE MATCHED 100%! ${response}`);
      const updated = squad.map((m) => (m.id === memberId ? { ...m, vibeMatched: true } : m));
      onUpdateSquad(updated);
      setSelectedMember((prev) => ({ ...prev, vibeMatched: true }));
    } else {
      sounds.playBuzzer();
      setVibeFeedback(`❌ Vibe Mismatch! ${response} Choose a response that resonates with their true feelings.`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-6 select-none animate-fade-in">
      <div className="w-full max-w-4xl bg-slate-950 border-4 border-purple-500 rounded-xl shadow-[0_0_40px_rgba(168,85,247,0.3)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Top Header */}
        <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-slate-950 px-5 py-2.5 border-b-2 border-purple-500/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="bg-purple-600 text-white px-2 py-0.5 rounded font-pixel text-xs font-bold shadow">
              6-MEMBER SQUAD
            </span>
            <span className="font-pixel text-xs text-purple-200">
              Vibe Match Crew · Showdown Against 26 Rivals
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-amber-300">
              Recruited: <strong>{matchedCount} / {squad.length}</strong>
            </span>

            {onToggle3DMode && (
              <button
                onClick={() => {
                  sounds.playSelect();
                  onToggle3DMode();
                }}
                className={`px-2.5 py-1 rounded text-[10px] font-pixel border cursor-pointer transition-all active:scale-95 shadow ${
                  is3DMode
                    ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400 font-bold'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
                }`}
                title="Toggle between 3D Volumetric Cinematic Models and 2D Anime Roster"
              >
                {is3DMode ? '🎥 3D SQUAD' : '🖼️ 2D SQUAD'}
              </button>
            )}

            <button
              onClick={onClose}
              className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs border border-slate-600 cursor-pointer flex items-center justify-center"
            >
              ✕
            </button>
          </div>
        </div>

        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Left: 6 Squad Member Cards */}
          <div className="flex flex-col gap-2">
            <span className="font-pixel text-[10px] text-purple-400 uppercase tracking-wider px-1">
              SQUAD ROSTER ({matchedCount}/6):
            </span>
            <div className="flex flex-col gap-1.5">
              {squad.map((member) => (
                <button
                  key={member.id}
                  onClick={() => {
                    sounds.playSelect();
                    setSelectedMember(member);
                    setVibeFeedback(null);
                  }}
                  className={`p-2.5 rounded-lg border text-left transition-all cursor-pointer flex items-center justify-between ${
                    selectedMember.id === member.id
                      ? 'bg-purple-950/80 border-purple-400 ring-2 ring-purple-400/40 text-purple-100 shadow-md'
                      : 'bg-slate-900/90 border-slate-700 hover:border-purple-500/60 text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className={`w-10 h-10 rounded-lg overflow-hidden border border-purple-400 bg-slate-950 shrink-0 relative flex items-center justify-center ${
                      is3DMode ? 'shadow-[0_0_10px_rgba(168,85,247,0.4)]' : ''
                    }`}>
                      <img
                        src={getCharacterPortrait(member.name, is3DMode)}
                        alt={member.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                      />
                      {is3DMode && (
                        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                      )}
                      <span className="absolute text-xl -z-10">{member.avatar}</span>
                    </div>
                    <div>
                      <div className="font-pixel text-xs flex items-center gap-1.5">
                        <span>{member.name}</span>
                        {member.vibeMatched ? (
                          <span className="text-emerald-400 text-[9px]">✔ SQUAD</span>
                        ) : (
                          <span className="text-amber-400 text-[9px] animate-pulse">? MATCH</span>
                        )}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">{member.role}</div>
                    </div>
                  </div>
                  <div className="text-right text-[10px] font-mono text-purple-300">
                    {member.hp} HP
                  </div>
                </button>
              ))}
            </div>

            {/* Trigger 26-Rival Final Showdown Button */}
            <div className="mt-3">
              <button
                onClick={() => {
                  sounds.playSuccess();
                  onTriggerFinalBattle();
                  onClose();
                }}
                className="w-full py-3 bg-red-700 hover:bg-red-600 text-white font-pixel text-xs rounded-lg border-2 border-red-400 shadow-xl cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-2 font-bold animate-pulse"
              >
                <span>⚔️ FIGHT 26 RIVALS!</span>
              </button>
              <p className="text-[9px] font-mono text-slate-400 text-center mt-1">
                Runs until all 6 squad members' HP finishes or 26 rivals routed!
              </p>
            </div>
          </div>

          {/* Right: Selected Member Details & Vibe Matching Dialogue */}
          <div className="md:col-span-2 bg-slate-900 border-2 border-slate-800 rounded-xl p-4 flex flex-col justify-between">
            <div>
              {/* Member Card Header with Real Portrait */}
              <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-14 rounded-xl bg-purple-950 border-2 border-purple-400 overflow-hidden shrink-0 relative flex items-center justify-center shadow-lg ${
                    is3DMode ? 'shadow-[0_0_15px_rgba(168,85,247,0.5)] ring-1 ring-purple-400/50' : ''
                  }`}>
                    <img
                      src={getCharacterPortrait(selectedMember.name, is3DMode)}
                      alt={selectedMember.name}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLElement).style.display = 'none';
                      }}
                    />
                    {is3DMode && (
                      <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                    )}
                    <span className="absolute text-3xl -z-10">{selectedMember.avatar}</span>
                  </div>
                  <div>
                    <h3 className="font-pixel text-sm text-purple-200">
                      {selectedMember.name} · {selectedMember.nickname}
                    </h3>
                    <div className="text-xs font-mono text-slate-400 mt-0.5">
                      {selectedMember.role}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-pixel text-emerald-400">
                    {selectedMember.vibeMatched ? '✨ VIBE SYNCED' : '⚠️ NOT MATCHED'}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400 mt-1">
                    HP: {selectedMember.hp} / {selectedMember.maxHp} · SP: {selectedMember.sp}
                  </div>
                </div>
              </div>

              {/* Perk & 4 Unique Special Moves */}
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                  <span className="font-pixel text-[9px] text-purple-400 block mb-1.5">
                    {getFighterSignatureMoves(selectedMember.id).length} SPECIAL ATTACKS:
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {getFighterSignatureMoves(selectedMember.id).map((mId) => {
                      const mv = ARENA_SPECIAL_MOVES[mId];
                      return (
                        <div
                          key={mId}
                          className="bg-slate-900 border border-slate-700 rounded px-1.5 py-1"
                          title={mv.description}
                        >
                          <div className="text-[10px] font-bold text-amber-200 truncate">{mv.name}</div>
                          <div className="text-[9px] text-sky-300">
                            {mv.element} · {mv.baseDamage}DMG
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-slate-950 p-2.5 rounded border border-slate-800">
                  <span className="font-pixel text-[9px] text-emerald-400 block mb-1">
                    SQUAD PERK:
                  </span>
                  <span className="text-slate-200 text-[11px] leading-relaxed">
                    {selectedMember.perk}
                  </span>
                </div>
              </div>

              {/* Vibe Match Question & Dialogue Choices */}
              <div className="mt-4 bg-slate-950 border-2 border-purple-900/60 rounded-xl p-3.5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-purple-400 animate-ping"></span>
                  <span className="font-pixel text-[10px] text-purple-300">
                    VIBE INTERACTION TEST:
                  </span>
                </div>

                <p className="text-xs md:text-sm font-sans text-slate-100 font-medium italic mb-3">
                  “{selectedMember.vibeQuestion}”
                </p>

                {selectedMember.vibeMatched ? (
                  <div className="bg-emerald-950/80 border border-emerald-500 rounded p-2.5 text-xs font-mono text-emerald-200 flex items-center gap-2">
                    <span>✨</span>
                    <span>Vibe perfectly aligned! {selectedMember.name} will fight alongside you in the 26-Rival Battle and assist with cheating & sick days.</span>
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    <span className="text-[10px] font-pixel text-slate-400">
                      CHOOSE REN'S RESPONSE:
                    </span>
                    {selectedMember.vibeOptions.map((opt, idx) => (
                      <button
                        key={idx}
                        onClick={() =>
                          handleVibeChoice(selectedMember.id, opt.matches, opt.response)
                        }
                        className="p-2.5 rounded bg-slate-900 hover:bg-purple-950/80 border border-slate-700 hover:border-purple-400 text-left text-xs font-sans text-slate-200 transition-all cursor-pointer active:scale-98 flex items-start gap-2"
                      >
                        <span className="font-pixel text-[10px] text-purple-400 mt-0.5">
                          {idx + 1}.
                        </span>
                        <span>{opt.text}</span>
                      </button>
                    ))}
                  </div>
                )}

                {/* Vibe Feedback message */}
                {vibeFeedback && (
                  <div className="mt-3 p-2 bg-slate-900 border border-purple-400 text-purple-200 rounded text-xs font-mono">
                    {vibeFeedback}
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 pt-2 border-t border-slate-800 text-[10px] font-mono text-slate-400 flex justify-between items-center">
              <span>Match all 5 classmates to build an unbeatable 6-member squad!</span>
              <button
                onClick={onClose}
                className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-pixel text-[9px] cursor-pointer"
              >
                RETURN TO EXPLORATION
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
