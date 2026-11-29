import React, { useState, useEffect, useRef } from 'react';
import { sounds, voiceNarration } from '../utils/audio';

interface CinematicIntroProps {
  onComplete: () => void;
  onOpenGuide?: () => void;
}

interface SceneData {
  id: number;
  actTitle: string;
  theme: 'heartbeat' | 'accusation' | 'bullying' | 'intellect' | 'tuition' | 'hospital1' | 'beating' | 'rebirth' | 'hitrun' | 'hospital2';
  duration: number; // in seconds
  subtitle: string;
  speaker?: string;
  tagline: string;
  narrationText: string;
}

const INTRO_SCENES: SceneData[] = [
  {
    id: 1,
    actTitle: 'PROLOGUE · THE VOID',
    theme: 'heartbeat',
    duration: 6.5,
    speaker: 'NARRATOR',
    subtitle: '“Sometimes, the person you try to save… isn’t the person who needs saving.”',
    tagline: 'Before the rumors. Before the scars. A good student believed in justice.',
    narrationText: 'I was once a student who believed in righteousness. I believed that when someone suffers, a hero must step forward. But sometimes... the person you try to save, is not the person who needs saving.',
  },
  {
    id: 2,
    actTitle: 'ACT I · THE GOOD INTENTION',
    theme: 'accusation',
    duration: 6.5,
    speaker: 'THE ACCUSERS',
    subtitle: '“He’s the bully! He attacked him!” — No one listened. The story was decided.',
    tagline: 'A student who stepped in to stop bullying was framed as the aggressor.',
    narrationText: 'I stepped between the bullies to protect a crying classmate. But the classroom doors flew open. The crowd pointed their fingers at me. They called me the bully. Nobody investigated. The verdict was decided before I could speak.',
  },
  {
    id: 3,
    actTitle: 'ACT II · THE NIGHTMARE',
    theme: 'bullying',
    duration: 6.5,
    speaker: 'NARRATOR',
    subtitle: 'Food ruined. Belongings stolen. Blamed at school, scolded at home.',
    tagline: 'He wasn’t fighting enemies; he was fighting a world that chose his guilt.',
    narrationText: 'From that day forth, torment became my daily shadow. My lunch was ruined. My clothes torn. The teachers scolded me. My parents blamed me. I was not fighting enemies. I was fighting a world that had already written my guilt.',
  },
  {
    id: 4,
    actTitle: 'ACT III · UNSEEN INTELLECT',
    theme: 'intellect',
    duration: 6.5,
    speaker: 'REN',
    subtitle: '“I know the answer! Why won’t anyone believe that I know it?!”',
    tagline: 'Under the trauma lay a genius mind, stamped down by teachers as ‘dull’.',
    narrationText: 'Beneath the bruises lay a mind of brilliance. I knew every equation on the blackboard. I understood the secrets of physics and mathematics. Yet my shaking hands were judged as dullness. Why would no one believe that I knew the truth?',
  },
  {
    id: 5,
    actTitle: 'ACT IV · NO SANCTUARY',
    theme: 'tuition',
    duration: 6.0,
    speaker: 'NARRATOR',
    subtitle: 'Sent to evening tuition. Whispers, judgment, and isolation followed him everywhere.',
    tagline: 'School was hostile. Tuition was hostile. Home was bitter. No escape.',
    narrationText: 'They banished me into the twilight of evening tuition classes. But the poison of rumors had already seeped into every room. Cold stares. Mocking whispers. There was no sanctuary left on this earth.',
  },
  {
    id: 6,
    actTitle: 'ACT V · THE FIRST ACCIDENT',
    theme: 'hospital1',
    duration: 5.5,
    speaker: 'NARRATOR',
    subtitle: 'Emergency surgery. Bandages. For one quiet week, he hoped the storm had passed.',
    tagline: 'Severe injuries kept him away from school. But peace was only temporary.',
    narrationText: 'A screech of tires shattered the night. Severe fractures. Emergency surgery. White hospital lights. For one quiet week, lying in stillness, I foolishly thought the storm had passed.',
  },
  {
    id: 7,
    actTitle: 'ACT VI · THE DARKEST LESSON',
    theme: 'beating',
    duration: 7.0,
    speaker: 'TEACHER',
    subtitle: '“Excuses, delinquent!” — A strike landed across his healing surgical wounds.',
    tagline: 'Even visibly injured, nobody cared enough to listen. His fist clenched.',
    narrationText: 'I returned wrapped in surgical bandages, unable to hold a pencil. But the teacher struck down violently upon my healing wounds. Even bleeding, even broken, no one cared enough to listen. In that darkness, my fist clenched.',
  },
  {
    id: 8,
    actTitle: 'ACT VII · SHADOW REBIRTH',
    theme: 'rebirth',
    duration: 6.5,
    speaker: 'REN',
    subtitle: '“I will stop pleading. I will observe. I will strategize. I write my own rules.”',
    tagline: 'The naive boy died that day. The shadow tactician rose in his place.',
    narrationText: 'In the freezing rain, the naive boy died. I will no longer plead. I will observe. I will strategize. I will stop seeking their approval. From the shadows, I write my own rules.',
  },
  {
    id: 9,
    actTitle: 'ACT VIII · THE HIT-AND-RUN',
    theme: 'hitrun',
    duration: 7.5,
    speaker: 'NARRATOR',
    subtitle: 'Blinding headlights. CRASH! The car sped off. Bystanders filmed; nobody helped.',
    tagline: 'Vision faded to black on the wet asphalt. “Is this how it ends?”',
    narrationText: 'Blinding headlights tore through the midnight mist. A thunderous crash shattered my bicycle. The driver sped into the night. A circle of onlookers gathered, filming my fading breath on their phones. Not a single hand reached out. Vision darkened to black.',
  },
  {
    id: 10,
    actTitle: 'ACT IX · THE AWAKENING & WAR',
    theme: 'hospital2',
    duration: 8.0,
    speaker: 'REN',
    subtitle: 'BEEP... BEEP... Eyes open to morning light. The 26-member rival gang awaits.',
    tagline: 'Gather your 6-member squad. Master exams, sports, and mischief. Conquer Grades 1 to 10.',
    narrationText: 'The flatline broke. A heartbeat returned. My eyes opened to the morning sun. The twenty-six rivals still rule the schoolyard. But this time... the shadows fight back. Gather your squad. Conquer the grades. Reclaim your honor.',
  },
];

export const CinematicIntro: React.FC<CinematicIntroProps> = ({ onComplete, onOpenGuide }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<1 | 1.5>(1);
  const [sceneProgress, setSceneProgress] = useState(0); // 0 to 1
  const [isVoiceEnabled, setIsVoiceEnabled] = useState(voiceNarration.getEnabled());

  const scene = INTRO_SCENES[currentIdx];

  // Sound & Voice triggers on scene transition (Shadow Fight 2 prologue storytelling)
  useEffect(() => {
    // 1. Shadow Fight 2 ambient drone
    sounds.playShadowFightDrone();

    // 2. Scene specific acoustic effects
    if (scene.theme === 'heartbeat') {
      sounds.playHeartbeat();
    } else if (scene.theme === 'accusation' || scene.theme === 'bullying') {
      sounds.playAlert();
    } else if (scene.theme === 'beating') {
      sounds.playHit();
    } else if (scene.theme === 'rebirth') {
      sounds.playThunder();
    } else if (scene.theme === 'hitrun') {
      sounds.playTireScreech();
      setTimeout(() => sounds.playCarCrash(), 1800);
    } else if (scene.theme === 'hospital1' || scene.theme === 'hospital2') {
      sounds.playEkgBeep();
    }

    // 3. Spoken Voice Narration (Shadow Fight 2 style)
    if (isVoiceEnabled) {
      voiceNarration.narrate(scene.narrationText);
    }

    return () => {
      voiceNarration.stop();
    };
  }, [currentIdx, isVoiceEnabled]);

  // Handle voice narration toggle
  const toggleVoice = () => {
    const nextState = !isVoiceEnabled;
    setIsVoiceEnabled(nextState);
    voiceNarration.setEnabled(nextState);
    if (nextState) {
      voiceNarration.narrate(scene.narrationText);
    } else {
      voiceNarration.stop();
    }
  };

  const handleFinish = () => {
    voiceNarration.stop();
    sounds.playSuccess();
    onComplete();
  };

  const sceneProgressRef = useRef(0);

  // Video Timeline Auto-Play Timer
  useEffect(() => {
    if (!isPlaying) return;

    const intervalMs = 50;
    const totalMs = (scene.duration * 1000) / playbackSpeed;
    const step = intervalMs / totalMs;

    const timer = setInterval(() => {
      const next = sceneProgressRef.current + step;
      if (next >= 1) {
        if (currentIdx + 1 < INTRO_SCENES.length) {
          sceneProgressRef.current = 0;
          setSceneProgress(0);
          setCurrentIdx((c) => c + 1);
        } else {
          clearInterval(timer);
          sceneProgressRef.current = 1;
          setSceneProgress(1);
          voiceNarration.stop();
          sounds.playSuccess();
          onComplete();
        }
      } else {
        sceneProgressRef.current = next;
        setSceneProgress(next);
      }
    }, intervalMs);

    return () => clearInterval(timer);
  }, [currentIdx, isPlaying, playbackSpeed, scene.duration, onComplete]);

  // High-End 2D/3D Canvas Animated Engine (Shadow Fight & Hell Rider Style)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let tick = 0;

    const render = () => {
      tick++;
      const w = canvas.width;
      const h = canvas.height;

      // 1. Clear with deep cinema dark
      ctx.fillStyle = '#05070f';
      ctx.fillRect(0, 0, w, h);

      // Cinema aspect letterbox vignette
      const grad = ctx.createRadialGradient(w / 2, h / 2, 50, w / 2, h / 2, w / 1.5);
      grad.addColorStop(0, 'rgba(15, 23, 42, 0.4)');
      grad.addColorStop(1, 'rgba(0, 0, 0, 0.95)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Render Scene-specific high quality animated cinematography
      const p = sceneProgress; // 0 to 1

      switch (scene.theme) {
        case 'heartbeat': {
          // Beating 3D stylized anatomical heart with shockwaves & green ECG wave
          const pulse = Math.sin(tick * 0.1) > 0.4 ? 1 + Math.sin(tick * 0.1) * 0.15 : 1;
          const cx = w / 2;
          const cy = h / 2 - 20;

          // Shockwave rings
          const waveRadius = ((tick * 3) % 180) + 40;
          const waveAlpha = Math.max(0, 1 - waveRadius / 220);
          ctx.beginPath();
          ctx.arc(cx, cy, waveRadius, 0, Math.PI * 2);
          ctx.strokeStyle = `rgba(239, 68, 68, ${waveAlpha * 0.6})`;
          ctx.lineWidth = 3;
          ctx.stroke();

          // 3D Heart wireframe glow
          ctx.save();
          ctx.translate(cx, cy);
          ctx.scale(pulse, pulse);

          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 35;

          // Heart shape
          ctx.beginPath();
          ctx.moveTo(0, 20);
          ctx.bezierCurveTo(-50, -30, -50, -70, 0, -50);
          ctx.bezierCurveTo(50, -70, 50, -30, 0, 20);
          ctx.fillStyle = '#b91c1c';
          ctx.fill();

          // Core bright pulse
          ctx.beginPath();
          ctx.arc(0, -25, 18, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(254, 202, 202, 0.8)';
          ctx.fill();
          ctx.restore();

          // Glowing Green Oscilloscope ECG line at bottom
          ctx.shadowColor = '#10b981';
          ctx.shadowBlur = 15;
          ctx.strokeStyle = '#34d399';
          ctx.lineWidth = 3;
          ctx.beginPath();
          const ecgY = h - 100;
          for (let x = 0; x < w; x += 4) {
            const waveX = (x + tick * 4) % w;
            let yOffset = 0;
            const distFromPulse = Math.abs(waveX - w / 2);
            if (distFromPulse < 50) {
              const rel = (waveX - (w / 2 - 50)) / 100;
              if (rel > 0.2 && rel < 0.4) yOffset = -35;
              else if (rel >= 0.4 && rel < 0.6) yOffset = 45;
              else if (rel >= 0.6 && rel < 0.8) yOffset = -70;
            }
            if (x === 0) ctx.moveTo(x, ecgY + yOffset);
            else ctx.lineTo(x, ecgY + yOffset);
          }
          ctx.stroke();
          break;
        }

        case 'accusation': {
          // Shadow Fight style: Ren silhouette, crying student, pointing bullies, Teacher red light
          // Ground floor
          ctx.fillStyle = '#0f172a';
          ctx.fillRect(0, h - 80, w, 80);

          // Red spotlight on teacher
          const spotGrad = ctx.createRadialGradient(w * 0.8, h - 180, 10, w * 0.8, h - 180, 200);
          spotGrad.addColorStop(0, 'rgba(239, 68, 68, 0.4)');
          spotGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = spotGrad;
          ctx.beginPath();
          ctx.arc(w * 0.8, h - 180, 200, 0, Math.PI * 2);
          ctx.fill();

          // Ren silhouette (stepping forward with blue shield)
          drawStickSilhouette(ctx, w * 0.4, h - 80, 'DEFENDER', '#38bdf8', tick);

          // Crying victim cowering behind Ren
          drawStickSilhouette(ctx, w * 0.28, h - 80, 'COWERING', '#94a3b8', tick);

          // Teacher towering with pointing cane
          drawStickSilhouette(ctx, w * 0.78, h - 80, 'TEACHER', '#ef4444', tick);

          // Finger pointing crowd
          for (let i = 0; i < 4; i++) {
            const px = w * 0.58 + i * 40;
            drawStickSilhouette(ctx, px, h - 80, 'POINTING', '#f87171', tick + i * 5);
          }

          // Flying comic words in canvas
          if (p > 0.3) {
            ctx.font = 'bold 22px monospace';
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 10;
            ctx.fillText('“HE’S THE BULLY!”', w * 0.55, h - 220);
          }
          if (p > 0.6) {
            ctx.font = 'bold 18px monospace';
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('“No! I was helping him!”', w * 0.25, h - 250);
          }
          break;
        }

        case 'bullying': {
          // Rapid combat cuts: Shoves, lunchbox thrown, books scattered, rain
          // Dark background with rain streaks
          drawRain(ctx, w, h, tick);

          // Ground floor
          ctx.fillStyle = '#090d16';
          ctx.fillRect(0, h - 70, w, 70);

          // Flying lunchbox in slow motion
          const foodX = w * 0.3 + p * (w * 0.4);
          const foodY = h - 220 + Math.sin(p * Math.PI) * -80;
          ctx.save();
          ctx.translate(foodX, foodY);
          ctx.rotate(tick * 0.08);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(-15, -10, 30, 20);
          // Bento scattered particles
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(10, 15, 4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#10b981';
          ctx.beginPath();
          ctx.arc(-12, 18, 5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Ren getting pushed, falling backward
          const renX = w * 0.45 + (p > 0.5 ? (p - 0.5) * 80 : 0);
          drawStickSilhouette(ctx, renX, h - 70, p > 0.5 ? 'FALLING' : 'HURT', '#94a3b8', tick);

          // Bully shoving
          drawStickSilhouette(ctx, w * 0.35, h - 70, 'PUSHING', '#ef4444', tick);

          // Whispering student laughing in background
          drawStickSilhouette(ctx, w * 0.75, h - 70, 'LAUGHING', '#64748b', tick);
          break;
        }

        case 'intellect': {
          // Genius equations swirling in 3D orbit around Ren, teacher red stamp
          const cx = w / 2;
          const cy = h / 2 - 30;

          // Ren sitting at desk studying
          drawDeskWithStudent(ctx, cx, h - 100, tick);

          // 3D Orbiting Equations
          const equations = ['E = mc²', '∫ f(x)dx', '∇ × B = μ₀J', 'λ = h / p', '∑ aₙ', 'F = ma', 'Hψ = Eψ'];
          equations.forEach((eq, i) => {
            const angle = (tick * 0.03 + (i * Math.PI * 2) / equations.length);
            const radiusX = 180;
            const radiusY = 60;
            const eqX = cx + Math.cos(angle) * radiusX;
            const eqY = cy + Math.sin(angle) * radiusY;
            const scale = (Math.sin(angle) + 1.8) / 2.5; // depth pseudo-3D
            const alpha = Math.max(0.2, (Math.sin(angle) + 1.2) / 2.2);

            ctx.save();
            ctx.translate(eqX, eqY);
            ctx.scale(scale, scale);
            ctx.font = 'bold 16px monospace';
            ctx.fillStyle = `rgba(251, 191, 36, ${alpha})`;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 12;
            ctx.fillText(eq, -30, 0);
            ctx.restore();
          });

          // Giant Red "F" Stamp crushing down
          if (p > 0.5) {
            const stampY = Math.min(cy - 20, -100 + (p - 0.5) * 800);
            ctx.save();
            ctx.translate(cx + 120, stampY);
            ctx.rotate(-0.2);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 6;
            ctx.strokeRect(-50, -40, 100, 80);
            ctx.font = 'bold 54px monospace';
            ctx.fillStyle = '#ef4444';
            ctx.shadowColor = '#b91c1c';
            ctx.shadowBlur = 25;
            ctx.fillText('F', -20, 20);
            ctx.restore();
          }
          break;
        }

        case 'tuition': {
          // Night street lamp, fluorescent classroom, ticking clock
          ctx.fillStyle = '#0f0a1c';
          ctx.fillRect(0, 0, w, h);

          // Street lamp light cone
          const lampGrad = ctx.createRadialGradient(w * 0.25, 80, 20, w * 0.25, h - 80, 220);
          lampGrad.addColorStop(0, 'rgba(253, 224, 71, 0.35)');
          lampGrad.addColorStop(1, 'transparent');
          ctx.fillStyle = lampGrad;
          ctx.beginPath();
          ctx.moveTo(w * 0.25, 80);
          ctx.lineTo(w * 0.05, h - 80);
          ctx.lineTo(w * 0.45, h - 80);
          ctx.fill();

          // Ren walking with backpack in the rain
          drawRain(ctx, w, h, tick);
          drawStickSilhouette(ctx, w * 0.25, h - 80, 'WALKING_SAD', '#38bdf8', tick);

          // Tuition window with silhouettes whispering
          ctx.strokeStyle = '#a855f7';
          ctx.lineWidth = 3;
          ctx.strokeRect(w * 0.6, h - 260, 180, 120);
          ctx.fillStyle = 'rgba(168, 85, 247, 0.15)';
          ctx.fillRect(w * 0.6, h - 260, 180, 120);

          // Ticking clock inside tuition
          const clockAngle = tick * 0.2;
          ctx.beginPath();
          ctx.arc(w * 0.6 + 90, h - 200, 25, 0, Math.PI * 2);
          ctx.strokeStyle = '#c084fc';
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(w * 0.6 + 90, h - 200);
          ctx.lineTo(w * 0.6 + 90 + Math.cos(clockAngle) * 18, h - 200 + Math.sin(clockAngle) * 18);
          ctx.stroke();
          break;
        }

        case 'hospital1': {
          // Hospital ER Bed, surgical lights, ECG monitor
          // Medical blue/cyan ambient
          const roomGrad = ctx.createLinearGradient(0, 0, 0, h);
          roomGrad.addColorStop(0, '#06202a');
          roomGrad.addColorStop(1, '#020b0e');
          ctx.fillStyle = roomGrad;
          ctx.fillRect(0, 0, w, h);

          // Circular surgical light overhead
          ctx.beginPath();
          ctx.arc(w / 2, 80, 60, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 40;
          ctx.fill();

          // Light beam descending onto bed
          ctx.beginPath();
          ctx.moveTo(w / 2 - 60, 80);
          ctx.lineTo(w / 2 + 60, 80);
          ctx.lineTo(w / 2 + 160, h - 80);
          ctx.lineTo(w / 2 - 160, h - 80);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
          ctx.fill();

          // Hospital bed
          ctx.fillStyle = '#64748b';
          ctx.fillRect(w / 2 - 120, h - 140, 240, 25);
          // Ren lying bandaged
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(w / 2 - 80, h - 155, 14, 0, Math.PI * 2); // head wrapped
          ctx.fill();
          ctx.fillRect(w / 2 - 60, h - 155, 140, 20); // body
          // Red heart monitor lead
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(w / 2 - 20, h - 145);
          ctx.lineTo(w / 2 + 160, h - 220);
          ctx.stroke();
          break;
        }

        case 'beating': {
          // Classroom cane strike, red impact flash, clenched fist
          // Chalkboard backdrop
          ctx.fillStyle = '#1e3a2f';
          ctx.fillRect(w * 0.15, h - 300, w * 0.7, 180);
          ctx.strokeStyle = '#854d0e';
          ctx.lineWidth = 8;
          ctx.strokeRect(w * 0.15, h - 300, w * 0.7, 180);

          // Teacher silhouette violently striking with cane
          const caneAngle = p < 0.4 ? -0.8 : p < 0.6 ? 0.9 : 0.4;
          ctx.save();
          ctx.translate(w * 0.65, h - 140);
          // Teacher torso
          ctx.fillStyle = '#dc2626';
          ctx.fillRect(-15, -70, 30, 70);
          ctx.beginPath();
          ctx.arc(0, -85, 16, 0, Math.PI * 2);
          ctx.fill();
          // Cane arm
          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 5;
          ctx.beginPath();
          ctx.moveTo(0, -60);
          ctx.lineTo(Math.cos(caneAngle) * 90, -60 + Math.sin(caneAngle) * 90);
          ctx.stroke();
          ctx.restore();

          // Ren bandaged on ground, fist glowing
          drawStickSilhouette(ctx, w * 0.35, h - 60, 'STRUCK_BANDAGED', '#38bdf8', tick);

          // Brutal red impact flash when struck
          if (p > 0.4 && p < 0.7) {
            ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
            ctx.fillRect(0, 0, w, h);

            // Red impact burst lines
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 4;
            for (let a = 0; a < 8; a++) {
              const ang = (a * Math.PI) / 4;
              ctx.beginPath();
              ctx.moveTo(w * 0.45, h - 140);
              ctx.lineTo(w * 0.45 + Math.cos(ang) * 90, h - 140 + Math.sin(ang) * 90);
              ctx.stroke();
            }
          }
          break;
        }

        case 'rebirth': {
          // Heavy thunderstorm, Shadow Fight silhouette transformation, flaming eyes
          drawRain(ctx, w, h, tick * 2);

          // Lightning flash
          if (tick % 60 < 3) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.fillRect(0, 0, w, h);
          }

          // Rooftop ground
          ctx.fillStyle = '#0b0f19';
          ctx.fillRect(0, h - 80, w, 80);

          const cx = w / 2;
          const cy = h - 80;

          // Shadow energy aura swirling around Ren
          for (let i = 0; i < 12; i++) {
            const auraAngle = tick * 0.08 + (i * Math.PI * 2) / 12;
            const dist = 30 + Math.sin(tick * 0.1 + i) * 15;
            const ax = cx + Math.cos(auraAngle) * dist;
            const ay = cy - 70 + Math.sin(auraAngle) * dist;

            ctx.beginPath();
            ctx.arc(ax, ay, 6 + Math.sin(tick * 0.2 + i) * 3, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.6)';
            ctx.shadowColor = '#0284c7';
            ctx.shadowBlur = 15;
            ctx.fill();
          }

          // Ren in martial arts Shadow Fight stance
          drawStickSilhouette(ctx, cx, cy, 'SHADOW_FIGHTER', '#020617', tick);

          // Piercing glowing cyan eyes
          ctx.fillStyle = '#38bdf8';
          ctx.shadowColor = '#38bdf8';
          ctx.shadowBlur = 20;
          ctx.beginPath();
          ctx.arc(cx + 6, cy - 110, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(cx - 2, cy - 110, 3, 0, Math.PI * 2);
          ctx.fill();
          break;
        }

        case 'hitrun': {
          // Night wet road, bicycle silhouette, speeding car headlights, explosion of sparks
          // Wet road with reflection
          ctx.fillStyle = '#0a0d14';
          ctx.fillRect(0, h - 100, w, 100);
          ctx.strokeStyle = '#334155';
          ctx.setLineDash([20, 20]);
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(0, h - 50);
          ctx.lineTo(w, h - 50);
          ctx.stroke();
          ctx.setLineDash([]);

          drawRain(ctx, w, h, tick);

          if (p < 0.45) {
            // Ren riding bicycle
            const bikeX = w * 0.35 + p * 150;
            drawBicycleWithRider(ctx, bikeX, h - 100, tick);

            // Car approaching rapidly from right with blazing headlights
            const carX = w - p * 700;
            drawCarWithHeadlights(ctx, carX, h - 100, tick);
          } else if (p < 0.7) {
            // Violent CRASH slow motion
            ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
            ctx.fillRect(0, 0, w, h);

            // Bicycle flying into air
            ctx.save();
            ctx.translate(w * 0.45, h - 220);
            ctx.rotate(tick * 0.15);
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 3;
            ctx.strokeRect(-20, -10, 40, 20);
            ctx.restore();

            // Flying sparks
            ctx.fillStyle = '#f59e0b';
            for (let s = 0; s < 20; s++) {
              const sx = w * 0.45 + (Math.sin(s + tick) * 120);
              const sy = h - 140 - (s * 6);
              ctx.beginPath();
              ctx.arc(sx, sy, 3, 0, Math.PI * 2);
              ctx.fill();
            }

            // Speeding car leaving red tail light streak
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 6;
            ctx.shadowColor = '#dc2626';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.moveTo(w * 0.5, h - 110);
            ctx.lineTo(0, h - 110);
            ctx.stroke();
          } else {
            // Aftermath: Ren on ground, crowd silhouettes gathering with phones
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(w * 0.4, h - 105, 50, 8); // Ren fallen

            // Surrounding crowd lifting phones with flashing cameras
            for (let c = 0; c < 6; c++) {
              const cx = w * 0.2 + c * 80;
              drawStickSilhouette(ctx, cx, h - 100, 'FILMING_PHONE', '#475569', tick + c * 3);
            }

            // Darkening vignette to black
            const fade = Math.min(1, (p - 0.7) / 0.28);
            ctx.fillStyle = `rgba(0, 0, 0, ${fade * 0.95})`;
            ctx.fillRect(0, 0, w, h);
          }
          break;
        }

        case 'hospital2': {
          // Hospital morning awakening, green ECG pulse, sunrise window, 26 rival gang teaser
          const sunGrad = ctx.createLinearGradient(0, 0, w, h);
          sunGrad.addColorStop(0, '#0c1b33');
          sunGrad.addColorStop(0.6, '#1e293b');
          sunGrad.addColorStop(1, '#0f172a');
          ctx.fillStyle = sunGrad;
          ctx.fillRect(0, 0, w, h);

          // Sunlight streaming through window
          ctx.fillStyle = 'rgba(253, 224, 71, 0.15)';
          ctx.beginPath();
          ctx.moveTo(w * 0.7, 40);
          ctx.lineTo(w * 0.9, 40);
          ctx.lineTo(w, h);
          ctx.lineTo(w * 0.5, h);
          ctx.fill();

          // Ren sitting up on hospital bed, looking at his hands
          ctx.fillStyle = '#64748b';
          ctx.fillRect(w * 0.35, h - 120, 140, 20); // bed
          drawStickSilhouette(ctx, w * 0.42, h - 120, 'AWAKENED_HERO', '#38bdf8', tick);

          // Outside window: silhouettes of 26 rival gang
          ctx.fillStyle = '#020617';
          ctx.fillRect(w * 0.7, 60, 160, 160); // window frame
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 3;
          ctx.strokeRect(w * 0.7, 60, 160, 160);

          // Teaser 26 rival gang silhouettes in the distance
          for (let r = 0; r < 8; r++) {
            const rx = w * 0.72 + r * 18;
            ctx.fillStyle = '#ef4444';
            ctx.fillRect(rx, 150 + Math.sin(r + tick * 0.1) * 3, 10, 30);
            ctx.beginPath();
            ctx.arc(rx + 5, 145, 4, 0, Math.PI * 2);
            ctx.fill();
          }

          // Big Epic Game Title
          if (p > 0.4) {
            ctx.save();
            ctx.font = 'bold 36px "Press Start 2P", monospace';
            ctx.fillStyle = '#fbbf24';
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 25;
            ctx.textAlign = 'center';
            ctx.fillText('SCHOOL LIFE', w / 2, 90);

            ctx.font = 'bold 16px monospace';
            ctx.fillStyle = '#38bdf8';
            ctx.fillText('THE SHADOW TACTICIAN', w / 2, 125);
            ctx.restore();
          }
          break;
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationFrameId);
  }, [scene.theme, sceneProgress]);

  // Handle timeline manual scrub or click
  const handleSelectScene = (idx: number) => {
    sounds.playSelect();
    sceneProgressRef.current = 0;
    setCurrentIdx(idx);
    setSceneProgress(0);
  };

  const handleNext = () => {
    sounds.playSelect();
    if (currentIdx + 1 < INTRO_SCENES.length) {
      sceneProgressRef.current = 0;
      setCurrentIdx((prev) => prev + 1);
      setSceneProgress(0);
    } else {
      sounds.playSuccess();
      onComplete();
    }
  };

  const handlePrev = () => {
    sounds.playSelect();
    if (currentIdx > 0) {
      sceneProgressRef.current = 0;
      setCurrentIdx((prev) => prev - 1);
      setSceneProgress(0);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black text-white flex flex-col justify-between select-none font-sans overflow-hidden">
      {/* 1. Cinematic Header / Top Bar */}
      <div className="relative z-20 flex items-center justify-between px-4 py-2.5 bg-slate-950/90 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span className="font-pixel text-[11px] tracking-wider text-sky-300">
            CINEMATIC PROLOGUE · {scene.actTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Voice Narration Toggle (Shadow Fight 2 Voiceover) */}
          <button
            onClick={toggleVoice}
            className={`px-2.5 py-1 rounded font-pixel text-[10px] border flex items-center gap-1.5 cursor-pointer transition-all active:scale-95 ${
              isVoiceEnabled
                ? 'bg-amber-950/80 border-amber-400 text-amber-300 shadow-[0_0_10px_rgba(251,191,36,0.3)]'
                : 'bg-slate-900 border-slate-700 text-slate-400'
            }`}
            title="Toggle Shadow Fight 2 Style Background Story Voiceover"
          >
            <span>{isVoiceEnabled ? '🎙️' : '🔇'}</span>
            <span>VOICE: {isVoiceEnabled ? 'ON' : 'OFF'}</span>
            {isVoiceEnabled && (
              <span className="flex items-center gap-0.5 ml-1">
                <span className="w-1 h-2.5 bg-amber-400 animate-pulse rounded-full" />
                <span className="w-1 h-3.5 bg-amber-300 animate-ping rounded-full" />
                <span className="w-1 h-2 bg-amber-400 animate-pulse rounded-full" />
              </span>
            )}
          </button>

          {onOpenGuide && (
            <button
              onClick={() => {
                sounds.playSelect();
                onOpenGuide();
              }}
              className="px-3 py-1 bg-purple-900/80 hover:bg-purple-800 text-purple-200 border border-purple-500 rounded font-pixel text-[10px] cursor-pointer transition-all active:scale-95"
            >
              📖 CONTROLS & LEVEL GUIDE
            </button>
          )}

          <button
            onClick={handleFinish}
            className="px-3 py-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded font-pixel text-[10px] border border-amber-300 cursor-pointer transition-all active:scale-95 shadow"
          >
            SKIP TO GAME ▶▶
          </button>
        </div>
      </div>

      {/* 2. Main Video Canvas Screen (Letterboxed 16:9 cinema viewport) */}
      <div className="relative flex-1 flex items-center justify-center bg-black overflow-hidden">
        {/* Canvas for dynamic 60fps high quality animation */}
        <canvas
          ref={canvasRef}
          width={960}
          height={540}
          className="w-full max-w-5xl h-auto aspect-video max-h-[75vh] object-contain shadow-[0_0_80px_rgba(0,0,0,0.9)] border border-slate-800 rounded-sm"
        />

        {/* Video Subtitles (Movie typography overlay) */}
        <div className="absolute bottom-6 inset-x-4 max-w-3xl mx-auto text-center pointer-events-none">
          <div className="inline-block bg-black/85 backdrop-blur-md px-6 py-3 rounded-lg border border-slate-700/80 shadow-2xl">
            {scene.speaker && (
              <span className="block font-pixel text-[10px] text-amber-400 tracking-widest mb-1 uppercase">
                [{scene.speaker}]
              </span>
            )}
            <p className="font-sans font-semibold text-base sm:text-lg text-slate-100 drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] tracking-wide">
              {scene.subtitle}
            </p>
            <p className="text-[11px] font-mono text-slate-400 mt-1 italic">
              {scene.tagline}
            </p>
          </div>
        </div>
      </div>

      {/* 3. Bottom Video Player Controls & Progress Timeline */}
      <div className="relative z-20 bg-slate-950/95 border-t border-slate-800 p-3 sm:px-6">
        {/* Scene Timeline Scrubber bar */}
        <div className="flex items-center gap-1.5 mb-2">
          {INTRO_SCENES.map((s, idx) => (
            <button
              key={s.id}
              onClick={() => handleSelectScene(idx)}
              className="flex-1 h-2 rounded-full overflow-hidden bg-slate-800 hover:bg-slate-700 transition-all cursor-pointer relative group"
              title={`Scene ${s.id}: ${s.actTitle}`}
            >
              <div
                className={`h-full transition-all duration-100 ${
                  idx < currentIdx
                    ? 'w-full bg-sky-500'
                    : idx === currentIdx
                    ? 'bg-amber-400'
                    : 'w-0'
                }`}
                style={{
                  width: idx === currentIdx ? `${Math.round(sceneProgress * 100)}%` : undefined,
                }}
              />
            </button>
          ))}
        </div>

        {/* Video Player Navigation Toolbar */}
        <div className="flex items-center justify-between text-xs font-pixel">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsPlaying((p) => !p)}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded cursor-pointer transition-all active:scale-95"
            >
              {isPlaying ? '⏸ PAUSE' : '▶ PLAY'}
            </button>

            <button
              onClick={handlePrev}
              disabled={currentIdx === 0}
              className={`px-3 py-1.5 rounded border ${
                currentIdx > 0
                  ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700 cursor-pointer'
                  : 'bg-slate-900 text-slate-600 border-slate-900 cursor-not-allowed'
              }`}
            >
              ⏮ PREV
            </button>

            <button
              onClick={handleNext}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded cursor-pointer transition-all active:scale-95"
            >
              NEXT ⏭
            </button>

            <button
              onClick={() => setPlaybackSpeed((s) => (s === 1 ? 1.5 : 1))}
              className="px-2 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-400 border border-slate-800 rounded font-mono text-[10px] cursor-pointer"
            >
              {playbackSpeed}x
            </button>
          </div>

          <div className="text-slate-400 font-mono text-[11px]">
            SCENE {currentIdx + 1} / {INTRO_SCENES.length}
          </div>

          <div>
            {currentIdx + 1 === INTRO_SCENES.length ? (
              <button
                onClick={handleFinish}
                className="px-5 py-2 bg-gradient-to-r from-amber-500 to-yellow-400 text-slate-950 rounded font-pixel text-xs border border-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.8)] cursor-pointer active:scale-95 transition-all font-bold animate-pulse"
              >
                🔥 ENTER GRADE 1 ▶
              </button>
            ) : (
              <button
                onClick={handleNext}
                className="px-4 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-pixel text-xs border border-sky-400 cursor-pointer active:scale-95 shadow"
              >
                NEXT SCENE ▶
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// Canvas Helper: Draw Stickman Silhouette with Animations
function drawStickSilhouette(
  ctx: CanvasRenderingContext2D,
  x: number,
  groundY: number,
  pose: string,
  color: string,
  tick: number
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';

  const headRadius = 10;
  const torsoHeight = 35;
  const legHeight = 35;

  const cy = groundY - legHeight;

  switch (pose) {
    case 'DEFENDER': {
      // Protective stance with glowing blue shield
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      // Body
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x - 14, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 14, groundY);
      ctx.stroke();
      // Arm holding shield
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x + 20, cy - 15);
      ctx.stroke();
      // Glowing energy shield
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.shadowColor = '#38bdf8';
      ctx.shadowBlur = 18;
      ctx.beginPath();
      ctx.arc(x + 25, cy - 15, 26, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
      break;
    }

    case 'COWERING': {
      // Victim crying and huddled
      ctx.beginPath();
      ctx.arc(x, groundY - 25, headRadius * 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, groundY - 20);
      ctx.lineTo(x - 10, groundY);
      ctx.stroke();
      break;
    }

    case 'TEACHER': {
      // Big stern silhouette pointing cane
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - 14, headRadius * 1.3, 0, Math.PI * 2);
      ctx.fill();
      // Torso
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x - 12, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 12, groundY);
      ctx.stroke();
      // Pointing arm with cane
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x - 35, cy - 35);
      ctx.lineTo(x - 65, cy - 20);
      ctx.stroke();
      break;
    }

    case 'POINTING': {
      // Accusing finger
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.lineTo(x - 10, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 10, groundY);
      ctx.stroke();
      // Arm pointing left
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x - 25, cy - 25);
      ctx.stroke();
      break;
    }

    case 'PUSHING': {
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.stroke();
      // Arm extending forward
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x + 35, cy - 20);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x - 15, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 15, groundY);
      ctx.stroke();
      break;
    }

    case 'FALLING':
    case 'HURT': {
      // Ren leaning backwards or falling
      const angle = pose === 'FALLING' ? 0.6 : 0.25;
      ctx.save();
      ctx.translate(x, groundY);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.arc(0, -60, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(0, -50);
      ctx.lineTo(0, -15);
      ctx.lineTo(-10, 0);
      ctx.moveTo(0, -15);
      ctx.lineTo(10, 0);
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'STRUCK_BANDAGED': {
      // Ren on floor with head bandage
      ctx.beginPath();
      ctx.arc(x, groundY - 18, headRadius, 0, Math.PI * 2);
      ctx.fill();
      // Bandage white stripe
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 8, groundY - 24, 16, 4);
      // Torso on floor
      ctx.beginPath();
      ctx.moveTo(x, groundY - 15);
      ctx.lineTo(x - 30, groundY);
      ctx.stroke();
      // Clenched fist glowing embers
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 15;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(x + 15, groundY - 5, 5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'SHADOW_FIGHTER': {
      // Dynamic martial arts stance
      ctx.shadowColor = '#000';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      // Slanted torso
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x - 5, cy);
      ctx.stroke();
      // Deep martial arts horse stance legs
      ctx.beginPath();
      ctx.moveTo(x - 5, cy);
      ctx.lineTo(x - 22, groundY);
      ctx.moveTo(x - 5, cy);
      ctx.lineTo(x + 22, groundY);
      ctx.stroke();
      // Guard arms
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x + 25, cy - 35);
      ctx.lineTo(x + 15, cy - 50);
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x - 15, cy - 15);
      ctx.stroke();
      break;
    }

    case 'WALKING_SAD': {
      const legBob = Math.sin(tick * 0.15) * 10;
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(x, cy);
      ctx.lineTo(x - legBob, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + legBob, groundY);
      ctx.stroke();
      // Slumped shoulders
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x - 8, cy - 5);
      ctx.stroke();
      break;
    }

    case 'FILMING_PHONE': {
      // Crowd holding phone with camera flash
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.lineTo(x - 8, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 8, groundY);
      ctx.stroke();
      // Arm raised holding glowing phone screen
      ctx.beginPath();
      ctx.moveTo(x, cy - 25);
      ctx.lineTo(x + 12, cy - 35);
      ctx.stroke();
      // Phone screen
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(x + 10, cy - 45, 6, 10);
      // Periodic flash
      if ((tick + x) % 45 === 0) {
        ctx.fillStyle = '#ffffff';
        ctx.shadowColor = '#fff';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(x + 13, cy - 40, 10, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'AWAKENED_HERO': {
      // Ren sitting upright on hospital bed
      ctx.beginPath();
      ctx.arc(x, groundY - 60, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, groundY - 50);
      ctx.lineTo(x, groundY - 10);
      ctx.stroke();
      // Bandaged fists raised looking at them
      ctx.beginPath();
      ctx.moveTo(x, groundY - 35);
      ctx.lineTo(x + 18, groundY - 45);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x + 18, groundY - 45, 4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    default: {
      ctx.beginPath();
      ctx.arc(x, cy - torsoHeight - headRadius, headRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, cy - torsoHeight);
      ctx.lineTo(x, cy);
      ctx.lineTo(x - 10, groundY);
      ctx.moveTo(x, cy);
      ctx.lineTo(x + 10, groundY);
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

// Canvas Helper: Draw Desk with Student
function drawDeskWithStudent(ctx: CanvasRenderingContext2D, x: number, groundY: number, tick: number) {
  // Desk
  ctx.fillStyle = '#92400e';
  ctx.fillRect(x - 30, groundY - 40, 60, 8);
  ctx.fillStyle = '#78350f';
  ctx.fillRect(x - 25, groundY - 32, 6, 32);
  ctx.fillRect(x + 19, groundY - 32, 6, 32);

  // Student sitting
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.arc(x - 10, groundY - 65, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x - 10, groundY - 54);
  ctx.lineTo(x - 10, groundY - 25);
  ctx.lineTo(x + 10, groundY - 40); // writing arm
  ctx.stroke();
}

// Canvas Helper: Draw Bicycle with Rider
function drawBicycleWithRider(ctx: CanvasRenderingContext2D, x: number, groundY: number, tick: number) {
  ctx.save();
  ctx.strokeStyle = '#38bdf8';
  ctx.fillStyle = '#38bdf8';
  ctx.lineWidth = 3;

  const wheelRadius = 14;
  const wheelY = groundY - wheelRadius;

  // Front wheel
  ctx.beginPath();
  ctx.arc(x + 30, wheelY, wheelRadius, 0, Math.PI * 2);
  ctx.stroke();
  // Back wheel
  ctx.beginPath();
  ctx.arc(x - 20, wheelY, wheelRadius, 0, Math.PI * 2);
  ctx.stroke();

  // Bike frame
  ctx.beginPath();
  ctx.moveTo(x - 20, wheelY);
  ctx.lineTo(x + 5, wheelY);
  ctx.lineTo(x - 5, wheelY - 20);
  ctx.lineTo(x - 20, wheelY);
  ctx.moveTo(x + 5, wheelY);
  ctx.lineTo(x + 25, wheelY - 25); // handlebar stem
  ctx.lineTo(x + 30, wheelY);
  ctx.stroke();

  // Rider silhouette
  ctx.beginPath();
  ctx.arc(x - 5, wheelY - 45, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(x - 5, wheelY - 36);
  ctx.lineTo(x - 5, wheelY - 18);
  ctx.stroke();
  // Arms to handlebars
  ctx.beginPath();
  ctx.moveTo(x - 5, wheelY - 30);
  ctx.lineTo(x + 22, wheelY - 26);
  ctx.stroke();

  ctx.restore();
}

// Canvas Helper: Draw Car with Headlights
function drawCarWithHeadlights(ctx: CanvasRenderingContext2D, x: number, groundY: number, tick: number) {
  ctx.save();
  // Car chassis
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(x - 80, groundY - 45, 120, 35);
  ctx.fillRect(x - 60, groundY - 65, 80, 25);

  // Wheels
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(x - 50, groundY - 10, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 15, groundY - 10, 12, 0, Math.PI * 2);
  ctx.fill();

  // Blinding High-Beam Headlights Cone
  const lightGrad = ctx.createLinearGradient(x - 80, groundY - 30, x - 400, groundY - 30);
  lightGrad.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  lightGrad.addColorStop(0.3, 'rgba(253, 224, 71, 0.45)');
  lightGrad.addColorStop(1, 'transparent');

  ctx.fillStyle = lightGrad;
  ctx.beginPath();
  ctx.moveTo(x - 80, groundY - 30);
  ctx.lineTo(x - 450, groundY - 110);
  ctx.lineTo(x - 450, groundY + 20);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

// Canvas Helper: Rain animation
function drawRain(ctx: CanvasRenderingContext2D, w: number, h: number, tick: number) {
  ctx.save();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 60; i++) {
    const rx = (i * 37 + tick * 8) % w;
    const ry = (i * 53 + tick * 18) % h;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx - 4, ry + 16);
    ctx.stroke();
  }
  ctx.restore();
}
