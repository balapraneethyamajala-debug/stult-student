import React, { useState, useRef, useEffect } from 'react';
import { PlayerStats, SquadMember } from '../types/game';
import { sounds, soundFX } from '../utils/audio';
import { GAME_ASSETS, getCharacterPortrait } from '../assets/gameAssets';
import { INITIAL_SQUAD_MEMBERS } from '../data/squadData';

interface GymViewProps {
  playerStats: PlayerStats;
  playerSquad?: SquadMember[];
  onUpdateStats: (updates: Partial<PlayerStats>) => void;
  onClose: () => void;
  is3DMode?: boolean;
  onToggle3DMode?: () => void;
}

export interface GymMove {
  id: string;
  name: string;
  icon: string;
  spCost: number;
  damage: number;
  description: string;
  trainerTip: string;
  type: 'punch' | 'kick' | 'special';
  unlockedByDefault?: boolean;
}

export const GYM_MOVES: GymMove[] = [
  {
    id: 'iron_jab',
    name: 'Iron Jab',
    icon: '🥊',
    spCost: 0,
    damage: 28,
    description: 'Lightning-fast straight lead punch. High precision, zero SP cost, generates combo energy.',
    trainerTip: 'Snap the hip forward and recoil instantly! Keep your guard tight!',
    type: 'punch',
    unlockedByDefault: true,
  },
  {
    id: 'crescent_kick',
    name: 'Crescent Kick',
    icon: '🥋',
    spCost: 10,
    damage: 42,
    description: 'High-arching circular crescent kick. Bypasses opponent guard.',
    trainerTip: 'Pivot on the ball of your plant foot to generate centrifugal momentum!',
    type: 'kick',
    unlockedByDefault: true,
  },
  {
    id: 'dragon_uppercut',
    name: 'Dragon Uppercut',
    icon: '🐉',
    spCost: 20,
    damage: 58,
    description: 'Devastating vertical fist drive. Launches targets airborne with extreme kinetic power.',
    trainerTip: 'Drive upward from your calves through your core! Explode like a coiled spring!',
    type: 'special',
  },
  {
    id: 'counter_hook',
    name: 'Counter Hook',
    icon: '⚡',
    spCost: 15,
    damage: 50,
    description: 'Sharp slip-and-counter strike. Capitalizes on opponent overextension for high critical chance.',
    trainerTip: 'Weave under their lead punch and crack them while their weight is committed!',
    type: 'punch',
  },
  {
    id: 'focus_breaker',
    name: 'Focus Breaker',
    icon: '💥',
    spCost: 25,
    damage: 64,
    description: 'Armor-piercing double palm strike. Shatters delinquent defense and stuns target.',
    trainerTip: 'Channel all your breath on impact! Push straight through their center of gravity!',
    type: 'special',
  },
  {
    id: 'whirlwind_strike',
    name: 'Whirlwind Strike',
    icon: '🌪️',
    spCost: 35,
    damage: 78,
    description: 'Masterclass multi-rotation spinning tornado kick. Ren\'s ultimate gym technique.',
    trainerTip: 'Complete mastery of speed, balance, and impact! Unstoppable against rival bosses!',
    type: 'special',
  },
];

export const GymView: React.FC<GymViewProps> = ({
  playerStats,
  playerSquad = INITIAL_SQUAD_MEMBERS,
  onUpdateStats,
  onClose,
  is3DMode = true,
  onToggle3DMode,
}) => {
  const [activeTab, setActiveTab] = useState<'BAG' | 'TRAINER' | 'SPARRING'>('BAG');
  const [feedback, setFeedback] = useState<string>(
    'Welcome to the Sunrise High Conditioning Gym! Practice strikes on the heavy bag, learn moves from Trainer Yamada, or spar with your squad!'
  );

  // Unlocked moves
  const [unlockedMoves, setUnlockedMoves] = useState<string[]>(() => {
    const fromStats = playerStats.unlockedGymMoves || [];
    const defaults = ['iron_jab', 'crescent_kick'];
    return Array.from(new Set([...defaults, ...fromStats]));
  });

  // Punching Bag Physics State
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const bagStateRef = useRef({
    angle: 0,
    angularVelocity: 0,
    bagY: 150,
    vy: 0,
    isFallen: false,
    sparks: [] as { x: number; y: number; vx: number; vy: number; color: string; alpha: number }[],
    dust: [] as { x: number; y: number; r: number; alpha: number }[],
    combo: 0,
    shake: 0,
  });

  const [comboCount, setComboCount] = useState(0);
  const [isBagFallen, setIsBagFallen] = useState(false);

  // Trainer Tab Move Demonstration State (Solves the black screen bug completely!)
  const trainerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [selectedMoveToLearn, setSelectedMoveToLearn] = useState<GymMove>(GYM_MOVES[2]);
  const [demoAction, setDemoAction] = useState<string>('idle');
  const [demoBanner, setDemoBanner] = useState<string | null>(null);

  // Squad Sparring State with Pictures
  const [selectedSparOpponent, setSelectedSparOpponent] = useState<SquadMember>(playerSquad[1] || INITIAL_SQUAD_MEMBERS[1]);
  const [sparRound, setSparRound] = useState(1);
  const [sparringInProgress, setSparringInProgress] = useState(false);
  const [sparPlayerHp, setSparPlayerHp] = useState(playerStats.maxHp);
  const [sparOpponentHp, setSparOpponentHp] = useState(120);
  const [sparOpponentMaxHp, setSparOpponentMaxHp] = useState(120);
  const [sparPlayerAction, setSparPlayerAction] = useState<'idle' | 'attack' | 'hurt'>('idle');
  const [sparOpponentAction, setSparOpponentAction] = useState<'idle' | 'attack' | 'hurt'>('idle');
  const [floatingDamage, setFloatingDamage] = useState<{ target: 'player' | 'opponent'; amount: number; isCrit?: boolean } | null>(null);
  const [sparLog, setSparLog] = useState<string[]>([]);
  const [showLevelUpCelebration, setShowLevelUpCelebration] = useState<{
    hpGained: number;
    attackGained: number;
    moveUnlocked?: string;
  } | null>(null);

  // Dedicated Move Learning Dojo Cutscene (Guarantees vibrant animation & zero black screens!)
  const [learningMoveModal, setLearningMoveModal] = useState<{
    move: GymMove;
    phase: 'intro' | 'strike' | 'mastered';
  } | null>(null);

  // 1. PUNCHING BAG CANVAS ANIMATION LOOP (Re-runs reliably whenever activeTab === 'BAG')
  useEffect(() => {
    if (activeTab !== 'BAG') return;
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const render = () => {
      tick++;
      const bs = bagStateRef.current;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Polished wooden dojo floor
      const woodGrad = ctx.createLinearGradient(0, 240, 0, 360);
      woodGrad.addColorStop(0, '#78350f');
      woodGrad.addColorStop(0.5, '#92400e');
      woodGrad.addColorStop(1, '#451a03');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(0, 240, canvas.width, 120);

      // Floor plank lines
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.25)';
      ctx.lineWidth = 1.5;
      for (let y = 255; y <= 360; y += 22) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
      }

      // Gym Wall & Motivational Dojo Background
      const wallGrad = ctx.createLinearGradient(0, 0, 0, 240);
      wallGrad.addColorStop(0, '#1e293b');
      wallGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = wallGrad;
      ctx.fillRect(0, 0, canvas.width, 240);

      // Steel Ceiling Beam & Mount
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, canvas.width, 24);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(270, 24, 60, 10);
      // Heavy Steel Ring
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(300, 38, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Ceiling hook status
      if (bs.isFallen) {
        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(300, 46);
        ctx.lineTo(298, 62);
        ctx.lineTo(303, 68);
        ctx.stroke();

        if (tick % 20 < 10) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(303, 70, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Physics integration for Bag
      if (!bs.isFallen) {
        const damping = 0.985;
        const gravity = 0.04;
        bs.angularVelocity += -gravity * Math.sin(bs.angle);
        bs.angularVelocity *= damping;
        bs.angle += bs.angularVelocity;

        const chainTopX = 300;
        const chainTopY = 46;
        const bagTopX = chainTopX + Math.sin(bs.angle) * 70;
        const bagTopY = chainTopY + Math.cos(bs.angle) * 70;

        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(chainTopX, chainTopY);
        ctx.lineTo(bagTopX, bagTopY);
        ctx.stroke();

        for (let i = 0; i < 5; i++) {
          const tPos = i / 5;
          const cx = chainTopX + (bagTopX - chainTopX) * tPos;
          const cy = chainTopY + (bagTopY - chainTopY) * tPos;
          ctx.fillStyle = '#e2e8f0';
          ctx.fillRect(cx - 3, cy - 2, 6, 4);
        }

        // Shadow on floor
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.ellipse(300 + Math.sin(bs.angle) * 60, 315, 28, 8, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(bagTopX, bagTopY);
        ctx.rotate(bs.angle);

        // Heavy Canvas Red Punching Bag Body
        const bagGrad = ctx.createLinearGradient(-24, 0, 24, 0);
        bagGrad.addColorStop(0, '#991b1b');
        bagGrad.addColorStop(0.3, '#dc2626');
        bagGrad.addColorStop(0.8, '#ef4444');
        bagGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = bagGrad;
        ctx.beginPath();
        ctx.roundRect(-24, 0, 48, 120, 16);
        ctx.fill();

        // Reinforcement Straps
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-24, 18, 48, 8);
        ctx.fillRect(-24, 60, 48, 8);
        ctx.fillRect(-24, 98, 48, 8);

        // White Target Crosshair
        ctx.strokeStyle = '#f8fafc';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 64, 12, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-16, 64);
        ctx.lineTo(16, 64);
        ctx.moveTo(0, 48);
        ctx.lineTo(0, 80);
        ctx.stroke();

        ctx.fillStyle = '#fde047';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('SUNRISE GYM', 0, 34);

        ctx.restore();
      } else {
        // --- BAG FALLEN ON FLOOR (CRITICAL HIT COLLAPSE ANIMATION) ---
        bs.vy += 0.8;
        bs.bagY = Math.min(270, bs.bagY + bs.vy);

        if (bs.bagY >= 270 && bs.vy > 1) {
          bs.vy = -bs.vy * 0.35;
          sounds.playHit();
          for (let d = 0; d < 8; d++) {
            bs.dust.push({
              x: 300 + (Math.random() - 0.5) * 60,
              y: 295,
              r: 10 + Math.random() * 15,
              alpha: 0.8,
            });
          }
        }

        ctx.save();
        ctx.translate(300, bs.bagY);
        ctx.rotate(0.45);

        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, 35, 60, 12, 0, 0, Math.PI * 2);
        ctx.fill();

        const bagGrad = ctx.createLinearGradient(-50, 0, 50, 0);
        bagGrad.addColorStop(0, '#991b1b');
        bagGrad.addColorStop(0.5, '#dc2626');
        bagGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = bagGrad;
        ctx.beginPath();
        ctx.roundRect(-55, -20, 110, 40, 12);
        ctx.fill();

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-55, 0);
        ctx.lineTo(-65, -6);
        ctx.lineTo(-68, -2);
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-35, -20, 8, 40);
        ctx.fillRect(0, -20, 8, 40);
        ctx.fillRect(30, -20, 8, 40);

        ctx.restore();
      }

      // Spark Particles
      if (bs.sparks.length > 0) {
        bs.sparks.forEach((sp) => {
          sp.x += sp.vx;
          sp.y += sp.vy;
          sp.alpha *= 0.92;
          ctx.fillStyle = sp.color;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 2.5, 0, Math.PI * 2);
          ctx.fill();
        });
        bs.sparks = bs.sparks.filter((sp) => sp.alpha > 0.05);
      }

      // Dust Clouds
      if (bs.dust.length > 0) {
        bs.dust.forEach((d) => {
          d.r += 1.2;
          d.alpha *= 0.9;
          ctx.fillStyle = `rgba(254, 240, 138, ${d.alpha * 0.4})`;
          ctx.beginPath();
          ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          ctx.fill();
        });
        bs.dust = bs.dust.filter((d) => d.alpha > 0.05);
      }

      // Fighter Ren
      drawGymRenFighter(ctx, 160, 220, tick);

      // Trainer Yamada
      drawTrainerYamada(ctx, 440, 215, tick);

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, [activeTab]);

  // 2. TRAINER DEMO CANVAS ANIMATION LOOP (Shows animated technique whenever in Trainer tab!)
  useEffect(() => {
    if (activeTab !== 'TRAINER') return;
    let animId: number;
    const canvas = trainerCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const renderDemo = () => {
      tick++;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Dojo Arena Background
      const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
      bg.addColorStop(0, '#0f172a');
      bg.addColorStop(0.7, '#1e1b4b');
      bg.addColorStop(1, '#451a03');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Arena Circle
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(canvas.width / 2, 175, 160, 45, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Draw Trainer Yamada observing
      drawTrainerYamada(ctx, 380, 130, tick);

      // Draw Ren performing animated technique
      const renX = 180 + (demoAction !== 'idle' ? Math.sin(tick * 0.2) * 15 : 0);
      const renY = 130 - (demoAction === 'jump' ? Math.abs(Math.sin(tick * 0.15)) * 30 : 0);
      drawGymRenFighter(ctx, renX, renY, tick);

      // Special visual effects according to selected move
      if (demoAction !== 'idle') {
        if (selectedMoveToLearn.id === 'dragon_uppercut') {
          // Dragon flame aura
          for (let i = 0; i < 6; i++) {
            const fxX = renX + 15 + (Math.random() - 0.5) * 20;
            const fxY = renY + 10 - i * 8 - (tick % 20);
            ctx.fillStyle = ['#fbbf24', '#f97316', '#ef4444'][i % 3];
            ctx.beginPath();
            ctx.arc(fxX, fxY, 4 + Math.random() * 4, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (selectedMoveToLearn.id === 'whirlwind_strike') {
          // Whirlwind cyclone rings
          ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.arc(renX + 10, renY + 20, 20 + (tick % 15) * 2, 0, Math.PI * 2);
          ctx.stroke();
        } else if (selectedMoveToLearn.id === 'focus_breaker') {
          // Impact shockwave ring
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(renX + 25, renY + 25, (tick % 25) * 2, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      animId = requestAnimationFrame(renderDemo);
    };

    animId = requestAnimationFrame(renderDemo);
    return () => cancelAnimationFrame(animId);
  }, [activeTab, selectedMoveToLearn, demoAction]);

  // Striking the Punching Bag
  const handleStrikeBag = (moveId: string, forceCritical: boolean = false) => {
    const bs = bagStateRef.current;
    if (bs.isFallen) {
      sounds.playBuzzer();
      setFeedback('⚠️ The bag has fallen from the ceiling hook! Click [REHANG BAG] to resume training!');
      return;
    }

    const move = GYM_MOVES.find((m) => m.id === moveId) || GYM_MOVES[0];
    const isCritical = forceCritical || Math.random() < 0.22 || bs.combo >= 8;

    soundFX.playPunch('windup');

    setTimeout(() => {
      soundFX.playPunch('impact');

      if (isCritical) {
        bs.isFallen = true;
        bs.vy = 2.5;
        setIsBagFallen(true);
        sounds.playSuccess();

        for (let i = 0; i < 24; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 3 + Math.random() * 5;
          bs.sparks.push({
            x: 300,
            y: 46,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd,
            color: ['#fbbf24', '#f59e0b', '#ffffff', '#ef4444'][Math.floor(Math.random() * 4)],
            alpha: 1,
          });
        }

        const newCombo = bs.combo + 1;
        bs.combo = newCombo;
        setComboCount(newCombo);

        setFeedback(
          `💥 CRITICAL HIT! ${move.name.toUpperCase()} DELIVERED ${move.damage * 2} DAMAGE! The steel hook snapped and the heavy punching bag crashed to the dojo floor!`
        );
      } else {
        const swingPower = move.damage / 35;
        bs.angularVelocity += swingPower * 0.16;

        for (let i = 0; i < 10; i++) {
          const ang = (Math.random() - 0.5) * 2;
          bs.sparks.push({
            x: 300,
            y: 160,
            vx: Math.cos(ang) * 4,
            vy: -1 - Math.random() * 3,
            color: '#fef08a',
            alpha: 1,
          });
        }

        const newCombo = bs.combo + 1;
        bs.combo = newCombo;
        setComboCount(newCombo);

        setFeedback(
          `🥊 ${move.name}! Impact registered: ${move.damage} DMG! (Combo: x${newCombo}) - Trainer Yamada: "${move.trainerTip}"`
        );
      }
    }, 120);
  };

  const handleRehangBag = () => {
    const bs = bagStateRef.current;
    bs.isFallen = false;
    bs.bagY = 150;
    bs.vy = 0;
    bs.angle = 0;
    bs.angularVelocity = 0;
    setIsBagFallen(false);
    sounds.playSelect();
    setFeedback('🔗 Heavy bag re-secured to the reinforced ceiling chain hook! Ready for strikes!');
  };

  // Learn a move from Trainer Yamada with Live Animated Dojo Cutscene (No Black Screen!)
  const handleLearnMove = (move: GymMove) => {
    setSelectedMoveToLearn(move);
    setDemoAction('jump');
    setDemoBanner(`🥋 TECHNIQUE UNLOCKED: ${move.name.toUpperCase()}!`);
    sounds.playSelect();
    soundFX.playPunch('windup');

    // Trigger full animated dojo cutscene modal with character portraits & training animation
    setLearningMoveModal({ move, phase: 'intro' });

    setTimeout(() => {
      soundFX.playPunch('impact');
      setLearningMoveModal((prev) => (prev ? { ...prev, phase: 'strike' } : null));

      setTimeout(() => {
        sounds.playSuccess();
        setLearningMoveModal((prev) => (prev ? { ...prev, phase: 'mastered' } : null));
      }, 800);
    }, 700);

    if (unlockedMoves.includes(move.id)) {
      setFeedback(`Technique Demonstration: ${move.name}! Mastered and equipped for battles!`);
      return;
    }

    const updated = [...unlockedMoves, move.id];
    setUnlockedMoves(updated);

    onUpdateStats({
      unlockedGymMoves: updated,
      attackPower: (playerStats.attackPower || 30) + 8,
    });

    setFeedback(
      `🌟 TECHNIQUE MASTERED: ${move.name}! Trainer Yamada stamped your martial arts scroll. Attack Power +8! Equippable in battles!`
    );
  };

  // Start Squad Trial Sparring Match with Pictures
  const handleStartSparring = (opponent: SquadMember) => {
    setSelectedSparOpponent(opponent);
    setSparringInProgress(true);
    setSparPlayerHp(playerStats.maxHp);
    const oppHp = 100 + sparRound * 25;
    setSparOpponentHp(oppHp);
    setSparOpponentMaxHp(oppHp);
    setSparPlayerAction('idle');
    setSparOpponentAction('idle');
    setFloatingDamage(null);
    setSparLog([
      `🥊 TRIAL SPARRING ROUND ${sparRound}: Ren faces teammate ${opponent.name}.`,
      `Trainer Yamada: "Show your squad the fruits of your training! Fists up!"`,
    ]);
    sounds.playSelect();
  };

  // Player action in Sparring with Character Pictures & Animations
  const handleSparAction = (move: GymMove) => {
    if (!sparringInProgress || sparPlayerHp <= 0 || sparOpponentHp <= 0) return;

    setSparPlayerAction('attack');
    soundFX.playPunch('windup');

    setTimeout(() => {
      soundFX.playPunch('impact');
      setSparPlayerAction('idle');
      setSparOpponentAction('hurt');

      const isCrit = Math.random() < 0.35;
      const baseAtk = playerStats.attackPower || 30;
      const dmg = Math.floor(move.damage + (baseAtk - 30) * 0.45 + (isCrit ? 16 : 0));
      const nextOppHp = Math.max(0, sparOpponentHp - dmg);
      setSparOpponentHp(nextOppHp);

      setFloatingDamage({ target: 'opponent', amount: dmg, isCrit });
      const logEntry = `🥋 Ren struck ${selectedSparOpponent.name} with ${move.name} for ${dmg} DMG!${isCrit ? ' (CRITICAL!)' : ''}`;

      setTimeout(() => {
        setSparOpponentAction('idle');
        setFloatingDamage(null);
      }, 550);

      if (nextOppHp <= 0) {
        // Victory in Sparring Round!
        sounds.playSuccess();
        setSparringInProgress(false);
        setSparLog((prev) => [
          logEntry,
          `🏆 VICTORY! Ren mastered Trial Sparring Round ${sparRound} against ${selectedSparOpponent.name}!`,
          ...prev,
        ]);

        const nextMaxHp = playerStats.maxHp + 20;
        const nextAtk = (playerStats.attackPower || 30) + 10;

        const lockedMoves = GYM_MOVES.filter((m) => !unlockedMoves.includes(m.id));
        let newlyUnlocked = '';
        let updatedMoves = [...unlockedMoves];
        if (lockedMoves.length > 0) {
          newlyUnlocked = lockedMoves[0].name;
          updatedMoves.push(lockedMoves[0].id);
          setUnlockedMoves(updatedMoves);
        }

        onUpdateStats({
          maxHp: nextMaxHp,
          hp: nextMaxHp,
          attackPower: nextAtk,
          unlockedGymMoves: updatedMoves,
        });

        setShowLevelUpCelebration({
          hpGained: 20,
          attackGained: 10,
          moveUnlocked: newlyUnlocked,
        });
        setSparRound((r) => r + 1);
        return;
      }

      // Teammate Counter Attack
      setTimeout(() => {
        setSparOpponentAction('attack');
        sounds.playWhoosh();

        setTimeout(() => {
          sounds.playHit();
          setSparOpponentAction('idle');
          setSparPlayerAction('hurt');

          const oppDmg = Math.floor(18 + Math.random() * 12);
          const nextPlayerHp = Math.max(0, sparPlayerHp - oppDmg);
          setSparPlayerHp(nextPlayerHp);
          setFloatingDamage({ target: 'player', amount: oppDmg });

          const oppLog = `💥 ${selectedSparOpponent.name} executed ${selectedSparOpponent.specialMove} for ${oppDmg} DMG!`;
          setSparLog((prev) => [oppLog, logEntry, ...prev]);

          setTimeout(() => {
            setSparPlayerAction('idle');
            setFloatingDamage(null);
          }, 550);

          if (nextPlayerHp <= 0) {
            sounds.playBuzzer();
            setSparringInProgress(false);
            setSparLog((prev) => [`⚠️ Sparring concluded. Rest up and try again!`, oppLog, logEntry, ...prev]);
          }
        }, 350);
      }, 550);
    }, 250);
  };

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-950 border-4 border-amber-600 rounded-xl shadow-2xl overflow-hidden font-sans select-none flex flex-col">
      {/* Gym Header */}
      <div className="bg-gradient-to-r from-amber-950 via-slate-900 to-amber-950 border-b-2 border-amber-500 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="text-2xl">🏋️</span>
          <div>
            <h1 className="font-pixel text-sm md:text-base text-amber-200">
              SUNRISE HIGH CONDITIONING & MARTIAL ARTS GYM
            </h1>
            <p className="text-[10px] font-mono text-amber-400/80">
              Trainer Yamada Dojo · Heavy Punching Bag · Squad Sparring Trials
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-slate-900 border border-amber-500/60 rounded px-2.5 py-1 text-center">
            <span className="text-[9px] font-pixel text-amber-400 block">MAX HP</span>
            <span className="text-xs font-mono font-bold text-emerald-400">{playerStats.maxHp} HP</span>
          </div>
          <div className="bg-slate-900 border border-amber-500/60 rounded px-2.5 py-1 text-center">
            <span className="text-[9px] font-pixel text-amber-400 block">ATK POWER</span>
            <span className="text-xs font-mono font-bold text-red-400">{playerStats.attackPower || 30} ATK</span>
          </div>
          {onToggle3DMode && (
            <button
              onClick={() => {
                sounds.playSelect();
                onToggle3DMode();
              }}
              className={`px-2.5 py-1.5 rounded font-pixel text-xs border cursor-pointer transition-all active:scale-95 shadow ${
                is3DMode
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-400 font-bold'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-600'
              }`}
              title="Toggle between 3D Volumetric and 2D Anime character models"
            >
              {is3DMode ? '🎥 3D GYM' : '🖼️ 2D GYM'}
            </button>
          )}

          <button
            onClick={onClose}
            className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-pixel text-xs rounded border border-slate-600 cursor-pointer transition-all"
          >
            ✕ LEAVE GYM
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="bg-slate-900/90 border-b border-slate-800 px-4 py-2 flex items-center gap-2">
        <button
          onClick={() => {
            sounds.playSelect();
            setActiveTab('BAG');
          }}
          className={`px-3 py-1.5 rounded font-pixel text-xs cursor-pointer transition-all ${
            activeTab === 'BAG'
              ? 'bg-amber-600 text-slate-950 font-bold shadow'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          🥊 PUNCHING BAG DOJO
        </button>

        <button
          onClick={() => {
            sounds.playSelect();
            setActiveTab('TRAINER');
          }}
          className={`px-3 py-1.5 rounded font-pixel text-xs cursor-pointer transition-all ${
            activeTab === 'TRAINER'
              ? 'bg-amber-600 text-slate-950 font-bold shadow'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          🥋 TRAINER YAMADA (LEARN MOVES)
        </button>

        <button
          onClick={() => {
            sounds.playSelect();
            setActiveTab('SPARRING');
          }}
          className={`px-3 py-1.5 rounded font-pixel text-xs cursor-pointer transition-all ${
            activeTab === 'SPARRING'
              ? 'bg-amber-600 text-slate-950 font-bold shadow'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
          }`}
        >
          ⚔️ SQUAD TRIAL SPARRING (+HP & +ATK)
        </button>
      </div>

      {/* Feedback & Trainer Commentary */}
      <div className="bg-slate-900/80 px-4 py-2 border-b border-slate-800 text-xs font-mono text-amber-200 flex items-center justify-between">
        <span className="truncate">{feedback}</span>
        {activeTab === 'BAG' && (
          <span className="text-[10px] font-pixel text-sky-400 shrink-0 ml-2">
            COMBO: x{comboCount} {comboCount >= 8 ? '🔥 CRITICAL READY!' : ''}
          </span>
        )}
      </div>

      {/* Main Content Area */}
      <div className="p-4 flex-1">
        {/* Tab 1: PUNCHING BAG DOJO */}
        {activeTab === 'BAG' && (
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 bg-slate-950 border-2 border-slate-700 rounded-lg overflow-hidden flex flex-col items-center justify-center p-2 relative shadow-inner">
              <canvas
                ref={canvasRef}
                width={600}
                height={340}
                className="w-full max-w-[600px] h-auto rounded bg-slate-950 shadow-md"
              />

              {isBagFallen && (
                <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center animate-fade-in">
                  <span className="text-3xl mb-1">💥</span>
                  <h3 className="text-amber-400 font-pixel text-sm font-bold mb-1">
                    CRITICAL HIT! CHAIN HOOK BROKEN!
                  </h3>
                  <p className="text-slate-300 text-xs font-mono max-w-sm mb-3">
                    Your immense striking power tore the heavy bag clean off the reinforced ceiling hook!
                  </p>
                  <button
                    onClick={handleRehangBag}
                    className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs font-bold rounded cursor-pointer shadow-lg active:scale-95 transition-all"
                  >
                    🔗 RE-HOOK HEAVY BAG & CONTINUE
                  </button>
                </div>
              )}
            </div>

            <div className="w-full md:w-80 bg-slate-900 border border-slate-700 rounded-lg p-3 flex flex-col justify-between">
              <div>
                <h3 className="font-pixel text-xs text-amber-300 mb-2 flex items-center justify-between">
                  <span>EXERCISE STRIKES:</span>
                  <span className="text-[9px] font-mono text-slate-400">
                    {unlockedMoves.length}/{GYM_MOVES.length} MOVES
                  </span>
                </h3>

                <div className="flex flex-col gap-1.5">
                  {GYM_MOVES.filter((m) => unlockedMoves.includes(m.id)).map((move) => (
                    <button
                      key={move.id}
                      onClick={() => handleStrikeBag(move.id)}
                      disabled={isBagFallen}
                      className="p-2 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 hover:border-amber-400 text-left transition-all cursor-pointer flex items-center justify-between disabled:opacity-40"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-base">{move.icon}</span>
                        <div>
                          <span className="font-pixel text-xs text-slate-100 block">{move.name}</span>
                          <span className="text-[9px] font-mono text-slate-400">{move.description.substring(0, 32)}...</span>
                        </div>
                      </div>
                      <span className="font-pixel text-[10px] text-amber-400">{move.damage} DMG</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-3 pt-3 border-t border-slate-800 flex flex-col gap-2">
                <button
                  onClick={() => handleStrikeBag(unlockedMoves[unlockedMoves.length - 1] || 'iron_jab', true)}
                  disabled={isBagFallen}
                  className="w-full py-2.5 px-3 bg-gradient-to-r from-red-700 to-amber-600 hover:from-red-600 hover:to-amber-500 text-white font-pixel text-xs rounded-lg border border-amber-300 shadow-md cursor-pointer active:scale-95 transition-all flex items-center justify-center gap-2"
                >
                  <span>💥 CRITICAL HOOK FINISHER</span>
                  <span className="text-[9px] font-mono opacity-80">(Break Hook!)</span>
                </button>

                {isBagFallen && (
                  <button
                    onClick={handleRehangBag}
                    className="w-full py-2 bg-emerald-700 hover:bg-emerald-600 text-white font-pixel text-xs rounded border border-emerald-400 cursor-pointer transition-all"
                  >
                    🔗 RE-HOOK BAG
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: TRAINER YAMADA DOJO (ANIMATED TECHNIQUE DEMONSTRATION) */}
        {activeTab === 'TRAINER' && (
          <div className="flex flex-col gap-4">
            {/* Trainer Yamada Header Profile Banner */}
            <div className="bg-gradient-to-r from-amber-950/80 via-slate-900 to-amber-950/80 border-2 border-amber-500/80 rounded-xl p-3 flex items-center gap-4 shadow-lg">
              <div className="relative w-16 h-16 rounded-xl overflow-hidden border-2 border-amber-400 bg-slate-950 shadow shrink-0">
                <img
                  src={GAME_ASSETS.trainerPortrait}
                  alt="Trainer Yamada"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="font-pixel text-sm text-amber-300 font-bold">TRAINER YAMADA</h3>
                  <span className="text-[9px] font-pixel bg-amber-500/20 text-amber-300 px-2 py-0.5 rounded border border-amber-500/40">MARTIAL ARTS SENSEI</span>
                </div>
                <p className="text-xs font-mono text-slate-300 mt-0.5">
                  "Physical strength is forged through repetition! Click [LEARN] on any technique below to start your training drill! Each mastered technique permanently boosts your Attack Power!"
                </p>
              </div>
            </div>

            {/* Live Animated Technique Demonstration Arena (No Black Screen!) */}
            <div className="bg-slate-950 border-2 border-amber-500/80 rounded-lg p-3 relative flex flex-col items-center justify-center">
              <canvas
                ref={trainerCanvasRef}
                width={600}
                height={220}
                className="w-full max-w-[600px] h-auto rounded bg-slate-950 shadow-md"
              />

              {demoBanner && (
                <div className="absolute top-4 bg-amber-500 text-slate-950 font-pixel text-xs px-4 py-1.5 rounded-full font-bold shadow-lg animate-bounce">
                  {demoBanner}
                </div>
              )}

              <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-xs font-mono text-amber-300 bg-slate-900/80 px-3 py-1.5 rounded border border-slate-700">
                <span>DEMONSTRATING: {selectedMoveToLearn.name.toUpperCase()}</span>
                <span>TRAINER YAMADA: "{selectedMoveToLearn.trainerTip}"</span>
              </div>
            </div>

            {/* Techniques Catalogue */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {GYM_MOVES.map((move) => {
                const isLearned = unlockedMoves.includes(move.id);
                return (
                  <div
                    key={move.id}
                    className={`p-3 rounded-lg border transition-all flex flex-col justify-between ${
                      isLearned
                        ? 'bg-slate-950/90 border-emerald-500/70 shadow'
                        : selectedMoveToLearn.id === move.id
                        ? 'bg-slate-900 border-amber-400 ring-2 ring-amber-400/30'
                        : 'bg-slate-900/80 border-slate-700 hover:border-amber-400'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xl">{move.icon}</span>
                        <span className={`text-[9px] font-pixel px-1.5 py-0.5 rounded ${
                          isLearned ? 'bg-emerald-900 text-emerald-300' : 'bg-slate-700 text-slate-300'
                        }`}>
                          {isLearned ? 'MASTERED ✓' : `${move.spCost} SP`}
                        </span>
                      </div>
                      <h4 className="font-pixel text-xs text-slate-100">{move.name}</h4>
                      <p className="text-[10px] font-mono text-slate-400 mt-1">{move.description}</p>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-800 flex items-center justify-between">
                      <span className="text-[10px] font-pixel text-amber-400">{move.damage} DMG</span>
                      <button
                        onClick={() => handleLearnMove(move)}
                        className={`px-2.5 py-1 font-pixel text-[10px] font-bold rounded cursor-pointer shadow active:scale-95 transition-all ${
                          isLearned
                            ? 'bg-emerald-800 hover:bg-emerald-700 text-emerald-200'
                            : 'bg-amber-600 hover:bg-amber-500 text-slate-950'
                        }`}
                      >
                        {isLearned ? 'DEMO MOVE' : 'LEARN (+8 ATK)'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: SQUAD TRIAL SPARRING (WITH PICTURES OF CHARACTERS!) */}
        {activeTab === 'SPARRING' && (
          <div className="flex flex-col gap-4">
            {!sparringInProgress ? (
              <div className="bg-slate-900 border border-slate-700 rounded-lg p-4 flex flex-col gap-4">
                <div>
                  <h3 className="font-pixel text-xs text-amber-300 mb-1">
                    SQUAD TRIAL SPARRING ROUNDS (UPGRADE PERMANENT HP & ATTACK POWER)
                  </h3>
                  <p className="text-xs text-slate-300 font-mono">
                    Fight friendly sparring bouts with your squad. Winning permanently upgrades{' '}
                    <span className="text-emerald-400 font-bold">+20 MAX HP</span> and{' '}
                    <span className="text-red-400 font-bold">+10 ATTACK POWER</span>, and unlocks new battle techniques!
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {playerSquad.map((member) => (
                    <div
                      key={member.id}
                      className="bg-slate-950 border-2 border-slate-800 rounded-xl p-3 flex flex-col justify-between hover:border-amber-400 transition-all shadow-md group"
                    >
                      <div>
                        {/* Member Real Picture Display */}
                        <div className="flex items-center gap-3 mb-2.5">
                          <div className={`w-14 h-14 rounded-lg bg-purple-950/80 border-2 border-purple-400 overflow-hidden shadow shrink-0 relative flex items-center justify-center ${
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
                            <span className="absolute text-2xl -z-10">{member.avatar}</span>
                          </div>
                          <div>
                            <span className="font-pixel text-xs text-slate-100 block group-hover:text-amber-300 transition-colors">
                              {member.name}
                            </span>
                            <span className="text-[10px] font-mono text-purple-400 block">{member.role}</span>
                            <span className="text-[9px] font-mono text-emerald-400">
                              {member.vibeMatched ? '✔ SQUAD MATE' : 'RECRUIT'}
                            </span>
                          </div>
                        </div>

                        <div className="text-[10px] font-mono text-slate-400 flex flex-col gap-1 bg-slate-900/60 p-2 rounded">
                          <span className="text-amber-300">MOVE: {member.specialMove}</span>
                          <span>SPARRING HP: {100 + sparRound * 25} HP</span>
                        </div>
                      </div>

                      <button
                        onClick={() => handleStartSparring(member)}
                        className="mt-3 w-full py-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-pixel text-xs font-bold rounded-lg cursor-pointer shadow-md transition-all active:scale-95"
                      >
                        SPAR WITH {member.name.toUpperCase()}
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              /* ACTIVE SPARRING COMBAT ARENA WITH CHARACTERS PICTURES */
              <div className="bg-slate-950 border-2 border-amber-600 rounded-xl p-4 flex flex-col gap-4 animate-fade-in shadow-2xl">
                {/* Character Picture Cards Arena */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Ren (Hero Picture Card) */}
                  <div className={`bg-gradient-to-br from-blue-950 to-slate-900 border-2 rounded-xl p-3 shadow-lg flex items-center gap-3.5 transition-all ${
                    sparPlayerAction === 'hurt' ? 'border-red-500 animate-shake' : 'border-sky-500'
                  }`}>
                    {/* Ren Anime Portrait Picture */}
                    <div className="relative w-20 h-20 rounded-lg overflow-hidden border-2 border-sky-400 bg-slate-950 shadow shrink-0">
                      <img
                        src={GAME_ASSETS.protagonistPortrait}
                        alt="Ren Protagonist Portrait"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                      />
                      <span className="absolute bottom-0 right-0 bg-blue-600 text-white text-[9px] font-pixel px-1.5 py-0.5 rounded-tl font-bold shadow">
                        ★ HERO
                      </span>
                    </div>

                    <div className="flex-1">
                      <div className="flex justify-between items-center text-xs font-pixel text-sky-200">
                        <span className="font-bold">REN</span>
                        <span className="text-[10px] font-mono text-emerald-400">{sparPlayerHp} / {playerStats.maxHp} HP</span>
                      </div>
                      {/* HP Bar */}
                      <div className="w-full h-3 bg-slate-950 border border-slate-700 rounded-sm overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-emerald-500 transition-all duration-300"
                          style={{ width: `${Math.round((sparPlayerHp / playerStats.maxHp) * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mt-1.5">
                        <span>ATTACK POWER: <strong className="text-red-400">{playerStats.attackPower || 30}</strong></span>
                        <span className="text-sky-400">Lv {playerStats.grade}</span>
                      </div>
                    </div>
                  </div>

                  {/* Teammate (Opponent Picture Card with Real Portrait) */}
                  <div className={`bg-gradient-to-br from-purple-950 to-slate-900 border-2 rounded-xl p-3 shadow-lg flex items-center gap-3.5 transition-all ${
                    sparOpponentAction === 'hurt' ? 'border-red-500 animate-shake' : 'border-purple-500'
                  }`}>
                    {/* Teammate Picture with Fallback Avatar */}
                    <div className={`relative w-20 h-20 rounded-lg overflow-hidden border-2 border-purple-400 bg-slate-950 shadow flex items-center justify-center shrink-0 ${
                      is3DMode ? 'shadow-[0_0_12px_rgba(168,85,247,0.5)]' : ''
                    }`}>
                      <img
                        src={getCharacterPortrait(selectedSparOpponent.name, is3DMode)}
                        alt={selectedSparOpponent.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          (e.currentTarget as HTMLElement).style.display = 'none';
                        }}
                      />
                      {is3DMode && (
                        <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                      )}
                      <span className="absolute text-4xl -z-10">{selectedSparOpponent.avatar}</span>
                      <span className="absolute bottom-0 right-0 bg-purple-700 text-white text-[8px] font-pixel px-1 py-0.5 rounded-tl shadow">
                        {is3DMode ? '3D' : '2D'}
                      </span>
                    </div>

                    <div className="flex-1">
                      <div className="flex justify-between items-center text-xs font-pixel text-purple-200">
                        <span className="font-bold">{selectedSparOpponent.name}</span>
                        <span className="text-[10px] font-mono text-amber-400">{sparOpponentHp} / {sparOpponentMaxHp} HP</span>
                      </div>
                      {/* HP Bar */}
                      <div className="w-full h-3 bg-slate-950 border border-slate-700 rounded-sm overflow-hidden mt-1.5">
                        <div
                          className="h-full bg-amber-500 transition-all duration-300"
                          style={{ width: `${Math.round((sparOpponentHp / sparOpponentMaxHp) * 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between items-center text-[10px] font-mono text-slate-400 mt-1.5">
                        <span>MOVE: <strong className="text-purple-300">{selectedSparOpponent.specialMove}</strong></span>
                        <span className="text-purple-400">{selectedSparOpponent.role}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Floating Damage Popup */}
                {floatingDamage && (
                  <div className="text-center font-pixel text-base font-bold animate-bounce text-red-500">
                    {floatingDamage.isCrit ? '💥 CRITICAL HIT! ' : '⚡ HIT! '}
                    -{floatingDamage.amount} HP
                  </div>
                )}

                {/* Commentary Log */}
                <div className="bg-slate-900 border border-slate-800 rounded p-3 h-20 overflow-y-auto text-xs font-mono text-slate-300 flex flex-col gap-1 shadow-inner">
                  {sparLog.map((log, idx) => (
                    <p key={idx} className={idx === 0 ? 'text-amber-300 font-bold' : 'text-slate-400'}>
                      {log}
                    </p>
                  ))}
                </div>

                {/* Move Action Controls */}
                <div className="flex flex-wrap gap-2">
                  {GYM_MOVES.filter((m) => unlockedMoves.includes(m.id)).map((move) => (
                    <button
                      key={move.id}
                      onClick={() => handleSparAction(move)}
                      disabled={sparPlayerAction !== 'idle' || sparOpponentAction !== 'idle'}
                      className="flex-1 min-w-[130px] py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 hover:border-amber-400 rounded-lg text-left cursor-pointer transition-all active:scale-95 flex items-center justify-between disabled:opacity-50"
                    >
                      <div className="flex items-center gap-1.5">
                        <span>{move.icon}</span>
                        <span className="font-pixel text-[11px] text-slate-100">{move.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-amber-400">{move.damage} DMG</span>
                    </button>
                  ))}
                  <button
                    onClick={() => setSparringInProgress(false)}
                    className="px-3 py-2 bg-slate-900 hover:bg-slate-800 text-slate-400 font-pixel text-[10px] rounded border border-slate-700 cursor-pointer"
                  >
                    FORFEIT ROUND
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 1. Animated Move Learning Dojo Cutscene (Guaranteed zero black screen!) */}
      {learningMoveModal && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in select-none">
          <div className="bg-gradient-to-b from-slate-900 via-amber-950 to-slate-950 border-4 border-amber-500 rounded-2xl p-5 max-w-lg w-full text-center shadow-2xl relative overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-amber-500/40 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{learningMoveModal.move.icon}</span>
                <div className="text-left">
                  <h3 className="font-pixel text-sm text-amber-200">
                    {learningMoveModal.phase === 'mastered' ? '🌟 TECHNIQUE MASTERED!' : '🥋 DOJO TRAINING DRILL'}
                  </h3>
                  <span className="text-[10px] font-mono text-amber-400">
                    {learningMoveModal.move.name.toUpperCase()} · {learningMoveModal.move.damage} BASE DMG
                  </span>
                </div>
              </div>
              <span className="text-xs font-pixel px-2 py-1 rounded bg-amber-500 text-slate-950 font-bold">
                {learningMoveModal.phase === 'mastered' ? 'COMPLETED ✓' : 'IN TRAINING'}
              </span>
            </div>

            {/* Duel Character Portraits Arena */}
            <div className="grid grid-cols-2 gap-3 mb-4">
              {/* Trainer Yamada */}
              <div className="bg-slate-900/90 border border-amber-500/50 rounded-xl p-2.5 flex items-center gap-2.5">
                <div className={`w-14 h-14 rounded-lg overflow-hidden border border-amber-400 bg-slate-950 shrink-0 relative ${
                  is3DMode ? 'shadow-[0_0_10px_rgba(251,191,36,0.5)]' : ''
                }`}>
                  <img src={getCharacterPortrait('yamada', is3DMode)} alt="Trainer Yamada" className="w-full h-full object-cover" />
                  {is3DMode && (
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                  )}
                  <div className="absolute top-0.5 left-0.5 bg-amber-600/90 text-slate-950 font-pixel text-[7px] px-1 py-0.2 rounded font-bold">
                    {is3DMode ? '3D' : '2D'}
                  </div>
                </div>
                <div className="text-left overflow-hidden">
                  <span className="font-pixel text-[10px] text-amber-300 block">TRAINER YAMADA</span>
                  <p className="text-[9px] font-mono text-slate-300 italic line-clamp-2">
                    "{learningMoveModal.move.trainerTip}"
                  </p>
                </div>
              </div>

              {/* Ren Protagonist */}
              <div className="bg-slate-900/90 border border-sky-500/50 rounded-xl p-2.5 flex items-center gap-2.5">
                <div className={`w-14 h-14 rounded-lg overflow-hidden border border-sky-400 bg-slate-950 shrink-0 relative ${
                  is3DMode ? 'shadow-[0_0_10px_rgba(56,189,248,0.5)]' : ''
                }`}>
                  <img src={getCharacterPortrait('ren', is3DMode)} alt="Ren" className="w-full h-full object-cover" />
                  {is3DMode && (
                    <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none" />
                  )}
                  <div className="absolute top-0.5 left-0.5 bg-indigo-600/90 text-white font-pixel text-[7px] px-1 py-0.2 rounded font-bold">
                    {is3DMode ? '3D' : '2D'}
                  </div>
                </div>
                <div className="text-left overflow-hidden">
                  <span className="font-pixel text-[10px] text-sky-300 block">REN</span>
                  <p className="text-[9px] font-mono text-emerald-400 font-bold">
                    {learningMoveModal.phase === 'strike' ? '💥 KINETIC IMPACT!' : learningMoveModal.phase === 'mastered' ? '✨ FORM MASTERED!' : '⚡ CHANNELING CHI...'}
                  </p>
                </div>
              </div>
            </div>

            {/* Live Animation Arena Banner */}
            <div className="bg-slate-950 border-2 border-amber-400/80 rounded-xl p-4 flex flex-col items-center justify-center gap-2 mb-4 relative min-h-[110px]">
              {learningMoveModal.phase === 'intro' && (
                <div className="animate-pulse flex flex-col items-center">
                  <span className="text-3xl mb-1">🥋</span>
                  <span className="font-pixel text-xs text-amber-300">OBSERVING SENSEI'S FORM & FOOTWORK...</span>
                </div>
              )}
              {learningMoveModal.phase === 'strike' && (
                <div className="flex flex-col items-center animate-bounce">
                  <span className="text-4xl mb-1">💥</span>
                  <span className="font-pixel text-sm text-red-400 font-bold animate-pulse">
                    CRUSHING IMPACT STRIKE ON TRAINING DUMMY!
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">
                    KINETIC FORCE REGISTERED: {learningMoveModal.move.damage * 2} DAMAGE!
                  </span>
                </div>
              )}
              {learningMoveModal.phase === 'mastered' && (
                <div className="flex flex-col items-center">
                  <span className="text-4xl mb-1">📜</span>
                  <span className="font-pixel text-sm text-emerald-300 font-bold">
                    MARTIAL ARTS SCROLL OFFICIALLY STAMPED!
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-pixel text-xs bg-emerald-900/80 border border-emerald-400 px-2 py-0.5 rounded text-emerald-300">
                      +8 ATTACK POWER GAINED!
                    </span>
                    <span className="font-pixel text-xs bg-sky-900/80 border border-sky-400 px-2 py-0.5 rounded text-sky-300">
                      EQUIPPED FOR BATTLES!
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* Action Button */}
            <button
              onClick={() => {
                sounds.playSelect();
                setLearningMoveModal(null);
              }}
              className="w-full py-2.5 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-slate-950 font-pixel text-xs font-bold rounded-lg cursor-pointer shadow-lg active:scale-95 transition-all"
            >
              {learningMoveModal.phase === 'mastered' ? 'CLAIM MASTERY & RETURN TO DOJO' : 'FINISH DRILL'}
            </button>
          </div>
        </div>
      )}

      {/* 2. Level-Up Celebration Modal (Vibrant Dojo Gold & Amber) */}
      {showLevelUpCelebration && (
        <div className="fixed inset-0 bg-slate-950/85 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in select-none">
          <div className="bg-gradient-to-b from-slate-900 via-amber-950 to-slate-950 border-4 border-amber-500 rounded-2xl p-6 max-w-md w-full text-center shadow-2xl relative">
            <span className="text-4xl mb-2 inline-block">🌟</span>
            <h2 className="font-pixel text-base text-amber-300 font-bold mb-1">
              GYM SPARRING MASTERY REWARD!
            </h2>
            <p className="text-xs text-slate-300 font-mono mb-4">
              Your physical conditioning and technical prowess reached new heights!
            </p>

            <div className="bg-slate-900 border border-amber-500/40 rounded-lg p-3 text-left font-mono text-xs flex flex-col gap-2 mb-4">
              <div className="flex justify-between items-center text-emerald-400">
                <span>MAX HEALTH UPGRADE:</span>
                <span className="font-bold font-pixel">+{showLevelUpCelebration.hpGained} MAX HP</span>
              </div>
              <div className="flex justify-between items-center text-red-400">
                <span>ATTACK POWER UPGRADE:</span>
                <span className="font-bold font-pixel">+{showLevelUpCelebration.attackGained} ATK</span>
              </div>
              {showLevelUpCelebration.moveUnlocked && (
                <div className="flex justify-between items-center text-amber-300 border-t border-slate-800 pt-2">
                  <span>NEW MOVE UNLOCKED:</span>
                  <span className="font-bold font-pixel">{showLevelUpCelebration.moveUnlocked}</span>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                sounds.playSelect();
                setShowLevelUpCelebration(null);
              }}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-pixel text-xs font-bold rounded-lg cursor-pointer shadow-lg active:scale-95 transition-all"
            >
              CLAIM REWARDS & CONTINUE TRAINING
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// --- DRAWING HELPERS FOR GYM CHARACTERS ---
function drawGymRenFighter(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const bob = Math.sin(t * 0.1) * 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 42, 14, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + bob, 16, 12);
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 3, y + 8 + bob, 13, 10);
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(x + 10, y + 11 + bob, 3, 3);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 2, y + 18 + bob, 15, 14);

  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x - 2, y + 19 + bob, 4, 10);
  ctx.fillRect(x + 16, y + 19 + bob, 4, 10);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(x - 3, y + 27 + bob, 5, 5);
  ctx.fillRect(x + 16, y + 27 + bob, 5, 5);

  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(x + 2, y + 31, 15, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 3, y + 37, 4, 5);
  ctx.fillRect(x + 11, y + 37, 4, 5);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(x + 2, y + 41, 6, 4);
  ctx.fillRect(x + 10, y + 41, 6, 4);
}

function drawTrainerYamada(ctx: CanvasRenderingContext2D, x: number, y: number, t: number) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.beginPath();
  ctx.ellipse(x + 10, y + 42, 15, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#334155';
  ctx.fillRect(x + 2, y, 16, 12);
  ctx.fillStyle = '#fed7aa';
  ctx.fillRect(x + 3, y + 8, 14, 10);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 6, y + 11, 3, 2);
  ctx.fillRect(x + 12, y + 11, 3, 2);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x + 1, y + 18, 18, 15);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(x + 8, y + 18, 4, 15);
  ctx.fillStyle = '#000000';
  ctx.fillRect(x + 1, y + 30, 18, 4);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(x - 2, y + 20, 22, 6);

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x + 3, y + 35, 5, 6);
  ctx.fillRect(x + 11, y + 35, 5, 6);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x + 2, y + 41, 7, 4);
  ctx.fillRect(x + 10, y + 41, 7, 4);
}
