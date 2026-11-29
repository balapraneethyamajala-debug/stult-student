import React, { useEffect, useRef } from 'react';
import {
  ArenaStageTheme,
  ArenaVfxEvent,
  FighterRuntimeState,
  FloatingCombatText,
} from '../types/arena';
import { getFighterById } from '../data/arenaRoster';

interface Projectile2D {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  icon: string;
}

interface BattleCanvas2DProps {
  fightersRef: React.MutableRefObject<FighterRuntimeState[]>;
  vfxRef: React.MutableRefObject<ArenaVfxEvent[]>;
  popupsRef: React.MutableRefObject<FloatingCombatText[]>;
  projectilesRef: React.MutableRefObject<Projectile2D[]>;
  shakeRef: React.MutableRefObject<number>;
  stageTheme: ArenaStageTheme;
}

export const BattleCanvas2D: React.FC<BattleCanvas2DProps> = ({
  fightersRef,
  vfxRef,
  popupsRef,
  projectilesRef,
  shakeRef,
  stageTheme,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;

    const drawBackground = (w: number, h: number, floorY: number, t: number) => {
      if (stageTheme === 'NAMEK_CLIFF') {
        // DBZ Namek green sky, blue lakes, jagged plateaus
        const sky = ctx.createLinearGradient(0, 0, 0, floorY);
        sky.addColorStop(0, '#059669');
        sky.addColorStop(0.55, '#34d399');
        sky.addColorStop(1, '#a7f3d0');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, floorY);

        // Namek twin suns
        ctx.fillStyle = 'rgba(254, 240, 138, 0.85)';
        ctx.beginPath();
        ctx.arc(160, 72, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(690, 58, 16, 0, Math.PI * 2);
        ctx.fill();

        // Distant jagged mesas
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.moveTo(0, floorY);
        ctx.lineTo(0, 210);
        ctx.lineTo(95, 165);
        ctx.lineTo(175, 225);
        ctx.lineTo(290, 145);
        ctx.lineTo(395, 215);
        ctx.lineTo(540, 170);
        ctx.lineTo(660, 130);
        ctx.lineTo(770, 200);
        ctx.lineTo(w, 175);
        ctx.lineTo(w, floorY);
        ctx.closePath();
        ctx.fill();

        // Blue Namekian water strip & cliff turf
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, floorY - 26, w, 26);
        const ground = ctx.createLinearGradient(0, floorY, 0, h);
        ground.addColorStop(0, '#10b981');
        ground.addColorStop(0.25, '#047857');
        ground.addColorStop(1, '#064e3b');
        ctx.fillStyle = ground;
        ctx.fillRect(0, floorY, w, h - floorY);
      } else if (stageTheme === 'SHADOW_DOJO') {
        // Shadow Fight dusk dojo silhouette
        const sky = ctx.createLinearGradient(0, 0, 0, floorY);
        sky.addColorStop(0, '#31102f');
        sky.addColorStop(0.6, '#9a3412');
        sky.addColorStop(1, '#f97316');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, floorY);

        // Glowing setting sun
        ctx.fillStyle = 'rgba(254, 215, 170, 0.72)';
        ctx.beginPath();
        ctx.arc(w / 2, floorY - 35, 92, 0, Math.PI * 2);
        ctx.fill();

        // Pagoda silhouette pillars
        ctx.fillStyle = '#1c1917';
        ctx.fillRect(65, 90, 22, floorY - 90);
        ctx.fillRect(w - 87, 90, 22, floorY - 90);
        ctx.fillRect(0, 90, w, 16);

        const ground = ctx.createLinearGradient(0, floorY, 0, h);
        ground.addColorStop(0, '#292524');
        ground.addColorStop(1, '#09090b');
        ctx.fillStyle = ground;
        ctx.fillRect(0, floorY, w, h - floorY);
      } else {
        // Pokemon Sword & Shield Floodlit Arena Stadium
        const sky = ctx.createLinearGradient(0, 0, 0, floorY);
        sky.addColorStop(0, '#0f172a');
        sky.addColorStop(0.6, '#1e3a8a');
        sky.addColorStop(1, '#38bdf8');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, floorY);

        // Stadium crowd tier & floodlights
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(0, floorY - 92, w, 92);
        for (let i = 0; i < 42; i++) {
          ctx.fillStyle = i % 3 === 0 ? '#f43f5e' : i % 2 === 0 ? '#38bdf8' : '#facc15';
          ctx.fillRect(14 + i * 20, floorY - 76 + ((i * 7) % 24), 6, 8);
        }

        // Stadium spotlights
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const sx of [140, 430, 720]) {
          const beam = ctx.createLinearGradient(sx, 20, sx, floorY);
          beam.addColorStop(0, 'rgba(224, 242, 254, 0.32)');
          beam.addColorStop(1, 'rgba(56, 189, 248, 0.02)');
          ctx.fillStyle = beam;
          ctx.beginPath();
          ctx.moveTo(sx - 12, 20);
          ctx.lineTo(sx + 12, 20);
          ctx.lineTo(sx + 90 + Math.sin(t * 1.4 + sx) * 18, floorY);
          ctx.lineTo(sx - 90 + Math.sin(t * 1.4 + sx) * 18, floorY);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Pokemon Stadium Turf & Center Emblem
        const ground = ctx.createLinearGradient(0, floorY, 0, h);
        ground.addColorStop(0, '#16a34a');
        ground.addColorStop(0.35, '#15803d');
        ground.addColorStop(1, '#052e16');
        ctx.fillStyle = ground;
        ctx.fillRect(0, floorY, w, h - floorY);

        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(w / 2, floorY + 34, 150, 22, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    };

    const drawFighter = (f: FighterRuntimeState, floorY: number, t: number) => {
      const palette = getFighterById(f.fighterId);
      const custom = f.customStyle;
      const scaleW = Math.max(0.8, Math.min(1.5, f.bodyScale || palette.bodyScale || 1.0));
      const hairStyle = custom?.hairStyle || palette.hairStyle || 'spiky';
      const primaryColor = custom?.primaryColor || palette.primaryColor;
      const secondaryColor = custom?.secondaryColor || palette.secondaryColor;
      const hairColor = custom?.hairColor || palette.hairColor;
      const skinColor = custom?.skinColor || palette.skinColor;
      const auraColor = custom?.auraColor || palette.auraColor;
      const accessory = custom?.accessory || 'none';
      const isStealth = f.stealthTimer > 0;
      const isHiddenUnderShadow = f.stealthTimer > 15; // First 30s (45s -> 15s) completely hidden under shadow

      // Clamp render coordinates so fighters NEVER vanish offscreen
      const cx = Math.max(40, Math.min(820, f.x));
      const cy = floorY - Math.max(0, Math.min(260, f.y));

      // Ground contact shadow (deepens & ripples during Shadow Sneak)
      const shadowScale = Math.max(0.45, 1 - f.y / 240);
      ctx.fillStyle = isHiddenUnderShadow
        ? 'rgba(76, 29, 149, 0.78)'
        : isStealth
        ? 'rgba(126, 34, 206, 0.55)'
        : 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.ellipse(cx, floorY + 8, 30 * scaleW * shadowScale, 9 * shadowScale, 0, 0, Math.PI * 2);
      ctx.fill();

      if (isHiddenUnderShadow) {
        ctx.save();
        ctx.strokeStyle = f.team === 'A' ? 'rgba(192, 132, 252, 0.85)' : 'rgba(126, 34, 206, 0.45)';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.ellipse(
          cx,
          floorY + 8,
          (34 + Math.sin(t * 7) * 4) * scaleW,
          11,
          0,
          0,
          Math.PI * 2
        );
        ctx.stroke();
        if (f.team === 'A') {
          ctx.fillStyle = '#e9d5ff';
          ctx.font = 'bold 9px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`🌑 UNDER SHADOW (${Math.ceil(f.stealthTimer - 15)}s)`, cx, floorY + 26);
        }
        ctx.restore();
        return; // Completely unseen & invisible for first 30 seconds!
      }

      // DBZ Flame Aura when charging, buffed, or using Psychic
      if (f.charging || f.attackBuff > 1.05 || f.action === 'psychic') {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const activeAura =
          f.action === 'psychic' ? '#e879f9' : f.charging ? '#fde047' : auraColor;
        for (let i = 0; i < 6; i++) {
          const flameH = 92 + Math.sin(t * 18 + i * 1.3) * 18;
          const grad = ctx.createRadialGradient(cx, cy - 42, 6, cx, cy - 45, 52 * scaleW);
          grad.addColorStop(0, 'rgba(255,255,255,0.85)');
          grad.addColorStop(0.45, activeAura + '99');
          grad.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.ellipse(
            cx + Math.sin(t * 14 + i) * 7,
            cy - flameH * 0.45,
            34 * scaleW,
            flameH * 0.58,
            0,
            0,
            Math.PI * 2
          );
          ctx.fill();
        }
        if (f.charging) {
          ctx.fillStyle = '#fef08a';
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 3;
          ctx.font = 'bold 16px sans-serif';
          const rumbleY = cy - 96 + Math.sin(t * 25) * 3;
          ctx.strokeText('コゴゴ…', cx - 44, rumbleY);
          ctx.fillText('コゴゴ…', cx - 44, rumbleY);
        }
        ctx.restore();
      }

      // Shadow Sneak Cloak floating wisps (after 30s hidden phase)
      if (isStealth) {
        ctx.save();
        for (let i = 0; i < 5; i++) {
          const ang = t * 5 + i * 1.25;
          ctx.fillStyle = 'rgba(168, 85, 247, 0.55)';
          ctx.beginPath();
          ctx.arc(cx + Math.cos(ang) * 26 * scaleW, cy - 42 + Math.sin(ang * 1.6) * 24, 5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Shadow Fight dash afterimage trails
      if (f.action === 'dash') {
        ctx.save();
        for (let stepIdx = 1; stepIdx <= 3; stepIdx++) {
          ctx.globalAlpha = 0.36 - stepIdx * 0.09;
          ctx.fillStyle = auraColor;
          ctx.beginPath();
          ctx.roundRect(cx - f.facing * (stepIdx * 24) - 14 * scaleW, cy - 78, 28 * scaleW, 72, 10);
          ctx.fill();
        }
        ctx.restore();
      }

      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(f.facing, 1);

      // Stealth Cloak opacity after initial 30s hidden period
      if (isStealth) {
        ctx.globalAlpha = 0.42;
      }

      if (f.action === 'ko') {
        ctx.translate(0, -14);
        ctx.rotate(-Math.PI / 2);
      } else if (f.action === 'hurt') {
        ctx.rotate(-0.22);
      } else if (f.action === 'dash') {
        ctx.rotate(0.24);
      }

      if (f.hitFlash > 0) {
        ctx.filter = 'brightness(2.2) contrast(1.4)';
      }

      // Rollout spinning ball animation
      if (f.action === 'rollout') {
        ctx.save();
        ctx.translate(0, -34);
        ctx.rotate(t * 24);
        const radius = 28 * scaleW;
        ctx.fillStyle = isStealth ? '#581c87' : primaryColor;
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Spinning rock stripes
        ctx.strokeStyle = secondaryColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, radius * 0.6, 0, Math.PI * 1.3);
        ctx.stroke();
        ctx.restore();
      } else {
        const walkCycle = f.action === 'walk' ? Math.sin(t * 14) : 0;
        const crouchOffset = f.action === 'crouch' || f.blocking ? 14 : 0;
        const torsoHalfW = 14 * scaleW;
        const limbW = 8.5 * Math.min(1.3, Math.max(0.85, scaleW));

        // Crisp dark outline behind fighter so they NEVER blend into dark backgrounds
        ctx.shadowColor = isStealth ? '#c084fc' : 'rgba(255,255,255,0.35)';
        ctx.shadowBlur = isStealth ? 12 : 4;

        // Legs
        ctx.lineCap = 'round';
        ctx.lineWidth = limbW + 1.5;
        ctx.strokeStyle = isStealth ? '#3b0764' : secondaryColor;
        if (f.action === 'kick') {
          ctx.beginPath();
          ctx.moveTo(-6 * scaleW, -34 + crouchOffset);
          ctx.lineTo(-14 * scaleW, -4);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(4 * scaleW, -36);
          ctx.lineTo(42, -56);
          ctx.stroke();
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(44, -57, 6, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.moveTo(-6 * scaleW, -32 + crouchOffset);
          ctx.lineTo(-10 * scaleW - walkCycle * 12, -3);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(6 * scaleW, -32 + crouchOffset);
          ctx.lineTo(10 * scaleW + walkCycle * 12, -3);
          ctx.stroke();
        }

        // Torso / Martial Arts Gi (scales visibly for Heavy/Fat vs Slim)
        ctx.fillStyle = isStealth ? '#4c1d95' : primaryColor;
        ctx.beginPath();
        ctx.roundRect(-torsoHalfW, -66 + crouchOffset, torsoHalfW * 2, 36 - crouchOffset * 0.4, 8 * scaleW);
        ctx.fill();

        // Heavy belly highlight / Gi lapel
        if (scaleW >= 1.2) {
          ctx.fillStyle = 'rgba(255,255,255,0.16)';
          ctx.beginPath();
          ctx.ellipse(2, -48 + crouchOffset, torsoHalfW * 0.72, 12, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Waist Belt / Sash
        ctx.fillStyle = isStealth ? '#c084fc' : auraColor;
        ctx.fillRect(-torsoHalfW, -38 + crouchOffset, torsoHalfW * 2, 5);

        // Optional flowing scarf accessory
        if (accessory === 'scarf') {
          ctx.fillStyle = '#f43f5e';
          ctx.fillRect(-torsoHalfW - 4, -67 + crouchOffset, torsoHalfW * 2 + 6, 6);
          ctx.beginPath();
          ctx.moveTo(-torsoHalfW, -64 + crouchOffset);
          ctx.lineTo(-torsoHalfW - 18, -50 + Math.sin(t * 10) * 4 + crouchOffset);
          ctx.lineTo(-torsoHalfW - 6, -45 + crouchOffset);
          ctx.closePath();
          ctx.fill();
        }

        // Head
        const headR = 13 * Math.min(1.14, 0.9 + scaleW * 0.1);
        ctx.fillStyle = isStealth ? '#2e1065' : skinColor;
        ctx.beginPath();
        ctx.arc(0, -79 + crouchOffset, headR, 0, Math.PI * 2);
        ctx.fill();

        // Hairstyles (spiky, twintail, hood, slick, headband)
        ctx.fillStyle = isStealth ? '#581c87' : f.charging ? '#facc15' : hairColor;
        if (hairStyle === 'twintail') {
          ctx.beginPath();
          ctx.arc(0, -83 + crouchOffset, headR + 1, Math.PI, 0);
          ctx.fill();
          // Twin tails
          ctx.beginPath();
          ctx.ellipse(-15, -75 + crouchOffset + Math.sin(t * 9) * 2, 5, 13, 0.25, 0, Math.PI * 2);
          ctx.ellipse(12, -77 + crouchOffset, 4, 10, -0.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (hairStyle === 'hood') {
          ctx.beginPath();
          ctx.arc(-2, -80 + crouchOffset, headR + 4, Math.PI * 0.72, Math.PI * 2.1);
          ctx.closePath();
          ctx.fill();
        } else if (hairStyle === 'slick') {
          ctx.beginPath();
          ctx.ellipse(-1, -88 + crouchOffset, headR + 2, 7, -0.1, 0, Math.PI * 2);
          ctx.fill();
        } else if (hairStyle === 'headband') {
          ctx.beginPath();
          ctx.arc(0, -83 + crouchOffset, headR, Math.PI, 0);
          ctx.fill();
          ctx.fillStyle = '#ef4444';
          ctx.fillRect(-headR, -86 + crouchOffset, headR * 2, 4.5);
        } else {
          // Spiky anime hair
          ctx.beginPath();
          ctx.moveTo(-14, -82 + crouchOffset);
          ctx.lineTo(-18, -96 + crouchOffset);
          ctx.lineTo(-7, -91 + crouchOffset);
          ctx.lineTo(0, -104 + crouchOffset);
          ctx.lineTo(8, -91 + crouchOffset);
          ctx.lineTo(18, -96 + crouchOffset);
          ctx.lineTo(13, -81 + crouchOffset);
          ctx.closePath();
          ctx.fill();
        }

        // Glowing Gengar/Lynx eyes in Stealth OR Optic Laser Visor OR standard eyes
        if (isStealth) {
          ctx.fillStyle = '#e879f9';
          ctx.fillRect(3, -82 + crouchOffset, 7, 3.5);
        } else if (accessory === 'visor') {
          ctx.fillStyle = custom?.laserColor || '#ef4444';
          ctx.fillRect(1, -83 + crouchOffset, 12, 4.5);
        } else {
          ctx.fillStyle = f.activeMove === 'laser_vision' ? custom?.laserColor || '#ef4444' : '#0f172a';
          ctx.fillRect(4, -82 + crouchOffset, 6, 3);
        }

        if (accessory === 'halo') {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.ellipse(0, -106 + crouchOffset, 11, 3.5, 0, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Arms & Fists (crisp pose for punch, kick, throw, psychic, dash, block, idle)
        ctx.strokeStyle = isStealth ? '#3b0764' : skinColor;
        ctx.lineWidth = limbW;
        if (f.action === 'punch') {
          ctx.beginPath();
          ctx.moveTo(6 * scaleW, -58 + crouchOffset);
          ctx.lineTo(44, -62 + crouchOffset);
          ctx.stroke();
          ctx.fillStyle = auraColor;
          ctx.beginPath();
          ctx.arc(48, -62 + crouchOffset, 9 * Math.min(1.25, scaleW), 0, Math.PI * 2);
          ctx.fill();
          // Punch shock arc
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(48, -62 + crouchOffset, 15, -Math.PI * 0.4, Math.PI * 0.4);
          ctx.stroke();
        } else if (f.action === 'throw') {
          // Dynamic overhead heave & forward follow-through
          ctx.beginPath();
          ctx.moveTo(4 * scaleW, -58 + crouchOffset);
          ctx.lineTo(28, -82 + crouchOffset);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-4 * scaleW, -56 + crouchOffset);
          ctx.lineTo(20, -76 + crouchOffset);
          ctx.stroke();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(16, -68 + crouchOffset, 22, -Math.PI * 0.65, 0.25);
          ctx.stroke();
        } else if (f.action === 'psychic') {
          // Telekinetic outstretched arms & glowing magenta palm rings
          ctx.beginPath();
          ctx.moveTo(6 * scaleW, -56);
          ctx.lineTo(34, -64);
          ctx.stroke();
          ctx.fillStyle = '#e879f9';
          ctx.beginPath();
          ctx.arc(36, -64, 9, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.action === 'special') {
          if (f.activeMove === 'aura_spear') {
            if (f.movePhase < 0.25) {
              // Phase 1: Both arms pulled back, palms cupped at waist charging ki orb
              ctx.beginPath();
              ctx.moveTo(4 * scaleW, -56 + crouchOffset);
              ctx.lineTo(-14 * scaleW, -42 + crouchOffset);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(-4 * scaleW, -58 + crouchOffset);
              ctx.lineTo(-10 * scaleW, -46 + crouchOffset);
              ctx.stroke();
              const orbX = -12 * scaleW;
              const orbY = -44 + crouchOffset;
              const chargeGrad = ctx.createRadialGradient(orbX, orbY, 2, orbX, orbY, 20);
              chargeGrad.addColorStop(0, '#ffffff');
              chargeGrad.addColorStop(0.55, '#38bdf8');
              chargeGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
              ctx.fillStyle = chargeGrad;
              ctx.beginPath();
              ctx.arc(orbX, orbY, 20, 0, Math.PI * 2);
              ctx.fill();
            } else {
              // Phase 2: Both arms thrust straight forward cupping the beam origin
              ctx.beginPath();
              ctx.moveTo(6 * scaleW, -56 + crouchOffset);
              ctx.lineTo(34, -54 + crouchOffset);
              ctx.stroke();
              ctx.beginPath();
              ctx.moveTo(-2 * scaleW, -58 + crouchOffset);
              ctx.lineTo(32, -60 + crouchOffset);
              ctx.stroke();
              ctx.fillStyle = '#e0f2fe';
              ctx.beginPath();
              ctx.arc(34, -57 + crouchOffset, 9, 0, Math.PI * 2);
              ctx.fill();
            }
          } else {
            ctx.beginPath();
            ctx.moveTo(4 * scaleW, -56 + crouchOffset);
            ctx.lineTo(32, -58 + crouchOffset);
            ctx.stroke();
          }
        } else if (f.action === 'dash') {
          // Arms swept back in Shadow Fight sprint
          ctx.beginPath();
          ctx.moveTo(-4 * scaleW, -56);
          ctx.lineTo(-26 * scaleW, -44);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(6 * scaleW, -54);
          ctx.lineTo(-16 * scaleW, -40);
          ctx.stroke();
        } else if (f.blocking) {
          ctx.beginPath();
          ctx.moveTo(8 * scaleW, -56 + crouchOffset);
          ctx.lineTo(16 * scaleW, -74 + crouchOffset);
          ctx.stroke();
        } else {
          ctx.beginPath();
          ctx.moveTo(-6 * scaleW, -56 + crouchOffset);
          ctx.lineTo(-16 * scaleW, -40 + crouchOffset);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(8 * scaleW, -56 + crouchOffset);
          ctx.lineTo(18 * scaleW + walkCycle * 6, -44 + crouchOffset);
          ctx.stroke();
        }

        // Guard Hex Shield
        if (f.blocking) {
          ctx.strokeStyle = '#38bdf8';
          ctx.fillStyle = 'rgba(56, 189, 248, 0.22)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(16 * scaleW, -52 + crouchOffset, 30 * scaleW, -Math.PI / 2, Math.PI / 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      ctx.restore();

      // Overhead Nameplate + Stealth Countdown Badge
      ctx.fillStyle = isStealth ? '#d8b4fe' : f.team === 'A' ? '#38bdf8' : '#f87171';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(
        isStealth ? `👻 ${f.name.toUpperCase()} (${Math.ceil(f.stealthTimer)}s)` : f.name.toUpperCase(),
        cx,
        cy - 112
      );
    };

    const drawVfx = (vfx: ArenaVfxEvent, floorY: number) => {
      const p = Math.min(1, vfx.elapsed / vfx.duration);
      ctx.save();

      if (vfx.moveId === 'earth_power') {
        const tx = vfx.targetX;
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(vfx.startX, floorY + 4);
        ctx.lineTo((vfx.startX + tx) / 2, floorY + 12);
        ctx.lineTo(tx, floorY + 3);
        ctx.stroke();

        for (let i = -2; i <= 2; i++) {
          const px = tx + i * 26;
          const pillarH = Math.sin(p * Math.PI) * (135 - Math.abs(i) * 22);
          const grad = ctx.createLinearGradient(px, floorY - pillarH, px, floorY + 10);
          grad.addColorStop(0, '#fef08a');
          grad.addColorStop(0.5, '#f97316');
          grad.addColorStop(1, '#b91c1c');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.moveTo(px - 14, floorY + 6);
          ctx.lineTo(px, floorY - pillarH);
          ctx.lineTo(px + 14, floorY + 6);
          ctx.closePath();
          ctx.fill();
        }
      } else if (vfx.moveId === 'thunder') {
        const tx = vfx.targetX;
        ctx.fillStyle = 'rgba(30, 27, 75, 0.85)';
        ctx.beginPath();
        ctx.arc(tx - 24, 62, 26, 0, Math.PI * 2);
        ctx.arc(tx + 8, 52, 32, 0, Math.PI * 2);
        ctx.arc(tx + 36, 66, 24, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = p < 0.5 ? '#ffffff' : '#facc15';
        ctx.lineWidth = 7 * (1 - p * 0.5);
        ctx.beginPath();
        ctx.moveTo(tx, 65);
        ctx.lineTo(tx - 18, 130);
        ctx.lineTo(tx + 16, 185);
        ctx.lineTo(tx - 14, 245);
        ctx.lineTo(tx + 6, floorY);
        ctx.stroke();

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(tx, floorY + 4, 20 + p * 75, 10 + p * 18, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (vfx.moveId === 'close_combat') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = 'rgba(255,255,255,0.45)';
        ctx.lineWidth = 2;
        for (let i = 0; i < 10; i++) {
          const ly = 60 + i * 32;
          ctx.beginPath();
          ctx.moveTo(0, ly);
          ctx.lineTo(860, ly - 55);
          ctx.stroke();
        }
        for (let i = 0; i < 6; i++) {
          const angle = i * 1.1 + p * 8;
          const bx = vfx.targetX + Math.cos(angle) * 32;
          const by = floorY - 52 + Math.sin(angle * 1.7) * 28;
          ctx.fillStyle = i % 2 === 0 ? '#fb7185' : '#fef08a';
          ctx.beginPath();
          ctx.arc(bx, by, 16 * (1 - p * 0.4), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (vfx.moveId === 'kamehameha') {
        // Classic DBZ Kamehameha from reference video: glowing sphere at hands + crisp cyan-white beam + impact orb
        ctx.globalCompositeOperation = 'lighter';
        const sx = vfx.startX + vfx.facing * 26;
        const sy = floorY - 56 - vfx.startY;
        const beamLen = Math.min(620, p * 1200) * vfx.facing;

        const orbGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 38);
        orbGrad.addColorStop(0, '#ffffff');
        orbGrad.addColorStop(0.5, '#38bdf8');
        orbGrad.addColorStop(1, 'rgba(56,189,248,0)');
        ctx.fillStyle = orbGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, 38, 0, Math.PI * 2);
        ctx.fill();

        const beamH = 44 * (1 - p * 0.25);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.72)';
        ctx.fillRect(Math.min(sx, sx + beamLen), sy - beamH / 2, Math.abs(beamLen), beamH);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(Math.min(sx, sx + beamLen), sy - beamH / 4, Math.abs(beamLen), beamH / 2);

        const endX = sx + beamLen;
        ctx.fillStyle = 'rgba(224, 242, 254, 0.75)';
        ctx.beginPath();
        ctx.arc(endX, sy, 28 + Math.sin(p * 18) * 10, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'aura_spear') {
        ctx.globalCompositeOperation = 'lighter';
        if (p < 0.24) {
          // Charge Phase: Swirling bluish-white sphere cupped at waist
          const hx = vfx.startX - vfx.facing * 12;
          const hy = floorY - 44 - vfx.startY;
          const pulseR = 22 + Math.sin(p * 42) * 5;
          const cGrad = ctx.createRadialGradient(hx, hy, 3, hx, hy, pulseR * 1.45);
          cGrad.addColorStop(0, '#ffffff');
          cGrad.addColorStop(0.45, '#bae6fd');
          cGrad.addColorStop(0.75, '#38bdf8');
          cGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = cGrad;
          ctx.beginPath();
          ctx.arc(hx, hy, pulseR * 1.45, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#e0f2fe';
          ctx.lineWidth = 2;
          for (let i = 0; i < 4; i++) {
            const ang = p * 18 + (i * Math.PI) / 2;
            ctx.beginPath();
            ctx.arc(hx, hy, pulseR + 6, ang, ang + 0.9);
            ctx.stroke();
          }
        } else {
          // Fire Phase: Massive bluish-white beam passing directly through thrust cupped hands
          const bp = Math.min(1, (p - 0.24) / 0.32);
          const fade = p > 0.84 ? Math.max(0.12, 1 - (p - 0.84) / 0.16) : 1;
          const sx = vfx.startX + vfx.facing * 32;
          const sy = floorY - 56 - vfx.startY;
          const beamDist = Math.min(680, bp * 760);
          const beamLen = beamDist * vfx.facing;

          // Glowing beam starting right inside her cupped palms
          const beamStartX = vfx.facing === 1 ? sx - 6 : sx + beamLen;
          const beamW = beamDist + 6;
          const beamH = 52 * fade;

          ctx.fillStyle = `rgba(56, 189, 248, ${0.65 * fade})`;
          ctx.fillRect(beamStartX, sy - beamH / 2, beamW, beamH);
          ctx.fillStyle = `rgba(186, 230, 253, ${0.85 * fade})`;
          ctx.fillRect(beamStartX, sy - (beamH * 0.65) / 2, beamW, beamH * 0.65);
          ctx.fillStyle = `rgba(255, 255, 255, ${0.98 * fade})`;
          ctx.fillRect(beamStartX, sy - (beamH * 0.36) / 2, beamW, beamH * 0.36);

          // Traveling shockwave rings sliding along the beam
          ctx.strokeStyle = `rgba(224, 242, 254, ${0.9 * fade})`;
          ctx.lineWidth = 3.5;
          for (let i = 0; i < 3; i++) {
            const frac = (p * 2.2 + i * 0.33) % 1;
            const rx = sx + beamLen * frac;
            ctx.beginPath();
            ctx.ellipse(rx, sy, 8, (beamH * 0.68) + 4, 0, 0, Math.PI * 2);
            ctx.stroke();
          }

          // Bright bluish-white sphere right inside her cupped hands
          const orbGrad = ctx.createRadialGradient(sx, sy, 4, sx, sy, 44 * fade);
          orbGrad.addColorStop(0, '#ffffff');
          orbGrad.addColorStop(0.45, '#bae6fd');
          orbGrad.addColorStop(0.75, '#38bdf8');
          orbGrad.addColorStop(1, 'rgba(56,189,248,0)');
          ctx.fillStyle = orbGrad;
          ctx.beginPath();
          ctx.arc(sx, sy, 44 * fade, 0, Math.PI * 2);
          ctx.fill();

          // End impact explosion flare
          const endX = sx + beamLen;
          const flareR = (38 + Math.sin(p * 24) * 10) * fade;
          const flareGrad = ctx.createRadialGradient(endX, sy, 4, endX, sy, flareR);
          flareGrad.addColorStop(0, '#ffffff');
          flareGrad.addColorStop(0.55, 'rgba(56, 189, 248, 0.85)');
          flareGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = flareGrad;
          ctx.beginPath();
          ctx.arc(endX, sy, flareR, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (vfx.moveId === 'laser_vision') {
        // Twin high-energy optic beams shooting from eye height
        ctx.globalCompositeOperation = 'lighter';
        const eyeX = vfx.startX + vfx.facing * 8;
        const eyeY = floorY - 80 - vfx.startY;
        const endX = eyeX + vfx.facing * Math.min(600, p * 1450);

        for (const offsetY of [-4, 4]) {
          ctx.strokeStyle = vfx.color || '#ef4444';
          ctx.lineWidth = 9 * (1 - p * 0.35);
          ctx.beginPath();
          ctx.moveTo(eyeX, eyeY + offsetY);
          ctx.lineTo(endX, eyeY + offsetY * 0.4);
          ctx.stroke();

          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 3 * (1 - p * 0.35);
          ctx.beginPath();
          ctx.moveTo(eyeX, eyeY + offsetY);
          ctx.lineTo(endX, eyeY + offsetY * 0.4);
          ctx.stroke();
        }

        // Eye muzzle spark & target burn ring
        ctx.fillStyle = vfx.accentColor || '#fde047';
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 12 * (1 - p * 0.4), 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(vfx.targetX, floorY - 62, 22 * Math.sin(p * Math.PI), 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'body_slam') {
        // Heavy kinetic ground shockwave
        const tx = vfx.targetX;
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#f97316';
        ctx.lineWidth = 8 * (1 - p);
        ctx.beginPath();
        ctx.ellipse(tx, floorY + 2, 24 + p * 115, 10 + p * 26, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(254, 243, 199, 0.55)';
        ctx.beginPath();
        ctx.arc(tx, floorY - 22, 34 * Math.sin(p * Math.PI), 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'rollout') {
        // Spinning dust trail + golden boulder sparks
        for (let i = 0; i < 6; i++) {
          const rx = vfx.startX + (vfx.targetX - vfx.startX) * (p * (i / 5));
          ctx.fillStyle = i % 2 === 0 ? 'rgba(217, 119, 6, 0.65)' : 'rgba(254, 215, 170, 0.7)';
          ctx.beginPath();
          ctx.arc(rx, floorY - 18 - (i % 2) * 10, 14 * (1 - p * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (vfx.moveId === 'seismic_toss') {
        // Orbital slam arc + massive seismic ring
        const tx = vfx.targetX;
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(tx, floorY - 110, 88, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(234, 88, 12, 0.75)';
        ctx.beginPath();
        ctx.ellipse(tx, floorY + 4, 30 + p * 140, 12 + p * 32, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'shadow_sneak') {
        // Gengar/Lynx Violet Phantom Cloak Burst
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 7 * (1 - p * 0.4);
        ctx.beginPath();
        ctx.arc(vfx.startX, floorY - 48, 22 + p * 65, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = 'rgba(126, 34, 206, 0.45)';
        ctx.beginPath();
        ctx.arc(vfx.targetX, floorY - 48, 42 * Math.sin(p * Math.PI), 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'teleport') {
        // Instant Transmission spatial warp rings
        ctx.globalCompositeOperation = 'lighter';
        for (const wx of [vfx.startX, vfx.targetX]) {
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 5 * (1 - p * 0.6);
          ctx.beginPath();
          ctx.ellipse(wx, floorY - 48, 22 + p * 26, 48 * (1 - p * 0.4), 0, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(vfx.startX, floorY - 48);
        ctx.lineTo(vfx.targetX, floorY - 48);
        ctx.stroke();
      } else if (vfx.moveId === 'psychic') {
        // Telekinetic Psychic waves & multi-slam shockwaves
        ctx.globalCompositeOperation = 'lighter';
        const sy = floorY - 56 - vfx.startY;
        const ty = floorY - 48 - vfx.targetY;
        // Expanding psychic rings between caster & rival
        for (let i = 0; i < 4; i++) {
          const frac = (i + p * 2.5) / 4;
          const rx = vfx.startX + (vfx.targetX - vfx.startX) * Math.min(1, frac % 1);
          const ry = sy + (ty - sy) * Math.min(1, frac % 1);
          ctx.strokeStyle = i % 2 === 0 ? '#d946ef' : '#f0abfc';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(rx, ry, 18 + Math.sin(p * Math.PI * 4 + i) * 10, 0, Math.PI * 2);
          ctx.stroke();
        }
        // Floor slam crater waves
        ctx.strokeStyle = '#e879f9';
        ctx.lineWidth = 6 * (1 - p * 0.3);
        ctx.beginPath();
        ctx.ellipse(vfx.targetX, floorY + 3, 28 + Math.abs(Math.sin(p * Math.PI * 3)) * 110, 12 + p * 20, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (vfx.moveId === 'shadow_strike') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#c084fc';
        ctx.lineWidth = 10 * (1 - p);
        ctx.beginPath();
        ctx.arc(vfx.targetX, floorY - 52, 58, -Math.PI * 0.75, Math.PI * 0.35);
        ctx.stroke();
        ctx.strokeStyle = '#f43f5e';
        ctx.lineWidth = 5 * (1 - p);
        ctx.beginPath();
        ctx.arc(vfx.targetX, floorY - 52, 42, -Math.PI * 0.6, Math.PI * 0.45);
        ctx.stroke();
      } else if (vfx.moveId === 'void_rift' || vfx.moveId === 'gravity_crush') {
        // Dark Gravitational Singularity Vortex
        const tx = vfx.targetX;
        const rad = 52 * Math.sin(p * Math.PI);
        ctx.fillStyle = '#09090b';
        ctx.beginPath();
        ctx.arc(tx, floorY - 54, Math.max(8, rad * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = i % 2 === 0 ? vfx.color : vfx.accentColor;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.ellipse(tx, floorY - 54, Math.max(12, rad + i * 16), 18 + i * 8, p * 4 + i, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (vfx.moveId === 'phantom_clone') {
        // Twin Spectral Shadow Clones + Cross Slashes
        ctx.globalCompositeOperation = 'lighter';
        for (const side of [-1, 1]) {
          const sx = vfx.targetX + side * (55 * (1 - p));
          ctx.fillStyle = 'rgba(109, 40, 217, 0.55)';
          ctx.fillRect(sx - 12, floorY - 82, 24, 72);
          ctx.strokeStyle = '#f43f5e';
          ctx.lineWidth = 6 * (1 - p * 0.5);
          ctx.beginPath();
          ctx.moveTo(vfx.targetX - side * 38, floorY - 85);
          ctx.lineTo(vfx.targetX + side * 38, floorY - 22);
          ctx.stroke();
        }
      } else if (
        vfx.moveId === 'eclipse_beam' ||
        vfx.moveId === 'aurora_ray' ||
        vfx.moveId === 'plasma_railgun' ||
        vfx.moveId === 'spirit_dragon'
      ) {
        // Signature Energy / Aurora / Railgun / Dragon Beams
        ctx.globalCompositeOperation = 'lighter';
        const sx = vfx.startX + vfx.facing * 24;
        const sy = floorY - 56 - vfx.startY;
        const len = Math.min(620, p * 1320) * vfx.facing;
        const beamH = (vfx.moveId === 'spirit_dragon' ? 52 : 38) * (1 - p * 0.25);

        ctx.fillStyle = vfx.color;
        ctx.fillRect(Math.min(sx, sx + len), sy - beamH / 2, Math.abs(len), beamH);
        ctx.fillStyle = vfx.accentColor;
        ctx.fillRect(Math.min(sx, sx + len), sy - beamH / 4, Math.abs(len), beamH / 2);

        if (vfx.moveId === 'plasma_railgun') {
          for (let r = 1; r <= 4; r++) {
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.ellipse(sx + vfx.facing * (r * 72), sy, 8, 28, 0, 0, Math.PI * 2);
            ctx.stroke();
          }
        } else if (vfx.moveId === 'spirit_dragon') {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(sx + len, sy, 36 + Math.sin(p * 16) * 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (vfx.moveId === 'prism_heal') {
        // Healing Lotus & Radiant Emerald-Pink Waves
        ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 6; i++) {
          const ang = (i / 6) * Math.PI * 2 + p * 3;
          const r = 18 + p * 75;
          ctx.fillStyle = i % 2 === 0 ? '#34d399' : '#f472b6';
          ctx.beginPath();
          ctx.arc(vfx.startX + Math.cos(ang) * r, floorY - 46 + Math.sin(ang) * 28, 10 * (1 - p * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (vfx.moveId === 'frost_nova' || vfx.moveId === 'crystal_aegis') {
        // Sub-zero Frost Ring / Emerald Diamond Crystal Shards
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = vfx.color;
        ctx.lineWidth = 6 * (1 - p * 0.4);
        ctx.beginPath();
        ctx.ellipse(vfx.targetX, floorY - 24, 24 + p * 125, 16 + p * 45, 0, 0, Math.PI * 2);
        ctx.stroke();
        for (let i = -2; i <= 2; i++) {
          const cx = vfx.targetX + i * 28;
          const sh = Math.sin(p * Math.PI) * 76;
          ctx.fillStyle = vfx.accentColor;
          ctx.beginPath();
          ctx.moveTo(cx - 10, floorY);
          ctx.lineTo(cx, floorY - sh);
          ctx.lineTo(cx + 10, floorY);
          ctx.closePath();
          ctx.fill();
        }
      } else if (vfx.moveId === 'starfall_rain' || vfx.moveId === 'meteor_quaker') {
        // Orbital Star Shards / Astral Meteor Shower
        ctx.globalCompositeOperation = 'lighter';
        const count = vfx.moveId === 'meteor_quaker' ? 2 : 5;
        for (let i = 0; i < count; i++) {
          const mx = vfx.targetX + (i - Math.floor(count / 2)) * 34;
          const dropY = 30 + p * (floorY - 35);
          ctx.strokeStyle = vfx.accentColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(mx - 28, dropY - 55);
          ctx.lineTo(mx, dropY);
          ctx.stroke();
          ctx.fillStyle = vfx.color;
          ctx.beginPath();
          ctx.arc(mx, dropY, vfx.moveId === 'meteor_quaker' ? 22 : 12, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (vfx.moveId === 'magma_geyser') {
        // Towering Molten Lava Pillars
        ctx.globalCompositeOperation = 'lighter';
        for (let i = -1; i <= 1; i++) {
          const gx = vfx.targetX + i * 38;
          const gh = Math.sin(p * Math.PI) * 185;
          ctx.fillStyle = '#ea580c';
          ctx.fillRect(gx - 14, floorY - gh, 28, gh);
          ctx.fillStyle = '#fde047';
          ctx.fillRect(gx - 6, floorY - gh, 12, gh);
        }
      } else if (vfx.moveId === 'crimson_spirit_bomb') {
        // Giant Blazing Fireball Sphere
        ctx.globalCompositeOperation = 'lighter';
        const bx = vfx.startX + (vfx.targetX - vfx.startX) * Math.min(1, p * 1.4);
        const by = floorY - 120 + p * 78;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(bx, by, 38 + Math.sin(p * 12) * 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(bx, by, 20, 0, Math.PI * 2);
        ctx.fill();
      } else if (vfx.moveId === 'flame_cyclone' || vfx.moveId === 'tempest_gale') {
        // Swirling Tornado / Fire Vortex Ribbons
        ctx.globalCompositeOperation = 'lighter';
        const vx = vfx.moveId === 'tempest_gale' ? vfx.startX + (vfx.targetX - vfx.startX) * p : vfx.startX;
        for (let i = 0; i < 6; i++) {
          ctx.strokeStyle = i % 2 === 0 ? vfx.color : vfx.accentColor;
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.ellipse(vx, floorY - 22 - i * 24, 18 + i * 9, 9, p * 6 + i, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (vfx.moveId === 'cyber_emp') {
        // Neon Cyan Electromagnetic Pulse Dome
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 7 * (1 - p * 0.4);
        ctx.beginPath();
        ctx.arc(vfx.startX, floorY - 46, 30 + p * 185, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(vfx.targetX, floorY - 46, 32 * Math.sin(p * Math.PI), 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    };

    const render = () => {
      time += 0.016;
      const w = canvas.width;
      const h = canvas.height;
      const floorY = h - 72;

      ctx.save();
      if (shakeRef.current > 0.2) {
        const sx = (Math.random() - 0.5) * shakeRef.current;
        const sy = (Math.random() - 0.5) * shakeRef.current;
        ctx.translate(sx, sy);
        shakeRef.current *= 0.86;
      } else {
        shakeRef.current = 0;
      }

      drawBackground(w, h, floorY, time);

      // Draw fighters
      for (const f of fightersRef.current) {
        drawFighter(f, floorY, time);
      }

      // Draw throwable projectiles
      for (const proj of projectilesRef.current) {
        ctx.font = '26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(proj.icon, proj.x, floorY - proj.y);
      }

      // Draw elemental/anime VFX
      for (const v of vfxRef.current) {
        drawVfx(v, floorY);
      }

      // Draw floating damage / parry popups
      for (const pop of popupsRef.current) {
        ctx.save();
        ctx.font = pop.isCrit ? 'bold 18px monospace' : 'bold 14px monospace';
        ctx.textAlign = 'center';
        ctx.strokeStyle = '#020617';
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, floorY - pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, floorY - pop.y);
        ctx.restore();
      }

      ctx.restore();
      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [fightersRef, vfxRef, popupsRef, projectilesRef, shakeRef, stageTheme]);

  return (
    <canvas
      ref={canvasRef}
      width={860}
      height={390}
      className="w-full h-[360px] md:h-[390px] bg-slate-950 block rounded-b-none"
    />
  );
};
