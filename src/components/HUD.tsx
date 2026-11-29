import React from 'react';
import { PlayerStats, LocationId } from '../types/game';
import { sounds } from '../utils/audio';
import { GAME_ASSETS, getCharacterPortrait } from '../assets/gameAssets';

interface HUDProps {
  stats: PlayerStats;
  currentObjective: string;
  currentLocation: LocationId;
  onOpenGradeSelect: () => void;
  onResetGame: () => void;
  onLocationSelect: (loc: LocationId) => void;
  onOpenExploration?: () => void;
  onOpenSports?: () => void;
  onOpenPranks?: () => void;
  onOpenGym?: () => void;
  onOpenExam?: () => void;
  onOpenSquad?: () => void;
  onOpenIntro?: () => void;
  onOpenGuide?: () => void;
  onOpenTerminal?: () => void;
  onOpenArenaHub?: () => void;
  onOpenCharacterCreator?: () => void;
  squadCount?: number;
  is3DMode?: boolean;
  onToggle3DMode?: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  currentObjective,
  currentLocation,
  onOpenGradeSelect,
  onResetGame,
  onLocationSelect,
  onOpenExploration,
  onOpenSports,
  onOpenPranks,
  onOpenGym,
  onOpenExam,
  onOpenSquad,
  onOpenIntro,
  onOpenGuide,
  onOpenTerminal,
  onOpenArenaHub,
  onOpenCharacterCreator,
  squadCount = 1,
  is3DMode = true,
  onToggle3DMode,
}) => {
  const [isMuted, setIsMuted] = React.useState(sounds.getMuted());

  const toggleSound = () => {
    const next = !isMuted;
    sounds.setMuted(next);
    setIsMuted(next);
    if (!next) sounds.playSelect();
  };

  const hpPercent = Math.round((stats.hp / stats.maxHp) * 100);
  const spPercent = Math.round((stats.sp / stats.maxSp) * 100);

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900 border-x-4 border-t-4 border-slate-700 rounded-t-lg p-3 font-sans select-none">
      {/* Top Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
        {/* Left: Player Card with High-Res Anime / 3D Portrait */}
        <div className="flex items-center gap-3">
          <div className="relative w-14 h-14 rounded-lg overflow-hidden border-2 border-sky-400 bg-slate-950 shadow-lg shrink-0">
            <img
              src={getCharacterPortrait('ren', is3DMode)}
              alt="Protagonist Portrait"
              className="w-full h-full object-cover"
              onError={(e) => {
                // Fallback if load error
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />
            {/* 3D Sheen highlight */}
            {is3DMode && (
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
            )}
            <span
              className={`absolute top-0 left-0 text-[8px] font-pixel px-1 py-0.2 rounded-br font-bold shadow ${
                is3DMode ? 'bg-indigo-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {is3DMode ? '3D' : '2D'}
            </span>
            <span className="absolute bottom-0 right-0 bg-blue-600 text-white text-[9px] font-pixel px-1.5 py-0.5 rounded-tl font-bold shadow">
              Lv {stats.grade}
            </span>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <span className="font-pixel text-xs text-sky-200">{stats.name}</span>
              <span className="text-[10px] font-mono text-slate-400">Sunrise High School</span>
            </div>

            {/* HP and SP meters */}
            <div className="flex items-center gap-3 text-[10px] font-pixel">
              {/* HP */}
              <div className="flex items-center gap-1.5">
                <span className="text-emerald-400">HP</span>
                <div className="w-24 h-2.5 bg-slate-950 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      hpPercent > 50 ? 'bg-emerald-400' : hpPercent > 20 ? 'bg-amber-400' : 'bg-red-500'
                    }`}
                    style={{ width: `${hpPercent}%` }}
                  />
                </div>
              </div>

              {/* SP */}
              <div className="flex items-center gap-1.5">
                <span className="text-sky-400">SP</span>
                <div className="w-20 h-2 bg-slate-950 border border-slate-700 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-sky-400 transition-all duration-300"
                    style={{ width: `${spPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Toolbars: Sports, Pranks, Squad, Intro, Map */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-950/80 border border-slate-700 rounded p-1 text-[10px] font-pixel">
          <button
            onClick={onOpenSquad}
            className="px-2.5 py-1 bg-purple-900/80 hover:bg-purple-800 text-purple-200 border border-purple-500 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95 shadow"
            title="6-Member Squad & Vibe Match (vs 26 Rivals)"
          >
            <span>👥</span>
            <span>Squad ({squadCount}/6)</span>
          </button>

          <button
            onClick={onOpenSports}
            className="px-2.5 py-1 bg-emerald-900/70 hover:bg-emerald-800 text-emerald-200 border border-emerald-500 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Soccer, Basketball, Cricket, Golf, Archery, Chess & Sabotage"
          >
            <span>⚽</span>
            <span>Sports</span>
          </button>

          <button
            onClick={onOpenPranks}
            className="px-2.5 py-1 bg-amber-900/70 hover:bg-amber-800 text-amber-200 border border-amber-500 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95"
            title="Needle puncture, Gum in hair, Steal projects, Teacher proposal, Tuition crush"
          >
            <span>😈</span>
            <span>Pranks</span>
          </button>

          <button
            onClick={onOpenGym}
            className="px-2.5 py-1 bg-red-950/80 hover:bg-red-900 text-amber-200 border border-red-500 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95 font-pixel"
            title="Conditioning Gym, Punching Bag (Hook Snap), Trainer Yamada & Squad Sparring (+HP, +ATK)"
          >
            <span>🏋️</span>
            <span>Gym</span>
          </button>

          <button
            onClick={onOpenIntro}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-600 rounded flex items-center gap-1 cursor-pointer transition-all"
            title="3D Cinematic Shadow Fight Backstory Intro"
          >
            <span>🎬</span>
            <span>Intro</span>
          </button>

          <button
            onClick={onOpenGuide}
            className="px-2 py-1 bg-amber-950/80 hover:bg-amber-900 text-amber-300 border border-amber-500 rounded flex items-center gap-1 cursor-pointer transition-all font-bold"
            title="Controls, What to Explore in Every Level & How to Complete Guide"
          >
            <span>📖</span>
            <span>Guide</span>
          </button>

          <button
            onClick={onOpenExploration}
            className="px-2 py-1 bg-blue-900/60 hover:bg-blue-800 text-sky-200 border border-blue-500 rounded flex items-center gap-1 cursor-pointer transition-all"
          >
            🗺️ Map
          </button>

          {onOpenArenaHub && (
            <button
              onClick={onOpenArenaHub}
              className="px-2.5 py-1 bg-sky-900/80 hover:bg-sky-800 text-sky-100 border border-sky-400 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95 font-bold whitespace-nowrap shrink-0 shadow"
              title="Real-Time Shadow Arena, Online/Offline Multiplayer, Fighting Tournament, Art Studio & Find the Impostor"
            >
              <span>🌐</span>
              <span>Arena & Party</span>
            </button>
          )}

          {onOpenCharacterCreator && (
            <button
              onClick={onOpenCharacterCreator}
              className="px-2.5 py-1 bg-amber-900/80 hover:bg-amber-800 text-amber-100 border border-amber-400 rounded flex items-center gap-1 cursor-pointer transition-all active:scale-95 font-bold whitespace-nowrap shrink-0 shadow"
              title="Pick Boy/Girl Trainer, Customize Body Build, Hairstyles, Colors & Scan Webcam Look"
            >
              <span>🎭</span>
              <span>Avatar & Style</span>
            </button>
          )}

          {onOpenTerminal && (
            <button
              onClick={onOpenTerminal}
              className="px-2 py-1 bg-emerald-950/80 hover:bg-emerald-900 text-emerald-300 border border-emerald-500 rounded flex items-center gap-1 cursor-pointer transition-all font-bold"
              title="UNIX Terminal Console: System status & diagnostics"
            >
              <span>💻</span>
              <span>Terminal</span>
            </button>
          )}

          {onToggle3DMode && (
            <button
              onClick={onToggle3DMode}
              className={`px-2.5 py-1 rounded border flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 font-pixel text-[10px] shadow ${
                is3DMode
                  ? 'bg-gradient-to-r from-indigo-900 to-purple-900 hover:from-indigo-800 hover:to-purple-800 border-indigo-400 text-indigo-100 ring-1 ring-indigo-400/50 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-600 text-slate-300'
              }`}
              title="Switch Character Animation & Visual Style between 3D Volumetric Cinematic and 2D Classic Anime"
            >
              <span>{is3DMode ? '🎥' : '🖼️'}</span>
              <span>{is3DMode ? '3D CHARACTERS' : '2D CHARACTERS'}</span>
            </button>
          )}
        </div>

        {/* Middle Stats Badges (Knowledge vs Reputation vs Suspicion) */}
        <div className="flex items-center gap-4 text-xs font-mono">
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-pixel text-sky-400">KNOWLEDGE</span>
            <span className="font-bold text-slate-100">{stats.knowledge}/100</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-pixel text-purple-400">REPUTATION</span>
            <span className="font-bold text-slate-100">{stats.reputation}/100</span>
          </div>
          <div className="flex flex-col items-center">
            <span className="text-[9px] font-pixel text-red-400">SUSPICION</span>
            <span className={`font-bold ${stats.suspicion > 50 ? 'text-red-400 animate-pulse' : 'text-slate-100'}`}>
              {stats.suspicion}%
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleSound}
            className="p-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-xs text-slate-200 cursor-pointer"
            title={isMuted ? 'Unmute Audio' : 'Mute Audio'}
          >
            {isMuted ? '🔇' : '🔊'}
          </button>

          <button
            onClick={onOpenGradeSelect}
            className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-slate-950 rounded font-pixel text-[10px] border border-amber-300 font-bold cursor-pointer shadow"
          >
            GRADE MENU
          </button>

          <button
            onClick={onResetGame}
            className="px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-[10px] font-mono border border-slate-600 cursor-pointer"
            title="Restart from Grade 1"
          >
            RESET
          </button>
        </div>
      </div>

      {/* Objective Banner (Matches top HUD in uploaded picture) */}
      <div className="bg-slate-950 border border-amber-500/60 rounded px-3 py-1.5 flex items-center justify-between text-xs">
        <div className="flex items-center gap-2">
          <span className="bg-amber-500 text-slate-950 font-bold px-1.5 py-0.2 rounded font-pixel text-[9px]">
            !
          </span>
          <span className="text-amber-200 font-medium truncate">{currentObjective}</span>
        </div>

        {/* Quick Map location jump tabs */}
        <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-pixel">
          {(['CLASSROOM', 'HALLWAY', 'PLAYGROUND', 'GATE'] as LocationId[]).map((loc) => (
            <button
              key={loc}
              onClick={() => onLocationSelect(loc)}
              className={`px-2 py-0.5 rounded transition-all cursor-pointer ${
                currentLocation === loc
                  ? 'bg-blue-600 text-white font-bold shadow'
                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
              }`}
            >
              {loc}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

