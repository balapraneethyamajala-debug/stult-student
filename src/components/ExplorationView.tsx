import React from 'react';
import { LocationId } from '../types/game';
import { sounds } from '../utils/audio';
import { GAME_ASSETS } from '../assets/gameAssets';

interface ExplorationViewProps {
  currentLocation: LocationId;
  onSelectLocation: (loc: LocationId) => void;
  onClose: () => void;
}

export const ExplorationView: React.FC<ExplorationViewProps> = ({
  currentLocation,
  onSelectLocation,
  onClose,
}) => {
  const handleTravel = (loc: LocationId) => {
    sounds.playSelect();
    onSelectLocation(loc);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 md:p-6 select-none animate-fade-in">
      <div className="w-full max-w-4xl bg-slate-950 border-4 border-sky-500 rounded-xl shadow-[0_0_40px_rgba(14,165,233,0.3)] overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-950 via-slate-900 to-slate-950 px-5 py-2.5 border-b-2 border-sky-500/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="bg-sky-500 text-slate-950 px-2 py-0.5 rounded font-pixel text-xs font-bold">
              EXPLORATION
            </span>
            <span className="font-pixel text-xs text-sky-200">
              Sunrise High School Interactive Campus Map
            </span>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-pixel text-xs border border-slate-600 cursor-pointer flex items-center justify-center transition-all"
          >
            ✕
          </button>
        </div>

        {/* 5-Area Grid matching the user's uploaded "EXPLORATION" panel */}
        <div className="p-4 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {/* 1. Playground (Top Wide Banner) */}
          <div
            onClick={() => handleTravel('PLAYGROUND')}
            className={`md:col-span-2 relative h-40 rounded-lg overflow-hidden border-2 cursor-pointer transition-all group ${
              currentLocation === 'PLAYGROUND'
                ? 'border-emerald-400 ring-2 ring-emerald-400/50 shadow-lg'
                : 'border-slate-700 hover:border-sky-400'
            }`}
          >
            <img
              src={GAME_ASSETS.sportsField}
              alt="Playground"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3.5">
              <div>
                <span className="bg-emerald-600 text-white font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  ⚽ Playground & Track
                </span>
                <p className="text-xs text-slate-200 font-mono mt-1">
                  Soccer field, bleachers & track sprint lanes. Rival squad hangs out behind bleachers.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                ENTER ▶
              </span>
            </div>
          </div>

          {/* 2. Corridor / Hallway */}
          <div
            onClick={() => handleTravel('HALLWAY')}
            className={`relative h-44 rounded-lg overflow-hidden border-2 cursor-pointer transition-all group ${
              currentLocation === 'HALLWAY'
                ? 'border-blue-400 ring-2 ring-blue-400/50 shadow-lg'
                : 'border-slate-700 hover:border-sky-400'
            }`}
          >
            <img
              src={GAME_ASSETS.hallway}
              alt="Corridor"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3">
              <div>
                <span className="bg-blue-600 text-white font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  🚪 Main Corridor
                </span>
                <p className="text-xs text-slate-200 font-mono mt-0.5">
                  Locker rows #36–52, student gatherings, Class 1-1 to 2-4 doors.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                ENTER ▶
              </span>
            </div>
          </div>

          {/* 3. Classroom */}
          <div
            onClick={() => handleTravel('CLASSROOM')}
            className={`relative h-44 rounded-lg overflow-hidden border-2 cursor-pointer transition-all group ${
              currentLocation === 'CLASSROOM'
                ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-lg'
                : 'border-slate-700 hover:border-sky-400'
            }`}
          >
            <img
              src={GAME_ASSETS.classroom}
              alt="Classroom"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3">
              <div>
                <span className="bg-amber-600 text-slate-950 font-bold font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  📚 Classroom 1-1
                </span>
                <p className="text-xs text-slate-200 font-mono mt-0.5">
                  20 student desks, chalkboard, teacher podium & chalk minigame.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                ENTER ▶
              </span>
            </div>
          </div>

          {/* 4. Sunrise Entrance Gate */}
          <div
            onClick={() => handleTravel('GATE')}
            className={`relative h-44 rounded-lg overflow-hidden border-2 cursor-pointer transition-all group ${
              currentLocation === 'GATE'
                ? 'border-purple-400 ring-2 ring-purple-400/50 shadow-lg'
                : 'border-slate-700 hover:border-sky-400'
            }`}
          >
            <img
              src={GAME_ASSETS.schoolGate}
              alt="School Gate"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3">
              <div>
                <span className="bg-purple-600 text-white font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  🌸 Sunrise Gate & Wall
                </span>
                <p className="text-xs text-slate-200 font-mono mt-0.5">
                  Cherry trees, security booth with Officer Bruce, low escape wall.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                ENTER ▶
              </span>
            </div>
          </div>

          {/* 5. Library Archive & Cipher */}
          <div
            onClick={() => handleTravel('LIBRARY')}
            className={`relative h-44 rounded-lg overflow-hidden border-2 cursor-pointer transition-all group ${
              currentLocation === 'LIBRARY'
                ? 'border-amber-400 ring-2 ring-amber-400/50 shadow-lg'
                : 'border-slate-700 hover:border-sky-400'
            }`}
          >
            <div className="w-full h-full bg-gradient-to-br from-amber-950/80 via-slate-900 to-slate-950 flex items-center justify-center p-4">
              <span className="text-4xl group-hover:scale-110 transition-transform">📖</span>
            </div>
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3">
              <div>
                <span className="bg-amber-600 text-slate-950 font-bold font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  📖 Library & Archive
                </span>
                <p className="text-xs text-slate-200 font-mono mt-0.5">
                  Mahogany bookshelves, study desks, and restricted Shelf #7 cipher archive.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                ENTER ▶
              </span>
            </div>
          </div>

          {/* 6. Exam Hall */}
          <div
            onClick={() => handleTravel('CLASSROOM')}
            className="relative h-44 rounded-lg overflow-hidden border-2 border-slate-700 hover:border-sky-400 cursor-pointer transition-all group"
          >
            <img
              src={GAME_ASSETS.examHall}
              alt="Exam Hall"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent flex items-end justify-between p-3">
              <div>
                <span className="bg-red-600 text-white font-pixel text-[10px] px-2 py-0.5 rounded shadow">
                  📝 Exam Hall & CCTV
                </span>
                <p className="text-xs text-slate-200 font-mono mt-0.5">
                  Strict invigilator aisles & sweeping surveillance camera sensors.
                </p>
              </div>
              <span className="font-pixel text-xs text-sky-300 group-hover:translate-x-1 transition-transform">
                VIEW ▶
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-slate-950 px-5 py-2.5 border-t-2 border-slate-800 flex justify-between items-center text-xs font-mono text-slate-400">
          <span>Click any zone to navigate directly · Press ESC to close</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-pixel text-xs cursor-pointer border border-slate-600"
          >
            RETURN
          </button>
        </div>
      </div>
    </div>
  );
};
