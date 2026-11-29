import React from 'react';
import { GradeLevel } from '../types/game';
import { GRADE_CHAPTERS } from '../data/storyData';
import { sounds } from '../utils/audio';

interface GradeSelectModalProps {
  currentGrade: GradeLevel;
  unlockedGrade: GradeLevel;
  onSelectGrade: (grade: GradeLevel) => void;
  onClose: () => void;
}

export const GradeSelectModal: React.FC<GradeSelectModalProps> = ({
  currentGrade,
  unlockedGrade,
  onSelectGrade,
  onClose,
}) => {
  const grades: GradeLevel[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 select-none">
      <div className="w-full max-w-2xl bg-slate-900 border-4 border-amber-600 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-950 px-4 py-3 border-b-2 border-amber-600 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="bg-amber-600 text-slate-950 px-2 py-0.5 rounded font-pixel text-xs font-bold">
              CHAPTERS
            </span>
            <span className="font-pixel text-xs text-amber-200">
              Grade 1 to Grade 10 Progression
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 font-pixel text-xs border border-slate-600 cursor-pointer flex items-center justify-center"
          >
            ✕
          </button>
        </div>

        {/* Grades Scrollable List */}
        <div className="p-4 overflow-y-auto space-y-2.5">
          {grades.map((g) => {
            const chapter = GRADE_CHAPTERS[g];
            const isCurrent = g === currentGrade;
            const isUnlocked = g <= unlockedGrade;

            return (
              <div
                key={g}
                onClick={() => {
                  if (isUnlocked) {
                    sounds.playSuccess();
                    onSelectGrade(g);
                  } else {
                    sounds.playBuzzer();
                  }
                }}
                className={`p-3 rounded-lg border-2 transition-all flex items-start justify-between gap-3 ${
                  isCurrent
                    ? 'bg-blue-950/80 border-blue-400 shadow-md ring-2 ring-blue-500/30'
                    : isUnlocked
                    ? 'bg-slate-950 hover:bg-slate-800/80 border-slate-700 cursor-pointer'
                    : 'bg-slate-950/40 border-slate-800 opacity-60 cursor-not-allowed'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded flex items-center justify-center font-pixel text-xs font-bold shrink-0 ${
                      isCurrent
                        ? 'bg-blue-600 text-white'
                        : isUnlocked
                        ? 'bg-amber-600 text-slate-950'
                        : 'bg-slate-800 text-slate-500'
                    }`}
                  >
                    G{g}
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-pixel text-xs text-slate-100">{chapter.title}</h4>
                      {isCurrent && (
                        <span className="bg-emerald-600 text-white text-[9px] font-pixel px-1.5 py-0.5 rounded">
                          ACTIVE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-amber-300 font-mono mt-0.5">{chapter.subtitle}</p>
                    <p className="text-[11px] text-slate-400 leading-tight mt-1">{chapter.description}</p>
                  </div>
                </div>

                <div className="shrink-0 flex items-center">
                  {isUnlocked ? (
                    <span className="text-xs font-pixel text-emerald-400">PLAY ▶</span>
                  ) : (
                    <span className="text-xs font-mono text-slate-600">🔒 LOCKED</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="bg-slate-950 px-4 py-2 border-t-2 border-slate-800 flex justify-between items-center text-xs font-mono text-slate-400">
          <span>Fixed single progression: Grade 1 → Grade 10</span>
          <button
            onClick={onClose}
            className="px-4 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded font-pixel text-xs cursor-pointer border border-slate-600"
          >
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
