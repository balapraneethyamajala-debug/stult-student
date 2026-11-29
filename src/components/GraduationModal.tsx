import React from 'react';
import { PlayerStats } from '../types/game';
import { sounds } from '../utils/audio';

interface GraduationModalProps {
  stats: PlayerStats;
  onRestart: () => void;
}

export const GraduationModal: React.FC<GraduationModalProps> = ({ stats, onRestart }) => {
  // Determine verdict based on user's theme: Knowledge vs Perception
  const isHighKnowledge = stats.knowledge >= 70;
  const isHighReputation = stats.reputation >= 60;

  let title = 'Valedictorian of Sunrise High';
  let description =
    'Against all rumors and false perceptions, your sheer intellect, perseverance, and truth shone through. You graduated top of your class with distinguished academic honors!';

  if (isHighKnowledge && !isHighReputation) {
    title = 'The Brilliant Outcast';
    description =
      'They labeled you a troublemaker, but your test results broke all records. You proved that perceptions are fleeting, but genuine knowledge is indestructible.';
  } else if (!isHighKnowledge && isHighReputation) {
    title = 'The Beloved Survivor';
    description =
      'Through diplomacy, loyalty to friends, and sheer grit, you navigated 10 years of school trials with the love and respect of your peers.';
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-lg bg-slate-900 border-4 border-amber-500 rounded-lg shadow-2xl p-6 text-center flex flex-col items-center">
        {/* Diploma Seal */}
        <div className="w-20 h-20 rounded-full bg-amber-500/20 border-4 border-amber-400 flex items-center justify-center text-4xl mb-4 animate-bounce">
          🎓
        </div>

        <span className="font-pixel text-xs text-amber-400 tracking-widest mb-1">
          SUNRISE HIGH SCHOOL · CLASS OF 2026
        </span>
        <h2 className="font-pixel text-lg text-slate-100 mb-2">OFFICIAL DIPLOMA VERDICT</h2>

        {/* LAST LEVEL & FINAL TASK COMPLETED BANNER (EXPLICITLY MENTIONING COMPLETED AS REQUESTED) */}
        <div className="w-full bg-emerald-950/90 border-2 border-emerald-400 rounded-lg p-3 mb-4 flex items-center justify-between gap-3 shadow-lg">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🌟</span>
            <div className="text-left">
              <div className="font-pixel text-xs text-emerald-300 font-bold">
                GRADE 10 LAST LEVEL: COMPLETED!
              </div>
              <div className="text-[10px] text-emerald-200 font-mono">
                All Tasks Across All 10 Grades Are 100% Completed!
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-emerald-600 text-white font-pixel text-[10px] rounded border border-emerald-300 font-bold shadow animate-pulse">
            COMPLETED
          </span>
        </div>

        <div className="bg-amber-950/60 border border-amber-500/60 px-4 py-1.5 rounded font-pixel text-sm text-amber-200 mb-4">
          {title}
        </div>

        <p className="text-xs text-slate-300 font-sans leading-relaxed mb-6 max-w-md">
          {description}
        </p>

        {/* Stats Table */}
        <div className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 grid grid-cols-2 gap-3 mb-6 text-xs font-mono text-left">
          <div>
            <span className="text-slate-400">Total Knowledge:</span>{' '}
            <span className="text-sky-400 font-bold">{stats.knowledge}/100</span>
          </div>
          <div>
            <span className="text-slate-400">School Reputation:</span>{' '}
            <span className="text-purple-400 font-bold">{stats.reputation}/100</span>
          </div>
          <div>
            <span className="text-slate-400">Discipline Score:</span>{' '}
            <span className="text-emerald-400 font-bold">{stats.discipline}/100</span>
          </div>
          <div>
            <span className="text-slate-400">Final Suspicion:</span>{' '}
            <span className="text-red-400 font-bold">{stats.suspicion}%</span>
          </div>
        </div>

        <button
          onClick={() => {
            sounds.playSuccess();
            onRestart();
          }}
          className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-slate-950 rounded font-pixel text-xs font-bold border-2 border-amber-200 cursor-pointer shadow-lg active:scale-95 transition-all"
        >
          PLAY NEW ADVENTURE (RESTART GRADE 1)
        </button>
      </div>
    </div>
  );
};
