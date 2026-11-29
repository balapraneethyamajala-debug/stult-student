import React, { useState } from 'react';
import { sounds } from '../utils/audio';

export type CombatCommand = 'punch' | 'kick' | 'jump' | 'dodge' | 'pick up' | 'throw';

interface GameControllerProps {
  onActionPress: (
    action:
      | 'up'
      | 'down'
      | 'left'
      | 'right'
      | 'interact'
      | 'cancel'
      | 'menu'
      | CombatCommand
  ) => void;
  onCombatAction?: (action: CombatCommand) => void;
  isBattleMode?: boolean;
}

const COMBAT_COMMAND_CONFIG: {
  id: CombatCommand;
  label: string;
  sub: string;
  icon: string;
  color: string;
  border: string;
  hotkey: string;
  dmgText: string;
}[] = [
  {
    id: 'punch',
    label: 'PUNCH',
    sub: 'Direct Jab',
    icon: '👊',
    color: 'bg-red-950 hover:bg-red-900 active:bg-red-800 text-red-100',
    border: 'border-red-500 hover:border-red-400',
    hotkey: '1',
    dmgText: '25-35 DMG',
  },
  {
    id: 'kick',
    label: 'KICK',
    sub: 'High Crescent',
    icon: '🥋',
    color: 'bg-amber-950 hover:bg-amber-900 active:bg-amber-800 text-amber-100',
    border: 'border-amber-500 hover:border-amber-400',
    hotkey: '2',
    dmgText: '40-55 DMG · 15 SP',
  },
  {
    id: 'jump',
    label: 'JUMP',
    sub: 'Meteor Drop',
    icon: '🦘',
    color: 'bg-indigo-950 hover:bg-indigo-900 active:bg-indigo-800 text-indigo-100',
    border: 'border-indigo-500 hover:border-indigo-400',
    hotkey: '3',
    dmgText: '30-45 DMG · Ground Slam',
  },
  {
    id: 'dodge',
    label: 'DODGE',
    sub: 'Agile Weave',
    icon: '💨',
    color: 'bg-sky-950 hover:bg-sky-900 active:bg-sky-800 text-sky-100',
    border: 'border-sky-500 hover:border-sky-400',
    hotkey: '4',
    dmgText: '0 DMG · +15 SP Evasion',
  },
  {
    id: 'pick up',
    label: 'PICK UP',
    sub: 'Hoist Object',
    icon: '🤾',
    color: 'bg-emerald-950 hover:bg-emerald-900 active:bg-emerald-800 text-emerald-100',
    border: 'border-emerald-500 hover:border-emerald-400',
    hotkey: '5',
    dmgText: 'Desk / Eraser / Sneaker',
  },
  {
    id: 'throw',
    label: 'THROW',
    sub: 'Heavy Hurl',
    icon: '🚀',
    color: 'bg-fuchsia-950 hover:bg-fuchsia-900 active:bg-fuchsia-800 text-fuchsia-100',
    border: 'border-fuchsia-500 hover:border-fuchsia-400',
    hotkey: '6',
    dmgText: '35-55 DMG · Kaboom',
  },
];

export const GameController: React.FC<GameControllerProps> = ({
  onActionPress,
  onCombatAction,
  isBattleMode = false,
}) => {
  const [lastExecutedCommand, setLastExecutedCommand] = useState<{
    cmd: CombatCommand;
    timestamp: number;
    dmg: string;
  } | null>(null);

  // Trigger Combat Command
  const triggerCombatCommand = (cmd: CombatCommand) => {
    sounds.playWhoosh();
    onActionPress(cmd);
    if (onCombatAction) {
      onCombatAction(cmd);
    }

    const config = COMBAT_COMMAND_CONFIG.find((c) => c.id === cmd);
    setLastExecutedCommand({
      cmd,
      timestamp: Date.now(),
      dmg: config?.dmgText || '',
    });

    // Dispatch global custom event for BattleView to capture
    window.dispatchEvent(
      new CustomEvent('battle-command', {
        detail: { command: cmd },
      })
    );
  };

  const triggerKey = (action: 'up' | 'down' | 'left' | 'right' | 'interact' | 'cancel' | 'menu') => {
    sounds.playSelect();
    onActionPress(action);

    // Also dispatch synthetic keyboard event to canvas
    let key = '';
    if (action === 'up') key = 'ArrowUp';
    if (action === 'down') key = 'ArrowDown';
    if (action === 'left') key = 'ArrowLeft';
    if (action === 'right') key = 'ArrowRight';
    if (action === 'interact') key = 'e';
    if (action === 'cancel') key = 'Escape';

    if (key) {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      setTimeout(() => {
        window.dispatchEvent(new KeyboardEvent('keyup', { key }));
      }, 150);
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-900 border-x-4 border-b-4 border-slate-700 rounded-b-xl p-3 font-sans select-none flex flex-col gap-3 shadow-2xl">
      {/* 1. Explicit 6 Combat Commands Deck: PUNCH, KICK, JUMP, DODGE, PICK UP, THROW */}
      <div className="bg-slate-950/95 border-2 border-red-900/60 rounded-xl p-3 shadow-inner">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[11px] text-red-400 tracking-wider flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
              COMBAT COMMAND DECK
            </span>
            <span className="text-[10px] font-mono text-slate-400">
              [Keys 1 - 6]
            </span>
          </div>

          {/* Damage Output Status Feedback */}
          {lastExecutedCommand && (
            <div className="flex items-center gap-2 bg-red-950/80 border border-amber-400/80 px-2.5 py-0.5 rounded text-[10px] font-pixel text-amber-300 animate-pulse">
              <span>OUTPUT:</span>
              <span className="uppercase font-bold text-white">
                {lastExecutedCommand.cmd}
              </span>
              <span className="text-emerald-400 font-mono">
                ({lastExecutedCommand.dmg})
              </span>
            </div>
          )}
        </div>

        {/* 6 Explicit Command Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
          {COMBAT_COMMAND_CONFIG.map((cmd) => (
            <button
              key={cmd.id}
              onClick={() => triggerCombatCommand(cmd.id)}
              className={`p-2 rounded-lg border-2 flex flex-col items-center justify-between text-center transition-all cursor-pointer shadow-md active:scale-95 group relative ${cmd.color} ${cmd.border}`}
              title={`${cmd.label} (${cmd.dmgText}) - Press [${cmd.hotkey}]`}
            >
              <div className="flex items-center justify-between w-full text-[9px] font-pixel opacity-70">
                <span className="text-amber-400 font-mono font-bold">[{cmd.hotkey}]</span>
                <span className="text-xs group-hover:scale-125 transition-transform">{cmd.icon}</span>
              </div>

              <span className="font-pixel text-xs font-bold tracking-wider my-1">
                {cmd.label}
              </span>

              <span className="text-[9px] font-mono text-slate-300 opacity-90 truncate max-w-full">
                {cmd.sub}
              </span>

              {/* Hover Damage Tooltip badge */}
              <div className="mt-1 w-full bg-black/60 rounded px-1 py-0.5 text-[8px] font-mono text-amber-300 truncate">
                {cmd.dmgText.split('·')[0]}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 2. Analog Joystick & Classic Action Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        {/* Left: Virtual Joystick + D-PAD */}
        <div className="flex items-center gap-4">
          <div className="relative w-26 h-26 bg-slate-950 rounded-full border-2 border-slate-800 p-2 flex items-center justify-center shadow-inner">
            {/* Up */}
            <button
              onPointerDown={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
                onActionPress('up');
              }}
              onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }))}
              onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowUp' }))}
              className="absolute top-1 left-1/2 -translate-x-1/2 w-8 h-8 bg-slate-800 hover:bg-slate-700 active:bg-blue-600 rounded-t border-t border-x border-slate-600 flex items-center justify-center text-xs text-slate-300 font-pixel cursor-pointer shadow"
            >
              ▲
            </button>
            {/* Down */}
            <button
              onPointerDown={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown' }));
                onActionPress('down');
              }}
              onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown' }))}
              onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown' }))}
              className="absolute bottom-1 left-1/2 -translate-x-1/2 w-8 h-8 bg-slate-800 hover:bg-slate-700 active:bg-blue-600 rounded-b border-b border-x border-slate-600 flex items-center justify-center text-xs text-slate-300 font-pixel cursor-pointer shadow"
            >
              ▼
            </button>
            {/* Left */}
            <button
              onPointerDown={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft' }));
                onActionPress('left');
              }}
              onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft' }))}
              onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowLeft' }))}
              className="absolute left-1 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-800 hover:bg-slate-700 active:bg-blue-600 rounded-l border-l border-y border-slate-600 flex items-center justify-center text-xs text-slate-300 font-pixel cursor-pointer shadow"
            >
              ◀
            </button>
            {/* Right */}
            <button
              onPointerDown={() => {
                window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
                onActionPress('right');
              }}
              onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }))}
              onPointerLeave={() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowRight' }))}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-8 h-8 bg-slate-800 hover:bg-slate-700 active:bg-blue-600 rounded-r border-r border-y border-slate-600 flex items-center justify-center text-xs text-slate-300 font-pixel cursor-pointer shadow"
            >
              ▶
            </button>
            {/* Center */}
            <div className="w-5 h-5 bg-slate-900 rounded-sm"></div>
          </div>

          <div className="hidden sm:block text-[10px] font-mono text-slate-400 leading-tight">
            WASD / Arrow Keys / Joystick: Move
            <br />
            E / Space: Interact · Shift: Dash
            <br />
            {isBattleMode ? 'J/K/L/C + 4-7: Real-Time Shadow & Special Moves' : '1 - 6: Combat & Quick Actions'}
          </div>
        </div>

        {/* Right: Retro Action Buttons (A, B) */}
        <div className="flex items-center gap-4">
          {/* Action B */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => triggerKey('cancel')}
              className="w-11 h-11 rounded-full bg-red-700 hover:bg-red-600 active:bg-red-800 border-2 border-red-400 flex items-center justify-center text-white font-pixel text-xs cursor-pointer shadow-lg active:scale-95"
            >
              B
            </button>
            <span className="text-[9px] font-mono text-slate-400 mt-1">Back</span>
          </div>

          {/* Action A */}
          <div className="flex flex-col items-center">
            <button
              onClick={() => triggerKey('interact')}
              className="w-13 h-13 rounded-full bg-blue-600 hover:bg-blue-500 active:bg-blue-700 border-2 border-sky-300 flex items-center justify-center text-white font-pixel text-sm cursor-pointer shadow-lg active:scale-95"
            >
              A
            </button>
            <span className="text-[9px] font-mono text-slate-400 mt-1">Interact [E]</span>
          </div>
        </div>
      </div>
    </div>
  );
};
