import React, { useState, useEffect, useRef, useCallback } from 'react';
import { BattleOpponent, PlayerStats, SquadMember } from '../types/game';
import {
  ArenaSpecialMoveId,
  ArenaStageTheme,
  ArenaVfxEvent,
  BodyBuildType,
  FighterRuntimeState,
  FloatingCombatText,
  OnlinePlayerSlot,
  ThrowOptionId,
} from '../types/arena';
import {
  ALL_DEFAULT_MOVES,
  ARENA_SPECIAL_MOVES,
  getFighterById,
  getFighterSignatureMoves,
  getWebcamPersonalityMoves,
  loadSavedAvatarCustomization,
  saveAvatarCustomization,
  THROW_OPTIONS,
} from '../data/arenaRoster';
import { INITIAL_SQUAD_MEMBERS } from '../data/squadData';
import { getCharacterPortrait } from '../assets/gameAssets';
import { sounds, soundFX } from '../utils/audio';
import { multiplayerClient } from '../utils/multiplayerClient';
import { WebcamMotionTracker, WebcamVisionSnapshot } from '../utils/webcamVision';
import { BattleCanvas2D } from './BattleCanvas2D';
import { BattleScene3D } from './BattleScene3D';
import { JoystickVector, VirtualJoystick } from './VirtualJoystick';

interface BattleViewProps {
  playerStats: PlayerStats;
  opponents: BattleOpponent[];
  playerSquad?: SquadMember[];
  onVictory: (updatedStats: Partial<PlayerStats>) => void;
  onDefeat: () => void;
  is3DMode?: boolean;
  onToggle3DMode?: () => void;
  // Optional overrides for Arena / Tournament / Online Multiplayer
  initialHeroId?: string;
  onlineRoomPlayers?: OnlinePlayerSlot[];
  isOnlineMatch?: boolean;
  matchTitle?: string;
  onExitArena?: () => void;
}

export const BattleView: React.FC<BattleViewProps> = ({
  playerStats,
  opponents,
  playerSquad = INITIAL_SQUAD_MEMBERS,
  onVictory,
  onDefeat,
  is3DMode = true,
  onToggle3DMode,
  initialHeroId,
  onlineRoomPlayers,
  isOnlineMatch = false,
  matchTitle,
  onExitArena,
}) => {
  const [stageTheme, setStageTheme] = useState<ArenaStageTheme>('STADIUM_SWSH');
  const [squad, setSquad] = useState<BattleOpponent[]>(opponents.map((o) => ({ ...o })));
  const [currentOpponentIdx, setCurrentOpponentIdx] = useState(0);

  const [teamMembers, setTeamMembers] = useState<SquadMember[]>(() =>
    playerSquad.map((m) => ({
      ...m,
      hp: m.id === 'ren' ? Math.max(m.maxHp, playerStats.maxHp) : m.hp,
      sp: m.id === 'ren' ? Math.max(60, playerStats.sp) : m.sp,
    }))
  );
  const [activeFighterIdx, setActiveFighterIdx] = useState(() => {
    if (initialHeroId) {
      const idx = playerSquad.findIndex((m) => m.id === initialHeroId);
      return idx >= 0 ? idx : 0;
    }
    return 0;
  });

  const [savedAvatar, setSavedAvatar] = useState(() => loadSavedAvatarCustomization());
  const activeSquadMember = teamMembers[activeFighterIdx] || teamMembers[0];
  const heroId = initialHeroId || activeSquadMember?.id || savedAvatar.starterId || 'ren';
  const heroRoster = getFighterById(heroId);
  const currentEnemy = squad[currentOpponentIdx] || squad[0];
  const enemyRoster = getFighterById(currentEnemy?.name || 'takeshi');

  const isCustomHeroActive = !initialHeroId || heroId === savedAvatar.starterId;
  const heroInitialBodyScale = isCustomHeroActive ? savedAvatar.bodyScale : heroRoster.bodyScale;
  const heroHeavyBonusHp = heroInitialBodyScale >= 1.25 ? 30 : 0;
  const heroInitialMaxHp = heroRoster.maxHp + heroHeavyBonusHp;

  // HUD synced snapshots (updated cleanly at ~15Hz for crisp React UI bars without lag)
  const [hudState, setHudState] = useState({
    heroHp: heroInitialMaxHp,
    heroMaxHp: heroInitialMaxHp,
    heroKi: 60,
    heroCombo: 0,
    heroStealth: 0,
    enemyHp: currentEnemy?.hp || enemyRoster.maxHp,
    enemyMaxHp: currentEnemy?.maxHp || enemyRoster.maxHp,
    enemyKi: 50,
    enemyStealth: 0,
    timer: 99,
    banner: isOnlineMatch
      ? '🌐 ONLINE REAL-TIME SHADOW ARENA — FIGHT!'
      : '⚡ REAL-TIME SHADOW ARENA — USE JOYSTICK / WASD OR VR WEBCAM TO FIGHT!',
  });

  const [throwOption, setThrowOption] = useState<ThrowOptionId>('grab_slam');
  const [activeHeroFighterId, setActiveHeroFighterId] = useState<string>(heroId);
  const [showAllMoves, setShowAllMoves] = useState<boolean>(false);
  const [webcamShowAllMoves, setWebcamShowAllMoves] = useState<boolean>(false);
  const [matchEnded, setMatchEnded] = useState<'VICTORY' | 'DEFEAT' | null>(null);

  // Webcam VR Motion Mirroring & Build Scanner state
  const [webcamActive, setWebcamActive] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);
  const [webcamHud, setWebcamHud] = useState<{
    action: string;
    build: string;
    scale: number;
  }>({
    action: 'READY',
    build: savedAvatar.bodyBuild,
    scale: savedAvatar.bodyScale,
  });

  const webcamTrackerRef = useRef<WebcamMotionTracker | null>(null);
  const webcamVideoRef = useRef<HTMLVideoElement | null>(null);
  const lastWebcamSnapRef = useRef<WebcamVisionSnapshot | null>(null);

  // Real-time mutable physics & combat refs
  const fightersRef = useRef<FighterRuntimeState[]>([
    {
      id: 'hero',
      fighterId: heroId,
      name: isCustomHeroActive ? savedAvatar.displayName || heroRoster.name : heroRoster.name,
      team: 'A',
      x: 210,
      y: 0,
      vx: 0,
      vy: 0,
      facing: 1,
      hp: heroInitialMaxHp,
      maxHp: heroInitialMaxHp,
      ki: 60,
      maxKi: 100,
      action: 'idle',
      actionTimer: 0,
      activeMove: null,
      movePhase: 0,
      blocking: false,
      charging: false,
      stealthTimer: 0,
      bodyScale: heroInitialBodyScale,
      customStyle: isCustomHeroActive ? savedAvatar : undefined,
      comboCount: 0,
      hitFlash: 0,
      attackBuff: 1,
      isHuman: true,
    },
    {
      id: 'enemy',
      fighterId: enemyRoster.id,
      name: currentEnemy?.name || enemyRoster.name,
      team: 'B',
      x: 640,
      y: 0,
      vx: 0,
      vy: 0,
      facing: -1,
      hp: currentEnemy?.hp || enemyRoster.maxHp,
      maxHp: currentEnemy?.maxHp || enemyRoster.maxHp,
      ki: 45,
      maxKi: 100,
      action: 'idle',
      actionTimer: 0,
      activeMove: null,
      movePhase: 0,
      blocking: false,
      charging: false,
      stealthTimer: 0,
      bodyScale: enemyRoster.bodyScale,
      comboCount: 0,
      hitFlash: 0,
      attackBuff: 1,
      isHuman: false,
    },
  ]);

  const vfxRef = useRef<ArenaVfxEvent[]>([]);
  const popupsRef = useRef<FloatingCombatText[]>([]);
  const projectilesRef = useRef<
    { id: string; x: number; y: number; vx: number; vy: number; icon: string; owner: 'hero' | 'enemy'; dmg: number }[]
  >([]);
  const shakeRef = useRef<number>(0);

  const keysRef = useRef<Record<string, boolean>>({});
  const joystickRef = useRef<JoystickVector>({ dx: 0, dy: 0, magnitude: 0 });
  const manualBlockRef = useRef<boolean>(false);
  const manualChargeRef = useRef<boolean>(false);
  const aiCooldownRef = useRef<number>(0.45);
  const koHandledRef = useRef<boolean>(false);
  const psychicSeqRef = useRef<{
    active: boolean;
    caster: 'hero' | 'enemy';
    timer: number;
    stage: number;
  } | null>(null);
  const grabSlamSeqRef = useRef<{
    active: boolean;
    attacker: 'hero' | 'enemy';
    timer: number;
    slammed: boolean;
  } | null>(null);

  const spawnPopup = useCallback((x: number, y: number, text: string, color: string, isCrit = false) => {
    popupsRef.current.push({
      id: `pop_${Date.now()}_${Math.random()}`,
      x,
      y: y + 95,
      text,
      color,
      isCrit,
      life: 0.9,
    });
  }, []);

  const applyHit = useCallback(
    (attacker: FighterRuntimeState, defender: FighterRuntimeState, baseDmg: number, moveName: string, knockback = 36) => {
      if (defender.hp <= 0 || attacker.hp <= 0) return;

      // Shadow Sneak 30s Cloak Evasion (55% miss chance while cloaked)
      if (defender.stealthTimer > 0 && Math.random() < 0.55) {
        soundFX.playDodge();
        spawnPopup(defender.x, defender.y, '👻 SHADOW EVADE!', '#c084fc', true);
        return;
      }

      const buff = attacker.attackBuff || 1;
      const ambushMult = attacker.stealthTimer > 0 ? 1.5 : 1.0;
      const raw = Math.round(
        baseDmg * buff * ambushMult +
          (attacker.id === 'hero' ? ((playerStats.attackPower || 30) - 30) * 0.35 : 0)
      );
      const finalDmg = defender.blocking ? Math.max(3, Math.round(raw * 0.2)) : raw;

      defender.hp = Math.max(0, defender.hp - finalDmg);
      defender.hitFlash = 0.22;
      defender.vx += attacker.facing * (defender.blocking ? knockback * 0.35 : knockback * 2.4);
      if (!defender.blocking) {
        defender.action = 'hurt';
        defender.actionTimer = 0.24;
        attacker.comboCount += 1;
        attacker.ki = Math.min(100, attacker.ki + 10);
      } else {
        defender.ki = Math.min(100, defender.ki + 8);
        soundFX.playGuardParry();
      }
      attacker.attackBuff = 1;
      shakeRef.current = defender.blocking ? 4 : Math.min(16, 6 + finalDmg * 0.22);

      const label = attacker.stealthTimer > 0 && !defender.blocking ? `👻 AMBUSH ${moveName} -${finalDmg}` : `${moveName} -${finalDmg}`;
      spawnPopup(
        defender.x,
        defender.y,
        defender.blocking ? `BLOCKED -${finalDmg}` : label,
        defender.blocking ? '#38bdf8' : finalDmg >= 35 ? '#fde047' : '#f87171',
        !defender.blocking && finalDmg >= 35
      );

      if (isOnlineMatch) {
        multiplayerClient.send({
          type: 'battle:hit',
          targetId: defender.id,
          damage: finalDmg,
          moveId: moveName,
          knockback,
        });
      }
    },
    [isOnlineMatch, playerStats.attackPower, spawnPopup]
  );

  // Trigger combat actions for Player Fighter
  const triggerPlayerAction = useCallback(
    (type: 'punch' | 'kick' | 'dash' | 'jump' | 'throw' | ArenaSpecialMoveId) => {
      const hero = fightersRef.current[0];
      const enemy = fightersRef.current[1];
      if (!hero || !enemy || hero.hp <= 0 || matchEnded) return;

      hero.facing = enemy.x >= hero.x ? 1 : -1;

      if (type === 'jump') {
        if (hero.y <= 2) {
          hero.vy = 540;
          soundFX.playJump('ascend');
        }
        return;
      }

      if (type === 'dash') {
        if (hero.actionTimer > 0.15) return;
        hero.action = 'dash';
        hero.actionTimer = 0.22;
        hero.vx = hero.facing * 640;
        soundFX.playDodge();
        return;
      }

      if (type === 'punch') {
        if (hero.actionTimer > 0.08) return;
        hero.action = 'punch';
        hero.actionTimer = 0.24;
        hero.vx = hero.facing * 160;
        soundFX.playPunch('windup');
        if (Math.abs(hero.x - enemy.x) < 115 && Math.abs(hero.y - enemy.y) < 95) {
          soundFX.playPunch('impact');
          applyHit(hero, enemy, 18, 'JAB', 24);
        }
        return;
      }

      if (type === 'kick') {
        if (hero.actionTimer > 0.1) return;
        hero.action = 'kick';
        hero.actionTimer = 0.32;
        hero.vx = hero.facing * 220;
        soundFX.playKick('windup');
        if (Math.abs(hero.x - enemy.x) < 132 && Math.abs(hero.y - enemy.y) < 105) {
          soundFX.playKick('impact');
          applyHit(hero, enemy, 26, 'CRESCENT KICK', 42);
        }
        return;
      }

      if (type === 'throw') {
        if (hero.actionTimer > 0.12) return;
        const chosenSpec = THROW_OPTIONS.find((opt) => opt.id === throwOption) || THROW_OPTIONS[0];
        hero.action = 'throw';
        hero.actionTimer = throwOption === 'grab_slam' ? 0.52 : 0.36;

        if (throwOption === 'grab_slam') {
          if (Math.abs(hero.x - enemy.x) > 165) {
            hero.x = Math.max(55, Math.min(805, enemy.x - hero.facing * 46));
          }
          soundFX.playPickUp();
          if (Math.abs(hero.x - enemy.x) <= 135) {
            enemy.y = 148;
            enemy.vy = 180;
            enemy.action = 'hurt';
            enemy.actionTimer = 0.48;
            grabSlamSeqRef.current = { active: true, attacker: 'hero', timer: 0, slammed: false };
            spawnPopup(enemy.x, enemy.y, '🤼 GRABBED!', '#fde047', true);
          } else {
            spawnPopup(hero.x, hero.y, 'MISSED GRAB!', '#94a3b8');
          }
          return;
        }

        soundFX.playThrow('release');
        projectilesRef.current.push({
          id: `proj_${Date.now()}`,
          x: hero.x + hero.facing * 28,
          y: hero.y + 52,
          vx: hero.facing * 540,
          vy: 155,
          icon: chosenSpec.icon,
          owner: 'hero',
          dmg: chosenSpec.damage,
        });
        return;
      }

      // Special Moves (Earth Power, Thunder, Close Combat, Kamehameha, Shadow Sneak, Laser Vision, Body Slam, Rollout, Seismic Toss, Teleport, Psychic, Shadow Strike, Aura Charge)
      const move = ARENA_SPECIAL_MOVES[type];
      if (!move) return;

      if (type === 'aura_charge') {
        hero.ki = Math.min(100, hero.ki + 45);
        hero.attackBuff = 1.35;
        hero.charging = true;
        hero.action = 'charge';
        hero.actionTimer = 0.45;
        sounds.playWhoosh();
        spawnPopup(hero.x, hero.y, 'SUPER AURA +45 KI!', '#fde047', true);
        return;
      }

      if (hero.ki < move.kiCost) {
        sounds.playBuzzer();
        setHudState((prev) => ({
          ...prev,
          banner: `⚠️ NEED ${move.kiCost} KI FOR ${move.name.toUpperCase()}! HOLD [C] / CHARGE AURA OR LAND PUNCHES!`,
        }));
        return;
      }

      hero.ki -= move.kiCost;
      hero.action =
        type === 'rollout'
          ? 'rollout'
          : type === 'psychic'
          ? 'psychic'
          : type === 'teleport'
          ? 'dash'
          : 'special';
      hero.activeMove = type;
      hero.movePhase = 0;
      hero.actionTimer =
        type === 'psychic'
          ? 1.48
          : type === 'aura_spear'
          ? 1.0
          : type === 'rollout'
          ? 0.68
          : type === 'teleport'
          ? 0.25
          : 0.55;
      if (type === 'aura_spear') {
        hero.vx = 0;
      }

      const prevHeroX = hero.x;

      if (type === 'shadow_sneak') {
        // 45s total: first 30s (> 15s) completely unseen/invisible under rival's shadow, remaining 15s keeps Shadow Cloak!
        hero.stealthTimer = 45.0;
        hero.x = Math.max(55, Math.min(805, enemy.x - hero.facing * 10));
        soundFX.playShadowSneak();
        spawnPopup(hero.x, hero.y, '🌑 HIDDEN UNDER SHADOW (30s)!', '#c084fc', true);
      } else if (type === 'teleport') {
        hero.x = Math.max(55, Math.min(805, enemy.x + enemy.facing * -82));
        hero.facing = enemy.x >= hero.x ? 1 : -1;
        soundFX.playTeleport();
        spawnPopup(hero.x, hero.y, '⚡ INSTANT TELEPORT!', '#a855f7', true);
      } else if (type === 'psychic') {
        // Player levitates into the air & triggers 3-slam telekinetic sequence!
        hero.y = Math.max(hero.y, 108);
        hero.vy = 0;
        soundFX.playPsychic();
        psychicSeqRef.current = { active: true, caster: 'hero', timer: 0, stage: 0 };
        spawnPopup(hero.x, hero.y, '🔮 PSYCHIC TELEKINESIS!', '#f0abfc', true);
      } else if (type === 'prism_heal') {
        hero.hp = Math.min(hero.maxHp, hero.hp + 35);
        sounds.playSuccess();
        spawnPopup(hero.x, hero.y, '💖 CELESTIAL BLOOM +35 HP!', '#34d399', true);
      } else if (type === 'cyber_emp') {
        enemy.ki = Math.max(0, enemy.ki - 25);
        soundFX.playThunderBolt();
        spawnPopup(enemy.x, enemy.y, '⚡ EMP DRAINED -25 KI!', '#22d3ee', true);
      } else if (type === 'crystal_aegis') {
        hero.attackBuff = 1.3;
        soundFX.playGuardParry();
        spawnPopup(hero.x, hero.y, '💎 DIAMOND AEGIS +30%!', '#34d399', true);
      } else if (type === 'frost_nova') {
        enemy.vx *= 0.1;
        soundFX.playPsychic();
        spawnPopup(enemy.x, enemy.y, '❄️ FROZEN CHILL!', '#22d3ee', true);
      } else if (type === 'void_rift') {
        enemy.x = Math.max(60, Math.min(800, enemy.x + Math.sign(hero.x - enemy.x) * 85));
        soundFX.playShadowSneak();
      } else if (type === 'tempest_gale') {
        enemy.vy = 450;
        soundFX.playDodge();
      } else if (type === 'gravity_crush') {
        enemy.y = 0;
        enemy.vy = -720;
        soundFX.playBodySlam();
      } else if (type === 'close_combat' || type === 'shadow_strike' || type === 'phantom_clone') {
        hero.x = Math.max(60, Math.min(800, enemy.x - hero.facing * 68));
      } else if (type === 'body_slam') {
        hero.vy = 320;
        hero.vx = hero.facing * 360;
      } else if (type === 'rollout') {
        hero.vx = hero.facing * 560;
      } else if (type === 'seismic_toss') {
        hero.x = Math.max(60, Math.min(800, enemy.x - hero.facing * 52));
        hero.vy = 520;
        if (Math.abs(hero.x - enemy.x) <= move.range) {
          enemy.vy = 480;
        }
      }

      const dist = Math.abs(hero.x - enemy.x);
      const beamColor =
        type === 'laser_vision' ? hero.customStyle?.laserColor || move.color : move.color;
      const isLongBeam =
        type === 'kamehameha' ||
        type === 'aura_spear' ||
        type === 'laser_vision' ||
        type === 'eclipse_beam' ||
        type === 'aurora_ray' ||
        type === 'plasma_railgun' ||
        type === 'spirit_dragon';

      vfxRef.current.push({
        id: `vfx_${Date.now()}`,
        moveId: type,
        casterId: hero.id,
        casterTeam: 'A',
        startX: type === 'teleport' ? prevHeroX : hero.x,
        startY: hero.y,
        targetX:
          isLongBeam
            ? hero.x + hero.facing * 450
            : type === 'rollout'
            ? Math.max(55, Math.min(805, hero.x + hero.facing * 260))
            : type === 'teleport'
            ? hero.x
            : enemy.x,
        targetY: enemy.y,
        facing: hero.facing,
        elapsed: 0,
        duration: type === 'psychic' ? 1.45 : type === 'aura_spear' ? 1.05 : 0.65,
        color: beamColor,
        accentColor: move.accentColor,
      });

      if (type === 'earth_power' || type === 'magma_geyser') soundFX.playEarthPower();
      else if (type === 'thunder') soundFX.playThunderBolt();
      else if (type === 'close_combat' || type === 'phantom_clone') soundFX.playCloseCombatFlurry();
      else if (
        type === 'kamehameha' ||
        type === 'aura_spear' ||
        type === 'eclipse_beam' ||
        type === 'spirit_dragon' ||
        type === 'crimson_spirit_bomb'
      ) {
        soundFX.playKamehameha();
      } else if (type === 'laser_vision' || type === 'aurora_ray' || type === 'plasma_railgun') {
        soundFX.playLaserVision();
      } else if (
        type === 'body_slam' ||
        type === 'seismic_toss' ||
        type === 'rollout' ||
        type === 'meteor_quaker' ||
        type === 'starfall_rain' ||
        type === 'flame_cyclone'
      ) {
        soundFX.playBodySlam();
      } else if (
        type !== 'shadow_sneak' &&
        type !== 'teleport' &&
        type !== 'psychic' &&
        type !== 'prism_heal' &&
        type !== 'cyber_emp' &&
        type !== 'crystal_aegis' &&
        type !== 'frost_nova' &&
        type !== 'void_rift' &&
        type !== 'tempest_gale' &&
        type !== 'gravity_crush'
      ) {
        soundFX.playKick('impact');
      }

      setHudState((prev) => ({
        ...prev,
        banner: `🔥 ${hero.name.toUpperCase()} UNLEASHED ${move.name.toUpperCase()}! (${move.franchiseTag} ${move.element})`,
      }));

      if (type === 'psychic') {
        // Damage is delivered cleanly across the 3 aerial lift-and-slam impacts in the 60Hz loop
        return;
      }

      // Heavy Body Build bonus (+35% damage on Body Slam, Rollout, Seismic Toss)
      const isHeavyMove = type === 'body_slam' || type === 'rollout' || type === 'seismic_toss';
      const heavyBonus = isHeavyMove && hero.bodyScale >= 1.2 ? 1.35 : 1.0;

      const hitCondition =
        type === 'earth_power'
          ? dist <= move.range && enemy.y < 36
          : dist <= move.range;

      if (hitCondition) {
        applyHit(
          hero,
          enemy,
          Math.round(move.baseDamage * heavyBonus),
          heavyBonus > 1 ? `HEAVY ${move.name.toUpperCase()}` : move.name.toUpperCase(),
          isHeavyMove ? 68 : 55
        );
      } else if (type === 'earth_power' && enemy.y >= 36) {
        spawnPopup(enemy.x, enemy.y, 'JUMP DODGED!', '#38bdf8');
      }
    },
    [applyHit, matchEnded, spawnPopup, throwOption]
  );

  // Trigger ref so Webcam VR loop can trigger attacks cleanly without re-creating RAF
  const triggerActionRef = useRef(triggerPlayerAction);
  triggerActionRef.current = triggerPlayerAction;

  // Toggle Webcam VR Mode
  const handleToggleWebcam = async () => {
    if (webcamActive) {
      webcamTrackerRef.current?.stop();
      setWebcamActive(false);
      setWebcamError(null);
      return;
    }
    try {
      setWebcamError(null);
      if (!webcamTrackerRef.current) {
        webcamTrackerRef.current = new WebcamMotionTracker();
      }
      setWebcamActive(true);
      // Wait 1 frame for <video> element to mount
      requestAnimationFrame(async () => {
        try {
          await webcamTrackerRef.current?.start(webcamVideoRef.current);
          setHudState((prev) => ({
            ...prev,
            banner: '📷 VR WEBCAM ACTIVE! Move left/right, punch, kick, jump, duck, or raise both hands for Ki!',
          }));
        } catch (err) {
          setWebcamActive(false);
          setWebcamError(
            err instanceof Error ? err.message : 'Camera permission denied or unavailable.'
          );
        }
      });
    } catch (err) {
      setWebcamActive(false);
      setWebcamError(err instanceof Error ? err.message : 'Webcam unavailable.');
    }
  };

  // Apply detected Camera Silhouette Build (Heavy/Athletic/Slim) & Shirt/Hair Colors to Hero
  const handleApplyWebcamAppearance = () => {
    const snap = lastWebcamSnapRef.current;
    const hero = fightersRef.current[0];
    if (!snap || !hero) return;
    sounds.playSuccess();
    const updated = {
      ...savedAvatar,
      bodyBuild: snap.bodyBuild,
      bodyScale: snap.bodyScale,
      primaryColor: snap.shirtHex,
      hairColor: snap.hairHex,
    };
    setSavedAvatar(updated);
    saveAvatarCustomization(updated);
    hero.bodyScale = snap.bodyScale;
    hero.customStyle = updated;
    if (snap.bodyBuild === 'heavy') {
      hero.maxHp = heroRoster.maxHp + 30;
      hero.hp = Math.min(hero.maxHp, hero.hp + 30);
    }
    spawnPopup(hero.x, hero.y, `🧬 CAM LOOK: ${snap.bodyBuild.toUpperCase()}!`, '#34d399', true);
    setHudState((prev) => ({
      ...prev,
      banner: `🧬 CAMERA APPLIED ${snap.bodyBuild.toUpperCase()} BUILD (${snap.bodyScale.toFixed(2)}x) + SHIRT/HAIR COLORS!`,
    }));
  };

  // Stop webcam on unmount
  useEffect(() => {
    return () => {
      webcamTrackerRef.current?.stop();
    };
  }, []);

  // Squad Tag-In Switch
  const handleSwitchFighter = (idx: number) => {
    const nextMember = teamMembers[idx];
    if (!nextMember || nextMember.hp <= 0 || idx === activeFighterIdx) return;
    sounds.playSelect();
    const hero = fightersRef.current[0];
    // Save current HP back to squad
    setTeamMembers((prev) =>
      prev.map((m, i) => (i === activeFighterIdx ? { ...m, hp: Math.round(hero.hp) } : m))
    );
    setActiveFighterIdx(idx);
    const nextRoster = getFighterById(nextMember.id);
    setActiveHeroFighterId(nextRoster.id);
    hero.fighterId = nextRoster.id;
    hero.name = nextMember.name;
    hero.hp = nextMember.hp;
    hero.maxHp = nextMember.maxHp;
    hero.ki = Math.max(40, hero.ki);
    hero.stealthTimer = 0;
    hero.bodyScale = nextRoster.id === savedAvatar.starterId ? savedAvatar.bodyScale : nextRoster.bodyScale;
    hero.customStyle = nextRoster.id === savedAvatar.starterId ? savedAvatar : undefined;
    spawnPopup(hero.x, hero.y, `TAG IN: ${nextMember.name.toUpperCase()}!`, '#38bdf8', true);
  };

  // Online WebSocket sync listener
  useEffect(() => {
    if (!isOnlineMatch) return;
    const unsub = multiplayerClient.subscribe((msg) => {
      if (msg.type === 'battle:remote_state' && msg.fighter && typeof msg.fighter === 'object') {
        const remote = msg.fighter as Partial<FighterRuntimeState>;
        const enemy = fightersRef.current[1];
        if (!enemy) return;
        if (typeof remote.x === 'number') enemy.x = 860 - remote.x; // mirror across arena
        if (typeof remote.y === 'number') enemy.y = remote.y;
        if (remote.facing === 1 || remote.facing === -1) enemy.facing = (remote.facing * -1) as 1 | -1;
        if (typeof remote.action === 'string') enemy.action = remote.action;
        if (typeof remote.blocking === 'boolean') enemy.blocking = remote.blocking;
        if (typeof remote.charging === 'boolean') enemy.charging = remote.charging;
        if (typeof remote.stealthTimer === 'number') enemy.stealthTimer = remote.stealthTimer;
        if (typeof remote.bodyScale === 'number') enemy.bodyScale = remote.bodyScale;
        if (typeof remote.fighterId === 'string') enemy.fighterId = remote.fighterId;
        if (typeof remote.name === 'string') enemy.name = remote.name;
        if (msg.vfx && typeof msg.vfx === 'object') {
          vfxRef.current.push(msg.vfx as ArenaVfxEvent);
        }
      } else if (msg.type === 'battle:hit_event') {
        const hero = fightersRef.current[0];
        if (hero && msg.targetId === 'enemy') {
          const dmg = Number(msg.damage) || 12;
          hero.hp = Math.max(0, hero.hp - dmg);
          hero.hitFlash = 0.2;
          spawnPopup(hero.x, hero.y, `-${dmg}`, '#f87171');
        }
      }
    });
    return unsub;
  }, [isOnlineMatch, spawnPopup]);

  // Keyboard Listeners (WASD / Arrows / Combat keys)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keysRef.current[k] = true;

      const sigMoves = getFighterSignatureMoves(activeHeroFighterId);
      if (k === 'j' || k === '1') triggerPlayerAction('punch');
      else if (k === 'k' || k === '2') triggerPlayerAction('kick');
      else if (k === 'shift') triggerPlayerAction('dash');
      else if (k === '3' || k === 'w' || e.key === 'ArrowUp') triggerPlayerAction('jump');
      else if (k === '4') triggerPlayerAction(showAllMoves ? 'earth_power' : sigMoves[0]);
      else if (k === '5') triggerPlayerAction(showAllMoves ? 'thunder' : sigMoves[1]);
      else if (k === '6') triggerPlayerAction(showAllMoves ? 'close_combat' : sigMoves[2]);
      else if (k === '7') triggerPlayerAction(showAllMoves ? 'kamehameha' : sigMoves[3]);
      else if (k === 'z' && !showAllMoves && sigMoves[4]) triggerPlayerAction(sigMoves[4]);
      else if (k === 'x' && !showAllMoves && sigMoves[5]) triggerPlayerAction(sigMoves[5]);
      else if (k === 'b' && !showAllMoves && sigMoves[6]) triggerPlayerAction(sigMoves[6]);
      else if (k === '8') triggerPlayerAction('shadow_sneak');
      else if (k === '9') triggerPlayerAction('laser_vision');
      else if (k === 'q') triggerPlayerAction('body_slam');
      else if (k === 'r') triggerPlayerAction('rollout');
      else if (k === 'e') triggerPlayerAction('seismic_toss');
      else if (k === '0') triggerPlayerAction('shadow_strike');
      else if (k === 'v') triggerPlayerAction('teleport');
      else if (k === 'y') triggerPlayerAction('aura_spear');
      else if (k === 'f') triggerPlayerAction('psychic');
      else if (k === 't') triggerPlayerAction('throw');
      else if (k === 'c') triggerPlayerAction('aura_charge');
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key.toLowerCase()] = false;
    };

    const onBattleCmd = (e: Event) => {
      const cmd = (e as CustomEvent<{ command: string }>).detail?.command;
      if (cmd === 'punch') triggerPlayerAction('punch');
      else if (cmd === 'kick') triggerPlayerAction('kick');
      else if (cmd === 'jump') triggerPlayerAction('jump');
      else if (cmd === 'dodge') triggerPlayerAction('dash');
      else if (cmd === 'throw' || cmd === 'pick up') triggerPlayerAction('throw');
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('battle-command', onBattleCmd);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('battle-command', onBattleCmd);
    };
  }, [activeHeroFighterId, showAllMoves, triggerPlayerAction]);

  // Main 60Hz Real-Time Physics, Shadow Fight AI & Sync Loop
  useEffect(() => {
    let lastTime = performance.now();
    let hudAccumulator = 0;
    let netAccumulator = 0;
    let roundClock = 99;
    let rafId = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const hero = fightersRef.current[0];
      const enemy = fightersRef.current[1];

      if (hero && enemy && !matchEnded) {
        // 0. Webcam VR Motion Analysis (when active)
        let camDx = 0;
        let camJump = false;
        let camBlock = false;
        let camCharge = false;
        if (webcamTrackerRef.current?.isRunning()) {
          const snap = webcamTrackerRef.current.analyzeFrame(dt);
          if (snap) {
            lastWebcamSnapRef.current = snap;
            camDx = snap.dx;
            camJump = snap.jump;
            camBlock = snap.crouchBlock;
            camCharge = snap.chargeAura;
            if (snap.punch) triggerActionRef.current('punch');
            else if (snap.kick) triggerActionRef.current('kick');
            else if (snap.laserVision && hero.ki >= ARENA_SPECIAL_MOVES.laser_vision.kiCost) {
              triggerActionRef.current('laser_vision');
            }
          }
        }

        // 1. Player Directional Movement via Joystick + Held Keys + Webcam VR
        const keys = keysRef.current;
        const joy = joystickRef.current;

        let moveX = Math.abs(joy.dx) > 0.12 ? joy.dx : camDx;
        if (keys['a'] || keys['arrowleft']) moveX = -1;
        if (keys['d'] || keys['arrowright']) moveX = 1;

        const wantJump = joy.dy < -0.55 || keys['w'] || keys['arrowup'] || camJump;
        const wantCrouchBlock =
          manualBlockRef.current || joy.dy > 0.55 || keys['s'] || keys['arrowdown'] || keys['l'] || camBlock;
        const wantCharge = manualChargeRef.current || keys['c'] || camCharge;

        hero.blocking = wantCrouchBlock && hero.actionTimer <= 0;
        hero.charging = wantCharge && !hero.blocking && hero.actionTimer <= 0;

        if (hero.charging) {
          hero.ki = Math.min(100, hero.ki + 28 * dt);
          hero.action = 'charge';
        } else if (hero.blocking) {
          hero.action = 'block';
          hero.vx *= 0.8;
        } else if (hero.actionTimer <= 0) {
          const speed = heroRoster.speed * (hero.bodyScale >= 1.25 ? 0.92 : 1.0);
          hero.vx = moveX * speed;
          hero.action = Math.abs(moveX) > 0.12 ? 'walk' : 'idle';
          if (Math.abs(moveX) > 0.12) {
            hero.facing = moveX > 0 ? 1 : -1;
          } else {
            hero.facing = enemy.x >= hero.x ? 1 : -1;
          }
          if (wantJump && hero.y <= 2) {
            hero.vy = 540;
            soundFX.playJump('ascend');
          }
        }

        // 1b. Sequenced Psychic 3-Hit Aerial Lift & Slam Animation
        if (hero.hp <= 0 || enemy.hp <= 0) {
          psychicSeqRef.current = null;
          grabSlamSeqRef.current = null;
        }
        if (psychicSeqRef.current?.active) {
          const seq = psychicSeqRef.current;
          seq.timer += dt;
          const caster = seq.caster === 'hero' ? hero : enemy;
          const target = seq.caster === 'hero' ? enemy : hero;
          caster.y = 108 + Math.sin(seq.timer * 7) * 9;
          caster.vy = 0;
          caster.vx = 0;
          caster.action = 'psychic';

          if (seq.stage === 0 && seq.timer >= 0.1) {
            seq.stage = 1;
            target.y = 148;
            target.vy = 160;
            target.action = 'hurt';
            target.actionTimer = 0.35;
          } else if (seq.stage === 1 && seq.timer >= 0.36) {
            seq.stage = 2;
            target.y = 0;
            target.vy = -520;
            soundFX.playBodySlam();
            applyHit(caster, target, 18, 'PSYCHIC SLAM I', 14);
          } else if (seq.stage === 2 && seq.timer >= 0.62) {
            seq.stage = 3;
            target.y = 168;
            target.vy = 180;
            target.action = 'hurt';
            target.actionTimer = 0.35;
            soundFX.playPsychic();
          } else if (seq.stage === 3 && seq.timer >= 0.88) {
            seq.stage = 4;
            target.y = 0;
            target.vy = -620;
            soundFX.playBodySlam();
            applyHit(caster, target, 18, 'PSYCHIC SLAM II', 16);
          } else if (seq.stage === 4 && seq.timer >= 1.12) {
            seq.stage = 5;
            target.y = 195;
            target.vy = 200;
            target.action = 'hurt';
            target.actionTimer = 0.35;
          } else if (seq.stage === 5 && seq.timer >= 1.36) {
            target.y = 0;
            target.vy = -780;
            soundFX.playEarthPower();
            applyHit(caster, target, 24, 'BRUTAL PSYCHIC CRASH', 46);
            shakeRef.current = 18;
            psychicSeqRef.current = null;
          }
        }

        // 1c. Pick & Slam Rival Grab Sequence
        if (grabSlamSeqRef.current?.active) {
          const gseq = grabSlamSeqRef.current;
          gseq.timer += dt;
          const attacker = gseq.attacker === 'hero' ? hero : enemy;
          const target = gseq.attacker === 'hero' ? enemy : hero;
          if (!gseq.slammed && gseq.timer >= 0.24) {
            gseq.slammed = true;
            target.y = 0;
            target.vy = -720;
            soundFX.playBodySlam();
            vfxRef.current.push({
              id: `slam_${Date.now()}`,
              moveId: 'body_slam',
              casterId: attacker.id,
              casterTeam: attacker.team,
              startX: attacker.x,
              startY: attacker.y,
              targetX: target.x,
              targetY: 0,
              facing: attacker.facing,
              elapsed: 0,
              duration: 0.55,
              color: '#f97316',
              accentColor: '#fef3c7',
            });
            applyHit(attacker, target, 42, 'PICK & SLAM', 58);
          } else if (gseq.timer >= 0.46) {
            grabSlamSeqRef.current = null;
          }
        }

        // 2. Stabilized Offline AI (smooth hysteresis + full martial arts & special animations)
        if (!isOnlineMatch && enemy.hp > 0 && psychicSeqRef.current?.caster !== 'hero') {
          const heroHiddenUnderShadow = hero.stealthTimer > 15;
          if (!heroHiddenUnderShadow) {
            enemy.facing = hero.x >= enemy.x ? 1 : -1;
          }
          const dist = Math.abs(hero.x - enemy.x);
          aiCooldownRef.current -= dt;

          if (enemy.actionTimer <= 0) {
            enemy.blocking = !heroHiddenUnderShadow && hero.action === 'special' && Math.random() < 0.4;
            if (enemy.blocking) {
              enemy.action = 'block';
              enemy.vx *= Math.pow(0.02, dt);
            } else if (!heroHiddenUnderShadow && dist > 144) {
              enemy.vx = enemy.facing * (enemyRoster.speed * 0.68);
              enemy.action = 'walk';
            } else {
              // Stable idle stance when within comfortable combat spacing (no jitter!)
              enemy.vx *= Math.pow(0.02, dt);
              enemy.action = 'idle';
            }

            if (aiCooldownRef.current <= 0) {
              if (heroHiddenUnderShadow) {
                // Rival cannot track invisible player under shadow cleanly; scans & misses
                enemy.ki = Math.min(100, enemy.ki + 10);
                aiCooldownRef.current = 1.2;
              } else if (enemy.ki >= 40 && dist < 360 && Math.random() < 0.42) {
                const aiMoves: ArenaSpecialMoveId[] = [
                  'earth_power',
                  'thunder',
                  'close_combat',
                  'kamehameha',
                  'laser_vision',
                  'psychic',
                ];
                const chosen = aiMoves[Math.floor(Math.random() * aiMoves.length)];
                const mv = ARENA_SPECIAL_MOVES[chosen];
                enemy.ki -= mv.kiCost;
                enemy.action = chosen === 'psychic' ? 'psychic' : 'special';
                enemy.activeMove = chosen;
                enemy.movePhase = 0;
                enemy.actionTimer =
                  chosen === 'psychic' ? 1.15 : 0.52;
                if (chosen === 'close_combat') {
                  enemy.x = Math.max(60, Math.min(800, hero.x - enemy.facing * 68));
                }
                vfxRef.current.push({
                  id: `ai_vfx_${Date.now()}`,
                  moveId: chosen,
                  casterId: enemy.id,
                  casterTeam: 'B',
                  startX: enemy.x,
                  startY: enemy.y,
                  targetX: hero.x,
                  targetY: hero.y,
                  facing: enemy.facing,
                  elapsed: 0,
                  duration: 0.65,
                  color: mv.color,
                  accentColor: mv.accentColor,
                });
                if (chosen === 'psychic') {
                  psychicSeqRef.current = { active: true, caster: 'enemy', timer: 0, stage: 0 };
                } else if (chosen !== 'earth_power' || hero.y < 36) {
                  applyHit(enemy, hero, mv.baseDamage * 0.7, mv.name.toUpperCase(), 38);
                }
                aiCooldownRef.current = 1.8;
              } else if (dist > 250 && Math.random() < 0.3) {
                // AI dashes or throws a heavy rock from mid-range
                if (Math.random() < 0.5) {
                  enemy.action = 'dash';
                  enemy.actionTimer = 0.25;
                  enemy.vx = enemy.facing * 520;
                  soundFX.playDodge();
                } else {
                  enemy.action = 'throw';
                  enemy.actionTimer = 0.34;
                  soundFX.playThrow('release');
                  projectilesRef.current.push({
                    id: `ai_proj_${Date.now()}`,
                    x: enemy.x + enemy.facing * 26,
                    y: enemy.y + 50,
                    vx: enemy.facing * 480,
                    vy: 145,
                    icon: '🪨',
                    owner: 'enemy',
                    dmg: 18,
                  });
                }
                aiCooldownRef.current = 1.35;
              } else if (dist <= 148) {
                enemy.action = Math.random() > 0.5 ? 'punch' : 'kick';
                enemy.actionTimer = 0.32;
                soundFX.playPunch('impact');
                applyHit(enemy, hero, 14, enemy.action.toUpperCase(), 24);
                aiCooldownRef.current = 1.15;
              } else {
                enemy.ki = Math.min(100, enemy.ki + 15);
                aiCooldownRef.current = 0.9;
              }
            }
          }
        }

        // 3. Physics integration (gravity, exponential friction damping, arena clamping, timers, 45s stealth countdown)
        for (const f of fightersRef.current) {
          f.x = Math.max(45, Math.min(815, f.x + f.vx * dt));
          if (f.action === 'hurt' || f.action === 'idle' || f.action === 'block') {
            f.vx *= Math.pow(0.02, dt);
          }
          f.y += f.vy * dt;
          if (f.y > 0 && psychicSeqRef.current?.caster !== f.id) {
            f.vy -= 1420 * dt;
            if (f.y <= 0) {
              f.y = 0;
              f.vy = 0;
            }
          }
          if (f.actionTimer > 0) {
            const totalDur =
              f.activeMove === 'aura_spear'
                ? 1.0
                : f.activeMove === 'psychic'
                ? 1.48
                : f.activeMove === 'rollout'
                ? 0.68
                : f.activeMove === 'teleport'
                ? 0.25
                : 0.55;
            f.movePhase = Math.max(0, Math.min(1, 1 - f.actionTimer / totalDur));
            f.actionTimer -= dt;
            if (f.actionTimer <= 0) {
              f.action = 'idle';
              f.activeMove = null;
              f.movePhase = 0;
              f.vx = 0;
            }
          }
          if (f.stealthTimer > 0) {
            f.stealthTimer = Math.max(0, f.stealthTimer - dt);
          }
          if (f.hitFlash > 0) f.hitFlash = Math.max(0, f.hitFlash - dt);
        }

        // 4. Projectiles update
        projectilesRef.current = projectilesRef.current.filter((p) => {
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.vy -= 420 * dt;
          const target = p.owner === 'hero' ? enemy : hero;
          if (Math.abs(p.x - target.x) < 34 && Math.abs(p.y - (target.y + 45)) < 46) {
            soundFX.playThrow('impact');
            applyHit(p.owner === 'hero' ? hero : enemy, target, p.dmg, 'PROP SMASH', 44);
            return false;
          }
          return p.x > 0 && p.x < 860 && p.y > 0;
        });

        // 5. Update VFX & Popups
        vfxRef.current = vfxRef.current.filter((v) => {
          v.elapsed += dt;
          return v.elapsed < v.duration;
        });
        popupsRef.current = popupsRef.current.filter((p) => {
          p.y += 38 * dt;
          p.life -= dt;
          return p.life > 0;
        });

        // 6. KO / Wave Advancement Detection
        if (enemy.hp <= 0 && !koHandledRef.current) {
          koHandledRef.current = true;
          enemy.action = 'ko';
          sounds.playSuccess();

          if (currentOpponentIdx + 1 < squad.length) {
            const nextIdx = currentOpponentIdx + 1;
            setCurrentOpponentIdx(nextIdx);
            const nextOpp = squad[nextIdx];
            const nextR = getFighterById(nextOpp.name);
            setTimeout(() => {
              enemy.fighterId = nextR.id;
              enemy.name = nextOpp.name;
              enemy.hp = nextOpp.maxHp;
              enemy.maxHp = nextOpp.maxHp;
              enemy.ki = 50;
              enemy.x = 660;
              enemy.action = 'idle';
              enemy.stealthTimer = 0;
              enemy.bodyScale = nextR.bodyScale;
              koHandledRef.current = false;
              setHudState((prev) => ({
                ...prev,
                banner: `🔥 NEXT CHALLENGER: ${nextOpp.name.toUpperCase()} (${nextIdx + 1}/${squad.length})!`,
              }));
            }, 900);
          } else {
            setMatchEnded('VICTORY');
            setHudState((prev) => ({ ...prev, banner: '🏆 VICTORY! ALL RIVALS DEFEATED!' }));
            setTimeout(() => {
              onVictory({
                hp: Math.max(25, Math.round(hero.hp)),
                sp: Math.round(hero.ki),
                reputation: Math.min(100, playerStats.reputation + 25),
              });
            }, 1300);
          }
        } else if (hero.hp <= 0 && !koHandledRef.current) {
          koHandledRef.current = true;
          const nextLivingIdx = teamMembers.findIndex((m, idx) => idx !== activeFighterIdx && m.hp > 0);
          if (nextLivingIdx !== -1 && !isOnlineMatch) {
            handleSwitchFighter(nextLivingIdx);
            koHandledRef.current = false;
          } else {
            hero.action = 'ko';
            setMatchEnded('DEFEAT');
            setHudState((prev) => ({ ...prev, banner: '💥 DEFEATED IN THE ARENA!' }));
            setTimeout(() => onDefeat(), 1400);
          }
        }

        // 7. Periodic HUD & Online WebSocket State Sync
        hudAccumulator += dt;
        roundClock = Math.max(0, roundClock - dt * 0.45);
        if (hudAccumulator >= 0.07) {
          hudAccumulator = 0;
          setHudState((prev) => ({
            ...prev,
            heroHp: Math.round(hero.hp),
            heroMaxHp: hero.maxHp,
            heroKi: Math.round(hero.ki),
            heroCombo: hero.comboCount,
            heroStealth: Math.ceil(hero.stealthTimer),
            enemyHp: Math.round(enemy.hp),
            enemyMaxHp: enemy.maxHp,
            enemyKi: Math.round(enemy.ki),
            enemyStealth: Math.ceil(enemy.stealthTimer),
            timer: Math.ceil(roundClock),
          }));
          if (lastWebcamSnapRef.current) {
            setWebcamHud({
              action: lastWebcamSnapRef.current.detectedAction,
              build: lastWebcamSnapRef.current.bodyBuild,
              scale: lastWebcamSnapRef.current.bodyScale,
            });
          }
        }

        if (isOnlineMatch) {
          netAccumulator += dt;
          if (netAccumulator >= 0.05) {
            netAccumulator = 0;
            multiplayerClient.send({
              type: 'battle:sync',
              fighter: {
                fighterId: hero.fighterId,
                name: hero.name,
                x: hero.x,
                y: hero.y,
                facing: hero.facing,
                action: hero.action,
                blocking: hero.blocking,
                charging: hero.charging,
                stealthTimer: hero.stealthTimer,
                bodyScale: hero.bodyScale,
              },
            });
          }
        }
      }

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeFighterIdx,
    applyHit,
    currentOpponentIdx,
    enemyRoster.speed,
    heroRoster.speed,
    isOnlineMatch,
    matchEnded,
    onDefeat,
    onVictory,
    playerStats.reputation,
    squad,
    teamMembers,
  ]);

  // Show each teammate's 4 unique non-physical signature special attacks by default; allow switching to webcam kit or full arena deck anytime
  const signatureMoves = getFighterSignatureMoves(activeHeroFighterId);
  const moveButtons: ArenaSpecialMoveId[] =
    webcamActive && !webcamShowAllMoves
      ? getWebcamPersonalityMoves(webcamHud.build as BodyBuildType)
      : showAllMoves
      ? ALL_DEFAULT_MOVES
      : signatureMoves;
  const activeThrowSpec = THROW_OPTIONS.find((o) => o.id === throwOption) || THROW_OPTIONS[0];
  const activeFighterProfile = getFighterById(activeHeroFighterId);

  return (
    <div className="w-full max-w-4xl mx-auto bg-slate-950 border-4 border-red-700 rounded-xl shadow-2xl overflow-hidden font-sans select-none flex flex-col">
      {/* Top Bar: Mode Switch + Stage Selector + Rivals Tracker */}
      <div className="bg-gradient-to-r from-slate-950 via-red-950/80 to-slate-950 px-3 py-2 border-b border-red-700 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="bg-red-600 text-white text-[10px] px-2 py-0.5 rounded font-pixel whitespace-nowrap">
            {isOnlineMatch ? 'ONLINE VS' : 'SHADOW ARENA'}
          </span>
          <span className="text-xs font-pixel text-amber-200 truncate max-w-[230px]">
            {matchTitle || (squad.length >= 20 ? '6 Squad vs 26 Rival Gang' : 'Real-Time Arena Clash')}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Stage Selector */}
          {(['STADIUM_SWSH', 'NAMEK_CLIFF', 'SHADOW_DOJO'] as ArenaStageTheme[]).map((st) => (
            <button
              key={st}
              onClick={() => {
                sounds.playSelect();
                setStageTheme(st);
              }}
              className={`px-2 py-0.5 rounded text-[9px] font-pixel border cursor-pointer whitespace-nowrap ${
                stageTheme === st
                  ? 'bg-amber-500 text-slate-950 border-amber-200 font-bold'
                  : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
              }`}
            >
              {st === 'STADIUM_SWSH' ? '🏟️ Stadium' : st === 'NAMEK_CLIFF' ? '🪐 Namek' : '⛩️ Dojo'}
            </button>
          ))}

          <button
            onClick={handleToggleWebcam}
            className={`px-2.5 py-0.5 rounded text-[10px] font-pixel border cursor-pointer whitespace-nowrap ${
              webcamActive
                ? 'bg-emerald-600 text-white border-emerald-300 font-bold'
                : 'bg-slate-800 text-slate-200 border-slate-600 hover:bg-slate-700'
            }`}
            title="Enable Camera VR Motion Tracking & Body Build Detection"
          >
            {webcamActive ? '📷 VR CAM: ON' : '📷 VR CAM'}
          </button>

          {onToggle3DMode && (
            <button
              onClick={() => {
                sounds.playSelect();
                onToggle3DMode();
              }}
              className={`px-2.5 py-0.5 rounded text-[10px] font-pixel border cursor-pointer whitespace-nowrap ${
                is3DMode
                  ? 'bg-indigo-600 text-white border-indigo-300 font-bold'
                  : 'bg-slate-800 text-slate-200 border-slate-600'
              }`}
            >
              {is3DMode ? '🎥 3D ARENA' : '🖼️ 2D ARENA'}
            </button>
          )}

          {onExitArena && (
            <button
              onClick={onExitArena}
              className="px-2 py-0.5 rounded text-[10px] font-pixel bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 cursor-pointer"
            >
              ✕ Exit
            </button>
          )}
        </div>
      </div>

      {/* DBZ / Pokemon Arena Top Dual Health & Ki HUD */}
      <div className="bg-slate-900/95 px-3 py-2 border-b border-slate-800 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Player Fighter Bar */}
        <div className="flex items-center gap-2.5">
          <img
            src={getCharacterPortrait(fightersRef.current[0]?.name || 'ren', is3DMode)}
            alt="Hero"
            className="w-11 h-11 rounded-full object-cover border-2 border-sky-400 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[10px] font-pixel text-sky-200">
              <span className="truncate">{fightersRef.current[0]?.name.toUpperCase()}</span>
              <span className="text-emerald-400">{hudState.heroHp}/{hudState.heroMaxHp}</span>
            </div>
            <div className="h-2.5 bg-slate-950 border border-slate-700 rounded overflow-hidden mt-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-lime-400 transition-all duration-75"
                style={{ width: `${Math.max(0, (hudState.heroHp / hudState.heroMaxHp) * 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 mt-1">
              <span className="text-[8px] font-pixel text-amber-400">KI</span>
              <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-75"
                  style={{ width: `${hudState.heroKi}%` }}
                />
              </div>
              {hudState.heroCombo >= 2 && (
                <span className="text-[9px] font-pixel text-yellow-300">{hudState.heroCombo} HITS!</span>
              )}
            </div>
          </div>
        </div>

        {/* Center Timer */}
        <div className="w-12 h-12 rounded-full border-2 border-amber-400 bg-slate-950 flex flex-col items-center justify-center shrink-0">
          <span className="font-pixel text-sm text-amber-300">{hudState.timer}</span>
          <span className="text-[7px] font-mono text-slate-400">R{currentOpponentIdx + 1}/{squad.length}</span>
        </div>

        {/* Opponent Fighter Bar */}
        <div className="flex items-center gap-2.5 flex-row-reverse">
          <img
            src={getCharacterPortrait(fightersRef.current[1]?.name || 'takeshi', is3DMode)}
            alt="Enemy"
            className="w-11 h-11 rounded-full object-cover border-2 border-red-500 shrink-0"
          />
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[10px] font-pixel text-red-200">
              <span className="text-red-400">{hudState.enemyHp}/{hudState.enemyMaxHp}</span>
              <span className="truncate">{fightersRef.current[1]?.name.toUpperCase()}</span>
            </div>
            <div className="h-2.5 bg-slate-950 border border-slate-700 rounded overflow-hidden mt-0.5">
              <div
                className="h-full bg-gradient-to-l from-red-500 to-amber-400 transition-all duration-75 ml-auto"
                style={{ width: `${Math.max(0, (hudState.enemyHp / hudState.enemyMaxHp) * 100)}%` }}
              />
            </div>
            <div className="flex items-center gap-1.5 mt-1 flex-row-reverse">
              <span className="text-[8px] font-pixel text-purple-400">KI</span>
              <div className="flex-1 h-1.5 bg-slate-950 rounded overflow-hidden">
                <div
                  className="h-full bg-purple-400 ml-auto transition-all duration-75"
                  style={{ width: `${hudState.enemyKi}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

        {/* Main Battle Viewport: 2D Canvas vs 3D WebGL */}
        <div className="relative">
          {is3DMode ? (
            <BattleScene3D
              fightersRef={fightersRef}
              vfxRef={vfxRef}
              projectilesRef={projectilesRef}
              shakeRef={shakeRef}
              stageTheme={stageTheme}
            />
          ) : (
            <BattleCanvas2D
              fightersRef={fightersRef}
              vfxRef={vfxRef}
              popupsRef={popupsRef}
              projectilesRef={projectilesRef}
              shakeRef={shakeRef}
              stageTheme={stageTheme}
            />
          )}

          {/* Shadow Sneak Active Badge (First 30s hidden under shadow -> Remaining 15s Shadow Cloak) */}
          {hudState.heroStealth > 0 && (
            <div className="absolute top-2 left-2 bg-purple-950 border-2 border-purple-400 text-purple-100 px-2.5 py-1 rounded-lg font-pixel text-[10px] shadow-lg">
              {hudState.heroStealth > 15
                ? `🌑 HIDDEN UNDER SHADOW: ${hudState.heroStealth - 15}s (INVISIBLE!)`
                : `👻 SHADOW CLOAK: ${hudState.heroStealth}s (55% DODGE + AMBUSH CRIT)`}
            </div>
          )}

          {/* Compact Corner Webcam VR Preview & Silhouette Build Scanner (No backdrop-blur over WebGL) */}
          {webcamActive && (
            <div className="absolute top-2 right-2 w-40 bg-slate-950 border-2 border-emerald-400 rounded-lg overflow-hidden shadow-xl p-1.5 flex flex-col gap-1 z-20">
              <video
                ref={webcamVideoRef}
                muted
                playsInline
                className="w-full h-24 object-cover rounded scale-x-[-1] bg-slate-900"
              />
              <div className="text-[9px] font-pixel text-emerald-300 truncate">
                {webcamHud.action}
              </div>
              <div className="flex items-center justify-between text-[8px] font-mono text-slate-300">
                <span>BUILD: {webcamHud.build.toUpperCase()}</span>
                <span>{webcamHud.scale.toFixed(2)}x</span>
              </div>
              <button
                onClick={handleApplyWebcamAppearance}
                className="w-full py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-pixel text-[8px] cursor-pointer"
              >
                🧬 SYNC BUILD & LOOK
              </button>
            </div>
          )}

          {webcamError && (
            <div className="absolute top-2 right-2 max-w-[240px] bg-red-950 border border-red-400 text-red-100 text-[10px] font-mono px-2.5 py-1.5 rounded z-20">
              📷 {webcamError}
            </div>
          )}

          {/* Action Banner */}
          <div className="bg-slate-950/90 border-y border-slate-800 px-3 py-1 text-[10px] font-pixel text-amber-300 truncate text-center">
            {hudState.banner}
          </div>
        </div>

      {/* Squad Tag-In Strip (if multi-member squad active) */}
      {teamMembers.length > 1 && !initialHeroId && (
        <div className="bg-slate-900 px-3 py-1.5 border-b border-slate-800 flex items-center gap-2 overflow-x-auto">
          <span className="text-[9px] font-pixel text-slate-400 whitespace-nowrap">TAG SQUAD:</span>
          {teamMembers.map((m, idx) => (
            <button
              key={m.id}
              onClick={() => handleSwitchFighter(idx)}
              disabled={m.hp <= 0}
              className={`px-2 py-0.5 rounded text-[10px] font-mono flex items-center gap-1 whitespace-nowrap cursor-pointer ${
                idx === activeFighterIdx
                  ? 'bg-sky-600 text-white border border-sky-300 font-bold'
                  : m.hp > 0
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                  : 'bg-red-950/50 text-slate-600 line-through cursor-not-allowed'
              }`}
            >
              <span>{m.avatar}</span>
              <span>{m.name}</span>
            </button>
          ))}
        </div>
      )}

      {/* Real-Time Shadow Fight + DBZ / Pokemon Controls Deck */}
      <div className="bg-slate-900 p-3 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Left: Touch & Mouse Analog Virtual Joystick */}
        <div className="flex items-center gap-3 shrink-0">
          <VirtualJoystick
            size={112}
            label="JOYSTICK / WASD"
            onChange={(vec) => {
              joystickRef.current = vec;
            }}
          />
          <div className="flex flex-col gap-1.5">
            <button
              onPointerDown={() => {
                manualBlockRef.current = true;
              }}
              onPointerUp={() => {
                manualBlockRef.current = false;
              }}
              onPointerLeave={() => {
                manualBlockRef.current = false;
              }}
              className="px-3 py-2 rounded-lg bg-sky-950 hover:bg-sky-900 active:bg-sky-700 border-2 border-sky-400 text-sky-100 font-pixel text-[10px] cursor-pointer whitespace-nowrap"
            >
              🛡️ DEFEND [L]
            </button>
            <button
              onPointerDown={() => {
                manualChargeRef.current = true;
              }}
              onPointerUp={() => {
                manualChargeRef.current = false;
              }}
              onPointerLeave={() => {
                manualChargeRef.current = false;
              }}
              onClick={() => triggerPlayerAction('aura_charge')}
              className="px-3 py-2 rounded-lg bg-amber-950 hover:bg-amber-900 active:bg-amber-700 border-2 border-amber-400 text-amber-100 font-pixel text-[10px] cursor-pointer whitespace-nowrap"
            >
              ⚡ CHARGE KI [C]
            </button>
          </div>
        </div>

        {/* Right: Basic Shadow Strikes + Pick Up & Throw Selector + Full Pokemon & DBZ Special Moves */}
        <div className="flex-1 w-full flex flex-col gap-2">
          <div className="grid grid-cols-4 gap-1.5">
            <button
              onClick={() => triggerPlayerAction('punch')}
              className="py-2 px-2 rounded-lg bg-red-950 hover:bg-red-900 border-2 border-red-500 text-red-100 font-pixel text-[10px] cursor-pointer active:scale-95 whitespace-nowrap"
            >
              👊 PUNCH [J]
            </button>
            <button
              onClick={() => triggerPlayerAction('kick')}
              className="py-2 px-2 rounded-lg bg-orange-950 hover:bg-orange-900 border-2 border-orange-500 text-orange-100 font-pixel text-[10px] cursor-pointer active:scale-95 whitespace-nowrap"
            >
              🥋 KICK [K]
            </button>
            <button
              onClick={() => triggerPlayerAction('dash')}
              className="py-2 px-2 rounded-lg bg-purple-950 hover:bg-purple-900 border-2 border-purple-500 text-purple-100 font-pixel text-[10px] cursor-pointer active:scale-95 whitespace-nowrap"
            >
              💨 DASH [Shift]
            </button>
            <button
              onClick={() => triggerPlayerAction('throw')}
              className="py-2 px-2 rounded-lg bg-emerald-950 hover:bg-emerald-900 border-2 border-emerald-500 text-emerald-100 font-pixel text-[10px] cursor-pointer active:scale-95 whitespace-nowrap truncate"
              title={activeThrowSpec.description}
            >
              {activeThrowSpec.icon} {throwOption === 'grab_slam' ? 'SLAM [T]' : 'THROW [T]'}
            </button>
          </div>

          {/* Pick Up & Throw Options + Signature 4 / Full Deck Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 bg-slate-950/90 border border-slate-800 rounded-lg px-2 py-1">
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-[8px] font-pixel text-emerald-300 mr-1">PICK &amp; THROW:</span>
              {THROW_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  onClick={() => {
                    sounds.playSelect();
                    setThrowOption(opt.id);
                  }}
                  title={opt.description}
                  className={`px-2 py-0.5 rounded text-[9px] font-mono border cursor-pointer whitespace-nowrap ${
                    throwOption === opt.id
                      ? 'bg-emerald-600 text-white border-emerald-300 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:bg-slate-800'
                  }`}
                >
                  {opt.icon} {opt.label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1">
              {!webcamActive && (
                <button
                  onClick={() => {
                    sounds.playSelect();
                    setShowAllMoves((v) => !v);
                  }}
                  className={`px-2 py-0.5 rounded text-[8px] font-pixel border cursor-pointer whitespace-nowrap ${
                    showAllMoves
                      ? 'bg-sky-800 text-sky-100 border-sky-400'
                      : 'bg-purple-900/80 text-purple-100 border-purple-400 hover:bg-purple-800'
                  }`}
                >
                  {showAllMoves
                    ? `✨ ${activeFighterProfile.name.toUpperCase()}'S ${signatureMoves.length} SPECIALS`
                    : `🌐 ALL ${ALL_DEFAULT_MOVES.length} MOVES`}
                </button>
              )}
              {webcamActive && (
                <button
                  onClick={() => setWebcamShowAllMoves((v) => !v)}
                  className="px-2 py-0.5 rounded text-[8px] font-pixel bg-amber-900/70 hover:bg-amber-800 text-amber-200 border border-amber-400 cursor-pointer whitespace-nowrap"
                >
                  {webcamShowAllMoves ? '🧬 USE WEBCAM KIT' : '🌐 SHOW ALL DEFAULT MOVES'}
                </button>
              )}
            </div>
          </div>

          <div
            className={`grid gap-1.5 ${
              moveButtons.length <= 8
                ? 'grid-cols-2 sm:grid-cols-4'
                : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
            }`}
          >
            {moveButtons.map((mId, idx) => {
              const mv = ARENA_SPECIAL_MOVES[mId];
              const canCast = hudState.heroKi >= mv.kiCost;
              const extraSlotKeys = ['Z', 'X', 'B'];
              const slotHint =
                !showAllMoves && !webcamActive
                  ? idx < 4
                    ? String(4 + idx)
                    : extraSlotKeys[idx - 4] || mv.keyHint
                  : mv.keyHint;
              return (
                <button
                  key={mv.id}
                  onClick={() => triggerPlayerAction(mv.id)}
                  disabled={!canCast}
                  className={`py-1.5 px-2 rounded-lg border-2 text-left transition-all cursor-pointer active:scale-95 ${
                    canCast
                      ? 'bg-slate-800 hover:bg-slate-700 border-amber-400 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                  title={mv.description}
                >
                  <div className="flex items-center justify-between text-[9px] font-pixel">
                    <span className="truncate">{mv.name}</span>
                    <span className="text-amber-400 ml-1">[{slotHint}]</span>
                  </div>
                  <div className="text-[8px] font-mono text-sky-300 mt-0.5 truncate">
                    {mv.element} · {mv.kiCost}KI · {mv.baseDamage}DMG
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
