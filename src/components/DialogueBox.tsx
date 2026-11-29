import React, { useState, useEffect } from 'react';
import { DialogueNode, ChoiceOption, CharacterExpression } from '../types/game';
import { sounds } from '../utils/audio';
import { GAME_ASSETS, getCharacterPortrait } from '../assets/gameAssets';

interface DialogueBoxProps {
  dialogue: DialogueNode;
  onChoiceSelected: (choice: ChoiceOption) => void;
  onContinue?: () => void;
  is3DMode?: boolean;
  onToggle3DMode?: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  dialogue,
  onChoiceSelected,
  onContinue,
  is3DMode: externalIs3DMode,
  onToggle3DMode,
}) => {
  const [displayedText, setDisplayedText] = useState('');
  const [isTyping, setIsTyping] = useState(true);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [warningMessage, setWarningMessage] = useState<string | null>(null);
  const [localIs3DMode, setLocalIs3DMode] = useState(true);

  const is3DMode = externalIs3DMode !== undefined ? externalIs3DMode : localIs3DMode;

  const handleToggle = () => {
    sounds.playSelect();
    if (onToggle3DMode) {
      onToggle3DMode();
    } else {
      setLocalIs3DMode(!localIs3DMode);
    }
  };

  const [currentExpression, setCurrentExpression] = useState<CharacterExpression>(
    dialogue.expression || 'NEUTRAL'
  );

  // Play character speech vocal when dialogue opens
  useEffect(() => {
    if (dialogue.vocalSound) {
      sounds.playVocal(dialogue.vocalSound);
    } else if (dialogue.speaker.toLowerCase().includes('rival') || dialogue.speaker.toLowerCase().includes('takeshi')) {
      sounds.playVocal('hey');
    } else if (dialogue.speaker.toLowerCase().includes('vance')) {
      sounds.playVocal('gasp');
    } else {
      sounds.playVocal('hey');
    }
  }, [dialogue]);

  // Typewriter effect
  useEffect(() => {
    setDisplayedText('');
    setIsTyping(true);
    setWarningMessage(null);
    setSelectedIdx(null);
    setCurrentExpression(dialogue.expression || 'NEUTRAL');

    let idx = 0;
    const text = dialogue.text;
    const interval = setInterval(() => {
      idx++;
      setDisplayedText(text.slice(0, idx));
      if (idx % 2 === 0) {
        sounds.playTextBlip();
      }
      if (idx >= text.length) {
        setIsTyping(false);
        clearInterval(interval);
      }
    }, 18);

    return () => clearInterval(interval);
  }, [dialogue]);

  const handleChoice = (choice: ChoiceOption, idx: number) => {
    setSelectedIdx(idx);
    if (choice.isCorrect) {
      sounds.playSuccess();
      sounds.playVocal('hah');
      setCurrentExpression(choice.reactionExpression || 'HAPPY');
      setWarningMessage(null);
      onChoiceSelected(choice);
    } else {
      sounds.playBuzzer();
      sounds.playVocal('ouch');
      setCurrentExpression('FRUSTRATED');
      setWarningMessage(choice.feedbackText || 'That action backfires! Choose the correct tactic.');
      onChoiceSelected(choice);
    }
  };

  // High-Resolution 3D Stylized Animated Portrait helper with Expression FX
  const renderPortrait = () => {
    const portraitKey = dialogue.speaker || dialogue.portrait || 'ren';
    const imgSrc = getCharacterPortrait(portraitKey, is3DMode);

    // Expression visual overlay styles with 3D Volumetric lighting & animation
    const getExpressionFX = () => {
      switch (currentExpression) {
        case 'ANGRY':
          return {
            border: 'border-red-500 shadow-[0_0_30px_rgba(239,68,68,0.85)] ring-2 ring-red-400',
            badge: is3DMode ? '🔥 3D ANGRY' : '🔥 2D ANGRY',
            badgeBg: 'bg-gradient-to-r from-red-700 to-rose-600 text-white font-bold',
            anim: 'animate-pulse scale-102',
            icon: '💢',
            auraColor: 'from-red-600/35 via-orange-600/20 to-transparent',
          };
        case 'NERVOUS':
          return {
            border: 'border-cyan-400 shadow-[0_0_25px_rgba(34,211,238,0.75)] ring-2 ring-cyan-300',
            badge: is3DMode ? '💧 3D NERVOUS' : '💧 2D NERVOUS',
            badgeBg: 'bg-gradient-to-r from-cyan-700 to-sky-600 text-white font-bold',
            anim: '',
            icon: '💧',
            auraColor: 'from-cyan-600/25 via-blue-600/15 to-transparent',
          };
        case 'SURPRISED':
          return {
            border: 'border-amber-400 shadow-[0_0_35px_rgba(251,191,36,0.9)] ring-2 ring-amber-300',
            badge: is3DMode ? '❗ 3D SHOCKED' : '❗ 2D SURPRISED',
            badgeBg: 'bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 font-bold',
            anim: 'animate-bounce',
            icon: '❗',
            auraColor: 'from-amber-500/35 via-yellow-500/20 to-transparent',
          };
        case 'HAPPY':
          return {
            border: 'border-emerald-400 shadow-[0_0_28px_rgba(52,211,153,0.8)] ring-2 ring-emerald-300',
            badge: is3DMode ? '✨ 3D PLEASED' : '✨ 2D HAPPY',
            badgeBg: 'bg-gradient-to-r from-emerald-600 to-teal-500 text-white font-bold',
            anim: '',
            icon: '✨',
            auraColor: 'from-emerald-500/30 via-teal-500/15 to-transparent',
          };
        case 'DETERMINED':
          return {
            border: 'border-yellow-400 shadow-[0_0_35px_rgba(250,204,21,0.9)] ring-2 ring-yellow-300',
            badge: is3DMode ? '⚡ 3D RESOLVED' : '⚡ 2D RESOLVED',
            badgeBg: 'bg-gradient-to-r from-amber-600 to-yellow-500 text-slate-950 font-bold',
            anim: 'scale-102',
            icon: '⚡',
            auraColor: 'from-amber-400/35 via-yellow-400/20 to-transparent',
          };
        case 'FRUSTRATED':
          return {
            border: 'border-rose-600 shadow-[0_0_30px_rgba(225,29,72,0.85)] ring-2 ring-rose-500',
            badge: is3DMode ? '🗯️ 3D FRUSTRATED' : '🗯️ 2D FRUSTRATED',
            badgeBg: 'bg-gradient-to-r from-rose-800 to-red-600 text-white font-bold',
            anim: 'animate-shake',
            icon: '🗯️',
            auraColor: 'from-rose-600/30 via-red-600/20 to-transparent',
          };
        case 'CONFUSED':
          return {
            border: 'border-purple-400 shadow-[0_0_28px_rgba(192,132,252,0.8)] ring-2 ring-purple-300',
            badge: is3DMode ? '❓ 3D CONFUSED' : '❓ 2D CONFUSED',
            badgeBg: 'bg-gradient-to-r from-purple-700 to-indigo-600 text-white font-bold',
            anim: '',
            icon: '❓',
            auraColor: 'from-purple-600/30 via-indigo-600/15 to-transparent',
          };
        case 'SAD':
          return {
            border: 'border-blue-600 shadow-[0_0_28px_rgba(37,99,235,0.8)] ring-2 ring-blue-500',
            badge: is3DMode ? '😢 3D SORROWFUL' : '😢 2D SAD',
            badgeBg: 'bg-gradient-to-r from-blue-800 to-indigo-700 text-white font-bold',
            anim: '',
            icon: '😢',
            auraColor: 'from-blue-600/35 via-indigo-700/20 to-transparent',
          };
        case 'SUSPICIOUS':
          return {
            border: 'border-orange-500 shadow-[0_0_28px_rgba(249,115,22,0.85)] ring-2 ring-orange-400',
            badge: is3DMode ? '👁️ 3D SUSPICIOUS' : '👁️ 2D SUSPECTING',
            badgeBg: 'bg-gradient-to-r from-orange-700 to-amber-600 text-white font-bold',
            anim: 'scale-102',
            icon: '👁️',
            auraColor: 'from-orange-600/35 via-amber-600/20 to-transparent',
          };
        case 'EMBARRASSED':
          return {
            border: 'border-pink-500 shadow-[0_0_28px_rgba(236,72,153,0.8)] ring-2 ring-pink-400',
            badge: is3DMode ? '😳 3D FLUSTERED' : '😳 2D BLUSH',
            badgeBg: 'bg-gradient-to-r from-pink-700 to-rose-600 text-white font-bold',
            anim: 'animate-shake',
            icon: '😳',
            auraColor: 'from-pink-600/35 via-rose-500/20 to-transparent',
          };
        case 'SCARED':
          return {
            border: 'border-violet-500 shadow-[0_0_32px_rgba(139,92,246,0.9)] ring-2 ring-violet-400',
            badge: is3DMode ? '😱 3D TERRIFIED' : '😱 2D SHIVER',
            badgeBg: 'bg-gradient-to-r from-violet-800 to-purple-700 text-white font-bold',
            anim: 'animate-pulse',
            icon: '😱',
            auraColor: 'from-violet-600/40 via-purple-700/25 to-transparent',
          };
        default:
          return {
            border: 'border-blue-400 shadow-[0_0_20px_rgba(59,130,246,0.6)] ring-1 ring-blue-400/50',
            badge: is3DMode ? '🌟 3D CALM' : '🌟 2D CALM',
            badgeBg: 'bg-gradient-to-r from-blue-700 to-indigo-600 text-white font-bold',
            anim: '',
            icon: null,
            auraColor: 'from-blue-600/20 via-sky-600/10 to-transparent',
          };
      }
    };

    const fx = getExpressionFX();

    return (
      <div className="flex flex-col items-center gap-2 shrink-0 group">
        {/* 3D Perspective Container */}
        <div className="relative">
          {/* Volumetric Radial Aura Glow */}
          <div
            className={`absolute -inset-2 bg-gradient-to-br ${fx.auraColor} rounded-2xl blur-lg transition-all duration-500 pointer-events-none`}
          />

          {/* 3D Card Frame */}
          <div
            className={`relative w-28 h-32 md:w-36 md:h-40 rounded-2xl overflow-hidden border-3 bg-slate-950 transition-all duration-300 transform perspective-1000 ${
              is3DMode ? 'rotate-y-2 hover:rotate-y-0 hover:scale-105' : ''
            } ${fx.border} ${fx.anim} flex items-center justify-center shadow-2xl`}
          >
            <img
              src={imgSrc}
              alt={dialogue.speaker}
              className={`w-full h-full object-cover transition-transform duration-500 ${
                is3DMode ? 'scale-105 group-hover:scale-110' : ''
              }`}
              onError={(e) => {
                (e.currentTarget as HTMLElement).style.display = 'none';
              }}
            />

            {/* 3D Glass Light Sheen Highlight */}
            {is3DMode && (
              <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
            )}

            {/* 3D Stylized Indicator Tag */}
            {is3DMode && (
              <div className="absolute top-1.5 left-1.5 bg-indigo-600/90 text-white font-pixel text-[8px] px-1.5 py-0.5 rounded shadow flex items-center gap-0.5 backdrop-blur-xs">
                <span>🎥</span>
                <span>3D</span>
              </div>
            )}

            {/* Floating 3D Emotion Icon */}
            {fx.icon && (
              <div className="absolute top-1.5 right-1.5 text-xl animate-bounce pointer-events-none drop-shadow-md">
                {fx.icon}
              </div>
            )}

            {dialogue.portrait === 'protagonist_bandage' && (
              <div className="absolute bottom-1.5 left-1.5 bg-red-600/90 text-white text-[9px] font-pixel px-1.5 py-0.5 rounded shadow">
                INJURED
              </div>
            )}
          </div>
        </div>

        {/* Emotion Badge with 3D Depth */}
        <span className={`text-[9px] font-pixel px-2.5 py-0.5 rounded-full shadow-md tracking-wider border border-white/20 ${fx.badgeBg}`}>
          {fx.badge}
        </span>
      </div>
    );
  };

  return (
    <div className="relative w-full max-w-4xl mx-auto bg-slate-950/95 border-4 border-blue-500 rounded-xl shadow-[0_0_40px_rgba(59,130,246,0.35)] backdrop-blur-md overflow-hidden font-sans select-none animate-fade-in">
      {/* Speaker Name Header (Matches DIALOGUE panel in uploaded image) */}
      <div className="bg-gradient-to-r from-blue-950 via-slate-900 to-slate-950 px-5 py-2 border-b-2 border-blue-500/80 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-sky-400 animate-ping"></span>
          <span className="font-pixel text-xs text-sky-200 tracking-wider">
            {dialogue.speaker}
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="text-[10px] font-mono text-slate-400">
            Expression: <strong className="text-sky-300">{currentExpression}</strong>
          </span>

          {/* 3D Animation Mode Toggle */}
          <button
            onClick={handleToggle}
            className={`px-2 py-0.5 rounded text-[9px] font-pixel cursor-pointer border transition-all ${
              is3DMode
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400 font-bold shadow'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-400 border-slate-700'
            }`}
            title="Toggle between 3D Volumetric Cinematic Animation & 2D Classic"
          >
            {is3DMode ? '🎥 3D ANIMATION ON' : '🖼️ 2D MODE'}
          </button>
        </div>
      </div>

      <div className="p-4 md:p-5 flex flex-col md:flex-row gap-5 items-start">
        {/* Character Portrait with Expression System */}
        {renderPortrait()}

        {/* Text and Choices */}
        <div className="flex-1 flex flex-col justify-between w-full">
          <div className="min-h-[58px] text-sm md:text-base text-slate-100 font-medium leading-relaxed font-sans bg-slate-900/60 p-3.5 rounded-lg border border-slate-800 shadow-inner">
            {displayedText}
            {isTyping && <span className="inline-block w-2 h-4 bg-sky-400 ml-1 animate-pulse" />}
          </div>

          {/* Feedback/Consequence Warning */}
          {warningMessage && (
            <div className="mt-2.5 bg-red-950/90 border border-red-500 text-red-200 text-xs px-3.5 py-2 rounded-lg font-mono animate-shake">
              ⚠️ {warningMessage}
            </div>
          )}

          {/* Choices Options List with glowing blue highlights matching the picture */}
          {dialogue.choices && dialogue.choices.length > 0 && (
            <div className="mt-3.5 grid grid-cols-1 gap-2.5">
              {dialogue.choices.map((choice, idx) => (
                <button
                  key={choice.id}
                  onClick={() => handleChoice(choice, idx)}
                  className={`px-4 py-2.5 rounded-lg text-left text-xs md:text-sm font-sans transition-all border-2 flex items-center justify-between cursor-pointer ${
                    selectedIdx === idx
                      ? choice.isCorrect
                        ? 'bg-blue-600/90 border-blue-400 text-white shadow-lg ring-2 ring-blue-400/50'
                        : 'bg-red-950/90 border-red-500 text-red-200'
                      : 'bg-slate-900/90 hover:bg-blue-950/80 border-slate-700 hover:border-blue-400 text-slate-200 shadow-sm'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-5 h-5 rounded bg-blue-950 border border-blue-400 text-sky-300 font-pixel text-[10px] flex items-center justify-center shrink-0">
                      {choice.id}
                    </span>
                    <span className="font-medium">{choice.text}</span>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* If no choices, show press space to continue */}
          {(!dialogue.choices || dialogue.choices.length === 0) && (
            <div className="mt-3 text-right">
              <button
                onClick={onContinue}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-pixel text-xs border border-blue-300 cursor-pointer shadow-lg active:scale-95 transition-all"
              >
                CONTINUE [SPACE] ▶
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};


